// desa.js: semua benda di desa, dibuat dari bentuk dasar Three.js.

import * as THREE from 'three';
import { LETAK_MUSALA, MAKS_BLOK_RINCI, adaMusala, buatBlok } from './blok.js';
import { RINTANGAN_TERMINAL, buatJalanRaya, terminalDesa } from './jalan-raya.js';
import { WARNA_MEREK, buatMerek } from './merek.js';
import { PINTU_KOTA, RINTANGAN_KOTA, TEMPAT_KOTA, TINGGI_KOTA, buatKota } from './kota.js';
import {
  JARI_DESA as JARI_PULAU, JELAJAH, JUMLAH_PETAK, KAMPUNG, LETAK_EMBER, LETAK_KAMBING, PASAR, PUSAT_KOTA, RAYA_DESA, RIMBA, SETENGAH_JEMBATAN, TAMAN, TERMINAL, WARNA_ATAP,
  kemajuanProyek, letakBlok, nomorRumah, tingkatDesa,
} from './pilihan.js';
import { HALTE_DESA, halteDi } from './rute.js';
import { LAMPU_RIMBA, PINTU_RIMBA, RINTANGAN_RIMBA, TEMPAT_RIMBA, TINGGI_RIMBA, buatRimba, pohonRimba } from './rimba.js';
import { bentukBadan } from './rupa.js';

export const MAKS_TAMPIL = 40; // batas tanaman dan lentera yang digambar, demi HP lama

// Letak tiap tempat. "tinggi" dipakai untuk menaruh papan nama.
export const KAVLING = {
  gerbang: { x: 0, z: 17, jari: 3.2, tinggi: 6.4 },
  masjid: { x: 0, z: 0, jari: 6, tinggi: 10.6 },
  cerita: { x: -15, z: 2, jari: 4.2, tinggi: 6.4 },
  kebun: { x: 15, z: 2, jari: 4.7, tinggi: 4.2 },
  balai: { x: -13.5, z: -11.5, jari: 3.6, tinggi: 5.4 },
  pasar: { x: -22.5, z: 12.5, jari: 3.6, tinggi: 4.6 },
  bengkel: { x: -14, z: 23.2, jari: 3.4, tinggi: 4.6 },
  hutan: { x: -26.5, z: -5, jari: 3.4, tinggi: 5.2 },
  tambang: { x: 20, z: -20, jari: 3.4, tinggi: 5 },
  dermaga: { x: 24.5, z: 20.5, jari: 2.2, tinggi: 3.6 },
};
// Tempat di Pulau Jelajah.
const TEMPAT_JELAJAH = {
  gua: { x: JELAJAH.x + 2.4, z: JELAJAH.z - 4, jari: 3.2, tinggi: 5.4 },
  karang: { x: JELAJAH.x + 2, z: JELAJAH.z + 4.8, jari: 2.6, tinggi: 2.6 },
  perahu: { x: JELAJAH.x - 6.8, z: JELAJAH.z, jari: 1.6, tinggi: 3 },
};
const POHON_JELAJAH = [[-3, -5.6], [-0.8, -7], [6.6, 0.4], [-3.6, 5.2]].map(([x, z], i) => ({ x: JELAJAH.x + x, z: JELAJAH.z + z, putar: i, skala: 0.85 + i * 0.1 }));
// Perahu berlayar lurus dari dermaga ke Pulau Jelajah.
const ARAH_LAYAR = Math.atan2(JELAJAH.x - KAVLING.dermaga.x, JELAJAH.z - KAVLING.dermaga.z);
const searah = (k, jarak) => ({ x: k.x + Math.sin(ARAH_LAYAR) * jarak, z: k.z + Math.cos(ARAH_LAYAR) * jarak });
const SANDAR = [searah(KAVLING.dermaga, 9.2), searah(JELAJAH, -13.6)];
const PAPAN_KABAR = { x: 3.9, z: 9 };
const PAPAN_PROYEK = { x: 30.4, z: -1.5 };

const KOLAM = { x: 14, z: -11, jari: 3.4 };
const SAWAH = { x: 24.5, z: 11.5, jari: 4.6 };
// Semua pintu menghadap ke depan (z positif). Nama penghuninya ada di pilihan.js.
export const RUMAH_WARGA = [
  { x: -17, z: -21.5, atap: '#b9543f', rupa: { jenis: 'blangkon', baju: 2, kulit: 0, aksesori: 'sarung' } },
  { x: -9, z: -21.5, atap: '#46777d', rupa: { jenis: 'khimar', baju: 7, kulit: 1 } },
  { x: -1, z: -21.5, atap: '#c98a3c', rupa: { jenis: 'sorban', baju: 4, kulit: 2, aksesori: 'syal' } },
  { x: 7, z: -21.5, atap: '#b9543f', rupa: { jenis: 'kerudung', baju: 3, kulit: 0, aksesori: 'syal' } },
  { x: 9.5, z: 11.2, atap: '#46777d', rupa: { jenis: 'caping', baju: 9, kulit: 2 } },
  { x: -9.5, z: 11.2, atap: '#c98a3c', rupa: { jenis: 'pasmina', baju: 5, kulit: 1 } },
];
const diSamping = (r) => ({ x: r.x + 1.5, z: r.z + 2.1 }); // tempat penghuni berdiri

// Kavling rumah warga terdaftar di seberang jembatan: tiga baris, semua menghadap ke depan.
export const PETAK_TETANGGA = [[49, 12], [58, 13], [67, 12]]
  .flatMap(([z, jauh]) => [-6, 6, -jauh, jauh].map((x) => ({ x, z })));
const PAPAN_KAMPUNG = { x: -4.4, z: 44.2 };
const POHON_KAMPUNG = [[-17.2, 57], [17.2, 57], [-15.4, 70], [15.4, 70], [-8, 43.4], [8, 43.4], [-16.4, 51.6], [16.4, 51.6],
  [-16.8, 43.4], [16.8, 43.4], [-16.9, 76.3], [16.9, 76.3]]
  .map(([x, z], i) => ({ x, z, putar: i, skala: 0.85 + (i % 3) * 0.12 }));

// Yang membuat perumahan ramai: lampu jalan, taman bermain, gazebo, air mancur, dan hamparan bunga.
const LAMPU_JALAN = [[-2.85, 46.6], [2.85, 50.6], [-2.85, 55.3], [2.85, 59.6], [-2.85, 64.4], [2.85, 68.6], [-9.2, 55.2], [9.2, 55.2], [-9.2, 64.2], [9.2, 64.2]]
  .map(([x, z]) => ({ x, z }));
const TAMAN_WARGA = {
  // Semuanya di samping jalan utama, supaya jalan itu tembus sampai Jalan Raya.
  mancur: { x: -6.2, z: 76, jari: 1.7 },
  gazebo: { x: -11.6, z: 75.2, jari: 2 },
  bermain: { x: 7.4, z: 74.9, jari: 2.5 },
};
const GAPURA_SELATAN = 77.4;
const BANGKU_JALAN = [[-4.2, 55.4], [4.2, 55.4], [-4.2, 64.4], [4.2, 64.4], [-3.8, 73.6], [3.8, 73.6]].map(([x, z]) => ({ x, z }));
const HAMPAR_BUNGA = [
  ...[55.2, 64.2].flatMap((z) => [-13.4, -11.6, -6.6, -5.2, 5.2, 6.6, 11.6, 13.4].map((x) => [x, z])),
  [-6.4, 45.6], [-3.5, 47.6], [6, 45.6], [3.5, 47.6], [-8.7, 73.4], [11.4, 73.4], [-14.6, 75.4], [11.6, 76.6], [13.6, 75],
];

// Jalan berupa garis dari titik a ke titik b. Setiap rumah punya jalannya sendiri.
const JALAN = [
  ...['gerbang', 'cerita', 'kebun', 'balai'].map((id) => ({ a: { x: 0, z: 0 }, b: KAVLING[id], lebar: 5 })),
  { a: { x: -10.7, z: 15.2 }, b: KAVLING.bengkel, lebar: 4.4 },
  { a: KAVLING.cerita, b: KAVLING.hutan, lebar: 4.4 },
  { a: KAVLING.balai, b: { x: -21, z: RIMBA.z }, lebar: 4.4 },
  { a: { x: -21, z: RIMBA.z }, b: { x: -33.4, z: RIMBA.z }, lebar: 4.4 }, // menuju Hutan Rimba
  { a: { x: 9.2, z: -16.7 }, b: KAVLING.tambang, lebar: 4.4 },
  { a: { x: 10.7, z: 15.2 }, b: KAVLING.dermaga, lebar: 4.4 },
  { a: { x: 0, z: 0 }, b: { x: 8, z: -16.7 }, lebar: 5 },
  { a: { x: -19, z: -16.7 }, b: { x: 9.2, z: -16.7 }, lebar: 5 }, // perumahan
  { a: KAVLING.balai, b: { x: -13.5, z: -16.7 }, lebar: 4.4 },
  { a: { x: -10.7, z: 15.2 }, b: { x: 10.7, z: 15.2 }, lebar: 4.6 },
  { a: { x: -10.7, z: 15.2 }, b: KAVLING.pasar, lebar: 4.6 },
  { a: { x: -19.8, z: 23 }, b: { x: -18.4, z: 13.6 }, lebar: 4 }, // menuju Terminal Desa
  { a: KAVLING.kebun, b: { x: 33.4, z: TAMAN.z }, lebar: 4.6 }, // menuju Pulau Taman
  { a: KAVLING.kebun, b: { x: 21.2, z: 8.6 }, lebar: 4.4 },
  { a: KAVLING.gerbang, b: { x: 0, z: 33.4 }, lebar: 5.4 }, // menuju jembatan
  ...RUMAH_WARGA.map((r) => ({ a: r, b: { x: r.x, z: r.z + (r.z < 0 ? 4.5 : 3.4) }, lebar: 2.4 })),
];

// Titik yang harus selalu lapang agar bisa didatangi.
const LAPANG = [
  ...LETAK_KAMBING.map((t) => ({ ...t, jari: 1.2 })),
  { ...LETAK_EMBER, jari: 1.2 },
  { x: 0, z: 24, jari: 1.5 }, // tempat tokoh mulai
  { ...TERMINAL, jari: 4.6 },
  { x: RAYA_DESA, z: 28, jari: 5 },
  { x: -18.9, z: 26, jari: 2.4 }, // Halte Desa
  { ...PAPAN_KABAR, jari: 1.8 },
  { ...PAPAN_PROYEK, jari: 1.6 },
  { x: KAVLING.pasar.x + 1.6, z: KAVLING.pasar.z + 4.4, jari: 1.6 },
  { x: KAVLING.balai.x + 1.2, z: KAVLING.balai.z + 5, jari: 2.4 },
  { x: KAVLING.bengkel.x + 1.2, z: KAVLING.bengkel.z + 4, jari: 1.4 },
  { x: KAVLING.hutan.x + 4, z: KAVLING.hutan.z + 1.4, jari: 1.4 },
  { x: KAVLING.tambang.x, z: KAVLING.tambang.z + 4, jari: 1.6 },
  { x: SAWAH.x - 4, z: SAWAH.z - 3.4, jari: 1.2 },
  ...RUMAH_WARGA.map((r) => ({ x: r.x + 0.6, z: r.z + 2.8, jari: 1.6 })),
];

const WARNA = {
  krem: '#fbeed3', toska: '#2f8580', toskaTua: '#23696a', emas: '#e8b23f',
  kayu: '#a86b40', kayuTua: '#70452c', bata: '#c1553c', bataTua: '#a34331',
  batu: '#cfc4a8', jalan: '#e6cb98', tanah: '#8b6042', daun: '#4c8057',
  nyala: '#ffd98a', padam: '#465862',
};

/* ---------- Alat bantu bentuk ---------- */

// Pengacak berbiji: acak, tetapi selalu sama setiap halaman dibuka.
function buatPengacak(biji) {
  return () => {
    biji = (biji * 16807) % 2147483647;
    return biji / 2147483647;
  };
}

// Semua bentuk berikut berdiri di y = 0 supaya mudah ditumpuk.
const kotak = (l, t, d) => new THREE.BoxGeometry(l, t, d).translate(0, t / 2, 0);
const tabung = (atas, bawah, t, sisi = 8) => new THREE.CylinderGeometry(atas, bawah, t, sisi).translate(0, t / 2, 0);
const kubah = (jari, t) => new THREE.SphereGeometry(1, 14, 7, 0, Math.PI * 2, 0, Math.PI / 2).scale(jari, t, jari);
const cakram = (jari, sisi = 24) => new THREE.CircleGeometry(jari, sisi).rotateX(-Math.PI / 2);
// Atap berdenah kotak. rasio 0 = limas runcing, 0.5 = atap terpancung.
const atap = (l, t, d, rasio = 0) => new THREE.CylinderGeometry(rasio * Math.SQRT1_2, Math.SQRT1_2, 1, 4, 1)
  .rotateY(Math.PI / 4).scale(l, t, d).translate(0, t / 2, 0);

function lengkung(l, t, tebal = 0.12) {
  const s = new THREE.Shape();
  s.moveTo(-l / 2, 0);
  s.lineTo(-l / 2, t - l / 2);
  s.absarc(0, t - l / 2, l / 2, Math.PI, 0, true);
  s.lineTo(l / 2, 0);
  return new THREE.ExtrudeGeometry(s, { depth: tebal, bevelEnabled: false, curveSegments: 6 });
}

// Perakit menyatukan banyak bentuk menjadi satu benda.
// Seluruh bangunan jadi cukup sekali gambar, inilah yang membuatnya ringan.
class Perakit {
  constructor() {
    this.posisi = [];
    this.warna = [];
    this.pusat = new THREE.Matrix4();
  }

  di(x, z, putar = 0) {
    this.pusat.makeRotationY(putar).setPosition(x, 0, z);
    return this;
  }

  tambah(bentuk, warna, x = 0, y = 0, z = 0, { rx = 0, ry = 0, rz = 0 } = {}) {
    const g = bentuk.index ? bentuk.toNonIndexed() : bentuk;
    const letak = new THREE.Matrix4()
      .makeRotationFromEuler(new THREE.Euler(rx, ry, rz))
      .setPosition(x, y, z);
    g.applyMatrix4(letak.premultiply(this.pusat));
    const c = new THREE.Color(warna);
    const p = g.attributes.position.array;
    for (let i = 0; i < p.length; i += 3) {
      this.posisi.push(p[i], p[i + 1], p[i + 2]);
      this.warna.push(c.r, c.g, c.b);
    }
    return this;
  }

  // Menambahkan bentuk yang titiknya sudah berwarna, misalnya badan orang.
  gabung(bentuk, x, z, { y = 0, putar = 0, skala = 1 } = {}) {
    const g = bentuk.clone().applyMatrix4(new THREE.Matrix4().makeRotationY(putar).scale(new THREE.Vector3(skala, skala, skala)).setPosition(x, y, z));
    this.posisi.push(...g.attributes.position.array);
    this.warna.push(...g.attributes.color.array);
    return this;
  }

  bentuk() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.posisi, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.warna, 3));
    g.computeVertexNormals(); // tiap segitiga punya arah sendiri: kesan low-poly
    return g;
  }
}

const bahanWarna = new THREE.MeshLambertMaterial({ vertexColors: true });
const bahanPolos = (warna) => new THREE.MeshLambertMaterial({ color: warna, flatShading: true });

const boneka = new THREE.Object3D();
function letakkan(mesh, i, { x, y = 0, z, putar = 0 }, skala = 1) {
  boneka.position.set(x, y, z);
  boneka.rotation.set(0, putar, 0);
  boneka.scale.setScalar(skala);
  boneka.updateMatrix();
  mesh.setMatrixAt(i, boneka.matrix);
}

// InstancedMesh menggambar banyak benda kembar dalam satu perintah ke GPU.
function buatKembar(bentuk, bahan, daftar) {
  const mesh = new THREE.InstancedMesh(bentuk, bahan, daftar.length);
  daftar.forEach((d, i) => letakkan(mesh, i, d, d.skala));
  mesh.frustumCulled = false;
  return mesh;
}

