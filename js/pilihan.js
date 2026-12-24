// pilihan.js: angka, nama, dan warna yang dipakai bersama oleh menu, progres, dan dunia 3D.

// Harga tiap tahap rumah dalam bahan bangunan. Bahan didapat paling banyak 3 sehari.
export const TAHAP_RUMAH = [
  { nama: 'Gubuk', bahan: 0 },
  { nama: 'Rumah kayu', bahan: 6 },
  { nama: 'Rumah bata', bahan: 15 },
  { nama: 'Lantai dua', bahan: 30 },
  { nama: 'Istana', bahan: 0, khusus: true }, // hanya untuk admin, diperiksa server
];
// Tahap yang bisa dibangun warga biasa.
export const TAHAP_WARGA = TAHAP_RUMAH.filter((t) => !t.khusus);

// Pelengkap rumah. "syarat" adalah nomor tahap rumah yang harus sudah jadi.
export const TAMBAHAN = [
  { id: 'taman', nama: 'Taman dan pagar', bahan: 5, syarat: 1, guna: 'Menambah kenyamanan rumah.' },
  { id: 'buah', nama: 'Kebun buah', bahan: 12, syarat: 2, guna: 'Menambah kenyamanan, dan berbuah 2 tiap hari.' },
];

// Yang dihasilkan halaman rumah, sekali sehari saat rumah dirawat.
export const HASIL_HALAMAN = { ayam: { telur: 2 }, ikan: { ikan: 3 }, sumur: { padi: 2 }, buah: { buah: 2 } };
export function hasilHalaman({ ragam, tambahan }) {
  const hasil = {};
  for (const id of [...ragam, ...tambahan]) for (const [b, n] of Object.entries(HASIL_HALAMAN[id] ?? {})) hasil[b] = (hasil[b] ?? 0) + n;
  return hasil;
}

/* ---------- Desa yang membesar ---------- */

// Tingkat desa mengikuti jumlah rumah warga. Gedung dan lahannya bertambah sendiri.
export const TINGKAT_DESA = [
  { nama: 'Dusun', mulai: 0, tampak: 'Tiap 12 rumah, blok baru dibuka di tepi Jalan Raya.' },
  { nama: 'Desa', mulai: 25, tampak: 'Umbul-umbul dipasang di semua blok, dan ruko pertama berdiri di Pusat Kota.' },
  { nama: 'Desa Maju', mulai: 100, tampak: 'Jalan perumahan diaspal, dan ruko di Pusat Kota bertambah.' },
  { nama: 'Kota Kecil', mulai: 300, tampak: 'Gedung bertingkat berdiri di Pusat Kota.' },
  { nama: 'Kota', mulai: 1000, tampak: 'Menara tinggi berdiri di Pusat Kota.' },
];
export const tingkatDesa = (penduduk) => TINGKAT_DESA.findLastIndex((t) => penduduk >= t.mulai);

/* ---------- Koin dan Pasar ---------- */

// Koin hanya didapat dari bermain, tidak bisa dibeli dengan uang.
export const KOIN_KEGIATAN = 5; // untuk tiap kegiatan harian yang selesai
export const KOIN_ARENA = 5; // tiap permainan di Hutan Rimba, sekali sehari kalau sasarannya tercapai
export const KOIN_BUNGA = 10; // sekali sehari, setelah semua bunga langka ditemukan
export const KOIN_SAPA = 2; // sekali sehari, setelah menyapa warga yang sedang online

