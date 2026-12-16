import React from 'react';
import { Image, StyleSheet, View } from 'react-native';

import { AppRadius, getDashboardLogoMetrics } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

interface DashboardLogoProps {
  /** Lebar layar aktif untuk menentukan ukuran logo responsif */
  screenWidth: number;
  /** Batas lebar kontainer (mis. sidebar tablet) bila lebih sempit dari layar */
  maxContainerWidth?: number;
}

/**
 * Logo resmi TemuIn berasio 1:1 (persegi) untuk header Dashboard Mahasiswa dan Admin/Petugas.
 * Mempertahankan rasio asli gambar tanpa peregangan maupun pemotongan (resizeMode="contain").
 */
export const DashboardLogo: React.FC<DashboardLogoProps> = ({
  screenWidth,
  maxContainerWidth,
}) => {
  const palette = useTheme();
  const { size } = getDashboardLogoMetrics(screenWidth, maxContainerWidth);

  return (
    <View
      style={[
        styles.container,
        {
          width: size,
          height: size,
          backgroundColor: palette.logoSurface,
          borderColor: palette.border,
        },
      ]}
    >
      <Image
        source={require('@/assets/images/logo-temuin.png')}
        style={styles.image}
        resizeMode="contain"
        accessibilityLabel="Logo TemuIn"
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    aspectRatio: 1,
    borderRadius: AppRadius.small,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  image: {
    width: '100%',
    height: '100%',
  },
});
