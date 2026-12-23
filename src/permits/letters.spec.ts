import { decisionPdf } from './decision-pdf';
import { letter } from './letters';
import { runCheck } from './permit-check';

const app = { reference: 'MV-AAAA-BBBB-CCCC', address: '27 Example Crescent', createdAt: new Date('2026-12-23T02:00:00Z') };

describe('letters', () => {
  it('names the reference, the address and the local date', () => {
    const l = letter('RECEIVED', app, 'City of Meridian', { files: ['plan.pdf'] });
    expect(l.subject).toContain(app.reference);
    expect(l.body).toContain('27 Example Crescent on December 22, 2026');
    expect(l.body).toContain('Files received: plan.pdf.');
    expect(l.body.endsWith('City of Meridian\nPlanning')).toBe(true);
  });
  it('repeats the words of the clerk unchanged and attaches the decision', () => {
    const note = 'Granted.\nBuild as drawn.';
    const l = letter('APPROVED', app, 'City', { note });
    expect(l.body).toContain(note);
    expect(l.attachment).toBe('decision-MV-AAAA-BBBB-CCCC.pdf');
    expect(letter('INFO_REQUESTED', app, 'City', { note }).attachment).toBeUndefined();
  });
});

describe('decision record', () => {
  it('is a PDF even with a long reason and characters the font does not have', async () => {
    const check = runCheck({ documents: [], septic: false, condo: false, measurements: { rearYardM: 4.8 }, proposal: '' });
    const pdf = await decisionPdf({ ...app, city: 'City', kind: 'minor variance', proposal: 'Привет 房 ≥ '.repeat(80), approved: false, note: 'long text '.repeat(700), decidedBy: 'Clerk', decidedAt: app.createdAt, receivedAt: app.createdAt, check });
    expect(pdf.subarray(0, 5).toString()).toBe('%PDF-');
    expect(pdf.length).toBeGreaterThan(3000);
  });
});