// Barang di Pasar. Dinding dan bentuk atap dipakai satu per satu, hiasan boleh semuanya.
// "syarat" adalah nomor tahap rumah yang harus sudah jadi.
export const PASAR = [
  // "guna" ditampilkan di Pasar dan setelah membeli.
  { id: 'cat-biru', jenis: 'dinding', nama: 'Cat biru langit', harga: 30, syarat: 2, warna: '#a9cfe0' },
  { id: 'cat-hijau', jenis: 'dinding', nama: 'Cat hijau daun', harga: 30, syarat: 2, warna: '#b5d6a0' },
  { id: 'cat-persik', jenis: 'dinding', nama: 'Cat persik', harga: 30, syarat: 2, warna: '#f3bfa0' },
  { id: 'batu', jenis: 'dinding', nama: 'Batu alam', harga: 60, syarat: 2, warna: '#c3bcaa' },
  { id: 'pelana', jenis: 'bentuk', nama: 'Atap pelana', harga: 45, syarat: 1 },
  { id: 'joglo', jenis: 'bentuk', nama: 'Atap joglo', harga: 80, syarat: 1 },
  { id: 'lampu', jenis: 'hiasan', nama: 'Lampu halaman', harga: 25, syarat: 0, guna: 'Menyala saat malam. Rumah lebih nyaman.' },
  { id: 'sumur', jenis: 'hiasan', nama: 'Sumur', harga: 40, syarat: 0, guna: 'Mengairi halaman: 2 padi tiap hari.' },
  { id: 'ayam', jenis: 'hiasan', nama: 'Kandang ayam', harga: 50, syarat: 0, guna: 'Bertelur: 2 telur tiap hari.' },
  { id: 'ikan', jenis: 'hiasan', nama: 'Kolam ikan', harga: 70, syarat: 0, guna: 'Panen 3 ikan tiap hari.' },
  // Buatan warga di Bengkel, tidak dijual di toko.
  { id: 'sepeda', jenis: 'kendaraan', nama: 'Sepeda', harga: 60, syarat: 0, guna: 'Berkeliling lebih cepat.' },
  { id: 'skuter', jenis: 'kendaraan', nama: 'Skuter listrik', harga: 140, syarat: 0, guna: 'Lebih cepat daripada sepeda.' },
  { id: 'kuda', jenis: 'kendaraan', nama: 'Kuda cokelat', harga: 240, syarat: 0, guna: 'Paling cepat, bisa dipakai di Lintasan Kuda.' },
  { id: 'kuda-putih', jenis: 'kendaraan', nama: 'Kuda putih', harga: 320, syarat: 0, guna: 'Secepat kuda cokelat, tampil beda.' },
  // Aksesori tokoh. Dipasang lewat Penampilan atau langsung dari Pasar, terlihat oleh warga lain.
  { id: 'jubah', jenis: 'aksesori', slot: 'aksesori', nama: 'Jubah panjang', harga: 60, syarat: 0 },
  { id: 'selempang', jenis: 'aksesori', slot: 'aksesori', nama: 'Tas selempang', harga: 35, syarat: 0 },
  { id: 'keranjang', jenis: 'aksesori', slot: 'aksesori', nama: 'Keranjang buah', harga: 40, syarat: 0 },
  { id: 'busur', jenis: 'aksesori', slot: 'aksesori', nama: 'Busur di punggung', harga: 75, syarat: 0 },
  { id: 'kacamata-hitam', jenis: 'aksesori', slot: 'hias', nama: 'Kacamata hitam', harga: 30, syarat: 0 },
  { id: 'headphone', jenis: 'aksesori', slot: 'hias', nama: 'Headphone', harga: 50, syarat: 0 },
  { id: 'masker', jenis: 'aksesori', slot: 'hias', nama: 'Masker', harga: 20, syarat: 0 },
  { id: 'pin-emas', jenis: 'aksesori', slot: 'hias', nama: 'Pin emas', harga: 90, syarat: 0 },
  { id: 'bangku', jenis: 'hiasan', nama: 'Bangku kayu', buatan: true, syarat: 0, guna: 'Tempat bersantai. Rumah lebih nyaman.' },
  { id: 'lampion', jenis: 'hiasan', nama: 'Lampion mutiara', buatan: true, syarat: 0, guna: 'Menghias malam. Rumah lebih nyaman.' },
];
export const JENIS_BARANG = [
  { id: 'kendaraan', nama: 'Kendaraan', asli: null },
  { id: 'aksesori', nama: 'Aksesori tokoh', asli: null },
  { id: 'dinding', nama: 'Dinding', asli: 'Krem bawaan' },
  { id: 'bentuk', nama: 'Bentuk atap', asli: 'Limas bawaan' },
  { id: 'hiasan', nama: 'Hiasan halaman', asli: null },
];

