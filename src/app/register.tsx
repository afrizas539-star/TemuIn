import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useState } from 'react';
import {
  ActivityIndicator,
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
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ApiErrorMessage } from '@/components/ApiErrorMessage';
import { AppRadius, getHeaderTopPadding, MaxContentWidth, Spacing, Typography } from '@/constants/theme';
import { useAppPreferences } from '@/context/AppPreferencesContext';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/hooks/use-theme';

export default function RegisterScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const palette = useTheme();
  const { resolvedTheme } = useAppPreferences();
  const { signUp, isSubmitting } = useAuth();

  const [name, setName] = useState('');
  const [nim, setNim] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [faculty, setFaculty] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [apiError, setApiError] = useState<unknown>(null);

  const handleRegister = async () => {
    setApiError(null);

    const trimmedName = name.trim();
    const trimmedNim = nim.trim();
    const trimmedEmail = email.trim().toLowerCase();

    if (!trimmedName) {
      setApiError('Silakan masukkan nama lengkap Anda.');
      return;
    }

    if (!trimmedNim) {
      setApiError('Silakan masukkan NIM Anda.');
      return;
    }

    if (!/^\d+$/.test(trimmedNim)) {
      setApiError('NIM harus berupa angka yang valid.');
      return;
    }

    if (!trimmedEmail) {
      setApiError('Silakan masukkan email kampus (@webmail.umm.ac.id).');
      return;
    }

    if (!trimmedEmail.endsWith('@webmail.umm.ac.id')) {
      setApiError('Pendaftaran hanya dapat menggunakan email mahasiswa: nama@webmail.umm.ac.id');
      return;
    }

    if (!password || password.length < 6) {
      setApiError('Kata sandi minimal 6 karakter.');
      return;
    }

    if (password !== confirmPassword) {
      setApiError('Konfirmasi kata sandi tidak cocok.');
      return;
    }

    try {
      const res = await signUp(trimmedEmail, password, trimmedName, trimmedNim, phone, faculty);
      if (res.success) {
        router.replace('/home');
      } else {
        setApiError(res.message || 'Pendaftaran gagal. Silakan coba kembali.');
      }
    } catch (err) {
      setApiError(err);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={[styles.container, { backgroundColor: palette.background }]}
    >
      <StatusBar style={resolvedTheme === 'dark' ? 'light' : 'dark'} />
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingTop: getHeaderTopPadding(insets.top, 14),
            paddingBottom: Math.max(insets.bottom + 24, 36),
          },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.innerWrap}>
          {/* Header */}
          <View style={styles.brandContainer}>
            <TouchableOpacity
              onPress={() => router.replace('/login')}
              style={[
                styles.backBtn,
                { backgroundColor: palette.surface, borderColor: palette.border },
              ]}
              activeOpacity={0.7}
            >
              <Ionicons name="arrow-back" size={18} color={palette.text} />
            </TouchableOpacity>
            <Image
              source={require('../../assets/images/logo-temuin.png')}
              style={styles.logo}
              resizeMode="contain"
            />
            <View style={{ flex: 1 }}>
              <Text style={[styles.brandTitle, { color: palette.text }]}>
                Daftar Akun Mahasiswa
              </Text>
              <Text style={[styles.brandSubtitle, { color: palette.textSecondary }]}>
                Gunakan email @webmail.umm.ac.id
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
            <ApiErrorMessage error={apiError} onDismiss={() => setApiError(null)} />

            <View style={styles.inputGroup}>
              <Text style={[styles.inputLabel, { color: palette.text }]}>Nama Lengkap</Text>
              <View
                style={[
                  styles.inputWrapper,
                  { backgroundColor: palette.surfaceMuted, borderColor: palette.border },
                ]}
              >
                <Ionicons name="person-outline" size={18} color={palette.textSecondary} style={styles.inputIcon} />
                <TextInput
                  style={[styles.textInput, { color: palette.text }]}
                  placeholder="Contoh: Muhammad Farhan"
                  placeholderTextColor={palette.textMuted}
                  value={name}
                  onChangeText={setName}
                  autoCapitalize="words"
                  editable={!isSubmitting}
                />
              </View>
            </View>

            <View style={styles.inputGroup}>
              <Text style={[styles.inputLabel, { color: palette.text }]}>NIM</Text>
              <View
                style={[
                  styles.inputWrapper,
                  { backgroundColor: palette.surfaceMuted, borderColor: palette.border },
                ]}
              >
                <Ionicons name="card-outline" size={18} color={palette.textSecondary} style={styles.inputIcon} />
                <TextInput
                  style={[styles.textInput, { color: palette.text }]}
                  placeholder="Contoh: 202210370311001"
                  placeholderTextColor={palette.textMuted}
                  value={nim}
                  onChangeText={setNim}
                  keyboardType="number-pad"
                  editable={!isSubmitting}
                />
              </View>
            </View>

            <View style={styles.inputGroup}>
              <Text style={[styles.inputLabel, { color: palette.text }]}>
                Email Mahasiswa (@webmail.umm.ac.id)
              </Text>
              <View
                style={[
                  styles.inputWrapper,
                  { backgroundColor: palette.surfaceMuted, borderColor: palette.border },
                ]}
              >
                <Ionicons name="mail-outline" size={18} color={palette.textSecondary} style={styles.inputIcon} />
                <TextInput
                  style={[styles.textInput, { color: palette.text }]}
                  placeholder="202210370311xxx@webmail.umm.ac.id"
                  placeholderTextColor={palette.textMuted}
                  value={email}
                  onChangeText={setEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  editable={!isSubmitting}
                />
              </View>
            </View>

            <View style={styles.inputGroup}>
              <Text style={[styles.inputLabel, { color: palette.text }]}>
                Fakultas / Prodi (Opsional)
              </Text>
              <View
                style={[
                  styles.inputWrapper,
                  { backgroundColor: palette.surfaceMuted, borderColor: palette.border },
                ]}
              >
                <Ionicons name="school-outline" size={18} color={palette.textSecondary} style={styles.inputIcon} />
                <TextInput
                  style={[styles.textInput, { color: palette.text }]}
                  placeholder="Teknik Informatika"
                  placeholderTextColor={palette.textMuted}
                  value={faculty}
                  onChangeText={setFaculty}
                  editable={!isSubmitting}
                />
              </View>
            </View>

            <View style={styles.inputGroup}>
              <Text style={[styles.inputLabel, { color: palette.text }]}>
                Nomor WhatsApp / HP (Opsional)
              </Text>
              <View
                style={[
                  styles.inputWrapper,
                  { backgroundColor: palette.surfaceMuted, borderColor: palette.border },
                ]}
              >
                <Ionicons name="call-outline" size={18} color={palette.textSecondary} style={styles.inputIcon} />
                <TextInput
                  style={[styles.textInput, { color: palette.text }]}
                  placeholder="08123456789"
                  placeholderTextColor={palette.textMuted}
                  value={phone}
                  onChangeText={setPhone}
                  keyboardType="phone-pad"
                  editable={!isSubmitting}
                />
              </View>
            </View>

            <View style={styles.inputGroup}>
              <Text style={[styles.inputLabel, { color: palette.text }]}>Kata Sandi</Text>
              <View
                style={[
                  styles.inputWrapper,
                  { backgroundColor: palette.surfaceMuted, borderColor: palette.border },
                ]}
              >
                <Ionicons name="lock-closed-outline" size={18} color={palette.textSecondary} style={styles.inputIcon} />
                <TextInput
                  style={[styles.textInput, { color: palette.text }]}
                  placeholder="Minimal 6 karakter"
                  placeholderTextColor={palette.textMuted}
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry={!showPassword}
                  editable={!isSubmitting}
                />
                <TouchableOpacity
                  onPress={() => setShowPassword(!showPassword)}
                  style={styles.eyeButton}
                >
                  <Ionicons
                    name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                    size={18}
                    color={palette.textSecondary}
                  />
                </TouchableOpacity>
              </View>
            </View>

            <View style={styles.inputGroup}>
              <Text style={[styles.inputLabel, { color: palette.text }]}>Ulangi Kata Sandi</Text>
              <View
                style={[
                  styles.inputWrapper,
                  { backgroundColor: palette.surfaceMuted, borderColor: palette.border },
                ]}
              >
                <Ionicons name="shield-checkmark-outline" size={18} color={palette.textSecondary} style={styles.inputIcon} />
                <TextInput
                  style={[styles.textInput, { color: palette.text }]}
                  placeholder="Masukkan kembali kata sandi"
                  placeholderTextColor={palette.textMuted}
                  value={confirmPassword}
                  onChangeText={setConfirmPassword}
                  secureTextEntry={!showPassword}
                  editable={!isSubmitting}
                />
              </View>
            </View>

            <TouchableOpacity
              style={[
                styles.submitButton,
                { backgroundColor: palette.primary },
                isSubmitting && styles.submitButtonDisabled,
              ]}
              onPress={handleRegister}
              disabled={isSubmitting}
              activeOpacity={0.8}
            >
              {isSubmitting ? (
                <ActivityIndicator color={palette.onPrimary} size="small" />
              ) : (
                <Text style={[styles.submitButtonText, { color: palette.onPrimary }]}>
                  Daftar Sekarang
                </Text>
              )}
            </TouchableOpacity>

            <View style={styles.footerLinkRow}>
              <Text style={[styles.footerText, { color: palette.textSecondary }]}>
                Sudah memiliki akun?{' '}
              </Text>
              <TouchableOpacity onPress={() => router.replace('/login')} disabled={isSubmitting}>
                <Text style={[styles.loginLinkText, { color: palette.primary }]}>
                  Masuk di sini
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: Spacing.three,
    alignItems: 'center',
  },
  innerWrap: {
    width: '100%',
    maxWidth: Math.min(MaxContentWidth, 480),
  },
  brandContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: Spacing.three,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: AppRadius.small,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logo: {
    width: 44,
    height: 44,
  },
  brandTitle: {
    fontSize: Typography.size.title,
    lineHeight: Typography.lineHeight.title,
    fontWeight: '700',
  },
  brandSubtitle: {
    fontSize: Typography.size.caption,
    lineHeight: Typography.lineHeight.caption,
  },
  formCard: {
    width: '100%',
    borderRadius: AppRadius.medium,
    padding: Spacing.three + 4,
    borderWidth: 1,
  },
  inputGroup: {
    marginBottom: Spacing.three,
  },
  inputLabel: {
    fontSize: Typography.size.caption,
    fontWeight: '700',
    marginBottom: 6,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: AppRadius.small,
    paddingHorizontal: 12,
  },
  inputIcon: {
    marginRight: 8,
  },
  textInput: {
    flex: 1,
    height: 46,
    fontSize: Typography.size.body,
  },
  eyeButton: {
    padding: 6,
  },
  submitButton: {
    height: 48,
    borderRadius: AppRadius.small,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
    marginBottom: Spacing.three,
  },
  submitButtonDisabled: {
    opacity: 0.6,
  },
  submitButtonText: {
    fontSize: Typography.size.subtitle,
    fontWeight: '700',
  },
  footerLinkRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  footerText: {
    fontSize: Typography.size.body,
  },
  loginLinkText: {
    fontSize: Typography.size.body,
    fontWeight: '700',
  },
});