function teksturPendar() {
  const k = document.createElement('canvas');
  k.width = k.height = 64;
  const c = k.getContext('2d');
  const g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.35, 'rgba(255,255,255,0.35)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = g;
  c.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(k);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/* ---------- Tanah dan bangunan (benda diam) ---------- */

function jalan(p, { a, b, lebar }) {
  const dx = b.x - a.x;
  const dz = b.z - a.z;
  p.tambah(
    new THREE.PlaneGeometry(lebar, Math.hypot(dx, dz)).rotateX(-Math.PI / 2),
    WARNA.jalan, a.x + dx / 2, 0.05, a.z + dz / 2, { ry: Math.atan2(dx, dz) },
  );
}

// Jalan dan kavling satu blok. Bagian blok ditulis dengan koordinat Blok 1, dan blok.js memakainya lagi untuk blok lain.
function dasarBlok(p) {
  jalan(p, { a: { x: 0, z: 40.6 }, b: { x: 0, z: 78.1 }, lebar: 5 }); // tembus dari utara ke Jalan Raya
  for (const [baris, jauh] of [[49, 12], [58, 13], [67, 12]]) {
    const ujung = baris === 58 ? 18.5 : jauh; // jalan tengah menyambung ke blok sebelah
    jalan(p, { a: { x: -ujung, z: baris + 4 }, b: { x: ujung, z: baris + 4 }, lebar: 3.6 });
  }
  for (const k of PETAK_TETANGGA) p.tambah(cakram(2.85, 14), '#9cc96f', k.x, 0.09, k.z);
}

// Jalan dan kavling Blok 1, beserta jembatannya. Tanahnya digambar blok.js.
function kampung(p) {
  p.di(0, 0);
  dasarBlok(p);

  // Jembatan kayu.
  for (let i = 0; i < 15; i++) p.tambah(kotak(SETENGAH_JEMBATAN * 2, 0.16, 0.52), i % 2 ? WARNA.kayu : '#b97a4c', 0, -0.07, 33 + i * 0.6);
  for (const sisi of [-SETENGAH_JEMBATAN + 0.05, SETENGAH_JEMBATAN - 0.05]) {
    p.tambah(kotak(0.14, 0.12, 9), WARNA.kayuTua, sisi, 0.85, 37.2);
    for (let i = 0; i < 6; i++) p.tambah(kotak(0.18, 1, 0.18), WARNA.kayuTua, sisi, 0, 32.9 + i * 1.72);
  }

  p.di(PAPAN_KAMPUNG.x, PAPAN_KAMPUNG.z, 0.3);
  for (const px of [-0.75, 0.75]) p.tambah(kotak(0.14, 1.9, 0.14), WARNA.kayuTua, px, 0, 0);
  p.tambah(kotak(1.9, 1.05, 0.14), WARNA.krem, 0, 0.8, 0);
  p.tambah(atap(2.3, 0.5, 0.8), WARNA.toska, 0, 1.9, 0);
  for (const [px, py] of [[-0.45, 1.35], [0.4, 1.4], [0, 1]]) p.tambah(kotak(0.5, 0.24, 0.05), WARNA.emas, px, py, 0.08);
}

// Gapura di ujung jalan utama blok.
function gapura(p, kaca, z) {
  for (const x of [-3.5, 3.5]) {
    p.tambah(kotak(0.8, 3.4, 0.8), WARNA.krem, x, 0, z);
    p.tambah(kotak(1, 0.3, 1), WARNA.batu, x, 0, z);
    p.tambah(atap(1.3, 0.7, 1.3), WARNA.toska, x, 3.4, z);
    kaca.tambah(kotak(0.3, 0.5, 0.1), WARNA.nyala, x, 2.2, z + 0.42);
  }
  p.tambah(kotak(7, 0.5, 0.45), WARNA.krem, 0, 3, z);
  p.tambah(kotak(7.2, 0.12, 0.6), WARNA.emas, 0, 3.5, z);
  p.tambah(kotak(5.12, 0.86, 0.14), WARNA_MEREK.emas, 0, 3.6, z);
  for (let i = -3; i <= 3; i++) p.tambah(new THREE.OctahedronGeometry(0.16).scale(1, 1.3, 0.5), WARNA.toska, i * 0.88, 3.26, z + 0.24);
}

// Papan nama channel di atas gapura. Bingkainya digambar bersama gapuranya.
const papanGapura = (merek, z) => merek.duaMuka({ lebar: 5, y: 4.02, z }, 0.09);

function perumahanRamai(p, kaca) {
  p.di(0, 0);
  kaca.di(0, 0);
  gapura(p, kaca, 42.6);
  isiJalan(p, kaca, true);
  tamanAwal(p);

  // Warga desa yang sedang bersantai. Tidak diberi label nama, supaya tidak dikira warga yang sedang online.
  const { gazebo, bermain } = TAMAN_WARGA;
  for (const [rupa, x, z, putar, skala] of [
    [{ jenis: 'topi', baju: 5, kulit: 1 }, bermain.x - 0.9, bermain.z + 1.4, Math.PI, 0.72],
    [{ jenis: 'kerudung', baju: 7, kulit: 0 }, bermain.x + 0.6, bermain.z + 1.7, -2.4, 0.72],
    [{ jenis: 'khimar', baju: 8, kulit: 1 }, bermain.x - 2.3, bermain.z + 0.6, 1.3, 1.05],
    [{ jenis: 'sorban', baju: 4, kulit: 2, aksesori: 'sarung' }, gazebo.x - 0.85, gazebo.z + 0.25, 1.4, 1.05],
    [{ jenis: 'blangkon', baju: 9, kulit: 0 }, gazebo.x + 0.85, gazebo.z + 0.25, -1.4, 1.05],
    [{ jenis: 'pasmina', baju: 3, kulit: 1, aksesori: 'ransel' }, 4.9, 56, -0.5, 1.05],
  ]) berdiri(p, rupa, x, z, putar, skala, Math.hypot(x - gazebo.x, z - gazebo.z) < 1.5 ? 0.24 : 0);
}

function tiangLampu(p, kaca, { x, z }) {
  p.tambah(tabung(0.05, 0.09, 2.6, 6), '#3d4a52', x, 0, z);
  p.tambah(tabung(0.2, 0.24, 0.12, 6), '#3d4a52', x, 0, z);
  kaca.tambah(new THREE.IcosahedronGeometry(0.21, 1), WARNA.nyala, x, 2.75, z);
  p.tambah(tabung(0.03, 0.28, 0.16, 6), '#3d4a52', x, 2.92, z);
}

// Lampu, bangku, dan hamparan bunga di sepanjang jalan blok.
function isiJalan(p, kaca, bungaTaman) {
  gapura(p, kaca, GAPURA_SELATAN);
  for (const l of LAMPU_JALAN) tiangLampu(p, kaca, l);
  for (const { x, z } of BANGKU_JALAN) {
    p.tambah(kotak(1.3, 0.09, 0.42), '#c48d57', x, 0.42, z);
    p.tambah(kotak(1.3, 0.4, 0.07), '#c48d57', x, 0.56, z - 0.22);
    for (const k of [-0.5, 0.5]) p.tambah(kotak(0.09, 0.42, 0.36), '#4b545c', x + k, 0, z);
  }
  const mekar = ['#f28f79', '#f6c453', '#fff0cf', '#c9a2dc', '#f6a9b8'];
  HAMPAR_BUNGA.forEach(([x, z], n) => {
    if (z > 72 && !bungaTaman) return;
    p.tambah(kotak(1.3, 0.16, 0.7), '#8a5a35', x, 0.05, z);
    p.tambah(new THREE.IcosahedronGeometry(0.5).scale(1.2, 0.42, 0.62), '#5b9258', x, 0.24, z);
    for (let i = 0; i < 5; i++) p.tambah(new THREE.OctahedronGeometry(0.13), mekar[(n + i) % mekar.length], x - 0.46 + i * 0.23, 0.46 + (i % 2) * 0.08, z + (i % 2 ? 0.14 : -0.1));
  });

}

function airMancur(p, mancur) {
  p.tambah(tabung(1.45, 1.55, 0.45, 14), WARNA.batu, mancur.x, 0.05, mancur.z);
  p.tambah(cakram(1.25, 14), '#56a5b3', mancur.x, 0.52, mancur.z);
  p.tambah(tabung(0.16, 0.26, 1.1, 8), WARNA.krem, mancur.x, 0.4, mancur.z);
  p.tambah(tabung(0.62, 0.22, 0.24, 12), WARNA.batu, mancur.x, 1.4, mancur.z);
  p.tambah(tabung(0.04, 0.12, 0.7, 6), '#d4f0f4', mancur.x, 1.6, mancur.z);
  for (let i = 0; i < 7; i++) p.tambah(tabung(0.03, 0.06, 0.95, 5), '#bfe6ec', mancur.x + Math.sin(i * 0.9) * 0.68, 0.5, mancur.z + Math.cos(i * 0.9) * 0.68);
}

// Musala kecil. Dipakai di taman blok dan, lebih besar, di Pusat Kota. x dan z dihitung dari titik nol dunia atau blok.
function musala(p, kaca, x, z, putar, s = 1) {
  p.di(x, z, putar);
  kaca.di(x, z, putar);
  const k = (l, t, d) => kotak(l * s, t * s, d * s);
  p.tambah(k(4.4, 0.3, 4.2), WARNA.batu);
  p.tambah(k(3.8, 2.2, 3.1), WARNA.krem, 0, 0.3 * s, -0.3 * s);
  p.tambah(k(4.2, 0.22, 3.5), WARNA.toska, 0, 2.5 * s, -0.3 * s);
  p.tambah(tabung(1.12 * s, 1.2 * s, 0.34 * s, 12), WARNA.emas, 0, 2.72 * s, -0.3 * s);
  p.tambah(kubah(1.15 * s, 1.45 * s), WARNA.toska, 0, 3.05 * s, -0.3 * s);
  p.tambah(tabung(0.03 * s, 0.06 * s, 0.6 * s, 5), WARNA.emas, 0, 4.45 * s, -0.3 * s);
  p.tambah(new THREE.TorusGeometry(0.2 * s, 0.05 * s, 5, 10, Math.PI * 1.45), WARNA.emas, 0, 5.2 * s, -0.3 * s, { rz: 2 });
  for (const sisi of [-1.8, 1.8]) p.tambah(tabung(0.09 * s, 0.11 * s, 2.2 * s, 6), '#fff7e4', sisi * s, 0.3 * s, 1.85 * s);
  p.tambah(lengkung(1.15 * s, 1.75 * s), WARNA.emas, 0, 0.3 * s, 1.27 * s);
  p.tambah(lengkung(0.9 * s, 1.55 * s), WARNA.kayuTua, 0, 0.3 * s, 1.34 * s);
  for (const sisi of [-1.3, 1.3]) kaca.tambah(lengkung(0.5 * s, 1.1 * s), WARNA.nyala, sisi * s, 0.9 * s, 1.28 * s);
  for (const sisi of [-1, 1]) for (const d of [-1, 0.3]) kaca.tambah(lengkung(0.5 * s, 1.1 * s), WARNA.nyala, sisi * 1.92 * s, 0.9 * s, d * s, { ry: (sisi * Math.PI) / 2 });
  p.di(0, 0);
  kaca.di(0, 0);
}

// Taman di samping ujung jalan: air mancur, gazebo, dan tempat bermain.
function tamanAwal(p) {
  p.tambah(cakram(2.3, 18), '#ddd2b6', TAMAN_WARGA.mancur.x, 0.075, TAMAN_WARGA.mancur.z);
  const { mancur, gazebo, bermain } = TAMAN_WARGA;
  airMancur(p, mancur);

  p.tambah(tabung(1.75, 1.85, 0.26, 8), '#c99258', gazebo.x, 0, gazebo.z);
  for (let i = 0; i < 6; i++) p.tambah(tabung(0.08, 0.09, 2, 6), WARNA.kayuTua, gazebo.x + Math.sin(i * 1.047) * 1.5, 0.26, gazebo.z + Math.cos(i * 1.047) * 1.5);
  p.tambah(tabung(0.12, 2.15, 1.15, 6), WARNA.toska, gazebo.x, 2.26, gazebo.z);
  p.tambah(new THREE.IcosahedronGeometry(0.18), WARNA.emas, gazebo.x, 3.5, gazebo.z);
  p.tambah(tabung(0.5, 0.5, 0.08, 10), '#fff3da', gazebo.x, 0.72, gazebo.z);
  p.tambah(tabung(0.08, 0.12, 0.5, 6), WARNA.kayuTua, gazebo.x, 0.24, gazebo.z);

  p.tambah(cakram(2.4, 16), '#ecd9a6', bermain.x, 0.085, bermain.z);
  for (const x of [-1.5, 0.5]) for (const z of [-0.45, 0.45]) p.tambah(tabung(0.05, 0.06, 2, 5), '#c1553c', bermain.x + x, 0, bermain.z + z, { rx: z > 0 ? -0.2 : 0.2 });
  p.tambah(kotak(2.2, 0.1, 0.1), '#e8b23f', bermain.x - 0.5, 1.94, bermain.z);
  for (const x of [-1, 0]) {
    for (const t of [-0.2, 0.2]) p.tambah(kotak(0.03, 1.35, 0.03), '#4b545c', bermain.x + x + t, 0.6, bermain.z);
    p.tambah(kotak(0.5, 0.06, 0.26), '#2f8580', bermain.x + x, 0.56, bermain.z);
  }
  p.tambah(kotak(0.7, 1.15, 0.7), '#44719b', bermain.x + 1.55, 0, bermain.z - 0.75);
  p.tambah(kotak(0.6, 0.07, 1.75), '#e8b23f', bermain.x + 1.55, 0.52, bermain.z + 0.35, { rx: 0.7 });
}

function tanahDanJalan(p) {
  p.di(0, 0);
  p.tambah(new THREE.CylinderGeometry(JARI_PULAU, JARI_PULAU - 0.8, 1.6, 36), '#7fa957', 0, -0.8, 0);

  // Bercak rumput terang agar tanah tidak terlihat polos.
  for (const [x, z, j] of [[-6, 6, 3], [7, 7, 2.6], [-22, 11, 4], [4, -11, 2.6], [17, 20, 3.6], [-24, -9, 3.4], [23, -5, 3.4], [-6, 23, 3.4]]) {
    p.tambah(cakram(j, 9), '#8db662', x, 0.03, z);
  }

  for (const j of JALAN) jalan(p, j);
  for (const k of Object.values(KAVLING)) p.tambah(cakram(k.jari), WARNA.jalan, k.x, 0.07, k.z);

  p.tambah(cakram(KOLAM.jari + 0.5), '#dcc99c', KOLAM.x, 0.06, KOLAM.z);
  p.tambah(cakram(KOLAM.jari), '#56a5b3', KOLAM.x, 0.1, KOLAM.z);
  p.tambah(cakram(KOLAM.jari * 0.6, 9), '#74bcc4', KOLAM.x - 0.5, 0.13, KOLAM.z + 0.4);
}

function masjid(p, kaca) {
  p.di(KAVLING.masjid.x, KAVLING.masjid.z);
  kaca.di(KAVLING.masjid.x, KAVLING.masjid.z);

  p.tambah(tabung(5.3, 5.6, 0.25, 8), WARNA.batu, 0, 0, 0, { ry: Math.PI / 8 });
  p.tambah(tabung(4.9, 5.1, 0.25, 8), '#e2d8bd', 0, 0.25, 0, { ry: Math.PI / 8 });
  p.tambah(kotak(6.4, 3.4, 5.4), WARNA.krem, 0, 0.5, -0.3);
  p.tambah(kotak(6.8, 0.35, 5.8), WARNA.toska, 0, 3.9, -0.3);
  p.tambah(kotak(4.2, 0.9, 4.2), WARNA.krem, 0, 4.25, -0.3);
  p.tambah(tabung(2, 2.1, 0.5, 14), WARNA.emas, 0, 5.15, -0.3);
  p.tambah(kubah(2.05, 2.5), WARNA.toska, 0, 5.65, -0.3);
  p.tambah(tabung(0.06, 0.1, 1.1, 5), WARNA.emas, 0, 8.05, -0.3);
  p.tambah(new THREE.TorusGeometry(0.34, 0.08, 5, 12, Math.PI * 1.45), WARNA.emas, 0, 9.4, -0.3, { rz: 2 });

  // Serambi dan pintu.
  p.tambah(kotak(3.2, 2.9, 1.3), '#fff7e4', 0, 0.5, 2.9);
  p.tambah(kotak(3.5, 0.25, 1.6), WARNA.toska, 0, 3.4, 2.9);
  p.tambah(lengkung(1.7, 2.4), WARNA.emas, 0, 0.5, 3.5);
  p.tambah(lengkung(1.35, 2.15), WARNA.kayuTua, 0, 0.5, 3.58);

  for (const x of [-2.35, 2.35]) kaca.tambah(lengkung(0.75, 1.6), WARNA.nyala, x, 1.4, 2.36);
  for (const z of [-1.9, -0.3, 1.3]) {
    kaca.tambah(lengkung(0.75, 1.6), WARNA.nyala, 3.16, 1.4, z, { ry: Math.PI / 2 });
    kaca.tambah(lengkung(0.75, 1.6), WARNA.nyala, -3.16, 1.4, z, { ry: -Math.PI / 2 });
  }

  // Dua menara.
  for (const x of [-4, 4]) {
    p.tambah(kotak(1.3, 1.2, 1.3), '#efe0bf', x, 0.25, 2.2);
    p.tambah(tabung(0.45, 0.55, 4.6), WARNA.krem, x, 1.45, 2.2);
    p.tambah(tabung(0.85, 0.6, 0.35), WARNA.toska, x, 6, 2.2);
    kaca.tambah(tabung(0.34, 0.34, 0.9), WARNA.nyala, x, 6.35, 2.2);
    p.tambah(tabung(0.62, 0.62, 0.15), WARNA.emas, x, 7.2, 2.2);
    p.tambah(kubah(0.56, 0.9), WARNA.toska, x, 7.35, 2.2);
    p.tambah(tabung(0.03, 0.06, 0.6, 5), WARNA.emas, x, 8.2, 2.2);
  }
}

function rumahCerita(p, kaca) {
  const { x, z } = KAVLING.cerita;
  p.di(x, z, 0.45);
  kaca.di(x, z, 0.45);

  p.tambah(kotak(5.8, 0.4, 4.8), WARNA.batu);
  p.tambah(kotak(4.4, 2.3, 3), '#d79a62', 0, 0.4, -0.5);
  for (const px of [-2.5, -0.95, 0.95, 2.5]) p.tambah(kotak(0.22, 2.3, 0.22), WARNA.kayuTua, px, 0.4, 2);
  for (const px of [-2.5, 2.5]) p.tambah(kotak(0.22, 2.3, 0.22), WARNA.kayuTua, px, 0.4, -2);
  p.tambah(atap(6.8, 1.1, 5.6, 0.52), WARNA.bata, 0, 2.7, 0);
  p.tambah(atap(3.6, 1.9, 3), WARNA.bataTua, 0, 3.75, 0);
  p.tambah(kotak(1, 1.8, 0.12), WARNA.kayuTua, 0, 0.4, 1.02);
  for (const px of [-1.45, 1.45]) {
    p.tambah(kotak(1.05, 1.05, 0.1), WARNA.kayuTua, px, 1.1, 1.0);
    kaca.tambah(kotak(0.85, 0.85, 0.12), WARNA.nyala, px, 1.2, 1.03);
  }

  // Papan channel, penanda tempat menonton cerita.
  for (const px of [-3.3, -1.7]) p.tambah(kotak(0.12, 1.5, 0.12), WARNA.kayuTua, px, 0, 3.1);
  p.tambah(kotak(2.72, 1.42, 0.14), WARNA_MEREK.emas, -2.5, 1.1, 3.1);
}
const PAPAN_CERITA = { jenis: 'besar', lebar: 2.6, x: -2.5, y: 1.81, z: 3.1 };

function gerbang(p, kaca) {
  p.di(KAVLING.gerbang.x, KAVLING.gerbang.z);
  kaca.di(KAVLING.gerbang.x, KAVLING.gerbang.z);
  for (const x of [-3.3, 3.3]) {
    p.tambah(kotak(1.5, 0.5, 1.5), WARNA.batu, x, 0, 0);
    p.tambah(kotak(1.05, 3.3, 1.05), WARNA.krem, x, 0.5, 0);
    p.tambah(kotak(1.25, 0.25, 1.25), WARNA.emas, x, 3.1, 0);
    kaca.tambah(tabung(0.2, 0.15, 0.45, 6), WARNA.nyala, x * 0.7, 2.55, 0);
    p.tambah(tabung(0.02, 0.28, 0.2, 6), WARNA.kayuTua, x * 0.7, 3, 0);
    p.tambah(tabung(0.02, 0.02, 0.3, 4), WARNA.kayuTua, x * 0.7, 3.15, 0);
  }
  p.tambah(kotak(7.8, 0.45, 0.9), WARNA.toskaTua, 0, 3.4, 0);
  p.tambah(atap(8.6, 1.05, 2.2, 0.6), WARNA.toska, 0, 3.85, 0);
  p.tambah(tabung(0.6, 0.65, 0.2, 10), WARNA.emas, 0, 4.8, 0);
  p.tambah(kubah(0.58, 0.8), WARNA.toska, 0, 5, 0);
  p.tambah(tabung(0.03, 0.06, 0.5, 5), WARNA.emas, 0, 5.75, 0);
  for (const s of [-1, 1]) p.tambah(kotak(6.12, 1.06, 0.12), WARNA_MEREK.emas, 0, 3.72, s * 1.2);
}
// Papan nama channel di gerbang desa, menghadap ke luar dan ke dalam.
const PAPAN_GERBANG = [1, -1].map((s) => ({ lebar: 6, y: 4.25, z: s * 1.27, putar: s > 0 ? 0 : Math.PI }));

const PUTAR_BALAI = 0.35;

// Balai Warga: pendopo terbuka tempat mendaftar rumah.
function balai(p, kaca) {
  const { x, z } = KAVLING.balai;
  p.di(x, z, PUTAR_BALAI);
  kaca.di(x, z, PUTAR_BALAI);
  p.tambah(kotak(4.2, 0.35, 3.2), WARNA.batu);
  p.tambah(kotak(1.6, 0.18, 0.5), '#e2d8bd', 0, 0, 1.8);
  for (const px of [-1.8, -0.75, 0.75, 1.8]) p.tambah(kotak(0.18, 2, 0.18), WARNA.kayuTua, px, 0.35, 1.3);
  for (const px of [-1.8, 1.8]) p.tambah(kotak(0.18, 2, 0.18), WARNA.kayuTua, px, 0.35, -1.3);
  p.tambah(kotak(3.6, 1.7, 0.14), WARNA.krem, 0, 0.35, -1.3);
  p.tambah(atap(5, 0.8, 4, 0.5), WARNA.toska, 0, 2.35, 0);
  p.tambah(atap(2.6, 1.3, 2.1), WARNA.toskaTua, 0, 3.1, 0);
  p.tambah(tabung(0.04, 0.09, 0.45, 5), WARNA.emas, 0, 4.35, 0);
  // Meja pendaftaran dengan buku warga.
  p.tambah(kotak(1.7, 0.75, 0.6), WARNA.kayu, 0, 0.35, -0.3);
  p.tambah(kotak(0.5, 0.06, 0.36), '#fff7e4', 0, 1.1, -0.3);
  for (const px of [-1.2, 1.2]) kaca.tambah(tabung(0.16, 0.12, 0.34, 6), WARNA.nyala, px, 1.9, 1.3);
}

const PUTAR_PASAR = 0.35;

// Pasar: dua lapak beratap kain belang.
function pasar(p, kaca) {
  const { x, z } = KAVLING.pasar;
  p.di(x, z, PUTAR_PASAR);
  kaca.di(x, z, PUTAR_PASAR);
  const lapak = (px, warna) => {
    for (const dx of [-1.2, 1.2]) {
      p.tambah(kotak(0.14, 2.1, 0.14), WARNA.kayuTua, px + dx, 0, 0.5);
      p.tambah(kotak(0.14, 2.6, 0.14), WARNA.kayuTua, px + dx, 0, -1);
    }
    p.tambah(kotak(2.4, 0.85, 0.8), WARNA.kayu, px, 0, 0.35);
    p.tambah(kotak(2.6, 0.1, 1), '#d9b37a', px, 0.85, 0.35);
    for (let i = 0; i < 6; i++) p.tambah(kotak(0.46, 0.1, 2.3), i % 2 ? '#fff3da' : warna, px - 1.15 + i * 0.46, 2.3, -0.15, { rx: 0.3 });
    kaca.tambah(tabung(0.16, 0.12, 0.32, 6), WARNA.nyala, px, 1.75, 0.7);
  };
  lapak(-1.55, WARNA.bata);
  lapak(1.55, WARNA.toska);
  // Dagangan: kaleng cat, bata, dan genting.
  ['#a9cfe0', '#b5d6a0', '#f3bfa0'].forEach((w, i) => {
    p.tambah(tabung(0.17, 0.17, 0.32, 8), '#e9e2d0', -2.2 + i * 0.6, 0.95, 0.35);
    p.tambah(cakram(0.15, 8), w, -2.2 + i * 0.6, 1.28, 0.35);
  });
  for (let i = 0; i < 6; i++) p.tambah(kotak(0.42, 0.16, 0.24), i % 2 ? WARNA.bata : WARNA.bataTua, 0.95 + (i % 3) * 0.46, 0.95 + Math.floor(i / 3) * 0.17, 0.3);
  for (let i = 0; i < 4; i++) p.tambah(kotak(1.5, 0.14, 0.2), '#b97a4c', 3.4, 0.02 + i * 0.15, 1.1, { ry: 1.3 + i * 0.07 });
  for (const [px, w] of [[-3.3, '#e8a33d'], [-3.3, '#c1553c']].map((d, i) => [d[0] + i * 0.1, d[1]])) p.tambah(kotak(0.6, 0.4, 0.6), w, px, w === '#c1553c' ? 0.42 : 0, 1.1);
}

// Papan kayu berkaki dua, dipakai untuk papan kabar dan papan proyek.
function papanKayu(p, { x, z }, putar, warnaAtap) {
  p.di(x, z, putar);
  for (const px of [-1, 1]) p.tambah(kotak(0.15, 2.1, 0.15), WARNA.kayuTua, px, 0, 0);
  p.tambah(kotak(2.3, 1.3, 0.14), WARNA.kayu, 0, 0.75, 0);
  p.tambah(atap(2.9, 0.5, 0.9), warnaAtap, 0, 2.1, 0);
}

function papanKabar(p) {
  papanKayu(p, PAPAN_KABAR, 0.2, WARNA.bata);
  // Lembaran kertas tanpa tulisan. Isinya dibaca di popup.
  for (const [px, py, l, t, w] of [[-0.65, 1.1, 0.7, 0.75, '#fff7e4'], [0.2, 1.3, 0.65, 0.5, '#ffe3a3'], [0.8, 0.95, 0.42, 0.6, '#fff7e4'], [0.15, 0.9, 0.5, 0.32, '#f3bfa0']]) {
    p.tambah(kotak(l, t, 0.05), w, px, py, 0.08);
  }
}

// Pulau Taman. Pulaunya selalu ada, jembatan dan isinya dibangun bersama.
function pulauTaman(p) {
  papanKayu(p, PAPAN_PROYEK, 0.2, WARNA.toska);
  for (let i = 0; i < 4; i++) p.tambah(kotak(0.4, 0.2 + i * 0.22, 0.05), WARNA.emas, -0.75 + i * 0.5, 0.88, 0.08);
  p.di(0, 0);
  const { x, z, jari } = TAMAN;
  p.tambah(new THREE.CylinderGeometry(jari, jari - 0.6, 1.6, 26), '#86ad5a', x, -0.8, z);

  jalan(p, { a: { x: x - jari + 0.4, z }, b: { x: x - 3, z }, lebar: 2.2 });
  p.tambah(cakram(4, 20), WARNA.jalan, x, 0.05, z);
  p.tambah(cakram(2.6, 16), '#9cc96f', x, 0.08, z);
}

/* ---------- Tempat kerja ---------- */

function bengkel(p, kaca) {
  const { x, z } = KAVLING.bengkel;
  p.di(x, z, 0.3);
  kaca.di(x, z, 0.3);
  p.tambah(kotak(4.4, 0.14, 3.2), '#b99a6d');
  for (const px of [-2, 2]) for (const pz of [-1.4, 1.4]) p.tambah(kotak(0.18, 2.2, 0.18), WARNA.kayuTua, px, 0.1, pz);
  p.tambah(kotak(4.2, 1.9, 0.14), WARNA.kayu, 0, 0.1, -1.4);
  p.tambah(atap(5, 1.3, 4, 0.35), '#b9543f', 0, 2.3, 0);
  // Tungku, landasan, dan meja kerja.
  p.tambah(kotak(1.1, 1.1, 0.9), '#8f8b80', -1.25, 0.12, -0.75);
  p.tambah(kotak(0.4, 2.6, 0.4), '#7d796f', -1.25, 1.2, -0.95);
  kaca.tambah(kotak(0.55, 0.45, 0.06), '#ff9d4d', -1.25, 0.4, -0.28);
  p.tambah(tabung(0.22, 0.28, 0.45, 7), WARNA.kayuTua, -0.35, 0.12, 0.55);
  p.tambah(kotak(0.7, 0.22, 0.28), '#4b545c', -0.35, 0.57, 0.55);
  p.tambah(kotak(1.5, 0.8, 0.7), WARNA.kayu, 1.05, 0.12, -0.5);
  for (let i = 0; i < 3; i++) p.tambah(kotak(1.3, 0.08, 0.2), '#d9b37a', 1.05, 0.93 + i * 0.09, -0.5, { ry: i * 0.12 });
}

function hutan(p) {
  const { x, z } = KAVLING.hutan;
  p.di(x, z, 0.5);
  // Tumpukan kayu gelondongan, tunggul, dan kapak.
  const batang = (px, py, pz) => {
    p.tambah(tabung(0.27, 0.27, 2.2, 7), WARNA.kayuTua, px - 1.1, py, pz, { rz: -Math.PI / 2 });
    p.tambah(cakram(0.2, 7), '#e0b983', px + 1.11, py, pz, { rz: -Math.PI / 2 });
  };
  for (const [py, pz] of [[0.33, -0.55], [0.33, 0], [0.33, 0.55], [0.8, -0.28], [0.8, 0.28], [1.27, 0]]) batang(-0.9, py, pz);
  for (const [px, pz] of [[1.5, 1.2], [1.7, -1.4], [-0.3, 2]]) {
    p.tambah(tabung(0.34, 0.42, 0.42, 8), WARNA.kayuTua, px, 0.05, pz);
    p.tambah(cakram(0.31, 8), '#e0b983', px, 0.48, pz);
  }
  p.tambah(kotak(0.08, 0.9, 0.08), '#b97a4c', 1.5, 0.45, 1.2, { rz: 0.5 });
  p.tambah(kotak(0.32, 0.2, 0.06), '#aab4ba', 1.4, 0.42, 1.2, { rz: 0.5 });
  // Pohon besar di belakangnya.
  for (const [px, pz, s] of [[-2.7, -1.6, 1.15], [0.2, -2.9, 1.3], [2.4, -2.4, 1]]) {
    p.tambah(tabung(0.24 * s, 0.36 * s, 1.5 * s, 6), WARNA.kayuTua, px, 0, pz);
    p.tambah(new THREE.ConeGeometry(1.4 * s, 2.3 * s, 7), '#3f744d', px, 2.4 * s, pz);
    p.tambah(new THREE.ConeGeometry(1 * s, 1.9 * s, 7), '#4f8a57', px, 3.7 * s, pz);
  }
}

function tambang(p) {
  const { x, z } = KAVLING.tambang;
  p.di(x, z);
  const batu = (j, w, px, py, pz, s) => p.tambah(new THREE.DodecahedronGeometry(j), w, px, py, pz, { rx: s, ry: s * 2 });
  batu(2.1, '#9a958a', 0, 0.9, -1.5, 0.4);
  batu(1.5, '#87837a', -1.9, 0.6, -1, 1.1);
  batu(1.6, '#a7a296', 1.9, 0.7, -1.1, 0.8);
  batu(1.2, '#b3ada0', 0.3, 2.5, -1.7, 0.2);
  // Mulut tambang berbingkai kayu.
  p.tambah(kotak(1.5, 1.7, 1.2), '#8a857b', 0, 0, 0.1);
  p.tambah(kotak(1.1, 1.45, 0.06), '#27292c', 0, 0, 0.72);
  for (const px of [-0.68, 0.68]) p.tambah(kotak(0.2, 1.65, 0.22), WARNA.kayuTua, px, 0, 0.75);
  p.tambah(kotak(1.8, 0.22, 0.28), WARNA.kayuTua, 0, 1.6, 0.75);
  // Rel dan gerobak bijih.
  for (const px of [-0.3, 0.3]) p.tambah(kotak(0.07, 0.06, 2.2), '#5f676d', px, 0.12, 1.8);
  for (let i = 0; i < 4; i++) p.tambah(kotak(0.9, 0.05, 0.16), WARNA.kayuTua, 0, 0.09, 1 + i * 0.52);
  p.tambah(kotak(0.8, 0.5, 0.95), '#6d5a4a', 0, 0.3, 1.9);
  for (const [px, pz, w] of [[-0.18, 1.7, '#c98253'], [0.2, 1.85, '#7e8a92'], [-0.05, 2.15, '#d59763']]) p.tambah(new THREE.OctahedronGeometry(0.24), w, px, 0.88, pz);
  for (const [px, pz] of [[1.5, 1.1], [1.9, 0.6], [-1.6, 1]]) p.tambah(new THREE.OctahedronGeometry(0.28), '#c98253', px, 0.2, pz);
}

// Jembatan kayu pendek menuju perahu. Dipakai di dermaga dan di Pulau Jelajah.
function titian(p, k, dari, sampai, putar) {
  p.di(k.x, k.z, putar);
  for (let i = 0; dari + i * 0.55 <= sampai; i++) p.tambah(kotak(1.7, 0.14, 0.48), i % 2 ? WARNA.kayu : '#b97a4c', 0, 0.02, dari + i * 0.55);
  for (const px of [-0.8, 0.8]) for (let d = dari + 0.4; d <= sampai; d += 1.7) p.tambah(tabung(0.1, 0.1, 2.3, 6), WARNA.kayuTua, px, -1.6, d);
}

function dermaga(p, kaca) {
  titian(p, KAVLING.dermaga, 1.4, 8, ARAH_LAYAR);
  kaca.di(KAVLING.dermaga.x, KAVLING.dermaga.z, ARAH_LAYAR);
  // Gubuk jala, tong ikan, dan joran.
  p.tambah(kotak(1.3, 1.1, 1), '#7ea9b0', -1.5, 0.05, -0.2);
  p.tambah(atap(1.8, 0.6, 1.5), WARNA.bata, -1.5, 1.15, -0.2);
  p.tambah(tabung(0.3, 0.26, 0.6, 8), WARNA.kayuTua, 1.2, 0.05, 0.6);
  p.tambah(cakram(0.25, 8), '#74bcc4', 1.2, 0.66, 0.6);
  p.tambah(tabung(0.02, 0.04, 2.4, 5), '#b97a4c', 0.75, 0.2, 6.6, { rx: 0.6, rz: -0.7 });
  p.tambah(tabung(0.06, 0.08, 1.5, 5), WARNA.kayuTua, 0.8, 0.1, 1.6);
  kaca.tambah(tabung(0.16, 0.12, 0.32, 6), WARNA.nyala, 0.8, 1.6, 1.6);
}

function pulauJelajah(p, kaca) {
  const { x, z, jari } = JELAJAH;
  p.di(0, 0);
  p.tambah(new THREE.CylinderGeometry(jari, jari - 0.6, 1.6, 24), '#7fb06a', x, -0.8, z);
  p.tambah(cakram(3.4, 14), '#ecd6a4', x + 2.4, 0.03, z + 4.4);
  jalan(p, { a: { x: x - 8, z }, b: { x: x + 1.6, z }, lebar: 1.8 });
  jalan(p, { a: { x: x + 1.6, z: z - 1.6 }, b: { x: x + 1.6, z: z + 2 }, lebar: 1.6 });
  titian(p, JELAJAH, 8.2, 12.4, ARAH_LAYAR + Math.PI);

  // Gua: tiga pintu batu, sama seperti teka-tekinya.
  const g = TEMPAT_JELAJAH.gua;
  p.di(g.x, g.z);
  kaca.di(g.x, g.z);
  for (const [j, w, px, py, pz, s] of [[2, '#8d93a0', 0, 1, -1.7, 0.5], [1.6, '#7c828f', -2.2, 0.8, -1.3, 1.2], [1.6, '#989eab', 2.2, 0.8, -1.3, 0.9], [1.3, '#a5abb7', -0.3, 2.7, -1.2, 0.3]]) {
    p.tambah(new THREE.DodecahedronGeometry(j), w, px, py, pz, { rx: s, ry: s * 2 });
  }
  p.tambah(kotak(4.2, 1.9, 1), '#868c99', 0, 0, 0.2);
  for (const px of [-1.35, 0, 1.35]) {
    p.tambah(lengkung(1, 1.6, 0.06), '#c9b98f', px, 0, 0.7);
    p.tambah(lengkung(0.8, 1.45, 0.08), '#2b2f3a', px, 0, 0.72);
    kaca.tambah(new THREE.OctahedronGeometry(0.1), WARNA.nyala, px, 1.78, 0.78);
  }

  // Laguna mutiara: karang dan kerang terbuka.
  const k = TEMPAT_JELAJAH.karang;
  p.di(k.x, k.z);
  p.tambah(cakram(2.3, 14), '#58b7bd', 0, 0.08, 0);
  p.tambah(cakram(1.5, 10), '#86d3d0', 0.2, 0.11, 0.1);
  for (const [px, pz, w] of [[-1.5, -0.8, '#e8836b'], [-1.1, -1.2, '#f0a58a'], [1.6, -0.7, '#c97bb0'], [1.3, 1.1, '#e8836b']]) {
    for (let i = 0; i < 3; i++) p.tambah(new THREE.ConeGeometry(0.13, 0.9, 5), w, px + (i - 1) * 0.16, 0.45, pz, { rz: (1 - i) * 0.4 });
  }
  p.tambah(new THREE.SphereGeometry(0.5, 8, 4, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2).scale(1, 0.5, 0.8), '#f3d9c4', 0, 0.4, 0);
  p.tambah(cakram(0.46, 8), '#fff1e4', 0, 0.36, 0);
  p.tambah(new THREE.SphereGeometry(0.5, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.4, 0.8), '#e9b9a0', 0, 0.55, -0.35, { rx: -1.1 });
  p.tambah(new THREE.IcosahedronGeometry(0.17, 1), '#ffffff', 0, 0.5, 0.05);
}

const PETAK = { x: KAVLING.kebun.x + 0.2, z: KAVLING.kebun.z + 0.8, jari: 3.2 };

function kebun(p) {
  p.di(0, 0);
  p.tambah(cakram(PETAK.jari + 0.25, 18), '#6e4a33', PETAK.x, 0.1, PETAK.z);
  p.tambah(cakram(PETAK.jari, 18), WARNA.tanah, PETAK.x, 0.14, PETAK.z);

  p.di(KAVLING.kebun.x, KAVLING.kebun.z);
  for (let i = 0; i < 22; i++) {
    const s = (i / 22) * Math.PI * 2;
    if (Math.abs(s - Math.PI * 1.5) < 0.45) continue; // pintu pagar menghadap masjid
    p.tambah(kotak(0.16, 0.75, 0.16), '#f2e3c2', Math.sin(s) * 4.5, 0, Math.cos(s) * 4.5);
  }
  // Saung kecil untuk beristirahat.
  p.tambah(kotak(2.6, 0.35, 1.7), WARNA.kayu, 0, 0, -3.3);
  for (const px of [-1.1, 1.1]) {
    for (const pz of [-3.95, -2.65]) p.tambah(kotak(0.13, 1.9, 0.13), WARNA.kayuTua, px, 0.3, pz);
  }
  p.tambah(atap(3.3, 1.2, 2.4), '#c98a3c', 0, 2.1, -3.3);
}

function rumahWarga(p) {
  for (const r of RUMAH_WARGA) {
    p.di(r.x, r.z);
    p.tambah(kotak(3, 1.7, 2.3), '#f0ddb8');
    p.tambah(atap(3.7, 1.4, 3), r.atap, 0, 1.7, 0);
    p.tambah(kotak(0.6, 1.15, 0.1), WARNA.kayuTua, 0, 0, 1.15);
    orang(p, r);
  }
}

// Penghuni yang berdiri di depan rumah. Tanpa wajah, sama seperti tokoh utama.
function orang(p, r) {
  const { x, z } = diSamping(r);
  berdiri(p, r.rupa, x, z, -0.2, 1.1);
}

// Satu orang yang diam: badan, dua lengan, dan dua kaki.
function berdiri(p, rupa, x, z, putar = 0, skala = 1, y = 0) {
  const { badan, lengan } = bentukBadan(rupa);
  const geser = (dx) => [x + Math.cos(putar) * dx * skala, z - Math.sin(putar) * dx * skala];
  p.gabung(badan, x, z, { y, putar, skala });
  for (const dx of [-0.31, 0.31]) p.gabung(lengan, ...geser(dx), { y: y + 1.02 * skala, putar, skala });
  p.di(0, 0);
  for (const dx of [-0.12, 0.12]) {
    const [kx, kz] = geser(dx);
    p.tambah(kotak(0.15 * skala, 0.44 * skala, 0.19 * skala), '#2c3a42', kx, y, kz, { ry: putar });
  }
}

function sawah(p) {
  p.di(SAWAH.x, SAWAH.z);
  p.tambah(kotak(7.8, 0.14, 5.8), '#a98554');
  for (const x of [-1.95, 1.95]) {
    for (const z of [-1.45, 1.45]) {
      p.tambah(kotak(3.5, 0.06, 2.5), '#86bdb0', x, 0.13, z);
      for (const dz of [-0.85, -0.28, 0.28, 0.85]) {
        for (let i = 0; i < 6; i++) p.tambah(new THREE.ConeGeometry(0.17, 0.6, 4), '#a9c95a', x - 1.4 + i * 0.56, 0.45, z + dz);
      }
    }
  }
}

/* ---------- Letak lentera, pohon, dan tanaman ---------- */

// Jarak ke tepi jalan terdekat.
function jarakKeJalan(x, z) {
  let terdekat = Infinity;
  for (const { a, b, lebar } of JALAN) {
    const dx = b.x - a.x;
    const dz = b.z - a.z;
    const t = Math.min(1, Math.max(0, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz)));
    terdekat = Math.min(terdekat, Math.hypot(x - a.x - dx * t, z - a.z - dz * t) - lebar / 2);
  }
  return terdekat;
}

