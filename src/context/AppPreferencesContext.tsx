import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { useColorScheme as useRNColorScheme } from 'react-native';

import { CAMPUS_CATEGORIES } from '@/constants/initialData';
import { localStorage } from '@/services/storage/localStorage';

export type ThemeMode = 'light' | 'dark' | 'system';
export type CatalogFilterType = 'all' | 'found' | 'lost';

export interface AppPreferences {
  themeMode: ThemeMode;
  preferredFilterType: CatalogFilterType;
  preferredCategory: string;
}

export const APP_PREFERENCES_STORAGE_KEY = '@temuin:app_preferences_v1';

export const DEFAULT_APP_PREFERENCES: AppPreferences = {
  themeMode: 'light',
  preferredFilterType: 'all',
  preferredCategory: 'Semua',
};

const VALID_THEME_MODES: readonly ThemeMode[] = ['light', 'dark', 'system'];
const VALID_FILTER_TYPES: readonly CatalogFilterType[] = ['all', 'found', 'lost'];

/**
 * Validasi dan sanitasi data preferensi hasil baca AsyncStorage.
 * Hanya mengambil field non-sensitif yang diizinkan dan mengabaikan nilai rusak.
 */
export function sanitizeAppPreferences(raw: unknown): AppPreferences {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_APP_PREFERENCES };
  }

  const candidate = raw as Partial<AppPreferences>;

  const themeMode: ThemeMode = VALID_THEME_MODES.includes(candidate.themeMode as ThemeMode)
    ? (candidate.themeMode as ThemeMode)
    : DEFAULT_APP_PREFERENCES.themeMode;

  const preferredFilterType: CatalogFilterType = VALID_FILTER_TYPES.includes(
    candidate.preferredFilterType as CatalogFilterType
  )
    ? (candidate.preferredFilterType as CatalogFilterType)
    : DEFAULT_APP_PREFERENCES.preferredFilterType;

  const preferredCategory =
    typeof candidate.preferredCategory === 'string' &&
    CAMPUS_CATEGORIES.includes(candidate.preferredCategory)
      ? candidate.preferredCategory
      : DEFAULT_APP_PREFERENCES.preferredCategory;

  return {
    themeMode,
    preferredFilterType,
    preferredCategory,
  };
}

export interface AppPreferencesContextType {
  preferences: AppPreferences;
  resolvedTheme: 'light' | 'dark';
  isLoadingPreferences: boolean;
  isHydrated: boolean;
  storageError: string | null;
  setThemeMode: (mode: ThemeMode) => Promise<boolean>;
  setPreferredFilterType: (filterType: CatalogFilterType) => Promise<boolean>;
  setPreferredCategory: (category: string) => Promise<boolean>;
  resetPreferences: () => Promise<boolean>;
  retryHydration: () => Promise<void>;
  clearStorageError: () => void;
}

const AppPreferencesContext = createContext<AppPreferencesContextType | undefined>(undefined);

