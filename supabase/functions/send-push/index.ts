// @ts-nocheck — File ini berjalan di runtime Deno (Supabase Edge Functions), bukan Node/Expo.
// Edge Function: send-push
// Mengirim Push Notification TemuIn melalui Expo Push Service (API v2).
// Mendukung dua sumber pemicu:
// 1. Database Webhook Supabase (tabel `items` & `claims`) dengan verifikasi header `x-webhook-secret`.
// 2. Request manual dari aplikasi Admin (mis. tombol "Kirim Notifikasi Uji") dengan verifikasi JWT admin.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const EXPO_PUSH_ENDPOINT = 'https://exp.host/--/api/v2/push/send';
const EXPO_PUSH_BATCH_LIMIT = 100;
const EXPO_TOKEN_REGEX = /^(ExponentPushToken|ExpoPushToken)\[[^\]]+\]$/;

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-webhook-secret',
};

interface WebhookPayload {
  type: 'INSERT' | 'UPDATE' | 'DELETE';
  table: string;
  schema?: string;
  record: Record<string, unknown> | null;
  old_record?: Record<string, unknown> | null;
}

interface ManualPushPayload {
  user_ids?: string[];
  role?: string | string[];
  title: string;
  body: string;
  channelId?: 'laporan' | 'klaim' | 'pengumuman';
  data?: {
    screen?: string;
    id?: string;
    [key: string]: unknown;
  };
}

interface NotificationTargetPlan {
  userIds: string[];
  title: string;
  body: string;
  channelId: 'laporan' | 'klaim' | 'pengumuman';
  data: {
    screen: string;
    id?: string;
  };
}

function jsonResponse(body: Record<string, unknown>, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders,
      'Content-Type': 'application/json',
    },
  });
}

function isValidExpoToken(token: unknown): token is string {
  return typeof token === 'string' && EXPO_TOKEN_REGEX.test(token.trim());
}

function chunkArray<T>(items: T[], size: number): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    chunks.push(items.slice(i, i + size));
  }
  return chunks;
}

function isWebhookPayload(payload: unknown): payload is WebhookPayload {
  if (!payload || typeof payload !== 'object') return false;
  const candidate = payload as Record<string, unknown>;
  return (
    typeof candidate.type === 'string' &&
    typeof candidate.table === 'string' &&
    'record' in candidate
  );
}

/**
 * Mengambil daftar ID admin dan super_admin yang aktif.
 */
async function getActiveAdminIds(
  supabaseAdmin: ReturnType<typeof createClient>
): Promise<string[]> {
  const { data: admins, error } = await supabaseAdmin
    .from('profiles')
    .select('id')
    .in('role', ['admin', 'super_admin'])
    .eq('is_active', true);

  if (error) {
    throw new Error(`Gagal mengambil daftar admin aktif: ${error.message}`);
  }

  return (admins ?? [])
    .map((row: { id: string }) => row.id)
    .filter((id: string) => Boolean(id));
}

/**
 * Memotong teks alasan penolakan maksimal 80 karakter dengan fallback standar.
 */
function formatRejectionReason(
  rawText: unknown,
  fallback: string,
  marker?: string
): string {
  const text = typeof rawText === 'string' ? rawText.trim() : '';
  if (!text) {
    return fallback;
  }

  let extracted = text;
  if (marker) {
    const markerIdx = text.indexOf(marker);
    if (markerIdx === -1) {
      return fallback;
    }
    extracted = text.slice(markerIdx + marker.length).trim();
  }

  if (!extracted) {
    return fallback;
  }

  if (extracted.length <= 80) {
    return extracted;
  }

  return `${extracted.slice(0, 77).trimEnd()}...`;
}

/**
 * Memetakan event Database Webhook (`items` / `claims`) menjadi rencana pengiriman notifikasi.
 */
