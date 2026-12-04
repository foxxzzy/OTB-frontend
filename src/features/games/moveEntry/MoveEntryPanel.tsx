import * as Clipboard from 'expo-clipboard';
import { useMemo, useState, type ReactNode } from 'react';
import { View } from 'react-native';

import { DividedSection } from '@/components/layout/DividedSection';
import { Screen } from '@/components/layout/Screen';
import { SectionHeader } from '@/components/layout/SectionHeader';
import { StickyFooter } from '@/components/layout/StickyFooter';
import { Button } from '@/components/ui/Button';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { Text } from '@/components/ui/Text';
import { useToast } from '@/components/ui/toast/ToastProvider';
import { getMoveInput, isInCheck, isPromotion, playFrom, type PromotionPiece } from '@/features/analysis/analysisLine';
import { ChessBoard, type BoardSquare } from '@/features/chessboard';
import { layout } from '@/styles';
import { pluralize } from '@/utils/pluralize';

import { MoveList } from '../components/MoveList';
import { PromotionPickerSheet } from '../components/PromotionPickerSheet';
import { formatPlyLabel } from '../gameReplay';
import type { GameResult, PieceColour } from '../gameTypes';
import { parseMovetext } from '../moveTyping';
import { checkResultAgainstMoves } from '../resultCheck';
import type { MoveEntryMode } from './MoveEntryModeSheet';
import { MoveKeypad } from './MoveKeypad';
import { useMoveDraft } from './useMoveDraft';

interface MoveEntryPanelProps {
  header: ReactNode;
  title: string;
  initialMoves?: string[];
  initialMode: MoveEntryMode;
  /** The user's colour: the board is shown from their side. */
  orientation: PieceColour;
  /** The game's recorded result, to warn if the moves contradict it. */
  result: GameResult;
  saveLabel: string;
  isSaving: boolean;
  error: string | null;
  onSave: (moves: string[]) => void;
}

/**
 * Entering a game's moves, on the board (tap a piece, then its square) or by
 * typing on the chess keypad. Every move is checked for legality as it is
 * entered, so whatever is saved always replays.
 */
