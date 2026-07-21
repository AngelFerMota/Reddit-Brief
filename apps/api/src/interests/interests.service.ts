import { Injectable, ConflictException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateInterestDto } from './dto/create-interest.dto';
import { UpdateInterestDto } from './dto/update-interest.dto';
import type { Interest } from '@prisma/client';

@Injectable()
export class InterestsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(): Promise<Interest[]> {
    return this.prisma.interest.findMany({ orderBy: { createdAt: 'asc' } });
  }

  async create(dto: CreateInterestDto): Promise<Interest> {
    const existing = await this.prisma.interest.findUnique({
      where: { subreddit: dto.subreddit.toLowerCase() },
    });
    if (existing) {
      throw new ConflictException(`Subreddit r/${dto.subreddit} already exists`);
    }
    return this.prisma.interest.create({
      data: {
        subreddit: dto.subreddit.toLowerCase(),
        keywords: JSON.stringify(dto.keywords ?? []),
        priority: dto.priority ?? 3,
      },
    });
  }

  async update(id: number, dto: UpdateInterestDto): Promise<Interest> {
    await this.findOne(id);
    if (dto.subreddit) {
      const conflict = await this.prisma.interest.findFirst({
        where: { subreddit: dto.subreddit.toLowerCase(), NOT: { id } },
      });
      if (conflict) {
        throw new ConflictException(`Subreddit r/${dto.subreddit} already exists`);
      }
    }
    return this.prisma.interest.update({
      where: { id },
      data: {
        ...(dto.subreddit !== undefined && { subreddit: dto.subreddit.toLowerCase() }),
        ...(dto.active !== undefined && { active: dto.active }),
        ...(dto.keywords !== undefined && { keywords: JSON.stringify(dto.keywords) }),
        ...(dto.priority !== undefined && { priority: dto.priority }),
      },
    });
  }

  async remove(id: number): Promise<void> {
    await this.findOne(id);
    await this.prisma.interest.delete({ where: { id } });
  }

  async findOne(id: number): Promise<Interest> {
    const interest = await this.prisma.interest.findUnique({ where: { id } });
    if (!interest) throw new NotFoundException(`Interest #${id} not found`);
    return interest;
  }

  async findActive(): Promise<Interest[]> {
    return this.prisma.interest.findMany({ where: { active: true } });
  }
}
