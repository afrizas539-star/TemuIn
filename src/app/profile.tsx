import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { PreferencesCard } from "@/components/PreferencesCard";
import { ProfileAvatar } from "@/components/ProfileAvatar";
import { StudentBottomNav } from "@/components/StudentBottomNav";
import {
  AppRadius,
  Colors,
  getHeaderTopPadding,
  Spacing,
  Typography,
} from "@/constants/theme";
import { useAppPreferences } from "@/context/AppPreferencesContext";
import { useAuth } from "@/context/AuthContext";
import {
  deletePhotoFromStorage,
  isSupabaseStorageUrl,
} from "@/services/supabase/storageService";
import { pickAndUploadProfilePhoto } from "@/utils/profilePhoto";

export default function StudentProfileScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user, updateStudentProfile, logout } = useAuth();
  const { resolvedTheme } = useAppPreferences();
  const palette = Colors[resolvedTheme];

  const [showEditModal, setShowEditModal] = useState(false);
  const [editName, setEditName] = useState(user?.name || "");
  const [editPhone, setEditPhone] = useState(user?.phone || "");
  const [editFaculty, setEditFaculty] = useState(user?.faculty || "");
  const [editPhoto, setEditPhoto] = useState(user?.photo || "");
  const [editError, setEditError] = useState<string | null>(null);
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);

  const handleOpenEdit = () => {
    setEditName(user?.name || "");
    setEditPhone(user?.phone || "");
    setEditFaculty(user?.faculty || "");
    setEditPhoto(user?.photo || "");
    setEditError(null);
    setShowEditModal(true);
  };

  const handlePickProfilePhoto = async (saveImmediately: boolean) => {
    setIsUploadingPhoto(true);
    setEditError(null);
    try {
      const pickResult = await pickAndUploadProfilePhoto(
        user?.id,
        saveImmediately ? user?.photo : editPhoto
      );

      if (pickResult.status === "denied") {
        Alert.alert("Izin Galeri Diperlukan", pickResult.message);
        return;
      }
      if (pickResult.status === "canceled") {
        return;
      }
      if (pickResult.status === "error") {
        if (saveImmediately) {
          Alert.alert("Upload Foto Gagal", pickResult.message);
        } else {
          setEditError(pickResult.message);
        }
        return;
      }

      if (saveImmediately) {
        const res = await updateStudentProfile({ photo: pickResult.url });
        if (res.success) {
          Alert.alert("Foto Diperbarui", "Foto profil Anda telah disimpan.");
        } else {
          Alert.alert("Gagal", res.message || "Gagal menyimpan foto profil.");
        }
      } else {
        setEditPhoto(pickResult.url);
      }
    } finally {
      setIsUploadingPhoto(false);
    }
  };

  const handleRemoveProfilePhoto = () => {
    const previousUrl = editPhoto;
    setEditPhoto("");
    if (previousUrl && previousUrl !== user?.photo && isSupabaseStorageUrl(previousUrl)) {
      deletePhotoFromStorage(previousUrl).catch(() => {});
    }
  };

  const handleSaveProfile = async () => {
    if (!editName.trim()) {
      setEditError("Nama lengkap tidak boleh kosong.");
      return;
    }

    setEditError(null);
    setIsSavingProfile(true);
    try {
      const previousSavedPhoto = user?.photo;
      const res = await updateStudentProfile({
        name: editName.trim(),
        phone: editPhone.trim(),
        faculty: editFaculty.trim(),
        photo: editPhoto,
      });

      if (res.success) {
        if (
          previousSavedPhoto &&
          previousSavedPhoto !== editPhoto &&
          isSupabaseStorageUrl(previousSavedPhoto)
        ) {
          deletePhotoFromStorage(previousSavedPhoto).catch(() => {});
        }
        setShowEditModal(false);
        Alert.alert(
          "Profil Diperbarui",
          "Perubahan profil mahasiswa berhasil disimpan.",
        );
      } else {
        setEditError(res.message || "Gagal memperbarui profil.");
      }
    } catch {
      setEditError("Terjadi kesalahan saat menyimpan perubahan profil.");
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleLogout = () => {
    Alert.alert(
      "Konfirmasi Logout",
      "Apakah Anda yakin ingin keluar dari akun mahasiswa?",
      [
        { text: "Batal", style: "cancel" },
        {
          text: "Keluar",
          style: "destructive",
          onPress: async () => {
            await logout();
            router.replace("/login");
          },
        },
      ],
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: palette.background }]}>
      <StatusBar style={resolvedTheme === "dark" ? "light" : "dark"} />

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
        <Text style={[styles.headerTitle, { color: palette.text }]}>
          Profil & Bantuan
        </Text>
        <Text style={[styles.headerSubtitle, { color: palette.textSecondary }]}>
          Universitas Muhammadiyah Malang
        </Text>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Student Profile Card */}
        <View
          style={[
            styles.civitasCard,
            { backgroundColor: palette.surface, borderColor: palette.border },
          ]}
        >
          <ProfileAvatar
            uri={user?.photo}
            name={user?.name}
            size={60}
            editable
            isUploading={isUploadingPhoto}
            onPress={() => handlePickProfilePhoto(true)}
            accessibilityLabel="Ubah foto profil mahasiswa"
          />
          <View style={styles.civitasInfo}>
            <Text style={[styles.civitasTitle, { color: palette.text }]}>
              {user?.name || "Mahasiswa Kampus"}
            </Text>
            <Text style={[styles.civitasMeta, { color: palette.primary }]}>
              {user?.nim ? `NIM: ${user.nim}` : "Mahasiswa Terdaftar"}
              {user?.faculty ? ` • ${user.faculty}` : ""}
            </Text>
            <Text
              style={[styles.civitasDesc, { color: palette.textSecondary }]}
            >
              {user?.email || "mahasiswa@webmail.umm.ac.id"}
              {user?.phone ? ` • ${user.phone}` : ""}
            </Text>
          </View>
          <TouchableOpacity
            style={[
              styles.editProfileBtn,
              {
                backgroundColor: palette.primaryLight,
                borderColor: palette.border,
              },
            ]}
            onPress={handleOpenEdit}
            activeOpacity={0.75}
            accessibilityRole="button"
            accessibilityLabel="Edit profil mahasiswa"
          >
            <Ionicons name="create-outline" size={16} color={palette.primary} />
            <Text
              style={[styles.editProfileBtnText, { color: palette.primary }]}
            >
              Edit
            </Text>
          </TouchableOpacity>
        </View>

        {/* Preferensi Tampilan & Katalog */}
        <Text style={[styles.sectionHeading, { color: palette.textSecondary }]}>
          Preferensi Aplikasi
        </Text>
        <PreferencesCard showFilterPreference />

        {/* SOP Kampus Section */}
        <Text style={[styles.sectionHeading, { color: palette.textSecondary }]}>
          Alur Layanan Kampus
        </Text>

        <View
          style={[
            styles.sopCard,
            { backgroundColor: palette.surface, borderColor: palette.border },
          ]}
        >
          <View style={styles.sopStep}>
            <View
              style={[
                styles.sopNum,
                {
                  backgroundColor: palette.primaryLight,
                  borderColor: palette.border,
                },
              ]}
            >
              <Text style={[styles.sopNumText, { color: palette.primary }]}>1</Text>
            </View>
            <View style={styles.sopDetails}>
              <Text style={[styles.sopStepTitle, { color: palette.text }]}>
                Kehilangan Barang
              </Text>
              <Text
                style={[styles.sopStepDesc, { color: palette.textSecondary }]}
              >
                Periksa katalog temuan terlebih dahulu. Jika belum terdaftar, kirim laporan kehilangan dari Beranda.
              </Text>
            </View>
          </View>

          <View
            style={[
              styles.sopDivider,
              { backgroundColor: palette.borderMuted },
            ]}
          />

          <View style={styles.sopStep}>
            <View
              style={[
                styles.sopNum,
                {
                  backgroundColor: palette.primaryLight,
                  borderColor: palette.border,
                },
              ]}
            >
              <Text style={[styles.sopNumText, { color: palette.primary }]}>2</Text>
            </View>
            <View style={styles.sopDetails}>
              <Text style={[styles.sopStepTitle, { color: palette.text }]}>
                Menemukan Barang
              </Text>
              <Text
                style={[styles.sopStepDesc, { color: palette.textSecondary }]}
              >
                Serahkan ke Pos Satpam atau TU Fakultas agar petugas mencatat dan memfoto barang ke sistem.
              </Text>
            </View>
          </View>

          <View
            style={[
              styles.sopDivider,
              { backgroundColor: palette.borderMuted },
            ]}
          />

          <View style={styles.sopStep}>
            <View
              style={[
                styles.sopNum,
                {
                  backgroundColor: palette.primaryLight,
                  borderColor: palette.border,
                },
              ]}
            >
              <Text style={[styles.sopNumText, { color: palette.primary }]}>3</Text>
            </View>
            <View style={styles.sopDetails}>
              <Text style={[styles.sopStepTitle, { color: palette.text }]}>
                Verifikasi & Pengambilan
              </Text>
              <Text
                style={[styles.sopStepDesc, { color: palette.textSecondary }]}
              >
                Setelah klaim disetujui petugas, bawa KTM fisik asli ke Pos Keamanan untuk serah terima barang.
              </Text>
            </View>
          </View>
        </View>

        {/* Lokasi Posko Satpam */}
        <Text style={[styles.sectionHeading, { color: palette.textSecondary }]}>
          Posko Keamanan & Pelayanan
        </Text>
        <View
          style={[
            styles.poskoListCard,
            { backgroundColor: palette.surface, borderColor: palette.border },
          ]}
        >
          <View style={styles.poskoItem}>
            <Ionicons name="shield-outline" size={18} color={palette.primary} />
            <View style={{ flex: 1 }}>
              <Text style={[styles.poskoName, { color: palette.text }]}>
                Pos Satpam Gerbang Utama
              </Text>
              <Text
                style={[styles.poskoNote, { color: palette.textSecondary }]}
              >
                Layanan 24 Jam • Pusat Loker Barang Temuan
              </Text>
            </View>
          </View>

          <View
            style={[
              styles.poskoDivider,
              { backgroundColor: palette.borderMuted },
            ]}
          />

          <View style={styles.poskoItem}>
            <Ionicons name="book-outline" size={18} color={palette.success} />
            <View style={{ flex: 1 }}>
              <Text style={[styles.poskoName, { color: palette.text }]}>
                Meja Resepsionis Perpustakaan Pusat
              </Text>
              <Text
                style={[styles.poskoNote, { color: palette.textSecondary }]}
              >
                Senin - Jumat: 08.00 - 17.00 WIB
              </Text>
            </View>
          </View>

          <View
            style={[
              styles.poskoDivider,
              { backgroundColor: palette.borderMuted },
            ]}
          />

          <View style={styles.poskoItem}>
            <Ionicons name="business-outline" size={18} color={palette.warning} />
            <View style={{ flex: 1 }}>
              <Text style={[styles.poskoName, { color: palette.text }]}>
                Tata Usaha Gedung Kuliah Bersama (GKB)
              </Text>
              <Text
                style={[styles.poskoNote, { color: palette.textSecondary }]}
              >
                Lantai 1 Ruang Informasi
              </Text>
            </View>
          </View>
        </View>

        {/* Informasi Aplikasi TemuIn */}
        <Text style={[styles.sectionHeading, { color: palette.textSecondary }]}>
          Tentang Aplikasi
        </Text>
        <View
          style={[
            styles.appInfoCard,
            { backgroundColor: palette.surface, borderColor: palette.border },
          ]}
        >
          <View
            style={[
              styles.appInfoLogoWrap,
              {
                backgroundColor: palette.surfaceMuted,
                borderColor: palette.border,
              },
            ]}
          >
            <Image
              source={require("@/assets/images/logo-temuin.png")}
              style={styles.appInfoLogo}
              resizeMode="contain"
            />
          </View>
          <View style={styles.appInfoDetails}>
            <Text style={[styles.appInfoTitle, { color: palette.text }]}>
              TemuIn Mobile • v1.0.0
            </Text>
            <Text
              style={[styles.appInfoUniversity, { color: palette.primary }]}
            >
              Universitas Muhammadiyah Malang
            </Text>
            <Text style={[styles.appInfoTagline, { color: palette.textSecondary }]}>
              Temukan • Laporkan • Bertemu
            </Text>
          </View>
        </View>

        {/* Logout Button */}
        <TouchableOpacity
          activeOpacity={0.8}
          style={[
            styles.logoutBtn,
            {
              backgroundColor: palette.dangerLight,
              borderColor: palette.danger,
            },
          ]}
          onPress={handleLogout}
        >
          <Ionicons name="log-out-outline" size={20} color={palette.danger} />
          <Text style={[styles.logoutBtnText, { color: palette.danger }]}>
            Keluar dari Akun
          </Text>
        </TouchableOpacity>
      </ScrollView>

      <StudentBottomNav activeTab="profile" />

      {/* Modal Edit Profil Mahasiswa */}
      <Modal
        visible={showEditModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowEditModal(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={styles.modalOverlay}
        >
          <View
            style={[
              styles.modalCard,
              { backgroundColor: palette.surface, borderColor: palette.border },
            ]}
          >
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: palette.text }]}>
                Ubah Profil Mahasiswa
              </Text>
              <TouchableOpacity
                onPress={() => setShowEditModal(false)}
                hitSlop={8}
                disabled={isSavingProfile}
              >
                <Ionicons
                  name="close"
                  size={20}
                  color={palette.textSecondary}
                />
              </TouchableOpacity>
            </View>

            {editError ? (
              <View
                style={[
                  styles.modalErrorBox,
                  {
                    backgroundColor: palette.dangerLight,
                    borderColor: palette.danger,
                  },
                ]}
              >
                <Text
                  style={[styles.modalErrorText, { color: palette.danger }]}
                >
                  {editError}
                </Text>
              </View>
            ) : null}

            <View style={styles.modalAvatarSection}>
              <ProfileAvatar
                uri={editPhoto}
                name={editName || user?.name}
                size={72}
                editable
                isUploading={isUploadingPhoto}
                onPress={() => handlePickProfilePhoto(false)}
                accessibilityLabel="Pilih foto profil baru dari galeri"
              />
              <View style={styles.modalAvatarButtons}>
                <TouchableOpacity
                  style={[
                    styles.avatarActionBtn,
                    {
                      backgroundColor: palette.primaryLight,
                      borderColor: palette.border,
                    },
                  ]}
                  onPress={() => handlePickProfilePhoto(false)}
                  disabled={isUploadingPhoto || isSavingProfile}
                >
                  <Ionicons name="images-outline" size={14} color={palette.primary} />
                  <Text style={[styles.avatarActionText, { color: palette.primary }]}>
                    {isUploadingPhoto ? "Mengunggah..." : "Pilih dari Galeri"}
                  </Text>
                </TouchableOpacity>
                {editPhoto ? (
                  <TouchableOpacity
                    style={[
                      styles.avatarActionBtn,
                      {
                        backgroundColor: palette.dangerLight,
                        borderColor: palette.danger,
                      },
                    ]}
                    onPress={handleRemoveProfilePhoto}
                    disabled={isUploadingPhoto || isSavingProfile}
                  >
                    <Text style={[styles.avatarActionText, { color: palette.danger }]}>
                      Hapus Foto
                    </Text>
                  </TouchableOpacity>
                ) : null}
              </View>
            </View>

            <View style={styles.modalField}>
              <Text
                style={[styles.modalLabel, { color: palette.textSecondary }]}
              >
                Nama Lengkap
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
                value={editName}
                onChangeText={setEditName}
                placeholder="Nama lengkap mahasiswa"
                placeholderTextColor={palette.textMuted}
              />
            </View>

            <View style={styles.modalField}>
              <Text
                style={[styles.modalLabel, { color: palette.textSecondary }]}
              >
                Fakultas / Prodi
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
                value={editFaculty}
                onChangeText={setEditFaculty}
                placeholder="Contoh: Fakultas Teknik"
                placeholderTextColor={palette.textMuted}
              />
            </View>

            <View style={styles.modalField}>
              <Text
                style={[styles.modalLabel, { color: palette.textSecondary }]}
              >
                Nomor WhatsApp / HP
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
                value={editPhone}
                onChangeText={setEditPhone}
                placeholder="08xxxxxxxxxx"
                placeholderTextColor={palette.textMuted}
                keyboardType="phone-pad"
              />
            </View>

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[
                  styles.modalCancelBtn,
                  {
                    backgroundColor: palette.surfaceMuted,
                    borderColor: palette.border,
                  },
                ]}
                onPress={() => setShowEditModal(false)}
                disabled={isSavingProfile}
              >
                <Text
                  style={[
                    styles.modalCancelText,
                    { color: palette.textSecondary },
                  ]}
                >
                  Batal
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.modalSaveBtn,
                  { backgroundColor: palette.primary },
                  isSavingProfile && { opacity: 0.65 },
                ]}
                onPress={handleSaveProfile}
                disabled={isSavingProfile}
              >
                {isSavingProfile ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text style={styles.modalSaveText}>Simpan Perubahan</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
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
    fontWeight: "700",
  },
  headerSubtitle: {
    fontSize: Typography.size.caption,
    marginTop: 2,
  },
  scrollContent: {
    padding: Spacing.three,
    paddingBottom: 32,
  },
  civitasCard: {
    flexDirection: "row",
    borderRadius: AppRadius.medium,
    padding: Spacing.three,
    alignItems: "center",
    marginBottom: Spacing.four,
    borderWidth: 1,
    gap: 12,
  },
  civitasIconCircle: {
    width: 44,
    height: 44,
    borderRadius: AppRadius.small,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  civitasInfo: {
    flex: 1,
  },
  civitasTitle: {
    fontSize: Typography.size.subtitle,
    fontWeight: "700",
  },
  civitasDesc: {
    fontSize: Typography.size.caption,
    marginTop: 2,
    lineHeight: Typography.lineHeight.caption,
  },
  sectionHeading: {
    fontSize: Typography.size.caption,
    fontWeight: "700",
    marginBottom: Spacing.two,
    textTransform: "uppercase",
    letterSpacing: 0.4,
  },
  sopCard: {
    borderRadius: AppRadius.medium,
    padding: Spacing.three,
    marginBottom: Spacing.four,
    borderWidth: 1,
  },
  sopStep: {
    flexDirection: "row",
    gap: 12,
  },
  sopNum: {
    width: 24,
    height: 24,
    borderRadius: AppRadius.small,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 2,
  },
  sopNumText: {
    fontSize: Typography.size.caption,
    fontWeight: "700",
  },
  sopDetails: {
    flex: 1,
  },
  sopStepTitle: {
    fontSize: Typography.size.body,
    fontWeight: "700",
    marginBottom: 2,
  },
  sopStepDesc: {
    fontSize: Typography.size.caption,
    lineHeight: Typography.lineHeight.caption,
  },
  sopDivider: {
    height: 1,
    marginVertical: 12,
  },
  poskoListCard: {
    borderRadius: AppRadius.medium,
    padding: Spacing.three,
    marginBottom: Spacing.four,
    borderWidth: 1,
  },
  poskoItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  poskoName: {
    fontSize: Typography.size.body,
    fontWeight: "700",
  },
  poskoNote: {
    fontSize: Typography.size.caption,
    marginTop: 2,
  },
  poskoDivider: {
    height: 1,
    marginVertical: 12,
  },
  civitasMeta: {
    fontSize: Typography.size.caption,
    fontWeight: "600",
    marginTop: 2,
  },
  appInfoCard: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: AppRadius.medium,
    padding: Spacing.three,
    gap: 14,
    borderWidth: 1,
    marginBottom: Spacing.four,
  },
  modalAvatarSection: {
    alignItems: "center",
    marginBottom: Spacing.three,
    gap: Spacing.two,
  },
  modalAvatarButtons: {
    flexDirection: "row",
    gap: Spacing.two,
    flexWrap: "wrap",
    justifyContent: "center",
  },
  avatarActionBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: AppRadius.small,
    borderWidth: 1,
  },
  avatarActionText: {
    fontSize: Typography.size.caption,
    fontWeight: "600",
  },
  appInfoLogoWrap: {
    width: 56,
    height: 56,
    borderRadius: AppRadius.small,
    borderWidth: 1,
    padding: 4,
    alignItems: "center",
    justifyContent: "center",
  },
  appInfoLogo: {
    width: "100%",
    height: "100%",
  },
  appInfoDetails: {
    flex: 1,
  },
  appInfoTitle: {
    fontSize: Typography.size.subtitle,
    fontWeight: "700",
  },
  appInfoTagline: {
    fontSize: Typography.size.caption,
    marginTop: 2,
  },
  appInfoUniversity: {
    fontSize: Typography.size.caption,
    fontWeight: "600",
    marginTop: 2,
  },
  logoutBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 13,
    borderRadius: AppRadius.small,
    gap: 8,
    marginTop: Spacing.two,
    borderWidth: 1,
  },
  logoutBtnText: {
    fontSize: Typography.size.body,
    fontWeight: "700",
  },
  editProfileBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: AppRadius.small,
    borderWidth: 1,
  },
  editProfileBtnText: {
    fontSize: Typography.size.caption,
    fontWeight: "700",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "center",
    padding: Spacing.three,
  },
  modalCard: {
    borderRadius: AppRadius.medium,
    padding: Spacing.three,
    borderWidth: 1,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.three,
  },
  modalTitle: {
    fontSize: Typography.size.title,
    fontWeight: "700",
  },
  modalErrorBox: {
    borderWidth: 1,
    borderRadius: AppRadius.small,
    padding: Spacing.two,
    marginBottom: Spacing.two,
  },
  modalErrorText: {
    fontSize: Typography.size.caption,
    fontWeight: "600",
  },
  modalField: {
    marginBottom: Spacing.two,
  },
  modalLabel: {
    fontSize: Typography.size.caption,
    fontWeight: "600",
    marginBottom: Spacing.one,
  },
  modalInput: {
    borderWidth: 1,
    borderRadius: AppRadius.small,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: Typography.size.body,
  },
  modalActions: {
    flexDirection: "row",
    gap: Spacing.two,
    marginTop: Spacing.three,
  },
  modalCancelBtn: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 12,
    borderRadius: AppRadius.small,
    borderWidth: 1,
  },
  modalCancelText: {
    fontSize: Typography.size.body,
    fontWeight: "600",
  },
  modalSaveBtn: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 12,
    borderRadius: AppRadius.small,
  },
  modalSaveText: {
    color: "#FFFFFF",
    fontSize: Typography.size.body,
    fontWeight: "700",
  },
});