export const KENDARAAN = PASAR.filter((b) => b.jenis === 'kendaraan').map((b) => b.id);
const BUKAN_RUMAH = new Set(['kendaraan', 'aksesori']); // milik tokoh, bukan bagian rumah

// Barang yang sedang dipakai rumah: yang tidak dikenal dibuang, dinding dan atap paling banyak satu.
export function rapikanRagam(daftar) {
  if (!Array.isArray(daftar)) return [];
  const dipakai = new Set();
  return PASAR.filter((b) => {
    if (!daftar.includes(b.id) || dipakai.has(b.jenis) || BUKAN_RUMAH.has(b.jenis)) return false;
    if (b.jenis !== 'hiasan') dipakai.add(b.jenis);
    return true;
  }).map((b) => b.id);
}

/* ---------- Proyek bersama ---------- */

// Dikerjakan berurutan oleh semua warga. "butuh" adalah jumlah balok.
// Satu warga memasang paling banyak satu balok sehari, setelah menjawab misi cerita dengan benar.
// Proyek baru ditambahkan di bawah. Angka proyek yang sudah berjalan jangan diubah.
export const PROYEK = [
  { id: 'jembatan', nama: 'Jembatan Taman', butuh: 15, selesai: 'Sekarang semua orang bisa menyeberang ke Pulau Taman.' },
  { id: 'taman', nama: 'Taman Bunga', butuh: 30, selesai: 'Pulau Taman sudah penuh bunga.' },
  { id: 'mancur', nama: 'Air Mancur', butuh: 45, selesai: 'Air mancurnya sudah mengalir.' },
];
export const TOTAL_PROYEK = PROYEK.reduce((n, p) => n + p.butuh, 0);

// Membagi jumlah balok ke tiap proyek, berurutan.
export function kemajuanProyek(jumlah) {
  let sisa = jumlah;
  return PROYEK.map((p) => {
    const ada = Math.min(p.butuh, Math.max(0, sisa));
    sisa -= p.butuh;
    return { ...p, ada, jadi: ada === p.butuh };
  });
}

// Urutannya sama dengan RUMAH_WARGA di desa.js.
export const WARGA = ['Pak Budi', 'Bu Ratna', 'Kakek Darma', 'Nenek Siti', 'Paman Joko', 'Bibi Wati'];

export const LETAK_KAMBING = [
  { x: 18.9, z: -13, petunjuk: 'di dekat kolam' },
  { x: 19.2, z: 13.8, petunjuk: 'di dekat sawah' },
  { x: -21, z: -2, petunjuk: 'di belakang Rumah Cerita' },
  { x: 7, z: 19.5, petunjuk: 'di luar gerbang' },
  { x: -19.8, z: -12, petunjuk: 'di samping Balai Warga' },
];
export const LETAK_EMBER = { x: 9.4, z: -10.5 };

// Permintaan bantuan berganti tiap hari, tetapi sama untuk semua orang pada hari itu.
export function tugasUntuk(hari) {
  const jenis = ['kambing', 'makanan', 'ember'][hari % 3];
  const pemberi = (hari * 5) % WARGA.length;
  return {
    jenis,
    pemberi,
    tujuan: jenis === 'makanan' ? (pemberi + 2 + (hari % 3)) % WARGA.length : pemberi,
    letak: jenis === 'kambing' ? LETAK_KAMBING[Math.floor(hari / 3) % LETAK_KAMBING.length] : LETAK_EMBER,
  };
}

