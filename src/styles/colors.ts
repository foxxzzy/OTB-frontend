// Slate foundations, neutral primary actions and copper identity/selection.
// Legacy accent names remain aliases of primary so existing actions stay neutral.

export interface ColorPalette {
  /** Screen background. */
  background: string;
  /** Raised surfaces such as inputs and map pins. */
  surface: string;
  /** Primary text. */
  ink: string;
  /** Secondary text and icons. */
  inkSecondary: string;
  /** Tertiary text: metadata, captions, placeholders. */
  muted: string;
  /** Standard border. */
  hairline: string;
  /** Faint divider between list rows. */
  hairlineFaint: string;
  primary: string;
  primaryPressed: string;
  onPrimary: string;
  secondary: string;
  copper: string;
  copperTint: string;
  copperPressed: string;
  onCopper: string;
  tabActive: string;
  tabInactive: string;
  focus: string;
  selection: string;
  /** AA companions for small text; palette swatches remain available for icons/fills. */
  textMuted: string;
  warningText: string;
  lossText: string;
  destructive: string;
  onDestructive: string;
  onWin: string;
  onLoss: string;
  accent: string;
  accentPressed: string;
  accentTint: string;
  /** Highlight used for the current move and the board's last-move squares. */
  accentSoft: string;
  /** Text/icons placed on top of `accent`. */
  onAccent: string;
  warning: string;
  win: string;
  loss: string;
  /** Neutral fill for chips, segmented controls and avatars. */
  chip: string;
  boardLight: string;
  boardDark: string;
  /** Backdrop behind bottom sheets. */
  scrim: string;
  /** Fixed swatches for the White / Black colour markers. */
  whitePiece: string;
  blackPiece: string;
  /** The camera screen is always dark, regardless of theme. */
  camera: {
    background: string;
    viewfinder: string;
    text: string;
    textMuted: string;
    border: string;
    accent: string;
  };
}

const lightBrand = {
  primary: '#37424D', primaryPressed: '#29333D', onPrimary: '#FFFFFF',
  secondary: '#BCC8D0', copper: '#985D42', copperTint: '#F6EFEB', copperPressed: '#7E4C35', onCopper: '#FFFFFF',
};
const darkBrand = {
  primary: '#C7D1DB', primaryPressed: '#AFBECC', onPrimary: '#161B20',
  secondary: '#8395A5', copper: '#E0A27D', copperTint: 'rgba(224,162,125,0.12)', copperPressed: '#CD916C', onCopper: '#161B20',
};

const camera = {
  accent:darkBrand.copper,
  background: '#0B0A08',
  viewfinder: '#17150F',
  text: '#F5F2EA',
  textMuted: 'rgba(245,242,234,0.6)',
  border: 'rgba(245,242,234,0.3)',
};

export const lightColors: ColorPalette = {
  ...lightBrand,
  tabActive:lightBrand.copper, tabInactive:'#666B6F', focus:lightBrand.copper, selection:'rgba(152,93,66,0.16)',
  onWin:'#FFFFFF',onLoss:'#000000',
  textMuted:'#666B6F', warningText:'#8B5B16', lossText:'#A84136', destructive:'#A84136', onDestructive:'#FFFFFF',
  background: '#F4F2EC',
  surface: '#FAF9F6',
  ink: '#22282D',
  inkSecondary: '#5F666C',
  muted: '#777A7B',
  hairline: '#DCDAD6',
  hairlineFaint: '#E8E6E1',
  accent: lightBrand.primary,
  accentPressed: lightBrand.primaryPressed,
  accentTint: '#E8EBED',
  accentSoft: 'rgba(55,66,77,0.18)',
  onAccent: lightBrand.onPrimary,
  warning: '#B77A22',
  win: '#2F7A5A',
  loss: '#C4574A',
  chip: '#EAE8E3',
  boardLight: '#E9DFCB',
  boardDark: '#A98C6B',
  scrim: 'rgba(12,11,9,0.38)',
  whitePiece: '#FBF7EE',
  blackPiece: '#25221B',
  camera,
};

export const darkColors: ColorPalette = {
  ...darkBrand,
  tabActive:darkBrand.copper, tabInactive:'#A3ADB5', focus:darkBrand.copper, selection:'rgba(224,162,125,0.22)',
  onWin:darkBrand.onPrimary,onLoss:darkBrand.onPrimary,
  textMuted:'#A3ADB5', warningText:'#DFA74A', lossText:'#E0756A', destructive:'#E0756A', onDestructive:darkBrand.onPrimary,
  background: '#121417',
  surface: '#202329',
  ink: '#F0F1F3',
  inkSecondary: '#A3ADB5',
  muted: '#A3ADB5',
  hairline: '#373C43',
  hairlineFaint: '#2D3239',
  accent: darkBrand.primary,
  accentPressed: darkBrand.primaryPressed,
  accentTint: 'rgba(199,209,219,0.10)',
  accentSoft: 'rgba(199,209,219,0.28)',
  onAccent: darkBrand.onPrimary,
  warning: '#DFA74A',
  win: '#5FB58C',
  loss: '#E0756A',
  chip: '#2B3037',
  boardLight: '#E4D9C3',
  boardDark: '#9D8062',
  scrim: 'rgba(12,11,9,0.55)',
  whitePiece: '#FBF7EE',
  blackPiece: '#25221B',
  camera,
};
