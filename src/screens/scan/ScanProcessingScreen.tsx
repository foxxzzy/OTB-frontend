import { StackActions, useNavigation } from '@react-navigation/native';
import { View } from 'react-native';

import type { RootScreenProps } from '@/app/navigation/routes';
import { FocusedScreen } from '@/components/layout/FocusedScreen';
import { Button } from '@/components/ui/Button';
import { KeyValueRow } from '@/components/ui/KeyValueRow';
import { Text } from '@/components/ui/Text';
import { pluralize } from '@/utils/pluralize';

// Shown once the scanning service has accepted the pages. The service owns
// the scan from here; progress and results arrive with its integration.
export function ScanProcessingScreen({ route }: RootScreenProps<'ScanProcessing'>) {
  const navigation = useNavigation();

  return (
    <FocusedScreen topSpacing={60} actions={<Button label="Done" onPress={() => navigation.dispatch(StackActions.popToTop())} />}>
      <Text variant="eyebrow" tone="copper">
        SENT
      </Text>
      <Text variant="resultTitle" accessibilityRole="header" style={{ marginTop: 14 }}>
        Reading your scoresheet
      </Text>
      <Text variant="body" tone="secondary" style={{ marginTop: 10, maxWidth: 320 }}>
        This usually takes under a minute.
      </Text>
      <View style={{ marginTop: 24 }}>
        <KeyValueRow label="Pages" value={pluralize(route.params.pageCount, 'page')} isLast />
      </View>
    </FocusedScreen>
  );
}