/* ---------- Perumahan Warga (dipakai juga oleh server) ---------- */

// Satu blok berisi 12 rumah. Kalau semua nama sudah terpakai, lanjut ke "Zaitun 2".
const NAMA_BLOK = ['Zaitun', 'Kurma', 'Delima', 'Anggur', 'Tin', 'Melati', 'Kenanga', 'Cemara', 'Padi', 'Mawar'];
// Senin saat cerita pertama di data/cerita.json tampil. Setelah itu cerita berganti tiap Senin.
export const CERITA_MULAI = '2026-12-21';

export function namaBlok(nomor) {
  if (nomor === PUSAT_KOTA) return 'Pusat Kota';
  const putaran = Math.floor((nomor - 1) / NAMA_BLOK.length);
  return NAMA_BLOK[(nomor - 1) % NAMA_BLOK.length] + (putaran ? ` ${putaran + 1}` : '');
}
export const SALAM_TETANGGA = ['Assalamu’alaikum!', 'Rumahmu bagus!', 'Semangat, ya!', 'Semoga harimu menyenangkan!'];
// Yang bisa diucapkan saat bertemu warga lain. Sengaja pilihan saja, tanpa ketik bebas.
export const SAPAAN_BERTEMU = ['Assalamu’alaikum!', 'Wa’alaikumussalam!', 'Salam kenal, ya!', 'Ayo jalan bareng!', 'Terima kasih!', 'Sampai jumpa!'];
export const JUMLAH_PETAK = 12; // rumah per blok, sama dengan PETAK_TETANGGA di desa.js

// Bentuk daratan: pulau desa, daratan kota, Pulau Taman, dan jembatan di antaranya.
export const JARI_DESA = 34;
export const SETENGAH_JEMBATAN = 2.8; // setengah lebar jembatan
export const KAMPUNG = { x: 0, z: 60, jari: 20 };
export const TAMAN = { x: 51, z: 2, jari: 10 };
export const JELAJAH = { x: 74, z: 24, jari: 9 }; // hanya bisa dicapai dengan perahu

// Hutan Rimba di barat desa: air terjun, telaga, lintasan kuda, lapangan panah, dan kebun buah.
export const RIMBA = { x: -64, z: -10, jari: 22 };
export const TELAGA = { x: RIMBA.x - 4, z: RIMBA.z - 9, jari: 5.6 };
export const JALUR_KUDA = { x: RIMBA.x, z: RIMBA.z + 9.5, rx: 14, rz: 7.5 };
const LEBAR_RENANG = 4.5; // laut di sekeliling Rimba yang boleh direnangi
export const diRimba = (x, z) => Math.hypot(x - RIMBA.x, z - RIMBA.z) < RIMBA.jari + LEBAR_RENANG;
const diJembatanRimba = (x, z, tepi = 0) => Math.abs(z - RIMBA.z) < SETENGAH_JEMBATAN - tepi * 0.4 && x > -44 && x < -30;

// Kedalaman air di satu titik: null kalau kering. "dasar" tinggi pijakan, "muka" tinggi permukaan air.
export function airDi(x, z) {
  const t = TELAGA.jari - Math.hypot(x - TELAGA.x, z - TELAGA.z);
  if (t > 0) return { dasar: -0.95 * Math.min(1, t / 1.2), muka: 0.12, renang: t > 0.9 };
  const d = Math.hypot(x - RIMBA.x, z - RIMBA.z) - RIMBA.jari + 0.3;
  if (d <= 0 || d >= LEBAR_RENANG + 0.3 || diJembatanRimba(x, z)) return null;
  const n = Math.min(1, d / 2.8);
  return { dasar: -0.1 - 1.95 * n, muka: -1, renang: n > 0.85 };
}

