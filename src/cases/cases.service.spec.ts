import { NotFoundException, ServiceUnavailableException } from '@nestjs/common';
import type { PrismaService } from '../prisma/prisma.service';
import { CasesService } from './cases.service';

const cand = (id: string, over = {}) => ({
  id, city: 'Vaughan', body: 'CoA', zone: 'R3', building: 'detached', houses: true, date: '2025-05-01', outcome: 'approved', pick: 'random',
  required: 7.5, proposed: 6, unit: 'm', departure: 20, variance_count: 1, has_reasons: true, has_conditions: true, ...over,
});
const full = (id: string) => ({
  id, city: 'Vaughan', body: 'CoA', file_no: id, address: '1 Test St', zone: 'R3', date: '2025-05-01', summary: 's', outcome: 'approved',
  outcome_text: 'Approved', conditions: ['That a tree permit be obtained'], tests: null, reasons: 'The variance is not minor.', url: `https://x/${id}`, url_kind: 'decision',
});

const SOURCES = [
  { title: 'Brampton files', url: 'https://b', license: 'CC BY 4.0', licenseUrl: 'https://cc' },
  { title: 'Kitchener files', url: 'https://k', license: 'Open Government Licence – Kitchener', licenseUrl: 'https://ogl' },
];

function setup(rows: ReturnType<typeof cand>[]) {
  const prisma = {
    permitApplication: { findFirst: jest.fn() },
    $queryRawUnsafe: jest.fn((sql: string, ...args: unknown[]) => {
      if (sql.includes('AS as_of')) return Promise.resolve([{ cases: 100, numbers: 50, as_of: '2026-12-22' }]);
      if (sql.includes('FROM kb.source s')) return Promise.resolve(SOURCES);
      if (sql.includes('DISTINCT ON')) return Promise.resolve(rows);
      if (sql.includes('ANY($1::text[])') && sql.includes('kb.decision')) return Promise.resolve((args[0] as string[]).map(full));
      return Promise.resolve([]);
    }),
  };
  return { prisma, service: new CasesService(prisma as unknown as PrismaService) };
}
const ask = { city: 'Vaughan', zone: 'R3', variances: [{ kind: 'rear_yard' as const, required: 6, proposed: 4.8 }] };

