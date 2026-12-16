import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  Modal,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

import { AdminCameraPicker } from '@/components/AdminCameraPicker';
import { AdminShell } from '@/components/AdminShell';
import { ApiErrorMessage } from '@/components/ApiErrorMessage';
import { SafeImage } from '@/components/SafeImage';
import { AppRadius, Spacing, Typography } from '@/constants/theme';
import { useAppPreferences } from '@/context/AppPreferencesContext';
import { useAuth } from '@/context/AuthContext';
import { useCampusData } from '@/context/CampusDataContext';
import { useTheme } from '@/hooks/use-theme';
import { apiService } from '@/services/api/apiService';
import { getSignedIdCardUrl } from '@/services/supabase/storageService';
import { ClaimRequest, ClaimStatus } from '@/types';
import { formatDisplayDateTime } from '@/utils/dateFormat';

export interface VerificationPayload {
  claimId: string;
  approved: boolean;
  notes: string;
}

/**
 * Custom Async Function yang memvalidasi catatan admin menggunakan Promise
 * dengan fungsi resolve() saat valid, dan reject() saat ada alasan kosong.
 */
function validateVerificationAsync(payload: VerificationPayload): Promise<VerificationPayload> {
  return new Promise((resolve, reject) => {
    if (!payload.approved && !payload.notes.trim()) {
      reject(new Error('Catatan penolakan wajib diisi agar mahasiswa mengetahui alasannya.'));
    } else {
      resolve(payload);
    }
  });
}

const isDirectRenderableUri = (uri: string) =>
  uri.startsWith('http://') ||
  uri.startsWith('https://') ||
  uri.startsWith('data:') ||
  uri.startsWith('file:') ||
  uri.startsWith('content:');

