/** Turns an API or network failure into a sentence a patient can act on. */
export function errorMessage(e: unknown, fallback = 'Something went wrong. Try again.'): string {
  if (e instanceof TypeError) return 'We couldn’t reach CareConnect. Check your connection and try again.';
  if (e instanceof Error && e.message.trim()) return e.message;
  return fallback;
}
