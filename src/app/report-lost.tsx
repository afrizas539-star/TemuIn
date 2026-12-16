import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useRef, useState } from 'react';
import {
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

import { AdminCameraPicker } from '@/components/AdminCameraPicker';
import { ApiErrorMessage } from '@/components/ApiErrorMessage';
import { InteractiveCampusMapModal } from '@/components/InteractiveCampusMapModal';
import { isPointInUMMCampus, isValidCoordinate } from '@/constants/campusBoundary';
import { CAMPUS_CATEGORIES } from '@/constants/initialData';
import { AppRadius, getHeaderTopPadding, Spacing, Typography } from '@/constants/theme';
import { useAppPreferences } from '@/context/AppPreferencesContext';
import { useAuth } from '@/context/AuthContext';
import { useCampusData } from '@/context/CampusDataContext';
import { useTheme } from '@/hooks/use-theme';
import { apiService } from '@/services/api/apiService';
import {
  deletePhotoFromStorage,
  isSupabaseStorageUrl,
  uploadItemPhotoToStorage,
} from '@/services/supabase/storageService';
import { CampusLocation, ItemType } from '@/types';

export interface ReportFormData {
  title: string;
  category: string;
  location: string;
  date: string;
  description: string;
}

interface ReportDraft {
  reportType?: ItemType;
  title: string;
  category: string;
  location: string;
  locationDetail?: CampusLocation;
  faculty: string;
  date: string;
  description: string;
  additionalInfo: string;
  imageUri: string;
}

let reportFormDraft: ReportDraft = {
  reportType: 'lost',
  title: '',
  category: CAMPUS_CATEGORIES[1],
  location: '',
  locationDetail: undefined,
  faculty: '',
  date: '',
  description: '',
  additionalInfo: '',
  imageUri: '',
};

function patchReportDraft(patch: Partial<ReportDraft>) {
  reportFormDraft = { ...reportFormDraft, ...patch };
}

function clearReportDraft() {
  reportFormDraft = {
    reportType: 'lost',
    title: '',
    category: CAMPUS_CATEGORIES[1],
    location: '',
    locationDetail: undefined,
    faculty: '',
    date: '',
    description: '',
    additionalInfo: '',
    imageUri: '',
  };
}

function validateReportAsync(data: ReportFormData): Promise<ReportFormData> {
  return new Promise((resolve, reject) => {
    if (!data.title.trim()) {
      reject(new Error('Nama barang yang hilang wajib diisi.'));
    } else if (!data.category || data.category === 'Semua') {
      reject(new Error('Silakan pilih kategori barang.'));
    } else if (!data.location.trim()) {
      reject(new Error('Lokasi terakhir barang terlihat/hilang wajib diisi.'));
    } else if (!data.date.trim()) {
      reject(new Error('Perkiraan tanggal kehilangan wajib diisi.'));
    } else if (!data.description.trim()) {
      reject(new Error('Deskripsi ciri-ciri khusus barang wajib diisi secara detail.'));
    } else {
      resolve(data);
    }
  });
}

export default function StudentReportLostScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const palette = useTheme();
  const { resolvedTheme } = useAppPreferences();
  const { user } = useAuth();
  const { reportLostItem } = useCampusData();

  const params = useLocalSearchParams<{
    type?: string;
    photoUri?: string;
    title?: string;
    category?: string;
    location?: string;
    faculty?: string;
    date?: string;
    description?: string;
    additionalInfo?: string;
  }>();

  const [title, setTitle] = useState(
    () => reportFormDraft.title || (params.title ? String(params.title) : '')
  );
  const [category, setCategory] = useState(
    () =>
      reportFormDraft.category ||
      (params.category ? String(params.category) : CAMPUS_CATEGORIES[1])
  );
  const [location, setLocation] = useState(
    () => reportFormDraft.location || (params.location ? String(params.location) : '')
  );
  const [locationDetail, setLocationDetail] = useState<CampusLocation | undefined>(
    () => reportFormDraft.locationDetail
  );
  const [showMapModal, setShowMapModal] = useState<boolean>(false);
  const [faculty, setFaculty] = useState(
    () => reportFormDraft.faculty || (params.faculty ? String(params.faculty) : '')
  );
  const [date, setDate] = useState(
    () =>
      reportFormDraft.date ||
      (params.date
        ? String(params.date)
        : 'Hari ini • ' +
          new Date().toLocaleTimeString('id-ID', {
            hour: '2-digit',
            minute: '2-digit',
          }) +
          ' WIB')
  );
  const [description, setDescription] = useState(
    () =>
      reportFormDraft.description ||
      (params.description ? String(params.description) : '')
  );
  const [additionalInfo, setAdditionalInfo] = useState(
    () =>
      reportFormDraft.additionalInfo ||
      (params.additionalInfo ? String(params.additionalInfo) : '')
  );
  const [imageUri, setImageUri] = useState(
    () =>
      reportFormDraft.imageUri || (params.photoUri ? String(params.photoUri) : '')
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [apiError, setApiError] = useState<unknown>(null);

  const lastPhotoParamRef = useRef<string | undefined>(undefined);
  useEffect(() => {
    const incomingPhoto = params.photoUri ? String(params.photoUri) : '';
    if (!incomingPhoto || incomingPhoto === lastPhotoParamRef.current) return;
    lastPhotoParamRef.current = incomingPhoto;
    patchReportDraft({ imageUri: incomingPhoto });
    const timer = setTimeout(() => {
      setImageUri((prev) => (prev === incomingPhoto ? prev : incomingPhoto));
      if (
        incomingPhoto.startsWith('file://') ||
        incomingPhoto.startsWith('content://')
      ) {
        uploadItemPhotoToStorage(incomingPhoto, 'items/lost')
          .then((downloadUrl) => {
            setImageUri(downloadUrl);
            patchReportDraft({ imageUri: downloadUrl });
          })
          .catch(() => {});
      }
    }, 0);
    return () => clearTimeout(timer);
  }, [params.photoUri]);

  const updateTitle = (val: string) => {
    setTitle(val);
    patchReportDraft({ title: val });
  };
  const updateCategory = (val: string) => {
    setCategory(val);
    patchReportDraft({ category: val });
  };
  const updateLocation = (val: string) => {
    setLocation(val);
    patchReportDraft({ location: val });
  };
  const updateLocationDetail = (loc: CampusLocation) => {
    setLocationDetail(loc);
    patchReportDraft({ locationDetail: loc, location: loc.address });
    setLocation(loc.address);
  };
  const updateFaculty = (val: string) => {
    setFaculty(val);
    patchReportDraft({ faculty: val });
  };
  const updateDate = (val: string) => {
    setDate(val);
    patchReportDraft({ date: val });
  };
  const updateDescription = (val: string) => {
    setDescription(val);
    patchReportDraft({ description: val });
  };
  const updateAdditionalInfo = (val: string) => {
    setAdditionalInfo(val);
    patchReportDraft({ additionalInfo: val });
  };
  const updateImageUri = (val: string) => {
    setImageUri(val);
    patchReportDraft({ imageUri: val });
  };

  const handleSubmit = () => {
    setApiError(null);

    setIsSubmitting(true);

    const studentName = user?.name || 'Mahasiswa Kampus';
    const studentId = user?.id || `mhs-${Date.now()}`;

    if (
      locationDetail &&
      (!isValidCoordinate(locationDetail) || !isPointInUMMCampus(locationDetail))
    ) {
      setIsSubmitting(false);
      Alert.alert(
        'Lokasi Tidak Valid',
        'Titik koordinat tidak valid atau berada di luar lingkungan Kampus III UMM.'
      );
      return;
    }

    let finalPhotoUrl = imageUri?.trim();
    if (
      finalPhotoUrl &&
      (finalPhotoUrl.startsWith('file://') || finalPhotoUrl.startsWith('content://'))
    ) {
      finalPhotoUrl =
        'https://images.unsplash.com/photo-1594980596870-8aa52a78d8cd?q=80&w=600&auto=format&fit=crop';
    }

    validateReportAsync({ title, category, location, date, description })
      .then((validForm: ReportFormData) => {
        return apiService
          .createItem({
            title: validForm.title.trim(),
            category: validForm.category,
            location: validForm.location.trim(),
            faculty: faculty.trim() || undefined,
            date: validForm.date.trim(),
            description: validForm.description.trim(),
            image: finalPhotoUrl || undefined,
            reporter: `${studentName} (${user?.nim || 'Mahasiswa'})`,
            type: 'lost',
            status: 'DALAM PENCARIAN',
          })
          .then((serverItem) => ({ serverSuccess: true, item: serverItem }))
          .catch((apiErr) => {
            console.warn('[ReportLost] Fallback ke Supabase:', apiErr.message);
            return { serverSuccess: false, item: null, error: apiErr };
          });
      })
      .then((apiResult) => {
        return reportLostItem({
          title: title.trim(),
          category,
          location: location.trim(),
          locationDetail,
          faculty: faculty.trim() || undefined,
          date: date.trim(),
          description: description.trim(),
          additionalInfo: additionalInfo.trim() || undefined,
          image: finalPhotoUrl || undefined,
          userId: studentId,
          reporter: `${studentName} (${user?.nim || 'Mahasiswa'})`,
        }).then(() => apiResult);
      })
      .then(() => {
        clearReportDraft();
        Alert.alert(
          'Laporan Terkirim',
          'Laporan kehilangan disimpan dengan status Menunggu Verifikasi petugas posko.',
          [
            {
              text: 'Lihat di Beranda',
              onPress: () => router.replace('/home'),
            },
          ]
        );
      })
      .catch((err: Error) => {
        setApiError(err);
      })
      .finally(() => {
        setIsSubmitting(false);
      });
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={[styles.container, { backgroundColor: palette.background }]}
    >
      <StatusBar style={resolvedTheme === 'dark' ? 'light' : 'dark'} />

      {/* Header Bar */}
      <View
        style={[
          styles.headerBar,
          {
            backgroundColor: palette.surface,
            borderBottomColor: palette.border,
            paddingTop: getHeaderTopPadding(insets.top),
          },
        ]}
      >
        <TouchableOpacity
          style={[
            styles.backBtn,
            { backgroundColor: palette.surfaceMuted, borderColor: palette.border },
          ]}
          onPress={() => router.back()}
          activeOpacity={0.7}
        >
          <Ionicons name="arrow-back" size={20} color={palette.text} />
        </TouchableOpacity>
        <View style={styles.headerTitleWrap}>
          <Text style={[styles.headerTitle, { color: palette.text }]}>Lapor Barang Hilang</Text>
          <Text style={[styles.headerSubtitle, { color: palette.textSecondary }]}>
            Universitas Muhammadiyah Malang
          </Text>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom + 24, 36) },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Verification Info Banner */}
        <View
          style={[
            styles.noticeCard,
            { backgroundColor: palette.warningLight, borderColor: palette.warning },
          ]}
        >
          <Ionicons name="shield-outline" size={20} color={palette.warning} />
          <View style={styles.noticeTextWrap}>
            <Text style={[styles.noticeTitle, { color: palette.text }]}>
              Verifikasi Petugas Sebelum Terbit
            </Text>
            <Text style={[styles.noticeDesc, { color: palette.textSecondary }]}>
              Setelah dikirim, laporan berstatus Menunggu Verifikasi untuk dicek oleh petugas posko keamanan.
            </Text>
          </View>
        </View>

        {/* Form Container */}
        <View
          style={[
            styles.formCard,
            { backgroundColor: palette.surface, borderColor: palette.border },
          ]}
        >
          <ApiErrorMessage
            error={apiError}
            onRetry={handleSubmit}
            onDismiss={() => setApiError(null)}
          />

          <View style={styles.inputGroup}>
            <Text style={[styles.label, { color: palette.text }]}>
              Nama Barang Hilang <Text style={{ color: palette.danger }}>*</Text>
            </Text>
            <TextInput
              style={[
                styles.input,
                {
                  backgroundColor: palette.surfaceMuted,
                  borderColor: palette.border,
                  color: palette.text,
                },
              ]}
              placeholder="Contoh: Dompet Hitam Eiger, KTM Fisip"
              placeholderTextColor={palette.textMuted}
              value={title}
              onChangeText={updateTitle}
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={[styles.label, { color: palette.text }]}>
              Kategori Barang <Text style={{ color: palette.danger }}>*</Text>
            </Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipScroll}>
              {CAMPUS_CATEGORIES.filter((c) => c !== 'Semua').map((cat) => {
                const isSelected = category === cat;
                return (
                  <TouchableOpacity
                    key={cat}
                    style={[
                      styles.categoryChip,
                      {
                        backgroundColor: isSelected ? palette.primary : palette.surfaceMuted,
                        borderColor: isSelected ? palette.primary : palette.border,
                      },
                    ]}
                    onPress={() => updateCategory(cat)}
                    activeOpacity={0.75}
                  >
                    <Text
                      style={[
                        styles.categoryChipText,
                        { color: isSelected ? palette.onPrimary : palette.textSecondary },
                      ]}
                    >
                      {cat}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>

          <View style={styles.inputGroup}>
            <View style={styles.locationHeaderRow}>
              <Text style={[styles.label, { color: palette.text, marginBottom: 0 }]}>
                Lokasi Kehilangan <Text style={{ color: palette.danger }}>*</Text>
              </Text>
              <TouchableOpacity
                style={[
                  styles.pickMapBtn,
                  { backgroundColor: palette.primaryLight, borderColor: palette.border },
                ]}
                onPress={() => setShowMapModal(true)}
                activeOpacity={0.8}
              >
                <Ionicons name="map-outline" size={14} color={palette.primary} />
                <Text style={[styles.pickMapBtnText, { color: palette.primary }]}>
                  Pilih di Peta
                </Text>
              </TouchableOpacity>
            </View>

            <TextInput
              style={[
                styles.input,
                {
                  backgroundColor: palette.surfaceMuted,
                  borderColor: palette.border,
                  color: palette.text,
                },
              ]}
              placeholder="Contoh: GKB 3 Ruang 201, Kantin FEB"
              placeholderTextColor={palette.textMuted}
              value={location}
              onChangeText={updateLocation}
            />

            {locationDetail ? (
              <View
                style={[
                  styles.locationMetaCard,
                  { backgroundColor: palette.successLight, borderColor: palette.success },
                ]}
              >
                <View style={styles.locationMetaHeader}>
                  <Ionicons name="shield-checkmark-outline" size={15} color={palette.success} />
                  <Text style={[styles.locationMetaStatus, { color: palette.success }]}>
                    Titik terverifikasi di Kampus III UMM
                  </Text>
                </View>
                <Text style={[styles.locationMetaCoord, { color: palette.text }]}>
                  {locationDetail.latitude.toFixed(6)}, {locationDetail.longitude.toFixed(6)}
                </Text>
                <Text style={[styles.locationMetaAddress, { color: palette.textSecondary }]} numberOfLines={2}>
                  {locationDetail.address}
                </Text>
              </View>
            ) : (
              <TouchableOpacity
                style={[
                  styles.noLocationPrompt,
                  { backgroundColor: palette.surfaceMuted, borderColor: palette.border },
                ]}
                onPress={() => setShowMapModal(true)}
                activeOpacity={0.75}
              >
                <Ionicons name="information-circle-outline" size={16} color={palette.primary} />
                <Text style={[styles.noLocationPromptText, { color: palette.textSecondary }]}>
                  Ketuk &ldquo;Pilih di Peta&rdquo; untuk menandai titik lokasi di Kampus III UMM.
                </Text>
              </TouchableOpacity>
            )}
          </View>

          <View style={styles.inputGroup}>
            <Text style={[styles.label, { color: palette.text }]}>
              Fakultas / Area Gedung{' '}
              <Text style={[styles.optionalTag, { color: palette.textSecondary }]}>(Opsional)</Text>
            </Text>
            <TextInput
              style={[
                styles.input,
                {
                  backgroundColor: palette.surfaceMuted,
                  borderColor: palette.border,
                  color: palette.text,
                },
              ]}
              placeholder="Contoh: Fakultas Teknik, Kantin Pusat"
              placeholderTextColor={palette.textMuted}
              value={faculty}
              onChangeText={updateFaculty}
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={[styles.label, { color: palette.text }]}>
              Tanggal & Perkiraan Waktu <Text style={{ color: palette.danger }}>*</Text>
            </Text>
            <TextInput
              style={[
                styles.input,
                {
                  backgroundColor: palette.surfaceMuted,
                  borderColor: palette.border,
                  color: palette.text,
                },
              ]}
              placeholder="Contoh: Hari ini • 14:00 WIB"
              placeholderTextColor={palette.textMuted}
              value={date}
              onChangeText={updateDate}
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={[styles.label, { color: palette.text }]}>
              Deskripsi & Ciri Khusus <Text style={{ color: palette.danger }}>*</Text>
            </Text>
            <TextInput
              style={[
                styles.input,
                styles.textArea,
                {
                  backgroundColor: palette.surfaceMuted,
                  borderColor: palette.border,
                  color: palette.text,
                },
              ]}
              placeholder="Sebutkan warna, merk, stiker, isi di dalam barang, atau tanda unik lainnya..."
              placeholderTextColor={palette.textMuted}
              value={description}
              onChangeText={updateDescription}
              multiline
              numberOfLines={4}
              textAlignVertical="top"
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={[styles.label, { color: palette.text }]}>
              Informasi Tambahan / Kontak Lain
            </Text>
            <TextInput
              style={[
                styles.input,
                {
                  backgroundColor: palette.surfaceMuted,
                  borderColor: palette.border,
                  color: palette.text,
                },
              ]}
              placeholder="Nomor WA alternatif atau pesan untuk penemu..."
              placeholderTextColor={palette.textMuted}
              value={additionalInfo}
              onChangeText={updateAdditionalInfo}
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={[styles.label, { color: palette.text }]}>
              Dokumentasi Foto Barang (Jika Ada)
            </Text>
            <Text style={[styles.photoHint, { color: palette.textSecondary }]}>
              Ambil foto fisik barang langsung dengan kamera HP atau pilih dari galeri untuk diunggah ke Supabase Storage.
            </Text>

            <AdminCameraPicker
              imageUri={imageUri}
              onImageUploaded={(downloadUrl) => {
                if (
                  imageUri &&
                  imageUri !== downloadUrl &&
                  isSupabaseStorageUrl(imageUri)
                ) {
                  deletePhotoFromStorage(imageUri).catch(() => {});
                }
                updateImageUri(downloadUrl);
              }}
              onImageRemoved={() => {
                if (imageUri && isSupabaseStorageUrl(imageUri)) {
                  deletePhotoFromStorage(imageUri).catch(() => {});
                }
                updateImageUri('');
              }}
              title="Kamera & Foto Barang"
              subtitle="Foto kondisi atau ciri fisik barang untuk memudahkan pencarian"
              storageFolder="items/lost"
            />
          </View>

          <TouchableOpacity
            style={[
              styles.submitButton,
              { backgroundColor: palette.primary },
              isSubmitting && styles.submitButtonDisabled,
            ]}
            onPress={handleSubmit}
            disabled={isSubmitting}
            activeOpacity={0.85}
          >
            <Ionicons name="paper-plane-outline" size={18} color={palette.onPrimary} />
            <Text style={[styles.submitButtonText, { color: palette.onPrimary }]}>
              {isSubmitting ? 'Mengirim Laporan...' : 'Kirim Laporan Kehilangan'}
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      <InteractiveCampusMapModal
        visible={showMapModal}
        onClose={() => setShowMapModal(false)}
        markerKind="lost"
        initialCoordinate={
          locationDetail
            ? { latitude: locationDetail.latitude, longitude: locationDetail.longitude }
            : undefined
        }
        onConfirmLocation={updateLocationDetail}
      />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.three,
    paddingBottom: 12,
    borderBottomWidth: 1,
    gap: 12,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: AppRadius.small,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitleWrap: {
    flex: 1,
  },
  headerTitle: {
    fontSize: Typography.size.title,
    lineHeight: Typography.lineHeight.title,
    fontWeight: '700',
  },
  headerSubtitle: {
    fontSize: Typography.size.caption,
  },
  scrollContent: {
    padding: Spacing.three,
  },
  noticeCard: {
    flexDirection: 'row',
    borderRadius: AppRadius.medium,
    padding: 12,
    borderWidth: 1,
    gap: 10,
    alignItems: 'center',
    marginBottom: Spacing.three,
  },
  noticeTextWrap: {
    flex: 1,
  },
  noticeTitle: {
    fontSize: Typography.size.body,
    fontWeight: '700',
  },
  noticeDesc: {
    fontSize: Typography.size.caption,
    marginTop: 2,
    lineHeight: Typography.lineHeight.caption,
  },
  formCard: {
    borderRadius: AppRadius.medium,
    padding: Spacing.three,
    borderWidth: 1,
  },
  inputGroup: {
    marginBottom: Spacing.three,
  },
  label: {
    fontSize: Typography.size.caption,
    fontWeight: '700',
    marginBottom: 6,
  },
  optionalTag: {
    fontSize: Typography.size.caption - 1,
    fontWeight: '400',
  },
  input: {
    borderWidth: 1,
    borderRadius: AppRadius.small,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: Typography.size.body,
  },
  textArea: {
    minHeight: 92,
  },
  chipScroll: {
    flexDirection: 'row',
    marginTop: 2,
  },
  categoryChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: AppRadius.small,
    marginRight: 8,
    borderWidth: 1,
  },
  categoryChipText: {
    fontSize: Typography.size.caption,
    fontWeight: '600',
  },
  locationHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  pickMapBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: AppRadius.small,
    paddingHorizontal: 10,
    paddingVertical: 5,
    gap: 4,
  },
  pickMapBtnText: {
    fontSize: Typography.size.caption,
    fontWeight: '700',
  },
  locationMetaCard: {
    borderWidth: 1,
    borderRadius: AppRadius.small,
    padding: 10,
    marginTop: 6,
    gap: 2,
  },
  locationMetaHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 2,
  },
  locationMetaStatus: {
    fontSize: Typography.size.caption,
    fontWeight: '700',
  },
  locationMetaCoord: {
    fontSize: Typography.size.caption - 1,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  locationMetaAddress: {
    fontSize: Typography.size.caption - 1,
  },
  noLocationPrompt: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: AppRadius.small,
    padding: 8,
    marginTop: 6,
    gap: 6,
  },
  noLocationPromptText: {
    fontSize: Typography.size.caption - 1,
    flex: 1,
    lineHeight: Typography.lineHeight.caption,
  },
  photoHint: {
    fontSize: Typography.size.caption - 1,
    marginBottom: 8,
  },
  submitButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: AppRadius.small,
    gap: 8,
    marginTop: Spacing.two,
  },
  submitButtonDisabled: {
    opacity: 0.6,
  },
  submitButtonText: {
    fontSize: Typography.size.subtitle,
    fontWeight: '700',
  },
});
