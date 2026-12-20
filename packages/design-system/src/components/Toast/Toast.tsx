import clsx from 'clsx';
import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react';
import { CloseGlyph, StatusGlyph } from '../Alert/StatusGlyph';
import './Toast.css';

export type ToastVariant = 'info' | 'success' | 'warning' | 'error';

export interface ToastItem {
  id: string;
  message: string;
  variant?: ToastVariant;
}

interface ToastContextValue {
  push: (message: string, variant?: ToastVariant) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export interface ToastProviderProps {
  children: ReactNode;
  /** How long a pushed toast stays, in milliseconds. Defaults to 4000. */
  duration?: number;
  /**
   * Toasts on screen from the first render. They stay until dismissed, which keeps stories and
   * screenshots deterministic.
   */
  initialToasts?: ToastItem[];
}

export function ToastProvider({ children, duration = 4000, initialToasts = [] }: ToastProviderProps) {
  const [toasts, setToasts] = useState<ToastItem[]>(initialToasts);
  const counter = useRef(0);

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const push = useCallback(
    (message: string, variant: ToastVariant = 'info') => {
      counter.current += 1;
      const id = `toast-${counter.current}`;
      setToasts((prev) => [...prev, { id, message, variant }]);
      window.setTimeout(() => dismiss(id), duration);
    },
    [dismiss, duration],
  );

  const value = useMemo(() => ({ push }), [push]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="cc-toast-stack" aria-live="polite">
        {toasts.map((t) => {
          const variant = t.variant ?? 'info';
          return (
            <div key={t.id} className={clsx('cc-toast', `cc-toast--${variant}`)} role="status">
              <span className="cc-toast__plate">
                <StatusGlyph tone={variant} size={18} />
              </span>
              <span className="cc-toast__message">{t.message}</span>
              <button type="button" className="cc-toast__dismiss" aria-label="Dismiss" onClick={() => dismiss(t.id)}>
                <CloseGlyph />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
}
