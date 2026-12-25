import { callSarvam, SarvamError, type SarvamOptions } from './http.js';

const JOBS = '/doc-ai/v1/job';
const POLL_INTERVAL_MS = 500;
/** One page usually takes about 4 seconds. */
const JOB_TIMEOUT_MS = 30_000;

interface JobResults {
  documents: {
    pages: { blocks: { text: string; reading_order: number }[] }[];
  }[];
}

/** Reads photos of handwritten code with Sarvam Vision (Document AI). */
export class Vision {
  constructor(private readonly options: SarvamOptions) {}

  /** Returns the text in the photo, blank when there is none. */
  async readCode(photo: Buffer, type: 'image/jpeg' | 'image/png') {
    const form = new FormData();
    const name = type === 'image/png' ? 'code.png' : 'code.jpg';
    form.set('file', new Blob([new Uint8Array(photo)], { type }), name);
    form.set('language', 'en-IN');
    form.set('output_format', 'md');
    const job = await callSarvam<{ job_id: string }>(
      this.options,
      `${JOBS}/parse`,
      { body: form, timeoutMs: 20_000 },
    );
    await this.finished(job.job_id);
    const results = await callSarvam<JobResults>(
      this.options,
      `${JOBS}/${job.job_id}/results`,
      { timeoutMs: 10_000 },
    );
    const blocks = results.documents.flatMap(({ pages }) =>
      pages.flatMap((page) =>
        page.blocks.toSorted((a, b) => a.reading_order - b.reading_order),
      ),
    );
    return withoutFences(blocks.map(({ text }) => text).join('\n'));
  }

  private async finished(jobId: string): Promise<void> {
    const deadline = Date.now() + JOB_TIMEOUT_MS;
    while (Date.now() < deadline) {
      await new Promise((resolve) => setTimeout(resolve, POLL_INTERVAL_MS));
      const { status } = await callSarvam<{ status: string }>(
        this.options,
        `${JOBS}/${jobId}/status`,
        { timeoutMs: 10_000 },
      );
      if (status === 'completed' || status === 'partially_completed') return;
      if (status === 'failed' || status === 'rejected') {
        throw new SarvamError(`Vision job ${jobId} ${status}`, 422);
      }
    }
    throw new SarvamError(`Vision job ${jobId} took too long`);
  }
}

/** Vision marks code with Markdown fences, which aren't part of the code. */
function withoutFences(markdown: string): string {
  return markdown.replace(/^\s*```\w*[ \t]*$\n?/gm, '').trimEnd();
}