export default function AdminClaimsScreen() {
  const router = useRouter();
  const palette = useTheme();
  const { resolvedTheme } = useAppPreferences();
  const { isAdminAuthenticated, adminProfile, role, isLoadingAuth } = useAuth();
  const { claims, verifyClaim, refreshData } = useCampusData();

  useEffect(() => {
    if (!isLoadingAuth && !isAdminAuthenticated) {
      if (role === 'student') {
        Alert.alert(
          'Akses Ditolak',
          'Mahasiswa tidak memiliki izin mengakses panel verifikasi klaim.'
        );
        router.replace('/home');
      } else {
        router.replace('/login');
      }
    }
  }, [isAdminAuthenticated, role, isLoadingAuth, router]);

  const [filterStatus, setFilterStatus] = useState<string>('Semua');
  const [searchQuery, setSearchQuery] = useState('');
  const [isRefreshing, setIsRefreshing] = useState(false);

  const [selectedClaim, setSelectedClaim] = useState<ClaimRequest | null>(null);
  const [adminNotes, setAdminNotes] = useState('');
  const [handoverPhoto, setHandoverPhoto] = useState<string>('');
  const [signedIdCardUri, setSignedIdCardUri] = useState<string>('');
  const [isLoadingIdCard, setIsLoadingIdCard] = useState(false);
  const [idCardError, setIdCardError] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [showFullIdCard, setShowFullIdCard] = useState(false);
  const [verifyError, setVerifyError] = useState<unknown>(null);

  const filteredClaims = claims.filter((c) => {
    const matchStatus = filterStatus === 'Semua' || c.status === filterStatus;
    const q = searchQuery.trim().toLowerCase();
    const matchSearch =
      !q ||
      c.itemTitle.toLowerCase().includes(q) ||
      c.studentName.toLowerCase().includes(q) ||
      c.studentNim.toLowerCase().includes(q) ||
      c.studentFaculty.toLowerCase().includes(q) ||
      c.studentPhone.toLowerCase().includes(q);
    return matchStatus && matchSearch;
  });

  const resolveIdCardPreview = async (claim: ClaimRequest) => {
    const rawPath = claim.idCardImage?.trim() || '';
    if (!rawPath) {
      setSignedIdCardUri('');
      setIdCardError('');
      setIsLoadingIdCard(false);
      return;
    }

    if (isDirectRenderableUri(rawPath)) {
      setSignedIdCardUri(rawPath);
      setIdCardError('');
      setIsLoadingIdCard(false);
      return;
    }

    setIsLoadingIdCard(true);
    setIdCardError('');
    setSignedIdCardUri('');
    try {
      const signed = await getSignedIdCardUrl(rawPath);
      if (signed) {
        setSignedIdCardUri(signed);
      } else {
        setIdCardError('Gagal membuat tautan aman untuk foto KTM.');
      }
    } catch {
      setIdCardError('Foto KTM tidak dapat dimuat dari penyimpanan.');
    } finally {
      setIsLoadingIdCard(false);
    }
  };

  const handleOpenDetail = (claim: ClaimRequest) => {
    setSelectedClaim(claim);
    setAdminNotes(claim.adminNotes || '');
    setHandoverPhoto('');
    setVerifyError(null);
    setShowFullIdCard(false);
    resolveIdCardPreview(claim);
  };

  const handleRefresh = () => {
    setIsRefreshing(true);
    refreshData().finally(() => setIsRefreshing(false));
  };

  const handleVerify = (approved: boolean) => {
    if (!selectedClaim) return;

    setIsProcessing(true);
    setVerifyError(null);

    const fullNotes = handoverPhoto
      ? `${adminNotes.trim()} [Foto Dokumentasi Penyerahan: ${handoverPhoto}]`.trim()
      : adminNotes.trim();

    validateVerificationAsync({
      claimId: selectedClaim.id,
      approved,
      notes: fullNotes,
    })
      .then((validPayload: VerificationPayload) => {
        return apiService
          .verifyClaim(
            validPayload.claimId,
            validPayload.approved,
            validPayload.notes
          )
          .catch((apiErr) => {
            console.warn(
              '[AdminClaims] REST API server tidak terjangkau, status diperbarui secara lokal:',
              apiErr.message
            );
            return null;
          });
      })
      .then(() => {
        return verifyClaim(selectedClaim.id, approved, fullNotes, adminProfile.name);
      })
      .then((res) => {
        if (res.success) {
          Alert.alert('Sukses', res.message);
          setSelectedClaim(null);
        } else {
          throw new Error(res.message || 'Terjadi kesalahan saat memverifikasi klaim.');
        }
      })
      .catch((err: Error) => {
        setVerifyError(err.message);
        Alert.alert('Perhatian', err.message);
      })
      .finally(() => {
        setIsProcessing(false);
      });
  };

  const getStatusBadge = (st: ClaimStatus) => {
    switch (st) {
      case 'Terverifikasi':
        return {
          bg: palette.successLight,
          text: palette.success,
          border: palette.success,
        };
      case 'Klaim Ditolak':
        return {
          bg: palette.dangerLight,
          text: palette.danger,
          border: palette.danger,
        };
      default:
        return {
          bg: palette.warningLight,
          text: palette.warning,
          border: palette.warning,
        };
    }
  };

  const pendingCount = claims.filter((c) => c.status === 'Menunggu Verifikasi').length;

  if (isLoadingAuth || !isAdminAuthenticated) {
    return <View style={{ flex: 1, backgroundColor: palette.background }} />;
  }

  return (
    <AdminShell
      activeTab="claims"
      title="Verifikasi Klaim"
      subtitle={`${pendingCount} menunggu • Total ${claims.length} permohonan klaim`}
    >
      <StatusBar style={resolvedTheme === 'dark' ? 'light' : 'dark'} />

      {/* Filter & Search Section */}
      <View
        style={[
          styles.filterSection,
          {
            backgroundColor: palette.surface,
            borderBottomColor: palette.border,
          },
        ]}
      >
        <View
          style={[
            styles.searchBar,
            {
              backgroundColor: palette.background,
              borderColor: palette.border,
            },
          ]}
        >
          <Ionicons name="search-outline" size={18} color={palette.textSecondary} />
          <TextInput
            style={[styles.searchInput, { color: palette.text }]}
            placeholder="Cari nama mahasiswa, NIM, barang, atau fakultas..."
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

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterBar}
        >
          {['Semua', 'Menunggu Verifikasi', 'Terverifikasi', 'Klaim Ditolak'].map((tab) => {
            const isActive = filterStatus === tab;
            return (
              <TouchableOpacity
                key={tab}
                style={[
                  styles.filterChip,
                  {
                    backgroundColor: isActive ? palette.primary : palette.background,
                    borderColor: isActive ? palette.primary : palette.border,
                  },
                ]}
                onPress={() => setFilterStatus(tab)}
              >
                <Text
                  style={[
                    styles.filterText,
                    { color: isActive ? palette.onPrimary : palette.textSecondary },
                  ]}
                >
                  {tab}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* Claims List */}
      <FlatList
        data={filteredClaims}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={handleRefresh}
            tintColor={palette.primary}
            colors={[palette.primary]}
          />
        }
        renderItem={({ item }) => {
          const badge = getStatusBadge(item.status);
          return (
            <TouchableOpacity
              style={[
                styles.claimCard,
                {
                  backgroundColor: palette.surface,
                  borderColor: palette.border,
                },
              ]}
              activeOpacity={0.85}
              onPress={() => handleOpenDetail(item)}
            >
              <View style={styles.cardTopRow}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.cardCategory, { color: palette.primary }]}>
                    {item.itemCategory}
                  </Text>
                  <Text
                    style={[styles.cardItemTitle, { color: palette.text }]}
                    numberOfLines={1}
                  >
                    {item.itemTitle}
                  </Text>
                </View>

                <View
                  style={[
                    styles.statusPill,
                    { backgroundColor: badge.bg, borderColor: badge.border },
                  ]}
                >
                  <Text style={[styles.statusPillText, { color: badge.text }]}>
                    {item.status}
                  </Text>
                </View>
              </View>

              <View style={[styles.divider, { backgroundColor: palette.borderMuted }]} />

              <View style={styles.infoRow}>
                <Ionicons name="person-outline" size={14} color={palette.primary} />
                <Text style={[styles.infoName, { color: palette.text }]}>
                  {item.studentName} • NIM {item.studentNim}
                </Text>
              </View>

              <View style={styles.infoRow}>
                <Ionicons name="school-outline" size={14} color={palette.textSecondary} />
                <Text style={[styles.infoSub, { color: palette.textSecondary }]}>
                  {item.studentFaculty}
                </Text>
              </View>

              <View style={styles.infoRow}>
                <Ionicons name="call-outline" size={14} color={palette.textSecondary} />
                <Text style={[styles.infoSub, { color: palette.textSecondary }]}>
                  WA: {item.studentPhone}
                </Text>
              </View>

              <View
                style={[
                  styles.ktmAttachedBadge,
                  {
                    backgroundColor: palette.warningLight,
                    borderColor: palette.warning,
                  },
                ]}
              >
                <Ionicons name="card-outline" size={13} color={palette.warning} />
                <Text style={[styles.ktmAttachedText, { color: palette.warning }]}>
                  {item.idCardImage
                    ? 'Foto KTM/KTP Terlampir (Khusus Petugas)'
                    : 'Tanpa Lampiran KTM'}
                </Text>
              </View>

              <View style={styles.cardFooter}>
                <Text style={[styles.submittedAt, { color: palette.textMuted }]}>
                  {formatDisplayDateTime(item.createdAt)}
                </Text>
                <View style={styles.reviewBtn}>
                  <Text style={[styles.reviewBtnText, { color: palette.primary }]}>
                    Periksa Data & KTM
                  </Text>
                  <Ionicons name="chevron-forward" size={14} color={palette.primary} />
                </View>
              </View>
            </TouchableOpacity>
          );
        }}
        ListEmptyComponent={
          <View
            style={[
              styles.emptyContainer,
              {
                backgroundColor: palette.surface,
                borderColor: palette.border,
              },
            ]}
          >
            <Ionicons name="file-tray-outline" size={40} color={palette.textMuted} />
            <Text style={[styles.emptyTitle, { color: palette.text }]}>
              Tidak ada permohonan klaim
            </Text>
            <Text style={[styles.emptySub, { color: palette.textSecondary }]}>
              Tidak ada klaim yang cocok dengan pencarian atau filter status ini.
            </Text>
          </View>
        }
      />

      {/* Modal Detail Verifikasi & Review KTM */}
      <Modal
        visible={selectedClaim !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setSelectedClaim(null)}
      >
        <View style={[styles.modalOverlay, { backgroundColor: palette.overlay }]}>
          <View
            style={[
              styles.modalContent,
              {
                backgroundColor: palette.surface,
                borderColor: palette.border,
              },
            ]}
          >
            {selectedClaim && (
              <>
                <View style={styles.modalHeader}>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.modalHeading, { color: palette.text }]}>
                      Verifikasi Identitas Mahasiswa
                    </Text>
                    <Text style={[styles.modalSubheading, { color: palette.textSecondary }]}>
                      ID Klaim: {selectedClaim.id} • {formatDisplayDateTime(selectedClaim.createdAt)}
                    </Text>
                    {selectedClaim.verifiedAt ? (
                      <Text style={[styles.modalSubheading, { color: palette.textMuted }]}>
                        Diverifikasi: {formatDisplayDateTime(selectedClaim.verifiedAt)}
                        {selectedClaim.verifiedBy ? ` oleh ${selectedClaim.verifiedBy}` : ''}
                      </Text>
                    ) : null}
                  </View>
                  <TouchableOpacity
                    onPress={() => setSelectedClaim(null)}
                    style={styles.closeBtn}
                  >
                    <Ionicons name="close" size={22} color={palette.text} />
                  </TouchableOpacity>
                </View>

                <ScrollView
                  showsVerticalScrollIndicator={false}
                  keyboardShouldPersistTaps="handled"
                >
                  {/* Barang Target */}
                  <View
                    style={[
                      styles.targetItemBox,
                      {
                        backgroundColor: palette.primaryLight,
                        borderColor: palette.primary,
                      },
                    ]}
                  >
                    <Text style={[styles.targetLabel, { color: palette.primary }]}>
                      Barang yang Diklaim
                    </Text>
                    <Text style={[styles.targetTitle, { color: palette.text }]}>
                      {selectedClaim.itemTitle}
                    </Text>
                    <Text style={[styles.targetCategory, { color: palette.textSecondary }]}>
                      Kategori: {selectedClaim.itemCategory}
                    </Text>
                  </View>

                  {/* Data Mahasiswa */}
                  <View
                    style={[
                      styles.sectionBox,
                      {
                        backgroundColor: palette.background,
                        borderColor: palette.border,
                      },
                    ]}
                  >
                    <Text style={[styles.boxTitle, { color: palette.text }]}>
                      Data Mahasiswa Pengaju
                    </Text>
                    <View style={styles.dataGrid}>
                      <Text style={[styles.dataKey, { color: palette.textSecondary }]}>
                        Nama Lengkap
                      </Text>
                      <Text style={[styles.dataVal, { color: palette.text }]}>
                        {selectedClaim.studentName}
                      </Text>
                    </View>
                    <View style={styles.dataGrid}>
                      <Text style={[styles.dataKey, { color: palette.textSecondary }]}>
                        NIM Kampus
                      </Text>
                      <Text style={[styles.dataVal, { color: palette.text }]}>
                        {selectedClaim.studentNim}
                      </Text>
                    </View>
                    <View style={styles.dataGrid}>
                      <Text style={[styles.dataKey, { color: palette.textSecondary }]}>
                        Fakultas / Prodi
                      </Text>
                      <Text style={[styles.dataVal, { color: palette.text }]}>
                        {selectedClaim.studentFaculty}
                      </Text>
                    </View>
                    <View style={styles.dataGrid}>
                      <Text style={[styles.dataKey, { color: palette.textSecondary }]}>
                        No WhatsApp
                      </Text>
                      <Text style={[styles.dataVal, { color: palette.text }]}>
                        {selectedClaim.studentPhone}
                      </Text>
                    </View>
                  </View>

                  {/* Bukti Ciri Khusus */}
                  <View
                    style={[
                      styles.sectionBox,
                      {
                        backgroundColor: palette.background,
                        borderColor: palette.border,
                      },
                    ]}
                  >
                    <Text style={[styles.boxTitle, { color: palette.text }]}>
                      Rincian Ciri Khusus (Bukti Kepemilikan)
                    </Text>
                    <Text style={[styles.proofText, { color: palette.text }]}>
                      {selectedClaim.proofDetails}
                    </Text>
                  </View>

                  {/* FOTO SENSITIF KTM/KTP (ADMIN ONLY) */}
                  <View
                    style={[
                      styles.sectionBox,
                      {
                        backgroundColor: palette.warningLight,
                        borderColor: palette.warning,
                      },
                    ]}
                  >
                    <View style={styles.sensitiveHeaderRow}>
                      <Ionicons
                        name="shield-checkmark-outline"
                        size={16}
                        color={palette.warning}
                      />
                      <Text style={[styles.sensitiveHeading, { color: palette.warning }]}>
                        Foto KTM / KTP Terlampir (Khusus Petugas)
                      </Text>
                    </View>
                    <Text style={[styles.sensitiveHint, { color: palette.textSecondary }]}>
                      Cocokkan Nama ({selectedClaim.studentName}) dan NIM (
                      {selectedClaim.studentNim}) dengan foto kartu identitas:
                    </Text>

                    {isLoadingIdCard ? (
                      <View
                        style={[
                          styles.noKtmBox,
                          {
                            backgroundColor: palette.surface,
                            borderColor: palette.border,
                          },
                        ]}
                      >
                        <ActivityIndicator size="small" color={palette.primary} />
                        <Text
                          style={[
                            styles.noKtmText,
                            { color: palette.textSecondary, marginTop: Spacing.one },
                          ]}
                        >
                          Memuat tautan aman foto KTM...
                        </Text>
                      </View>
                    ) : idCardError ? (
                      <View
                        style={[
                          styles.noKtmBox,
                          {
                            backgroundColor: palette.surface,
                            borderColor: palette.danger,
                          },
                        ]}
                      >
                        <Text style={[styles.noKtmText, { color: palette.danger }]}>
                          {idCardError}
                        </Text>
                        <TouchableOpacity
                          style={[
                            styles.retryKtmBtn,
                            {
                              backgroundColor: palette.primaryLight,
                              borderColor: palette.primary,
                            },
                          ]}
                          onPress={() => resolveIdCardPreview(selectedClaim)}
                        >
                          <Text style={[styles.retryKtmText, { color: palette.primary }]}>
                            Coba Muat Ulang
                          </Text>
                        </TouchableOpacity>
                      </View>
                    ) : signedIdCardUri ? (
                      <TouchableOpacity
                        activeOpacity={0.9}
                        onPress={() => setShowFullIdCard(true)}
                        style={[
                          styles.ktmImageWrapper,
                          { backgroundColor: palette.cameraBackdrop },
                        ]}
                      >
                        <SafeImage
                          uri={signedIdCardUri}
                          style={styles.ktmImage}
                          resizeMode="cover"
                        />
                        <View
                          style={[
                            styles.zoomHintBadge,
                            { backgroundColor: palette.cameraOverlay },
                          ]}
                        >
                          <Ionicons
                            name="scan-outline"
                            size={14}
                            color={palette.onPrimary}
                          />
                          <Text
                            style={[styles.zoomHintText, { color: palette.onPrimary }]}
                          >
                            Ketuk untuk Perbesar
                          </Text>
                        </View>
                      </TouchableOpacity>
                    ) : (
                      <View
                        style={[
                          styles.noKtmBox,
                          {
                            backgroundColor: palette.surface,
                            borderColor: palette.border,
                          },
                        ]}
                      >
                        <Text style={[styles.noKtmText, { color: palette.textSecondary }]}>
                          Tidak ada foto KTM yang diunggah.
                        </Text>
                      </View>
                    )}
                  </View>

                  <ApiErrorMessage
                    error={verifyError}
                    onDismiss={() => setVerifyError(null)}
                  />

                  {/* Dokumentasi Penyerahan Barang */}
                  <View
                    style={[
                      styles.sectionBox,
                      {
                        backgroundColor: palette.background,
                        borderColor: palette.border,
                      },
                    ]}
                  >
                    <Text style={[styles.boxTitle, { color: palette.text }]}>
                      Dokumentasi Penyerahan Barang Fisik
                    </Text>
                    <Text
                      style={[
                        styles.fieldHint,
                        { color: palette.textSecondary },
                      ]}
                    >
                      Ambil foto dokumentasi saat barang temuan diserahkan kepada pemohon.
                    </Text>
                    <AdminCameraPicker
                      imageUri={handoverPhoto}
                      onImageUploaded={(url) => setHandoverPhoto(url)}
                      onImageRemoved={() => setHandoverPhoto('')}
                      title="Foto Serah Terima Barang"
                      subtitle="Dokumentasikan bukti penyerahan barang secara visual"
                      storageFolder="handover"
                    />
                  </View>

                  {/* Admin Notes Input */}
                  <View
                    style={[
                      styles.sectionBox,
                      {
                        backgroundColor: palette.background,
                        borderColor: palette.border,
                      },
                    ]}
                  >
                    <Text style={[styles.boxTitle, { color: palette.text }]}>
                      Catatan Petugas (Opsional jika Setuju, Wajib jika Ditolak)
                    </Text>
                    <TextInput
                      style={[
                        styles.notesInput,
                        {
                          backgroundColor: palette.surface,
                          borderColor: palette.border,
                          color: palette.text,
                        },
                      ]}
                      placeholder="Masukkan catatan verifikasi atau alasan penolakan..."
                      placeholderTextColor={palette.textMuted}
                      multiline
                      numberOfLines={3}
                      value={adminNotes}
                      onChangeText={setAdminNotes}
                    />
                  </View>

                  {/* Action Buttons */}
                  <View style={styles.modalActionButtons}>
                    <TouchableOpacity
                      style={[
                        styles.approveBtn,
                        { backgroundColor: palette.success },
                        isProcessing && { opacity: 0.6 },
                      ]}
                      onPress={() => handleVerify(true)}
                      disabled={isProcessing}
                    >
                      <Ionicons
                        name="checkmark-circle-outline"
                        size={18}
                        color={palette.onPrimary}
                      />
                      <Text style={[styles.approveBtnText, { color: palette.onPrimary }]}>
                        {isProcessing ? 'Memproses...' : 'Setujui & Verifikasi'}
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={[
                        styles.rejectBtn,
                        {
                          backgroundColor: palette.dangerLight,
                          borderColor: palette.danger,
                        },
                        isProcessing && { opacity: 0.6 },
                      ]}
                      onPress={() => handleVerify(false)}
                      disabled={isProcessing}
                    >
                      <Ionicons
                        name="close-circle-outline"
                        size={18}
                        color={palette.danger}
                      />
                      <Text style={[styles.rejectBtnText, { color: palette.danger }]}>
                        Tolak Klaim
                      </Text>
                    </TouchableOpacity>
                  </View>
                </ScrollView>
              </>
            )}
          </View>
        </View>
      </Modal>

      {/* Modal Fullscreen Foto KTM/KTP */}
      <Modal
        visible={showFullIdCard && selectedClaim !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setShowFullIdCard(false)}
      >
        <View
          style={[
            styles.fullImageOverlay,
            { backgroundColor: palette.cameraBackdrop },
          ]}
        >
          <TouchableOpacity
            style={styles.closeFullImageBtn}
            onPress={() => setShowFullIdCard(false)}
          >
            <Ionicons name="close" size={28} color={palette.onPrimary} />
          </TouchableOpacity>

          {signedIdCardUri ? (
            <Image
              source={{ uri: signedIdCardUri }}
              style={styles.fullIdImage}
              resizeMode="contain"
            />
          ) : null}

          <Text style={[styles.fullImageCaption, { color: palette.onPrimary }]}>
            KTM a.n {selectedClaim?.studentName} ({selectedClaim?.studentNim})
          </Text>
        </View>
      </Modal>
    </AdminShell>
  );
}

