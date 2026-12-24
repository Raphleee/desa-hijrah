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
  { nama: 'Dusun', mulai: 0, tampak: 'Tiap 12 rumah, blok baru dibuka dan tersambung jembatan.' },
  { nama: 'Desa', mulai: 25, tampak: 'Umbul-umbul dipasang di jalan semua blok.' },
  { nama: 'Desa Maju', mulai: 100, tampak: 'Jalan perumahan diaspal, dan deretan ruko mulai berdiri di seberang laut.' },
  { nama: 'Kota Kecil', mulai: 300, tampak: 'Gedung bertingkat dan lampu kota.' },
  { nama: 'Kota', mulai: 1000, tampak: 'Menara tinggi di tengah kota.' },
];
export const tingkatDesa = (penduduk) => TINGKAT_DESA.findLastIndex((t) => penduduk >= t.mulai);

/* ---------- Koin dan Pasar ---------- */

// Koin hanya didapat dari bermain, tidak bisa dibeli dengan uang.
export const KOIN_KEGIATAN = 5; // untuk tiap kegiatan harian yang selesai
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
  { id: 'bangku', jenis: 'hiasan', nama: 'Bangku kayu', buatan: true, syarat: 0, guna: 'Tempat bersantai. Rumah lebih nyaman.' },
  { id: 'lampion', jenis: 'hiasan', nama: 'Lampion mutiara', buatan: true, syarat: 0, guna: 'Menghias malam. Rumah lebih nyaman.' },
];
export const JENIS_BARANG = [
  { id: 'kendaraan', nama: 'Kendaraan', asli: null },
  { id: 'dinding', nama: 'Dinding', asli: 'Krem bawaan' },
  { id: 'bentuk', nama: 'Bentuk atap', asli: 'Limas bawaan' },
  { id: 'hiasan', nama: 'Hiasan halaman', asli: null },
];

