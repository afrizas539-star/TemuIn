import { Ionicons } from '@expo/vector-icons';
import { Image as ExpoImage, ImageContentFit } from 'expo-image';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  ImageResizeMode,
  ImageStyle,
  StyleProp,
  StyleSheet,
  View,
} from 'react-native';

import { AppRadius } from '@/constants/theme';
import { usePerfBeforeMode } from '@/hooks/use-render-count';
import { useTheme } from '@/hooks/use-theme';

export const DEFAULT_LOST_IMAGE_PLACEHOLDER =
  'https://images.unsplash.com/photo-1594980596870-8aa52a78d8cd?q=80&w=600&auto=format&fit=crop';
export const DEFAULT_FOUND_IMAGE_PLACEHOLDER =
  'https://images.unsplash.com/photo-1583863788434-e58a36330cf0?q=80&w=600&auto=format&fit=crop';

interface SafeImageProps {
  uri?: string | null;
  fallbackType?: 'lost' | 'found' | 'general';
  style?: StyleProp<ImageStyle>;
  resizeMode?: ImageResizeMode;
  accessibilityLabel?: string;
}

/**
 * Komponen SafeImage:
 * - Menangani URI lokal (file://) dari HP lain dengan fallback otomatis ke placeholder resmi
 * - Menampilkan loading spinner (ActivityIndicator) saat gambar sedang diunduh
 * - Menangani error jaringan atau gambar korup (onError) dengan fallback aman
 * - Menjamin tidak ada tampilan kotak putih kosong / broken image
 */
export const SafeImage: React.FC<SafeImageProps> = ({
  uri,
  fallbackType = 'lost',
  style,
  resizeMode = 'cover',
  accessibilityLabel,
}) => {
  const palette = useTheme();
  const beforeMode = usePerfBeforeMode();
  const defaultPlaceholder =
    fallbackType === 'found'
      ? DEFAULT_FOUND_IMAGE_PLACEHOLDER
      : DEFAULT_LOST_IMAGE_PLACEHOLDER;

  const isLocalFileUri =
    typeof uri === 'string' && (uri.startsWith('file://') || uri.startsWith('content://'));
  const resolvedSourceUri = uri && !isLocalFileUri ? uri : defaultPlaceholder;

  const [failedUri, setFailedUri] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);

  const hasError = failedUri === resolvedSourceUri;
  const currentUri = hasError ? defaultPlaceholder : resolvedSourceUri;

  const handleError = () => {
    setFailedUri(resolvedSourceUri);
    setIsLoading(false);
  };

  const contentFit: ImageContentFit =
    resizeMode === 'contain' || resizeMode === 'cover'
      ? resizeMode
      : resizeMode === 'stretch'
        ? 'fill'
        : 'cover';

  return (
    <View style={[styles.container, { backgroundColor: palette.surfaceMuted }, style]}>
      {/* Optimasi Task 02: Menggunakan expo-image dengan cache memory-disk agar foto katalog tidak di-decode ulang saat scroll */}
      <ExpoImage
        source={{ uri: currentUri }}
        style={[StyleSheet.absoluteFill, style]}
        contentFit={contentFit}
        cachePolicy={beforeMode ? 'none' : 'memory-disk'}
        transition={beforeMode ? 0 : 150}
        onLoadStart={() => setIsLoading(true)}
        onLoadEnd={() => setIsLoading(false)}
        onError={handleError}
        accessibilityLabel={accessibilityLabel}
      />

      {/* Loading Indicator saat gambar sedang diunduh dari internet / Supabase Storage */}
      {isLoading && (
        <View style={[styles.loadingOverlay, { backgroundColor: palette.overlay }]}>
          <ActivityIndicator size="small" color={palette.primary} />
        </View>
      )}

      {/* Indikator visual jika gambar menggunakan placeholder default */}
      {(hasError || isLocalFileUri || !uri) && (
        <View style={[styles.placeholderBadge, { backgroundColor: palette.cameraOverlay }]}>
          <Ionicons
            name={fallbackType === 'found' ? 'gift-outline' : 'search-outline'}
            size={12}
            color={palette.onPrimary}
          />
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    overflow: 'hidden',
    position: 'relative',
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFill,
    justifyContent: 'center',
    alignItems: 'center',
  },
  placeholderBadge: {
    position: 'absolute',
    bottom: 6,
    right: 6,
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: AppRadius.small,
  },
});
