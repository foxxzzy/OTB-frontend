import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';

import { Chip } from '@/components/ui/Chip';
import { Text } from '@/components/ui/Text';
import { ChessPiece, type PieceRole } from '@/features/chessboard';
import { makeStyles, useTheme } from '@/styles';

import { matchTypedMove } from '../moveTyping';

const PIECE_KEYS: { key: string; role: PieceRole; name: string }[] = [
  { key: 'K', role: 'king', name: 'King' },
  { key: 'Q', role: 'queen', name: 'Queen' },
  { key: 'R', role: 'rook', name: 'Rook' },
  { key: 'B', role: 'bishop', name: 'Bishop' },
  { key: 'N', role: 'knight', name: 'Knight' },
];
const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
const RANKS = ['1', '2', '3', '4', '5', '6', '7', '8'];
const MAX_SUGGESTIONS = 12;

interface MoveKeypadProps {
  /** Position the next move is played from. */
  fen: string;
  onMove: (san: string) => void;
  /** Reads moves from the clipboard and plays as many as are legal. */
  onPaste: () => void;
}

/**
 * Typing moves without the phone keyboard: a chess keypad (pieces, files,
 * ranks, capture, castling). The legal moves that match what has been typed
 * are offered as you go, and a move is played as soon as it is unambiguous,
 * so most moves take two or three taps.
 */
export function MoveKeypad({ fen, onMove, onPaste }: MoveKeypadProps) {
  const styles = useStyles();
  const { colors } = useTheme();
  const [input, setInput] = useState('');
  // A half-typed move belongs to the position it was typed in (e.g. after Undo).
  useEffect(() => setInput(''), [fen]);
  const turn = fen.split(' ')[1] === 'b' ? 'black' : 'white';
  const { candidates } = matchTypedMove(fen, input);
  const noMatch = input !== '' && candidates.length === 0;

  const play = (san: string) => {
    setInput('');
    onMove(san);
  };

  const type = (key: string) => {
    const next = input + key;
    const { commit } = matchTypedMove(fen, next);
    if (commit) play(commit);
    else setInput(next);
  };

  // Castling keys play straight away when castling is legal ("O-O" is also a prefix of "O-O-O").
  const castle = (san: 'O-O' | 'O-O-O') => {
    if (matchTypedMove(fen, san).candidates.includes(san)) play(san);
    else setInput(san);
  };

  return (
    <View>
      <View style={styles.inputRow}>
        <Text variant="monoLarge" style={styles.input} accessibilityLiveRegion="polite" numberOfLines={1}>
          {input || ' '}
        </Text>
        <Text variant="micro" tone={noMatch ? 'loss' : 'muted'} style={{ flexShrink: 1 }} numberOfLines={2}>
          {noMatch
            ? 'No legal move matches'
            : input
              ? 'Keep typing or tap a move'
              : `${turn === 'white' ? 'White' : 'Black'} to move: type it, e.g. ${turn === 'white' ? 'e4 or Nf3' : 'e5 or Nf6'}`}
        </Text>
      </View>

      {candidates.length > 0 && (
        <View style={styles.suggestions}>
          {candidates.slice(0, MAX_SUGGESTIONS).map((san) => (
            <Chip key={san} label={san} selected={false} onPress={() => play(san)} />
          ))}
        </View>
      )}

      <View style={styles.row}>
        {PIECE_KEYS.map(({ key, role, name }) => (
          <Key key={key} label={name} onPress={() => type(key)}>
            <ChessPiece colour={turn} role={role} size={28} />
          </Key>
        ))}
      </View>
      <View style={styles.row}>
        {FILES.map((file) => (
          <Key key={file} label={file} onPress={() => type(file)} />
        ))}
      </View>
      <View style={styles.row}>
        {RANKS.map((rank) => (
          <Key key={rank} label={rank} onPress={() => type(rank)} />
        ))}
      </View>
      <View style={styles.row}>
        <Key label="x" accessibilityLabel="Takes" onPress={() => type('x')} />
        <Key label="=" accessibilityLabel="Promotes to" onPress={() => type('=')} />
        <Key label="O-O" accessibilityLabel="Castle kingside" onPress={() => castle('O-O')} wide />
        <Key label="O-O-O" accessibilityLabel="Castle queenside" onPress={() => castle('O-O-O')} wide />
        <Key label="⌫" accessibilityLabel="Delete" onPress={() => setInput((value) => value.slice(0, -1))} disabled={!input} />
      </View>
      <Pressable accessibilityRole="button" onPress={onPaste} style={({ pressed }) => [styles.paste, pressed && { opacity: 0.6 }]}>
        <Text variant="detailStrong" color={colors.accent}>
          Paste moves from clipboard
        </Text>
      </Pressable>
    </View>
  );
}

interface KeyProps {
  label: string;
  accessibilityLabel?: string;
  onPress: () => void;
  wide?: boolean;
  disabled?: boolean;
  children?: React.ReactNode;
}

function Key({ label, accessibilityLabel, onPress, wide = false, disabled = false, children }: KeyProps) {
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [styles.key, wide && styles.wideKey, pressed && { backgroundColor: colors.chip }, disabled && { opacity: 0.4 }]}
    >
      {children ?? <Text variant="monoMove">{label}</Text>}
    </Pressable>
  );
}

const useStyles = makeStyles((theme) => ({
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 48,
    paddingHorizontal: 14,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: theme.colors.hairline,
    backgroundColor: theme.colors.surface,
  },
  input: {
    minWidth: 64,
    fontSize: 20,
  },
  suggestions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 10,
  },
  row: {
    flexDirection: 'row',
    gap: 5,
    marginTop: 6,
  },
  key: {
    flex: 1,
    height: 46,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: theme.colors.hairline,
    backgroundColor: theme.colors.surface,
  },
  wideKey: {
    flex: 1.6,
  },
  paste: {
    alignSelf: 'center',
    paddingVertical: 12,
    paddingHorizontal: 8,
    marginTop: 4,
  },
}));
