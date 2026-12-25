# Desa Hijrah · Quran Bercerita

Web desa 3D low-poly: "Satu kebaikan, desa makin bercahaya."
HTML, CSS, JavaScript murni, dan Three.js 0.188.0 (tersimpan di `lib/`, jangan diperbarui sembarangan).

## Menjalankan di laptop

Halaman tidak bisa dibuka dengan klik dua kali `index.html`. Jalankan server lokal dari folder ini:

```powershell
python -m http.server 8000
```

Lalu buka `http://localhost:8000`. Tekan `Ctrl+C` di terminal untuk berhenti.
Untuk mencoba di HP pada Wi-Fi yang sama, cari "IPv4 Address" lewat `ipconfig`, lalu buka `http://ANGKA-ITU:8000`.

## Mengubah isi

Semua isi ada di folder `data/`. Tidak perlu menyentuh kode.

**Video baru masuk sendiri.** Setiap 20 menit server desa melihat daftar video publik channel di YouTube. Video baru muncul di Rumah Cerita, Papan Kabar, dan Studio tanpa mengubah berkas apa pun.

- Channelnya ditentukan `idChannel` di `data/konfigurasi.json`. Tagar di judul dibuang.
- Video yang dihapus atau disembunyikan ikut hilang dari desa.
- Saat laptop mati, pengunjung lama melihat daftar terakhir yang diterimanya, dan pengunjung baru melihat isi `data/video.json`.
- Soal tidak dibuat otomatis, karena harus diperiksa dulu dari sumbernya.

**Menulis video sendiri** (`data/video.json`) hanya perlu untuk memberi `series`, memasangkan soal, atau merapikan judul. Hanya link `https` dari youtube.com atau youtu.be yang diterima.

```json
{ "id": "nuh-1", "judul": "Judul video", "youtubeUrl": "https://youtu.be/KODE", "tanggal": "2026-12-31", "series": "Kisah Nabi Nuh" }
```

`series` boleh dihapus untuk cerita lepas. Urutan episode mengikuti urutan di berkas ini. `tanggal` adalah tanggal tayang.

**Mengatur cerita minggu ini** (`data/cerita.json`). Ceritanya berganti tiap Senin sesuai urutan, lalu berulang.
`video` berisi id dari `video.json`. Tambahkan `mulai` untuk menampilkan satu cerita pada minggu tertentu (mendahului giliran).

```json
{ "id": "nuh", "judul": "Kapal Nabi Nuh", "video": ["nuh-1", "nuh-2"], "mulai": "2027-01-04" }
```

**Menambah pertanyaan kisah** (`data/soal.json`). `jawaban` adalah nomor urut pilihan yang benar, mulai dari 1.
`video` adalah id video tempat jawabannya diceritakan. Soal harian diambil dari cerita minggu ini, urut dari Senin. Siapkan 7 soal untuk tiap cerita; kalau kurang, soalnya berulang.

```json
{ "id": "q11", "tanya": "Tulis pertanyaan", "pilihan": ["Satu", "Dua", "Tiga"], "jawaban": 2, "penjelasan": "Penjelasan singkat.", "sumber": "Nama sumber", "video": "nuh-1" }
```

**Menambah studi kasus** (`data/soal-sulit.json`). Bentuknya sama, tanpa `video`. Berganti tiap hari, urut dari atas. Isi `sumber` hanya dengan rujukan yang sudah diperiksa.

```json
{ "id": "s14", "tanya": "Tulis kasusnya", "pilihan": ["Satu", "Dua", "Tiga"], "jawaban": 1, "penjelasan": "Penjelasan singkat.", "sumber": "QS. Nama Surah: ayat" }
```

**Menambah sapaan harian** (`data/sapaan.json`). `belum` adalah pesan lembut saat pengunjung memilih "Belum".

```json
{ "id": "s8", "tanya": "Sudah ... hari ini?", "teks": "Kalimat pendek.", "belum": "Tidak apa-apa, ..." }
```

**Gambar saat link dibagikan** ada di `gambar/kartu.jpg` (1200 × 630), dan ikon aplikasi di `gambar/ikon-*.png`. Kalau alamat web berubah, ubah juga alamat `og:` di `index.html`.

