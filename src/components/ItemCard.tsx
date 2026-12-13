import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useCallback } from 'react';
import {
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import { SafeImage } from './SafeImage';
import { StatusBadge } from './StatusBadge';

import { AppRadius, Colors, Typography } from '@/constants/theme';
import { isPerfBeforeMode, useRenderCount } from '@/hooks/use-render-count';
import { useTheme } from '@/hooks/use-theme';
import { CampusItem } from '@/types';

interface ItemCardProps {
  item: CampusItem;
  onPress?: () => void;
  isAdmin?: boolean;
}

const ItemCardComponent: React.FC<ItemCardProps> = ({ item, onPress, isAdmin = false }) => {
  useRenderCount(`ItemCard(${item.id})`);
  const router = useRouter();
  const theme = useTheme();

  // Optimasi Task 02: useCallback agar handler klik kartu tidak dibuat ulang setiap render
  const handlePress = useCallback(() => {
    if (onPress) {
      onPress();
    } else {
      router.push(`/item/${item.id}` as any);
    }
  }, [onPress, router, item.id]);

  const isLost = item.type === 'lost';

  return (
    <TouchableOpacity
      activeOpacity={0.75}
      onPress={handlePress}
      style={[
        styles.cardContainer,
        { backgroundColor: theme.surface, borderColor: theme.border },
      ]}
      accessibilityRole="button"
      accessibilityLabel={`Buka detail barang: ${item.title}`}
    >
      <View style={[styles.imageWrapper, { backgroundColor: theme.surfaceMuted }]}>
        <SafeImage
          uri={item.image}
          fallbackType={item.type}
          style={styles.image}
          resizeMode="cover"
        />
        <View
          style={[
            styles.typePill,
            { backgroundColor: isLost ? theme.danger : theme.success },
          ]}
        >
          <Text style={styles.typePillText}>{isLost ? 'BARANG HILANG' : 'BARANG TEMUAN'}</Text>
        </View>
      </View>

      <View style={styles.content}>
        <View style={styles.statusRow}>
          <StatusBadge status={item.status} size="small" />
          <Text style={[styles.categoryLabel, { color: theme.textSecondary }]}>
            {item.category}
          </Text>
        </View>

        <Text style={[styles.title, { color: theme.text }]} numberOfLines={2}>
          {item.title}
        </Text>

        <View style={styles.metaRow}>
          <Ionicons name="location-outline" size={13} color={theme.textSecondary} />
          <Text style={[styles.locationText, { color: theme.textSecondary }]} numberOfLines={1}>
            {item.location}
          </Text>
        </View>

        <View style={[styles.footerRow, { borderTopColor: theme.borderMuted }]}>
          <View style={styles.dateWrap}>
            <Ionicons name="time-outline" size={12} color={theme.textMuted} />
            <Text style={[styles.dateText, { color: theme.textMuted }]}>{item.date}</Text>
          </View>

          <View style={styles.openDetailHint}>
            <Text style={[styles.openDetailText, { color: theme.primary }]}>
              {isAdmin ? 'Kelola' : 'Lihat Detail'}
            </Text>
            <Ionicons name="chevron-forward" size={14} color={theme.primary} />
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );
};

// Optimasi Task 02: React.memo mencegah setiap ItemCard di FlatList re-render saat parent
// (StudentHomeScreen / ExploreScreen) berubah state lokalnya (mis. ketik search atau buka modal).
export const ItemCard = React.memo(ItemCardComponent, (prevProps, nextProps) => {
  if (isPerfBeforeMode()) {
    return false;
  }
  return (
    prevProps.item.id === nextProps.item.id &&
    prevProps.item.status === nextProps.item.status &&
    prevProps.item.title === nextProps.item.title &&
    prevProps.item.image === nextProps.item.image &&
    prevProps.item.location === nextProps.item.location &&
    prevProps.isAdmin === nextProps.isAdmin &&
    prevProps.onPress === nextProps.onPress
  );
});

const styles = StyleSheet.create({
  cardContainer: {
    backgroundColor: Colors.light.surface,
    borderRadius: AppRadius.medium,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: Colors.light.border,
    overflow: 'hidden',
  },
  imageWrapper: {
    width: '100%',
    height: 150,
    backgroundColor: Colors.light.surfaceMuted,
    position: 'relative',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  typePill: {
    position: 'absolute',
    top: 10,
    left: 10,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: AppRadius.small,
  },
  typePillText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  content: {
    padding: 12,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  categoryLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.light.textSecondary,
    backgroundColor: Colors.light.surfaceMuted,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: AppRadius.small,
    borderWidth: 1,
    borderColor: Colors.light.borderMuted,
  },
  title: {
    fontSize: Typography.size.subtitle,
    lineHeight: Typography.lineHeight.subtitle,
    fontWeight: '800',
    color: Colors.light.text,
    letterSpacing: -0.2,
    marginBottom: 6,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginBottom: 4,
  },
  locationText: {
    fontSize: Typography.size.caption,
    color: Colors.light.textSecondary,
    flex: 1,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: Colors.light.borderMuted,
  },
  dateWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  dateText: {
    fontSize: 11,
    color: Colors.light.textMuted,
  },
  openDetailHint: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  openDetailText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.light.primary,
  },
});