const styles = StyleSheet.create({
  filterSection: {
    paddingVertical: Spacing.three,
    paddingHorizontal: Spacing.three,
    borderBottomWidth: 1,
    gap: Spacing.two,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: AppRadius.small,
    borderWidth: 1,
    paddingHorizontal: Spacing.three,
    height: 44,
    gap: Spacing.two,
  },
  searchInput: {
    flex: 1,
    fontSize: Typography.size.body,
    fontWeight: '500',
  },
  filterBar: {
    gap: Spacing.one,
  },
  filterChip: {
    paddingHorizontal: Spacing.three,
    paddingVertical: 7,
    borderRadius: AppRadius.small,
    borderWidth: 1,
  },
  filterText: {
    fontSize: Typography.size.caption,
    fontWeight: '700',
  },
  listContent: {
    padding: Spacing.three,
    paddingBottom: Spacing.five,
  },
  claimCard: {
    borderRadius: AppRadius.medium,
    padding: Spacing.three,
    marginBottom: Spacing.three,
    borderWidth: 1,
  },
  cardTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: Spacing.two,
  },
  cardCategory: {
    fontSize: Typography.size.caption,
    fontWeight: '700',
    marginBottom: 2,
  },
  cardItemTitle: {
    fontSize: Typography.size.subtitle,
    fontWeight: '700',
  },
  statusPill: {
    paddingHorizontal: Spacing.two,
    paddingVertical: 4,
    borderRadius: AppRadius.small,
    borderWidth: 1,
  },
  statusPillText: {
    fontSize: 11,
    fontWeight: '700',
  },
  divider: {
    height: 1,
    marginVertical: Spacing.two,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
    marginBottom: 4,
  },
  infoName: {
    fontSize: Typography.size.body,
    fontWeight: '600',
  },
  infoSub: {
    fontSize: Typography.size.body,
  },
  ktmAttachedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
    paddingHorizontal: Spacing.two,
    paddingVertical: 6,
    borderRadius: AppRadius.small,
    borderWidth: 1,
    marginTop: Spacing.one,
    alignSelf: 'flex-start',
  },
  ktmAttachedText: {
    fontSize: Typography.size.caption,
    fontWeight: '600',
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: Spacing.three,
  },
  submittedAt: {
    fontSize: Typography.size.caption,
  },
  reviewBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  reviewBtnText: {
    fontSize: Typography.size.body,
    fontWeight: '700',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.five,
    borderRadius: AppRadius.medium,
    borderWidth: 1,
    marginTop: Spacing.four,
  },
  emptyTitle: {
    fontSize: Typography.size.subtitle,
    fontWeight: '700',
    marginTop: Spacing.three,
  },
  emptySub: {
    fontSize: Typography.size.body,
    marginTop: Spacing.one,
    textAlign: 'center',
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.three,
  },
  modalContent: {
    width: '100%',
    maxWidth: 620,
    maxHeight: '92%',
    borderRadius: AppRadius.medium,
    borderWidth: 1,
    padding: Spacing.four,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: Spacing.three,
  },
  modalHeading: {
    fontSize: Typography.size.title,
    fontWeight: '700',
  },
  modalSubheading: {
    fontSize: Typography.size.caption,
    marginTop: 2,
  },
  closeBtn: {
    padding: Spacing.one,
  },
  targetItemBox: {
    padding: Spacing.three,
    borderRadius: AppRadius.small,
    borderWidth: 1,
    marginBottom: Spacing.three,
  },
  targetLabel: {
    fontSize: Typography.size.caption,
    fontWeight: '700',
    marginBottom: 2,
  },
  targetTitle: {
    fontSize: Typography.size.subtitle,
    fontWeight: '700',
  },
  targetCategory: {
    fontSize: Typography.size.caption,
    marginTop: 2,
  },
  sectionBox: {
    padding: Spacing.three,
    borderRadius: AppRadius.small,
    borderWidth: 1,
    marginBottom: Spacing.three,
  },
  boxTitle: {
    fontSize: Typography.size.body,
    fontWeight: '700',
    marginBottom: Spacing.two,
  },
  dataGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: Spacing.two,
    marginBottom: 6,
  },
  dataKey: {
    fontSize: Typography.size.body,
  },
  dataVal: {
    fontSize: Typography.size.body,
    fontWeight: '600',
    flexShrink: 1,
    textAlign: 'right',
  },
  proofText: {
    fontSize: Typography.size.body,
    lineHeight: Typography.lineHeight.body,
  },
  sensitiveHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  sensitiveHeading: {
    fontSize: Typography.size.body,
    fontWeight: '700',
  },
  sensitiveHint: {
    fontSize: Typography.size.caption,
    marginBottom: Spacing.two,
    lineHeight: Typography.lineHeight.caption,
  },
  ktmImageWrapper: {
    borderRadius: AppRadius.small,
    overflow: 'hidden',
    height: 190,
  },
  ktmImage: {
    width: '100%',
    height: '100%',
  },
  zoomHintBadge: {
    position: 'absolute',
    bottom: Spacing.two,
    right: Spacing.two,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: Spacing.two,
    paddingVertical: 5,
    borderRadius: AppRadius.small,
  },
  zoomHintText: {
    fontSize: 11,
    fontWeight: '600',
  },
  noKtmBox: {
    padding: Spacing.three,
    borderRadius: AppRadius.small,
    borderWidth: 1,
    alignItems: 'center',
  },
  noKtmText: {
    fontSize: Typography.size.caption,
    textAlign: 'center',
  },
  retryKtmBtn: {
    marginTop: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingVertical: 6,
    borderRadius: AppRadius.small,
    borderWidth: 1,
  },
  retryKtmText: {
    fontSize: Typography.size.caption,
    fontWeight: '700',
  },
  fieldHint: {
    fontSize: Typography.size.caption,
    marginBottom: Spacing.two,
    lineHeight: Typography.lineHeight.caption,
  },
  notesInput: {
    borderRadius: AppRadius.small,
    borderWidth: 1,
    padding: Spacing.three,
    fontSize: Typography.size.body,
    height: 88,
    textAlignVertical: 'top',
  },
  modalActionButtons: {
    flexDirection: 'row',
    gap: Spacing.two,
    marginTop: Spacing.one,
    marginBottom: Spacing.two,
  },
  approveBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 46,
    borderRadius: AppRadius.small,
  },
  approveBtnText: {
    fontSize: Typography.size.body,
    fontWeight: '700',
  },
  rejectBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 46,
    borderRadius: AppRadius.small,
    borderWidth: 1,
  },
  rejectBtnText: {
    fontSize: Typography.size.body,
    fontWeight: '700',
  },
  fullImageOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.three,
  },
  closeFullImageBtn: {
    position: 'absolute',
    top: 44,
    right: 20,
    zIndex: 10,
    padding: Spacing.two,
  },
  fullIdImage: {
    width: '92%',
    height: '72%',
  },
  fullImageCaption: {
    fontSize: Typography.size.body,
    fontWeight: '600',
    marginTop: Spacing.three,
    textAlign: 'center',
  },
});
