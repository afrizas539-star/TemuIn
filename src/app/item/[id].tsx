import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useState } from 'react';
import {
  Alert,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ApiErrorMessage } from '@/components/ApiErrorMessage';
import { InteractiveCampusMapModal } from '@/components/InteractiveCampusMapModal';
import { SafeImage } from '@/components/SafeImage';
import { StatusBadge } from '@/components/StatusBadge';
import { isValidCoordinate } from '@/constants/campusBoundary';
import { STATUS_COLORS } from '@/constants/initialData';
import { AppRadius, getHeaderTopPadding, Spacing, Typography } from '@/constants/theme';
import { useAppPreferences } from '@/context/AppPreferencesContext';
import { useAuth } from '@/context/AuthContext';
import { useCampusData } from '@/context/CampusDataContext';
import { useNetwork } from '@/context/NetworkContext';
import { useTheme } from '@/hooks/use-theme';
import { AppApiError } from '@/services/api/httpErrors';
import { ItemStatus } from '@/types';

export default function ItemDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const palette = useTheme();
  const { resolvedTheme } = useAppPreferences();
  const { getItemById, updateItemStatus, deleteItem } = useCampusData();
  const { isAdminAuthenticated } = useAuth();
  const { connectionState } = useNetwork();

  const [showStatusModal, setShowStatusModal] = useState(false);
  const [showMapPreview, setShowMapPreview] = useState(false);
  const [actionError, setActionError] = useState<unknown>(null);

  const item = getItemById(id as string);

  if (!item) {
    const errorToDisplay =
      connectionState === 'offline'
        ? new AppApiError({
            isNetworkError: true,
            message: 'Koneksi gagal — server tidak dapat dijangkau.',
          })
        : new AppApiError({
            statusCode: 404,
            message: 'HTTP 404 — Barang yang kamu cari tidak ditemukan.',
          });

    return (
      <View style={[styles.container, styles.center, { backgroundColor: palette.background, padding: 24 }]}>
        <StatusBar style={resolvedTheme === 'dark' ? 'light' : 'dark'} />
        <ApiErrorMessage
          error={errorToDisplay}
          onRetry={() => router.replace('/explore')}
          containerStyle={{ width: '100%' }}
        />
        <TouchableOpacity
          style={[styles.backBtn, { backgroundColor: palette.primary }]}
          onPress={() => router.back()}
        >
          <Text style={[styles.backBtnText, { color: palette.onPrimary }]}>Kembali ke Katalog</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const isLost = item.type === 'lost';
  const DONE_STATUSES = [
    'Sudah Diambil',
    'Selesai',
    'SELESAI',
    'DIAMBIL / SELESAI',
    'Klaim Ditolak',
  ];
  const isItemAvailable =
    item.type === 'found' && !DONE_STATUSES.includes(item.status as string);
  const isUserAdmin = Boolean(isAdminAuthenticated);

  const LOST_STATUSES: ItemStatus[] = [
    'DALAM PENCARIAN',
    'BARANG DITEMUKAN',
    'SELESAI',
  ];

  const FOUND_STATUSES: ItemStatus[] = [
    'TERSEDIA',
    'DIAMBIL / SELESAI',
  ];

  const handleUpdateStatus = async (newStatus: ItemStatus) => {
    try {
      setActionError(null);
      await updateItemStatus(item.id, newStatus);
      setShowStatusModal(false);
      Alert.alert('Sukses', `Status barang diperbarui menjadi: ${newStatus}`);
    } catch (err) {
      setActionError(err);
    }
  };

  const handleDeleteItem = () => {
    Alert.alert(
      'Hapus Barang',
      'Apakah Anda yakin ingin menghapus data laporan barang ini?',
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Hapus',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteItem(item.id);
              router.back();
            } catch (err) {
              setActionError(err);
            }
          },
        },
      ]
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: palette.background }]}>
      <StatusBar style="light" />

      {/* Floating Back Button & Admin Action */}
      <View
        style={[
          styles.floatingHeader,
          { top: getHeaderTopPadding(insets.top) },
        ]}
      >
        <TouchableOpacity
          onPress={() => router.back()}
          style={[
            styles.floatingCircleBtn,
            { backgroundColor: palette.surface, borderColor: palette.border },
          ]}
          activeOpacity={0.8}
        >
          <Ionicons name="arrow-back" size={20} color={palette.text} />
        </TouchableOpacity>

        {isAdminAuthenticated && (
          <TouchableOpacity
            style={[styles.adminActionPill, { backgroundColor: palette.primary }]}
            onPress={() => setShowStatusModal(true)}
          >
            <Ionicons name="swap-horizontal" size={14} color={palette.onPrimary} />
            <Text style={[styles.adminActionPillText, { color: palette.onPrimary }]}>
              Ubah Status
            </Text>
          </TouchableOpacity>
        )}
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.imageContainer, { backgroundColor: palette.surfaceMuted }]}>
          <SafeImage
            uri={item.image}
            fallbackType={item.type}
            style={styles.image}
            resizeMode="cover"
          />
          <View
            style={[
              styles.typeBadgeOverlay,
              { backgroundColor: isLost ? palette.danger : palette.success },
            ]}
          >
            <Text style={[styles.typeBadgeText, { color: palette.onPrimary }]}>
              {isLost ? 'BARANG HILANG' : 'BARANG TEMUAN'}
            </Text>
          </View>
        </View>

        <View
          style={[
            styles.body,
            { backgroundColor: palette.surface, borderTopColor: palette.border },
          ]}
        >
          <ApiErrorMessage error={actionError} onDismiss={() => setActionError(null)} />

          <View style={styles.statusCategoryRow}>
            <StatusBadge status={item.status} size="medium" />
            <Text
              style={[
                styles.categoryBadge,
                {
                  color: palette.textSecondary,
                  backgroundColor: palette.surfaceMuted,
                  borderColor: palette.border,
                },
              ]}
            >
              {item.category}
            </Text>
          </View>

          <Text style={[styles.title, { color: palette.text }]}>{item.title}</Text>

          <View
            style={[
              styles.infoCard,
              { backgroundColor: palette.surfaceMuted, borderColor: palette.border },
            ]}
          >
            <View style={styles.infoRow}>
              <Ionicons name="business-outline" size={18} color={palette.primary} />
              <View style={styles.infoTextBox}>
                <Text style={[styles.infoLabel, { color: palette.textSecondary }]}>
                  Lingkup Fakultas / Unit
                </Text>
                <Text style={[styles.infoValue, { color: palette.text }]}>{item.faculty}</Text>
              </View>
            </View>

            <View style={[styles.infoDivider, { backgroundColor: palette.borderMuted }]} />

            <View style={styles.infoRow}>
              <Ionicons name="location-outline" size={18} color={palette.danger} />
              <View style={styles.infoTextBox}>
                <Text style={[styles.infoLabel, { color: palette.textSecondary }]}>
                  Lokasi Kejadian / Ditemukan
                </Text>
                <Text style={[styles.infoValue, { color: palette.text }]}>{item.location}</Text>
                {item.locationDetail && isValidCoordinate(item.locationDetail) && (
                  <TouchableOpacity
                    style={styles.coordRow}
                    onPress={() => setShowMapPreview(true)}
                    activeOpacity={0.75}
                  >
                    <Ionicons name="map-outline" size={14} color={palette.primary} />
                    <Text style={[styles.coordText, { color: palette.primary }]}>
                      Lihat Titik Peta ({item.locationDetail.latitude.toFixed(5)},{' '}
                      {item.locationDetail.longitude.toFixed(5)})
                    </Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>

            <View style={[styles.infoDivider, { backgroundColor: palette.borderMuted }]} />

            <View style={styles.infoRow}>
              <Ionicons name="time-outline" size={18} color={palette.success} />
              <View style={styles.infoTextBox}>
                <Text style={[styles.infoLabel, { color: palette.textSecondary }]}>
                  Waktu Kejadian
                </Text>
                <Text style={[styles.infoValue, { color: palette.text }]}>{item.date}</Text>
              </View>
            </View>

            <View style={[styles.infoDivider, { backgroundColor: palette.borderMuted }]} />

            <View style={styles.infoRow}>
              <Ionicons name="person-outline" size={18} color={palette.warning} />
              <View style={styles.infoTextBox}>
                <Text style={[styles.infoLabel, { color: palette.textSecondary }]}>
                  Pelapor / Penanggung Jawab
                </Text>
                <Text style={[styles.infoValue, { color: palette.text }]}>{item.reporter}</Text>
              </View>
            </View>
          </View>

          <Text style={[styles.sectionTitle, { color: palette.text }]}>
            Deskripsi & Ciri Khusus
          </Text>
          <View
            style={[
              styles.descriptionBox,
              { backgroundColor: palette.surfaceMuted, borderColor: palette.border },
            ]}
          >
            <Text style={[styles.descriptionText, { color: palette.text }]}>
              {item.description}
            </Text>
          </View>

          {item.reward && (
            <View
              style={[
                styles.rewardCard,
                { backgroundColor: palette.warningLight, borderColor: palette.warning },
              ]}
            >
              <Ionicons name="gift-outline" size={18} color={palette.warning} />
              <View style={{ flex: 1 }}>
                <Text style={[styles.rewardTitle, { color: palette.warning }]}>
                  Imbalan dari Pelapor
                </Text>
                <Text style={[styles.rewardValue, { color: palette.text }]}>{item.reward}</Text>
              </View>
            </View>
          )}

          <View
            style={[
              styles.sopPickupCard,
              { backgroundColor: palette.primaryLight, borderColor: palette.border },
            ]}
          >
            <Ionicons name="shield-checkmark-outline" size={18} color={palette.primary} />
            <View style={{ flex: 1 }}>
              <Text style={[styles.sopPickupTitle, { color: palette.text }]}>
                Prosedur Klaim & Pengambilan
              </Text>
              <Text style={[styles.sopPickupText, { color: palette.textSecondary }]}>
                {item.type === 'found'
                  ? 'Ajukan klaim lewat tombol di bawah dengan melampirkan foto KTM dan ciri khusus barang. Pengambilan dilakukan di Posko Keamanan Kampus.'
                  : 'Laporan kehilangan sedang dipantau petugas posko. Hubungi posko keamanan jika Anda menemukan barang yang sesuai.'}
              </Text>
            </View>
          </View>

          {isAdminAuthenticated && (
            <View
              style={[
                styles.adminActionCard,
                { backgroundColor: palette.surfaceMuted, borderColor: palette.border },
              ]}
            >
              <Text style={[styles.adminActionTitle, { color: palette.text }]}>
                Menu Pengelola (Admin)
              </Text>
              <View style={styles.adminActionBtnRow}>
                <TouchableOpacity
                  style={[styles.adminStatusBtn, { backgroundColor: palette.primary }]}
                  onPress={() => setShowStatusModal(true)}
                >
                  <Ionicons name="swap-horizontal" size={16} color={palette.onPrimary} />
                  <Text style={[styles.adminStatusBtnText, { color: palette.onPrimary }]}>
                    Ubah Status
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.adminDeleteBtn,
                    { backgroundColor: palette.dangerLight, borderColor: palette.danger },
                  ]}
                  onPress={handleDeleteItem}
                >
                  <Ionicons name="trash-outline" size={16} color={palette.danger} />
                  <Text style={[styles.adminDeleteBtnText, { color: palette.danger }]}>
                    Hapus Data
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        </View>
      </ScrollView>

      {/* Bottom Sticky Action Bar */}
      <View
        style={[
          styles.bottomActionBar,
          {
            backgroundColor: palette.surface,
            borderTopColor: palette.border,
            paddingBottom: Math.max(insets.bottom, 12),
          },
        ]}
      >
        <TouchableOpacity
          style={[
            styles.sharePoskoBtn,
            { backgroundColor: palette.surfaceMuted, borderColor: palette.border },
          ]}
          activeOpacity={0.7}
          onPress={() =>
            Alert.alert(
              'Posko Keamanan Kampus',
              'Hubungi Pos Satpam Utama: Ext. 101 atau kunjungi Posko di Gerbang Utama Kampus.'
            )
          }
        >
          <Ionicons name="call-outline" size={18} color={palette.text} />
          <Text style={[styles.sharePoskoBtnText, { color: palette.text }]}>Posko</Text>
        </TouchableOpacity>

        {isUserAdmin && isItemAvailable ? (
          <TouchableOpacity
            style={[styles.mainClaimBtn, { backgroundColor: palette.primary }]}
            activeOpacity={0.8}
            onPress={() => router.push(`/claim/${item.id}` as any)}
          >
            <Ionicons name="clipboard-outline" size={18} color={palette.onPrimary} />
            <Text style={[styles.mainClaimBtnText, { color: palette.onPrimary }]}>
              Input Pengambilan (Petugas)
            </Text>
          </TouchableOpacity>
        ) : !isUserAdmin && isItemAvailable ? (
          <TouchableOpacity
            style={[styles.mainClaimBtn, { backgroundColor: palette.primary }]}
            activeOpacity={0.8}
            onPress={() => router.push(`/claim/${item.id}` as any)}
          >
            <Ionicons name="hand-right-outline" size={18} color={palette.onPrimary} />
            <Text style={[styles.mainClaimBtnText, { color: palette.onPrimary }]}>
              Ajukan Klaim Barang Ini
            </Text>
          </TouchableOpacity>
        ) : (
          <View
            style={[
              styles.disabledClaimBtn,
              { backgroundColor: palette.surfaceMuted, borderColor: palette.border },
            ]}
          >
            <Ionicons name="lock-closed-outline" size={16} color={palette.textSecondary} />
            <Text style={[styles.disabledClaimBtnText, { color: palette.textSecondary }]}>
              {DONE_STATUSES.includes(item.status as string)
                ? 'Barang Sudah Diambil / Selesai'
                : item.type === 'lost'
                ? `Laporan Kehilangan (${item.status})`
                : 'Pengambilan Tidak Tersedia'}
            </Text>
          </View>
        )}
      </View>

      {/* Modal Ubah Status Admin */}
      <Modal
        visible={showStatusModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowStatusModal(false)}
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
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: palette.text }]}>Ubah Status Barang</Text>
              <TouchableOpacity onPress={() => setShowStatusModal(false)}>
                <Ionicons name="close" size={22} color={palette.text} />
              </TouchableOpacity>
            </View>

            <Text style={[styles.modalSub, { color: palette.textSecondary }]}>
              Pilih status terkini untuk disinkronkan ke aplikasi mahasiswa:
            </Text>

            {(item.type === 'lost' ? LOST_STATUSES : FOUND_STATUSES).map((st) => {
              const isCurrent = item.status === st;
              const colorInfo = STATUS_COLORS[st];
              return (
                <TouchableOpacity
                  key={st}
                  style={[
                    styles.statusOption,
                    {
                      backgroundColor: isCurrent ? palette.primaryLight : palette.surfaceMuted,
                      borderColor: isCurrent ? palette.primary : palette.border,
                    },
                  ]}
                  onPress={() => handleUpdateStatus(st)}
                >
                  <View
                    style={[
                      styles.statusDot,
                      { backgroundColor: colorInfo?.text || palette.primary },
                    ]}
                  />
                  <Text
                    style={[
                      styles.statusOptionText,
                      { color: isCurrent ? palette.primary : palette.text },
                      isCurrent && styles.statusOptionTextCurrent,
                    ]}
                  >
                    {st}
                  </Text>
                  {isCurrent && (
                    <Ionicons name="checkmark-circle" size={18} color={palette.primary} />
                  )}
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      </Modal>

      {item.locationDetail && isValidCoordinate(item.locationDetail) && (
        <InteractiveCampusMapModal
          visible={showMapPreview}
          onClose={() => setShowMapPreview(false)}
          onConfirmLocation={() => setShowMapPreview(false)}
          initialCoordinate={{
            latitude: item.locationDetail.latitude,
            longitude: item.locationDetail.longitude,
          }}
          readOnly
          markerKind={item.type}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  center: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  backBtn: {
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderRadius: AppRadius.small,
    marginTop: 12,
  },
  backBtnText: {
    fontWeight: '700',
    fontSize: Typography.size.body,
  },
  floatingHeader: {
    position: 'absolute',
    left: Spacing.three,
    right: Spacing.three,
    zIndex: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  floatingCircleBtn: {
    width: 40,
    height: 40,
    borderRadius: AppRadius.small,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  adminActionPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: AppRadius.small,
    gap: 6,
  },
  adminActionPillText: {
    fontSize: Typography.size.caption,
    fontWeight: '700',
  },
  scrollContent: {
    paddingBottom: 100,
  },
  imageContainer: {
    width: '100%',
    height: 270,
    position: 'relative',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  typeBadgeOverlay: {
    position: 'absolute',
    bottom: 24,
    left: 16,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: AppRadius.small,
  },
  typeBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.4,
  },
  body: {
    padding: Spacing.three + 4,
    borderTopLeftRadius: AppRadius.medium,
    borderTopRightRadius: AppRadius.medium,
    borderTopWidth: 1,
    marginTop: -14,
  },
  statusCategoryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  categoryBadge: {
    fontSize: Typography.size.caption,
    fontWeight: '600',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: AppRadius.small,
    borderWidth: 1,
  },
  title: {
    fontSize: Typography.size.title,
    lineHeight: Typography.lineHeight.title,
    fontWeight: '700',
    marginBottom: Spacing.three,
  },
  infoCard: {
    borderRadius: AppRadius.medium,
    padding: Spacing.three - 2,
    borderWidth: 1,
    marginBottom: Spacing.three + 4,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  infoTextBox: {
    flex: 1,
  },
  infoLabel: {
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  infoValue: {
    fontSize: Typography.size.body,
    fontWeight: '600',
    marginTop: 2,
  },
  coordRow: {
    marginTop: 4,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  coordText: {
    fontSize: 11,
    fontWeight: '600',
  },
  infoDivider: {
    height: 1,
    marginVertical: 10,
  },
  sectionTitle: {
    fontSize: Typography.size.subtitle,
    fontWeight: '700',
    marginBottom: 8,
  },
  descriptionBox: {
    padding: Spacing.three - 2,
    borderRadius: AppRadius.medium,
    borderWidth: 1,
    marginBottom: Spacing.three,
  },
  descriptionText: {
    fontSize: Typography.size.body,
    lineHeight: Typography.lineHeight.body,
  },
  rewardCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: AppRadius.small,
    gap: 10,
    marginBottom: Spacing.three,
    borderWidth: 1,
  },
  rewardTitle: {
    fontSize: 11,
    fontWeight: '700',
  },
  rewardValue: {
    fontSize: Typography.size.body,
    fontWeight: '700',
    marginTop: 1,
  },
  sopPickupCard: {
    flexDirection: 'row',
    padding: 12,
    borderRadius: AppRadius.medium,
    gap: 10,
    marginBottom: Spacing.three,
    borderWidth: 1,
    alignItems: 'flex-start',
  },
  sopPickupTitle: {
    fontSize: Typography.size.body,
    fontWeight: '700',
    marginBottom: 3,
  },
  sopPickupText: {
    fontSize: Typography.size.caption,
    lineHeight: Typography.lineHeight.caption,
  },
  adminActionCard: {
    padding: 14,
    borderRadius: AppRadius.medium,
    borderWidth: 1,
    marginTop: 4,
  },
  adminActionTitle: {
    fontSize: Typography.size.body,
    fontWeight: '700',
    marginBottom: 10,
  },
  adminActionBtnRow: {
    flexDirection: 'row',
    gap: 10,
  },
  adminStatusBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: AppRadius.small,
    gap: 6,
  },
  adminStatusBtnText: {
    fontSize: Typography.size.caption,
    fontWeight: '700',
  },
  adminDeleteBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    paddingVertical: 10,
    borderRadius: AppRadius.small,
    gap: 6,
  },
  adminDeleteBtnText: {
    fontSize: Typography.size.caption,
    fontWeight: '700',
  },
  bottomActionBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    borderTopWidth: 1,
    paddingHorizontal: Spacing.three,
    paddingTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  sharePoskoBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: AppRadius.small,
    gap: 6,
  },
  sharePoskoBtnText: {
    fontSize: Typography.size.body,
    fontWeight: '700',
  },
  mainClaimBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: AppRadius.small,
    gap: 8,
  },
  mainClaimBtnText: {
    fontSize: Typography.size.body,
    fontWeight: '700',
  },
  disabledClaimBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    paddingVertical: 12,
    borderRadius: AppRadius.small,
    gap: 6,
  },
  disabledClaimBtnText: {
    fontSize: Typography.size.caption,
    fontWeight: '600',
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
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  modalTitle: {
    fontSize: Typography.size.title,
    fontWeight: '700',
  },
  modalSub: {
    fontSize: Typography.size.caption,
    marginBottom: Spacing.three,
  },
  statusOption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: AppRadius.small,
    marginBottom: 8,
    borderWidth: 1,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 10,
  },
  statusOptionText: {
    flex: 1,
    fontSize: Typography.size.body,
    fontWeight: '600',
  },
  statusOptionTextCurrent: {
    fontWeight: '700',
  },
});