**Menulis di Papan Kabar** (`data/kabar.json`). Tampil mulai `tanggal`. `sampai` boleh dihapus kalau kabarnya tidak punya batas waktu. Video baru dan kemajuan proyek diumumkan sendiri.

```json
{ "id": "k2", "judul": "Judul kabar", "teks": "Isi kabar.", "tanggal": "2026-12-31", "sampai": "2027-01-07" }
```

**Jam kumpul desa** ada di `data/konfigurasi.json` (`jamKumpul`), selalu dalam WIB. Hapus bagian itu kalau tidak dipakai.

**Pengingat salat, doa, link channel** ada di `data/konfigurasi.json`.

**Harga rumah, barang Pasar, proyek bersama, nama warga, dan letak kambing** ada di `js/pilihan.js`. **Profesi, resep, harga barang, tenaga, batas lapak, dan poin lomba** ada di `js/usaha.js`. Setelah mengubah salah satunya, nyalakan ulang server.

## Aturan permainan

- Bahan bangunan paling banyak 3 sehari: misi cerita, rawat kebun, bantu warga.
- Bahan misi cerita didapat dari jawaban yang benar, bukan dari membuka video. Menonton tidak wajib.
- Gubuk > rumah kayu (6) > rumah bata (15) > lantai dua (30). Kalau tiga kegiatan selesai setiap hari, lantai dua jadi di hari ke-18.
- Tiap kegiatan juga memberi 5 koin. Menyapa warga yang sedang online memberi 2 koin, sekali sehari.
- Studi kasus memberi 10 koin kalau benar, sekali sehari.
- Koin dipakai di Pasar untuk barang rumah dan berdagang. Koin tidak dijual dan tidak bisa ditukar uang.
- Profesi: petani, nelayan, tukang kayu, pandai besi. Memilih pertama kali gratis, menggantinya 30 koin. Tiap warga hanya bisa bekerja di tempat profesinya (petani: Sawah; nelayan: Dermaga dan Pantai Mutiara; tukang kayu: Hutan; pandai besi: Tambang). Barang lainnya dibeli di Pasar, supaya hasil semua pekerjaan berputar.
- Rumah admin tidak dibatasi: semua tempat kerja dan resep terbuka, ganti profesi gratis, dan tenaga, rakitan, serta pesanan kurir tidak berkurang. Batas sumbangan lomba tetap berlaku supaya lombanya adil.
- Padi, ikan, kayu, dan bijih juga dijual pedagang desa seharga 3 koin (dibeli dari warga 1 koin), supaya warga tidak buntu saat belum ada yang menjual. Harga lapak yang wajar ada di antaranya.
- Tenaga 10 sehari. Menekan tepat di bagian hijau menambah 1 hasil.
- Tingkat keahlian: Pemula, Terampil (30), Mahir (100), Ahli (220), Empu (400). Naik dari bekerja di tempat profesinya dan membuat barang. Tiap tingkat menambah hasil kerja sedikit. Hanya terlihat oleh pemiliknya.
- Kurir desa: 5 pesanan sehari, upah 4 koin, ditambah 3 kalau sampai dalam 25 detik. Terlambat tidak dihukum. Tujuannya dipilih server.
- Desa berganti pagi, siang, sore, dan malam. Satu hari 24 menit (`MENIT_SEHARI` di `js/waktu.js`) dan sama untuk semua orang. Tidak ada tombol untuk mengubahnya, termasuk untuk admin. Ini waktu permainan, tidak dihubungkan dengan waktu salat.
- Kendaraan dijual di Pasar, rak "Untuk tokoh": sepeda (60), skuter listrik (140), kuda cokelat (240), kuda putih (320). Makin mahal makin cepat, kecuali kuda putih yang secepat kuda cokelat. Lajunya di `js/kendaraan.js`, harganya di `js/pilihan.js`.
- Penampilan tokoh: model, kulit, postur, warna dan motif baju, warna penutup kepala, bawahan, bawaan, dan hiasan. Sebagian aksesori dibeli di Pasar, dan server memeriksa bahwa pemakainya memang sudah membelinya.
- Hutan Rimba (lewat jembatan di barat desa): Lapangan Panahan, Lintasan Kuda, lomba renang di telaga, Kebun Buah, dan pencarian bunga langka. Tamu boleh ikut bermain, tetapi hadiahnya untuk warga.
  - Tiap permainan memberi 5 koin sekali sehari kalau sasarannya tercapai. Sasarannya di `ARENA` dalam `js/usaha.js`. Rekor hanya terlihat oleh pemainnya sendiri, tidak ada peringkat.
  - Lima bunga langka berpindah tempat tiap hari. Menemukan semuanya memberi 10 koin.
  - Kebun Buah memberi 2 tenaga sekali sehari.
  - Telaga dan laut di sekeliling hutan bisa direnangi. Kendaraan ditinggal di tepi selama berenang. Laut di sekitar pulau lain tetap tertutup.
