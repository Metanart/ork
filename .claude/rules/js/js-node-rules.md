---
paths:
  - 'apps/server/**'
  - 'packages/agent-pipeline/**'
  - 'packages/database/**'
  - 'packages/browser-testing/**'
---

# JavaScript Node.js Rules

## Environment

- Validate required environment variables at application startup.
- Avoid hardcoded environment-specific values.

## Rate Limits

- Rate-limit public endpoints.
