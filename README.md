# TemuIn — Lost & Found Kampus Universitas Muhammadiyah Malang (UMM)

Aplikasi mobile pelaporan dan pencarian barang hilang & temuan di lingkungan Universitas Muhammadiyah Malang, dibangun dengan **Expo SDK 58**, **React Native 19**, **TypeScript**, dan **Supabase Backend (Auth, Database, Storage, Realtime)**.

---

## 🚀 Panduan Setup Backend Supabase

### 1. Konfigurasi Environment Variables
Salin template `.env.example` menjadi `.env` di root project:
```bash
cp .env.example .env
```
Buka file `.env` dan masukkan kredensial project Supabase Anda:
```env
EXPO_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here
```

### 2. Menjalankan Skema Database di SQL Editor
1. Buka Dashboard Supabase project Anda.
2. Masuk ke menu **SQL Editor**.
3. Buat query baru, salin seluruh isi file [schema.sql](file:///d:/KULIAHHH/SEMESTER%205/PEMROGRAMAN%20MOBILE/project_mobile/supabase/schema.sql) (atau file `supabase/schema.sql` di explorer project) dan jalankan (**Run**).
4. Skema ini otomatis membuat:
   - Tabel `profiles`, `items`, dan `claims` lengkap dengan relasi dan constraints.
   - Trigger `handle_new_user` yang otomatis membuat profil saat Sign Up (role default `'student'`).
   - Fungsi wewenang `is_admin()`.
   - Konfigurasi **Row Level Security (RLS)** untuk keamanan data antar peran.
   - Publikasi **Realtime** pada tabel `items` dan `claims`.
   - Bucket Storage `item-photos` (publik) dan `id-cards` (privat untuk foto KTM).

### 3. Pengaturan Autentikasi di Dashboard Supabase (Penting untuk Demo)
1. Buka menu **Authentication** -> **Providers** -> **Email**.
2. Nonaktifkan opsi **"Confirm email"** agar akun mahasiswa yang didaftarkan dapat langsung masuk tanpa verifikasi link email.
3. Klik **Save**.

### 4. Menyiapkan Akun Petugas / Admin Kampus
1. Buka menu **Authentication** -> **Users** -> **Add user** -> **Create user**.
2. Masukkan email dinas petugas, misalnya `petugas@umm.ac.id` dan kata sandi yang diinginkan.
3. Setelah user dibuat, buka **SQL Editor** dan promosikan akun tersebut menjadi admin:
```sql
UPDATE public.profiles
SET 
  role = 'admin',
  office_location = 'Posko Keamanan Pusat (Gedung Rektorat Lt. 1)'
WHERE email = 'petugas@umm.ac.id';
```

---

## 📱 Menjalankan Aplikasi

1. Pasang dependensi project:
   ```bash
   npm install
   ```
2. Jalankan Expo dev server:
   ```bash
   npx expo start
   ```
3. Pindai QR code via **Expo Go** di Android/iOS, atau jalankan emulator:
   - Android: tekan `a`
   - iOS: tekan `i`
   - Web: tekan `w`

---

## 🔒 Rubrik Penilaian & Arsitektur
1. **Secure Token Storage**: Sesi Supabase disimpan menggunakan `expo-secure-store` melalui custom storage adapter di `src/lib/supabase.ts` (dengan fallback `localStorage` di platform Web).
2. **Supabase Auth Flow**: Mendukung Sign Up (`/register`), Sign In (`/login`), Sign Out, dan loading states terintegrasi.
3. **Global AuthContext & Real-time Session**: `supabase.auth.onAuthStateChange` dengan cleanup subscription murni tanpa resiko deadlock query database.
4. **Route Protection Guards**: Guard terpusat di `src/app/_layout.tsx` menggunakan `<Stack.Protected>` berdasarkan status autentikasi dan role pengguna (`student` vs `admin`).

---

## 🔔 Push Notification (Sprint 09 / Week 11)

Fitur Push Notification TemuIn dibangun dengan **Expo Notifications**, **EAS Build (Development Client)**, dan **Supabase Edge Functions + Database Webhooks**.

### 1. Prasyarat
- **Perangkat Fisik (HP Android/iOS)**: Simulator/emulator tidak mendukung penerimaan push token jarak jauh.
- **Development Build (`expo-dev-client`)**: Pada Expo SDK 53+, remote push notification di Android tidak tersedia di Expo Go. Aplikasi harus dijalankan lewat development build (`npm run start:dev`).
- **Kredensial FCM V1 (Android)**: Unggah Service Account Key FCM V1 di dashboard EAS (`eas credentials`) agar Expo Push Service dapat mengirim notifikasi ke Android. Jangan commit file JSON service account atau `google-services.json` ke Git.

### 2. Setup EAS & Build Development Client
1. Login & inisialisasi project EAS (mengisi `extra.eas.projectId` di `app.json`):
   ```bash
   npx eas login
   npx eas init
   ```
2. Build APK Development Client:
   ```bash
   npx eas build --profile development --platform android
   ```
3. Pasang APK hasil build ke HP fisik, lalu jalankan Metro bundler dev-client:
   ```bash
   npm run start:dev
   ```

### 3. Setup Supabase untuk Push Notification
1. **Tabel & RLS**: Jalankan isi file [supabase/push_notifications.sql](file:///d:/KULIAHHH/SEMESTER%205/PEMROGRAMAN%20MOBILE/project_mobile/supabase/push_notifications.sql) di **Supabase SQL Editor** untuk membuat tabel `push_tokens`, RLS policy, dan RPC `claim_device_push_token`.
2. **Deploy Edge Function & Secret**: Ikuti panduan lengkap di [supabase/functions/send-push/README.md](file:///d:/KULIAHHH/SEMESTER%205/PEMROGRAMAN%20MOBILE/project_mobile/supabase/functions/send-push/README.md) untuk mengatur `WEBHOOK_SECRET` dan men-deploy `send-push`.
3. **Database Webhooks (SQL)**: Jalankan isi file [supabase/notification_triggers.sql](file:///d:/KULIAHHH/SEMESTER%205/PEMROGRAMAN%20MOBILE/project_mobile/supabase/notification_triggers.sql) di **Supabase SQL Editor** (ganti `<PROJECT_REF>` dan `<WEBHOOK_SECRET>`) untuk membuat trigger idempoten:
   - `trg_notify_items_push` (tabel `public.items`, event `INSERT` & `UPDATE`) -> kirim notifikasi ke admin saat ada laporan kehilangan baru (`type='lost'`), dan ke mahasiswa pelapor saat laporan `Disetujui`, `Ditolak`, atau `BARANG DITEMUKAN`.
   - `trg_notify_claims_push` (tabel `public.claims`, event `INSERT` & `UPDATE`) -> kirim notifikasi ke semua admin/super_admin aktif saat ada klaim baru, dan ke mahasiswa pengklaim saat status klaim menjadi `Terverifikasi` atau `Klaim Ditolak`.

### 4. Checklist Uji Manual (Development Build di HP Fisik, bukan Expo Go)
- [ ] **Izin & Registrasi (Task 01)**: Login sebagai mahasiswa/admin di development build -> dialog izin notifikasi muncul -> izinkan -> cek halaman Profil (`Notifikasi: aktif`) dan pastikan baris token perangkat muncul di tabel `push_tokens` Supabase (`is_active = true`).
- [ ] **Pengiriman Uji (Task 02)**: Login sebagai admin -> buka **Profil Petugas** -> tekan **"Kirim Notifikasi Uji"** -> notifikasi diterima di perangkat.
- [ ] **Logout**: Tekan **Keluar** pada akun -> cek tabel `push_tokens` bahwa `is_active` token perangkat tersebut berubah menjadi `false`, dan login akun berbeda di HP yang sama memindahkan kepemilikan token ke akun baru.

#### Tabel Uji 7 Skenario Notifikasi
| No | Aksi | Penerima | Notifikasi yang Harus Muncul | Layar Terbuka Saat Diketuk |
|---|---|---|---|---|
| 1 | Admin menyetujui laporan kehilangan | Mahasiswa pelapor | **Laporan Disetujui** — `Laporan "<judul>" sudah diverifikasi dan tampil di katalog.` | `/item/[id]` |
| 2 | Admin menolak laporan kehilangan (dengan/tanpa catatan) | Mahasiswa pelapor | **Laporan Ditolak** — `Laporan "<judul>" ditolak. Alasan: <alasan>.` | `/item/[id]` |
| 3 | Admin menghubungkan laporan hilang dengan barang temuan (`BARANG DITEMUKAN`) | Mahasiswa pelapor | **Barang Anda Ditemukan** — `Kabar baik, "<judul>" ditemukan. Ketuk untuk melihat detail dan ajukan klaim.` | `/item/[id]` |
| 4 | Admin menyetujui klaim (`Terverifikasi`) | Mahasiswa pengklaim | **Klaim Disetujui** — `Klaim "<judul>" disetujui. Temui petugas keamanan kampus dengan membawa KTM untuk mengambil barang.` | `/claims` |
| 5 | Admin menolak klaim (`Klaim Ditolak`) | Mahasiswa pengklaim | **Klaim Ditolak** — `Klaim "<judul>" ditolak. Alasan: <catatan petugas>.` | `/claims` |
| 6 | Mahasiswa mengirim laporan kehilangan baru (`type='lost'`, `Menunggu Verifikasi`) | Admin & Super Admin aktif | **Laporan Kehilangan Baru** — `<nama pelapor> melaporkan kehilangan "<judul>". Menunggu verifikasi.` | `/admin/reports` |
| 7 | Mahasiswa mengajukan klaim baru | Admin & Super Admin aktif | **Klaim Barang Baru Masuk** — `<nama mahasiswa> mengajukan klaim untuk "<judul>".` | `/admin/claims` |

#### Kondisi Aplikasi (Uji pada 3 Status)
- [ ] **Foreground** (aplikasi sedang terbuka): Banner notifikasi muncul di atas layar + suara berbunyi; mengetuk banner langsung membuka layar tujuan.
- [ ] **Background** (aplikasi di-minimize dengan tombol Home): Notifikasi muncul di status bar; mengetuk notifikasi membuka kembali aplikasi langsung ke layar tujuan.
- [ ] **Ditutup / Terminated** (aplikasi di-swipe up / force close): Notifikasi masuk ke status bar; mengetuk notifikasi membuka aplikasi dari awal, menunggu proses auth selesai, lalu mengarahkan ke layar tujuan sesuai role.
