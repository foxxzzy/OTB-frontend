import {Children,isValidElement,type ReactNode} from 'react';
import {FixtureReadinessNotice} from './FixtureReadinessNotice';
import {calculateFixtureReadiness} from '@/features/club/fixtureWorkflow';
import type {LeagueFixture} from '@/features/club/fixtureTypes';
import {lightColors,darkColors} from '@/styles/colors';
let mockColors=lightColors;
jest.mock('@/styles',()=>({...jest.requireActual('@/styles'),useTheme:()=>({colors:mockColors})}));
type Props={children?:ReactNode;color?:string;style?:{borderLeftColor?:string}};
function props(node:ReactNode):Props[]{return Children.toArray(node).flatMap(c=>isValidElement<Props>(c)?[c.props,...props(c.props.children)]:[]);}
function text(node:ReactNode):string{return Children.toArray(node).map(c=>typeof c==='string'||typeof c==='number'?String(c):isValidElement<Props>(c)?text(c.props.children):'').join(' ');}
test.each([lightColors,darkColors])('readiness uses accessible text as well as semantic theme colour',colors=>{
  mockColors=colors;
  const f={status:'scheduled',expected_boards:2} as LeagueFixture;
  const incomplete=FixtureReadinessNotice({fixture:{...f,readiness:calculateFixtureReadiness(f,[])}});
  expect(text(incomplete)).toContain('Needs attention');expect(text(incomplete)).toContain('Ask players if they can play.');
  expect(props(incomplete)[0].style?.borderLeftColor).toBe(colors.loss);
  const ready={...f,readiness:calculateFixtureReadiness(f,[1,2].map(board=>({board,response:'confirmed',confirmation_requested_at:'2030-01-01T00:00:00Z'})))};
  const complete=FixtureReadinessNotice({fixture:ready});
  expect(text(complete)).toContain('Ready');expect(text(complete)).toContain('All 2 boards confirmed.');
  expect(props(complete)[0].style?.borderLeftColor).toBe(colors.win);
  const cancelled=FixtureReadinessNotice({fixture:{...ready,status:'cancelled'}});
  expect(text(cancelled)).toContain('Cancelled');expect(text(cancelled)).not.toContain('confirmed');
  expect(props(cancelled)[0].style?.borderLeftColor).toBe(colors.muted);
});
