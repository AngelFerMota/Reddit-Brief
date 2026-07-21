import { Injectable } from '@nestjs/common';
import { DEFAULT_WEIGHTS, type RelevanceWeights } from './relevance.config';

export interface RelevanceInput {
  title: string;
  body: string | null;
  score: number;
  numComments: number;
  keywords: string[];
  priority: number;
}

@Injectable()
export class RelevanceService {
  private weights: RelevanceWeights = { ...DEFAULT_WEIGHTS };

  setWeights(weights: Partial<RelevanceWeights>): void {
    this.weights = { ...this.weights, ...weights };
  }

  calculate(input: RelevanceInput): number {
    const {
      priorityWeight,
      keywordMatchWeight,
      scoreWeight,
      commentsWeight,
      scoreNormFactor,
      commentsNormFactor,
    } = this.weights;

    // Priority score (1-5 normalized to 0-1)
    const priorityScore = (input.priority - 1) / 4;

    // Keyword match score
    const text = `${input.title} ${input.body ?? ''}`.toLowerCase();
    const matchCount = input.keywords.filter((kw) =>
      text.includes(kw.toLowerCase()),
    ).length;
    const keywordScore =
      input.keywords.length > 0 ? matchCount / input.keywords.length : 0;

    // Score and comments (normalized)
    const normalizedScore = Math.min(input.score / scoreNormFactor, 1);
    const normalizedComments = Math.min(input.numComments / commentsNormFactor, 1);

    const total =
      priorityWeight * priorityScore +
      keywordMatchWeight * keywordScore +
      scoreWeight * normalizedScore +
      commentsWeight * normalizedComments;

    const maxPossible = priorityWeight + keywordMatchWeight + scoreWeight + commentsWeight;

    return parseFloat((total / maxPossible).toFixed(4));
  }
}
