// kota.js: Pusat Kota di sebelah selatan Blok 1. Bangunannya bertambah dan meninggi mengikuti jumlah warga.
// Jalannya selalu kosong: bangunan hanya berdiri di empat petak di sela dua jalan yang bersilang.

import * as THREE from 'three';
import { PETAK_KOTA, PUSAT_KOTA, letakBlok, tingkatDesa } from './pilihan.js';
import { satukanWarna } from './rupa.js';
import { WARNA_MEREK } from './merek.js';

const PENUH = 1000; // jumlah warga saat semua kapling terisi
const PALING_SEDIKIT = 4;
const { x: X, z: Z } = letakBlok(PUSAT_KOTA);
const JALAN_TENGAH = 2; // jarak jalan barat-timur dari pusat petak, sama dengan di blok perumahan

const kotak = (l, t, d, x = 0, y = 0, z = 0) => new THREE.BoxGeometry(l, t, d).translate(x, y + t / 2, z);
const tabung = (a, b, t, y = 0, sisi = 8, x = 0, z = 0) => new THREE.CylinderGeometry(a, b, t, sisi).translate(x, y + t / 2, z);

// Dinding berwarna putih supaya bisa diwarnai per bangunan. Jendela dan lisnya tetap.
const PUTIH = '#ffffff';
const NYALA = '#ffe39c';
const KACA = '#7fb4c8';
const pita = (l, d, lantai, tinggi, warna, awal) => Array.from({ length: lantai }, (_, i) => [kotak(l, 0.34, d, 0, awal + i * tinggi), i % 3 === 1 ? NYALA : warna]);
const BANGUNAN = {
  kios: () => [
    [kotak(2.4, 1.7, 1.7, 0, 0, -0.3), PUTIH], [kotak(2.8, 0.12, 2.7, 0, 1.75), '#c1553c'], [kotak(2.2, 0.7, 0.4, 0, 0, 0.75), '#c48d57'],
    ...[-1.2, 1.2].map((x) => [kotak(0.09, 1.75, 0.09, x, 0, 1.2), '#70452c']), ...[-0.7, 0, 0.7].map((x) => [kotak(0.42, 0.2, 0.3, x, 0.7, 0.75), '#e8b23f']),
  ],
  ruko: () => [
    [kotak(3.1, 2.9, 2.7), PUTIH], [kotak(3.2, 0.14, 2.8, 0, 2.9), '#e8dcc0'], [kotak(2.7, 0.9, 0.08, 0, 0.1, 1.35), '#5b3b28'],
    [kotak(3.1, 0.12, 0.7, 0, 1.15, 1.55), '#c1553c'], ...[-0.95, 0, 0.95].map((x) => [kotak(0.55, 0.62, 0.08, x, 1.75, 1.35), NYALA]),
  ],
  gedung: () => [
    [kotak(3, 6.4, 3), PUTIH], ...pita(3.06, 3.06, 6, 0.86, KACA, 1.36), [kotak(3.2, 0.16, 3.2, 0, 6.4), '#d9d3c5'], [kotak(1, 0.5, 1, 0.5, 6.5, -0.4), '#8c9298'],
    [kotak(1.2, 1, 0.1, 0, 0, 1.5), '#3d4a52'], [kotak(1.7, 0.12, 0.6, 0, 1.05, 1.75), '#2f8580'],
  ],
  menara: () => [
    [kotak(3.4, 1.1, 3.4), '#dcd6c8'], [kotak(2.8, 13, 2.8, 0, 1), PUTIH], ...pita(2.86, 2.86, 14, 0.88, KACA, 1.6),
    [kotak(1.8, 1.4, 1.8, 0, 14), '#cfd8dc'], [tabung(0.04, 0.1, 2.4, 15.4, 5), '#8c9298'], [kotak(1.2, 0.9, 0.1, 0, 0, 1.7), '#3d4a52'],
  ],
};
const WARNA_DINDING = ['#f3e6cb', '#dfe9ea', '#f0cfb4', '#cfe0c8', '#e9d9ee', '#fbf6ea'];

