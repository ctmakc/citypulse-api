# CityPulse API

Server for [CityPulse](https://citypulse.mmix.biz): NestJS, Prisma, PostgreSQL, Redis.
Live health check: https://citypulse.mmix.biz/api/v1/health

## What it does

- **Permits** (`src/permits`): a public application, a completeness and zoning check with by-law clauses, a staff queue, a decision made by a person, and a status page by reference number. A minor variance and building permits for houses, with files, letters, a decision PDF, questions to departments and inspections.
- **Resident reports** (`src/reports311`, `src/work-orders`): report, routing to a department, a work order, and a resolution note the resident can read.
- **Demo cities** (`src/demo`): every visitor gets a private tenant with sample data. It is deleted after 24 hours.
- Assets, alerts, capital projects, PDF and Excel exports, audit log.

## How the permit check works

1. `zones.ts` holds the limits of the 20 residential zones of City of Vaughan By-law 001-2021: numbers, clauses and pages, with explanations in our own words. The text of the by-law is not stored. `permit-rules.ts` turns them into rules for one lot, `building.ts` holds the documents of building permits and `inspections.ts` the stages of inspections.
2. `findNumbers` finds every length, percentage and parking count in the text, in digits or words, and converts feet, inches and centimetres. Ranges and "20 x 30 ft" sizes are left out.
3. A language model says what each found number describes. `assignNumbers` ignores anything that is not in the list, so the model cannot supply a number. The height of a shed, garage or fence is never taken for the house.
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
| `GROQ_API_KEY`, `NVIDIA_API_KEY` | model providers, both optional. Texts and pictures have separate lists of models in `src/ai/ai.service.ts`; when one refuses, the next is asked. A photo that every model refused is read on the server itself with tesseract (`src/ai/local-reader.ts`), which has no quota |
| `AI_DAILY_LIMIT`, `AI_DAILY_PICTURE_LIMIT` | questions per day about texts and about pictures, default 200 each. Groq allows 100 free requests a day per model, so the model that reads pictures never gets a text |
| `AI_TEST_URL` | tests only, ignored in production: the address that answers instead of every model |
| `API_PROXY_KEY` | shared with the site: lets it pass the visitor's address for the rate limits |
| `AGENT_CRON` | `on` refreshes agent findings every 15 minutes |
| `SEED_ADMIN_PASSWORD` | required only by `prisma db seed` |

## Limits

One city is loaded (Vaughan, residential zones). The zone is chosen by the applicant or a clerk, not found from the address; site-specific exceptions go to a person. Titles and labelled numbers are read from PDF files and pictures, drawings are not measured. No email is sent and no fees are taken.

## Tests that involve a language model

`live-files`, `live-paths`, `live-building`, `live-inspections` and `live-zones` send applications, and an application makes the server ask a model. They run on a stand: the built server with its own database and a local program that answers instead of the models. The free quota stays for real drawings.

```bash
npm run build && node test/stand.mjs                 # Node 22 and docker
CASES=base.jsonl.gz node test/stand.mjs              # with earlier decisions, adds live-zones
```

The stand also sends a photo of a drawing while models refuse: 429, 503, a reply that is not JSON, all of them at once (the machine needs `tesseract` for that). These tests stop at once when pointed at any other server; `LIVE_MODEL=1` allows one deliberate live run.
