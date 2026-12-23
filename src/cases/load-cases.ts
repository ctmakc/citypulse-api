/**
 * Loads the case base: node dist/src/cases/load-cases.js < base.jsonl.gz
 * Each line is {"t":"source"|"decision"|"clause", ...}. Everything goes into a new
 * schema first and replaces the old one in a single transaction, so readers never see half a base.
 */
import { createInterface } from 'node:readline';
import { createGunzip } from 'node:zlib';
import { Client } from 'pg';
import { KIND_KEYS, workType } from './case-kinds';
import { addressKey, departurePct } from './cases.logic';
import { ddl } from './schema';

interface RawVariance {
  kind: string;
  required: number | null;
  proposed: number | null;
  unit: string;
  rule: 'min' | 'max';
  clause?: string | null;
  text?: string | null;
}
type Row = Record<string, unknown>;

const HOUSES = ['detached', 'semi', 'townhouse', 'accessory'];

/** Keeps only variances that really depart from the standard; a slip in reading gives an impossible size. */
export function usable(v: RawVariance): (RawVariance & { departure: number }) | null {
  if (!KIND_KEYS.includes(v.kind as never) || v.required === null || v.proposed === null) return null;
  const departure = departurePct(Number(v.required), Number(v.proposed), v.rule);
  if (departure === null || departure <= 0 || departure > 400) return null;
  return { ...v, departure };
}

async function insert(db: Client, table: string, columns: string[], rows: unknown[][]) {
  const per = 500;
  for (let i = 0; i < rows.length; i += per) {
    const part = rows.slice(i, i + per);
    const mark = (r: number, c: number) => '$' + String(r * columns.length + c + 1);
    const marks = part.map((_, r) => `(${columns.map((__, c) => mark(r, c)).join(',')})`);
    await db.query(`INSERT INTO ${table} (${columns.join(',')}) VALUES ${marks.join(',')}`, part.flat());
  }
}

async function main() {
  const src: Row[] = [];
  const dec: Row[] = [];
  const law: Row[] = [];
  for await (const line of createInterface({ input: process.stdin.pipe(createGunzip()) })) {
    if (!line.trim()) continue;
    const row = JSON.parse(line) as Row;
    (row.t === 'source' ? src : row.t === 'clause' ? law : dec).push(row);
  }
  if (!src.length || !dec.length) throw new Error('No sources or decisions in the input: the base is left as it was');

  const db = new Client({ connectionString: process.env.DATABASE_URL });
  await db.connect();
  try {
    await db.query('BEGIN');
    await db.query('DROP SCHEMA IF EXISTS kb_new CASCADE');
    await db.query(ddl('kb_new'));
    const count = new Map<string, number>();
    for (const d of dec) count.set(d.source as string, (count.get(d.source as string) ?? 0) + 1);
    await insert(
      db,
      'kb_new.source',
      ['key', 'title', 'license', 'license_url', 'url', 'retrieved', 'records', 'note'],
      src.map((s) => [s.key, s.title, s.license, s.license_url ?? null, s.url, s.retrieved, count.get(s.key as string) ?? 0, s.note ?? null]),
    );
    const variances: unknown[][] = [];
    const decisions = dec.map((d) => {
      const all = (d.variances as RawVariance[]) ?? [];
      for (const v of all) {
        const u = usable(v);
        if (u) variances.push([d.id, u.kind, u.required, u.proposed, u.unit, u.rule, u.departure, u.clause ?? null, u.text ?? null]);
      }
      return [
        d.id, d.source, d.city, d.body, d.file_no ?? null, d.address ?? null, addressKey(d.address as string), d.zone ?? null, d.building ?? null,
        HOUSES.includes(d.building as string), workType(d.summary as string)?.key ?? null, d.date ?? null, d.date_received ?? null, d.summary ?? null,
        d.outcome, d.outcome_raw ?? null, d.conditions ?? [], d.tests ? JSON.stringify(d.tests) : null, d.reasons ?? null,
        d.url, d.url_kind ?? 'dataset', d.pick ?? 'extra', Math.max(1, all.length),
      ];
    });
    await insert(
      db,
      'kb_new.decision',
      ['id', 'source', 'city', 'body', 'file_no', 'address', 'address_key', 'zone', 'building', 'houses', 'work', 'date', 'filed', 'summary', 'outcome',
        'outcome_text', 'conditions', 'tests', 'reasons', 'url', 'url_kind', 'pick', 'variance_count'],
      decisions,
    );
    await insert(db, 'kb_new.variance', ['decision_id', 'kind', 'required', 'proposed', 'unit', 'rule', 'departure', 'clause', 'text'], variances);
    await insert(
      db,
      'kb_new.clause',
      ['id', 'doc', 'doc_key', 'clause', 'title', 'text', 'topics', 'edition', 'in_force_from', 'amended_by', 'url', 'retrieved', 'license'],
      law.map((c) => [
        c.id, c.doc, c.doc_key, c.clause, c.title ?? null, c.text, c.topics ?? [], c.edition ?? null, c.in_force_from ?? null,
        c.amended_by ?? null, c.url, c.retrieved ?? null, c.license ?? null,
      ]),
    );
    await db.query('DROP SCHEMA IF EXISTS kb CASCADE');
    await db.query('ALTER SCHEMA kb_new RENAME TO kb');
    await db.query('COMMIT');
    await db.query('ANALYZE kb.decision, kb.variance, kb.clause');
    console.log(`loaded: ${src.length} sources, ${dec.length} decisions, ${variances.length} variances, ${law.length} clauses`);
  } catch (err) {
    await db.query('ROLLBACK');
    throw err;
  } finally {
    await db.end();
  }
}

if (require.main === module) {
  main().catch((err: Error) => {
    console.error(err.message);
    process.exit(1);
  });
}
