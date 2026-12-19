# CaseGPT daily usage

Run these commands from the backend directory after configuring PostgreSQL and the matching private INTERNAL_SERVICE_KEY in both services.

```sh
npx prisma migrate deploy --config prisma7.config.ts
npx prisma generate --config prisma7.config.ts
npm start
```

Restart FastAPI with the updated code too. Keep port 8000 private. Browser clients use the JWT-protected Node API. The FastAPI health check remains public.

## Configuration

The migration assigns FREE to new and existing accounts. Edit the FREE_* variables shown in .env.example and restart every Node instance with the same configuration. Daily limits accept nonnegative integers or unlimited. The per-file PDF maximum accepts whole MB (1,048,576 bytes each). The plan registry lives in src/config/plans.js. Unknown plans fail closed. Only server code can assign a plan.

## API

GET /api/usage returns the authenticated user's plan, file size limit, server time, next reset time and feature counters under data. A successful metered response includes the same snapshot under usage. Each feature exposes limit, consumed, reserved, remaining and warning. Unlimited features use null for limit and remaining. Remaining excludes active reservations. Warnings start at 80% of the daily cap.

HTTP 429 returns code USAGE_LIMIT, a message, Retry-After and usage for the blocked feature, including resetAt. Requests still in progress can temporarily occupy the last slots.

| Counter | Counted actions |
| --- | --- |
| research | Conversation chat, legal summaries and completed AI research answers |
| searches | GET /api/search/semantic?query=..., POST /api/search/hybrid, legal provisions and similar cases |
| uploads | PDF uploads that reach READY |
| documentQA | Successful private document questions |
| comparisons | Direct legal comparisons and agent comparisons |
| reports | Successful report generations. Downloads are free. A report that performs a judgment comparison also uses one comparison. |
| library | Legal document list requests |
| bookmarks | New bookmark creations |

Agent calls with two distinct case IDs reserve capacity for both possible routes, then count only the selected operation. Clarifications and agent fallback responses release their reservations. Reports with a pair of case IDs reserve both reports and comparisons, then release the comparison slot if unused. Internal retrieval, retries and FastAPI calls never increment counters.

## Consistency

PostgreSQL computes the Asia/Kolkata calendar day at admission. A request crossing midnight belongs to its start day. The next day's counters start empty without a reset job. A short user row lock serializes reservations and settlement across processes. The lock is released before calling external services. Success converts a request's reservations to daily increments in one transaction. Errors release the reservations. Abandoned reservations expire after 15 minutes and cannot be settled afterward. Keep this interval above the upstream request timeouts.

## Verification

Run npm test against a migrated local test database. The suite creates temporary users and upload files, runs the real Express routes and PostgreSQL transactions against a local AI stub, then removes its fixtures. The tests use the default Free limits regardless of environment overrides.

