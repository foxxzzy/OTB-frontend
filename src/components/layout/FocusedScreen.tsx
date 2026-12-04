import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, View } from 'react-native';

import { Screen } from './Screen';

interface FocusedScreenProps {
  children: ReactNode;
  /** Buttons pinned to the bottom of the screen. */
  actions: ReactNode;
  header?: ReactNode;
  /** Space above the content; the design drops focused flows well below the status bar. */
  topSpacing?: number;
}

// Single-task screens (onboarding, scan results): content at the top,
// actions at the bottom, in a narrow column on large screens.
//
// On iOS the keyboard would cover the bottom actions of form screens
// (sign in, create account), so the screen shrinks above it. Android
// resizes the window for the keyboard by default.
export function FocusedScreen({ children, actions, header, topSpacing = 80 }: FocusedScreenProps) {
  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen header={header} width="focused" keyboardInsets={false} contentStyle={{ flexGrow: 1, paddingHorizontal: 24, paddingTop: topSpacing }}>
        {children}
        <View style={{ flexGrow: 1, minHeight: 32 }} />
        <View style={{ gap: 8 }}>{actions}</View>
      </Screen>
    </KeyboardAvoidingView>
  );
}
