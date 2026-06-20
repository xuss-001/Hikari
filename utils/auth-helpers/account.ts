'use server';

import { createClient } from '@/utils/supabase/server';
import { createClient as createAdminClient } from '@supabase/supabase-js';
import { stripe } from '@/utils/stripe/config';
import { getErrorRedirect, getStatusRedirect } from '@/utils/helpers';

async function getServiceRoleClient() {
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!serviceRoleKey) {
    throw new Error(
      'SUPABASE_SERVICE_ROLE_KEY is not configured. Account deletion requires admin privileges.'
    );
  }
  return createAdminClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL || '',
    serviceRoleKey,
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false
      }
    }
  );
}

async function getStripeCustomerIdOnly(
  supabaseAdmin: ReturnType<typeof getServiceRoleClient> extends Promise<infer T>
    ? T
    : never,
  userId: string,
  userEmail: string
): Promise<string | null> {
  try {
    const { data: existingSupabaseCustomer, error: queryError } =
      await supabaseAdmin
        .from('customers')
        .select('stripe_customer_id')
        .eq('id', userId)
        .maybeSingle();

    if (queryError) {
      console.warn(
        `Supabase customer lookup failed (query): ${queryError.message}`
      );
    }

    let stripeCustomerId: string | undefined;

    if (existingSupabaseCustomer?.stripe_customer_id) {
      try {
        const existingStripeCustomer = await stripe.customers.retrieve(
          existingSupabaseCustomer.stripe_customer_id
        );
        if (!existingStripeCustomer.deleted) {
          stripeCustomerId = existingStripeCustomer.id;
        }
      } catch (err) {
        console.warn('Stripe customer not found by ID, falling back to email');
      }
    }

    if (!stripeCustomerId && userEmail) {
      try {
        const stripeCustomers = await stripe.customers.list({
          email: userEmail
        });
        if (stripeCustomers.data.length > 0) {
          stripeCustomerId = stripeCustomers.data[0].id;
        }
      } catch (err) {
        console.warn('Stripe customer lookup by email failed:', err);
      }
    }

    return stripeCustomerId || null;
  } catch (error) {
    console.warn('Could not retrieve Stripe customer:', error);
    return null;
  }
}

export async function deleteAccount() {
  const supabase = createClient();

  const {
    error: userError,
    data: { user }
  } = await supabase.auth.getUser();

  if (userError || !user) {
    return getErrorRedirect(
      '/dashboard/account',
      'Account deletion failed.',
      'You must be signed in to delete your account.'
    );
  }

  const userId = user.id;
  const userEmail = user.email || '';

  try {
    const supabaseAdmin = await getServiceRoleClient();

    const stripeCustomerId = await getStripeCustomerIdOnly(
      supabaseAdmin,
      userId,
      userEmail
    );

    if (stripeCustomerId) {
      try {
        const subscriptions = await stripe.subscriptions.list({
          customer: stripeCustomerId,
          status: 'active'
        });

        for (const subscription of subscriptions.data) {
          await stripe.subscriptions.cancel(subscription.id);
        }
      } catch (err) {
        console.warn('Could not cancel Stripe subscriptions:', err);
      }

      try {
        await stripe.customers.del(stripeCustomerId);
      } catch (err) {
        console.warn('Could not delete Stripe customer:', err);
      }
    }

    const { error: postsError } = await supabaseAdmin
      .from('posts')
      .delete()
      .eq('user_id', userId);

    if (postsError) {
      console.warn('Could not delete user posts:', postsError);
    }

    const { error: subscriptionsError } = await supabaseAdmin
      .from('subscriptions')
      .delete()
      .eq('user_id', userId);

    if (subscriptionsError) {
      console.warn('Could not delete user subscriptions:', subscriptionsError);
    }

    const { error: customersError } = await supabaseAdmin
      .from('customers')
      .delete()
      .eq('id', userId);

    if (customersError) {
      console.warn('Could not delete customer record:', customersError);
    }

    const { error: usersError } = await supabaseAdmin
      .from('users')
      .delete()
      .eq('id', userId);

    if (usersError) {
      console.warn('Could not delete user profile:', usersError);
    }

    const { error: authDeleteError } = await supabaseAdmin.auth.admin.deleteUser(
      userId
    );

    if (authDeleteError) {
      throw new Error(authDeleteError.message);
    }

    await supabase.auth.signOut();

    return getStatusRedirect(
      '/',
      'Account deleted.',
      'Your account and all associated data have been permanently deleted.'
    );
  } catch (error) {
    console.error('Error deleting account:', error);
    return getErrorRedirect(
      '/dashboard/account',
      'Account deletion failed.',
      error instanceof Error
        ? error.message
        : 'An unexpected error occurred. Please try again later or contact support.'
    );
  }
}
