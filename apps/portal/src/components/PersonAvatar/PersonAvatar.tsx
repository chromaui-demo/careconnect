import clsx from 'clsx';
import { clinicianPhoto, initials } from '../../lib/clinicians';
import './PersonAvatar.css';

export interface PersonAvatarProps {
  name: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  /** Hue for the initials disc. Patients are lilac, care teams mint. */
  tone?: 'messages' | 'frontdesk' | 'clinical';
  /** Look up a stand-in portrait for demo clinicians. */
  photo?: boolean;
  className?: string;
}

/**
 * A round avatar: a demo clinician's stand-in portrait when one exists, otherwise initials on a
 * soft hue. Decorative: always show the person's name beside it.
 */
export function PersonAvatar({ name, size = 'md', tone = 'messages', photo = false, className }: PersonAvatarProps) {
  const src = photo ? clinicianPhoto(name) : undefined;
  return (
    <span className={clsx('portal-avatar', `portal-avatar--${size}`, `portal-avatar--${tone}`, className)} aria-hidden>
      {src ? <img src={src} alt="" className="portal-avatar__img" /> : initials(name)}
    </span>
  );
}
