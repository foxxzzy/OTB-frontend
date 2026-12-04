import { useCallback } from 'react';

import { getMyRecordAgainst, listMyGamesAgainst } from '@/features/games/gameRepository';
import { getPlayer } from '@/features/players/playerRepository';
import { useFocusedData } from '@/hooks/useFocusedData';

/** Everything the opponent page shows, loaded together. */
export function useOpponentData(playerId: string) {
  const load = useCallback(async (signal?:AbortSignal) => {
    const [player, record, games] = await Promise.all([
      getPlayer(playerId,signal),
      getMyRecordAgainst(playerId,signal),
      listMyGamesAgainst(playerId,signal),
    ]);
    return { player, record, games };
  }, [playerId]);

  return useFocusedData(load, 'We couldn’t load this player.');
}
