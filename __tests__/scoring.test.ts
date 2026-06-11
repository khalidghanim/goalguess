import {
  getMatchResult,
  scoreMatchPrediction,
  scoreGroupQualifierPrediction,
  scoreKnockoutPrediction,
  scoreTournamentWinnerPrediction,
} from '../lib/scoring';
import { DEFAULT_SCORING } from '../constants/scoring';
import type { ScoringConfig } from '../constants/scoring';

// ─── helpers ──────────────────────────────────────────────────────────────────

function p(home: number, away: number) { return { home, away }; }

const MAX_MATCH_PTS =
  DEFAULT_SCORING.correctResult +
  DEFAULT_SCORING.correctGoalDifference +
  DEFAULT_SCORING.exactScore; // 3 + 2 + 5 = 10

// ─── getMatchResult ────────────────────────────────────────────────────────────

describe('getMatchResult', () => {
  test('home > away → home', () => expect(getMatchResult(p(1, 0))).toBe('home'));
  test('away > home → away', () => expect(getMatchResult(p(0, 1))).toBe('away'));
  test('home === away → draw', () => expect(getMatchResult(p(0, 0))).toBe('draw'));
  test('0-0 is a draw', () => expect(getMatchResult(p(0, 0))).toBe('draw'));
  test('5-0 is a home win', () => expect(getMatchResult(p(5, 0))).toBe('home'));
  test('0-5 is an away win', () => expect(getMatchResult(p(0, 5))).toBe('away'));
  test('3-3 is a draw', () => expect(getMatchResult(p(3, 3))).toBe('draw'));
  test('10-9 is a home win', () => expect(getMatchResult(p(10, 9))).toBe('home'));
});

// ─── scoreMatchPrediction — exact scores (10 pts) ─────────────────────────────

describe('scoreMatchPrediction — exact score → 10 pts', () => {
  const exactCases: [number, number][] = [
    [0, 0], [1, 0], [0, 1], [1, 1], [2, 0], [2, 1],
    [1, 2], [2, 2], [3, 0], [3, 1], [3, 2], [3, 3],
    [4, 0], [0, 4], [5, 2], [7, 1], [10, 0], [0, 10],
  ];

  test.each(exactCases)('%i-%i exact', (home, away) => {
    const r = scoreMatchPrediction(p(home, away), p(home, away));
    expect(r.points_result).toBe(DEFAULT_SCORING.correctResult);
    expect(r.points_goal_diff).toBe(DEFAULT_SCORING.correctGoalDifference);
    expect(r.points_exact_score).toBe(DEFAULT_SCORING.exactScore);
    expect(r.points_total).toBe(MAX_MATCH_PTS);
  });
});

// ─── scoreMatchPrediction — correct result + correct GD, not exact (5 pts) ───

describe('scoreMatchPrediction — correct result + correct GD, not exact → 5 pts', () => {
  const EXPECTED = DEFAULT_SCORING.correctResult + DEFAULT_SCORING.correctGoalDifference; // 5

  const gdCases: [number, number, number, number][] = [
    // predicted        actual           (same result, same GD, different score)
    [1, 0,  2, 1],  // home +1   vs home +1
    [2, 1,  3, 2],  // home +1   vs home +1
    [2, 1,  4, 3],  // home +1   vs home +1
    [3, 0,  4, 1],  // home +3   vs home +3
    [3, 1,  4, 2],  // home +2   vs home +2
    [0, 0,  1, 1],  // draw  0   vs draw  0
    [1, 1,  2, 2],  // draw  0   vs draw  0
    [1, 1,  3, 3],  // draw  0   vs draw  0
    [0, 0,  2, 2],  // draw  0   vs draw  0
    [2, 2,  0, 0],  // draw  0   vs draw  0
    [0, 1,  1, 2],  // away -1   vs away -1
    [0, 1,  2, 3],  // away -1   vs away -1
    [1, 2,  0, 1],  // away -1   vs away -1
    [0, 2,  1, 3],  // away -2   vs away -2
    [0, 3,  1, 4],  // away -3   vs away -3
  ];

  test.each(gdCases)(
    'pred %i-%i, actual %i-%i',
    (ph, pa, ah, aa) => {
      const r = scoreMatchPrediction(p(ph, pa), p(ah, aa));
      expect(r.points_result).toBe(DEFAULT_SCORING.correctResult);
      expect(r.points_goal_diff).toBe(DEFAULT_SCORING.correctGoalDifference);
      expect(r.points_exact_score).toBe(0);
      expect(r.points_total).toBe(EXPECTED);
    },
  );
});

// ─── scoreMatchPrediction — correct result, wrong GD (3 pts) ─────────────────

