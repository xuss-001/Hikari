import { freePlan, proPlan } from '@/config/subscriptions';
import { getSubscription } from '@/utils/supabase/queries';
import { UserSubscriptionPlan } from '../types';
import { SupabaseClient } from '@supabase/supabase-js';
import { Database } from '@/types/db';

export async function getUserSubscriptionPlan(
  supabase: SupabaseClient<Database>,
  userId: string
): Promise<UserSubscriptionPlan> {
  const subscription = await getSubscription(supabase, userId);

  const { data: customerData } = await supabase
    .from('customers')
    .select('stripe_customer_id')
    .eq('id', userId)
    .maybeSingle();

  const isPro =
    subscription &&
    (subscription.status === 'active' || subscription.status === 'trialing') &&
    subscription.current_period_end &&
    new Date(subscription.current_period_end).getTime() + 86_400_000 > Date.now();

  const plan = isPro ? proPlan : freePlan;

  return {
    ...plan,
    stripe_customer_id: customerData?.stripe_customer_id || null,
    stripe_subscription_id: subscription?.id || null,
    stripe_price_id: subscription?.price_id || null,
    stripe_current_period_end: subscription?.current_period_end
      ? new Date(subscription.current_period_end).getTime()
      : 0,
    isPro: !!isPro
  };
}
