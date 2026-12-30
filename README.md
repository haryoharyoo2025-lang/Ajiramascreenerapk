# Ajirama Screener

Aplikasi web screener saham BEI yang responsif untuk Android dan desktop.

## Menjalankan
- GitHub Pages: aktifkan Pages dari branch `main`, folder `/root`.
- Buka URL Pages dari browser HP.
- Impor CSV daftar ticker (kolom pertama berisi kode saham; baris header disarankan).
- Tekan **Analisis daftar**.

## Data dan batasan akurasi
- OHLCV diambil dari Yahoo Finance Chart endpoint untuk simbol `TICKER.JK`. Ini sumber gratis tidak resmi; ketersediaan, CORS, kelengkapan, penyesuaian aksi korporasi, dan keterlambatan data dapat berubah.
- Emiten yang gagal diambil atau tidak memiliki minimal 30 candle valid tidak ditampilkan sebagai hasil.
- Jangan menganggap data sebagai feed resmi BEI real-time.
- Radar Paus, Big Money, Smart Money, dan Distribusi adalah klasifikasi estimasi dari harga-volume harian. Ini bukan broker summary, identitas bandar, transaksi institusi, atau aliran order.
- Skor teknikal adalah skor heuristik yang transparan, bukan probabilitas keuntungan dan bukan rekomendasi beli/jual.
- Daftar seluruh emiten BEI perlu diimpor dari file ticker master yang diperbarui dan diverifikasi. Aplikasi tidak mengarang daftar 700 emiten.

## Metode saat ini
- High Volume Breakout: volume hari terakhir >= 2x rata-rata 20 hari dan close > EMA20.
- Rebound Bullish: close > EMA20 > EMA50 dan RSI 14 berada pada 45–70.
- RSI Oversold: RSI 14 < 30.
- Reversal awal: close > EMA20 tetapi EMA20 masih di bawah EMA50.
- Big Money estimate: volume >= 3x rata-rata 20 hari.
- Smart Money estimate: volume >= 1,5x, candle naik, perubahan harian positif, dan close > EMA20.
- Distribusi estimate: volume >= 1,5x, candle turun, dan perubahan harian negatif.
- Radar Paus estimate: volume >= 3x dan rasio body/range candle >= 0,45.

## Roadmap sebelum dipakai untuk keputusan investasi
1. Verifikasi sumber data yang konsisten untuk seluruh emiten BEI dan dokumentasikan timestamp.
2. Tambahkan pengujian indikator terhadap data historis dan penanganan corporate action.
3. Integrasikan data fundamental, laporan keuangan, broker summary dan foreign flow hanya dari sumber yang benar-benar menyediakan data tersebut.
4. Validasi hasil di beberapa hari perdagangan dan bandingkan dengan sumber resmi.
