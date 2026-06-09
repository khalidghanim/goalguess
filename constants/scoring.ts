export const DEFAULT_SCORING = {
  correctResult: 3,
  exactScore: 5,
  correctGoalDifference: 2,
  correctGoalScorer: 2,
  correctGroupQualifier: 5,
  correctGroupPosition: 3,
  correctKnockoutWinner: 5,
  correctTournamentWinner: 15,
} as const;

export type ScoringConfig = typeof DEFAULT_SCORING;
