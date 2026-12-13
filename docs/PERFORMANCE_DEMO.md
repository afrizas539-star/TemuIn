# Panduan Pengukuran & Demo Performa TemuIn (Sprint 11)

Dokumen ini berisi skenario uji baku, cara mengukur metrik performa (FPS, CPU, RAM, render count), dan tabel pencatatan untuk demo Sprint 11 dengan prinsip **Measure Before Optimizing**.

---

## 1. Skenario Uji Baku (Harus Identik Sebelum & Sesudah Optimasi)

Gunakan perangkat fisik / emulator yang sama, koneksi yang stabil, dan jumlah data katalog yang sama:

1. Buka aplikasi TemuIn (mode development build / Expo dev).
2. Login sebagai akun **Mahasiswa** (`@webmail.umm.ac.id`).
3. Masuk ke layar uji **Beranda Mahasiswa (`home.tsx`)**.
4. Scroll daftar laporan katalog dari atas ke bawah lalu kembali ke atas sebanyak **2 kali**.
5. Ketuk salah satu kartu laporan untuk membuka **Detail Barang (`item/[id].tsx`)**, lalu kembali ke Beranda.
6. Ulangi langkah 5 sebanyak **5 kali**.

---

## 2. Cara Mengukur Metrik (FPS, CPU, RAM, & Render Count)

### A. FPS Real-time & Render Count (Dari Kode Dev-Only)
1. **Overlay FPS (`PerfMonitor`)**: Muncul otomatis di pojok kanan atas layar saat mode `__DEV__` (atau `EXPO_PUBLIC_PERF_DEBUG=true`). Catat angka FPS terendah dan rata-rata saat melakukan scroll cepat pada langkah 4.
2. **Perf Monitor Bawaan Expo/React Native**: Buka Dev Menu di perangkat (goyang HP atau tekan `Ctrl+M` / `Cmd+M` di emulator) → pilih **Show Perf Monitor** untuk membandingkan JS FPS dan UI FPS.
3. **Render Count & Profiler (`[PerfRender]` & `[PerfProfiler]`)**: Pantau terminal Metro bundler saat menjalankan Skenario Uji:
   - `[PerfRender] StudentHomeScreen render ke-N` → total render layar beranda.
   - `[PerfRender] ItemCard render ke-N` → total render komponen kartu item.
   - `[PerfProfiler] StudentHomeScreen (update) actual=...ms` → durasi render aktual layar uji.

### B. React Native DevTools (Profiler)
1. Di terminal Metro, tekan `j` untuk membuka **React Native DevTools**.
2. Buka tab **Profiler** → klik ikon **Record** (lingkaran merah).
3. Jalankan langkah 4–6 dari Skenario Uji, lalu klik **Stop**.
4. Periksa flamegraph / ranked chart untuk melihat komponen mana yang paling sering re-render dan memakan waktu `actualDuration` paling besar.

### C. Android Studio Profiler (CPU % dan RAM MB)
1. Buka **Android Studio** → tab **Profiler** di panel bawah.
2. Klik **+** → pilih perangkat yang terhubung → pilih proses aplikasi TemuIn (`com.temuin.app`).
3. **CPU**: Klik track **CPU** saat menjalankan Skenario Uji (terutama saat scroll daftar & buka-tutup detail). Catat persentase puncak / rata-rata CPU.
4. **Memory (RAM)**: Klik track **Memory** → catat pemakaian RAM (MB) di awal (setelah login di Beranda) dan puncak RAM setelah skenario selesai.

---

## 3. Tabel Baseline (Sebelum Optimasi)

> Catat angka nyata dari perangkat uji Anda pada tabel di bawah ini sebelum mengaktifkan optimasi.

| Skenario Uji | FPS (UI / JS / Overlay) | CPU (%) | RAM (MB) | Jumlah Render Komponen Utama |
|---|---|---|---|---|
| Beranda Mahasiswa (`home.tsx`): scroll 2x + buka-tutup detail 5x | _isi hasil ukur_ | _isi hasil ukur_ | _isi hasil ukur_ | `StudentHomeScreen`: _..._ <br> `ItemCard`: _..._ |

---

## 4. Langkah Verifikasi Memory Leak (Android Studio Profiler)

1. Buka **Android Studio → Profiler → Memory** pada perangkat yang sedang menjalankan TemuIn.
2. Buka Beranda Mahasiswa (`home.tsx`) dan catat pemakaian **RAM awal (MB)**.
3. Lakukan aksi **buka detail laporan (`item/[id].tsx`) → kembali ke Beranda** secara berulang sebanyak **10–15 kali**.
4. Tekan tombol **Force Garbage Collection (ikon tempat sampah)** di Android Studio Memory Profiler, lalu tunggu 5 detik.
5. **Indikator lulus**:
   - Grafik RAM kembali stabil mendekati nilai awal (tidak membentuk pola tangga naik terus-menerus).
   - Di terminal Metro muncul log `[cleanup] ... dilepas` ketika provider/layar atau `PerfMonitor` di-unmount.

