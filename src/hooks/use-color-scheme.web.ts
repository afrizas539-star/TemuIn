import { useEffect, useState } from 'react';
import { useColorScheme as useRNColorScheme } from 'react-native';

import { useOptionalAppPreferences } from '@/context/AppPreferencesContext';

/**
 * To support static rendering, this value needs to be re-calculated on the client side for web
 */
export function useColorScheme() {
  const [hasHydrated, setHasHydrated] = useState(false);
  const prefs = useOptionalAppPreferences();

  useEffect(() => {
    const timer = setTimeout(() => {
      setHasHydrated(true);
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  const colorScheme = useRNColorScheme();

  if (hasHydrated) {
    return prefs ? prefs.resolvedTheme : colorScheme;
  }

  return 'light';
}
