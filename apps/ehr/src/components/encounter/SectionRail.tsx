import clsx from 'clsx';
import { useRef, type KeyboardEvent } from 'react';
import { CheckIcon, ErrorIcon } from './icons';
import { SECTION_GROUPS, type SectionId } from './sections';

export interface SectionMark {
  complete?: boolean;
  /** Shown instead of a check, e.g. the number of orders. */
  count?: number;
  /** A save failed or something needs attention here. */
  attention?: boolean;
}

export interface SectionRailProps {
  /** The open section, or null when none is shown (e.g. during review). */
  active: SectionId | null;
  onSelect: (id: SectionId) => void;
  marks: Partial<Record<SectionId, SectionMark>>;
}

/**
 * Grouped chart navigation. A list of buttons with aria-current; arrow keys,
 * Home and End move between sections.
 */
export function SectionRail({ active, onSelect, marks }: SectionRailProps) {
  const listRef = useRef<HTMLElement>(null);

  const onKeyDown = (e: KeyboardEvent<HTMLElement>) => {
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) return;
    const buttons = Array.from(listRef.current?.querySelectorAll<HTMLButtonElement>('.cc-enc-rail__item') ?? []);
    const index = buttons.indexOf(document.activeElement as HTMLButtonElement);
    if (index === -1) return;
    e.preventDefault();
    const next =
      e.key === 'Home'
        ? 0
        : e.key === 'End'
          ? buttons.length - 1
          : (index + (e.key === 'ArrowDown' ? 1 : -1) + buttons.length) % buttons.length;
    buttons[next].focus();
  };

  return (
    <nav ref={listRef} className="cc-enc-rail" aria-label="Chart sections" onKeyDown={onKeyDown}>
      {SECTION_GROUPS.map((group) => {
        const single = group.sections.length === 1;
        const headingId = `enc-rail-${group.label.replace(/\W+/g, '-').toLowerCase()}`;
        return (
          <div key={group.label} className="cc-enc-rail__group">
            {!single && (
              <p id={headingId} className="cc-enc-rail__heading">
                {group.label}
              </p>
            )}
            <ul className="cc-enc-rail__list" aria-labelledby={single ? undefined : headingId}>
              {group.sections.map((s) => {
                const mark = marks[s.id] ?? {};
                const current = s.id === active;
                return (
                  <li key={s.id}>
                    <button
                      type="button"
                      className={clsx('cc-enc-rail__item', current && 'cc-enc-rail__item--active')}
                      aria-current={current ? 'true' : undefined}
                      onClick={() => onSelect(s.id)}
                    >
                      <span className="cc-enc-rail__label">{s.label}</span>
                      {mark.attention ? (
                        <span className="cc-enc-rail__mark cc-enc-rail__mark--attention">
                          <ErrorIcon size={14} />
                          <span className="cc-visually-hidden">, needs attention</span>
                        </span>
                      ) : mark.count ? (
                        <span className="cc-enc-rail__count">
                          {mark.count}
                          <span className="cc-visually-hidden"> {mark.count === 1 ? 'item' : 'items'}</span>
                        </span>
                      ) : mark.complete ? (
                        <span className="cc-enc-rail__mark cc-enc-rail__mark--complete">
                          <CheckIcon size={14} />
                          <span className="cc-visually-hidden">, documented</span>
                        </span>
                      ) : null}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
    </nav>
  );
}