// Lima bunga langka tersembunyi di Rimba. Letaknya berganti tiap hari, sama untuk semua orang.
export const JUMLAH_BUNGA = 5;
const SEMBUNYI = [[-17.5, 3], [-11, -14.5], [3.4, -18.6], [18.3, -7], [0, 9.5], [17, 11.5], [-9, 18.4], [-4, -9], [8, -14], [-19, -5.5], [5, 24.4], [-24.6, 2]];
export function letakBunga(hari) {
  const awal = (hari * 5) % SEMBUNYI.length;
  return Array.from({ length: JUMLAH_BUNGA }, (_, i) => SEMBUNYI[(awal + i * 7) % SEMBUNYI.length]).map(([x, z]) => ({ x: RIMBA.x + x, z: RIMBA.z + z }));
}

// Denah kota: satu daratan di selatan desa. Tiap blok berupa petak 37 x 37. Di selatan tiap baris ada Jalan Raya,
// dan di antara tiap pasang kolom ada jalan raya yang menuju utara dan selatan.
export const PETAK_KOTA = 37;
export const LEBAR_RAYA = 10; // aspal 7, trotoar 1,5 di tiap sisi
export const AWAL_KOTA = 41; // tepi utara daratan kota
export const JARAK_BARIS = PETAK_KOTA + LEBAR_RAYA;
export const JARAK_PASANG = 2 * PETAK_KOTA + LEBAR_RAYA;
export const RAYA_DESA = -23.5; // jalan raya yang menyeberang ke Terminal Desa
export const rayaX = (i) => RAYA_DESA + i * JARAK_PASANG;
export const rayaZ = (baris) => AWAL_KOTA + PETAK_KOTA + LEBAR_RAYA / 2 + baris * JARAK_BARIS;
export const rayaKolom = (kol) => Math.ceil(kol / 2); // jalan utara-selatan yang menempel pada satu kolom
export const TERMINAL = { x: -23, z: 21.6 };

// Blok berikutnya mengitari blok sebelumnya, jadi selalu bersebelahan. Petak keempat dipakai Pusat Kota, bernomor 0.
export const PUSAT_KOTA = 0;
const URUTAN_KOTA = 4;
export function nomorDiSel(kol, baris) {
  const r = Math.max(Math.abs(kol), baris);
  if (baris < 0) return Infinity;
  if (!r) return 1;
  const awal = r * (2 * r - 1);
  const urut = kol === r ? awal + 1 + baris : baris === r ? awal + 1 + r + (r - kol) : awal + 1 + 3 * r + (r - baris);
  return urut === URUTAN_KOTA ? PUSAT_KOTA : urut > URUTAN_KOTA ? urut - 1 : urut;
}
export const tengahSel = (kol, baris) => ({ x: kol % 2 ? 42 * kol - 5 : 42 * kol, z: KAMPUNG.z + baris * JARAK_BARIS });
export function letakBlok(nomor) {
  const urut = nomor === PUSAT_KOTA ? URUTAN_KOTA : nomor >= URUTAN_KOTA ? nomor + 1 : nomor;
  let r = 0;
  while ((r + 1) * (2 * r + 1) < urut) r += 1;
  const n = urut - r * (2 * r - 1) - 1; // urutan di putaran ini, mulai dari 0
  const [kol, baris] = !r ? [0, 0] : n <= r ? [r, n] : n <= 3 * r ? [2 * r - n, r] : [-r, 4 * r - n];
  return { kol, baris, ...tengahSel(kol, baris) };
}

