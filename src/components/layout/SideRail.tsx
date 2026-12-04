import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/Button';
import { CameraIcon, PlusIcon } from '@/components/ui/icons';
import { SCANNING_AVAILABLE } from '@/features/scanning/scanningAvailability';
import { Text } from '@/components/ui/Text';
import { makeStyles, useTheme } from '@/styles';

import type { NavItem } from './navItem';

interface SideRailProps {
  items: NavItem[];
  activeKey: string;
  onSelect: (key: string) => void;
  onScan: () => void;
}

// Tablet / desktop navigation. Replaces the bottom tab bar on wide screens
// and gives the primary "Scan game" action a permanent home.
export function SideRail({ items, activeKey, onSelect, onScan }: SideRailProps) {
  const styles = useStyles();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.rail, { paddingTop: Math.max(insets.top, 20) + 8 }]}>
      <Text variant="eyebrow" tone="copper" style={styles.brand}>
        OTB
      </Text>
      <Button
        label={SCANNING_AVAILABLE ? 'Scan game' : 'Add a game'}
        size="small"
        onPress={onScan}
        leadingIcon={(color) => (SCANNING_AVAILABLE ? <CameraIcon color={color} size={17} /> : <PlusIcon color={color} size={17} />)}
      />
      <View accessibilityRole="tablist" style={styles.items}>
        {items.map(({ key, label, Icon }) => {
          const isActive = key === activeKey;
          const color = isActive ? colors.tabActive : colors.tabInactive;
          return (
            <Pressable
              key={key}
              accessibilityRole="tab"
              accessibilityState={{ selected: isActive }}
              onPress={() => onSelect(key)}
              style={({ pressed }) => [styles.item, (isActive || pressed) && { backgroundColor: colors.chip }]}
            >
              <Icon color={color} />
              <Text variant="bodyStrong" color={color}>
                {label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const useStyles = makeStyles((theme) => ({
  rail: {
    width: 232,
    paddingHorizontal: 16,
    backgroundColor: theme.colors.background,
    borderRightWidth: 1,
    borderRightColor: theme.colors.hairline,
  },
  brand: {
    paddingHorizontal: 8,
    marginBottom: 20,
  },
  items: {
    marginTop: 20,
    gap: 2,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 44,
    paddingHorizontal: 10,
    borderRadius: 10,
  },
}));
