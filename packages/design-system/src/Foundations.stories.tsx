import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState, type CSSProperties, type ReactNode } from 'react';
import tokens from '@careconnect/design-tokens/tokens.json';
import { AreaPictogram, CARE_AREAS, type CareArea } from './components/AreaSign';
import { Avatar } from './components/Avatar';
import { Badge } from './components/Badge';
import { Button } from './components/Button';
import { Input } from './components/Input';
import { CareConnectLogo } from './components/Navbar';
import { StatCard } from './components/StatCard';
import { Tabs } from './components/Tabs';
import './Foundations.css';
import { figmaDesign } from './figma/links';

type TokenName = keyof typeof tokens;

const meta: Meta = {
  title: 'Foundations/Tokens',
  // Out of the MCP components manifest: the sheets render local helpers an agent
  // cannot import. Agents get token guidance from AGENTS.md instead.
  tags: ['!manifest'],
  parameters: { design: figmaDesign('Foundations/Tokens'), layout: 'padded' },
};

export default meta;
type Story = StoryObj;

const AREAS = Object.keys(CARE_AREAS) as CareArea[];

function Sheet({ title, lede, children }: { title: string; lede?: string; children: ReactNode }) {
  return (
    <section className="fd-section">
      <h2 className="fd-heading">{title}</h2>
      {lede && <p className="fd-lede">{lede}</p>}
      {children}
    </section>
  );
}

function value(name: TokenName) {
  return tokens[name];
}

function Swatch({ token, label, note }: { token: TokenName; label: string; note?: string }) {
  return (
    <div className="fd-swatch">
      <div className="fd-swatch__chip" style={{ background: `var(--cc-${token})` }} />
      <div className="fd-swatch__meta">
        <span className="fd-name">{label}</span>
        {note && <span className="fd-note">{note}</span>}
        <span className="fd-code">--cc-{token}</span>
        <span className="fd-code">{value(token)}</span>
      </div>
    </div>
  );
}

const ROLES: { group: string; items: { token: TokenName; label: string; note?: string }[] }[] = [
  {
    group: 'Ground and surfaces',
    items: [
      { token: 'bg', label: 'Ground', note: 'Sage-white page ground' },
      { token: 'bg-elevated', label: 'Surface', note: 'Cards, panels, tables' },
      { token: 'bg-muted', label: 'Muted surface', note: 'Chips, hover, tracks' },
      { token: 'border', label: 'Hairline', note: 'Separators, card edges' },
      { token: 'border-strong', label: 'Field border', note: 'Inputs, 3:1 on white' },
    ],
  },
  {
    group: 'Text',
    items: [
      { token: 'text', label: 'Ink', note: 'Headlines, body, selected chips' },
      { token: 'text-secondary', label: 'Secondary', note: 'Labels, supporting lines' },
      { token: 'text-muted', label: 'Muted', note: 'Identifiers, hints' },
      { token: 'primary-text', label: 'Link', note: 'Links and ghost buttons' },
    ],
  },
  {
    group: 'Action and attention',
    items: [
      { token: 'primary', label: 'Evergreen', note: 'The primary action, the hero panel' },
      { token: 'primary-light', label: 'Evergreen hover', note: 'Hover, progress fills' },
      { token: 'sign', label: 'Ink surface', note: 'Tooltips, toasts, strong secondary action' },
      { token: 'accent-light', label: 'Coral', note: 'Needs attention: long wait, refill due' },
      { token: 'accent-subtle', label: 'Coral tint', note: 'Alert panels and accent buttons' },
    ],
  },
  {
    group: 'Status',
    items: [
      { token: 'success-subtle', label: 'Success tint' },
      { token: 'warning-subtle', label: 'Warning tint' },
      { token: 'error-subtle', label: 'Error tint' },
      { token: 'info-subtle', label: 'Info tint' },
    ],
  },
];

