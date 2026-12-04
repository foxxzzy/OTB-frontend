import {isChessResultsUrl} from '@/features/tournaments/chessResults';
import {EmptyState} from '@/components/ui/EmptyState';

/** Chess-Results documents iframe embedding for its published tournament lists. */
export function OfficialTournamentView({ url }: { url: string }) {
  if (!isChessResultsUrl(url)) return <EmptyState title="Invalid tournament link" message="Use an official HTTPS Chess-Results link." />;
  return <iframe src={url} title="Chess-Results tournament: players, standings, pairings and results"
    style={{ flex: 1, width: '100%', minHeight: 0, border: 0, backgroundColor: 'white' }}
    sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox" />;
}
