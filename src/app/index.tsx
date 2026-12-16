import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Image,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppRadius, getHeaderTopPadding, Spacing, Typography } from '@/constants/theme';
import { useAppPreferences } from '@/context/AppPreferencesContext';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/hooks/use-theme';

export default function WelcomeSplashScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { isAuthenticated, role, isLoadingAuth } = useAuth();
  const { resolvedTheme } = useAppPreferences();
  const palette = useTheme();

  const [fadeAnim] = useState(() => new Animated.Value(0));

  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 240,
      useNativeDriver: true,
    }).start();
  }, [fadeAnim]);

  useEffect(() => {
    if (isLoadingAuth) {
      return;
    }

    const timer = setTimeout(() => {
      if (!isAuthenticated || !role) {
        router.replace('/login');
      } else if (role === 'admin' || role === 'super_admin') {
        router.replace('/admin/dashboard');
      } else {
        router.replace('/home');
      }
    }, 550);

    return () => {
      clearTimeout(timer);
    };
  }, [isLoadingAuth, isAuthenticated, role, router]);

  const statusText = isLoadingAuth
    ? 'Memeriksa sesi akun...'
    : 'Menyiapkan halaman utama...';

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: palette.background,
          paddingTop: getHeaderTopPadding(insets.top),
          paddingBottom: Math.max(insets.bottom, 24),
        },
      ]}
    >
      <StatusBar style={resolvedTheme === 'dark' ? 'light' : 'dark'} />

      <View style={styles.centerBox}>
        <Animated.View style={[styles.logoContainer, { opacity: fadeAnim }]}>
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

          <Text style={[styles.appTitle, { color: palette.text }]}>TemuIn UMM</Text>
          <Text style={[styles.appSubtitle, { color: palette.textSecondary }]}>
            Layanan Lost & Found Universitas Muhammadiyah Malang
          </Text>
        </Animated.View>

        <View
          style={[
            styles.loadingSection,
            { backgroundColor: palette.surface, borderColor: palette.border },
          ]}
        >
          <ActivityIndicator size="small" color={palette.primary} />
          <Text style={[styles.statusText, { color: palette.textSecondary }]}>{statusText}</Text>
        </View>
      </View>

      <View style={styles.footer}>
        <View style={styles.securityRow}>
          <Ionicons name="shield-checkmark-outline" size={14} color={palette.success} />
          <Text style={[styles.securityText, { color: palette.textSecondary }]}>
            Terhubung dengan autentikasi resmi kampus
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.four,
  },
  centerBox: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    width: '100%',
  },
  logoContainer: {
    alignItems: 'center',
  },
  logoBadge: {
    width: 132,
    height: 132,
    borderRadius: AppRadius.medium,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    marginBottom: Spacing.three,
    padding: 12,
  },
  logoImage: {
    width: '100%',
    height: '100%',
  },
  appTitle: {
    fontSize: Typography.size.hero,
    lineHeight: Typography.lineHeight.hero,
    fontWeight: '700',
    letterSpacing: -0.5,
    textAlign: 'center',
  },
  appSubtitle: {
    fontSize: Typography.size.body,
    lineHeight: Typography.lineHeight.body,
    marginTop: 4,
    textAlign: 'center',
    maxWidth: 300,
  },
  loadingSection: {
    marginTop: Spacing.five,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: AppRadius.small,
    borderWidth: 1,
  },
  statusText: {
    fontSize: Typography.size.caption,
    fontWeight: '600',
  },
  footer: {
    alignItems: 'center',
    width: '100%',
  },
  securityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  securityText: {
    fontSize: Typography.size.caption,
    fontWeight: '500',
  },
});