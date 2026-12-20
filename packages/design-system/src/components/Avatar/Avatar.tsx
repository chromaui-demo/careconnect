import clsx from 'clsx';
import './Avatar.css';

export interface AvatarProps {
  name: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  /** Photo URL. Without one the avatar shows initials on a service-hue tint chosen from the name. */
  src?: string;
  className?: string;
  /** Hide the avatar from assistive tech when the name is already shown or announced beside it. */
  decorative?: boolean;
}

function getInitials(name: string): string {
  return name
    .replace(/^(Dr|Mr|Mrs|Ms|Mx)\.?\s+/i, '')
    .split(/\s+/)
    .filter(Boolean)
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

const HUES = ['frontdesk', 'clinical', 'labs', 'billing', 'messages'] as const;

/** The same name always gets the same hue, so a person is recognisable from list to list. */
function getHueFromName(name: string): (typeof HUES)[number] {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return HUES[Math.abs(hash) % HUES.length];
}

export function Avatar({ name, size = 'md', src, className }: AvatarProps) {
  if (src) {
    return (
      <img src={src} alt={name} className={clsx('cc-avatar', 'cc-avatar--photo', `cc-avatar--${size}`, className)} />
    );
  }

  return (
    <span
      className={clsx('cc-avatar', `cc-avatar--${size}`, `cc-avatar--${getHueFromName(name)}`, className)}
      role="img"
      aria-label={name}
    >
      {getInitials(name)}
    </span>
  );
}

export function PatientAvatar({
  patient,
  size = 'md',
}: {
  patient: { firstName: string; lastName: string };
  size?: 'sm' | 'md' | 'lg' | 'xl';
}) {
  return <Avatar name={`${patient.firstName} ${patient.lastName}`} size={size} />;
}
