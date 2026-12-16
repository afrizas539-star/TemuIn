import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import {
  FlatList,
  Modal,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { SafeImage } from '@/components/SafeImage';
import { StudentBottomNav } from '@/components/StudentBottomNav';
import { AppRadius, getHeaderTopPadding, Spacing, Typography } from '@/constants/theme';
import { useAppPreferences } from '@/context/AppPreferencesContext';
import { useAuth } from '@/context/AuthContext';
import { useCampusData } from '@/context/CampusDataContext';
import { useTheme } from '@/hooks/use-theme';
import { ClaimRequest } from '@/types';
import { formatDisplayDateTime } from '@/utils/dateFormat';

export default function StudentClaimsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user, isAuthenticated, isLoadingAuth } = useAuth();
  const { claims, refreshData } = useCampusData();
  const { resolvedTheme } = useAppPreferences();
  const palette = useTheme();

  useEffect(() => {
    if (!isLoadingAuth && !isAuthenticated) {
      router.replace('/login');
    }
  }, [isAuthenticated, isLoadingAuth, router]);

  const studentClaims = claims.filter(
    (c) => c.userId === user?.id || (user?.nim && c.studentNim === user.nim) || (user?.name && c.studentName === user.name)
  );

  const [selectedClaim, setSelectedClaim] = useState<ClaimRequest | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const handleRefresh = () => {
    setIsRefreshing(true);
    refreshData().finally(() => setIsRefreshing(false));
  };

  const getStatusBadgeStyle = (status: ClaimRequest['status']) => {
    switch (status) {
      case 'Terverifikasi':
        return { bg: palette.successLight, text: palette.success, border: palette.success };
      case 'Klaim Ditolak':
        return { bg: palette.dangerLight, text: palette.danger, border: palette.danger };
      default:
        return { bg: palette.warningLight, text: palette.warning, border: palette.warning };
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: palette.background }]}>
      <StatusBar style={resolvedTheme === 'dark' ? 'light' : 'dark'} />

      {/* Header */}
      <View
        style={[
          styles.header,
          {
            backgroundColor: palette.surface,
            borderBottomColor: palette.border,
            paddingTop: getHeaderTopPadding(insets.top),
          },
        ]}
      >
        <Text style={[styles.headerTitle, { color: palette.text }]}>Status Klaim Saya</Text>
        <Text style={[styles.headerSubtitle, { color: palette.textSecondary }]}>
          Pantau verifikasi pengajuan klaim barang Anda
        </Text>
      </View>

      {/* Info Notice */}
      <View
        style={[
          styles.infoBanner,
          { backgroundColor: palette.primaryLight, borderColor: palette.border },
        ]}
      >
        <Ionicons name="shield-checkmark-outline" size={18} color={palette.primary} />
        <View style={styles.infoBannerTextWrap}>
          <Text style={[styles.infoBannerTitle, { color: palette.text }]}>
            Verifikasi oleh Petugas Posko
          </Text>
          <Text style={[styles.infoBannerDesc, { color: palette.textSecondary }]}>
            Bawa KTM fisik asli saat mengambil barang setelah klaim berstatus Terverifikasi.
          </Text>
        </View>
      </View>

      {/* Claims List */}
      <FlatList
        data={studentClaims}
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
          const badge = getStatusBadgeStyle(item.status);
          return (
            <TouchableOpacity
              activeOpacity={0.8}
              style={[
                styles.claimCard,
                { backgroundColor: palette.surface, borderColor: palette.border },
              ]}
              onPress={() => setSelectedClaim(item)}
            >
              <View style={styles.cardHeader}>
                <View style={styles.itemTitleWrap}>
                  <Text style={[styles.itemCategory, { color: palette.textSecondary }]}>
                    {item.itemCategory}
                  </Text>
                  <Text style={[styles.itemTitle, { color: palette.text }]} numberOfLines={1}>
                    {item.itemTitle}
                  </Text>
                </View>

                <View
                  style={[
                    styles.statusBadge,
                    { backgroundColor: badge.bg, borderColor: badge.border },
                  ]}
                >
                  <Text style={[styles.statusBadgeText, { color: badge.text }]}>
                    {item.status}
                  </Text>
                </View>
              </View>

              <View style={[styles.cardBody, { borderTopColor: palette.borderMuted }]}>
                <View style={styles.detailRow}>
                  <Ionicons name="person-outline" size={13} color={palette.textSecondary} />
                  <Text style={[styles.detailText, { color: palette.textSecondary }]}>
                    {item.studentName} ({item.studentNim})
                  </Text>
                </View>

                <View style={styles.detailRow}>
                  <Ionicons name="calendar-outline" size={13} color={palette.textSecondary} />
                  <Text style={[styles.detailText, { color: palette.textSecondary }]}>
                    Diajukan: {formatDisplayDateTime(item.createdAt)}
                  </Text>
                </View>

                {item.adminNotes ? (
                  <View
                    style={[
                      styles.notesBox,
                      {
                        backgroundColor: palette.surfaceMuted,
                        borderLeftColor: palette.primary,
                      },
                    ]}
                  >
                    <Text style={[styles.notesLabel, { color: palette.textSecondary }]}>
                      Catatan Petugas
                    </Text>
                    <Text style={[styles.notesContent, { color: palette.text }]}>
                      {item.adminNotes}
                    </Text>
                  </View>
                ) : null}
              </View>

              <View style={[styles.cardFooter, { borderTopColor: palette.borderMuted }]}>
                <Text style={[styles.clickHintText, { color: palette.primary }]}>
                  Lihat detail & instruksi
                </Text>
                <Ionicons name="chevron-forward" size={14} color={palette.primary} />
              </View>
            </TouchableOpacity>
          );
        }}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="document-text-outline" size={44} color={palette.textMuted} />
            <Text style={[styles.emptyTitle, { color: palette.text }]}>
              Belum Ada Pengajuan Klaim
            </Text>
            <Text style={[styles.emptySubtitle, { color: palette.textSecondary }]}>
              Temukan barang milik Anda di katalog, lalu ajukan klaim dengan melampirkan foto KTM.
            </Text>
            <TouchableOpacity
              style={[styles.browseBtn, { backgroundColor: palette.primary }]}
              onPress={() => router.push('/explore')}
            >
              <Text style={[styles.browseBtnText, { color: palette.onPrimary }]}>
                Buka Katalog Barang
              </Text>
            </TouchableOpacity>
          </View>
        }
      />

      <StudentBottomNav activeTab="claims" />

      {/* Modal Detail Klaim */}
      <Modal
        visible={selectedClaim !== null}
        transparent
        animationType="slide"
        onRequestClose={() => setSelectedClaim(null)}
      >
        <View style={[styles.modalOverlay, { backgroundColor: palette.overlay }]}>
          <View
            style={[
              styles.modalContent,
              {
                backgroundColor: palette.surface,
                borderColor: palette.border,
                paddingBottom: Math.max(insets.bottom + 16, 20),
              },
            ]}
          >
            {selectedClaim && (
              <>
                <View style={styles.modalTop}>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.modalHeading, { color: palette.text }]}>
                      Detail Pengajuan Klaim
                    </Text>
                    <Text style={[styles.modalSubheading, { color: palette.textSecondary }]}>
                      {selectedClaim.id}
                    </Text>
                  </View>
                  <TouchableOpacity
                    onPress={() => setSelectedClaim(null)}
                    style={styles.closeModalBtn}
                  >
                    <Ionicons name="close" size={22} color={palette.text} />
                  </TouchableOpacity>
                </View>

                <ScrollView showsVerticalScrollIndicator={false}>
                  <View
                    style={[
                      styles.claimStatusSummary,
                      { backgroundColor: palette.surfaceMuted, borderColor: palette.border },
                    ]}
                  >
                    <Text style={[styles.summaryLabel, { color: palette.textSecondary }]}>
                      Status Terkini
                    </Text>
                    <View
                      style={[
                        styles.statusBadge,
                        {
                          backgroundColor: getStatusBadgeStyle(selectedClaim.status).bg,
                          borderColor: getStatusBadgeStyle(selectedClaim.status).border,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.statusBadgeText,
                          { color: getStatusBadgeStyle(selectedClaim.status).text },
                        ]}
                      >
                        {selectedClaim.status}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.infoBlock}>
                    <Text style={[styles.blockLabel, { color: palette.textSecondary }]}>
                      Barang yang Diklaim
                    </Text>
                    <Text style={[styles.blockValueBold, { color: palette.text }]}>
                      {selectedClaim.itemTitle}
                    </Text>
                    <Text style={[styles.blockValueSub, { color: palette.textSecondary }]}>
                      Kategori: {selectedClaim.itemCategory}
                    </Text>
                    {selectedClaim.itemImage && (
                      <SafeImage
                        uri={selectedClaim.itemImage}
                        fallbackType="found"
                        style={styles.modalItemImage}
                        resizeMode="cover"
                      />
                    )}
                  </View>

                  <View style={styles.infoBlock}>
                    <Text style={[styles.blockLabel, { color: palette.textSecondary }]}>
                      Data Pengaju
                    </Text>
                    <Text style={[styles.blockValue, { color: palette.text }]}>
                      {selectedClaim.studentName} (NIM: {selectedClaim.studentNim})
                    </Text>
                    <Text style={[styles.blockValueSub, { color: palette.textSecondary }]}>
                      {selectedClaim.studentFaculty}
                    </Text>
                    <Text style={[styles.blockValueSub, { color: palette.textSecondary }]}>
                      WhatsApp: {selectedClaim.studentPhone}
                    </Text>
                  </View>

                  <View style={styles.infoBlock}>
                    <Text style={[styles.blockLabel, { color: palette.textSecondary }]}>
                      Ciri Bukti Kepemilikan
                    </Text>
                    <Text
                      style={[
                        styles.blockValueDesc,
                        { backgroundColor: palette.surfaceMuted, color: palette.text },
                      ]}
                    >
                      {selectedClaim.proofDetails}
                    </Text>
                  </View>

                  {selectedClaim.status === 'Terverifikasi' ? (
                    <View
                      style={[
                        styles.instructionBox,
                        { backgroundColor: palette.successLight, borderColor: palette.success },
                      ]}
                    >
                      <Ionicons name="checkmark-circle" size={20} color={palette.success} />
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.instructionTitle, { color: palette.success }]}>
                          Barang Siap Diserahkan
                        </Text>
                        <Text style={[styles.instructionDesc, { color: palette.text }]}>
                          Datangi Pos Satpam Kampus (Gedung Rektorat Lt. 1) dengan menunjukkan KTM fisik asli Anda.
                        </Text>
                        {selectedClaim.verifiedAt ? (
                          <Text style={[styles.instructionDesc, { color: palette.textSecondary, marginTop: 4 }]}>
                            Diverifikasi {formatDisplayDateTime(selectedClaim.verifiedAt)}
                            {selectedClaim.verifiedBy ? ` oleh ${selectedClaim.verifiedBy}` : ''}.
                          </Text>
                        ) : null}
                      </View>
                    </View>
                  ) : selectedClaim.status === 'Klaim Ditolak' ? (
                    <View
                      style={[
                        styles.instructionBox,
                        { backgroundColor: palette.dangerLight, borderColor: palette.danger },
                      ]}
                    >
                      <Ionicons name="close-circle" size={20} color={palette.danger} />
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.instructionTitle, { color: palette.danger }]}>
                          Klaim Ditolak
                        </Text>
                        <Text style={[styles.instructionDesc, { color: palette.text }]}>
                          {selectedClaim.adminNotes ||
                            'Data atau bukti tidak sesuai dengan fisik barang yang diamankan.'}
                        </Text>
                        {selectedClaim.verifiedAt ? (
                          <Text style={[styles.instructionDesc, { color: palette.textSecondary, marginTop: 4 }]}>
                            Diproses {formatDisplayDateTime(selectedClaim.verifiedAt)}
                            {selectedClaim.verifiedBy ? ` oleh ${selectedClaim.verifiedBy}` : ''}.
                          </Text>
                        ) : null}
                      </View>
                    </View>
                  ) : (
                    <View
                      style={[
                        styles.instructionBox,
                        { backgroundColor: palette.warningLight, borderColor: palette.warning },
                      ]}
                    >
                      <Ionicons name="time-outline" size={20} color={palette.warning} />
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.instructionTitle, { color: palette.warning }]}>
                          Dalam Proses Verifikasi
                        </Text>
                        <Text style={[styles.instructionDesc, { color: palette.text }]}>
                          Petugas posko sedang mencocokkan data kepemilikan Anda.
                        </Text>
                      </View>
                    </View>
                  )}
                </ScrollView>

                <TouchableOpacity
                  style={[styles.modalClosePrimaryBtn, { backgroundColor: palette.primary }]}
                  onPress={() => setSelectedClaim(null)}
                >
                  <Text style={[styles.modalClosePrimaryBtnText, { color: palette.onPrimary }]}>
                    Tutup
                  </Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingHorizontal: Spacing.three,
    paddingBottom: 12,
    borderBottomWidth: 1,
  },
  headerTitle: {
    fontSize: Typography.size.title,
    lineHeight: Typography.lineHeight.title,
    fontWeight: '700',
  },
  headerSubtitle: {
    fontSize: Typography.size.caption,
    marginTop: 2,
  },
  infoBanner: {
    flexDirection: 'row',
    borderRadius: AppRadius.medium,
    padding: 12,
    marginHorizontal: Spacing.three,
    marginTop: 12,
    marginBottom: 4,
    gap: 10,
    borderWidth: 1,
    alignItems: 'center',
  },
  infoBannerTextWrap: {
    flex: 1,
  },
  infoBannerTitle: {
    fontSize: Typography.size.caption,
    fontWeight: '700',
  },
  infoBannerDesc: {
    fontSize: Typography.size.caption - 1,
    lineHeight: Typography.lineHeight.caption,
    marginTop: 2,
  },
  listContent: {
    padding: Spacing.three,
    paddingBottom: 24,
  },
  claimCard: {
    borderRadius: AppRadius.medium,
    padding: Spacing.three,
    marginBottom: 12,
    borderWidth: 1,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 10,
    gap: 8,
  },
  itemTitleWrap: {
    flex: 1,
  },
  itemCategory: {
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
    marginBottom: 2,
  },
  itemTitle: {
    fontSize: Typography.size.subtitle,
    fontWeight: '700',
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: AppRadius.small,
    borderWidth: 1,
  },
  statusBadgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  cardBody: {
    paddingTop: 8,
    borderTopWidth: 1,
    gap: 6,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  detailText: {
    fontSize: Typography.size.caption,
  },
  notesBox: {
    padding: 10,
    borderRadius: AppRadius.small,
    marginTop: 4,
    borderLeftWidth: 3,
  },
  notesLabel: {
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  notesContent: {
    fontSize: Typography.size.caption,
    marginTop: 2,
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
  },
  clickHintText: {
    fontSize: Typography.size.caption,
    fontWeight: '700',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 56,
    paddingHorizontal: 20,
  },
  emptyTitle: {
    fontSize: Typography.size.subtitle,
    fontWeight: '700',
    marginTop: 12,
  },
  emptySubtitle: {
    fontSize: Typography.size.body,
    textAlign: 'center',
    marginTop: 6,
    lineHeight: Typography.lineHeight.body,
    marginBottom: 20,
  },
  browseBtn: {
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderRadius: AppRadius.small,
  },
  browseBtnText: {
    fontSize: Typography.size.body,
    fontWeight: '700',
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  modalContent: {
    borderTopLeftRadius: AppRadius.medium,
    borderTopRightRadius: AppRadius.medium,
    borderTopWidth: 1,
    padding: Spacing.three + 4,
    maxHeight: '90%',
  },
  modalTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 14,
  },
  modalHeading: {
    fontSize: Typography.size.title,
    fontWeight: '700',
  },
  modalSubheading: {
    fontSize: Typography.size.caption,
    marginTop: 2,
  },
  closeModalBtn: {
    padding: 4,
  },
  claimStatusSummary: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    borderRadius: AppRadius.small,
    marginBottom: 14,
    borderWidth: 1,
  },
  summaryLabel: {
    fontSize: Typography.size.body,
    fontWeight: '600',
  },
  infoBlock: {
    marginBottom: 12,
  },
  blockLabel: {
    fontSize: Typography.size.caption,
    fontWeight: '600',
    marginBottom: 2,
  },
  blockValueBold: {
    fontSize: Typography.size.subtitle,
    fontWeight: '700',
  },
  blockValue: {
    fontSize: Typography.size.body,
    fontWeight: '600',
  },
  blockValueSub: {
    fontSize: Typography.size.caption,
    marginTop: 2,
  },
  blockValueDesc: {
    fontSize: Typography.size.body,
    lineHeight: Typography.lineHeight.body,
    padding: 10,
    borderRadius: AppRadius.small,
    marginTop: 4,
  },
  modalItemImage: {
    width: '100%',
    height: 130,
    borderRadius: AppRadius.small,
    marginTop: 8,
  },
  instructionBox: {
    flexDirection: 'row',
    padding: 12,
    borderRadius: AppRadius.small,
    gap: 10,
    marginTop: 6,
    marginBottom: 16,
    borderWidth: 1,
  },
  instructionTitle: {
    fontSize: Typography.size.body,
    fontWeight: '700',
  },
  instructionDesc: {
    fontSize: Typography.size.caption,
    marginTop: 2,
    lineHeight: Typography.lineHeight.caption,
  },
  modalClosePrimaryBtn: {
    borderRadius: AppRadius.small,
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: 8,
  },
  modalClosePrimaryBtnText: {
    fontSize: Typography.size.body,
    fontWeight: '700',
  },
});