import {Linking} from 'react-native';
import {SUPPORT_EMAIL, supportMailto} from '@/features/legal/legalDocuments';
import {useNavigation} from '@react-navigation/native';
import { NavigationRow } from '@/components/ui/NavigationRow';
import { Text } from '@/components/ui/Text';
import { useToast } from '@/components/ui/toast/ToastProvider';
import { appVersion, sourceRepositoryUrl } from '@/features/licensing/catalogue';
import { layout } from '@/styles';

import { SettingsGroup } from '../components/SettingsGroup';
import { SettingsPage } from '../components/SettingsPage';

export function HelpScreen() {
  const navigation = useNavigation();
  const showToast = useToast();

  const email = (subject: string) => {
    void Linking.openURL(supportMailto(subject)).catch(() => showToast(`Couldn't open your email app. Contact ${SUPPORT_EMAIL}.`));
  };

  return (
    <SettingsPage title="About & Support" intro="How to reach us, and useful links.">
      <SettingsGroup title="Get in touch">
        <NavigationRow label="Contact support" detail={SUPPORT_EMAIL} onPress={() => email('OTB support')}/>
        <NavigationRow label="Report a problem or concern" onPress={() => email('OTB report or privacy concern')}/>
      </SettingsGroup>

      <SettingsGroup title="Legal information">
        <NavigationRow label="Behaviour rules" onPress={() => navigation.navigate('BehaviourRulesInfo')}/>
        <NavigationRow label="Privacy Policy" onPress={() => navigation.navigate('LegalDocument', {documentId: 'privacy'})}/>
        <NavigationRow label="Terms of Use" onPress={() => navigation.navigate('LegalDocument', {documentId: 'terms'})}/>
        <NavigationRow label="Junior Privacy Guide" onPress={() => navigation.navigate('LegalDocument', {documentId: 'children'})}/>
      </SettingsGroup>

      <SettingsGroup title="About OTB">
        <NavigationRow label="Source code on GitHub" onPress={() => {
          void Linking.openURL(sourceRepositoryUrl).catch(() => showToast("Couldn't open this link. Please try again."));
        }} />
        <NavigationRow label="Open Source & Licences" onPress={() => navigation.navigate('OpenSourceLicences')} />
      </SettingsGroup>

      <Text variant="monoMicro" tone="muted" align="center" style={{ marginTop: 28, paddingHorizontal: layout.screenGutter }}>
        OTB {appVersion}
      </Text>
    </SettingsPage>
  );
}
