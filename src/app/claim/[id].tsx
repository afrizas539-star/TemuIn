import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ApiErrorMessage } from '@/components/ApiErrorMessage';
import { ImagePickerButton } from '@/components/ImagePickerButton';
import { SafeImage } from '@/components/SafeImage';
import { AppRadius, getHeaderTopPadding, Spacing, Typography } from '@/constants/theme';
import { useAppPreferences } from '@/context/AppPreferencesContext';
import { useAuth } from '@/context/AuthContext';
import { useCampusData } from '@/context/CampusDataContext';
import { useTheme } from '@/hooks/use-theme';
import { AppApiError } from '@/services/api/httpErrors';
import {
  deletePhotoFromStorage,
  isSupabaseStorageUrl,
  uploadItemPhotoToStorage,
} from '@/services/supabase/storageService';

export default function ClaimItemScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const palette = useTheme();
  const { resolvedTheme } = useAppPreferences();
  const { user, isAuthenticated, isLoadingAuth } = useAuth();
  const { getItemById, submitClaim } = useCampusData();

  const item = getItemById(id as string);

  const [studentName, setStudentName] = useState(user?.name || '');
  const [studentNim, setStudentNim] = useState(user?.nim || '');
  const [studentFaculty, setStudentFaculty] = useState(user?.faculty || '');
  const [studentPhone, setStudentPhone] = useState(user?.phone || '');
  const [proofDetails, setProofDetails] = useState('');
  const [idCardImage, setIdCardImage] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isUploadingKtm, setIsUploadingKtm] = useState(false);
  const [apiError, setApiError] = useState<unknown>(null);

  useEffect(() => {
    if (!isLoadingAuth && !isAuthenticated) {
      router.replace('/login');
    }
  }, [isAuthenticated, isLoadingAuth, router]);

  const processAndUploadKtm = async (localUri: string) => {
    const oldUri = idCardImage;
    try {
      setIsUploadingKtm(true);
      const downloadUrl = await uploadItemPhotoToStorage(localUri, 'id_cards');
      setIdCardImage(downloadUrl);
      if (oldUri && oldUri !== downloadUrl && isSupabaseStorageUrl(oldUri)) {
        deletePhotoFromStorage(oldUri).catch(() => {});
      }
      Alert.alert('Sukses', 'Foto KTM/KTP berhasil diunggah.');
    } catch (err: any) {
      Alert.alert('Upload KTM Gagal', err?.message || 'Gagal mengunggah foto kartu identitas.');
    } finally {
      setIsUploadingKtm(false);
    }
  };

  if (!item) {
    return (
      <View
        style={[
          styles.container,
          styles.center,
          { backgroundColor: palette.background, padding: 24 },
        ]}
      >
        <StatusBar style={resolvedTheme === 'dark' ? 'light' : 'dark'} />
        <ApiErrorMessage
          error={
            new AppApiError({
              statusCode: 404,
              message: 'HTTP 404 — Barang yang kamu cari tidak ditemukan.',
            })
          }
          onRetry={() => router.replace('/explore')}
          containerStyle={{ width: '100%' }}
        />
        <TouchableOpacity
          style={[styles.backBtn, { backgroundColor: palette.primary }]}
          onPress={() => router.back()}
        >
          <Text style={[styles.backBtnText, { color: palette.onPrimary }]}>
            Kembali ke Katalog
          </Text>
        </TouchableOpacity>
      </View>
    );
  }

  const handleSubmit = async () => {
    setApiError(null);
    if (isUploadingKtm) {
      Alert.alert(
        'Upload Sedang Berjalan',
        'Mohon tunggu hingga proses unggah foto KTM selesai.'
      );
      return;
    }

    if (!studentName.trim()) {
      setApiError('Nama lengkap mahasiswa wajib diisi.');
      return;
    }
    if (!studentNim.trim()) {
      setApiError('NIM wajib diisi.');
      return;
    }
    if (!studentFaculty.trim()) {
      setApiError('Fakultas / Program studi wajib diisi.');
      return;
    }
    if (!studentPhone.trim()) {
      setApiError('Nomor WhatsApp / HP aktif wajib diisi.');
      return;
    }
    if (!proofDetails.trim()) {
      setApiError('Sebutkan ciri-ciri khusus atau bukti kepemilikan barang ini.');
      return;
    }
    if (!idCardImage) {
      setApiError('Foto Kartu Tanda Mahasiswa (KTM) atau KTP wajib diunggah untuk verifikasi.');
      return;
    }

    try {
      setIsSubmitting(true);
      const res = await submitClaim({
        itemId: item.id,
        itemTitle: item.title,
        itemCategory: item.category,
        itemImage: item.image,
        userId: user?.id,
        studentName: studentName.trim(),
        studentNim: studentNim.trim(),
        studentFaculty: studentFaculty.trim(),
        studentPhone: studentPhone.trim(),
        proofDetails: proofDetails.trim(),
        idCardImage,
      });

      if (res.success) {
        Alert.alert(
          'Klaim Terkirim',
          'Pengajuan klaim dicatat dengan status Menunggu Verifikasi petugas posko.',
          [
            {
              text: 'Lihat Status Klaim',
              onPress: () => router.replace('/claims'),
            },
          ]
        );
      } else {
        setApiError(res.message || 'Terjadi kesalahan saat memproses klaim.');
      }
    } catch (e) {
      setApiError(e);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={[styles.container, { backgroundColor: palette.background }]}
    >
      <StatusBar style={resolvedTheme === 'dark' ? 'light' : 'dark'} />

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
        <TouchableOpacity
          onPress={() => router.back()}
          style={[
            styles.backButton,
            { backgroundColor: palette.surfaceMuted, borderColor: palette.border },
          ]}
          hitSlop={8}
        >
          <Ionicons name="arrow-back" size={20} color={palette.text} />
        </TouchableOpacity>
        <View style={styles.headerTitleWrap}>
          <Text style={[styles.headerTitle, { color: palette.text }]}>Formulir Klaim Barang</Text>
          <Text style={[styles.headerSub, { color: palette.textSecondary }]}>
            Universitas Muhammadiyah Malang
          </Text>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom + 24, 40) },
        ]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <ApiErrorMessage
          error={apiError}
          onRetry={handleSubmit}
          onDismiss={() => setApiError(null)}
        />

        {/* Item Summary Card */}
        <View
          style={[
            styles.itemSummaryCard,
            { backgroundColor: palette.surface, borderColor: palette.border },
          ]}
        >
          <SafeImage
            uri={item.image}
            fallbackType="found"
            style={styles.itemThumb}
            resizeMode="cover"
          />
          <View style={styles.itemSummaryText}>
            <Text style={[styles.itemSummaryCat, { color: palette.primary }]}>
              {item.category}
            </Text>
            <Text style={[styles.itemSummaryTitle, { color: palette.text }]} numberOfLines={2}>
              {item.title}
            </Text>
            <View style={styles.itemLocRow}>
              <Ionicons name="location-outline" size={12} color={palette.textSecondary} />
              <Text style={[styles.itemSummaryLoc, { color: palette.textSecondary }]} numberOfLines={1}>
                {item.location}
              </Text>
            </View>
          </View>
        </View>

        {/* Sensitive Data Notice */}
        <View
          style={[
            styles.securityNoticeCard,
            { backgroundColor: palette.warningLight, borderColor: palette.warning },
          ]}
        >
          <Ionicons name="lock-closed-outline" size={18} color={palette.warning} />
          <View style={{ flex: 1 }}>
            <Text style={[styles.securityNoticeTitle, { color: palette.text }]}>
              Privasi Foto KTM / KTP
            </Text>
            <Text style={[styles.securityNoticeDesc, { color: palette.textSecondary }]}>
              Dokumen identitas hanya dapat dilihat petugas keamanan untuk verifikasi, tidak ditampilkan ke publik.
            </Text>
          </View>
        </View>

        {/* Form Inputs */}
        <View
          style={[
            styles.formSection,
            { backgroundColor: palette.surface, borderColor: palette.border },
          ]}
        >
          <Text style={[styles.sectionTitle, { color: palette.text }]}>Identitas Pemilik</Text>

          <View style={styles.inputGroup}>
            <Text style={[styles.inputLabel, { color: palette.text }]}>
              Nama Lengkap Mahasiswa <Text style={{ color: palette.danger }}>*</Text>
            </Text>
            <TextInput
              style={[
                styles.textInput,
                {
                  backgroundColor: palette.surfaceMuted,
                  borderColor: palette.border,
                  color: palette.text,
                },
              ]}
              placeholder="Contoh: Muhammad Rizky Pratama"
              placeholderTextColor={palette.textMuted}
              value={studentName}
              onChangeText={setStudentName}
            />
          </View>

          <View style={styles.inputRow}>
            <View style={[styles.inputGroup, { flex: 1 }]}>
              <Text style={[styles.inputLabel, { color: palette.text }]}>
                NIM <Text style={{ color: palette.danger }}>*</Text>
              </Text>
              <TextInput
                style={[
                  styles.textInput,
                  {
                    backgroundColor: palette.surfaceMuted,
                    borderColor: palette.border,
                    color: palette.text,
                  },
                ]}
                placeholder="2210511045"
                placeholderTextColor={palette.textMuted}
                value={studentNim}
                onChangeText={setStudentNim}
                keyboardType="numeric"
              />
            </View>

            <View style={[styles.inputGroup, { flex: 1 }]}>
              <Text style={[styles.inputLabel, { color: palette.text }]}>
                No WhatsApp / HP <Text style={{ color: palette.danger }}>*</Text>
              </Text>
              <TextInput
                style={[
                  styles.textInput,
                  {
                    backgroundColor: palette.surfaceMuted,
                    borderColor: palette.border,
                    color: palette.text,
                  },
                ]}
                placeholder="081234567890"
                placeholderTextColor={palette.textMuted}
                value={studentPhone}
                onChangeText={setStudentPhone}
                keyboardType="phone-pad"
              />
            </View>
          </View>

          <View style={styles.inputGroup}>
            <Text style={[styles.inputLabel, { color: palette.text }]}>
              Fakultas & Program Studi <Text style={{ color: palette.danger }}>*</Text>
            </Text>
            <TextInput
              style={[
                styles.textInput,
                {
                  backgroundColor: palette.surfaceMuted,
                  borderColor: palette.border,
                  color: palette.text,
                },
              ]}
              placeholder="Contoh: Fakultas Teknik / S1 Teknik Mesin"
              placeholderTextColor={palette.textMuted}
              value={studentFaculty}
              onChangeText={setStudentFaculty}
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={[styles.inputLabel, { color: palette.text }]}>
              Bukti Ciri Khusus Kepemilikan <Text style={{ color: palette.danger }}>*</Text>
            </Text>
            <Text style={[styles.fieldHint, { color: palette.textSecondary }]}>
              Sebutkan ciri yang tidak tampak di foto publik (isi dompet, wallpaper, nomor seri, atau goresan).
            </Text>
            <TextInput
              style={[
                styles.textInput,
                styles.textArea,
                {
                  backgroundColor: palette.surfaceMuted,
                  borderColor: palette.border,
                  color: palette.text,
                },
              ]}
              placeholder="Jelaskan ciri khusus barang Anda secara rinci..."
              placeholderTextColor={palette.textMuted}
              multiline
              numberOfLines={4}
              value={proofDetails}
              onChangeText={setProofDetails}
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={[styles.inputLabel, { color: palette.text }]}>
              Foto KTM / KTP Mahasiswa <Text style={{ color: palette.danger }}>*</Text>
            </Text>
            <Text style={[styles.fieldHint, { color: palette.textSecondary }]}>
              Unggah foto Kartu Tanda Mahasiswa (KTM) aktif untuk verifikasi petugas.
            </Text>

            <ImagePickerButton
              imageUri={idCardImage}
              onImageSelected={processAndUploadKtm}
              onImageRemoved={() => {
                if (idCardImage && isSupabaseStorageUrl(idCardImage)) {
                  deletePhotoFromStorage(idCardImage).catch(() => {});
                }
                setIdCardImage('');
              }}
              title="Unggah Foto KTM / KTP"
              subtitle="Pilih foto KTM/KTP dari galeri smartphone Anda"
              isSensitive
            />

            {isUploadingKtm && (
              <View
                style={[
                  styles.uploadingBox,
                  { backgroundColor: palette.primaryLight, borderColor: palette.border },
                ]}
              >
                <ActivityIndicator size="small" color={palette.primary} />
                <Text style={[styles.uploadingText, { color: palette.primary }]}>
                  Mengunggah foto KTM...
                </Text>
              </View>
            )}
          </View>
        </View>

        <TouchableOpacity
          style={[
            styles.submitButton,
            { backgroundColor: palette.primary },
            (isSubmitting || isUploadingKtm) && styles.submitButtonDisabled,
          ]}
          onPress={handleSubmit}
          disabled={isSubmitting || isUploadingKtm}
          activeOpacity={0.8}
        >
          <Ionicons name="checkmark-circle-outline" size={20} color={palette.onPrimary} />
          <Text style={[styles.submitButtonText, { color: palette.onPrimary }]}>
            {isSubmitting ? 'Mengirim Data...' : 'Kirim Pengajuan Klaim'}
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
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
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: AppRadius.small,
    marginTop: 12,
  },
  backBtnText: {
    fontWeight: '700',
    fontSize: Typography.size.body,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.three,
    paddingBottom: 12,
    borderBottomWidth: 1,
  },
  backButton: {
    width: 38,
    height: 38,
    borderRadius: AppRadius.small,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  headerTitleWrap: {
    flex: 1,
  },
  headerTitle: {
    fontSize: Typography.size.title,
    lineHeight: Typography.lineHeight.title,
    fontWeight: '700',
  },
  headerSub: {
    fontSize: Typography.size.caption,
  },
  scrollContent: {
    padding: Spacing.three,
  },
  itemSummaryCard: {
    flexDirection: 'row',
    borderRadius: AppRadius.medium,
    padding: 12,
    borderWidth: 1,
    alignItems: 'center',
    marginBottom: Spacing.three - 2,
    gap: 12,
  },
  itemThumb: {
    width: 60,
    height: 60,
    borderRadius: AppRadius.small,
  },
  itemSummaryText: {
    flex: 1,
  },
  itemSummaryCat: {
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  itemSummaryTitle: {
    fontSize: Typography.size.body,
    fontWeight: '700',
    marginTop: 2,
    marginBottom: 2,
  },
  itemLocRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  itemSummaryLoc: {
    fontSize: Typography.size.caption - 1,
    flex: 1,
  },
  securityNoticeCard: {
    flexDirection: 'row',
    borderWidth: 1,
    borderRadius: AppRadius.medium,
    padding: 12,
    marginBottom: Spacing.three,
    gap: 10,
    alignItems: 'center',
  },
  securityNoticeTitle: {
    fontSize: Typography.size.caption,
    fontWeight: '700',
  },
  securityNoticeDesc: {
    fontSize: Typography.size.caption - 1,
    lineHeight: Typography.lineHeight.caption,
    marginTop: 2,
  },
  formSection: {
    borderRadius: AppRadius.medium,
    padding: Spacing.three,
    borderWidth: 1,
    marginBottom: Spacing.three,
  },
  sectionTitle: {
    fontSize: Typography.size.subtitle,
    fontWeight: '700',
    marginBottom: 14,
  },
  inputGroup: {
    marginBottom: 14,
  },
  inputRow: {
    flexDirection: 'row',
    gap: 10,
  },
  inputLabel: {
    fontSize: Typography.size.caption,
    fontWeight: '700',
    marginBottom: 6,
  },
  fieldHint: {
    fontSize: Typography.size.caption - 1,
    marginBottom: 6,
    lineHeight: Typography.lineHeight.caption,
  },
  textInput: {
    borderWidth: 1,
    borderRadius: AppRadius.small,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: Typography.size.body,
  },
  textArea: {
    height: 90,
    textAlignVertical: 'top',
  },
  uploadingBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 8,
    padding: 8,
    borderRadius: AppRadius.small,
    borderWidth: 1,
  },
  uploadingText: {
    fontSize: Typography.size.caption,
    fontWeight: '600',
  },
  submitButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: AppRadius.small,
    paddingVertical: 14,
    gap: 8,
  },
  submitButtonDisabled: {
    opacity: 0.6,
  },
  submitButtonText: {
    fontSize: Typography.size.subtitle,
    fontWeight: '700',
  },
});
