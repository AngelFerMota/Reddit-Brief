import { Injectable, Inject, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { SUMMARY_PROVIDER, type SummaryProvider } from './summary-provider.interface';
import type { Digest, DigestItem } from '@prisma/client';

export type DigestWithItems = Digest & { items: DigestItem[] };

const DEFAULT_MAX_ITEMS = 10;
const LAST_24H_MS = 24 * 60 * 60 * 1000;

@Injectable()
export class DigestsService {
  constructor(
    private readonly prisma: PrismaService,
    @Inject(SUMMARY_PROVIDER) private readonly summaryProvider: SummaryProvider,
  ) {}

  async generate(): Promise<DigestWithItems> {
    const since = new Date(Date.now() - LAST_24H_MS);

    const setting = await this.prisma.applicationSetting.findUnique({
      where: { key: 'digest.maxItems' },
    });
    const maxItems = setting ? parseInt(setting.value, 10) : DEFAULT_MAX_ITEMS;

    const posts = await this.prisma.post.findMany({
      where: { publishedAt: { gte: since } },
      orderBy: { relevanceScore: 'desc' },
      take: maxItems,
    });

    const itemSummaries: string[] = [];
    const items = await Promise.all(
      posts.map(async (post) => {
        const summary = await this.summaryProvider.summarizePost({
          title: post.title,
          body: post.body,
          subreddit: post.subreddit,
        });
        itemSummaries.push(summary);
        return {
          postId: post.id,
          title: post.title,
          subreddit: post.subreddit,
          url: post.url,
          summary,
          relevanceScore: post.relevanceScore,
        };
      }),
    );

    const overallSummary = await this.summaryProvider.summarizeCollection(itemSummaries);

    return this.prisma.digest.create({
      data: {
        summary: overallSummary,
        maxItems,
        items: { create: items },
      },
      include: { items: true },
    }) as Promise<DigestWithItems>;
  }

  async findAll(): Promise<DigestWithItems[]> {
    return this.prisma.digest.findMany({
      orderBy: { generatedAt: 'desc' },
      include: { items: true },
    }) as Promise<DigestWithItems[]>;
  }

  async findOne(id: number): Promise<DigestWithItems> {
    const digest = await this.prisma.digest.findUnique({
      where: { id },
      include: { items: true },
    }) as DigestWithItems | null;
    if (!digest) throw new NotFoundException(`Digest #${id} not found`);
    return digest;
  }
}
