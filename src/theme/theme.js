import { MD3DarkTheme as DefaultTheme } from 'react-native-paper';

export const theme = {
  ...DefaultTheme,
  dark: true,
  colors: {
    ...DefaultTheme.colors,
    // Tech Neon Theme - Safety Car Tags
    primary: '#00d4ff', // neon-blue
    primaryContainer: '#001a33',
    secondary: '#00ff88', // neon-green
    secondaryContainer: '#001a14',
    tertiary: '#ff0080', // neon-pink
    tertiaryContainer: '#33001a',
    surface: '#0f172a', // tech-900
    surfaceVariant: '#1e293b', // tech-800
    background: '#0a0e1a', // darker tech
    error: '#ff6b35', // neon-orange
    errorContainer: '#330a00',
    onPrimary: '#000000',
    onPrimaryContainer: '#b3eaff',
    onSecondary: '#000000',
    onSecondaryContainer: '#b3ffd9',
    onTertiary: '#ffffff',
    onTertiaryContainer: '#ffb3d9',
    onSurface: '#e2e8f0', // light text
    onSurfaceVariant: '#cbd5e1',
    onError: '#000000',
    onErrorContainer: '#ffccb3',
    onBackground: '#e2e8f0',
    outline: '#334155', // tech-700
    outlineVariant: '#475569', // tech-600
    shadow: '#000000',
    scrim: '#000000',
    inverseSurface: '#e2e8f0',
    inverseOnSurface: '#1e293b',
    inversePrimary: '#003d5c',
    elevation: {
      level0: 'transparent',
      level1: '#0f172a',
      level2: '#1e293b',
      level3: '#334155',
      level4: '#475569',
      level5: '#64748b',
    },
    // Custom tech colors
    neonBlue: '#00d4ff',
    neonGreen: '#00ff88',
    neonPurple: '#a855f7',
    neonPink: '#ff0080',
    neonOrange: '#ff6b35',
    tech900: '#0f172a',
    tech800: '#1e293b',
    tech700: '#334155',
    tech600: '#475569',
    tech500: '#64748b',
    tech400: '#94a3b8',
    tech300: '#cbd5e1',
    tech200: '#e2e8f0',
  },
  roundness: 16,
};