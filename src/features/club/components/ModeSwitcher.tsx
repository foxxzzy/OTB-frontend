import { View } from 'react-native';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { Text } from '@/components/ui/Text';
import { useWorkspace } from '../WorkspaceProvider';

export function ModeSwitcher() {
  const { mode, switchMode } = useWorkspace();
  return <View style={{ gap: 6 }}>
    <Text variant="micro" tone="muted">Use OTB as</Text>
    <SegmentedControl options={[{ value: 'user', label: 'Personal' }, { value: 'club', label: 'Club management' }]}
      value={mode} onChange={switchMode} emphasis="accent" fill size="small" />
  </View>;
}
