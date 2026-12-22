export type ThemePreset = 'light' | 'soft-dark' | 'dark';

export type ThemePalette = {
  ink: string;
  muted: string;
  green: string;
  paleGreen: string;
  paper: string;
  white: string;
  line: string;
  mint: string;
  orange: string;
  paleOrange: string;
  red: string;
};

const lightPalette: ThemePalette = {
  ink: '#102D23',
  muted: '#687C70',
  green: '#126343',
  paleGreen: '#E4F1E8',
  paper: '#F4F8F4',
  white: '#FFFFFF',
  line: '#DCE8DE',
  mint: '#55E3A7',
  orange: '#D3945C',
  paleOrange: '#F8EEE3',
  red: '#C4635D',
};

export const themePalettes: Record<ThemePreset, ThemePalette> = {
  light: lightPalette,
  'soft-dark': {
    ink: '#E8F0EA',
    muted: '#A0B1A6',
    green: '#68CE94',
    paleGreen: '#294838',
    paper: '#1B241F',
    white: '#FFFFFF',
    line: '#39483F',
    mint: '#69D9A2',
    orange: '#E6AC70',
    paleOrange: '#493A2B',
    red: '#E38880',
  },
  dark: {
    ink: '#F0F2F1',
    muted: '#A4AAA7',
    green: '#75D8A0',
    paleGreen: '#22392E',
    paper: '#121514',
    white: '#FFFFFF',
    line: '#343A37',
    mint: '#72D9A3',
    orange: '#E9AF72',
    paleOrange: '#433526',
    red: '#E58B84',
  },
};

let activePalette = lightPalette;

export function setActiveTheme(theme: ThemePreset) {
  activePalette = themePalettes[theme];
}

export function getThemePalette(theme: ThemePreset) {
  return themePalettes[theme];
}

export const palette = new Proxy(lightPalette, {
  get(target, property) {
    if (typeof property === 'string' && property in activePalette) {
      return activePalette[property as keyof ThemePalette];
    }
    return target[property as keyof ThemePalette];
  },
});

const lightSurfaceColors = new Set([
  '#FFFFFF',
  '#FBFCFA',
  '#F4F6F3',
  '#F0F6F1',
  '#F1F4F1',
  '#EEF1EE',
  '#EEF2EE',
  '#E5ECE6',
  '#EDF1ED',
]);

const softSurfaceColors = new Set([
  '#E4F1E8',
  '#E7F3EA',
  '#E8F0EC',
  '#EAF0EA',
  '#F3F0E9',
  '#EAE3D7',
]);

function themedColor(value: string, property: string, theme: ThemePreset) {
  if (theme === 'light') return value;
  const color = value.toUpperCase();
  const colors = themePalettes[theme];

  if (property === 'backgroundColor') {
    if (color === '#F4F8F4') return colors.paper;
    if (lightSurfaceColors.has(color)) return theme === 'dark' ? '#1C201F' : '#26312B';
    if (softSurfaceColors.has(color)) return theme === 'dark' ? '#222A26' : '#2B3830';
    if (color === '#F8EEE3' || color === '#EAE3D7') return colors.paleOrange;
    if (color === '#FBECEB' || color === '#F8E9E7') return theme === 'dark' ? '#462C2A' : '#4B302D';
    if (color === '#126343' || color === '#286B58') return '#176B47';
    if (color === '#7886A6') return '#586986';
  }

  if (property === 'borderColor' || property === 'borderTopColor' || property === 'borderBottomColor') {
    if (color !== '#D3945C' && color !== '#7886A6' && color !== '#C4635D') return colors.line;
  }

  if (property === 'color' || property === 'tintColor') {
    if (color === '#102D23' || color === '#212225' || color === '#2E3135') return colors.ink;
    if (color === '#687C70' || color === '#63766A' || color === '#89968E' || color === '#A0AAA4' || color === '#A3ADA7') return colors.muted;
    if (color === '#126343' || color === '#286B58') return colors.green;
    if (color === '#D3945C' || color === '#94643B' || color === '#9B7146') return colors.orange;
    if (color === '#C4635D' || color === '#A44F49') return colors.red;
    if (color === '#0274DF' || color === '#3C87F7' || color === '#3C9FFE') return '#86B8FF';
    if (color === '#FFFFFF') return '#FFFFFF';
    if (color === '#7886A6') return '#AAB6D2';
  }

  if (property === 'backgroundColor' && lightSurfaceColors.has(color)) return colors.paper;
  return value;
}

function transformStyle(value: unknown, theme: ThemePreset, property = ''): unknown {
  if (Array.isArray(value)) return value.map((item) => transformStyle(item, theme, property));
  if (!value || typeof value !== 'object') {
    return typeof value === 'string' && property.toLowerCase().includes('color')
      ? themedColor(value, property, theme)
      : value;
  }
  return Object.fromEntries(
    Object.entries(value).map(([key, child]) => [key, transformStyle(child, theme, key)]),
  );
}

export function applyThemeStyles<T extends Record<string, object>>(styles: T, theme: ThemePreset): T {
  return Object.fromEntries(
    Object.entries(styles).map(([key, style]) => [key, transformStyle(style, theme)]),
  ) as T;
}
