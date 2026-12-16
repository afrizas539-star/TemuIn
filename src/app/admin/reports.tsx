import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useState } from 'react';
import {
  Alert,
  FlatList,
  Modal,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

import { AdminShell } from '@/components/AdminShell';
import { ApiErrorMessage } from '@/components/ApiErrorMessage';
import { SafeImage } from '@/components/SafeImage';
import { StatusBadge } from '@/components/StatusBadge';
import { AppRadius, Spacing, Typography } from '@/constants/theme';
import { useAppPreferences } from '@/context/AppPreferencesContext';
import { useAuth } from '@/context/AuthContext';
import { useCampusData } from '@/context/CampusDataContext';
import { useTheme } from '@/hooks/use-theme';
import { CampusItem } from '@/types';

export default function AdminLostReportsScreen() {
  const router = useRouter();
  const palette = useTheme();
  const { resolvedTheme } = useAppPreferences();
  const { isAdminAuthenticated, role, isLoadingAuth } = useAuth();
  const { items, verifyLostReport, linkLostWithFound, updateItemStatus, refreshData } =
    useCampusData();

  useEffect(() => {
    if (!isLoadingAuth && !isAdminAuthenticated) {
      if (role === 'student') {
        Alert.alert('Akses Ditolak', 'Mahasiswa tidak memiliki izin mengakses panel verifikasi laporan.');
        router.replace('/home');
      } else {
        router.replace('/login');
      }
    }
  }, [isAdminAuthenticated, role, isLoadingAuth, router]);

  const [filterTab, setFilterTab] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [actionError, setActionError] = useState<unknown>(null);

  const [selectedReport, setSelectedReport] = useState<CampusItem | null>(null);
  const [rejectNotes, setRejectNotes] = useState('');
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [showLinkModal, setShowLinkModal] = useState(false);
  const [selectedFoundItemId, setSelectedFoundItemId] = useState<string>('');

  const lostReports = items.filter((i) => i.type === 'lost');
  const availableFoundItems = items.filter((i) => i.type === 'found');

  const filteredReports = lostReports.filter((item) => {
    const matchTab =
      filterTab === 'pending'
        ? item.verificationStatus === 'Menunggu Verifikasi'
        : filterTab === 'approved'
        ? item.verificationStatus === 'Disetujui' || !item.verificationStatus
        : filterTab === 'rejected'
        ? item.verificationStatus === 'Ditolak'
        : true;

    const q = searchQuery.trim().toLowerCase();
    const matchSearch =
      !q ||
      item.title.toLowerCase().includes(q) ||
      item.location.toLowerCase().includes(q) ||
      item.reporter.toLowerCase().includes(q) ||
      item.description.toLowerCase().includes(q);

    return matchTab && matchSearch;
  });

  const pendingCount = lostReports.filter(
    (i) => i.verificationStatus === 'Menunggu Verifikasi'
  ).length;

  const handleRefresh = () => {
    setIsRefreshing(true);
    refreshData().finally(() => setIsRefreshing(false));
  };

  const handleApprove = (item: CampusItem) => {
    Alert.alert(
      'Konfirmasi Verifikasi',
      `Setujui dan terbitkan laporan kehilangan "${item.title}" ke katalog publik?`,
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Setujui & Publikasikan',
          onPress: async () => {
            try {
              setActionError(null);
              const res = await verifyLostReport(item.id, true);
              Alert.alert('Sukses', res.message);
            } catch (err) {
              setActionError(err);
            }
          },
        },
      ]
    );
  };

  const handleOpenReject = (item: CampusItem) => {
    setSelectedReport(item);
    setRejectNotes('');
    setShowRejectModal(true);
  };

  const handleConfirmReject = async () => {
    if (!selectedReport) return;
    if (!rejectNotes.trim()) {
      Alert.alert('Validasi', 'Mohon isi alasan penolakan laporan.');
      return;
    }

    try {
      setActionError(null);
      const res = await verifyLostReport(selectedReport.id, false, rejectNotes.trim());
      setShowRejectModal(false);
      setSelectedReport(null);
      Alert.alert('Laporan Ditolak', res.message);
    } catch (err) {
      setActionError(err);
    }
  };

  const handleOpenLinkModal = (item: CampusItem) => {
    setSelectedReport(item);
    setSelectedFoundItemId('');
    setShowLinkModal(true);
  };

  const handleConfirmLink = async () => {
    if (!selectedReport || !selectedFoundItemId) {
      Alert.alert('Pilih Barang Temuan', 'Silakan pilih barang temuan yang cocok.');
      return;
    }

    try {
      setActionError(null);
      const res = await linkLostWithFound(selectedReport.id, selectedFoundItemId);
      setShowLinkModal(false);
      setSelectedReport(null);
      Alert.alert('Berhasil Dihubungkan', res.message);
    } catch (err) {
      setActionError(err);
    }
  };

  if (isLoadingAuth || !isAdminAuthenticated) {
    return <View style={{ flex: 1, backgroundColor: palette.background }} />;
  }

  return (
    <AdminShell
      activeTab="reports"
      title="Verifikasi Laporan Hilang"
      subtitle={`${lostReports.length} laporan • ${pendingCount} menunggu verifikasi`}
    >
      <StatusBar style={resolvedTheme === 'dark' ? 'light' : 'dark'} />

      {/* Search & Filter Tabs */}
      <View
        style={[
          styles.filterBarWrap,
          { backgroundColor: palette.surface, borderBottomColor: palette.border },
        ]}
      >
        <View
          style={[
            styles.searchBox,
            { backgroundColor: palette.surfaceMuted, borderColor: palette.border },
          ]}
        >
          <Ionicons name="search-outline" size={18} color={palette.textSecondary} />
          <TextInput
            style={[styles.searchInput, { color: palette.text }]}
            placeholder="Cari judul laporan, pelapor, lokasi..."
            placeholderTextColor={palette.textMuted}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <Ionicons name="close-circle" size={18} color={palette.textMuted} />
            </TouchableOpacity>
          )}
        </View>

        <View style={styles.tabBar}>
          {(
            [
              { key: 'all', label: `Semua (${lostReports.length})` },
              { key: 'pending', label: `Menunggu (${pendingCount})` },
              { key: 'approved', label: 'Disetujui' },
              { key: 'rejected', label: 'Ditolak' },
            ] as const
          ).map((tab) => {
            const isActive = filterTab === tab.key;
            const activeBg =
              tab.key === 'pending' ? palette.warning : palette.primary;
            return (
              <TouchableOpacity
                key={tab.key}
                style={[
                  styles.tabBtn,
                  {
                    backgroundColor: isActive ? activeBg : palette.surfaceMuted,
                    borderColor: isActive ? activeBg : palette.border,
                  },
                ]}
                onPress={() => setFilterTab(tab.key)}
              >
                <Text
                  style={[
                    styles.tabBtnText,
                    { color: isActive ? palette.onPrimary : palette.textSecondary },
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

      {actionError ? (
        <View style={{ paddingHorizontal: Spacing.three }}>
          <ApiErrorMessage error={actionError} onDismiss={() => setActionError(null)} />
        </View>
      ) : null}

      <FlatList
        data={filteredReports}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={handleRefresh}
            colors={[palette.primary]}
            tintColor={palette.primary}
          />
        }
        renderItem={({ item }) => {
          const isPending = item.verificationStatus === 'Menunggu Verifikasi';
          const isFound = item.status === 'BARANG DITEMUKAN';

          return (
            <View
              style={[
                styles.reportCard,
                { backgroundColor: palette.surface, borderColor: palette.border },
              ]}
            >
              <View style={styles.cardHeader}>
                <View
                  style={[
                    styles.reporterBadge,
                    { backgroundColor: palette.primaryLight, borderColor: palette.border },
                  ]}
                >
                  <Ionicons name="person-outline" size={13} color={palette.primary} />
                  <Text style={[styles.reporterName, { color: palette.primary }]} numberOfLines={1}>
                    {item.reporter}
                  </Text>
                </View>

                <StatusBadge
                  status={
                    item.verificationStatus === 'Menunggu Verifikasi'
                      ? 'Menunggu Verifikasi'
                      : item.status
                  }
                  size="small"
                />
              </View>

              <View style={styles.cardBody}>
                <SafeImage
                  uri={item.image}
                  fallbackType="lost"
                  style={styles.itemThumb}
                  resizeMode="cover"
                />
                <View style={styles.itemInfo}>
                  <Text style={[styles.itemCategory, { color: palette.textSecondary }]}>
                    {item.category}
                  </Text>
                  <Text style={[styles.itemTitle, { color: palette.text }]}>{item.title}</Text>
                  <View style={styles.metaRow}>
                    <Ionicons name="location-outline" size={12} color={palette.textSecondary} />
                    <Text style={[styles.itemMetaText, { color: palette.textSecondary }]} numberOfLines={1}>
                      {item.location}
                    </Text>
                  </View>
                  <View style={styles.metaRow}>
                    <Ionicons name="time-outline" size={12} color={palette.textMuted} />
                    <Text style={[styles.itemMetaText, { color: palette.textMuted }]}>
                      {item.date}
                    </Text>
                  </View>
                </View>
              </View>

              <Text style={[styles.descText, { color: palette.textSecondary }]} numberOfLines={3}>
                {item.description}
              </Text>

              {item.additionalInfo ? (
                <View
                  style={[
                    styles.additionalBox,
                    { backgroundColor: palette.surfaceMuted, borderColor: palette.border },
                  ]}
                >
                  <Text style={[styles.additionalText, { color: palette.textSecondary }]}>
                    Catatan / Info Tambahan: {item.additionalInfo}
                  </Text>
                </View>
              ) : null}

              {isFound && (
                <View
                  style={[
                    styles.foundAlertBox,
                    { backgroundColor: palette.primaryLight, borderColor: palette.border },
                  ]}
                >
                  <Ionicons name="link-outline" size={14} color={palette.primary} />
                  <Text style={[styles.foundAlertText, { color: palette.primary }]}>
                    Terhubung dengan data barang temuan.
                  </Text>
                </View>
              )}

              <View style={[styles.actionRow, { borderTopColor: palette.borderMuted }]}>
                {isPending ? (
                  <>
                    <TouchableOpacity
                      style={[styles.actionBtn, { backgroundColor: palette.success }]}
                      onPress={() => handleApprove(item)}
                      activeOpacity={0.8}
                    >
                      <Ionicons name="checkmark-circle-outline" size={16} color={palette.onPrimary} />
                      <Text style={[styles.actionBtnText, { color: palette.onPrimary }]}>
                        Verifikasi
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={[
                        styles.actionBtn,
                        { backgroundColor: palette.dangerLight, borderWidth: 1, borderColor: palette.danger },
                      ]}
                      onPress={() => handleOpenReject(item)}
                      activeOpacity={0.8}
                    >
                      <Ionicons name="close-circle-outline" size={16} color={palette.danger} />
                      <Text style={[styles.actionBtnText, { color: palette.danger }]}>Tolak</Text>
                    </TouchableOpacity>
                  </>
                ) : (
                  <>
                    {item.status !== 'BARANG DITEMUKAN' && item.status !== 'SELESAI' && (
                      <TouchableOpacity
                        style={[
                          styles.actionBtn,
                          {
                            backgroundColor: palette.primaryLight,
                            borderWidth: 1,
                            borderColor: palette.border,
                          },
                        ]}
                        onPress={() => handleOpenLinkModal(item)}
                        activeOpacity={0.8}
                      >
                        <Ionicons name="link-outline" size={16} color={palette.primary} />
                        <Text style={[styles.actionBtnText, { color: palette.primary }]}>
                          Hubungkan Temuan
                        </Text>
                      </TouchableOpacity>
                    )}

                    {item.status === 'BARANG DITEMUKAN' && (
                      <TouchableOpacity
                        style={[
                          styles.actionBtn,
                          {
                            backgroundColor: palette.successLight,
                            borderWidth: 1,
                            borderColor: palette.success,
                          },
                        ]}
                        onPress={() => {
                          Alert.alert(
                            'Tandai Selesai',
                            'Tandai laporan ini telah diserahkan & selesai?',
                            [
                              { text: 'Batal', style: 'cancel' },
                              {
                                text: 'Tandai Selesai',
                                onPress: () => {
                                  updateItemStatus(item.id, 'SELESAI').catch((err) =>
                                    setActionError(err)
                                  );
                                },
                              },
                            ]
                          );
                        }}
                        activeOpacity={0.8}
                      >
                        <Ionicons name="checkmark-done-outline" size={16} color={palette.success} />
                        <Text style={[styles.actionBtnText, { color: palette.success }]}>
                          Tandai Selesai
                        </Text>
                      </TouchableOpacity>
                    )}
                  </>
                )}

                <TouchableOpacity
                  style={[
                    styles.actionBtn,
                    styles.detailBtn,
                    { backgroundColor: palette.surfaceMuted, borderColor: palette.border },
                  ]}
                  onPress={() => router.push(`/item/${item.id}` as any)}
                  activeOpacity={0.8}
                >
                  <Text style={[styles.detailBtnText, { color: palette.text }]}>Detail</Text>
                  <Ionicons name="chevron-forward" size={14} color={palette.textSecondary} />
                </TouchableOpacity>
              </View>
            </View>
          );
        }}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="checkmark-done-circle-outline" size={44} color={palette.textMuted} />
            <Text style={[styles.emptyTitle, { color: palette.text }]}>
              Tidak ada laporan kehilangan
            </Text>
            <Text style={[styles.emptyDesc, { color: palette.textSecondary }]}>
              Tidak ada laporan mahasiswa pada filter atau pencarian ini.
            </Text>
          </View>
        }
      />

      {/* Modal Tolak Laporan */}
      <Modal
        visible={showRejectModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowRejectModal(false)}
      >
        <View style={[styles.modalOverlay, { backgroundColor: palette.overlay }]}>
          <View
            style={[
              styles.modalCard,
              { backgroundColor: palette.surface, borderColor: palette.border },
            ]}
          >
            <Text style={[styles.modalTitle, { color: palette.text }]}>
              Tolak Laporan Kehilangan
            </Text>
            <Text style={[styles.modalSub, { color: palette.textSecondary }]}>
              Berikan alasan penolakan agar mahasiswa mengetahui kendala pada laporannya:
            </Text>
            <TextInput
              style={[
                styles.modalInput,
                {
                  backgroundColor: palette.surfaceMuted,
                  borderColor: palette.border,
                  color: palette.text,
                },
              ]}
              placeholder="Contoh: Lokasi kurang spesifik atau terduga laporan ganda"
              placeholderTextColor={palette.textMuted}
              value={rejectNotes}
              onChangeText={setRejectNotes}
              multiline
              numberOfLines={3}
            />
            <View style={styles.modalBtnRow}>
              <TouchableOpacity
                style={[
                  styles.modalCancelBtn,
                  { backgroundColor: palette.surfaceMuted, borderColor: palette.border },
                ]}
                onPress={() => setShowRejectModal(false)}
              >
                <Text style={[styles.modalCancelText, { color: palette.textSecondary }]}>Batal</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalConfirmBtn, { backgroundColor: palette.danger }]}
                onPress={handleConfirmReject}
              >
                <Text style={[styles.modalConfirmText, { color: palette.onPrimary }]}>
                  Tolak Laporan
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Modal Hubungkan Barang Hilang dengan Temuan */}
      <Modal
        visible={showLinkModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowLinkModal(false)}
      >
        <View style={[styles.modalOverlay, { backgroundColor: palette.overlay }]}>
          <View
            style={[
              styles.modalCard,
              { backgroundColor: palette.surface, borderColor: palette.border },
            ]}
          >
            <View style={styles.linkModalHeader}>
              <Ionicons name="git-merge-outline" size={20} color={palette.primary} />
              <Text style={[styles.modalTitle, { color: palette.text }]}>
                Hubungkan dengan Barang Temuan
              </Text>
            </View>
            <Text style={[styles.modalSub, { color: palette.textSecondary }]}>
              Pilih barang temuan yang cocok dengan laporan &ldquo;{selectedReport?.title}&rdquo;:
            </Text>

            <ScrollView style={styles.foundItemListScroll}>
              {availableFoundItems.map((fi) => {
                const isSelected = selectedFoundItemId === fi.id;
                return (
                  <TouchableOpacity
                    key={fi.id}
                    style={[
                      styles.foundItemRow,
                      {
                        backgroundColor: isSelected ? palette.primaryLight : palette.surfaceMuted,
                        borderColor: isSelected ? palette.primary : palette.border,
                      },
                    ]}
                    onPress={() => setSelectedFoundItemId(fi.id)}
                    activeOpacity={0.75}
                  >
                    <Ionicons
                      name={isSelected ? 'radio-button-on' : 'radio-button-off'}
                      size={18}
                      color={isSelected ? palette.primary : palette.textMuted}
                    />
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.foundItemTitle, { color: palette.text }]}>
                        {fi.title}
                      </Text>
                      <Text style={[styles.foundItemLoc, { color: palette.textSecondary }]}>
                        {fi.location} • Status: {fi.status}
                      </Text>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            <View style={styles.modalBtnRow}>
              <TouchableOpacity
                style={[
                  styles.modalCancelBtn,
                  { backgroundColor: palette.surfaceMuted, borderColor: palette.border },
                ]}
                onPress={() => setShowLinkModal(false)}
              >
                <Text style={[styles.modalCancelText, { color: palette.textSecondary }]}>Batal</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.modalConfirmBtn,
                  { backgroundColor: palette.primary },
                  !selectedFoundItemId && { opacity: 0.5 },
                ]}
                onPress={handleConfirmLink}
                disabled={!selectedFoundItemId}
              >
                <Text style={[styles.modalConfirmText, { color: palette.onPrimary }]}>
                  Hubungkan
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </AdminShell>
  );
}

