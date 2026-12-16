import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useState } from 'react';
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

import { AdminCameraPicker } from '@/components/AdminCameraPicker';
import { AdminShell } from '@/components/AdminShell';
import { ApiErrorMessage } from '@/components/ApiErrorMessage';
import { InteractiveCampusMapModal } from '@/components/InteractiveCampusMapModal';
import { isPointInUMMCampus, isValidCoordinate } from '@/constants/campusBoundary';
import { CAMPUS_CATEGORIES, STATUS_COLORS } from '@/constants/initialData';
import { AppRadius, Spacing, Typography } from '@/constants/theme';
import { useAppPreferences } from '@/context/AppPreferencesContext';
import { useAuth } from '@/context/AuthContext';
import { useCampusData } from '@/context/CampusDataContext';
import { useTheme } from '@/hooks/use-theme';
import { deletePhotoFromStorage, isSupabaseStorageUrl } from '@/services/supabase/storageService';
import { CampusLocation, ItemStatus, ItemType } from '@/types';

const formatNowLabel = () =>
  'Hari ini • ' +
  new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) +
  ' WIB';

export default function AdminCreateReportScreen() {
  const router = useRouter();
  const palette = useTheme();
  const { resolvedTheme } = useAppPreferences();
  const { isAdminAuthenticated, role, adminProfile, user, isLoadingAuth } = useAuth();
  const { addItem } = useCampusData();

  useEffect(() => {
    if (!isLoadingAuth && !isAdminAuthenticated) {
      if (role === 'student') {
        Alert.alert('Akses Ditolak', 'Mahasiswa tidak memiliki izin menambahkan barang temuan.');
        router.replace('/home');
      } else {
        router.replace('/login');
      }
    }
  }, [isAdminAuthenticated, role, isLoadingAuth, router]);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState(CAMPUS_CATEGORIES[1]);
  const [type, setType] = useState<ItemType>('found');
  const [location, setLocation] = useState('');
  const [locationDetail, setLocationDetail] = useState<CampusLocation | undefined>(undefined);
  const [showMapModal, setShowMapModal] = useState(false);
  const [faculty, setFaculty] = useState('');
  const [date, setDate] = useState(formatNowLabel);
  const [description, setDescription] = useState('');
  const [reporter, setReporter] = useState(adminProfile.name);
  const [imageUri, setImageUri] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [validationError, setValidationError] = useState('');
  const [apiError, setApiError] = useState<unknown>(null);

  const handleReset = () => {
    if (imageUri && isSupabaseStorageUrl(imageUri)) {
      deletePhotoFromStorage(imageUri).catch(() => {});
    }
    setTitle('');
    setCategory(CAMPUS_CATEGORIES[1]);
    setType('found');
    setLocation('');
    setLocationDetail(undefined);
    setFaculty('');
    setDate(formatNowLabel());
    setDescription('');
    setReporter(adminProfile.name);
    setImageUri('');
    setValidationError('');
    setApiError(null);
  };

  const handleSubmit = async () => {
    setApiError(null);
    setValidationError('');

    if (!title.trim()) {
      setValidationError('Nama barang wajib diisi.');
      return;
    }
    if (!location.trim()) {
      setValidationError('Lokasi ditemukan atau hilang wajib diisi.');
      return;
    }
    if (!description.trim()) {
      setValidationError('Deskripsi fisik dan ciri khusus barang wajib diisi.');
      return;
    }
    if (
      locationDetail &&
      (!isValidCoordinate(locationDetail) || !isPointInUMMCampus(locationDetail))
    ) {
      setValidationError(
        'Titik koordinat lokasi tidak valid atau berada di luar area Kampus III UMM.'
      );
      return;
    }

    try {
      setIsSubmitting(true);
      const finalImage =
        imageUri ||
        (type === 'found'
          ? 'https://images.unsplash.com/photo-1583863788434-e58a36330cf0?q=80&w=600&auto=format&fit=crop'
          : 'https://images.unsplash.com/photo-1594980596870-8aa52a78d8cd?q=80&w=600&auto=format&fit=crop');

      const initialStatus: ItemStatus =
        type === 'found' ? 'TERSEDIA' : 'DALAM PENCARIAN';

      const newItem = await addItem({
        title: title.trim(),
        category,
        type,
        status: initialStatus,
        foundStatus: type === 'found' ? 'TERSEDIA' : undefined,
        lostStatus: type === 'lost' ? 'DALAM PENCARIAN' : undefined,
        verificationStatus: 'Disetujui',
        statusColor: STATUS_COLORS[initialStatus]?.text || palette.primary,
        date: date.trim() || 'Hari ini',
        location: location.trim(),
        locationDetail,
        faculty: faculty.trim(),
        description: description.trim(),
        reporter: reporter.trim() || adminProfile.name,
        userId: user?.id,
        image: finalImage,
        reward: null,
      });

      Alert.alert(
        'Laporan Berhasil Disimpan',
        `Data "${newItem.title}" telah dipublikasikan di katalog kampus.`,
        [
          {
            text: 'Input Lagi',
            style: 'cancel',
            onPress: handleReset,
          },
          {
            text: 'Lihat Data Barang',
            onPress: () => router.replace('/admin/items'),
          },
        ]
      );
    } catch (e) {
      setApiError(e);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoadingAuth || !isAdminAuthenticated) {
    return <View style={{ flex: 1, backgroundColor: palette.background }} />;
  }

  return (
    <AdminShell
      activeTab="create"
      title="Input Barang"
      subtitle="Catat barang temuan atau laporan kehilangan fisik"
    >
      <StatusBar style={resolvedTheme === 'dark' ? 'light' : 'dark'} />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <ApiErrorMessage
            error={apiError}
            onRetry={handleSubmit}
            onDismiss={() => setApiError(null)}
          />

          {validationError ? (
            <View
              style={[
                styles.validationBanner,
                {
                  backgroundColor: palette.dangerLight,
                  borderColor: palette.danger,
                },
              ]}
            >
              <Ionicons name="alert-circle-outline" size={18} color={palette.danger} />
              <Text style={[styles.validationText, { color: palette.danger }]}>
                {validationError}
              </Text>
              <TouchableOpacity onPress={() => setValidationError('')}>
                <Ionicons name="close" size={16} color={palette.danger} />
              </TouchableOpacity>
            </View>
          ) : null}

          {/* Jenis Laporan Toggle */}
          <View
            style={[
              styles.card,
              {
                backgroundColor: palette.surface,
                borderColor: palette.border,
              },
            ]}
          >
            <Text style={[styles.sectionTitle, { color: palette.text }]}>
              Jenis Laporan
            </Text>
            <View style={styles.typeBtnRow}>
              <TouchableOpacity
                style={[
                  styles.typeOptionBtn,
                  {
                    backgroundColor:
                      type === 'found' ? palette.primary : palette.background,
                    borderColor:
                      type === 'found' ? palette.primary : palette.border,
                  },
                ]}
                onPress={() => setType('found')}
                activeOpacity={0.85}
              >
                <Ionicons
                  name="cube-outline"
                  size={16}
                  color={type === 'found' ? palette.onPrimary : palette.textSecondary}
                />
                <Text
                  style={[
                    styles.typeOptionText,
                    { color: type === 'found' ? palette.onPrimary : palette.text },
                  ]}
                >
                  Barang Temuan
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.typeOptionBtn,
                  {
                    backgroundColor:
                      type === 'lost' ? palette.danger : palette.background,
                    borderColor:
                      type === 'lost' ? palette.danger : palette.border,
                  },
                ]}
                onPress={() => setType('lost')}
                activeOpacity={0.85}
              >
                <Ionicons
                  name="alert-circle-outline"
                  size={16}
                  color={type === 'lost' ? palette.onPrimary : palette.textSecondary}
                />
                <Text
                  style={[
                    styles.typeOptionText,
                    { color: type === 'lost' ? palette.onPrimary : palette.text },
                  ]}
                >
                  Barang Hilang
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Form Informasi Barang */}
          <View
            style={[
              styles.card,
              {
                backgroundColor: palette.surface,
                borderColor: palette.border,
              },
            ]}
          >
            <Text style={[styles.sectionTitle, { color: palette.text }]}>
              Informasi Barang
            </Text>

            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: palette.text }]}>
                Nama Barang <Text style={{ color: palette.danger }}>*</Text>
              </Text>
              <TextInput
                style={[
                  styles.input,
                  {
                    backgroundColor: palette.background,
                    borderColor: palette.border,
                    color: palette.text,
                  },
                ]}
                placeholder="Contoh: Dompet Lipat Hitam Eiger"
                placeholderTextColor={palette.textMuted}
                value={title}
                onChangeText={(val) => {
                  setTitle(val);
                  if (validationError) setValidationError('');
                }}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: palette.text }]}>
                Kategori <Text style={{ color: palette.danger }}>*</Text>
              </Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <View style={styles.catPillRow}>
                  {CAMPUS_CATEGORIES.filter((c) => c !== 'Semua').map((cat) => {
                    const isSelected = category === cat;
                    return (
                      <TouchableOpacity
                        key={cat}
                        style={[
                          styles.catPill,
                          {
                            backgroundColor: isSelected
                              ? palette.primary
                              : palette.background,
                            borderColor: isSelected ? palette.primary : palette.border,
                          },
                        ]}
                        onPress={() => setCategory(cat)}
                      >
                        <Text
                          style={[
                            styles.catPillText,
                            {
                              color: isSelected
                                ? palette.onPrimary
                                : palette.textSecondary,
                            },
                          ]}
                        >
                          {cat}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </ScrollView>
            </View>

            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: palette.text }]}>
                {type === 'found' ? 'Lokasi Ditemukan' : 'Lokasi Terakhir Terlihat'}{' '}
                <Text style={{ color: palette.danger }}>*</Text>
              </Text>
              <View style={styles.locationInputRow}>
                <TextInput
                  style={[
                    styles.input,
                    {
                      flex: 1,
                      backgroundColor: palette.background,
                      borderColor: palette.border,
                      color: palette.text,
                    },
                  ]}
                  placeholder="Contoh: Ruang 304 GKB 3"
                  placeholderTextColor={palette.textMuted}
                  value={location}
                  onChangeText={(val) => {
                    setLocation(val);
                    if (validationError) setValidationError('');
                  }}
                />
                <TouchableOpacity
                  style={[
                    styles.mapPickerBtn,
                    {
                      backgroundColor: palette.primaryLight,
                      borderColor: palette.primary,
                    },
                  ]}
                  onPress={() => setShowMapModal(true)}
                  activeOpacity={0.8}
                >
                  <Ionicons name="map-outline" size={16} color={palette.primary} />
                  <Text style={[styles.mapPickerBtnText, { color: palette.primary }]}>
                    Peta
                  </Text>
                </TouchableOpacity>
              </View>

              {locationDetail && (
                <View
                  style={[
                    styles.locationDetailBadge,
                    {
                      backgroundColor: palette.successLight,
                      borderColor: palette.success,
                    },
                  ]}
                >
                  <Ionicons name="checkmark-circle-outline" size={14} color={palette.success} />
                  <Text style={[styles.locationDetailText, { color: palette.success }]}>
                    Titik Kampus III UMM: {locationDetail.latitude.toFixed(6)},{' '}
                    {locationDetail.longitude.toFixed(6)}
                  </Text>
                </View>
              )}
            </View>

            <View style={styles.rowFields}>
              <View style={[styles.inputGroup, { flex: 1, minWidth: 200 }]}>
                <Text style={[styles.label, { color: palette.text }]}>
                  Fakultas / Unit{' '}
                  <Text style={[styles.optionalText, { color: palette.textSecondary }]}>
                    (Opsional)
                  </Text>
                </Text>
                <TextInput
                  style={[
                    styles.input,
                    {
                      backgroundColor: palette.background,
                      borderColor: palette.border,
                      color: palette.text,
                    },
                  ]}
                  placeholder="Contoh: Fakultas Teknik"
                  placeholderTextColor={palette.textMuted}
                  value={faculty}
                  onChangeText={setFaculty}
                />
              </View>

              <View style={[styles.inputGroup, { flex: 1, minWidth: 200 }]}>
                <Text style={[styles.label, { color: palette.text }]}>
                  Tanggal & Waktu
                </Text>
                <TextInput
                  style={[
                    styles.input,
                    {
                      backgroundColor: palette.background,
                      borderColor: palette.border,
                      color: palette.text,
                    },
                  ]}
                  placeholder="Hari ini • 14:00 WIB"
                  placeholderTextColor={palette.textMuted}
                  value={date}
                  onChangeText={setDate}
                />
              </View>
            </View>

            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: palette.text }]}>
                Deskripsi Fisik & Ciri Khusus <Text style={{ color: palette.danger }}>*</Text>
              </Text>
              <TextInput
                style={[
                  styles.input,
                  styles.textArea,
                  {
                    backgroundColor: palette.background,
                    borderColor: palette.border,
                    color: palette.text,
                  },
                ]}
                placeholder="Jelaskan warna, merk, stiker, atau kondisi barang..."
                placeholderTextColor={palette.textMuted}
                multiline
                numberOfLines={4}
                value={description}
                onChangeText={(val) => {
                  setDescription(val);
                  if (validationError) setValidationError('');
                }}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: palette.text }]}>
                Petugas Penerima / Posko
              </Text>
              <TextInput
                style={[
                  styles.input,
                  {
                    backgroundColor: palette.background,
                    borderColor: palette.border,
                    color: palette.text,
                  },
                ]}
                placeholder="Nama Petugas / Posko Keamanan"
                placeholderTextColor={palette.textMuted}
                value={reporter}
                onChangeText={setReporter}
              />
            </View>

            <View style={[styles.inputGroup, { marginBottom: 0 }]}>
              <Text style={[styles.label, { color: palette.text }]}>
                Foto Barang
              </Text>
              <Text style={[styles.fieldHint, { color: palette.textSecondary }]}>
                Ambil foto kondisi fisik barang dengan kamera atau pilih dari galeri.
              </Text>

              <AdminCameraPicker
                imageUri={imageUri}
                onImageUploaded={(downloadUrl) => setImageUri(downloadUrl)}
                onImageRemoved={() => {
                  if (imageUri && isSupabaseStorageUrl(imageUri)) {
                    deletePhotoFromStorage(imageUri).catch(() => {});
                  }
                  setImageUri('');
                }}
                title="Kamera & Foto Barang"
                subtitle="Dokumentasi fisik barang"
                storageFolder={type === 'found' ? 'items/found' : 'items/lost'}
              />
            </View>
          </View>

          {/* Distinct Batal / Reset & Simpan Buttons */}
          <View style={styles.formActionsRow}>
            <TouchableOpacity
              style={[
                styles.resetBtn,
                {
                  backgroundColor: palette.surface,
                  borderColor: palette.border,
                },
              ]}
              onPress={handleReset}
              disabled={isSubmitting}
              activeOpacity={0.8}
            >
              <Text style={[styles.resetBtnText, { color: palette.textSecondary }]}>
                Reset Form
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.submitBtn,
                { backgroundColor: palette.primary },
                isSubmitting && { opacity: 0.65 },
              ]}
              onPress={handleSubmit}
              disabled={isSubmitting}
              activeOpacity={0.85}
            >
              <Ionicons name="save-outline" size={18} color={palette.onPrimary} />
              <Text style={[styles.submitBtnText, { color: palette.onPrimary }]}>
                {isSubmitting ? 'Menyimpan...' : 'Simpan & Publikasikan'}
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      <InteractiveCampusMapModal
        visible={showMapModal}
        onClose={() => setShowMapModal(false)}
        markerKind={type}
        initialCoordinate={
          locationDetail
            ? { latitude: locationDetail.latitude, longitude: locationDetail.longitude }
            : undefined
        }
        onConfirmLocation={(loc) => {
          setLocationDetail(loc);
          setLocation(loc.address);
          if (validationError) setValidationError('');
        }}
      />
    </AdminShell>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    padding: Spacing.three,
    paddingBottom: Spacing.five,
    maxWidth: 880,
    width: '100%',
    alignSelf: 'center',
    gap: Spacing.three,
  },
  validationBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    padding: Spacing.three,
    borderRadius: AppRadius.small,
    borderWidth: 1,
  },
  validationText: {
    flex: 1,
    fontSize: Typography.size.body,
    fontWeight: '600',
  },
  card: {
    borderRadius: AppRadius.medium,
    padding: Spacing.four,
    borderWidth: 1,
  },
  sectionTitle: {
    fontSize: Typography.size.subtitle,
    fontWeight: '700',
    marginBottom: Spacing.three,
  },
  typeBtnRow: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  typeOptionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.one,
    paddingVertical: Spacing.two + 2,
    borderRadius: AppRadius.small,
    borderWidth: 1,
  },
  typeOptionText: {
    fontSize: Typography.size.body,
    fontWeight: '700',
  },
  rowFields: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.three,
  },
  inputGroup: {
    marginBottom: Spacing.three,
  },
  label: {
    fontSize: Typography.size.body,
    fontWeight: '600',
    marginBottom: 6,
  },
  optionalText: {
    fontSize: Typography.size.caption,
    fontWeight: '400',
  },
  input: {
    borderRadius: AppRadius.small,
    borderWidth: 1,
    paddingHorizontal: Spacing.three,
    paddingVertical: 10,
    fontSize: Typography.size.body,
  },
  textArea: {
    height: 104,
    textAlignVertical: 'top',
  },
  locationInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  mapPickerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderRadius: AppRadius.small,
    borderWidth: 1,
    paddingHorizontal: Spacing.three,
    height: 44,
  },
  mapPickerBtnText: {
    fontSize: Typography.size.body,
    fontWeight: '700',
  },
  locationDetailBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: Spacing.one,
    paddingHorizontal: Spacing.two,
    paddingVertical: 6,
    borderRadius: AppRadius.small,
    borderWidth: 1,
  },
  locationDetailText: {
    fontSize: Typography.size.caption,
    fontWeight: '600',
    flex: 1,
  },
  catPillRow: {
    flexDirection: 'row',
    gap: Spacing.one,
  },
  catPill: {
    paddingHorizontal: Spacing.three,
    paddingVertical: 8,
    borderRadius: AppRadius.small,
    borderWidth: 1,
  },
  catPillText: {
    fontSize: Typography.size.caption,
    fontWeight: '600',
  },
  fieldHint: {
    fontSize: Typography.size.caption,
    marginBottom: Spacing.two,
    lineHeight: Typography.lineHeight.caption,
  },
  formActionsRow: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  resetBtn: {
    paddingHorizontal: Spacing.four,
    height: 48,
    borderRadius: AppRadius.small,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resetBtnText: {
    fontSize: Typography.size.body,
    fontWeight: '700',
  },
  submitBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.one,
    height: 48,
    borderRadius: AppRadius.small,
  },
  submitBtnText: {
    fontSize: Typography.size.subtitle,
    fontWeight: '700',
  },
});
