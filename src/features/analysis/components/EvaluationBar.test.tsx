import type { ReactElement } from 'react';
import { StyleSheet, View } from 'react-native';

import { EvaluationBar } from './EvaluationBar';

jest.mock('@/styles', () => ({
  useTheme: () => ({ colors: { blackPiece: '#000000', whitePiece: '#ffffff' } }),
}));

type Renderer = { root: { findAllByType: (type: typeof View) => Array<{ props: { style: unknown } }> }; unmount: () => void };
const { create, act } = jest.requireActual<{
  create: (element: ReactElement) => Renderer;
  act: (callback: () => void | Promise<void>) => Promise<void>;
}>('react-test-renderer');

test.each([[-10, '8%'], [0, '50%'], [10, '92%']])(
  'evaluation %s changes only the decorative fill, not the panel height', async (evaluation, height) => {
    let renderer: Renderer | undefined;
    const warning = jest.spyOn(console, 'error').mockImplementation(() => {});
    try {
      await act(async () => { renderer = create(<EvaluationBar evaluation={evaluation} />); });
      const views = renderer!.root.findAllByType(View);
      const barStyle = StyleSheet.flatten(views[0].props.style as Parameters<typeof StyleSheet.flatten>[0]);
      const fillStyle = StyleSheet.flatten(views[1].props.style as Parameters<typeof StyleSheet.flatten>[0]);
      expect(barStyle).not.toHaveProperty('height');
      expect(barStyle).not.toHaveProperty('flex');
      expect(fillStyle).toMatchObject({ position: 'absolute', left: 0, right: 0, bottom: 0, height });
    } finally {
      await act(() => renderer?.unmount());
      warning.mockRestore();
    }
  },
);
