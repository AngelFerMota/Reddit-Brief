import { Injectable, Logger } from '@nestjs/common';
import type { ContentProvider, RedditPost } from './content-provider.interface';

interface RedditApiPost {
  id: string;
  subreddit: string;
  title: string;
  selftext: string;
  author: string;
  url: string;
  score: number;
  num_comments: number;
  created_utc: number;
}

interface RedditApiResponse {
  data: {
    children: Array<{ data: RedditApiPost }>;
  };
}

@Injectable()
export class RedditProvider implements ContentProvider {
  private readonly logger = new Logger(RedditProvider.name);
  private readonly userAgent = process.env['REDDIT_USER_AGENT'] ?? 'RedditBrief/1.0.0';
  private readonly baseUrl = 'https://www.reddit.com';

  async getRecentPosts(subreddit: string, limit = 25): Promise<RedditPost[]> {
    const url = `${this.baseUrl}/r/${subreddit}/new.json?limit=${limit}`;
    try {
      const response = await fetch(url, {
        headers: { 'User-Agent': this.userAgent },
      });

      if (response.status === 429) {
        this.logger.warn(`Rate limited for r/${subreddit}`);
        return [];
      }
      if (response.status === 403) {
        this.logger.warn(`Access forbidden for r/${subreddit}`);
        return [];
      }
      if (response.status === 404) {
        this.logger.warn(`Subreddit r/${subreddit} not found`);
        return [];
      }
      if (!response.ok) {
        throw new Error(`Reddit API error: ${response.status}`);
      }

      const json = (await response.json()) as RedditApiResponse;
      return json.data.children.map((c) => c.data as RedditPost);
    } catch (err) {
      this.logger.error(`Failed to fetch r/${subreddit}: ${String(err)}`);
      throw err;
    }
  }
}
