import { StockfishClient, toEvaluation } from './stockfishClient';
import type { EngineEvaluation } from './stockfishTypes';
import type { EngineCommand } from './webview/engineBridge';

const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const AFTER_E4 = 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1';

function setup() {
  const sent: EngineCommand[] = [];
  const statuses: string[] = [];
  const client = new StockfishClient((command) => sent.push(command), (status) => statuses.push(status));
  return { client, sent, statuses };
}

function readyClient() {
  const context = setup();
  context.client.receive({ type: 'loaded' });
  context.client.receive({ type: 'ready' });
  context.sent.length = 0;
  return context;
}

describe('StockfishClient', () => {
  it('configures the engine once it has loaded', () => {
    const { client, sent, statuses } = setup();
    client.receive({ type: 'loaded' });
    expect(sent).toEqual([{ type: 'init', hashMb: 16, threads: 1 }]);
    client.receive({ type: 'ready' });
    expect(statuses).toEqual(['ready']);
  });

  it('queues a request made during start-up and sends only the latest', () => {
    const { client, sent } = setup();
    client.analysePosition(START, () => {});
    client.analysePosition(AFTER_E4, () => {});
    expect(sent).toEqual([]);
    client.receive({ type: 'loaded' });
    client.receive({ type: 'ready' });
    expect(sent.filter((command) => command.type === 'analyse')).toEqual([
      expect.objectContaining({ type: 'analyse', fen: AFTER_E4 }),
    ]);
  });

  it('delivers updates in SAN from White’s point of view, then a final result', () => {
    const { client, sent } = readyClient();
    const updates: EngineEvaluation[] = [];
    client.analysePosition(AFTER_E4, (update) => updates.push(update));
    const id = (sent[0] as Extract<EngineCommand, { type: 'analyse' }>).id;

    client.receive({ type: 'info', id, depth: 12, scoreCp: -35, mate: null, pv: ['c7c5', 'g1f3', 'd7d6'] });
    client.receive({ type: 'bestmove', id, bestMove: 'c7c5' });

    expect(updates[0]).toMatchObject({ depth: 12, scoreCp: 35, bestMove: 'c5', principalVariation: ['c5', 'Nf3', 'd6'], isFinal: false });
    expect(updates[1]).toMatchObject({ depth: 12, scoreCp: 35, isFinal: true });
  });

  it('ignores results for a superseded position', () => {
    const { client, sent } = readyClient();
    const first: EngineEvaluation[] = [];
    const second: EngineEvaluation[] = [];
    client.analysePosition(START, (update) => first.push(update));
    client.analysePosition(AFTER_E4, (update) => second.push(update));
    const [oldRequest, newRequest] = sent.filter((command) => command.type === 'analyse') as Extract<EngineCommand, { type: 'analyse' }>[];

    client.receive({ type: 'info', id: oldRequest.id, depth: 10, scoreCp: 20, mate: null, pv: ['e2e4'] });
    client.receive({ type: 'bestmove', id: oldRequest.id, bestMove: 'e2e4' });
    client.receive({ type: 'info', id: newRequest.id, depth: 8, scoreCp: 0, mate: null, pv: ['e7e5'] });

    expect(first).toEqual([]);
    expect(second).toHaveLength(1);
    expect(second[0].fen).toBe(AFTER_E4);
  });

  it('stops the engine and delivers nothing after cancelling', () => {
    const { client, sent } = readyClient();
    const updates: EngineEvaluation[] = [];
    const cancel = client.analysePosition(START, (update) => updates.push(update));
    const id = (sent[0] as Extract<EngineCommand, { type: 'analyse' }>).id;
    cancel();
    client.receive({ type: 'info', id, depth: 5, scoreCp: 10, mate: null, pv: ['e2e4'] });
    expect(sent).toContainEqual({ type: 'stop' });
    expect(updates).toEqual([]);
  });

  it('answers checkmate without the engine', () => {
    const { client, sent } = readyClient();
    const updates: EngineEvaluation[] = [];
    // Fool's mate: White is mated.
    client.analysePosition('rnb1kbnr/pppp1ppp/8/4p3/6Pq/5P2/PPPPP2P/RNBQKBNR w KQkq - 1 3', (update) => updates.push(update));
    expect(sent).toEqual([]);
    expect(updates).toEqual([expect.objectContaining({ mate: 0, bestMove: null, isFinal: true })]);
  });

  it('reports a failed engine and stays silent after dispose', () => {
    const { client, sent, statuses } = setup();
    client.receive({ type: 'error', message: 'no wasm' });
    expect(statuses).toEqual(['failed']);
    client.dispose();
    client.receive({ type: 'loaded' });
    expect(sent).toEqual([]);
  });
});

describe('toEvaluation', () => {
  it('flips mate scores when Black is to move', () => {
    expect(toEvaluation(AFTER_E4, 20, null, 3, [], true)).toMatchObject({ mate: -3, scoreCp: null });
  });
});
