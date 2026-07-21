import { Injectable, Inject, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { PrismaService } from '../prisma/prisma.service';
import { InterestsService } from '../interests/interests.service';
import { RelevanceService } from '../relevance/relevance.service';
import { CONTENT_PROVIDER, type ContentProvider } from '../reddit-content/content-provider.interface';
import type { IngestionRun } from '@prisma/client';

@Injectable()
export class IngestionService {
  private readonly logger = new Logger(IngestionService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly interestsService: InterestsService,
    private readonly relevanceService: RelevanceService,
    @Inject(CONTENT_PROVIDER) private readonly contentProvider: ContentProvider,
  ) {}

  @Cron(process.env['INGESTION_CRON'] ?? '0 */6 * * *')
  async runScheduled(): Promise<void> {
    this.logger.log('Running scheduled ingestion');
    await this.run();
  }

  async run(): Promise<IngestionRun> {
    const run = await this.prisma.ingestionRun.create({
      data: { status: 'running' },
    });

    let fetched = 0;
    let saved = 0;
    let skipped = 0;
    const errors: string[] = [];

    try {
      const interests = await this.interestsService.findActive();

      for (const interest of interests) {
        try {
          const keywords = JSON.parse(interest.keywords) as string[];
          const posts = await this.contentProvider.getRecentPosts(interest.subreddit);
          fetched += posts.length;

          for (const post of posts) {
            try {
              const existing = await this.prisma.post.findUnique({
                where: { externalId: post.id },
              });

              if (existing) {
                skipped++;
                continue;
              }

              const relevanceScore = this.relevanceService.calculate({
                title: post.title,
                body: post.selftext || null,
                score: post.score,
                numComments: post.num_comments,
                keywords,
                priority: interest.priority,
              });

              await this.prisma.post.create({
                data: {
                  externalId: post.id,
                  subreddit: post.subreddit,
                  title: post.title,
                  body: post.selftext || null,
                  author: post.author !== '[deleted]' ? post.author : null,
                  url: post.url,
                  score: post.score,
                  numComments: post.num_comments,
                  publishedAt: new Date(post.created_utc * 1000),
                  relevanceScore,
                },
              });
              saved++;
            } catch (err) {
              const msg = `Error saving post ${post.id}: ${String(err)}`;
              this.logger.error(msg);
              errors.push(msg);
            }
          }
        } catch (err) {
          const msg = `Error fetching r/${interest.subreddit}: ${String(err)}`;
          this.logger.error(msg);
          errors.push(msg);
        }
      }

      const status = errors.length === 0 ? 'success' : 'partial';
      return this.prisma.ingestionRun.update({
        where: { id: run.id },
        data: {
          finishedAt: new Date(),
          status,
          fetched,
          saved,
          skipped,
          errors: JSON.stringify(errors),
        },
      });
    } catch (err) {
      const msg = String(err);
      this.logger.error(`Ingestion failed: ${msg}`);
      return this.prisma.ingestionRun.update({
        where: { id: run.id },
        data: {
          finishedAt: new Date(),
          status: 'failed',
          fetched,
          saved,
          skipped,
          errors: JSON.stringify([msg]),
        },
      });
    }
  }

  async findAll(): Promise<IngestionRun[]> {
    return this.prisma.ingestionRun.findMany({
      orderBy: { startedAt: 'desc' },
      take: 50,
    });
  }
}
