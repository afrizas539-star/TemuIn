# Edge Function `send-push` — TemuIn

Edge Function Deno untuk mengirim push notification ke perangkat mahasiswa maupun petugas melalui **Expo Push Service** (`https://exp.host/--/api/v2/push/send`).

---

## 1. Secret yang Harus Diatur

`SUPABASE_URL` dan `SUPABASE_SERVICE_ROLE_KEY` otomatis tersedia di runtime Edge Function Supabase. Anda **wajib** menambahkan satu secret tambahan:

| Nama Secret | Nilai | Fungsi |
| :--- | :--- | :--- |
| `WEBHOOK_SECRET` | String acak panjang (mis. hasil `openssl rand -hex 32`) | Memverifikasi bahwa request Database Webhook benar-benar berasal dari Supabase Anda. |

> **Penting:** Jangan pernah menaruh `SUPABASE_SERVICE_ROLE_KEY` atau `WEBHOOK_SECRET` di dalam kode aplikasi (`src/` atau `.env` Expo).

---

## 2. Cara Deploy

### Opsi A — Via Supabase CLI

1. Login dan hubungkan project (jika belum):
   ```bash
   npx supabase login
   npx supabase link --project-ref <PROJECT_REF_ANDA>
   ```
2. Set secret `WEBHOOK_SECRET`:
   ```bash
   npx supabase secrets set WEBHOOK_SECRET=<ISI_SECRET_ACAK_ANDA>
   ```
3. Deploy Edge Function (pakai `--no-verify-jwt` agar Database Webhook dengan header `x-webhook-secret` tidak ditolak di gateway; jalur request manual tetap memverifikasi JWT & role admin di dalam kode fungsi):
   ```bash
   npx supabase functions deploy send-push --no-verify-jwt
   ```

### Opsi B — Via Supabase Dashboard

1. Buka **Supabase Dashboard → Edge Functions → Deploy a new function** (atau *Create a new function*).
2. Beri nama fungsi: **`send-push`**.
3. Salin seluruh isi file `supabase/functions/send-push/index.ts` ke editor dashboard, lalu klik **Deploy**.
4. Masuk ke **Edge Functions → Secrets**, tambahkan `WEBHOOK_SECRET` dengan nilai acak yang kuat.
5. Di pengaturan fungsi `send-push`, pastikan **Enforce JWT Verification** dimatikan (*off*) supaya Database Webhook bisa memanggilnya menggunakan header `x-webhook-secret` (keamanan jalur manual tetap dijaga oleh pengecekan JWT + role admin di dalam `index.ts`).

---

## 3. Cara Membuat Database Webhook

Buat dua Database Webhook di **Supabase Dashboard → Database → Webhooks → Create a new hook**:

### Webhook 1 — Perubahan Status Laporan (`items`)
- **Name**: `push-on-items-change`
- **Table**: `public.items`
- **Events**: centang **`UPDATE`**
- **Type**: `Supabase Edge Functions`
- **Edge Function**: `send-push`
- **HTTP Headers**:
  - `Content-Type`: `application/json`
  - `x-webhook-secret`: `<nilai WEBHOOK_SECRET yang sama>`

### Webhook 2 — Klaim Baru & Verifikasi Klaim (`claims`)
- **Name**: `push-on-claims-change`
- **Table**: `public.claims`
- **Events**: centang **`INSERT`** dan **`UPDATE`**
- **Type**: `Supabase Edge Functions`
- **Edge Function**: `send-push`
- **HTTP Headers**:
  - `Content-Type`: `application/json`
  - `x-webhook-secret`: `<nilai WEBHOOK_SECRET yang sama>`

---

## 4. Uji Pengiriman Manual

Anda dapat menguji fungsi ini langsung dari aplikasi pada halaman **Profil Petugas (`admin/profile`)** melalui tombol **"Kirim Notifikasi Uji"**, atau via `curl` memakai Access Token JWT milik akun admin yang sedang login:

```bash
curl -X POST "https://<PROJECT_REF>.supabase.co/functions/v1/send-push" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <ACCESS_TOKEN_ADMIN>" \
  -d '{
    "title": "Uji Notifikasi TemuIn",
    "body": "Pengiriman dari Edge Function berhasil diterima perangkat.",
    "channelId": "pengumuman",
    "data": { "screen": "claim" }
  }'
```