async function buildWebhookPlan(
  supabaseAdmin: ReturnType<typeof createClient>,
  payload: WebhookPayload
): Promise<{ plan: NotificationTargetPlan | null; skipReason?: string }> {
  const { type, table, record, old_record: oldRecord } = payload;

  if (!record) {
    return { plan: null, skipReason: 'Payload record kosong.' };
  }

  // 1. Tabel `items`: hanya proses laporan kehilangan mahasiswa (`type === 'lost'`)
  if (table === 'items') {
    if (record.type !== 'lost') {
      return { plan: null, skipReason: 'Perubahan pada barang temuan diabaikan.' };
    }

    const itemTitle = String(record.title ?? 'Barang Anda').trim() || 'Barang Anda';
    const itemId = String(record.id ?? '');

    // Skenario 6: Laporan kehilangan baru masuk -> notifikasi ke admin & super_admin aktif
    if (type === 'INSERT') {
      if (String(record.verification_status ?? '') !== 'Menunggu Verifikasi') {
        return {
          plan: null,
          skipReason: 'Laporan baru tidak berstatus Menunggu Verifikasi.',
        };
      }

      const adminIds = await getActiveAdminIds(supabaseAdmin);
      if (adminIds.length === 0) {
        return { plan: null, skipReason: 'Tidak ada admin aktif untuk menerima notifikasi.' };
      }

      const reporterName = String(record.reporter ?? 'Mahasiswa').trim() || 'Mahasiswa';
      return {
        plan: {
          userIds: adminIds,
          title: 'Laporan Kehilangan Baru',
          body: `${reporterName} melaporkan kehilangan "${itemTitle}". Menunggu verifikasi.`,
          channelId: 'laporan',
          data: {
            screen: 'laporan',
            id: itemId,
          },
        },
      };
    }

    if (type !== 'UPDATE') {
      return { plan: null, skipReason: `Event ${type} pada tabel items diabaikan.` };
    }

    const oldVerification = String(oldRecord?.verification_status ?? '');
    const newVerification = String(record.verification_status ?? '');
    const oldLostStatus = String(oldRecord?.lost_status ?? '');
    const newLostStatus = String(record.lost_status ?? '');
    const oldStatus = String(oldRecord?.status ?? '');
    const newStatus = String(record.status ?? '');

    const verificationChanged = oldVerification !== newVerification;
    const lostStatusChanged = oldLostStatus !== newLostStatus;
    const statusChanged = oldStatus !== newStatus;

    if (!verificationChanged && !lostStatusChanged && !statusChanged) {
      return { plan: null, skipReason: 'Status laporan tidak berubah.' };
    }

    const ownerUserId = typeof record.user_id === 'string' ? record.user_id : '';
    if (!ownerUserId) {
      return { plan: null, skipReason: 'Laporan tidak memiliki user_id pelapor.' };
    }

    // Skenario 3: Barang ditemukan (dari linkLostWithFound)
    if (
      (lostStatusChanged && newLostStatus.toUpperCase() === 'BARANG DITEMUKAN') ||
      (statusChanged && newStatus.toUpperCase() === 'BARANG DITEMUKAN')
    ) {
      return {
        plan: {
          userIds: [ownerUserId],
          title: 'Barang Anda Ditemukan',
          body: `Kabar baik, "${itemTitle}" ditemukan. Ketuk untuk melihat detail dan ajukan klaim.`,
          channelId: 'laporan',
          data: {
            screen: 'item',
            id: itemId,
          },
        },
      };
    }

    // Skenario 1: Laporan disetujui admin
    if (verificationChanged && newVerification === 'Disetujui') {
      return {
        plan: {
          userIds: [ownerUserId],
          title: 'Laporan Disetujui',
          body: `Laporan "${itemTitle}" sudah diverifikasi dan tampil di katalog.`,
          channelId: 'laporan',
          data: {
            screen: 'item',
            id: itemId,
          },
        },
      };
    }

    // Skenario 2: Laporan ditolak admin
    if (verificationChanged && newVerification === 'Ditolak') {
      const reason = formatRejectionReason(
        record.additional_info,
        'Belum memenuhi syarat verifikasi.',
        'Catatan Admin:'
      );
      return {
        plan: {
          userIds: [ownerUserId],
          title: 'Laporan Ditolak',
          body: `Laporan "${itemTitle}" ditolak. Alasan: ${reason}`,
          channelId: 'laporan',
          data: {
            screen: 'item',
            id: itemId,
          },
        },
      };
    }

    return { plan: null, skipReason: 'Perubahan status laporan tidak memerlukan notifikasi.' };
  }

  // 2. Tabel `claims`: INSERT (notif ke admin) & UPDATE (notif ke pengklaim)
  if (table === 'claims') {
    const claimId = String(record.id ?? '');
    const itemTitle = String(record.item_title ?? 'barang').trim() || 'barang';

    // Skenario 7: Klaim baru masuk -> notifikasi ke admin & super_admin aktif
    if (type === 'INSERT') {
      const adminIds = await getActiveAdminIds(supabaseAdmin);
      if (adminIds.length === 0) {
        return { plan: null, skipReason: 'Tidak ada admin aktif untuk menerima notifikasi.' };
      }

      const studentName = String(record.student_name ?? 'Mahasiswa').trim() || 'Mahasiswa';
      return {
        plan: {
          userIds: adminIds,
          title: 'Klaim Barang Baru Masuk',
          body: `${studentName} mengajukan klaim untuk "${itemTitle}".`,
          channelId: 'klaim',
          data: {
            screen: 'claim',
            id: claimId,
          },
        },
      };
    }

    if (type === 'UPDATE') {
      const oldStatus = String(oldRecord?.status ?? '');
      const newStatus = String(record.status ?? '');

      if (oldStatus === newStatus) {
        return { plan: null, skipReason: 'Status klaim tidak berubah.' };
      }

      const claimantUserId = typeof record.user_id === 'string' ? record.user_id : '';
      if (!claimantUserId) {
        return { plan: null, skipReason: 'Klaim tidak memiliki user_id pengklaim.' };
      }

      // Skenario 4: Klaim disetujui
      if (newStatus === 'Terverifikasi') {
        return {
          plan: {
            userIds: [claimantUserId],
            title: 'Klaim Disetujui',
            body: `Klaim "${itemTitle}" disetujui. Temui petugas keamanan kampus dengan membawa KTM untuk mengambil barang.`,
            channelId: 'klaim',
            data: {
              screen: 'claim',
              id: claimId,
            },
          },
        };
      }

      // Skenario 5: Klaim ditolak
      if (newStatus === 'Klaim Ditolak') {
        const reason = formatRejectionReason(
          record.admin_notes,
          'Bukti atau identitas belum sesuai.'
        );
        return {
          plan: {
            userIds: [claimantUserId],
            title: 'Klaim Ditolak',
            body: `Klaim "${itemTitle}" ditolak. Alasan: ${reason}`,
            channelId: 'klaim',
            data: {
              screen: 'claim',
              id: claimId,
            },
          },
        };
      }

      return { plan: null, skipReason: `Status klaim "${newStatus}" tidak memerlukan notifikasi.` };
    }

    return { plan: null, skipReason: `Event ${type} pada tabel claims diabaikan.` };
  }

  return { plan: null, skipReason: `Tabel ${table} tidak ditangani oleh fungsi ini.` };
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Metode tidak diizinkan. Gunakan POST.' }, 405);
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';

  if (!supabaseUrl || !serviceRoleKey) {
    console.error('[send-push] SUPABASE_URL atau SUPABASE_SERVICE_ROLE_KEY belum tersedia.');
    return jsonResponse({ error: 'Konfigurasi server Supabase belum lengkap.' }, 500);
  }

  const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });

  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return jsonResponse({ error: 'Body JSON tidak valid.' }, 400);
  }

  let plan: NotificationTargetPlan | null = null;

  try {
    if (isWebhookPayload(rawBody)) {
      // Jalur 1: Database Webhook -> wajib cocokkan secret dari environment variable
      const expectedSecret = Deno.env.get('WEBHOOK_SECRET') ?? '';
      const incomingSecret = req.headers.get('x-webhook-secret') ?? '';

      if (!expectedSecret) {
        console.error('[send-push] WEBHOOK_SECRET belum diatur di Edge Function Secrets.');
        return jsonResponse({ error: 'WEBHOOK_SECRET belum dikonfigurasi.' }, 500);
      }

      if (!incomingSecret || incomingSecret !== expectedSecret) {
        return jsonResponse({ error: 'Webhook secret tidak valid.' }, 401);
      }

      const webhookResult = await buildWebhookPlan(supabaseAdmin, rawBody);
      if (!webhookResult.plan) {
        return jsonResponse({
          success: true,
          skipped: true,
          reason: webhookResult.skipReason ?? 'Tidak ada notifikasi yang perlu dikirim.',
          sentCount: 0,
          failedCount: 0,
        });
      }
      plan = webhookResult.plan;
    } else {
      // Jalur 2: Request manual (uji coba dari halaman Admin) -> wajib JWT admin aktif
      const authHeader = req.headers.get('Authorization') ?? '';
      const jwt = authHeader.replace(/^Bearer\s+/i, '').trim();

      if (!jwt) {
        return jsonResponse({ error: 'Token otorisasi diperlukan.' }, 401);
      }

      const {
        data: { user: caller },
        error: userError,
      } = await supabaseAdmin.auth.getUser(jwt);

      if (userError || !caller) {
        return jsonResponse({ error: 'Sesi pengguna tidak valid atau kedaluwarsa.' }, 401);
      }

      const { data: callerProfile, error: profileError } = await supabaseAdmin
        .from('profiles')
        .select('role, is_active')
        .eq('id', caller.id)
        .single();

      if (
        profileError ||
        !callerProfile ||
        !callerProfile.is_active ||
        (callerProfile.role !== 'admin' && callerProfile.role !== 'super_admin')
      ) {
        return jsonResponse({ error: 'Akses ditolak: hanya admin aktif yang diizinkan.' }, 403);
      }

      const manual = rawBody as ManualPushPayload;
      if (!manual?.title?.trim() || !manual?.body?.trim()) {
        return jsonResponse({ error: 'Field title dan body wajib diisi.' }, 400);
      }

      let targetUserIds: string[] = [];

      if (Array.isArray(manual.user_ids) && manual.user_ids.length > 0) {
        targetUserIds = manual.user_ids.filter((id) => typeof id === 'string' && id.trim().length > 0);
      } else if (manual.role) {
        const roles = Array.isArray(manual.role) ? manual.role : [manual.role];
        const { data: roleUsers, error: roleErr } = await supabaseAdmin
          .from('profiles')
          .select('id')
          .in('role', roles)
          .eq('is_active', true);

        if (roleErr) {
          throw new Error(`Gagal memuat pengguna berdasarkan role: ${roleErr.message}`);
        }
        targetUserIds = (roleUsers ?? []).map((u: { id: string }) => u.id);
      } else {
        // Default: kirim ke perangkat milik admin pemanggil sendiri untuk uji coba
        targetUserIds = [caller.id];
      }

      if (targetUserIds.length === 0) {
        return jsonResponse({
          success: true,
          skipped: true,
          reason: 'Tidak ada target pengguna yang cocok.',
          sentCount: 0,
          failedCount: 0,
        });
      }

      const channelId =
        manual.channelId === 'laporan' || manual.channelId === 'klaim' || manual.channelId === 'pengumuman'
          ? manual.channelId
          : 'pengumuman';

      plan = {
        userIds: Array.from(new Set(targetUserIds)),
        title: manual.title.trim(),
        body: manual.body.trim(),
        channelId,
        data: {
          screen: typeof manual.data?.screen === 'string' ? manual.data.screen : 'claim',
          ...(typeof manual.data?.id === 'string' ? { id: manual.data.id } : {}),
        },
      };
    }

    // Ambil token aktif dari tabel `push_tokens`
    const uniqueUserIds = Array.from(new Set(plan.userIds));
    const { data: tokenRows, error: tokenErr } = await supabaseAdmin
      .from('push_tokens')
      .select('token')
      .in('user_id', uniqueUserIds)
      .eq('is_active', true);

    if (tokenErr) {
      throw new Error(`Gagal membaca push_tokens: ${tokenErr.message}`);
    }

    const validTokens = Array.from(
      new Set(
        (tokenRows ?? [])
          .map((row: { token: string }) => row.token?.trim())
          .filter(isValidExpoToken)
      )
    );

    if (validTokens.length === 0) {
      return jsonResponse({
        success: true,
        skipped: true,
        reason: 'Belum ada perangkat aktif terdaftar untuk target pengguna.',
        totalTokens: 0,
        sentCount: 0,
        failedCount: 0,
        deactivatedCount: 0,
      });
    }

    // Kirim per batch maksimal 100 pesan ke Expo Push Service
    const messages = validTokens.map((token) => ({
      to: token,
      title: plan!.title,
      body: plan!.body,
      sound: 'default',
      channelId: plan!.channelId,
      data: plan!.data,
    }));

    const batches = chunkArray(messages, EXPO_PUSH_BATCH_LIMIT);
    let sentCount = 0;
    let failedCount = 0;
    const invalidTokensToDeactivate: string[] = [];

    for (const batch of batches) {
      const expoRes = await fetch(EXPO_PUSH_ENDPOINT, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Accept-encoding': 'gzip, deflate',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(batch),
      });

      if (!expoRes.ok) {
        failedCount += batch.length;
        console.error(`[send-push] Expo Push API merespons status HTTP ${expoRes.status}`);
        continue;
      }

      const expoJson = await expoRes.json();
      const tickets: Array<{
        status?: string;
        details?: { error?: string };
      }> = Array.isArray(expoJson?.data) ? expoJson.data : [];

      tickets.forEach((ticket, idx) => {
        if (ticket?.status === 'ok') {
          sentCount += 1;
        } else {
          failedCount += 1;
          if (ticket?.details?.error === 'DeviceNotRegistered') {
            const deadToken = batch[idx]?.to;
            if (deadToken) {
              invalidTokensToDeactivate.push(deadToken);
            }
          }
        }
      });
    }

    // Nonaktifkan token yang sudah tidak terdaftar (DeviceNotRegistered)
    let deactivatedCount = 0;
    if (invalidTokensToDeactivate.length > 0) {
      const { error: deactivateErr } = await supabaseAdmin
        .from('push_tokens')
        .update({ is_active: false })
        .in('token', invalidTokensToDeactivate);

      if (deactivateErr) {
        console.error('[send-push] Gagal menonaktifkan token kedaluwarsa:', deactivateErr.message);
      } else {
        deactivatedCount = invalidTokensToDeactivate.length;
      }
    }

    console.info(
      `[send-push] Selesai mengirim notifikasi. total=${validTokens.length}, terkirim=${sentCount}, gagal=${failedCount}, dinonaktifkan=${deactivatedCount}`
    );

    return jsonResponse({
      success: true,
      totalTokens: validTokens.length,
      sentCount,
      failedCount,
      deactivatedCount,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Kesalahan internal Edge Function.';
    console.error('[send-push] Error:', message);
    return jsonResponse({ error: message }, 500);
  }
});
