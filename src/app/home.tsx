import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Modal,
  Platform,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ConnectionStatus } from '@/components/ConnectionStatus';
import { DashboardLogo } from '@/components/DashboardLogo';
import { ItemCard } from '@/components/ItemCard';
import { DevProfiler } from '@/components/PerfMonitor';
import { ProfileAvatar } from '@/components/ProfileAvatar';
import { StatusBadge } from '@/components/StatusBadge';
import { StudentBottomNav } from '@/components/StudentBottomNav';
import { CAMPUS_CATEGORIES } from '@/constants/initialData';
import {
  AppRadius,
  Colors,
  getDashboardLogoMetrics,
  getHeaderTopPadding,
  Spacing,
  Typography,
} from '@/constants/theme';
import { useAppPreferences } from '@/context/AppPreferencesContext';
import { useAuth } from '@/context/AuthContext';
import { useCampusData } from '@/context/CampusDataContext';
import { usePerfBeforeMode, useRenderCount } from '@/hooks/use-render-count';

export default function StudentHomeScreen() {
  useRenderCount('StudentHomeScreen');
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const logoMetrics = getDashboardLogoMetrics(width);
  const { user, isAuthenticated, role, isLoadingAuth } = useAuth();
  const { items, isLoading, refreshData, deleteItem } = useCampusData();
  const {
    preferences,
    resolvedTheme,
    setPreferredFilterType,
    setPreferredCategory,
  } = useAppPreferences();
  const palette = Colors[resolvedTheme];

  const selectedCategory = preferences.preferredCategory;
  const filterType = preferences.preferredFilterType;

  const [searchQuery, setSearchQuery] = useState('');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [showPoskoModal, setShowPoskoModal] = useState(false);

  const handleSelectCategory = useCallback(
    (cat: string) => {
      setPreferredCategory(cat).catch(() => {});
    },
    [setPreferredCategory]
  );

  const handleSelectFilterType = useCallback(
    (nextType: 'all' | 'lost' | 'found') => {
      setPreferredFilterType(nextType).catch(() => {});
    },
    [setPreferredFilterType]
  );

  const handleRefresh = useCallback(() => {
    setIsRefreshing(true);
    refreshData()
      .catch((err: Error) => {
        console.warn('[Home] Refresh error:', err.message);
      })
      .finally(() => {
        setIsRefreshing(false);
      });
  }, [refreshData]);

  const beforeMode = usePerfBeforeMode();

  const computedData = useMemo(() => {
    const myReportsList = items.filter(
      (item) =>
        item.type === 'lost' &&
        (item.userId === user?.id ||
          (user?.name && item.reporter?.toLowerCase().includes(user.name.toLowerCase())))
    );

    const publicItemsList = items.filter((item) => {
      if (item.type === 'found') return true;
      return item.verificationStatus === 'Disetujui' || !item.verificationStatus;
    });

    const q = searchQuery.toLowerCase().trim();
    const filtered = publicItemsList.filter((item) => {
      const matchCategory =
        selectedCategory === 'Semua' || item.category === selectedCategory;
      const matchType = filterType === 'all' || item.type === filterType;
      const matchSearch =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.location.toLowerCase().includes(q) ||
        item.faculty.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.status.toLowerCase().includes(q);
      return matchCategory && matchType && matchSearch;
    });

    return {
      myReports: myReportsList,
      filteredItems: filtered,
    };
  }, [items, user, searchQuery, selectedCategory, filterType]);

  const myReports = beforeMode
    ? items.filter(
        (item) =>
          item.type === 'lost' &&
          (item.userId === user?.id ||
            (user?.name && item.reporter?.toLowerCase().includes(user.name.toLowerCase())))
      )
    : computedData.myReports;
  const filteredItems = beforeMode
    ? items
        .filter((item) => item.type === 'found' || item.verificationStatus === 'Disetujui' || !item.verificationStatus)
        .filter((item) => {
          const matchCategory = selectedCategory === 'Semua' || item.category === selectedCategory;
          const matchType = filterType === 'all' || item.type === filterType;
          const q = searchQuery.toLowerCase().trim();
          const matchSearch =
            !q ||
            item.title.toLowerCase().includes(q) ||
            item.location.toLowerCase().includes(q) ||
            item.faculty.toLowerCase().includes(q) ||
            item.description.toLowerCase().includes(q) ||
            item.status.toLowerCase().includes(q);
          return matchCategory && matchType && matchSearch;
        })
    : computedData.filteredItems;

  const handleDeleteReport = (report: (typeof myReports)[0]) => {
    Alert.alert(
      'Hapus Laporan',
      `Apakah Anda yakin ingin membatalkan laporan "${report.title}"?`,
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Hapus',
          style: 'destructive',
          onPress: () => {
            deleteItem(report.id)
              .then(() => {
                Alert.alert('Berhasil', 'Laporan telah dihapus.');
              })
              .catch((err: Error) => {
                Alert.alert('Gagal Menghapus', err.message || 'Terjadi kesalahan pada server.');
              });
          },
        },
      ]
    );
  };

  const keyExtractor = useCallback((item: (typeof items)[0]) => item.id, []);
  const renderItemCard = useCallback(
    ({ item }: { item: (typeof items)[0] }) => (
      <View style={styles.cardItemWrapper}>
        <ItemCard item={item} />
      </View>
    ),
    []
  );

  if (isLoadingAuth || !isAuthenticated || role !== 'student') {
    return <View style={{ flex: 1, backgroundColor: palette.background }} />;
  }

  const renderHeader = () => (
    <View style={styles.headerContent}>
      {/* Sapaan dengan Foto Profil & Status Koneksi */}
      <View style={styles.greetingRow}>
        <ProfileAvatar
          uri={user?.photo}
          name={user?.name}
          size={42}
          onPress={() => router.push('/profile')}
          accessibilityLabel="Buka profil saya"
        />
        <View style={styles.greetingTextWrap}>
          <Text style={[styles.greetingName, { color: palette.text }]} numberOfLines={1}>
            Halo, {user?.name || 'Mahasiswa'}
          </Text>
          <Text style={[styles.greetingMeta, { color: palette.textSecondary }]} numberOfLines={1}>
            {user?.nim ? `NIM ${user.nim}` : 'Mahasiswa UMM'}
            {user?.faculty ? ` • ${user.faculty}` : ''}
          </Text>
        </View>
        <ConnectionStatus compact />
      </View>

      {/* Aksi Utama Pelaporan */}
      <View
        style={[
          styles.actionStrip,
          { backgroundColor: palette.surface, borderColor: palette.border },
        ]}
      >
        <View style={styles.actionStripTextWrap}>
          <Text style={[styles.actionStripTitle, { color: palette.text }]}>
            Barang hilang di kampus?
          </Text>
          <Text style={[styles.actionStripDesc, { color: palette.textSecondary }]}>
            Cek daftar temuan hari ini atau buat laporan kehilangan ke posko.
          </Text>
        </View>
        <TouchableOpacity
          style={[styles.reportCtaBtn, { backgroundColor: palette.primary }]}
          onPress={() => router.push('/report-lost')}
          activeOpacity={0.85}
        >
          <Ionicons name="add-circle-outline" size={16} color={palette.onPrimary} />
          <Text style={[styles.reportCtaText, { color: palette.onPrimary }]}>Lapor</Text>
        </TouchableOpacity>
      </View>

      {/* Status Laporan Milik Mahasiswa */}
      {myReports.length > 0 && (
        <View
          style={[
            styles.myReportsSection,
            { backgroundColor: palette.surface, borderColor: palette.border },
          ]}
        >
          <View style={styles.sectionHeaderRow}>
            <Text style={[styles.sectionTitle, { color: palette.text }]}>
              Status Laporan Saya
            </Text>
            <Text style={[styles.reportCountText, { color: palette.textSecondary }]}>
              {myReports.length} laporan
            </Text>
          </View>

          {myReports.map((report) => (
            <View
              key={report.id}
              style={[
                styles.myReportCard,
                { backgroundColor: palette.surfaceMuted, borderColor: palette.border },
              ]}
            >
              <TouchableOpacity
                style={styles.myReportMainTap}
                onPress={() => router.push(`/item/${report.id}` as any)}
                activeOpacity={0.75}
              >
                <View style={styles.myReportHeader}>
                  <Text style={[styles.myReportTitle, { color: palette.text }]} numberOfLines={1}>
                    {report.title}
                  </Text>
                  <StatusBadge
                    status={
                      report.verificationStatus === 'Menunggu Verifikasi'
                        ? 'Menunggu Verifikasi'
                        : report.status
                    }
                    size="small"
                  />
                </View>
                <View style={styles.myReportMetaRow}>
                  <Ionicons name="location-outline" size={12} color={palette.textSecondary} />
                  <Text style={[styles.myReportMeta, { color: palette.textSecondary }]} numberOfLines={1}>
                    {report.location} • {report.date}
                  </Text>
                </View>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.myReportDeleteBtn}
                onPress={() => handleDeleteReport(report)}
                hitSlop={8}
                activeOpacity={0.7}
                accessibilityLabel="Hapus laporan"
              >
                <Ionicons name="trash-outline" size={16} color={palette.danger} />
              </TouchableOpacity>

              {report.verificationStatus === 'Menunggu Verifikasi' && (
                <View
                  style={[
                    styles.reportNotice,
                    { backgroundColor: palette.warningLight, borderColor: palette.border },
                  ]}
                >
                  <Ionicons name="time-outline" size={13} color={palette.warning} />
                  <Text style={[styles.reportNoticeText, { color: palette.warning }]}>
                    Menunggu verifikasi petugas sebelum tampil di katalog publik.
                  </Text>
                </View>
              )}
              {report.status === 'BARANG DITEMUKAN' && (
                <View
                  style={[
                    styles.reportNotice,
                    { backgroundColor: palette.primaryLight, borderColor: palette.border },
                  ]}
                >
                  <Ionicons name="checkmark-circle-outline" size={14} color={palette.primary} />
                  <Text style={[styles.reportNoticeText, { color: palette.primary }]}>
                    Barang ditemukan petugas. Ketuk untuk melihat detail dan ajukan klaim.
                  </Text>
                </View>
              )}
            </View>
          ))}
        </View>
      )}

      {/* Search Bar & Category Filter */}
      <View style={styles.searchSection}>
        <View
          style={[
            styles.searchBar,
            { backgroundColor: palette.surface, borderColor: palette.border },
          ]}
        >
          <Ionicons name="search-outline" size={18} color={palette.textSecondary} style={styles.searchIcon} />
          <TextInput
            style={[styles.searchInput, { color: palette.text }]}
            placeholder="Cari barang, lokasi, atau fakultas..."
            placeholderTextColor={palette.textMuted}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')} hitSlop={10}>
              <Ionicons name="close-circle" size={18} color={palette.textMuted} />
            </TouchableOpacity>
          )}
        </View>

        <FlatList
          horizontal
          showsHorizontalScrollIndicator={false}
          data={CAMPUS_CATEGORIES}
          keyExtractor={(item) => item}
          contentContainerStyle={styles.categoryScroll}
          renderItem={({ item: cat }) => {
            const isActive = selectedCategory === cat;
            return (
              <TouchableOpacity
                style={[
                  styles.categoryChip,
                  {
                    backgroundColor: isActive ? palette.primary : palette.surface,
                    borderColor: isActive ? palette.primary : palette.border,
                  },
                ]}
                onPress={() => handleSelectCategory(cat)}
                activeOpacity={0.75}
              >
                <Text
                  style={[
                    styles.categoryChipText,
                    { color: isActive ? palette.onPrimary : palette.textSecondary },
                  ]}
                >
                  {cat}
                </Text>
              </TouchableOpacity>
            );
          }}
        />
      </View>

      {/* List Header & Type Toggle */}
      <View style={styles.listHeaderRow}>
        <View style={styles.listHeaderLeft}>
          <Text style={[styles.listTitle, { color: palette.text }]}>Katalog Barang</Text>
          <Text style={[styles.listSubtitle, { color: palette.textSecondary }]}>
            {filteredItems.length} barang tercatat
          </Text>
        </View>

        <View
          style={[
            styles.typeToggle,
            { backgroundColor: palette.surfaceMuted, borderColor: palette.border },
          ]}
        >
          {(['all', 'found', 'lost'] as const).map((typeKey) => {
            const label = typeKey === 'all' ? 'Semua' : typeKey === 'found' ? 'Temuan' : 'Hilang';
            const active = filterType === typeKey;
            return (
              <TouchableOpacity
                key={typeKey}
                style={[
                  styles.toggleBtn,
                  active && { backgroundColor: palette.surface },
                ]}
                onPress={() => handleSelectFilterType(typeKey)}
              >
                <Text
                  style={[
                    styles.toggleText,
                    { color: active ? palette.text : palette.textSecondary },
                    active && styles.toggleTextActive,
                  ]}
                >
                  {label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>
    </View>
  );

  return (
    <DevProfiler id="StudentHomeScreen">
      <View style={[styles.container, { backgroundColor: palette.background }]}>
        <StatusBar style={resolvedTheme === 'dark' ? 'light' : 'dark'} />

        {/* Top Bar */}
        <View
          style={[
            styles.topBar,
            {
              backgroundColor: palette.surface,
              borderBottomColor: palette.border,
              paddingTop: getHeaderTopPadding(insets.top),
            },
          ]}
        >
          <View style={[styles.brandRow, { gap: logoMetrics.gap }]}>
            <DashboardLogo screenWidth={width} />
            <View style={styles.brandInfoWrap}>
              <Text style={[styles.brandName, { color: palette.text }]} numberOfLines={1}>
                TemuIn
              </Text>
              <Text style={[styles.brandTagline, { color: palette.textSecondary }]} numberOfLines={1}>
                Lost & Found Kampus UMM
              </Text>
            </View>
          </View>

          <TouchableOpacity
            style={[
              styles.poskoBtn,
              { backgroundColor: palette.surfaceMuted, borderColor: palette.border },
            ]}
            onPress={() => setShowPoskoModal(true)}
            activeOpacity={0.75}
            accessibilityRole="button"
            accessibilityLabel="Buka informasi posko keamanan kampus"
          >
            <Ionicons name="information-circle-outline" size={19} color={palette.text} />
          </TouchableOpacity>
        </View>

        <FlatList
          data={filteredItems}
          keyExtractor={beforeMode ? (item) => item.id : keyExtractor}
          ListHeaderComponent={renderHeader}
          initialNumToRender={beforeMode ? 10 : 6}
          maxToRenderPerBatch={beforeMode ? 10 : 6}
          windowSize={beforeMode ? 21 : 5}
          removeClippedSubviews={!beforeMode && Platform.OS === 'android'}
          contentContainerStyle={[
            styles.listContainer,
            { paddingBottom: Math.max(insets.bottom + 85, 110) },
          ]}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={handleRefresh}
              colors={[palette.primary]}
              tintColor={palette.primary}
            />
          }
          renderItem={
            beforeMode
              ? ({ item }) => (
                  <View style={styles.cardItemWrapper}>
                    <ItemCard item={item} />
                  </View>
                )
              : renderItemCard
          }
          ListEmptyComponent={
            isLoading ? (
              <View style={styles.loadingWrap}>
                <ActivityIndicator size="large" color={palette.primary} />
                <Text style={[styles.loadingText, { color: palette.textSecondary }]}>
                  Memuat data barang dari server...
                </Text>
              </View>
            ) : (
              <View style={styles.emptyContainer}>
                <Ionicons name="search-outline" size={40} color={palette.textMuted} />
                <Text style={[styles.emptyTitle, { color: palette.text }]}>
                  Tidak ada barang yang cocok
                </Text>
                <Text style={[styles.emptyDesc, { color: palette.textSecondary }]}>
                  {searchQuery
                    ? `Tidak ada hasil untuk "${searchQuery}". Coba kata kunci lain atau ubah filter.`
                    : 'Belum ada laporan pada kategori ini.'}
                </Text>
              </View>
            )
          }
        />

        <StudentBottomNav activeTab="home" />

        {/* Modal Posko Keamanan */}
        <Modal
          visible={showPoskoModal}
          transparent
          animationType="fade"
          onRequestClose={() => setShowPoskoModal(false)}
        >
          <View style={[styles.modalOverlay, { backgroundColor: palette.overlay }]}>
            <View
              style={[
                styles.modalCard,
                { backgroundColor: palette.surface, borderColor: palette.border },
              ]}
            >
              <View style={styles.modalHeader}>
                <Ionicons name="shield-checkmark-outline" size={22} color={palette.primary} />
                <Text style={[styles.modalTitle, { color: palette.text }]}>
                  Posko Lost & Found UMM
                </Text>
              </View>
              <Text style={[styles.modalDesc, { color: palette.textSecondary }]}>
                Serah terima fisik dan verifikasi KTM dilakukan di posko resmi kampus:
              </Text>
              <View
                style={[
                  styles.poskoRow,
                  { backgroundColor: palette.surfaceMuted, borderColor: palette.border },
                ]}
              >
                <Text style={[styles.poskoItemTitle, { color: palette.text }]}>
                  Posko Keamanan Pusat
                </Text>
                <Text style={[styles.poskoItemSub, { color: palette.textSecondary }]}>
                  Gedung Rektorat Lantai 1 (24 Jam)
                </Text>
              </View>
              <View
                style={[
                  styles.poskoRow,
                  { backgroundColor: palette.surfaceMuted, borderColor: palette.border },
                ]}
              >
                <Text style={[styles.poskoItemTitle, { color: palette.text }]}>
                  Resepsionis Perpustakaan Pusat
                </Text>
                <Text style={[styles.poskoItemSub, { color: palette.textSecondary }]}>
                  Lantai 2 Meja Informasi Utama
                </Text>
              </View>
              <TouchableOpacity
                style={[styles.modalCloseBtn, { backgroundColor: palette.primary }]}
                onPress={() => setShowPoskoModal(false)}
              >
                <Text style={[styles.modalCloseText, { color: palette.onPrimary }]}>Tutup</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      </View>
    </DevProfiler>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.three,
    paddingBottom: 12,
    borderBottomWidth: 1,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 10,
  },
  brandInfoWrap: {
    flex: 1,
  },
  brandName: {
    fontSize: Typography.size.subtitle,
    fontWeight: '700',
  },
  brandTagline: {
    fontSize: Typography.size.caption - 1,
    fontWeight: '500',
  },
  poskoBtn: {
    width: 36,
    height: 36,
    borderRadius: AppRadius.small,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  listContainer: {
    paddingBottom: 110,
  },
  headerContent: {
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.three,
  },
  greetingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.three - 4,
    gap: 8,
  },
  greetingTextWrap: {
    flex: 1,
  },
  greetingName: {
    fontSize: Typography.size.title,
    lineHeight: Typography.lineHeight.title,
    fontWeight: '700',
  },
  greetingMeta: {
    fontSize: Typography.size.caption,
    marginTop: 2,
  },
  actionStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: AppRadius.medium,
    borderWidth: 1,
    padding: Spacing.three - 2,
    marginBottom: Spacing.three - 4,
  },
  actionStripTextWrap: {
    flex: 1,
  },
  actionStripTitle: {
    fontSize: Typography.size.body,
    fontWeight: '700',
  },
  actionStripDesc: {
    fontSize: Typography.size.caption,
    lineHeight: Typography.lineHeight.caption,
    marginTop: 2,
  },
  reportCtaBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: AppRadius.small,
  },
  reportCtaText: {
    fontSize: Typography.size.caption,
    fontWeight: '700',
  },
  myReportsSection: {
    borderRadius: AppRadius.medium,
    padding: Spacing.three - 4,
    borderWidth: 1,
    marginBottom: Spacing.three - 2,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.two,
  },
  sectionTitle: {
    fontSize: Typography.size.body,
    fontWeight: '700',
  },
  reportCountText: {
    fontSize: Typography.size.caption,
    fontWeight: '600',
  },
  myReportCard: {
    borderRadius: AppRadius.small,
    padding: 10,
    borderWidth: 1,
    marginTop: 6,
    position: 'relative',
  },
  myReportMainTap: {
    paddingRight: 28,
  },
  myReportDeleteBtn: {
    position: 'absolute',
    top: 10,
    right: 8,
    padding: 4,
  },
  myReportHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
    gap: 8,
  },
  myReportTitle: {
    fontSize: Typography.size.body,
    fontWeight: '700',
    flex: 1,
  },
  myReportMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  myReportMeta: {
    fontSize: Typography.size.caption - 1,
    flex: 1,
  },
  reportNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    padding: 8,
    borderRadius: AppRadius.small,
    borderWidth: 1,
    marginTop: 8,
  },
  reportNoticeText: {
    fontSize: Typography.size.caption - 1,
    fontWeight: '600',
    flex: 1,
  },
  searchSection: {
    marginBottom: Spacing.three - 4,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: AppRadius.small,
    paddingHorizontal: 12,
    height: 44,
    marginBottom: Spacing.two,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: Typography.size.body,
    paddingVertical: 0,
  },
  categoryScroll: {
    gap: 6,
  },
  categoryChip: {
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: AppRadius.small,
  },
  categoryChipText: {
    fontSize: Typography.size.caption,
    fontWeight: '600',
  },
  listHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.two,
    gap: 8,
  },
  listHeaderLeft: {
    flex: 1,
  },
  listTitle: {
    fontSize: Typography.size.subtitle,
    fontWeight: '700',
  },
  listSubtitle: {
    fontSize: Typography.size.caption,
  },
  typeToggle: {
    flexDirection: 'row',
    borderRadius: AppRadius.small,
    borderWidth: 1,
    padding: 2,
  },
  toggleBtn: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: AppRadius.small - 2,
  },
  toggleText: {
    fontSize: Typography.size.caption - 1,
    fontWeight: '600',
  },
  toggleTextActive: {
    fontWeight: '700',
  },
  cardItemWrapper: {
    paddingHorizontal: Spacing.three,
  },
  loadingWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 32,
    gap: 8,
  },
  loadingText: {
    fontSize: Typography.size.caption,
    fontWeight: '500',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 36,
    paddingHorizontal: 24,
  },
  emptyTitle: {
    fontSize: Typography.size.subtitle,
    fontWeight: '700',
    marginTop: 10,
  },
  emptyDesc: {
    fontSize: Typography.size.caption,
    textAlign: 'center',
    marginTop: 4,
    lineHeight: Typography.lineHeight.caption,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.three,
  },
  modalCard: {
    borderRadius: AppRadius.medium,
    borderWidth: 1,
    padding: Spacing.three + 4,
    width: '100%',
    maxWidth: 400,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: Spacing.two,
  },
  modalTitle: {
    fontSize: Typography.size.subtitle,
    fontWeight: '700',
  },
  modalDesc: {
    fontSize: Typography.size.caption,
    marginBottom: Spacing.three - 2,
    lineHeight: Typography.lineHeight.caption,
  },
  poskoRow: {
    padding: 12,
    borderRadius: AppRadius.small,
    borderWidth: 1,
    marginBottom: Spacing.two,
  },
  poskoItemTitle: {
    fontSize: Typography.size.body,
    fontWeight: '700',
  },
  poskoItemSub: {
    fontSize: Typography.size.caption,
    marginTop: 2,
  },
  modalCloseBtn: {
    paddingVertical: 11,
    borderRadius: AppRadius.small,
    alignItems: 'center',
    marginTop: Spacing.two,
  },
  modalCloseText: {
    fontWeight: '700',
    fontSize: Typography.size.body,
  },
});
