import { useEffect, useRef, useState } from 'react';
import { Button } from '@careconnect/design-system';

export interface UndoNotice {
  id: string;
  message: string;
  onUndo: () => Promise<void>;
}

/**
 * Confirmation with an Undo action that stays for 10 seconds. The design-system
 * toast has no action slot, so the front desk uses this bar for reversible steps.
 */
export function UndoBar({ notice, onDone }: { notice: UndoNotice | null; onDone: () => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const hovered = useRef(false);

  useEffect(() => {
    setError('');
    setBusy(false);
    if (!notice) return;
    let timer = 0;
    // Hold the notice while the pointer or focus is on it, so Undo can't vanish mid-reach.
    const tick = () => {
      if (hovered.current) timer = window.setTimeout(tick, 2000);
      else onDone();
    };
    timer = window.setTimeout(tick, 10_000);
    return () => window.clearTimeout(timer);
  }, [notice, onDone]);

  if (!notice) return null;

  const undo = async () => {
    setBusy(true);
    setError('');
    try {
      await notice.onUndo();
      onDone();
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : 'Undo failed. Change the status from the visit page.');
      setBusy(false);
    }
  };

  return (
    <div
      className="cc-undo-bar"
      role="status"
      onMouseEnter={() => (hovered.current = true)}
      onMouseLeave={() => (hovered.current = false)}
      onFocus={() => (hovered.current = true)}
      onBlur={() => (hovered.current = false)}
    >
      <span className="cc-undo-bar__message">{error || notice.message}</span>
      {!error && (
        <Button size="sm" variant="secondary" loading={busy} onClick={undo}>
          Undo
        </Button>
      )}
      <button type="button" className="cc-undo-bar__dismiss" onClick={onDone} aria-label="Dismiss">
        <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
          <path d="M3 3l8 8M11 3l-8 8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      </button>
    </div>
  );
}
