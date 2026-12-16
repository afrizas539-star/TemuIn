import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import { AppRadius, Spacing, Typography } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { uploadItemPhotoToStorage } from '@/services/supabase/storageService';

interface AdminCameraPickerProps {
  imageUri?: string;
  onImageUploaded: (downloadUrl: string) => void;
  onImageRemoved: () => void;
  title?: string;
  subtitle?: string;
  storageFolder?: string;
}

export const AdminCameraPicker: React.FC<AdminCameraPickerProps> = ({
  imageUri,
  onImageUploaded,
  onImageRemoved,
  title = 'Dokumentasi Foto Barang Temuan',
  subtitle = 'Ambil foto fisik barang langsung dengan kamera HP atau pilih dari galeri',
  storageFolder = 'items',
}) => {
  const palette = useTheme();
  const [isUploading, setIsUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState<string>('');
  const [optimisticPreview, setOptimisticPreview] = useState<string | null>(null);

  const displayedPreview = optimisticPreview ?? (imageUri || '');

  const processAndUpload = async (pickedUri: string) => {
    try {
      setIsUploading(true);
      setUploadStatus('Menyiapkan foto...');
      setOptimisticPreview(pickedUri);

      setUploadStatus('Mengunggah ke Supabase Storage...');
      const downloadUrl = await uploadItemPhotoToStorage(pickedUri, storageFolder);

      setOptimisticPreview(null);
      onImageUploaded(downloadUrl);
      Alert.alert('Sukses', 'Foto barang berhasil diunggah ke Supabase Storage.');
    } catch (error: any) {
      console.error('Error saat upload foto:', error);
      setOptimisticPreview(null);
      Alert.alert(
        'Upload Foto Gagal',
        error?.message || 'Gagal mengunggah foto ke Supabase Storage. Silakan coba lagi.'
      );
    } finally {
      setIsUploading(false);
      setUploadStatus('');
    }
  };

  const handleTakePhoto = async () => {
    try {
      const permission = await ImagePicker.requestCameraPermissionsAsync();
      if (!permission.granted) {
        Alert.alert(
          'Izin Kamera Diperlukan',
          'Aplikasi membutuhkan izin akses kamera untuk mendokumentasikan barang temuan.'
        );
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.6,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        await processAndUpload(result.assets[0].uri);
      }
    } catch (e: any) {
      console.warn('Gagal membuka kamera:', e);
      Alert.alert('Error Kamera', 'Gagal membuka kamera perangkat. Silakan coba lagi.');
    }
  };

  const handlePickFromGallery = async () => {
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        Alert.alert(
          'Izin Galeri Diperlukan',
          'Aplikasi membutuhkan izin galeri untuk memilih foto dokumentasi barang.'
        );
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.6,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        await processAndUpload(result.assets[0].uri);
      }
    } catch (e: any) {
      console.warn('Gagal membuka galeri:', e);
      Alert.alert('Error Galeri', 'Gagal membuka galeri perangkat.');
    }
  };

  const handleRemovePhoto = () => {
    Alert.alert(
      'Hapus Foto',
      'Apakah Anda yakin ingin menghapus foto barang ini?',
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Hapus',
          style: 'destructive',
          onPress: () => {
            setOptimisticPreview(null);
            onImageRemoved();
          },
        },
      ]
    );
  };

  return (
    <View style={styles.container}>
      {displayedPreview ? (
        <View
          style={[
            styles.previewCard,
            { borderColor: palette.border, backgroundColor: palette.surface },
          ]}
        >
          <Image
            source={{ uri: displayedPreview }}
            style={styles.previewImage}
            resizeMode="cover"
          />

          {isUploading && (
            <View style={[styles.uploadingOverlay, { backgroundColor: palette.overlay }]}>
              <ActivityIndicator size="large" color={palette.onPrimary} />
              <Text style={[styles.uploadingText, { color: palette.onPrimary }]}>
                {uploadStatus}
              </Text>
            </View>
          )}

          {displayedPreview.startsWith('http') && !isUploading && (
            <View style={[styles.cloudBadge, { backgroundColor: palette.primary }]}>
              <Ionicons name="cloud-done" size={14} color={palette.onPrimary} />
              <Text style={[styles.cloudBadgeText, { color: palette.onPrimary }]}>
                Tersimpan di Cloud
              </Text>
            </View>
          )}

          <View
            style={[
              styles.actionRow,
              { backgroundColor: palette.surfaceMuted, borderTopColor: palette.borderMuted },
            ]}
          >
            <TouchableOpacity
              style={[
                styles.smallBtn,
                { backgroundColor: palette.primaryLight, borderColor: palette.border },
              ]}
              onPress={handleTakePhoto}
              disabled={isUploading}
              activeOpacity={0.8}
            >
              <Ionicons name="camera-reverse-outline" size={15} color={palette.primary} />
              <Text style={[styles.smallBtnText, { color: palette.primary }]}>Foto Ulang</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.smallBtn,
                { backgroundColor: palette.surface, borderColor: palette.border },
              ]}
              onPress={handlePickFromGallery}
              disabled={isUploading}
              activeOpacity={0.8}
            >
              <Ionicons name="image-outline" size={15} color={palette.textSecondary} />
              <Text style={[styles.smallBtnText, { color: palette.textSecondary }]}>Galeri</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.smallBtn,
                { backgroundColor: palette.dangerLight, borderColor: palette.border },
              ]}
              onPress={handleRemovePhoto}
              disabled={isUploading}
              activeOpacity={0.8}
            >
              <Ionicons name="trash-outline" size={15} color={palette.danger} />
              <Text style={[styles.smallBtnText, { color: palette.danger }]}>Hapus</Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : (
        <View
          style={[
            styles.pickerBox,
            { borderColor: palette.border, backgroundColor: palette.surfaceMuted },
          ]}
        >
          <Ionicons
            name="camera-outline"
            size={28}
            color={palette.primary}
            style={{ marginBottom: 8 }}
          />

          <Text style={[styles.titleText, { color: palette.text }]}>{title}</Text>
          <Text style={[styles.subtitleText, { color: palette.textSecondary }]}>{subtitle}</Text>

          {isUploading ? (
            <View style={styles.loadingInline}>
              <ActivityIndicator size="small" color={palette.primary} />
              <Text style={[styles.loadingInlineText, { color: palette.primary }]}>
                {uploadStatus}
              </Text>
            </View>
          ) : (
            <View style={styles.buttonRow}>
              <TouchableOpacity
                style={[styles.primaryCameraBtn, { backgroundColor: palette.primary }]}
                onPress={handleTakePhoto}
                activeOpacity={0.8}
              >
                <Ionicons name="camera" size={16} color={palette.onPrimary} />
                <Text style={[styles.primaryCameraBtnText, { color: palette.onPrimary }]}>
                  Ambil Foto
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.secondaryGalleryBtn,
                  { backgroundColor: palette.surface, borderColor: palette.border },
                ]}
                onPress={handlePickFromGallery}
                activeOpacity={0.8}
              >
                <Ionicons name="images-outline" size={16} color={palette.text} />
                <Text style={[styles.secondaryGalleryBtnText, { color: palette.text }]}>
                  Galeri
                </Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginVertical: Spacing.two,
  },
  pickerBox: {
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
    marginBottom: Spacing.three - 8,
    paddingHorizontal: Spacing.two,
    lineHeight: Typography.lineHeight.caption,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 10,
  },
  primaryCameraBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: AppRadius.small,
    gap: 6,
  },
  primaryCameraBtnText: {
    fontSize: Typography.size.body,
    fontWeight: '700',
  },
  secondaryGalleryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: AppRadius.small,
    gap: 6,
  },
  secondaryGalleryBtnText: {
    fontSize: Typography.size.body,
    fontWeight: '600',
  },
  previewCard: {
    borderRadius: AppRadius.medium,
    overflow: 'hidden',
    borderWidth: 1,
  },
  previewImage: {
    width: '100%',
    height: 220,
  },
  uploadingOverlay: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  uploadingText: {
    fontSize: Typography.size.caption,
    fontWeight: '600',
  },
  cloudBadge: {
    position: 'absolute',
    top: 10,
    left: 10,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: AppRadius.small,
    gap: 5,
  },
  cloudBadgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  actionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'flex-end',
    padding: 10,
    gap: 8,
    borderTopWidth: 1,
  },
  smallBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: AppRadius.small,
    borderWidth: 1,
    gap: 4,
  },
  smallBtnText: {
    fontSize: Typography.size.caption,
    fontWeight: '600',
  },
  loadingInline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 6,
  },
  loadingInlineText: {
    fontSize: Typography.size.caption,
    fontWeight: '600',
  },
});