export const AppPreferencesProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const systemColorScheme = useRNColorScheme();
  const [preferences, setPreferences] = useState<AppPreferences>(DEFAULT_APP_PREFERENCES);
  const [isLoadingPreferences, setIsLoadingPreferences] = useState<boolean>(true);
  const [isHydrated, setIsHydrated] = useState<boolean>(false);
  const [storageError, setStorageError] = useState<string | null>(null);

  const preferencesRef = useRef<AppPreferences>(DEFAULT_APP_PREFERENCES);

  const applyLoadedResult = useCallback(
    (result: Awaited<ReturnType<typeof localStorage.getObjectSafe<unknown>>>) => {
      if (!result.ok) {
        setStorageError(
          result.error || 'Gagal memuat preferensi tersimpan. Menggunakan pengaturan bawaan.'
        );
        preferencesRef.current = DEFAULT_APP_PREFERENCES;
        setPreferences(DEFAULT_APP_PREFERENCES);
      } else if (result.data) {
        const sanitized = sanitizeAppPreferences(result.data);
        preferencesRef.current = sanitized;
        setPreferences(sanitized);
        setStorageError(null);
      } else {
        preferencesRef.current = DEFAULT_APP_PREFERENCES;
        setPreferences(DEFAULT_APP_PREFERENCES);
        setStorageError(null);
      }

      setIsHydrated(true);
      setIsLoadingPreferences(false);
    },
    []
  );

  const hydratePreferences = useCallback(async () => {
    setIsLoadingPreferences(true);
    setStorageError(null);
    const result = await localStorage.getObjectSafe<unknown>(APP_PREFERENCES_STORAGE_KEY);
    applyLoadedResult(result);
  }, [applyLoadedResult]);

  useEffect(() => {
    let mounted = true;
    localStorage.getObjectSafe<unknown>(APP_PREFERENCES_STORAGE_KEY).then((result) => {
      if (mounted) {
        applyLoadedResult(result);
      }
    });
    return () => {
      mounted = false;
    };
  }, [applyLoadedResult]);

  const persistPreferences = useCallback(async (next: AppPreferences): Promise<boolean> => {
    preferencesRef.current = next;
    setPreferences(next);
    setStorageError(null);

    const saveResult = await localStorage.setObjectSafe(APP_PREFERENCES_STORAGE_KEY, next);
    if (!saveResult.ok) {
      setStorageError(
        saveResult.error || 'Gagal menyimpan preferensi ke penyimpanan lokal perangkat.'
      );
      return false;
    }

    return true;
  }, []);

  const setThemeMode = useCallback(
    async (mode: ThemeMode): Promise<boolean> => {
      const next: AppPreferences = {
        ...preferencesRef.current,
        themeMode: mode,
      };
      return persistPreferences(next);
    },
    [persistPreferences]
  );

  const setPreferredFilterType = useCallback(
    async (filterType: CatalogFilterType): Promise<boolean> => {
      const next: AppPreferences = {
        ...preferencesRef.current,
        preferredFilterType: filterType,
      };
      return persistPreferences(next);
    },
    [persistPreferences]
  );

  const setPreferredCategory = useCallback(
    async (category: string): Promise<boolean> => {
      const safeCategory = CAMPUS_CATEGORIES.includes(category)
        ? category
        : DEFAULT_APP_PREFERENCES.preferredCategory;
      const next: AppPreferences = {
        ...preferencesRef.current,
        preferredCategory: safeCategory,
      };
      return persistPreferences(next);
    },
    [persistPreferences]
  );

  const resetPreferences = useCallback(async (): Promise<boolean> => {
    return persistPreferences({ ...DEFAULT_APP_PREFERENCES });
  }, [persistPreferences]);

  const clearStorageError = useCallback(() => {
    setStorageError(null);
  }, []);

  const resolvedTheme: 'light' | 'dark' =
    preferences.themeMode === 'system'
      ? systemColorScheme === 'dark'
        ? 'dark'
        : 'light'
      : preferences.themeMode;

  return (
    <AppPreferencesContext.Provider
      value={{
        preferences,
        resolvedTheme,
        isLoadingPreferences,
        isHydrated,
        storageError,
        setThemeMode,
        setPreferredFilterType,
        setPreferredCategory,
        resetPreferences,
        retryHydration: hydratePreferences,
        clearStorageError,
      }}
    >
      {children}
    </AppPreferencesContext.Provider>
  );
};

export const useAppPreferences = (): AppPreferencesContextType => {
  const context = useContext(AppPreferencesContext);
  if (!context) {
    throw new Error('useAppPreferences harus digunakan di dalam AppPreferencesProvider');
  }
  return context;
};

/**
 * Helper opsional untuk komponen bersama yang dapat dirender di luar/dalam AppPreferencesProvider.
 */
export const useOptionalAppPreferences = (): AppPreferencesContextType | undefined => {
  return useContext(AppPreferencesContext);
};
