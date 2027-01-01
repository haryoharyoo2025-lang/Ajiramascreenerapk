# Ajirama Screener

Aplikasi web screener saham BEI yang responsif untuk Android dan desktop.


## Pembaruan aplikasi: master emiten dan detail chart
- Master emiten sekarang dibaca dari `data/idx-tickers.csv`, terpisah dari cache harga. Pengguna dapat mencari seluruh kode pada file master dan menelusuri daftar bertahap.
- Klik emiten akan mencoba mengambil candle terbaru melalui provider yang tersedia. Jika gagal, aplikasi hanya memakai cache historis yang memang ada dan memberi label tanggal/sumber; bila tidak ada cache, harga tidak direkayasa.
- Cache analisis saat ini hanya mencakup sebagian master ticker. Pada saat perubahan ini dibuat: 951 baris emiten pada CSV (termasuk kode unik yang valid) dan 700 entri cache dari tujuh berkas.
- Candle cache yang tersimpan saat ini hanya memiliki OHLC dan tanggal, tanpa volume. Karena itu chart tidak lagi menggambar volume palsu bernilai nol; panel volume akan menyatakan tidak tersedia sampai provider OHLCV menyuplai volume.
- Master CSV adalah snapshot statis, bukan sinkronisasi otomatis dari BEI. File ini tidak boleh dianggap sebagai daftar resmi terkini; perlu pembaruan dan validasi berkala terhadap direktori BEI. Tanggal pencatatan paling akhir yang ditemukan di snapshot: 2025-01-13T00:00:00.
- Harga cache bertanggal 30 Dec 2026, 20:30 WIB; ini bukan real-time. Untuk akurasi berkelanjutan, gunakan feed berlisensi/terverifikasi dan pastikan izin distribusi data sesuai ketentuan penyedia.

## Menjalankan
- GitHub Pages: aktifkan Pages dari branch `main`, folder `/root` atau workflow GitHub Actions yang tersedia.
- Buka URL Pages dari browser HP.
- Impor CSV daftar ticker (kolom pertama berisi kode saham; baris header disarankan).
- Tekan **Analisis daftar**.

## Sistem sumber data bertingkat (failover)
Aplikasi sekarang mencoba sumber berdasarkan ketersediaan kunci API:
1. **Arthara API (opsional, prioritas)** — harga harian EOD BEI dari endpoint `/v1/prices/daily`. Paket Sandbox menyediakan 100 request gratis tanpa kedaluwarsa menurut dokumentasi penyedia. Kuota terbatas, jadi gunakan untuk uji atau ticker pilihan; bukan untuk memindai ratusan emiten setiap kali.
2. **DataCedar API (opsional, cadangan)** — memerlukan API key. Paket gratis yang dipublikasikan menyediakan sampai satu tahun data harian dan tujuh hari data menit; batas paket dapat berubah.
3. **Yahoo Finance Chart (fallback terakhir)** — tanpa API key, tetapi endpoint tidak resmi; dapat berubah, gagal CORS, tertunda, atau tidak lengkap.

Jika sumber berprioritas gagal atau tidak memberikan setidaknya 30 candle OHLCV valid, aplikasi otomatis mencoba sumber berikutnya. Sumber yang berhasil dicatat pada detail emiten. Kunci API hanya berada di memori sesi browser dan tidak disimpan ke GitHub/local storage. Jangan membagikan kunci API.

**Google Finance:** Google tidak menyediakan API publik resmi yang stabil untuk data saham; karena itu tidak dipasang sebagai provider langsung. Scraping Google Finance tidak layak dijadikan sumber otomatis yang andal.

**BEI resmi:** BEI menyediakan produk data pasar resmi melalui layanan berlisensi. Data real-time, delayed, dan EOD untuk distribusi aplikasi dapat memerlukan lisensi/biaya. Halaman publik dan publikasi BEI dapat dipakai sebagai rujukan verifikasi manual, bukan diasumsikan sebagai API gratis yang stabil.

## Data dan batasan akurasi
- Aplikasi ini bukan feed real-time resmi BEI.
- Emiten yang gagal diambil atau tidak memiliki minimal 30 candle valid tidak ditampilkan sebagai hasil.
- Perbedaan penyesuaian stock split/dividen antarprovider dapat menghasilkan candle/harga historis berbeda. Perbandingan lintas sumber harus dilakukan sebelum dipakai untuk keputusan.
- Radar Paus, Big Money, Smart Money, dan Distribusi masih klasifikasi estimasi harga-volume. Ini bukan identitas bandar, broker summary, transaksi institusi, atau bukti aliran order.
- Skor teknikal adalah skor heuristik, bukan probabilitas keuntungan dan bukan rekomendasi beli/jual.
- Daftar seluruh emiten BEI perlu diimpor dari file ticker master yang diperbarui dan diverifikasi. Daftar contoh bukan seluruh emiten.

