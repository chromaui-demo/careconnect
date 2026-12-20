---
name: CareConnect
description: Fictional outpatient care platform (staff EHR, patient web portal, Expo patient app) on one shared token source.
colors:
  evergreen: '#0E4D3C'
  evergreen-light: '#13664F'
  evergreen-deep: '#0A3A2D'
  evergreen-tint: '#E3F4EA'
  evergreen-text: '#13664F'
  coral: '#C2461F'
  coral-light: '#FF7A59'
  coral-tint: '#FFE9E1'
  success: '#1F8A5B'
  warning: '#E9A817'
  error: '#C8372D'
  info: '#2F6FD6'
  success-text: '#17714A'
  warning-text: '#7A5200'
  error-text: '#B3261E'
  info-text: '#1D4F91'
  sage-ground: '#F4F5F0'
  surface: '#FFFFFF'
  sage-muted: '#ECEEE8'
  hairline: '#E3E6DF'
  hairline-strong: '#8C968F'
  ink: '#0F1A17'
  ink-secondary: '#4D5A55'
  ink-muted: '#66726C'
  ink-surface: '#0F1A17'
  ink-surface-raised: '#24302B'
  ink-surface-muted: '#B5C0BA'
  frontdesk: '#D3F0DE'
  frontdesk-ink: '#0E4D3C'
  frontdesk-subtle: '#ECF8F0'
  clinical: '#DDEBFB'
  clinical-ink: '#1D4F91'
  clinical-subtle: '#EEF5FD'
  labs: '#FFF1CC'
  labs-ink: '#7A5200'
  labs-subtle: '#FFF8E6'
  billing: '#FFE1D6'
  billing-ink: '#9A3412'
  billing-subtle: '#FFF1EB'
  messages: '#E7E2FB'
  messages-ink: '#4A3BA8'
  messages-subtle: '#F3F0FD'
typography:
  display:
    fontFamily: "'Figtree Variable', system-ui, sans-serif"
    fontSize: '3.25rem'
    fontWeight: 650
    lineHeight: 1.08
    letterSpacing: '-0.025em'
  headline:
    fontFamily: "'Figtree Variable', system-ui, sans-serif"
    fontSize: '2rem'
    fontWeight: 650
    lineHeight: 1.1
    letterSpacing: '-0.02em'
  title:
    fontFamily: "'Figtree Variable', system-ui, sans-serif"
    fontSize: '1.125rem'
    fontWeight: 650
    lineHeight: 1.3
    letterSpacing: '-0.015em'
  figure:
    fontFamily: "'Figtree Variable', system-ui, sans-serif"
    fontSize: '2.5rem'
    fontWeight: 650
    lineHeight: 1.05
    letterSpacing: '-0.025em'
    fontFeature: "'tnum' 1"
  body:
    fontFamily: "'Figtree Variable', system-ui, sans-serif"
    fontSize: '1rem'
    fontWeight: 400
    lineHeight: 1.5
    fontFeature: "'tnum' 1"
  label:
    fontFamily: "'Figtree Variable', system-ui, sans-serif"
    fontSize: '0.875rem'
    fontWeight: 500
    lineHeight: 1.3
  mono:
    fontFamily: "'Geist Mono Variable', ui-monospace, monospace"
    fontSize: '0.75rem'
    fontWeight: 400
    lineHeight: 1.3
rounded:
  sm: '6px'
  md: '10px'
  lg: '14px'
  xl: '20px'
  2xl: '28px'
  full: '9999px'
spacing:
  '1': '0.25rem'
  '2': '0.5rem'
  '3': '0.75rem'
  '4': '1rem'
  '5': '1.25rem'
  '6': '1.5rem'
  '8': '2rem'
  '10': '2.5rem'
  '12': '3rem'
  '16': '4rem'
