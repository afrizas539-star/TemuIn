import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import { AppRadius, Colors, Spacing, Typography } from '@/constants/theme';
import {
  CatalogFilterType,
  ThemeMode,
  useAppPreferences,
} from '@/context/AppPreferencesContext';
import { useCampusData } from '@/context/CampusDataContext';

interface PreferencesCardProps {
  showFilterPreference?: boolean;
}

const THEME_OPTIONS: { value: ThemeMode; label: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { value: 'light', label: 'Terang', icon: 'sunny-outline' },
  { value: 'dark', label: 'Gelap', icon: 'moon-outline' },
  { value: 'system', label: 'Sistem', icon: 'phone-portrait-outline' },
];

const FILTER_OPTIONS: { value: CatalogFilterType; label: string }[] = [
  { value: 'all', label: 'Semua' },
  { value: 'found', label: 'Temuan' },
  { value: 'lost', label: 'Hilang' },
];

export const PreferencesCard: React.FC<PreferencesCardProps> = ({
  showFilterPreference = true,
}) => {
  const {
    preferences,
    resolvedTheme,
    isLoadingPreferences,
    storageError,
    setThemeMode,
    setPreferredFilterType,
    resetPreferences,
    retryHydration,
    clearStorageError,
  } = useAppPreferences();
  const { appState, lastSyncedAt } = useCampusData();
  const palette = Colors[resolvedTheme];

  const syncLabel = lastSyncedAt
    ? lastSyncedAt.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
    : 'Belum sinkron';

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: palette.surface,
          borderColor: palette.border,
        },
      ]}
    >
      <View style={styles.headerRow}>
        <Text style={[styles.cardTitle, { color: palette.text }]}>Preferensi Tampilan</Text>
        <TouchableOpacity
          onPress={() => {
            resetPreferences().catch(() => {});
          }}
          hitSlop={8}
          activeOpacity={0.7}
        >
          <Text style={[styles.resetText, { color: palette.primary }]}>Atur Ulang</Text>
        </TouchableOpacity>
      </View>

      {isLoadingPreferences && (
        <View style={[styles.infoBanner, { backgroundColor: palette.surfaceMuted }]}>
          <ActivityIndicator size="small" color={palette.primary} />
          <Text style={[styles.infoBannerText, { color: palette.textSecondary }]}>
            Memulihkan preferensi tersimpan...
          </Text>
        </View>
      )}

      {storageError ? (
        <View
          style={[
            styles.errorBanner,
            { backgroundColor: palette.dangerLight, borderColor: palette.danger },
          ]}
        >
          <Ionicons name="alert-circle-outline" size={16} color={palette.danger} />
          <Text style={[styles.errorText, { color: palette.danger }]}>{storageError}</Text>
          <View style={styles.errorActions}>
            <TouchableOpacity
              onPress={() => {
                retryHydration().catch(() => {});
              }}
              hitSlop={6}
            >
              <Text style={[styles.errorActionText, { color: palette.primary }]}>Coba Lagi</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={clearStorageError} hitSlop={6}>
              <Text style={[styles.errorActionText, { color: palette.textSecondary }]}>Tutup</Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : null}

      {/* Tema Aplikasi */}
      <Text style={[styles.fieldLabel, { color: palette.textSecondary }]}>Tema Aplikasi</Text>
      <View style={styles.optionRow}>
        {THEME_OPTIONS.map((option) => {
          const active = preferences.themeMode === option.value;
          return (
            <TouchableOpacity
              key={option.value}
              activeOpacity={0.75}
              onPress={() => {
                setThemeMode(option.value).catch(() => {});
              }}
              style={[
                styles.optionBtn,
                {
                  backgroundColor: active ? palette.primaryLight : palette.surfaceMuted,
                  borderColor: active ? palette.primary : palette.border,
                },
              ]}
            >
              <Ionicons
                name={option.icon}
                size={15}
                color={active ? palette.primary : palette.textSecondary}
              />
              <Text
                style={[
                  styles.optionLabel,
                  { color: active ? palette.primary : palette.textSecondary },
                  active && styles.optionLabelActive,
                ]}
              >
                {option.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Filter Katalog Bawaan */}
      {showFilterPreference && (
        <>
          <Text
            style={[
              styles.fieldLabel,
              { color: palette.textSecondary, marginTop: Spacing.three },
            ]}
          >
            Filter Katalog Awal
          </Text>
          <View style={styles.optionRow}>
            {FILTER_OPTIONS.map((option) => {
              const active = preferences.preferredFilterType === option.value;
              return (
                <TouchableOpacity
                  key={option.value}
                  activeOpacity={0.75}
                  onPress={() => {
                    setPreferredFilterType(option.value).catch(() => {});
                  }}
                  style={[
                    styles.optionBtn,
                    {
                      backgroundColor: active ? palette.primaryLight : palette.surfaceMuted,
                      borderColor: active ? palette.primary : palette.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.optionLabel,
                      { color: active ? palette.primary : palette.textSecondary },
                      active && styles.optionLabelActive,
                    ]}
                  >
                    {option.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </>
      )}

      {/* Status Siklus Aplikasi & Sinkronisasi */}
      <View
        style={[
          styles.lifecycleRow,
          { borderTopColor: palette.borderMuted, marginTop: Spacing.three },
        ]}
      >
        <Text style={[styles.lifecycleText, { color: palette.textMuted }]}>
          Status aplikasi: {appState} • Sinkron: {syncLabel}
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: AppRadius.medium,
    padding: Spacing.three,
    borderWidth: 1,
    marginBottom: Spacing.four,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.two,
  },
  cardTitle: {
    fontSize: Typography.size.subtitle,
    fontWeight: '700',
  },
  resetText: {
    fontSize: Typography.size.caption,
    fontWeight: '600',
  },
  infoBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    padding: Spacing.two,
    borderRadius: AppRadius.small,
    marginBottom: Spacing.two,
  },
  infoBannerText: {
    fontSize: Typography.size.caption,
  },
  errorBanner: {
    borderWidth: 1,
    borderRadius: AppRadius.small,
    padding: Spacing.two,
    marginBottom: Spacing.two,
    gap: Spacing.one,
  },
  errorText: {
    fontSize: Typography.size.caption,
    fontWeight: '600',
  },
  errorActions: {
    flexDirection: 'row',
    gap: Spacing.three,
    marginTop: Spacing.one,
  },
  errorActionText: {
    fontSize: Typography.size.caption,
    fontWeight: '700',
  },
  fieldLabel: {
    fontSize: Typography.size.caption,
    fontWeight: '600',
    marginBottom: Spacing.two,
  },
  optionRow: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  optionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 9,
    borderRadius: AppRadius.small,
    borderWidth: 1,
  },
  optionLabel: {
    fontSize: Typography.size.caption,
    fontWeight: '600',
  },
  optionLabelActive: {
    fontWeight: '700',
  },
  lifecycleRow: {
    borderTopWidth: 1,
    paddingTop: Spacing.two,
  },
  lifecycleText: {
    fontSize: Typography.size.caption,
  },
});