## Metode screener
- High Volume Breakout: volume hari terakhir >= 2x rata-rata 20 hari dan close > EMA20.
- Rebound Bullish: close > EMA20 > EMA50 dan RSI 14 berada pada 45–70.
- RSI Oversold: RSI 14 < 30.
- Reversal awal: close > EMA20 tetapi EMA20 masih di bawah EMA50.
- Big Money estimate: volume >= 3x rata-rata 20 hari.
- Smart Money estimate: volume >= 1,5x, candle naik, perubahan harian positif, dan close > EMA20.
- Distribusi estimate: volume >= 1,5x, candle turun, dan perubahan harian negatif.
- Radar Paus estimate: volume >= 3x dan rasio body/range candle >= 0,45.

## Catatan implementasi
- Semua perhitungan indikator dilakukan di browser berdasarkan candle provider yang terpilih.
- Kunci API yang dimasukkan pada kolom provider hanya hidup selama tab/sesi browser aktif.
- Browser harus mengizinkan koneksi lintas situs (CORS) dari provider. Jika provider memblokir CORS, fallback otomatis akan berjalan.
- Pemindaian massal bisa menghabiskan kuota API; untuk Arthara Sandbox, prioritaskan ticker pilihan dan gunakan Yahoo/DataCedar sebagai sumber cadangan.

## Roadmap validasi
1. Uji koneksi/CORS dan bentuk response API dari perangkat Android.
2. Bandingkan OHLCV beberapa ticker dengan data broker/aplikasi resmi pada tanggal yang sama.
3. Tambahkan cache dan pembatasan request agar kuota tidak cepat habis.
4. Integrasikan broker summary, foreign flow dan fundamental hanya jika kuota serta lisensi provider mengizinkan.
5. Uji indikator terhadap data historis dan penanganan corporate action.


## Memperbarui daftar emiten dari BEI di HP
- Buka halaman resmi [Daftar Saham BEI](https://block.idx.id/id/data-pasar/data-saham/daftar-saham/) lalu unduh daftar emiten.
- Jika hasil unduhan berupa Excel, buka di aplikasi spreadsheet dan simpan/ekspor sebagai CSV dengan header kolom kode (misalnya `Kode` atau `Code`) dan nama perusahaan (misalnya `Nama Perusahaan` atau `Name`).
- Di Ajirama, tekan **Impor daftar BEI (CSV)** lalu pilih file CSV tersebut.
- Daftar akan digabungkan dengan master bawaan dan disimpan di penyimpanan browser pada HP yang sama. Untuk perangkat/browser lain, impor perlu diulang.
- Impor hanya memperbarui direktori kode/nama. Ini tidak mengunduh data harga, volume, laporan keuangan, atau broker summary untuk semua emiten.
- Jangan menganggap jumlah kode impor sebagai bukti seluruhnya aktif. Periksa status pencatatan di sumber resmi BEI.

## Professional technical chart integration

The issuer detail screen now includes the ANALISA-derived AJIRAMA PRO chart engine in `technical-pro.js`. It consumes the same validated OHLCV bars already loaded by Ajirama (live fetch or clearly labelled local cache), so it does not generate synthetic prices or replace the screener's data pipeline.

Features include candlesticks, volume, daily/weekly/monthly aggregation, SMA 20/50/200, EMA 20, Bollinger Bands, VWAP, RSI, MACD, Stochastic, Aroon, and available support/resistance/stop-loss/take-profit levels. Intraday intervals require an intraday-capable data provider; the current chart uses the intervals available in the existing Ajirama OHLCV feed.

## AJIRAMA SCREENER PRO — new market-structure engine
The integration branch includes a deterministic OHLCV intelligence module in `ajirama-intelligence.js`. It validates candle geometry, calculates SMA/RSI/ATR, identifies confirmed swing-based BOS/CHoCH and EQH/EQL candidates, flags simple triangle/range-contraction candidates, and displays a rule-based score with ATR reference levels in the issuer detail view.

Run its unit tests with:

```bash
npm run test:intelligence
```

These are technical-analysis candidates, not guaranteed patterns or predictions. Volume confirmation is disabled if the candle series lacks complete volume. Price-volume radar is not broker-summary data. This branch still requires a licensed/authorized market-data provider for production real-time use, broader pattern fixtures, Android/device QA, and the remaining fundamental, backtesting, alert and scheduled-refresh modules.
