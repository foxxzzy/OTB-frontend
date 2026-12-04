import {useNavigation} from '@react-navigation/native';
import {Linking, View} from 'react-native';

import type {RootScreenProps} from '@/app/navigation/routes';
import {Screen} from '@/components/layout/Screen';
import {ScreenHeader} from '@/components/layout/ScreenHeader';
import {Button} from '@/components/ui/Button';
import {NavigationRow} from '@/components/ui/NavigationRow';
import {Text} from '@/components/ui/Text';
import {useToast} from '@/components/ui/toast/ToastProvider';
import {appVersion, coreLicences, frontendLicenceApproved, frontendSourceUrl, licenceEntries, licenceTexts, stockfishSourceUrl, type LicenceEntry} from '@/features/licensing/catalogue';
import {layout, useTheme} from '@/styles';

import {SettingsGroup} from '../components/SettingsGroup';

function LicenceHeader({label = 'Back'}: {label?: string}) {
  const navigation = useNavigation();
  return <ScreenHeader backLabel={label} onBack={() => {
    if (navigation.canGoBack()) { navigation.goBack(); return; }
    // A cold licence deep link is also allowed before authentication.
    const routes = navigation.getState()?.routeNames ?? [];
    if (routes.includes('Welcome')) navigation.navigate('Welcome');
    else if (routes.includes('Settings')) navigation.navigate('Settings');
    else if (routes.includes('Startup')) navigation.navigate('Startup');
    else if (routes.includes('ProfileSetup')) navigation.navigate('ProfileSetup');
    else navigation.navigate('ResetPassword');
  }} />;
}

function ExternalLink({label, url}: {label: string; url: string}) {
  const showToast = useToast();
  return <Button label={label} accessibilityLabel={`${label}, opens in browser`} variant="link" size="small" multiline onPress={() => {
    void Linking.openURL(url).catch(() => showToast("Couldn't open this link. Please try again."));
  }} />;
}

function LicenceRow({entry}: {entry: LicenceEntry}) {
  const navigation = useNavigation();
  return <NavigationRow label={entry.name} detail={[entry.purpose, entry.id === 'stockfish' ? entry.version : undefined, entry.spdx].filter(Boolean).join(' · ')} onPress={() => navigation.navigate('LicenceDetail', {componentId: entry.id})} />;
}

export function OpenSourceLicencesScreen() {
  const navigation = useNavigation();
  const {colors} = useTheme();
  return <Screen header={<LicenceHeader />}>
    <View style={{paddingHorizontal: layout.screenGutter, paddingTop: 8, gap: 10}}>
      <Text variant="pageTitle" accessibilityRole="header">Open Source &amp; Licences</Text>
      <Text variant="caption" tone="muted">OTB is built using open-source software. We're grateful to the developers and communities who make these projects available.</Text>
      <View style={{marginTop: 12, padding: 18, gap: 10, borderRadius: 16, backgroundColor: colors.surface}}>
        <Text variant="headline" accessibilityRole="header">OTB Frontend</Text>
        <Text variant="caption" tone="secondary">The OTB mobile application frontend will be made available as open-source software. Source code and build information will be published alongside the public release.</Text>
        <Text variant="footnote" tone="muted">{frontendLicenceApproved ? 'GNU GPL version 3' : 'Proposed licence: GNU GPL version 3. Final licensing approval is pending.'}</Text>
        {frontendSourceUrl ? <ExternalLink label="View Source Code ↗" url={frontendSourceUrl} /> : <Text variant="footnote" tone="muted">The release source link has not yet been configured.</Text>}
        <Text variant="monoMicro" tone="muted">App version {appVersion}</Text>
      </View>
    </View>
    <SettingsGroup title="Core chess technology">
      {coreLicences.map(entry => <View key={entry.id}>
        <LicenceRow entry={entry} />
        <View style={{paddingHorizontal: layout.screenGutter, flexDirection: 'row', flexWrap: 'wrap', columnGap: 24}}>
          <Button label="View Licence" size="small" variant="link" onPress={() => navigation.navigate('LicenceDetail', {componentId: entry.id})} />
          {entry.projectUrl && <ExternalLink label={entry.id === 'chess-openings' ? 'View Dataset ↗' : 'View Project ↗'} url={entry.projectUrl} />}
        </View>
      </View>)}
    </SettingsGroup>
    <SettingsGroup title="Other open-source software">
      {['cburnett', '@expo-google-fonts/ibm-plex-mono', '@expo-google-fonts/schibsted-grotesk', 'chess.js'].map(id => licenceEntries.find(entry => entry.id === id)).filter((entry): entry is LicenceEntry => !!entry).map(entry => <LicenceRow key={entry.id} entry={entry} />)}
      <NavigationRow label="All software notices" detail="Libraries, fonts and graphical assets" onPress={() => navigation.navigate('LicenceLibraries')} />
    </SettingsGroup>
    <SettingsGroup title="Licence information">
      <Text variant="caption" tone="muted" style={{paddingHorizontal: layout.screenGutter, paddingBottom: 24}}>Third-party projects retain their own copyrights and licences. Complete notices are available here offline. These acknowledgements do not imply endorsement or affiliation.</Text>
    </SettingsGroup>
  </Screen>;
}

export function LicenceLibrariesScreen() {
  return <Screen header={<LicenceHeader label="Licences" />}>
    <View style={{paddingHorizontal: layout.screenGutter, paddingTop: 8, paddingBottom: 16}}>
      <Text variant="pageTitle" accessibilityRole="header">Software notices</Text>
      <Text variant="caption" tone="muted">Select a component to read its licence and attribution.</Text>
    </View>
    {licenceEntries.map(entry => <LicenceRow key={entry.id} entry={entry} />)}
  </Screen>;
}

export function LicenceDetailScreen({route}: RootScreenProps<'LicenceDetail'>) {
  const entry = licenceEntries.find(item => item.id === route.params.componentId);
  return <Screen header={<LicenceHeader label="Licences" />}>
    <View style={{paddingHorizontal: layout.screenGutter, paddingTop: 8, paddingBottom: 32, gap: 16}}>
      {!entry ? <Text variant="body">This licence entry isn't available.</Text> : <>
        <Text variant="pageTitle" accessibilityRole="header">{entry.name}</Text>
        <Text variant="caption" tone="muted">{[entry.version, entry.spdx].filter(Boolean).join(' · ')}</Text>
        <Text variant="body" selectable>{entry.attribution}</Text>
        {entry.noticeNote && <Text variant="caption" tone="secondary" selectable>{entry.noticeNote}</Text>}
        {entry.projectUrl && <ExternalLink label="View Project ↗" url={entry.projectUrl} />}
        {entry.implementationUrl && <ExternalLink label="View stockfish.js implementation ↗" url={entry.implementationUrl} />}
        {entry.id === 'stockfish' && (stockfishSourceUrl ? <ExternalLink label="View Corresponding Source ↗" url={stockfishSourceUrl} /> : <Text variant="footnote" tone="muted">The verified release source download will be linked here before public release.</Text>)}
        {entry.texts.map((id, index) => <View key={id} style={{gap: 12}}>
          {entry.texts.length > 1 && <Text variant="headline" accessibilityRole="header">Licence notice {index + 1}</Text>}
          <Text variant="caption" selectable style={{lineHeight: 22}}>{licenceTexts[id]}</Text>
        </View>)}
      </>}
    </View>
  </Screen>;
}
