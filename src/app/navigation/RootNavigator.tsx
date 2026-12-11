import {BehaviourRulesScreen,BehaviourRulesInfoScreen} from '@/screens/onboarding/BehaviourRulesScreen';
import {OperatorReportsScreen} from '@/screens/settings/safety/OperatorReportsScreen';
import {BlockedAccountsScreen} from '@/screens/settings/safety/BlockedAccountsScreen';
import {ClubReportsScreen} from '@/screens/club/ClubReportsScreen';
import {needsProfileCompletion} from '@/features/profile/onboarding';
import {NotificationsScreen} from '@/screens/notifications/NotificationsScreen';
import {PersonalEventsScreen} from '@/screens/tournaments/PersonalEventsScreen';
import {PersonalEventEditScreen} from '@/screens/tournaments/PersonalEventEditScreen';
// Registers every screen in the app. See routes.ts for the overall structure
// and the steps for adding a new screen.
//
// The auth state decides which screens exist. Screens never navigate after
// signing in or out: when the session changes, this component renders the
// other set of screens and React Navigation moves to its first screen. This
// keeps every entry point (sign in, sign up, sign out, session expiry)
// behaving the same without scattered `navigation.reset` calls.

import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useEffect } from 'react';

import {StartupScreen} from '@/screens/settings/legal/StartupScreen';
import { useToast } from '@/components/ui/toast/ToastProvider';
import { useAuth } from '@/features/auth/useAuth';
import { useProfile } from '@/features/profile/useProfile';

import { AnalysisScreen } from '@/screens/analysis/AnalysisScreen';
import { FixtureScreen } from '@/screens/club/FixtureScreen';
import {FixtureEditScreen} from '@/screens/club/FixtureEditScreen';
import {FixtureInvitationsScreen} from '@/screens/club/FixtureInvitationsScreen';
import {FixtureLineupScreen} from '@/screens/club/FixtureLineupScreen';
import {TeamsScreen} from '@/screens/club/TeamsScreen';
import {TeamDetailsScreen} from '@/screens/club/TeamDetailsScreen';
import {CaptainScreen} from '@/screens/club/CaptainScreen';
import {ClubEventSeriesScreen} from '@/screens/club/ClubEventSeriesScreen';
import {ClubEventEditScreen} from '@/screens/club/ClubEventEditScreen';
import { ClubFixturesScreen } from '@/screens/club/ClubFixturesScreen';
import { MembersScreen } from '@/screens/club/MembersScreen';
import { ClubScreen, ClubManagementToolsScreen } from '@/screens/club/ClubScreen';
import { ManagementTabs } from './ManagementTabs';
import { useWorkspace } from '@/features/club/WorkspaceProvider';
import type { AppMode } from '@/features/club/workspaceState';
import { ClubEventsScreen } from '@/screens/club/ClubEventsScreen';
import { ClubGamesScreen } from '@/screens/club/ClubGamesScreen';
import { ClubMembershipsScreen } from '@/screens/club/ClubMembershipsScreen';
import {SharedGameScreen} from '@/screens/club/SharedGameScreen';
import {ClubRecordsScreen,ClubRecordScreen} from '@/screens/club/ClubRecordsScreen';
import { GameDetailsScreen } from '@/screens/game-details/GameDetailsScreen';
import { GameEditorScreen } from '@/screens/game-editor/GameEditorScreen';
import {EcfResultScreen} from '@/screens/games/EcfResultScreen';
import { UpcomingScreen } from '@/screens/home/UpcomingScreen';
import { MoveEntryScreen } from '@/screens/move-entry/MoveEntryScreen';
import { CreateAccountScreen } from '@/screens/onboarding/CreateAccountScreen';
import { ForgotPasswordScreen } from '@/screens/onboarding/ForgotPasswordScreen';
import { ProfileSetupScreen } from '@/screens/onboarding/ProfileSetupScreen';
import { ResetPasswordScreen } from '@/screens/onboarding/ResetPasswordScreen';
import { SignInScreen } from '@/screens/onboarding/SignInScreen';
import { WelcomeScreen } from '@/screens/onboarding/WelcomeScreen';
import { OpeningsScreen } from '@/screens/openings/OpeningsScreen';
import { OpponentScreen } from '@/screens/opponents/OpponentScreen';
import { CameraScreen } from '@/screens/scan/CameraScreen';
import { ConfirmGameScreen } from '@/screens/scan/ConfirmGameScreen';
import { MoveReviewScreen } from '@/screens/scan/MoveReviewScreen';
import { ScanProblemScreen } from '@/screens/scan/ScanProblemScreen';
import { ScanProcessingScreen } from '@/screens/scan/ScanProcessingScreen';
import { ScanResultScreen } from '@/screens/scan/ScanResultScreen';
import { AccountSettingsScreen } from '@/screens/settings/account/AccountSettingsScreen';
import { AppearanceSettingsScreen } from '@/screens/settings/appearance/AppearanceSettingsScreen';
import { ChessIdentitySettingsScreen } from '@/screens/settings/chess-identity/ChessIdentitySettingsScreen';
import { ExportDataScreen } from '@/screens/settings/export/ExportDataScreen';
import {OpenSourceLicencesScreen, LicenceLibrariesScreen, LicenceDetailScreen} from '@/screens/settings/licences/LicenceScreens';
import {LegalDocumentScreen} from '@/screens/settings/legal/LegalDocumentScreen';
import { HelpScreen } from '@/screens/settings/help/HelpScreen';
import { NotificationSettingsScreen } from '@/screens/settings/notifications/NotificationSettingsScreen';
import { PrivacySettingsScreen } from '@/screens/settings/privacy/PrivacySettingsScreen';
import { SettingsScreen } from '@/screens/settings/SettingsScreen';
import { TournamentScreen } from '@/screens/tournaments/TournamentScreen';
import { TournamentResultsScreen } from '@/screens/tournaments/TournamentResultsScreen';