// Tiga petak bangunan, masing-masing 3 x 3 kapling. Yang tinggi di tenggara supaya tidak menutupi pandangan ke perumahan.
const DARI_JALAN = [5.6, 10.2, 14.8];
const petak = (arahX, barisZ, tinggi) => barisZ.flatMap((z) => DARI_JALAN.map((x) => ({ x: X + arahX * x, z: Z + z, tinggi })));
const UTARA = [-4, -8.8, -13.6];
const SELATAN = [6.9, 11.4, 15.9];
// Studio channel menempati dua kapling di tepi jalan, dan berdiri sejak kota masih sepi.
const STUDIO = { x: X - 12.5, z: Z - 4.6 };
const KAPLING = [...petak(1, UTARA, 1), ...petak(-1, UTARA, 0), ...petak(1, SELATAN, 2)]
  .filter((k) => Math.hypot(k.x - STUDIO.x, k.z - STUDIO.z) > 3.5)
  .map((k, i) => ({ ...k, acak: (i * 7 + 3) % 11, jauh: Math.abs(k.x - X) + Math.abs(k.z - Z - JALAN_TENGAH) }))
  .sort((a, b) => a.jauh - b.jauh);

export function kaplingTerisi(penduduk) {
  return Math.max(PALING_SEDIKIT, Math.min(KAPLING.length, Math.round(KAPLING.length * Math.min(1, penduduk / PENUH) ** 0.45)));
}

// Makin tinggi tingkat desanya, makin besar bangunannya.
function jenisBangunan(tingkat, tinggi) {
  if (tingkat < 1) return 'kios';
  if (tingkat >= 4 && tinggi === 2) return 'menara';
  if (tingkat >= 3 && tinggi >= 1) return 'gedung';
  return 'ruko';
}

const LAMPU = [[-3, -16], [3, -11], [-3, -6], [3, -1.2], [-3, 5.4], [3, 9.2], [-3, 13.6], [3, 17], [-10, -0.6], [10, -0.6], [-16.4, 4.6], [12.4, 4.4]].map(([x, z]) => ({ x: X + x, z: Z + z }));
const MASJID = { x: X - 13.4, z: Z + 12 };
const MANCUR = { x: X - 6.6, z: Z + 7.8, jari: 1.7 };
const PAPAN = { x: X - 4.2, z: Z - 1.2 };
const BANGKU = [[-9.6, 6.4], [-6.6, 11.6], [-6.6, 16]].map(([x, z]) => ({ x: X + x, z: Z + z }));

export const TEMPAT_KOTA = {
  kota: { ...PAPAN, jari: 1.6, tinggi: 3.4 },
  musala0: { ...MASJID, jari: 3.2, tinggi: 6.2 },
  studio: { ...STUDIO, jari: 3.4, tinggi: 7.6 },
};
export const PINTU_KOTA = {
  kota: { x: PAPAN.x + 1.8, z: PAPAN.z + 1.4 },
  musala0: { x: MASJID.x + 4.6, z: MASJID.z },
  studio: { x: STUDIO.x, z: STUDIO.z + 3.4 },
};
const bundar = (x, z, jari) => ({ x, z, jari });
export const RINTANGAN_KOTA = [
  ...KAPLING.map((k) => bundar(k.x, k.z, 1.75)), ...LAMPU.map((l) => bundar(l.x, l.z, 0.15)), ...BANGKU.map((b) => bundar(b.x, b.z, 0.5)),
  bundar(MASJID.x, MASJID.z, 3), bundar(MANCUR.x, MANCUR.z, MANCUR.jari), bundar(PAPAN.x, PAPAN.z, 0.9),
  ...[-2, 0, 2].map((x) => bundar(STUDIO.x + x, STUDIO.z, 2.1)),
];
export const TINGGI_KOTA = [...KAPLING.map((k) => bundar(k.x, k.z, 1.9)), bundar(MASJID.x, MASJID.z, 2.6), ...[-2, 2].map((x) => bundar(STUDIO.x + x, STUDIO.z, 2.4))];

