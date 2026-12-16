import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import {
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AdminBottomNav, AdminTabKey } from '@/components/AdminBottomNav';
import { AdminHeader } from '@/components/AdminHeader';
import { ConnectionStatus } from '@/components/ConnectionStatus';
import { DashboardLogo } from '@/components/DashboardLogo';
import { ProfileAvatar } from '@/components/ProfileAvatar';
import {
  AppRadius,
  getDashboardLogoMetrics,
  getHeaderTopPadding,
  Spacing,
  Typography,
} from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';
import { useCampusData } from '@/context/CampusDataContext';
import { useTheme } from '@/hooks/use-theme';

interface AdminShellProps {
  activeTab: AdminTabKey;
  title: string;
  subtitle?: string;
  showBack?: boolean;
  rightAction?: React.ReactNode;
  children: React.ReactNode;
}

interface SidebarNavItem {
  id: AdminTabKey;
  label: string;
  iconOutline: keyof typeof Ionicons.glyphMap;
  iconFilled: keyof typeof Ionicons.glyphMap;
  route: string;
  badge?: number;
}

export const AdminShell: React.FC<AdminShellProps> = ({
  activeTab,
  title,
  subtitle,
  showBack = false,
  rightAction,
  children,
}) => {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const palette = useTheme();
  const { adminProfile, logout } = useAuth();
  const { items, claims } = useCampusData();

  const [drawerOpen, setDrawerOpen] = useState(false);

  const isWide = width >= 768;
  const isDesktop = width >= 1024;

  const pendingClaimsCount = claims.filter(
    (c) => c.status === 'Menunggu Verifikasi'
  ).length;
  const pendingReportsCount = items.filter(
    (i) => i.type === 'lost' && i.verificationStatus === 'Menunggu Verifikasi'
  ).length;

  const navItems: SidebarNavItem[] = [
    {
      id: 'dashboard',
      label: 'Dashboard',
      iconOutline: 'grid-outline',
      iconFilled: 'grid',
      route: '/admin/dashboard',
    },
    {
      id: 'reports',
      label: 'Verifikasi Hilang',
      iconOutline: 'document-text-outline',
      iconFilled: 'document-text',
      route: '/admin/reports',
      badge: pendingReportsCount > 0 ? pendingReportsCount : undefined,
    },
    {
      id: 'items',
      label: 'Data Barang',
      iconOutline: 'cube-outline',
      iconFilled: 'cube',
      route: '/admin/items',
    },
    {
      id: 'create',
      label: 'Input Temuan',
      iconOutline: 'add-circle-outline',
      iconFilled: 'add-circle',
      route: '/admin/create',
    },
    {
      id: 'claims',
      label: 'Verifikasi Klaim',
      iconOutline: 'shield-checkmark-outline',
      iconFilled: 'shield-checkmark',
      route: '/admin/claims',
      badge: pendingClaimsCount > 0 ? pendingClaimsCount : undefined,
    },
    {
      id: 'profile',
      label: 'Profil Petugas',
      iconOutline: 'person-outline',
      iconFilled: 'person',
      route: '/admin/profile',
    },
  ];

  const handleNavigate = (item: SidebarNavItem) => {
    setDrawerOpen(false);
    if (item.id !== activeTab) {
      router.replace(item.route as any);
    }
  };

  const handleLogout = () => {
    setDrawerOpen(false);
    Alert.alert(
      'Keluar dari Panel Petugas',
      'Apakah Anda yakin ingin keluar dari akun petugas?',
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Keluar',
          style: 'destructive',
          onPress: async () => {
            await logout();
            router.replace('/login');
          },
        },
      ]
    );
  };

  const renderSidebarBody = (isDrawer: boolean) => {
    const sidebarMaxWidth = isDrawer
      ? Math.min(276, width * 0.82)
      : isDesktop
        ? 252
        : 216;
    const logoMetrics = getDashboardLogoMetrics(width, sidebarMaxWidth);

    return (
      <View
        style={[
          styles.sidebarInner,
          {
            backgroundColor: palette.surface,
            borderRightColor: palette.border,
            paddingTop: isDrawer
              ? getHeaderTopPadding(insets.top)
              : Spacing.three,
            paddingBottom: isDrawer ? Math.max(insets.bottom + 12, 16) : Spacing.three,
          },
        ]}
      >
        {/* Brand Header */}
        <View
          style={[
            styles.brandSection,
            { borderBottomColor: palette.borderMuted, gap: logoMetrics.gap },
          ]}
        >
          <DashboardLogo screenWidth={width} maxContainerWidth={sidebarMaxWidth} />
          <View style={styles.brandTextWrap}>
            <Text style={[styles.brandName, { color: palette.text }]} numberOfLines={1}>
              TemuIn Admin
            </Text>
            <Text style={[styles.brandSub, { color: palette.textSecondary }]} numberOfLines={1}>
              Posko Lost & Found UMM
            </Text>
          </View>
          {isDrawer && (
            <TouchableOpacity
              onPress={() => setDrawerOpen(false)}
              hitSlop={8}
              accessibilityLabel="Tutup menu"
            >
              <Ionicons name="close" size={20} color={palette.textSecondary} />
            </TouchableOpacity>
          )}
        </View>

      {/* Menu Items */}
      <ScrollView
        style={styles.menuScroll}
        contentContainerStyle={styles.menuContent}
        showsVerticalScrollIndicator={false}
      >
        <Text style={[styles.menuSectionLabel, { color: palette.textMuted }]}>
          NAVIGASI PETUGAS
        </Text>
        {navItems.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <TouchableOpacity
              key={item.id}
              activeOpacity={0.75}
              onPress={() => handleNavigate(item)}
              style={[
                styles.menuItem,
                {
                  backgroundColor: isActive ? palette.primaryLight : 'transparent',
                  borderColor: isActive ? palette.border : 'transparent',
                },
              ]}
            >
              <View
                style={[
                  styles.activeBar,
                  { backgroundColor: isActive ? palette.primary : 'transparent' },
                ]}
              />
              <Ionicons
                name={isActive ? item.iconFilled : item.iconOutline}
                size={19}
                color={isActive ? palette.primary : palette.textSecondary}
              />
              <Text
                style={[
                  styles.menuLabel,
                  { color: isActive ? palette.primary : palette.text },
                  isActive && styles.menuLabelActive,
                ]}
                numberOfLines={1}
              >
                {item.label}
              </Text>
              {item.badge !== undefined && (
                <View style={[styles.menuBadge, { backgroundColor: palette.danger }]}>
                  <Text style={[styles.menuBadgeText, { color: palette.onPrimary }]}>
                    {item.badge}
                  </Text>
                </View>
              )}
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* Sidebar Footer */}
      <View style={[styles.sidebarFooter, { borderTopColor: palette.borderMuted }]}>
        <View style={styles.footerStatusRow}>
          <ConnectionStatus compact />
        </View>
        <TouchableOpacity
          style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}
          activeOpacity={0.8}
          onPress={() => {
            setDrawerOpen(false);
            if (activeTab !== 'profile') {
              router.replace('/admin/profile');
            }
          }}
        >
          <ProfileAvatar
            uri={adminProfile.avatarUri}
            name={adminProfile.name}
            size={36}
          />
          <View style={{ flex: 1 }}>
            <Text style={[styles.officerName, { color: palette.text }]} numberOfLines={1}>
              {adminProfile.name}
            </Text>
            <Text style={[styles.officerOffice, { color: palette.textSecondary }]} numberOfLines={1}>
              {adminProfile.officeLocation}
            </Text>
          </View>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.logoutRowBtn,
            { backgroundColor: palette.dangerLight, borderColor: palette.border },
          ]}
          onPress={handleLogout}
          activeOpacity={0.75}
        >
          <Ionicons name="log-out-outline" size={16} color={palette.danger} />
          <Text style={[styles.logoutRowText, { color: palette.danger }]}>Keluar</Text>
        </TouchableOpacity>
      </View>
    </View>
    );
  };

  return (
    <View style={[styles.root, { backgroundColor: palette.background }]}>
      {isWide ? (
        <View style={styles.wideLayout}>
          <View style={{ width: isDesktop ? 252 : 216 }}>
            {renderSidebarBody(false)}
          </View>
          <View style={styles.mainColumn}>
            <AdminHeader
              title={title}
              subtitle={subtitle}
              showBack={showBack}
              rightAction={rightAction}
            />
            <View style={styles.contentArea}>{children}</View>
          </View>
        </View>
      ) : (
        <View style={styles.mobileLayout}>
          <AdminHeader
            title={title}
            subtitle={subtitle}
            showBack={showBack}
            onOpenMenu={() => setDrawerOpen(true)}
            rightAction={rightAction}
          />
          <View style={styles.contentArea}>{children}</View>
          <AdminBottomNav activeTab={activeTab} />
        </View>
      )}

      {/* Mobile Drawer Sidebar */}
      {!isWide && (
        <Modal
          visible={drawerOpen}
          transparent
          animationType="fade"
          onRequestClose={() => setDrawerOpen(false)}
        >
          <View style={[styles.drawerBackdrop, { backgroundColor: palette.overlay }]}>
            <View style={styles.drawerPanel}>{renderSidebarBody(true)}</View>
            <Pressable style={{ flex: 1 }} onPress={() => setDrawerOpen(false)} />
          </View>
        </Modal>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  wideLayout: {
    flex: 1,
    flexDirection: 'row',
  },
  mobileLayout: {
    flex: 1,
  },
  mainColumn: {
    flex: 1,
  },
  contentArea: {
    flex: 1,
  },
  sidebarInner: {
    flex: 1,
    borderRightWidth: 1,
    paddingHorizontal: Spacing.two + 4,
    justifyContent: 'space-between',
  },
  brandSection: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingBottom: Spacing.three,
    borderBottomWidth: 1,
    marginBottom: Spacing.two + 4,
  },
  brandTextWrap: {
    flex: 1,
    minWidth: 0,
  },
  brandName: {
    fontSize: Typography.size.subtitle,
    fontWeight: '700',
  },
  brandSub: {
    fontSize: Typography.size.caption - 1,
  },
  menuScroll: {
    flex: 1,
  },
  menuContent: {
    gap: 4,
  },
  menuSectionLabel: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.6,
    marginBottom: 6,
    paddingHorizontal: 8,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
    paddingRight: 10,
    paddingLeft: 4,
    borderRadius: AppRadius.small,
    borderWidth: 1,
  },
  activeBar: {
    width: 3,
    height: 18,
    borderRadius: 2,
  },
  menuLabel: {
    flex: 1,
    fontSize: Typography.size.body,
    fontWeight: '500',
  },
  menuLabelActive: {
    fontWeight: '700',
  },
  menuBadge: {
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    paddingHorizontal: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuBadgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  sidebarFooter: {
    borderTopWidth: 1,
    paddingTop: Spacing.two + 4,
    gap: 4,
  },
  footerStatusRow: {
    marginBottom: 4,
  },
  officerName: {
    fontSize: Typography.size.caption,
    fontWeight: '700',
  },
  officerOffice: {
    fontSize: Typography.size.caption - 1,
    marginBottom: Spacing.two,
  },
  logoutRowBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
    borderRadius: AppRadius.small,
    borderWidth: 1,
  },
  logoutRowText: {
    fontSize: Typography.size.caption,
    fontWeight: '700',
  },
  drawerBackdrop: {
    flex: 1,
    flexDirection: 'row',
  },
  drawerPanel: {
    width: 276,
    maxWidth: '82%',
    height: '100%',
  },
});
