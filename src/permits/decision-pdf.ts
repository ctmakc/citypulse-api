import PDFDocument from 'pdfkit';
import { longDate } from './letters';
import type { CheckResult } from './permit-check';

export interface DecisionRecord {
  city: string;
  reference: string;
  kind: string;
  address: string;
  proposal: string;
  approved: boolean;
  note: string;
  decidedBy: string;
  decidedAt: Date;
  receivedAt: Date;
  check: CheckResult | null;
}

const INK = '#17211E';
const SOFT = '#4C5955';
const WORD = { pass: 'Meets', fail: 'Variance needed', review: 'Not confirmed' } as const;

/** The built-in font has no characters outside Windows-1252. */
const plain = (s: string) =>
  s.replace(/[\u2192]/g, '->').replace(/\u2264/g, '<=').replace(/\u2265/g, '>=').replace(/[^\x09\x0a\x20-\x7e\u00a0-\u00ff\u2013\u2014\u2018\u2019\u201c\u201d\u2022\u2026\u20ac]/g, '?');

/** The decision as a file the applicant can keep. */
export function decisionPdf(d: DecisionRecord): Promise<Buffer> {
  const doc = new PDFDocument({ size: 'LETTER', margin: 54, info: { Title: `Decision ${d.reference}`, Author: d.city } });
  const parts: Buffer[] = [];
  doc.on('data', (b: Buffer) => parts.push(b));
  const done = new Promise<Buffer>((ok, bad) => { doc.on('end', () => ok(Buffer.concat(parts))); doc.on('error', bad); });
  const width = doc.page.width - 108;
  const room = (h: number) => { if (doc.y + h > doc.page.height - 60) doc.addPage(); };
  const head = (t: string) => { room(60); doc.moveDown(1).font('Helvetica-Bold').fontSize(13).fillColor(INK).text(plain(t), 54); doc.moveDown(0.35); };
  const text = (t: string, colour = INK) => doc.font('Helvetica').fontSize(10.5).fillColor(colour).text(plain(t), 54, undefined, { width, lineGap: 2.5 });

  doc.font('Helvetica').fontSize(10.5).fillColor(SOFT).text(plain(d.city));
  doc.moveDown(0.6).font('Helvetica-Bold').fontSize(24).fillColor(INK).text(d.approved ? 'Decision: approved' : 'Decision: declined');
  doc.moveDown(0.5);
  for (const [k, v] of [['Reference', d.reference], ['Kind', d.kind], ['Property', d.address], ['Received', longDate(d.receivedAt)], ['Decided', `${longDate(d.decidedAt)}, by ${d.decidedBy}`]]) {
    const y = doc.y;
    doc.font('Helvetica').fontSize(10.5).fillColor(SOFT).text(k, 54, y, { width: 90 });
    doc.fillColor(INK).text(plain(v), 144, y, { width: width - 90, lineGap: 3 });
  }
  head('Reason');
  text(d.note);
  head('What was asked for');
  text(d.proposal);

  if (d.check?.rules.length) {
    head('Zoning standards');
    const cols = [54, 214, 330, 410];
    const line = (cells: string[], bold = false) => {
      doc.font(bold ? 'Helvetica-Bold' : 'Helvetica').fontSize(9.5);
      const w = (i: number) => (cols[i + 1] ?? 54 + width) - cols[i] - 8;
      const h = Math.max(...cells.map((c, i) => doc.heightOfString(plain(c), { width: w(i) }))) + 9;
      room(h);
      const y = doc.y;
      doc.moveTo(54, y).lineTo(54 + width, y).lineWidth(0.6).strokeColor('#B9C2BE').stroke();
      cells.forEach((c, i) => doc.fillColor(INK).text(plain(c), cols[i], y + 5, { width: w(i) }));
      doc.y = y + h;
    };
    line(['Standard', 'Clause', 'Required', 'Application'], true);
    for (const r of d.check.rules) line([r.rule, r.clause, r.required, `${r.proposed}. ${WORD[r.result]}`]);
    doc.moveDown(0.6);
    text(`Rules: ${d.check.ruleset.label}. ${d.check.ruleset.source}.`, SOFT);
  }
  room(50);
  doc.moveDown(1);
  text('Made in the CityPULSE demo for a fictional city. It has no legal force.', SOFT);
  doc.end();
  return done;
}
