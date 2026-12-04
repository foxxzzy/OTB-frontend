// Database types for the typed Supabase client.
//
// TEMPORARY: hand-written from the authoritative schema in
// docs/database-design.md, in the same shape `supabase gen types` produces,
// because generated types could not be produced in this environment.
// Replace this file with generated output as soon as possible:
//
//   npx supabase gen types typescript --project-id <project-ref> > src/lib/supabase/database.types.ts
//
// Unverified assumptions (check when regenerating):
// - `opponent_records` exposes `owner_id` and `opponent_id` as its keys.
// - Foreign-key constraint names follow Postgres defaults (`<table>_<column>_fkey`),
//   including `games_username_fkey` (games.username → profiles.username).

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  public: {
    Tables: {
      game_shares:{Row:{id:string;game_id:string;start_ply:number;end_ply:number;share_own_name:boolean;source_revision:string;visibility:'clubs';is_active:boolean;suspension_reason:string|null;version:number;created_at:string;updated_at:string};Insert:never;Update:never;Relationships:[]};
      game_share_clubs:{Row:{share_id:string;club_id:string};Insert:never;Update:never;Relationships:[]};
      club_game_records:{Row:{id:string;game_id:string;club_id:string;created_at:string};Insert:never;Update:never;Relationships:[]};

      ecf_game_results: {
        Row: {id:string;player_id:string;domain:'S'|'R'|'B';source_key:string;group_key:string;occurrence:number;fingerprint:string;played_on:string;opponent_number:string;opponent_name:string;colour:'white'|'black';result:'1-0'|'0-1'|'1/2-1/2';event_code:string;event_name:string|null;section_name:string|null;organiser:string|null;player_rating:number|null;opponent_rating:number|null;needs_review:boolean;review_reason:string|null;review_payload:Json;first_synced_at:string;last_synced_at:string};
        Insert: Omit<Database['public']['Tables']['ecf_game_results']['Row'],'id'|'first_synced_at'|'last_synced_at'> & {id?:string;first_synced_at?:string;last_synced_at?:string};
        Update: Partial<Database['public']['Tables']['ecf_game_results']['Insert']>; Relationships: [];
      };
      ecf_result_sync: {
        Row: {player_id:string;domain:'S'|'R'|'B';revision:number;last_synced_at:string|null;last_attempt_at:string|null;lease_until:string|null;sync_error:string|null;requested_limit:number|null;returned_count:number|null};
        Insert: {player_id:string;domain:'S'|'R'|'B';revision?:number;last_synced_at?:string|null;last_attempt_at?:string|null;lease_until?:string|null;sync_error?:string|null;requested_limit?:number|null;returned_count?:number|null};
        Update: Partial<Database['public']['Tables']['ecf_result_sync']['Insert']>; Relationships: [];
      };
      club_teams: {
        Row: { id: string; club_id: string; name: string; updated_at: string };
        Insert: { id?: string; club_id: string; name: string; updated_at?: string };
        Update: Partial<Database['public']['Tables']['club_teams']['Insert']>; Relationships: [];
      };
      club_team_captains: {
        Row: { team_id: string; club_id: string; profile_id: string };
        Insert: { team_id: string; club_id: string; profile_id: string };
        Update: Partial<Database['public']['Tables']['club_team_captains']['Insert']>; Relationships: [];
      };
      club_lms_mappings: {
        Row: { id: string; club_id: string; organisation_id: number; club_code: string; league_name: string; synced_at: string | null; sync_error: string | null };
        Insert: { id?: string; club_id: string; organisation_id: number; club_code: string; league_name: string; synced_at?: string | null; sync_error?: string | null };
        Update: Partial<Database['public']['Tables']['club_lms_mappings']['Insert']>; Relationships: [];
      };
      club_team_members: {
        Row: { team_id: string; club_id: string; profile_id: string; joined_at: string };
        Insert: { team_id: string; club_id: string; profile_id: string; joined_at?: string };
        Update: Partial<Database['public']['Tables']['club_team_members']['Insert']>; Relationships: [];
      };
      fixture_invitations: {
        Row: { fixture_id: string; club_id: string; profile_id: string; request_round: number; requested_at: string; selection_status: 'pending' | 'not_selected'; replacement_board: number | null };
        Insert: { fixture_id: string; club_id: string; profile_id: string; request_round?: number; requested_at?: string; selection_status?: 'pending' | 'not_selected'; replacement_board?: number | null };
        Update: Partial<Database['public']['Tables']['fixture_invitations']['Insert']>; Relationships: [];
      };
      fixture_activity: {
        Row: { id: string; fixture_id: string; club_id: string; actor_id: string | null; action: string; details: Json; created_at: string };
        Insert: { id?: string; fixture_id: string; club_id: string; actor_id?: string | null; action: string; details?: Json; created_at?: string };
        Update: Partial<Database['public']['Tables']['fixture_activity']['Insert']>; Relationships: [];
      };
      club_fixtures: {
        Row: { duration_minutes: number; workflow_stage: 'legacy' | 'draft' | 'availability' | 'selection' | 'confirmation'; selection_mode: 'selected' | 'open'; id: string; club_id: string; team_id: string; opponent: string; is_home: boolean; competition: string | null; division: string | null; season: string | null;
          fixture_date: string; starts_at: string | null; timezone: string; venue: string | null; address: string | null; latitude: number | null; longitude: number | null;
          notes: string | null; expected_boards: number | null; status: 'scheduled' | 'postponed' | 'cancelled' | 'completed'; result: string | null;
          source: 'manual' | 'ecf_lms'; source_id: string | null; source_url: string | null; lms_mapping_id: string | null; created_at: string; updated_at: string };
        Insert: { duration_minutes?: number; workflow_stage?: 'legacy' | 'draft' | 'availability' | 'selection' | 'confirmation'; selection_mode?: 'selected' | 'open'; id?: string; club_id: string; team_id: string; opponent: string; is_home: boolean; fixture_date: string; starts_at?: string | null; timezone?: string; venue?: string | null; address?: string | null;
          competition?: string | null; division?: string | null; season?: string | null; notes?: string | null; expected_boards?: number | null; status?: 'scheduled' | 'postponed' | 'cancelled' | 'completed'; result?: string | null;
          source?: 'manual' | 'ecf_lms'; source_id?: string | null; source_url?: string | null; lms_mapping_id?: string | null; latitude?: number | null; longitude?: number | null; created_at?: string; updated_at?: string };
        Update: Partial<Database['public']['Tables']['club_fixtures']['Insert']>; Relationships: [];
      };
      fixture_assignments: {
        Row: { id: string; manual_name: string | null; manual_ecf_code: string | null; manual_notes: string | null; confirmed_by: string | null; captain_confirmed_at: string | null; confirmation_requested_at: string | null; fixture_id: string; club_id: string; profile_id: string | null; board: number | null; colour: 'white' | 'black' | null; response: 'awaiting' | 'confirmed' | 'declined'; updated_at: string };
        Insert: { id?: string; manual_name?: string | null; manual_ecf_code?: string | null; manual_notes?: string | null; confirmed_by?: string | null; captain_confirmed_at?: string | null; confirmation_requested_at?: string | null; fixture_id: string; club_id: string; profile_id?: string | null; board?: number | null; colour?: 'white' | 'black' | null; response?: 'awaiting' | 'confirmed' | 'declined'; updated_at?: string };
        Update: Partial<Database['public']['Tables']['fixture_assignments']['Insert']>; Relationships: [];
      };
      fixture_availability: {
        Row: { conditional_from_version:string|null;conditional_from_kind:'event'|'fixture'|null;conditional_from_id:string|null; request_round:number; fixture_id:string; club_id:string; profile_id:string; response:'available'|'conditional'|'unavailable'; updated_at:string };
        Insert: { conditional_from_version?:string|null;conditional_from_kind?:'event'|'fixture'|null;conditional_from_id?:string|null; request_round?:number; fixture_id:string; club_id:string; profile_id:string; response:'available'|'conditional'|'unavailable'; updated_at?:string };
        Update: Partial<Database['public']['Tables']['fixture_availability']['Insert']>; Relationships: [];
      };
      clubs: {
        Row: { id: string; name: string; description: string; ecf_code: string | null; created_at: string };
        Insert: { id?: string; name: string; description?: string; ecf_code?: string | null; created_at?: string };
        Update: Partial<Database['public']['Tables']['clubs']['Insert']>;
        Relationships: [];
      };
      club_memberships: {
        Row: { club_id: string; profile_id: string; role: 'owner' | 'admin' | 'member'; status: 'pending' | 'approved' | 'rejected' | 'removed'; created_at: string };
        Insert: { club_id: string; profile_id: string; role?: 'owner' | 'admin' | 'member'; status?: 'pending' | 'approved' | 'rejected' | 'removed'; created_at?: string };
        Update: Partial<Database['public']['Tables']['club_memberships']['Insert']>;
        Relationships: [];
      };
      commitment_switches: {
        Row: {profile_id:string;request_id:string;input:Json;created_at:string};
        Insert: {profile_id:string;request_id:string;input:Json;created_at?:string};
        Update: Partial<Database['public']['Tables']['commitment_switches']['Insert']>; Relationships: [];
      };
      club_event_series: {
        Row: {id:string;club_id:string;template:Json;anchor_local:string;timezone:string;ends_on:string|null;status:'active'|'paused'|'ended';paused_from:string|null;paused_until:string|null;created_by:string|null;created_at:string};
        Insert: {id?:string;club_id:string;template:Json;anchor_local:string;timezone?:string;ends_on?:string|null;status?:'active'|'paused'|'ended';paused_from?:string|null;paused_until?:string|null;created_by?:string|null;created_at?:string};
        Update: Partial<Database['public']['Tables']['club_event_series']['Insert']>; Relationships: [];
      };
      club_event_exceptions: {
        Row: {series_id:string;original_local:string;skipped:boolean;changed_by:string|null;changed_at:string};
        Insert: {series_id:string;original_local:string;skipped:boolean;changed_by?:string|null;changed_at?:string};
        Update: Partial<Database['public']['Tables']['club_event_exceptions']['Insert']>; Relationships: [];
      };
      club_event_rsvps: {
        Row: { response_changed_at:string; event_id: string; profile_id: string; attendance_version: number; response: 'going' | 'maybe' | 'declined' };
        Insert: { response_changed_at?:string; event_id: string; profile_id: string; attendance_version?: number; response: 'going' | 'maybe' | 'declined' };
        Update: Partial<Database['public']['Tables']['club_event_rsvps']['Insert']>;
        Relationships: [];
      };
      club_hidden_games: {
        Row: { club_id: string; game_id: string };
        Insert: { club_id: string; game_id: string };
        Update: Partial<Database['public']['Tables']['club_hidden_games']['Insert']>;
        Relationships: [];
      };
      club_game_reports: {
        Row: { id:string;club_id:string|null;game_id:string|null;reporter_id:string;reason:string;created_at:string;
          content_type:'share'|'fixture'|'event'|'account';content_id:string|null;destination:'club'|'otb';reason_code:string;
          status:'pending'|'resolved'|'dismissed';reported_field:'username'|'display_name'|null;reported_value:string|null;
          resolved_at:string|null;resolved_by:string|null;resolution_note:string|null };
        Insert: {reporter_id:string;reason:string}&Partial<Database['public']['Tables']['club_game_reports']['Row']>;
        Update: Partial<Database['public']['Tables']['club_game_reports']['Insert']>;
        Relationships: [];
      };
      profiles: {
        Row: {
          id: string;
          player_id: string | null;
          /** Unique when chosen; null until profile set-up. */
          username: string | null;
          display_name: string | null;
          club_code: string | null;
          ecf_code: string | null;
          fide_id: string | null;
          notifications_enabled: boolean;
        };
        Insert: {
          id: string;
          player_id?: string | null;
          username?: string | null;
          display_name?: string | null;
          club_code?: string | null;
          ecf_code?: string | null;
          fide_id?: string | null;
          notifications_enabled?: boolean;
        };
        Update: {
          id?: string;
          player_id?: string | null;
          username?: string | null;
          display_name?: string | null;
          club_code?: string | null;
          ecf_code?: string | null;
          fide_id?: string | null;
          notifications_enabled?: boolean;
        };
        Relationships: [
          {
            foreignKeyName: 'profiles_player_id_fkey';
            columns: ['player_id'];
            isOneToOne: true;
            referencedRelation: 'players';
            referencedColumns: ['id'];
          },
        ];
      };
      players: {
        Row: {
          id: string;
          name: string;
          ecf_code: string | null;
          fide_id: string | null;
          created_by: string | null;
          ecf_standard_backfilled_at: string | null;
        };
        Insert: {
          id?: string;
          name: string;
          ecf_code?: string | null;
          fide_id?: string | null;
          created_by?: string | null;
          ecf_standard_backfilled_at?: string | null;
        };
        Update: {
          id?: string;
          name?: string;
          ecf_code?: string | null;
          fide_id?: string | null;
          created_by?: string | null;
          ecf_standard_backfilled_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'players_created_by_fkey';
            columns: ['created_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      ecf_history_jobs: {
        Row: {
          player_id: string;
          player_number: string;
          next_month: string;
          status: 'queued' | 'running' | 'complete' | 'failed';
          attempts: number;
          available_at: string;
          lease_until: string | null;
          updated_at: string;
        };
        Insert: {
          player_id: string;
          player_number: string;
          next_month?: string;
          status?: 'queued' | 'running' | 'complete' | 'failed';
          attempts?: number;
          available_at?: string;
          lease_until?: string | null;
          updated_at?: string;
        };
        Update: Partial<Database['public']['Tables']['ecf_history_jobs']['Insert']>;
        Relationships: [{
          foreignKeyName: 'ecf_history_jobs_player_id_fkey';
          columns: ['player_id'];
          isOneToOne: true;
          referencedRelation: 'players';
          referencedColumns: ['id'];
        }];
      };
      ecf_player_cache: {
        Row: { player_id: string; identity: Json; identity_fetched_at: string | null; rating: Json | null; ratings: Json; activity_state: Json; synced_at: string | null; last_attempt_at: string | null; last_manual_refresh_at: string | null; sync_error: string | null };
        Insert: { player_id: string; identity: Json; identity_fetched_at?: string | null; rating?: Json | null; ratings?: Json; activity_state?: Json; synced_at?: string | null; last_attempt_at?: string | null; last_manual_refresh_at?: string | null; sync_error?: string | null };
        Update: Partial<Database['public']['Tables']['ecf_player_cache']['Insert']>;
        Relationships: [];
      };
      player_ratings: {
        Row: {
          id: string;
          player_id: string;
          system: 'ECF' | 'FIDE';
          domain: 'standard' | 'rapid' | 'blitz';
          effective_date: string;
          original_rating: number | null;
          revised_rating: number | null;
          original_category: string | null;
          revised_category: string | null;
          first_fetched_at: string;
          last_fetched_at: string;
        };
        Insert: {
          id?: string;
          player_id: string;
          system: 'ECF' | 'FIDE';
          domain: 'standard' | 'rapid' | 'blitz';
          effective_date: string;
          original_rating?: number | null;
          revised_rating?: number | null;
          original_category?: string | null;
          revised_category?: string | null;
          first_fetched_at?: string;
          last_fetched_at?: string;
        };
        Update: Partial<Database['public']['Tables']['player_ratings']['Insert']>;
        Relationships: [{
          foreignKeyName: 'player_ratings_player_id_fkey';
          columns: ['player_id'];
          isOneToOne: false;
          referencedRelation: 'players';
          referencedColumns: ['id'];
        }];
      };
      events: {
        Row: {
          owner_id:string|null;
          series_id: string | null; occurrence_local: string | null; occurrence_skipped: boolean; series_suspended: boolean; occurrence_cancelled: boolean; attendance_version: number;
          address: string | null;
          member_entry_fee_pence: number | null;
          chess_results_url: string | null;
          club_id: string | null;
          club_visibility: 'members' | 'public';
          club_status: 'published' | 'cancelled';
          description: string | null;
          image_url: string | null;
          event_types: ('Standard' | 'Rapid' | 'Blitz')[];
          rating_status: 'rated' | 'unrated' | 'unknown';
          all_day: boolean;
          timezone: string;
          id: string;
          source: 'ecf_calendar' | 'app';
          source_id: string | null;
          source_url: string | null;
          entry_url: string | null;
          synced_at: string | null;
          name: string;
          starts_at: string;
          ends_at: string | null;
          venue: string | null;
          latitude: number | null;
          longitude: number | null;
          rounds: number | null;
          time_control: string | null;
          rating_systems: ('ECF' | 'FIDE')[];
          entry_fee_pence: number | null;
          entries_close_on: string | null;
          organiser: string | null;
          sections: Json;
        };
        Insert: {
          owner_id?:string|null;
          series_id?: string | null; occurrence_local?: string | null; occurrence_skipped?: boolean; series_suspended?: boolean; occurrence_cancelled?: boolean; attendance_version?: number;
          club_id?: string | null;
          address?: string | null;
          member_entry_fee_pence?: number | null;
          chess_results_url?: string | null;
          club_visibility?: 'members' | 'public';
          club_status?: 'published' | 'cancelled';
          description?: string | null;
          image_url?: string | null;
          event_types?: ('Standard' | 'Rapid' | 'Blitz')[];
          rating_status?: 'rated' | 'unrated' | 'unknown';
          all_day?: boolean;
          timezone?: string;
          id?: string;
          source: 'ecf_calendar' | 'app';
          source_id?: string | null;
          source_url?: string | null;
          entry_url?: string | null;
          synced_at?: string | null;
          name: string;
          starts_at: string;
          ends_at?: string | null;
          venue?: string | null;
          latitude?: number | null;
          longitude?: number | null;
          rounds?: number | null;
          time_control?: string | null;
          rating_systems: ('ECF' | 'FIDE')[];
          entry_fee_pence?: number | null;
          entries_close_on?: string | null;
          organiser?: string | null;
          sections?: Json;
        };
        Update: Partial<Database['public']['Tables']['events']['Insert']>;
        Relationships: [];
      };
      event_calendar_sync: {
        Row: { source: string; window_from: string; window_to: string; synced_at: string };
        Insert: { source: string; window_from: string; window_to: string; synced_at: string };
        Update: Partial<Database['public']['Tables']['event_calendar_sync']['Insert']>;
        Relationships: [];
      };
      scans: {
        Row: {
          id: string;
          owner_id: string;
          mode: 'standard' | 'precision';
          status: 'uploading' | 'processing' | 'needs_review' | 'failed' | 'completed';
          page_paths: string[];
          raw_result: Json | null;
          review_result: Json | null;
          failure: Json | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          owner_id: string;
          mode?: 'standard' | 'precision';
          status: 'uploading' | 'processing' | 'needs_review' | 'failed' | 'completed';
          page_paths: string[];
          raw_result?: Json | null;
          review_result?: Json | null;
          failure?: Json | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          owner_id?: string;
          mode?: 'standard' | 'precision';
          status?: 'uploading' | 'processing' | 'needs_review' | 'failed' | 'completed';
          page_paths?: string[];
          raw_result?: Json | null;
          review_result?: Json | null;
          failure?: Json | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'scans_owner_id_fkey';
            columns: ['owner_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      games: {
        Row: {
          source_revision:string;
          ecf_result_id:string|null;
          id: string;
          owner_id: string;
          opponent_id: string;
          colour: 'white' | 'black';
          result: '1-0' | '0-1' | '1/2-1/2';
          played_on: string;
          event_id: string | null;
          event_name: string | null;
          round: string | null;
          time_control: string | null;
          rating_system: 'ECF' | 'FIDE' | null;
          player_rating: number | null;
          opponent_rating: number | null;
          eco: string | null;
          moves: string[];
          scan_id: string | null;
          /** The opponent's username when they are an app user (FK → profiles.username). */
          username: string | null;
        };
        Insert: {
          ecf_result_id?:string|null;
          id?: string;
          owner_id: string;
          opponent_id: string;
          colour: 'white' | 'black';
          result: '1-0' | '0-1' | '1/2-1/2';
          played_on: string;
          event_id?: string | null;
          event_name?: string | null;
          round?: string | null;
          time_control?: string | null;
          rating_system?: 'ECF' | 'FIDE' | null;
          player_rating?: number | null;
          opponent_rating?: number | null;
          eco?: string | null;
          moves?: string[];
          scan_id?: string | null;
          username?: string | null;
        };
        Update: {
          ecf_result_id?:string|null;
          id?: string;
          owner_id?: string;
          opponent_id?: string;
          colour?: 'white' | 'black';
          result?: '1-0' | '0-1' | '1/2-1/2';
          played_on?: string;
          event_id?: string | null;
          event_name?: string | null;
          round?: string | null;
          time_control?: string | null;
          rating_system?: 'ECF' | 'FIDE' | null;
          player_rating?: number | null;
          opponent_rating?: number | null;
          eco?: string | null;
          moves?: string[];
          scan_id?: string | null;
          username?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'games_owner_id_fkey';
            columns: ['owner_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'games_opponent_id_fkey';
            columns: ['opponent_id'];
            isOneToOne: false;
            referencedRelation: 'players';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'games_event_id_fkey';
            columns: ['event_id'];
            isOneToOne: false;
            referencedRelation: 'events';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'games_scan_id_fkey';
            columns: ['scan_id'];
            isOneToOne: true;
            referencedRelation: 'scans';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'games_username_fkey';
            columns: ['username'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['username'];
          },
        ];
      };
      analyses: {
        Row: {
          game_id: string;
          status: 'queued' | 'running' | 'done' | 'failed';
          result: Json | null;
        };
        Insert: {
          game_id: string;
          status: 'queued' | 'running' | 'done' | 'failed';
          result?: Json | null;
        };
        Update: {
          game_id?: string;
          status?: 'queued' | 'running' | 'done' | 'failed';
          result?: Json | null;
        };
        Relationships: [
          {
            foreignKeyName: 'analyses_game_id_fkey';
            columns: ['game_id'];
            isOneToOne: true;
            referencedRelation: 'games';
            referencedColumns: ['id'];
          },
        ];
      };
      user_events: {
        Row: {
          profile_id: string;
          event_id: string;
          saved: boolean;
          going: boolean; response_changed_at:string; attendance_version: number;
        };
        Insert: {
          profile_id: string;
          event_id: string;
          saved?: boolean;
          going?: boolean; response_changed_at?:string; attendance_version?: number;
        };
        Update: {
          profile_id?: string;
          event_id?: string;
          saved?: boolean;
          going?: boolean; response_changed_at?:string; attendance_version?: number;
        };
        Relationships: [
          {
            foreignKeyName: 'user_events_profile_id_fkey';
            columns: ['profile_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'user_events_event_id_fkey';
            columns: ['event_id'];
            isOneToOne: false;
            referencedRelation: 'events';
            referencedColumns: ['id'];
          },
        ];
      };
    };
    Views: {
      opponent_records: {
        Row: {
          owner_id: string;
          opponent_id: string;
          games: number;
          wins: number;
          draws: number;
          losses: number;
          latest_played_on: string;
        };
        Relationships: [];
      };
    };
    Functions: {
      club_member_directory:{Args:{p_actor:string;p_club:string};Returns:Array<{profile_id:string;role:string;status:string}>};
      club_members_for_management:{Args:{p_actor:string;p_club:string};Returns:Array<{profile_id:string;role:string;status:string}>};
      game_share_editor:{Args:{p_actor:string;p_game:string};Returns:Json};

      get_my_onboarding_status:{Args:Record<string,never>;Returns:Json};
      set_my_birth_date:{Args:{p_birth_date:string;p_expected_user?:string};Returns:undefined};
      report_content:{Args:{p_type:string;p_target:string;p_club:string|null;p_destination:string;p_reason:string;p_explanation?:string;p_field?:string|null};Returns:string};
      report_searched_account:{Args:{p_username:string;p_reason:string;p_explanation?:string;p_field?:string};Returns:string};
      my_content_report_status:{Args:{p_report:string};Returns:Json};
      request_birth_date_correction:{Args:{p_birth_date:string;p_reason:string};Returns:undefined};
      set_my_birth_information:{Args:{p_year:number;p_month:number;p_expected_user?:string};Returns:undefined};
      request_birth_correction:{Args:{p_year:number;p_month:number;p_reason:string};Returns:undefined};
      is_onboarding_complete:{Args:{p_actor:string};Returns:boolean};

      notification_inbox: {Args:{p_actor:string;p_before?:string;p_before_id?:string;p_limit?:number;p_id?:string};Returns:Json};
      mark_notifications_read: {Args:{p_actor:string;p_id?:string;p_through?:string};Returns:undefined};
      my_notification_preferences: {Args:{p_actor:string;p_push?:boolean;p_requests?:boolean;p_reminders?:boolean};Returns:Json};
      register_push_device: {Args:{p_actor:string;p_device:string;p_token:string;p_project:string;p_platform:string;p_registration_version?:number};Returns:undefined};
      deactivate_push_device: {Args:{p_actor:string;p_device:string};Returns:undefined};
      generate_fixture_reminders: {Args:{p_limit?:number};Returns:number};
      claim_notification_deliveries: {Args:{p_limit?:number};Returns:Json};
      finish_notification_delivery: {Args:{p_id:string;p_lease:string;p_status:string;p_ticket?:string;p_error?:string;p_delay?:number;p_invalid_token?:boolean};Returns:boolean};

      save_personal_event: {Args:{p_details:Json;p_event?:string|null;p_going?:boolean};Returns:string};
      delete_personal_event: {Args:{p_event:string};Returns:undefined};
      my_fixture_scheduling_contexts: {Args:{p_actor:string;p_club:string};Returns:Array<{fixture_id:string;context:Json}>};
      my_scheduling_context: {Args:{p_kind:string;p_target:string};Returns:Json};
      switch_my_commitment: {Args:{p_target_kind:string;p_target:string;p_target_version:string;p_origin_kind:string;p_origin:string;p_origin_version:string;p_request:string;p_personal_accepted?:boolean};Returns:undefined};
      club_attendance_signals: {Args:{p_actor:string;p_event:string};Returns:Array<{profile_id:string;may_withdraw:boolean;withdrawn:boolean}>};
      fixture_attendance_signals: {Args:{p_actor:string;p_fixture:string};Returns:Array<{profile_id:string;may_withdraw:boolean}>};

      set_club_event_rsvp: {Args:{p_event:string;p_response:string|null;p_version?:number};Returns:undefined};
      set_event_plan: {Args:{p_event:string;p_saved:boolean;p_going:boolean;p_version?:number};Returns:undefined};
      create_club_event_series: {Args:{p_club_id:string;p_details:Json;p_ends_on?:string|null};Returns:string};
      set_club_occurrence_skipped: {Args:{p_series:string;p_local:string;p_skip:boolean;p_expected_going:number};Returns:string};
      manage_club_event_series: {Args:{p_series:string;p_action:string;p_until?:string|null};Returns:undefined};
      preview_club_occurrence: {Args:{p_series:string;p_date:string};Returns:Json};
      refresh_club_event_series: {Args:Record<PropertyKey,never>;Returns:undefined};

      delete_club_team: { Args: {p_actor:string;p_club:string;p_team:string;p_updated_at:string}; Returns:undefined };
      assert_account_deletion_allowed:{Args:{p_actor:string};Returns:undefined};
      account_scoresheet_paths:{Args:{p_actor:string;p_limit?:number};Returns:string[]};
      account_has_profile:{Args:Record<string,never>;Returns:boolean};
      delete_club_fixture: { Args: { p_actor: string; p_club: string; p_fixture: string; p_updated_at: string }; Returns: undefined };
      link_manual_opponent: { Args: { p_player: string; p_username: string }; Returns: number };
      get_own_opponent_accounts: { Args: Record<string, never>; Returns: { username: string; display_name: string }[] };
      claim_ecf_results_sync: {Args:{p_player:string;p_domain:string;p_force?:boolean};Returns:boolean};
      apply_ecf_results: {Args:{p_player:string;p_domain:string;p_revision:number;p_rows:Json;p_limit:number;p_count:number};Returns:undefined};
      link_ecf_result: {Args:{p_game:string;p_result:string|null;p_confirm_conflict?:boolean};Returns:undefined};
      save_ecf_recorded_game: {Args:{p_result:string;p_details:Json;p_moves:string[];p_confirm_conflict?:boolean};Returns:string};
      set_fixture_availability: { Args: {p_actor:string;p_fixture:string;p_response:string}; Returns:undefined };
      respond_fixture_availability: { Args: {p_actor:string;p_fixture:string;p_response:string;p_round:number}; Returns:undefined };
      restore_club_event: { Args: {p_club_id:string;p_event_id:string}; Returns:undefined };
      manage_fixture: { Args: { p_actor: string; p_club: string; p_action: string; p_data: Json }; Returns: string };
      fixture_conflicted_players: {Args:{p_fixture:string};Returns:string[]};
      club_fixture_conflicts: {Args:{p_club:string};Returns:Array<{fixture_id:string;profile_id:string}>};
      can_manage_club_team: { Args: { p_team: string; p_actor: string }; Returns: boolean };
      save_club_event: { Args: { p_club_id: string; p_details: Json; p_event_id?: string }; Returns: string };
      delete_club_event: { Args: { p_club_id: string; p_event_id: string }; Returns: undefined };
      cancel_club_event: { Args: { p_club_id: string; p_event_id: string }; Returns: undefined };
      update_club_details: { Args: { p_club_id: string; p_name: string; p_description: string; p_ecf_code?: string | null }; Returns: undefined };
      delete_club: { Args: { p_club_id: string; p_confirmation: string }; Returns: undefined };
      get_own_opponent_record: { Args: { p_opponent_id: string }; Returns: { games: number; wins: number; draws: number; losses: number; latest_played_on: string }[] };
      create_club: { Args: { p_name: string; p_description?: string; p_ecf_code?: string | null }; Returns: string };
      manage_club_member: { Args: { p_club_id: string; p_action: string; p_profile_id?: string }; Returns: undefined };
      queue_ecf_refresh: {
        Args: { p_player_id: string; p_player_number: string; p_force?: boolean };
        Returns: undefined;
      };
      take_ecf_history_job: {
        Args: Record<string, never>;
        Returns: Database['public']['Tables']['ecf_history_jobs']['Row'][];
      };
      disconnect_ecf_identity: {
        Args: { p_user_id: string };
        Returns: undefined;
      };
      claim_ecf_identity: {
        Args: { p_user_id: string; p_ecf_code: string; p_name: string; p_fide_id: string | null };
        Returns: { player_id: string; initial_claim: boolean }[];
      };
      /** docs/sql/user-directory.sql */
      search_users: {
        Args: { query: string };
        Returns: { username: string; display_name: string }[];
      };
      /** docs/sql/user-directory.sql */
      is_username_available: {
        Args: { candidate: string };
        Returns: boolean;
      };
    };
    Enums: { [_ in never]: never };
    CompositeTypes: { [_ in never]: never };
  };
};

type PublicSchema = Database['public'];

/** Row type of a table, e.g. `TableRow<'games'>`. */
export type TableRow<Name extends keyof PublicSchema['Tables']> = PublicSchema['Tables'][Name]['Row'];
export type TableInsert<Name extends keyof PublicSchema['Tables']> = PublicSchema['Tables'][Name]['Insert'];
export type TableUpdate<Name extends keyof PublicSchema['Tables']> = PublicSchema['Tables'][Name]['Update'];
export type ViewRow<Name extends keyof PublicSchema['Views']> = PublicSchema['Views'][Name]['Row'];
