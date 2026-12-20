import { useCallback, useEffect, useRef, useState } from 'react';
import { useSaveReporter, type SaveStatusKind } from './saveTracker';

export interface UseAutosaveOptions {
  /** Stable id used to report this field's state to the save tracker. */
  id: string;
  label: string;
  section: string;
  /** The value the server last returned. */
  value: string;
  onSave: (value: string) => Promise<void>;
  /** Save this long after typing stops, in ms. 0 saves only on blur. */
  debounceMs?: number;
}

/**
 * Autosave for one chart field. Saves only when the text differs from what the
 * server last confirmed, keeps the typed text when a save fails, and adopts
 * new server values (for example from the scribe) while the field is clean.
 */
export function useAutosave({ id, label, section, value, onSave, debounceMs = 2000 }: UseAutosaveOptions) {
  const [draft, setDraft] = useState(value);
  const [status, setStatus] = useState<SaveStatusKind>('idle');
  const [savedAt, setSavedAt] = useState<Date | null>(null);
  const [error, setError] = useState<string | null>(null);
  const saved = useRef(value);
  const draftRef = useRef(value);
  const inflight = useRef(false);
  const again = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const onSaveRef = useRef(onSave);
  onSaveRef.current = onSave;
  const report = useSaveReporter();

  useEffect(() => {
    if (draftRef.current === saved.current && !inflight.current) {
      saved.current = value;
      draftRef.current = value;
      setDraft(value);
    } else {
      saved.current = value;
    }
  }, [value]);

  const commit = useCallback(async () => {
    if (timer.current) {
      clearTimeout(timer.current);
      timer.current = null;
    }
    if (inflight.current) {
      again.current = true;
      return;
    }
    const next = draftRef.current;
    if (next === saved.current) return;
    inflight.current = true;
    setStatus('saving');
    setError(null);
    try {
      await onSaveRef.current(next);
      saved.current = next;
      setSavedAt(new Date());
      setStatus('saved');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Request failed');
      setStatus('error');
    } finally {
      inflight.current = false;
    }
    if (again.current) {
      again.current = false;
      if (draftRef.current !== saved.current) void commit();
    }
  }, []);

  const change = useCallback(
    (next: string) => {
      draftRef.current = next;
      setDraft(next);
      if (timer.current) clearTimeout(timer.current);
      if (debounceMs > 0) timer.current = setTimeout(() => void commit(), debounceMs);
    },
    [commit, debounceMs],
  );

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  const dirty = draft !== saved.current;
  useEffect(() => {
    report?.(id, { label, section, status, dirty });
  }, [report, id, label, section, status, dirty]);
  useEffect(() => () => report?.(id, null), [report, id]);

  return { draft, change, commit, status, savedAt, error, dirty };
}
