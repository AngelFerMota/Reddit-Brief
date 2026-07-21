import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main(): Promise<void> {
  await prisma.applicationSetting.upsert({
    where: { key: 'digest.maxItems' },
    update: {},
    create: { key: 'digest.maxItems', value: '10', description: 'Maximum number of posts in daily digest' },
  });
  await prisma.applicationSetting.upsert({
    where: { key: 'ingestion.postsPerSubreddit' },
    update: {},
    create: { key: 'ingestion.postsPerSubreddit', value: '25', description: 'Posts to fetch per subreddit per run' },
  });
  console.log('Seed completed');
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
