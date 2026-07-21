import { Module } from '@nestjs/common';
import { CONTENT_PROVIDER } from './content-provider.interface';
import { RedditProvider } from './reddit.provider';
import { MockContentProvider } from './mock.provider';

// Use the real Reddit provider when a client ID is configured.
// Note: RedditProvider uses the public JSON API (no OAuth), so REDDIT_CLIENT_SECRET
// is not required — only REDDIT_CLIENT_ID signals "real credentials configured".
const useReal = Boolean(process.env['REDDIT_CLIENT_ID']);

@Module({
  providers: [
    {
      provide: CONTENT_PROVIDER,
      useClass: useReal ? RedditProvider : MockContentProvider,
    },
  ],
  exports: [CONTENT_PROVIDER],
})
export class RedditContentModule {}
