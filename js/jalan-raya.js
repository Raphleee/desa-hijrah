// jalan-raya.js: Jalan Raya, persimpangan berlampu, halte, jembatan ke desa, dan kendaraan yang lewat.
// Letak jalannya dihitung di pilihan.js, jalur bisnya di rute.js.

import * as THREE from 'three';
import {
  AWAL_KOTA, LEBAR_RAYA, PETAK_KOTA, PUSAT_KOTA, RAYA_DESA, TERMINAL, letakBlok, nomorDiSel, rayaBuka, rayaKolom, rayaX, rayaZ, tengahSel,
} from './pilihan.js';
import { HALTE_DESA, halteDi, lampuKini, ujungUtara } from './rute.js';
import { satukanWarna } from './rupa.js';
import { WARNA_MEREK } from './merek.js';

const ASPAL = '#555c64';
const TROTOAR = '#c9c3b4';
const GARIS = '#f4f1e6';
const TIANG = '#3d4a52';
const SETENGAH = PETAK_KOTA / 2;
const TEPI = LEBAR_RAYA / 2; // dari garis tengah sampai tepi luar trotoar
const LAMPU_DATAR = [[-14, -4.4], [14, -4.4], [-3.8, 4.4], [14, 4.4]].map(([x, z]) => ({ x, z }));
const LAMPU_TEGAK = [[-4.4, -13], [4.4, -5], [-4.4, 9.5], [4.4, 14]].map(([x, z]) => ({ x, z }));
// Tiang lampu lalu lintas: letak, arah hadap, dan sumbu yang diaturnya (0 barat-timur, 1 utara-selatan).
const TIANG_SIMPANG = [[-4.45, -4.45, -Math.PI / 2, 0], [4.45, 4.45, Math.PI / 2, 0], [4.45, -4.45, Math.PI, 1], [-4.45, 4.45, 0, 1]];
const NYALA = { merah: '#ff4b3a', kuning: '#ffc93c', hijau: '#3ddc78' };
const MATI = '#23292d';

const MAKS_RUAS = 48;
const MAKS_SIMPANG = 24;
const MAKS_HALTE = 26;

/* ---------- Kendaraan ---------- */

