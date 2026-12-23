// usaha.js: aturan profesi, barang, harga, dan lomba blok. Dipakai halaman web dan server.
// Setelah mengubah angka di sini, nyalakan ulang server.

export const TENAGA_HARIAN = 10; // tenaga penuh lagi tiap ganti hari
export const TENAGA_BEKAL = 5;
// Makanan dan tenaga yang ditambahkannya.
export const MAKANAN = { bekal: TENAGA_BEKAL, beras: 2, 'ikan-asin': 2 };
export const MAKAN_SEHARI = 3;
export const BONUS_DAPUR = 1; // tambahan tiap makan kalau ada Dapur di dalam rumah
// Barang yang dirakit menjadi bahan bangunan untuk memperbesar rumah.
export const RAKIT = { papan: 2, besi: 1 };
export const RAKIT_SEHARI = 2;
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
  { id: 'bekal', nama: 'Bekal', beli: 11, },
  { id: 'perkakas', nama: 'Perkakas', beli: 16, guna: `Menambah 1 hasil untuk ${PAKAI_PERKAKAS} kali kerja.` },
  { id: 'bangku', nama: 'Bangku kayu', beli: 22, hiasan: true, guna: 'Dipasang di halaman rumah.' },
  { id: 'lampion', nama: 'Lampion mutiara', beli: 24, hiasan: true, guna: 'Dipasang di halaman rumah.' },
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

// Gerak tokoh di tiap tempat kerja. "lama" adalah detik untuk sekali kerja.
export const LAMA_KERJA = 2.4;
export const GERAK_KERJA = { sawah: 'panen', dermaga: 'pancing', hutan: 'tebang', tambang: 'gali', karang: 'selam' };

// Hasil sekali kerja. "pas" berarti menekan tepat saat penunjuk di tengah.
export function hasilKerja(tempat, { profesi, pas, perkakas }) {
  const cocok = PROFESI.find((p) => p.id === profesi)?.tempat.includes(tempat.id) ?? false;
  if (tempat.tenaga > 1) return cocok ? 2 : 1; // mutiara langka, tidak ditambah
  return (cocok ? 2 : 1) + (pas ? 1 : 0) + (perkakas ? 1 : 0);
}

/* ---------- Hadiah dari admin, untuk sekali kirim ---------- */

export const MAKS_KOIN_HADIAH = 5000;
export const MAKS_BAHAN_HADIAH = 60;
export const MAKS_PENGUMUMAN = 5;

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

/* ---------- Tingkat keahlian ---------- */

// Naik karena bekerja dan membuat barang sesuai profesi. Hanya terlihat oleh pemiliknya.
export const TINGKAT = [
  { nama: 'Pemula', mulai: 0 },
  { nama: 'Terampil', mulai: 30 },
  { nama: 'Mahir', mulai: 100 },
  { nama: 'Ahli', mulai: 220 },
  { nama: 'Empu', mulai: 400 },
];
export const tingkatDari = (n) => TINGKAT.findLastIndex((t) => n >= t.mulai);
// Tiap tingkat menambah 1 hasil untuk setiap 4 kali kerja: Terampil sekali, Empu setiap kali.
export function bonusAhli(n) {
  const t = tingkatDari(n);
  return Math.floor(((n + 1) * t) / 4) - Math.floor((n * t) / 4);
}

/* ---------- Kurir desa ---------- */

export const KURIR_SEHARI = 5;
export const UPAH_KURIR = 4;
export const BONUS_KURIR = 3; // kalau sampai sebelum waktunya habis
export const WAKTU_KURIR = 25; // detik
export const ISI_PAKET = ['sekarung beras', 'sekotak ikan asin', 'seikat papan', 'sebungkus bekal', 'sekotak perkakas', 'sekeranjang buah'];

/* ---------- Gerak tokoh ---------- */

export const GERAK = [
  { id: 'lambai', nama: 'Lambaikan tangan', lama: 4 },
  { id: 'duduk', nama: 'Duduk', lama: Infinity }, // sampai berjalan lagi
  { id: 'tepuk', nama: 'Tepuk tangan', lama: 4 },
  { id: 'lompat', nama: 'Lompat girang', lama: 4 },
];

/* ---------- Isi rumah ---------- */

