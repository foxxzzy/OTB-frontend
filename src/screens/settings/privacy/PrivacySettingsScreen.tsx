import { Text } from '@/components/ui/Text';
import { SettingsGroup } from '../components/SettingsGroup';
import { SettingsPage } from '../components/SettingsPage';

export function PrivacySettingsScreen() {
  return <SettingsPage title="Privacy" intro="Manage individual shares and your private information.">
    <SettingsGroup title="Game sharing">
      <Text style={{padding:20}}>Saved games are private. Sharing publishes only the moves you choose with selected clubs. Shares start anonymous. Under 16s always share anonymously; from 16, you can explicitly share your own name. Opponents always remain unidentified in ordinary views.</Text>
      <Text tone="muted" style={{padding:20}}>Club reporting access is a separate choice on your private game. It allows current administrators of selected clubs to view the full game and player identities. Sharing alone never grants that access. Scoresheets and private notes are excluded.</Text>
    </SettingsGroup>
  </SettingsPage>;
}