---

## 5. Cara Toggle Mode `BEFORE` vs `AFTER` Langsung di Aplikasi

Tidak perlu restart Metro lewat PowerShell: cukup jalankan `npm run start:dev`, lalu ketuk tombol **Optimasi** di sebelah badge FPS pada pojok kanan atas layar (khusus mode dev):

- **Saat titik tombol abu-abu** (`[PerfMode] Optimasi NONAKTIF (mode BEFORE)` di terminal): memoization (`React.memo`, `useMemo`, `AuthContext` memo, `expo-image` cache, tuning `FlatList`) dinonaktifkan untuk mengukur performa awal.
- **Saat titik tombol hijau** (`[PerfMode] Optimasi AKTIF (mode AFTER)` di terminal): seluruh optimasi langsung aktif secara real-time.
- Di layar hanya tampil angka `FPS` + tombol **Optimasi** (tanpa teks `BEFORE`/`AFTER` di layar), sedangkan di terminal Metro seluruh log otomatis diberi tag `[PerfRender][BEFORE]`/`[PerfRender][AFTER]` dan `[PerfProfiler][BEFORE]`/`[PerfProfiler][AFTER]`.

---

## 6. Tabel Perbandingan Sebelum vs Sesudah Optimasi

> Isi kolom di bawah dengan angka hasil pengukuran nyata dari perangkat uji Anda saat menjalankan Skenario Uji Baku.

| Metrik | Sebelum (`EXPO_PUBLIC_PERF_MODE=before`) | Sesudah (`EXPO_PUBLIC_PERF_MODE=after`) | Perubahan |
|---|---|---|---|
| **FPS** (Overlay / Dev Menu) | _isi hasil ukur_ | _isi hasil ukur_ | _isi selisih_ |
| **CPU (%)** (Android Studio Profiler) | _isi hasil ukur_ | _isi hasil ukur_ | _isi selisih_ |
| **RAM (MB)** (Android Studio Profiler) | _isi hasil ukur_ | _isi hasil ukur_ | _isi selisih_ |
| **Jumlah Render Komponen Utama** (`StudentHomeScreen` / `ItemCard`) | _isi hasil ukur_ | _isi hasil ukur_ | _isi selisih_ |
| **Ukuran Gambar Upload** (sebelum/sesudah `quality: 0.6`) | _isi hasil ukur_ | _isi hasil ukur_ | _isi selisih_ |

---

## 7. Skrip Demo 3–5 Menit (Pemetaan 7 Kriteria)

1. **Menit 0:00–0:40 — Kriteria 1 & 2 (Aplikasi dijalankan & Performa awal diukur)**
   - **Tunjukkan**: Jalankan `EXPO_PUBLIC_PERF_MODE=before` di HP fisik/emulator, login mahasiswa, buka Beranda (`home.tsx`).
   - **Ucapkan**: *"Ini aplikasi TemuIn dalam mode BEFORE sebelum optimasi. Sesuai prinsip measure before optimizing, kita ukur baseline dulu memakai skenario uji tetap: scroll katalog 2x dan buka-tutup detail 5x."*
2. **Menit 0:40–1:30 — Kriteria 3 (FPS, CPU, dan RAM ditampilkan)**
   - **Tunjukkan**: Overlay `PerfMonitor` (`FPS • BEFORE`) di pojok kanan atas layar + grafik CPU & Memory di **Android Studio Profiler**.
   - **Ucapkan**: *"Di layar tampil FPS real-time via requestAnimationFrame, dan di Android Studio Profiler terlihat penggunaan CPU serta RAM selama skenario scroll berjalan."*
3. **Menit 1:30–2:15 — Kriteria 4 (Komponen re-render diidentifikasi)**
   - **Tunjukkan**: Terminal Metro yang menampilkan log `[PerfRender]` dan `[PerfProfiler]`, serta flamegraph **React Native DevTools Profiler**.
   - **Ucapkan**: *"Dari profiling terlihat bottleneck-nya: `AuthContext` membuat objek `value` baru setiap render, `StudentHomeScreen` menghitung 5 filter array tanpa `useMemo`, `ItemCard` tidak di-memo sehingga semua kartu ikut re-render saat mengetik search, dan `SafeImage` belum memakai disk/memory cache."*
