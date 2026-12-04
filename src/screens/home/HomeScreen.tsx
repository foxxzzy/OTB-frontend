import {ErrorState} from '@/components/ui/RequestFeedback';
import { Screen } from '@/components/layout/Screen';
import { listMyGames } from '@/features/games/gameRepository';
import { getOpeningRecords } from '@/features/games/gameStats';
import { useFocusedData } from '@/hooks/useFocusedData';

import { HomeHeader } from './components/HomeHeader';
import { RecentFormSection } from './components/RecentFormSection';
import { ScanGameButton } from './components/ScanGameButton';
import { SelectedFixtures } from './components/SelectedFixtures';
import { OpeningStatisticsLink } from './components/OpeningStatisticsLink';
import { CaptainResponsibilities } from './components/CaptainResponsibilities';
import { RecentRatedGames } from './components/RecentRatedGames';

export function HomeScreen() {
  const { state, reload } = useFocusedData(listMyGames, 'We couldn’t load your games.');
  const games=state.status==='ready'?state.data:[];
  const openings=getOpeningRecords(games);

  return (
    <Screen>
      <HomeHeader />
      <ScanGameButton showScan={false} style={{ marginTop: 22 }} />
      <RecentFormSection home />
      <SelectedFixtures />
      <RecentRatedGames games={games} />
      <CaptainResponsibilities />
      {state.status === 'error' && <ErrorState state={state} onRetry={reload}/>}
      {openings.length>0 && <OpeningStatisticsLink records={openings} />}
    </Screen>
  );
}
