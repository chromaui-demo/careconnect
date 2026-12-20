import type {
  Appointment,
  MessageThread,
  PaperworkProgress,
  PortalLabResult,
  PortalMedication,
  RefillRequest,
} from '@careconnect/api-client';
import { toDate, type Now } from './time';

/**
 * The "Coming up" timeline on the home tab, built from data the portal API
 * already returns. Everything is measured from an injected `now`, so stories
 * and tests render the same timeline on every run.
 */

export type TimelineKind = 'lab' | 'paperwork' | 'visit' | 'refill' | 'billing';

/** What an entry's pill (or the entry itself) leads to. The screen maps these to navigation and actions. */
export type TimelineTarget =
  | { type: 'thread'; id: string }
  | { type: 'visit'; id: string }
  | { type: 'refill'; medication: string }
  | { type: 'pay' };

export interface TimelineEntry {
  id: string;
  kind: TimelineKind;
  /**
   * When it happens. Leave unset for to-dos that are due now (paperwork, a
   * balance): they sit directly under the Today marker without a date.
   */
  at?: string;
  title: string;
  detail?: string;
  /** A clinician's words, e.g. their note on a result. */
  quote?: { by: string; text: string };
  /** A progress track, e.g. intake forms done. */
  progress?: { done: number; total: number };
  /** The entry's pill. */
  action?: { label: string; target: TimelineTarget };
  /** Tapping the entry itself (title and detail). */
  open?: TimelineTarget;
}

/** A medication as the timeline sees it; `runsOutAt` comes from GET /portal/medications. */
export type HomeMedication = PortalMedication;

/** The API sends the run-out day as YYYY-MM-DD; read it as midday local so no time zone moves it a day. */
function dayAtNoon(day: string): string {
  return /^\d{4}-\d{2}-\d{2}$/.test(day) ? `${day}T12:00:00` : day;
}

export interface TimelineInput {
  /** All of the patient's appointments; upcoming ones become entries. */
  appointments?: Appointment[];
  labResults?: PortalLabResult[];
  threads?: MessageThread[];
  /** Intake paperwork for the next in-person visit. */
  paperwork?: PaperworkProgress | null;
  medications?: HomeMedication[];
  refillRequests?: RefillRequest[];
  balance?: number | null;
}

const DAY = 24 * 60 * 60 * 1000;
/** Results older than this have been seen; the timeline is about what is coming up. */
const RECENT_RESULT_DAYS = 14;
const MAX_VISITS = 3;

export const money = (n: number) => n.toLocaleString('en-US', { style: 'currency', currency: 'USD' });
const timeLabel = (iso: string) => new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
const nameKey = (name: string) =>
  name
    .replace(/^dr\.?\s+/i, '')
    .trim()
    .toLowerCase();

/**
 * Message previews arrive cut at a fixed length, often mid-word. Quote at most
 * QUOTE_MAX characters, ending on a whole word with an ellipsis.
 */
const QUOTE_MAX = 100;
function excerpt(text: string): string {
  if (text.length <= QUOTE_MAX) return text;
  const cut = text.slice(0, QUOTE_MAX);
  const space = cut.lastIndexOf(' ');
  return `${(space > 0 ? cut.slice(0, space) : cut).replace(/[\s,;:.–—-]+$/, '')}…`;
}

/** "Dr. Maya Chen" → "Dr. Chen". */
export function shortClinician(name: string): string {
  const m = name.match(/^(Dr\.?)\s+.*?(\S+)$/i);
  return m ? `${m[1]} ${m[2]}` : name;
}

export const isUpcomingVisit = (a: Appointment) => a.status === 'prebooked' || a.status === 'in-office';

/** Upcoming visits, soonest first. */
export function upcomingVisits(appointments: Appointment[] = []): Appointment[] {
  return appointments.filter(isUpcomingVisit).sort((a, b) => a.scheduledTime.localeCompare(b.scheduledTime));
}

/** The latest thread with a clinician, if any. */
export function latestThreadWith(threads: MessageThread[] = [], name: string): MessageThread | undefined {
  const key = nameKey(name);
  return [...threads]
    .filter((t) => nameKey(t.providerName) === key)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0];
}

