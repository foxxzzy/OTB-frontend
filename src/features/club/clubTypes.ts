import type { PieceColour } from '@/features/games/gameTypes';

export interface Club {
  id: string;
  name: string;
  description: string;
  memberCount: number;
  gamesThisMonth: number;
}

export interface ClubMember {
  playerId: string;
  name: string;
  initials: string | null;
  /** Null for unrated members. */
  rating: number | null;
  note: string;
}

export interface Fixture {
  id: string;
  competition: string;
  homeTeam: string;
  awayTeam: string;
  /** ISO calendar date. */
  date: string;
  dayLabel: string;
  startTime: string;
  venue: string;
  /** Compact venue name for list rows, e.g. "Quaker Centre". */
  venueShortName: string;
  venueArea: string;
  isHome: boolean;
  yourBoard: number;
  yourColour: PieceColour;
  timeControl: string;
  teamNote: string;
  lastMeeting: string;
}
