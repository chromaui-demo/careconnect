---
'@careconnect/design-system': minor
---

The design system takes on the Fresh look: a deep green and rust palette, Figtree with Geist Mono for identifiers, and easing and duration tokens, all from the new `@careconnect/design-tokens` package. Components are restyled, and new or extended ones serve the redesigned apps (for example the login screen, tabs with counts, the command palette as a combobox and the stat card's sparkline series).

The library now holds only reusable controls. AppointmentRow, AppointmentSummaryCard, AppointmentsFilterBar, PatientBanner, Timeline, VitalSigns, the clinical widgets and the VisitPlanning pattern moved into the EHR and Portal apps and are no longer exported. `StatCard` now takes the sparkline's values (`sparkline={[…]}`) instead of `sparkline={true}`.
