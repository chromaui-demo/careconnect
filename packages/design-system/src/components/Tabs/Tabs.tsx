import clsx from 'clsx';
import {
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type HTMLAttributes,
  type KeyboardEvent,
  type ReactNode,
} from 'react';
import './Tabs.css';

export interface TabItem {
  id: string;
  label: string;
  count?: number;
}

export interface TabsProps {
  tabs: TabItem[];
  activeTab: string;
  onChange: (tabId: string) => void;
  variant?: 'default' | 'pills';
  /** Accessible name of the tab list, e.g. "Encounter sections". */
  label?: string;
  /**
   * Pairs each tab with its `TabPanel` (`aria-controls` / `aria-labelledby`). Pass the same value
   * to the panels' `idPrefix`, together with their `tabId`.
   */
  idPrefix?: string;
}

export function tabElementIds(idPrefix: string, tabId: string) {
  return { tab: `${idPrefix}-tab-${tabId}`, panel: `${idPrefix}-panel-${tabId}` };
}

export function Tabs({ tabs, activeTab, onChange, variant = 'default', label, idPrefix }: TabsProps) {
  const listRef = useRef<HTMLDivElement>(null);
  const autoPrefix = useId();
  const prefix = idPrefix ?? autoPrefix;
  const activeIndex = Math.max(
    0,
    tabs.findIndex((t) => t.id === activeTab),
  );
  const activeId = tabs[activeIndex]?.id;
  // The indicator slides between tabs. It mounts only once measured, so the first paint never animates.
  const [indicator, setIndicator] = useState<{ left: number; width: number } | null>(null);

  useLayoutEffect(() => {
    const list = listRef.current;
    if (!list || activeId === undefined) return;
    const measure = () => {
      const tab = list.querySelector<HTMLElement>(`[data-tab-id="${CSS.escape(activeId)}"]`);
      if (!tab) return;
      setIndicator((prev) =>
        prev && prev.left === tab.offsetLeft && prev.width === tab.offsetWidth
          ? prev
          : { left: tab.offsetLeft, width: tab.offsetWidth },
      );
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(measure);
    observer.observe(list);
    list.querySelectorAll('[role="tab"]').forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [activeId, tabs]);

  const focusTab = (index: number) => {
    const next = tabs[(index + tabs.length) % tabs.length];
    if (!next) return;
    onChange(next.id);
    listRef.current?.querySelector<HTMLButtonElement>(`[data-tab-id="${CSS.escape(next.id)}"]`)?.focus();
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const keys: Record<string, () => void> = {
      ArrowRight: () => focusTab(activeIndex + 1),
      ArrowLeft: () => focusTab(activeIndex - 1),
      Home: () => focusTab(0),
      End: () => focusTab(tabs.length - 1),
    };
    const action = keys[event.key];
    if (!action) return;
    event.preventDefault();
    action();
  };

  return (
    <div
      ref={listRef}
      className={clsx('cc-tabs', `cc-tabs--${variant}`)}
      role="tablist"
      aria-label={label}
      onKeyDown={onKeyDown}
    >
      {tabs.map((tab, index) => {
        const selected = index === activeIndex;
        const ids = tabElementIds(prefix, tab.id);
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            id={ids.tab}
            data-tab-id={tab.id}
            aria-selected={selected}
            aria-controls={idPrefix ? ids.panel : undefined}
            tabIndex={selected ? 0 : -1}
            className={clsx('cc-tabs__tab', selected && 'cc-tabs__tab--active')}
            onClick={() => onChange(tab.id)}
          >
            <span className="cc-tabs__inner">
              {tab.label}
              {tab.count !== undefined && <span className="cc-tabs__count">{tab.count}</span>}
            </span>
          </button>
        );
      })}
      {indicator && (
        <span
          className="cc-tabs__indicator"
          aria-hidden
          style={{ transform: `translateX(${indicator.left}px)`, width: indicator.width }}
        />
      )}
    </div>
  );
}

export interface TabPanelProps extends HTMLAttributes<HTMLDivElement> {
  active: boolean;
  children: ReactNode;
  /** Same value as the `Tabs` `idPrefix`; with `tabId` it links the panel to its tab. */
  idPrefix?: string;
  /** Id of the tab that shows this panel. */
  tabId?: string;
}

export function TabPanel({ active, children, idPrefix, tabId, ...props }: TabPanelProps) {
  if (!active) return null;
  const ids = idPrefix && tabId ? tabElementIds(idPrefix, tabId) : undefined;
  return (
    <div role="tabpanel" id={ids?.panel} aria-labelledby={ids?.tab} tabIndex={0} {...props}>
      {children}
    </div>
  );
}
