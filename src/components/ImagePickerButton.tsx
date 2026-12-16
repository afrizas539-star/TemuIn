import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import React, { useState } from 'react';
import {
  Alert,
  Image,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import { AppRadius, Spacing, Typography } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

interface ImagePickerButtonProps {
  imageUri?: string;
  onImageSelected: (uri: string) => void;
  onImageRemoved: () => void;
  title?: string;
  subtitle?: string;
  aspect?: [number, number];
  isSensitive?: boolean;
}

export const ImagePickerButton: React.FC<ImagePickerButtonProps> = ({
  imageUri,
  onImageSelected,
  onImageRemoved,
  title = 'Upload Foto',
  subtitle = 'Pilih foto dari galeri HP Anda',
  aspect = [4, 3],
  isSensitive = false,
}) => {
  const palette = useTheme();
  const [loading, setLoading] = useState(false);

  const handlePickImage = async () => {
    try {
      setLoading(true);
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        Alert.alert(
          'Izin Galeri Diperlukan',
          'Aplikasi membutuhkan izin akses galeri untuk mengupload foto.'
        );
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect,
        quality: 0.6,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        onImageSelected(result.assets[0].uri);
      }
    } catch (e) {
      console.warn('Gagal memilih gambar:', e);
      Alert.alert('Error', 'Gagal membuka galeri foto. Silakan coba lagi.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      {imageUri ? (
        <View
          style={[
            styles.previewContainer,
            { borderColor: palette.border, backgroundColor: palette.surface },
          ]}
        >
          <Image source={{ uri: imageUri }} style={styles.previewImage} resizeMode="cover" />

          {isSensitive && (
            <View style={[styles.sensitiveOverlayBadge, { backgroundColor: palette.cameraOverlay }]}>
              <Ionicons name="lock-closed" size={12} color={palette.onPrimary} />
              <Text style={[styles.sensitiveText, { color: palette.onPrimary }]}>
                Dokumen Rahasia (KTM/KTP)
              </Text>
            </View>
          )}

          <View
            style={[
              styles.actionRow,
              {
                backgroundColor: palette.surfaceMuted,
                borderTopColor: palette.borderMuted,
              },
            ]}
          >
            <TouchableOpacity
              activeOpacity={0.8}
              style={[
                styles.smallBtn,
                { backgroundColor: palette.primaryLight, borderColor: palette.border },
              ]}
              onPress={handlePickImage}
              disabled={loading}
            >
              <Ionicons name="refresh" size={14} color={palette.primary} />
              <Text style={[styles.smallBtnText, { color: palette.primary }]}>Ganti Foto</Text>
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.8}
              style={[
                styles.smallBtn,
                { backgroundColor: palette.dangerLight, borderColor: palette.border },
              ]}
              onPress={onImageRemoved}
            >
              <Ionicons name="trash-outline" size={14} color={palette.danger} />
              <Text style={[styles.smallBtnText, { color: palette.danger }]}>Hapus</Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : (
        <TouchableOpacity
          activeOpacity={0.75}
          style={[
            styles.uploadBox,
            {
              borderColor: isSensitive ? palette.warning : palette.border,
              backgroundColor: isSensitive ? palette.warningLight : palette.surfaceMuted,
            },
          ]}
          onPress={handlePickImage}
          disabled={loading}
        >
          <Ionicons
            name={isSensitive ? 'card-outline' : 'images-outline'}
            size={28}
            color={isSensitive ? palette.warning : palette.primary}
            style={{ marginBottom: 8 }}
          />
          <Text style={[styles.titleText, { color: palette.text }]}>{title}</Text>
          <Text style={[styles.subtitleText, { color: palette.textSecondary }]}>{subtitle}</Text>
          <View
            style={[
              styles.ctaPill,
              { backgroundColor: palette.surface, borderColor: palette.border },
            ]}
          >
            <Ionicons name="folder-open-outline" size={14} color={palette.text} />
            <Text style={[styles.ctaPillText, { color: palette.text }]}>Buka Galeri</Text>
          </View>
        </TouchableOpacity>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginVertical: 6,
  },
  uploadBox: {
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderRadius: AppRadius.medium,
    padding: Spacing.three,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleText: {
    fontSize: Typography.size.body,
    fontWeight: '700',
    marginBottom: 4,
    textAlign: 'center',
  },
  subtitleText: {
    fontSize: Typography.size.caption,
    textAlign: 'center',
    marginBottom: Spacing.two + 4,
    paddingHorizontal: Spacing.three,
    lineHeight: Typography.lineHeight.caption,
  },
  ctaPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: AppRadius.small,
    gap: 6,
    borderWidth: 1,
  },
  ctaPillText: {
    fontSize: Typography.size.caption,
    fontWeight: '600',
  },
  previewContainer: {
    borderRadius: AppRadius.medium,
    overflow: 'hidden',
    borderWidth: 1,
  },
  previewImage: {
    width: '100%',
    height: 190,
  },
  sensitiveOverlayBadge: {
    position: 'absolute',
    top: 10,
    left: 10,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: AppRadius.small,
    gap: 6,
  },
  sensitiveText: {
    fontSize: 11,
    fontWeight: '700',
  },
  actionRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    padding: 10,
    gap: 10,
    borderTopWidth: 1,
  },
  smallBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: AppRadius.small,
    borderWidth: 1,
    gap: 4,
  },
  smallBtnText: {
    fontSize: Typography.size.caption,
    fontWeight: '600',
  },
});
