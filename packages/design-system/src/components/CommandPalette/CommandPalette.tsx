import clsx from 'clsx';
import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { useDialogFocus } from '../../utils/focus';
import './CommandPalette.css';

export interface CommandItem {
  id: string;
  label: string;
  group: string;
  keywords?: string;
  /** Secondary line, e.g. date of birth and MRN for a patient. */
  description?: string;
  onSelect: () => void;
}

export interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  items: CommandItem[];
  placeholder?: string;
  footer?: ReactNode;
  /** Accessible name of the dialog and its search field. */
  label?: string;
  /** Called on every keystroke, for apps that search a server or filter items themselves. */
  onQueryChange?: (query: string) => void;
  /** Filter `items` by label, group and keywords. Turn off when the app already filtered them. */
  shouldFilter?: boolean;
  /** Shows a searching message under the results, e.g. while patients load. */
  loading?: boolean;
  emptyMessage?: string;
}

export function CommandPalette({
  open,
  onClose,
  items,
  placeholder = 'Search patients, actions, pages…',
  footer,
  label = 'Command palette',
  onQueryChange,
  shouldFilter = true,
  loading = false,
  emptyMessage = 'No matches',
}: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const dialogRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const listId = useId();
  const optionId = (index: number) => `${listId}-option-${index}`;

  useDialogFocus(dialogRef, open);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q || !shouldFilter) return items;
    return items.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.group.toLowerCase().includes(q) ||
        item.keywords?.toLowerCase().includes(q),
    );
  }, [items, query, shouldFilter]);

  // Results keep their group order, so keyboard order matches what is on screen.
  const groups = useMemo(() => [...new Set(filtered.map((i) => i.group))], [filtered]);
  const ordered = useMemo(() => groups.flatMap((g) => filtered.filter((i) => i.group === g)), [groups, filtered]);

  useEffect(() => {
    if (!open) {
      setQuery('');
      setActiveIndex(0);
    }
  }, [open]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query, items]);

  useEffect(() => {
    const option = listRef.current?.querySelector('[aria-selected="true"]');
    if (option && 'scrollIntoView' in option) option.scrollIntoView({ block: 'nearest' });
  }, [activeIndex]);

  if (!open) return null;

  const select = (item: CommandItem) => {
    onClose();
    item.onSelect();
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      onClose();
    } else if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActiveIndex((i) => Math.min(i + 1, ordered.length - 1));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActiveIndex((i) => Math.max(i - 1, 0));
    } else if (event.key === 'Home' && event.ctrlKey) {
      setActiveIndex(0);
    } else if (event.key === 'End' && event.ctrlKey) {
      setActiveIndex(ordered.length - 1);
    } else if (event.key === 'Enter' && ordered[activeIndex]) {
      event.preventDefault();
      select(ordered[activeIndex]);
    }
  };

  return (
    <div
      className="cc-command-palette-backdrop"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="presentation"
    >
      <div ref={dialogRef} className="cc-command-palette" role="dialog" aria-modal="true" aria-label={label}>
        <div className="cc-command-palette__search">
          <svg
            className="cc-command-palette__search-icon"
            viewBox="0 0 24 24"
            width="20"
            height="20"
            fill="none"
            aria-hidden="true"
            focusable="false"
          >
            <path
              d="M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13ZM15.5 15.5 21 21"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <input
            className="cc-command-palette__input"
            role="combobox"
            aria-label={label}
            aria-expanded={ordered.length > 0}
            aria-controls={listId}
            aria-autocomplete="list"
            aria-activedescendant={ordered[activeIndex] ? optionId(activeIndex) : undefined}
            autoComplete="off"
            spellCheck={false}
            placeholder={placeholder}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              onQueryChange?.(e.target.value);
            }}
            onKeyDown={onKeyDown}
          />
          <kbd className="cc-command-palette__esc">Esc</kbd>
        </div>
        <div ref={listRef} className="cc-command-palette__results" id={listId} role="listbox" aria-label="Results">
          {groups.map((group, groupIndex) => (
            <div key={group} role="group" aria-labelledby={`${listId}-group-${groupIndex}`}>
              <p className="cc-command-palette__group" id={`${listId}-group-${groupIndex}`}>
                {group}
              </p>
              {ordered.map((item, idx) =>
                item.group !== group ? null : (
                  <div
                    key={item.id}
                    id={optionId(idx)}
                    role="option"
                    aria-selected={idx === activeIndex}
                    className={clsx(
                      'cc-command-palette__item',
                      idx === activeIndex && 'cc-command-palette__item--active',
                    )}
                    onMouseMove={() => setActiveIndex(idx)}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => select(item)}
                  >
                    <span className="cc-command-palette__item-text">
                      <span className="cc-command-palette__item-label">{item.label}</span>
                      {item.description && (
                        <span className="cc-command-palette__item-description">{item.description}</span>
                      )}
                    </span>
                    {idx === activeIndex && (
                      <kbd className="cc-command-palette__enter" aria-hidden="true">
                        Enter
                      </kbd>
                    )}
                  </div>
                ),
              )}
            </div>
          ))}
        </div>
        <div className="cc-command-palette__status" role="status">
          {loading ? (
            <p className="cc-command-palette__empty">Searching…</p>
          ) : (
            ordered.length === 0 && <p className="cc-command-palette__empty">{emptyMessage}</p>
          )}
        </div>
        {footer && <footer className="cc-command-palette__footer">{footer}</footer>}
      </div>
    </div>
  );
}

export const sampleCommandItems: CommandItem[] = [
  {
    id: '1',
    group: 'Patients',
    label: 'Alice Smith',
    description: 'DOB 03/14/1986 · MRN A1B2C3D4',
    keywords: 'alice mrn',
    onSelect: () => {},
  },
  { id: '2', group: 'Patients', label: 'Search patient by MRN', onSelect: () => {} },
  { id: '3', group: 'Navigation', label: 'Go to tracking board', onSelect: () => {} },
  { id: '4', group: 'Navigation', label: 'Go to schedule', onSelect: () => {} },
  { id: '5', group: 'Actions', label: 'New walk-in', onSelect: () => {} },
  { id: '6', group: 'Actions', label: 'Create new appointment', onSelect: () => {} },
];
