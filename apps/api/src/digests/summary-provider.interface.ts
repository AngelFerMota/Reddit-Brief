export interface SummaryInput {
  title: string;
  body: string | null;
  subreddit: string;
}

export interface SummaryProvider {
  summarizePost(input: SummaryInput): Promise<string>;
  summarizeCollection(summaries: string[]): Promise<string>;
}

export const SUMMARY_PROVIDER = 'SUMMARY_PROVIDER';
