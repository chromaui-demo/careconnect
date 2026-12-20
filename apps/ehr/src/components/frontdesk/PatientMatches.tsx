import { Link } from 'react-router-dom';
import type { Patient } from '@careconnect/api-client';
import { Button } from '@careconnect/design-system';
import { dobWithAge, fullName } from './format';
import './frontdesk.css';

/** Existing charts that may be the person being registered, so staff can reuse one instead of duplicating it. */
export function PatientMatches({
  matches,
  selectedId,
  onSelect,
  selectLabel = 'Use this patient',
  openInNewTab = false,
  showViewLink = true,
}: {
  matches: Patient[];
  selectedId?: string;
  onSelect?: (patient: Patient) => void;
  selectLabel?: string;
  openInNewTab?: boolean;
  /** Off when the select action already opens the chart. */
  showViewLink?: boolean;
}) {
  return (
    <ul className="cc-match-list">
      {matches.map((p) => (
        <li key={p.id} className="cc-match-list__item" data-selected={selectedId === p.id || undefined}>
          <div className="cc-match-list__who">
            <span className="cc-match-list__name">{fullName(p)}</span>
            <span className="cc-match-list__meta">
              {p.mrn ? `${p.mrn} · ` : ''}DOB {dobWithAge(p.dateOfBirth)}
              {p.phone ? ` · ${p.phone}` : ''}
            </span>
          </div>
          <div className="cc-match-list__actions">
            {showViewLink && (
              <Link
                className="cc-frontdesk__text-link"
                to={`/patient/${p.id}`}
                {...(openInNewTab ? { target: '_blank', rel: 'noreferrer' } : {})}
              >
                View chart<span className="cc-visually-hidden"> for {fullName(p)}</span>
              </Link>
            )}
            {onSelect && (
              <Button
                size="sm"
                variant={selectedId === p.id ? 'primary' : 'secondary'}
                aria-pressed={selectedId === p.id}
                onClick={() => onSelect(p)}
              >
                {selectedId === p.id ? 'Selected' : selectLabel}
                <span className="cc-visually-hidden">: {fullName(p)}</span>
              </Button>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}