- Isi rumah: 14 perabot, sebagian dibeli dengan koin, sebagian dibuat dari papan, besi, dan mutiara. Paling banyak 40. Ruangannya membesar mengikuti tahap rumah. Tetangga boleh bertamu dan melihat isinya.
- Hasil kerja diolah di Bengkel. Tiap profesi membuat barang yang berbeda, jadi warga saling membutuhkan.
- Tas (pojok kanan atas) memuat semua barang, dari mana didapat, dan gunanya. Daftarnya disusun otomatis dari `js/usaha.js`.
- Beras dan ikan asin menambah 2 tenaga, bekal 5 tenaga. Paling banyak 3 kali makan sehari. Dapur yang terpasang di dalam rumah menambah 1 tenaga tiap makan.
- 2 papan + 1 besi bisa dirakit di Bengkel menjadi 1 bahan bangunan, paling banyak 2 kali sehari.
- Saat bekerja tokoh memegang alat dan bergerak sesuai tempatnya. Warga lain yang online ikut melihatnya. Kalau HP memakai mode kurangi gerakan, hasilnya langsung diberikan.
- Lapak warga: penjual menentukan harga (1 sampai 200 koin), paling banyak 5 titipan. Yang tidak laku 14 hari kembali ke gudang. Pedagang desa selalu membeli dan menjual dengan harga tetap.
- Lomba blok: poin dari misi benar (3), studi kasus benar (5), balok proyek (2), dan barang olahan yang disumbangkan (1, paling banyak 5 sehari). Mulai lagi tiap Senin. Yang dibandingkan rata-rata tiap blok, dan baru tampil kalau ada dua blok berisi minimal 3 rumah.
- Pulau Jelajah dicapai dengan perahu dari Dermaga. Isinya Pantai Mutiara dan Gua Teka-teki, yang soalnya diambil dari `data/soal.json`.
- Proyek bersama: jawaban misi yang benar memberi hak memasang 1 balok sehari. Urutannya Jembatan Taman (15), Taman Bunga (30), Air Mancur (45). Pulau Taman baru bisa didatangi setelah jembatannya jadi.
- Bangunan jadi keesokan harinya. Yang sudah dibangun tidak pernah hilang.
- Sapaan "Sudah" menyalakan satu lentera sehari. Lentera tidak memengaruhi rumah.
- Hari dihitung dari jam HP, jadi mengubah tanggal HP bisa melewati waktu tunggu.
Aturan penulisan:

- Setiap `id` harus berbeda.
- Beri koma di antara data, tetapi tidak setelah data terakhir.
- Data yang salah dilewati, dan alasannya tampil di popup terkait. Desa tetap terbuka.
- `musimAktif` disiapkan untuk versi 2 dan belum berpengaruh.

## Rumah, barang, dan kebutuhan

- Tiap barang punya guna. Tas menyebutkan asal dan gunanya, dan setelah membeli muncul kotak yang memberi tahu barangnya ada di mana.
- Tiap hari rumah punya 2 kebutuhan, misalnya beras untuk dapur. Memenuhinya memberi koin dan 1 tenaga.
- Sekali sehari rumah bisa dirawat. Makin nyaman isinya, makin banyak tenaganya (paling banyak 5). Kandang ayam, kolam ikan, sumur, dan kebun buah menghasilkan barang.
- Istana hanya untuk rumah admin, dan server menolaknya dari rumah lain.

