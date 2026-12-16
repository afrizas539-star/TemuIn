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

export default function LoginScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const palette = useTheme();
  const { resolvedTheme } = useAppPreferences();
  const {
    login,
    isLoadingAuth,
    isSubmitting: authSubmitting,
  } = useAuth();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [apiError, setApiError] = useState<unknown>(null);
  const [localSubmitting, setLocalSubmitting] = useState(false);

  const isSubmitting = localSubmitting || authSubmitting;

  const handleLogin = async () => {
    setApiError(null);

    const trimmedId = identifier.trim();

    if (!trimmedId) {
      setApiError('Masukkan email kampus terdaftar (@webmail.umm.ac.id atau @umm.ac.id).');
      return;
    }
    if (!password) {
      setApiError('Masukkan kata sandi akun Anda.');
      return;
    }

    try {
      setLocalSubmitting(true);

      const res = await login(trimmedId, password);
      if (res.success) {
        if (res.role === 'admin' || res.role === 'super_admin') {
          router.replace('/admin/dashboard');
        } else {
          router.replace('/home');
        }
      } else {
        setApiError(res.message || 'Email atau kata sandi tidak sesuai. Periksa kembali lalu coba lagi.');
      }
    } catch (err) {
      setApiError(err);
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
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.innerWrap}>
          {/* Header Branding — terpusat */}
          <View style={styles.header}>
            <View
              style={[
                styles.logoBadge,
                { backgroundColor: palette.surface, borderColor: palette.border },
              ]}
            >
              <Image
                source={require('@/assets/images/logo-temuin.png')}
                style={styles.logoImage}
                resizeMode="contain"
              />
            </View>
            <Text style={[styles.brandTitle, { color: palette.text }]}>TemuIn UMM</Text>
            <Text style={[styles.brandSubtitle, { color: palette.textSecondary }]}>
              Portal Lost & Found Universitas Muhammadiyah Malang
            </Text>
          </View>

          {/* Form Card */}
          <View
            style={[
              styles.formCard,
              { backgroundColor: palette.surface, borderColor: palette.border },
            ]}
          >
            <Text style={[styles.formTitle, { color: palette.text }]}>Masuk ke Akun</Text>
            <Text style={[styles.formHint, { color: palette.textSecondary }]}>
              Gunakan email @webmail.umm.ac.id (mahasiswa) atau @umm.ac.id (petugas posko).
            </Text>

            <ApiErrorMessage
              error={apiError}
              onRetry={handleLogin}
              onDismiss={() => setApiError(null)}
            />

            {/* Email Input */}
            <View style={styles.inputGroup}>
              <Text style={[styles.inputLabel, { color: palette.text }]}>Email Kampus</Text>
              <View
                style={[
                  styles.inputWrap,
                  { backgroundColor: palette.surfaceMuted, borderColor: palette.border },
                ]}
              >
                <Ionicons name="mail-outline" size={18} color={palette.textSecondary} />
                <TextInput
                  style={[styles.textInput, { color: palette.text }]}
                  placeholder="nama@webmail.umm.ac.id"
                  placeholderTextColor={palette.textMuted}
                  value={identifier}
                  onChangeText={setIdentifier}
                  autoCapitalize="none"
                  keyboardType="email-address"
                  autoCorrect={false}
                  editable={!isSubmitting}
                />
              </View>
            </View>

            {/* Password Input */}
            <View style={styles.inputGroup}>
              <Text style={[styles.inputLabel, { color: palette.text }]}>Kata Sandi</Text>
              <View
                style={[
                  styles.inputWrap,
                  { backgroundColor: palette.surfaceMuted, borderColor: palette.border },
                ]}
              >
                <Ionicons name="lock-closed-outline" size={18} color={palette.textSecondary} />
                <TextInput
                  style={[styles.textInput, { color: palette.text }]}
                  placeholder="Masukkan kata sandi"
                  placeholderTextColor={palette.textMuted}
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry={!showPassword}
                  autoCorrect={false}
                  editable={!isSubmitting}
                />
                <TouchableOpacity onPress={() => setShowPassword(!showPassword)} hitSlop={10}>
                  <Ionicons
                    name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                    size={18}
                    color={palette.textSecondary}
                  />
                </TouchableOpacity>
              </View>
            </View>

            {/* Submit Button */}
            <TouchableOpacity
              style={[
                styles.submitBtn,
                { backgroundColor: palette.primary },
                isSubmitting && styles.submitBtnDisabled,
              ]}
              onPress={handleLogin}
              disabled={isSubmitting}
              activeOpacity={0.85}
            >
              {isSubmitting ? (
                <ActivityIndicator color={palette.onPrimary} size="small" />
              ) : (
                <>
                  <Text style={[styles.submitBtnText, { color: palette.onPrimary }]}>Masuk</Text>
                  <Ionicons name="arrow-forward" size={18} color={palette.onPrimary} />
                </>
              )}
            </TouchableOpacity>

            {/* Sign Up Link */}
            <View style={styles.registerRow}>
              <Text style={[styles.registerPrompt, { color: palette.textSecondary }]}>
                Belum punya akun mahasiswa?{' '}
              </Text>
              <TouchableOpacity
                onPress={() => router.push('/register' as any)}
                disabled={isSubmitting}
              >
                <Text style={[styles.registerLink, { color: palette.primary }]}>
                  Daftar Akun
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Footer Link untuk Petugas & Catatan Keamanan */}
          <View style={styles.footerBlock}>
            <TouchableOpacity
              onPress={() => router.push('/admin/login' as any)}
              style={styles.adminLoginLink}
              disabled={isSubmitting}
            >
              <Ionicons name="shield-outline" size={15} color={palette.textSecondary} />
              <Text style={[styles.adminLoginText, { color: palette.textSecondary }]}>
                Portal Login Khusus Petugas (@umm.ac.id)
              </Text>
            </TouchableOpacity>

            <View style={styles.securityNotice}>
              <Ionicons name="lock-closed-outline" size={13} color={palette.success} />
              <Text style={[styles.securityNoticeText, { color: palette.textSecondary }]}>
                Sesi login tersimpan terenkripsi di perangkat.
              </Text>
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
  header: {
    width: '100%',
    alignItems: 'center',
    marginBottom: Spacing.four,
  },
  logoBadge: {
    width: 64,
    height: 64,
    borderRadius: AppRadius.medium,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    marginBottom: Spacing.two + 4,
    padding: 6,
  },
  logoImage: {
    width: '100%',
    height: '100%',
  },
  brandTitle: {
    fontSize: Typography.size.hero,
    lineHeight: Typography.lineHeight.hero,
    fontWeight: '700',
    letterSpacing: -0.5,
    textAlign: 'center',
  },
  brandSubtitle: {
    fontSize: Typography.size.body,
    lineHeight: Typography.lineHeight.body,
    marginTop: 4,
    textAlign: 'center',
  },
  formCard: {
    width: '100%',
    borderRadius: AppRadius.medium,
    padding: Spacing.three + 4,
    borderWidth: 1,
    marginBottom: Spacing.three,
  },
  formTitle: {
    fontSize: Typography.size.title,
    lineHeight: Typography.lineHeight.title,
    fontWeight: '700',
    marginBottom: 4,
    textAlign: 'center',
  },
  formHint: {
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
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: AppRadius.small,
    paddingHorizontal: 12,
    height: 48,
    gap: 10,
  },
  textInput: {
    flex: 1,
    fontSize: Typography.size.body,
    paddingVertical: 0,
  },
  submitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: AppRadius.small,
    gap: 8,
    marginTop: Spacing.one,
  },
  submitBtnDisabled: {
    opacity: 0.6,
  },
  submitBtnText: {
    fontSize: Typography.size.subtitle,
    fontWeight: '700',
  },
  registerRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: Spacing.three,
  },
  registerPrompt: {
    fontSize: Typography.size.body,
  },
  registerLink: {
    fontSize: Typography.size.body,
    fontWeight: '700',
  },
  footerBlock: {
    alignItems: 'center',
    gap: Spacing.two,
  },
  adminLoginLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 6,
  },
  adminLoginText: {
    fontSize: Typography.size.caption,
    fontWeight: '600',
  },
  securityNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 4,
  },
  securityNoticeText: {
    fontSize: Typography.size.caption,
  },
});
