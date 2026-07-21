import { Injectable } from '@nestjs/common';
import type { ContentProvider, RedditPost } from './content-provider.interface';

@Injectable()
export class MockContentProvider implements ContentProvider {
  async getRecentPosts(subreddit: string, limit = 25): Promise<RedditPost[]> {
    const now = Math.floor(Date.now() / 1000);
    return Array.from({ length: Math.min(limit, 5) }, (_, i) => ({
      id: `mock_${subreddit}_${i}`,
      subreddit,
      title: `Mock Post ${i + 1} from r/${subreddit}`,
      selftext: `This is the body of mock post ${i + 1}`,
      author: `user${i}`,
      url: `https://reddit.com/r/${subreddit}/comments/mock${i}`,
      score: (5 - i) * 100,
      num_comments: (5 - i) * 20,
      created_utc: now - i * 3600,
    }));
  }
}