components:
  button-primary:
    backgroundColor: '{colors.evergreen}'
    textColor: '{colors.surface}'
    rounded: '{rounded.full}'
    padding: '0 20px'
    height: '40px'
  button-primary-hover:
    backgroundColor: '{colors.evergreen-light}'
  button-primary-active:
    backgroundColor: '{colors.evergreen-deep}'
  button-secondary:
    backgroundColor: '{colors.surface}'
    textColor: '{colors.ink}'
    rounded: '{rounded.full}'
    height: '40px'
  button-ghost:
    textColor: '{colors.evergreen-text}'
    rounded: '{rounded.full}'
    height: '40px'
  button-accent:
    backgroundColor: '{colors.coral-tint}'
    textColor: '{colors.ink}'
    rounded: '{rounded.full}'
    height: '40px'
  button-sm:
    height: '32px'
    padding: '0 16px'
  button-lg:
    height: '48px'
    padding: '0 24px'
  badge:
    backgroundColor: '{colors.sage-muted}'
    textColor: '{colors.ink-secondary}'
    rounded: '{rounded.full}'
    padding: '0 11px'
    height: '24px'
  badge-in-office:
    backgroundColor: '{colors.clinical}'
    textColor: '{colors.clinical-ink}'
  card:
    backgroundColor: '{colors.surface}'
    rounded: '{rounded.lg}'
    padding: '20px 24px'
  stat-card-alert:
    backgroundColor: '{colors.coral-tint}'
    textColor: '{colors.billing-ink}'
    rounded: '{rounded.lg}'
    padding: '20px 24px'
  nav-link-active:
    backgroundColor: '{colors.ink}'
    textColor: '{colors.surface}'
    rounded: '{rounded.full}'
    height: '36px'
  next-visit-hero:
    backgroundColor: '{colors.evergreen}'
    textColor: '{colors.surface}'
    rounded: '{rounded.2xl}'
---

# Design System: CareConnect

<!-- Recorded 2026-12-19 from the shipped "Fresh" redesign. Source of truth for values: packages/design-tokens/tokens.json (run `npm run tokens`), dark overrides in packages/design-system/src/styles/theme-dark.css. -->

## Overview

**Creative North Star: "The Family Health System"**

CareConnect should look like a calm, modern health system you would trust with your family. Headlines speak to the person in sentence case ("Hi Alice. Here's what's coming up."), real clinicians appear in real photographs, and soft rounded white surfaces sit on a sage-white ground so that one thing leads each screen: the evergreen next-visit panel in the portal, the coral longest-wait panel on the EHR tracking board.

Staff surfaces run dense (queues, tables, wait tracks) but stay quiet: light sidebar, hairline tables, hue pills only where status lives. Patient surfaces are gentle: big dates, a one-sentence answer to "what's next", and an obvious action. Motion is purposeful and time-aware (live clocks, countdown chips, growing wait tracks), and always resolves to a resting frame so Chromatic snapshots are stable.

Rejected: the first "Hospital signs" rendition (navy band, condensed uppercase labels, square plates, a colour band on every panel). It read as generic and machine-made. Also rejected: the grey one-blue-accent clinic dashboard, template SaaS, playful consumer wellness, and icon-tile + title + subtitle + chevron rows everywhere.

**Key Characteristics:**

- Sage-white ground, white rounded panels (14px; 20px for asides, 28px for the one hero).
- Evergreen primary, coral for "needs attention now", five service hues as soft tints with deep inks.
- Figtree everywhere in sentence case at 500/650 with tight tracking; Geist Mono only for identifiers.
- Pill buttons, pill badges, pill navigation.
- Real clinician stand-in photography with provenance sidecars.
- Light and dark themes on web; deterministic time in every story.

## Colors

A warm-neutral sage system anchored by one deep evergreen, one coral, and five service hues that mean the same thing on every surface.

### Primary

