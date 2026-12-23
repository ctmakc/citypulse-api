/**
 * The city's by-law investigation file lives in its own schema, outside Prisma, like `kb`.
 * Every load fills `bl_new` and then takes the place of `bl` in one transaction.
 */
export const ddl = (s: string): string[] => [
  `DROP SCHEMA IF EXISTS ${s} CASCADE`,
  `CREATE SCHEMA ${s}`,
  // kind: 'request' is an investigation, 'order' is a notice or an order. The city lists them as separate entries.
  `CREATE TABLE ${s}.record (
    id bigint PRIMARY KEY, number text NOT NULL, kind text NOT NULL, type text NOT NULL,
    opened date, status text NOT NULL, closed boolean NOT NULL)`,
  `CREATE TABLE ${s}.address (
    record_id bigint NOT NULL, label text NOT NULL, house_from int NOT NULL, house_to int NOT NULL,
    suffix text NOT NULL, street text NOT NULL, type text NOT NULL, dir text NOT NULL)`,
  // text is kept only when the city used the same wording in several files (see COMMON_TEXT)
  `CREATE TABLE ${s}.defect (record_id bigint NOT NULL, text text, open boolean NOT NULL)`,
  `CREATE TABLE ${s}.meta (loaded_at timestamptz NOT NULL, file_date date NOT NULL, first_opened date, last_opened date,
    records int NOT NULL, addresses int NOT NULL)`,
];

/** Officers type some findings by hand. A sentence seen in fewer files than this may name a person, so it is dropped. */
export const COMMON_TEXT = 5;

export const finish = (s: string): string[] => [
  `UPDATE ${s}.defect SET text = NULL WHERE text NOT IN (
    SELECT text FROM ${s}.defect WHERE text IS NOT NULL GROUP BY text HAVING count(DISTINCT record_id) >= ${COMMON_TEXT})`,
  `CREATE INDEX ON ${s}.address (street, house_from)`,
  `CREATE INDEX ON ${s}.address (label)`,
  `CREATE INDEX ON ${s}.defect (record_id)`,
  `ANALYZE ${s}.record`,
  `ANALYZE ${s}.address`,
  `ANALYZE ${s}.defect`,
];
