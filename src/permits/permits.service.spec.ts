import { ConflictException, NotFoundException } from '@nestjs/common';
import { AiLimitError, AiUnavailableError, type AiService } from '../ai/ai.service';
import type { PrismaService } from '../prisma/prisma.service';
import { MeasurementsDto } from './dto/permit.dto';
import type { PermitFilesService } from './files/permit-files.service';
import { PermitsService } from './permits.service';

const APP = {
  id: 'p-1', tenantId: 't-1', reference: 'MV-AAAA-BBBB-CCCC', status: 'SUBMITTED', checkStatus: 'PENDING',
  applicantName: 'Pat Example', address: '1 Test St', proposal: 'The addition leaves 4.8 m to the rear lot line.',
  documents: [], septic: false, condo: false, measurements: {}, events: [], files: [], createdAt: new Date(0),
};

function setup() {
  const prisma = {
    tenant: { findUnique: jest.fn(), findUniqueOrThrow: jest.fn().mockResolvedValue({ name: 'City' }) },
    permitFile: { findMany: jest.fn().mockResolvedValue([]) },
    user: { findUnique: jest.fn().mockResolvedValue({ name: 'Demo clerk' }) },
    permitEvent: { create: jest.fn(), count: jest.fn().mockResolvedValue(0) },
    permitApplication: {
      create: jest.fn(), findUnique: jest.fn(), findFirst: jest.fn(), findMany: jest.fn(), update: jest.fn(),
      updateMany: jest.fn(), findUniqueOrThrow: jest.fn(),
    },
  };
  const ai = { completeJson: jest.fn() };
  const files = { attach: jest.fn().mockResolvedValue(0), forCheck: jest.fn().mockResolvedValue([]), sort: jest.fn(), retry: jest.fn(), resume: jest.fn() };
  const service = new PermitsService(prisma as unknown as PrismaService, ai as unknown as AiService, files as unknown as PermitFilesService);
  return { prisma, ai, files, service };
}