- **Evergreen** (#0E4D3C): the one primary action per view, the portal next-visit hero, the brand mark. Hover lifts to **Evergreen Light** (#13664F); press sinks to **Evergreen Deep** (#0A3A2D).
- **Evergreen Text** (#13664F): links, ghost buttons, focus rings, "All visits" style text actions.
- **Evergreen Tint** (#E3F4EA): ghost-button hover, quiet selected fills.

### Secondary

- **Coral** (#C2461F), **Coral Light** (#FF7A59), **Coral Tint** (#FFE9E1): attention, never decoration. The longest-wait stat card, the "Pay" and "Request refill" accents, long wait tracks, the emergency dot in the footer.

### Service hues (tertiary)

Each area has a tint, a deep ink for text on that tint, and a paler subtle wash for whole panels.

- **Front desk / mint** (#D3F0DE, ink #0E4D3C, subtle #ECF8F0): success and completed states, check-in.
- **Clinical / sky** (#DDEBFB, ink #1D4F91, subtle #EEF5FD): "In office", encounters, info.
- **Labs / amber** (#FFF1CC, ink #7A5200, subtle #FFF8E6): warnings, paperwork, pending results.
- **Billing / peach** (#FFE1D6, ink #9A3412, subtle #FFF1EB): balances, claims.
- **Messages / lilac** (#E7E2FB, ink #4A3BA8, subtle #F3F0FD): messages and results.

### Neutral

- **Sage Ground** (#F4F5F0): page background; also the Navbar and Sidebar background (chrome sits on the ground, not on a band).
- **Surface** (#FFFFFF): cards, tables, the floating nav track.
- **Sage Muted** (#ECEEE8): neutral pills, disabled fills, hover rows.
- **Hairline** (#E3E6DF) and **Hairline Strong** (#8C968F): borders; strong is for input outlines and secondary-button rings.
- **Ink** (#0F1A17), **Ink Secondary** (#4D5A55), **Ink Muted** (#66726C): text.
- **Ink Surface** (#0F1A17, raised #24302B, muted text #B5C0BA; tokens `--cc-sign*`): the one strong dark object in a group, such as the active nav pill, the active filter chip, "Start encounter" on the top queue row, the "Pay $45.00" pill. The token names are kept from the first redesign so markup stayed stable; they are not a licence to bring back signage.

### Dark theme (web only)

`[data-theme='dark']` swaps every role: evergreen-black ground (#0D1412), surfaces step up (#151E1B, #1C2724), primary brightens (#1A7A50) with mint text (#7FE0B4), coral lifts to #FF8A6B, service hues become deep tints with light inks (e.g. clinical #16304F / #B5D3FA), shadows go black. Where the ink surface would sink into dark cards, invert it (text colour as fill) so the strong action still leads.

### Named Rules

**The One Coral Rule.** Coral marks the single thing that needs attention now. If two coral elements compete on one screen, one of them is wrong.

**The Same Hue, Same Meaning Rule.** A service hue always means its area (badge, avatar tint, stat card wash, nav dot, timeline dot). Never pick a hue for variety.

## Typography

**Display and Body Font:** Figtree Variable (system-ui fallback). One geometric-humanist family for every headline, label and paragraph, chosen as the "better, more professional font" for the Fresh direction.
**Mono Font:** Geist Mono Variable (ui-monospace fallback), only for identifiers: MRNs (`CC-004217`), claim and confirmation numbers, codes, the dev domain chip.

Body text sets tabular figures globally (`font-variant-numeric: tabular-nums`) so times, waits and money align. Headings use `text-wrap: balance`. Everything is sentence case; there is no uppercase styling anywhere in the shipped CSS.

Scale (rem): 0.75, 0.875, 1, 1.125, 1.25, 1.5, 2, 2.5, 3.25.

### Hierarchy

- **Display** (650, 2-3.25rem, line-height 1.08, -0.025 to -0.03em): one greeting or page headline per screen; the portal home headline clamps 2rem to 2.75rem, with a softer 550-weight muted second sentence.
- **Headline** (h1-h4: 650, line-height 1.1-1.15, -0.02em; h1 -0.025em): page and section heads ("Tracking board").
- **Title** (650, 1.125rem, -0.015em): card and section titles ("Coming up", "Your care team"). Card titles use 600 at 1.25rem.
- **Figure** (`.cc-figure` / stat values: 650, 2.5rem, -0.025em, tabular): times, counts, money, vitals; the next-visit date is the largest figure on any screen.
- **Body** (400, 1rem, 1.5): paragraphs; secondary copy 0.875rem in Ink Secondary.
- **Label** (`.cc-sign-label`: 500, 0.875rem, Ink Secondary; 0.8125rem on stat cards): a small sentence-case label over a value ("Longest wait", "With", "Where").
- **Control text** (600, 0.875rem; 0.8125rem small; 1rem large): buttons, active nav, badges (0.75rem).

**The Two Weights Rule.** Headings and figures are 650; labels are 500; controls and emphasised names are 600. Avoid 700+ on web.

## Layout

- Spacing runs on a 4px base: 4, 8, 12, 16, 20, 24, 32, 40, 48, 64.
- Card padding 20px x 24px (md), 12px x 16px (sm), 24px x 32px (lg).
- Web navbar: 72px tall, content max-width 1440px, 24px side padding. EHR sidebar: 244px.
- Portal home: two columns, main plus a 26rem aside (gap 24px x 40px), collapsing to one column under 64rem with the timeline between hero and care team.
- Auto grids: `.cc-grid-auto` (min 280px), `--2` (min 340px), `--4` (min 180px), gap 16px.
- Touch: native minimum 44pt (`minTouch`); portal quick-action pills are 44px tall.

## Elevation & Depth

Soft and ambient, tinted with the ink (#0F1A17) rather than black. Surfaces mostly rest on `shadow-sm` plus a hairline; elevation rises only on hover or for the one hero.

**Shadow Vocabulary**

- **sm** (`0 1px 2px rgba(15, 26, 23, 0.05)`): resting cards, stat cards, nav track, pills.
- **md** (`0 10px 24px -12px rgba(15, 26, 23, 0.18)`): hover lift on interactive cards, primary-button hover, elevated cards.
- **lg** (`0 28px 56px -24px rgba(15, 26, 23, 0.30)`): overlays, modals, and the dark-theme hero.
- **Hero glow** (`0 28px 56px -28px rgb(14 77 60 / 0.6)`): the evergreen next-visit panel in light theme only.
- Dark theme replaces all three with black at 0.4 / 0.6 / 0.7.
- Native approximates sm/md/lg with ink-tinted iOS shadows and Android elevation 1 / 4 / 10.

**The Lift Rule.** Whole-surface click targets lift 2px and gain `shadow-md` on hover, and settle to `scale(0.995)` on press (`.cc-hover-lift`, `.cc-card--interactive`). Static surfaces never lift.

## Shapes

Softer rounded surfaces throughout, all from the radius scale: 6px for focus rings and tiny plates, 10px for area-sign plates and inputs, 14px for cards and stat cards, 20px for asides such as the "Coming up" card and the native slot picker, 28px only for the single hero, and full pills for buttons, badges, chips, nav and countdowns. Avatars are circles. Never nest one card inside another. Photography is clipped by its rounded panel, never floated loose.

## Logo

The "Pulse C": a white C that opens into a mint heartbeat, on a rounded evergreen tile, beside the "CareConnect" wordmark in Figtree semibold, sentence case. Drawn on a 48-unit grid (`CareConnectLogo` on web, `Logo` / `LogoMark` on native).

- **Full mark (above 24px):** tile radius 12, C stroke 4.4, a two-peak pulse at 3.4. Used for headers (including the 26pt mobile app header), the login panel, app icons and the apple-touch icon.
- **Small mark (24px and below):** tile radius 11, C stroke 6, a single-peak pulse at 5. Used for favicons, tabs and tiny avatars. Both components switch automatically at 24px (web `sm` is 24px; native `LogoMark size <= 24`).
- **Colours:** tile evergreen `#0E4D3C`, C white, pulse mint `#7FE0B4`. The tile stays evergreen in the dark theme (where `--cc-primary` lightens) and gains a faint white hairline on dark or evergreen grounds so its edge still reads. The mint has no light-theme token; it matches the dark theme's `--cc-primary-text`.
- **Clear space:** 25% of the tile on every side (12px around a 48px tile). **Minimum size:** 16px.
- **App icons:** iOS and the apple-touch icon use a square evergreen field with the C and pulse centred (the platform rounds the corners). The Android adaptive foreground keeps the mark inside the central 66% safe zone over an evergreen background.

**Don't** colour any part of the mark red or coral, recolour the pulse, or set the C and pulse without their tile on busy photographs.

## Components

### Buttons

Soft pills with fixed heights so dense rows never crowd (CC-112): web 32 / 40 / 48px (sm / md / lg), native 36 / 44 / 52. Labels pad horizontally only.

- **Primary:** evergreen fill, white text; hover evergreen-light plus `shadow-md`; press evergreen-deep. One per view.
- **Secondary:** white pill with an inset hairline ring; hover sage-muted plus a strong ring.
- **Ghost:** evergreen text, no fill; hover evergreen tint.
- **Accent:** coral tint, ink text, faint coral ring; for "needs attention" actions such as paying.
- **Danger:** error fill, white text.
- **States:** press scales to 0.98 (native 0.97 with a spring back); focus is a 2px evergreen-text outline at 2px offset following the pill; disabled is sage-muted with muted text; busy shows a spinner and `aria-busy`.

### Badges

Soft status pills: 24px tall, 12px semibold, sentence case, optional 7px dot. Status maps to service hues (completed = mint, warning = amber, in office = sky with a pulsing live dot, prebooked = neutral, cancelled = error tint). Status changes cross-fade the tint.

### Cards and stat cards

White, 14px radius, hairline at 70% and `shadow-sm`. Stat cards add a quiet label and a 2.5rem tabular figure that slides in when it changes; an area variant washes the whole panel in that hue's subtle tint, and `alert` uses coral tint with billing ink for the one figure that needs attention (longest wait leads the EHR row of four).

### Navigation

- **Navbar (web):** logo left; places in a pill group on a white floating track; the current place is an ink pill; area places carry a small hue dot; on narrow screens the places move into a rounded floating panel under a menu pill.
- **Sidebar (EHR):** light column on the ground; the current item is a white rounded tile with a soft shadow; counts are neutral pills; group labels are small muted sentence case.

### Avatars

Circles at 28 / 36 / 48 / 64px. Photo when there is one (cropped at center 20%), otherwise initials in a service hue's ink on its tint. On the evergreen hero, native adds a light ring.

### Inputs

40px fields (matching button md) with a 1px strong-hairline border and 10px radius, sentence-case label above. Hover darkens the border to ink secondary, focus turns it evergreen text, error uses error text, disabled drops to the plain hairline.

### Quick-action pills (portal home)

White 44px pills with an inset hairline and `shadow-sm`, a leading icon and a sentence-case verb (Book a visit, Message care team, Request refill), set beside the greeting headline; hover fills sage-muted, press scales to 0.98.

### Signature: next-visit hero (portal `NextVisitSign`, native `NextVisitHero`)

An evergreen panel (28px radius, hero glow) with the next visit set large on the left: a translucent countdown chip with a live dot, the date as the largest figure, time and visit type, "With" and "Where" labels, then pill actions (a mint "Check in early" plus outlined white pills). The assigned clinician's portrait fills the right third. One hero per screen. With no visit, the clinic lobby photograph stands in. A shorter `compact` variant leads My visits; once the patient has checked in, its chip reads "You're checked in" in place of the countdown.

### Signature: My visits

The page headline is one sentence naming the next visit ("Your next visit is Tue, Oct 20 with Dr. Maya Chen.", clinician clause muted), or "Nothing booked yet." with Book a visit as the page's primary pill. The compact next-visit panel follows (grouped under Today when the visit is today). Other visits are date rows on one white 20px surface: a date tile on the visit type's tint (mint in person, sky video), time, reason, photo avatar and clinician, place, status pill and a "Manage visit" pill. Only past visits are a table, and on phones each table row folds into two lines. Portal page headers are the headline alone, without an area tile.

### Medications

The headline counts what the patient takes and names the next run-out in the muted clause ("You take 2 medications. Lisinopril runs out Fri, Oct 23."; "Your lisinopril refill is with Dr. Chen." once requested; "No medications on file." when empty). The medication that runs out soonest leads as one 20px card: name with its strength muted, the sig in words ("By mouth, once daily"), prescriber photo avatar, pharmacy and refills left, then the run-out date as the card's figure over a supply track, the primary "Request refill" pill (it sends the request directly) and a "Change pharmacy or add a note" text action to the refill form. Within seven days the card and track take the labs (amber) wash; coral only once the supply has run out. A pending request replaces the button with a sky "Refill requested" pill and who it went to. Other current medications are rows on one white surface (name and sig, prescriber and pharmacy, run-out date with a small track, refill pill or a small "Request refill"); finished or stopped prescriptions fold under a quiet "Past medications" disclosure. Refill status only counts requests made since the current order.

### Results

The headline says what came back and whether the clinician wrote about it ("Your lipid panel is back. Dr. Okafor added a note."), or "No new results." after two weeks, or "No results yet." The newest result leads as a split 20px card: on white, the test, date and ordering clinician, then each value as a figure with an In range (mint) or Above/Below range (amber) pill and a range bar (a mint band for the reference range, a marker for the value, amber when outside, always with the text label and "Range: under 130 mg/dL" beneath); on the results (lilac) wash, the clinician's latest note with photo avatar, then "Message Dr. X" (primary, into that thread) and "View details". Tests still at the lab sit under "Not back yet" with an amber "Ordered, not back yet" pill. Earlier results are grouped by test on one white surface, each value a row of date, value, flag pill and View, so a value sits beside the ones before it. Reference limits come from the lab result (`referenceLow` / `referenceHigh`); without them the flag stands alone.

### Signature: "Coming up" timeline

A white aside card (20px radius) with a date rail: a right-aligned date column (month small, day large 650), a 12px dot coloured by item hue on a 1.5px hairline, then title, body, optional wait/progress track and a soft hue pill action. A **Today** marker (a live dot with a mint line running to both card edges, label "Today, Sun Oct 18") sits between past and future items. The balance pill is the one ink pill in the card.

### Signature: care-team strip

Three clinicians (Dr. Maya Chen, Dr. Samuel Okafor, Dr. Priya Raman) as photo avatars with a 3px surface ring, name (600), specialty, and a "Message" text link. Native renders the same as `CareTeamStrip`.

### Signature: tracking board queue (EHR)

Four stat cards led by longest wait, then filter chips (active chip is an ink pill), then a hairline table: initials avatar on hue tint, name with mono MRN and age, scheduled time, a 6px rounded wait track that turns amber then coral as the wait grows, visit and provider in two lines, hue status badge, and one pill action per row (ink for the top in-office row).

### Native specifics

`ListRow` takes an `overline` (who and when) and a `meta` slot pinned to the overline's end (date, unread badge) that never wraps; rows stack trailing content under text at accessibility sizes. `SlotPicker` uses 20px groups and 14px slots. `MessageBubble` and `Avatar` follow the web roles. Text scales with the OS (`FontScale`), and Figtree is loaded per weight (400/500/600/700; 650 rounds to 600).

### Photography

- Real clinician and clinic photographs only, framed in rounded panels or circular avatars. No illustrations, stock icons-as-people or AI faces.
- Every raster ships with a `.jpg.json` provenance sidecar (source, photo id, page, photographer, licence, usage) next to it, in both `apps/portal/src/assets/photos` and `apps/portal-mobile/assets/photos`.
- The photos are licensed Unsplash stand-ins. The people pictured are not the fictional clinicians; files are mapped to the demo clinicians by name (`dr-maya-chen`, `dr-samuel-okafor`, `dr-priya-raman`) in `apps/portal/src/lib/clinicians.ts` and `apps/portal-mobile/src/lib/photos.ts`.
- Clinician names in fixtures and seeds come from the demo roster (Maya Chen, Samuel Okafor, Priya Raman); do not invent new clinicians.
- No invented claims around photos or anywhere else: no testimonials, certifications, HIPAA/SOC 2 badges, outcome stats or real company names. Data is synthetic; companies are fictional; demo accounts use se-tools.net.

### Motion

- **Easing:** `ease-out` `cubic-bezier(0.22, 1, 0.36, 1)` for everything, on web and native alike (native reads it from the generated tokens). No bouncy overshoot, with one exception: `ease-spring` `cubic-bezier(0.34, 1.2, 0.64, 1)` is a gentle confirmation used only by the booking-confirmed ticket entrance (from scale 0.85). Selection checks and the current booking step settle with `ease-out` from scale 0.85; the switch thumb and file-drop zone use `ease-out`.
- **Durations:** fast 150ms (hover, press, colour), base 240ms (state, swaps, badges), slow 480ms (entrances, track growth). `--cc-transition` is 180ms ease-out.
- **Utilities (web):** `.cc-rise` (fade up 10px, stagger 50ms via `--cc-stagger-index`), `.cc-rise-children` (auto-staggers the first eight children), `.cc-hover-lift`, `.cc-live-dot` (pulsing ring, 1.8s), `.cc-track` / `.cc-track__fill` (6px bar that grows in and slides to new values), `.cc-swap` (re-key on change to slide new content in).
- **Native:** `Reveal` (fade + 12px rise, 50ms stagger), `usePressScale` (0.97 spring), `LiveDot`, `SwapText`, gated by `MotionProvider` / the OS Reduce Motion setting.

**The Resting Frame Rule.** Every keyframe ends on the element's visible resting state. Reduced motion collapses all animations and transitions to 0.01ms and jumps to that frame; Chromatic pauses CSS animations at their end and snapshots the same frame.

**The Fixed Clock Rule.** Anything time-dependent (countdowns, waits, "Today" markers, greetings) takes an injectable `now`. Stories pass a fixed `STORY_NOW` (`2026-10-18T14:05:00-05:00` in `apps/portal/src/fixtures/stories.ts`) so snapshots never drift. Each showpiece has exactly one `LiveClock` story on the real clock, which is intentionally non-deterministic; leave it that way.

## Do's and Don'ts

### Do:

- **Do** take every colour, radius, space, shadow and motion value from `--cc-*` tokens (web) or `@careconnect/design-tokens` (native); change them in `packages/design-tokens/tokens.json` and run `npm run tokens`.
- **Do** write every headline, label, button and badge in sentence case, Figtree 650 for headings with -0.02em tracking.
- **Do** keep buttons as pills at fixed heights (32 / 40 / 48px web; 36 / 44 / 52 native), one evergreen primary per view.
- **Do** use service hues by area meaning, with the `-ink` token for text on the tint and `-subtle` for whole-panel washes.
- **Do** reserve coral for the one thing that needs attention now (longest wait, balance due, refill running out).
- **Do** set times, counts, money and vitals in tabular figures; set MRNs and claim numbers in Geist Mono.
- **Do** design and story every state: loading, empty, long names, large text, dark theme (web), no visit.
- **Do** pass a fixed `now` to time-dependent components in stories and keep one `LiveClock` story per showpiece.
- **Do** ship each photograph with its `.jpg.json` provenance sidecar and map it to a demo clinician.

### Don't:

- **Don't** return to the rejected "Hospital signs" look: navy bands, condensed uppercase labels, square plates, a colour band on every panel.
- **Don't** add uppercase eyebrows or kickers above headlines; a small sentence-case label over a value is the only overline.
- **Don't** build icon-tile + title + subtitle + chevron rows as the default list pattern.
- **Don't** nest a card inside a card, or give anything but the single hero the 28px radius and hero shadow.
- **Don't** borrow any real health system's name, logo or palette.
- **Don't** invent clinicians, testimonials, certifications, compliance badges, outcome numbers or real companies.
- **Don't** write a keyframe whose last frame is hidden or off-position; don't read `Date.now()` directly in a component that a story renders.
- **Don't** assume dark mode on native: the Expo app is light only until native theming lands.
- **Don't** hardcode hex values in app CSS; there are none today.
