'use client';

import { createClient } from '@/utils/supabase/client';
import { type Provider } from '@supabase/supabase-js';
import { getURL } from '@/utils/helpers';
import { redirectToPath } from './server';
import { AppRouterInstance } from 'next/dist/shared/lib/app-router-context.shared-runtime';

export async function handleRequest(
  e: React.FormEvent<HTMLFormElement>,
  requestFunc: (
    formData: FormData
  ) => Promise<string | null | undefined | void>,
  router: AppRouterInstance | null = null
): Promise<boolean | void> {
  // Prevent default form submission refresh
  e.preventDefault();

  const formData = new FormData(e.currentTarget);
  const redirectUrl = await requestFunc(formData);

  // Only navigate if a valid redirect URL was returned.
  // Functions like signInWithOAuth handle navigation themselves (e.g. OAuth redirect),
  // so they return void/null and we should NOT attempt an extra router.push.
  if (typeof redirectUrl === 'string' && redirectUrl.length > 0) {
    if (router) {
      // If client-side router is provided, use it to redirect
      return router.push(redirectUrl);
    } else {
      // Otherwise, redirect server-side
      return await redirectToPath(redirectUrl);
    }
  }
}

export type OAuthFlow = 'signin' | 'signup';

export async function signInWithOAuth(
  formData: FormData
): Promise<void> {
  const provider = String(formData.get('provider')).trim() as Provider;
  const flow = (formData.get('flow') as OAuthFlow) || 'signin';

  // Create client-side supabase client and call signInWithOAuth.
  // This function internally triggers a full-page navigation to the OAuth provider,
  // so we intentionally do not return a redirect URL.
  // We append the `flow` param to the callback URL so the callback route
  // can distinguish between sign-in and sign-up flows and handle new users appropriately.
  const supabase = createClient();
  const redirectURL = getURL(`/auth/callback?flow=${flow}`);
  await supabase.auth.signInWithOAuth({
    provider: provider,
    options: {
      redirectTo: redirectURL
    }
  });
}
