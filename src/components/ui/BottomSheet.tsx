import { useEffect, useRef, type ReactNode } from 'react';
import { Animated, Easing, Keyboard, Modal, Platform, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { layout, makeStyles } from '@/styles';
import {useKeyboardHeight} from '@/hooks/useKeyboardHeight';

import { Text } from './Text';
import {Button} from './Button';
import {FormScrollContext} from './FormField';

interface BottomSheetProps {
  visible: boolean;
  onClose: () => void;
  /** Focus modal inputs only after native presentation has completed. */
  onShow?: () => void;
  title: string;
  /** Optional navigation control on the left of the title. */
  headerLeading?: ReactNode;
  /** Optional control on the right of the title, e.g. "Clear all". */
  headerAction?: ReactNode;
  children: ReactNode;
}

/**
 * Modal sheet that rises from the bottom edge over a dimmed backdrop. It
 * sits above the on-screen keyboard, shrinking to fit when needed (content
 * that can be long should scroll, e.g. a ScrollView with `flexShrink: 1`).
 */
export function BottomSheet({ visible, onClose, onShow, title, headerLeading, headerAction, children }: BottomSheetProps) {
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();
  const keyboardHeight = useKeyboardHeight(visible);
  const rise = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!visible) return;
    rise.setValue(0);
    Animated.timing(rise, { toValue: 1, duration: 240, easing: Easing.bezier(0.22, 0.8, 0.3, 1), useNativeDriver: true }).start();
  }, [visible, rise]);

  return (
    <Modal visible={visible} transparent animationType="fade" onShow={onShow} onRequestClose={onClose} statusBarTranslucent>
      <View style={[styles.root, { paddingBottom: keyboardHeight }]}>
        <Pressable accessibilityLabel="Close" style={StyleSheet.absoluteFill} onPress={onClose}>
          <View style={styles.scrim} />
        </Pressable>
        <Animated.View
          accessibilityViewIsModal
          style={[
            styles.sheet,
            {
              // Over the keyboard the home-indicator inset no longer applies.
              paddingBottom: keyboardHeight > 0 ? 16 : Math.max(insets.bottom, 12) + 22,
              maxHeight: windowHeight - keyboardHeight - insets.top - 24,
            },
            { transform: [{ translateY: rise.interpolate({ inputRange: [0, 1], outputRange: [40, 0] }) }], opacity: rise },
          ]}
        >
          <View style={styles.handle} />
          <View style={styles.header}>
            {headerLeading}
            <Text variant="sheetTitle" style={{flex:1,minWidth:0}}>{title}</Text>
            {headerAction}
          </View>
          {Platform.OS==='android' && keyboardHeight>0 && <View style={{alignItems:'flex-end'}}><Button label="Hide keyboard" variant="link" size="small" onPress={Keyboard.dismiss}/></View>}
          <FormScrollContext.Provider value={null}>{children}</FormScrollContext.Provider>
        </Animated.View>
      </View>
    </Modal>
  );
}

const useStyles = makeStyles((theme) => ({
  root: {
    flex: 1,
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  scrim: {
    flex: 1,
    backgroundColor: theme.colors.scrim,
  },
  sheet: {
    width: '100%',
    maxWidth: layout.contentMaxWidth,
    backgroundColor: theme.colors.background,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingTop: 10,
    paddingHorizontal: 20,
    shadowColor: '#0C0B09',
    shadowOpacity: 0.18,
    shadowRadius: 30,
    shadowOffset: { width: 0, height: -8 },
    elevation: 12,
  },
  handle: {
    alignSelf: 'center',
    width: 38,
    height: 4,
    borderRadius: 2,
    backgroundColor: theme.colors.copper,
    marginBottom: 14,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 40,
    gap: 12,
  },
}));
