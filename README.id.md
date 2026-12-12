<p align="center">
  <img src=".github/assets/banner.png" alt="Waku : Discord Co-op Webcam Isolator Overlay" width="100%">
</p>

<h1 align="center">Waku : Discord Co-op Webcam Isolator Overlay</h1>

<p align="center">
  <a href="https://kurohiko.id">kurohiko.id</a> ·
  <a href="https://ko-fi.com/kurohikoid">Donasi via Ko-fi</a> ·
  <a href="https://saweria.co/Kurohiko">Donasi via Saweria</a> ·
  <a href="https://kurohikotopup.com">Top up game di KurohikoTopUp</a>
</p>

<p align="center">
  <a href="README.md">English</a> · <b>Bahasa Indonesia</b>
</p>

---

Waku memotong kamera teman co-op dari jendela Discord, menyusunnya jadi satu tampilan, lalu mengirimnya ke OBS sebagai Browser Source. Frame menyala saat orangnya bicara.

## Fitur

- Capture jendela Discord, crop kamera tiap orang jadi frame sendiri, atur posisi dan ukurannya di kanvas 1920x1080.
- Deteksi bicara per frame:
  - **Official**: status bicara langsung dari aplikasi Discord lewat API resmi Discord. Paling akurat.
  - **Manual**: membaca outline hijau Discord di layar.
  - **Nonaktif**: frame tidak pernah menyala.
- Gaya tile: sudut, border, bayangan, label nama, efek bicara (naik, goyang, glow, gelembung), dan beberapa template siap pakai.
- Virtual frame dari gambar (PNG, JPG, GIF bergerak, WebP).
- **Party Voice**: frame mengikuti voice call Discord. Saat ada yang masuk atau keluar, Waku menambah atau menghapus frame-nya dan mengatur crop-nya.
- **Scene**: beberapa susunan, masing-masing dengan link OBS sendiri, jadi tiap scene OBS bisa menampilkan susunan berbeda.
- **Zona**: tandai area yang boleh atau tidak boleh ditempati frame (HUD game, kamera kamu), dan susunan otomatis akan menghindarinya.
- Preset susunan yang bisa difavoritkan dan dicari, susunan otomatis, pilih banyak frame dengan rata dan jarak, aksi massal, dan magnet.
- Shortcut global dan plugin Stream Deck untuk preset, template, susunan otomatis, scene, zona, label nama, Party Voice, deteksi bicara, dan urungkan.
- Popup update yang menampilkan apa saja yang baru sebelum kamu memasang.
- Tetap jalan di tray saat jendelanya ditutup.
- Bahasa Indonesia dan English.

## Kebutuhan

- Windows 10 atau 11 (64-bit)
- Aplikasi Discord desktop (atau aplikasi lain, lihat di bawah)
- OBS Studio

## Aplikasi lain

Waku dibuat untuk Discord, tapi capture dan crop bisa dipakai di jendela apa pun yang menampilkan webcam, termasuk tab browser.

| Aplikasi | Capture dan crop | Deteksi bicara |
|---|---|---|
| Discord | Ya | Official dan Manual |
| Fluxer | Ya | Manual seharusnya jalan (Fluxer juga memakai garis hijau), belum dites di panggilan sungguhan |
| Aplikasi lain (Zoom, Teams, Google Meet, ...) | Ya | Manual hanya jika aplikasinya memberi garis **hijau** di sekitar orang yang bicara |

Deteksi Official memakai API Discord, jadi hanya untuk Discord. Kalau aplikasinya menandai pembicara dengan warna lain, atur deteksi frame itu ke **Nonaktif**.

## Instal

