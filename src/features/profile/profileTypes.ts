
/** The signed-in user's application profile (one row in `profiles`). */
export interface Profile {
  safety?:import('@/features/moderation/safetyRepository').SafetyStatus;
  onboarding?:{birthComplete:boolean;ecfComplete:boolean};
  id: string;
  /** Null until chess identity onboarding links a player. */
  playerId: string | null;
  /**
   * Unique handle other players find you by (shown as "@username"); empty
   * until chosen in profile set-up. See usernames.ts.
   */
  username: string;
  /** First and last name, stored as one string; separate from their chess identity name. */
  displayName: string | null;
  notificationsEnabled: boolean;
  /** ECF rating code the user entered, e.g. "123456A". Needed to show their ECF rating. */
  ecfCode: string | null;
  /** FIDE ID the user entered. Needed to show their FIDE rating. */
  fideId: string | null;
}

/**
 * The profile fields the user may change directly. `player_id` and
 * `club_code` are deliberately absent: trusted backend logic owns them.
 * `ecf_code` / `fide_id` are the user's own claim, checked by chessIds.ts.
 */
export type ProfileSettingsUpdate = Partial<
  Pick<Profile, 'username' | 'displayName' | 'notificationsEnabled' | 'ecfCode' | 'fideId'>
>;

/** Another app user, as search results and opponents show them. */
export interface PublicUser {
  username: string;
  displayName: string;
}
