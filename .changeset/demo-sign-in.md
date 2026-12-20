---
"@careconnect/api": minor
"@careconnect/api-client": minor
"@careconnect/ehr": minor
"@careconnect/portal": minor
---

Sign in to the demo accounts without the password. The EHR and Portal login forms arrive with `admin@se-tools.net` and `alice.smith@se-tools.net` filled in, and the password field holds a masked stand-in that cannot be revealed. Submitting the form unchanged signs in through the new `POST /api/auth/demo-login`, which checks the account still has the environment's seeded password, so the browser never receives the password. Typing a password signs in as before. Set `DEMO_SIGN_IN=off` in the API's environment to require the password.
