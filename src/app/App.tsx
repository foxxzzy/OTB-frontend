// Application root: loads fonts, installs providers and mounts navigation.
// Everything the user sees is reached from RootNavigator.

import { AppProviders } from './providers/AppProviders';
import { useAppFonts } from './providers/useAppFonts';
import { AppNavigationContainer } from './navigation/AppNavigationContainer';

export default function App() {
  const fontsReady = useAppFonts();
  if (!fontsReady) return null;

  return (
    <AppProviders>
      <AppNavigationContainer />
    </AppProviders>
  );
}
