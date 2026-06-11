import { DEFAULT_SCORING, type ScoringConfig } from '@/constants/scoring';

export type MatchResult = 'home' | 'draw' | 'away';

export interface MatchScore {
  home: number;
  away: number;
}

export interface MatchPointBreakdown {
  points_result: number;
  points_goal_diff: number;
  points_exact_score: number;
  points_total: number;
}

export interface GroupQualifierBreakdown {
  points_first: number;
  points_second: number;
  points_total: number;
}

/** Returns 'home', 'draw', or 'away' from a match score. */
export function getMatchResult(score: MatchScore): MatchResult {
  if (score.home > score.away) return 'home';
  if (score.away > score.home) return 'away';
  return 'draw';
}

/**
 * Scores a single match prediction.
 *
 * Tiers (fully cumulative — all three components stack):
 *   0 pts  — wrong result
 *   3 pts  — correct result
 *   5 pts  — correct result + correct goal difference
 *  10 pts  — exact score (correct result + correct GD + exact scoreline)
 */
export function scoreMatchPrediction(
  predicted: MatchScore,
  actual: MatchScore,
  config: ScoringConfig = DEFAULT_SCORING,
): MatchPointBreakdown {
  const predictedResult = getMatchResult(predicted);
  const actualResult = getMatchResult(actual);

  const correctResult = predictedResult === actualResult;
  const exactScore = predicted.home === actual.home && predicted.away === actual.away;
  const predictedGD = predicted.home - predicted.away;
  const actualGD = actual.home - actual.away;
  const correctGD = predictedGD === actualGD;

  const points_result = correctResult ? config.correctResult : 0;
  const points_goal_diff = correctResult && correctGD ? config.correctGoalDifference : 0;
  const points_exact_score = exactScore ? config.exactScore : 0;

  return {
    points_result,
    points_goal_diff,
    points_exact_score,
    points_total: points_result + points_goal_diff + points_exact_score,
  };
}

/**
 * Scores a group qualifier prediction (1st + 2nd place picks).
 *
 * Per team:
 *   +correctGroupQualifier  if the team qualified (in either position)
 *   +correctGroupPosition   if the team qualified in the exact predicted position
 *
 * Max = 2 × (correctGroupQualifier + correctGroupPosition)
 */
export function scoreGroupQualifierPrediction(
  predicted: { first: string; second: string },
  actual: { first: string; second: string },
  config: ScoringConfig = DEFAULT_SCORING,
): GroupQualifierBreakdown {
  const firstQualified = predicted.first === actual.first || predicted.first === actual.second;
  const secondQualified = predicted.second === actual.first || predicted.second === actual.second;
  const firstPositionCorrect = predicted.first === actual.first;
  const secondPositionCorrect = predicted.second === actual.second;

  const points_first =
    (firstQualified ? config.correctGroupQualifier : 0) +
    (firstPositionCorrect ? config.correctGroupPosition : 0);

  const points_second =
    (secondQualified ? config.correctGroupQualifier : 0) +
    (secondPositionCorrect ? config.correctGroupPosition : 0);

  return {
    points_first,
    points_second,
    points_total: points_first + points_second,
  };
}

/** Scores a knockout-round winner prediction. */
export function scoreKnockoutPrediction(
  predictedWinnerId: string,
  actualWinnerId: string,
  config: ScoringConfig = DEFAULT_SCORING,
): number {
  return predictedWinnerId === actualWinnerId ? config.correctKnockoutWinner : 0;
}

// ─── simulated group standings ────────────────────────────────────────────────

export interface SimulatedTeamRow {
  teamId: string;
  team: { id: string; name: string; short_name: string; flag_url: string | null };
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goalsFor: number;
  goalsAgainst: number;
  goalDiff: number;
  points: number;
  predictedPosition: number; // 1-indexed rank after sorting
}

/**
 * Derives simulated group standings purely from the user's predicted scores.
 *
 * Matches without a prediction are counted as not yet played.
 * Sorting order: points → goal diff → goals for → alphabetical by short_name.
 */
export function computeSimulatedStandings(
  teams: SimulatedTeamRow['team'][],
  matches: Array<{ id: string; home_team_id: string; away_team_id: string }>,
  predictions: Array<{ match_id: string; home_score: number | null; away_score: number | null }>,
): SimulatedTeamRow[] {
  const predMap = new Map(predictions.map((p) => [p.match_id, p]));

  type MutableRow = Omit<SimulatedTeamRow, 'predictedPosition'>;
  const records = new Map<string, MutableRow>();
  for (const team of teams) {
    records.set(team.id, {
      teamId: team.id, team,
      played: 0, won: 0, drawn: 0, lost: 0,
      goalsFor: 0, goalsAgainst: 0, goalDiff: 0, points: 0,
    });
  }

  for (const match of matches) {
    const pred = predMap.get(match.id);
    if (!pred || pred.home_score === null || pred.away_score === null) continue;

    const home = records.get(match.home_team_id);
    const away = records.get(match.away_team_id);
    if (!home || !away) continue;

    const hs = pred.home_score;
    const as_ = pred.away_score;

    home.played++;  away.played++;
    home.goalsFor    += hs;  home.goalsAgainst  += as_;
    away.goalsFor    += as_; away.goalsAgainst  += hs;
    home.goalDiff = home.goalsFor - home.goalsAgainst;
    away.goalDiff = away.goalsFor - away.goalsAgainst;

    if (hs > as_)      { home.won++;  home.points += 3; away.lost++; }
    else if (hs < as_) { away.won++;  away.points += 3; home.lost++; }
    else               { home.drawn++; home.points++;   away.drawn++; away.points++; }
  }

  return Array.from(records.values())
    .sort((a, b) => {
      if (b.points !== a.points)       return b.points    - a.points;
      if (b.goalDiff !== a.goalDiff)   return b.goalDiff  - a.goalDiff;
      if (b.goalsFor !== a.goalsFor)   return b.goalsFor  - a.goalsFor;
      return a.team.short_name.localeCompare(b.team.short_name);
    })
    .map((row, i) => ({ ...row, predictedPosition: i + 1 }));
}

/** Scores a tournament-winner prediction. */
export function scoreTournamentWinnerPrediction(
  predictedWinnerId: string,
  actualWinnerId: string,
  config: ScoringConfig = DEFAULT_SCORING,
): number {
  return predictedWinnerId === actualWinnerId ? config.correctTournamentWinner : 0;
}