const balok = (l, t, d, x = 0, y = 0, z = 0) => new THREE.BoxGeometry(l, t, d).translate(x, y + t / 2, z);
const roda = (x, z, jari) => [new THREE.CylinderGeometry(jari, jari, 0.26, 10).rotateZ(Math.PI / 2).translate(x, jari + 0.06, z), '#23292d'];
const empatRoda = (x, z, jari) => [-x, x].flatMap((a) => [-z, z].map((b) => roda(a, b, jari)));
const JENDELA = '#a9d6e2';
const LAMPU_DEPAN = '#ffe9a8';
const LAMPU_BELAKANG = '#ff6a55';
// Nama channel di kedua sisi bis dan di papan atapnya, supaya terbaca juga dari kamera atas. Di belakang ada logonya.
const PAPAN_BIS = [
  ...[-1, 1].flatMap((s) => [
    { lebar: 2.9, x: s * 0.985, y: 0.98, putar: (s * Math.PI) / 2 },
    { lebar: 4.8, x: s * 0.42, y: 2.6, putar: (s * Math.PI) / 2, rebah: 0.75 },
  ]),
  { jenis: 'bundar', lebar: 0.95, y: 1.5, z: -2.93, putar: Math.PI },
];
// Badan berwarna putih diwarnai per kendaraan. "kaca" ikut menyala saat malam.
const KENDARAAN_JALAN = {
  bis: {
    panjang: 5.8, laju: 6.5, warna: ['#1f3f73'],
    badan: [
      [balok(1.9, 1.65, 5.8, 0, 0.42), '#ffffff'], [balok(1.94, 0.3, 5.84, 0, 0.7), '#f6d27a'], [balok(1.7, 0.16, 5.3, 0, 2.07), '#e9e3d2'],
      [balok(1, 0.24, 1.2, 0, 2.2, -0.8), '#cfd6d8'], ...empatRoda(0.86, 1.85, 0.38),
    ],
    kaca: [
      ...[-1.9, -0.95, 0, 0.95, 1.9].map((z) => [balok(1.96, 0.62, 0.78, 0, 1.25, z), JENDELA]), [balok(1.7, 0.8, 0.06, 0, 1.1, 2.91), JENDELA],
      [balok(1.1, 0.24, 0.08, 0, 1.98, 2.86), '#ffd98a'], ...[-0.68, 0.68].flatMap((x) => [[balok(0.28, 0.2, 0.06, x, 0.6, 2.93), LAMPU_DEPAN], [balok(0.24, 0.2, 0.06, x, 0.6, -2.93), LAMPU_BELAKANG]]),
    ],
  },
  angkot: {
    panjang: 3.4, laju: 7.5, warna: ['#4d86b8', '#4f9a63', '#efb443'],
    badan: [[balok(1.5, 1.3, 3.1, 0, 0.36, -0.1), '#ffffff'], [balok(1.46, 0.6, 0.4, 0, 0.36, 1.6), '#ffffff'], [balok(1.4, 0.08, 2.7, 0, 1.66, -0.2), '#f3ecd9'], ...empatRoda(0.68, 1.05, 0.31)],
    kaca: [
      ...[-0.95, 0, 0.9].map((z) => [balok(1.55, 0.46, 0.68, 0, 1.02, z), JENDELA]), [balok(1.28, 0.56, 0.06, 0, 0.98, 1.46), JENDELA],
      ...[-0.52, 0.52].flatMap((x) => [[balok(0.24, 0.17, 0.06, x, 0.58, 1.8), LAMPU_DEPAN], [balok(0.18, 0.2, 0.06, x, 0.58, -1.67), LAMPU_BELAKANG]]),
    ],
  },
  mobil: {
    panjang: 3.3, laju: 8.5, warna: ['#d1604a', '#f7f1e3', '#7b858b', '#2c4a73', '#8d6bb0'],
    badan: [[balok(1.5, 0.55, 3.3, 0, 0.34), '#ffffff'], [balok(1.32, 0.5, 1.7, 0, 0.88, -0.2), '#ffffff'], ...empatRoda(0.68, 1, 0.31)],
    kaca: [
      [balok(1.36, 0.34, 0.68, 0, 0.94, 0.18), JENDELA], [balok(1.36, 0.34, 0.62, 0, 0.94, -0.6), JENDELA], [balok(1.16, 0.36, 0.05, 0, 0.94, 0.66), JENDELA],
      ...[-0.52, 0.52].flatMap((x) => [[balok(0.26, 0.16, 0.05, x, 0.58, 1.66), LAMPU_DEPAN], [balok(0.26, 0.16, 0.05, x, 0.58, -1.66), LAMPU_BELAKANG]]),
    ],
  },
};
const URUTAN = ['bis', 'mobil', 'angkot', 'mobil', 'angkot', 'bis', 'mobil', 'angkot', 'mobil', 'angkot', 'mobil', 'bis'];
const JAUH_HILANG = 100; // kendaraan yang lebih jauh dari ini dari tokoh dipindah ke jalan yang lebih dekat

const ARAH = [{ x: 1, z: 0 }, { x: 0, z: 1 }, { x: -1, z: 0 }, { x: 0, z: -1 }];
const LAJUR = 1.75;
const kiri = (d) => ({ x: d.z * LAJUR, z: -d.x * LAJUR });

// Jalan yang keluar dari satu persimpangan ke satu arah: panjangnya, dan persimpangan di ujungnya.
export function lenganRaya(i, b, arah, jumlah) {
  if (arah % 2) {
    const baris = arah === 1 ? b + 1 : b;
    if (baris < 0 || !rayaBuka.tegak(i, baris, jumlah)) return null;
    if (baris === 0) return { panjang: rayaZ(0) - TEPI - ujungUtara(i), tujuan: null };
    return { panjang: PETAK_KOTA, tujuan: [i, arah === 1 ? b + 1 : b - 1] };
  }
  const [dekat, jauh] = arah === 0 ? [2 * i, 2 * i + 1] : [2 * i - 1, 2 * i - 2];
  if (!rayaBuka.datar(dekat, b, jumlah)) return null;
  if (!rayaBuka.datar(jauh, b, jumlah)) return { panjang: PETAK_KOTA - 3, tujuan: null };
  return { panjang: PETAK_KOTA * 2, tujuan: [arah === 0 ? i + 1 : i - 1, b] };
}

