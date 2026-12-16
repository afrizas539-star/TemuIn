import * as ImagePicker from 'expo-image-picker';
import { Platform } from 'react-native';

import {
  deletePhotoFromStorage,
  isSupabaseStorageUrl,
  uploadItemPhotoToStorage,
} from '@/services/supabase/storageService';

export type ProfilePhotoPickResult =
  | { status: 'success'; url: string }
  | { status: 'canceled' }
  | { status: 'denied'; message: string }
  | { status: 'error'; message: string };

/**
 * Memilih foto profil dari galeri perangkat dan langsung mengunggahnya ke Supabase Storage
 * pada folder `avatars/<userId>`. Menangani izin galeri, pembatalan pengguna, dan error unggah.
 */
export async function pickAndUploadProfilePhoto(
  userId?: string,
  previousPhotoUrl?: string | null
): Promise<ProfilePhotoPickResult> {
  try {
    if (Platform.OS !== 'web') {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        return {
          status: 'denied',
          message:
            'TemuIn memerlukan izin akses galeri untuk memilih foto profil Anda. Aktifkan izin galeri di pengaturan perangkat.',
        };
      }
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.7,
    });

    if (result.canceled || !result.assets || !result.assets[0]?.uri) {
      return { status: 'canceled' };
    }

    const folder = userId ? `avatars/${userId}` : 'avatars/users';
    const uploadedUrl = await uploadItemPhotoToStorage(result.assets[0].uri, folder);

    if (
      previousPhotoUrl &&
      previousPhotoUrl !== uploadedUrl &&
      isSupabaseStorageUrl(previousPhotoUrl)
    ) {
      deletePhotoFromStorage(previousPhotoUrl).catch(() => {});
    }

    return { status: 'success', url: uploadedUrl };
  } catch (err: any) {
    return {
      status: 'error',
      message: err?.message || 'Gagal mengunggah foto profil ke Supabase Storage.',
    };
  }
}
