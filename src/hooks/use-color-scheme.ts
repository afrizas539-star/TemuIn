import { useColorScheme as useRNColorScheme } from 'react-native';

import { useOptionalAppPreferences } from '@/context/AppPreferencesContext';

export function useColorScheme() {
  const systemScheme = useRNColorScheme();
  const prefs = useOptionalAppPreferences();
  return prefs ? prefs.resolvedTheme : systemScheme;
}
