import type { Meta, StoryObj } from '@storybook/react-vite';
import { AreaPictogram, CARE_AREAS, type CareArea } from './components/AreaSign';
import { CareConnectLogo } from './components/Navbar';
import './Foundations.css';

const components = [
  {
    cat: 'Core',
    items: [
      'Button',
      'Badge',
      'Card',
      'Input',
      'Select',
      'Textarea',
      'Checkbox',
      'Switch',
      'RadioGroup',
      'DatePicker',
      'FileUpload',
    ],
  },
  {
    cat: 'Data',
    items: ['Table', 'DataGrid', 'Tabs', 'Pagination', 'StatCard', 'Skeleton', 'Progress'],
  },
  {
    cat: 'Feedback',
    items: ['Alert', 'Modal', 'Toast', 'Spinner', 'Tooltip', 'CommandPalette', 'LoginScreen'],
  },
  {
    cat: 'Navigation',
    items: ['Navbar', 'Sidebar', 'Breadcrumb', 'PageHeader', 'AreaSign', 'Avatar', 'Divider'],
  },
  { cat: 'Scheduling', items: ['ScheduleCalendar'] },
  {
    cat: 'Charts (Recharts)',
    items: ['Vitals trend', 'Appointments bar', 'Payer mix', 'Wait time', 'Revenue', 'Operations dashboard'],
  },
  {
    cat: 'Charts (ECharts)',
    items: ['Symptom radar', 'Utilization gauge', 'Lab trend (HbA1c)'],
  },
];

const meta: Meta = {
  title: 'CareConnect/Introduction',
  // A welcome page, not a component: kept out of the MCP components manifest.
  tags: ['!manifest'],
  parameters: { layout: 'fullscreen' },
};

export default meta;
type Story = StoryObj;

export const Welcome: Story = {
  render: () => (
    <div className="fd-intro">
      <div className="fd-intro__bar">
        <CareConnectLogo />
      </div>
      <div className="fd-intro__body">
        <section className="fd-intro__hero cc-rise">
          <h1 className="fd-intro__title">CareConnect design system</h1>
          <p className="fd-intro__lede">
            The web component library behind the staff EHR and the patient portal: forms, clinical widgets, scheduling,
            data grids, a command palette, and Recharts and ECharts dashboards. Soft rounded surfaces on a sage ground,
            sentence-case Figtree, and a service hue for every area of care.
          </p>
          <div className="fd-intro__hues">
            {(Object.keys(CARE_AREAS) as CareArea[]).map((area) => (
              <span
                key={area}
                className="fd-intro__hue"
                style={{ background: `var(--cc-area-${area})`, color: `var(--cc-area-${area}-ink)` }}
              >
                <AreaPictogram area={area} size={16} />
                {CARE_AREAS[area].label}
              </span>
            ))}
          </div>
        </section>
        <div className="fd-intro__groups cc-rise-children">
          {components.map((group) => (
            <section key={group.cat} className="fd-intro__group">
              <h2>{group.cat}</h2>
              <ul>
                {group.items.map((name) => (
                  <li key={name}>{name}</li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </div>
    </div>
  ),
};
