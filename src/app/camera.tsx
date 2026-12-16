import { Ionicons } from '@expo/vector-icons';
import { CameraType, CameraView, FlashMode, useCameraPermissions } from 'expo-camera';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useRef, useState } from 'react';
import {
  Image,
  Linking,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  Vibration,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppRadius, getHeaderTopPadding, Spacing, Typography } from '@/constants/theme';
import { useAppPreferences } from '@/context/AppPreferencesContext';
import { useTheme } from '@/hooks/use-theme';

export default function CameraScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const palette = useTheme();
  const { resolvedTheme } = useAppPreferences();
  const cameraRef = useRef<CameraView>(null);
  const params = useLocalSearchParams<{
    returnTo?: string;
    photoUri?: string;
    title?: string;
    category?: string;
    location?: string;
    faculty?: string;
    date?: string;
    description?: string;
    additionalInfo?: string;
  }>();

  const [facing, setFacing] = useState<CameraType>('back');
  const [flash, setFlash] = useState<FlashMode>('off');
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [guideText, setGuideText] = useState<string>('Posisikan barang di dalam bingkai');

  const [permission, requestPermission] = useCameraPermissions();

  useEffect(() => {
    console.log('Camera:', { facing, flash });
  }, [facing, flash]);

  const handleToggleFacing = () => {
    setFacing((current) => (current === 'back' ? 'front' : 'back'));
  };

  const handleToggleFlash = () => {
    setFlash((current) => (current === 'off' ? 'on' : 'off'));
  };

  const handleTakePicture = async () => {
    if (!cameraRef.current) return;

    try {
      setGuideText('Memproses foto...');
      const photo = await cameraRef.current.takePictureAsync({
        quality: 0.7,
      });

      if (photo && photo.uri) {
        setPhotoUri(photo.uri);
        Vibration.vibrate(100);
        setGuideText('Foto siap digunakan');
        console.log('Foto berhasil diambil:', {
          uri: photo.uri,
          width: photo.width,
          height: photo.height,
        });
      }
    } catch (error) {
      console.error('Gagal mengambil foto:', error);
      setGuideText('Gagal mengambil foto, coba ulangi');
    }
  };

  const handleRetake = () => {
    setPhotoUri(null);
    setGuideText('Posisikan barang di dalam bingkai');
  };

  const handleUsePhoto = () => {
    if (!photoUri) return;

    const targetRoute = (params.returnTo as any) || '/report-lost';
    router.navigate({
      pathname: targetRoute,
      params: {
        ...params,
        photoUri,
      },
    } as any);
  };

  if (!permission) {
    return (
      <View
        style={[
          styles.centeredContainer,
          { backgroundColor: palette.background, paddingTop: getHeaderTopPadding(insets.top) },
        ]}
      >
        <StatusBar style={resolvedTheme === 'dark' ? 'light' : 'dark'} />
        <Ionicons name="camera-outline" size={40} color={palette.textMuted} />
        <Text style={[styles.loadingText, { color: palette.textSecondary }]}>
          Memeriksa izin kamera...
        </Text>
      </View>
    );
  }

  if (!permission.granted) {
    return (
      <View
        style={[
          styles.centeredContainer,
          { backgroundColor: palette.background, paddingTop: getHeaderTopPadding(insets.top) },
        ]}
      >
        <StatusBar style={resolvedTheme === 'dark' ? 'light' : 'dark'} />
        <View
          style={[
            styles.permissionCard,
            { backgroundColor: palette.surface, borderColor: palette.border },
          ]}
        >
          <Ionicons name="camera-outline" size={32} color={palette.primary} style={{ marginBottom: 12 }} />
          <Text style={[styles.permissionMessage, { color: palette.text }]}>
            Temuin butuh kamera untuk memotret barang.
          </Text>

          <TouchableOpacity
            style={[styles.primaryBtn, { backgroundColor: palette.primary }]}
            onPress={requestPermission}
            activeOpacity={0.85}
          >
            <Text style={[styles.primaryBtnText, { color: palette.onPrimary }]}>
              Izinkan Kamera
            </Text>
          </TouchableOpacity>

          <View style={styles.permissionLinks}>
            <TouchableOpacity onPress={() => Linking.openSettings()} activeOpacity={0.7}>
              <Text style={[styles.linkText, { color: palette.primary }]}>Buka Pengaturan</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => router.back()} activeOpacity={0.7}>
              <Text style={[styles.linkText, { color: palette.textSecondary }]}>Kembali</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: palette.cameraBackdrop }]}>
      <StatusBar style="light" />

      {/* Area Kamera Preview Fullscreen */}
      <View style={styles.cameraViewport}>
        {photoUri ? (
          <Image
            source={{ uri: photoUri }}
            style={styles.photoPreview}
            resizeMode="cover"
          />
        ) : (
          <CameraView
            ref={cameraRef}
            style={styles.camera}
            facing={facing}
            flash={flash}
          />
        )}

        {/* Kontrol Atas Minimal (ikon polos) */}
        <View
          style={[
            styles.topBar,
            { paddingTop: getHeaderTopPadding(insets.top) },
          ]}
        >
          <TouchableOpacity
            onPress={() => router.back()}
            hitSlop={12}
            activeOpacity={0.7}
            accessibilityLabel="Kembali"
          >
            <Ionicons name="arrow-back" size={24} color={palette.onPrimary} />
          </TouchableOpacity>
        </View>

        {/* Bingkai Pemandu Tipis (Sudut Saja) */}
        {!photoUri && (
          <View pointerEvents="none" style={styles.guideFrameWrap}>
            <View style={styles.guideFrame}>
              <View style={[styles.corner, styles.cornerTL, { borderColor: palette.onPrimary }]} />
              <View style={[styles.corner, styles.cornerTR, { borderColor: palette.onPrimary }]} />
              <View style={[styles.corner, styles.cornerBL, { borderColor: palette.onPrimary }]} />
              <View style={[styles.corner, styles.cornerBR, { borderColor: palette.onPrimary }]} />
            </View>
            <Text style={[styles.guideText, { color: palette.onPrimary }]}>{guideText}</Text>
          </View>
        )}

        {Platform.OS === 'web' && !photoUri && (
          <View style={[styles.webNoticeBar, { backgroundColor: palette.warningLight }]}>
            <Text style={[styles.webNoticeText, { color: palette.warning }]}>
              Kamera berjalan optimal di perangkat mobile fisik.
            </Text>
          </View>
        )}
      </View>

      {/* Kontrol Minimal di Tepi Bawah */}
      <View
        style={[
          styles.bottomControls,
          {
            backgroundColor: palette.cameraOverlay,
            paddingBottom: Math.max(insets.bottom + 18, 26),
          },
        ]}
      >
        {photoUri ? (
          <View style={styles.confirmActionRow}>
            <TouchableOpacity
              style={[styles.retakeBtn, { borderColor: palette.onPrimary }]}
              onPress={handleRetake}
              activeOpacity={0.8}
            >
              <Text style={[styles.retakeBtnText, { color: palette.onPrimary }]}>Ulangi</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.usePhotoBtn, { backgroundColor: palette.primary }]}
              onPress={handleUsePhoto}
              activeOpacity={0.85}
            >
              <Text style={[styles.usePhotoBtnText, { color: palette.onPrimary }]}>
                Gunakan Foto
              </Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.shutterRow}>
            {/* Ikon Polos Flash */}
            <TouchableOpacity
              onPress={handleToggleFlash}
              hitSlop={12}
              activeOpacity={0.75}
              accessibilityLabel="Ubah mode flash"
            >
              <Ionicons
                name={flash === 'on' ? 'flash' : 'flash-off-outline'}
                size={26}
                color={flash === 'on' ? palette.warning : palette.onPrimary}
              />
            </TouchableOpacity>

            {/* Tombol Rana: Lingkaran Putih Solid dengan Cincin Tipis */}
            <TouchableOpacity
              style={[styles.shutterOuterRing, { borderColor: palette.onPrimary }]}
              onPress={handleTakePicture}
              activeOpacity={0.8}
              accessibilityLabel="Ambil foto"
            >
              <View style={[styles.shutterInnerCircle, { backgroundColor: palette.onPrimary }]} />
            </TouchableOpacity>

            {/* Ikon Polos Flip Kamera */}
            <TouchableOpacity
              onPress={handleToggleFacing}
              hitSlop={12}
              activeOpacity={0.75}
              accessibilityLabel="Ganti kamera depan atau belakang"
            >
              <Ionicons name="camera-reverse-outline" size={28} color={palette.onPrimary} />
            </TouchableOpacity>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  centeredContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.four,
  },
  loadingText: {
    marginTop: Spacing.two + 4,
    fontSize: Typography.size.body,
    fontWeight: '500',
  },
  permissionCard: {
    width: '100%',
    maxWidth: 360,
    borderRadius: AppRadius.medium,
    borderWidth: 1,
    padding: Spacing.four,
    alignItems: 'center',
  },
  permissionMessage: {
    fontSize: Typography.size.subtitle,
    fontWeight: '600',
    textAlign: 'center',
    lineHeight: Typography.lineHeight.subtitle,
    marginBottom: Spacing.three,
  },
  primaryBtn: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 13,
    borderRadius: AppRadius.small,
  },
  primaryBtnText: {
    fontWeight: '700',
    fontSize: Typography.size.body,
  },
  permissionLinks: {
    flexDirection: 'row',
    gap: Spacing.four,
    marginTop: Spacing.three,
  },
  linkText: {
    fontSize: Typography.size.caption,
    fontWeight: '600',
  },
  cameraViewport: {
    flex: 1,
    position: 'relative',
  },
  camera: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  photoPreview: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  topBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    paddingHorizontal: Spacing.three,
    zIndex: 10,
  },
  guideFrameWrap: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: Spacing.five,
  },
  guideFrame: {
    width: 240,
    height: 240,
    position: 'relative',
  },
  corner: {
    position: 'absolute',
    width: 24,
    height: 24,
    borderWidth: 2,
  },
  cornerTL: {
    top: 0,
    left: 0,
    borderRightWidth: 0,
    borderBottomWidth: 0,
  },
  cornerTR: {
    top: 0,
    right: 0,
    borderLeftWidth: 0,
    borderBottomWidth: 0,
  },
  cornerBL: {
    bottom: 0,
    left: 0,
    borderRightWidth: 0,
    borderTopWidth: 0,
  },
  cornerBR: {
    bottom: 0,
    right: 0,
    borderLeftWidth: 0,
    borderTopWidth: 0,
  },
  guideText: {
    marginTop: Spacing.three,
    fontSize: Typography.size.caption,
    fontWeight: '600',
    textAlign: 'center',
  },
  webNoticeBar: {
    position: 'absolute',
    bottom: 12,
    left: 16,
    right: 16,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: AppRadius.small,
  },
  webNoticeText: {
    fontSize: Typography.size.caption,
    textAlign: 'center',
    fontWeight: '600',
  },
  bottomControls: {
    paddingTop: Spacing.three,
    paddingHorizontal: Spacing.four,
  },
  shutterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
  },
  shutterOuterRing: {
    width: 72,
    height: 72,
    borderRadius: 36,
    borderWidth: 2,
    justifyContent: 'center',
    alignItems: 'center',
  },
  shutterInnerCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
  },
  confirmActionRow: {
    flexDirection: 'row',
    gap: Spacing.two + 4,
  },
  retakeBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: AppRadius.small,
    borderWidth: 1,
  },
  retakeBtnText: {
    fontSize: Typography.size.body,
    fontWeight: '600',
  },
  usePhotoBtn: {
    flex: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: AppRadius.small,
  },
  usePhotoBtnText: {
    fontSize: Typography.size.body,
    fontWeight: '700',
  },
});