describe('scoreMatchPrediction — correct result only → 3 pts', () => {
  const EXPECTED = DEFAULT_SCORING.correctResult; // 3

  const resultOnlyCases: [number, number, number, number][] = [
    [1, 0,  2, 0],  // home GD1 vs GD2
    [2, 0,  1, 0],  // home GD2 vs GD1
    [2, 0,  3, 0],  // home GD2 vs GD3
    [1, 0,  3, 0],  // home GD1 vs GD3
    [2, 1,  3, 0],  // home GD1 vs GD3
    [3, 0,  4, 2],  // home GD3 vs GD2
    [5, 2,  2, 0],  // home GD3 vs GD2
    [4, 1,  2, 0],  // home GD3 vs GD2
    [0, 1,  0, 2],  // away GD-1 vs GD-2
    [0, 2,  0, 1],  // away GD-2 vs GD-1
    [0, 1,  0, 3],  // away GD-1 vs GD-3
    [1, 3,  0, 1],  // away GD-2 vs GD-1
    [1, 4,  0, 2],  // away GD-3 vs GD-2
  ];

  test.each(resultOnlyCases)(
    'pred %i-%i, actual %i-%i',
    (ph, pa, ah, aa) => {
      const r = scoreMatchPrediction(p(ph, pa), p(ah, aa));
      expect(r.points_result).toBe(DEFAULT_SCORING.correctResult);
      expect(r.points_goal_diff).toBe(0);
      expect(r.points_exact_score).toBe(0);
      expect(r.points_total).toBe(EXPECTED);
    },
  );
});

// ─── scoreMatchPrediction — wrong result (0 pts) ─────────────────────────────

describe('scoreMatchPrediction — wrong result → 0 pts', () => {
  const wrongCases: [number, number, number, number][] = [
    [1, 0,  0, 1],  // home vs away
    [1, 0,  0, 0],  // home vs draw
    [1, 0,  1, 1],  // home vs draw
    [0, 0,  1, 0],  // draw vs home
    [0, 0,  0, 1],  // draw vs away
    [1, 1,  2, 0],  // draw vs home
    [2, 2,  0, 1],  // draw vs away
    [0, 1,  1, 0],  // away vs home
    [0, 1,  0, 0],  // away vs draw
    [0, 1,  1, 1],  // away vs draw
    [2, 1,  0, 1],  // home vs away
    [1, 2,  2, 1],  // away vs home
    [3, 0,  0, 3],  // home vs away
    [0, 3,  3, 0],  // away vs home
    [2, 2,  3, 1],  // draw vs home
    [3, 3,  2, 4],  // draw vs away
  ];

  test.each(wrongCases)(
    'pred %i-%i, actual %i-%i',
    (ph, pa, ah, aa) => {
      const r = scoreMatchPrediction(p(ph, pa), p(ah, aa));
      expect(r.points_result).toBe(0);
      expect(r.points_goal_diff).toBe(0);
      expect(r.points_exact_score).toBe(0);
      expect(r.points_total).toBe(0);
    },
  );
});

// ─── scoreMatchPrediction — points_total consistency ─────────────────────────

describe('scoreMatchPrediction — points_total always equals sum of components', () => {
  const allCases: [number, number, number, number][] = [
    [0, 0, 0, 0], [1, 0, 1, 0], [2, 1, 3, 2], [1, 0, 2, 1],
    [1, 0, 0, 1], [0, 1, 1, 0], [1, 1, 0, 0], [0, 0, 1, 0],
    [3, 0, 3, 0], [5, 2, 5, 2], [0, 4, 0, 4], [2, 0, 4, 2],
  ];

  test.each(allCases)('pred %i-%i, actual %i-%i', (ph, pa, ah, aa) => {
    const r = scoreMatchPrediction(p(ph, pa), p(ah, aa));
    expect(r.points_total).toBe(r.points_result + r.points_goal_diff + r.points_exact_score);
  });
});

// ─── scoreMatchPrediction — custom config ─────────────────────────────────────

describe('scoreMatchPrediction — custom config', () => {
  const custom: ScoringConfig = {
    correctResult: 2,
    exactScore: 10,
    correctGoalDifference: 1,
    correctGoalScorer: 0,
    correctGroupQualifier: 0,
    correctGroupPosition: 0,
    correctKnockoutWinner: 0,
    correctTournamentWinner: 0,
  };

  test('exact score uses custom values', () => {
    const r = scoreMatchPrediction(p(2, 1), p(2, 1), custom);
    expect(r.points_result).toBe(2);
    expect(r.points_goal_diff).toBe(1);
    expect(r.points_exact_score).toBe(10);
    expect(r.points_total).toBe(13);
  });

  test('correct result only uses custom result value', () => {
    const r = scoreMatchPrediction(p(1, 0), p(3, 0), custom);
    expect(r.points_result).toBe(2);
    expect(r.points_goal_diff).toBe(0);
    expect(r.points_exact_score).toBe(0);
    expect(r.points_total).toBe(2);
  });

  test('wrong result gives 0 regardless of config', () => {
    const r = scoreMatchPrediction(p(1, 0), p(0, 1), custom);
    expect(r.points_total).toBe(0);
  });

  test('all-zero config always returns 0', () => {
    const zero: ScoringConfig = {
      correctResult: 0, exactScore: 0, correctGoalDifference: 0,
      correctGoalScorer: 0, correctGroupQualifier: 0, correctGroupPosition: 0,
      correctKnockoutWinner: 0, correctTournamentWinner: 0,
    };
    expect(scoreMatchPrediction(p(2, 1), p(2, 1), zero).points_total).toBe(0);
  });
});