// Ukuran dalam petak lantai [lebar, dalam]. "harga" dibayar koin, "bahan" dibuat dari isi gudang.
// "alas" boleh ditimpa perabot lain. "syarat" adalah tahap rumah.
export const PERABOT = [
  { id: 'tikar', nama: 'Tikar', ukuran: [2, 2], harga: 12, alas: true },
  { id: 'karpet', nama: 'Karpet', ukuran: [3, 2], harga: 35, alas: true, syarat: 1 },
  { id: 'kasur', nama: 'Kasur', ukuran: [1, 2], harga: 25 },
  { id: 'ranjang', nama: 'Ranjang besar', ukuran: [2, 2], bahan: { papan: 5 }, syarat: 1 },
  { id: 'kursi', nama: 'Kursi', ukuran: [1, 1], bahan: { papan: 1 } },
  { id: 'meja', nama: 'Meja', ukuran: [2, 1], bahan: { papan: 2 } },
  { id: 'sofa', nama: 'Sofa', ukuran: [2, 1], harga: 50, syarat: 1 },
  { id: 'lemari', nama: 'Lemari', ukuran: [2, 1], bahan: { papan: 4 }, syarat: 1 },
  { id: 'rak', nama: 'Rak buku', ukuran: [2, 1], bahan: { papan: 3 } },
  { id: 'kompor', nama: 'Dapur', ukuran: [2, 1], bahan: { besi: 3, papan: 1 }, syarat: 1, guna: `Tiap makan menambah ${BONUS_DAPUR} tenaga lagi` },
  { id: 'laptop', nama: 'Meja belajar', ukuran: [2, 1], harga: 70, syarat: 2 },
  { id: 'lampu', nama: 'Lampu berdiri', ukuran: [1, 1], bahan: { besi: 1 } },
  { id: 'tanaman', nama: 'Tanaman pot', ukuran: [1, 1], harga: 10 },
  { id: 'akuarium', nama: 'Akuarium', ukuran: [2, 1], bahan: { mutiara: 2, besi: 1 }, syarat: 2 },
];
export const perabot = (id) => PERABOT.find((p) => p.id === id) ?? null;
export const MAKS_PERABOT = 40;

/* ---------- Dari mana barang didapat dan untuk apa ---------- */

// Disusun dari aturan di atas, jadi selalu cocok dengan permainannya.
const kecil = (id) => barang(id).nama.toLowerCase();
export const tulisBahan = (bahan) => Object.entries(bahan).map(([id, n]) => `${n} ${kecil(id)}`).join(' + ');

export function asalBarang(id) {
  const hasil = TEMPAT_KERJA.filter((t) => t.hasil === id).map((t) => `${t.aksi} di ${t.nama}`);
  if (id === 'mutiara') hasil.push('Gua Teka-teki');
  for (const r of RESEP) if (r.hasil === id) hasil.push(`Dibuat ${PROFESI.find((p) => p.id === r.profesi).nama.toLowerCase()} dari ${tulisBahan(r.bahan)}`);
  hasil.push(barang(id).jual ? `Lapak warga atau pedagang (${barang(id).jual} koin)` : 'Lapak warga');
  return hasil;
}

export function gunaBarang(id) {
  const b = barang(id);
  const hasil = [];
  if (MAKANAN[id]) hasil.push(`Dimakan: tenaga +${MAKANAN[id]}`);
  if (b.guna) hasil.push(b.guna);
  for (const r of RESEP) if (r.bahan[id]) hasil.push(`Bahan ${kecil(r.hasil)}`);
  if (RAKIT[id]) hasil.push('Dirakit jadi bahan bangunan untuk memperbesar rumah');
  const isi = PERABOT.filter((p) => p.bahan?.[id]).map((p) => p.nama.toLowerCase());
  if (isi.length) hasil.push(`Perabot: ${isi.join(', ')}`);
  if (b.olahan) hasil.push(`Disumbangkan ke lomba blok: ${POIN.setor} poin`);
  hasil.push(`Dijual ke pedagang: ${b.beli} koin`);
  return hasil;
}
export const RUANG = [[5, 5], [6, 6], [8, 7], [10, 8]]; // lebar dan dalam ruangan di tiap tahap rumah

// Petak yang ditempati satu perabot. Putaran ganjil menukar lebar dan dalamnya.
export function tapakPerabot({ id, x, z, putar }) {
  const [l, d] = perabot(id).ukuran;
  return putar % 2 ? { x, z, l: d, d: l } : { x, z, l, d };
}
const bertumpuk = (a, b) => a.x < b.x + b.l && b.x < a.x + a.l && a.z < b.z + b.d && b.z < a.z + a.d;

// Perabot ditulis pendek, misalnya "meja,2,0,1": id, petak x, petak z, putaran 0-3.
export function bacaTata(daftar) {
  if (!Array.isArray(daftar)) return [];
  return daftar.slice(0, MAKS_PERABOT).flatMap((t) => {
    const m = /^([a-z]+),(\d{1,2}),(\d{1,2}),([0-3])$/.exec(t);
    return m && perabot(m[1]) ? [{ id: m[1], x: Number(m[2]), z: Number(m[3]), putar: Number(m[4]) }] : [];
  });
}
export const tulisTata = (isi) => isi.map((p) => `${p.id},${p.x},${p.z},${p.putar}`);

// Bolehkah perabot diletakkan di sana? "lain" adalah perabot yang sudah ada.
export function muat(p, lain, tahap) {
  const [lebar, dalam] = RUANG[tahap] ?? RUANG[0];
  const t = tapakPerabot(p);
  if (t.x < 0 || t.z < 0 || t.x + t.l > lebar || t.z + t.d > dalam) return false;
  const alas = Boolean(perabot(p.id).alas);
  return lain.every((q) => Boolean(perabot(q.id).alas) !== alas || !bertumpuk(t, tapakPerabot(q)));
}
