import { Injectable } from '@nestjs/common';
import type { SummaryProvider, SummaryInput } from './summary-provider.interface';

@Injectable()
export class LocalSummaryProvider implements SummaryProvider {
  async summarizePost(input: SummaryInput): Promise<string> {
    const body = input.body ? ` — ${input.body.slice(0, 120).replace(/\n/g, ' ')}` : '';
    return `[r/${input.subreddit}] ${input.title}${body}`.trim();
  }

  async summarizeCollection(summaries: string[]): Promise<string> {
    const count = summaries.length;
    return `Daily digest: ${count} top post${count !== 1 ? 's' : ''} selected from your subreddits. ${summaries.slice(0, 3).join(' | ')}`;
  }
}
