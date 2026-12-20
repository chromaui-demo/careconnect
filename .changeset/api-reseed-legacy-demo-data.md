---
"@careconnect/api": patch
---

Reseed demo data that predates the demo clock. A database first seeded by the older seed kept that day's dates, so today's tracking board stayed empty. A one-time migration empties its data tables and the demo seed writes today's data, as on a new install, with the same logins. The deploy's pre-migration backup keeps the old data.
