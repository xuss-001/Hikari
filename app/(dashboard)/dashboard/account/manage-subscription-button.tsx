'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Loader2 } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import { useStripePortal } from '@/hooks/use-stripe-portal';

interface ManageSubscriptionButtonProps {
  className?: string;
}

export function ManageSubscriptionButton({
  className
}: ManageSubscriptionButtonProps) {
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();
  const { openPortal } = useStripePortal();

  const handleManageSubscription = async () => {
    setIsLoading(true);
    try {
      const { portalUrl, errorRedirect } = await openPortal('/dashboard/account');

      if (errorRedirect) {
        toast({
          title: 'Error',
          description: 'Failed to open subscription management.',
          variant: 'destructive'
        });
        return;
      }

      if (portalUrl) {
        window.location.href = portalUrl;
      }
    } catch (error) {
      console.error('Error managing subscription:', error);
      toast({
        title: 'Error',
        description:
          'Failed to open subscription management. Please try again.',
        variant: 'destructive'
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Button
      onClick={handleManageSubscription}
      disabled={isLoading}
      className={className}
    >
      {isLoading ? (
        <>
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          Loading...
        </>
      ) : (
        'Manage Subscription'
      )}
    </Button>
  );
}