## Tingkat desa

Desa tumbuh sendiri menurut jumlah rumah warga: Desa (25), Desa Maju (100), Kota Kecil (300), Kota (1000). Angkanya ada di `TINGKAT_DESA` dalam `js/pilihan.js`. Admin bisa melihat contohnya dari popup rumahnya.

Satu blok berisi 12 lahan. Kalau semua terisi, blok berikutnya dibuka otomatis. Paling banyak 400 blok, atau 4.800 rumah.

Semua blok ada di satu daratan dan tersambung Jalan Raya. Jadi warga nomor 14 bisa berjalan ke rumah warga nomor 12, dan warga beda blok saling terlihat. Tiap blok punya taman sendiri di samping jalan: air mancur, lapangan bola, musala, atau kolam ikan (bergantian). Jalan utama blok selalu kosong dan tembus ke Jalan Raya.

### Tanda pengenal channel

- Nama dan logo channel tampil di layar utama, layar muat, gerbang desa, gapura tiap blok, halte, badan bis, papan Rumah Cerita, dan Studio Quran Bercerita di Pusat Kota.
- Tulisannya diambil dari `namaChannel`, `sloganChannel`, dan `linkChannel` di `data/konfigurasi.json`. Logonya digambar di `js/merek.js`.
- Papan selalu tegak dan tinggi, tidak pernah di lantai atau benda yang diinjak, dan tidak dipasang di masjid.

### Jalan Raya dan Bis Kota

- Jalan Raya memisahkan tiap baris blok dan tiap pasang kolom blok. Di persimpangannya ada lampu lalu lintas. Mobil, angkot, dan bis berhenti saat merah dan memberi jalan kepada tokoh.
- Kendaraan hanya ada di sekitar tokoh, paling banyak 12. Di HP yang lambat, atau kalau gerakan dikurangi di pengaturan HP, kendaraannya tidak ditampilkan.
- Tiap blok, Pusat Kota, dan desa punya halte. Bis Kota gratis untuk warga dan tamu. Tujuan yang lebih jauh dari 90 langkah otomatis ditempuh dengan bis.
- Pusat Kota berada di selatan Blok 1 dan bisa didatangi. Bangunannya bertambah mengikuti jumlah warga: kios, ruko, gedung, lalu menara. Di sana juga ada Masjid Kota.
- Letak jalan, blok, dan Pusat Kota dihitung di `js/pilihan.js`, jalur bis di `js/rute.js`. Server memakai `js/pilihan.js` juga, jadi hidupkan ulang server setelah mengubahnya.

Supaya HP murah tetap ringan, yang digambar rinci hanya blok tempat tokoh berada dan yang bersebelahan. Blok sedikit lebih jauh digambar sederhana, dan sisanya baru muncul saat didekati. Letak blok diatur `letakBlok` di `js/pilihan.js`.

Cara uji: dari popup rumah admin, coba 25, 100, 300, atau 1000 warga, lalu naik Bis Kota dari menu Kegiatan ke blok yang jauh. Rumah contohnya tanpa nama dan hanya terlihat di layarmu.

## Versi teks

Menampilkan menu, lalu satu bagian saja. Tombol "Semua menu" selalu terlihat di atas. Bagian baru yang belum dimasukkan ke `MENU_TEKS` di `js/ui.js` muncul di kelompok "Lainnya".

## Panel dukungan

Tombol hati membuka panel Subscribe. Untuk menampilkan Saweria, isi `linkSaweria` di `data/konfigurasi.json`, misalnya `"https://saweria.co/namakamu"`. Kalau kosong, tombolnya tidak tampil. Dukungan tidak memengaruhi permainan.

## Tamu dan warga