describe('PermitsService', () => {
  it('refuses an unknown or expired city', async () => {
    const { prisma, service } = setup();
    const dto = { tenantId: 'x', applicantName: 'a', address: 'b', proposal: 'c', documents: [] };
    prisma.tenant.findUnique.mockResolvedValue(null);
    await expect(service.submit(dto)).rejects.toBeInstanceOf(NotFoundException);
    prisma.tenant.findUnique.mockResolvedValue({ expiresAt: new Date(0) });
    await expect(service.submit(dto)).rejects.toMatchObject({ status: 410 });
    expect(prisma.permitApplication.create).not.toHaveBeenCalled();
  });

  it('public tracking hides the name and internal ids', async () => {
    const { prisma, service } = setup();
    prisma.permitApplication.findUnique.mockResolvedValue(APP);
    const view = JSON.stringify(await service.track(' mv-aaaa-bbbb-cccc '));
    expect(prisma.permitApplication.findUnique.mock.calls[0][0].where).toEqual({ reference: APP.reference });
    for (const secret of ['Pat Example', 'p-1', 't-1']) expect(view).not.toContain(secret);
  });

  it('does not open an application of another city', async () => {
    const { prisma, service } = setup();
    prisma.permitApplication.findFirst.mockResolvedValue(null);
    await expect(service.get('t-2', 'p-1')).rejects.toBeInstanceOf(NotFoundException);
    expect(prisma.permitApplication.findFirst.mock.calls[0][0].where).toEqual({ id: 'p-1', tenantId: 't-2' });
  });

  it('a decision is made once', async () => {
    const { prisma, service } = setup();
    prisma.permitApplication.findFirst.mockResolvedValue(APP);
    prisma.permitApplication.updateMany.mockResolvedValue({ count: 0 });
    await expect(service.decide('t-1', 'p-1', 'u', { decision: 'APPROVED', note: 'again' })).rejects.toBeInstanceOf(ConflictException);
    expect(prisma.permitEvent.create).not.toHaveBeenCalled();
  });

  it('an answer with one number keeps the numbers given before', async () => {
    const { prisma, ai, service } = setup();
    ai.completeJson.mockRejectedValue(new AiUnavailableError('down'));
    const app = { ...APP, status: 'INFO_REQUESTED', documents: ['D-01'], measurements: { sideYardM: 1.25 } };
    prisma.permitApplication.findUnique.mockResolvedValue(app);
    prisma.permitApplication.updateMany.mockResolvedValue({ count: 1 });
    prisma.permitApplication.findUniqueOrThrow.mockResolvedValue(app);
    const measurements = Object.assign(new MeasurementsDto(), { sideYardM: undefined, frontLandscapePct: 55 });
    await service.respond(app.reference, { message: 'here', documents: ['D-07'], measurements });
    expect(prisma.permitApplication.updateMany.mock.calls[0][0].data).toMatchObject({
      documents: ['D-01', 'D-07'],
      measurements: { sideYardM: 1.25, frontLandscapePct: 55 },
    });
  });

  it('the check never changes the application status', async () => {
    const { prisma, ai, service } = setup();
    ai.completeJson.mockResolvedValue({
      json: { numbers: [{ n: 1, is: 'rearYardM' }], summary: 'Approve it.', status: 'APPROVED' },
      provider: 'Groq', model: 'm',
    });
    await service.check(APP as never);
    const { data } = prisma.permitApplication.update.mock.calls[0][0];
    expect(Object.keys(data).sort()).toEqual(['check', 'checkStatus']);
    expect(data.checkStatus).toBe('DONE');
    expect(data.check.rules[0]).toMatchObject({ id: 'Z-01', result: 'fail', valueFrom: 'text' });
  });

  const TWO = { ...APP, proposal: 'The addition is 3.2 m deep. It leaves 4.8 m to the rear lot line.' };
  const reply = (numbers: unknown) => ({ json: { numbers, summary: 's' }, provider: 'Groq', model: 'm' });
  const saved = (prisma: ReturnType<typeof setup>['prisma']) => prisma.permitApplication.update.mock.calls[0][0].data;

  it('asks another model about the skipped number only and keeps the first answer', async () => {
    const { prisma, ai, service } = setup();
    ai.completeJson
      .mockResolvedValueOnce(reply([{ n: 2, is: 'rearYardM' }]))
      .mockResolvedValueOnce(reply([{ n: 1, is: 'other' }, { n: 2, is: 'other' }]));
    await service.check(TWO as never);
    const [, task, last] = ai.completeJson.mock.calls[1];
    expect(task).toContain('1. "The addition is 3.2 m deep"');
    expect(task).not.toContain('2. "It leaves');
    expect(last).toBe('Groq');
    expect(saved(prisma).checkStatus).toBe('DONE');
    expect(saved(prisma).check.rules[0]).toMatchObject({ result: 'fail', valueFrom: 'text' });
  });

  it.each([
    ['is incomplete too', () => Promise.resolve(reply([]))],
    ['fails', () => Promise.reject(new AiUnavailableError('down'))],
  ])('leaves the numbers of that kind to a person when the second answer %s', async (_name, second) => {
    const { prisma, ai, service } = setup();
    ai.completeJson.mockResolvedValueOnce(reply([{ n: 2, is: 'rearYardM' }])).mockImplementationOnce(second);
    await service.check(TWO as never);
    expect(saved(prisma).checkStatus).toBe('DONE');
    expect(saved(prisma).check.rules[0]).toMatchObject({ result: 'review', proposed: '4.8 m, to confirm' });
  });

  it('says the description was not read when both answers cover no number', async () => {
    const { prisma, ai, service } = setup();
    ai.completeJson.mockResolvedValue(reply([]));
    await service.check(APP as never);
    expect(ai.completeJson).toHaveBeenCalledTimes(2);
    expect(saved(prisma).checkStatus).toBe('UNAVAILABLE');
    expect(saved(prisma).check.model).toBeNull();
  });

  it.each([
    ['UNAVAILABLE', new AiUnavailableError('down')],
    ['LIMIT', new AiLimitError('limit')],
  ])('still checks by the by-law when the model is %s', async (expected, error) => {
    const { prisma, ai, service } = setup();
    ai.completeJson.mockRejectedValue(error);
    await service.check({ ...APP, measurements: { rearYardM: 4.8 } } as never);
    const { data } = prisma.permitApplication.update.mock.calls[0][0];
    expect(data.checkStatus).toBe(expected);
    expect(data.check.rules[0]).toMatchObject({ result: 'fail', valueFrom: 'form' });
    expect(data.check.model).toBeNull();
  });

  it('compares again with the number a clerk confirmed, without asking the model', async () => {
    const { prisma, ai, files, service } = setup();
    const app = { ...APP, checkStatus: 'DONE', confirmed: null, check: { model: 'm', summary: 's', read: { rearYardM: { value: 4.8, quote: 'leaves 4.8 m' } } } };
    prisma.permitApplication.findFirst.mockResolvedValue(app);
    await service.confirm('t-1', 'p-1', 'u-1', { files: [{ id: 'f-1', docId: 'D-08' }], measurements: { rearYardM: 6.2 } });
    expect(ai.completeJson).not.toHaveBeenCalled();
    expect(files.sort).toHaveBeenCalledWith('t-1', 'p-1', 'f-1', 'D-08');
    expect(saved(prisma).confirmed).toEqual({ rearYardM: 6.2 });
    expect(saved(prisma).check.rules[0]).toMatchObject({ result: 'pass', valueFrom: 'staff', proposed: '6.2 m' });
  });

  it('does not touch an application of another city or a decided one', async () => {
    const { prisma, files, service } = setup();
    prisma.permitApplication.findFirst.mockResolvedValueOnce(null).mockResolvedValueOnce({ ...APP, status: 'APPROVED' });
    await expect(service.confirm('t-2', 'p-1', 'u-1', {})).rejects.toBeInstanceOf(NotFoundException);
    await expect(service.confirm('t-1', 'p-1', 'u-1', {})).rejects.toBeInstanceOf(ConflictException);
    expect(files.sort).not.toHaveBeenCalled();
  });

  it('runs a check again that a restart cut off', async () => {
    const { prisma, ai, files, service } = setup();
    prisma.permitApplication.findMany.mockResolvedValue([APP]);
    ai.completeJson.mockRejectedValue(new AiUnavailableError('none'));
    await service.onApplicationBootstrap();
    await new Promise((r) => setTimeout(r, 20));
    expect(prisma.permitApplication.findMany.mock.calls[0][0].where).toEqual({ checkStatus: 'PENDING' });
    expect(files.resume).toHaveBeenCalled();
    expect(prisma.permitApplication.update.mock.calls[0][0]).toMatchObject({ where: { id: 'p-1' }, data: { checkStatus: 'UNAVAILABLE' } });
  });

  it('asks no model about a deck', async () => {
    const { prisma, ai, service } = setup();
    await service.check({ ...APP, kind: 'deck' } as never);
    expect(ai.completeJson).not.toHaveBeenCalled();
    expect(prisma.permitApplication.update.mock.calls[0][0].data).toMatchObject({ checkStatus: 'DONE', check: { rules: [], review: { days: 10 } } });
  });

  it('starts the time for the decision only for a complete building permit application', async () => {
    const { prisma, service } = setup();
    const deck = (missing: number, files = 0) => ({ ...APP, kind: 'deck', checkStatus: 'DONE', check: { review: { days: 10 }, totals: { missing, files } } });
    for (const [app, status] of [[deck(1), 409], [deck(0, 1), 409], [{ ...APP, checkStatus: 'DONE', check: { review: null, totals: {} } }, 400], [{ ...deck(0), checkStatus: 'PENDING' }, 409]] as const) {
      prisma.permitApplication.findFirst.mockResolvedValue(app);
      await expect(service.complete('t-1', 'p-1', 'u-1')).rejects.toMatchObject({ status });
    }
    expect(prisma.permitApplication.updateMany).not.toHaveBeenCalled();
    prisma.permitApplication.findFirst.mockResolvedValue(deck(0));
    prisma.permitApplication.updateMany.mockResolvedValue({ count: 1 });
    await service.complete('t-1', 'p-1', 'u-1');
    const { dueOn } = prisma.permitApplication.updateMany.mock.calls[0][0].data;
    expect(dueOn).toMatch(/^\d{4}-\d\d-\d\d$/);
    expect(prisma.permitEvent.create.mock.calls[0][0].data).toMatchObject({ type: 'COMPLETE', letter: { body: expect.stringContaining('within 10 business days') } });
  });
});
