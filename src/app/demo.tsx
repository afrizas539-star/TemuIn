import { Ionicons } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ApiErrorMessage } from '@/components/ApiErrorMessage';
import { AppRadius, getHeaderTopPadding, Spacing, Typography } from '@/constants/theme';
import { useAppPreferences } from '@/context/AppPreferencesContext';
import { useTheme } from '@/hooks/use-theme';

interface PickedDocument {
  name: string;
  size?: number;
  mimeType?: string;
  uri: string;
}

export default function DocumentPickerDemoScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const palette = useTheme();
  const { resolvedTheme } = useAppPreferences();

  const [pickedDoc, setPickedDoc] = useState<PickedDocument | null>(null);
  const [pickError, setPickError] = useState<unknown>(null);

  const handlePickDocument = async () => {
    setPickError(null);
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['application/pdf', 'image/*'],
        copyToCacheDirectory: true,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const asset = result.assets[0];
        setPickedDoc({
          name: asset.name,
          size: asset.size,
          mimeType: asset.mimeType,
          uri: asset.uri,
        });
      }
    } catch (err) {
      setPickError(err);
    }
  };

  const formatSize = (bytes?: number) => {
    if (!bytes || bytes <= 0) return 'Ukuran tidak diketahui';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  return (
    <View style={[styles.container, { backgroundColor: palette.background }]}>
      <StatusBar style={resolvedTheme === 'dark' ? 'light' : 'dark'} />

      <View
        style={[
          styles.header,
          {
            backgroundColor: palette.surface,
            borderBottomColor: palette.border,
            paddingTop: getHeaderTopPadding(insets.top),
          },
        ]}
      >
        <TouchableOpacity
          onPress={() => router.back()}
          style={[
            styles.backBtn,
            { backgroundColor: palette.surfaceMuted, borderColor: palette.border },
          ]}
          activeOpacity={0.7}
        >
          <Ionicons name="arrow-back" size={20} color={palette.text} />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={[styles.headerTitle, { color: palette.text }]}>
            Uji Document Picker
          </Text>
          <Text style={[styles.headerSubtitle, { color: palette.textSecondary }]}>
            Pemilihan dokumen pendukung (PDF atau gambar)
          </Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <ApiErrorMessage error={pickError} onDismiss={() => setPickError(null)} />

        <View
          style={[
            styles.card,
            { backgroundColor: palette.surface, borderColor: palette.border },
          ]}
        >
          <Text style={[styles.cardTitle, { color: palette.text }]}>
            Pilih Dokumen Lampiran
          </Text>
          <Text style={[styles.cardDesc, { color: palette.textSecondary }]}>
            Gunakan fitur ini untuk menguji pemilihan berkas PDF atau foto bukti kepemilikan dari penyimpanan perangkat.
          </Text>

          <TouchableOpacity
            style={[styles.primaryBtn, { backgroundColor: palette.primary }]}
            onPress={handlePickDocument}
            activeOpacity={0.8}
          >
            <Ionicons name="document-attach-outline" size={18} color={palette.onPrimary} />
            <Text style={[styles.primaryBtnText, { color: palette.onPrimary }]}>
              Pilih Dokumen
            </Text>
          </TouchableOpacity>
        </View>

        {pickedDoc ? (
          <View
            style={[
              styles.card,
              { backgroundColor: palette.surface, borderColor: palette.border },
            ]}
          >
            <Text style={[styles.cardTitle, { color: palette.text }]}>
              Berkas Terpilih
            </Text>
            <View style={styles.metaRow}>
              <Text style={[styles.metaLabel, { color: palette.textSecondary }]}>Nama</Text>
              <Text style={[styles.metaValue, { color: palette.text }]}>{pickedDoc.name}</Text>
            </View>
            <View style={styles.metaRow}>
              <Text style={[styles.metaLabel, { color: palette.textSecondary }]}>Tipe</Text>
              <Text style={[styles.metaValue, { color: palette.text }]}>
                {pickedDoc.mimeType || 'Tidak diketahui'}
              </Text>
            </View>
            <View style={styles.metaRow}>
              <Text style={[styles.metaLabel, { color: palette.textSecondary }]}>Ukuran</Text>
              <Text style={[styles.metaValue, { color: palette.text }]}>
                {formatSize(pickedDoc.size)}
              </Text>
            </View>

            <TouchableOpacity
              style={[
                styles.clearBtn,
                { backgroundColor: palette.dangerLight, borderColor: palette.border },
              ]}
              onPress={() => setPickedDoc(null)}
              activeOpacity={0.75}
            >
              <Text style={[styles.clearBtnText, { color: palette.danger }]}>Hapus Pilihan</Text>
            </TouchableOpacity>
          </View>
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: Spacing.three,
    paddingBottom: 12,
    borderBottomWidth: 1,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: AppRadius.small,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: Typography.size.title,
    lineHeight: Typography.lineHeight.title,
    fontWeight: '700',
  },
  headerSubtitle: {
    fontSize: Typography.size.caption,
    lineHeight: Typography.lineHeight.caption,
  },
  content: {
    padding: Spacing.three,
    gap: Spacing.three,
  },
  card: {
    borderRadius: AppRadius.medium,
    borderWidth: 1,
    padding: Spacing.three,
    gap: Spacing.two,
  },
  cardTitle: {
    fontSize: Typography.size.subtitle,
    fontWeight: '700',
  },
  cardDesc: {
    fontSize: Typography.size.body,
    lineHeight: Typography.lineHeight.body,
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: AppRadius.small,
    marginTop: 4,
  },
  primaryBtnText: {
    fontSize: Typography.size.body,
    fontWeight: '700',
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
    paddingVertical: 4,
  },
  metaLabel: {
    fontSize: Typography.size.caption,
    fontWeight: '600',
  },
  metaValue: {
    flex: 1,
    textAlign: 'right',
    fontSize: Typography.size.caption,
    fontWeight: '600',
  },
  clearBtn: {
    alignItems: 'center',
    paddingVertical: 10,
    borderRadius: AppRadius.small,
    borderWidth: 1,
    marginTop: 4,
  },
  clearBtnText: {
    fontSize: Typography.size.caption,
    fontWeight: '700',
  },
});
