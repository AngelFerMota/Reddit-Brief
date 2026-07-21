import { Test } from '@nestjs/testing';
import { DigestsService } from './digests.service';
import { SUMMARY_PROVIDER } from './summary-provider.interface';
import { PrismaService } from '../prisma/prisma.service';
import { LocalSummaryProvider } from './local-summary.provider';

const mockPrisma = {
  applicationSetting: { findUnique: jest.fn() },
  post: { findMany: jest.fn() },
  digest: { create: jest.fn(), findMany: jest.fn(), findUnique: jest.fn() },
};

interface MockPost {
  id: number;
  title: string;
  body: string | null;
  subreddit: string;
  url: string;
  relevanceScore: number;
}

describe('DigestsService', () => {
  let service: DigestsService;

  beforeEach(async () => {
    const module = await Test.createTestingModule({
      providers: [
        DigestsService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: SUMMARY_PROVIDER, useClass: LocalSummaryProvider },
      ],
    }).compile();
    service = module.get(DigestsService);
  });

  afterEach(() => jest.clearAllMocks());

  it('should generate a digest with top posts', async () => {
    mockPrisma.applicationSetting.findUnique.mockResolvedValue(null);
    const posts: MockPost[] = [
      { id: 1, title: 'Post 1', body: null, subreddit: 'tech', url: 'https://reddit.com/1', relevanceScore: 0.9 },
      { id: 2, title: 'Post 2', body: 'body', subreddit: 'science', url: 'https://reddit.com/2', relevanceScore: 0.7 },
    ];
    mockPrisma.post.findMany.mockResolvedValue(posts);
    mockPrisma.digest.create.mockImplementation(({ data }: { data: { summary: string; maxItems: number; items: { create: Array<{ postId: number; title: string; subreddit: string; url: string; summary: string; relevanceScore: number }> } } }) => {
      const created = data.items.create;
      return {
        id: 1,
        generatedAt: new Date(),
        summary: data.summary,
        maxItems: data.maxItems,
        items: posts.map((p, i) => ({ ...created[i], id: i + 1, digestId: 1, postId: p.id })),
      };
    });

    const result = await service.generate();
    expect(result.items).toHaveLength(2);
    expect(mockPrisma.post.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ take: 10 }),
    );
  });

  it('should use maxItems from settings', async () => {
    mockPrisma.applicationSetting.findUnique.mockResolvedValue({ key: 'digest.maxItems', value: '5' });
    mockPrisma.post.findMany.mockResolvedValue([]);
    mockPrisma.digest.create.mockResolvedValue({ id: 1, summary: '', maxItems: 5, items: [], generatedAt: new Date() });

    await service.generate();
    expect(mockPrisma.post.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ take: 5 }),
    );
  });
});
