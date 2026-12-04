import {ShareNavigationBridge} from '@/features/sharing/ShareNavigationBridge';
import { DarkTheme, DefaultTheme, NavigationContainer, useNavigationContainerRef, type Theme as NavigationTheme } from '@react-navigation/native';
import { StatusBar } from 'expo-status-bar';
import { useMemo,useState } from 'react';
import {NotificationNavigationBridge} from '@/features/notifications/NotificationNavigationBridge';
import type {RootStackParamList} from './routes';

import { useTheme } from '@/styles';

import { linking } from './linking';
import { RootNavigator } from './RootNavigator';

// Bridges our design tokens into React Navigation's theme so screen
// transitions and containers use the app background.
export function AppNavigationContainer() {
  const theme = useTheme();
  const navigation=useNavigationContainerRef<RootStackParamList>();
  const [ready,setReady]=useState(false);const [epoch,setEpoch]=useState(0);

  const navigationTheme = useMemo<NavigationTheme>(() => {
    const base = theme.scheme === 'dark' ? DarkTheme : DefaultTheme;
    return {
      ...base,
      colors: {
        ...base.colors,
        primary: theme.colors.accent,
        background: theme.colors.background,
        card: theme.colors.background,
        text: theme.colors.ink,
        border: theme.colors.hairline,
      },
    };
  }, [theme]);

  return (
    <NavigationContainer ref={navigation} onReady={()=>{setReady(true);setEpoch(v=>v+1);}} onStateChange={()=>setEpoch(v=>v+1)} theme={navigationTheme} linking={linking} documentTitle={{ formatter: () => 'OTB' }}>
      <StatusBar style={theme.scheme === 'dark' ? 'light' : 'dark'} />
      <RootNavigator />
      <ShareNavigationBridge navigation={navigation} ready={ready} epoch={epoch}/>
      <NotificationNavigationBridge navigation={navigation} ready={ready} epoch={epoch}/>
    </NavigationContainer>
  );
}
