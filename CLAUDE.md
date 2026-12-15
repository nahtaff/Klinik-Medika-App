# CLAUDE.md — Klinik Medika App

Panduan kerja untuk Claude Code pada project ini. Baca sebelum menulis atau mereview kode.

---

## Konteks

Ini aplikasi skripsi: PWA manajemen layanan pasien untuk Klinik Metro Medika, dibangun dengan pendekatan User-Centered Design. Spesifikasinya Bab 4 skripsi (Tabel 4.3 FR, Tabel 4.4 NFR, Tabel 4.6–4.15 skenario use case). Dokumen ini adalah sumber kebenaran untuk keputusan teknis.

**Tiga aktor, satu aplikasi:**
- **Pengunjung:** tanpa login. Beranda, Jadwal, Layanan, FAQ, WhatsApp.
- **Pasien:** pengunjung yang masuk dengan OTP nomor HP. Daftar kunjungan, Status, Akun.
- **Admin:** staf klinik, masuk dengan email + kata sandi di `/admin`. Kelola pendaftaran, jadwal, layanan, rekam medis.

**Stack (sudah final, jangan diganti):**
- Next.js (App Router) + TypeScript
- Tailwind CSS
- Firebase: Firestore, Authentication (Phone OTP untuk pasien, email/kata sandi untuk admin), Cloud Messaging (FCM). Admin SDK di server.
- Serwist untuk service worker
- Deploy: Vercel. Paket Firebase **Spark** (tanpa billing): tidak ada Cloud Functions, OTP ke nomor asli tidak terkirim (pengujian pakai nomor uji Firebase).

---

## Cara kerja yang diharapkan

- **Clean & maintainable.** Ikuti best practice React/Next.js. Kalau ada pilihan desain yang berdampak (server vs client component, struktur data, pola fetch), jelaskan trade-off-nya, jangan diam-diam pilih.
- **Jangan over-engineer.** Solusi paling sederhana yang benar-benar jalan. Stdlib atau fitur bawaan dulu sebelum nambah dependency. Satu baris sebelum lima puluh. Kalau ragu sebuah abstraksi perlu, berarti belum perlu.
- **Tampilan tetap.** Halaman baru memakai pola yang sudah ada (`Card`, `StatusStates`, kelas lebar konten, token warna). Jangan redesign halaman yang sudah jalan.
- **Baca vs tulis.**
  - Halaman publik (Beranda, Jadwal, Layanan, FAQ) adalah Server Component yang membaca Firestore di server dengan ISR (`revalidate = 60`, diatur sekali di `app/layout.tsx`): konten ada di HTML sehingga LCP cepat dan halaman offline tetap berisi.
  - Data pribadi (pendaftaran pasien, data admin) dibaca di browser lewat Firebase SDK dan dijaga Security Rules.
  - **Semua penulisan lewat server** (Server Action/Route Handler + Admin SDK) yang memverifikasi ID token. Client tidak pernah menulis langsung ke Firestore (`write: false` di semua rules).
  - Apa pun yang bergantung pada "hari ini" dihitung di WIB (`lib/hari.ts`) dan diperbarui lagi di browser (`components/HariIni.tsx`).
- **Tanpa state manager global.** Pakai React state (useState/useReducer). Jangan pasang Redux/Zustand kecuali nanti benar-benar terbukti kurang.
- **Cek dokumentasi** Next.js (`node_modules/next/dist/docs/`), Serwist, dan Firebase sebelum memakai API yang bisa berubah.
- **Tantang asumsi.** Kalau ada yang salah atau berisiko di permintaan, bilang. Jelaskan alasan (WHY), bukan cuma hasil (WHAT).
- **Hormati scope.** Jangan bangun apa pun di luar Bab 4. Kalau kepikiran fitur tambahan, tawarkan dulu. Penyimpangan dari Bab 4 dicatat di `docs/CATATAN-UNTUK-SKRIPSI.md` (file lokal, tidak di-push).
- **Kode, bukan teks skripsi.** Jangan menulis paragraf bab. Hasil uji (black-box, Lighthouse, SUS) hanya dicatat dari pengujian nyata; yang belum ada ditulis `[MENUNGGU DATA]`.
- **Bahasa.** Komentar kode dan penamaan boleh Inggris. Teks UI pakai Bahasa Indonesia.