1. Unduh `Waku-Setup-<versi>.exe` dari halaman [Releases](https://github.com/Kurohiko-id/Waku-Discord-Co-op-Webcam-Isolator-Overlay/releases).
2. Jalankan installer. Kalau muncul peringatan Windows SmartScreen, klik **More info** lalu **Run anyway** (installer belum ditandatangani).
3. Pilih bahasa, selesaikan instalasi, lalu buka Waku.

## Persiapan di Discord

- Pakai **Party Voice** Otomatis: nyalakan **Show Non-Video Participants** dan **Show My Own Camera**. Waku menghitung satu tile untuk tiap orang di call, termasuk kamu.
- Menaruh frame sendiri: matikan **Show Non-Video Participants** supaya grid hanya berisi kamera, dan hilangkan centang **Show My Own Camera** kalau tidak ingin ikut tampil.
- Jangan ganti tema atau ukuran jendela Discord saat live, karena crop bisa meleset.
- Perhatikan Streamer Mode, karena bisa mengubah posisi overlay Discord.

## Cara pakai

1. **Hubungkan ke OBS.** Di OBS tambahkan **Browser Source** berukuran 1920x1080. Klik **Salin link OBS** di ujung tab scene di atas kanvas, lalu tempel sebagai URL. Link itu milik scene yang sedang dibuka.
2. **Capture Discord.** Klik **Capture**, lalu pilih jendela Discord (bertanda *Discord*). Jangan minimize jendela Discord selama live. Jendela boleh tertutup jendela lain.
3. **Tambah frame.** Klik **Tambah frame**, atur kotak crop pas di kamera orangnya, beri nama, lalu **Simpan**. Ikon pensil di tile untuk mengedit lagi.
4. **Atur tampilan.** Geser dan ubah ukuran tile di kanvas. Tahan **Alt** sambil menarik sudut atau sisi untuk memotong tanpa mengubah skala. Pilih beberapa tile dengan Ctrl+klik untuk meratakan atau mengatur jaraknya. Pilih template di tab **Tampilan**.
5. **Pilih deteksi bicara.** Di popup edit frame, pilih **Nonaktif**, **Manual**, atau **Official**.
6. **Simpan preset.** Di tab **Preset**, simpan susunan sekarang. Tombol preset di bawah kanvas menerapkannya dalam satu klik.

Panduan singkat juga ada di tombol **?** di dalam aplikasi.

## Party Voice, scene, dan zona

- **Party Voice** (di bawah kanvas) mengatur crop frame mengikuti grid call Discord, jadi kamu tidak perlu crop tiap orang satu per satu.
  - **Otomatis** mengikuti voice call: jumlah frame, nama, dan status bicara diambil dari Discord. Butuh Discord Deteksi Suara tersambung (lihat di bawah).
  - **Manual**: pilih sendiri jumlah orang di call. **Kamera saya** memberi tahu Waku tile mana milikmu.
  - Ada yang share screen? Klik kanan avatarnya di strip Party Voice, lalu tandai sedang share screen, supaya urutan frame tetap benar.
  - **Kalibrasi** menandai area call kalau jendela Discord tidak maximize atau crop meleset.
- Susunan **Auto** di bawah kanvas menentukan cara frame disusun. **Bebas** membiarkan frame di tempatnya; orang masuk atau keluar hanya menambah atau mengurangi frame.
- **Scene** adalah tab di atas kanvas. Tiap scene punya susunan, zona, dan link OBS sendiri.
- **Zona**: klik **Edit zona**, lalu gambar area hijau (frame ditaruh di dalamnya) atau merah (frame menjauh).

## Deteksi bicara Official (opsional)

Mode ini memakai API resmi Discord, jadi tidak terganggu warna baju atau latar. Kamu perlu membuat aplikasi Discord sendiri sekali saja:

1. Buka [Discord Developer Portal](https://discord.com/developers/applications), klik **New Application**, lalu beri nama. Nama tidak boleh mengandung kata "discord".
2. Buka menu **OAuth2**, salin **Client ID**.
3. Klik **Reset Secret**, lalu salin **Client Secret**.
4. Di bagian **Redirects**, klik **Add Redirect**, isi `http://localhost`, lalu **Save Changes**.
5. Di Waku buka tab **Atur**, klik **Discord Deteksi Suara**, isi Client ID dan Client Secret, lalu **Simpan & sambungkan**.
6. Klik **Authorize** di popup yang muncul di Discord.

Setelah pill Discord di bar atas tersambung, buka popup edit frame, pilih **Official**, lalu pilih akun orangnya. Client Secret hanya disimpan di PC kamu dalam bentuk terenkripsi.

## Shortcut dan Stream Deck

Di tab **Atur → Shortcut dan Stream Deck** kamu bisa membuat shortcut global untuk ganti preset, template, susunan otomatis, dan scene, menyalakan atau mematikan zona, label nama, mode Party Voice, dan deteksi bicara, atau mengurungkan perubahan terakhir. Shortcut tetap berfungsi walau Waku tersembunyi di tray.

Klik **Pasang plugin Stream Deck** untuk memasang plugin-nya, atau pakai aksi **Hotkey** di Stream Deck dengan kombinasi yang sama.

## Masalah umum

| Masalah | Solusi |
|---|---|
| Tile di OBS hitam atau beku | Jendela Discord kemungkinan di-minimize. Tampilkan lagi jendelanya, atau klik **Capture** ulang. |
| Port sudah dipakai saat Waku dibuka | Pilih **Pakai port kosong lain**, lalu ganti URL Browser Source di OBS. Port bisa diubah lagi di tab **Atur**. |
| Crop meleset | Ukuran jendela Discord atau Streamer Mode berubah. Edit frame dan atur ulang crop-nya. |
| Deteksi Manual menyala terus | Baju, latar, atau green screen berwarna hijau. Geser kotak deteksi atau naikkan ambang di tab **Tampilan**, atau pakai mode **Official**. |
| Discord tidak tersambung | Pastikan aplikasi Discord desktop sedang terbuka, lalu klik pill Discord di bar atas untuk mencoba lagi. |

Untuk melaporkan bug, buka tab **Atur → Laporan bug**, klik **Salin info**, lalu tempel di [Issues](https://github.com/Kurohiko-id/Waku-Discord-Co-op-Webcam-Isolator-Overlay/issues). Laporan ini tidak berisi token atau secret Discord.

## Privasi

Halo, aku Kurohiko, VTuber sekaligus developer Waku. Aku sangat menghargai privasi kalian.

Supaya Waku bisa terus berkembang ke arah yang tepat, aku butuh beberapa data dasar: berapa orang yang menginstal Waku, fitur apa saja yang dipakai, dan sistem operasi apa yang kalian gunakan. Dari situ aku bisa melihat fitur mana yang sering dipakai dan layak ditingkatkan, dan fitur mana yang ternyata jarang dipakai.

Semua data ini **sepenuhnya anonim**. Aku tidak tahu siapa yang menginstal Waku, dan tidak tahu siapa yang memakai fitur apa.

**Yang dikirim:**

- ID acak yang dibuat saat Waku pertama kali dibuka. ID ini tidak terhubung ke akun, nama, atau perangkat kalian.
- Versi Waku, versi Windows, dan bahasa sistem.
- Negara, diperkirakan dari koneksi. Alamat IP tidak disimpan.
- Nama fitur yang aktif, misalnya mode bicara Official/Manual, frame gambar, jumlah frame, efek, dan Stream Deck. Tiap fitur dihitung paling banyak sekali sehari, jadi tidak ada catatan per klik.
- Pesan error kalau Waku mengalami masalah. Semua nama folder dibuang, yang tersisa hanya nama file dan nomor baris.

**Yang tidak pernah dikirim:** akun dan token Discord, nama teman, nama frame, isi layout dan preset, gambar unggahan, tangkapan layar, dan video.

Data dikirim ke server milikku sendiri (`dash.kurohiko.id`), tidak dijual, dan tidak dibagikan ke pihak lain. Kode pengirimnya terbuka di [`electron/stats.js`](electron/stats.js) dan [`electron/kuro-stats.cjs`](electron/kuro-stats.cjs). Kalau tetap tidak ingin mengirim apa pun, blokir `dash.kurohiko.id` di firewall atau file hosts. Waku tetap berjalan normal.

## Data dan uninstall

Pengaturan, layout, preset, dan gambar unggahan disimpan di `%APPDATA%\Waku`. Uninstall lewat **Settings → Apps** di Windows. Folder data tidak ikut terhapus, jadi hapus manual kalau ingin bersih total.

## Build dari source

Butuh Node.js 20 atau lebih baru.

```
npm install
npm run app      # jalankan aplikasi (mode dev)
npm test         # jalankan tes
npm run dist     # buat installer di dist/
```

## Lisensi

[MIT](LICENSE) © 2026 Kurohiko

---

Font di `public/fonts` (Baloo 2, Barlow, Barlow Semi Condensed) memakai SIL Open Font License 1.1.
