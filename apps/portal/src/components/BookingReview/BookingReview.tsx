import { Alert, AreaSign, Button } from '@careconnect/design-system';
import { anchorLink, type LinkRenderer } from '../../lib/links';
import { visitFigures } from '../../lib/time';
import '../../styles/shared.css';
import './BookingReview.css';

export interface BookingReviewProps {
  serviceMode: 'in-person' | 'virtual';
  /** Clinic name, or "Video visit". */
  place: string;
  reason: string;
  /** ISO start time, or null when no valid future time is chosen. */
  slotTime: string | null;
  patientName: string;
  /** Where each "Change" link goes: back to the step that collects it, keeping every choice. */
  changeLinks: { visit: string; time: string; patient: string };
  /** Values still needed before the visit can be confirmed. */
  missing: { label: string; to: string }[];
  /** Why the last confirm failed. Choices stay on the page and the patient can retry. */
  error: string | null;
  loading: boolean;
  onConfirm: () => void;
  onBack: () => void;
  onDismissError: () => void;
  renderLink?: LinkRenderer;
  timeZone?: string;
}

/**
 * Step 4 of booking (CC-102): the date, time and visit type are shown large before anything is
 * submitted, and a failed request keeps every choice in place with a retry.
 */
export function BookingReview({
  serviceMode,
  place,
  reason,
  slotTime,
  patientName,
  changeLinks,
  missing,
  error,
  loading,
  onConfirm,
  onBack,
  onDismissError,
  renderLink = anchorLink,
  timeZone,
}: BookingReviewProps) {
  const virtual = serviceMode === 'virtual';
  const start = slotTime ? new Date(slotTime) : null;
  const f = start ? visitFigures(start, timeZone) : null;
  const longDate = start ? new Intl.DateTimeFormat('en-US', { timeZone, dateStyle: 'full' }).format(start) : '';

  // Inside the review list each group may hold only dt and dd elements, so there the link
  // goes in a second dd; elsewhere a span.
  const change = (to: string, what: string, Wrapper: 'span' | 'dd' = 'span') => (
    <Wrapper className="portal-review__change">
      {renderLink({
        href: to,
        className: 'portal-review__change-link',
        children: (
          <>
            Change<span className="portal-sr-only"> {what}</span>
          </>
        ),
      })}
    </Wrapper>
  );

  return (
    <div className="portal-review cc-stack cc-stack--lg">
      {missing.length > 0 && (
        <Alert variant="warning" title="Before you confirm, add:">
          <ul className="portal-missing">
            {missing.map((m) => (
              <li key={m.label}>{renderLink({ href: m.to, children: m.label })}</li>
            ))}
          </ul>
        </Alert>
      )}

      {error && (
        <Alert
          variant="error"
          title="Booking not confirmed"
          onDismiss={onDismissError}
          action={
            <Button size="sm" variant="secondary" loading={loading} onClick={onConfirm}>
              Try again
            </Button>
          }
        >
          {error}
        </Alert>
      )}

      <section className="portal-review__sign" aria-labelledby="portal-review-title">
        <header className="portal-review__band">
          <h2 id="portal-review-title" className="portal-review__title">
            Your visit
          </h2>
        </header>

        <div className="portal-review__when">
          {f && start ? (
            <time dateTime={slotTime!} className="portal-review__time">
              <span className="portal-sr-only">
                {longDate}, {f.time} {f.period}
              </span>
              <span aria-hidden className="portal-review__day">
                {f.weekday} {f.month} {f.day}
              </span>
              <span aria-hidden className="portal-review__clock">
                {f.time}
                <span className="portal-review__period">
                  {f.period} {f.zone}
                </span>
              </span>
            </time>
          ) : (
            <p className="portal-review__unset">No time chosen</p>
          )}
          {change(changeLinks.time, 'time')}
        </div>

        <dl className="portal-review__rows">
          <div className="portal-review__row">
            <dt>Visit type</dt>
            <dd className="portal-review__type">
              <AreaSign area={virtual ? 'clinical' : 'frontdesk'} size="sm" aria-hidden />
              {`${virtual ? 'Virtual' : 'In person'} · ${place}`}
            </dd>
            {change(changeLinks.visit, 'visit type', 'dd')}
          </div>
          <div className="portal-review__row">
            <dt>Reason</dt>
            <dd>{reason || 'Not chosen'}</dd>
            {change(changeLinks.visit, 'reason', 'dd')}
          </div>
          <div className="portal-review__row">
            <dt>Patient</dt>
            <dd>{patientName || 'Not entered'}</dd>
            {change(changeLinks.patient, 'patient', 'dd')}
          </div>
        </dl>
      </section>

      <div className="portal-actions">
        <Button variant="ghost" onClick={onBack}>
          Back
        </Button>
        <Button variant="primary" size="lg" loading={loading} disabled={missing.length > 0} onClick={onConfirm}>
          Confirm visit
        </Button>
      </div>
    </div>
  );
}
