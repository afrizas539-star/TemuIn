/**
 * KONFIGURASI BATAS WILAYAH & LANDMARK KAMPUS III UNIVERSITAS MUHAMMADIYAH MALANG (UMM)
 *
 * Alamat Resmi:
 * Jl. Raya Tlogomas No. 246, Babatan, Tegalgondo, Kec. Lowokwaru, Kota Malang, Jawa Timur 65144
 *
 * Sumber Verifikasi:
 * Koordinat gedung, landmark, dan batas area Kampus III UMM diverifikasi berdasarkan data
 * OpenStreetMap (Overpass API) untuk Kampus Terpadu Jl. Raya Tlogomas No. 246, Malang.
 */

import { CampusLocation } from '@/types';

export interface Coordinate {
  latitude: number;
  longitude: number;
}

export interface CampusLandmark {
  id: string;
  name: string;
  description: string;
  coordinate: Coordinate;
}

export const UMM_CAMPUS_NAME = 'Universitas Muhammadiyah Malang (UMM), Kampus III';
export const UMM_CAMPUS_ADDRESS = 'Jl. Raya Tlogomas No. 246, Malang, Jawa Timur, Indonesia';

/**
 * Titik Pusat Kampus III UMM (Area Helipad / Rektorat)
 * OpenStreetMap: Helipad UMM (-7.921539, 112.5973701) & Rektorat (-7.9216876, 112.5981326)
 */
export const UMM_CAMPUS_CENTER: Coordinate = {
  latitude: -7.921539,
  longitude: 112.59737,
};

/**
 * Polygon Batas Area Kampus III UMM berdasarkan koordinat OpenStreetMap aktual
 * Mencakup area UMM Inn, UMM Dome, UMM 1 & 2, Masjid AR Fachruddin, Perpustakaan Pusat,
 * Gedung Kemahasiswaan, Rektorat, Helipad, Danau, GKB 1–4, Lapangan, dan Hutan Kampus.
 */
export const UMM_CAMPUS_POLYGON: Coordinate[] = [
  { latitude: -7.9188, longitude: 112.5942 }, // Barat Laut (Utara UMM Dome & UMM 1)
  { latitude: -7.9186, longitude: 112.5985 }, // Utara (Kemahasiswaan & GKB 1)
  { latitude: -7.9195, longitude: 112.6022 }, // Timur Laut (Utara GKB 3 & GKB 4)
  { latitude: -7.9225, longitude: 112.6026 }, // Timur (Lapangan Tenis & My Dormy Hostel)
  { latitude: -7.9244, longitude: 112.6016 }, // Tenggara (Hutan Kampus UMM)
  { latitude: -7.9242, longitude: 112.5972 }, // Selatan (Gedung Mesin & Lab Anatomi)
  { latitude: -7.9226, longitude: 112.5948 }, // Barat Daya (UMM 2 & Gerbang Utama Tlogomas)
  { latitude: -7.9208, longitude: 112.5936 }, // Barat (Hotel UMM Inn & UMM 1)
];

/**
 * Landmark Populer di Lingkungan Kampus III UMM (Koordinat OpenStreetMap terverifikasi)
 */