// ─── scoreGroupQualifierPrediction ────────────────────────────────────────────

describe('scoreGroupQualifierPrediction', () => {
  const MAX_PER_TEAM = DEFAULT_SCORING.correctGroupQualifier + DEFAULT_SCORING.correctGroupPosition; // 8
  const MAX_TOTAL = MAX_PER_TEAM * 2; // 16

  test('both teams correct, both positions correct → max points', () => {
    const r = scoreGroupQualifierPrediction(
      { first: 'ESP', second: 'GER' },
      { first: 'ESP', second: 'GER' },
    );
    expect(r.points_first).toBe(MAX_PER_TEAM);
    expect(r.points_second).toBe(MAX_PER_TEAM);
    expect(r.points_total).toBe(MAX_TOTAL);
  });

  test('both teams correct, positions swapped → qualifier pts only', () => {
    const r = scoreGroupQualifierPrediction(
      { first: 'ESP', second: 'GER' },
      { first: 'GER', second: 'ESP' },
    );
    expect(r.points_first).toBe(DEFAULT_SCORING.correctGroupQualifier);
    expect(r.points_second).toBe(DEFAULT_SCORING.correctGroupQualifier);
    expect(r.points_total).toBe(DEFAULT_SCORING.correctGroupQualifier * 2);
  });

  test('both teams correct, first position correct, second wrong', () => {
    const r = scoreGroupQualifierPrediction(
      { first: 'ESP', second: 'GER' },
      { first: 'ESP', second: 'FRA' },
    );
    expect(r.points_first).toBe(MAX_PER_TEAM);
    expect(r.points_second).toBe(0);
    expect(r.points_total).toBe(MAX_PER_TEAM);
  });

  test('first team does not qualify, second team correct with exact position', () => {
    const r = scoreGroupQualifierPrediction(
      { first: 'ESP', second: 'GER' },
      { first: 'FRA', second: 'GER' },
    );
    expect(r.points_first).toBe(0);
    expect(r.points_second).toBe(MAX_PER_TEAM);
    expect(r.points_total).toBe(MAX_PER_TEAM);
  });

  test('first team qualifies (right position), second team wrong', () => {
    const r = scoreGroupQualifierPrediction(
      { first: 'ESP', second: 'GER' },
      { first: 'ESP', second: 'BRA' },
    );
    expect(r.points_first).toBe(MAX_PER_TEAM);
    expect(r.points_second).toBe(0);
    expect(r.points_total).toBe(MAX_PER_TEAM);
  });

  test('first team qualifies (wrong position), second team wrong', () => {
    const r = scoreGroupQualifierPrediction(
      { first: 'ESP', second: 'GER' },
      { first: 'BRA', second: 'ESP' },
    );
    expect(r.points_first).toBe(DEFAULT_SCORING.correctGroupQualifier);
    expect(r.points_second).toBe(0);
  });

  test('second team qualifies (right position), first team wrong', () => {
    const r = scoreGroupQualifierPrediction(
      { first: 'ESP', second: 'GER' },
      { first: 'BRA', second: 'GER' },
    );
    expect(r.points_first).toBe(0);
    expect(r.points_second).toBe(MAX_PER_TEAM);
  });

  test('second team qualifies (wrong position), first team wrong', () => {
    const r = scoreGroupQualifierPrediction(
      { first: 'ESP', second: 'GER' },
      { first: 'GER', second: 'BRA' },
    );
    expect(r.points_first).toBe(0);
    expect(r.points_second).toBe(DEFAULT_SCORING.correctGroupQualifier);
  });

  test('both teams wrong → 0 pts', () => {
    const r = scoreGroupQualifierPrediction(
      { first: 'ESP', second: 'GER' },
      { first: 'BRA', second: 'ARG' },
    );
    expect(r.points_total).toBe(0);
  });

  test('predicted [A,B], actual [B,A] → qualifier pts for both, no position pts', () => {
    const r = scoreGroupQualifierPrediction(
      { first: 'A', second: 'B' },
      { first: 'B', second: 'A' },
    );
    expect(r.points_total).toBe(DEFAULT_SCORING.correctGroupQualifier * 2);
  });

  test('predicted [A,B], actual [A,C] → first correct with position', () => {
    const r = scoreGroupQualifierPrediction(
      { first: 'A', second: 'B' },
      { first: 'A', second: 'C' },
    );
    expect(r.points_first).toBe(MAX_PER_TEAM);
    expect(r.points_second).toBe(0);
  });

  test('predicted [A,B], actual [C,B] → second correct with position', () => {
    const r = scoreGroupQualifierPrediction(
      { first: 'A', second: 'B' },
      { first: 'C', second: 'B' },
    );
    expect(r.points_first).toBe(0);
    expect(r.points_second).toBe(MAX_PER_TEAM);
  });

  test('predicted [A,B], actual [B,C] → first qualifies in 2nd slot', () => {
    const r = scoreGroupQualifierPrediction(
      { first: 'A', second: 'B' },
      { first: 'B', second: 'C' },
    );
    expect(r.points_first).toBe(0);
    expect(r.points_second).toBe(DEFAULT_SCORING.correctGroupQualifier);
  });

  test('predicted [A,B], actual [C,A] → second qualifies in 1st slot', () => {
    const r = scoreGroupQualifierPrediction(
      { first: 'A', second: 'B' },
      { first: 'C', second: 'A' },
    );
    expect(r.points_first).toBe(DEFAULT_SCORING.correctGroupQualifier);
    expect(r.points_second).toBe(0);
  });

  test('points_total equals sum of parts', () => {
    const r = scoreGroupQualifierPrediction(
      { first: 'X', second: 'Y' },
      { first: 'X', second: 'Z' },
    );
    expect(r.points_total).toBe(r.points_first + r.points_second);
  });
});

