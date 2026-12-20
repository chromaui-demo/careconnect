import mayaChen from '../assets/photos/dr-maya-chen.jpg';
import priyaRaman from '../assets/photos/dr-priya-raman.jpg';
import samuelOkafor from '../assets/photos/dr-samuel-okafor.jpg';

/**
 * Portraits for the fictional clinicians in CareConnect demo data. The photos are licensed stand-ins
 * (see the .jpg.json sidecars): the people pictured are not the named clinicians. Anyone not listed
 * here gets an initials avatar instead of a photo.
 */
const PORTRAITS: Record<string, string> = {
  'maya chen': mayaChen,
  'samuel okafor': samuelOkafor,
  'priya raman': priyaRaman,
};

/** "Dr. Maya Chen" → "Maya Chen": the name without a leading title or trailing credentials. */
export function plainName(name: string): string {
  return name
    .replace(/^(dr|doctor|nurse|np|pa)\.?\s+/i, '')
    .replace(/,.*$/, '')
    .trim();
}

/** The stand-in portrait for a demo clinician, matched on the full name, or undefined. */
export function clinicianPhoto(name: string | undefined | null): string | undefined {
  if (!name) return undefined;
  return PORTRAITS[plainName(name).toLowerCase()];
}

/** "Dr. Maya Chen" → "Dr. Chen"; names without a title stay as they are. */
export function shortClinicianName(name: string): string {
  const title = name.match(/^(dr|doctor)\.?\s+/i);
  if (!title) return name;
  const parts = plainName(name).split(/\s+/);
  return `Dr. ${parts[parts.length - 1]}`;
}

/** Up to two initials for an avatar. */
export function initials(name: string): string {
  return plainName(name)
    .split(/\s+/)
    .filter(Boolean)
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

/**
 * What the fictional demo clinicians practise: the story fixtures' clinicians and the API seed's
 * rendering providers. Anyone else is shown without a specialty rather than with an invented one.
 */
const SPECIALTIES: Record<string, string> = {
  'maya chen': 'Family medicine',
  'samuel okafor': 'Cardiology',
  'priya raman': 'Endocrinology',
};

/** The demo clinician's specialty, sentence case ("Cardiology"), or undefined. */
export function clinicianSpecialty(name: string | undefined | null): string | undefined {
  if (!name) return undefined;
  return SPECIALTIES[plainName(name).toLowerCase()];
}
