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

export default function AdminLoginScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const palette = useTheme();
  const { resolvedTheme } = useAppPreferences();
  const { loginAsAdmin, isLoadingAuth, isSubmitting: authSubmitting } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [apiError, setApiError] = useState<unknown>(null);
  const [localSubmitting, setLocalSubmitting] = useState(false);

  const isSubmitting = localSubmitting || authSubmitting;

  const handleLogin = async () => {
    setApiError(null);
    const trimmed = email.trim().toLowerCase();
    if (!trimmed) {
      setApiError('Masukkan email resmi petugas UMM (@umm.ac.id).');
      return;
    }
    if (!password) {
      setApiError('Masukkan password akun petugas.');
      return;
    }

    try {
      setLocalSubmitting(true);
      const res = await loginAsAdmin(trimmed, password);
      if (res.success) {
        router.replace('/admin/dashboard');
      } else {
        setApiError(res.message || 'Login petugas gagal. Periksa kembali email dan password Anda.');
      }
    } catch (e) {
      setApiError(e);
    } finally {
      setLocalSubmitting(false);
    }
  };

  if (isLoadingAuth) {
    return (
      <View style={[styles.container, styles.center, { backgroundColor: palette.background }]}>
        <ActivityIndicator size="large" color={palette.primary} />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={[styles.container, { backgroundColor: palette.background }]}
    >
      <StatusBar style={resolvedTheme === 'dark' ? 'light' : 'dark'} />

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingTop: getHeaderTopPadding(insets.top, 16),
            paddingBottom: Math.max(insets.bottom + 24, 32),
          },
        ]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.innerWrap}>
          <View style={styles.brandCenter}>
            <View
              style={[
                styles.logoCircle,
                { backgroundColor: palette.surface, borderColor: palette.border },
              ]}
            >
              <Image
                source={require('@/assets/images/logo-temuin.png')}
                style={styles.logoImage}
                resizeMode="contain"
              />
            </View>
            <Text style={[styles.appTitle, { color: palette.text }]}>Portal Petugas TemuIn</Text>
            <Text style={[styles.appSub, { color: palette.textSecondary }]}>
              Posko Keamanan & Pengelola UMM
            </Text>
          </View>

          <View
            style={[
              styles.loginCard,
              { backgroundColor: palette.surface, borderColor: palette.border },
            ]}
          >
            <Text style={[styles.loginTitle, { color: palette.text }]}>Masuk Akun Petugas</Text>
            <Text style={[styles.loginDesc, { color: palette.textSecondary }]}>
              Masuk menggunakan email dinas @umm.ac.id untuk memverifikasi laporan, klaim, dan data barang.
            </Text>

            <ApiErrorMessage
              error={apiError}
              onRetry={handleLogin}
              onDismiss={() => setApiError(null)}
            />

            <View style={styles.inputGroup}>
              <Text style={[styles.inputLabel, { color: palette.text }]}>
                Email Dinas Petugas (@umm.ac.id)
              </Text>
              <View
                style={[
                  styles.inputWrapper,
                  { backgroundColor: palette.surfaceMuted, borderColor: palette.border },
                ]}
              >
                <Ionicons
                  name="mail-outline"
                  size={18}
                  color={palette.textSecondary}
                  style={styles.inputIcon}
                />
                <TextInput
                  style={[styles.input, { color: palette.text }]}
                  placeholder="nama.petugas@umm.ac.id"
                  placeholderTextColor={palette.textMuted}
                  value={email}
                  onChangeText={(text) => {
                    setEmail(text);
                    if (apiError) setApiError(null);
                  }}
                  autoCapitalize="none"
                  keyboardType="email-address"
                  autoComplete="email"
                  editable={!isSubmitting}
                />
              </View>
            </View>

            <View style={styles.inputGroup}>
              <Text style={[styles.inputLabel, { color: palette.text }]}>Password</Text>
              <View
                style={[
                  styles.inputWrapper,
                  { backgroundColor: palette.surfaceMuted, borderColor: palette.border },
                ]}
              >
                <Ionicons
                  name="key-outline"
                  size={18}
                  color={palette.textSecondary}
                  style={styles.inputIcon}
                />
                <TextInput
                  style={[styles.input, { color: palette.text }]}
                  placeholder="Masukkan password..."
                  placeholderTextColor={palette.textMuted}
                  value={password}
                  onChangeText={(text) => {
                    setPassword(text);
                    if (apiError) setApiError(null);
                  }}
                  secureTextEntry={!showPassword}
                  editable={!isSubmitting}
                />
                <TouchableOpacity
                  onPress={() => setShowPassword(!showPassword)}
                  style={styles.eyeBtn}
                  hitSlop={8}
                >
                  <Ionicons
                    name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                    size={18}
                    color={palette.textSecondary}
                  />
                </TouchableOpacity>
              </View>
            </View>

            <TouchableOpacity
              style={[
                styles.loginBtn,
                { backgroundColor: palette.primary },
                isSubmitting && styles.loginBtnDisabled,
              ]}
              onPress={handleLogin}
              disabled={isSubmitting}
              activeOpacity={0.8}
            >
              {isSubmitting ? (
                <ActivityIndicator size="small" color={palette.onPrimary} />
              ) : (
                <>
                  <Ionicons name="log-in-outline" size={18} color={palette.onPrimary} />
                  <Text style={[styles.loginBtnText, { color: palette.onPrimary }]}>
                    Masuk ke Dashboard
                  </Text>
                </>
              )}
            </TouchableOpacity>

            <View
              style={[
                styles.policyCard,
                { backgroundColor: palette.primaryLight, borderColor: palette.border },
              ]}
            >
              <Ionicons name="shield-checkmark-outline" size={16} color={palette.primary} />
              <Text style={[styles.policyText, { color: palette.textSecondary }]}>
                Hanya akun petugas berstatus aktif dengan domain resmi @umm.ac.id yang diizinkan mengakses panel admin.
              </Text>
            </View>
          </View>

          <TouchableOpacity
            style={styles.backToStudentBtn}
            onPress={() => router.replace('/login')}
            activeOpacity={0.7}
          >
            <Ionicons name="arrow-back" size={16} color={palette.textSecondary} />
            <Text style={[styles.backToStudentText, { color: palette.textSecondary }]}>
              Kembali ke Login Mahasiswa
            </Text>
          </TouchableOpacity>
        </View>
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
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: Spacing.three,
  },
  innerWrap: {
    width: '100%',
    maxWidth: Math.min(MaxContentWidth, 420),
    alignItems: 'center',
  },
  backToStudentBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    gap: 6,
    marginTop: Spacing.three,
    paddingVertical: 8,
  },
  backToStudentText: {
    fontSize: Typography.size.caption,
    fontWeight: '600',
  },
  brandCenter: {
    width: '100%',
    alignItems: 'center',
    marginBottom: Spacing.four,
  },
  logoCircle: {
    width: 64,
    height: 64,
    borderRadius: AppRadius.medium,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 6,
    marginBottom: Spacing.two + 4,
  },
  logoImage: {
    width: '100%',
    height: '100%',
  },
  appTitle: {
    fontSize: Typography.size.title,
    lineHeight: Typography.lineHeight.title,
    fontWeight: '700',
    textAlign: 'center',
  },
  appSub: {
    fontSize: Typography.size.caption,
    marginTop: 4,
    textAlign: 'center',
  },
  loginCard: {
    width: '100%',
    borderRadius: AppRadius.medium,
    borderWidth: 1,
    padding: Spacing.three + 4,
  },
  loginTitle: {
    fontSize: Typography.size.subtitle + 2,
    fontWeight: '700',
    marginBottom: 4,
    textAlign: 'center',
  },
  loginDesc: {
    fontSize: Typography.size.caption,
    lineHeight: Typography.lineHeight.caption,
    marginBottom: Spacing.three,
    textAlign: 'center',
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
    height: 46,
  },
  inputIcon: {
    marginRight: 8,
  },
  input: {
    flex: 1,
    fontSize: Typography.size.body,
    paddingVertical: 0,
  },
  eyeBtn: {
    padding: 6,
  },
  loginBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: AppRadius.small,
    paddingVertical: 13,
    gap: 8,
    marginTop: Spacing.one,
  },
  loginBtnDisabled: {
    opacity: 0.6,
  },
  loginBtnText: {
    fontSize: Typography.size.body,
    fontWeight: '700',
  },
  policyCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    borderRadius: AppRadius.small,
    padding: 12,
    marginTop: Spacing.three,
    borderWidth: 1,
    gap: 8,
  },
  policyText: {
    flex: 1,
    fontSize: Typography.size.caption,
    lineHeight: Typography.lineHeight.caption,
  },
});
