/**
 * The case base lives in its own Postgres schema, outside Prisma: `prisma db push`
 * manages only `public`, so an app release can never drop or lock 30 000 decisions.
 */
export const ddl = (s: string) => `
CREATE SCHEMA ${s};
CREATE TABLE ${s}.source (
  key text PRIMARY KEY, title text NOT NULL, license text NOT NULL, license_url text,
  url text NOT NULL, retrieved date NOT NULL, records int NOT NULL DEFAULT 0, note text);
CREATE TABLE ${s}.decision (
  id text PRIMARY KEY, source text NOT NULL REFERENCES ${s}.source(key), city text NOT NULL, body text NOT NULL,
  file_no text, address text, address_key text, zone text, building text, houses boolean NOT NULL, work text,
  date date, filed date, summary text, outcome text NOT NULL, outcome_text text, conditions text[] NOT NULL,
  tests jsonb, reasons text, url text NOT NULL, url_kind text NOT NULL, pick text NOT NULL, variance_count int NOT NULL);
CREATE TABLE ${s}.variance (
  decision_id text NOT NULL REFERENCES ${s}.decision(id), kind text NOT NULL, required double precision NOT NULL,
  proposed double precision NOT NULL, unit text NOT NULL, rule text NOT NULL, departure double precision NOT NULL,
  clause text, text text);
CREATE TABLE ${s}.clause (
  id text PRIMARY KEY, doc text NOT NULL, doc_key text NOT NULL, clause text NOT NULL, title text, text text NOT NULL,
  topics text[] NOT NULL, edition text, in_force_from text, amended_by text, url text NOT NULL, retrieved date, license text);
CREATE INDEX ON ${s}.variance (kind, departure);
CREATE INDEX ON ${s}.variance (decision_id);
CREATE INDEX ON ${s}.decision (work, houses);
CREATE INDEX ON ${s}.decision (address_key);
CREATE INDEX ON ${s}.clause USING gin (topics);
`;