/** Colour roles: the sage ground, white surfaces, ink text, evergreen action and coral for attention. */
export const ColourRoles: Story = {
  render: () => (
    <div className="fd">
      <Sheet
        title="Colour roles"
        lede="A calm sage ground with white surfaces on it. Evergreen carries the one primary action on a screen; ink is the strong secondary action and the surface for tooltips and toasts. Coral means needs attention, so keep it rare."
      >
        {ROLES.map((role) => (
          <div key={role.group} className="fd-role-group">
            <h3 className="fd-subheading">{role.group}</h3>
            <div className="fd-swatches">
              {role.items.map((item) => (
                <Swatch key={item.token} {...item} />
              ))}
            </div>
          </div>
        ))}
      </Sheet>
    </div>
  ),
};

/** Service hues: each area of care owns a tint, a deep ink for text on that tint, and a subtle wash. */
export const ServiceHues: Story = {
  render: () => (
    <div className="fd">
      <Sheet
        title="Service hues"
        lede="Every area of care owns a soft tint, a deep ink for text and icons on that tint, and a subtle wash for whole panels. Hues show up as tints and pills, never as heavy bands."
      >
        <div className="fd-hues">
          {AREAS.map((area) => (
            <div
              key={area}
              className="fd-hue"
              style={
                {
                  '--hue': `var(--cc-area-${area})`,
                  '--hue-ink': `var(--cc-area-${area}-ink)`,
                  '--hue-subtle': `var(--cc-area-${area}-subtle)`,
                } as CSSProperties
              }
            >
              <div className="fd-hue__tile">
                <AreaPictogram area={area} size={28} />
                <span className="fd-hue__name">{CARE_AREAS[area].label}</span>
                <span className="fd-hue__pill">In progress</span>
              </div>
              <div className="fd-hue__wash">Subtle wash</div>
              <div className="fd-hue__meta">
                <span className="fd-code">
                  --cc-area-{area} {value(`area-${area}` as TokenName)}
                </span>
                <span className="fd-code">-ink {value(`area-${area}-ink` as TokenName)}</span>
                <span className="fd-code">-subtle {value(`area-${area}-subtle` as TokenName)}</span>
              </div>
            </div>
          ))}
        </div>
      </Sheet>
    </div>
  ),
};

const TYPE_SCALE: { token: TokenName; label: string; sample: string; weight: number; tracking: string }[] = [
  {
    token: 'text-5xl',
    label: 'Hero headline',
    sample: 'Hi Alice. You’re seeing Dr. Chen on Tuesday.',
    weight: 650,
    tracking: '-0.03em',
  },
  { token: 'text-4xl', label: 'Large figure', sample: '27 min', weight: 650, tracking: '-0.025em' },
  { token: 'text-3xl', label: 'Page title', sample: 'Tracking board', weight: 650, tracking: '-0.025em' },
  { token: 'text-2xl', label: 'Panel title', sample: 'Your next visit', weight: 650, tracking: '-0.02em' },
  { token: 'text-xl', label: 'Card title', sample: 'Medications', weight: 600, tracking: '-0.02em' },
  {
    token: 'text-lg',
    label: 'Lead',
    sample: 'Main Clinic · 3 in office, 2 still to arrive',
    weight: 400,
    tracking: '0',
  },
  {
    token: 'text-base',
    label: 'Body',
    sample: 'Your lipid panel is back and looks good overall.',
    weight: 400,
    tracking: '0',
  },
  { token: 'text-sm', label: 'Label', sample: 'Longest wait', weight: 500, tracking: '0' },
  { token: 'text-xs', label: 'Pill, caption', sample: 'Ready for provider', weight: 600, tracking: '0' },
];

