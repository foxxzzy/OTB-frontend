import { Pressable, View } from 'react-native';

import { Avatar } from '@/components/ui/Avatar';
import { Text } from '@/components/ui/Text';
import { layout, makeStyles, useTheme } from '@/styles';

import type { ClubMember } from '../clubTypes';

interface MemberRowProps {
  member: ClubMember;
  onPress: (member: ClubMember) => void;
}

export function MemberRow({ member, onPress }: MemberRowProps) {
  const styles = useStyles();
  const { colors } = useTheme();

  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => onPress(member)}
      style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.chip }]}
    >
      <Avatar initials={member.initials} size="small" />
      <View style={styles.body}>
        <Text variant="rowTitleMedium" numberOfLines={1}>
          {member.name}
        </Text>
        <Text variant="micro" tone="muted" style={styles.note}>
          {member.note}
        </Text>
      </View>
      <Text variant="mono" tone="secondary">
        {member.rating ?? 'Unrated'}
      </Text>
    </Pressable>
  );
}

const useStyles = makeStyles((theme) => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 11,
    paddingHorizontal: layout.screenGutter,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.hairlineFaint,
  },
  body: {
    flex: 1,
    minWidth: 0,
  },
  note: {
    fontSize: 12,
    marginTop: 2,
  },
}));
