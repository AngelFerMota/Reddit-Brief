export interface RelevanceWeights {
  priorityWeight: number;
  keywordMatchWeight: number;
  scoreWeight: number;
  commentsWeight: number;
  scoreNormFactor: number;
  commentsNormFactor: number;
}

export const DEFAULT_WEIGHTS: RelevanceWeights = {
  priorityWeight: 2.0,
  keywordMatchWeight: 1.5,
  scoreWeight: 1.0,
  commentsWeight: 0.5,
  scoreNormFactor: 1000,
  commentsNormFactor: 200,
};
