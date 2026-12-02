import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import { AppRadius, Colors, Spacing, Typography } from '@/constants/theme';
import { useNotifications } from '@/context/NotificationContext';
import { useTheme } from '@/hooks/use-theme';
import {
  openNotificationSettingsAsync,
  sendTestPushNotification,
} from '@/services/notifications/pushService';

interface NotificationStatusCardProps {
  /** Tampilkan tombol kirim notifikasi uji (khusus halaman Admin). */
  showTestButton?: boolean;
}

const palette = Colors.light;

export const NotificationStatusCard: React.FC<NotificationStatusCardProps> = ({
  showTestButton = false,
}) => {
  const { status, statusMessage, isRegistering, registerNow } = useNotifications();
  const activePalette = useTheme();
  const [isSendingTest, setIsSendingTest] = useState(false);

  const isActive = status === 'granted';
  const isDenied = status === 'denied';

  const statusLabel = isActive
    ? 'Notifikasi: aktif'
    : isRegistering
      ? 'Notifikasi: mendaftar...'
      : isDenied
        ? 'Notifikasi: belum diizinkan'
        : status === 'expo_go'
          ? 'Notifikasi: nonaktif di Expo Go'
          : 'Notifikasi: belum aktif';

  const handlePrimaryAction = () => {
    if (isDenied) {
      openNotificationSettingsAsync().catch(() => {});
      return;
    }
    registerNow({ showFeedback: true }).catch(() => {});
  };

  const handleSendTest = async () => {
    try {
      setIsSendingTest(true);
      const res = await sendTestPushNotification();
      Alert.alert(
        res.success ? 'Uji Notifikasi Terkirim' : 'Gagal Mengirim Uji',
        res.message
      );
    } finally {
      setIsSendingTest(false);
    }
  };

  return (
    <View
      style={[
        styles.card,
        { backgroundColor: activePalette.surface, borderColor: activePalette.border },
      ]}
    >
      <View style={styles.headerRow}>
        <View style={styles.titleWrap}>
          <Ionicons
            name={isActive ? 'notifications' : 'notifications-outline'}
            size={18}
            color={isActive ? activePalette.success : activePalette.primary}
          />
          <Text style={[styles.statusTitle, { color: activePalette.text }]}>
            {statusLabel}
          </Text>
        </View>
        <View
          style={[
            styles.dot,
            { backgroundColor: isActive ? activePalette.success : activePalette.warning },
          ]}
        />
      </View>

      <Text style={[styles.messageText, { color: activePalette.textSecondary }]}>
        {statusMessage}
      </Text>

      <View style={styles.actionsRow}>
        <TouchableOpacity
          activeOpacity={0.8}
          style={[
            styles.secondaryBtn,
            {
              borderColor: activePalette.primary,
              backgroundColor: activePalette.primaryLight,
            },
            isRegistering && styles.btnDisabled,
          ]}
          onPress={handlePrimaryAction}
          disabled={isRegistering}
        >
          {isRegistering ? (
            <ActivityIndicator size="small" color={activePalette.primary} />
          ) : (
            <Ionicons
              name={isDenied ? 'settings-outline' : 'refresh-outline'}
              size={15}
              color={activePalette.primary}
            />
          )}
          <Text style={[styles.secondaryBtnText, { color: activePalette.primary }]}>
            {isDenied ? 'Buka Pengaturan' : 'Daftarkan Ulang'}
          </Text>
        </TouchableOpacity>

        {showTestButton && (
          <TouchableOpacity
            activeOpacity={0.8}
            style={[
              styles.primaryBtn,
              { backgroundColor: activePalette.primary },
              (isSendingTest || !isActive) && styles.btnDisabled,
            ]}
            onPress={handleSendTest}
            disabled={isSendingTest}
          >
            {isSendingTest ? (
              <ActivityIndicator size="small" color={palette.surface} />
            ) : (
              <Ionicons name="paper-plane-outline" size={15} color={palette.surface} />
            )}
            <Text style={styles.primaryBtnText}>Kirim Notifikasi Uji</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: palette.surface,
    borderRadius: AppRadius.medium,
    padding: Spacing.three,
    borderWidth: 1,
    borderColor: palette.border,
    marginBottom: Spacing.three,
    gap: Spacing.two,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  titleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  statusTitle: {
    fontSize: Typography.size.body,
    lineHeight: Typography.lineHeight.body,
    fontWeight: '700',
    color: palette.text,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: AppRadius.full,
  },
  messageText: {
    fontSize: Typography.size.caption,
    lineHeight: Typography.lineHeight.caption,
    color: palette.textSecondary,
  },
  actionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
    marginTop: Spacing.one,
  },
  secondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: AppRadius.small,
    borderWidth: 1,
    borderColor: palette.primary,
    backgroundColor: palette.primaryLight,
  },
  secondaryBtnText: {
    fontSize: Typography.size.caption,
    fontWeight: '700',
    color: palette.primary,
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: AppRadius.small,
    backgroundColor: palette.primary,
  },
  primaryBtnText: {
    fontSize: Typography.size.caption,
    fontWeight: '700',
    color: palette.surface,
  },
  btnDisabled: {
    opacity: 0.65,
  },
});
