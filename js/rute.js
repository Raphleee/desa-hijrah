// rute.js: letak halte dan jalur Bis Kota. Hanya hitungan, tanpa Three.js, jadi mudah diuji.

import {
  AWAL_KOTA, PUSAT_KOTA, RAYA_DESA, TERMINAL, diPerumahan, blokDi, letakBlok, rayaBuka, rayaKolom, rayaX, rayaZ,
} from './pilihan.js';

export const HALTE_DESA = 'desa';
const GESER_HALTE = 7.5; // halte berada di samping pintu masuk blok, bukan di depannya
const LAJUR = 1.75; // dari garis tengah ke tengah lajur. Kendaraan melaju di kiri

// Halte satu blok: tiangnya, tempat menunggu, dan titik di jalan tempat bis berhenti.
export function halteDi(tempat) {
  if (tempat === HALTE_DESA) {
    return { id: 'haltedesa', x: -18.9, z: 26, hadap: -Math.PI / 2, tunggu: { x: -20.2, z: 24.6 }, jalan: { x: RAYA_DESA, z: 25 } };
  }
  const b = letakBlok(tempat);
  if (tempat === PUSAT_KOTA) { // di tepi utara Pusat Kota, jadi dekat dari Blok 1
    const z = rayaZ(b.baris - 1);
    return { id: 'halte0', x: b.x - GESER_HALTE, z: z + 4.7, hadap: Math.PI, tunggu: { x: b.x - GESER_HALTE + 2.2, z: z + 4.2 }, jalan: { x: b.x - GESER_HALTE, z } };
  }
  const z = rayaZ(b.baris);
  return { id: `halte${tempat}`, x: b.x + GESER_HALTE, z: z - 4.7, hadap: 0, tunggu: { x: b.x + GESER_HALTE - 2.2, z: z - 4.2 }, jalan: { x: b.x + GESER_HALTE, z } };
}

// Halte terdekat dari satu titik.
export function halteDekat({ x, z }, jumlah) {
  if (!diPerumahan(x, z)) return HALTE_DESA;
  const sini = blokDi(x, z, jumlah);
  const b = letakBlok(sini);
  // Halte di baris sebelah utara bisa lebih dekat kalau berdiri di tepi atas blok.
  const calon = [sini, ...(b.baris > 0 ? [blokDi(b.x, b.z - 47, jumlah)] : []), blokDi(b.x, b.z + 47, jumlah)];
  const jauh = (n) => { const h = halteDi(n).tunggu; return Math.hypot(h.x - x, h.z - z); };
  return calon.reduce((a, n) => (jauh(n) < jauh(a) ? n : a));
}

const kunci = (r) => r.join();
// Ruas yang bersambung. d: jalan barat-timur di depan satu kolom, t: jalan utara-selatan, s: persimpangan.
function tetanggaRuas([jenis, a, b], jumlah) {
  let calon;
  if (jenis === 's') calon = [['d', 2 * a - 1, b], ['d', 2 * a, b], ['t', a, b], ['t', a, b + 1]];
  else if (jenis === 't') calon = [['s', a, b], ['s', a, b - 1]];
  else calon = [['s', rayaKolom(a), b], ['d', a % 2 ? a - 1 : a + 1, b]];
  return calon.filter(([j, x, y]) => y >= 0 && rayaBuka[{ d: 'datar', t: 'tegak', s: 'simpang' }[j]](x, y, jumlah));
}
function ruasHalte(tempat) {
  if (tempat === HALTE_DESA) return ['t', 0, 0];
  const b = letakBlok(tempat);
  return ['d', b.kol, tempat === PUSAT_KOTA ? b.baris - 1 : b.baris];
}