import { MainTabs } from './MainTabs';
import {requestScreenLayout} from '@/components/ui/RequestFeedback';
import type { RootStackParamList } from './routes';
import {rootFlow} from './rootFlow';

const Stack = createNativeStackNavigator<RootStackParamList>();


export function RootNavigator() {
  const { state, isRecoveringPassword } = useAuth();
  const { state: profileState } = useProfile();
  const { mode } = useWorkspace();
  useAuthLinkNotices();

  // Private screens still wait for the same session/profile checks. Public,
  // bundled legal information does not need a successful network request.
  const flow = rootFlow({authStatus:state.status,recoveringPassword:isRecoveringPassword,
    profileStatus:profileState.status,safetyReady:profileState.status==='ready'&&profileState.profile.safety?.rulesAccepted===true&&profileState.profile.safety?.suspended===false,profileComplete:profileState.status==='ready'&&!needsProfileCompletion(profileState.profile)});

  return (
    <Stack.Navigator key={state.status==='signedIn'?state.user.id:'signedOut'} screenLayout={requestScreenLayout} screenOptions={{ headerShown: false }}>
      {flow === 'startup' && <Stack.Screen name="Startup" component={StartupScreen}/>}
      {flow === 'signedOut' && renderSignedOutScreens()}
      {flow === 'passwordRecovery' && <Stack.Screen name="ResetPassword" component={ResetPasswordScreen} />}
      {flow === 'safety' && <Stack.Group><Stack.Screen name="BehaviourRules" component={BehaviourRulesScreen}/><Stack.Screen name="Help" component={HelpScreen}/><Stack.Screen name="AccountSettings" component={AccountSettingsScreen}/><Stack.Screen name="ExportData" component={ExportDataScreen}/></Stack.Group>}
      {flow === 'profileSetup' && <Stack.Group><Stack.Screen name="ProfileSetup" component={ProfileSetupScreen} /><Stack.Screen name="Help" component={HelpScreen}/><Stack.Screen name="PrivacySettings" component={PrivacySettingsScreen}/><Stack.Screen name="AccountSettings" component={AccountSettingsScreen}/></Stack.Group>}
      {flow === 'app' && renderSignedInScreens(mode)}
      {/* Notices are local and available without an account or completed profile. */}
      <Stack.Group>
        <Stack.Screen name="BehaviourRulesInfo" component={BehaviourRulesInfoScreen}/>
        <Stack.Screen name="LegalDocument" component={LegalDocumentScreen} />
        <Stack.Screen name="OpenSourceLicences" component={OpenSourceLicencesScreen} />
        <Stack.Screen name="LicenceLibraries" component={LicenceLibrariesScreen} />
        <Stack.Screen name="LicenceDetail" component={LicenceDetailScreen} />
      </Stack.Group>
    </Stack.Navigator>
  );
}

/** Shows the outcome of an auth email link (confirmed, expired…) once. */
function useAuthLinkNotices() {
  const { linkNotice, clearLinkNotice } = useAuth();
  const showToast = useToast();
  useEffect(() => {
    if (!linkNotice) return;
    showToast(linkNotice.message);
    clearLinkNotice();
  }, [linkNotice, clearLinkNotice, showToast]);
}

// Plain render functions, not components: a navigator only accepts Screen,
// Group or Fragment elements as its direct children.
function renderSignedOutScreens() {
  return (
    // `pop` makes signing out look like leaving the app, not entering a new screen.
    <Stack.Group screenOptions={{ animationTypeForReplace: 'pop' }}>
      <Stack.Screen name="Welcome" component={WelcomeScreen} />
      <Stack.Screen name="SignIn" component={SignInScreen} />
      <Stack.Screen name="CreateAccount" component={CreateAccountScreen} />
      <Stack.Screen name="ForgotPassword" component={ForgotPasswordScreen} />
    </Stack.Group>
  );
}

