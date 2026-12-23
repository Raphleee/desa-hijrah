// usaha.js: aturan profesi, barang, harga, dan lomba blok. Dipakai halaman web dan server.
// Setelah mengubah angka di sini, nyalakan ulang server.

export const TENAGA_HARIAN = 10; // tenaga penuh lagi tiap ganti hari
export const TENAGA_BEKAL = 5; // satu bekal sehari
export const PAKAI_PERKAKAS = 20; // satu perkakas dipakai untuk sekian kali kerja
export const BIAYA_GANTI_PROFESI = 30; // memilih pertama kali gratis
export const HADIAH_GUA = 2; // mutiara
export const KOIN_SULIT = 10; // jawaban benar studi kasus

// "beli": harga pedagang desa membeli dari warga. "jual": harga pedagang menjual, kalau ia punya.
export const BARANG = [
  { id: 'padi', nama: 'Padi', beli: 1 },
  { id: 'ikan', nama: 'Ikan segar', beli: 1 },
  { id: 'kayu', nama: 'Kayu', beli: 1 },
  { id: 'bijih', nama: 'Bijih besi', beli: 1 },
  { id: 'mutiara', nama: 'Mutiara', beli: 6 },
  { id: 'beras', nama: 'Beras', beli: 4, jual: 10, olahan: true },
  { id: 'ikan-asin', nama: 'Ikan asin', beli: 4, jual: 10, olahan: true },
  { id: 'papan', nama: 'Papan', beli: 4, jual: 10, olahan: true },
  { id: 'besi', nama: 'Besi', beli: 4, jual: 10, olahan: true },
  { id: 'bekal', nama: 'Bekal', beli: 11, guna: `Dimakan untuk menambah ${TENAGA_BEKAL} tenaga, sekali sehari.` },
  { id: 'perkakas', nama: 'Perkakas', beli: 16, guna: `Menambah 1 hasil untuk ${PAKAI_PERKAKAS} kali kerja.` },
  { id: 'bangku', nama: 'Bangku kayu', beli: 22, hiasan: true, guna: 'Hiasan halaman rumah.' },
  { id: 'lampion', nama: 'Lampion mutiara', beli: 24, hiasan: true, guna: 'Hiasan halaman rumah.' },
];
export const barang = (id) => BARANG.find((b) => b.id === id) ?? null;

export const PROFESI = [
  { id: 'petani', nama: 'Petani', tempat: ['sawah'] },
  { id: 'nelayan', nama: 'Nelayan', tempat: ['dermaga', 'karang'] },
  { id: 'tukang', nama: 'Tukang kayu', tempat: ['hutan'] },
  { id: 'pandai', nama: 'Pandai besi', tempat: ['tambang'] },
];

// Semua warga boleh bekerja di mana saja. Yang sesuai profesinya mendapat hasil lebih banyak.
export const TEMPAT_KERJA = [
  { id: 'sawah', nama: 'Sawah', hasil: 'padi', tenaga: 1, aksi: 'Panen padi' },
  { id: 'dermaga', nama: 'Dermaga', hasil: 'ikan', tenaga: 1, aksi: 'Memancing' },
  { id: 'hutan', nama: 'Hutan Kayu', hasil: 'kayu', tenaga: 1, aksi: 'Tebang kayu' },
  { id: 'tambang', nama: 'Tambang', hasil: 'bijih', tenaga: 1, aksi: 'Gali bijih' },
  { id: 'karang', nama: 'Pantai Mutiara', hasil: 'mutiara', tenaga: 3, aksi: 'Menyelam' },
];

export const RESEP = [
  { hasil: 'beras', profesi: 'petani', bahan: { padi: 3 } },
  { hasil: 'bekal', profesi: 'petani', bahan: { beras: 1, 'ikan-asin': 1 } },
  { hasil: 'ikan-asin', profesi: 'nelayan', bahan: { ikan: 3 } },
  { hasil: 'lampion', profesi: 'nelayan', bahan: { mutiara: 2, papan: 1 } },
  { hasil: 'papan', profesi: 'tukang', bahan: { kayu: 3 } },
  { hasil: 'bangku', profesi: 'tukang', bahan: { papan: 3, besi: 1 } },
  { hasil: 'besi', profesi: 'pandai', bahan: { bijih: 3 } },
  { hasil: 'perkakas', profesi: 'pandai', bahan: { besi: 2, papan: 1 } },
];

// Hasil sekali kerja. "pas" berarti menekan tepat saat penunjuk di tengah.
export function hasilKerja(tempat, { profesi, pas, perkakas }) {
  const cocok = PROFESI.find((p) => p.id === profesi)?.tempat.includes(tempat.id) ?? false;
  if (tempat.tenaga > 1) return cocok ? 2 : 1; // mutiara langka, tidak ditambah
  return (cocok ? 2 : 1) + (pas ? 1 : 0) + (perkakas ? 1 : 0);
}

/* ---------- Lapak warga ---------- */

export const MAKS_LAPAK = 5; // titipan per rumah
export const MAKS_JUMLAH = 99;
export const MAKS_HARGA = 200; // koin per barang
export const HARI_LAPAK = 14; // yang tidak laku dikembalikan ke gudang

/* ---------- Lomba blok ---------- */

// Yang dibandingkan bloknya, bukan orangnya. Berganti tiap Senin.
export const POIN = { misi: 3, sulit: 5, balok: 2, setor: 1 };
export const MAKS_SETOR = 5; // barang olahan yang bisa disumbangkan tiap hari
export const TARGET_PER_RUMAH = 12; // target seminggu = angka ini dikali jumlah rumah di blok
export const RUMAH_LOMBA = 3; // blok ikut dibandingkan kalau rumahnya sudah sebanyak ini
export const HADIAH_TARGET = 15;
export const HADIAH_JUARA = 25;
