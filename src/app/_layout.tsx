import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import * as SystemUI from "expo-system-ui";
import { useEffect, useMemo } from "react";
import { ActivityIndicator, Platform, Text, View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { Colors, Typography } from "@/constants/theme";
import {
  AppPreferencesProvider,
  useAppPreferences,
} from "@/context/AppPreferencesContext";
import { AuthProvider, useAuth } from "@/context/AuthContext";
import { CampusDataProvider } from "@/context/CampusDataContext";
import { NetworkProvider } from "@/context/NetworkContext";
import { NotificationProvider } from "@/context/NotificationContext";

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
          justifyContent: "center",
          alignItems: "center",
          backgroundColor: palette.background,
          gap: 10,
        }}
      >
        <ActivityIndicator size="large" color={palette.primary} />
        <Text
          style={{
            fontSize: Typography.size.body,
            color: palette.textSecondary,
            fontWeight: "600",
          }}
        >
          {isLoadingPreferences
            ? "Memulihkan preferensi aplikasi..."
            : "Memeriksa sesi akun..."}
        </Text>
      </View>
    );
  }

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        animation: "fade",
        animationDuration: 180,
        contentStyle: { backgroundColor: palette.background },
        navigationBarColor: palette.surface,
        statusBarStyle: resolvedTheme === "dark" ? "light" : "dark",
      }}
    >
      {/* Entry Route */}
      <Stack.Screen name="index" />

      {/* Rute Tamu / Belum Login */}
      <Stack.Protected guard={!isAuthenticated}>
        <Stack.Screen name="login" options={{ animation: "fade" }} />
        <Stack.Screen name="register" options={{ animation: "fade" }} />
        <Stack.Screen name="admin/login" options={{ animation: "fade" }} />
      </Stack.Protected>

      {/* Rute Khusus Mahasiswa */}
      <Stack.Protected guard={isStudent}>
        <Stack.Screen name="home" />
        <Stack.Screen name="explore" />
        <Stack.Screen name="claims" />
        <Stack.Screen name="profile" />
        <Stack.Screen name="demo" />
        <Stack.Screen name="report-lost" options={{ animation: "fade" }} />
      </Stack.Protected>

      {/* Rute Bersama Pengguna Login (Mahasiswa & Admin) */}
      <Stack.Protected guard={isAuthenticated}>
        <Stack.Screen name="item/[id]" />
        <Stack.Screen name="claim/[id]" options={{ animation: "fade" }} />
        <Stack.Screen name="camera" options={{ animation: "fade" }} />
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
  const palette = Colors[resolvedTheme];

  useEffect(() => {
    SystemUI.setBackgroundColorAsync(palette.background).catch(() => {});
    if (Platform.OS === "web" && typeof document !== "undefined") {
      document.documentElement.style.backgroundColor = palette.background;
      if (document.body) {
        document.body.style.backgroundColor = palette.background;
      }
    }
  }, [palette.background]);

  const navigationTheme = useMemo(() => {
    const base = resolvedTheme === "dark" ? DarkTheme : DefaultTheme;
    return {
      ...base,
      dark: resolvedTheme === "dark",
      colors: {
        ...base.colors,
        primary: palette.primary,
        background: palette.background,
        card: palette.surface,
        text: palette.text,
        border: palette.border,
        notification: palette.danger,
      },
    };
  }, [resolvedTheme, palette]);

  return (
    <View style={{ flex: 1, backgroundColor: palette.background }}>
      <StatusBar style={resolvedTheme === "dark" ? "light" : "dark"} />
      <ThemeProvider value={navigationTheme}>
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
    </View>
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
