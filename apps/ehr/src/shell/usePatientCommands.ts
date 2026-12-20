import { useCallback, useEffect, useState } from 'react';
import { api, type Patient } from '@careconnect/api-client';

const RECENT_KEY = 'cc-ehr-recent-patients';
const RECENT_LIMIT = 5;
const RESULT_LIMIT = 8;
const DEBOUNCE_MS = 200;

/** "MM/DD/YYYY" from an ISO date, without time-zone shifts. */
export function formatDob(iso: string) {
  const [y, m, d] = iso.slice(0, 10).split('-');
  return y && m && d ? `${m}/${d}/${y}` : iso;
}

function readRecent(): string[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(RECENT_KEY) ?? '[]');
    return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

/** Remembers a patient as recently opened on this device (ids only, no names). */
export function rememberPatient(id: string) {
  const next = [id, ...readRecent().filter((existing) => existing !== id)].slice(0, RECENT_LIMIT);
  try {
    localStorage.setItem(RECENT_KEY, JSON.stringify(next));
  } catch {
    // Storage unavailable: recents are a convenience only.
  }
}

/**
 * Patient search for the command palette. A query searches the patients API (name, MRN, phone
 * digits, date of birth); an empty query lists the patients recently opened on this device.
 */
export function usePatientCommands(open: boolean) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Patient[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const trimmed = query.trim();

  useEffect(() => {
    if (!open) setQuery('');
  }, [open]);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setError(false);
    const load = trimmed
      ? () => api.getPatients(trimmed).then((list) => list.slice(0, RESULT_LIMIT))
      : () =>
          Promise.all(readRecent().map((id) => api.getPatient(id).catch(() => null))).then((list) =>
            list.filter((p): p is Patient => Boolean(p)),
          );
    const timer = window.setTimeout(
      () => {
        setLoading(true);
        load()
          .then((list) => !cancelled && setResults(list))
          .catch(() => {
            if (cancelled) return;
            setResults([]);
            setError(true);
          })
          .finally(() => !cancelled && setLoading(false));
      },
      trimmed ? DEBOUNCE_MS : 0,
    );
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [open, trimmed]);

  const describe = useCallback(
    (p: Patient) => [p.mrn && `MRN ${p.mrn}`, `DOB ${formatDob(p.dateOfBirth)}`, p.phone].filter(Boolean).join(' · '),
    [],
  );

  return { query, setQuery, results, loading, error, describe, isRecent: !trimmed };
}