/** Figtree for everything, sentence case, tight tracking on headlines. Geist Mono only for identifiers. */
export const Typography: Story = {
  render: () => (
    <div className="fd">
      <Sheet
        title="Type"
        lede="Figtree carries headlines, labels, body and figures. Headlines are sentence case, weight 600 to 650 with tight tracking; numbers are tabular everywhere. Geist Mono is only for identifiers such as MRNs and claim numbers."
      >
        <div className="fd-type">
          {TYPE_SCALE.map((row) => (
            <div key={row.token} className="fd-type__row">
              <div className="fd-type__meta">
                <span className="fd-name">{row.label}</span>
                <span className="fd-code">
                  --cc-{row.token} · {value(row.token)} · {row.weight}
                </span>
              </div>
              <span
                className="fd-type__sample"
                style={{ fontSize: `var(--cc-${row.token})`, fontWeight: row.weight, letterSpacing: row.tracking }}
              >
                {row.sample}
              </span>
            </div>
          ))}
          <div className="fd-type__row">
            <div className="fd-type__meta">
              <span className="fd-name">Identifier</span>
              <span className="fd-code">--cc-font-mono · 12–13px</span>
            </div>
            <span className="fd-type__mono">CC-004182 · CLM-20481 · E11.9</span>
          </div>
        </div>
      </Sheet>
    </div>
  ),
};

/** Radii and shadows: soft rounded surfaces with soft, offset shadows. */
export const ShapeAndDepth: Story = {
  render: () => (
    <div className="fd">
      <Sheet
        title="Radius"
        lede="Controls take 10px, cards and panels 14px, hero panels 20px, and the single hero on a screen 28px. Buttons, chips and badges are pills."
      >
        <div className="fd-radii">
          {(
            [
              ['radius-sm', 'Small: events, kbd'],
              ['radius-md', 'Inputs, tiles'],
              ['radius-lg', 'Cards, panels'],
              ['radius-xl', 'Hero panels, modals'],
              ['radius-2xl', 'The one hero'],
              ['radius-full', 'Buttons, pills'],
            ] as [TokenName, string][]
          ).map(([token, label]) => (
            <div key={token} className="fd-radius">
              <div className="fd-radius__shape" style={{ borderRadius: `var(--cc-${token})` }} />
              <span className="fd-name">{label}</span>
              <span className="fd-code">
                --cc-{token} · {value(token)}
              </span>
            </div>
          ))}
        </div>
      </Sheet>
      <Sheet
        title="Shadow"
        lede="Cards rest on a small shadow, lift to medium on hover, and overlays and the hero carry the large one."
      >
        <div className="fd-shadows">
          {(
            [
              ['shadow-sm', 'At rest'],
              ['shadow-md', 'Hover, raised'],
              ['shadow-lg', 'Overlays, hero'],
            ] as [TokenName, string][]
          ).map(([token, label]) => (
            <div key={token} className="fd-shadow" style={{ boxShadow: `var(--cc-${token})` }}>
              <span className="fd-name">{label}</span>
              <span className="fd-code">--cc-{token}</span>
            </div>
          ))}
        </div>
      </Sheet>
    </div>
  ),
};

/**
 * Motion tokens and the shared utilities. Entrances fade up 10px with a 50ms stagger; cards lift on
 * hover; tracks grow; changed figures slide in; live dots pulse. Press "Replay" to run them again.
 * Every animation ends on the resting state and is skipped under reduced motion.
 */