export const UMM_LANDMARKS: CampusLandmark[] = [
  {
    id: 'rektorat',
    name: 'Gedung Rektorat & Kantor Pusat',
    description: 'Pusat administrasi rektorat, pelayanan mahasiswa, dan ICT UMM',
    coordinate: { latitude: -7.921688, longitude: 112.598133 },
  },
  {
    id: 'helipad',
    name: 'Helipad UMM',
    description: 'Plaza sentral lapangan upacara dan ruang terbuka kampus',
    coordinate: { latitude: -7.921539, longitude: 112.59737 },
  },
  {
    id: 'gkb1',
    name: 'Gedung Kuliah Bersama (GKB) 1',
    description: 'Gedung perkuliahan utara dekat Perpustakaan Pusat dan Danau UMM',
    coordinate: { latitude: -7.920611, longitude: 112.598259 },
  },
  {
    id: 'gkb2',
    name: 'Gedung Kuliah Bersama (GKB) 2',
    description: 'Gedung perkuliahan sisi tengah-timur Kampus III UMM',
    coordinate: { latitude: -7.921315, longitude: 112.59914 },
  },
  {
    id: 'gkb3',
    name: 'Gedung Kuliah Bersama (GKB) 3',
    description: 'Gedung perkuliahan Fakultas Teknik & Ilmu Komputer',
    coordinate: { latitude: -7.921116, longitude: 112.599235 },
  },
  {
    id: 'gkb4',
    name: 'Gedung Kuliah Bersama (GKB) 4 / Pascasarjana',
    description: 'Gedung perkuliahan pascasarjana dan laboratorium terpadu sisi timur',
    coordinate: { latitude: -7.921918, longitude: 112.600155 },
  },
  {
    id: 'dome',
    name: 'UMM Dome',
    description: 'Gedung aula serbaguna dan expo kampus sisi barat laut',
    coordinate: { latitude: -7.919634, longitude: 112.595564 },
  },
  {
    id: 'masjid',
    name: 'Masjid AR Fachruddin',
    description: 'Masjid kampus di area gerbang utama Jl. Raya Tlogomas',
    coordinate: { latitude: -7.92111, longitude: 112.59583 },
  },
  {
    id: 'perpus',
    name: 'Perpustakaan Pusat UMM',
    description: 'Pusat sumber belajar dan perpustakaan digital',
    coordinate: { latitude: -7.920621, longitude: 112.596937 },
  },
  {
    id: 'danau',
    name: 'Danau & Taman Kampus UMM',
    description: 'Area danau kampus antara Perpustakaan, GKB 1, dan Rektorat',
    coordinate: { latitude: -7.921105, longitude: 112.598136 },
  },
  {
    id: 'lapangan',
    name: 'Lapangan Olahraga UMM',
    description: 'Area lapangan sepak bola dan olahraga sisi tenggara kampus',
    coordinate: { latitude: -7.922915, longitude: 112.600784 },
  },
  {
    id: 'posko_satpam',
    name: 'Gerbang Utama & Posko Keamanan (UMM 2)',
    description: 'Posko keamanan terpadu gerbang utama Kampus III UMM',
    coordinate: { latitude: -7.921904, longitude: 112.595945 },
  },
];

/**
 * Validasi dasar koordinat WGS84 agar angka NaN, Infinity, (0, 0), atau di luar rentang tidak lolos.
 */
export function isValidCoordinate(point?: Partial<Coordinate> | null): point is Coordinate {
  if (!point) return false;
  const lat = Number(point.latitude);
  const lng = Number(point.longitude);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return false;
  if (lat === 0 && lng === 0) return false;
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return false;
  return true;
}

/**
 * Konversi aman objek atau string koordinat menjadi Coordinate bertipe number.
 * Mengembalikan null bila tipe data atau rentang koordinat tidak valid.
 */
export function parseCoordinate(raw: unknown): Coordinate | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const rawLat = obj.latitude ?? obj.lat;
  const rawLng = obj.longitude ?? obj.lng ?? obj.lon;

  const lat = typeof rawLat === 'number' ? rawLat : Number(rawLat);
  const lng = typeof rawLng === 'number' ? rawLng : Number(rawLng);

  const candidate = { latitude: lat, longitude: lng };
  return isValidCoordinate(candidate) ? candidate : null;
}

/**
 * Normalisasi data `location_detail` dari database/JSON agar latitude & longitude
 * selalu bertipe number yang valid dan tidak menimbulkan error `.toFixed()`.
 */