export function MoveEntryPanel({
  header,
  title,
  initialMoves,
  initialMode,
  orientation,
  result,
  saveLabel,
  isSaving,
  error,
  onSave,
}: MoveEntryPanelProps) {
  const showToast = useToast();
  const draft = useMoveDraft(initialMoves);
  const [mode, setMode] = useState<MoveEntryMode>(initialMode);
  const [pendingPromotion, setPendingPromotion] = useState<{ from: BoardSquare; to: BoardSquare } | null>(null);
  const [boardSyncKey, setBoardSyncKey] = useState(0);
  const { current } = draft;

  const moveInput = useMemo(() => getMoveInput(current.fen), [current.fen]);
  const check = useMemo(() => isInCheck(current.fen), [current.fen]);
  const warning = useMemo(() => checkResultAgainstMoves(draft.moves, result), [draft.moves, result]);
  const isGameOver = Object.keys(moveInput.dests).length === 0;

  const playOnBoard = (from: BoardSquare, to: BoardSquare, promotion?: PromotionPiece) => {
    const move = moveInput.dests[from]?.includes(to) ? sanFor(current.fen, from, to, promotion) : null;
    if (move) draft.play(move);
    else setBoardSyncKey((key) => key + 1);
  };

  const handleBoardMove = (from: BoardSquare, to: BoardSquare) => {
    if (isPromotion(current.fen, from, to)) setPendingPromotion({ from, to });
    else playOnBoard(from, to);
  };

  const paste = async () => {
    let text = '';
    try {
      text = await Clipboard.getStringAsync();
    } catch {
      return showToast('Couldn’t read the clipboard');
    }
    if (!text.trim()) return showToast('The clipboard is empty');
    const parsed = parseMovetext(current.fen, text);
    draft.playMany(parsed.moves);
    if (parsed.stoppedAt) {
      showToast(
        parsed.moves.length > 0
          ? `Added ${pluralize(parsed.moves.length, 'move')}; stopped at “${parsed.stoppedAt}”, which isn’t legal there.`
          : `“${parsed.stoppedAt}” isn’t a legal move here.`,
      );
    } else {
      showToast(`Added ${pluralize(parsed.moves.length, 'move')}`);
    }
  };

  const footer = (
    <StickyFooter>
      <View style={{ flex: 1, gap: 6 }}>
        {(error || warning) && (
          <Text variant="detail" tone={error ? 'loss' : 'warning'} accessibilityRole="alert">
            {error ?? warning}
          </Text>
        )}
        <Button testID="game-save-moves" label={isSaving ? 'Saving…' : `${saveLabel} · ${pluralize(Math.ceil(draft.moves.length / 2), 'move')}`} onPress={() => onSave(draft.moves)} disabled={isSaving} />
      </View>
    </StickyFooter>
  );

  return (
    <Screen header={header} footer={footer} bottomSpacing={24}>
      <View style={{ paddingHorizontal: layout.screenGutter }}>
        <Text variant="screenTitle" accessibilityRole="header">
          {title}
        </Text>
        <SegmentedControl
          fill
          options={[
            { value: 'board', label: 'On the board' },
            { value: 'type', label: 'Type' },
          ]}
          value={mode}
          onChange={setMode}
          style={{ marginTop: 14 }}
        />
      </View>

      <View style={{ paddingHorizontal: layout.screenGutter, paddingTop: 14, alignItems: 'center' }}>
        <View style={{ width: '100%', maxWidth: mode === 'type' ? 300 : undefined }}>
          <ChessBoard
            fen={current.fen}
            lastMove={current.lastMove}
            orientation={orientation}
            check={check}
            moveInput={mode === 'board' && !isSaving ? moveInput : undefined}
            onMove={handleBoardMove}
            syncKey={boardSyncKey}
            accessibilityLabel={`Board after ${formatPlyLabel(current)}`}
          />
        </View>
        <Text variant="micro" tone="muted" style={{ marginTop: 8 }}>
          {isGameOver
            ? 'The game is over in this position.'
            : mode === 'board'
              ? `${moveInput.turn === 'white' ? 'White' : 'Black'} to move · tap a piece, then its square`
              : `${moveInput.turn === 'white' ? 'White' : 'Black'} to move`}
        </Text>
      </View>

      {mode === 'type' && !isGameOver && (
        <View style={{ paddingHorizontal: layout.screenGutter, paddingTop: 14 }}>
          <MoveKeypad fen={current.fen} onMove={draft.play} onPaste={paste} />
        </View>
      )}

      <DividedSection spacing={18} style={{ paddingTop: 14 }}>
        <SectionHeader title="Moves" aside={pluralize(Math.ceil(draft.moves.length / 2), 'move')} />
        <View style={{ marginTop: 8 }}>
          {draft.moves.length > 0 ? (
            <MoveList moves={draft.moves} currentPly={draft.moves.length} maxHeight={150} />
          ) : (
            <Text variant="detail" tone="muted">
              No moves yet.
            </Text>
          )}
        </View>
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
          <Button variant="secondary" size="small" label="Undo last move" onPress={draft.undo} disabled={draft.moves.length === 0 || isSaving} />
          <Button variant="ghost" size="small" label="Clear all" onPress={draft.clear} disabled={draft.moves.length === 0 || isSaving} />
        </View>
      </DividedSection>

      <PromotionPickerSheet
        visible={pendingPromotion !== null}
        colour={moveInput.turn}
        onPick={(piece) => {
          if (pendingPromotion) playOnBoard(pendingPromotion.from, pendingPromotion.to, piece);
          setPendingPromotion(null);
        }}
        onCancel={() => {
          setPendingPromotion(null);
          setBoardSyncKey((key) => key + 1);
        }}
      />
    </Screen>
  );
}

function sanFor(fen: string, from: BoardSquare, to: BoardSquare, promotion?: PromotionPiece): string | null {
  const next = playFrom({ ply: 0, fen, san: null }, from, to, promotion);
  return next?.san ?? null;
}
