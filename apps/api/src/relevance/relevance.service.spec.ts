import { RelevanceService } from './relevance.service';

describe('RelevanceService', () => {
  let service: RelevanceService;

  beforeEach(() => {
    service = new RelevanceService();
  });

  it('should return 0 for minimum input', () => {
    const score = service.calculate({
      title: 'test',
      body: null,
      score: 0,
      numComments: 0,
      keywords: [],
      priority: 1,
    });
    expect(score).toBe(0);
  });

  it('should return higher score for higher priority', () => {
    const low = service.calculate({ title: 't', body: null, score: 0, numComments: 0, keywords: [], priority: 1 });
    const high = service.calculate({ title: 't', body: null, score: 0, numComments: 0, keywords: [], priority: 5 });
    expect(high).toBeGreaterThan(low);
  });

  it('should return higher score when keywords match', () => {
    const noMatch = service.calculate({ title: 'something', body: null, score: 0, numComments: 0, keywords: ['AI'], priority: 3 });
    const match = service.calculate({ title: 'AI is amazing', body: null, score: 0, numComments: 0, keywords: ['AI'], priority: 3 });
    expect(match).toBeGreaterThan(noMatch);
  });

  it('should return higher score for more upvotes', () => {
    const low = service.calculate({ title: 't', body: null, score: 10, numComments: 0, keywords: [], priority: 3 });
    const high = service.calculate({ title: 't', body: null, score: 1000, numComments: 0, keywords: [], priority: 3 });
    expect(high).toBeGreaterThan(low);
  });

  it('should return value between 0 and 1', () => {
    const score = service.calculate({ title: 'AI News', body: 'Some body', score: 5000, numComments: 500, keywords: ['AI'], priority: 5 });
    expect(score).toBeGreaterThanOrEqual(0);
    expect(score).toBeLessThanOrEqual(1);
  });

  it('should be deterministic', () => {
    const input = { title: 'test', body: 'body', score: 100, numComments: 50, keywords: ['test'], priority: 3 };
    expect(service.calculate(input)).toBe(service.calculate(input));
  });

  it('should allow custom weights', () => {
    service.setWeights({ priorityWeight: 10 });
    const low = service.calculate({ title: 't', body: null, score: 0, numComments: 0, keywords: [], priority: 1 });
    const high = service.calculate({ title: 't', body: null, score: 0, numComments: 0, keywords: [], priority: 5 });
    expect(high).toBeGreaterThan(low);
  });
});
