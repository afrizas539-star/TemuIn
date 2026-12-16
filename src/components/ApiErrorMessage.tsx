import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import {
  StyleProp,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  ViewStyle,
} from 'react-native';

import { AppRadius, Spacing, Typography } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { formatApiError } from '@/services/api/httpErrors';

export interface ApiErrorMessageProps {
  error: unknown;
  onRetry?: () => void;
  onDismiss?: () => void;
  compact?: boolean;
  containerStyle?: StyleProp<ViewStyle>;
}

export const ApiErrorMessage: React.FC<ApiErrorMessageProps> = ({
  error,
  onRetry,
  onDismiss,
  compact = false,
  containerStyle,
}) => {
  const [showDevDetails, setShowDevDetails] = useState(false);
  const palette = useTheme();

  if (!error) return null;

  const formatted = formatApiError(error);

  const isNetworkOrTimeout =
    formatted.badge === 'Koneksi Gagal' || formatted.badge === 'Request Timeout';

  const isWarningCode =
    formatted.statusCode === 404 ||
    formatted.statusCode === 429 ||
    formatted.statusCode === 408;

  const badgeColor = isNetworkOrTimeout || isWarningCode ? palette.warning : palette.danger;
  const badgeBg = isNetworkOrTimeout || isWarningCode ? palette.warningLight : palette.dangerLight;
  const badgeBorder = badgeColor;

  if (compact) {
    return (
      <View
        style={[
          styles.compactContainer,
          { borderColor: badgeBorder, backgroundColor: badgeBg },
          containerStyle,
        ]}
      >
        <View style={styles.compactRow}>
          <Ionicons
            name={isNetworkOrTimeout ? 'cloud-offline-outline' : 'alert-circle-outline'}
            size={18}
            color={badgeColor}
          />
          <View style={styles.compactTextWrap}>
            <Text style={[styles.compactBadge, { color: badgeColor }]}>
              {formatted.badge}: {formatted.message}
            </Text>
          </View>
          {onRetry && (
            <TouchableOpacity
              onPress={onRetry}
              style={[
                styles.compactRetryBtn,
                { backgroundColor: palette.surface, borderColor: palette.border },
              ]}
              activeOpacity={0.75}
            >
              <Ionicons name="refresh" size={14} color={palette.primary} />
              <Text style={[styles.compactRetryText, { color: palette.primary }]}>Coba Lagi</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.card, { borderColor: badgeBorder, backgroundColor: badgeBg }, containerStyle]}>
      <View style={styles.headerRow}>
        <View style={[styles.badgePill, { backgroundColor: badgeColor }]}>
          <Ionicons
            name={isNetworkOrTimeout ? 'wifi-outline' : 'alert-circle-outline'}
            size={13}
            color={palette.onPrimary}
          />
          <Text style={[styles.badgeText, { color: palette.onPrimary }]}>{formatted.badge}</Text>
        </View>

        {onDismiss && (
          <TouchableOpacity
            onPress={onDismiss}
            style={styles.dismissBtn}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Ionicons name="close" size={18} color={palette.textSecondary} />
          </TouchableOpacity>
        )}
      </View>

      <View style={styles.bodyWrap}>
        <Text style={[styles.titleText, { color: palette.text }]}>{formatted.title}</Text>
        <Text style={[styles.messageText, { color: palette.textSecondary }]}>{formatted.message}</Text>
      </View>

      {Boolean(__DEV__ && formatted.devDetails) && (
        <View style={[styles.devSection, { borderTopColor: palette.borderMuted }]}>
          <TouchableOpacity
            style={styles.devToggle}
            onPress={() => setShowDevDetails((prev) => !prev)}
            activeOpacity={0.7}
          >
            <Ionicons
              name={showDevDetails ? 'chevron-up' : 'chevron-down'}
              size={14}
              color={palette.textSecondary}
            />
            <Text style={[styles.devToggleText, { color: palette.textSecondary }]}>
              Detail Debug (Mode Pengembang)
            </Text>
          </TouchableOpacity>

          {showDevDetails && (
            <View style={[styles.devBox, { backgroundColor: palette.surface }]}>
              <Text style={[styles.devCodeText, { color: palette.textSecondary }]}>
                {formatted.devDetails}
              </Text>
            </View>
          )}
        </View>
      )}

      {Boolean(onRetry) && (
        <View style={styles.actionRow}>
          <TouchableOpacity
            style={[styles.retryBtn, { backgroundColor: palette.primary }]}
            onPress={onRetry}
            activeOpacity={0.8}
          >
            <Ionicons name="reload" size={15} color={palette.onPrimary} />
            <Text style={[styles.retryBtnText, { color: palette.onPrimary }]}>Coba Lagi</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: AppRadius.medium,
    borderWidth: 1,
    padding: Spacing.three,
    marginVertical: Spacing.two,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.two,
  },
  badgePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: AppRadius.small,
  },
  badgeText: {
    fontSize: Typography.size.caption - 1,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  dismissBtn: {
    padding: 2,
  },
  bodyWrap: {
    marginBottom: Spacing.two,
  },
  titleText: {
    fontSize: Typography.size.body,
    fontWeight: '700',
    marginBottom: 3,
  },
  messageText: {
    fontSize: Typography.size.body,
    lineHeight: Typography.lineHeight.body,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-start',
    marginTop: Spacing.one,
  },
  retryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: AppRadius.small,
  },
  retryBtnText: {
    fontSize: Typography.size.caption,
    fontWeight: '700',
  },
  devSection: {
    marginVertical: 6,
    borderTopWidth: 1,
    paddingTop: 6,
  },
  devToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  devToggleText: {
    fontSize: Typography.size.caption - 1,
    fontWeight: '600',
  },
  devBox: {
    borderRadius: AppRadius.small,
    padding: Spacing.two,
    marginTop: 6,
  },
  devCodeText: {
    fontFamily: 'monospace',
    fontSize: Typography.size.caption - 1,
  },
  compactContainer: {
    borderRadius: AppRadius.small,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginVertical: 6,
  },
  compactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  compactTextWrap: {
    flex: 1,
  },
  compactBadge: {
    fontSize: Typography.size.caption,
    fontWeight: '600',
    lineHeight: Typography.lineHeight.caption,
  },
  compactRetryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: AppRadius.small,
    borderWidth: 1,
  },
  compactRetryText: {
    fontSize: Typography.size.caption - 1,
    fontWeight: '700',
  },
});