// Lampu jalan desa, berselang-seling di kiri dan kanan jalan. Selalu ada, dan menyala saat malam.
function letakLampu() {
  const hasil = [];
  for (const { a, b, lebar } of JALAN) {
    if (lebar < 4) continue;
    const panjang = Math.hypot(b.x - a.x, b.z - a.z);
    const ux = (b.x - a.x) / panjang;
    const uz = (b.z - a.z) / panjang;
    for (let r = 2, n = 0; r < panjang; r += 3.2, n++) {
      const sisi = (lebar / 2 + 0.35) * (n % 2 ? 1 : -1);
      const x = a.x + ux * r + uz * sisi;
      const z = a.z + uz * r - ux * sisi;
      const bebas = Math.hypot(x, z) < 32.5 && jarakKeJalan(x, z) > 0.25
        && Object.values(KAVLING).every((k) => Math.hypot(x - k.x, z - k.z) > k.jari + 0.4)
        && [KOLAM, SAWAH, ...LAPANG].every((k) => Math.hypot(x - k.x, z - k.z) > k.jari + 0.5)
        && RUMAH_WARGA.every((k) => Math.hypot(x - k.x, z - k.z) > 3)
        && hasil.every((h) => Math.hypot(x - h.x, z - h.z) > 6.5);
      if (bebas) hasil.push({ x, z });
    }
  }
  return hasil;
}

