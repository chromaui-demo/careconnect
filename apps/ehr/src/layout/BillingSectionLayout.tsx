import { Link, Outlet, useLocation } from 'react-router-dom';
import { RequireRole } from '../components/RequireRole';
import { BILLING_VIEW_ROLES } from '../pages/billing/permissions';

const SUBNAV = [
  { id: 'claims', label: 'Claims', to: '/billing/claims' },
  { id: 'eras', label: 'ERAs', to: '/billing/eras' },
  { id: 'patients', label: 'Patients', to: '/billing/patients' },
  { id: 'ar', label: 'Patient AR', to: '/billing/patient-ar' },
  { id: 'masters', label: 'Master data', to: '/billing/charge-masters' },
  { id: 'rules', label: 'Rules', to: '/billing/rules/claim-submission' },
];

export function BillingSectionLayout() {
  const path = useLocation().pathname;
  const active = path.includes('/billing/eras')
    ? 'eras'
    : path.includes('/billing/patient-ar')
      ? 'ar'
      : path.includes('/billing/patients')
        ? 'patients'
        : /billing-providers|rendering-providers|service-facilities|charge-masters|tags/.test(path)
          ? 'masters'
          : path.includes('/billing/rules')
            ? 'rules'
            : 'claims';

  return (
    <RequireRole roles={BILLING_VIEW_ROLES}>
      <nav className="ehr-subnav" aria-label="Billing sections">
        <ul className="ehr-subnav__list">
          {SUBNAV.map((s) => (
            <li key={s.id}>
              <Link to={s.to} className="ehr-subnav__link" aria-current={active === s.id ? 'page' : undefined}>
                {s.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <Outlet />
    </RequireRole>
  );
}
