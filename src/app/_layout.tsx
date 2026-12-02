import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import React, { useEffect } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { Colors, Typography } from '@/constants/theme';
import { AppPreferencesProvider, useAppPreferences } from '@/context/AppPreferencesContext';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import { CampusDataProvider } from '@/context/CampusDataContext';
import { NetworkProvider } from '@/context/NetworkContext';
import { NotificationProvider } from '@/context/NotificationContext';

SplashScreen.preventAutoHideAsync().catch(() => {});

function RootNavigator() {
  const { isAuthenticated, isStudent, isAdmin, isLoadingAuth } = useAuth();
  const { isLoadingPreferences, resolvedTheme } = useAppPreferences();
  const palette = Colors[resolvedTheme];

  const isBootstrapping = isLoadingAuth || isLoadingPreferences;

  useEffect(() => {
    if (!isBootstrapping) {
      SplashScreen.hideAsync().catch(() => {});
    }
  }, [isBootstrapping]);

  if (isBootstrapping) {
    return (
      <View
        style={{
          flex: 1,
          justifyContent: 'center',
          alignItems: 'center',
          backgroundColor: palette.background,
          gap: 10,
        }}
      >
        <ActivityIndicator size="large" color={palette.primary} />
        <Text
          style={{
            fontSize: Typography.size.body,
            color: palette.textSecondary,
            fontWeight: '600',
          }}
        >
          {isLoadingPreferences ? 'Memulihkan preferensi aplikasi...' : 'Memeriksa sesi akun...'}
        </Text>
      </View>
    );
  }

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        animation: 'fade',
        contentStyle: { backgroundColor: palette.background },
      }}
    >
      {/* Entry Route */}
      <Stack.Screen name="index" />

      {/* Rute Tamu / Belum Login */}
      <Stack.Protected guard={!isAuthenticated}>
        <Stack.Screen name="login" options={{ animation: 'fade' }} />
        <Stack.Screen name="register" options={{ animation: 'slide_from_right' }} />
        <Stack.Screen
          name="admin/login"
          options={{
            animation: 'slide_from_bottom',
          }}
        />
      </Stack.Protected>

      {/* Rute Khusus Mahasiswa */}
      <Stack.Protected guard={isStudent}>
        <Stack.Screen name="home" />
        <Stack.Screen name="explore" />
        <Stack.Screen name="claims" />
        <Stack.Screen name="profile" />
        <Stack.Screen
          name="report-lost"
          options={{
            animation: 'slide_from_bottom',
          }}
        />
        <Stack.Screen
          name="camera"
          options={{
            animation: 'slide_from_bottom',
          }}
        />
        <Stack.Screen
          name="claim/[id]"
          options={{
            animation: 'slide_from_bottom',
          }}
        />
      </Stack.Protected>

      {/* Rute Bersama (Mahasiswa & Petugas yang Login) */}
      <Stack.Protected guard={isAuthenticated}>
        <Stack.Screen
          name="item/[id]"
          options={{
            animation: 'slide_from_right',
          }}
        />
      </Stack.Protected>

      {/* Rute Khusus Petugas / Admin */}
      <Stack.Protected guard={isAdmin}>
        <Stack.Screen name="admin/dashboard" />
        <Stack.Screen name="admin/reports" />
        <Stack.Screen name="admin/items" />
        <Stack.Screen name="admin/create" />
        <Stack.Screen name="admin/claims" />
        <Stack.Screen name="admin/profile" />
      </Stack.Protected>
    </Stack>
  );
}

function RootProvidersLayout() {
  const { resolvedTheme } = useAppPreferences();

  return (
    <ThemeProvider value={resolvedTheme === 'dark' ? DarkTheme : DefaultTheme}>
      <NetworkProvider>
        <AuthProvider>
          <NotificationProvider>
            <CampusDataProvider>
              <RootNavigator />
            </CampusDataProvider>
          </NotificationProvider>
        </AuthProvider>
      </NetworkProvider>
    </ThemeProvider>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AppPreferencesProvider>
        <RootProvidersLayout />
      </AppPreferencesProvider>
    </SafeAreaProvider>
  );
}