- Tamu bisa berkeliling, menonton cerita, menjawab sapaan, dan melihat rumah warga.
- Kegiatan, bahan bangunan, salam, dan rumah hanya untuk warga. Mendaftar gratis di Balai Warga, tanpa syarat subscribe.
- Tiap blok berisi 12 rumah. Blok pertama Zaitun, lalu Kurma, Delima, dan seterusnya (urutannya di `js/pilihan.js`). Blok dan nomor dipilihkan.
- Nama rumah diketik sendiri dan langsung tampil. `server/saringan.mjs` menolak kata kasar, link, dan nomor telepon, tetapi tidak sempurna.
- Untuk mengganti nama yang tidak pantas atau menghapus rumah, klik dua kali `server/kelola-warga.cmd`.

## Menu Admin

Dibuka dari popup rumahmu atau Balai Warga, juga dari HP. Hanya rumah yang ditandai admin yang melihatnya, dan server memeriksa setiap perintahnya.

- Memberi koin (sampai 5000), bahan bangunan (sampai 60), atau barang gudang (sampai 99) ke rumahmu sendiri, satu warga, atau semua warga. Koin dan barang juga bisa ditarik kembali. Warga selalu diberi tahu. Warga yang sedang online menerimanya dalam beberapa detik, yang lain saat membuka desa.
- Mengganti nama rumah yang tidak pantas, menghapus rumah, menulis pengumuman di Papan Kabar, membaca Kotak Saran, dan melihat ringkasan desa.
- Setiap perintah dicatat di bagian "Catatan perintah admin" selama setahun.

Di popup rumah admin ada "Alat admin untuk rumahmu": jadikan istana, ganti tahap rumah, pasang atau lepas semua dekor, dan menyelesaikan bangunan seketika. Barang Pasar dan perabot gratis untuk admin. Warga lain bisa diberi hadiah "percepat bangunan".

Menunjuk atau mencabut admin hanya bisa dari laptop: klik dua kali `server/kelola-warga.cmd`, lalu ketik `admin` dan nomor rumahnya, misalnya `admin 5`. Hak admin menempel di rumah, jadi ikut pindah kalau rumahnya dipulihkan dengan kode pemulihan. Jangan bagikan kode pemulihan rumah admin.

Batas sekali kirim ada di `js/usaha.js`. Koin yang terlalu banyak membuat Pasar tidak menarik lagi, jadi beri secukupnya.

## Bertemu warga lain

- Warga yang sedang online terlihat berjalan dengan nama rumah di atas kepalanya. Ketuk orangnya, atau tekan "Temui" di menu Kegiatan.
- Tamu bisa melihat, tetapi tidak terlihat dan tidak bisa menyapa. Warga juga bisa memilih "Tidak terlihat" di popup rumahnya.
- Saat mengetuk orangnya, sapaannya berupa pilihan (`SAPAAN_BERTEMU` di `js/pilihan.js`). Untuk mengetik bebas, pakai Obrolan desa.
- Gerak tokoh (melambai, duduk, tepuk tangan, lompat) dan kendaraannya terlihat oleh warga lain. Daftarnya di `js/usaha.js`.
- Semua warga bisa bertemu, juga yang rumahnya beda blok, asalkan tokohnya berdekatan.
- Posisi hanya ada di memori server dan hilang sekitar 9 detik setelah warga pergi. Paling banyak 15 warga terdekat yang digambar.

## Obrolan desa

- Tombol balon di kiri bawah. Tamu bisa membaca, hanya warga yang bisa menulis. Pesan juga muncul di atas kepala tokoh yang menulisnya.
- Kata kasar diganti `***`. Tautan, nomor telepon, dan alamat akun ditutup. Daftar katanya ada di `server/saringan.mjs`. Kata seperti "judi" atau "iblis" dibiarkan, karena bisa dipakai untuk membahas pelajaran.
- Saringan tidak mungkin sempurna. Karena itu warga bisa melaporkan pesan (tiga laporan membuatnya tersembunyi sampai diperiksa admin) atau menyembunyikan warga tertentu di perangkatnya.
- Admin bisa menghapus pesan, melarang seseorang menulis (1 jam, 1 hari, 7 hari), dan menutup obrolan sementara. Semuanya dari menu "⋯" dan tab "Pantau".
- Lima pesan yang disensor dalam 10 menit membuat penulisnya berhenti 10 menit secara otomatis.
- **Chat pribadi:** ketuk rumah atau tokoh warga, lalu "Chat pribadi". Hanya dikirim ke dua orang yang mengobrol dan admin.
- **Pantau (khusus admin):** tab "Pantau" di Obrolan desa menampilkan semua chat pribadi, dan yang dilaporkan warga ada di paling atas. Warga diberi tahu di layar chat pribadi bahwa admin bisa membacanya. Jangan hapus tulisan itu selama fitur ini ada.
- Pesan disimpan 7 hari di `server/data-kampung/obrolan.db`, lalu dihapus. Berkas ini sengaja tidak ikut dicadangkan.

