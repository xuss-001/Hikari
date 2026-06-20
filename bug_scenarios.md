# Hikari Bug Scenarios

## Bug 1: Free Plan Post Limit Not Enforced → Stripe Webhook Gap → Admin Key Issue
- **Status**: ✅ IN PROGRESS
- **Type**: Bug修复
- **Difficulty**: 极高
- **Files**: server/api/routers/posts.ts, components/posts.tsx, lib/subscription.ts, app/api/webhooks/stripe/route.ts, utils/supabase/admin.ts, config/subscriptions.ts, app/(dashboard)/dashboard/page.tsx, app/(dashboard)/dashboard/settings/page.tsx
- **Chain**:
  - R1: Free plan "limited to 3 posts" has zero enforcement, posts router + component don't check
  - R2: After limit added, invoice.payment_succeeded missing from relevantEvents breaks billing cycle sync
  - R3: Admin supabase client uses anon key not service_role key
  - R4: Settings toggles (notification/language/font) purely cosmetic, no persistence
  - R5: Edge cases - concurrent post creation race, subscription boundary edge

## Bug 2: (TBD)
- **Status**: 🔜 AVAILABLE

## Bug 3: (TBD)
- **Status**: 🔜 AVAILABLE
