import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Text } from '@/components/ui/Text';
import { makeStyles, useTheme } from '@/styles';

import type { NavItem } from './navItem';

interface BottomTabBarProps {
  items: NavItem[];
  activeKey: string;
  onSelect: (key: string) => void;
}

/** Phone navigation along the bottom edge. */
export function BottomTabBar({ items, activeKey, onSelect }: BottomTabBarProps) {
  const styles = useStyles();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <View accessibilityRole="tablist" style={[styles.bar, { paddingBottom: Math.max(insets.bottom - 8, 8) }]}>
      {items.map(({ key, label, Icon }) => {
        const isActive = key === activeKey;
        const color = isActive ? colors.tabActive : colors.tabInactive;
        return (
          <Pressable
            testID={`nav-${key.toLowerCase()}`}
            key={key}
            accessibilityRole="tab"
            accessibilityState={{ selected: isActive }}
            accessibilityLabel={label}
            onPress={() => onSelect(key)}
            style={styles.item}
          >
            <Icon color={color} />
            <Text variant="tabLabel" color={color}>
              {label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const useStyles = makeStyles((theme) => ({
  bar: {
    flexDirection: 'row',
    backgroundColor: theme.colors.background,
    borderTopWidth: 1,
    borderTopColor: theme.colors.hairline,
    paddingTop: 7,
    paddingHorizontal: 4,
  },
  item: {
    flex: 1,
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
}));
