// pilihan.js: angka, nama, dan warna yang dipakai bersama oleh menu, progres, dan dunia 3D.

// Harga tiap tahap rumah dalam bahan bangunan. Bahan didapat paling banyak 3 sehari.
export const TAHAP_RUMAH = [
  { nama: 'Gubuk', bahan: 0 },
  { nama: 'Rumah kayu', bahan: 6 },
  { nama: 'Rumah bata', bahan: 15 },
  { nama: 'Lantai dua', bahan: 30 },
];

// Pelengkap rumah. "syarat" adalah nomor tahap rumah yang harus sudah jadi.
export const TAMBAHAN = [
  { id: 'taman', nama: 'Taman dan pagar', bahan: 5, syarat: 1 },
  { id: 'buah', nama: 'Kebun buah', bahan: 12, syarat: 2 },
];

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

// Bentuk daratan: pulau desa, pulau perumahan, dan jembatan di antaranya.
export const JARI_DESA = 34;
export const KAMPUNG = { x: 0, z: 60, jari: 20 };
export function diDarat(x, z, tepi = 0) {
  return Math.hypot(x, z) < JARI_DESA - tepi
    || Math.hypot(x - KAMPUNG.x, z - KAMPUNG.z) < KAMPUNG.jari - tepi
    || (Math.abs(x) < 1.5 - tepi * 0.4 && z > 30 && z < 43);
}

export const JENIS_TOKOH = [
  { id: 'peci', nama: 'Berpeci' },
  { id: 'kerudung', nama: 'Berkerudung' },
];

export const WARNA_BAJU = [
  { nama: 'Kuning', kode: '#efb443' },
  { nama: 'Merah bata', kode: '#d1604a' },
  { nama: 'Biru', kode: '#4d86b8' },
  { nama: 'Ungu', kode: '#8d6bb0' },
  { nama: 'Putih', kode: '#f7f1e3' },
];

export const WARNA_ATAP = [
  { nama: 'Toska', kode: '#2f8580' },
  { nama: 'Merah bata', kode: '#c1553c' },
  { nama: 'Biru', kode: '#44719b' },
  { nama: 'Kuning', kode: '#d99a34' },
  { nama: 'Ungu', kode: '#7f629f' },
];

export const RUPA_AWAL = { jenis: 'peci', baju: 0, atap: 0 };
