/**
 * Helper pemformatan dan sanitasi tanggal/waktu TemuIn.
 *
 * Prinsip:
 * - Database Supabase (`TIMESTAMPTZ`) WAJIB selalu menerima string ISO 8601 (`new Date().toISOString()`).
 * - Tampilan UI memakai format lokal Indonesia (`16/12/2026 • 17.05 WIB`) agar nyaman dibaca pengguna.
 */

const ISO_DATE_LIKE_REGEX = /^\d{4}-\d{2}-\d{2}(?:[T ]\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?)?(?:Z|[+-]\d{2}:?\d{2})?$/;

/**
 * Mengonversi nilai tanggal apa pun menjadi string ISO 8601 yang valid untuk kolom
 * `timestamp with time zone` (TIMESTAMPTZ) di Supabase/PostgreSQL.
 *
 * Jika input merupakan string format tampilan (mis. "16/12/2026 • 17.05 WIB")
 * atau tidak valid, fungsi ini mengembalikan waktu saat ini dalam format ISO 8601
 * sehingga PostgreSQL tidak pernah menolak dengan error syntax timestamp.
 */
export function toIsoTimestamp(value?: string | Date | null): string {
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? new Date().toISOString() : value.toISOString();
  }

  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (trimmed && ISO_DATE_LIKE_REGEX.test(trimmed)) {
      const parsed = new Date(trimmed);
      if (!Number.isNaN(parsed.getTime())) {
        return parsed.toISOString();
      }
    }
  }

  return new Date().toISOString();
}

/**
 * Mengubah string tanggal ISO 8601 dari database menjadi teks tampilan UI Indonesia,
 * misal: "16/12/2026 • 17.05 WIB".
 * Jika input sudah berupa teks tampilan ramah manusia (mis. "Hari ini • 14:00 WIB"),
 * nilai tersebut dikembalikan apa adanya.
 */
export function formatDisplayDateTime(value?: string | null): string {
  if (!value || !value.trim()) return '-';
  const trimmed = value.trim();

  if (!ISO_DATE_LIKE_REGEX.test(trimmed)) {
    return trimmed;
  }

  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) {
    return trimmed;
  }

  const datePart = parsed.toLocaleDateString('id-ID', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
  const timePart = parsed.toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
  });

  return `${datePart} • ${timePart} WIB`;
}
