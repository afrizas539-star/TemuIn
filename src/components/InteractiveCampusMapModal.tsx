import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';

import {
  CampusLandmark,
  Coordinate,
  isPointInUMMCampus,
  isValidCoordinate,
  parseCoordinate,
  reverseGeocodeUMM,
  UMM_CAMPUS_ADDRESS,
  UMM_CAMPUS_CENTER,
  UMM_CAMPUS_NAME,
  UMM_CAMPUS_POLYGON,
  UMM_LANDMARKS,
} from '@/constants/campusBoundary';
import { AppRadius, getHeaderTopPadding, Spacing, Typography } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { CampusLocation } from '@/types';

interface InteractiveCampusMapModalProps {
  visible: boolean;
  onClose: () => void;
  onConfirmLocation: (location: CampusLocation) => void;
  initialCoordinate?: Coordinate;
  readOnly?: boolean;
  markerKind?: 'lost' | 'found';
}

export const InteractiveCampusMapModal: React.FC<InteractiveCampusMapModalProps> = ({
  visible,
  onClose,
  onConfirmLocation,
  initialCoordinate,
  readOnly = false,
  markerKind = 'found',
}) => {
  const insets = useSafeAreaInsets();
  const palette = useTheme();
  const webViewRef = useRef<any>(null);
  const iframeRef = useRef<any>(null);
  const MapWebView: any = WebView;

  const validatedInitial = useMemo(
    () => (initialCoordinate ? parseCoordinate(initialCoordinate) : null),
    [initialCoordinate]
  );

  const [sessionSeedCoord, setSessionSeedCoord] = useState<Coordinate>(
    validatedInitial || UMM_CAMPUS_CENTER
  );
  const [selectedPoint, setSelectedPoint] = useState<Coordinate>(
    validatedInitial || UMM_CAMPUS_CENTER
  );
  const [hasExplicitPoint, setHasExplicitPoint] = useState<boolean>(
    Boolean(validatedInitial)
  );
  const [address, setAddress] = useState<string>('');
  const [isValidCampus, setIsValidCampus] = useState<boolean>(true);
  const [isLoadingAddress, setIsLoadingAddress] = useState<boolean>(false);
  const [isGpsLoading, setIsGpsLoading] = useState<boolean>(false);

  const syncMarkerOnMap = useCallback((lat: number, lng: number) => {
    if (!isValidCoordinate({ latitude: lat, longitude: lng })) return;
    if (Platform.OS === 'web') {
      try {
        iframeRef.current?.contentWindow?.postMessage(
          JSON.stringify({ type: 'SET_MARKER', latitude: lat, longitude: lng }),
          '*'
        );
      } catch {
        // ignore web iframe cross-frame timing
      }
    } else {
      const jsCode = `if (window.setMarkerLocation) { window.setMarkerLocation(${lat}, ${lng}); } true;`;
      webViewRef.current?.injectJavaScript(jsCode);
    }
  }, []);

  const updatePoint = useCallback(async (rawPoint: Coordinate, markAsExplicit = true) => {
    const validCoord = parseCoordinate(rawPoint);
    if (!validCoord) {
      return;
    }

    setSelectedPoint(validCoord);
    if (markAsExplicit) {
      setHasExplicitPoint(true);
    }
    const valid = isPointInUMMCampus(validCoord);
    setIsValidCampus(valid);

    setIsLoadingAddress(true);
    try {
      const addr = await reverseGeocodeUMM(validCoord);
      setAddress(addr);
    } catch {
      setAddress(
        `${UMM_CAMPUS_NAME} (${validCoord.latitude.toFixed(6)}, ${validCoord.longitude.toFixed(6)})`
      );
    } finally {
      setIsLoadingAddress(false);
    }
  }, []);

  useEffect(() => {
    if (!visible) return;
    const seed = validatedInitial || UMM_CAMPUS_CENTER;
    const hasInitial = Boolean(validatedInitial);
    const timer = setTimeout(() => {
      setSessionSeedCoord(seed);
      setHasExplicitPoint(hasInitial);
      void updatePoint(seed, hasInitial);
    }, 0);
    return () => clearTimeout(timer);
  }, [visible, validatedInitial, updatePoint]);

  // Dengarkan klik / drag marker dari iframe Leaflet pada platform Web
  useEffect(() => {
    if (Platform.OS !== 'web' || !visible || readOnly) return;
    const onWindowMessage = (event: MessageEvent) => {
      try {
        const parsed =
          typeof event.data === 'string' ? JSON.parse(event.data) : event.data;
        if (parsed && parsed.type === 'MAP_CLICK') {
          const coord = parseCoordinate({
            latitude: parsed.latitude,
            longitude: parsed.longitude,
          });
          if (coord) {
            void updatePoint(coord, true);
          }
        }
      } catch {
        // Abaikan message lain di halaman web
      }
    };
    window.addEventListener('message', onWindowMessage);
    return () => window.removeEventListener('message', onWindowMessage);
  }, [visible, readOnly, updatePoint]);

  const handleUseCurrentLocation = async () => {
    if (readOnly) return;
    try {
      setIsGpsLoading(true);
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(
          'Izin Lokasi Diperlukan',
          'Izinkan akses lokasi (GPS) untuk mendeteksi posisi Anda saat ini di sekitar kampus.'
        );
        return;
      }

      let loc: Location.LocationObject;
      try {
        loc = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.High,
        });
      } catch {
        loc = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        });
      }

      const userCoord = parseCoordinate({
        latitude: loc.coords.latitude,
        longitude: loc.coords.longitude,
      });

      if (!userCoord) {
        Alert.alert('Koordinat GPS Tidak Valid', 'Perangkat mengembalikan titik koordinat yang tidak valid.');
        return;
      }

      await updatePoint(userCoord, true);
      syncMarkerOnMap(userCoord.latitude, userCoord.longitude);

      if (!isPointInUMMCampus(userCoord)) {
        Alert.alert(
          'Di Luar Area Kampus',
          'Posisi GPS Anda saat ini berada di luar area Kampus III UMM. Silakan ketuk titik gedung di dalam peta atau pilih salah satu landmark kampus.'
        );
      }
    } catch (err: any) {
      Alert.alert(
        'Gagal Mendapatkan Lokasi',
        err?.message || 'Pastikan layanan GPS perangkat Anda aktif.'
      );
    } finally {
      setIsGpsLoading(false);
    }
  };

  const handleSelectLandmark = (landmark: CampusLandmark) => {
    if (readOnly) return;
    void updatePoint(landmark.coordinate, true);
    syncMarkerOnMap(landmark.coordinate.latitude, landmark.coordinate.longitude);
  };

  const handleConfirm = () => {
    if (readOnly) {
      onClose();
      return;
    }

    if (!hasExplicitPoint) {
      Alert.alert(
        'Titik Lokasi Belum Dipilih',
        'Ketuk peta, geser marker, pilih gedung di bagian atas, atau gunakan GPS agar koordinat sesuai dengan lokasi kejadian sebenarnya.'
      );
      return;
    }

    if (!isValidCoordinate(selectedPoint)) {
      Alert.alert(
        'Koordinat Tidak Valid',
        'Titik koordinat yang dipilih tidak valid. Silakan pilih ulang lokasi pada peta.'
      );
      return;
    }

    if (!isValidCampus) {
      Alert.alert(
        'Lokasi di Luar Kampus',
        'Titik yang dipilih berada di luar batas area Kampus III Universitas Muhammadiyah Malang. Pilih lokasi di dalam area kampus UMM.',
        [{ text: 'Pilih Titik Ulang' }]
      );
      return;
    }

    onConfirmLocation({
      latitude: Number(selectedPoint.latitude.toFixed(6)),
      longitude: Number(selectedPoint.longitude.toFixed(6)),
      address: address || UMM_CAMPUS_ADDRESS,
      campus: UMM_CAMPUS_NAME,
    });
    onClose();
  };

  const handleWebViewMessage = (event: any) => {
    if (readOnly) return;
    try {
      const data = JSON.parse(event.nativeEvent.data);
      if (data && data.type === 'MAP_CLICK') {
        const coord = parseCoordinate({
          latitude: data.latitude,
          longitude: data.longitude,
        });
        if (coord) {
          void updatePoint(coord, true);
        }
      }
    } catch (e) {
      console.warn('Gagal membaca event peta:', e);
    }
  };

  // HTML Leaflet di-memoize berdasarkan pembukaan sesi agar WebView/iframe TIDAK reload
  // setiap kali pengguna mengetuk peta atau menggeser marker.
  const leafletHtml = useMemo(() => {
    const polygonJson = JSON.stringify(
      UMM_CAMPUS_POLYGON.map((p) => [p.latitude, p.longitude])
    );
    const landmarksJson = JSON.stringify(
      UMM_LANDMARKS.map((lm) => ({
        name: lm.name,
        lat: lm.coordinate.latitude,
        lng: lm.coordinate.longitude,
      }))
    );
    const markerLabel =
      markerKind === 'lost' ? 'Titik Barang Hilang' : 'Titik Barang Temuan';
    const markerAccent = markerKind === 'lost' ? '#B4532A' : '#0266B3';

    return `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8" />
          <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
          <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
          <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
          <style>
            html, body, #map {
              width: 100%;
              height: 100%;
              margin: 0;
              padding: 0;
              background-color: #f3efea;
            }
            .campus-boundary-legend {
              position: absolute;
              bottom: 24px;
              left: 10px;
              z-index: 1000;
              background: rgba(255, 255, 255, 0.96);
              padding: 6px 10px;
              border-radius: 8px;
              font-family: sans-serif;
              font-size: 11px;
              font-weight: 600;
              color: #0266B3;
              box-shadow: 0 2px 6px rgba(0,0,0,0.12);
              border: 1px solid #d6e4f2;
            }
          </style>
        </head>
        <body>
          <div id="map"></div>
          <div class="campus-boundary-legend">
            Area Kampus III UMM • Jl. Raya Tlogomas
          </div>
          <script>
            var initLat = ${sessionSeedCoord.latitude};
            var initLng = ${sessionSeedCoord.longitude};
            var isReadOnly = ${readOnly ? 'true' : 'false'};
            var polygonCoords = ${polygonJson};
            var landmarks = ${landmarksJson};

            var map = L.map('map', {
              zoomControl: true,
              attributionControl: false
            }).setView([initLat, initLng], 17);

            L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
              maxZoom: 19
            }).addTo(map);

            L.polygon(polygonCoords, {
              color: '#0266B3',
              fillColor: '#38bdf8',
              fillOpacity: 0.16,
              weight: 2,
              dashArray: '4, 4'
            }).addTo(map);

            var mainMarker = L.marker([initLat, initLng], {
              draggable: !isReadOnly
            }).addTo(map);

            mainMarker.bindPopup(
              "<b style='color:${markerAccent}'>${markerLabel}</b><br>" +
              (isReadOnly ? "Lokasi tersimpan pada laporan." : "Geser marker atau ketuk peta.")
            ).openPopup();

            function notifyApp(lat, lng) {
              var msg = JSON.stringify({ type: 'MAP_CLICK', latitude: lat, longitude: lng });
              if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) {
                window.ReactNativeWebView.postMessage(msg);
              } else if (window.parent) {
                window.parent.postMessage(msg, '*');
              }
            }

            if (!isReadOnly) {
              mainMarker.on('dragend', function() {
                var pos = mainMarker.getLatLng();
                notifyApp(pos.lat, pos.lng);
              });

              map.on('click', function(e) {
                mainMarker.setLatLng(e.latlng);
                mainMarker.openPopup();
                notifyApp(e.latlng.lat, e.latlng.lng);
              });
            }

            window.setMarkerLocation = function(lat, lng) {
              mainMarker.setLatLng([lat, lng]);
              map.setView([lat, lng], 17, { animate: true });
              mainMarker.openPopup();
            };

            window.addEventListener('message', function(event) {
              try {
                var payload = typeof event.data === 'string' ? JSON.parse(event.data) : event.data;
                if (payload && payload.type === 'SET_MARKER') {
                  window.setMarkerLocation(payload.latitude, payload.longitude);
                }
              } catch (err) {}
            });

            landmarks.forEach(function(lm) {
              var circle = L.circleMarker([lm.lat, lm.lng], {
                radius: 5,
                color: '#c27803',
                fillColor: '#fbbf24',
                fillOpacity: 0.9,
                weight: 1.5
              }).addTo(map);
              circle.bindTooltip(lm.name, { direction: 'top', offset: [0, -5] });
            });
          </script>
        </body>
      </html>
    `;
  }, [sessionSeedCoord, readOnly, markerKind]);

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={false}
      onRequestClose={onClose}
    >
      <View
        style={[
          styles.container,
          { paddingTop: getHeaderTopPadding(insets.top), backgroundColor: palette.background },
        ]}
      >
        {/* Header Modal */}
        <View
          style={[
            styles.header,
            { backgroundColor: palette.surface, borderBottomColor: palette.border },
          ]}
        >
          <TouchableOpacity
            style={styles.headerBackBtn}
            onPress={onClose}
            activeOpacity={0.7}
          >
            <Ionicons name="arrow-back" size={22} color={palette.text} />
          </TouchableOpacity>
          <View style={styles.headerTitleWrap}>
            <Text style={[styles.headerTitle, { color: palette.text }]}>
              {readOnly
                ? markerKind === 'lost'
                  ? 'Lokasi Barang Hilang'
                  : 'Lokasi Barang Temuan'
                : 'Pilih Titik Lokasi Kampus'}
            </Text>
            <Text style={[styles.headerSubtitle, { color: palette.textSecondary }]}>
              Kampus III Universitas Muhammadiyah Malang
            </Text>
          </View>
        </View>

        {/* Quick Landmark Chips (saat mode pilih lokasi) */}
        {!readOnly && (
          <View
            style={[
              styles.chipScrollWrap,
              { backgroundColor: palette.background, borderBottomColor: palette.border },
            ]}
          >
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.chipContainer}
            >
              {UMM_LANDMARKS.map((lm) => (
                <TouchableOpacity
                  key={lm.id}
                  style={[
                    styles.landmarkChip,
                    { backgroundColor: palette.surface, borderColor: palette.border },
                  ]}
                  onPress={() => handleSelectLandmark(lm)}
                  activeOpacity={0.7}
                >
                  <Ionicons name="location-outline" size={13} color={palette.primary} />
                  <Text style={[styles.landmarkChipText, { color: palette.text }]} numberOfLines={1}>
                    {lm.name.replace('Gedung Kuliah Bersama (GKB)', 'GKB')}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        )}

        {/* Map View Area */}
        <View style={[styles.mapArea, { backgroundColor: palette.surfaceMuted }]}>
          {Platform.OS === 'web' ? (
            <iframe
              ref={iframeRef}
              srcDoc={leafletHtml}
              style={{ width: '100%', height: '100%', border: 'none' }}
              title="UMM Campus Map"
            />
          ) : (
            <MapWebView
              ref={webViewRef}
              originWhitelist={['*']}
              source={{ html: leafletHtml }}
              style={styles.webView}
              onMessage={handleWebViewMessage}
              javaScriptEnabled={true}
              domStorageEnabled={true}
              startInLoadingState={true}
              renderLoading={() => (
                <View style={[styles.mapLoading, { backgroundColor: palette.background }]}>
                  <ActivityIndicator size="large" color={palette.primary} />
                  <Text style={[styles.loadingText, { color: palette.textSecondary }]}>
                    Memuat Peta Kampus III UMM...
                  </Text>
                </View>
              )}
            />
          )}

          {!readOnly && (
            <TouchableOpacity
              style={[
                styles.gpsFab,
                { backgroundColor: palette.surface, borderColor: palette.border },
              ]}
              onPress={handleUseCurrentLocation}
              disabled={isGpsLoading}
              activeOpacity={0.8}
            >
              {isGpsLoading ? (
                <ActivityIndicator size="small" color={palette.primary} />
              ) : (
                <>
                  <Ionicons name="locate" size={20} color={palette.primary} />
                  <Text style={[styles.gpsFabText, { color: palette.primary }]}>
                    Gunakan Lokasi Saya
                  </Text>
                </>
              )}
            </TouchableOpacity>
          )}
        </View>

        {/* Bottom Details & Confirmation Panel */}
        <View
          style={[
            styles.bottomPanel,
            {
              paddingBottom: Math.max(insets.bottom + 12, 20),
              backgroundColor: palette.surface,
              borderTopColor: palette.border,
            },
          ]}
        >
          {!readOnly && (
            <View
              style={[
                styles.validationBadge,
                {
                  backgroundColor: !hasExplicitPoint
                    ? palette.warningLight
                    : isValidCampus
                    ? palette.successLight
                    : palette.dangerLight,
                  borderColor: !hasExplicitPoint
                    ? palette.warning
                    : isValidCampus
                    ? palette.success
                    : palette.danger,
                },
              ]}
            >
              <Ionicons
                name={
                  !hasExplicitPoint
                    ? 'hand-left-outline'
                    : isValidCampus
                    ? 'checkmark-circle'
                    : 'alert-circle'
                }
                size={18}
                color={
                  !hasExplicitPoint
                    ? palette.warning
                    : isValidCampus
                    ? palette.success
                    : palette.danger
                }
              />
              <Text
                style={[
                  styles.validationText,
                  {
                    color: !hasExplicitPoint
                      ? palette.warning
                      : isValidCampus
                      ? palette.success
                      : palette.danger,
                  },
                ]}
              >
                {!hasExplicitPoint
                  ? 'Ketuk peta, pilih gedung, atau gunakan GPS untuk menandai lokasi'
                  : isValidCampus
                  ? 'Area Valid: Berada di lingkungan Kampus III UMM'
                  : 'Di Luar Area Kampus UMM (Tidak dapat dikonfirmasi)'}
              </Text>
            </View>
          )}

          {/* Alamat & Koordinat */}
          <View
            style={[
              styles.addressBox,
              { backgroundColor: palette.background, borderColor: palette.border },
            ]}
          >
            <View style={styles.addressIconWrap}>
              <Ionicons
                name="pin"
                size={18}
                color={markerKind === 'lost' ? palette.danger : palette.primary}
              />
            </View>
            <View style={styles.addressInfoWrap}>
              <Text style={[styles.addressLabel, { color: palette.textSecondary }]}>
                {readOnly ? 'Titik Lokasi Tersimpan:' : 'Alamat Lokasi Terpilih:'}
              </Text>
              {isLoadingAddress ? (
                <ActivityIndicator
                  size="small"
                  color={palette.primary}
                  style={{ alignSelf: 'flex-start', marginVertical: 2 }}
                />
              ) : (
                <Text style={[styles.addressValue, { color: palette.text }]} numberOfLines={2}>
                  {address || 'Menentukan alamat lokasi...'}
                </Text>
              )}
              <Text style={[styles.coordValue, { color: palette.textMuted }]}>
                Koordinat: {selectedPoint.latitude.toFixed(6)}, {selectedPoint.longitude.toFixed(6)}
              </Text>
            </View>
          </View>

          {/* Action Buttons */}
          <View style={styles.btnRow}>
            {readOnly ? (
              <TouchableOpacity
                style={[styles.confirmBtn, { backgroundColor: palette.primary }]}
                onPress={onClose}
                activeOpacity={0.8}
              >
                <Text style={[styles.confirmBtnText, { color: palette.onPrimary }]}>
                  Tutup Peta
                </Text>
              </TouchableOpacity>
            ) : (
              <>
                <TouchableOpacity
                  style={[
                    styles.cancelBtn,
                    { borderColor: palette.border, backgroundColor: palette.background },
                  ]}
                  onPress={onClose}
                  activeOpacity={0.7}
                >
                  <Text style={[styles.cancelBtnText, { color: palette.textSecondary }]}>
                    Kembali
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.confirmBtn,
                    {
                      backgroundColor:
                        hasExplicitPoint && isValidCampus ? palette.primary : palette.textMuted,
                    },
                  ]}
                  onPress={handleConfirm}
                  disabled={!hasExplicitPoint || !isValidCampus}
                  activeOpacity={0.8}
                >
                  <Ionicons name="checkmark-done" size={18} color={palette.onPrimary} />
                  <Text style={[styles.confirmBtnText, { color: palette.onPrimary }]}>
                    Konfirmasi Lokasi
                  </Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.three,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  headerBackBtn: {
    padding: 6,
    marginRight: Spacing.two,
  },
  headerTitleWrap: {
    flex: 1,
  },
  headerTitle: {
    fontSize: Typography.size.subtitle,
    fontWeight: '700',
  },
  headerSubtitle: {
    fontSize: Typography.size.caption,
  },
  chipScrollWrap: {
    borderBottomWidth: 1,
    paddingVertical: Spacing.two,
  },
  chipContainer: {
    paddingHorizontal: Spacing.three,
    gap: Spacing.two,
  },
  landmarkChip: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: AppRadius.small,
    paddingHorizontal: 12,
    paddingVertical: 6,
    gap: 5,
  },
  landmarkChipText: {
    fontSize: Typography.size.caption,
    fontWeight: '600',
  },
  mapArea: {
    flex: 1,
    position: 'relative',
  },
  webView: {
    flex: 1,
  },
  mapLoading: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.two,
  },
  loadingText: {
    fontSize: Typography.size.body,
    fontWeight: '500',
  },
  gpsFab: {
    position: 'absolute',
    top: 14,
    right: 14,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: Spacing.two,
    borderRadius: AppRadius.medium,
    gap: 6,
    borderWidth: 1,
  },
  gpsFabText: {
    fontSize: Typography.size.caption,
    fontWeight: '700',
  },
  bottomPanel: {
    borderTopWidth: 1,
    paddingHorizontal: Spacing.three,
    paddingTop: 14,
  },
  validationBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: Spacing.two,
    borderRadius: AppRadius.small,
    borderWidth: 1,
    gap: Spacing.two,
    marginBottom: 10,
  },
  validationText: {
    fontSize: Typography.size.caption,
    fontWeight: '700',
    flex: 1,
  },
  addressBox: {
    flexDirection: 'row',
    borderWidth: 1,
    borderRadius: AppRadius.small,
    padding: 10,
    gap: 10,
    marginBottom: 14,
  },
  addressIconWrap: {
    marginTop: 2,
  },
  addressInfoWrap: {
    flex: 1,
  },
  addressLabel: {
    fontSize: 11,
    fontWeight: '600',
    marginBottom: 2,
  },
  addressValue: {
    fontSize: Typography.size.body,
    fontWeight: '600',
    lineHeight: Typography.lineHeight.body,
  },
  coordValue: {
    fontSize: 11,
    marginTop: 3,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  btnRow: {
    flexDirection: 'row',
    gap: 12,
  },
  cancelBtn: {
    flex: 1,
    borderWidth: 1,
    borderRadius: AppRadius.small,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelBtnText: {
    fontSize: Typography.size.body,
    fontWeight: '600',
  },
  confirmBtn: {
    flex: 2,
    borderRadius: AppRadius.small,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  confirmBtnText: {
    fontSize: Typography.size.body,
    fontWeight: '700',
  },
});
