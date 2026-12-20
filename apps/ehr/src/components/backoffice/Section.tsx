import type { ReactNode } from 'react';

export interface SectionProps {
  title: string;
  /** Short line beside the title: counts, date range, source. */
  meta?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
  id?: string;
}

/** A page section with its own h2, so pages never skip from h1 to h3. */
export function Section({ title, meta, actions, children, id }: SectionProps) {
  const headingId = id ? `${id}-title` : undefined;
  return (
    <section className="bo-section" aria-labelledby={headingId} id={id}>
      <div className="bo-section__header">
        <div>
          <h2 className="bo-section__title" id={headingId}>
            {title}
          </h2>
          {meta && <p className="bo-section__meta">{meta}</p>}
        </div>
        {actions && <div className="bo-toolbar__actions">{actions}</div>}
      </div>
      {children}
    </section>
  );
}

/** Stroke icons for pass/fail lists, drawn at 20px in the current colour. */
export function CheckIcon({ passed }: { passed: boolean }) {
  return (
    <svg
      className={`bo-checklist__icon ${passed ? 'bo-checklist__icon--pass' : 'bo-checklist__icon--fail'}`}
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <circle cx="10" cy="10" r="8" />
      {passed ? <path d="M6.5 10.5l2.3 2.3 4.7-5" /> : <path d="M7.5 7.5l5 5M12.5 7.5l-5 5" />}
    </svg>
  );
}
