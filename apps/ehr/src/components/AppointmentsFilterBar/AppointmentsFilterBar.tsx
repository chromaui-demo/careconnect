import { useState, type ReactNode } from 'react';
import { Button, DatePicker, Input, Select, Tabs } from '@careconnect/design-system';
import './AppointmentsFilterBar.css';

type Option = { value: string; label: string };

export interface AppointmentsFilterBarProps {
  /** Day shown, YYYY-MM-DD; an empty string shows every date. */
  date: string;
  onDateChange: (date: string) => void;
  /** Local calendar date the "Today" shortcut jumps to. */
  today: string;
  location: string;
  onLocationChange: (location: string) => void;
  locationOptions: Option[];
  provider: string;
  onProviderChange: (provider: string) => void;
  providerOptions: Option[];
  visitType: string;
  onVisitTypeChange: (visitType: string) => void;
  visitTypeOptions: Option[];
  search: string;
  onSearchChange: (search: string) => void;
  activeTab: string;
  onTabChange: (tab: string) => void;
  statusTabs: Array<{ id: string; label: string; count?: number }>;
  /** Shown at the end of the status row, e.g. how the list is ordered. */
  note?: ReactNode;
  /** Leave the status chips out, e.g. when the board shows them at the top of its queue panel. */
  hideStatus?: boolean;
}

export interface AppointmentStatusFilterProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
  statusTabs: Array<{ id: string; label: string; count?: number }>;
  note?: ReactNode;
}

/** Status chips with counts (the current one in ink), and an optional note on how the list is ordered. */
export function AppointmentStatusFilter({ activeTab, onTabChange, statusTabs, note }: AppointmentStatusFilterProps) {
  return (
    <div className="cc-appt-filters__status">
      <Tabs tabs={statusTabs} activeTab={activeTab} onChange={onTabChange} variant="pills" label="Visit status" />
      {note && <p className="cc-appt-filters__note">{note}</p>}
    </div>
  );
}

/** Tracking board filters. Every control applies as soon as it changes. */
export function AppointmentsFilterBar({
  date,
  onDateChange,
  today,
  location,
  onLocationChange,
  locationOptions,
  provider,
  onProviderChange,
  providerOptions,
  visitType,
  onVisitTypeChange,
  visitTypeOptions,
  search,
  onSearchChange,
  activeTab,
  onTabChange,
  statusTabs,
  note,
  hideStatus = false,
}: AppointmentsFilterBarProps) {
  return (
    <section className="cc-appt-filters" aria-label="Filter visits">
      <div className="cc-appt-filters__row">
        <div className="cc-appt-filters__search">
          <Input
            id="board-search"
            type="search"
            label="Search patients"
            placeholder="Name, MRN, phone or date of birth"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            fullWidth
          />
        </div>
        <div className="cc-appt-filters__date">
          <DatePicker id="board-date" label="Date" value={date} onChange={(e) => onDateChange(e.target.value)} />
          <div className="cc-appt-filters__date-actions">
            <Button size="sm" variant="ghost" disabled={date === today} onClick={() => onDateChange(today)}>
              Today
            </Button>
            <Button size="sm" variant="ghost" disabled={date === ''} onClick={() => onDateChange('')}>
              All dates
            </Button>
          </div>
        </div>
        <Select
          id="board-location"
          label="Location"
          value={location}
          onChange={(e) => onLocationChange(e.target.value)}
          options={locationOptions}
        />
        <Select
          id="board-provider"
          label="Provider"
          value={provider}
          onChange={(e) => onProviderChange(e.target.value)}
          options={providerOptions}
        />
        <Select
          id="board-visit-type"
          label="Visit type"
          value={visitType}
          onChange={(e) => onVisitTypeChange(e.target.value)}
          options={visitTypeOptions}
        />
      </div>
      {!hideStatus && (
        <AppointmentStatusFilter activeTab={activeTab} onTabChange={onTabChange} statusTabs={statusTabs} note={note} />
      )}
    </section>
  );
}

const DEMO_STATUS_TABS = [
  { id: 'all', label: 'All', count: 42 },
  { id: 'in-office', label: 'In office', count: 14 },
  { id: 'prebooked', label: 'Prebooked', count: 18 },
  { id: 'completed', label: 'Completed', count: 10 },
];

export function AppointmentsFilterBarDemo() {
  const [date, setDate] = useState('2026-08-18');
  const [location, setLocation] = useState('main');
  const [provider, setProvider] = useState('all');
  const [visitType, setVisitType] = useState('all');
  const [search, setSearch] = useState('');
  const [tab, setTab] = useState('all');
  return (
    <AppointmentsFilterBar
      date={date}
      onDateChange={setDate}
      today="2026-08-18"
      location={location}
      onLocationChange={setLocation}
      locationOptions={[
        { value: 'all', label: 'All locations' },
        { value: 'main', label: 'Main Clinic' },
        { value: 'west', label: 'Urgent Care West' },
        { value: 'telemed', label: 'Telemed Hub' },
      ]}
      provider={provider}
      onProviderChange={setProvider}
      providerOptions={[
        { value: 'all', label: 'All providers' },
        { value: 'chen', label: 'Dr. Maya Chen' },
      ]}
      visitType={visitType}
      onVisitTypeChange={setVisitType}
      visitTypeOptions={[
        { value: 'all', label: 'All visit types' },
        { value: 'Follow-up', label: 'Follow-up' },
      ]}
      search={search}
      onSearchChange={setSearch}
      activeTab={tab}
      onTabChange={setTab}
      statusTabs={DEMO_STATUS_TABS}
      note="Checked-in patients are listed longest wait first."
    />
  );
}
