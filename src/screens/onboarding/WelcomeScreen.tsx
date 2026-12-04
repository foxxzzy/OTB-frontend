import { useNavigation } from '@react-navigation/native';
import { View } from 'react-native';

import { FocusedScreen } from '@/components/layout/FocusedScreen';
import {LegalLinks} from '@/features/legal/LegalLinks';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';

const STEPS = ['Enter the moves from your games.', 'Replay and analyse each position.', 'Build your personal chess collection.'];

export function WelcomeScreen() {
  const navigation = useNavigation();

  return (
    <FocusedScreen
      topSpacing={120}
      actions={
        <>
          <Button label="Create account" onPress={() => navigation.navigate('CreateAccount')} />
          <Button variant="secondary" label="Sign in" onPress={() => navigation.navigate('SignIn')} />
          <Text variant="footnote" tone="muted" align="center" style={{ marginTop: 10, fontSize: 12 }}>
            No adverts, ever.
          </Text>
          <LegalLinks/>
          <Button variant="link" size="small" label="Open Source & Licences" multiline onPress={() => navigation.navigate('OpenSourceLicences')} />
        </>
      }
    >
      <Text variant="eyebrow" tone="copper">
        OTB
      </Text>
      <Text variant="displayTitle" accessibilityRole="header" style={{ marginTop: 14, maxWidth: 320 }}>
        Your over-the-board chess, in one place.
      </Text>
      <View style={{ marginTop: 26, gap: 14, maxWidth: 300 }}>
        {STEPS.map((step, index) => (
          <View key={step} style={{ flexDirection: 'row', gap: 12, alignItems: 'baseline' }}>
            <Text variant="monoSmall" tone="muted" style={{ width: 16 }}>
              {index + 1}
            </Text>
            <Text variant="body" tone="secondary" style={{ fontSize: 15 }}>
              {step}
            </Text>
          </View>
        ))}
      </View>
    </FocusedScreen>
  );
}
