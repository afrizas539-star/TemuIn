import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React from 'react';
import {
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppRadius, getHeaderTopPadding, Spacing, Typography } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

interface AdminHeaderProps {
  title: string;
  subtitle?: string;
  showBack?: boolean;
  onOpenMenu?: () => void;
  rightAction?: React.ReactNode;
}

export const AdminHeader: React.FC<AdminHeaderProps> = ({
  title,
  subtitle,
  showBack = false,
  onOpenMenu,
  rightAction,
}) => {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const palette = useTheme();

  return (
    <View
      style={[
        styles.headerContainer,
        {
          backgroundColor: palette.surface,
          borderBottomColor: palette.border,
          paddingTop: getHeaderTopPadding(insets.top),
        },
      ]}
    >
      <View style={styles.topRow}>
        <View style={styles.leftGroup}>
          {showBack ? (
            <TouchableOpacity
              onPress={() => router.back()}
              style={[
                styles.iconButton,
                { backgroundColor: palette.surfaceMuted, borderColor: palette.border },
              ]}
              activeOpacity={0.7}
              accessibilityLabel="Kembali"
            >
              <Ionicons name="arrow-back" size={20} color={palette.text} />
            </TouchableOpacity>
          ) : onOpenMenu ? (
            <TouchableOpacity
              onPress={onOpenMenu}
              style={[
                styles.iconButton,
                { backgroundColor: palette.surfaceMuted, borderColor: palette.border },
              ]}
              activeOpacity={0.7}
              accessibilityRole="button"
              accessibilityLabel="Buka menu navigasi admin"
            >
              <Ionicons name="menu-outline" size={21} color={palette.text} />
            </TouchableOpacity>
          ) : null}

          <View style={styles.titleWrap}>
            <Text style={[styles.titleText, { color: palette.text }]} numberOfLines={1}>
              {title}
            </Text>
            {subtitle ? (
              <Text
                style={[styles.subtitleText, { color: palette.textSecondary }]}
                numberOfLines={1}
              >
                {subtitle}
              </Text>
            ) : null}
          </View>
        </View>

        {rightAction ? <View style={styles.rightWrap}>{rightAction}</View> : null}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  headerContainer: {
    paddingHorizontal: Spacing.three,
    paddingBottom: 12,
    borderBottomWidth: 1,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
  },
  leftGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  iconButton: {
    width: 38,
    height: 38,
    borderRadius: AppRadius.small,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleWrap: {
    flex: 1,
  },
  titleText: {
    fontSize: Typography.size.title,
    lineHeight: Typography.lineHeight.title,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  subtitleText: {
    fontSize: Typography.size.caption,
    lineHeight: Typography.lineHeight.caption,
    marginTop: 1,
  },
  rightWrap: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});
