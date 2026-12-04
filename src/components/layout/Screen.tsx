import {useContext,type ReactNode} from 'react';
import { Keyboard, Platform, RefreshControl, View, type StyleProp, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { layout, makeStyles } from '@/styles';
import {useKeyboardHeight} from '@/hooks/useKeyboardHeight';
import {Button} from '@/components/ui/Button';
import {FormScrollView} from '@/components/ui/FormField';
import {RequestBoundary,ScreenRequests} from '@/components/ui/RequestFeedback';
import {RequestScope,type RequestFeedback} from '@/lib/async/RequestScope';

export type ScreenWidth = 'regular' | 'wide' | 'focused';

const MAX_WIDTH: Record<ScreenWidth, number> = {
  regular: layout.contentMaxWidth,
  wide: layout.wideContentMaxWidth,
  focused: layout.focusedMaxWidth,
};

interface ScreenProps {
  children: ReactNode;
  /** Pinned above the scrolling content (e.g. ScreenHeader). Handles the top safe area itself. */
  header?: ReactNode;
  /** Pinned below the scrolling content (e.g. StickyFooter). */
  footer?: ReactNode;
  /** Maximum content width on tablets and web; phones always use the full width. */
  width?: ScreenWidth;
  /**
   * `scroll` (default) wraps content in a ScrollView. `fixed` lays children
   * out in a flex column — for screens that render their own FlatList or
   * pin content to the bottom edge.
   */
  mode?: 'scroll' | 'fixed';
  /** Extra space below content, e.g. to clear the floating scan button. */
  bottomSpacing?: number;
  /** Replace the themed background (the camera is always dark). */
  backgroundColor?: string;
  contentStyle?: StyleProp<ViewStyle>;
  onRefresh?: () => void;
  refreshing?: boolean;
  /** Disable when a parent already handles keyboard avoidance. */
  keyboardInsets?: boolean;
  requests?:RequestFeedback[];
}

const MIN_TOP_PADDING = 16;

// Every route renders inside a Screen. It owns the safe area, the background
// and the responsive content column, so individual screens only lay out
// their own content.
export function Screen(props:ScreenProps){const scope=useContext(RequestScope);return scope?<ScreenContent {...props}/>:<RequestBoundary><ScreenContent {...props}/></RequestBoundary>;}
function ScreenContent({
  children,
  header,
  footer,
  width = 'regular',
  mode = 'scroll',
  bottomSpacing = 40,
  backgroundColor,
  contentStyle,
  onRefresh,
  refreshing = false,
  keyboardInsets = true,
  requests,
}: ScreenProps) {
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const keyboardHeight=useKeyboardHeight();
  const topPadding = header ? 0 : Math.max(insets.top, MIN_TOP_PADDING);
  const bottomPadding = (footer ? 0 : insets.bottom) + bottomSpacing;
  const column = [styles.column, { maxWidth: MAX_WIDTH[width] }];

  return (
    <View style={[styles.root, backgroundColor ? { backgroundColor } : null]}>
      {header}
      {Platform.OS==='android' && keyboardHeight>0 && <View style={{alignSelf:'center',width:'100%',maxWidth:MAX_WIDTH[width],alignItems:'flex-end',paddingHorizontal:layout.screenGutter}}>
        <Button label="Hide keyboard" variant="link" size="small" onPress={Keyboard.dismiss}/>
      </View>}
      {mode === 'scroll' ? (
        <FormScrollView
          style={styles.fill}
          contentContainerStyle={[styles.scrollContent, { paddingTop: topPadding, paddingBottom: bottomPadding }]}
          keyboardShouldPersistTaps="handled"
          automaticallyAdjustKeyboardInsets={Platform.OS==='ios' && keyboardInsets}
          keyboardDismissMode={Platform.OS==='ios'?'interactive':'on-drag'}
          refreshControl={onRefresh ? <RefreshControl refreshing={refreshing} onRefresh={onRefresh} /> : undefined}
        >
          <View style={[column, contentStyle]}><ScreenRequests requests={requests}/>{children}</View>
        </FormScrollView>
      ) : (
        <View style={[styles.fill, column, { paddingTop: topPadding, paddingBottom: bottomPadding }, contentStyle]}>
          <ScreenRequests requests={requests}/>{children}
        </View>
      )}
      {footer}
    </View>
  );
}

const useStyles = makeStyles((theme) => ({
  root: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  fill: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
  },
  column: {
    width: '100%',
    alignSelf: 'center',
  },
}));
