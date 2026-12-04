import { Children, isValidElement } from 'react';
import { OfficialTournamentView } from './OfficialTournamentView';

jest.mock('react', () => ({ ...jest.requireActual('react'), useState: (initial: unknown) => [initial, jest.fn()] }));
jest.mock('react-native-webview', () => ({ WebView: 'OfficialWebView' }));

test('published results load without app credentials and navigation stays on official HTTPS hosts', () => {
  const url = 'https://s3.chess-results.com/tnr1445162.aspx?iframe=YES';
  const view = OfficialTournamentView({ url });
  type WebProps = { source: { uri: string; headers?: unknown }; onShouldStartLoadWithRequest: (request: { url: string }) => boolean };
  const web = Children.toArray(view.props.children).find(child => isValidElement(child) && child.type === 'OfficialWebView');
  expect(isValidElement(web)).toBe(true);
  if (isValidElement<WebProps>(web)) {
    expect(web.props.source).toEqual({ uri: url });
    expect(web.props.source.headers).toBeUndefined();
    expect(web.props.onShouldStartLoadWithRequest({ url: 'https://s1.chess-results.com/tnr1445162.aspx?art=2' })).toBe(true);
    expect(web.props.onShouldStartLoadWithRequest({ url: 'https://chess-results.com.evil.test/' })).toBe(false);
    expect(web.props.onShouldStartLoadWithRequest({ url: 'javascript:alert(1)' })).toBe(false);
    expect(web.props.onShouldStartLoadWithRequest({ url: 'otb://settings' })).toBe(false);
  }
});
