'use client';

import { useState } from 'react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { deleteAccount } from '@/utils/auth-helpers/account';
import { Loader2, Trash2 } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';

interface DeleteAccountDialogProps {
  userEmail: string;
}

export function DeleteAccountDialog({ userEmail }: DeleteAccountDialogProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [confirmText, setConfirmText] = useState('');
  const { toast } = useToast();

  const handleDeleteAccount = async () => {
    if (confirmText !== userEmail) {
      toast({
        title: 'Confirmation required',
        description: 'Please enter your email address to confirm.',
        variant: 'destructive'
      });
      return;
    }

    setIsLoading(true);
    try {
      const result = await deleteAccount();

      if (result.startsWith('/?error=')) {
        toast({
          title: 'Error',
          description: 'Account deletion failed. Please try again.',
          variant: 'destructive'
        });
      } else {
        toast({
          title: 'Account deleted',
          description: 'Your account has been successfully deleted.'
        });
        window.location.href = result;
      }
    } catch (error) {
      console.error('Error deleting account:', error);
      toast({
        title: 'Error',
        description: 'Account deletion failed. Please try again.',
        variant: 'destructive'
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AlertDialog open={isOpen} onOpenChange={setIsOpen}>
      <AlertDialogTrigger asChild>
        <Button variant="destructive" size="sm">
          <Trash2 className="mr-2 h-4 w-4" />
          Delete
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle className="text-red-600 dark:text-red-400">
            Delete Account
          </AlertDialogTitle>
          <AlertDialogDescription>
            This action is irreversible. All your data, including posts,
            subscription details, and personal information, will be permanently
            deleted.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <p className="text-sm font-medium">
              To confirm, type your email address below:
            </p>
            <p className="text-sm text-muted-foreground font-mono break-all">
              {userEmail}
            </p>
            <input
              type="email"
              value={confirmText}
              onChange={(e) => setConfirmText(e.target.value)}
              placeholder="Enter your email address"
              className="w-full px-3 py-2 border rounded-md bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-red-500 dark:border-zinc-700"
              disabled={isLoading}
            />
          </div>
          <div className="bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 rounded-md p-3">
            <p className="text-sm text-red-700 dark:text-red-300 font-medium">
              ⚠️ This action cannot be undone.
            </p>
            <p className="text-sm text-red-600 dark:text-red-400 mt-1">
              Your subscription will be canceled immediately, and all your data
              will be permanently deleted.
            </p>
          </div>
        </div>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isLoading}>Cancel</AlertDialogCancel>
          <AlertDialogAction
            onClick={(e) => {
              e.preventDefault();
              handleDeleteAccount();
            }}
            disabled={isLoading || confirmText !== userEmail}
            className="bg-red-600 hover:bg-red-700 focus:ring-red-500 text-white"
          >
            {isLoading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Deleting...
              </>
            ) : (
              'Delete Account'
            )}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
