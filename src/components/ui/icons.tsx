// Line icons from the approved design, drawn on a 20×20 (or 18×18) grid.
// Every icon inherits its colour from the `color` prop.

import Svg, { Circle, Path, Rect } from 'react-native-svg';

interface IconProps {
  color: string;
  size?: number;
}

export function CameraIcon({ color, size = 19 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 20 20" fill="none" stroke={color} strokeWidth={1.5}>
      <Rect x={2.2} y={5.2} width={15.6} height={11.6} rx={2.4} />
      <Circle cx={10} cy={11} r={3.1} />
      <Path d="M7 5.2 8.2 3h3.6l1.2 2.2" />
    </Svg>
  );
}

export function PlusIcon({ color, size = 20 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 20 20" fill="none" stroke={color} strokeWidth={1.7} strokeLinecap="round">
      <Path d="M10 4v12M4 10h12" />
    </Svg>
  );
}

export function SettingsIcon({ color, size = 19 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 20 20" fill="none" stroke={color} strokeWidth={1.5}>
      <Circle cx={10} cy={10} r={2.6} />
      <Path d="M10 2.6v2M10 15.4v2M2.6 10h2M15.4 10h2M4.8 4.8l1.4 1.4M13.8 13.8l1.4 1.4M15.2 4.8l-1.4 1.4M6.2 13.8l-1.4 1.4" />
    </Svg>
  );
}

export function ShareIcon({ color, size = 17 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 20 20" fill="none" stroke={color} strokeWidth={1.6} strokeLinecap="round">
      <Path d="M10 13V3" />
      <Path d="M6.5 6.2 10 2.7l3.5 3.5" />
      <Path d="M4.5 11v6h11v-6" />
    </Svg>
  );
}

export function FlashIcon({ color, size = 18 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 20 20" fill="none" stroke={color} strokeWidth={1.5} strokeLinejoin="round">
      <Path d="M11.5 2.5 5.5 11h4l-1 6.5 6-8.5h-4z" />
    </Svg>
  );
}

export function CheckIcon({ color, size = 10 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 12 12" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round">
      <Path d="M2.5 6.3 4.8 8.6 9.5 3.9" />
    </Svg>
  );
}

export function ClockIcon({ color, size = 20 }: IconProps) {
  return <Svg width={size} height={size} viewBox="0 0 20 20" fill="none" stroke={color} strokeWidth={1.5} strokeLinecap="round">
    <Circle cx={10} cy={10} r={7} />
    <Path d="M10 5.5V10l3 2" />
  </Svg>;
}

export function LockIcon({color,size=20}:IconProps){
  return <Svg width={size} height={size} viewBox="0 0 20 20" fill="none" stroke={color} strokeWidth={1.5}>
    <Rect x={4} y={9} width={12} height={9} rx={2}/><Path d="M6 9V6a4 4 0 0 1 8 0v3M10 12v3"/>
  </Svg>;
}

export function CloseIcon({ color, size = 20 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 20 20" fill="none" stroke={color} strokeWidth={1.6} strokeLinecap="round">
      <Path d="M5 5l10 10M15 5 5 15" />
    </Svg>
  );
}

// Move navigation ------------------------------------------------------------

export function FirstMoveIcon({ color, size = 15 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 18 18" fill="none" stroke={color} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M13 4 7.5 9l5.5 5" />
      <Path d="M5 4v10" />
    </Svg>
  );
}

export function PreviousMoveIcon({ color, size = 19 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 18 18" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M11.5 3.5 6 9l5.5 5.5" />
    </Svg>
  );
}

export function NextMoveIcon({ color, size = 19 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 18 18" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M6.5 3.5 12 9l-5.5 5.5" />
    </Svg>
  );
}

export function LastMoveIcon({ color, size = 15 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 18 18" fill="none" stroke={color} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M5 4l5.5 5L5 14" />
      <Path d="M13 4v10" />
    </Svg>
  );
}

// Tab bar --------------------------------------------------------------------

export function HomeIcon({ color, size = 20 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 20 20" fill="none" stroke={color} strokeWidth={1.6} strokeLinejoin="round">
      <Path d="M3.2 8.6 10 3.4l6.8 5.2V16a1 1 0 0 1-1 1h-4v-5H8.2v5h-4a1 1 0 0 1-1-1z" />
    </Svg>
  );
}

export function GamesIcon({ color, size = 20 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 20 20" fill="none" stroke={color} strokeWidth={1.5}>
      <Rect x={3.2} y={3.2} width={13.6} height={13.6} rx={2} />
      <Path d="M3.2 10h13.6M10 3.2v13.6" strokeWidth={1.2} />
      <Rect x={3.2} y={3.2} width={6.8} height={6.8} fill={color} opacity={0.18} stroke="none" />
      <Rect x={10} y={10} width={6.8} height={6.8} fill={color} opacity={0.18} stroke="none" />
    </Svg>
  );
}

export function ClubIcon({ color, size = 20 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 20 20" fill="none" stroke={color} strokeWidth={1.5}>
      <Circle cx={7.4} cy={7.6} r={2.7} />
      <Circle cx={13.6} cy={8.4} r={2.1} />
      <Path d="M2.8 16.4c.5-2.4 2.3-3.8 4.6-3.8s4.1 1.4 4.6 3.8" />
      <Path d="M13.2 12.8c2 .1 3.4 1.4 3.8 3.6" />
    </Svg>
  );
}

export function DiscoverIcon({ color, size = 20 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 20 20" fill="none" stroke={color} strokeWidth={1.6} strokeLinecap="round">
      <Circle cx={9} cy={9} r={5.6} />
      <Path d="M13.2 13.2 17 17" />
    </Svg>
  );
}

export function ProfileIcon({ color, size = 20 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 20 20" fill="none" stroke={color} strokeWidth={1.5}>
      <Circle cx={10} cy={7.2} r={3} />
      <Path d="M4.2 16.8c.6-3 2.9-4.6 5.8-4.6s5.2 1.6 5.8 4.6" />
    </Svg>
  );
}

export type IconComponent = (props: IconProps) => React.JSX.Element;

export function CalendarIcon({ color, size = 20 }: IconProps) {
  return <Svg width={size} height={size} viewBox="0 0 20 20" fill="none" stroke={color} strokeWidth={1.6} strokeLinecap="round">
    <Rect x={3} y={4} width={14} height={13} rx={2}/><Path d="M6 2v4M14 2v4M3 8h14M6 11h2M11 11h2M6 14h2"/>
  </Svg>;
}
export function EventsIcon({ color, size = 20 }: IconProps) {
  return <Svg width={size} height={size} viewBox="0 0 20 20" fill="none" stroke={color} strokeWidth={1.6} strokeLinejoin="round">
    <Path d="M3 8h4l9-4v12l-9-4H3zM6 12l1 5h3l-2-5"/>
  </Svg>;
}
export function MoreIcon({ color, size = 20 }: IconProps) {
  return <Svg width={size} height={size} viewBox="0 0 20 20" fill={color}><Circle cx={4} cy={10} r={1.5}/><Circle cx={10} cy={10} r={1.5}/><Circle cx={16} cy={10} r={1.5}/></Svg>;
}
