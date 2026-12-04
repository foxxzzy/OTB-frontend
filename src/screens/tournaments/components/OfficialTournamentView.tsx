import { useState } from 'react';
import { View } from 'react-native';
import { WebView } from 'react-native-webview';
import { EmptyState } from '@/components/ui/EmptyState';
import { LoadingState } from '@/components/ui/LoadingState';
import { isChessResultsUrl } from '@/features/tournaments/chessResults';

/** Display the publisher's supported embed; no scraping, bridge or app tokens. */
export function OfficialTournamentView({ url }: { url: string }) {
  const [failed, setFailed] = useState(false);
  const [uri, setUri] = useState(url);
  if (!isChessResultsUrl(url)) return <EmptyState title="Invalid tournament link" message="Use an official HTTPS Chess-Results link." />;
  if (failed) return <EmptyState title="Couldn’t load Chess-Results" message="Try again, or open the tournament in your browser below."
    action={{ label: 'Retry', onPress: () => { setUri(url); setFailed(false); } }} />;
  return <View style={{ flex: 1 }}>
    <WebView source={{ uri }} style={{ flex: 1 }} startInLoadingState renderLoading={() => <LoadingState variant="detail" />}
      // Handle navigation ourselves so unsupported schemes never open other apps.
      originWhitelist={['*']} onShouldStartLoadWithRequest={request => isChessResultsUrl(request.url)}
      mixedContentMode="never" allowFileAccess={false} sharedCookiesEnabled={false} thirdPartyCookiesEnabled={false}
      onOpenWindow={event => { if (isChessResultsUrl(event.nativeEvent.targetUrl)) setUri(event.nativeEvent.targetUrl); }}
      onError={() => setFailed(true)} onHttpError={() => setFailed(true)} allowsBackForwardNavigationGestures />
  </View>;
}
