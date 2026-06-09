import type { Group, GroupStanding, Match, Team, Venue } from './models';

export interface MatchWithRelations extends Match {
  home_team: Team;
  away_team: Team;
  venue: Venue | null;
  group: Group | null;
}

export interface GroupStandingWithTeam extends GroupStanding {
  team: Team;
}

export interface TeamWithGroup extends Team {
  group: Group | null;
}
