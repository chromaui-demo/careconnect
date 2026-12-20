import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';

export type SaveStatusKind = 'idle' | 'saving' | 'saved' | 'error';

export interface FieldSaveInfo {
  label: string;
  section: string;
  status: SaveStatusKind;
  /** The field holds text the server has not confirmed. */
  dirty: boolean;
}

type Report = (id: string, info: FieldSaveInfo | null) => void;

const ReportContext = createContext<Report | null>(null);
const FieldsContext = createContext<Record<string, FieldSaveInfo>>({});

/** Collects every autosaving field's state so review and sign can refuse unsaved work. */
export function SaveTrackerProvider({ children }: { children: ReactNode }) {
  const [fields, setFields] = useState<Record<string, FieldSaveInfo>>({});
  const report = useCallback((id: string, info: FieldSaveInfo | null) => {
    setFields((prev) => {
      const current = prev[id];
      if (!info) {
        if (!current) return prev;
        const next = { ...prev };
        delete next[id];
        return next;
      }
      if (
        current &&
        current.status === info.status &&
        current.dirty === info.dirty &&
        current.label === info.label &&
        current.section === info.section
      )
        return prev;
      return { ...prev, [id]: info };
    });
  }, []);
  return (
    <ReportContext.Provider value={report}>
      <FieldsContext.Provider value={fields}>{children}</FieldsContext.Provider>
    </ReportContext.Provider>
  );
}

/** The stable reporter fields call; null outside a provider. */
export function useSaveReporter() {
  return useContext(ReportContext);
}

/** Fields that are saving, failed, or hold unconfirmed edits. */
export function useUnsavedFields() {
  const fields = useContext(FieldsContext);
  return useMemo(
    () =>
      Object.entries(fields)
        .filter(([, f]) => f.dirty || f.status === 'saving' || f.status === 'error')
        .map(([id, f]) => ({ id, ...f })),
    [fields],
  );
}
