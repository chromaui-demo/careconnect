import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '@careconnect/api-client';
import type { AppointmentSummary } from '../components/AppointmentSummaryCard';
import { HomeView, type CareTeamMember, type HomeMedication, type HomeSummary } from '../components/HomeView';
import type { VisitPaperwork } from '../components/NextVisitSign';
import { useAuth } from '../context/AuthContext';
import type { LinkRenderer } from '../lib/links';
import { uniqueMedications } from '../lib/medications';
import { dayAtNoon } from '../lib/time';

const routerLink: LinkRenderer = ({ href, className, children }) => (
  <Link to={href} className={className}>
    {children}
  </Link>
);

export function HomePage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [nextVisit, setNextVisit] = useState<AppointmentSummary | null>(null);
  const [visitLoading, setVisitLoading] = useState(true);
  const [summary, setSummary] = useState<HomeSummary>({});
  const [paperwork, setPaperwork] = useState<VisitPaperwork | null>(null);
  const [careTeam, setCareTeam] = useState<CareTeamMember[] | undefined>(undefined);

  useEffect(() => {
    let current = true;
    api
      .getAppointments()
      .then((visits) => {
        if (!current) return;
        const now = Date.now();
        // The care team: everyone the patient has a visit with, the coming ones first, then the
        // most recent.
        const byRelevance = [...visits].sort((a, b) => {
          const ta = Date.parse(a.scheduledTime);
          const tb = Date.parse(b.scheduledTime);
          const fa = ta >= now;
          const fb = tb >= now;
          if (fa !== fb) return fa ? -1 : 1;
          return fa ? ta - tb : tb - ta;
        });
        const team: CareTeamMember[] = [];
        for (const v of byRelevance) {
          if (v.provider && !team.some((m) => m.name === v.provider)) team.push({ name: v.provider });
        }
        setCareTeam(team);
        const next = visits
          .filter((visit) => visit.status === 'prebooked' && Date.parse(visit.scheduledTime) >= now)
          .sort((a, b) => Date.parse(a.scheduledTime) - Date.parse(b.scheduledTime))[0];
        if (!next || (next.serviceMode !== 'virtual' && next.serviceMode !== 'in-person')) {
          setNextVisit(null);
          return;
        }
        api
          .getPaperwork(next.id)
          .then((p) => current && setPaperwork({ completed: p.completed, total: p.total }))
          .catch(() => current && setPaperwork(null));
        const date = new Date(next.scheduledTime);
        setNextVisit({
          id: next.id,
          reason: next.reasonForVisit,
          provider: next.provider,
          serviceMode: next.serviceMode,
          location: next.serviceMode === 'virtual' ? 'Video visit' : next.location,
          dateTime: next.scheduledTime,
          dateLabel: date.toLocaleDateString('en-US', { dateStyle: 'full' }),
          timeLabel: date.toLocaleTimeString('en-US', { timeStyle: 'short' }),
        });
      })
      .catch(() => {
        // The optional summary must not block navigation to My Visits.
        if (current) {
          setNextVisit(null);
          setCareTeam([]);
        }
      })
      .finally(() => {
        if (current) setVisitLoading(false);
      });

    // Each card loads on its own; a failure leaves that card as a plain link to its page.
    const put = (patch: HomeSummary) => current && setSummary((s) => ({ ...s, ...patch }));
    api.portal
      .getMessagesUnreadCount()
      .then((r) => put({ unread: r.count }))
      .catch(() => put({ unread: null }));
    api.portal
      .getMessages()
      .then((threads) => {
        const t = [...threads].sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt))[0];
        put({
          latestMessage: t
            ? {
                threadId: t.id,
                subject: t.subject,
                providerName: t.providerName,
                preview: t.lastPreview,
                updatedAt: t.updatedAt,
              }
            : null,
        });
      })
      .catch(() => put({ latestMessage: null }));
    api.portal
      .getBilling()
      .then((b) => {
        const latest = b.claims
          .map((c) => c.createdAt)
          .sort()
          .pop();
        put({ balance: b.balance, lastClaimAt: latest ?? null });
      })
      .catch(() => put({ balance: null, lastClaimAt: null }));
    Promise.all([api.portal.getMedications(), api.portal.getRefillRequests().catch(() => [])])
      .then(([meds, refills]) => {
        // The newest refill request per medication name says where its refill stands.
        const latestRefill = new Map<string, (typeof refills)[number]>();
        [...refills]
          .sort((a, b) => Date.parse(a.requestedAt) - Date.parse(b.requestedAt))
          .forEach((r) => latestRefill.set(r.medication.toLowerCase(), r));
        // A prescription can come back once per order; list each one once.
        const unique = uniqueMedications(meds);
        put({
          medications: unique.map<HomeMedication>((m) => ({
            id: m.id,
            name: m.medication,
            dosage: m.dosage,
            status: m.status,
            refill: latestRefill.get(m.medication.toLowerCase())?.status,
            runsOutAt: m.status === 'active' && m.runsOutAt ? dayAtNoon(m.runsOutAt) : undefined,
          })),
        });
      })
      .catch(() => put({ medications: null }));
    api.portal
      .getLabResults()
      .then((r) => {
        const latest = r
          .filter((x) => x.resultedAt)
          .sort((a, b) => Date.parse(b.resultedAt!) - Date.parse(a.resultedAt!))[0];
        put({
          resultsToReview: r.filter((x) => x.abnormal).length,
          latestResult: latest
            ? {
                orderId: latest.orderId,
                testName: latest.testName,
                providerName: latest.providerName,
                resultedAt: latest.resultedAt!,
              }
            : null,
        });
      })
      .catch(() => put({ resultsToReview: null, latestResult: null }));

    return () => {
      current = false;
    };
  }, []);

  return (
    <HomeView
      firstName={user?.firstName}
      nextVisit={nextVisit}
      nextVisitLoading={visitLoading}
      paperwork={paperwork}
      summary={summary}
      careTeam={careTeam}
      renderLink={routerLink}
      onViewVisit={(id) => navigate(`/visits/${encodeURIComponent(id)}`)}
      onJoinVideo={(id) => navigate(`/visits/${encodeURIComponent(id)}/telemed/waiting`)}
      onReschedule={(id) => navigate(`/visits/${encodeURIComponent(id)}/reschedule`)}
      onPaperwork={(id) => navigate(`/visits/${encodeURIComponent(id)}/paperwork`)}
      // Check-in lives on the visit page, beside the paperwork it depends on.
      onCheckIn={(id) => navigate(`/visits/${encodeURIComponent(id)}`)}
      onDirections={() => {
        if (!nextVisit) return;
        const query = encodeURIComponent(nextVisit.location);
        window.open(`https://www.google.com/maps/search/?api=1&query=${query}`, '_blank', 'noopener');
      }}
      onBook={() => navigate('/book/service')}
      onMyVisits={() => navigate('/visits')}
    />
  );
}