// Bagian kota di satu titik. "kol" kosong berarti di jalan utara-selatan nomor "raya".
function bagianKota(x, z) {
  const baris = Math.floor((z - AWAL_KOTA) / JARAK_BARIS);
  const diRaya = z - AWAL_KOTA - baris * JARAK_BARIS >= PETAK_KOTA;
  const geser = x - RAYA_DESA + LEBAR_RAYA / 2;
  const raya = Math.floor(geser / JARAK_PASANG);
  const dx = geser - raya * JARAK_PASANG;
  return { baris, diRaya, raya, kol: dx < LEBAR_RAYA ? null : dx < LEBAR_RAYA + PETAK_KOTA ? 2 * raya : 2 * raya + 1 };
}
// Jalan raya dibuka bersama blok di salah satu sisinya.
export const rayaBuka = {
  datar: (kol, baris, jumlah) => nomorDiSel(kol, baris) <= jumlah || nomorDiSel(kol, baris + 1) <= jumlah,
  tegak: (i, baris, jumlah) => nomorDiSel(2 * i - 1, baris) <= jumlah || nomorDiSel(2 * i, baris) <= jumlah,
  simpang: (i, baris, jumlah) => rayaBuka.tegak(i, baris, jumlah) || rayaBuka.tegak(i, baris + 1, jumlah),
};
function diKota(x, z, jumlah) {
  if (z < AWAL_KOTA) return false;
  const { baris, diRaya, raya, kol } = bagianKota(x, z);
  if (kol === null) return diRaya ? rayaBuka.simpang(raya, baris, jumlah) : rayaBuka.tegak(raya, baris, jumlah);
  return diRaya ? rayaBuka.datar(kol, baris, jumlah) : nomorDiSel(kol, baris) <= jumlah;
}
export const diJalanRaya = (x, z) => {
  if (z < AWAL_KOTA) return false;
  const b = bagianKota(x, z);
  return b.diRaya || b.kol === null;
};
// Nomor blok di satu titik. Di jalan raya, yang dipakai blok terdekat yang sudah dibuka.
export function blokDi(x, z, jumlah = Infinity) {
  const { baris, raya, kol } = bagianKota(x, z);
  const b = Math.max(0, baris);
  const kolom = kol ?? (x < rayaX(raya) ? 2 * raya - 1 : 2 * raya);
  const lain = kolom % 2 ? kolom + (kolom === 2 * raya - 1 ? 1 : -1) : kolom - (kolom === 2 * raya ? 1 : -1);
  for (const [k, br] of [[kolom, b], [lain, b], [kolom, b + 1], [lain, b + 1]]) {
    const n = nomorDiSel(k, br);
    if (n <= jumlah) return n;
  }
  return 1;
}
export const diPerumahan = (x, z) => z > 38;
// Nomor rumah yang berlaku di seluruh desa, mulai dari 0.
export const nomorRumah = (kampung, petak) => (kampung - 1) * JUMLAH_PETAK + petak;

function diBlok(x, z, tepi, jumlah) {
  if (!diKota(x, z, jumlah)) return false;
  if (tepi <= 0) return true;
  return diKota(x - tepi, z - tepi, jumlah) && diKota(x + tepi, z - tepi, jumlah) && diKota(x - tepi, z + tepi, jumlah) && diKota(x + tepi, z + tepi, jumlah);
}
// Jembatan mobil dari Jalan Raya ke Terminal Desa.
const SETENGAH_JEMBATAN_RAYA = 3.5;
const diJembatanRaya = (x, z, tepi) => Math.abs(x - RAYA_DESA) < SETENGAH_JEMBATAN_RAYA - tepi * 0.4 && z > TERMINAL.z && z < 43;

export const diJelajah = (x, z) => Math.hypot(x - JELAJAH.x, z - JELAJAH.z) < JELAJAH.jari;
export const diJembatanTaman = (x, z) => x > 33 && x < 41.5 && Math.abs(z - TAMAN.z) < SETENGAH_JEMBATAN + 0.1;
export function diDarat(x, z, tepi = 0, jumlahBlok = 1) {
  return Math.hypot(x, z) < JARI_DESA - tepi
    || diBlok(x, z, tepi, jumlahBlok)
    || diJembatanRaya(x, z, tepi)
    || (Math.abs(x) < SETENGAH_JEMBATAN - tepi * 0.4 && z > 30 && z < 43)
    || Math.hypot(x - RIMBA.x, z - RIMBA.z) < RIMBA.jari - tepi
    || diJembatanRimba(x, z, tepi)
    || Math.hypot(x - TAMAN.x, z - TAMAN.z) < TAMAN.jari - tepi
    || Math.hypot(x - JELAJAH.x, z - JELAJAH.z) < JELAJAH.jari - tepi
    || (Math.abs(z - TAMAN.z) < SETENGAH_JEMBATAN - tepi * 0.4 && x > 30 && x < 43);
}

