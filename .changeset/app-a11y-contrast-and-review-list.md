---
"@careconnect/ehr": patch
"@careconnect/portal": patch
---

Fix the accessibility violations Chromatic found in the EHR and Portal Storybooks. EHR: allergy chips in the patient banner and the reference range on a critical vital sign now meet WCAG AA contrast. Portal: the booking ticket's reference number meets WCAG AA contrast, and the booking review's Change links sit inside the definition list as `dd` elements, so screen readers announce each row correctly. No layout change.
