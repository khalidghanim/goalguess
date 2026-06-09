export type MatchStatus = 'scheduled' | 'live' | 'finished' | 'postponed' | 'cancelled';
export type PredictionStatus = 'pending' | 'locked' | 'scored';
export type MatchRound =
  | 'group'
  | 'round_of_32'
  | 'round_of_16'
  | 'quarter_final'
  | 'semi_final'
  | 'third_place'
  | 'final';

export interface Competition {
  id: string;
  name: string;
  year: number;
  host_countries: string[];
  status: string;
  created_at: string;
}

export interface Team {
  id: string;
  name: string;
  short_name: string;
  flag_url: string | null;
  group_id: string | null;
  created_at: string;
}

export interface Group {
  id: string;
  competition_id: string;
  name: string;
  created_at: string;
}

export interface Venue {
  id: string;
  name: string;
  city: string;
  country: string;
  capacity: number | null;
  created_at: string;
}

export interface Match {
  id: string;
  competition_id: string;
  home_team_id: string;
  away_team_id: string;
  venue_id: string | null;
  group_id: string | null;
  round: MatchRound;
  scheduled_at: string;
  status: MatchStatus;
  home_score: number | null;
  away_score: number | null;
  match_day: number | null;
  created_at: string;
}

export interface MatchScorer {
  id: string;
  match_id: string;
  player_id: string;
  team_id: string;
  minute: number | null;
  is_penalty: boolean;
  is_own_goal: boolean;
  created_at: string;
}

export interface Player {
  id: string;
  team_id: string;
  name: string;
  position: string | null;
  created_at: string;
}

export interface GroupStanding {
  id: string;
  group_id: string;
  team_id: string;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goals_for: number;
  goals_against: number;
  goal_difference: number;
  points: number;
  position: number | null;
  created_at: string;
}

export interface Prediction {
  id: string;
  user_id: string;
  match_id: string;
  home_score: number | null;
  away_score: number | null;
  is_locked: boolean;
  locked_at: string | null;
  status: PredictionStatus;
  points_result: number;
  points_exact_score: number;
  points_goal_diff: number;
  points_scorers: number;
  points_total: number;
  created_at: string;
}

export interface PredictionScorer {
  id: string;
  prediction_id: string;
  player_id: string;
  created_at: string;
}

export interface GroupQualifierPrediction {
  id: string;
  user_id: string;
  group_id: string;
  first_place_team_id: string | null;
  second_place_team_id: string | null;
  points_total: number;
  created_at: string;
}

export interface KnockoutPrediction {
  id: string;
  user_id: string;
  match_id: string;
  winner_team_id: string | null;
  points_total: number;
  created_at: string;
}

export interface TournamentWinnerPrediction {
  id: string;
  user_id: string;
  competition_id: string;
  winner_team_id: string | null;
  points_total: number;
  created_at: string;
}

export interface League {
  id: string;
  name: string;
  owner_id: string;
  competition_id: string;
  join_code: string;
  is_public: boolean;
  scoring_config_id: string | null;
  created_at: string;
}

export interface LeagueMember {
  id: string;
  league_id: string;
  user_id: string;
  total_points: number;
  rank: number | null;
  joined_at: string;
  created_at: string;
}

export interface Profile {
  id: string;
  display_name: string;
  avatar_url: string | null;
  created_at: string;
}

export interface SyncLog {
  id: string;
  source: string;
  entity_type: string;
  status: string;
  records_synced: number;
  error_message: string | null;
  created_at: string;
}

export interface AdminOverride {
  id: string;
  entity_type: string;
  entity_id: string;
  field: string;
  old_value: string | null;
  new_value: string | null;
  admin_id: string;
  reason: string | null;
  created_at: string;
}
