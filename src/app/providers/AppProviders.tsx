import {NotificationsProvider} from '@/features/notifications/NotificationsProvider';
import type { ReactNode } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { ToastProvider } from '@/components/ui/toast/ToastProvider';
import { AuthProvider } from '@/features/auth/AuthProvider';
import { ProfileProvider } from '@/features/profile/ProfileProvider';
import { WorkspaceProvider } from '@/features/club/WorkspaceProvider';
import { ThemeProvider } from '@/styles';
import {NetworkMonitor} from '@/components/NetworkMonitor';

// App-wide context providers, outermost first. Auth is outermost because it
// has no UI dependencies and everything below (navigation, screens) reads it.
// The profile and workspace follow the same auth state.
// Add future providers (server-state cache, …) when those systems are built.
export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <AuthProvider>
      <NetworkMonitor/>
      <WorkspaceProvider>
        <ProfileProvider>
          <SafeAreaProvider>
            <ThemeProvider>
              <ToastProvider><NotificationsProvider>{children}</NotificationsProvider></ToastProvider>
            </ThemeProvider>
          </SafeAreaProvider>
        </ProfileProvider>
      </WorkspaceProvider>
    </AuthProvider>
  );
}