4. **Menit 2:15–3:15 — Kriteria 5 (Hasil optimasi rendering ditunjukkan)**
   - **Tunjukkan**: Jalankan `EXPO_PUBLIC_PERF_MODE=after`, ulangi skenario scroll & ketik search di Beranda, tunjukkan badge `FPS • AFTER` dan log `[PerfRender]` yang berkurang drastis.
   - **Ucapkan**: *"Sekarang di mode AFTER, `AuthContext` sudah di-`useMemo`, `ItemCard` memakai `React.memo`, handler & `renderItem` memakai `useCallback`, `FlatList` dituning (`windowSize=5`, `initialNumToRender=6`), query `items` dipaginasi `.range()`, dan gambar memakai `expo-image` cache `memory-disk` + kompresi `quality: 0.6`."*
5. **Menit 3:15–4:00 — Kriteria 6 (Resource cleanup didemonstrasikan)**
   - **Tunjukkan**: Buka-tutup detail item (`item/[id].tsx`) atau toggle layar sambil menunjuk grafik Memory di Android Studio Profiler dan log `[cleanup]` di terminal Metro.
   - **Ucapkan**: *"Untuk mencegah memory leak, seluruh listener (`onAuthStateChange`, `NetInfo`, `AppState`, `NotificationResponseReceivedListener`), channel Realtime Supabase, dan timer `setTimeout`/`requestAnimationFrame` dibersihkan di cleanup `useEffect`, terbukti dari log `[cleanup]` dan grafik RAM yang stabil."*
6. **Menit 4:00–4:30 — Kriteria 7 (Hasil sebelum/sesudah dibandingkan)**
   - **Tunjukkan**: Tabel Perbandingan Sebelum vs Sesudah pada `docs/PERFORMANCE_DEMO.md`.
   - **Ucapkan**: *"Ini ringkasan perbandingan metrik FPS, CPU, RAM, dan jumlah render sebelum vs sesudah optimasi."*

---

## 8. Daftar Tanya-Jawab Demo (Dosen / Asisten)

- **Apa itu bottleneck?**
  Bagian kode/komponen yang paling memperlambat eksekusi atau menghabiskan resource (CPU/RAM/JS thread) sehingga menurunkan FPS. Di TemuIn, bottleneck utamanya adalah re-render berantai dari `AuthContext` ke `StudentHomeScreen` dan seluruh `ItemCard`, serta decode gambar tanpa cache saat scroll.
- **Kapan memakai `React.memo`, `useMemo`, dan `useCallback`?**
  Hanya setelah profiling membuktikan ada re-render berulang atau komputasi mahal: `React.memo` untuk komponen list/presentasional (`ItemCard`) yang props-nya stabil; `useMemo` untuk hasil filter/agregasi array berat dan `value` Context; `useCallback` untuk fungsi handler/`renderItem` yang dikirim ke komponen ter-memo.
- **Apa itu memory leak dan contohnya di TemuIn?**
  Kondisi saat memori yang sudah tidak dipakai gagal dilepas oleh Garbage Collector karena masih ada referensi aktif. Contohnya di TemuIn sebelum diperbaiki: `setTimeout` navigasi di `NotificationContext` yang tidak di-`clearTimeout` saat unmount, serta async `fetchData` di `useItemsApi` dan `CampusDataContext` yang bisa memanggil `setState` setelah komponen unmount.
- **Kenapa cleanup di `useEffect` penting?**
  Karena komponen/layar di React Native bisa di-mount dan di-unmount berkali-kali saat navigasi. Tanpa fungsi `return () => { ... }`, listener, timer, dan subscription akan menumpuk di memori dan memicu warning atau kebocoran RAM.
- **Kenapa harus ukur dulu sebelum optimasi (*measure before optimizing*)?**
  Agar optimasi tepat sasaran pada bottleneck yang benar-benar terbukti oleh data (FPS, CPU, RAM, Profiler), bukan menebak-nebak atau memasang `React.memo` di semua tempat yang justru menambah overhead perbandingan props.

---

## 9. Checklist 7 Kriteria Sebelum Demo

- [x] 1. Aplikasi TemuIn dapat dijalankan di perangkat uji (`npm run start:dev`)
- [x] 2. Performa awal (baseline) siap diukur dengan skenario uji baku
- [x] 3. FPS (overlay `PerfMonitor`), CPU %, dan RAM (Android Studio Profiler) siap ditampilkan
- [x] 4. Komponen re-render teridentifikasi (`useRenderCount` & `DevProfiler`)
- [x] 5. Hasil optimasi rendering siap ditunjukkan via `EXPO_PUBLIC_PERF_MODE=before|after`
- [x] 6. Resource cleanup didemonstrasikan (`[cleanup]` log + grafik Memory stabil)
- [x] 7. Tabel perbandingan Sebelum vs Sesudah siap diisi dan dipaparkan
