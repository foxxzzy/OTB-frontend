import { useWindowDimensions } from 'react-native';

import { breakpoints } from '@/styles';

export type Breakpoint = 'compact' | 'medium' | 'expanded';

// Width class of the current window. Components adapt layout from this
// rather than from device type, so split-screen iPad and web behave correctly.
export function useBreakpoint(): Breakpoint {
  const { width } = useWindowDimensions();
  if (width >= breakpoints.expanded) return 'expanded';
  if (width >= breakpoints.medium) return 'medium';
  return 'compact';
}
