# CityPulse API

Server for [CityPulse](https://citypulse-innova.vercel.app): NestJS, Prisma, PostgreSQL, Redis.
Live health check: https://citypulse-api.finmozg.com/api/v1/health

## What it does

- **Permits** (`src/permits`): a public application, a completeness and zoning check with by-law clauses, a staff queue, a decision made by a person, and a status page by reference number.
- **Resident reports** (`src/reports311`, `src/work-orders`): report, routing to a department, a work order, and a resolution note the resident can read.
- **Demo cities** (`src/demo`): every visitor gets a private tenant with sample data. It is deleted after 24 hours.
- Assets, alerts, capital projects, PDF and Excel exports, audit log.

## How the permit check works

1. `permit-rules.ts` holds the City of Vaughan rules (By-law 001-2021, R3 zone) with clauses and links.
2. A language model reads the applicant's text and returns numbers with the exact words that state them.
3. `verifyExtraction` drops every number whose quote is not in the text. An invented value cannot get further.
4. `runCheck` compares the numbers with the by-law. This step is plain code.
5. Missing or contradictory numbers are marked for a person. The check never changes the application status.

If the model is unavailable or the daily limit is reached, steps 4 and 5 still run on the numbers typed into the form.

## Run locally

```bash
docker compose up -d          # PostgreSQL and Redis
npm ci
npx prisma generate && npx prisma db push
npm run start:dev             # http://localhost:3096/api/v1
npm test
```

| Variable | Meaning |
| --- | --- |
| `DATABASE_URL`, `JWT_SECRET` | required |
| `REDIS_HOST`, `REDIS_PORT` | job queue for report exports |
| `CORS_ORIGIN` | allowed web origins, comma separated |
| `GROQ_API_KEY`, `NVIDIA_API_KEY` | model providers, tried in this order; both optional |
| `AI_DAILY_LIMIT` | model calls per day, default 90 |
| `AGENT_CRON` | `on` refreshes agent findings every 15 minutes |
| `SEED_ADMIN_PASSWORD` | required only by `prisma db seed` |

## Limits

One rule set is loaded (Vaughan, R3, minor variance). Uploaded drawings are not read: the applicant types the numbers and ticks the documents. No email is sent.
