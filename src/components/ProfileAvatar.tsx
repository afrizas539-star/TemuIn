import { Ionicons } from '@expo/vector-icons';
import { Image as ExpoImage } from 'expo-image';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import { useTheme } from '@/hooks/use-theme';

interface ProfileAvatarProps {
  uri?: string | null;
  name?: string;
  size?: number;
  editable?: boolean;
  isUploading?: boolean;
  onPress?: () => void;
  accessibilityLabel?: string;
}

function getInitials(name?: string): string {
  if (!name || !name.trim()) return '';
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

/**
 * Komponen avatar profil terpadu untuk Mahasiswa dan Admin/Petugas.
 * Menampilkan foto profil dari Supabase Storage, atau avatar default berinisial
 * yang bersih jika foto belum diatur / gagal dimuat.
 */
export const ProfileAvatar: React.FC<ProfileAvatarProps> = ({
  uri,
  name,
  size = 56,
  editable = false,
  isUploading = false,
  onPress,
  accessibilityLabel = 'Foto profil',
}) => {
  const palette = useTheme();
  const [failedUri, setFailedUri] = useState<string | null>(null);

  const normalizedUri = uri?.trim() || '';
  const hasValidPhoto = normalizedUri.length > 0 && failedUri !== normalizedUri;
  const initials = getInitials(name);
  const badgeSize = Math.max(22, Math.round(size * 0.34));

  const avatarContent = (
    <View
      style={[
        styles.wrapper,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: palette.primaryLight,
          borderColor: palette.border,
        },
      ]}
    >
      {hasValidPhoto ? (
        <ExpoImage
          source={{ uri: normalizedUri }}
          style={{
            width: size,
            height: size,
            borderRadius: size / 2,
          }}
          contentFit="cover"
          cachePolicy="memory-disk"
          onError={() => setFailedUri(normalizedUri)}
        />
      ) : initials ? (
        <Text
          style={[
            styles.initialsText,
            {
              color: palette.primary,
              fontSize: Math.max(13, Math.round(size * 0.36)),
            },
          ]}
        >
          {initials}
        </Text>
      ) : (
        <Ionicons
          name="person-outline"
          size={Math.round(size * 0.48)}
          color={palette.primary}
        />
      )}

      {isUploading && (
        <View
          style={[
            styles.uploadingOverlay,
            {
              borderRadius: size / 2,
              backgroundColor: palette.overlay,
            },
          ]}
        >
          <ActivityIndicator size="small" color={palette.onPrimary} />
        </View>
      )}

      {editable && !isUploading && (
        <View
          style={[
            styles.editBadge,
            {
              width: badgeSize,
              height: badgeSize,
              borderRadius: badgeSize / 2,
              backgroundColor: palette.primary,
              borderColor: palette.surface,
            },
          ]}
        >
          <Ionicons
            name="camera"
            size={Math.max(11, Math.round(badgeSize * 0.54))}
            color={palette.onPrimary}
          />
        </View>
      )}
    </View>
  );

  if (onPress) {
    return (
      <TouchableOpacity
        onPress={onPress}
        disabled={isUploading}
        activeOpacity={0.8}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
      >
        {avatarContent}
      </TouchableOpacity>
    );
  }

  return avatarContent;
};

const styles = StyleSheet.create({
  wrapper: {
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  initialsText: {
    fontWeight: '700',
    letterSpacing: 0.4,
  },
  uploadingOverlay: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  editBadge: {
    position: 'absolute',
    right: -2,
    bottom: -2,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
