import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useState } from 'react';
import {
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

import { AdminShell } from '@/components/AdminShell';
import { ApiErrorMessage } from '@/components/ApiErrorMessage';
import { PreferencesCard } from '@/components/PreferencesCard';
import { ProfileAvatar } from '@/components/ProfileAvatar';
import { AppRadius, Spacing, Typography } from '@/constants/theme';
import { useAppPreferences } from '@/context/AppPreferencesContext';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/hooks/use-theme';
import {
  deletePhotoFromStorage,
  isSupabaseStorageUrl,
} from '@/services/supabase/storageService';
import { pickAndUploadProfilePhoto } from '@/utils/profilePhoto';

export default function AdminProfileScreen() {
  const router = useRouter();
  const palette = useTheme();
  const { resolvedTheme } = useAppPreferences();
  const {
    user,
    adminProfile,
    updateProfile,
    logout,
    isAdminAuthenticated,
    role,
    isLoadingAuth,
  } = useAuth();

  useEffect(() => {
    if (!isLoadingAuth && !isAdminAuthenticated) {
      if (role === 'student') {
        Alert.alert(
          'Akses Ditolak',
          'Mahasiswa tidak memiliki izin mengakses halaman profil petugas.'
        );
        router.replace('/home');
      } else {
        router.replace('/login');
      }
    }
  }, [isAdminAuthenticated, role, isLoadingAuth, router]);

  const [isEditing, setIsEditing] = useState(false);
  const [name, setName] = useState(adminProfile.name);
  const [phone, setPhone] = useState(adminProfile.phone);
  const [avatarUri, setAvatarUri] = useState(adminProfile.avatarUri || '');
  const [officeLocation, setOfficeLocation] = useState(adminProfile.officeLocation);
  const [validationError, setValidationError] = useState('');
  const [saveError, setSaveError] = useState<unknown>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);

  const startEditing = () => {
    setName(adminProfile.name);
    setPhone(adminProfile.phone);
    setAvatarUri(adminProfile.avatarUri || '');
    setOfficeLocation(adminProfile.officeLocation);
    setValidationError('');
    setSaveError(null);
    setIsEditing(true);
  };

  const cancelEditing = () => {
    setIsEditing(false);
    setValidationError('');
    setSaveError(null);
  };

  const handlePickAvatar = async (saveImmediately: boolean) => {
    setIsUploadingAvatar(true);
    setSaveError(null);
    try {
      const currentAvatar = saveImmediately ? adminProfile.avatarUri : avatarUri;
      const pickResult = await pickAndUploadProfilePhoto(user?.id, currentAvatar);

      if (pickResult.status === 'denied') {
        Alert.alert('Izin Galeri Diperlukan', pickResult.message);
        return;
      }
      if (pickResult.status === 'canceled') {
        return;
      }
      if (pickResult.status === 'error') {
        setSaveError(new Error(pickResult.message));
        return;
      }

      setAvatarUri(pickResult.url);
      if (saveImmediately) {
        const res = await updateProfile({ avatarUri: pickResult.url });
        if (res.success) {
          Alert.alert('Foto Diperbarui', 'Foto profil petugas berhasil disimpan.');
        } else {
          setSaveError(new Error(res.message || 'Gagal menyimpan foto profil petugas.'));
        }
      }
    } finally {
      setIsUploadingAvatar(false);
    }
  };

  const handleRemoveAvatar = () => {
    const oldAvatar = avatarUri;
    setAvatarUri('');
    if (
      oldAvatar &&
      oldAvatar !== adminProfile.avatarUri &&
      isSupabaseStorageUrl(oldAvatar)
    ) {
      deletePhotoFromStorage(oldAvatar).catch(() => {});
    }
  };

  const handleSaveProfile = async () => {
    setValidationError('');
    setSaveError(null);

    if (!name.trim()) {
      setValidationError('Nama petugas tidak boleh kosong.');
      return;
    }
    if (!phone.trim()) {
      setValidationError('Nomor HP / WhatsApp tidak boleh kosong.');
      return;
    }

    try {
      setIsSaving(true);
      const previousAvatar = adminProfile.avatarUri;
      const res = await updateProfile({
        name: name.trim(),
        phone: phone.trim(),
        avatarUri,
        officeLocation: officeLocation.trim(),
      });

      if (res.success) {
        if (
          previousAvatar &&
          previousAvatar !== avatarUri &&
          isSupabaseStorageUrl(previousAvatar)
        ) {
          deletePhotoFromStorage(previousAvatar).catch(() => {});
        }
        Alert.alert('Tersimpan', 'Profil petugas berhasil diperbarui.');
        setIsEditing(false);
      } else {
        setSaveError(new Error(res.message || 'Gagal menyimpan profil petugas.'));
      }
    } catch (err) {
      setSaveError(err);
    } finally {
      setIsSaving(false);
    }
  };

  const handleLogout = () => {
    Alert.alert(
      'Konfirmasi Keluar',
      'Apakah Anda yakin ingin keluar dari akun Admin?',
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

  if (isLoadingAuth || !isAdminAuthenticated) {
    return <View style={{ flex: 1, backgroundColor: palette.background }} />;
  }

  const displayAvatar = isEditing ? avatarUri : adminProfile.avatarUri;

  return (
    <AdminShell
      activeTab="profile"
      title="Profil Petugas"
      subtitle="Identitas petugas dan preferensi tampilan"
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
          {/* Ringkasan Identitas Petugas */}
          <View
            style={[
              styles.profileSummaryCard,
              {
                backgroundColor: palette.surface,
                borderColor: palette.border,
              },
            ]}
          >
            <View style={styles.summaryRow}>
              <ProfileAvatar
                uri={displayAvatar}
                name={adminProfile.name}
                size={68}
                editable
                isUploading={isUploadingAvatar}
                onPress={() => handlePickAvatar(!isEditing)}
                accessibilityLabel="Ubah foto profil petugas"
              />

              <View style={styles.summaryInfo}>
                <View style={styles.nameBadgeRow}>
                  <Text style={[styles.profileName, { color: palette.text }]} numberOfLines={1}>
                    {adminProfile.name}
                  </Text>
                  <View
                    style={[
                      styles.roleBadge,
                      {
                        backgroundColor: palette.primaryLight,
                        borderColor: palette.primary,
                      },
                    ]}
                  >
                    <Text style={[styles.roleBadgeText, { color: palette.primary }]}>
                      ADMIN
                    </Text>
                  </View>
                </View>
                <Text style={[styles.profileEmail, { color: palette.textSecondary }]}>
                  {adminProfile.email}
                </Text>
                <Text style={[styles.profileRole, { color: palette.textMuted }]}>
                  {adminProfile.role} • {adminProfile.officeLocation || 'Posko Kampus III UMM'}
                </Text>
              </View>
            </View>
          </View>

          {/* Form Informasi Petugas */}
          <View
            style={[
              styles.formCard,
              {
                backgroundColor: palette.surface,
                borderColor: palette.border,
              },
            ]}
          >
            <View style={styles.formHeaderRow}>
              <Text style={[styles.formHeaderTitle, { color: palette.text }]}>
                {isEditing ? 'Ubah Informasi Petugas' : 'Informasi Petugas'}
              </Text>
              {!isEditing ? (
                <TouchableOpacity
                  style={[
                    styles.editToggleBtn,
                    {
                      backgroundColor: palette.primaryLight,
                      borderColor: palette.primary,
                    },
                  ]}
                  onPress={startEditing}
                >
                  <Ionicons name="create-outline" size={15} color={palette.primary} />
                  <Text style={[styles.editToggleText, { color: palette.primary }]}>
                    Edit Profil
                  </Text>
                </TouchableOpacity>
              ) : (
                <TouchableOpacity
                  style={[
                    styles.cancelToggleBtn,
                    {
                      backgroundColor: palette.background,
                      borderColor: palette.border,
                    },
                  ]}
                  onPress={cancelEditing}
                >
                  <Text style={[styles.cancelToggleText, { color: palette.textSecondary }]}>
                    Batal
                  </Text>
                </TouchableOpacity>
              )}
            </View>

            <ApiErrorMessage
              error={saveError}
              onRetry={handleSaveProfile}
              onDismiss={() => setSaveError(null)}
            />

            {validationError ? (
              <View
                style={[
                  styles.validationBox,
                  {
                    backgroundColor: palette.dangerLight,
                    borderColor: palette.danger,
                  },
                ]}
              >
                <Ionicons name="alert-circle-outline" size={16} color={palette.danger} />
                <Text style={[styles.validationText, { color: palette.danger }]}>
                  {validationError}
                </Text>
              </View>
            ) : null}

            {isEditing && (
              <View style={styles.fieldGroup}>
                <Text style={[styles.fieldLabel, { color: palette.text }]}>
                  Foto Profil Petugas
                </Text>
                <View style={styles.avatarEditRow}>
                  <TouchableOpacity
                    style={[
                      styles.avatarActionBtn,
                      {
                        backgroundColor: palette.primaryLight,
                        borderColor: palette.border,
                      },
                    ]}
                    onPress={() => handlePickAvatar(false)}
                    disabled={isUploadingAvatar || isSaving}
                  >
                    <Ionicons name="images-outline" size={16} color={palette.primary} />
                    <Text style={[styles.avatarActionText, { color: palette.primary }]}>
                      {isUploadingAvatar ? 'Mengunggah...' : 'Pilih dari Galeri'}
                    </Text>
                  </TouchableOpacity>
                  {avatarUri ? (
                    <TouchableOpacity
                      style={[
                        styles.avatarActionBtn,
                        {
                          backgroundColor: palette.dangerLight,
                          borderColor: palette.danger,
                        },
                      ]}
                      onPress={handleRemoveAvatar}
                      disabled={isUploadingAvatar || isSaving}
                    >
                      <Text style={[styles.avatarActionText, { color: palette.danger }]}>
                        Hapus Foto
                      </Text>
                    </TouchableOpacity>
                  ) : null}
                </View>
              </View>
            )}

            <View style={styles.fieldGroup}>
              <Text style={[styles.fieldLabel, { color: palette.text }]}>
                Nama Lengkap
              </Text>
              {isEditing ? (
                <TextInput
                  style={[
                    styles.textInput,
                    {
                      backgroundColor: palette.background,
                      borderColor: palette.border,
                      color: palette.text,
                    },
                  ]}
                  value={name}
                  onChangeText={setName}
                  placeholder="Nama Petugas"
                  placeholderTextColor={palette.textMuted}
                />
              ) : (
                <View
                  style={[
                    styles.readOnlyBox,
                    {
                      backgroundColor: palette.background,
                      borderColor: palette.borderMuted,
                    },
                  ]}
                >
                  <Ionicons name="person-outline" size={16} color={palette.textSecondary} />
                  <Text style={[styles.readOnlyText, { color: palette.text }]}>
                    {adminProfile.name}
                  </Text>
                </View>
              )}
            </View>

            <View style={styles.fieldGroup}>
              <Text style={[styles.fieldLabel, { color: palette.text }]}>
                Email Akun
              </Text>
              <View
                style={[
                  styles.readOnlyBox,
                  {
                    backgroundColor: palette.background,
                    borderColor: palette.borderMuted,
                  },
                ]}
              >
                <Ionicons name="mail-outline" size={16} color={palette.textSecondary} />
                <Text style={[styles.readOnlyText, { color: palette.text }]}>
                  {adminProfile.email}
                </Text>
              </View>
              {isEditing && (
                <Text style={[styles.fieldNote, { color: palette.textMuted }]}>
                  Email akun dikelola melalui autentikasi sistem.
                </Text>
              )}
            </View>

            <View style={styles.fieldGroup}>
              <Text style={[styles.fieldLabel, { color: palette.text }]}>
                Nomor WhatsApp / HP
              </Text>
              {isEditing ? (
                <TextInput
                  style={[
                    styles.textInput,
                    {
                      backgroundColor: palette.background,
                      borderColor: palette.border,
                      color: palette.text,
                    },
                  ]}
                  value={phone}
                  onChangeText={setPhone}
                  placeholder="0812xxxxxxxx"
                  placeholderTextColor={palette.textMuted}
                  keyboardType="phone-pad"
                />
              ) : (
                <View
                  style={[
                    styles.readOnlyBox,
                    {
                      backgroundColor: palette.background,
                      borderColor: palette.borderMuted,
                    },
                  ]}
                >
                  <Ionicons name="call-outline" size={16} color={palette.textSecondary} />
                  <Text style={[styles.readOnlyText, { color: palette.text }]}>
                    {adminProfile.phone || '-'}
                  </Text>
                </View>
              )}
            </View>

            <View style={[styles.fieldGroup, !isEditing && { marginBottom: 0 }]}>
              <Text style={[styles.fieldLabel, { color: palette.text }]}>
                Posko Penempatan
              </Text>
              {isEditing ? (
                <TextInput
                  style={[
                    styles.textInput,
                    {
                      backgroundColor: palette.background,
                      borderColor: palette.border,
                      color: palette.text,
                    },
                  ]}
                  value={officeLocation}
                  onChangeText={setOfficeLocation}
                  placeholder="Contoh: Posko Keamanan Kampus III"
                  placeholderTextColor={palette.textMuted}
                />
              ) : (
                <View
                  style={[
                    styles.readOnlyBox,
                    {
                      backgroundColor: palette.background,
                      borderColor: palette.borderMuted,
                    },
                  ]}
                >
                  <Ionicons name="location-outline" size={16} color={palette.textSecondary} />
                  <Text style={[styles.readOnlyText, { color: palette.text }]}>
                    {adminProfile.officeLocation || '-'}
                  </Text>
                </View>
              )}
            </View>

            {isEditing && (
              <TouchableOpacity
                style={[
                  styles.saveBtn,
                  { backgroundColor: palette.primary },
                  isSaving && { opacity: 0.65 },
                ]}
                onPress={handleSaveProfile}
                disabled={isSaving}
                activeOpacity={0.85}
              >
                <Ionicons
                  name="checkmark-circle-outline"
                  size={18}
                  color={palette.onPrimary}
                />
                <Text style={[styles.saveBtnText, { color: palette.onPrimary }]}>
                  {isSaving ? 'Menyimpan...' : 'Simpan Perubahan'}
                </Text>
              </TouchableOpacity>
            )}
          </View>

          {/* Informasi Sistem */}
          <Text style={[styles.sectionHeading, { color: palette.text }]}>
            Informasi Sistem
          </Text>
          <View
            style={[
              styles.appInfoCard,
              {
                backgroundColor: palette.surface,
                borderColor: palette.border,
              },
            ]}
          >
            <View
              style={[
                styles.appInfoLogoWrap,
                {
                  backgroundColor: palette.background,
                  borderColor: palette.borderMuted,
                },
              ]}
            >
              <Image
                source={require('@/assets/images/logo-temuin.png')}
                style={styles.appInfoLogo}
                resizeMode="contain"
              />
            </View>
            <View style={styles.appInfoDetails}>
              <Text style={[styles.appInfoTitle, { color: palette.text }]}>
                TemuIn Pengelola
              </Text>
              <Text style={[styles.appInfoUniversity, { color: palette.textSecondary }]}>
                Universitas Muhammadiyah Malang
              </Text>
              <Text style={[styles.appInfoMeta, { color: palette.textMuted }]}>
                v1.0.0 • Portal Petugas Terotentikasi
              </Text>
            </View>
          </View>

          {/* Preferensi Tampilan */}
          <Text style={[styles.sectionHeading, { color: palette.text }]}>
            Preferensi Aplikasi
          </Text>
          <PreferencesCard showFilterPreference={false} />

          {/* Logout Button */}
          <TouchableOpacity
            style={[
              styles.logoutBtn,
              {
                backgroundColor: palette.dangerLight,
                borderColor: palette.danger,
              },
            ]}
            onPress={handleLogout}
            activeOpacity={0.85}
          >
            <Ionicons name="log-out-outline" size={18} color={palette.danger} />
            <Text style={[styles.logoutBtnText, { color: palette.danger }]}>
              Keluar dari Akun Petugas
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </AdminShell>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    padding: Spacing.three,
    paddingBottom: Spacing.five,
    maxWidth: 840,
    width: '100%',
    alignSelf: 'center',
    gap: Spacing.three,
  },
  profileSummaryCard: {
    borderRadius: AppRadius.medium,
    borderWidth: 1,
    padding: Spacing.four,
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  avatarEditRow: {
    flexDirection: 'row',
    gap: Spacing.two,
    flexWrap: 'wrap',
  },
  avatarActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderRadius: AppRadius.small,
    borderWidth: 1,
  },
  avatarActionText: {
    fontSize: Typography.size.caption,
    fontWeight: '700',
  },
  summaryInfo: {
    flex: 1,
    gap: 3,
  },
  nameBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  profileName: {
    fontSize: Typography.size.title,
    fontWeight: '700',
    flexShrink: 1,
  },
  roleBadge: {
    paddingHorizontal: Spacing.two,
    paddingVertical: 2,
    borderRadius: AppRadius.small,
    borderWidth: 1,
  },
  roleBadgeText: {
    fontSize: 10,
    fontWeight: '700',
  },
  profileEmail: {
    fontSize: Typography.size.body,
  },
  profileRole: {
    fontSize: Typography.size.caption,
  },
  formCard: {
    borderRadius: AppRadius.medium,
    borderWidth: 1,
    padding: Spacing.four,
  },
  formHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.three,
  },
  formHeaderTitle: {
    fontSize: Typography.size.subtitle,
    fontWeight: '700',
  },
  editToggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: Spacing.three,
    paddingVertical: 6,
    borderRadius: AppRadius.small,
    borderWidth: 1,
  },
  editToggleText: {
    fontSize: Typography.size.caption,
    fontWeight: '700',
  },
  cancelToggleBtn: {
    paddingHorizontal: Spacing.three,
    paddingVertical: 6,
    borderRadius: AppRadius.small,
    borderWidth: 1,
  },
  cancelToggleText: {
    fontSize: Typography.size.caption,
    fontWeight: '700',
  },
  validationBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    padding: Spacing.two,
    borderRadius: AppRadius.small,
    borderWidth: 1,
    marginBottom: Spacing.three,
  },
  validationText: {
    flex: 1,
    fontSize: Typography.size.body,
    fontWeight: '600',
  },
  fieldGroup: {
    marginBottom: Spacing.three,
  },
  fieldLabel: {
    fontSize: Typography.size.body,
    fontWeight: '600',
    marginBottom: 6,
  },
  fieldNote: {
    fontSize: Typography.size.caption,
    marginTop: 4,
  },
  textInput: {
    borderRadius: AppRadius.small,
    borderWidth: 1,
    paddingHorizontal: Spacing.three,
    paddingVertical: 10,
    fontSize: Typography.size.body,
  },
  readOnlyBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    borderRadius: AppRadius.small,
    borderWidth: 1,
    paddingHorizontal: Spacing.three,
    paddingVertical: 10,
  },
  readOnlyText: {
    fontSize: Typography.size.body,
    flex: 1,
  },
  saveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.one,
    height: 46,
    borderRadius: AppRadius.small,
    marginTop: Spacing.one,
  },
  saveBtnText: {
    fontSize: Typography.size.body,
    fontWeight: '700',
  },
  sectionHeading: {
    fontSize: Typography.size.subtitle,
    fontWeight: '700',
    marginTop: Spacing.one,
  },
  appInfoCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    borderRadius: AppRadius.medium,
    borderWidth: 1,
    padding: Spacing.three,
  },
  appInfoLogoWrap: {
    width: 52,
    height: 52,
    borderRadius: AppRadius.small,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 6,
  },
  appInfoLogo: {
    width: '100%',
    height: '100%',
  },
  appInfoDetails: {
    flex: 1,
    gap: 2,
  },
  appInfoTitle: {
    fontSize: Typography.size.subtitle,
    fontWeight: '700',
  },
  appInfoUniversity: {
    fontSize: Typography.size.body,
  },
  appInfoMeta: {
    fontSize: Typography.size.caption,
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.two,
    height: 48,
    borderRadius: AppRadius.small,
    borderWidth: 1,
    marginTop: Spacing.one,
  },
  logoutBtnText: {
    fontSize: Typography.size.body,
    fontWeight: '700',
  },
});