export function buildTimeline(input: TimelineInput, now: Now): TimelineEntry[] {
  const from = toDate(now).getTime();
  const entries: TimelineEntry[] = [];
  const visits = upcomingVisits(input.appointments);
  const next = visits[0];

  // The newest result from the last two weeks, with the clinician's note when they wrote about it.
  const lab = [...(input.labResults ?? [])]
    .filter((l) => l.resultedAt && from - new Date(l.resultedAt).getTime() <= RECENT_RESULT_DAYS * DAY)
    .sort((a, b) => (b.resultedAt ?? '').localeCompare(a.resultedAt ?? ''))[0];
  if (lab?.resultedAt) {
    const thread = latestThreadWith(input.threads, lab.providerName);
    entries.push({
      id: `lab-${lab.orderId}`,
      kind: 'lab',
      at: lab.resultedAt,
      title: `${lab.testName} results are in`,
      ...(thread
        ? {
            quote: { by: shortClinician(lab.providerName), text: excerpt(thread.lastPreview) },
            action: { label: 'Read results', target: { type: 'thread', id: thread.id } },
            open: { type: 'thread', id: thread.id },
          }
        : { detail: `Ordered by ${lab.providerName}` }),
    });
  }

  // Requests waiting on the care team, on the day they were made.
  for (const r of input.refillRequests ?? []) {
    if (r.status !== 'pending') continue;
    entries.push({
      id: `refill-req-${r.id}`,
      kind: 'refill',
      at: r.requestedAt,
      title: `${r.medication} refill requested`,
      detail: 'Your care team is reviewing it.',
    });
  }

  // Intake paperwork for the next in-person visit: a to-do due now.
  const pw = input.paperwork;
  if (next && pw && !pw.complete && next.status === 'prebooked' && next.serviceMode !== 'virtual') {
    const nextStep = pw.steps.find((s) => !s.completed);
    entries.push({
      id: `paperwork-${next.id}`,
      kind: 'paperwork',
      title: 'Finish your intake paperwork',
      detail: `${pw.completed} of ${pw.total} forms done.${nextStep ? ` Next: ${nextStep.title.toLowerCase()}.` : ''}`,
      progress: { done: pw.completed, total: pw.total },
      action: { label: 'Continue', target: { type: 'visit', id: next.id } },
      open: { type: 'visit', id: next.id },
    });
  }

  // A balance is due now.
  if (input.balance != null && input.balance > 0) {
    entries.push({
      id: 'balance',
      kind: 'billing',
      title: `${money(input.balance)} balance due`,
      detail: 'From your recent visits, after insurance.',
      action: { label: `Pay ${money(input.balance)}`, target: { type: 'pay' } },
    });
  }

  for (const v of visits.slice(0, MAX_VISITS)) {
    const place = v.serviceMode === 'virtual' ? 'Video visit' : v.location;
    entries.push({
      id: `visit-${v.id}`,
      kind: 'visit',
      at: v.scheduledTime,
      title: `${v.reasonForVisit}, ${timeLabel(v.scheduledTime)}`,
      detail: `${v.provider} · ${place}`,
      open: { type: 'visit', id: v.id },
    });
  }

  // A medication about to run out, when no refill is already waiting.
  const pending = new Set(
    (input.refillRequests ?? []).filter((r) => r.status === 'pending').map((r) => r.medication.toLowerCase()),
  );
  for (const m of input.medications ?? []) {
    if (!m.runsOutAt || m.status !== 'active' || pending.has(m.medication.toLowerCase())) continue;
    const runsOut = dayAtNoon(m.runsOutAt);
    if (new Date(runsOut).getTime() < from - DAY) continue;
    const strength = m.dosage.match(/^[\d.]+\s*\w+/)?.[0];
    entries.push({
      id: `runs-out-${m.id}`,
      kind: 'refill',
      at: runsOut,
      title: `${m.medication}${strength ? ` ${strength}` : ''} runs out`,
      detail: 'Request a refill before then to avoid a gap.',
      action: { label: 'Request refill', target: { type: 'refill', medication: m.medication } },
    });
  }

  return entries;
}

export interface TimelineSplit {
  /** Dated entries before now, oldest first. */
  past: TimelineEntry[];
  /** Undated to-dos (due now) followed by dated entries from now on, soonest first. */
  ahead: TimelineEntry[];
}

/** Splits entries around `now`, where the Today marker sits. */
export function splitTimeline(entries: TimelineEntry[], now: Now): TimelineSplit {
  const from = toDate(now).getTime();
  const dated = entries.filter((e) => e.at).sort((a, b) => a.at!.localeCompare(b.at!));
  return {
    past: dated.filter((e) => new Date(e.at!).getTime() < from),
    ahead: [...entries.filter((e) => !e.at), ...dated.filter((e) => new Date(e.at!).getTime() >= from)],
  };
}
