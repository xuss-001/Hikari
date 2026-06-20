'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { createStripePortal } from '@/utils/stripe/server';
import { Loader2 } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';

interface ManageSubscriptionButtonProps {
  className?: string;
}

export function ManageSubscriptionButton({
  className
}: ManageSubscriptionButtonProps) {
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  const handleManageSubscription = async () => {
    setIsLoading(true);
    try {
      const result = await createStripePortal('/dashboard/account');

      if (typeof result === 'string' && result.startsWith('http')) {
        window.location.href = result;
      } else if (typeof result === 'string' && result.startsWith('/')) {
        window.location.href = result;
      } else {
        toast({
          title: 'Error',
          description: 'Failed to open subscription management.',
          variant: 'destructive'
        });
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
