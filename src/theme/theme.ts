import { DefaultTheme } from 'react-native-paper';

export const theme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    primary: '#1e3a8a', // Blue 800
    primaryContainer: '#3b82f6', // Blue 500
    secondary: '#0f766e', // Teal 700
    secondaryContainer: '#14b8a6', // Teal 500
    tertiary: '#dc2626', // Red 600
    tertiaryContainer: '#ef4444', // Red 500
    surface: '#ffffff',
    surfaceVariant: '#f8fafc', // Slate 50
    background: '#ffffff',
    error: '#dc2626', // Red 600
    errorContainer: '#fecaca', // Red 200
    onPrimary: '#ffffff',
    onSecondary: '#ffffff',
    onSurface: '#1e293b', // Slate 800
    onSurfaceVariant: '#64748b', // Slate 500
    onBackground: '#1e293b', // Slate 800
    outline: '#cbd5e1', // Slate 300
    outlineVariant: '#e2e8f0', // Slate 200
    shadow: '#000000',
    scrim: '#000000',
    inverseSurface: '#1e293b', // Slate 800
    inverseOnSurface: '#f1f5f9', // Slate 100
    inversePrimary: '#60a5fa', // Blue 400
    elevation: {
      level0: 'transparent',
      level1: '#f8fafc', // Slate 50
      level2: '#f1f5f9', // Slate 100
      level3: '#e2e8f0', // Slate 200
      level4: '#cbd5e1', // Slate 300
      level5: '#94a3b8', // Slate 400
    },
    // Custom colors for aviation theme
    success: '#059669', // Emerald 600
    successContainer: '#d1fae5', // Emerald 100
    warning: '#d97706', // Amber 600
    warningContainer: '#fef3c7', // Amber 100
    info: '#0284c7', // Sky 600
    infoContainer: '#e0f2fe', // Sky 50
    // Risk level colors
    riskLow: '#059669', // Emerald 600
    riskMedium: '#d97706', // Amber 600
    riskHigh: '#dc2626', // Red 600
    riskCritical: '#7c2d12', // Red 900
  },
  roundness: 8,
};

export const darkTheme = {
  ...theme,
  dark: true,
  colors: {
    ...theme.colors,
    primary: '#60a5fa', // Blue 400
    primaryContainer: '#1e40af', // Blue 700
    secondary: '#5eead4', // Teal 300
    secondaryContainer: '#0f766e', // Teal 700
    surface: '#1e293b', // Slate 800
    surfaceVariant: '#334155', // Slate 700
    background: '#0f172a', // Slate 900
    onPrimary: '#1e3a8a', // Blue 800
    onSecondary: '#0f766e', // Teal 700
    onSurface: '#f1f5f9', // Slate 100
    onSurfaceVariant: '#94a3b8', // Slate 400
    onBackground: '#f1f5f9', // Slate 100
    outline: '#475569', // Slate 600
    outlineVariant: '#334155', // Slate 700
    elevation: {
      level0: 'transparent',
      level1: '#334155', // Slate 700
      level2: '#475569', // Slate 600
      level3: '#64748b', // Slate 500
      level4: '#94a3b8', // Slate 400
      level5: '#cbd5e1', // Slate 300
    },
  },
};