import {Children,isValidElement,type ReactNode} from 'react';
import {CaptainFixtureCard} from './CaptainFixtureCard';
import type {LeagueFixture} from '@/features/club/fixtureTypes';
import {lightColors,darkColors} from '@/styles/colors';
const mockNavigate=jest.fn();let mockColors=lightColors;
jest.mock('@react-navigation/native',()=>({useNavigation:()=>({navigate:mockNavigate})}));
jest.mock('@/styles',()=>({...jest.requireActual('@/styles'),useTheme:()=>({colors:mockColors})}));
type Props={children?:ReactNode;accessibilityRole?:string;onPress?:()=>void};
function props(n:ReactNode):Props[]{return Children.toArray(n).flatMap(c=>isValidElement<Props>(c)?[c.props,...props(c.props.children)]:[]);}
test.each([lightColors,darkColors])('the whole card is tappable and uses real fixture metadata in either theme',colors=>{
  mockColors=colors;
  const f={id:'fixture',teamName:'Team A',opponent:'Visitors',is_home:true,venue:'Hall',starts_at:'2030-11-09T19:30:00Z',timezone:'Europe/London',status:'scheduled',workflow_stage:'draft',expected_boards:4} as LeagueFixture;
  const targets=props(CaptainFixtureCard({fixture:f})).filter(p=>p.accessibilityRole==='button');
  expect(targets).toHaveLength(1);targets[0].onPress!();
  expect(mockNavigate).toHaveBeenCalledWith('Fixture',{fixtureId:'fixture',manage:true});
});
