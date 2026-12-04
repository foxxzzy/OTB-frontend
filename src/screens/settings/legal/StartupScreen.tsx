import {useNavigation} from '@react-navigation/native';
import {View} from 'react-native';
import {Screen} from '@/components/layout/Screen';
import {Button} from '@/components/ui/Button';
import {Text} from '@/components/ui/Text';
import {LoadingState} from '@/components/ui/LoadingState';
import {ErrorState} from '@/components/ui/RequestFeedback';
import {LegalLinks} from '@/features/legal/LegalLinks';
import {useAuth} from '@/features/auth/useAuth';
import {useProfile} from '@/features/profile/useProfile';
import {layout} from '@/styles';

/** Public information stays readable while private routes wait for session/profile checks. */
export function StartupScreen() {
  const navigation=useNavigation();
  const {state,retryInitialise,signOut}=useAuth();
  const {state:profileState,reload}=useProfile();
  return <Screen>
    <View style={{paddingHorizontal:layout.screenGutter,gap:10}}>
      <Text variant="pageTitle" accessibilityRole="header">Opening OTB</Text>
      <LegalLinks/>
      <Button label="Contact support" variant="link" onPress={()=>navigation.navigate('LegalDocument',{documentId:'support'})}/>
    </View>
    {state.status==='initialising'&&state.error
      ? <ErrorState state={{status:'error',error:state.error,message:state.error.message}} onRetry={()=>retryInitialise?.()}/>
      : state.status==='signedIn'&&profileState.status==='error'
        ? <><ErrorState state={profileState} onRetry={()=>void reload()}/><Button label="Sign out" variant="ghost" onPress={()=>void signOut()}/></>
        : <LoadingState variant="dashboard" label="Loading your app"/>}
  </Screen>;
}