// Ujung titian Dermaga, tempat orang memancing. Letaknya di atas air, jadi bukan bagian dari diDarat.
export const DERMAGA = { x: 24.5, z: 20.5 };
const panjangLaut = Math.hypot(JELAJAH.x - DERMAGA.x, JELAJAH.z - DERMAGA.z);
export const KE_LAUT = { x: (JELAJAH.x - DERMAGA.x) / panjangLaut, z: (JELAJAH.z - DERMAGA.z) / panjangLaut };
export function diDermaga(x, z) {
  const dx = x - DERMAGA.x;
  const dz = z - DERMAGA.z;
  const maju = dx * KE_LAUT.x + dz * KE_LAUT.z;
  return maju > 0 && maju < 8.5 && Math.abs(dx * KE_LAUT.z - dz * KE_LAUT.x) < 1.2;
}

export const JENIS_TOKOH = [
  { id: 'peci', nama: 'Peci' },
  { id: 'sorban', nama: 'Sorban' },
  { id: 'blangkon', nama: 'Blangkon' },
  { id: 'caping', nama: 'Caping' },
  { id: 'topi', nama: 'Topi' },
  { id: 'santai', nama: 'Rambut rapi' },
  { id: 'kerudung', nama: 'Kerudung', putri: true },
  { id: 'khimar', nama: 'Khimar', putri: true },
  { id: 'pasmina', nama: 'Pasmina', putri: true },
];

export const WARNA_KULIT = [
  { nama: 'Sawo matang', kode: '#d9a06f' },
  { nama: 'Kuning langsat', kode: '#f0c9a0' },
  { nama: 'Cokelat', kode: '#b0764a' },
  { nama: 'Gelap', kode: '#7d5134' },
];

export const AKSESORI = [
  { id: 'tanpa', nama: 'Tanpa' },
  { id: 'ransel', nama: 'Ransel' },
  { id: 'sarung', nama: 'Sarung' },
  { id: 'syal', nama: 'Syal' },
  ...PASAR.filter((b) => b.slot === 'aksesori').map(({ id, nama }) => ({ id, nama, beli: true })),
];

// Hiasan di kepala dan dada. Tokoh tetap tanpa wajah.
export const HIAS = [
  { id: 'tanpa', nama: 'Tanpa' },
  { id: 'kacamata', nama: 'Kacamata' },
  { id: 'janggut', nama: 'Janggut' },
  ...PASAR.filter((b) => b.slot === 'hias').map(({ id, nama }) => ({ id, nama, beli: true })),
];

export const CORAK = [
  { id: 'polos', nama: 'Polos' },
  { id: 'garis', nama: 'Garis' },
  { id: 'batik', nama: 'Batik' },
  { id: 'rompi', nama: 'Rompi' },
  { id: 'jaket', nama: 'Jaket' },
  { id: 'koko', nama: 'Bordir' },
];

// "ukuran": lebar, tinggi.
export const POSTUR = [
  { id: 'sedang', nama: 'Sedang', ukuran: [1.12, 1.12] },
  { id: 'tinggi', nama: 'Tinggi', ukuran: [1.1, 1.26] },
  { id: 'mungil', nama: 'Mungil', ukuran: [1, 0.98] },
  { id: 'gempal', nama: 'Gempal', ukuran: [1.28, 1.1] },
];

