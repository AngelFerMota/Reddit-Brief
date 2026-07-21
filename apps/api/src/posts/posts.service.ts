import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { PostsQueryDto } from './dto/posts-query.dto';
import type { Post, Prisma } from '@prisma/client';

@Injectable()
export class PostsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(query: PostsQueryDto): Promise<{ data: Post[]; total: number; page: number; limit: number }> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;

    const where: Prisma.PostWhereInput = {};
    if (query.subreddit) where.subreddit = query.subreddit;
    if (query.read !== undefined) where.read = query.read;
    if (query.from || query.to) {
      where.publishedAt = {};
      if (query.from) where.publishedAt.gte = new Date(query.from);
      if (query.to) where.publishedAt.lte = new Date(query.to);
    }

    const orderBy: Prisma.PostOrderByWithRelationInput =
      query.orderBy === 'date'
        ? { publishedAt: 'desc' }
        : query.orderBy === 'score'
        ? { score: 'desc' }
        : { relevanceScore: 'desc' };

    const [data, total] = await Promise.all([
      this.prisma.post.findMany({ where, orderBy, skip, take: limit }),
      this.prisma.post.count({ where }),
    ]);

    return { data, total, page, limit };
  }

  async updateReadStatus(id: number, read: boolean): Promise<Post> {
    const post = await this.prisma.post.findUnique({ where: { id } });
    if (!post) throw new NotFoundException(`Post #${id} not found`);
    return this.prisma.post.update({ where: { id }, data: { read } });
  }
}