// Barang yang sedang dipakai rumah: yang tidak dikenal dibuang, dinding dan atap paling banyak satu.
export function rapikanRagam(daftar) {
  if (!Array.isArray(daftar)) return [];
  const dipakai = new Set();
  return PASAR.filter((b) => {
    if (!daftar.includes(b.id) || dipakai.has(b.jenis) || b.jenis === 'kendaraan') return false; // sepeda bukan bagian rumah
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
  const putaran = Math.floor((nomor - 1) / NAMA_BLOK.length);
  return NAMA_BLOK[(nomor - 1) % NAMA_BLOK.length] + (putaran ? ` ${putaran + 1}` : '');
}
export const SALAM_TETANGGA = ['Assalamu’alaikum!', 'Rumahmu bagus!', 'Semangat, ya!', 'Semoga harimu menyenangkan!'];
// Yang bisa diucapkan saat bertemu warga lain. Sengaja pilihan saja, tanpa ketik bebas.
export const SAPAAN_BERTEMU = ['Assalamu’alaikum!', 'Wa’alaikumussalam!', 'Salam kenal, ya!', 'Ayo jalan bareng!', 'Terima kasih!', 'Sampai jumpa!'];
export const JUMLAH_PETAK = 12; // rumah per blok, sama dengan PETAK_TETANGGA di desa.js

// Bentuk daratan: pulau desa, pulau perumahan, Pulau Taman, dan jembatan di antaranya.
export const JARI_DESA = 34;
export const KAMPUNG = { x: 0, z: 60, jari: 20 };
export const TAMAN = { x: 51, z: 2, jari: 10 };
export const JELAJAH = { x: 74, z: 24, jari: 9 }; // hanya bisa dicapai dengan perahu

// Blok perumahan tersusun berpetak dan semuanya ada di peta yang sama. Blok 1 adalah KAMPUNG.
// Blok berikutnya mengitari blok sebelumnya, jadi selalu bersebelahan: 5 blok di putaran pertama, 9 di putaran kedua.
export const SEL_BLOK = 44; // jarak antarpusat blok
export function nomorDiSel(kol, baris) {
  const r = Math.max(Math.abs(kol), baris);
  if (baris < 0) return Infinity;
  if (!r) return 1;
  const awal = r * (2 * r - 1);
  if (kol === r) return awal + 1 + baris;
  if (baris === r) return awal + 1 + r + (r - kol);
  return awal + 1 + 3 * r + (r - baris);
}
export function letakBlok(nomor) {
  let r = 0;
  while ((r + 1) * (2 * r + 1) < nomor) r += 1;
  const n = nomor - r * (2 * r - 1) - 1; // urutan di putaran ini, mulai dari 0
  const [kol, baris] = !r ? [0, 0] : n <= r ? [r, n] : n <= 3 * r ? [2 * r - n, r] : [-r, 4 * r - n];
  return { kol, baris, x: KAMPUNG.x + kol * SEL_BLOK, z: KAMPUNG.z + baris * SEL_BLOK };
}
// Nomor blok terdekat dari satu titik, tanpa melihat apakah blok itu sudah dibuka.
export const blokDi = (x, z) => nomorDiSel(Math.round((x - KAMPUNG.x) / SEL_BLOK), Math.max(0, Math.round((z - KAMPUNG.z) / SEL_BLOK)));
export const diPerumahan = (x, z) => z > 38;
// Nomor rumah yang berlaku di seluruh desa, mulai dari 0.
export const nomorRumah = (kampung, petak) => (kampung - 1) * JUMLAH_PETAK + petak;

function diBlok(x, z, tepi, jumlah) {
  if (z < 38) return false;
  const kol = Math.round((x - KAMPUNG.x) / SEL_BLOK);
  const baris = Math.max(0, Math.round((z - KAMPUNG.z) / SEL_BLOK));
  if (nomorDiSel(kol, baris) > jumlah) return false;
  const dx = x - KAMPUNG.x - kol * SEL_BLOK;
  const dz = z - KAMPUNG.z - baris * SEL_BLOK;
  if (Math.hypot(dx, dz) < KAMPUNG.jari - tepi) return true;
  const setengah = 1.5 - tepi * 0.4; // jembatan antarblok
  return (Math.abs(dz - 1.9) < setengah && Math.abs(dx) > 17 && nomorDiSel(kol + Math.sign(dx), baris) <= jumlah)
    || (Math.abs(dx) < setengah && Math.abs(dz) > 17 && nomorDiSel(kol, baris + Math.sign(dz)) <= jumlah);
}

export const diJelajah = (x, z) => Math.hypot(x - JELAJAH.x, z - JELAJAH.z) < JELAJAH.jari;
export const diJembatanTaman = (x, z) => x > 33 && x < 41.5 && Math.abs(z - TAMAN.z) < 1.6;
export function diDarat(x, z, tepi = 0, jumlahBlok = 1) {
  return Math.hypot(x, z) < JARI_DESA - tepi
    || diBlok(x, z, tepi, jumlahBlok)
    || (Math.abs(x) < 1.5 - tepi * 0.4 && z > 30 && z < 43)
    || Math.hypot(x - TAMAN.x, z - TAMAN.z) < TAMAN.jari - tepi
    || Math.hypot(x - JELAJAH.x, z - JELAJAH.z) < JELAJAH.jari - tepi
    || (Math.abs(z - TAMAN.z) < 1.5 - tepi * 0.4 && x > 30 && x < 43);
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

export const RUPA_AWAL = { jenis: 'peci', baju: 0, atap: 0, kulit: 0, aksesori: 'tanpa' };

// Rupa yang tidak lengkap atau tidak dikenal diganti bawaannya, supaya data lama tetap bisa dipakai.
export function rapikanRupa(r) {
  const nomor = (n, daftar) => (Number.isInteger(n) && daftar[n] ? n : 0);
  return {
    jenis: JENIS_TOKOH.some((j) => j.id === r?.jenis) ? r.jenis : RUPA_AWAL.jenis,
    baju: nomor(r?.baju, WARNA_BAJU),
    atap: nomor(r?.atap, WARNA_ATAP),
    kulit: nomor(r?.kulit, WARNA_KULIT),
    aksesori: AKSESORI.some((a) => a.id === r?.aksesori) ? r.aksesori : RUPA_AWAL.aksesori,
  };
}
// Halaman versi lama hanya mengenal dua jenis tokoh dan lima warna baju.
export const rupaLama = ({ jenis, baju }) => ({ jenis: JENIS_TOKOH.find((j) => j.id === jenis)?.putri ? 'kerudung' : 'peci', baju: baju % 5 });

// Obrolan desa. Saringannya ada di server/saringan.mjs, aturannya di server/obrolan.mjs.
export const PANJANG_OBROLAN = 160;
export const DURASI_DIAM = [{ jam: 1, nama: '1 jam' }, { jam: 24, nama: '1 hari' }, { jam: 168, nama: '7 hari' }];
