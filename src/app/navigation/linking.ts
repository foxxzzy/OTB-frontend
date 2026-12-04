import {receiveShareLink} from '@/features/sharing/shareLinks';
import type { LinkingOptions } from '@react-navigation/native';
import * as Linking from 'expo-linking';

import { RESET_PASSWORD_PATH } from '@/features/auth/authLinks';

import type { RootStackParamList } from './routes';

// URL for every route. Used by the web build today and by deep links later.
export const linking: LinkingOptions<RootStackParamList> = {
  // createURL('/') covers Expo Go / dev builds (exp://…/--/) and the web origin.
  prefixes: [Linking.createURL('/'), 'otb://'],
  async getInitialURL(){const url=await Linking.getInitialURL();return url&&receiveShareLink(url)?null:url;},
  subscribe(listener){const subscription=Linking.addEventListener('url',({url})=>{if(!receiveShareLink(url))listener(url);});return()=>subscription.remove();},
  config: {
    screens: {
      Welcome: 'welcome',
      SignIn: 'sign-in',
      CreateAccount: 'create-account',
      ForgotPassword: 'forgot-password',
      ResetPassword: RESET_PASSWORD_PATH,
      ProfileSetup: 'welcome/profile',
      MainTabs: {
        screens: {
          Home: '',
          Games: 'games',
          Club: 'club',
          Discover: 'discover',
          Profile: 'profile',
        },
      },
      ClubWorkspace: {
        path:'club-workspace',
        screens:{
          ManagementHome:'home',
          ManagementFixtures:{path:'fixtures',screens:{ClubFixtures:'',Fixture:':fixtureId'}},
          ManagementMembers:{path:'members',screens:{Members:'',ClubMemberships:'ecf'}},
          ManagementEvents:{path:'events',screens:{ClubEvents:'',Tournament:':tournamentId',TournamentResults:':tournamentId/results'}},
          ManagementMore:{path:'more',screens:{ClubManagementTools:'',ClubGames:'games',SharedGame:'shares/:shareId',ClubRecords:'records',ClubRecord:'records/:recordId',Members:'members'}},
        },
      },
      ClubManagementTools:'club-management/options',
      GameDetails: 'games/:gameId',
      GameEditor: 'games/edit/:gameId?',
      EcfResult:'ecf/results/:resultId',
      Upcoming: 'upcoming',
      PersonalEvents: 'my-events',
      PersonalEventEdit: 'my-events/edit/:eventId?',
      Captain:'captain',
      Teams:'club/:clubId/teams',
      TeamDetails:'club/:clubId/teams/:teamId',
      FixtureEdit:'club/:clubId/fixture/edit/:fixtureId?',
      FixtureInvitations:'club/fixtures/:fixtureId/availability',
      FixtureLineup:'club/fixtures/:fixtureId/lineup',
      ClubEventEdit:'club/:clubId/events/edit/:eventId?',
      MoveEntry: 'games/:gameId/moves',
      Analysis: 'games/:gameId/analysis',
      Opponent: 'players/:playerId',
      Members: 'club/:clubId/members',
      ClubJoin: 'club/join/:clubId',
      ClubEvents: 'club/:clubId/events',
      ClubGames: 'club/:clubId/games',
      ClubMemberships: 'club/:clubId/ecf-memberships',
      SharedGame: 'shares/:shareId',
      ClubRecords:'club/:clubId/records',
      ClubRecord:'club/:clubId/records/:recordId',
      Fixture: 'club/fixtures/:fixtureId',
      ClubFixtures: 'club/:clubId/fixtures',
      Tournament: 'tournaments/:tournamentId',
      TournamentResults: 'tournaments/:tournamentId/results',
      Openings: 'profile/openings',
      Settings: 'settings',
      AccountSettings: 'settings/account',
      ChessIdentitySettings: 'settings/chess-identity',
      AppearanceSettings: 'settings/appearance',
      Notifications:'notifications',
      NotificationSettings: 'settings/notifications',
      PrivacySettings: 'settings/privacy',
      ExportData: 'settings/export',
      Help: 'settings/help',
      LegalDocument: 'legal/:documentId',
      OpenSourceLicences: 'licences',
      LicenceLibraries: 'licences/software',
      LicenceDetail: 'licences/software/:componentId',
      Camera: 'scan',
      ScanProcessing: 'scan/reading',
      ScanResult: 'scan/result',
      MoveReview: 'scan/review',
      ScanProblem: 'scan/problem',
      ConfirmGame: 'scan/confirm',
    },
  },
};
