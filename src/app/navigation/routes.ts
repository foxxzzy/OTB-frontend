// Route names and parameters for the whole app.
//
// How routing is organised:
//   LegalDocument and licence screens are available across all flows, including
//   the Startup waiting/error screen. Private flows are selected by rootFlow.ts.
//   RootNavigator (native stack) — every screen is registered here. Which
//   screens exist depends on the auth state (see RootNavigator.tsx):
//     Signed out:
//     └─ Welcome, SignIn, CreateAccount, ForgotPassword
//     Signed in, opened from a password reset link:
//     └─ ResetPassword (nothing else until a new password is set)
//     Signed in, profile not set up yet (no display name):
//     └─ ProfileSetup
//     Signed in:
//     ├─ MainTabs — the five tab roots: Home, Games, Club, Discover, Profile
//     ├─ Detail screens pushed over the tabs: GameDetails, Analysis, Opponent, …
//     ├─ Settings and its pages: AccountSettings, AppearanceSettings, Help, …
//     └─ Scan flow: Camera → ScanProcessing → ScanResult → MoveReview → ConfirmGame
//
// To add a screen:
//   1. Add its name and params to `RootStackParamList` (or `MainTabParamList`).
//   2. Register it in RootNavigator.tsx (or MainTabs.tsx).
//   3. Give it a URL in linking.ts.
// Screens navigate by route name only; never hard-code paths in screens.

import type {LegalDocumentId} from '@/features/legal/legalDocuments';
import type { NavigatorScreenParams } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

export type MainTabParamList = {
  Home: undefined;
  Games: undefined;
  Club: undefined;
  Discover: undefined;
  Profile: undefined;
};

export type ManagementTabParamList = {
  ManagementHome: undefined;
  ManagementFixtures: NavigatorScreenParams<Pick<RootStackParamList, 'ClubFixtures' | 'Fixture' | 'Teams' | 'TeamDetails' | 'FixtureEdit' | 'FixtureInvitations' | 'FixtureLineup'>> | undefined;
  ManagementMembers: NavigatorScreenParams<Pick<RootStackParamList, 'Members' | 'ClubMemberships'>> | undefined;
  ManagementEvents: NavigatorScreenParams<Pick<RootStackParamList, 'ClubEvents' | 'Tournament' | 'TournamentResults' | 'ClubEventEdit' | 'ClubEventSeries'>> | undefined;
  ManagementMore: NavigatorScreenParams<Pick<RootStackParamList, 'ClubManagementTools' | 'ClubGames' | 'SharedGame' | 'ClubRecords' | 'ClubRecord' | 'Members' | 'ClubReports' | 'Fixture' | 'Tournament'>> | undefined;
};

export type RootStackParamList = {
  BehaviourRules: undefined;
  BehaviourRulesInfo: undefined;
  OperatorReports: undefined;
  BlockedAccounts: undefined;
  Startup: undefined;
  Welcome: undefined;
  SignIn: undefined;
  CreateAccount: undefined;
  ForgotPassword: undefined;
  ResetPassword: undefined;
  ProfileSetup: undefined;
  MainTabs: NavigatorScreenParams<MainTabParamList>;
  ClubWorkspace: NavigatorScreenParams<ManagementTabParamList> | undefined;
  ClubManagementTools: { create?: boolean } | undefined;

  GameDetails: { gameId: string;offerSharing?:boolean };
  /** Create a game by hand, or edit one when `gameId` is given. */
  GameEditor: { gameId?: string;ecfResultId?:string;attachMode?:'board'|'pgn' } | undefined;
  EcfResult: {resultId:string};
  Upcoming: undefined;
  PersonalEvents: undefined;
  PersonalEventEdit: {eventId?:string}|undefined;
  Captain: undefined;
  Teams: {clubId:string};
  TeamDetails: {clubId:string;teamId:string};
  FixtureEdit: {clubId:string;fixtureId?:string;teamId?:string};
  FixtureInvitations: {fixtureId:string;replacementBoard?:number;audience?:'team'|'everyone'|'players'};
  FixtureLineup: {fixtureId:string;panel?:'lineup'|'confirmations';board?:number};
  ClubEventEdit: {clubId:string;eventId?:string};
  ClubEventSeries: {seriesId:string};
  /** Enter or correct the moves of an existing game. */
  MoveEntry: { gameId: string; mode?: 'board' | 'type' };
  Analysis: { gameId: string };
  Opponent: { playerId: string };
  Members: { clubId: string; panel?: 'members' | 'requests' };
  ClubJoin: { clubId: string };
  ClubEvents: { clubId: string; create?: boolean };
  ClubGames: { clubId: string };
  ClubMemberships: { clubId: string; window?: 'three-months'|'urgent' };
  SharedGame:{shareId:string;clubId?:string};
  ClubRecords:{clubId:string};
  ClubReports:{clubId:string};
  ClubRecord:{clubId:string;recordId?:string;shareId?:string};
  Fixture: { fixtureId: string; pending?: boolean; manage?:boolean; respond?:boolean };
  ClubFixtures: { clubId: string; filter?: 'upcoming' | 'pending' };
  Tournament: { tournamentId: string };
  TournamentResults: { tournamentId: string };
  Openings: undefined;
  Settings: undefined;
  AccountSettings: undefined;
  ChessIdentitySettings: undefined;
  AppearanceSettings: undefined;
  Notifications: undefined;
  NotificationSettings: undefined;
  PrivacySettings: undefined;
  ExportData: undefined;
  Help: undefined;
  LegalDocument: {documentId: LegalDocumentId; anchor?: string};
  OpenSourceLicences: undefined;
  LicenceLibraries: undefined;
  LicenceDetail: {componentId: string};

  /** `gameId`: scan the scoresheet for an existing game that has no moves. */
  Camera: { gameId?: string } | undefined;
  ScanProcessing: { pageCount: number };
  ScanResult: undefined;
  MoveReview: undefined;
  ScanProblem: undefined;
  ConfirmGame: undefined;
};

export type RootScreenProps<Name extends keyof RootStackParamList> = NativeStackScreenProps<RootStackParamList, Name>;

// Makes `useNavigation()` aware of every route without passing generics.
declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace ReactNavigation {
    // eslint-disable-next-line @typescript-eslint/no-empty-object-type
    interface RootParamList extends RootStackParamList {}
  }
}
