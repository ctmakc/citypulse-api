/**
 * Pothole reports, street corners and traffic counts of the City of Toronto, in a schema of their own like `bl`.
 * Every load fills `rd_new` and then takes the place of `rd` in one transaction.
 */
export const ddl = (s: string): string[] => [
  `DROP SCHEMA IF EXISTS ${s} CASCADE`,
  `CREATE SCHEMA ${s}`,
  // points: [[lat, lon], ...]. Two streets may meet more than once, and a few corners in the reports have no point.
  `CREATE TABLE ${s}.corner (
    id int PRIMARY KEY, a text NOT NULL, b text NOT NULL, a_key text NOT NULL, b_key text NOT NULL, points jsonb NOT NULL)`,
  // at is the wall clock in Toronto, as the City writes it: 2026-03-15T17:53
  `CREATE TABLE ${s}.report (corner_id int NOT NULL, at text NOT NULL, type text NOT NULL, status text NOT NULL)`,
  `CREATE TABLE ${s}.traffic (
    key text NOT NULL, street text NOT NULL, name text NOT NULL, per_day int NOT NULL, counted date NOT NULL, lat float8 NOT NULL, lon float8 NOT NULL)`,
  `CREATE TABLE ${s}.meta (loaded_at timestamptz NOT NULL, file_date date NOT NULL, first_report text NOT NULL, last_report text NOT NULL,
    reports int NOT NULL, unplaced int NOT NULL, corners int NOT NULL, counts int NOT NULL)`,
];

export const finish = (s: string): string[] => [
  `CREATE INDEX ON ${s}.corner (a_key)`,
  `CREATE INDEX ON ${s}.corner (b_key)`,
  `CREATE INDEX ON ${s}.report (corner_id)`,
  `CREATE INDEX ON ${s}.traffic (key)`,
  `ANALYZE ${s}.corner`,
  `ANALYZE ${s}.report`,
  `ANALYZE ${s}.traffic`,
];
