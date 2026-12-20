import type { MessageThreadDetail } from '@careconnect/api-client';
import { PersonAvatar } from '../PersonAvatar';
import '../../styles/shared.css';

type PortalMessage = MessageThreadDetail['messages'][number];

export interface MessageThreadProps {
  /** The care-team member on the thread. */
  providerName: string;
  messages: PortalMessage[];
  /** IANA time zone for message times. Defaults to the browser's zone. */
  timeZone?: string;
}

/**
 * A conversation with the care team: their messages are lilac bubbles on the left beside their
 * avatar, the patient's own are evergreen bubbles on the right.
 */
export function MessageThread({ providerName, messages, timeZone }: MessageThreadProps) {
  const time = new Intl.DateTimeFormat('en-US', { timeZone, dateStyle: 'medium', timeStyle: 'short' });
  return (
    <ol className="portal-thread" aria-label="Conversation">
      {messages.map((m) => {
        const mine = m.senderRole === 'patient';
        return (
          <li key={m.id} className={`portal-message${mine ? ' portal-message--mine' : ''}`}>
            {!mine && <PersonAvatar name={providerName} photo tone="frontdesk" />}
            <div>
              <p className="portal-message__meta">
                <span className="portal-message__who">{mine ? 'You' : providerName}</span>
                <time className="portal-message__time" dateTime={m.createdAt}>
                  {time.format(new Date(m.createdAt))}
                </time>
              </p>
              <div className="portal-message__bubble">
                <p className="portal-message__body">{m.body}</p>
              </div>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