function buatLaluLintas(bahan, bahanKaca, merek) {
  const grup = new THREE.Group();
  const boneka = new THREE.Object3D();
  const jumlahJenis = Object.fromEntries(Object.keys(KENDARAAN_JALAN).map((j) => [j, URUTAN.filter((u) => u === j).length]));
  const mesh = Object.fromEntries(Object.entries(KENDARAAN_JALAN).map(([id, k]) => [id, [[k.badan, bahan], [k.kaca, bahanKaca]].map(([isi, b]) => {
    const m = new THREE.InstancedMesh(satukanWarna(isi), b, jumlahJenis[id]);
    m.frustumCulled = false;
    m.count = 0;
    grup.add(m);
    return m;
  })]));
  if (merek) {
    const m = new THREE.InstancedMesh(merek.papan(PAPAN_BIS), merek.bahan, jumlahJenis.bis);
    m.frustumCulled = false;
    m.count = 0;
    grup.add(m);
    mesh.bis.push(m);
  }
  const warna = new THREE.Color();
  const nomorJenis = {};
  const semua = URUTAN.map((jenis) => {
    const n = nomorJenis[jenis] ?? 0;
    nomorJenis[jenis] = n + 1;
    const k = KENDARAAN_JALAN[jenis];
    mesh[jenis][0].setColorAt(n, warna.set(k.warna[n % k.warna.length]));
    return { jenis, n, panjang: k.panjang, laju: 0, cepat: k.laju * (0.9 + (n % 3) * 0.1), ruas: null, x: 0, z: 0, hadap: 0 };
  });
  let luas = 1;
  let aktif = 0;
  let simpang = []; // persimpangan di sekitar tokoh

  const lengan = (i, b, arah) => lenganRaya(i, b, arah, luas);

  // Masuk ke satu jalan dari persimpangannya. "balik" berarti kembali dari jalan buntu.
  function masukRuas(v, i, b, arah, l) {
    const d = ARAH[arah];
    const k = kiri(d);
    v.ruas = { i, b, arah, tujuan: l.tujuan, panjang: l.panjang, x: rayaX(i) + d.x * TEPI + k.x, z: rayaZ(b) + d.z * TEPI + k.z, kunci: `${i},${b},${arah}` };
    aturHenti(v);
  }
  function balik(v) {
    const { i, b, arah, panjang } = v.ruas;
    const pulang = (arah + 2) % 4;
    const d = ARAH[pulang];
    const k = kiri(d);
    v.ruas = { i, b, arah: pulang, tujuan: [i, b], panjang, x: rayaX(i) - d.x * (TEPI + panjang) + k.x, z: rayaZ(b) - d.z * (TEPI + panjang) + k.z, kunci: `${i},${b},${arah}b` };
    aturHenti(v);
  }
  // Bis berhenti sebentar di halte yang dilewatinya.
  function aturHenti(v) {
    v.s = 0;
    v.belok = null;
    v.henti = [];
    if (v.jenis !== 'bis' || v.ruas.arah % 2) return;
    const { arah, b, x, panjang } = v.ruas;
    const timur = arah === 0;
    const calon = timur ? [-3, -2, -1, 0, 1, 2, 3].map((k) => nomorDiSel(2 * v.ruas.i + k, b)).filter((n) => n <= luas && n !== PUSAT_KOTA) : b === 0 ? [PUSAT_KOTA] : [];
    v.henti = calon.map((n) => (halteDi(n).jalan.x - x) * (timur ? 1 : -1)).filter((s) => s > 4 && s < panjang - 4).sort((p, q) => p - q);
  }

  const dekatSekali = (v, { x, z }) => {
    const d = { x: Math.sin(v.hadap), z: Math.cos(v.hadap) };
    const maju = (x - v.x) * d.x + (z - v.z) * d.z;
    return maju > 0 && maju < v.panjang / 2 + 3.2 && Math.abs((x - v.x) * d.z - (z - v.z) * d.x) < 1.5;
  };

  // Menaruh kendaraan di jalan sekitar tokoh, tidak menimpa kendaraan lain.
  function tempatkan(v, pusat, acak) {
    for (let coba = 0; coba < 12; coba++) {
      const [i, b] = simpang[Math.floor(acak() * simpang.length)] ?? [0, 0];
      const arah = Math.floor(acak() * 4);
      const l = lengan(i, b, arah);
      if (!l) continue;
      masukRuas(v, i, b, arah, l);
      v.s = 3 + acak() * Math.max(1, l.panjang - 12);
      letakkanDiRuas(v);
      const jauh = Math.hypot(v.x - pusat.x, v.z - pusat.z);
      if (jauh > 12 && jauh < JAUH_HILANG && semua.every((o) => o === v || !o.ruas || Math.hypot(o.x - v.x, o.z - v.z) > 8)) {
        v.henti = v.henti.filter((s) => s > v.s + 2);
        v.laju = v.cepat;
        return;
      }
    }
    v.ruas = null; // dicoba lagi di langkah berikutnya
  }
  function letakkanDiRuas(v) {
    const d = ARAH[v.ruas.arah];
    v.x = v.ruas.x + d.x * v.s;
    v.z = v.ruas.z + d.z * v.s;
    v.hadap = Math.atan2(d.x, d.z);
  }

  function mulaiBelok(v) {
    const { tujuan, arah } = v.ruas;
    const [i, b] = tujuan;
    const pilihan = [0, 1, 2, 3].filter((a) => a !== (arah + 2) % 4).map((a) => ({ a, l: lengan(i, b, a) })).filter((p) => p.l);
    if (!pilihan.length) pilihan.push({ a: (arah + 2) % 4, l: lengan(i, b, (arah + 2) % 4) });
    v.pilih ??= pilihan[Math.floor(Math.random() * pilihan.length)];
    return { i, b, ...v.pilih };
  }
  // Melengkung dari ujung jalan ke awal jalan berikutnya.
  function belokKe(v, x, z, arah, masuk, simpangnya) {
    const dari = ARAH[v.ruas.arah];
    const ke = ARAH[arah];
    const jarak = Math.hypot(x - v.x, z - v.z);
    const lurus = arah === v.ruas.arah;
    const putar = (arah + 2) % 4 === v.ruas.arah;
    const tekuk = lurus ? jarak / 3 : putar ? 2.4 : jarak * 0.4;
    v.belok = {
      t: 0, lama: lurus ? jarak : putar ? 5.6 : jarak * 1.12, masuk, simpang: simpangnya, arah, asal: v.ruas.arah,
      p: [[v.x, v.z], [v.x + dari.x * tekuk, v.z + dari.z * tekuk], [x - ke.x * tekuk, z - ke.z * tekuk], [x, z]],
    };
  }

  function majukanSatu(v, dt, lampu, pusat) {
    let batas = v.cepat;
    if (dekatSekali(v, pusat)) batas = 0; // memberi jalan kepada pejalan kaki
    if (v.belok) {
      const m = v.belok;
      v.laju += Math.max(-dt * 14, Math.min(dt * 5, Math.min(batas, m.arah === m.asal ? 7 : 4.2) - v.laju));
      m.t = Math.min(1, m.t + (v.laju * dt) / m.lama);
      const { t } = m;
      const [a, b, c, d] = [(1 - t) ** 3, 3 * (1 - t) ** 2 * t, 3 * (1 - t) * t * t, t ** 3];
      const x = m.p[0][0] * a + m.p[1][0] * b + m.p[2][0] * c + m.p[3][0] * d;
      const z = m.p[0][1] * a + m.p[1][1] * b + m.p[2][1] * c + m.p[3][1] * d;
      if (Math.hypot(x - v.x, z - v.z) > 0.0005) v.hadap = Math.atan2(x - v.x, z - v.z);
      v.x = x;
      v.z = z;
      if (t >= 1) m.masuk();
      return;
    }
    const r = v.ruas;
    // Kendaraan di depan di jalan yang sama.
    for (const o of semua) {
      if (o === v || !o.ruas || o.belok || o.ruas.kunci !== r.kunci) continue;
      const sela = o.s - v.s - (o.panjang + v.panjang) / 2 - 1;
      if (o.s > v.s && sela < 6) batas = Math.min(batas, Math.max(0, sela * 1.6));
    }
    const garis = r.panjang - (r.tujuan ? v.panjang / 2 + 0.4 : 0);
    const sisa = garis - v.s;
    let boleh = true;
    if (r.tujuan) {
      const berikut = mulaiBelok(v);
      const ramai = semua.some((o) => o !== v && o.belok?.simpang === `${berikut.i},${berikut.b}` && !(o.belok.asal === r.arah || (o.belok.asal === (r.arah + 2) % 4 && o.belok.arah === o.belok.asal && berikut.a === r.arah)));
      const penuh = semua.some((o) => o !== v && o.ruas && !o.belok && o.ruas.kunci === `${berikut.i},${berikut.b},${berikut.a}` && o.s < o.panjang / 2 + v.panjang + 1);
      const jumlahLengan = [0, 1, 2, 3].filter((a) => lengan(berikut.i, berikut.b, a)).length;
      const merah = jumlahLengan > 2 && lampu[r.arah % 2] !== 'hijau';
      boleh = v.lewat || !(merah || ramai || penuh);
      if (boleh && sisa < 0.3) v.lewat = true; // sudah melewati garis, jangan berhenti di tengah
      if (!boleh) batas = Math.min(batas, Math.max(0, sisa * 1.7));
    } else batas = Math.min(batas, Math.max(3, sisa * 1.5));
    if (v.henti.length) {
      const keHalte = v.henti[0] - v.s;
      batas = Math.min(batas, Math.max(keHalte > 0.15 ? 0.6 : 0, keHalte * 1.4));
      if (keHalte <= 0.15) {
        v.tunggu = (v.tunggu ?? 2.4) - dt;
        if (v.tunggu <= 0) {
          v.tunggu = undefined;
          v.henti.shift();
        }
      }
    }
    v.laju += Math.max(-dt * 14, Math.min(dt * 4, batas - v.laju));
    v.s = Math.min(boleh ? r.panjang : Math.max(v.s, garis), v.s + Math.max(0, v.laju) * dt);
    letakkanDiRuas(v);
    if (v.s < r.panjang - 0.001) return;
    v.lewat = false;
    if (!r.tujuan) {
      const ke = (r.arah + 2) % 4;
      const k = kiri(ARAH[ke]);
      const p = kiri(ARAH[r.arah]);
      belokKe(v, v.x + k.x - p.x, v.z + k.z - p.z, ke, () => balik(v), '');
      return;
    }
    const { i, b, a, l } = mulaiBelok(v);
    v.pilih = null;
    const k = kiri(ARAH[a]);
    belokKe(v, rayaX(i) + ARAH[a].x * TEPI + k.x, rayaZ(b) + ARAH[a].z * TEPI + k.z, a, () => masukRuas(v, i, b, a, l), `${i},${b}`);
  }

  return {
    grup, semua,
    atur(jumlah, daftarSimpang) {
      simpang = daftarSimpang;
      if (jumlah === luas) return;
      luas = jumlah;
      for (const v of semua) { v.ruas = null; v.pilih = null; v.belok = null; }
    },
    // pusat: letak tokoh. Kendaraan hanya ada di sekitarnya.
    majukan(dt, pusat, lampu, acak = Math.random) {
      aktif = simpang.length ? Math.min(URUTAN.length, 3 + luas * 2) : 0;
      const n = Object.fromEntries(Object.keys(mesh).map((j) => [j, 0]));
      semua.forEach((v, urut) => {
        if (urut >= aktif) return;
        if (!v.ruas || Math.hypot(v.x - pusat.x, v.z - pusat.z) > JAUH_HILANG + 15) {
          Object.assign(v, { pilih: null, belok: null, lewat: false, tunggu: undefined });
          tempatkan(v, pusat, acak);
        } else majukanSatu(v, dt, lampu, pusat);
        n[v.jenis] = Math.max(n[v.jenis], v.n + 1);
        boneka.position.set(v.x, 0.05, v.z);
        boneka.rotation.set(0, v.hadap, 0);
        boneka.scale.setScalar(v.ruas ? 1 : 0);
        boneka.updateMatrix();
        for (const m of mesh[v.jenis]) m.setMatrixAt(v.n, boneka.matrix);
      });
      for (const [j, isi] of Object.entries(mesh)) for (const m of isi) { m.count = n[j]; m.instanceMatrix.needsUpdate = true; }
    },
    sembunyi() { for (const isi of Object.values(mesh)) for (const m of isi) m.count = 0; },
  };
}

