import { StackActions, useNavigation } from '@react-navigation/native';
import { useState } from 'react';

import type { RootScreenProps } from '@/app/navigation/routes';
import { Screen } from '@/components/layout/Screen';
import { ScreenHeader } from '@/components/layout/ScreenHeader';
import { Button } from '@/components/ui/Button';
import { IconButton } from '@/components/ui/IconButton';
import { CloseIcon, FlashIcon } from '@/components/ui/icons';
import { Text } from '@/components/ui/Text';
import { useToast } from '@/components/ui/toast/ToastProvider';
import { addGame, addScoresheetToGame, GameServiceError } from '@/features/games/gameService';
import type { GameInput } from '@/features/games/gameTypes';
import { chooseScoresheetPhotos, takeScoresheetPhoto, type PickPagesResult } from '@/features/scanning/pickScoresheetPages';
import type { ScoresheetPage } from '@/features/scanning/scanTypes';
import { useTheme } from '@/styles';
import { pluralize } from '@/utils/pluralize';

import { CapturedPagesBar } from './components/CapturedPagesBar';
import { ScanGameDetailsStep } from './components/ScanGameDetailsStep';
import { ShutterButton } from './components/ShutterButton';
import { Viewfinder } from './components/Viewfinder';

// One instruction, one control. Multi-page handled after the shutter.
// Pages are photographed or chosen here. For a new game the details are
// entered next, and details and pages go to the Rust service together, which
// creates the game. With `gameId`, the pages are for an existing game that
// has no moves yet.
export function CameraScreen({ route }: RootScreenProps<'Camera'>) {
  const existingGameId = route.params?.gameId;
  const navigation = useNavigation();
  const showToast = useToast();
  const { colors } = useTheme();
  const [pages, setPages] = useState<ScoresheetPage[]>([]);
  const [step, setStep] = useState<'capture' | 'details'>('capture');
  const [isSending, setIsSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);

  const addPages = async (pick: () => Promise<PickPagesResult>) => {
    try {
      const result = await pick();
      if (result.status === 'permissionDenied') {
        showToast('Allow access in your device settings to add scoresheet photos.');
      } else if (result.status === 'picked') {
        setSendError(null);
        setPages((current) => [...current, ...result.pages]);
      }
    } catch {
      showToast('The camera isn’t available on this device. Choose a photo instead.');
    }
  };

  const showProcessing = () => navigation.dispatch(StackActions.replace('ScanProcessing', { pageCount: pages.length }));

  // Nothing is saved by the app in either case, so a failure leaves the
  // user where they are, with their photos (and details) intact, to retry.
  const send = async (request: () => Promise<unknown>) => {
    if (isSending) return;
    setIsSending(true);
    setSendError(null);
    try {
      await request();
      navigation.dispatch(StackActions.replace('ScanProcessing', { pageCount: pages.length }));
    } catch (error) {
      setSendError(error instanceof GameServiceError ? error.message : 'We couldn’t send this game. Try again.');
      setIsSending(false);
    }
  };

  const sendForExistingGame = (gameId: string) => send(() => addScoresheetToGame({ gameId, pages }));
  const sendNewGame = (details: GameInput) => send(() => addGame({ details, pages }));

  const continueFromCapture = () => {
    if (existingGameId) void sendForExistingGame(existingGameId);
    else setStep('details');
  };

  if (step === 'details') {
    return (
      <ScanGameDetailsStep
        pageCount={pages.length}
        isSaving={isSending}
        error={sendError}
        onBack={() => {
          setSendError(null);
          setStep('capture');
        }}
        onSubmit={sendNewGame}
      />
    );
  }

  const continueLabel = isSending ? 'Sending…' : sendError ? 'Try again' : 'Continue';

  const header = (
    <ScreenHeader
      backgroundColor={colors.camera.background}
      leading={
        <IconButton accessibilityLabel="Close camera" onPress={() => navigation.goBack()}>
          <CloseIcon color={colors.camera.accent} />
        </IconButton>
      }
      title={
        <Text variant="detailStrong" color={colors.camera.textMuted} style={{ fontSize: 13 }}>
          {pages.length === 0 ? 'Page 1' : `${pluralize(pages.length, 'page')} captured`}
        </Text>
      }
      actions={
        <IconButton accessibilityLabel="Flash" onPress={() => showToast('Use your camera’s flash setting when taking the photo')}>
          <FlashIcon color={colors.camera.text} />
        </IconButton>
      }
    />
  );

  return (
    <Screen header={header} mode="fixed" backgroundColor={colors.camera.background} width="focused" bottomSpacing={24}>
      <Viewfinder imageUri={pages.at(-1)?.uri} />
      <Text variant="bodyStrong" color={colors.camera.text} align="center" style={{ paddingHorizontal: 40 }}>
        {pages.length > 0 ? 'Turn the sheet over for the second half' : 'Fit the scoresheet inside the frame'}
      </Text>
      <Text variant="footnote" color={colors.camera.textMuted} align="center" style={{ marginTop: 6, paddingHorizontal: 40 }}>
        Both columns of moves in one shot if you can.
      </Text>
      {sendError && (
        <Text variant="detail" color={colors.loss} align="center" accessibilityRole="alert" style={{ marginTop: 10, paddingHorizontal: 24 }}>
          {sendError}
        </Text>
      )}
      {pages.length === 0 ? (
        <>
          <ShutterButton onPress={() => addPages(takeScoresheetPhoto)} />
          <Button
            variant="ghost"
            label="Choose from photos"
            onPress={() => addPages(chooseScoresheetPhotos)}
            style={{ alignSelf: 'center' }}
          />
        </>
      ) : (
        <CapturedPagesBar
          pages={pages}
          onAddPage={() => addPages(takeScoresheetPhoto)}
          onAddFromPhotos={() => addPages(chooseScoresheetPhotos)}
          onContinue={continueFromCapture}
          continueLabel={continueLabel}
          busy={isSending}
        />
      )}
    </Screen>
  );
}
