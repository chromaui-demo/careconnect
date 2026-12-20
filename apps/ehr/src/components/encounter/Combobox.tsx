import clsx from 'clsx';
import { useId, useMemo, useState, type KeyboardEvent } from 'react';
import { SearchIcon } from './icons';

export interface ComboboxOption {
  value: string;
  label: string;
  /** Secondary text, e.g. specimen or strengths. */
  detail?: string;
  /** Extra words that match a search. */
  keywords?: string[];
}

export interface ComboboxProps {
  id: string;
  label: string;
  options: ComboboxOption[];
  /** The chosen option's value, or empty. */
  value: string;
  onChange: (value: string) => void;
  error?: string;
  hint?: string;
  disabled?: boolean;
  placeholder?: string;
  maxResults?: number;
}

function matches(option: ComboboxOption, query: string) {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return [option.label, option.value, ...(option.keywords ?? [])].some((t) => t.toLowerCase().includes(q));
}

/**
 * Search-and-pick field (ARIA combobox with a listbox). Typing filters; arrow
 * keys move; Enter picks; Escape closes. Only listed options can be chosen.
 */
export function Combobox({
  id,
  label,
  options,
  value,
  onChange,
  error,
  hint,
  disabled,
  placeholder,
  maxResults = 8,
}: ComboboxProps) {
  const selected = options.find((o) => o.value === value);
  const [query, setQuery] = useState(selected?.label ?? '');
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const listId = `${id}-listbox`;
  const messageId = useId();

  const results = useMemo(
    () => options.filter((o) => matches(o, query)).slice(0, maxResults),
    [options, query, maxResults],
  );

  // Keep the visible text in step when the parent clears or sets the value.
  const [prevValue, setPrevValue] = useState(value);
  if (prevValue !== value) {
    setPrevValue(value);
    if (value) setQuery(options.find((o) => o.value === value)?.label ?? '');
    else if (selected === undefined && prevValue && query === options.find((o) => o.value === prevValue)?.label)
      setQuery('');
  }

  const pick = (option: ComboboxOption) => {
    setPrevValue(option.value);
    setQuery(option.label);
    onChange(option.value);
    setOpen(false);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!open) setOpen(true);
      setActiveIndex((i) => Math.min(i + 1, results.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((i) => Math.max(i - 1, 0));
    } else if (e.key === 'Enter') {
      if (open && results[activeIndex]) {
        e.preventDefault();
        pick(results[activeIndex]);
      }
    } else if (e.key === 'Escape') {
      if (open) {
        e.preventDefault();
        setOpen(false);
      }
    }
  };

  const showList = open && !disabled;
  const activeId = showList && results[activeIndex] ? `${id}-option-${activeIndex}` : undefined;

  return (
    <div className="cc-input-wrapper cc-enc-combobox">
      <label htmlFor={id} className="cc-input__label">
        {label}
      </label>
      <div className={clsx('cc-input__container', error && 'cc-input__container--error')}>
        <span className="cc-input__icon">
          <SearchIcon size={16} />
        </span>
        <input
          id={id}
          className="cc-input"
          role="combobox"
          aria-expanded={showList}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={activeId}
          aria-invalid={error ? true : undefined}
          aria-describedby={error || hint ? messageId : undefined}
          autoComplete="off"
          placeholder={placeholder}
          disabled={disabled}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setActiveIndex(0);
            setOpen(true);
            if (value) {
              setPrevValue('');
              onChange('');
            }
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => setOpen(false)}
          onKeyDown={onKeyDown}
        />
      </div>
      <ul id={listId} role="listbox" aria-label={label} className="cc-enc-combobox__list" hidden={!showList}>
        {results.length === 0 ? (
          <li className="cc-enc-combobox__empty" role="presentation">
            No matches. Check the spelling or search by another name.
          </li>
        ) : (
          results.map((o, i) => (
            <li
              key={o.value}
              id={`${id}-option-${i}`}
              role="option"
              aria-selected={o.value === value}
              className={clsx('cc-enc-combobox__option', i === activeIndex && 'cc-enc-combobox__option--active')}
              onMouseDown={(e) => {
                e.preventDefault();
                pick(o);
              }}
              onMouseEnter={() => setActiveIndex(i)}
            >
              <span className="cc-enc-combobox__label">{o.label}</span>
              {o.detail && <span className="cc-enc-combobox__detail">{o.detail}</span>}
            </li>
          ))
        )}
      </ul>
      {error ? (
        <span id={messageId} className="cc-input__error">
          {error}
        </span>
      ) : hint ? (
        <span id={messageId} className="cc-input__hint">
          {hint}
        </span>
      ) : null}
    </div>
  );
}