/* ---------- Jalan, persimpangan, dan halte ---------- */

function halte(p, kaca, { kotak, tabung }) {
  p.tambah(kotak(3.2, 0.1, 1.2), '#a9a496', 0, 0.08, 0);
  for (const x of [-1.45, 1.45]) p.tambah(tabung(0.06, 0.06, 2.2, 6), TIANG, x, 0.1, -0.4);
  p.tambah(kotak(3.4, 0.12, 1.5), '#2f8580', 0, 2.3, 0);
  p.tambah(kotak(2.2, 0.1, 0.42), '#c48d57', 0, 0.5, -0.25);
  p.tambah(kotak(2.9, 0.9, 0.05), '#a9d6e2', 0, 0.95, -0.48);
  for (const x of [-0.8, 0.8]) p.tambah(kotak(0.1, 0.45, 0.36), TIANG, x, 0.1, -0.25);
  p.tambah(kotak(3.1, 0.54, 0.12), WARNA_MEREK.emas, 0, 2.42, 0.5);
}
const papanHalte = (merek) => merek.duaMuka({ lebar: 3, y: 2.69, z: 0.5 });

// Jembatan mobil dan Terminal Desa. Digambar bersama bangunan desa.
export function terminalDesa(p, kaca, alat) {
  const { kotak, tabung, cakram } = alat;
  p.di(0, 0);
  kaca.di(0, 0);
  const [mulai, akhir] = [TERMINAL.z + 2, AWAL_KOTA + 0.4];
  p.tambah(tabung(4.1, 5, 1.3, 20), '#cfc4a8', TERMINAL.x, -1.26, TERMINAL.z);
  p.tambah(cakram(4.1, 20), TROTOAR, TERMINAL.x, 0.055, TERMINAL.z);
  p.tambah(cakram(3.7, 20), ASPAL, TERMINAL.x, 0.068, TERMINAL.z);
  p.tambah(kotak(7, 0.5, akhir - mulai), '#8e8b82', RAYA_DESA, -0.43, (mulai + akhir) / 2);
  p.tambah(kotak(6.4, 0.02, akhir - mulai), ASPAL, RAYA_DESA, 0.068, (mulai + akhir) / 2);
  for (let z = mulai + 1; z < akhir; z += 2.2) p.tambah(kotak(0.14, 0.02, 1.1), GARIS, RAYA_DESA, 0.085, z);
  for (const sisi of [-3.45, 3.45]) {
    p.tambah(kotak(0.18, 0.14, akhir - 28), '#e9e3d2', RAYA_DESA + sisi, 0.72, (28 + akhir) / 2);
    for (let z = 28; z <= akhir; z += 2.1) p.tambah(kotak(0.2, 0.8, 0.2), '#e9e3d2', RAYA_DESA + sisi, 0, z);
    for (const z of [32, 37]) p.tambah(tabung(0.7, 0.8, 1.6, 8), '#8e8b82', RAYA_DESA + sisi * 0.6, -1.9, z);
  }
  const h = halteDi(HALTE_DESA);
  p.di(h.x, h.z, h.hadap);
  kaca.di(h.x, h.z, h.hadap);
  halte(p, kaca, alat);
  return alat.merek.papan(papanHalte(alat.merek), { x: h.x, z: h.z, putar: h.hadap });
}

