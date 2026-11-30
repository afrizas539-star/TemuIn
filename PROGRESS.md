# Progress Migrasi TemuIn: Firebase ke Supabase

- [x] Fase 1: Dependency & Supabase Client (Rubrik 1)
- [x] Fase 2: Skema Database (supabase/schema.sql)
- [x] Fase 3: AuthContext & Register Screen (Rubrik 2 & 3)
- [x] Fase 4: Route Protection Guard (Rubrik 4)
- [x] Fase 5: Data Service (CRUD + Realtime) & CampusRepository Refactor
- [x] Fase 6: Storage Service (Public Item Photos & Private KTM)
- [x] Fase 7: Bersih-bersih Firebase, Verifikasi TypeScript & Lint, Dokumentasi

---

# Progress Fitur Push Notification (Sprint 09 / Week 11)

## Catatan Audit Singkat (Fase 0)
- `app.json`: `android.package` belum terisi (diusulkan & diisi `com.temuin.app`), `extra.eas.projectId` belum ada. Plugin terpasang: `expo-router`, `expo-splash-screen`, `expo-secure-store`, `expo-camera`.
- `package.json`: Expo SDK `^58.0.20`, `expo-device` & `expo-constants` sudah terpasang, `expo-notifications` belum terpasang, script `start:dev` belum ada.
- Guard rute (`src/app/_layout.tsx`): memakai `<Stack.Protected>` untuk tamu (`!isAuthenticated`), mahasiswa (`isStudent`), bersama (`isAuthenticated` -> `item/[id]`), dan admin (`isAdmin` -> `admin/*`).
- `AuthContext.tsx`: menyimpan `session`, `user`, `role` (`student | admin | super_admin`), `isLoadingAuth`, dan `logout()` via Supabase Auth.

## Checklist Fase
- [x] Fase 0: Audit singkat & rencana di `PROGRESS.md`
- [x] Fase 1: Dependency & konfigurasi (`expo-notifications`, `app.json`, `eas.json`, `package.json`, `.gitignore`)
- [x] Fase 2: Skema Supabase (`supabase/push_notifications.sql`)
- [x] Fase 3: Task 01 — Register Device (`pushService.ts`, provider/hook, `AuthContext`, UI profil)
- [x] Fase 4: Task 02 — Send Push Notification (`supabase/functions/send-push`, README, tombol uji admin)
- [x] Fase 5: Task 03 — Handle Notification Response (`notificationRouter.ts`, observer di `_layout.tsx`)
- [x] Fase 6: Dokumentasi (`README.md`) & verifikasi (`npx tsc --noEmit` & `npm run lint`)

---

# Perbaikan & Pelengkapan 7 Skenario Push Notification
- [x] Audit alur notifikasi, bug filter `items`/`claims`, teks notifikasi, & rute tujuan
- [x] Perbaikan `supabase/functions/send-push/index.ts` (khusus `type='lost'`, hapus fallback generik, pencocokan persis `'Terverifikasi'` & `'Klaim Ditolak'`, alasan penolakan maks 80 karakter, tambah skenario 6 `INSERT` laporan baru ke admin)
- [x] Tambah `supabase/notification_triggers.sql` (trigger idempoten `items` & `claims` via `supabase_functions.http_request`) dan perbarui komentar deploy di `supabase/push_notifications.sql`
- [x] Perbarui checklist uji manual 7 skenario & 3 kondisi aplikasi di `README.md`
