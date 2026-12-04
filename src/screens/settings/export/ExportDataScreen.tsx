import {ErrorState} from '@/components/ui/RequestFeedback';
import { useMemo, useState } from 'react';

import { StickyFooter } from '@/components/layout/StickyFooter';
import { Button } from '@/components/ui/Button';
import { ChoiceRow } from '@/components/ui/ChoiceRow';
import { EmptyState } from '@/components/ui/EmptyState';
import { LoadingState } from '@/components/ui/LoadingState';
import { useToast } from '@/components/ui/toast/ToastProvider';
import { selectGamesForExport, toCsv, toPgnCollection, type ExportRange } from '@/features/games/gameExport';
import { listMyGames } from '@/features/games/gameRepository';
import { useDisplayName } from '@/features/profile/useProfile';
import type { ExportFormat } from '@/features/settings/settingsTypes';
import { useFocusedData } from '@/hooks/useFocusedData';
import { shareTextFile } from '@/lib/share/shareFile';
import { todayIsoDate } from '@/utils/formatDate';
import { pluralize } from '@/utils/pluralize';

import { SettingsGroup } from '../components/SettingsGroup';
import { SettingsPage } from '../components/SettingsPage';

const FORMATS: { value: ExportFormat; label: string; description: string }[] = [
  { value: 'pgn', label: 'PGN', description: 'Moves and game details, for any chess program' },
  { value: 'csv', label: 'CSV', description: 'Results and details only, for spreadsheets' },
];

const RANGES: { value: ExportRange; label: string }[] = [
  { value: 'all', label: 'All games' },
  { value: 'lastYear', label: 'Last 12 months' },
  { value: 'thisSeason', label: 'This season (from 1 September)' },
];

// The file is built on the device from the user's games and handed to the
// share sheet (native) or downloaded (web). Nothing is sent to a server.
export function ExportDataScreen() {
  const showToast = useToast();
  const ownerName = useDisplayName();
  const { state, reload } = useFocusedData(listMyGames, 'We couldn’t load your games.');
  const [format, setFormat] = useState<ExportFormat>('pgn');
  const [range, setRange] = useState<ExportRange>('all');
  const [isExporting, setIsExporting] = useState(false);

  const today = todayIsoDate();
  const games = state.status === 'ready' ? state.data : [];
  const selections = useMemo(
    () => Object.fromEntries(RANGES.map(({ value }) => [value, selectGamesForExport(games, value, today)])) as Record<ExportRange, typeof games>,
    [games, today],
  );
  const selected = selections[range];

  const exportGames = async () => {
    if (selected.length === 0 || isExporting) return;
    setIsExporting(true);
    try {
      await shareTextFile(
        format === 'pgn'
          ? { name: `otb-games-${today}.pgn`, content: toPgnCollection(selected, ownerName), mimeType: 'application/x-chess-pgn' }
          : { name: `otb-games-${today}.csv`, content: toCsv(selected, ownerName), mimeType: 'text/csv', uti: 'public.comma-separated-values-text' },
      );
    } catch {
      showToast('Couldn’t export your games');
    } finally {
      setIsExporting(false);
    }
  };

  const footer =
    state.status === 'ready' ? (
      <StickyFooter>
        <Button
          label={isExporting ? 'Preparing…' : `Export ${pluralize(selected.length, 'game')}`}
          onPress={exportGames}
          disabled={selected.length === 0 || isExporting}
          style={{ flex: 1 }}
        />
      </StickyFooter>
    ) : undefined;

  return (
    <SettingsPage title="Export data" intro="Take a copy of your games whenever you like." footer={footer}>
      {state.status === 'loading' && <LoadingState variant="games" />}
      {state.status === 'error' && (
        <ErrorState title="Couldn’t load your games" state={state} onRetry={reload}/>
      )}
      {state.status === 'ready' && (
        <>
          <SettingsGroup title="Format">
            {FORMATS.map((option) => (
              <ChoiceRow
                key={option.value}
                label={option.label}
                description={option.description}
                selected={format === option.value}
                onPress={() => setFormat(option.value)}
              />
            ))}
          </SettingsGroup>

          <SettingsGroup title="Games">
            {RANGES.map((option) => (
              <ChoiceRow
                key={option.value}
                label={option.label}
                description={pluralize(selections[option.value].length, 'game')}
                selected={range === option.value}
                onPress={() => setRange(option.value)}
              />
            ))}
          </SettingsGroup>
        </>
      )}
    </SettingsPage>
  );
}
