import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { STATUS_COLORS } from '@/constants/initialData';
import { AppRadius, Colors, Typography } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { ItemStatus } from '@/types';

interface StatusBadgeProps {
  status: ItemStatus;
  size?: 'small' | 'medium';
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, size = 'small' }) => {
  const palette = useTheme();
  const theme = STATUS_COLORS[status] || {
    bg: palette.surfaceMuted,
    text: palette.textSecondary,
    border: palette.border,
  };

  const isSmall = size === 'small';

  return (
    <View
      style={[
        styles.badge,
        {
          backgroundColor: theme.bg,
          borderColor: theme.border,
          paddingHorizontal: isSmall ? 8 : 10,
          paddingVertical: isSmall ? 3 : 4,
        },
      ]}
    >
      <View style={[styles.dot, { backgroundColor: theme.text }]} />
      <Text
        style={[
          styles.text,
          {
            color: theme.text,
            fontSize: isSmall ? Typography.size.caption - 1 : Typography.size.caption,
            fontWeight: '600',
          },
        ]}
        numberOfLines={1}
      >
        {status}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: AppRadius.small,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: 5,
  },
  text: {
    letterSpacing: -0.1,
    color: Colors.light.text,
  },
});