// Titik belok dari satu halte ke halte lain, mengikuti jalan raya. null kalau tidak tersambung.
export function ruteBis(dari, ke, jumlah) {
  const awal = ruasHalte(dari);
  const akhir = kunci(ruasHalte(ke));
  const asal = new Map([[kunci(awal), null]]);
  const antre = [awal];
  for (let i = 0; i < antre.length && !asal.has(akhir); i++) {
    for (const r of tetanggaRuas(antre[i], jumlah)) {
      if (asal.has(kunci(r))) continue;
      asal.set(kunci(r), antre[i]);
      antre.push(r);
    }
  }
  if (!asal.has(akhir)) return null;
  const titik = [halteDi(ke).jalan];
  for (let r = ruasHalte(ke); r; r = asal.get(kunci(r))) if (r[0] === 's') titik.push({ x: rayaX(r[1]), z: rayaZ(r[2]) });
  titik.push(halteDi(dari).jalan);
  titik.reverse();
  // Titik yang segaris tidak perlu disimpan.
  return titik.filter((p, i) => {
    const a = titik[i - 1];
    const b = titik[i + 1];
    return !a || !b || Math.abs((p.x - a.x) * (b.z - p.z) - (p.z - a.z) * (b.x - p.x)) > 0.01;
  });
}

const kiri = (d) => ({ x: d.z * LAJUR, z: -d.x * LAJUR });
const arahKe = (a, b) => {
  const n = Math.hypot(b.x - a.x, b.z - a.z) || 1;
  return { x: (b.x - a.x) / n, z: (b.z - a.z) / n };
};

// Garis yang dilalui bis: di lajur kiri, dengan belokan yang dibulatkan.
export function garisBis(titik) {
  const arah = titik.slice(1).map((p, i) => arahKe(titik[i], p));
  const geser = titik.map((p, i) => {
    const a = i > 0 ? kiri(arah[i - 1]) : { x: 0, z: 0 };
    const b = i < arah.length ? kiri(arah[i]) : { x: 0, z: 0 };
    return { x: p.x + a.x + b.x, z: p.z + a.z + b.z };
  });
  const hasil = [geser[0]];
  for (let i = 1; i < geser.length - 1; i++) {
    const [p, a, b] = [geser[i], arahKe(geser[i], geser[i - 1]), arahKe(geser[i], geser[i + 1])];
    const r = Math.min(3.4, Math.hypot(p.x - geser[i - 1].x, p.z - geser[i - 1].z) / 2.1, Math.hypot(p.x - geser[i + 1].x, p.z - geser[i + 1].z) / 2.1);
    for (let k = 0; k <= 6; k++) {
      const t = k / 6;
      const [u, v] = [(1 - t) ** 2 * r, t ** 2 * r];
      hasil.push({ x: p.x + a.x * u + b.x * v, z: p.z + a.z * u + b.z * v });
    }
  }
  hasil.push(geser.at(-1));
  let panjang = 0;
  return hasil.map((p, i) => {
    if (i) panjang += Math.hypot(p.x - hasil[i - 1].x, p.z - hasil[i - 1].z);
    return { ...p, jauh: panjang };
  });
}
export function titikDiGaris(garis, jauh) {
  let i = 1;
  while (i < garis.length - 1 && garis[i].jauh < jauh) i += 1;
  const [a, b] = [garis[i - 1], garis[i]];
  const t = Math.min(1, Math.max(0, (jauh - a.jauh) / (b.jauh - a.jauh || 1)));
  return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, arah: Math.atan2(b.x - a.x, b.z - a.z) };
}

/* ---------- Lampu lalu lintas ---------- */

// Berganti menurut jam, jadi sama di semua layar. Mengembalikan warna untuk [barat-timur, utara-selatan].
const PUTARAN = 18;
export function lampuKini(detik) {
  const t = ((detik % PUTARAN) + PUTARAN) % PUTARAN;
  const satu = (u) => (u < 6.5 ? 'hijau' : u < 8 ? 'kuning' : 'merah');
  return [satu(t), satu((t + PUTARAN / 2) % PUTARAN)];
}

// Ujung utara jalan yang tidak menyambung ke desa berhenti di tepi laut.
export const ujungUtara = (i) => (i === 0 ? TERMINAL.z + 1.5 : AWAL_KOTA + 3.5);
