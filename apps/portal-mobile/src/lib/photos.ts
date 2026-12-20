import type { ImageSourcePropType } from 'react-native';

// Licensed stand-in photographs, bundled locally so screens and snapshots are
// deterministic. Each file has a .json sidecar next to it recording source,
// photographer and licence. The people pictured are not the fictional
// clinicians named in CareConnect demo data; photos are only matched to those
// demo names, and everyone else gets an initials avatar.
const CLINICIANS: Record<string, ImageSourcePropType> = {
  'maya chen': require('../../assets/photos/dr-maya-chen.jpg'),
  'samuel okafor': require('../../assets/photos/dr-samuel-okafor.jpg'),
  'priya raman': require('../../assets/photos/dr-priya-raman.jpg'),
};

export const clinicLobby: ImageSourcePropType = require('../../assets/photos/clinic-lobby.jpg');

/** The stand-in photo for a demo clinician ("Dr. Maya Chen"), or undefined for anyone else. */
export function clinicianPhoto(name: string | undefined): ImageSourcePropType | undefined {
  if (!name) return undefined;
  const key = name
    .replace(/^dr\.?\s+/i, '')
    .replace(/,.*$/, '')
    .trim()
    .toLowerCase();
  return CLINICIANS[key];
}