// Lentera menyala berurutan: jalan gerbang, halaman masjid, lalu seluruh desa.
function letakLentera(lampu) {
  const hasil = [];
  const coba = (x, z) => {
    const bebas = jarakKeJalan(x, z) > 0.15
      && Object.values(KAVLING).every((k) => Math.hypot(x - k.x, z - k.z) > k.jari + 0.2)
      && [KOLAM, SAWAH, ...LAPANG].every((k) => Math.hypot(x - k.x, z - k.z) > k.jari + 0.5)
      && RUMAH_WARGA.every((r) => Math.hypot(x - r.x, z - r.z) > 2.4)
      && lampu.every((h) => Math.hypot(x - h.x, z - h.z) > 1)
      && hasil.every((h) => Math.hypot(x - h.x, z - h.z) > 2);
    if (bebas && hasil.length < MAKS_TAMPIL) hasil.push({ x, z });
  };
  const sepanjangJalan = (k) => {
    const panjang = Math.hypot(k.x, k.z);
    const ux = k.x / panjang;
    const uz = k.z / panjang;
    for (let r = panjang - k.jari - 1.5; r > 6.4; r -= 2.6) {
      for (const sisi of [3, -3]) coba(ux * r + uz * sisi, uz * r - ux * sisi);
    }
  };
  const melingkari = (k, jari, jumlah) => {
    for (let i = 0; i < jumlah; i++) {
      const s = ((i + 0.5) / jumlah) * Math.PI * 2;
      coba(k.x + Math.sin(s) * jari, k.z + Math.cos(s) * jari);
    }
  };

  sepanjangJalan(KAVLING.gerbang);
  melingkari(KAVLING.masjid, 6.7, 12);
  sepanjangJalan(KAVLING.kebun);
  sepanjangJalan(KAVLING.cerita);
  sepanjangJalan(KAVLING.balai);
  melingkari(KAVLING.kebun, 5.3, 7);
  melingkari(KAVLING.cerita, 5, 7);
  melingkari(KOLAM, 4.4, 6);
  melingkari({ x: 0, z: 0 }, 12, 14);
  melingkari({ x: 0, z: 0 }, 16.5, 20);
  melingkari({ x: 0, z: 0 }, 20, 24);
  melingkari({ x: 0, z: 0 }, 24, 30);
  return hasil;
}

// Mencari titik kosong yang tidak menimpa jalan, bangunan, kolam, atau lentera.
function cariTitik(jumlah, jariMin, jariMaks, acak, renggang, lentera) {
  const hasil = [];
  const jauhDari = (x, z, daftar, jarak) => daftar.every((d) => Math.hypot(x - d.x, z - d.z) > jarak + (d.jari ?? 0));
  for (let i = 0; i < jumlah * 40 && hasil.length < jumlah; i++) {
    const s = acak() * Math.PI * 2;
    const r = jariMin + acak() * (jariMaks - jariMin);
    const x = Math.sin(s) * r;
    const z = Math.cos(s) * r;
    if (jarakKeJalan(x, z) < renggang / 2) continue;
    if (!jauhDari(x, z, Object.values(KAVLING), 0.6 + renggang / 2)) continue;
    if (!jauhDari(x, z, [KOLAM, SAWAH], 0.7 + renggang / 2)) continue;
    if (!jauhDari(x, z, LAPANG, renggang / 2)) continue;
    if (!jauhDari(x, z, RUMAH_WARGA, 2 + renggang / 2)) continue;
    if (!jauhDari(x, z, lentera, 0.5 + renggang / 3)) continue;
    if (!jauhDari(x, z, hasil, renggang)) continue;
    // Pohon tinggi tidak boleh menutupi pandangan dari depan.
    if (renggang > 2) {
      const menutupi = [...Object.values(KAVLING), SAWAH].some((k) => z > k.z && Math.hypot(x - k.x, z - k.z) < k.jari + 6);
      if (menutupi || (z > 9 && Math.abs(x) < 22)) continue;
    }
    hasil.push({ x, z, putar: acak() * Math.PI, skala: 0.75 + acak() * 0.55 });
  }
  return hasil;
}

/* ---------- Desa utuh ---------- */

const lompat = (t) => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2; // sedikit membal di akhir