export const WARNA_BAWAHAN = [
  { nama: 'Hitam', kode: '#2c3a42' },
  { nama: 'Cokelat', kode: '#6b4a30' },
  { nama: 'Krem', kode: '#cdb98f' },
  { nama: 'Biru jin', kode: '#3f5f86' },
  { nama: 'Abu-abu', kode: '#7b858b' },
  { nama: 'Hijau tua', kode: '#35573f' },
];

// Warna pertama berarti mengikuti bawaan model atau warna baju.
export const WARNA_TUTUP = [
  { nama: 'Bawaan', kode: null },
  { nama: 'Putih', kode: '#fbf6ea' },
  { nama: 'Hitam', kode: '#262c31' },
  { nama: 'Cokelat', kode: '#7a5233' },
  { nama: 'Merah marun', kode: '#8a3140' },
  { nama: 'Hijau', kode: '#3f7d5a' },
  { nama: 'Biru tua', kode: '#2f4f7d' },
  { nama: 'Krem', kode: '#dcc69a' },
];

export const WARNA_BAJU = [
  { nama: 'Kuning', kode: '#efb443' },
  { nama: 'Merah bata', kode: '#d1604a' },
  { nama: 'Biru', kode: '#4d86b8' },
  { nama: 'Ungu', kode: '#8d6bb0' },
  { nama: 'Putih', kode: '#f7f1e3' },
  { nama: 'Hijau', kode: '#4f9a63' },
  { nama: 'Hitam', kode: '#33383d' },
  { nama: 'Merah muda', kode: '#e597a6' },
  { nama: 'Biru tua', kode: '#2c4a73' },
  { nama: 'Cokelat', kode: '#8b5e3c' },
];

export const WARNA_ATAP = [
  { nama: 'Toska', kode: '#2f8580' },
  { nama: 'Merah bata', kode: '#c1553c' },
  { nama: 'Biru', kode: '#44719b' },
  { nama: 'Kuning', kode: '#d99a34' },
  { nama: 'Ungu', kode: '#7f629f' },
];

export const RUPA_AWAL = { jenis: 'peci', baju: 0, atap: 0, kulit: 0, aksesori: 'tanpa', hias: 'tanpa', corak: 'polos', postur: 'sedang', bawahan: 0, tutup: 0 };

// Rupa yang tidak lengkap atau tidak dikenal diganti bawaannya, supaya data lama tetap bisa dipakai.
export function rapikanRupa(r) {
  const nomor = (n, daftar) => (Number.isInteger(n) && daftar[n] ? n : 0);
  const pilihan = (kunci, daftar) => (daftar.some((d) => d.id === r?.[kunci]) ? r[kunci] : RUPA_AWAL[kunci]);
  return {
    jenis: pilihan('jenis', JENIS_TOKOH),
    baju: nomor(r?.baju, WARNA_BAJU),
    atap: nomor(r?.atap, WARNA_ATAP),
    kulit: nomor(r?.kulit, WARNA_KULIT),
    aksesori: pilihan('aksesori', AKSESORI),
    hias: pilihan('hias', HIAS),
    corak: pilihan('corak', CORAK),
    postur: pilihan('postur', POSTUR),
    bawahan: nomor(r?.bawahan, WARNA_BAWAHAN),
    tutup: nomor(r?.tutup, WARNA_TUTUP),
  };
}
// Halaman versi lama hanya mengenal dua jenis tokoh dan lima warna baju.
export const rupaLama = ({ jenis, baju }) => ({ jenis: JENIS_TOKOH.find((j) => j.id === jenis)?.putri ? 'kerudung' : 'peci', baju: baju % 5 });

// Obrolan desa. Saringannya ada di server/saringan.mjs, aturannya di server/obrolan.mjs.
export const PANJANG_OBROLAN = 160;
export const DURASI_DIAM = [{ jam: 1, nama: '1 jam' }, { jam: 24, nama: '1 hari' }, { jam: 168, nama: '7 hari' }];
