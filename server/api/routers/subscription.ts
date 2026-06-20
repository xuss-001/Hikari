import { createTRPCRouter, protectedProcedure } from "@/server/api/trpc";
import { createClient } from "@/utils/supabase/server";
import { getUserSubscriptionPlan } from "@/lib/subscription";

export const subscriptionRouter = createTRPCRouter({
  getPlan: protectedProcedure
    .query(async ({ ctx }) => {
      const supabase = createClient();
      const plan = await getUserSubscriptionPlan(supabase, ctx.user.id);
      return plan;
    }),
});
