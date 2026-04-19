import type { ColorSchemeName } from 'react-native';

type AppTheme = {
  background: string;
  card: string;
  cardMuted: string;
  border: string;
  text: string;
  textMuted: string;
  textOnPrimary: string;
  primary: string;
  primaryContainer: string;
  error: string;
  errorContainer: string;
  warning: string;
  warningContainer: string;
  outline: string;
  inputBackground: string;
  segmentedBackground: string;
  segmentedActive: string;
  androidCardRadius: number;
  androidInputRadius: number;
};

const androidLight: AppTheme = {
  background: '#ffffff',
  card: '#f8f5f5',
  cardMuted: '#F7F7FA',
  border: '#D1D1D6',
  text: '#111111',
  textMuted: '#636366',
  textOnPrimary: '#FFFFFF',
  primary: '#ff0a0a',
  primaryContainer: '#ffd6d6',
  error: '#f05850',
  errorContainer: '#FFE7E5',
  warning: '#FF9F0A',
  warningContainer: '#FFF1D9',
  outline: '#8E8E93',
  inputBackground: '#FFFFFF',
  segmentedBackground: '#ECECF0',
  segmentedActive: '#FFFFFF',
  androidCardRadius: 20,
  androidInputRadius: 14,
};

const androidDark: AppTheme = {
  background: '#030303',
  card: '#0d0d0e',
  cardMuted: '#1c1c1e',
  border: '#3A3A3C',
  text: '#FFFFFF',
  textMuted: '#AEAEB2',
  textOnPrimary: '#FFFFFF',
  primary: '#ff5f5f',
  primaryContainer: '#5f1d1d',
  error: '#FF453A',
  errorContainer: '#5E2A28',
  warning: '#FF9F0A',
  warningContainer: '#5C4523',
  outline: '#8E8E93',
  inputBackground: '#2C2C2E',
  segmentedBackground: '#2C2C2E',
  segmentedActive: '#3A3A3C',
  androidCardRadius: 20,
  androidInputRadius: 14,
};

const iosLight: AppTheme = {
  background: '#ffffff',
  card: '#f8f5f5',
  cardMuted: '#F7F7FA',
  border: '#D1D1D6',
  text: '#111111',
  textMuted: '#636366',
  textOnPrimary: '#FFFFFF',
  primary: '#ff0a0a',
  primaryContainer: '#ffd6d6',
  error: '#f05850',
  errorContainer: '#FFE7E5',
  warning: '#FF9F0A',
  warningContainer: '#FFF1D9',
  outline: '#8E8E93',
  inputBackground: '#FFFFFF',
  segmentedBackground: '#ECECF0',
  segmentedActive: '#FFFFFF',
  androidCardRadius: 20,
  androidInputRadius: 14,
};

const iosDark: AppTheme = {
  background: '#030303',
  card: '#131314',
  cardMuted: '#2C2C2E',
  border: '#3A3A3C',
  text: '#FFFFFF',
  textMuted: '#AEAEB2',
  textOnPrimary: '#FFFFFF',
  primary: '#ff0a0a',
  primaryContainer: '#5f1d1d',
  error: '#FF453A',
  errorContainer: '#5E2A28',
  warning: '#FF9F0A',
  warningContainer: '#5C4523',
  outline: '#8E8E93',
  inputBackground: '#2C2C2E',
  segmentedBackground: '#2C2C2E',
  segmentedActive: '#3A3A3C',
  androidCardRadius: 20,
  androidInputRadius: 14,
};

export function getAppTheme(colorScheme: ColorSchemeName, platform: string): AppTheme {
  const dark = colorScheme === 'dark';

  if (platform === 'android') {
    return dark ? androidDark : androidLight;
  }

  if (platform === 'ios') {
    return dark ? iosDark : iosLight;
  }

  return dark ? androidDark : androidLight;
}
