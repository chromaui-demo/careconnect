/** "active" → "Active", "in_progress" → "In progress": status words from the API, sentence case. */
export function sentenceCase(s: string): string {
  const words = s.replace(/[-_]/g, ' ').trim().toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

const mediumDate = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium' });

/** "Oct 13, 2026": dates in tables read the same on every page. */
export function shortDate(iso: string): string {
  return mediumDate.format(new Date(iso));
}
