---
'@careconnect/types': minor
'@careconnect/api-client': minor
---

Shared types and the API client cover the redesigned apps' new endpoints. The client now sends the `X-CareConnect-Client` header and relies on the API's session cookie on the web; only the mobile client stores a bearer token. Apps call `configureClient('ehr' | 'portal' | 'mobile')` at startup; it defaults to `ehr`.