const bundar = (x, z, jari) => ({ x, z, jari });
const rintanganHalte = (h) => {
  const [c, s] = [Math.cos(h.hadap), Math.sin(h.hadap)];
  return [-1.1, 0, 1.1].map((g) => bundar(h.x + g * c, h.z - g * s, 0.55));
};
export const RINTANGAN_TERMINAL = [
  ...rintanganHalte(halteDi(HALTE_DESA)),
  ...[-3.45, 3.45].flatMap((sisi) => Array.from({ length: 12 }, (_, i) => bundar(RAYA_DESA + sisi + Math.sign(sisi) * 0.2, 30 + i, 0.1))),
];

export function buatJalanRaya(alat) {
  const { Perakit, kotak, tabung, bahanWarna, bahanKaca, bahanSinar, bentukSinar, tiangLampu, merek } = alat;
  const grup = new THREE.Group();
  const boneka = new THREE.Object3D();
  function kembar(bentuk, bahan, maks) {
    const m = new THREE.InstancedMesh(bentuk, bahan, maks);
    m.frustumCulled = false;
    m.count = 0;
    grup.add(m);
    return m;
  }
  function taruh(m, x, z, putar = 0) {
    if (m.count >= m.instanceMatrix.count) return;
    boneka.position.set(x, 0, z);
    boneka.rotation.set(0, putar, 0);
    boneka.updateMatrix();
    m.setMatrixAt(m.count, boneka.matrix);
    m.count += 1;
  }
  function pasang(isi, maks) {
    const p = new Perakit();
    const kaca = new Perakit();
    isi(p, kaca);
    return [kembar(p.bentuk(), bahanWarna, maks), kembar(kaca.bentuk(), bahanKaca, maks)];
  }

  // Tanah, pasir, trotoar, aspal, dan garis untuk satu ruas. "datar" memanjang ke arah x.
  const ruas = (p, kaca, datar, lampu) => {
    const kotakRuas = (panjang, tinggi, lebar, warna, sepanjang, y, melintang) => (datar
      ? p.tambah(kotak(panjang, tinggi, lebar), warna, sepanjang, y, melintang) : p.tambah(kotak(lebar, tinggi, panjang), warna, melintang, y, sepanjang));
    kotakRuas(PETAK_KOTA, 1.3, LEBAR_RAYA, '#86ad5a', 0, -1.32, 0);
    kotakRuas(PETAK_KOTA + 5, 0.8, LEBAR_RAYA + 5, '#e8cf9a', 0, -1.2, 0);
    for (const sisi of [-4.25, 4.25]) kotakRuas(PETAK_KOTA, 0.09, 1.5, TROTOAR, 0, 0, sisi);
    kotakRuas(PETAK_KOTA, 0.02, 7, ASPAL, 0, 0.045, 0);
    for (let s = -17.4; s < 18; s += 2.32) if (!datar || Math.abs(s) > 2.4) kotakRuas(1.2, 0.02, 0.14, GARIS, s, 0.062, 0);
    for (const sisi of [-3.3, 3.3]) kotakRuas(PETAK_KOTA, 0.02, 0.1, GARIS, 0, 0.06, sisi);
    for (const l of lampu) tiangLampu(p, kaca, l);
  };
  const datar = pasang((p, kaca) => {
    ruas(p, kaca, true, LAMPU_DATAR);
    for (let z = -2.8; z <= 2.8; z += 1.12) p.tambah(kotak(3.4, 0.02, 0.6), GARIS, 0, 0.072, z); // penyeberangan di depan pintu masuk blok
  }, MAKS_RUAS);
  const tegak = pasang((p, kaca) => ruas(p, kaca, false, LAMPU_TEGAK), MAKS_RUAS);
  const sinarDatar = kembar(bentukSinar(LAMPU_DATAR).translate(0, 0.16, 0), bahanSinar, MAKS_RUAS);
  const sinarTegak = kembar(bentukSinar(LAMPU_TEGAK).translate(0, 0.16, 0), bahanSinar, MAKS_RUAS);

  const simpang = kembar((() => {
    const p = new Perakit();
    p.tambah(kotak(LEBAR_RAYA, 1.3, LEBAR_RAYA), '#86ad5a', 0, -1.32, 0);
    p.tambah(kotak(LEBAR_RAYA + 5, 0.8, LEBAR_RAYA + 5), '#e8cf9a', 0, -1.2, 0);
    p.tambah(kotak(LEBAR_RAYA, 0.06, LEBAR_RAYA), ASPAL, 0, 0.003, 0);
    for (const x of [-4.25, 4.25]) for (const z of [-4.25, 4.25]) p.tambah(kotak(1.5, 0.09, 1.5), TROTOAR, x, 0, z);
    for (let i = -2; i <= 2; i++) { // zebra cross di keempat sisi
      for (const s of [-4.2, 4.2]) {
        p.tambah(kotak(0.6, 0.02, 1.3), GARIS, i * 1.25, 0.062, s);
        p.tambah(kotak(1.3, 0.02, 0.6), GARIS, s, 0.062, i * 1.25);
      }
    }
    return p.bentuk();
  })(), bahanWarna, MAKS_SIMPANG);
  const tiang = kembar((() => {
    const p = new Perakit();
    for (const [x, z, putar] of TIANG_SIMPANG) {
      p.di(x, z, putar);
      p.tambah(tabung(0.07, 0.1, 2.5, 6), TIANG);
      p.tambah(kotak(0.52, 1.5, 0.36), '#2b3338', 0, 2.4, 0);
      p.tambah(kotak(0.62, 0.08, 0.6), '#2b3338', 0, 3.9, 0.08);
    }
    return p.bentuk();
  })(), bahanWarna, MAKS_SIMPANG);
  const lampuSimpang = kembar(new THREE.IcosahedronGeometry(0.18, 1), new THREE.MeshBasicMaterial(), MAKS_SIMPANG * 12);
  const meshHalte = [...pasang((p, kaca) => halte(p, kaca, alat), MAKS_HALTE), kembar(merek.papan(papanHalte(merek)), merek.bahan, MAKS_HALTE)];
  const semuaMesh = [...datar, ...tegak, sinarDatar, sinarTegak, simpang, tiang, lampuSimpang, ...meshHalte];

  const laluLintas = buatLaluLintas(bahanWarna, bahanKaca, merek);
  grup.add(laluLintas.grup);

  // Bis yang ditumpangi tokoh.
  const bis = new THREE.Group();
  bis.add(new THREE.Mesh(satukanWarna(KENDARAAN_JALAN.bis.badan.map(([g, w]) => [g.clone(), w === '#ffffff' ? KENDARAAN_JALAN.bis.warna[0] : w])), bahanWarna), new THREE.Mesh(satukanWarna(KENDARAAN_JALAN.bis.kaca.map(([g, w]) => [g.clone(), w])), bahanKaca));
  bis.add(new THREE.Mesh(merek.papan(PAPAN_BIS), merek.bahan));
  bis.visible = false;
  grup.add(bis);

  let berlampu = []; // [i, baris] persimpangan yang punya lampu
  let lampuLalu = '';
  const warna = new THREE.Color();
  function warnaiLampu(kini) {
    const kunci = kini.join() + berlampu.length;
    if (kunci === lampuLalu) return false;
    lampuLalu = kunci;
    berlampu.forEach((_, n) => TIANG_SIMPANG.forEach(([, , , sumbu], t) => ['hijau', 'kuning', 'merah'].forEach((w, i) => {
      lampuSimpang.setColorAt(n * 12 + t * 3 + i, warna.set(kini[sumbu] === w ? NYALA[w] : MATI));
    })));
    if (lampuSimpang.instanceColor) lampuSimpang.instanceColor.needsUpdate = true;
    return true;
  }

  // sekitar: blok yang sedang digambar, lihat blok.js.
  function atur(sekitar, jumlah) {
    for (const m of semuaMesh) m.count = 0;
    const [d, t, s] = [new Map(), new Map(), new Map()];
    for (const { kol, baris, nomor } of sekitar) {
      const i = rayaKolom(kol);
      for (const b of [baris, baris - 1]) {
        if (b < 0) continue;
        d.set(`${kol},${b}`, [kol, b]);
        s.set(`${i},${b}`, [i, b]);
      }
      t.set(`${i},${baris}`, [i, baris]);
      const h = halteDi(nomor);
      for (const m of meshHalte) taruh(m, h.x, h.z, h.hadap);
    }
    for (const [kol, b] of d.values()) for (const m of [...datar, sinarDatar]) taruh(m, tengahSel(kol, 0).x, rayaZ(b));
    for (const [i, b] of t.values()) for (const m of [...tegak, sinarTegak]) taruh(m, rayaX(i), AWAL_KOTA + SETENGAH + b * (PETAK_KOTA + LEBAR_RAYA));
    berlampu = [];
    for (const [i, b] of s.values()) {
      taruh(simpang, rayaX(i), rayaZ(b));
      if ([0, 1, 2, 3].filter((a) => lenganRaya(i, b, a, jumlah)).length < 3 || tiang.count >= MAKS_SIMPANG) continue;
      berlampu.push([i, b]);
      taruh(tiang, rayaX(i), rayaZ(b));
      for (const [x, z, putar] of TIANG_SIMPANG) {
        for (const y of [2.68, 3.15, 3.62]) {
          boneka.position.set(rayaX(i) + x + Math.sin(putar) * 0.19, y, rayaZ(b) + z + Math.cos(putar) * 0.19);
          boneka.updateMatrix();
          lampuSimpang.setMatrixAt(lampuSimpang.count, boneka.matrix);
          lampuSimpang.count += 1;
        }
      }
    }
    lampuLalu = '';
    warnaiLampu(lampuKini(Date.now() / 1000));
    for (const m of semuaMesh) {
      m.visible = m.count > 0;
      m.instanceMatrix.needsUpdate = true;
    }
    laluLintas.atur(jumlah, [...s.values()]);
  }

  // Rintangan milik satu blok: jalan raya di sekelilingnya. "sudah" mencegah pencatatan ganda.
  function rintangan(nomor, sudah) {
    const { kol, baris } = letakBlok(nomor);
    const i = rayaKolom(kol);
    const hasil = rintanganHalte(halteDi(nomor));
    const catat = (kunci, isi) => {
      if (sudah.has(kunci)) return;
      sudah.add(kunci);
      hasil.push(...isi());
    };
    for (const b of [baris, baris - 1]) {
      if (b < 0) continue;
      catat(`d${kol},${b}`, () => LAMPU_DATAR.map((l) => bundar(tengahSel(kol, 0).x + l.x, rayaZ(b) + l.z, 0.15)));
      catat(`s${i},${b}`, () => TIANG_SIMPANG.map(([x, z]) => bundar(rayaX(i) + x, rayaZ(b) + z, 0.15)));
    }
    catat(`t${i},${baris}`, () => LAMPU_TEGAK.map((l) => bundar(rayaX(i) + l.x, AWAL_KOTA + SETENGAH + baris * (PETAK_KOTA + LEBAR_RAYA) + l.z, 0.15)));
    return hasil;
  }

  return {
    grup, atur, rintangan, bis,
    // Mengembalikan true kalau layar perlu digambar ulang.
    lampu: () => warnaiLampu(lampuKini(Date.now() / 1000)),
    lewat: (dt, pusat) => laluLintas.majukan(dt, pusat, lampuKini(Date.now() / 1000)),
    sepi: laluLintas.sembunyi,
    get kendaraan() { return laluLintas.semua; },
  };
}
export { buatLaluLintas };
