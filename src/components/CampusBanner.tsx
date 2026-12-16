import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import {
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import { AppRadius, Spacing, Typography } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

interface CampusBannerProps {
  onPressInfo?: () => void;
}

export const CampusBanner: React.FC<CampusBannerProps> = ({ onPressInfo }) => {
  const palette = useTheme();

  return (
    <View
      style={[
        styles.bannerContainer,
        { backgroundColor: palette.surface, borderColor: palette.border },
      ]}
    >
      <View style={styles.badgeRow}>
        <Text style={[styles.liveText, { color: palette.primary }]}>
          POSKO KEAMANAN KAMPUS UMM
        </Text>
        <Text style={[styles.phoneHint, { color: palette.textSecondary }]}>Ext. 101</Text>
      </View>

      <Text style={[styles.title, { color: palette.text }]}>
        Barang Tertinggal atau Menemukan Barang?
      </Text>
      <Text style={[styles.subtitle, { color: palette.textSecondary }]}>
        Pelaporan dan serah terima fisik barang dikoordinasikan melalui aplikasi TemuIn dan Pos Satpam resmi.
      </Text>

      <TouchableOpacity
        activeOpacity={0.8}
        style={[
          styles.actionBtn,
          { backgroundColor: palette.primaryLight, borderColor: palette.border },
        ]}
        onPress={onPressInfo}
      >
        <Ionicons name="information-circle-outline" size={16} color={palette.primary} />
        <Text style={[styles.actionBtnText, { color: palette.primary }]}>
          Panduan Pos Satpam
        </Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  bannerContainer: {
    borderRadius: AppRadius.medium,
    marginHorizontal: Spacing.three,
    marginBottom: Spacing.three,
    padding: Spacing.three,
    borderWidth: 1,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  liveText: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  phoneHint: {
    fontSize: Typography.size.caption - 1,
    fontWeight: '600',
  },
  title: {
    fontSize: Typography.size.subtitle,
    fontWeight: '700',
    letterSpacing: -0.2,
    marginBottom: 4,
    lineHeight: Typography.lineHeight.subtitle,
  },
  subtitle: {
    fontSize: Typography.size.caption,
    lineHeight: Typography.lineHeight.caption,
    marginBottom: Spacing.two + 4,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: AppRadius.small,
    borderWidth: 1,
    alignSelf: 'flex-start',
    gap: 6,
  },
  actionBtnText: {
    fontSize: Typography.size.caption,
    fontWeight: '700',
  },
});
