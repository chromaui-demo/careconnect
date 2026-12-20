const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform);
export const SEARCH_SHORTCUT = isMac ? '⌘K' : 'Ctrl+K';

/** The search pill at the top of every page: opens the command palette. */
export function SearchButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      className="ehr-search-button"
      aria-label={`Search patients and pages (${SEARCH_SHORTCUT})`}
      aria-keyshortcuts={isMac ? 'Meta+K' : 'Control+K'}
      onClick={onClick}
    >
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden>
        <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="1.75" />
        <path d="M20 20l-3.5-3.5" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
      </svg>
      <span className="ehr-search-button__label">Search patients, MRN or date of birth</span>
      <kbd className="ehr-search-button__kbd" aria-hidden>
        {SEARCH_SHORTCUT}
      </kbd>
    </button>
  );
}
