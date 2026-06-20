'use client';

import { useCallback } from 'react';
import { createStripePortal } from '@/utils/stripe/server';
import { getErrorRedirect } from '@/utils/helpers';

export interface StripePortalResult {
  portalUrl: string | null;
  errorRedirect: string | null;
}

export function useStripePortal() {
  const openPortal = useCallback(
    async (
      currentPath: string
    ): Promise<StripePortalResult> => {
      const result = await createStripePortal(currentPath);

      if (typeof result !== 'string') {
        return {
          portalUrl: null,
          errorRedirect: getErrorRedirect(
            currentPath,
            'An unknown error occurred.',
            'Please try again later or contact a system administrator.'
          )
        };
      }

      if (result.startsWith('http')) {
        return { portalUrl: result, errorRedirect: null };
      }

      if (result.startsWith('/?error=')) {
        return { portalUrl: null, errorRedirect: result };
      }

      if (result.startsWith('/')) {
        return { portalUrl: result, errorRedirect: null };
      }

      return {
        portalUrl: null,
        errorRedirect: getErrorRedirect(
          currentPath,
          'An unknown error occurred.',
          'Please try again later or contact a system administrator.'
        )
      };
    },
    []
  );

  return { openPortal };
}
