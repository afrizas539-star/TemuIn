import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import {
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';

import { AdminShell } from '@/components/AdminShell';
import { ConnectionStatus } from '@/components/ConnectionStatus';
import { StatusBadge } from '@/components/StatusBadge';
import { AppRadius, Spacing, Typography } from '@/constants/theme';
import { useAppPreferences } from '@/context/AppPreferencesContext';
import { useAuth } from '@/context/AuthContext';
import { useCampusData } from '@/context/CampusDataContext';
import { useTheme } from '@/hooks/use-theme';
import { formatDisplayDateTime } from '@/utils/dateFormat';

export default function AdminDashboardScreen() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const palette = useTheme();
  const { resolvedTheme } = useAppPreferences();
  const { isAdminAuthenticated, adminProfile, isLoadingAuth } = useAuth();
  const { items, claims, refreshData } = useCampusData();
  const [isRefreshing, setIsRefreshing] = useState(false);

  const isWide = width >= 768;

  const totalLost = items.filter((i) => i.type === 'lost').length;
  const totalFound = items.filter((i) => i.type === 'found').length;
  const totalUnclaimed = items.filter(
    (i) =>
      i.type === 'found' &&
      (i.status === 'TERSEDIA' ||
        i.status === 'Barang Ditemukan' ||
        i.status === 'Menunggu Klaim' ||
        i.status === 'Proses Klaim')
  ).length;
  const totalClaimedOrDone = items.filter(
    (i) =>
      i.status === 'DIAMBIL / SELESAI' ||
      i.status === 'SELESAI' ||
      i.status === 'Terverifikasi' ||
      i.status === 'Sudah Diambil' ||
      i.status === 'Selesai'
  ).length;

  const pendingClaims = claims.filter((c) => c.status === 'Menunggu Verifikasi');
  const pendingLostReports = items.filter(
    (i) => i.type === 'lost' && i.verificationStatus === 'Menunggu Verifikasi'
  );

  const recentItems = items.slice(0, 5);
  const recentClaims = claims.slice(0, 3);

  const handleRefresh = () => {
    setIsRefreshing(true);
    refreshData().finally(() => setIsRefreshing(false));
  };

  if (isLoadingAuth || !isAdminAuthenticated) {
    return <View style={{ flex: 1, backgroundColor: palette.background }} />;
  }

  return (
    <AdminShell
      activeTab="dashboard"
      title="Dashboard Petugas"
      subtitle={`Halo, ${adminProfile.name.split(',')[0]} • ${adminProfile.officeLocation}`}
      rightAction={
        <TouchableOpacity
          style={[styles.headerCtaBtn, { backgroundColor: palette.primary }]}
          onPress={() => router.push('/admin/create')}
          activeOpacity={0.85}
        >
          <Ionicons name="add" size={18} color={palette.onPrimary} />
          <Text style={[styles.headerCtaText, { color: palette.onPrimary }]}>Input Temuan</Text>
        </TouchableOpacity>
      }
    >
      <StatusBar style={resolvedTheme === 'dark' ? 'light' : 'dark'} />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={handleRefresh}
            colors={[palette.primary]}
            tintColor={palette.primary}
          />
        }
      >
        <View style={styles.contentInner}>
          {/* Status Koneksi & SOP Ringkas */}
          <View style={styles.topUtilityRow}>
            <ConnectionStatus showOfflineNotice />
          </View>

          {/* Antrean Menunggu Tindakan (Prioritas Utama Petugas) */}
          {(pendingClaims.length > 0 || pendingLostReports.length > 0) && (
            <View style={styles.alertsStack}>
              {pendingClaims.length > 0 && (
                <TouchableOpacity
                  style={[
                    styles.alertCard,
                    { backgroundColor: palette.warningLight, borderColor: palette.warning },
                  ]}
                  activeOpacity={0.85}
                  onPress={() => router.push('/admin/claims')}
                >
                  <Ionicons name="shield-checkmark-outline" size={20} color={palette.warning} />
                  <View style={styles.alertContent}>
                    <Text style={[styles.alertTitle, { color: palette.text }]}>
                      {pendingClaims.length} Pengajuan Klaim Menunggu Verifikasi
                    </Text>
                    <Text style={[styles.alertSub, { color: palette.textSecondary }]}>
                      Periksa kecocokan KTM dan ciri barang sebelum serah terima.
                    </Text>
                  </View>
                  <Ionicons name="chevron-forward" size={18} color={palette.warning} />
                </TouchableOpacity>
              )}

              {pendingLostReports.length > 0 && (
                <TouchableOpacity
                  style={[
                    styles.alertCard,
                    { backgroundColor: palette.primaryLight, borderColor: palette.primary },
                  ]}
                  activeOpacity={0.85}
                  onPress={() => router.push('/admin/reports' as any)}
                >
                  <Ionicons name="document-text-outline" size={20} color={palette.primary} />
                  <View style={styles.alertContent}>
                    <Text style={[styles.alertTitle, { color: palette.text }]}>
                      {pendingLostReports.length} Laporan Kehilangan Perlu Diverifikasi
                    </Text>
                    <Text style={[styles.alertSub, { color: palette.textSecondary }]}>
                      Tinjau laporan mahasiswa agar tampil di katalog kampus.
                    </Text>
                  </View>
                  <Ionicons name="chevron-forward" size={18} color={palette.primary} />
                </TouchableOpacity>
              )}
            </View>
          )}

          {/* Statistik Utama (4 Kartu Bersih) */}
          <Text style={[styles.sectionTitle, { color: palette.textSecondary }]}>
            Ringkasan Data Kampus
          </Text>
          <View style={styles.statsGrid}>
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => router.push('/admin/items')}
              style={[
                styles.statCard,
                {
                  width: isWide ? '23.5%' : '48%',
                  backgroundColor: palette.surface,
                  borderColor: palette.border,
                },
              ]}
            >
              <Text style={[styles.statValue, { color: palette.success }]}>{totalFound}</Text>
              <Text style={[styles.statLabel, { color: palette.textSecondary }]}>
                Barang Temuan
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => router.push('/admin/reports' as any)}
              style={[
                styles.statCard,
                {
                  width: isWide ? '23.5%' : '48%',
                  backgroundColor: palette.surface,
                  borderColor: palette.border,
                },
              ]}
            >
              <Text style={[styles.statValue, { color: palette.danger }]}>{totalLost}</Text>
              <Text style={[styles.statLabel, { color: palette.textSecondary }]}>
                Laporan Hilang
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => router.push('/admin/items')}
              style={[
                styles.statCard,
                {
                  width: isWide ? '23.5%' : '48%',
                  backgroundColor: palette.surface,
                  borderColor: palette.border,
                },
              ]}
            >
              <Text style={[styles.statValue, { color: palette.warning }]}>{totalUnclaimed}</Text>
              <Text style={[styles.statLabel, { color: palette.textSecondary }]}>
                Belum Diambil
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => router.push('/admin/items')}
              style={[
                styles.statCard,
                {
                  width: isWide ? '23.5%' : '48%',
                  backgroundColor: palette.surface,
                  borderColor: palette.border,
                },
              ]}
            >
              <Text style={[styles.statValue, { color: palette.primary }]}>
                {totalClaimedOrDone}
              </Text>
              <Text style={[styles.statLabel, { color: palette.textSecondary }]}>
                Selesai / Diambil
              </Text>
            </TouchableOpacity>
          </View>

          {/* Aksi Cepat */}
          <Text style={[styles.sectionTitle, { color: palette.textSecondary }]}>Aksi Cepat</Text>
          <View style={styles.actionGrid}>
            <TouchableOpacity
              style={[
                styles.actionBtn,
                {
                  width: isWide ? '23.5%' : '48%',
                  backgroundColor: palette.surface,
                  borderColor: palette.border,
                },
              ]}
              activeOpacity={0.8}
              onPress={() => router.push('/admin/create')}
            >
              <Ionicons name="add-circle-outline" size={20} color={palette.primary} />
              <Text style={[styles.actionBtnText, { color: palette.text }]}>Input Temuan</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.actionBtn,
                {
                  width: isWide ? '23.5%' : '48%',
                  backgroundColor: palette.surface,
                  borderColor: palette.border,
                },
              ]}
              activeOpacity={0.8}
              onPress={() => router.push('/admin/reports' as any)}
            >
              <Ionicons name="document-text-outline" size={20} color={palette.danger} />
              <Text style={[styles.actionBtnText, { color: palette.text }]}>Verif Hilang</Text>
              {pendingLostReports.length > 0 && (
                <View style={[styles.actionBadge, { backgroundColor: palette.danger }]}>
                  <Text style={[styles.actionBadgeText, { color: palette.onPrimary }]}>
                    {pendingLostReports.length}
                  </Text>
                </View>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.actionBtn,
                {
                  width: isWide ? '23.5%' : '48%',
                  backgroundColor: palette.surface,
                  borderColor: palette.border,
                },
              ]}
              activeOpacity={0.8}
              onPress={() => router.push('/admin/items')}
            >
              <Ionicons name="cube-outline" size={20} color={palette.primary} />
              <Text style={[styles.actionBtnText, { color: palette.text }]}>Data Barang</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.actionBtn,
                {
                  width: isWide ? '23.5%' : '48%',
                  backgroundColor: palette.surface,
                  borderColor: palette.border,
                },
              ]}
              activeOpacity={0.8}
              onPress={() => router.push('/admin/claims')}
            >
              <Ionicons name="shield-checkmark-outline" size={20} color={palette.success} />
              <Text style={[styles.actionBtnText, { color: palette.text }]}>Klaim Masuk</Text>
              {pendingClaims.length > 0 && (
                <View style={[styles.actionBadge, { backgroundColor: palette.danger }]}>
                  <Text style={[styles.actionBadgeText, { color: palette.onPrimary }]}>
                    {pendingClaims.length}
                  </Text>
                </View>
              )}
            </TouchableOpacity>
          </View>

          {/* Laporan & Klaim Terbaru */}
          <View style={[styles.twoColWrap, isWide && styles.twoColWrapWide]}>
            {/* Kolom Laporan Terbaru */}
            <View style={isWide ? styles.colHalf : styles.colFull}>
              <View style={styles.recentSectionHeader}>
                <Text style={[styles.sectionTitle, { color: palette.textSecondary, marginBottom: 0 }]}>
                  Laporan Barang Terbaru
                </Text>
                <TouchableOpacity onPress={() => router.push('/admin/items')}>
                  <Text style={[styles.seeAllText, { color: palette.primary }]}>
                    Lihat Semua ({items.length})
                  </Text>
                </TouchableOpacity>
              </View>

              <View
                style={[
                  styles.listPanel,
                  { backgroundColor: palette.surface, borderColor: palette.border },
                ]}
              >
                {recentItems.length === 0 ? (
                  <Text style={[styles.emptyInlineText, { color: palette.textSecondary }]}>
                    Belum ada laporan barang tercatat.
                  </Text>
                ) : (
                  recentItems.map((item, idx) => (
                    <TouchableOpacity
                      key={item.id}
                      style={[
                        styles.recentItemRow,
                        idx < recentItems.length - 1 && {
                          borderBottomWidth: 1,
                          borderBottomColor: palette.borderMuted,
                        },
                      ]}
                      activeOpacity={0.75}
                      onPress={() => router.push(`/item/${item.id}` as any)}
                    >
                      <View
                        style={[
                          styles.itemTypeIndicator,
                          {
                            backgroundColor:
                              item.type === 'lost' ? palette.danger : palette.success,
                          },
                        ]}
                      />
                      <View style={styles.recentItemInfo}>
                        <Text style={[styles.recentItemTitle, { color: palette.text }]} numberOfLines={1}>
                          {item.title}
                        </Text>
                        <Text
                          style={[styles.recentItemLocation, { color: palette.textSecondary }]}
                          numberOfLines={1}
                        >
                          {item.location} • {item.date}
                        </Text>
                      </View>
                      <StatusBadge status={item.status} size="small" />
                    </TouchableOpacity>
                  ))
                )}
              </View>
            </View>

            {/* Kolom Aktivitas Klaim Terbaru */}
            <View style={isWide ? styles.colHalf : styles.colFull}>
              <View style={styles.recentSectionHeader}>
                <Text style={[styles.sectionTitle, { color: palette.textSecondary, marginBottom: 0 }]}>
                  Klaim Terbaru
                </Text>
                <TouchableOpacity onPress={() => router.push('/admin/claims')}>
                  <Text style={[styles.seeAllText, { color: palette.primary }]}>
                    Kelola ({claims.length})
                  </Text>
                </TouchableOpacity>
              </View>

              <View
                style={[
                  styles.listPanel,
                  { backgroundColor: palette.surface, borderColor: palette.border },
                ]}
              >
                {recentClaims.length === 0 ? (
                  <Text style={[styles.emptyInlineText, { color: palette.textSecondary }]}>
                    Belum ada pengajuan klaim masuk.
                  </Text>
                ) : (
                  recentClaims.map((c, idx) => (
                    <TouchableOpacity
                      key={c.id}
                      style={[
                        styles.recentItemRow,
                        idx < recentClaims.length - 1 && {
                          borderBottomWidth: 1,
                          borderBottomColor: palette.borderMuted,
                        },
                      ]}
                      activeOpacity={0.75}
                      onPress={() => router.push('/admin/claims')}
                    >
                      <View style={styles.recentItemInfo}>
                        <Text style={[styles.recentItemTitle, { color: palette.text }]} numberOfLines={1}>
                          {c.itemTitle}
                        </Text>
                        <Text
                          style={[styles.recentItemLocation, { color: palette.textSecondary }]}
                          numberOfLines={1}
                        >
                          {c.studentName} ({c.studentNim}) • {formatDisplayDateTime(c.createdAt)}
                        </Text>
                      </View>
                      <StatusBadge status={c.status} size="small" />
                    </TouchableOpacity>
                  ))
                )}
              </View>
            </View>
          </View>
        </View>
      </ScrollView>
    </AdminShell>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    padding: Spacing.three,
    paddingBottom: Spacing.five,
  },
  contentInner: {
    width: '100%',
    maxWidth: 1080,
    alignSelf: 'center',
  },
  headerCtaBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: AppRadius.small,
  },
  headerCtaText: {
    fontSize: Typography.size.caption,
    fontWeight: '700',
  },
  topUtilityRow: {
    marginBottom: Spacing.three,
  },
  alertsStack: {
    gap: Spacing.two,
    marginBottom: Spacing.three + 4,
  },
  alertCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: AppRadius.medium,
    padding: 12,
    gap: 12,
  },
  alertContent: {
    flex: 1,
  },
  alertTitle: {
    fontSize: Typography.size.body,
    fontWeight: '700',
  },
  alertSub: {
    fontSize: Typography.size.caption,
    marginTop: 2,
    lineHeight: Typography.lineHeight.caption,
  },
  sectionTitle: {
    fontSize: Typography.size.caption,
    fontWeight: '700',
    marginBottom: Spacing.two,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: Spacing.three + 4,
  },
  statCard: {
    borderRadius: AppRadius.medium,
    padding: Spacing.three,
    borderWidth: 1,
  },
  statValue: {
    fontSize: Typography.size.hero - 2,
    fontWeight: '700',
    letterSpacing: -0.5,
  },
  statLabel: {
    fontSize: Typography.size.caption,
    marginTop: 4,
    fontWeight: '600',
  },
  actionGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: Spacing.four,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 13,
    paddingHorizontal: 12,
    borderRadius: AppRadius.small,
    borderWidth: 1,
    gap: 8,
    position: 'relative',
  },
  actionBtnText: {
    fontSize: Typography.size.caption,
    fontWeight: '700',
    flex: 1,
  },
  actionBadge: {
    borderRadius: 9,
    minWidth: 18,
    height: 18,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 5,
  },
  actionBadgeText: {
    fontSize: 10,
    fontWeight: '700',
  },
  twoColWrap: {
    gap: Spacing.three,
  },
  twoColWrapWide: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  colFull: {
    width: '100%',
  },
  colHalf: {
    flex: 1,
  },
  recentSectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.two,
  },
  seeAllText: {
    fontSize: Typography.size.caption,
    fontWeight: '700',
  },
  listPanel: {
    borderRadius: AppRadius.medium,
    borderWidth: 1,
    overflow: 'hidden',
  },
  emptyInlineText: {
    padding: Spacing.three,
    fontSize: Typography.size.caption,
  },
  recentItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    gap: 10,
  },
  itemTypeIndicator: {
    width: 4,
    height: 32,
    borderRadius: 2,
  },
  recentItemInfo: {
    flex: 1,
  },
  recentItemTitle: {
    fontSize: Typography.size.body,
    fontWeight: '700',
  },
  recentItemLocation: {
    fontSize: Typography.size.caption - 1,
    marginTop: 2,
  },
});
