import { lazy, Suspense, type ReactNode } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { PageLoading } from '@careconnect/design-system';
import { AuthProvider } from './context/AuthContext';
import { AppLayout } from './layout/AppLayout';
import { BillingSectionLayout } from './layout/BillingSectionLayout';
import { LoginPage, ProtectedRoute } from './pages/LoginPage';
import { TrackingBoardPage } from './pages/TrackingBoardPage';
import { PatientsPage } from './pages/PatientsPage';
import { PatientDetailPage } from './pages/PatientDetailPage';
import { PatientChartInfoPage } from './pages/PatientChartInfoPage';
import { PatientDocsPage } from './pages/PatientDocsPage';
import { PatientActionLogsPage } from './pages/PatientActionLogsPage';
import { EncounterPage } from './pages/EncounterPage';
import { AdminPage } from './pages/AdminPage';
import { TasksPage } from './pages/TasksPage';
import { FaxPage } from './pages/FaxPage';
import { FaxMatchPage } from './pages/FaxMatchPage';
import { ExternalLabsPage, InhouseLabsPage, RadiologyPage } from './pages/ExternalLabsPage';
import { TelemedProviderPage, TelemedWaitingPage } from './pages/TelemedProviderPage';
import { VisitDetailPage } from './pages/VisitDetailPage';
import { AddVisitPage } from './pages/AddVisitPage';
import { HomeRedirect, RequireRole } from './components/RequireRole';
import { BILLING_WRITE_ROLES } from './pages/billing/permissions';
import { ClaimDetailPage } from './pages/billing/ClaimDetailPage';
import { CreateClaimPage } from './pages/billing/CreateClaimPage';
import { EraPage, EraDetailPage, EraClaimDetailPage } from './pages/billing/EraPage';
import { BillingPatientsPage } from './pages/billing/BillingPatientsPage';
import { BillingPatientDetailPage } from './pages/billing/BillingPatientDetailPage';
import { MasterDataPage, ChargeMastersPage, TagsPage, RulesPage } from './pages/billing/MasterDataPage';
import { ADMIN_ROLES } from './shell/roles';
import { NotFoundPage } from './shell/NotFoundPage';
import { PageTitle } from './shell/usePageTitle';

// Pages that render charts load on demand, so recharts and echarts stay out of the bundle that
// every other route (and the sign-in page) downloads.
const ReportsPage = lazy(() => import('./pages/ReportsPage').then((m) => ({ default: m.ReportsPage })));
const PatientArPage = lazy(() => import('./pages/billing/PatientArPage').then((m) => ({ default: m.PatientArPage })));
const LabsInboxPage = lazy(() => import('./pages/LabsInboxPage').then((m) => ({ default: m.LabsInboxPage })));
const ClaimsPage = lazy(() => import('./pages/billing/ClaimsPage').then((m) => ({ default: m.ClaimsPage })));

function RouteFallback() {
  return <PageLoading label="Loading page…" />;
}

/** Route element: page title, plus a loading state for pages that load on demand. */
function page(title: string, element: ReactNode) {
  return (
    <PageTitle title={title}>
      <Suspense fallback={<RouteFallback />}>{element}</Suspense>
    </PageTitle>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, '') || undefined}>
        <Routes>
          <Route path="/login" element={page('Sign in', <LoginPage />)} />
          <Route
            element={
              <ProtectedRoute>
                <AppLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<HomeRedirect />} />
            <Route path="visits" element={page('Tracking board', <TrackingBoardPage />)} />
            <Route path="visits/add" element={page('New walk-in', <AddVisitPage />)} />
            <Route path="visit/:id" element={page('Visit', <VisitDetailPage />)} />
            <Route path="patients" element={page('Patients', <PatientsPage />)} />
            <Route path="patient/:id" element={page('Patient chart', <PatientDetailPage />)} />
            <Route path="patient/:id/info" element={page('Patient information', <PatientChartInfoPage />)} />
            <Route path="patient/:id/docs" element={page('Patient documents', <PatientDocsPage />)} />
            <Route path="patient/:id/action-logs" element={page('Patient action log', <PatientActionLogsPage />)} />
            <Route path="encounter/:appointmentId" element={page('Encounter', <EncounterPage />)} />
            <Route
              path="telemed/:appointmentId/waiting"
              element={page('Telemedicine waiting room', <TelemedWaitingPage />)}
            />
            <Route path="telemed/:appointmentId/video" element={page('Telemedicine visit', <TelemedProviderPage />)} />
            <Route path="telemed/:appointmentId" element={page('Telemedicine waiting room', <TelemedWaitingPage />)} />
            <Route
              path="admin"
              element={<RequireRole roles={ADMIN_ROLES}>{page('Administration', <AdminPage />)}</RequireRole>}
            />
            <Route
              path="admin/:section"
              element={<RequireRole roles={ADMIN_ROLES}>{page('Administration', <AdminPage />)}</RequireRole>}
            />
            <Route path="billing" element={<BillingSectionLayout />}>
              <Route index element={<Navigate to="claims" replace />} />
              <Route path="claims" element={page('Claims', <ClaimsPage />)} />
              <Route
                path="claims/new"
                element={
                  <RequireRole roles={BILLING_WRITE_ROLES}>{page('New claim', <CreateClaimPage />)}</RequireRole>
                }
              />
              <Route path="claims/:id" element={page('Claim', <ClaimDetailPage />)} />
              <Route path="eras" element={page('ERAs', <EraPage />)} />
              <Route path="eras/:id" element={page('ERA', <EraDetailPage />)} />
              <Route path="eras/:eraId/claims/:claimId" element={page('ERA claim', <EraClaimDetailPage />)} />
              <Route path="patient-ar" element={page('Patient AR', <PatientArPage />)} />
              <Route path="patients" element={page('Billing patients', <BillingPatientsPage />)} />
              <Route path="patients/:id" element={page('Billing patient', <BillingPatientDetailPage />)} />
              <Route path="billing-providers" element={page('Billing providers', <MasterDataPage />)} />
              <Route path="rendering-providers" element={page('Rendering providers', <MasterDataPage />)} />
              <Route path="service-facilities" element={page('Service facilities', <MasterDataPage />)} />
              <Route path="charge-masters" element={page('Charge masters', <ChargeMastersPage />)} />
              <Route path="tags" element={page('Billing tags', <TagsPage />)} />
              <Route path="rules/:engine" element={page('Billing rules', <RulesPage />)} />
              <Route path="*" element={page('Page not found', <NotFoundPage />)} />
            </Route>
            <Route path="tasks" element={page('Tasks', <TasksPage />)} />
            <Route path="fax" element={page('Fax', <FaxPage />)} />
            <Route path="fax/inbound/:id/match" element={page('Match inbound fax', <FaxMatchPage />)} />
            <Route path="labs-inbox" element={page('Lab inbox', <LabsInboxPage />)} />
            <Route path="labs/external" element={page('External labs', <ExternalLabsPage />)} />
            <Route path="labs/inhouse" element={page('In-house labs', <InhouseLabsPage />)} />
            <Route path="radiology" element={page('Radiology', <RadiologyPage />)} />
            <Route path="reports" element={page('Reports', <ReportsPage />)} />
            <Route path="*" element={page('Page not found', <NotFoundPage />)} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
