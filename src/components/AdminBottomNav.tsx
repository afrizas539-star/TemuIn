import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React from 'react';
import {
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Typography } from '@/constants/theme';
import { useCampusData } from '@/context/CampusDataContext';
import { useTheme } from '@/hooks/use-theme';

export type AdminTabKey = 'dashboard' | 'reports' | 'items' | 'create' | 'claims' | 'profile';

interface AdminBottomNavProps {
  activeTab: AdminTabKey;
}

export const AdminBottomNav: React.FC<AdminBottomNavProps> = ({ activeTab }) => {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { claims, items } = useCampusData();
  const palette = useTheme();

  const pendingClaimsCount = claims.filter(
    (c) => c.status === 'Menunggu Verifikasi'
  ).length;
  const pendingReportsCount = items.filter(
    (i) => i.type === 'lost' && i.verificationStatus === 'Menunggu Verifikasi'
  ).length;

  const tabs: {
    id: AdminTabKey;
    label: string;
    iconOutline: keyof typeof Ionicons.glyphMap;
    iconFilled: keyof typeof Ionicons.glyphMap;
    route: string;
    badge?: number;
  }[] = [
    {
      id: 'dashboard',
      label: 'Beranda',
      iconOutline: 'grid-outline',
      iconFilled: 'grid',
      route: '/admin/dashboard',
    },
    {
      id: 'reports',
      label: 'Laporan',
      iconOutline: 'document-text-outline',
      iconFilled: 'document-text',
      route: '/admin/reports',
      badge: pendingReportsCount > 0 ? pendingReportsCount : undefined,
    },
    {
      id: 'items',
      label: 'Barang',
      iconOutline: 'cube-outline',
      iconFilled: 'cube',
      route: '/admin/items',
    },
    {
      id: 'claims',
      label: 'Klaim',
      iconOutline: 'shield-checkmark-outline',
      iconFilled: 'shield-checkmark',
      route: '/admin/claims',
      badge: pendingClaimsCount > 0 ? pendingClaimsCount : undefined,
    },
    {
      id: 'profile',
      label: 'Profil',
      iconOutline: 'person-outline',
      iconFilled: 'person',
      route: '/admin/profile',
    },
  ];

  return (
    <View
      style={[
        styles.navContainer,
        {
          backgroundColor: palette.surface,
          borderTopColor: palette.border,
          paddingBottom: Math.max(insets.bottom, Platform.OS === 'android' ? 12 : 8),
        },
      ]}
    >
      <View style={styles.tabRow}>
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <TouchableOpacity
              key={tab.id}
              activeOpacity={0.7}
              onPress={() => {
                if (!isActive) {
                  router.replace(tab.route as any);
                }
              }}
              style={styles.tabButton}
            >
              <View style={styles.iconContainer}>
                <Ionicons
                  name={isActive ? tab.iconFilled : tab.iconOutline}
                  size={21}
                  color={isActive ? palette.primary : palette.textSecondary}
                />
                {tab.badge !== undefined && (
                  <View style={[styles.badge, { backgroundColor: palette.danger }]}>
                    <Text style={[styles.badgeText, { color: palette.onPrimary }]}>
                      {tab.badge}
                    </Text>
                  </View>
                )}
              </View>
              <Text
                style={[
                  styles.tabLabel,
                  { color: isActive ? palette.primary : palette.textSecondary },
                  isActive && styles.tabLabelActive,
                ]}
                numberOfLines={1}
              >
                {tab.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  navContainer: {
    borderTopWidth: 1,
    paddingTop: 8,
  },
  tabRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
  },
  tabButton: {
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
    paddingVertical: 4,
  },
  iconContainer: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabLabel: {
    fontSize: Typography.size.caption - 1,
    fontWeight: '500',
    marginTop: 4,
  },
  tabLabelActive: {
    fontWeight: '700',
  },
  badge: {
    position: 'absolute',
    top: -4,
    right: -10,
    borderRadius: 9,
    minWidth: 17,
    height: 17,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '700',
  },
});