## Perumahan Warga (server di laptop)

Rumah warga disimpan di laptop admin. Perlu Node.js 24 ke atas, tanpa paket tambahan.

1. Klik dua kali `server/mulai-server.cmd`. Biarkan jendelanya terbuka. Kalau servernya macet, ia menyala lagi sendiri.
2. Buka `http://localhost:8130`.

Server menyala sendiri setelah masuk ke Windows, lewat pintasan "Perumahan Warga" di folder Startup. Untuk mematikan fitur ini, tekan `Win+R`, ketik `shell:startup`, lalu hapus pintasannya.

- Laptop mati, tidur, atau jendela ditutup: perumahan dan pendaftaran tertulis "sedang istirahat". Warga yang sudah terdaftar tetap bisa melakukan kegiatan kalau webnya ada di GitHub Pages.
- Data ada di `server/data-kampung/`. Jangan diunggah ke GitHub.
- Cadangan dibuat sekali sehari di `server/data-kampung/cadangan-harian/`, 14 hari terakhir. Untuk memakainya: tutup jendela server, pindahkan `kampung.db`, `kampung.db-wal`, dan `kampung.db-shm` ke folder lain, salin satu cadangan ke `data-kampung/` dengan nama `kampung.db`, lalu nyalakan server.
- Cadangan kedua di flashdisk: buat folder kosong bernama `CADANGAN-DESA` di flashdisk. Setiap kali flashdisk itu dicolok, cadangan terbaru disalin sendiri dalam satu menit. Flashdisk tanpa folder itu tidak disentuh.
- Kotak Saran di Balai Warga hanya dibaca admin: klik dua kali `server/kelola-warga.cmd`, lalu ketik `saran`. Yang disimpan hanya tanggal, "warga" atau "tamu", dan isinya, selama 180 hari. Ringkasan jumlah warga tampil di jendela yang sama.
- Kode pemulihan dibuat warga sendiri di popup rumahnya. Server menyimpan sidik kodenya dan salinan bahan, kebun, serta tahap rumah. Jawaban sapaan, lentera, dan daftar tontonan tidak ikut dikirim. Admin tidak bisa melihat kodenya.
- Untuk proyek bersama, server menyimpan jumlah balok dan rumah mana yang sudah memasang (7 hari). Penyumbangnya tidak pernah ditampilkan. Server tidak bisa memeriksa jawaban soalnya, hanya membatasi satu balok sehari.
- Koin, gudang, profesi, lapak, dan lomba dihitung server (`server/usaha.mjs`). Koin dari kegiatan dilaporkan HP dan dibatasi 70 sehari, supaya angka yang diubah sendiri tidak merusak pasar. Jawaban soal tetap tidak bisa diperiksa server.
- Yang disimpan: nama rumah yang diketik, bentuk rumah, barang Pasar yang dipakai, warna atap, tanggal terakhir dibuka, dan salam (7 hari). Rumah yang tidak dibuka 90 hari dihapus.
- Server hanya bisa dibuka dari laptop ini sampai disambungkan ke internet lewat terowongan HTTPS.
- Kalau web ada di alamat lain (misalnya GitHub Pages): isi `alamatServer` di `data/konfigurasi.json` dengan alamat HTTPS terowongan, lalu jalankan server dengan variabel `ASAL_DIIZINKAN=https://NAMA-AKUN.github.io`.
## Wajib sebelum publikasi

