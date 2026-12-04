import { useRef, useState } from 'react';
import { View } from 'react-native';
import { Screen } from '@/components/layout/Screen';
import { useEcf } from '@/features/ecf/useEcf';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { ECF_TIME_CONTROLS } from '@/features/ecf/timeControls';
import type { EcfTimeControl } from '@/features/ecf/ecfTypes';
import { layout } from '@/styles';
import { RecentFormSection } from '@/screens/home/components/RecentFormSection';

import { ProfileHeader } from './components/ProfileHeader';
import { RatingSection } from './components/RatingSection';
import { RecordSection } from './components/RecordSection';

export function ProfileScreen() {
  const { reload } = useEcf();
  const [refreshing, setRefreshing] = useState(false);
  const [domain, setDomain] = useState<EcfTimeControl>('standard');
  const refreshPending = useRef(false);
  const refresh = async () => {
    if (refreshPending.current) return;
    refreshPending.current = true;
    setRefreshing(true);
    try { await reload(true); } finally {
      refreshPending.current = false;
      setRefreshing(false);
    }
  };
  return (
    <Screen bottomSpacing={96} onRefresh={refresh} refreshing={refreshing}>
      <ProfileHeader />
      <View style={{ paddingHorizontal: layout.screenGutter, marginTop: 22 }}>
        <SegmentedControl options={ECF_TIME_CONTROLS} value={domain} onChange={setDomain} fill emphasis="accent" />
      </View>
      <RatingSection domain={domain} />
      <RecordSection domain={domain} />
      <RecentFormSection domain={domain} />
    </Screen>
  );
}
