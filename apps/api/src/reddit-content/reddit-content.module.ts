import { Module } from '@nestjs/common';
import { CONTENT_PROVIDER } from './content-provider.interface';
import { RedditProvider } from './reddit.provider';
import { MockContentProvider } from './mock.provider';

const useReal =
  process.env['REDDIT_CLIENT_ID'] &&
  process.env['REDDIT_CLIENT_SECRET'];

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
