import { createClient } from '@/utils/supabase/server';
import { NextResponse } from 'next/server';
import { NextRequest } from 'next/server';
import { getErrorRedirect, getStatusRedirect } from '@/utils/helpers';
import { env } from '@/env.mjs';

function isNewUser(createdAt: string | null | undefined): boolean {
  if (!createdAt) return false;
  const created = new Date(createdAt).getTime();
  const now = Date.now();
  return now - created < env.OAUTH_NEW_USER_THRESHOLD_MS;
}

function buildFlowAwarePath(
  origin: string,
  basePath: string,
  flow: 'signin' | 'signup' | null
): string {
  const path = `${origin}${basePath}`;
  if (flow === 'signup') {
    return `${path}?flow=signup`;
  }
  return path;
}

export async function GET(request: NextRequest) {
  // The `/auth/callback` route is required for the server-side auth flow implemented
  // by the `@supabase/ssr` package. It exchanges an auth code for the user's session.
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get('code');
  const flow = requestUrl.searchParams.get('flow') as 'signin' | 'signup' | null;

  if (code) {
    const supabase = createClient();

    const { error, data } = await supabase.auth.exchangeCodeForSession(code);

    if (error) {
      // Preserve the flow context on error so the user doesn't lose their
      // sign-up vs sign-in context when they retry.
      const errorRedirectPath = buildFlowAwarePath(
        requestUrl.origin,
        '/signin',
        flow
      );
      return NextResponse.redirect(
        getErrorRedirect(
          errorRedirectPath,
          error.name,
          "Sorry, we weren't able to log you in. Please try again."
        )
      );
    }

    // Determine where to redirect based on flow and whether this is a new user
    if (flow === 'signup' && isNewUser(data.user?.created_at)) {
      // New user coming from the sign-up page: send them through pricing/onboarding
      return NextResponse.redirect(
        getStatusRedirect(
          `${requestUrl.origin}/pricing`,
          'Welcome!',
          'Choose a plan to get started with your new account.'
        )
      );
    }
  }

  // Default: existing user or sign-in flow → go to dashboard
  return NextResponse.redirect(
    getStatusRedirect(
      `${requestUrl.origin}/dashboard/account`,
      'Success!',
      'You are now signed in.'
    )
  );
}