## Review kode

Saat mereview: cek kesesuaian dengan acceptance criteria di bawah, keamanan (akses per peran, rekam medis hanya admin, verifikasi token di setiap Server Action), penanganan empty state & error, dan apakah ada over-engineering yang bisa disederhanakan. Beri pushback langsung kalau ada yang off.

---

## Batasan (jangan dibangun)

Pembayaran, tarif layanan, integrasi BPJS, telekonsultasi, rekam medis yang bisa dilihat pasien, pendaftaran akun admin dari aplikasi (akun admin dibuat di Firebase Console), input rekam medis oleh dokter langsung (dokter bukan aktor; admin yang menginput). Data klinik (`contact_info`) dan FAQ tetap diubah lewat Firebase Console.

---

## Data model (Firestore)

```
users/{uid}                       # ADMIN, uid = Firebase Auth UID (email)
  nama: string
  peran: "admin"                  # diisi manual di Console

users/{+62...}                    # PASIEN, ID = nomor HP E.164
  nama: string
  nomor_telepon: string
  created_at: timestamp
  fcm_tokens: array<string>

doctors/{doctorId}
  nama, spesialisasi, foto_url: string
  jadwal_praktik: array<{ hari, jam_mulai, jam_selesai }>
  tanggal_berhalangan: array<string>      # "YYYY-MM-DD"

services/{serviceId}
  nama: string                    # wajib
  deskripsi, keterangan: string
  aktif: boolean
  urutan: number

registrations/{id}
  nomor_telepon: string           # pemilik (E.164), diambil dari token, bukan dari form
  nama_pasien: string
  dokter_id: string
  tanggal: string                 # "YYYY-MM-DD" (WIB)
  keluhan: string
  status: "menunggu" | "dikonfirmasi" | "ditolak" | "selesai"
  nomor_antrean: number           # ada setelah dikonfirmasi
  alasan_penolakan: string        # ada bila ditolak
  sumber: "aplikasi" | "langsung"
  created_at, updated_at: timestamp

medical_records/{id}              # HANYA ADMIN
  pendaftaran_id: string
  nomor_telepon, nama_pasien, dokter_id, tanggal: string
  keluhan, diagnosis, resep_obat, catatan: string    # diagnosis wajib
  updated_by: string (uid admin)
  updated_at: timestamp

config_faq/{faqId}
  pertanyaan, jawaban, kategori: string
  urutan: number

contact_info/{docId}              # satu dokumen
  nama_klinik, alamat, nomor_whatsapp, nomor_telepon: string
  link_maps: string               # opsional
  jam_operasional: map
```

- Pasien diidentifikasi lewat nomor HP supaya pasien yang didaftarkan admin (datang langsung) otomatis tersambung saat nanti masuk dengan OTP.
- Nomor antrean = nomor terbesar untuk dokter + tanggal itu + 1, dihitung di dalam transaksi server. Tidak ada koleksi penghitung.
- Satu pendaftaran aktif (`menunggu`/`dikonfirmasi`) per pasien + dokter + tanggal, dicek di transaksi server.

---

## Security Rules (WAJIB, jangan disederhanakan)

Sumbernya `firestore.rules` di root repo, dipublikasikan ke Firebase Console. Prinsip:
- Semua koleksi `write: false` untuk client. Penulisan hanya lewat Admin SDK di server.
- Pasien hanya membaca `users/{nomornya}` dan `registrations` dengan `nomor_telepon == request.auth.token.phone_number`.
- `medical_records` hanya dibaca admin (`users/{uid}.peran == "admin"`).
- `doctors`, `services`, `config_faq`, `contact_info` dapat dibaca publik.

---

## Fitur & acceptance criteria (ringkas dari Tabel 4.3)

