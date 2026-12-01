export interface ThemeColors {
  bg: string;
  card: string;
  in: string;
  ink: string;
  mute: string;
  line: string;
  clay: string;
  clayDark: string;
  on: string;
  err: string;
  signGreen: string;
  signRed: string;
  signBlue: string;
  shadow: string;
}

export const LIGHT_THEME: ThemeColors = {
  bg: '#F5F4ED',
  card: '#FFFFFF',
  in: '#FBFAF6',
  ink: '#141413',
  mute: '#6B6A63',
  line: '#E3E0D3',
  clay: '#D97757',
  clayDark: '#C15F3C',
  on: '#FFFFFF',
  err: '#B3261E',
  signGreen: '#00843D',
  signRed: '#C8102E',
  signBlue: '#0057B8',
  shadow: 'rgba(20, 20, 19, 0.08)',
};

export const DARK_THEME: ThemeColors = {
  bg: '#1F1E1D',
  card: '#2B2A28',
  in: '#34322E',
  ink: '#F5F4ED',
  mute: '#B0AEA5',
  line: '#3E3C38',
  clay: '#D97757',
  clayDark: '#C15F3C',
  on: '#FFFFFF',
  err: '#F2B8B5',
  signGreen: '#00843D',
  signRed: '#C8102E',
  signBlue: '#0057B8',
  shadow: 'rgba(0, 0, 0, 0.4)',
};

export const getThemeColors = (isDark: boolean): ThemeColors =>
  isDark ? DARK_THEME : LIGHT_THEME;

