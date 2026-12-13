import { Ionicons } from "@expo/vector-icons";
import { useRouter, type Href } from "expo-router";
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

import { NotificationStatusCard } from "@/components/NotificationStatusCard";
import { PreferencesCard } from "@/components/PreferencesCard";
import { StudentBottomNav } from "@/components/StudentBottomNav";
import { AppRadius, Colors, Spacing, Typography } from "@/constants/theme";
import { useAppPreferences } from "@/context/AppPreferencesContext";
import { useAuth } from "@/context/AuthContext";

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
  const [editError, setEditError] = useState<string | null>(null);
  const [isSavingProfile, setIsSavingProfile] = useState(false);

  const handleOpenEdit = () => {
    setEditName(user?.name || "");
    setEditPhone(user?.phone || "");
    setEditFaculty(user?.faculty || "");
    setEditError(null);
    setShowEditModal(true);
  };

  const handleSaveProfile = async () => {
    if (!editName.trim()) {
      setEditError("Nama lengkap tidak boleh kosong.");
      return;
    }

    setEditError(null);
    setIsSavingProfile(true);
    try {
      const res = await updateStudentProfile({
        name: editName.trim(),
        phone: editPhone.trim(),
        faculty: editFaculty.trim(),
      });

      if (res.success) {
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
            paddingTop: Math.max(
              insets.top,
              Platform.OS === "android" ? 24 : 12,
            ),
          },
        ]}
      >
        <Text style={[styles.headerTitle, { color: palette.text }]}>
          Profil & Informasi TemuIn
        </Text>
        <Text style={[styles.headerSubtitle, { color: palette.textSecondary }]}>
          Universitas Muhammadiyah Malang
        </Text>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Civitas / Student Profile Card */}
        <View
          style={[
            styles.civitasCard,
            { backgroundColor: palette.surface, borderColor: palette.border },
          ]}
        >
          <View
            style={[
              styles.civitasIconCircle,
              { backgroundColor: palette.primaryLight },
            ]}
          >
            <Ionicons name="person" size={24} color={palette.primary} />
          </View>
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
              {user?.email || "mahasiswa@kampus.ac.id"}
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
        <Text style={[styles.sectionHeading, { color: palette.text }]}>
          Preferensi Aplikasi
        </Text>
        <PreferencesCard showFilterPreference />

        {/* SOP Kampus Section */}
        <Text style={[styles.sectionHeading, { color: palette.text }]}>
          Alur & Prosedur Kampus
        </Text>

        <View
          style={[
            styles.sopCard,
            { backgroundColor: palette.surface, borderColor: palette.border },
          ]}
        >
          <View style={styles.sopStep}>
            <View style={[styles.sopNum, { backgroundColor: palette.primary }]}>
              <Text style={styles.sopNumText}>1</Text>
            </View>
            <View style={styles.sopDetails}>
              <Text style={[styles.sopStepTitle, { color: palette.text }]}>
                Kehilangan Barang?
              </Text>
              <Text
                style={[styles.sopStepDesc, { color: palette.textSecondary }]}
              >
                Cari barang di katalog aplikasi. Jika terdaftar, buka detail dan
                tekan tombol klaim. Jika belum terdaftar, datangi Pos Satpam
                terdekat untuk membuat laporan fisik.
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
            <View style={[styles.sopNum, { backgroundColor: palette.primary }]}>
              <Text style={styles.sopNumText}>2</Text>
            </View>
            <View style={styles.sopDetails}>
              <Text style={[styles.sopStepTitle, { color: palette.text }]}>
                Menemukan Barang?
              </Text>
              <Text
                style={[styles.sopStepDesc, { color: palette.textSecondary }]}
              >
                Serahkan langsung ke Pos Satpam atau Petugas TU Fakultas.
                Petugas berwenang yang akan menginput data dan memfoto barang ke
                sistem.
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
            <View style={[styles.sopNum, { backgroundColor: palette.primary }]}>
              <Text style={styles.sopNumText}>3</Text>
            </View>
            <View style={styles.sopDetails}>
              <Text style={[styles.sopStepTitle, { color: palette.text }]}>
                Verifikasi & Pengambilan
              </Text>
              <Text
                style={[styles.sopStepDesc, { color: palette.textSecondary }]}
              >
                Setelah klaim diverifikasi oleh petugas, datangi Pos Keamanan
                Kampus dengan membawa KTM/KTP fisik asli untuk serah terima
                barang.
              </Text>
            </View>
          </View>
        </View>

        {/* Lokasi Posko Satpam */}
        <Text style={[styles.sectionHeading, { color: palette.text }]}>
          Posko Keamanan & Pelayanan
        </Text>
        <View
          style={[
            styles.poskoListCard,
            { backgroundColor: palette.surface, borderColor: palette.border },
          ]}
        >
          <View style={styles.poskoItem}>
            <Ionicons name="shield" size={18} color={palette.primary} />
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
            <Ionicons name="book" size={18} color={palette.success} />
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
            <Ionicons name="business" size={18} color={palette.warning} />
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
        <Text style={[styles.sectionHeading, { color: palette.text }]}>
          Informasi Aplikasi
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
              TemuIn Mobile
            </Text>
            <Text style={styles.appInfoTagline}>
              “Temukan • Laporkan • Bertemu”
            </Text>
            <Text
              style={[styles.appInfoUniversity, { color: palette.primary }]}
            >
              Universitas Muhammadiyah Malang
            </Text>
            <View style={styles.appInfoBadgeRow}>
              <View
                style={[
                  styles.versionBadge,
                  {
                    backgroundColor: palette.primaryLight,
                    borderColor: palette.border,
                  },
                ]}
              >
                <Text style={[styles.versionText, { color: palette.primary }]}>
                  v1.0.0 Resmi
                </Text>
              </View>
              <View
                style={[
                  styles.verifiedBadge,
                  {
                    backgroundColor: palette.successLight,
                    borderColor: palette.success,
                  },
                ]}
              >
                <Ionicons
                  name="checkmark-circle"
                  size={12}
                  color={palette.success}
                />
                <Text style={[styles.verifiedText, { color: palette.success }]}>
                  Terverifikasi
                </Text>
              </View>
            </View>
          </View>
        </View>

        {/* Status Notifikasi Perangkat */}
        <Text style={[styles.sectionHeading, { color: palette.text }]}>
          Notifikasi Perangkat
        </Text>
        <NotificationStatusCard />

        {/* Pintasan Uji Document Picker */}
        <Text style={[styles.sectionHeading, { color: palette.text }]}>
          Modifikasi Mode
        </Text>
        <TouchableOpacity
          activeOpacity={0.8}
          style={[
            styles.documentAccessCard,
            {
              backgroundColor: palette.surface,
              borderColor: palette.border,
            },
          ]}
          onPress={() => router.push("/demo" as Href)}
          accessibilityRole="button"
          accessibilityLabel="Buka halaman uji document picker"
        >
          <View
            style={[
              styles.documentAccessIcon,
              { backgroundColor: palette.primaryLight },
            ]}
          >
            <Ionicons
              name="document-text-outline"
              size={22}
              color={palette.primary}
            />
          </View>
          <View style={styles.documentAccessTextWrap}>
            <Text style={[styles.documentAccessTitle, { color: palette.text }]}>
              Uji Document Picker
            </Text>
          </View>
          <Ionicons
            name="chevron-forward"
            size={20}
            color={palette.textSecondary}
          />
        </TouchableOpacity>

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
            Keluar dari Akun Mahasiswa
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
    backgroundColor: "#F8FAFC",
  },
  header: {
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 16,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: "800",
    color: "#0F172A",
    letterSpacing: -0.4,
  },
  headerSubtitle: {
    fontSize: 12,
    color: "#64748B",
    marginTop: 2,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 30,
  },
  civitasCard: {
    flexDirection: "row",
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 16,
    alignItems: "center",
    marginBottom: 20,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    shadowColor: "#0F172A",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
    gap: 14,
  },
  civitasIconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "#EFF6FF",
    alignItems: "center",
    justifyContent: "center",
  },
  civitasInfo: {
    flex: 1,
  },
  civitasTitle: {
    fontSize: 15,
    fontWeight: "800",
    color: "#0F172A",
  },
  civitasDesc: {
    fontSize: 12,
    color: "#64748B",
    marginTop: 4,
    lineHeight: 17,
  },
  sectionHeading: {
    fontSize: 14,
    fontWeight: "800",
    color: "#0F172A",
    marginBottom: 10,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  sopCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  sopStep: {
    flexDirection: "row",
    gap: 12,
  },
  sopNum: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: "#2563EB",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 2,
  },
  sopNumText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "700",
  },
  sopDetails: {
    flex: 1,
  },
  sopStepTitle: {
    fontSize: 13,
    fontWeight: "700",
    color: "#0F172A",
    marginBottom: 3,
  },
  sopStepDesc: {
    fontSize: 12,
    color: "#475569",
    lineHeight: 18,
  },
  sopDivider: {
    height: 1,
    backgroundColor: "#F1F5F9",
    marginVertical: 12,
  },
  poskoListCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  poskoItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  poskoName: {
    fontSize: 13,
    fontWeight: "700",
    color: "#0F172A",
  },
  poskoNote: {
    fontSize: 11,
    color: "#64748B",
    marginTop: 2,
  },
  poskoDivider: {
    height: 1,
    backgroundColor: "#F1F5F9",
    marginVertical: 12,
  },
  adminAccessCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#0F172A",
    borderRadius: 16,
    padding: 16,
    gap: 14,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 4,
  },
  adminIconBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: "rgba(99, 102, 241, 0.3)",
    alignItems: "center",
    justifyContent: "center",
  },
  adminAccessTextWrap: {
    flex: 1,
  },
  adminAccessTitle: {
    fontSize: 14,
    fontWeight: "800",
    color: "#FFFFFF",
  },
  adminAccessDesc: {
    fontSize: 11,
    color: "#94A3B8",
    marginTop: 3,
    lineHeight: 16,
  },
  civitasMeta: {
    fontSize: 12,
    fontWeight: "700",
    color: "#2563EB",
    marginTop: 2,
  },
  appInfoCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 16,
    gap: 14,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    shadowColor: "#0F172A",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
    marginBottom: 8,
  },
  documentAccessCard: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 14,
    padding: 16,
    gap: 12,
    borderWidth: 1,
    marginBottom: 20,
  },
  documentAccessIcon: {
    width: 44,
    height: 44,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  documentAccessTextWrap: {
    flex: 1,
  },
  documentAccessTitle: {
    fontSize: 14,
    fontWeight: "800",
  },
  documentAccessDesc: {
    fontSize: 12,
    lineHeight: 18,
    marginTop: 3,
  },
  appInfoLogoWrap: {
    width: 68,
    height: 68,
    borderRadius: 14,
    backgroundColor: "#F8FAFC",
    borderWidth: 1,
    borderColor: "#E2E8F0",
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
    fontSize: 16,
    fontWeight: "800",
    color: "#0F172A",
    letterSpacing: -0.3,
  },
  appInfoTagline: {
    fontSize: 11,
    color: "#F58220",
    fontWeight: "700",
    marginTop: 2,
  },
  appInfoUniversity: {
    fontSize: 12,
    color: "#0266B3",
    fontWeight: "600",
    marginTop: 2,
  },
  appInfoBadgeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 8,
  },
  versionBadge: {
    backgroundColor: "#EFF6FF",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "#BFDBFE",
  },
  versionText: {
    fontSize: 10,
    color: "#0266B3",
    fontWeight: "700",
  },
  verifiedBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    backgroundColor: "#ECFDF5",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "#A7F3D0",
  },
  verifiedText: {
    fontSize: 10,
    color: "#065F46",
    fontWeight: "700",
  },
  logoutBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FEE2E2",
    paddingVertical: 14,
    borderRadius: 14,
    gap: 8,
    marginTop: 18,
    borderWidth: 1,
    borderColor: "#FECDD3",
  },
  logoutBtnText: {
    fontSize: 13,
    fontWeight: "700",
    color: "#DC2626",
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
