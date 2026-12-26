# win-money — Aplikasi Pencatat Keuangan Web Responsif

Aplikasi web pencatat keuangan pribadi bergaya pastel imut dan responsif yang terinspirasi dari **Money+**, lengkap dengan **halaman Login & Daftar Akun**, **kustomisasi nama pemilik/dompet/anggota**, **kalkulator bawaan**, **diagram donat interaktif**, serta **ekspor Excel (.xlsx) rapi & PDF (.pdf)** yang bekerja secara lokal (*offline-ready*).

## Fitur Utama

1. **Halaman Login & Keamanan Akun**
   - Login, Daftar Akun Baru (dengan kustomisasi Nama Pemilik), dan Masuk Cepat Akun Demo (`demo` / `demo123`).
   - Enkripsi password **SHA-256 + random salt** (tidak menyimpan password teks biasa).
   - Isolasi data per akun pengguna di browser, proteksi *brute-force* (kunci sementara 30 detik setelah 5x salah), dan fitur ubah profil / ganti password di menu **Lainnya**.
2. **Buku Kas (`Buku kas`)**
   - Multi-buku kas, ringkasan saldo bulanan + grafik *sparkline*, daftar transaksi harian yang dapat diciutkan, pencarian cepat, mode Detail/Ringkas, **Kalender Keuangan**, dan **Tagihan Berulang**.
3. **Dompet (`Dompet`)**
   - Ringkasan **Aset Bersih**, **Aset**, dan **Hutang** dengan **Mode Privasi (`****`)**.
   - Pengelompokan dompet (`Tunai`, `Rekening Bank`, `E-Wallet`, `Tabungan`, `Kartu Kredit / Hutang`), edit saldo langsung, multi-mata uang dengan konversi otomatis (`IDR`, `USD`, `SGD`, `MYR`, `JPY`), serta **Transfer Antar Akun**.
4. **Analisis (`Analisis`)**
   - Tab **Pengeluaran**, **Penghasilan**, dan **Anggaran (Budget Master)**.
   - **Diagram Donat Interaktif yang Dapat Diputar** (*Seret diagram untuk memutar*) dengan lencana ikon kategori anti-tumpuk.
5. **Ekspor Laporan Rapi (Excel `.xlsx` & PDF `.pdf`)**
   - **Excel (`.xlsx`)**: Workbook 3 lembar (*Ringkasan*, *Daftar Transaksi* dengan header pink, filter otomatis, format mata uang, dan rumus `SUM`, serta *Dompet & Saldo*), ditambah proteksi *formula injection*.
   - **PDF (`.pdf`)**: Laporan ber-kop `win-money` lengkap dengan kartu KPI, rincian kategori, tabel transaksi berwarna, ringkasan dompet, dan nomor halaman.
6. **Lainnya (`Lainnya`)**
   - Edit Profil & Ganti Password, 6 **Tema Warna Pastel**, **Tabungan Impian**, Kelola Kategori Kustom, Kelola Anggota (Custom Nama), serta Backup/Pulihkan **JSON** tervalidasi.

## Cara Menjalankan

1. Klik dua kali file **`jalankan-server.bat`**, atau jalankan di terminal:
   ```powershell
   python -m http.server 8090
   ```
2. Buka `http://localhost:8090` di browser.
