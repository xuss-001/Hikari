import { AvatarProps } from '@radix-ui/react-avatar';
import { Icons } from '@/components/icons';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { User } from '@/types/main';

interface UserAvatarProps extends AvatarProps {
  user: Pick<User, 'image' | 'name'>;
}

function getInitials(name: string | null | undefined): string {
  if (!name) return '';
  return name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

export function UserAvatar({ user, ...props }: UserAvatarProps) {
  const initials = getInitials(user?.name);
  const fallbackText = user?.name || 'User';

  return (
    <Avatar {...props}>
      {user.image ? (
        <AvatarImage alt="Picture" src={user.image} />
      ) : (
        <AvatarFallback>
          <span className="sr-only">{fallbackText}</span>
          {initials || <Icons.user className="size-4" />}
        </AvatarFallback>
      )}
    </Avatar>
  );
}
