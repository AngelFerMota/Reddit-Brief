import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { InterestsService } from './interests.service';
import { InterestsController } from './interests.controller';
import { PrismaService } from '../prisma/prisma.service';

const mockPrisma = {
  interest: {
    findMany: jest.fn(),
    findUnique: jest.fn(),
    findFirst: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  },
};

describe('InterestsController (integration)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [InterestsController],
      providers: [
        InterestsService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    app = module.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  afterEach(() => jest.clearAllMocks());

  describe('GET /interests', () => {
    it('should return an array of interests', async () => {
      mockPrisma.interest.findMany.mockResolvedValue([
        { id: 1, subreddit: 'technology', active: true, keywords: '[]', priority: 3, createdAt: new Date(), updatedAt: new Date() },
      ]);
      const res = await request(app.getHttpServer()).get('/interests').expect(200);
      expect(res.body).toHaveLength(1);
    });
  });

  describe('POST /interests', () => {
    it('should create an interest', async () => {
      mockPrisma.interest.findUnique.mockResolvedValue(null);
      mockPrisma.interest.create.mockResolvedValue({
        id: 1, subreddit: 'technology', active: true, keywords: '[]', priority: 3, createdAt: new Date(), updatedAt: new Date(),
      });
      await request(app.getHttpServer())
        .post('/interests')
        .send({ subreddit: 'technology', priority: 3 })
        .expect(201);
    });

    it('should return 409 for duplicate subreddit', async () => {
      mockPrisma.interest.findUnique.mockResolvedValue({ id: 1 });
      await request(app.getHttpServer())
        .post('/interests')
        .send({ subreddit: 'technology' })
        .expect(409);
    });

    it('should return 400 for invalid subreddit name', async () => {
      await request(app.getHttpServer())
        .post('/interests')
        .send({ subreddit: 'invalid subreddit name!' })
        .expect(400);
    });

    it('should return 400 for priority out of range', async () => {
      await request(app.getHttpServer())
        .post('/interests')
        .send({ subreddit: 'tech', priority: 6 })
        .expect(400);
    });
  });

  describe('DELETE /interests/:id', () => {
    it('should delete an interest', async () => {
      mockPrisma.interest.findUnique.mockResolvedValue({ id: 1 });
      mockPrisma.interest.delete.mockResolvedValue({});
      await request(app.getHttpServer()).delete('/interests/1').expect(204);
    });

    it('should return 404 for non-existent interest', async () => {
      mockPrisma.interest.findUnique.mockResolvedValue(null);
      await request(app.getHttpServer()).delete('/interests/999').expect(404);
    });
  });
});
