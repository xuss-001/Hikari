'use client';

import { useCallback } from 'react';
import { createStripePortal } from '@/utils/stripe/server';
import { getErrorRedirect } from '@/utils/helpers';

export type StripePortalResult =
  | {
      success: true;
      url: string;
    }
  | {
      success: false;
      errorRedirect: string;
      errorMessage: string;
    };

export function useStripePortal() {
  const openPortal = useCallback(
    async (currentPath: string): Promise<StripePortalResult> => {
      try {
        const result = await createStripePortal(currentPath);

        if (typeof result !== 'string') {
          return {
            success: false,
            errorRedirect: getErrorRedirect(
              currentPath,
              'An unknown error occurred.',
              'Please try again later or contact a system administrator.'
            ),
            errorMessage: 'An unknown error occurred.'
          };
        }

        if (result.startsWith('/?error=')) {
          const params = new URLSearchParams(result.split('?')[1]);
          const errorMessage =
            params.get('error_description') || 'An error occurred.';

          return {
            success: false,
            errorRedirect: result,
            errorMessage
          };
        }

        if (result.startsWith('http') || result.startsWith('/')) {
          return {
            success: true,
            url: result
          };
        }

        return {
          success: false,
          errorRedirect: getErrorRedirect(
            currentPath,
            'An unknown error occurred.',
            'Please try again later or contact a system administrator.'
          ),
          errorMessage: 'An unknown error occurred.'
        };
      } catch (error) {
        console.error('Error opening Stripe portal:', error);
        const message =
          error instanceof Error ? error.message : 'An unknown error occurred.';

        return {
          success: false,
          errorRedirect: getErrorRedirect(
            currentPath,
            message,
            'Please try again later or contact a system administrator.'
          ),
          errorMessage: message
        };
      }
    },
    []
  );

  return { openPortal };
}