export function buatDesa() {
  const acak = buatPengacak(2026);
  const grup = new THREE.Group();
  const pendar = teksturPendar();
  const lampuDesa = letakLampu();
  const lentera = letakLentera(lampuDesa);
  const tiang = [...lentera, ...lampuDesa]; // dihindari pohon, semak, dan batu
  const bahanKaca = new THREE.MeshBasicMaterial({ vertexColors: true }); // jendela, bola lampu, dan api. Redup saat siang

  // 1. Benda diam: satu mesh untuk bangunan, satu untuk jendela yang menyala.
  const merek = buatMerek();
  const p = new Perakit();
  const kaca = new Perakit();
  tanahDanJalan(p);
  masjid(p, kaca);
  rumahCerita(p, kaca);
  gerbang(p, kaca);
  balai(p, kaca);
  kebun(p);
  rumahWarga(p);
  sawah(p);
  kampung(p);
  perumahanRamai(p, kaca);
  pasar(p, kaca);
  papanKabar(p);
  pulauTaman(p);
  bengkel(p, kaca);
  hutan(p);
  tambang(p);
  dermaga(p, kaca);
  pulauJelajah(p, kaca);
  const rimba = buatRimba({ Perakit, kotak, tabung, cakram, atap, bahanWarna, WARNA }, kaca);
  grup.add(rimba.grup);
  p.di(0, 0);
  kaca.di(0, 0);
  const papanTerminal = terminalDesa(p, kaca, { kotak, tabung, cakram, merek });
  for (const bentuk of [
    papanTerminal, merek.papan(PAPAN_GERBANG, KAVLING.gerbang), merek.papan(merek.duaMuka(PAPAN_CERITA, 0.08), { ...KAVLING.cerita, putar: 0.45 }),
    merek.papan([...papanGapura(merek, 42.6), ...papanGapura(merek, GAPURA_SELATAN)]),
  ]) grup.add(new THREE.Mesh(bentuk, merek.bahan));
  p.di(0, 0);
  kaca.di(0, 0);
  for (const l of [...lampuDesa, ...LAMPU_RIMBA]) tiangLampu(p, kaca, l);
  for (const l of lentera) {
    p.di(l.x, l.z);
    p.tambah(tabung(0.06, 0.1, 1.5, 5), WARNA.kayuTua);
    p.tambah(tabung(0.24, 0.16, 0.1, 6), WARNA.kayuTua, 0, 1.45, 0);
    p.tambah(tabung(0.03, 0.3, 0.24, 6), WARNA.kayuTua, 0, 1.97, 0);
  }
  grup.add(
    new THREE.Mesh(p.bentuk(), bahanWarna),
    new THREE.Mesh(kaca.bentuk(), bahanKaca),
  );

  // 2. Pohon, semak, bunga liar, batu.
  const pohon = [...cariTitik(72, 20, 32.2, acak, 2.3, tiang), ...POHON_KAMPUNG, ...POHON_JELAJAH, ...pohonRimba(buatPengacak(77))];
  const semak = cariTitik(34, 7.5, 32.4, acak, 1.5, tiang);
  const bunga = cariTitik(90, 7, 32.6, acak, 0.7, tiang);
  const batu = cariTitik(16, 9, 32.4, acak, 1.4, tiang);
  const bungaLiar = buatKembar(new THREE.OctahedronGeometry(0.17).translate(0, 0.2, 0), bahanPolos('#ffffff'), bunga);
  const warnaBunga = ['#fff4d8', '#f4b8a0', '#f7d56e'].map((w) => new THREE.Color(w));
  bunga.forEach((_, i) => bungaLiar.setColorAt(i, warnaBunga[i % 3]));
  grup.add(
    buatKembar(tabung(0.22, 0.32, 1.4, 5), bahanPolos(WARNA.kayuTua), pohon),
    buatKembar(new THREE.ConeGeometry(1.45, 2.4, 6).translate(0, 2.3, 0), bahanPolos(WARNA.daun), pohon),
    buatKembar(new THREE.ConeGeometry(1.05, 2, 6).translate(0, 3.7, 0), bahanPolos('#64995f'), pohon),
    buatKembar(new THREE.IcosahedronGeometry(0.62).translate(0, 0.35, 0), bahanPolos('#5b9258'), semak),
    buatKembar(new THREE.DodecahedronGeometry(0.42).translate(0, 0.15, 0), bahanPolos('#b9b4a4'), batu),
    bungaLiar,
  );

  // 3. Bayangan palsu: lingkaran gelap lembut, jauh lebih ringan daripada bayangan asli.
  const bayangan = [
    ...pohon.map((d) => ({ x: d.x + 0.5, z: d.z - 0.4, y: 0.09, skala: d.skala * 4.2 })),
    ...semak.map((d) => ({ x: d.x + 0.2, z: d.z - 0.1, y: 0.09, skala: d.skala * 2.1 })),
    ...RUMAH_WARGA.map((d) => ({ x: d.x + 0.6, z: d.z - 0.3, y: 0.09, skala: 7 })),
    { x: KAVLING.cerita.x + 0.8, z: KAVLING.cerita.z - 0.4, y: 0.09, skala: 11 },
    { x: KAVLING.balai.x + 0.6, z: KAVLING.balai.z - 0.3, y: 0.09, skala: 9 },
    { x: KAVLING.pasar.x + 0.5, z: KAVLING.pasar.z - 0.3, y: 0.09, skala: 8 },
    { x: 1.2, z: -0.6, y: 0.09, skala: 17 },
    ...['bengkel', 'hutan', 'tambang'].map((id) => ({ x: KAVLING[id].x + 0.5, z: KAVLING[id].z - 0.4, y: 0.09, skala: 9 })),
    { x: TEMPAT_JELAJAH.gua.x + 0.5, z: TEMPAT_JELAJAH.gua.z - 0.4, y: 0.09, skala: 9 },
  ];
  grup.add(buatKembar(cakram(0.5, 14), new THREE.MeshBasicMaterial({
    map: pendar, color: '#1d3326', transparent: true, opacity: 0.55, depthWrite: false,
  }), bayangan));

  // 4. Awan yang bergeser pelan. Tidak ada yang di atas perumahan, supaya peta dari atas tidak tertutup.
  const gumpal = [];
  for (const [x, y, z] of [[30, 32, -105], [98, 27, -60], [-45, 30, -110], [-105, 31, 10], [142, 34, -88], [-130, 33, -62]]) {
    gumpal.push(
      { x, y, z, skala: 6 },
      { x: x + 7, y: y - 1.2, z, skala: 4.4 },
      { x: x - 6.8, y: y - 1.5, z, skala: 4 },
    );
  }
  const awan = buatKembar(new THREE.IcosahedronGeometry(1, 1), bahanPolos('#fff3df'), gumpal);
  awan.material.emissive.set('#6f6a70'); // sisi gelap awan tetap lembut
  grup.add(awan);

  // 5. Lentera: kaca yang berubah warna, pendar, dan lingkaran cahaya di tanah.
  const nyala = new THREE.Color(WARNA.nyala);
  const padam = new THREE.Color(WARNA.padam);
  const campur = new THREE.Color();
  const kacaLentera = buatKembar(
    tabung(0.2, 0.16, 0.42, 6),
    new THREE.MeshBasicMaterial(),
    lentera.map((l) => ({ ...l, y: 1.55 })),
  );
  const cahayaTanah = buatKembar(cakram(0.5, 16), new THREE.MeshBasicMaterial({
    fog: false, map: pendar, color: '#ff8f45', transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false,
  }), lentera);
  const titikPendar = new THREE.BufferGeometry();
  titikPendar.setAttribute('position', new THREE.Float32BufferAttribute(lentera.flatMap((l) => [l.x, 1.75, l.z]), 3));
  const pendarLentera = new THREE.Points(titikPendar, new THREE.PointsMaterial({
    fog: false, map: pendar, color: '#ffa64d', size: 3, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
  }));
  pendarLentera.frustumCulled = false;
  grup.add(kacaLentera, cahayaTanah, pendarLentera);

  // Bulatan cahaya di bawah lampu dan di depan bangunan. Baru terlihat setelah gelap.
  const bahanSinar = new THREE.MeshBasicMaterial({
    fog: false, map: pendar, color: '#ffb35c', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false,
  });
  const api = TEMPAT_RIMBA.kemah;
  const sinarDesa = buatKembar(cakram(0.5, 16), bahanSinar, [
    ...[...lampuDesa, ...LAMPU_RIMBA].map((l) => ({ ...l, y: 0.15, skala: 8.5 })),
    { x: 0, z: 4.5, y: 0.17, skala: 15 }, { x: KAVLING.gerbang.x, z: KAVLING.gerbang.z, y: 0.17, skala: 11 },
    ...['cerita', 'balai', 'pasar', 'bengkel', 'dermaga'].map((id) => ({ x: KAVLING[id].x + 0.8, z: KAVLING[id].z + 2, y: 0.17, skala: 10 })),
    ...RUMAH_WARGA.map((r) => ({ x: r.x, z: r.z + 1.8, y: 0.16, skala: 6 })),
    { x: api.x, z: api.z, y: 0.17, skala: 12 },
  ]);
  sinarDesa.visible = false;
  grup.add(sinarDesa);
  const redupSiang = new THREE.Color('#b9b6a6');
  function aturMalam(m) {
    bahanKaca.color.set('#ffffff').lerp(redupSiang, 1 - Math.min(1, m * 2.5));
    kacaWarga.material.color.copy(bahanKaca.color);
    bahanSinar.opacity = 0.8 * m;
    sinarDesa.visible = m > 0.02;
    cahayaTanah.material.opacity = 0.16 + 0.5 * m;
    pendarLentera.material.opacity = 0.35 + 0.65 * m;
    kunang.material.opacity = m;
    kunang.visible = m > 0.05;
    awan.material.emissiveIntensity = 1 - 0.75 * m;
  }

  function setelLentera(i, kuat) {
    kacaLentera.setColorAt(i, campur.lerpColors(padam, nyala, Math.min(1, kuat)));
    kacaLentera.instanceColor.needsUpdate = true;
    letakkan(cahayaTanah, i, { ...lentera[i], y: 0.16 }, 6.5 * kuat);
    cahayaTanah.instanceMatrix.needsUpdate = true;
  }

  // 6. Tanaman di kebun, disusun seperti biji bunga matahari agar rata.
  const petak = Array.from({ length: MAKS_TAMPIL }, (_, i) => {
    const r = PETAK.jari * 0.93 * Math.sqrt((i + 0.5) / MAKS_TAMPIL);
    const s = i * 2.39996;
    return { x: PETAK.x + Math.sin(s) * r, y: 0.14, z: PETAK.z + Math.cos(s) * r, putar: s, skala: 0.85 + acak() * 0.35 };
  });
  const batang = new Perakit();
  batang.tambah(tabung(0.04, 0.06, 0.75, 5), '#3f7d4c');
  batang.tambah(new THREE.OctahedronGeometry(0.2).scale(1.3, 0.35, 0.7), '#5fa35d', 0.2, 0.25, 0);
  batang.tambah(new THREE.OctahedronGeometry(0.2).scale(1.3, 0.35, 0.7), '#5fa35d', -0.2, 0.4, 0);
  batang.tambah(new THREE.IcosahedronGeometry(0.11), '#ffe08a', 0, 0.86, 0);
  const kelopak = new Perakit();
  for (let i = 0; i < 5; i++) {
    const s = (i / 5) * Math.PI * 2;
    kelopak.tambah(new THREE.OctahedronGeometry(0.15), '#ffffff', Math.sin(s) * 0.19, 0.8, Math.cos(s) * 0.19);
  }
  const tanaman = [
    buatKembar(batang.bentuk(), bahanWarna, petak),
    buatKembar(kelopak.bentuk(), bahanWarna, petak),
  ];
  const warnaKelopak = ['#f28f79', '#fff0cf', '#f6c453', '#c9a2dc', '#f6a9b8'].map((w) => new THREE.Color(w));
  petak.forEach((_, i) => tanaman[1].setColorAt(i, warnaKelopak[i % warnaKelopak.length]));
  grup.add(...tanaman);

  function setelTanaman(i, kuat) {
    for (const t of tanaman) {
      letakkan(t, i, petak[i], petak[i].skala * kuat);
      t.instanceMatrix.needsUpdate = true;
    }
  }

  // 7. Jendela rumah warga ikut menyala, satu rumah tiap dua lentera.
  const jendela = RUMAH_WARGA.flatMap((r) => [-0.95, 0.95].map((geser) => ({ x: r.x + geser, y: 0.6, z: r.z + 1.14 })));
  const kacaWarga = buatKembar(kotak(0.6, 0.6, 0.12), new THREE.MeshBasicMaterial(), jendela);
  grup.add(kacaWarga);

  // 8. Rumah sendiri: gubuk, rumah kayu, rumah bata, lalu lantai dua.
  const TINGGI_ATAP = 1.84;
  const TINGGI_LANTAI = 1.45;
  const jadikan = (perakit) => new THREE.Mesh(perakit.bentuk(), bahanWarna);

  const halaman = new Perakit();
  halaman.tambah(cakram(2.85, 14), '#8fbf63', 0, 0.11, 0);
  halaman.tambah(cakram(0.75, 9), WARNA.jalan, 0, 0.13, 1.7);

  const gubuk = new Perakit();
  for (const x of [-0.95, 0.95]) for (const z of [-1.2, 0.4]) gubuk.tambah(tabung(0.07, 0.08, 1.5, 5), WARNA.kayuTua, x, 0.1, z);
  gubuk.tambah(kotak(1.8, 1.15, 1.5), '#cda765', 0, 0.14, -0.4);
  for (const x of [-0.6, 0, 0.6]) gubuk.tambah(kotak(0.05, 1.15, 1.54), '#a9834a', x, 0.14, -0.4);
  gubuk.tambah(kotak(0.55, 0.95, 0.08), WARNA.kayuTua, 0, 0.14, 0.38);
  gubuk.tambah(atap(2.7, 1.1, 2.4, 0.12), '#b39250', 0, 1.3, -0.4);

  const rumahKayu = new Perakit();
  rumahKayu.tambah(kotak(2.6, 1.7, 2.1), '#c48d57', 0, 0.14, -0.4);
  for (const y of [0.5, 0.85, 1.2, 1.55]) rumahKayu.tambah(kotak(2.66, 0.05, 2.16), '#9a6839', 0, y, -0.4);
  rumahKayu.tambah(kotak(0.66, 1.25, 0.1), WARNA.kayuTua, 0, 0.14, 0.7);

  const rumahBata = new Perakit();
  rumahBata.tambah(kotak(2.72, 0.4, 2.22), WARNA.bata, 0, 0.14, -0.4);
  for (const x of [-1.3, 1.3]) rumahBata.tambah(kotak(0.18, 1.7, 0.18), WARNA.bata, x, 0.14, 0.65);
  rumahBata.tambah(kotak(0.66, 1.25, 0.1), WARNA.kayuTua, 0, 0.14, 0.72);

  // Perancah dan tumpukan bahan, terlihat selama tukang bekerja.
  const perancah = new Perakit();
  for (const x of [-1.75, 1.75]) for (const z of [-1.75, 1.05]) perancah.tambah(tabung(0.06, 0.06, 3.3, 5), '#d9b36c', x, 0.1, z);
  for (const y of [1.2, 2.5]) {
    for (const z of [-1.75, 1.05]) perancah.tambah(kotak(3.8, 0.08, 0.3), '#e2c07e', 0, y, z);
    for (const x of [-1.75, 1.75]) perancah.tambah(kotak(0.3, 0.08, 3), '#e2c07e', x, y, -0.35);
  }
  for (let i = 0; i < 6; i++) perancah.tambah(kotak(0.5, 0.2, 0.28), WARNA.bata, 1.7 + (i % 2) * 0.3, 0.12 + Math.floor(i / 2) * 0.2, 2);
  for (let i = 0; i < 3; i++) perancah.tambah(kotak(1.3, 0.12, 0.2), WARNA.kayu, -1.7, 0.12 + i * 0.13, 1.8, { ry: 0.3 + i * 0.12 });

  const taman = new Perakit();
  for (let i = 0; i < 16; i++) {
    const s = (i / 16) * Math.PI * 2;
    if (Math.cos(s) > 0.9) continue; // celah pintu masuk
    taman.tambah(kotak(0.14, 0.6, 0.14), '#fff3da', Math.sin(s) * 2.9, 0, Math.cos(s) * 2.9);
  }
  ['#f28f79', '#f6c453', '#fff0cf', '#c9a2dc', '#f28f79', '#f6c453', '#fff0cf', '#c9a2dc'].forEach((w, i) => {
    const s = 0.75 + i * 0.68;
    taman.tambah(tabung(0.04, 0.05, 0.4, 4), '#3f7d4c', Math.sin(s) * 2.4, 0.12, Math.cos(s) * 2.4);
    taman.tambah(new THREE.IcosahedronGeometry(0.2), w, Math.sin(s) * 2.4, 0.6, Math.cos(s) * 2.4);
  });
  taman.tambah(kotak(1.1, 0.1, 0.4), WARNA.kayu, -1.55, 0.45, 1.2, { ry: 0.5 });
  taman.tambah(kotak(0.9, 0.32, 0.15), WARNA.kayuTua, -1.55, 0.14, 1.2, { ry: 0.5 });

  const lantaiDua = new Perakit();
  lantaiDua.tambah(kotak(2.9, 0.16, 2.4), WARNA.kayu, 0, 0, -0.4);
  // Dinding terpisah supaya bisa dicat. Batu alam menambah tonjolan batu di dinding bawah.
  const WARNA_DINDING = '#fff3da';
  const bahanDinding = bahanPolos(WARNA_DINDING);
  const batuAlam = new Perakit();
  [[-1.02, 0.62], [-0.5, 1.5], [0.05, 1.62], [0.6, 1.52], [1.03, 0.6], [-1.05, 1.55], [1.05, 1.6]].forEach(([x, y], i) => {
    batuAlam.tambah(kotak(0.34, 0.2, 0.08), i % 2 ? '#a79f8c' : '#d8d1bf', x, y, 0.65);
  });
  for (const sisi of [-1.31, 1.31]) {
    for (let i = 0; i < 9; i++) {
      batuAlam.tambah(kotak(0.08, 0.24, 0.42), i % 2 ? '#a79f8c' : '#d8d1bf', sisi, 0.62 + Math.floor(i / 3) * 0.38, -1.15 + (i % 3) * 0.66 + (Math.floor(i / 3) % 2) * 0.24);
    }
  }

  // Istana: marmer putih berlis emas, tiga lantai, menara di dua sudut, dan serambi berpilar.
  const istana = new Perakit();
  const EMAS = '#dba83a';
  const MARMER = '#fbf8f1';
  istana.tambah(kotak(3.7, 0.16, 3.3), '#ddd5c4', 0, 0.1, -0.45);
  istana.tambah(kotak(3.45, 0.14, 3), '#efe9dc', 0, 0.26, -0.45);
  istana.tambah(kotak(2.9, 1.5, 2.1), MARMER, 0, 0.4, -0.75);
  istana.tambah(kotak(3.05, 0.1, 2.25), EMAS, 0, 1.9, -0.75);
  istana.tambah(kotak(2.75, 1.3, 1.95), MARMER, 0, 2, -0.75);
  istana.tambah(kotak(2.9, 0.1, 2.1), EMAS, 0, 3.3, -0.75);
  istana.tambah(kotak(1.7, 1.1, 1.5), MARMER, 0, 3.4, -0.75);
  istana.tambah(kotak(1.85, 0.09, 1.65), EMAS, 0, 4.5, -0.75);
  for (const x of [-1.5, 1.5]) {
    istana.tambah(tabung(0.36, 0.4, 4.1, 10), MARMER, x, 0.4, 0.2);
    for (const y of [1.9, 3.3, 4.45]) istana.tambah(tabung(0.42, 0.42, 0.1, 10), EMAS, x, y, 0.2);
    istana.tambah(tabung(0.03, 0.07, 0.4, 5), EMAS, x, 5.5, 0.2);
    istana.tambah(tabung(0.05, 0.3, 1, 7), '#4c8057', x * 0.93, 0.4, 1.3);
    istana.tambah(tabung(0.2, 0.16, 0.24, 8), EMAS, x * 0.93, 0.24, 1.3);
    // Pagar balkon atas
    for (let i = 0; i < 4; i++) istana.tambah(kotak(0.05, 0.3, 0.05), EMAS, Math.sign(x) * (0.95 + i * 0.13), 3.4, 0.2);
  }
  for (const x of [-0.88, -0.36, 0.36, 0.88]) {
    istana.tambah(tabung(0.085, 0.1, 1.42, 8), MARMER, x, 0.4, 0.95);
    for (const y of [0.4, 1.74]) istana.tambah(tabung(0.13, 0.13, 0.08, 8), EMAS, x, y, 0.95);
  }
  istana.tambah(kotak(2.2, 0.16, 0.9), MARMER, 0, 1.82, 0.7);
  istana.tambah(kotak(2.26, 0.06, 0.96), EMAS, 0, 1.98, 0.7);
  for (let i = 0; i < 9; i++) istana.tambah(kotak(0.06, 0.3, 0.06), MARMER, -1 + i * 0.25, 2.04, 1.1);
  istana.tambah(kotak(2.15, 0.07, 0.1), EMAS, 0, 2.34, 1.1);
  istana.tambah(kotak(0.8, 1.25, 0.06), EMAS, 0, 0.4, 0.31);
  istana.tambah(kotak(0.64, 1.15, 0.1), '#5b3421', 0, 0.4, 0.32);
  istana.tambah(kotak(0.03, 1.15, 0.12), EMAS, 0, 0.4, 0.32);
  for (let i = 0; i < 3; i++) istana.tambah(kotak(1.7 - i * 0.2, 0.1, 0.3), '#efe9dc', 0, 0.08 + i * 0.1, 1.75 - i * 0.2);
  istana.tambah(kotak(0.6, 0.02, 1.5), '#a8323a', 0, 0.41, 0.95); // karpet merah
  istana.tambah(tabung(0.03, 0.09, 0.7, 6), EMAS, 0, 5.55, -0.75);
  const kacaIstana = new Perakit();
  const jendelaIstana = (x, y, l, t, z) => {
    istana.tambah(kotak(l + 0.12, t + 0.12, 0.05), EMAS, x, y - 0.06, z);
    kacaIstana.tambah(kotak(l, t, 0.08), WARNA.nyala, x, y, z);
  };
  for (const x of [-0.78, 0.78]) jendelaIstana(x, 0.72, 0.36, 0.86, 0.3);
  for (const x of [-0.86, -0.29, 0.29, 0.86]) jendelaIstana(x, 2.4, 0.32, 0.68, 0.23);
  for (const x of [-0.42, 0.42]) jendelaIstana(x, 3.68, 0.34, 0.56, 0);
  for (const x of [-1.5, 1.5]) for (const y of [1, 2.4, 3.7]) jendelaIstana(x, y, 0.2, 0.55, 0.58);
  const atapIstana = new Perakit();
  atapIstana.tambah(atap(2.05, 1, 1.85), '#ffffff', 0, 4.59, -0.75);
  for (const x of [-1.5, 1.5]) atapIstana.tambah(tabung(0.03, 0.52, 1, 10), '#ffffff', x, 4.55, 0.2);

  const kebunBuah = new Perakit();
  for (const [x, z] of [[-2, -1.75], [2, -1.75]]) {
    kebunBuah.tambah(tabung(0.1, 0.15, 1.1, 5), WARNA.kayuTua, x, 0.1, z);
    kebunBuah.tambah(new THREE.IcosahedronGeometry(0.85, 1), '#5b9f56', x, 1.7, z);
    for (let i = 0; i < 6; i++) {
      const s = i * 1.05;
      kebunBuah.tambah(new THREE.IcosahedronGeometry(0.13), '#e8583f', x + Math.sin(s) * 0.78, 1.55 + (i % 3) * 0.25, z + Math.cos(s) * 0.78);
    }
  }

  // Hiasan dari Pasar.
  const lampu = new Perakit();
  for (const x of [-0.95, 0.95]) {
    lampu.tambah(tabung(0.05, 0.08, 1, 5), WARNA.kayuTua, x, 0.1, 1.95);
    lampu.tambah(tabung(0.17, 0.12, 0.3, 6), WARNA.nyala, x, 1.1, 1.95);
    lampu.tambah(tabung(0.03, 0.22, 0.16, 6), WARNA.kayuTua, x, 1.4, 1.95);
  }
  const sumur = new Perakit();
  sumur.tambah(tabung(0.46, 0.5, 0.5, 9), WARNA.batu, 1.95, 0.1, 0.85);
  sumur.tambah(cakram(0.36, 9), '#3f7f92', 1.95, 0.62, 0.85);
  for (const x of [1.53, 2.37]) sumur.tambah(kotak(0.09, 1.3, 0.09), WARNA.kayuTua, x, 0.1, 0.85);
  sumur.tambah(atap(1.25, 0.45, 0.95), WARNA.bata, 1.95, 1.4, 0.85);
  const ayam = new Perakit();
  ayam.tambah(kotak(0.75, 0.55, 0.8), '#c48d57', -2.1, 0.3, -0.35);
  ayam.tambah(kotak(0.3, 0.32, 0.06), WARNA.kayuTua, -2.1, 0.34, 0.06);
  ayam.tambah(atap(1.05, 0.42, 1.1), WARNA.bata, -2.1, 0.85, -0.35);
  for (const [x, z, w] of [[-2.35, 0.55, '#fff7e4'], [-1.75, 0.75, '#c9803f']]) {
    ayam.tambah(new THREE.IcosahedronGeometry(0.17).scale(0.85, 0.9, 1.15), w, x, 0.3, z);
    ayam.tambah(new THREE.IcosahedronGeometry(0.09), w, x, 0.5, z + 0.16);
    ayam.tambah(kotak(0.03, 0.07, 0.1), '#d94f3d', x, 0.56, z + 0.16);
  }
  const ikan = new Perakit();
  ikan.tambah(tabung(0.62, 0.68, 0.16, 10), WARNA.batu, 2.12, 0.08, -0.55);
  ikan.tambah(cakram(0.52, 10), '#56a5b3', 2.12, 0.26, -0.55);
  for (const [x, z, s] of [[1.95, -0.4, 0.5], [2.3, -0.65, 2.2], [2.1, -0.85, 4]]) ikan.tambah(new THREE.OctahedronGeometry(0.11).scale(0.5, 0.35, 1.3), '#ee8a3c', x, 0.28, z, { ry: s });

  // Hiasan buatan warga dari Bengkel.
  const bangku = new Perakit();
  bangku.tambah(kotak(1, 0.09, 0.36), '#c48d57', -0.98, 0.5, 1.05);
  bangku.tambah(kotak(1, 0.36, 0.07), '#c48d57', -0.98, 0.66, 0.86);
  for (const x of [-1.38, -0.58]) bangku.tambah(kotak(0.09, 0.42, 0.32), '#4b545c', x, 0.1, 1.05);
  const lampion = new Perakit();
  for (const x of [-1.45, 1.45]) lampion.tambah(tabung(0.05, 0.08, 2.5, 5), WARNA.kayuTua, x, 0.1, 2.35);
  lampion.tambah(kotak(2.9, 0.04, 0.04), WARNA.kayuTua, 0, 2.5, 2.35);
  for (const [i, x] of [-1, -0.35, 0.35, 1].entries()) {
    lampion.tambah(new THREE.IcosahedronGeometry(0.21, 1), i % 2 ? '#fff6e6' : '#ffd6c4', x, 2.2, 2.35);
    lampion.tambah(tabung(0.08, 0.08, 0.08, 6), WARNA.emas, x, 2.38, 2.35);
  }

  const atapku = new THREE.Group();
  const bahanAtap = bahanPolos(WARNA.toska);
  const cerobong = new Perakit();
  cerobong.tambah(kotak(0.35, 0.9, 0.35), WARNA.kayu, 0.75, 0.5, -0.7);
  const meshCerobong = jadikan(cerobong);
  const segitiga = new THREE.Shape();
  segitiga.moveTo(-1.62, 0);
  segitiga.lineTo(1.62, 0);
  segitiga.lineTo(0, 1.6);
  const joglo = new Perakit();
  joglo.tambah(atap(3.7, 0.75, 3.2, 0.56), '#ffffff', 0, 0, -0.4);
  joglo.tambah(atap(1.95, 1.3, 1.7, 0.25), '#ffffff', 0, 0.75, -0.4);
  const bentukAtap = {
    limas: new THREE.Mesh(atap(3.3, 1.55, 2.8).translate(0, 0, -0.4), bahanAtap),
    pelana: new THREE.Mesh(new THREE.ExtrudeGeometry(segitiga, { depth: 2.7, bevelEnabled: false }).translate(0, 0, -1.75), bahanAtap),
    joglo: new THREE.Mesh(joglo.bentuk(), bahanAtap),
  };
  atapku.add(...Object.values(bentukAtap), meshCerobong);

  const jendelaRumah = (y, z) => {
    const j = new Perakit();
    for (const x of [-0.82, 0.82]) j.tambah(kotak(0.5, 0.5, 0.1), WARNA.nyala, x, y, z);
    return new THREE.Mesh(j.bentuk(), bahanKaca);
  };
  const rumahku = new THREE.Group();
  rumahku.visible = false; // muncul di petaknya sendiri setelah menjadi warga
  const lantaiAtas = new THREE.Group();
  lantaiAtas.position.y = TINGGI_ATAP;
  const alasAtas = jadikan(lantaiDua);
  const jendelaAtas = jendelaRumah(0.55, 0.55);
  const dindingAtas = new THREE.Mesh(kotak(2.4, TINGGI_LANTAI - 0.16, 1.9).translate(0, 0.16, -0.4), bahanDinding);
  const dindingBawah = new THREE.Mesh(kotak(2.6, 1.7, 2.1).translate(0, 0.14, -0.4), bahanDinding);
  const meshBatu = jadikan(batuAlam);
  lantaiAtas.add(alasAtas, dindingAtas, jendelaAtas);
  const badan = [jadikan(gubuk), jadikan(rumahKayu), jadikan(rumahBata)];
  const jendelaBawah = jendelaRumah(0.8, 0.68);
  const pelengkap = { taman: jadikan(taman), buah: jadikan(kebunBuah) };
  const hiasan = { lampu: jadikan(lampu), sumur: jadikan(sumur), ayam: jadikan(ayam), ikan: jadikan(ikan), bangku: jadikan(bangku), lampion: jadikan(lampion) };
  const tukang = jadikan(perancah);
  const meshIstana = [
    jadikan(istana), new THREE.Mesh(kacaIstana.bentuk(), bahanKaca), new THREE.Mesh(atapIstana.bentuk(), bahanAtap),
  ];
  rumahku.add(
    ...meshIstana, jadikan(halaman), ...badan, dindingBawah, meshBatu, jendelaBawah, lantaiAtas, atapku,
    ...Object.values(pelengkap), ...Object.values(hiasan), tukang,
  );
  grup.add(rumahku);

  // Rumah pengunjung lain memakai bentuk yang sama, digambar sebagai benda kembar.
  const bahanPutih = bahanPolos('#ffffff'); // warnanya diatur per rumah
  const pakai = (r, id) => r?.ragam?.includes(id) ?? false;
  const atapDipakai = (r) => ['pelana', 'joglo'].find((id) => pakai(r, id)) ?? 'limas';
  const warnaAsli = new THREE.Color(WARNA_DINDING);
  const warnaDinding = Object.fromEntries(PASAR.filter((b) => b.jenis === 'dinding').map((b) => [b.id, new THREE.Color(b.warna)]));
  const catDipakai = (r) => warnaDinding[r.ragam?.find((id) => warnaDinding[id])] ?? warnaAsli;
  const warnaAtap = WARNA_ATAP.map((w) => new THREE.Color(w.kode));
  const patok = new Perakit();
  patok.tambah(kotak(0.12, 0.8, 0.12), WARNA.kayuTua);
  patok.tambah(kotak(0.9, 0.45, 0.1), WARNA.krem, 0, 0.6, 0.05);
  const biasa = (r, dari) => r?.tahap >= dari && r.tahap < 4; // tahap 4 adalah istana, bentuknya sendiri
  const bagianTetangga = [
    { mesh: jadikan(patok), ada: (r) => !r },
    { mesh: meshIstana[0], ada: (r) => r?.tahap === 4 },
    { mesh: meshIstana[1], ada: (r) => r?.tahap === 4 },
    { mesh: meshIstana[2], warna: (r) => warnaAtap[r.atap] ?? warnaAtap[0], ada: (r) => r?.tahap === 4 },
    { mesh: badan[0], ada: (r) => r?.tahap === 0 },
    { mesh: badan[1], ada: (r) => r?.tahap === 1 },
    { mesh: badan[2], ada: (r) => biasa(r, 2) },
    { mesh: jendelaBawah, ada: (r) => biasa(r, 1) },
    { mesh: dindingBawah, warna: catDipakai, ada: (r) => biasa(r, 2) },
    { mesh: meshBatu, ada: (r) => biasa(r, 2) && pakai(r, 'batu') },
    { mesh: alasAtas, ada: (r) => biasa(r, 3), y: () => TINGGI_ATAP },
    { mesh: dindingAtas, warna: catDipakai, ada: (r) => biasa(r, 3), y: () => TINGGI_ATAP },
    { mesh: jendelaAtas, ada: (r) => biasa(r, 3), y: () => TINGGI_ATAP },
    ...Object.entries(bentukAtap).map(([id, mesh]) => ({
      mesh,
      warna: (r) => warnaAtap[r.atap] ?? warnaAtap[0],
      ada: (r) => biasa(r, 1) && atapDipakai(r) === id,
      y: (r) => TINGGI_ATAP + (r.tahap >= 3 ? TINGGI_LANTAI : 0),
    })),
    ...Object.entries(hiasan).map(([id, mesh]) => ({ mesh, ada: (r) => pakai(r, id) })),
    { mesh: pelengkap.taman, ada: (r) => r?.tambahan.includes('taman') },
    { mesh: pelengkap.buah, ada: (r) => r?.tambahan.includes('buah') },
  ].map((b) => {
    const kembar = buatKembar(b.mesh.geometry, b.warna ? bahanPutih : b.mesh.material, Array(MAKS_BLOK_RINCI * JUMLAH_PETAK).fill({ x: 0, z: 0 }));
    grup.add(kembar);
    return { ...b, kembar };
  });

  // Pusat Kota, jalan raya, dan semua blok perumahan. Umbul-umbul mulai tingkat Desa, aspal mulai Desa Maju.
  function bentukSinar(daftar) {
    const posisi = [];
    const uv = [];
    for (const l of daftar) {
      const g = cakram(3.9, 14).toNonIndexed().translate(l.x, 0, l.z);
      posisi.push(...g.attributes.position.array);
      uv.push(...g.attributes.uv.array);
    }
    return new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(posisi, 3)).setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  }
  const alatKota = { Perakit, kotak, tabung, cakram, atap, bahanWarna, bahanKaca, bahanSinar, WARNA, tiangLampu, musala, airMancur, bentukSinar, merek };
  const kota = buatKota(alatKota);
  const jalanRaya = buatJalanRaya(alatKota);
  const blok = buatBlok({
    ...alatKota, dasar: dasarBlok, gapura, papanGapura: (sisi) => papanGapura(merek, sisi === 'utara' ? 42.6 : GAPURA_SELATAN),
    bentukSinar: () => bentukSinar(LAMPU_JALAN.map((l) => ({ x: l.x - KAMPUNG.x, z: l.z - KAMPUNG.z }))),
    isiJalan, tamanAwal, pohon: POHON_KAMPUNG,
    umbul(p) {
      for (const [i, z] of [45.2, 48.8, 57.4, 60.8, 66.2, 69.8].entries()) {
        for (const x of [-2.85, 2.85]) {
          p.tambah(tabung(0.03, 0.05, 3.4, 5), '#fff3da', x, 0, z);
          p.tambah(kotak(0.05, 1.7, 0.42), ['#c1553c', '#2f8580', '#e8b23f'][i % 3], x, 1.6, z + 0.24);
        }
      }
    },
    aspal(p) {
      p.tambah(kotak(5, 0.02, 37.5), '#5d646b', 0, 0.06, 59.4);
      for (const z of [53, 62, 71]) p.tambah(kotak(z === 62 ? 37 : 26, 0.02, 3.6), '#5d646b', 0, 0.055, z);
      for (let z = 42; z < 77.8; z += 1.6) p.tambah(kotak(0.12, 0.02, 0.8), '#f4f1e6', 0, 0.075, z);
      for (const z of [53, 62, 71]) for (let x = z === 62 ? -17.6 : -12; x <= (z === 62 ? 17.6 : 12); x += 1.6) if (Math.abs(x) > 2.6) p.tambah(kotak(0.8, 0.02, 0.1), '#f4f1e6', x, 0.07, z);
    },
  });
  grup.add(kota.grup, blok.grup, jalanRaya.grup);

  // Kavling yang bisa diketuk. Tidak digambar, tetapi tetap dikenali raycaster.
  const sasaranRumah = buatKembar(tabung(2.25, 2.25, 3.75, 10), new THREE.MeshBasicMaterial(), Array(MAKS_BLOK_RINCI * JUMLAH_PETAK).fill({ x: 0, z: 0 }));
  sasaranRumah.visible = false;
  grup.add(sasaranRumah);
  // Halte dan musala di sekitar tokoh.
  const sasaranUmum = buatKembar(tabung(1.9, 1.9, 3, 10), new THREE.MeshBasicMaterial(), Array(MAKS_BLOK_RINCI * 2).fill({ x: 0, z: 0 }));
  sasaranUmum.visible = false;
  grup.add(sasaranUmum);

  let daftarRumah = [];
  let rumahTampil = []; // rumah yang digambar rinci: { no, x, z, r }
  let jumlahBlok = 1;
  let pusatBlok = 1;
  let tingkatSekarang = 0;
  const letakRumah = (no) => {
    const b = letakBlok(Math.floor(no / JUMLAH_PETAK) + 1);
    const k = PETAK_TETANGGA[no % JUMLAH_PETAK];
    return { x: k.x + b.x - KAMPUNG.x, z: k.z + b.z - KAMPUNG.z };
  };

  // rumah: semua rumah yang sudah diketahui, dengan "no" yang berlaku di seluruh desa.
  function aturKampung(rumah) {
    daftarRumah = rumah;
    gambarKampung();
  }
  function aturBlok() {
    blok.atur(pusatBlok, jumlahBlok, tingkatSekarang);
    jalanRaya.atur(blok.sekitar, jumlahBlok);
    kota.grup.visible = blok.sekitar.some((b) => b.nomor === PUSAT_KOTA);
    const ids = blok.sekitar.filter((b) => b.rinci).flatMap((b) => [`halte${b.nomor}`, ...(adaMusala(b.nomor) && b.nomor !== PUSAT_KOTA ? [`musala${b.nomor}`] : [])]);
    ids.forEach((id, i) => letakkan(sasaranUmum, i, tempat[id]));
    sasaranUmum.count = ids.length;
    sasaranUmum.userData.ids = ids;
    sasaranUmum.boundingSphere = null;
    sasaranUmum.updateMatrixWorld();
  }
  function gambarKampung() {
    aturBlok();
    const menurutNo = new Map(daftarRumah.map((r) => [r.no ?? r.petak, r]));
    const milikku = daftarRumah.find((r) => r.milikku);
    rumahku.visible = Boolean(milikku);
    if (milikku) {
      const k = letakRumah(milikku.no ?? milikku.petak);
      rumahku.position.set(k.x, 0, k.z);
    }
    const jauh = [];
    const kavling = [];
    for (const b of blok.sekitar) {
      if (b.nomor === PUSAT_KOTA) continue;
      for (let petak = 0; petak < JUMLAH_PETAK; petak++) {
        const no = nomorRumah(b.nomor, petak);
        const r = menurutNo.get(no);
        if (b.rinci) kavling.push({ no, r, ...letakRumah(no) });
        else if (r && !r.milikku) jauh.push({ ...letakRumah(no), tahap: r.tahap, atap: r.atap });
      }
    }
    blok.aturJauh(jauh, warnaAtap);
    rumahTampil = kavling.filter((k) => k.r);
    for (const { kembar, warna, ada, y } of bagianTetangga) {
      let n = 0;
      for (const { r, x, z } of kavling) {
        if (r?.milikku || !ada(r)) continue; // rumah sendiri digambar terpisah, lengkap dengan perancahnya
        letakkan(kembar, n, { x, z, y: y?.(r) ?? 0 });
        if (warna) kembar.setColorAt(n, warna(r));
        n += 1;
      }
      kembar.count = n;
      kembar.visible = n > 0;
      kembar.instanceMatrix.needsUpdate = true;
      if (kembar.instanceColor) kembar.instanceColor.needsUpdate = true;
    }
    kavling.forEach((k, i) => letakkan(sasaranRumah, i, k));
    sasaranRumah.count = kavling.length;
    sasaranRumah.userData.ids = kavling.map((k) => `tetangga${k.no}`);
    sasaranRumah.boundingSphere = null; // dihitung ulang oleh raycaster
    sasaranRumah.updateMatrixWorld();
  }
  // Blok tempat tokoh berada. Yang digambar rinci hanya blok ini dan sekelilingnya.
  function aturPusat(nomor) {
    pusatBlok = nomor;
    const b = letakBlok(nomor);
    grupPejalan.visible = nomor !== PUSAT_KOTA;
    grupPejalan.position.set(b.x - KAMPUNG.x, 0, b.z - KAMPUNG.z);
    gambarKampung();
  }
  function aturPenduduk(jumlah) {
    const tingkat = tingkatDesa(jumlah);
    kota.atur(jumlah);
    if (tingkat === tingkatSekarang) return;
    tingkatSekarang = tingkat;
    aturBlok();
  }

  // Penduduk dan kucing yang berjalan bolak-balik di blok tempat tokoh berada.
  const grupPejalan = new THREE.Group();
  const pejalan = [
    [{ jenis: 'santai', baju: 5, kulit: 1, aksesori: 'ransel' }, [-9, 52.5], [9, 52.5], 1.3],
    [{ jenis: 'khimar', baju: 6, kulit: 0 }, [0.75, 46], [0.75, 72.4], 1.1],
    [{ jenis: 'caping', baju: 0, kulit: 2 }, [10, 62.3], [-10, 62.3], 1],
    [{ jenis: 'pasmina', baju: 1, kulit: 0 }, [-9, 71.3], [9, 71.3], 1.2],
  ].map(([rupa, dari, ke, laju], i) => {
    const r = new Perakit();
    berdiri(r, rupa, 0, 0, 0, 1.08);
    return { mesh: jadikan(r), dari, ke, laju, fase: i * 7 };
  });
  const kucing = new Perakit();
  kucing.tambah(kotak(0.18, 0.17, 0.42), '#e59a4c', 0, 0.16, 0);
  kucing.tambah(kotak(0.2, 0.18, 0.18), '#e59a4c', 0, 0.27, 0.27);
  for (const x of [-0.06, 0.06]) {
    kucing.tambah(new THREE.ConeGeometry(0.04, 0.1, 4), '#c97b33', x, 0.49, 0.27);
    for (const z of [-0.15, 0.15]) kucing.tambah(kotak(0.05, 0.17, 0.05), '#fff3da', x, 0, z);
  }
  kucing.tambah(kotak(0.05, 0.3, 0.05), '#e59a4c', 0, 0.26, -0.24, { rx: -0.5 });
  pejalan.push({ mesh: jadikan(kucing), dari: [-4.4, 74.3], ke: [4.6, 74.3], laju: 1.8, fase: 3 });
  grupPejalan.add(...pejalan.map((o) => o.mesh));
  grup.add(grupPejalan);
  function gerakkanPejalan(d) {
    for (const { mesh, dari, ke, laju, fase } of pejalan) {
      const dx = ke[0] - dari[0];
      const dz = ke[1] - dari[1];
      const panjang = Math.hypot(dx, dz);
      const s = ((d * laju + fase) / panjang) % 2;
      const t = s < 1 ? s : 2 - s;
      mesh.position.set(dari[0] + dx * t, Math.abs(Math.sin(d * laju * 4 + fase)) * 0.05, dari[1] + dz * t);
      mesh.rotation.set(0, Math.atan2(dx, dz) + (s < 1 ? 0 : Math.PI), Math.sin(d * laju * 4 + fase) * 0.04);
    }
  }
  gerakkanPejalan(0);

  // Proyek bersama: papan jembatan, lalu bunga, lalu air mancur. Bertambah satu per satu.
  const proyekAwal = kemajuanProyek(0);
  const papanJembatan = buatKembar(kotak(0.52, 0.16, SETENGAH_JEMBATAN * 2), bahanPolos('#ffffff'),
    Array.from({ length: proyekAwal[0].butuh }, (_, i) => ({ x: 33.2 + (i * 8.4) / (proyekAwal[0].butuh - 1), y: -0.07, z: TAMAN.z })));
  for (let i = 0; i < papanJembatan.count; i++) papanJembatan.setColorAt(i, new THREE.Color(i % 2 ? WARNA.kayu : '#b97a4c'));
  const kerangka = new Perakit(); // tali dan tiang yang menunggu papannya
  const pagar = new Perakit();
  for (const sisi of [-SETENGAH_JEMBATAN + 0.05, SETENGAH_JEMBATAN - 0.05]) {
    kerangka.tambah(kotak(9, 0.1, 0.12), WARNA.kayuTua, 37.4, -0.2, TAMAN.z + sisi);
    pagar.tambah(kotak(9, 0.12, 0.14), WARNA.kayuTua, 37.4, 0.85, TAMAN.z + sisi);
    for (let i = 0; i < 6; i++) pagar.tambah(kotak(0.18, 1, 0.18), WARNA.kayuTua, 33.1 + i * 1.72, 0, TAMAN.z + sisi);
  }
  const palang = new Perakit(); // penutup jalan selama jembatan belum jadi
  palang.tambah(kotak(0.14, 0.9, 0.14), WARNA.kayuTua, 32.4, 0, TAMAN.z - 2.6);
  palang.tambah(kotak(0.14, 0.9, 0.14), WARNA.kayuTua, 32.4, 0, TAMAN.z + 2.6);
  palang.tambah(kotak(0.1, 0.22, 5.4), WARNA.emas, 32.4, 0.6, TAMAN.z);
  // Bunga tersusun di tepi pulau, menyisakan jalan masuk dari barat.
  const letakBunga = Array.from({ length: proyekAwal[1].butuh }, (_, i) => {
    const s = -Math.PI / 2 + 0.42 + ((i + 0.5) / proyekAwal[1].butuh) * (Math.PI * 2 - 0.84);
    const r = i % 2 ? 7.9 : 6.3;
    return { x: TAMAN.x + Math.sin(s) * r, y: 0, z: TAMAN.z + Math.cos(s) * r, putar: i, skala: 0.9 + (i % 3) * 0.2 };
  });
  const rumpun = new Perakit();
  const mahkota = new Perakit();
  rumpun.tambah(new THREE.IcosahedronGeometry(0.5).scale(1.1, 0.6, 1.1), '#5b9258', 0, 0.2, 0);
  for (let i = 0; i < 5; i++) {
    const s = i * 1.257;
    rumpun.tambah(tabung(0.03, 0.04, 0.5, 4), '#3f7d4c', Math.sin(s) * 0.34, 0.3, Math.cos(s) * 0.34);
    mahkota.tambah(new THREE.IcosahedronGeometry(0.16), '#ffffff', Math.sin(s) * 0.34, 0.88, Math.cos(s) * 0.34);
  }
  const bungaTaman = [buatKembar(rumpun.bentuk(), bahanWarna, letakBunga), buatKembar(mahkota.bentuk(), bahanWarna, letakBunga)];
  letakBunga.forEach((_, i) => bungaTaman[1].setColorAt(i, warnaKelopak[i % warnaKelopak.length]));
  const mancur = [new Perakit(), new Perakit(), new Perakit()];
  mancur[0].tambah(tabung(2.2, 2.35, 0.5, 14), WARNA.batu, 0, 0.05, 0);
  mancur[0].tambah(cakram(1.95, 14), '#8c8672', 0, 0.56, 0);
  mancur[1].tambah(tabung(0.3, 0.45, 1.3, 8), WARNA.krem, 0, 0.5, 0);
  mancur[1].tambah(tabung(1.05, 0.4, 0.35, 12), WARNA.batu, 0, 1.7, 0);
  mancur[2].tambah(cakram(1.95, 14), '#56a5b3', 0, 0.6, 0);
  mancur[2].tambah(cakram(0.9, 12), '#74bcc4', 0, 2.07, 0);
  mancur[2].tambah(tabung(0.05, 0.16, 1.1, 6), '#d4f0f4', 0, 2, 0);
  for (let i = 0; i < 8; i++) {
    const s = i * 0.785;
    mancur[2].tambah(tabung(0.05, 0.09, 1.45, 5), '#bfe6ec', Math.sin(s) * 1.12, 0.6, Math.cos(s) * 1.12);
  }
  const meshMancur = mancur.map(jadikan);
  for (const m of meshMancur) m.position.set(TAMAN.x, 0, TAMAN.z);
  const meshPagar = jadikan(pagar);
  const meshPalang = jadikan(palang);
  grup.add(papanJembatan, jadikan(kerangka), meshPagar, meshPalang, ...bungaTaman, ...meshMancur);

  // Mengembalikan true kalau jembatannya sudah bisa dilewati.
  function aturProyek(jumlah) {
    const [jembatan, taman, air] = kemajuanProyek(jumlah);
    papanJembatan.count = jembatan.ada;
    papanJembatan.visible = jembatan.ada > 0;
    meshPagar.visible = jembatan.jadi;
    meshPalang.visible = !jembatan.jadi;
    for (const b of bungaTaman) {
      b.count = taman.ada;
      b.visible = taman.ada > 0;
    }
    meshMancur.forEach((m, i) => { m.visible = air.ada >= ((i + 1) * air.butuh) / 3; });
    return jembatan.jadi;
  }

  // Barang yang dicari atau diantar saat membantu warga.
  const kambing = new Perakit();
  kambing.tambah(kotak(0.42, 0.42, 0.8), '#f4ead6', 0, 0.38, 0);
  for (const x of [-0.13, 0.13]) for (const z of [-0.28, 0.28]) kambing.tambah(kotak(0.1, 0.4, 0.1), '#6d5444', x, 0, z);
  kambing.tambah(kotak(0.26, 0.3, 0.34), '#e4d3b4', 0, 0.72, 0.5);
  for (const x of [-0.08, 0.08]) kambing.tambah(new THREE.ConeGeometry(0.045, 0.24, 5), '#6d5444', x, 1.1, 0.42, { rx: -0.5 });
  kambing.tambah(kotak(0.08, 0.16, 0.08), '#e4d3b4', 0, 0.72, -0.42);
  const makanan = new Perakit();
  makanan.tambah(tabung(0.24, 0.18, 0.22, 9), WARNA.kayu);
  makanan.tambah(kubah(0.23, 0.17), '#fff0cf', 0, 0.2, 0);
  const ember = new Perakit();
  ember.tambah(tabung(0.24, 0.17, 0.36, 9), '#4d86b8');
  ember.tambah(cakram(0.21, 9), '#a9dbe6', 0, 0.37, 0);
  const benda = { kambing: jadikan(kambing), makanan: jadikan(makanan), ember: jadikan(ember) };
  for (const b of Object.values(benda)) {
    b.visible = false;
    grup.add(b);
  }

  // 9. Kunang-kunang, makin banyak saat desa makin terang.
  const JUMLAH_KUNANG = 26;
  const asalKunang = Array.from({ length: JUMLAH_KUNANG }, () => {
    const s = acak() * Math.PI * 2;
    const r = 7 + acak() * 15;
    return { x: Math.sin(s) * r, y: 1 + acak() * 2.4, z: Math.cos(s) * r, fase: acak() * 6.28 };
  });
  const bentukKunang = new THREE.BufferGeometry();
  bentukKunang.setAttribute('position', new THREE.Float32BufferAttribute(asalKunang.flatMap((k) => [k.x, k.y, k.z]), 3));
  const kunang = new THREE.Points(bentukKunang, new THREE.PointsMaterial({
    fog: false, map: pendar, color: '#ffe9a0', size: 0.65, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
  }));
  kunang.frustumCulled = false;
  grup.add(kunang);

  // 10. Sasaran ketuk: tabung tak terlihat seukuran bangunannya.
  const tempat = {
    ...KAVLING,
    kampung: { ...PAPAN_KAMPUNG, jari: 1.8, tinggi: 3.4 },
    papan: { ...PAPAN_KABAR, jari: 1.8, tinggi: 3.4 },
    proyek: { ...PAPAN_PROYEK, jari: 1.8, tinggi: 3.4 },
    sawah: { ...SAWAH, tinggi: 2.4 },
    ...TEMPAT_JELAJAH,
    ...TEMPAT_RIMBA,
    ...TEMPAT_KOTA,
    haltedesa: { x: halteDi(HALTE_DESA).x, z: halteDi(HALTE_DESA).z, jari: 2, tinggi: 3.6 },
    rimba: { x: -32.4, z: RIMBA.z, jari: 1.4, tinggi: 4.8 },
    ...Object.fromEntries(RUMAH_WARGA.map((r, i) => [`warga${i}`, { x: r.x, z: r.z + 0.4, jari: 3, tinggi: 4 }])),
  };
  const sasaran = Object.entries(tempat).map(([id, k]) => {
    const m = new THREE.Mesh(tabung(k.jari * 0.75, k.jari * 0.75, k.tinggi * 0.75, 10), new THREE.MeshBasicMaterial());
    m.position.set(k.x, 0, k.z);
    m.visible = false; // tetap bisa dikenai raycaster
    m.userData.id = id;
    grup.add(m);
    return m;
  });
  sasaran.push(sasaranRumah, sasaranUmum);

  /* ---------- Progres dan animasi ---------- */

  let gerakan = [];
  // Gerakan baru dengan nama yang sama menggantikan yang lama.
  function gerak(nama, tunda, lama, jalan) {
    gerakan = gerakan.filter((g) => g.nama !== nama);
    gerakan.push({ nama, tunda, lama, jalan });
  }

  function aturCahaya(jumlah, { rayakan = false } = {}) {
    const n = Math.min(jumlah, lentera.length);
    gerakan = gerakan.filter((g) => g.nama !== 'lentera');
    lentera.forEach((_, i) => setelLentera(i, i < n ? 1 : 0));
    titikPendar.setDrawRange(0, n);
    jendela.forEach((_, i) => kacaWarga.setColorAt(i, jumlah >= (Math.floor(i / 2) + 1) * 2 ? nyala : padam));
    kacaWarga.instanceColor.needsUpdate = true;
    bentukKunang.setDrawRange(0, Math.min(JUMLAH_KUNANG, 6 + jumlah));

    if (!rayakan || jumlah < 1 || jumlah > lentera.length) return;
    setelLentera(n - 1, 0);
    titikPendar.setDrawRange(0, n - 1);
    gerak('lentera', 1100, 800, (t) => {
      setelLentera(n - 1, lompat(t));
      titikPendar.setDrawRange(0, n);
    });
  }

  function aturRumah({ tahap, tambahan, bangun, ragam = [] }) {
    const istananya = tahap === 4;
    for (const m of meshIstana) m.visible = istananya;
    badan.forEach((b, i) => { b.visible = !istananya && i === Math.min(tahap, 2); });
    jendelaBawah.visible = atapku.visible = tahap >= 1 && !istananya;
    meshCerobong.visible = tahap >= 2;
    lantaiAtas.visible = tahap === 3;
    pelengkap.buah.scale.set(istananya ? 1.22 : 1, 1, istananya ? 1.2 : 1); // istana lebih lebar, pohonnya digeser keluar
    atapku.position.y = TINGGI_ATAP + (tahap >= 3 ? TINGGI_LANTAI : 0);
    for (const [id, b] of Object.entries(pelengkap)) b.visible = tambahan.includes(id);
    for (const [id, b] of Object.entries(hiasan)) b.visible = ragam.includes(id);
    for (const [id, b] of Object.entries(bentukAtap)) b.visible = atapDipakai({ ragam }) === id;
    dindingBawah.visible = tahap === 2 || tahap === 3;
    meshBatu.visible = dindingBawah.visible && ragam.includes('batu');
    bahanDinding.color.copy(catDipakai({ ragam }));
    tukang.visible = bangun !== null;
  }

  // Makin sering panen, makin banyak tanamannya.
  let besarTanaman = 0;
  let isiPetak = 0;
  function aturKebun({ tampak, panen }) {
    const jumlah = Math.min(MAKS_TAMPIL, 12 + panen * 4);
    if (tampak === besarTanaman && jumlah === isiPetak) return;
    const dari = besarTanaman;
    besarTanaman = tampak;
    isiPetak = jumlah;
    gerak('kebun', 0, 900, (t) => {
      for (let i = 0; i < MAKS_TAMPIL; i++) setelTanaman(i, i < jumlah ? Math.max(0, dari + (tampak - dari) * lompat(t)) : 0);
    });
  }

  // Memajukan animasi. Mengembalikan true kalau layar perlu digambar ulang.
  function majukan(waktu) {
    if (!gerakan.length) return false;
    gerakan = gerakan.filter((g) => {
      g.mulai ??= waktu + g.tunda;
      const t = (waktu - g.mulai) / g.lama;
      if (t < 0) return true;
      g.jalan(Math.min(1, t));
      return t < 1;
    });
    return true;
  }

  // Gerak suasana yang pelan. Bisa dimatikan untuk HP lama.
  function suasana(waktu) {
    const d = waktu / 1000;
    awan.rotation.y = Math.sin(d * 0.02) * 0.25;
    pendarLentera.material.size = 3 + Math.sin(d * 2.1) * 0.18;
    gerakkanPejalan(d);
    rimba.suasana(d);
    const pos = bentukKunang.attributes.position;
    asalKunang.forEach((k, i) => {
      pos.setXYZ(
        i,
        k.x + Math.sin(d * 0.5 + k.fase) * 1.2,
        k.y + Math.sin(d * 0.9 + k.fase * 2) * 0.5,
        k.z + Math.cos(d * 0.4 + k.fase) * 1.2,
      );
    });
    pos.needsUpdate = true;
  }

  // Perahu penumpang ke Pulau Jelajah. Digerakkan dari main.js.
  const rakitPerahu = new Perakit();
  rakitPerahu.tambah(new THREE.CylinderGeometry(1, 0.6, 0.7, 6).scale(0.85, 1, 2.3), WARNA.kayu, 0, 0.2, 0);
  rakitPerahu.tambah(kotak(1.2, 0.08, 3), '#d9b37a', 0, 0.5, 0);
  rakitPerahu.tambah(tabung(0.06, 0.08, 3.2, 5), WARNA.kayuTua, 0, 0.5, -0.9);
  for (const sisi of [0.02, -0.02]) {
    const layar = new THREE.BufferGeometry();
    const titik = [[0, 1.2, -0.8], [0, 1.2, 1.1], [0, 3.6, -0.8]];
    layar.setAttribute('position', new THREE.Float32BufferAttribute((sisi > 0 ? titik : [...titik].reverse()).flat(), 3));
    rakitPerahu.tambah(layar, WARNA.krem, sisi, 0, 0);
  }
  const perahu = new THREE.Mesh(rakitPerahu.bentuk(), bahanWarna);
  perahu.position.set(SANDAR[0].x, 0, SANDAR[0].z);
  perahu.rotation.y = ARAH_LAYAR;
  grup.add(perahu);

  // 11. Yang tidak bisa ditembus tokoh, berupa lingkaran di tanah.
  const bundar = (x, z, jari) => ({ x, z, jari });
  const depan = (k, putar, jarak) => ({ x: k.x + Math.sin(putar) * jarak, z: k.z + Math.cos(putar) * jarak });
  const papanCerita = depan(KAVLING.cerita, 0.45 - 0.679, 3.98);
  const rintangan = [
    bundar(0, 0, 5.5),
    bundar(KAVLING.cerita.x, KAVLING.cerita.z, 3.6),
    bundar(papanCerita.x, papanCerita.z, 0.9),
    bundar(-3.3, KAVLING.gerbang.z, 0.9),
    bundar(3.3, KAVLING.gerbang.z, 0.9),
    bundar(PETAK.x, PETAK.z, PETAK.jari + 0.2),
    bundar(KAVLING.kebun.x, KAVLING.kebun.z - 3.3, 1.4),
    bundar(KAVLING.balai.x, KAVLING.balai.z, 2.7),
    bundar(KAVLING.pasar.x, KAVLING.pasar.z, 2.6),
    bundar(PAPAN_KABAR.x, PAPAN_KABAR.z, 1),
    bundar(PAPAN_PROYEK.x, PAPAN_PROYEK.z, 1),
    bundar(TAMAN.x, TAMAN.z, 2.4),
    ...['bengkel', 'hutan', 'tambang'].map((id) => bundar(KAVLING[id].x, KAVLING[id].z, 2.7)),
    bundar(KAVLING.dermaga.x, KAVLING.dermaga.z + 1.5, 0.9),
    bundar(TEMPAT_JELAJAH.gua.x, TEMPAT_JELAJAH.gua.z - 0.6, 2.4),
    bundar(TEMPAT_JELAJAH.karang.x, TEMPAT_JELAJAH.karang.z, 2.2),
    bundar(KOLAM.x, KOLAM.z, KOLAM.jari + 0.3),
    bundar(SAWAH.x, SAWAH.z, 4.3),
    ...RUMAH_WARGA.map((r) => bundar(r.x, r.z, 1.9)),
    ...RUMAH_WARGA.map((r) => ({ ...diSamping(r), jari: 0.35 })),
    ...PETAK_TETANGGA.map((k) => bundar(k.x, k.z, 2.7)),
    bundar(PAPAN_KAMPUNG.x, PAPAN_KAMPUNG.z, 0.9),
    ...[-3.5, 3.5].flatMap((x) => [bundar(x, 42.6, 0.6), bundar(x, GAPURA_SELATAN, 0.6)]),
    ...RINTANGAN_TERMINAL,
    ...RINTANGAN_KOTA,
    ...LAMPU_JALAN.map((l) => bundar(l.x, l.z, 0.15)),
    ...BANGKU_JALAN.map((b) => bundar(b.x, b.z, 0.5)),
    ...Object.values(TAMAN_WARGA).map((t) => bundar(t.x, t.z, t.jari)),
    ...pohon.map((d) => bundar(d.x, d.z, 0.55 * d.skala)),
    ...semak.map((d) => bundar(d.x, d.z, 0.6 * d.skala)),
    ...batu.map((d) => bundar(d.x, d.z, 0.4 * d.skala)),
    ...[...tiang, ...LAMPU_RIMBA].map((l) => bundar(l.x, l.z, 0.15)),
    ...RINTANGAN_RIMBA,
    ...[-2.3, 2.3].map((z) => bundar(-32.4, RIMBA.z + z, 0.2)),
  ];
  // Yang menutupi pandangan kamera dari belakang tokoh.
  const tinggi = [
    bundar(0, 0, 4.4), bundar(KAVLING.cerita.x, KAVLING.cerita.z, 3.3), bundar(KAVLING.balai.x, KAVLING.balai.z, 2.6),
    bundar(KAVLING.pasar.x, KAVLING.pasar.z, 2.5),
    ...['bengkel', 'hutan', 'tambang'].map((id) => bundar(KAVLING[id].x, KAVLING[id].z, 2.5)),
    bundar(TEMPAT_JELAJAH.gua.x, TEMPAT_JELAJAH.gua.z - 0.6, 2.3),
    ...RUMAH_WARGA.map((r) => bundar(r.x, r.z, 2.1)),
    ...pohon.map((d) => bundar(d.x, d.z, 1.35 * d.skala)),
    ...TINGGI_RIMBA,
    ...TINGGI_KOTA,
  ];
  // Titik berhenti tokoh di depan tiap tempat.
  const pintu = {
    gerbang: { x: 0, z: 14.4 },
    masjid: { x: 0, z: 6.6 },
    cerita: depan(KAVLING.cerita, 0.2, 4.6), // di sela tiang lentera dan papan
    kebun: { x: KAVLING.kebun.x - 5, z: KAVLING.kebun.z - 0.4 },
    balai: depan(KAVLING.balai, PUTAR_BALAI, 3.6),
    kampung: { x: -2.4, z: 46 },
    pasar: depan(KAVLING.pasar, PUTAR_PASAR, 3.8),
    papan: depan(PAPAN_KABAR, 0.2, 1.8),
    bengkel: depan(KAVLING.bengkel, 0.3, 3.6),
    hutan: { x: KAVLING.hutan.x + 3.6, z: KAVLING.hutan.z + 1 },
    tambang: { x: KAVLING.tambang.x, z: KAVLING.tambang.z + 3.8 },
    dermaga: { x: KAVLING.dermaga.x - 0.4, z: KAVLING.dermaga.z - 1 },
    sawah: { x: SAWAH.x - 4, z: SAWAH.z - 3.4 },
    gua: { x: TEMPAT_JELAJAH.gua.x, z: TEMPAT_JELAJAH.gua.z + 2.9 },
    karang: { x: TEMPAT_JELAJAH.karang.x - 1.8, z: TEMPAT_JELAJAH.karang.z - 2.2 },
    perahu: { x: TEMPAT_JELAJAH.perahu.x, z: TEMPAT_JELAJAH.perahu.z },
    proyek: { x: PAPAN_PROYEK.x, z: PAPAN_PROYEK.z + 1.9 },
    ...PINTU_RIMBA,
    ...PINTU_KOTA,
    haltedesa: halteDi(HALTE_DESA).tunggu,
    rimba: { x: RIMBA.x + 18.6, z: RIMBA.z },
    ...Object.fromEntries(RUMAH_WARGA.map((r, i) => [`warga${i}`, { x: r.x, z: r.z + 3 }])),
  };

  // Tempat berdiri saat bekerja, arah hadapnya, dan arah kameranya.
  const ujung = searah(KAVLING.dermaga, 6.2);
  const kerja = {
    sawah: { x: SAWAH.x - 1.9, z: SAWAH.z - 3, hadap: 0, arah: 0.95 },
    dermaga: { ...ujung, hadap: ARAH_LAYAR - Math.PI / 2, arah: 1.05, depan: 1.7, jauh: 1.3 }, // pelampungnya harus ikut terlihat
    hutan: { x: KAVLING.hutan.x + 1.75, z: KAVLING.hutan.z + 1.6, hadap: -1.27, arah: 0.3 },
    tambang: { x: KAVLING.tambang.x + 1.65, z: KAVLING.tambang.z + 2.1, hadap: Math.PI, arah: 1.15 },
    karang: { x: TEMPAT_JELAJAH.karang.x + 0.3, z: TEMPAT_JELAJAH.karang.z + 1.2, hadap: 0.3, arah: 0.3 },
  };

  // Membuka blok sampai jumlah tertentu: alamat rumahnya dan semua rintangannya.
  const rayaTercatat = new Set();
  function daftarkanBlok(nomor) {
    const b = letakBlok(nomor);
    const dx = b.x - KAMPUNG.x;
    const dz = b.z - KAMPUNG.z;
    tempat[`blok${nomor}`] = { x: b.x, z: b.z + 1.9, jari: 3, tinggi: 6.5 };
    pintu[`blok${nomor}`] = { x: b.x, z: b.z + 1.9 };
    const h = halteDi(nomor);
    tempat[h.id] = { x: h.x, z: h.z, jari: 2, tinggi: 3.6 };
    pintu[h.id] = h.tunggu;
    const raya = jalanRaya.rintangan(nomor, rayaTercatat);
    if (nomor === PUSAT_KOTA) return raya;
    if (adaMusala(nomor)) {
      const m = { x: b.x + LETAK_MUSALA.x, z: b.z + LETAK_MUSALA.z };
      tempat[`musala${nomor}`] = { ...m, jari: 2.6, tinggi: 5.4 };
      pintu[`musala${nomor}`] = { x: m.x - 3.6, z: m.z };
    }
    for (let petak = 0; petak < JUMLAH_PETAK; petak++) {
      const no = nomorRumah(nomor, petak);
      const k = letakRumah(no);
      tempat[`tetangga${no}`] = { ...k, jari: 3, tinggi: 5 };
      pintu[`tetangga${no}`] = { x: k.x, z: k.z + 3.6 };
    }
    if (nomor === 1) return raya; // yang lain sudah termasuk di atas
    const geser = (daftar, jari) => daftar.map((d) => bundar(d.x + dx, d.z + dz, jari ?? 0.55 * d.skala));
    return [
      ...raya, ...[-3.5, 3.5].flatMap((x) => [bundar(b.x + x, 42.6 + dz, 0.6), bundar(b.x + x, GAPURA_SELATAN + dz, 0.6)]),
      ...geser(PETAK_TETANGGA, 2.7), ...geser(LAMPU_JALAN, 0.15), ...geser(BANGKU_JALAN, 0.5), ...geser(POHON_KAMPUNG),
      ...blok.rintanganTaman(nomor).map((r) => bundar(r.x + b.x, r.z + b.z, r.jari)),
    ];
  }
  rintangan.push(...daftarkanBlok(PUSAT_KOTA), ...daftarkanBlok(1));
  let terdaftar = 1;
  function aturLuas(jumlah) {
    while (terdaftar < jumlah) rintangan.push(...daftarkanBlok(++terdaftar));
    jumlahBlok = jumlah;
    gambarKampung();
  }

  for (let i = 0; i < MAKS_TAMPIL; i++) setelTanaman(i, 0);
  aturCahaya(0);
  aturRumah({ tahap: 0, tambahan: [], bangun: null });
  aturKampung([]);
  aturPenduduk(0);
  aturProyek(0);
  return {
    aturKampung,
    aturLuas,
    aturPusat,
    pakaiAir: blok.pakaiAir,
    jalanRaya,
    merek,
    get rumahTampil() { return rumahTampil; },
    get blokSekitar() { return blok.sekitar.filter((b) => b.rinci); },
    aturPenduduk,
    aturProyek,
    kerja,
    aturBunga: rimba.aturBunga,
    perahu, sandar: SANDAR, ditempatJelajah: (id) => Object.hasOwn(TEMPAT_JELAJAH, id),
    grup, sasaran, tempat, lentera, rintangan, tinggi, pintu, benda, aturCahaya, aturMalam, aturRumah, aturKebun, majukan, suasana,
    aturAtap(kode) { bahanAtap.color.set(kode); },
  };
}
