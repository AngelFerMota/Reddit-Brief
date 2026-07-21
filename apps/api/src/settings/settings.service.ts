import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import type { ApplicationSetting } from '@prisma/client';

const DEFAULT_SETTINGS: Array<{ key: string; value: string; description: string }> = [
  { key: 'digest.maxItems', value: '10', description: 'Maximum number of posts in daily digest' },
  { key: 'ingestion.postsPerSubreddit', value: '25', description: 'Posts to fetch per subreddit per run' },
];

@Injectable()
export class SettingsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(): Promise<ApplicationSetting[]> {
    await this.ensureDefaults();
    return this.prisma.applicationSetting.findMany({ orderBy: { key: 'asc' } });
  }

  async upsert(key: string, value: string): Promise<ApplicationSetting> {
    return this.prisma.applicationSetting.upsert({
      where: { key },
      update: { value },
      create: { key, value },
    });
  }

  private async ensureDefaults(): Promise<void> {
    for (const s of DEFAULT_SETTINGS) {
      await this.prisma.applicationSetting.upsert({
        where: { key: s.key },
        update: {},
        create: s,
      });
    }
  }
}
