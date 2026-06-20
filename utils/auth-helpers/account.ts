'use server';

import { createClient } from '@/utils/supabase/server';
import { createClient as createAdminClient } from '@supabase/supabase-js';
import { stripe } from '@/utils/stripe/config';
import { getErrorRedirect, getStatusRedirect } from '@/utils/helpers';
import { createOrRetrieveCustomer } from '@/utils/supabase/admin';
import Stripe from 'stripe';

async function getServiceRoleClient() {
  return createAdminClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL || '',
    process.env.SUPABASE_SERVICE_ROLE_KEY || '',
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false
      }
    }
  );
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

    let stripeCustomerId: string | null = null;

    try {
      stripeCustomerId = await createOrRetrieveCustomer({
        uuid: userId,
        email: userEmail
      });
    } catch (err) {
      console.warn('Could not retrieve Stripe customer:', err);
    }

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

    const { error: postsError } = await supabase
      .from('posts')
      .delete()
      .eq('user_id', userId);

    if (postsError) {
      console.warn('Could not delete user posts:', postsError);
    }

    const { error: subscriptionsError } = await supabase
      .from('subscriptions')
      .delete()
      .eq('user_id', userId);

    if (subscriptionsError) {
      console.warn('Could not delete user subscriptions:', subscriptionsError);
    }

    const { error: customersError } = await supabase
      .from('customers')
      .delete()
      .eq('id', userId);

    if (customersError) {
      console.warn('Could not delete customer record:', customersError);
    }

    const { error: usersError } = await supabase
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
