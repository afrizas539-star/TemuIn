import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  StyleProp,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  ViewStyle,
} from 'react-native';

import { AppRadius, Spacing, Typography } from '@/constants/theme';
import { useNetwork } from '@/context/NetworkContext';
import { useTheme } from '@/hooks/use-theme';

interface ConnectionStatusProps {
  showOfflineNotice?: boolean;
  style?: StyleProp<ViewStyle>;
  compact?: boolean;
}

export const ConnectionStatus: React.FC<ConnectionStatusProps> = ({
  showOfflineNotice = true,
  style,
  compact = false,
}) => {
  const {
    connectionState,
    recheckConnection,
  } = useNetwork();
  const palette = useTheme();

  const [isRefreshing, setIsRefreshing] = useState(false);

  const handleManualCheck = async () => {
    if (isRefreshing) return;
    setIsRefreshing(true);
    await recheckConnection();
    setIsRefreshing(false);
  };

  const getStatusConfig = () => {
    switch (connectionState) {
      case 'online':
        return {
          dotColor: palette.success,
          textColor: palette.success,
          bgColor: palette.successLight,
          borderColor: palette.border,
          label: 'Online',
          description: 'Terhubung ke server TemuIn UMM',
        };
      case 'connecting':
        return {
          dotColor: palette.warning,
          textColor: palette.warning,
          bgColor: palette.warningLight,
          borderColor: palette.border,
          label: 'Menghubungkan...',
          description: 'Memeriksa koneksi ke server...',
        };
      case 'server_unavailable':
        return {
          dotColor: palette.warning,
          textColor: palette.warning,
          bgColor: palette.warningLight,
          borderColor: palette.warning,
          label: 'Server Lokal Mati',
          description: 'Internet aktif, namun server REST lokal belum terjangkau.',
        };
      case 'offline':
      default:
        return {
          dotColor: palette.danger,
          textColor: palette.danger,
          bgColor: palette.dangerLight,
          borderColor: palette.danger,
          label: 'Offline',
          description: 'Periksa Wi-Fi atau data seluler, lalu ketuk untuk coba lagi.',
        };
    }
  };

  const config = getStatusConfig();

  if (compact) {
    return (
      <TouchableOpacity
        onPress={handleManualCheck}
        activeOpacity={0.7}
        accessibilityRole="button"
        accessibilityLabel={`Status koneksi: ${config.label}. Ketuk untuk memeriksa ulang.`}
        style={[
          styles.compactPill,
          {
            backgroundColor: config.bgColor,
            borderColor: config.borderColor,
          },
          style,
        ]}
      >
        {connectionState === 'connecting' || isRefreshing ? (
          <ActivityIndicator size={9} color={config.dotColor} style={styles.dot} />
        ) : (
          <View style={[styles.dot, { backgroundColor: config.dotColor }]} />
        )}
        <Text
          style={[styles.compactStatusText, { color: config.textColor }]}
          numberOfLines={1}
        >
          {config.label}
        </Text>
      </TouchableOpacity>
    );
  }

  const shouldShowBanner =
    showOfflineNotice &&
    (connectionState === 'offline' || connectionState === 'server_unavailable');

  return (
    <View style={[styles.fullWrapper, style]}>
      <TouchableOpacity
        onPress={handleManualCheck}
        activeOpacity={0.7}
        accessibilityRole="button"
        accessibilityLabel={`Status koneksi: ${config.label}. Ketuk untuk memeriksa ulang.`}
        style={[
          styles.pill,
          {
            backgroundColor: config.bgColor,
            borderColor: config.borderColor,
          },
        ]}
      >
        <View style={styles.pillLeft}>
          {connectionState === 'connecting' || isRefreshing ? (
            <ActivityIndicator size={11} color={config.dotColor} style={styles.dot} />
          ) : (
            <View style={[styles.dot, { backgroundColor: config.dotColor }]} />
          )}
          <Text style={[styles.statusText, { color: config.textColor }]}>
            {config.label}
          </Text>
        </View>

        <Ionicons
          name="refresh-outline"
          size={13}
          color={config.textColor}
          style={styles.refreshIcon}
        />
      </TouchableOpacity>

      {shouldShowBanner && (
        <View
          style={[
            styles.noticeCard,
            {
              backgroundColor: config.bgColor,
              borderColor: config.borderColor,
            },
          ]}
        >
          <Ionicons
            name={connectionState === 'offline' ? 'wifi-outline' : 'server-outline'}
            size={18}
            color={config.textColor}
            style={styles.noticeIcon}
          />
          <View style={styles.noticeTextWrap}>
            <Text style={[styles.noticeTitle, { color: config.textColor }]}>
              {connectionState === 'offline'
                ? 'Mode Offline Aktif'
                : 'Server REST Lokal Tidak Aktif'}
            </Text>
            <Text style={[styles.noticeDesc, { color: config.textColor }]}>
              {config.description} Data tersimpan ditampilkan dari cache.
            </Text>
          </View>
          <TouchableOpacity
            onPress={handleManualCheck}
            style={[styles.retryChip, { backgroundColor: config.dotColor }]}
            activeOpacity={0.8}
          >
            <Text style={[styles.retryChipText, { color: palette.onPrimary }]}>Coba</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  compactPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: AppRadius.small,
    borderWidth: 1,
    gap: 5,
    alignSelf: 'flex-start',
    maxWidth: 160,
  },
  compactStatusText: {
    fontSize: 11,
    fontWeight: '700',
  },
  fullWrapper: {
    width: '100%',
    marginVertical: 4,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: AppRadius.small,
    borderWidth: 1,
    alignSelf: 'flex-start',
    gap: 8,
  },
  pillLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  statusText: {
    fontSize: Typography.size.caption - 1,
    fontWeight: '700',
  },
  refreshIcon: {
    opacity: 0.8,
    marginLeft: 2,
  },
  noticeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: AppRadius.medium,
    borderWidth: 1,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    marginTop: Spacing.two,
    gap: 10,
    width: '100%',
  },
  noticeIcon: {
    marginRight: 2,
  },
  noticeTextWrap: {
    flex: 1,
  },
  noticeTitle: {
    fontSize: Typography.size.caption,
    fontWeight: '700',
  },
  noticeDesc: {
    fontSize: Typography.size.caption - 1,
    lineHeight: Typography.lineHeight.caption,
    marginTop: 2,
  },
  retryChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: AppRadius.small,
    alignItems: 'center',
    justifyContent: 'center',
  },
  retryChipText: {
    fontSize: Typography.size.caption - 1,
    fontWeight: '700',
  },
});
