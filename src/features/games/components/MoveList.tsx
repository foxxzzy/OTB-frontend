import { useEffect, useMemo, useRef } from 'react';
import { Pressable, ScrollView, StyleSheet, View, type ScrollViewInstance } from 'react-native';

import { Text } from '@/components/ui/Text';
import { useTheme } from '@/styles';

const ROW_HEIGHT = 44;

interface MoveListProps {
  /** Mainline in SAN. */
  moves: string[];
  /** Highlighted half-move (1-based) and jump handler, when a board is shown. */
  currentPly?: number;
  onSelectPly?: (ply: number) => void;
  /** Height of the scrolling area; the list keeps the current move in view. */
  maxHeight?: number;
  firstPly?:number;
  selectionRange?:{start:number;end:number};
}

/** Numbered two-column move list. */
export function MoveList({ moves, currentPly, onSelectPly, maxHeight = 158, firstPly=1,selectionRange }: MoveListProps) {
  const { colors } = useTheme();
  const scrollRef = useRef<ScrollViewInstance>(null);

  const rows = useMemo(() => {
    const result: { number: number; white: number|null; black: number | null }[] = [];
    for(let index=0;index<moves.length;index++){
      const absolute=firstPly+index,number=Math.ceil(absolute/2);let row=result.at(-1);
      if(!row||row.number!==number){row={number,white:null,black:null};result.push(row);}
      if(absolute%2)row.white=index+1;else row.black=index+1;
    }
    return result;
  }, [moves.length,firstPly]);

  // Keep the current move roughly in the middle of the visible rows.
  useEffect(() => {
    if (currentPly === undefined) return;
    const row = Math.max(0, Math.ceil((currentPly+firstPly-1) / 2) - Math.ceil(firstPly/2));
    scrollRef.current?.scrollTo({ y: Math.max(0, row * ROW_HEIGHT - (maxHeight - ROW_HEIGHT) / 2), animated: true });
  }, [currentPly, maxHeight,firstPly]);

  const renderMove = (ply: number | null) => {
    if (ply === null) return <View style={styles.cell} />;
    const isCurrent = ply === currentPly;
    const selected=selectionRange&&ply>=selectionRange.start&&ply<=selectionRange.end;
    const boundary=selectionRange&&(ply===selectionRange.start||ply===selectionRange.end);
    const label = (
      <Text variant="monoMove" tone={boundary?'copper':selectionRange&&!selected?'muted':isCurrent?'primary':'secondary'}>
        {moves[ply - 1]}
      </Text>
    );
    return (
      <View style={styles.cell}>
        {onSelectPly ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${Math.ceil((firstPly+ply-1)/2)}${(firstPly+ply-1)%2?'.':'…'} ${moves[ply-1]}${boundary?', range boundary':''}`}
            accessibilityState={{ selected: isCurrent }}
            onPress={() => onSelectPly(ply)}
            style={[styles.move,selected&&{backgroundColor:colors.accentTint}, isCurrent && { backgroundColor: colors.accentSoft }]}
          >
            {label}
          </Pressable>
        ) : (
          <View style={styles.move}>{label}</View>
        )}
      </View>
    );
  };

  return (
    <ScrollView ref={scrollRef} style={{ maxHeight }} nestedScrollEnabled showsVerticalScrollIndicator>
      {rows.map((row) => (
        <View key={row.number} style={styles.row}>
          <Text variant="monoSmall" tone="muted" style={styles.number}>
            {row.number}.
          </Text>
          {renderMove(row.white)}
          {renderMove(row.black)}
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    height: ROW_HEIGHT,
  },
  number: {
    width: 30,
    fontVariant: ['tabular-nums'],
  },
  cell: {
    flex: 1,
    alignItems: 'flex-start',
  },
  move: {
    minWidth: 56,
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 8,
    borderRadius: 5,
  },
});
