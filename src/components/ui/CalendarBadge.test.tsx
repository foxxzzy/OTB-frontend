import { Children, isValidElement } from 'react';
import { CalendarBadge } from './CalendarBadge';
import { lightTheme, darkTheme } from '@/styles/theme';

let mockTheme = lightTheme;
jest.mock('@/styles', () => ({ ...jest.requireActual('@/styles'), useTheme: () => mockTheme }));
test('date cards follow both themes and keep month, day and weekday in reading order', () => {
  for (const theme of [lightTheme, darkTheme]) {
    mockTheme = theme;
    const card = CalendarBadge({ month: 'NOV', day: '5', weekday: 'THU', filled: true });
    expect(card.props.style.backgroundColor).toBe(theme.colors.copperTint);
    expect(Children.toArray(card.props.children).flatMap(child => isValidElement<{ children?: string }>(child) ? [child.props.children] : [])).toEqual(['NOV', '5', 'THU']);
  }
});