// Studio Quran Bercerita: gedung berkaca dengan papan besar di atapnya.
function studio(p, kaca, kotakAlat, tabungAlat) {
  p.di(STUDIO.x, STUDIO.z);
  kaca.di(STUDIO.x, STUDIO.z);
  p.tambah(kotakAlat(8, 0.16, 4.2), '#c9c3b4', 0, 0, 0);
  p.tambah(kotakAlat(7.6, 3, 3.6), WARNA_MEREK.krem, 0, 0.1, 0);
  p.tambah(kotakAlat(7.9, 0.3, 3.9), WARNA_MEREK.biru, 0, 3.1, 0);
  p.tambah(kotakAlat(7.96, 0.08, 3.96), WARNA_MEREK.emas, 0, 3.05, 0);
  for (const x of [-2.65, 2.65]) {
    p.tambah(kotakAlat(1.9, 1.7, 0.1), WARNA_MEREK.biru, x, 0.75, 1.8);
    kaca.tambah(kotakAlat(1.7, 1.5, 0.12), '#ffe39c', x, 0.85, 1.82);
  }
  p.tambah(kotakAlat(2, 2.2, 0.1), WARNA_MEREK.biru, 0, 0.1, 1.8);
  kaca.tambah(kotakAlat(1.6, 1.9, 0.12), '#ffe39c', 0, 0.16, 1.82);
  p.tambah(kotakAlat(0.08, 1.9, 0.14), WARNA_MEREK.biru, 0, 0.16, 1.82);
  p.tambah(kotakAlat(2.8, 0.14, 1), WARNA_MEREK.emas, 0, 2.4, 2.2);
  for (const x of [-2.4, 0, 2.4]) p.tambah(tabungAlat(0.09, 0.09, 1.2, 6), '#3d4a52', x, 3.3, -0.4);
  p.tambah(kotakAlat(7.1, 3.7, 0.16), WARNA_MEREK.emas, 0, 3.8, 0);
}
const PAPAN_STUDIO = { jenis: 'besar', lebar: 6.9, y: 5.65 };

