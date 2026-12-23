import { linesOf } from './local-reader';

const row = (line: number, confidence: number, word: string) => ['5', '1', String(line), '1', '1', '1', '0', '0', '9', '9', String(confidence), word].join('\t');

describe('linesOf', () => {
  it('keeps the words of a line together, also a doubtful number next to a sure label', () => {
    expect(linesOf(['level\tpage', row(1, 91, 'Rear'), row(1, 91, 'yard'), row(1, 41, '4.8'), row(1, 41, 'm'), row(2, 90, 'Site'), row(2, 90, 'Plan')].join('\n'))).toBe('Rear yard 4.8 m\nSite Plan');
  });
  it('drops lines of the drawing taken for letters', () => {
    expect(linesOf([row(1, 37, 'llavade'), row(2, 95, '—|'), row(3, 24, 'SRR')].join('\n'))).toBe('');
  });
});