export const Motion: Story = {
  render: function Render() {
    const [run, setRun] = useState(0);
    const [count, setCount] = useState(6);
    const [tab, setTab] = useState('all');
    return (
      <div className="fd">
        <Sheet
          title="Motion"
          lede="One system: entrances fade up with a short stagger, hover lifts surfaces, state changes slide (tab indicator, tracks, figures), live things pulse, overlays scale in. Durations 150, 240 and 480ms on an exponential ease-out."
        >
          <div className="fd-motion-tokens">
            {(['duration-fast', 'duration-base', 'duration-slow'] as TokenName[]).map((token) => (
              <div key={token} className="fd-motion-token">
                <span className="fd-name">{value(token)}</span>
                <span className="fd-code">--cc-{token}</span>
                <span
                  className="fd-motion-token__bar"
                  key={`${token}-${run}`}
                  style={{ animationDuration: `var(--cc-${token})` }}
                />
              </div>
            ))}
            <div className="fd-motion-token">
              <span className="fd-name">Ease out</span>
              <span className="fd-code">--cc-ease-out · {value('ease-out')}</span>
            </div>
          </div>

          <div className="fd-row" style={{ marginBottom: 'var(--cc-space-5)' }}>
            <Button variant="secondary" size="sm" onClick={() => setRun((r) => r + 1)}>
              Replay entrance
            </Button>
            <Button variant="secondary" size="sm" onClick={() => setCount((c) => c + 1)}>
              Another patient arrives
            </Button>
          </div>

          <div className="fd-motion-grid cc-rise-children" key={run}>
            <StatCard label="In office" value={count} interactive />
            <StatCard label="Longest wait" value="27 min" area="alert" interactive />
            <div className="fd-motion-card cc-hover-lift">
              <span className="cc-sign-label">Wait</span>
              <span className="cc-track" style={{ width: 120 }}>
                <span
                  className="cc-track__fill"
                  style={
                    {
                      width: `${Math.min(100, count * 9)}%`,
                      '--cc-track-fill': 'var(--cc-accent-light)',
                    } as CSSProperties
                  }
                />
              </span>
            </div>
            <div className="fd-motion-card cc-hover-lift">
              <span className="cc-sign-label">Live</span>
              <span className="fd-row">
                <span className="cc-live-dot" />
                <span style={{ fontWeight: 600 }}>9:41 AM</span>
                <Badge variant="in-office" dot>
                  In office
                </Badge>
              </span>
            </div>
          </div>

          <div style={{ marginTop: 'var(--cc-space-6)' }}>
            <Tabs
              variant="pills"
              label="Motion demo filters"
              tabs={[
                { id: 'all', label: 'All', count: 29 },
                { id: 'in-office', label: 'In office', count },
                { id: 'completed', label: 'Completed', count: 14 },
              ]}
              activeTab={tab}
              onChange={setTab}
            />
          </div>
        </Sheet>
      </div>
    );
  },
};

function Specimen() {
  return (
    <div className="fd-specimen">
      <div className="fd-row" style={{ justifyContent: 'space-between' }}>
        <CareConnectLogo />
        <Avatar name="Alice Smith" size="sm" />
      </div>
      <h3 className="fd-specimen__title">Tracking board</h3>
      <p className="fd-specimen__lede">Main Clinic · 3 in office, 2 still to arrive</p>
      <div className="fd-specimen__stats">
        <StatCard label="Longest wait" value="27 min" area="alert" />
        <StatCard label="In office" value={6} />
      </div>
      <div className="fd-row">
        <Badge variant="in-office" dot>
          In office
        </Badge>
        <Badge variant="warning">Ready for provider</Badge>
        <Badge variant="prebooked">Prebooked</Badge>
      </div>
      <Input label="Search patients" placeholder="Name, MRN or date of birth" fullWidth />
      <div className="fd-row">
        <Button>New walk-in</Button>
        <Button variant="secondary">Print day sheet</Button>
      </div>
    </div>
  );
}

/** The same specimen in the light and dark themes, side by side. */
export const Themes: Story = {
  parameters: { layout: 'fullscreen' },
  // The light half relies on :root tokens, so pin the page to light; the dark half sets its own theme.
  globals: { theme: 'light' },
  render: () => (
    <div className="fd-themes">
      <div data-theme="light" className="fd-theme">
        <span className="fd-theme__label">Light: a clinic in daylight</span>
        <Specimen />
      </div>
      <div data-theme="dark" className="fd-theme">
        <span className="fd-theme__label">Dark: an evening at home or a night shift</span>
        <Specimen />
      </div>
    </div>
  ),
};