- **FR-01 Beranda:** nama klinik, alamat, kontak, jam operasional dari `contact_info`; ringkasan layanan dari `services` tertaut ke halaman Layanan. Field kosong tidak dirender.
- **FR-02 Layanan:** layanan `aktif` saja, nama + deskripsi + keterangan, halaman detail. Tanpa tarif. Kosong → empty state.
- **FR-03 Jadwal:** nama, spesialisasi, hari & jam praktik, status per hari (Tersedia/Tutup/Berhalangan per tanggal). Jadwal kosong → tidak galat.
- **FR-04 FAQ:** per kategori, urut `urutan`, accordion. Kosong → empty state.
- **FR-05 WhatsApp:** tombol mengambang di halaman pengunjung & pasien (tidak di panel admin), nomor dari `contact_info`.
- **FR-06 OTP pasien:** nomor 08…/+62… diterima, kosong/berhuruf ditolak tanpa kirim OTP; kode 6 digit; masuk pertama isi nama lengkap; kembali ke halaman yang dipilih; Daftar/Status/Akun hanya dengan sesi; Keluar mengakhiri sesi. reCAPTCHA/rate limit bawaan Firebase jangan dimatikan.
- **FR-07 Daftar:** dokter, tanggal (hanya hari praktik, bukan lampau, bukan berhalangan), keluhan wajib; status awal `menunggu`; tolak pendaftaran ganda.
- **FR-08 Status:** pendaftaran milik pasien, urut tanggal terdekat; nomor antrean bila dikonfirmasi; alasan bila ditolak; notifikasi push saat status berubah.
- **FR-09 Admin login:** email + kata sandi; hanya akun `peran: "admin"`; pasien yang membuka `/admin` dialihkan.
- **FR-10 Kelola pendaftaran:** konfirmasi (nomor antrean unik), tolak (alasan wajib), pasien datang langsung (nama + nomor HP, langsung dikonfirmasi, tanpa data ganda), tandai Selesai (hanya dari dikonfirmasi), tombol WhatsApp ke pasien.
- **FR-11 Kelola jadwal:** tambah/ubah/hapus jadwal praktik (jam selesai > jam mulai), tandai tanggal berhalangan.
- **FR-12 Kelola layanan:** tambah/ubah/nonaktifkan (tidak dihapus); nama wajib.
- **FR-13 Rekam medis:** untuk pendaftaran `selesai`; tanggal & dokter dari pendaftaran; diagnosis wajib; hanya admin.

## Target non-fungsional (Tabel 4.4)

- NFR-01 installable & standalone. NFR-02 mobile-first. NFR-03 Lighthouse Performance ≥ 80 (mobile). NFR-06 Accessibility ≥ 80. NFR-07 halaman utama terbuka luring + terima push.
- NFR-04 akses per peran (lihat Security Rules). NFR-05 Next.js + Firebase.
- Kode panel admin tidak boleh ikut termuat di halaman pasien.
- Data pribadi (pendaftaran, rekam medis, halaman Daftar/Status/Akun/admin) tidak pernah di-cache service worker.
- Aksesibilitas dasar: kontras cukup, alt text, label form, urutan fokus wajar. Jangan diskip.

---

## Acuan visual

Wireframe Bab 4 (Gambar 4.3–4.10) untuk susunan halaman baru; tampilan mengikuti halaman yang sudah ada. Warna utama teal `#0EA5A4` (token `--brand`), hanya untuk grafis besar seperti logo: kontrasnya cuma 3.03:1 di atas putih. Teks dan tombol memakai teal yang sama tapi lebih gelap, `#0f766e` (token `--primary`, 5.47:1). Font Plus Jakarta Sans (heading) / Inter (body).

---

## Catatan penting

- Empty state & error handling adalah bagian dari acceptance, bukan tambahan.
- Data dummy dipakai untuk development & testing, bukan data pasien sungguhan.
- Jangan menyentuh reCAPTCHA/rate limit bawaan Firebase Phone Auth.
- Kunci service account hanya di env server (Vercel), tidak pernah di kode atau `NEXT_PUBLIC_*`.
