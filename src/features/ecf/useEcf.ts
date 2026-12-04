import { useFocusEffect } from '@react-navigation/native';
import { useCallback } from 'react';

import { useProfile } from '@/features/profile/useProfile';
import {useRequestIssue} from '@/lib/async/RequestScope';

export function useEcf() {
  const { ecfState, reloadEcf } = useProfile();
  useFocusEffect(useCallback(() => { void reloadEcf(); }, [reloadEcf]));
  const retry=useCallback((force=false)=>reloadEcf(force,true),[reloadEcf]);
  useRequestIssue(ecfState,retry);
  return { state: ecfState, reload:retry };
}
