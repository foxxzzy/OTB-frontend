import { Image, Pressable, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import type { ScoresheetPage } from '@/features/scanning/scanTypes';
import { makeStyles, useTheme } from '@/styles';
import { pluralize } from '@/utils/pluralize';

interface CapturedPagesBarProps {
  pages: ScoresheetPage[];
  onAddPage: () => void;
  onAddFromPhotos: () => void;
  onContinue: () => void;
  continueLabel: string;
  busy: boolean;
}

/** Shown after the first page: thumbnails in page order and the next step. */
export function CapturedPagesBar({ pages, onAddPage, onAddFromPhotos, onContinue, continueLabel, busy }: CapturedPagesBarProps) {
  const styles = useStyles();
  const { colors } = useTheme();

  return (
    <View style={styles.container}>
      <View style={styles.pages}>
        {pages.map((page, index) => (
          <Image key={page.uri} source={{ uri: page.uri }} accessibilityLabel={`Page ${index + 1}`} style={styles.thumbnail} />
        ))}
        <Text variant="footnote" color={colors.camera.textMuted}>
          {pluralize(pages.length, 'page')} ready
        </Text>
      </View>
      <View style={styles.actions}>
        <Pressable
          accessibilityRole="button"
          onPress={onAddPage}
          disabled={busy}
          style={({ pressed }) => [styles.button, styles.outline, (pressed || busy) && styles.pressed]}
        >
          <Text variant="bodyStrong" color={colors.camera.text} style={styles.label}>
            Add another page
          </Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={onContinue}
          disabled={busy}
          style={({ pressed }) => [styles.button, styles.filled, (pressed || busy) && styles.pressed]}
        >
          <Text variant="rowTitle" color={colors.camera.viewfinder} style={styles.label}>
            {continueLabel}
          </Text>
        </Pressable>
      </View>
      <Button variant="ghost" label="Add from photos" onPress={onAddFromPhotos} disabled={busy} style={styles.photos} />
    </View>
  );
}

// Light-on-dark buttons are specific to the camera, so they live here
// rather than as variants of the app-wide Button.
const useStyles = makeStyles((theme) => ({
  container: {
    paddingTop: 22,
    paddingHorizontal: 20,
  },
  pages: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 16,
  },
  thumbnail: {
    width: 44,
    height: 58,
    borderRadius: 3,
    borderWidth: 1,
    borderColor: theme.colors.camera.border,
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
  },
  button: {
    flex: 1,
    height: 50,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  outline: {
    borderWidth: 1,
    borderColor: theme.colors.camera.border,
  },
  filled: {
    backgroundColor: theme.colors.camera.text,
  },
  pressed: {
    opacity: 0.75,
  },
  label: {
    fontSize: 15,
  },
  photos: {
    marginTop: 4,
  },
}));
