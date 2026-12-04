import { useNavigation } from '@react-navigation/native';
import { useCallback } from 'react';

import type { ClubMember } from '@/features/club/clubTypes';
import { useLoadedProfile } from '@/features/profile/useProfile';

/** Opens a member's player page, or the user's own profile for their own row. */
export function useOpenMember() {
  const navigation = useNavigation();
  const playerId = useLoadedProfile()?.playerId;
  return useCallback(
    (member: ClubMember) => {
      if (member.playerId === playerId || member.playerId === 'me') navigation.navigate('MainTabs', { screen: 'Profile' });
      else navigation.navigate('Opponent', { playerId: member.playerId });
    },
    [navigation, playerId],
  );
}