// The selected workspace determines the signed-in landing screen.
function renderSignedInScreens(mode: AppMode) {
  return (
    <Stack.Group navigationKey={mode}>
      {mode === 'user' ? <Stack.Screen name="MainTabs" component={MainTabs} /> : <Stack.Screen name="ClubWorkspace" component={ManagementTabs} />}
      {mode === 'club' && <Stack.Screen name="ClubManagementTools" component={ClubManagementToolsScreen}/>}

      <Stack.Group>
        {mode === 'user' && <>
        <Stack.Screen name="GameDetails" component={GameDetailsScreen} />
        <Stack.Screen name="GameEditor" component={GameEditorScreen} />
        <Stack.Screen name="EcfResult" component={EcfResultScreen}/>
          <Stack.Screen name="PersonalEvents" component={PersonalEventsScreen}/>
          <Stack.Screen name="PersonalEventEdit" component={PersonalEventEditScreen}/>
          <Stack.Screen name="Upcoming" component={UpcomingScreen}/>
        <Stack.Screen name="Captain" component={CaptainScreen}/>
        <Stack.Screen name="MoveEntry" component={MoveEntryScreen} />
        <Stack.Screen name="Analysis" component={AnalysisScreen} />
        <Stack.Screen name="Opponent" component={OpponentScreen} />
        </>}
        <Stack.Screen name="Members" component={MembersScreen} />
        <Stack.Screen name="ClubJoin" component={ClubScreen} />
        <Stack.Screen name="ClubEvents" component={ClubEventsScreen} />
        <Stack.Screen name="ClubGames" component={ClubGamesScreen} />
        <Stack.Screen name="ClubMemberships" component={ClubMembershipsScreen} />
        <Stack.Screen name="SharedGame" component={SharedGameScreen} />
      <Stack.Screen name="ClubReports" component={ClubReportsScreen}/>
      <Stack.Screen name="ClubRecords" component={ClubRecordsScreen}/>
      <Stack.Screen name="ClubRecord" component={ClubRecordScreen}/>
        <Stack.Screen name="Fixture" component={FixtureScreen} />
        <Stack.Screen name="FixtureEdit" component={FixtureEditScreen}/>
        <Stack.Screen name="FixtureInvitations" component={FixtureInvitationsScreen}/>
        <Stack.Screen name="FixtureLineup" component={FixtureLineupScreen}/>
        {mode==='club' && <>
          <Stack.Screen name="Teams" component={TeamsScreen}/>
          <Stack.Screen name="TeamDetails" component={TeamDetailsScreen}/>
          <Stack.Screen name="ClubEventSeries" component={ClubEventSeriesScreen}/>
          <Stack.Screen name="ClubEventEdit" component={ClubEventEditScreen}/>
        </>}
        <Stack.Screen name="ClubFixtures" component={ClubFixturesScreen} />
        <Stack.Screen name="Tournament" component={TournamentScreen} />
        <Stack.Screen name="TournamentResults" component={TournamentResultsScreen} />
        {mode === 'user' && <Stack.Screen name="Openings" component={OpeningsScreen} />}
      </Stack.Group>

      <Stack.Group>
        <Stack.Screen name="Settings" component={SettingsScreen} />
        <Stack.Screen name="OperatorReports" component={OperatorReportsScreen}/>
        <Stack.Screen name="BlockedAccounts" component={BlockedAccountsScreen}/>
        <Stack.Screen name="AccountSettings" component={AccountSettingsScreen} />
        <Stack.Screen name="ChessIdentitySettings" component={ChessIdentitySettingsScreen} />
        <Stack.Screen name="AppearanceSettings" component={AppearanceSettingsScreen} />
        <Stack.Screen name="Notifications" component={NotificationsScreen}/>
        <Stack.Screen name="NotificationSettings" component={NotificationSettingsScreen} />
        <Stack.Screen name="PrivacySettings" component={PrivacySettingsScreen} />
        <Stack.Screen name="ExportData" component={ExportDataScreen} />
        <Stack.Screen name="Help" component={HelpScreen} />
      </Stack.Group>

      {/* Scan flow: the camera slides up over everything; later steps push normally. */}
      {mode === 'user' && <Stack.Group>
        <Stack.Screen name="Camera" component={CameraScreen} options={{ presentation: 'fullScreenModal' }} />
        <Stack.Screen name="ScanProcessing" component={ScanProcessingScreen} options={{ gestureEnabled: false }} />
        <Stack.Screen name="ScanResult" component={ScanResultScreen} />
        <Stack.Screen name="MoveReview" component={MoveReviewScreen} />
        <Stack.Screen name="ScanProblem" component={ScanProblemScreen} />
        <Stack.Screen name="ConfirmGame" component={ConfirmGameScreen} />
      </Stack.Group>}
    </Stack.Group>
  );
}