const styles = StyleSheet.create({
  filterBarWrap: {
    paddingHorizontal: Spacing.three,
    paddingVertical: 10,
    borderBottomWidth: 1,
    gap: 8,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: AppRadius.small,
    borderWidth: 1,
    paddingHorizontal: 12,
    height: 42,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: Typography.size.body,
    paddingVertical: 0,
  },
  tabBar: {
    flexDirection: 'row',
    gap: 6,
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 6,
    borderRadius: AppRadius.small,
    borderWidth: 1,
    alignItems: 'center',
  },
  tabBtnText: {
    fontSize: Typography.size.caption - 1,
    fontWeight: '700',
  },
  listContent: {
    padding: Spacing.three,
    paddingBottom: 36,
    maxWidth: 960,
    width: '100%',
    alignSelf: 'center',
  },
  reportCard: {
    borderRadius: AppRadius.medium,
    padding: Spacing.three,
    marginBottom: Spacing.three - 2,
    borderWidth: 1,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
    gap: 8,
  },
  reporterBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: AppRadius.small,
    borderWidth: 1,
    flexShrink: 1,
  },
  reporterName: {
    fontSize: Typography.size.caption - 1,
    fontWeight: '700',
  },
  cardBody: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 8,
  },
  itemThumb: {
    width: 64,
    height: 64,
    borderRadius: AppRadius.small,
  },
  itemInfo: {
    flex: 1,
  },
  itemCategory: {
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  itemTitle: {
    fontSize: Typography.size.subtitle,
    fontWeight: '700',
    marginTop: 2,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  itemMetaText: {
    fontSize: Typography.size.caption - 1,
    flex: 1,
  },
  descText: {
    fontSize: Typography.size.caption,
    lineHeight: Typography.lineHeight.caption,
    marginTop: 4,
  },
  additionalBox: {
    padding: 8,
    borderRadius: AppRadius.small,
    borderWidth: 1,
    marginTop: 8,
  },
  additionalText: {
    fontSize: Typography.size.caption - 1,
  },
  foundAlertBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    padding: 8,
    borderRadius: AppRadius.small,
    borderWidth: 1,
    marginTop: 8,
  },
  foundAlertText: {
    fontSize: Typography.size.caption - 1,
    fontWeight: '600',
  },
  actionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: AppRadius.small,
  },
  detailBtn: {
    marginLeft: 'auto',
    borderWidth: 1,
  },
  actionBtnText: {
    fontSize: Typography.size.caption,
    fontWeight: '700',
  },
  detailBtnText: {
    fontSize: Typography.size.caption,
    fontWeight: '600',
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 56,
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
    maxWidth: 280,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.three,
  },
  modalCard: {
    borderRadius: AppRadius.medium,
    padding: Spacing.three + 4,
    width: '100%',
    maxWidth: 440,
    borderWidth: 1,
  },
  linkModalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  modalTitle: {
    fontSize: Typography.size.subtitle,
    fontWeight: '700',
  },
  modalSub: {
    fontSize: Typography.size.caption,
    marginTop: 6,
    marginBottom: 12,
    lineHeight: Typography.lineHeight.caption,
  },
  modalInput: {
    borderWidth: 1,
    borderRadius: AppRadius.small,
    padding: 10,
    fontSize: Typography.size.body,
    minHeight: 76,
    textAlignVertical: 'top',
  },
  foundItemListScroll: {
    maxHeight: 240,
    marginVertical: 8,
  },
  foundItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 10,
    borderRadius: AppRadius.small,
    marginBottom: 6,
    borderWidth: 1,
  },
  foundItemTitle: {
    fontSize: Typography.size.body,
    fontWeight: '700',
  },
  foundItemLoc: {
    fontSize: Typography.size.caption - 1,
  },
  modalBtnRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    marginTop: 14,
  },
  modalCancelBtn: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: AppRadius.small,
    borderWidth: 1,
  },
  modalCancelText: {
    fontWeight: '600',
    fontSize: Typography.size.caption,
  },
  modalConfirmBtn: {
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: AppRadius.small,
  },
  modalConfirmText: {
    fontWeight: '700',
    fontSize: Typography.size.caption,
  },
});
