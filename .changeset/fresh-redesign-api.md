---
'@careconnect/api': major
---

Sign-in now uses server-side sessions instead of JSON Web Tokens. The EHR and the Portal each get an HttpOnly, SameSite=Strict session cookie, and the mobile app gets a bearer token for a patient-only session. Every request must name its client in the `X-CareConnect-Client` header (`ehr`, `portal` or `mobile`). Sessions are held in memory, so restarting the API signs everyone out, and older EHR and Portal builds can no longer sign in: deploy the API together with the new EHR and Portal. `JWT_SECRET` is no longer read.

The API also adds security headers, limits failed sign-ins to 15 a minute per address, validates request bodies, and trusts only the local reverse proxy for client addresses. New endpoints serve the redesigned apps: patient summaries and duplicate matching, vitals and extended chart data, undoing a check-in, claim scrubbing and a monthly billing summary, report overviews, and fax and lab inbox actions. Migrations 0003, 0004 and 0006 to 0008 run on start: they add the new tables and replace the demo data with fictional clinicians, payers, labs and pharmacies (Dr. Sarah Chen becomes Dr. Maya Chen and Dr. Michael Torres becomes Dr. Samuel Okafor; their sign-in emails stay the same).