- [ ] Ganti semua `[ISI: sumber terverifikasi]` di `data/konfigurasi.json` dengan teks dari sumber terpercaya.
- [ ] Periksa semua soal, jawaban, dan sumber di `data/soal.json` dan `data/soal-sulit.json`.
- [ ] Periksa kembali teks sapaan dan pengingat salat.
- [ ] Coba di minimal satu HP sungguhan.

## Publikasi ke GitHub Pages

1. Buat repositori baru di github.com, misalnya `desa-hijrah`, dengan pilihan **Public**.
2. Tekan **uploading an existing file**, lalu seret seluruh isi folder ini (bukan foldernya), kecuali folder `server`.
3. Tekan **Commit changes**.
4. Buka **Settings > Pages**, pilih **Deploy from a branch**, branch `main`, folder `/ (root)`, lalu **Save**.
5. Tunggu beberapa menit. Alamatnya `https://NAMA-AKUN.github.io/desa-hijrah/`.

## Isi folder

| Berkas | Tugas |
|---|---|
| `js/main.js` | Tiga cara kamera (atas, belakang tokoh, mata tokoh), sentuhan, cahaya, dan penyambung semua bagian |
| `js/desa.js` | Bangunan, tanaman, lentera |
| `js/blok.js` | Tanah semua blok, serta rumah dan taman blok ke-2 dan seterusnya |
| `js/jalan-raya.js` | Jalan Raya, lampu lalu lintas, halte, dan kendaraan |
| `js/merek.js` | Logo dan papan nama channel |
| `js/rute.js` | Letak halte dan jalur Bis Kota |
| `js/tokoh.js` | Tokoh yang berjalan dan pencarian jalan |
| `js/kendaraan.js` | Bentuk dan laju sepeda, skuter, dan kuda |
| `js/waktu.js` | Jam desa: warna pagi, siang, sore, malam, dan panjang satu hari |
| `js/rimba.js` | Hutan Rimba: air terjun, telaga, lintasan, lapangan panah, kebun buah |
| `js/arena.js` | Jalannya permainan panahan, pacuan, dan renang |
| `js/ui-arena.js` | Menu Hutan Rimba dan hasil permainan |
| `js/pilihan.js` | Harga rumah, nama warga, letak kambing, pilihan tokoh dan warna |
| `js/usaha.js` | Aturan profesi, barang, harga, dan lomba blok |
| `js/ruang.js` | Bagian dalam rumah dan bentuk perabotnya |
| `js/ui-usaha.js` | Menu kerja, kurir, perabot, bengkel, lapak, lomba, studi kasus, dan gua |
| `js/ui-obrolan.js` | Obrolan desa |
| `js/ui.js` | Popup, menu, pemeriksaan JSON, versi daftar |
| `js/progres.js` | Simpan, baca, dan reset progres |
| `js/tetangga.js` | Penghubung ke server Perumahan Warga |
| `js/bertemu.js` | Berkabar siapa yang sedang online |
| `js/orang.js` | Tokoh warga lain di desa 3D |
| `js/alam.js` | Langit, laut, bukit, pulau kecil, dan perahu |
| `server/server.mjs` | Server perumahan, dijalankan di laptop admin |
| `server/saringan.mjs` | Pemeriksa nama rumah |
| `js/rupa.js` | Bentuk badan dan pakaian tokoh |
| `js/kota.js` | Pusat Kota yang tumbuh menurut jumlah warga |
| `js/ui-admin.js` | Menu Admin |
| `server/admin.mjs` | Pemeriksa dan pelaksana perintah admin |
| `server/kelola-warga.mjs` | Alat admin di laptop: menunjuk admin, ringkasan, Kotak Saran, ganti nama, atau hapus rumah |

Progres disimpan di perangkat pengunjung. Hanya warga terdaftar yang mengirim nama dan bentuk rumahnya ke server, ditambah bahan dan kebun kalau membuat kode pemulihan. Tidak ada login, pelacakan, iklan, atau suara otomatis.