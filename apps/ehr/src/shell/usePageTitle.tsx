import { useEffect, useLayoutEffect, type ReactNode } from 'react';

export const APP_TITLE = 'CareConnect EHR';

/** Formats a page title as "<title> — CareConnect EHR". */
export function formatPageTitle(title?: string | null) {
  return title ? `${title} — ${APP_TITLE}` : APP_TITLE;
}

/**
 * Sets `document.title` while the calling page is mounted. Pass `undefined` while data loads to
 * keep the previous title, e.g. `usePageTitle(patient && `${patient.firstName} ${patient.lastName} · Encounter`)`.
 */
export function usePageTitle(title: string | null | undefined | false) {
  useEffect(() => {
    if (!title) return;
    document.title = formatPageTitle(title);
  }, [title]);
}

/**
 * Route wrapper that sets the route's title. It runs as a layout effect, before the page's own
 * effects, so a page that calls `usePageTitle` with a more specific title (a patient name) wins.
 */
export function PageTitle({ title, children }: { title: string; children: ReactNode }) {
  useLayoutEffect(() => {
    document.title = formatPageTitle(title);
  }, [title]);
  return <>{children}</>;
}