export function buatKota(alat) {
  const { Perakit, bahanWarna, bahanKaca, bahanSinar, bentukSinar, tiangLampu, musala, airMancur, WARNA, merek } = alat;
  const grup = new THREE.Group();
  const boneka = new THREE.Object3D();
  const kembar = (bagian) => {
    const m = new THREE.InstancedMesh(satukanWarna(bagian), bahanWarna, KAPLING.length);
    m.frustumCulled = false;
    m.count = 0;
    grup.add(m);
    return m;
  };

  // Jalan, alun-alun, dan lampu: selalu ada.
  const p = new Perakit().di(X, Z);
  const kaca = new Perakit().di(X, Z);
  const kotakAlat = alat.kotak;
  p.tambah(kotakAlat(PETAK_KOTA, 0.04, PETAK_KOTA), '#d8d0bb', 0, 0, 0);
  p.tambah(kotakAlat(5, 0.03, PETAK_KOTA), '#5d646b', 0, 0.045, 0);
  p.tambah(kotakAlat(PETAK_KOTA, 0.03, 3.6), '#5d646b', 0, 0.04, JALAN_TENGAH);
  for (let z = -17.6; z < 18; z += 1.6) p.tambah(kotakAlat(0.12, 0.02, 0.8), '#f4f1e6', 0, 0.075, z);
  for (let x = -17.6; x < 18; x += 1.6) if (Math.abs(x) > 2.6) p.tambah(kotakAlat(0.8, 0.02, 0.1), '#f4f1e6', x, 0.07, JALAN_TENGAH);
  p.tambah(kotakAlat(14.6, 0.05, 13.6), '#86ad5a', -10.4, 0.03, 11.2); // alun-alun
  p.tambah(kotakAlat(6.4, 0.03, 2.6), '#e8dfc8', -6.2, 0.07, 12);
  for (const x of [-16.9, -3.7]) for (const z of [8.8, 15.2]) p.tambah(new THREE.IcosahedronGeometry(0.55).scale(1.2, 0.8, 1.2), '#5b9258', x, 0.35, z);
  p.di(0, 0);
  kaca.di(0, 0);
  for (const l of LAMPU) tiangLampu(p, kaca, l);
  airMancur(p, MANCUR);
  for (const { x, z } of BANGKU) {
    p.tambah(kotakAlat(1.3, 0.09, 0.42), '#c48d57', x, 0.42, z);
    for (const k of [-0.5, 0.5]) p.tambah(kotakAlat(0.09, 0.42, 0.36), '#4b545c', x + k, 0, z);
  }
  for (const x of [-0.75, 0.75]) p.tambah(kotakAlat(0.14, 1.9, 0.14), WARNA.kayuTua, PAPAN.x + x, 0, PAPAN.z);
  p.tambah(kotakAlat(1.9, 1.05, 0.14), WARNA.toska, PAPAN.x, 0.8, PAPAN.z);
  for (const [x, t] of [[-0.55, 0.4], [-0.15, 0.7], [0.25, 0.5], [0.62, 0.62]]) p.tambah(kotakAlat(0.28, t, 0.05), WARNA.krem, PAPAN.x + x, 0.92, PAPAN.z + 0.09);
  musala(p, kaca, MASJID.x, MASJID.z, Math.PI / 2, 1.25);
  studio(p, kaca, kotakAlat, alat.tabung);
  grup.add(new THREE.Mesh(merek.papan(merek.duaMuka(PAPAN_STUDIO), STUDIO), merek.bahan));
  grup.add(new THREE.Mesh(p.bentuk(), bahanWarna), new THREE.Mesh(kaca.bentuk(), bahanKaca));
  const sinar = new THREE.Mesh(bentukSinar(LAMPU), bahanSinar);
  sinar.position.y = 0.16;
  grup.add(sinar);

  const bangunan = Object.fromEntries(Object.entries(BANGUNAN).map(([id, b]) => [id, kembar(b())]));
  const pohon = kembar([[tabung(0.16, 0.24, 1.2, 0, 5), '#70452c'], [new THREE.ConeGeometry(1.2, 2.4, 6).translate(0, 2.1, 0), '#4c8057'], [new THREE.ConeGeometry(0.85, 1.9, 6).translate(0, 3.3, 0), '#64995f']]);
  const warna = new THREE.Color();
  let terakhir = null;

  // Mengatur ulang bangunan untuk jumlah warga tertentu. Kapling yang belum terisi ditanami pohon.
  function atur(penduduk) {
    const terisi = kaplingTerisi(penduduk);
    const tingkat = tingkatDesa(penduduk);
    const kunci = `${terisi} ${tingkat}`;
    if (kunci === terakhir) return;
    terakhir = kunci;
    for (const m of [pohon, ...Object.values(bangunan)]) m.count = 0;
    KAPLING.forEach((k, i) => {
      const m = i < terisi ? bangunan[jenisBangunan(tingkat, k.tinggi)] : pohon;
      const besar = m === pohon ? 0.75 + (k.acak % 4) * 0.1 : 1;
      boneka.position.set(k.x, 0.03, k.z);
      boneka.scale.set(besar, m === pohon ? besar : 0.85 + (k.acak % 6) * 0.07, besar);
      boneka.updateMatrix();
      m.setMatrixAt(m.count, boneka.matrix);
      if (m !== pohon) m.setColorAt(m.count, warna.set(WARNA_DINDING[k.acak % WARNA_DINDING.length]));
      m.count += 1;
    });
    for (const m of [pohon, ...Object.values(bangunan)]) {
      m.visible = m.count > 0;
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    }
  }
  atur(0);
  return { grup, atur };
}
