import { Button } from '@/components/ui/Button';
import { CameraIcon } from '@/components/ui/icons';
import { Tag } from '@/components/ui/Tag';

/** The scan action, shown greyed out while scanning isn't available (see scanningAvailability.ts). */
export function ScanComingSoonButton({ label = 'Scan a scoresheet' }: { label?: string }) {
  return (
    <Button
      variant="secondary"
      label={label}
      onPress={() => {}}
      disabled
      accessibilityLabel={`${label}, coming soon`}
      leadingIcon={(color) => <CameraIcon color={color} />}
      trailing={<Tag label="Coming soon" />}
    />
  );
}