export function normalizeCampusLocation(raw: unknown): CampusLocation | undefined {
  let obj: unknown = raw;
  if (typeof raw === 'string') {
    try {
      obj = JSON.parse(raw);
    } catch {
      return undefined;
    }
  }
  if (!obj || typeof obj !== 'object') return undefined;

  const parsedCoord = parseCoordinate(obj);
  if (!parsedCoord) return undefined;

  const record = obj as Record<string, unknown>;
  return {
    latitude: parsedCoord.latitude,
    longitude: parsedCoord.longitude,
    address:
      typeof record.address === 'string' && record.address.trim()
        ? record.address.trim()
        : UMM_CAMPUS_ADDRESS,
    campus:
      typeof record.campus === 'string' && record.campus.trim()
        ? record.campus.trim()
        : UMM_CAMPUS_NAME,
  };
}

/**
 * Hitung jarak antara 2 koordinat (Haversine Formula dalam meter)
 */
export function calculateDistanceMeters(
  coord1: Coordinate,
  coord2: Coordinate
): number {
  const R = 6371000;
  const dLat = ((coord2.latitude - coord1.latitude) * Math.PI) / 180;
  const dLng = ((coord2.longitude - coord1.longitude) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((coord1.latitude * Math.PI) / 180) *
      Math.cos((coord2.latitude * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

/**
 * Validasi apakah suatu titik (latitude, longitude) berada di dalam area Kampus III UMM.
 */
export function isPointInUMMCampus(
  point: Coordinate,
  polygon: Coordinate[] = UMM_CAMPUS_POLYGON
): boolean {
  if (!isValidCoordinate(point)) return false;

  const latitude = Number(point.latitude);
  const longitude = Number(point.longitude);

  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const xi = polygon[i].longitude;
    const yi = polygon[i].latitude;
    const xj = polygon[j].longitude;
    const yj = polygon[j].latitude;

    const intersect =
      yi > latitude !== yj > latitude &&
      longitude < ((xj - xi) * (latitude - yi)) / (yj - yi) + xi;
    if (intersect) inside = !inside;
  }

  if (inside) return true;

  for (const lm of UMM_LANDMARKS) {
    const dist = calculateDistanceMeters({ latitude, longitude }, lm.coordinate);
    if (dist <= 90) {
      return true;
    }
  }

  return false;
}

/**
 * Cari landmark terdekat dari koordinat yang dipilih
 */
export function getNearestLandmark(
  point: Coordinate
): { landmark: CampusLandmark; distance: number } {
  let nearest = UMM_LANDMARKS[0];
  let minDistance = calculateDistanceMeters(point, nearest.coordinate);

  for (let i = 1; i < UMM_LANDMARKS.length; i++) {
    const d = calculateDistanceMeters(point, UMM_LANDMARKS[i].coordinate);
    if (d < minDistance) {
      minDistance = d;
      nearest = UMM_LANDMARKS[i];
    }
  }

  return { landmark: nearest, distance: minDistance };
}

/**
 * Reverse Geocoding lokal untuk Kampus III UMM
 */
export async function reverseGeocodeUMM(point: Coordinate): Promise<string> {
  if (!isValidCoordinate(point)) {
    return 'Koordinat tidak valid';
  }

  const { landmark, distance } = getNearestLandmark(point);
  const isValid = isPointInUMMCampus(point);

  if (distance <= 75) {
    return `${landmark.name}, Kampus III UMM (Jl. Raya Tlogomas No. 246, Malang)`;
  }

  if (distance <= 150) {
    return `Sekitar ${landmark.name} (~${Math.round(distance)}m), Kampus III UMM`;
  }

  if (isValid) {
    return `Lingkungan Kampus III UMM, Jl. Raya Tlogomas No. 246, Malang (${point.latitude.toFixed(6)}, ${point.longitude.toFixed(6)})`;
  }

  return `Di Luar Area Kampus UMM (${point.latitude.toFixed(6)}, ${point.longitude.toFixed(6)})`;
}