// ─── scoreKnockoutPrediction ──────────────────────────────────────────────────

describe('scoreKnockoutPrediction', () => {
  test('correct winner → correctKnockoutWinner pts', () => {
    expect(scoreKnockoutPrediction('team-a', 'team-a')).toBe(DEFAULT_SCORING.correctKnockoutWinner);
  });

  test('wrong winner → 0 pts', () => {
    expect(scoreKnockoutPrediction('team-a', 'team-b')).toBe(0);
  });

  test('custom config', () => {
    const config = { ...DEFAULT_SCORING, correctKnockoutWinner: 20 };
    expect(scoreKnockoutPrediction('x', 'x', config)).toBe(20);
  });
});

// ─── scoreTournamentWinnerPrediction ──────────────────────────────────────────

describe('scoreTournamentWinnerPrediction', () => {
  test('correct winner → correctTournamentWinner pts', () => {
    expect(scoreTournamentWinnerPrediction('team-a', 'team-a')).toBe(DEFAULT_SCORING.correctTournamentWinner);
  });

  test('wrong winner → 0 pts', () => {
    expect(scoreTournamentWinnerPrediction('team-a', 'team-b')).toBe(0);
  });

  test('custom config', () => {
    const config = { ...DEFAULT_SCORING, correctTournamentWinner: 50 };
    expect(scoreTournamentWinnerPrediction('x', 'x', config)).toBe(50);
  });
});

// ─── boundary / large scores ──────────────────────────────────────────────────

describe('scoreMatchPrediction — boundary and large scores', () => {
  test('0-0 draw exact → 10 pts', () => {
    expect(scoreMatchPrediction(p(0, 0), p(0, 0)).points_total).toBe(MAX_MATCH_PTS);
  });

  test('0-0 vs 5-5 (same draw, same GD) → 5 pts', () => {
    const r = scoreMatchPrediction(p(0, 0), p(5, 5));
    expect(r.points_result).toBe(DEFAULT_SCORING.correctResult);
    expect(r.points_goal_diff).toBe(DEFAULT_SCORING.correctGoalDifference);
    expect(r.points_total).toBe(5);
  });

  test('5-0 vs 10-0 (home, GD 5 vs 10) → 3 pts only', () => {
    const r = scoreMatchPrediction(p(5, 0), p(10, 0));
    expect(r.points_result).toBe(DEFAULT_SCORING.correctResult);
    expect(r.points_goal_diff).toBe(0);
    expect(r.points_total).toBe(3);
  });

  test('7-1 exact → 10 pts', () => {
    expect(scoreMatchPrediction(p(7, 1), p(7, 1)).points_total).toBe(MAX_MATCH_PTS);
  });

  test('0-10 exact → 10 pts', () => {
    expect(scoreMatchPrediction(p(0, 10), p(0, 10)).points_total).toBe(MAX_MATCH_PTS);
  });
});