describe('CasesService', () => {
  it('returns close files with links, refusals apart, and a share without the hand-picked refusals', async () => {
    const rows = [
      ...Array.from({ length: 24 }, (_, i) => cand(`a${i}`)),
      cand('r1', { outcome: 'refused', departure: 70, city: 'Ottawa', zone: 'R1' }),
      cand('r2', { outcome: 'refused', pick: 'extra', departure: 70, city: 'Ottawa', zone: 'R1' }),
    ];
    const [v] = (await setup(rows).service.similar(ask)).variances;
    expect(v.departurePct).toBe(20);
    expect(v.stats).toMatchObject({ sample: 24, refused: 0, small: false, cities: [{ city: 'Vaughan', count: 24 }] });
    expect(v.cases).toHaveLength(6);
    expect(v.cases[0].url).toMatch(/^https:/);
    expect(v.cases[0].why).toContain('same zone R3');
    expect(v.refused.map((c) => c.id).sort()).toEqual(['r1', 'r2']);
    expect(v.usualConditions[0]).toMatchObject({ key: 'trees' });
  });

  it('lists the standards earlier files name, and leaves out kinds seen in a handful of files', async () => {
    const { prisma, service } = setup([]);
    const row = (kind: string, required: number, files: number, total: number) => ({ kind, rule: 'min', unit: 'm', required, files, total });
    prisma.$queryRawUnsafe.mockResolvedValueOnce([row('rear_yard', 7.5, 30, 40), row('rear_yard', 4, 10, 40), row('side_yard', 1.2, 9, 20), row('height', 3, 9, 9)] as never);
    const r = await service.standards({ city: 'Kitchener' });
    expect(r.standards).toHaveLength(2);
    expect(r.standards[1]).toMatchObject({ kind: 'side_yard', varies: true });
    expect(r.standards[0]).toMatchObject({ kind: 'rear_yard', files: 40, varies: true, seen: [{ value: 7.5, share: 75 }, { value: 4, share: 25 }] });
    expect(r.note).toContain('confirm it in the by-law');
  });

  it('names one standard only when earlier files settle it, lists options when they do not, and says when there is nothing', async () => {
    const { prisma, service } = setup([]);
    const file = (i: number, required: number, proposed: number) => ({ id: `d${required}-${i}`, address: `${i + 1} Oak Street`, required, proposed, text: 'rear yard', fileNo: `A${i}`, url: `https://x/${i}`, year: 2020 });
    const rows = [...Array.from({ length: 24 }, (_, i) => file(i, 7.5, 6)), ...Array.from({ length: 6 }, (_, i) => file(i, 4, 2)), ...Array.from({ length: 5 }, (_, i) => file(i, 7.5, 2))];
    prisma.$queryRawUnsafe.mockImplementation(((sql: string) => Promise.resolve(sql.includes('regclass') ? [{ oid: '1' }] : rows)) as never);
    const r = await service.findStandards({ city: 'Kitchener', requests: [{ kind: 'rear_yard', proposed: 6 }, { kind: 'rear_yard', proposed: 2 }, { kind: 'rear_yard', proposed: 9 }] });
    expect(r.standards[0]).toMatchObject({ status: 'found', found: true, standard: 7.5, options: [], basis: { type: 'similar', files: 24, share: 100 }, check: { clause: 'Table 7-2', statesNumber: true } });
    expect(r.standards[1]).toMatchObject({ status: 'options', found: false, standard: null, basis: null, check: null });
    expect(r.standards[1].options.map((o) => o.value)).toEqual([7.5, 4]);
    expect(r.standards[1].message).toContain('not the answer');
    expect(r.standards[2]).toMatchObject({ status: 'not_found', found: false, standard: null, options: [] });
    expect(r.cityNote?.text).toContain('85-1');
  });

  it('reads the shared rows once, and again only when a new base is loaded', async () => {
    const { prisma, service } = setup([cand('a')]);
    const base = prisma.$queryRawUnsafe.getMockImplementation()!;
    let oid = '1';
    prisma.$queryRawUnsafe.mockImplementation((sql: string, ...args: unknown[]) => (sql.includes('regclass') ? (Promise.resolve([{ oid }]) as never) : base(sql, ...args)));
    const reads = () => prisma.$queryRawUnsafe.mock.calls.filter(([sql]) => sql.includes('DISTINCT ON')).length;
    await Promise.all([service.similar(ask), service.similar(ask)]);
    await service.similar(ask);
    expect(reads()).toBe(1);
    oid = '2';
    await service.similar(ask);
    expect(reads()).toBe(2);
  });

  it('leaves out a file that a new base no longer has, instead of failing', async () => {
    const { prisma, service } = setup([cand('kept'), cand('gone'), cand('gone-refused', { outcome: 'refused' })]);
    const base = prisma.$queryRawUnsafe.getMockImplementation()!;
    prisma.$queryRawUnsafe.mockImplementation(((sql: string, ...args: unknown[]) =>
      sql.includes('ANY($1::text[])') && !sql.includes('kb.source') && sql.includes('kb.decision') ? Promise.resolve([full('kept')]) : base(sql, ...args)) as never);
    const [v] = (await service.similar(ask)).variances;
    expect(v.cases.map((c) => c.id)).toEqual(['kept']);
    expect(v.refused).toEqual([]);
  });

  it('names the source and the licence of the files it quotes, and nothing when no file is shown', async () => {
    const { prisma, service } = setup([cand('a'), cand('r', { outcome: 'refused' })]);
    const r = await service.similar(ask);
    expect(r.sources.map((s) => s.licenseUrl)).toEqual(['https://cc', 'https://ogl']);
    expect(r.sources[0].attribution).toContain('shortened');
    expect(r.sources[1].attribution).toBe('Contains information licensed under the Open Government Licence – Kitchener');
    const call = prisma.$queryRawUnsafe.mock.calls.find(([sql]) => sql.includes('FROM kb.source s'));
    expect(call?.[1]).toEqual(expect.arrayContaining(['a', 'r']));
    expect((await setup([]).service.similar(ask)).sources).toEqual([]);
  });

  it('compares parking in spaces and names the unit', async () => {
    const { prisma, service } = setup([cand('a', { unit: 'spaces', required: 2, proposed: 1 })]);
    const r = await service.similar({ variances: [{ kind: 'parking', required: 2, proposed: 1 }] });
    expect(r.variances[0].unit).toBe('spaces');
    expect(prisma.$queryRawUnsafe.mock.calls.find(([sql]) => sql.includes('DISTINCT ON'))).toContain('spaces');
  });

  it('says that a number within the standard needs no variance', async () => {
    const r = await setup([cand('a')]).service.similar({ variances: [{ kind: 'rear_yard', required: 6, proposed: 6.4 }] });
    expect(r.variances[0].cases).toEqual([]);
    expect(r.variances[0].note).toContain('no variance is needed');
  });

  it('warns that a setback within 90% of the standard may need no variance, and only then', async () => {
    const { prisma, service } = setup([cand('a')]);
    const other = prisma.$queryRawUnsafe.getMockImplementation()!;
    prisma.$queryRawUnsafe.mockImplementation((sql: string, ...args: unknown[]) =>
      (args[0] as string[] | undefined)?.includes?.('planning-act:34(1.4)')
        ? (Promise.resolve([
            { id: 'planning-act:34(1.4)', text: 'a minimum setback distance is deemed to be the prescribed percentage', url: 'https://law' },
            { id: 'oreg-545-06:1.1', text: 'the prescribed percentage is 90 per cent.', url: 'https://reg' },
          ]) as never)
        : other(sql, ...args),
    );
    const at = async (proposed: number) => (await service.similar({ variances: [{ kind: 'rear_yard', required: 6, proposed }] })).notes;
    expect((await at(5.4))[0].text).toContain('here 5.4 m');
    expect(await at(5.39)).toEqual([]);
  });

  it('answers 503 while the base is not loaded', async () => {
    const { prisma, service } = setup([]);
    prisma.$queryRawUnsafe.mockRejectedValue(new Error('relation "kb.source" does not exist'));
    await expect(service.sources()).rejects.toBeInstanceOf(ServiceUnavailableException);
  });

  it('shows earlier files for a small lot and says why a person checks it', async () => {
    const { prisma, service } = setup([cand('a', { required: 9, proposed: 8 })]);
    const lot = { rule: 'Minimum lot frontage', required: 'at least 7.5 m', proposed: '6.5 m', result: 'review', depends: true, explanation: 'An older lot can be smaller.', clause: 'Table 7-5', sourceUrl: 'https://x' };
    const check = { ruleset: { label: 'City of Vaughan By-law 001-2021, R5 zone, minor variance' }, rules: [lot, { ...lot, rule: 'Minimum lot area', depends: undefined }, { ...lot, rule: 'Minimum rear yard' }] };
    prisma.permitApplication.findFirst.mockResolvedValue({ check, proposal: '', address: '1 Test St' });
    const r = await service.forPermit('t-1', 'p-1');
    expect(r.variances.map((v) => v.kind)).toEqual(['lot_frontage']);
    expect(r.notes).toEqual([{ kind: 'lot_frontage', text: 'An older lot can be smaller.', clause: 'Table 7-5', url: 'https://x' }]);
  });

  it('does not open an application of another city', async () => {
    const { prisma, service } = setup([]);
    prisma.permitApplication.findFirst.mockResolvedValue(null);
    await expect(service.forPermit('t-2', 'p-1')).rejects.toBeInstanceOf(NotFoundException);
    expect(prisma.permitApplication.findFirst).toHaveBeenCalledWith({ where: { id: 'p-1', tenantId: 't-2' } });
  });
});
