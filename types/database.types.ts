export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export interface Database {
  public: {
    Tables: {
      competitions: {
        Row: {
          id: string;
          name: string;
          year: number;
          host_countries: string[];
          status: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          year: number;
          host_countries: string[];
          status?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          year?: number;
          host_countries?: string[];
          status?: string;
          created_at?: string;
        };
      };
      teams: {
        Row: {
          id: string;
          name: string;
          short_name: string;
          flag_url: string | null;
          group_id: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          short_name: string;
          flag_url?: string | null;
          group_id?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          short_name?: string;
          flag_url?: string | null;
          group_id?: string | null;
          created_at?: string;
        };
      };
      groups: {
        Row: {
          id: string;
          competition_id: string;
          name: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          competition_id: string;
          name: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          competition_id?: string;
          name?: string;
          created_at?: string;
        };
      };
      venues: {
        Row: {
          id: string;
          name: string;
          city: string;
          country: string;
          capacity: number | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          city: string;
          country: string;
          capacity?: number | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          city?: string;
          country?: string;
          capacity?: number | null;
          created_at?: string;
        };
      };
      matches: {
        Row: {
          id: string;
          competition_id: string;
          home_team_id: string;
          away_team_id: string;
          venue_id: string | null;
          group_id: string | null;
          round: string;
          scheduled_at: string;
          status: string;
          home_score: number | null;
          away_score: number | null;
          match_day: number | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          competition_id: string;
          home_team_id: string;
          away_team_id: string;
          venue_id?: string | null;
          group_id?: string | null;
          round: string;
          scheduled_at: string;
          status?: string;
          home_score?: number | null;
          away_score?: number | null;
          match_day?: number | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          competition_id?: string;
          home_team_id?: string;
          away_team_id?: string;
          venue_id?: string | null;
          group_id?: string | null;
          round?: string;
          scheduled_at?: string;
          status?: string;
          home_score?: number | null;
          away_score?: number | null;
          match_day?: number | null;
          created_at?: string;
        };
      };
      match_scorers: {
        Row: {
          id: string;
          match_id: string;
          player_id: string;
          team_id: string;
          minute: number | null;
          is_penalty: boolean;
          is_own_goal: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          match_id: string;
          player_id: string;
          team_id: string;
          minute?: number | null;
          is_penalty?: boolean;
          is_own_goal?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          match_id?: string;
          player_id?: string;
          team_id?: string;
          minute?: number | null;
          is_penalty?: boolean;
          is_own_goal?: boolean;
          created_at?: string;
        };
      };
      players: {
        Row: {
          id: string;
          team_id: string;
          name: string;
          position: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          team_id: string;
          name: string;
          position?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          team_id?: string;
          name?: string;
          position?: string | null;
          created_at?: string;
        };
      };
      group_standings: {
        Row: {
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
        };
        Insert: {
          id?: string;
          group_id: string;
          team_id: string;
          played?: number;
          won?: number;
          drawn?: number;
          lost?: number;
          goals_for?: number;
          goals_against?: number;
          goal_difference?: number;
          points?: number;
          position?: number | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          group_id?: string;
          team_id?: string;
          played?: number;
          won?: number;
          drawn?: number;
          lost?: number;
          goals_for?: number;
          goals_against?: number;
          goal_difference?: number;
          points?: number;
          position?: number | null;
          created_at?: string;
        };
      };
      predictions: {
        Row: {
          id: string;
          user_id: string;
          match_id: string;
          home_score: number | null;
          away_score: number | null;
          is_locked: boolean;
          locked_at: string | null;
          status: string;
          points_result: number;
          points_exact_score: number;
          points_goal_diff: number;
          points_scorers: number;
          points_total: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          match_id: string;
          home_score?: number | null;
          away_score?: number | null;
          is_locked?: boolean;
          locked_at?: string | null;
          status?: string;
          points_result?: number;
          points_exact_score?: number;
          points_goal_diff?: number;
          points_scorers?: number;
          points_total?: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          match_id?: string;
          home_score?: number | null;
          away_score?: number | null;
          is_locked?: boolean;
          locked_at?: string | null;
          status?: string;
          points_result?: number;
          points_exact_score?: number;
          points_goal_diff?: number;
          points_scorers?: number;
          points_total?: number;
          created_at?: string;
        };
      };
      prediction_scorers: {
        Row: {
          id: string;
          prediction_id: string;
          player_id: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          prediction_id: string;
          player_id: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          prediction_id?: string;
          player_id?: string;
          created_at?: string;
        };
      };
      group_qualifier_predictions: {
        Row: {
          id: string;
          user_id: string;
          group_id: string;
          first_place_team_id: string | null;
          second_place_team_id: string | null;
          points_total: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          group_id: string;
          first_place_team_id?: string | null;
          second_place_team_id?: string | null;
          points_total?: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          group_id?: string;
          first_place_team_id?: string | null;
          second_place_team_id?: string | null;
          points_total?: number;
          created_at?: string;
        };
      };
      knockout_predictions: {
        Row: {
          id: string;
          user_id: string;
          match_id: string;
          winner_team_id: string | null;
          points_total: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          match_id: string;
          winner_team_id?: string | null;
          points_total?: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          match_id?: string;
          winner_team_id?: string | null;
          points_total?: number;
          created_at?: string;
        };
      };
      tournament_winner_predictions: {
        Row: {
          id: string;
          user_id: string;
          competition_id: string;
          winner_team_id: string | null;
          points_total: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          competition_id: string;
          winner_team_id?: string | null;
          points_total?: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          competition_id?: string;
          winner_team_id?: string | null;
          points_total?: number;
          created_at?: string;
        };
      };
      leagues: {
        Row: {
          id: string;
          name: string;
          owner_id: string;
          competition_id: string;
          join_code: string;
          is_public: boolean;
          scoring_config_id: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          owner_id: string;
          competition_id: string;
          join_code: string;
          is_public?: boolean;
          scoring_config_id?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          owner_id?: string;
          competition_id?: string;
          join_code?: string;
          is_public?: boolean;
          scoring_config_id?: string | null;
          created_at?: string;
        };
      };
      league_members: {
        Row: {
          id: string;
          league_id: string;
          user_id: string;
          total_points: number;
          rank: number | null;
          joined_at: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          league_id: string;
          user_id: string;
          total_points?: number;
          rank?: number | null;
          joined_at?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          league_id?: string;
          user_id?: string;
          total_points?: number;
          rank?: number | null;
          joined_at?: string;
          created_at?: string;
        };
      };
      profiles: {
        Row: {
          id: string;
          display_name: string;
          avatar_url: string | null;
          created_at: string;
        };
        Insert: {
          id: string;
          display_name: string;
          avatar_url?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          display_name?: string;
          avatar_url?: string | null;
          created_at?: string;
        };
      };
      sync_logs: {
        Row: {
          id: string;
          source: string;
          entity_type: string;
          status: string;
          records_synced: number;
          error_message: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          source: string;
          entity_type: string;
          status: string;
          records_synced?: number;
          error_message?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          source?: string;
          entity_type?: string;
          status?: string;
          records_synced?: number;
          error_message?: string | null;
          created_at?: string;
        };
      };
      admin_overrides: {
        Row: {
          id: string;
          entity_type: string;
          entity_id: string;
          field: string;
          old_value: string | null;
          new_value: string | null;
          admin_id: string;
          reason: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          entity_type: string;
          entity_id: string;
          field: string;
          old_value?: string | null;
          new_value?: string | null;
          admin_id: string;
          reason?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          entity_type?: string;
          entity_id?: string;
          field?: string;
          old_value?: string | null;
          new_value?: string | null;
          admin_id?: string;
          reason?: string | null;
          created_at?: string;
        };
      };
      scoring_config: {
        Row: {
          id: string;
          competition_id: string;
          correct_result: number;
          exact_score: number;
          correct_goal_difference: number;
          correct_goal_scorer: number;
          correct_group_qualifier: number;
          correct_group_position: number;
          correct_knockout_winner: number;
          correct_tournament_winner: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          competition_id: string;
          correct_result?: number;
          exact_score?: number;
          correct_goal_difference?: number;
          correct_goal_scorer?: number;
          correct_group_qualifier?: number;
          correct_group_position?: number;
          correct_knockout_winner?: number;
          correct_tournament_winner?: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          competition_id?: string;
          correct_result?: number;
          exact_score?: number;
          correct_goal_difference?: number;
          correct_goal_scorer?: number;
          correct_group_qualifier?: number;
          correct_group_position?: number;
          correct_knockout_winner?: number;
          correct_tournament_winner?: number;
          created_at?: string;
        };
      };
    };
    Views: Record<string, never>;
    Functions: {
      fn_generate_join_code: {
        Args: Record<string, never>;
        Returns: string;
      };
      fn_lock_predictions: {
        Args: { p_match_id: string };
        Returns: void;
      };
      fn_update_league_standings: {
        Args: { p_league_id: string };
        Returns: void;
      };
      fn_derive_winner: {
        Args: { home_score: number; away_score: number };
        Returns: string;
      };
    };
    Enums: Record<string, never>;
  };
}
