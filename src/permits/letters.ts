import { KIND_NAME, type PermitKind } from './building';

/** Letters to the applicant. Plain templates: a language model never writes one. */

export type LetterKind = 'RECEIVED' | 'COMPLETE' | 'INFO_REQUESTED' | 'RESPONDED' | 'APPROVED' | 'DECLINED';
export interface Letter { subject: string; body: string; attachment?: string }

export const longDate = (d: Date) =>
  d.toLocaleDateString('en-CA', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'America/Toronto' });
export const decisionFileName = (reference: string) => `decision-${reference}.pdf`;

export function letter(
  kind: LetterKind,
  app: { reference: string; address: string; createdAt: Date; kind?: string },
  city: string,
  more: { note?: string; files?: string[]; days?: number; dueOn?: string } = {},
): Letter {
  const { reference, address } = app;
  const kindName = KIND_NAME[(app.kind ?? 'minor_variance') as PermitKind];
  const building = !!app.kind && app.kind !== 'minor_variance';
  const note = more.note ? [more.note] : [];
  const files = more.files?.length ? [`Files received: ${more.files.join(', ')}.`] : [];
  const text: Record<LetterKind, { subject: string; lines: string[]; attachment?: string }> = {
    RECEIVED: {
      subject: `We received your application ${reference}`,
      lines: [
        `We received your application (${kindName}) for ${address} on ${longDate(app.createdAt)}.`,
        ...files,
        `An automatic check looks for missing documents${building ? '' : ' and compares your numbers with the zoning by-law'}. Then a person at the city reads the application and decides.`,
        `Keep the reference number ${reference}. It opens the status page, where you see the check, the messages and the decision.`,
      ],
    },
    COMPLETE: {
      subject: `Your application ${reference} is complete`,
      lines: [
        `City staff accepted the application for ${address} as complete.`,
        ...(more.dueOn ? [`The city decides within ${more.days} business days: by ${longDate(new Date(`${more.dueOn}T12:00:00Z`))}.`] : []),
      ],
    },
    INFO_REQUESTED: {
      subject: `We need more information for ${reference}`,
      lines: [
        `City staff read your application for ${address} and need something from you:`,
        ...note,
        'Send your answer and files on the status page. The application waits until you do.',
      ],
    },
    RESPONDED: {
      subject: `We received your answer for ${reference}`,
      lines: [`Thank you. Your answer about ${address} is with city staff again.`, ...files, 'The check runs again with what you sent.'],
    },
    APPROVED: {
      subject: `Your application ${reference} is approved`,
      lines: [`The application for ${address} is approved. The reason given by city staff:`, ...note, 'The decision record is attached.'],
      attachment: decisionFileName(reference),
    },
    DECLINED: {
      subject: `Your application ${reference} is declined`,
      lines: [`The application for ${address} is declined. The reason given by city staff:`, ...note, 'The decision record is attached.'],
      attachment: decisionFileName(reference),
    },
  };
  const { subject, lines, attachment } = text[kind];
  return { subject, body: ['Hello,', ...lines, `${city}\nPlanning`].join('\n\n'), ...(attachment && { attachment }) };
}
