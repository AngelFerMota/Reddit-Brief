export interface RedditPost {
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

export interface ContentProvider {
  getRecentPosts(subreddit: string, limit?: number): Promise<RedditPost[]>;
}

export const CONTENT_PROVIDER = 'CONTENT_PROVIDER';
