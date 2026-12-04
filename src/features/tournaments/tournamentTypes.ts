// Tournaments are rows of the `events` table, imported from the ECF Calendar
// by the BFF. The app reads them and stores only the user's own plans
// (`user_events`: saved / going).

export type TournamentType = 'Standard' | 'Rapid' | 'Blitz';
export type EventRatingSystem = 'ECF' | 'FIDE';

/** One eligibility rule of a section, e.g. ECF rating up to 1999. */
export interface SectionRule {
  system: EventRatingSystem;
  min: number | null;
  max: number | null;
}

export interface TournamentSection {
  name: string;
  rules: SectionRule[];
}

export interface Tournament {
  personal?:boolean;
  seriesId?:string|null; occurrenceLocal?:string|null; skipped?:boolean; seriesSuspended?:boolean; attendanceVersion?:number;
  address?: string | null;
  memberEntryFeePence?: number | null;
  canManage?: boolean;
  chessResultsUrl?: string | null;
  clubId?: string | null;
  clubName?: string | null;
  canRsvp?: boolean;
  clubVisibility?: 'members' | 'public';
  cancelled?: boolean;
  id: string;
  name: string;
  /** ISO timestamp of the start. */
  startsAt: string;
  endsAt: string | null;
  venue: string | null;
  rounds: number | null;
  timeControl: string | null;
  /** Derived from `timeControl` when it can be read; null otherwise. */
  type: TournamentType | null;
  types?: TournamentType[];
  ratingStatus?: 'rated' | 'unrated' | 'unknown';
  description?: string | null;
  imageUrl?: string | null;
  allDay?: boolean;
  timezone?: string;
  latitude?: number | null;
  longitude?: number | null;
  ratingSystems: EventRatingSystem[];
  entryFeePence: number | null;
  /** ISO date. */
  entriesCloseOn: string | null;
  organiser: string | null;
  entryUrl: string | null;
  sourceUrl: string | null;
  sections: TournamentSection[];
}

/** The user's own plans for an event. Both false means no `user_events` row. */
export interface TournamentPlan {
  saved: boolean;
  going: boolean;
}

export const NO_PLAN: TournamentPlan = { saved: false, going: false };

export type UpcomingTournament = { tournament: Tournament; plan: TournamentPlan; clubName?: string };
