import { join } from 'path';
import { Worker } from 'worker_threads';

export interface PdfContent {
  pages: number;
  /** One label or line of the page per row. */
  text: string;
  /** The first page of a scan, when the file has no text of its own. */
  picture: Uint8Array | null;
}

const TIME_LIMIT = 20_000;
let queue: Promise<unknown> = Promise.resolve();

/** One file at a time, in a thread with its own memory and time limit. */
export function readPdf(data: Uint8Array): Promise<PdfContent> {
  const run = () => new Promise<PdfContent>((resolve, reject) => {
    const worker = new Worker(join(__dirname, 'pdf.worker.js'), {
      workerData: data,
      resourceLimits: { maxOldGenerationSizeMb: 256, maxYoungGenerationSizeMb: 32 },
    });
    const stop = setTimeout(() => finish(() => reject(new Error('Reading the PDF took too long'))), TIME_LIMIT);
    const finish = (then: () => void) => {
      clearTimeout(stop);
      void worker.terminate();
      then();
    };
    worker.once('message', (m: PdfContent) => finish(() => resolve(m)));
    worker.once('error', (e) => finish(() => reject(e)));
    worker.once('exit', () => finish(() => reject(new Error('The PDF reader stopped'))));
  });
  const result = queue.then(run, run);
  queue = result.catch(() => undefined);
  return result;
}
