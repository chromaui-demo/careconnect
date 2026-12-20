---
"@careconnect/api": patch
---

Keep the demo data current. The API moves every demo timestamp forward to today when it starts and hourly, so a long-running environment keeps today's tracking board, upcoming visits and recent results. API deploys also raise the server's Node.js to the version in `.nvmrc` and drop the unused `JWT_SECRET`.
