// ruang.js: bagian dalam rumah. Dunia kecil sendiri: lantai berpetak, perabot, dan tokoh yang berjalan di sela-selanya.

import * as THREE from 'three';
import { buatBadan } from './tokoh.js';
import { RUANG, muat, perabot, tapakPerabot } from './usaha.js';

const TINGGI_BIASA = 2.7;
const TINGGI_ISTANA = 4.2;
const EMAS = '#dba83a';
const MARMER = '#fbf8f1';
const WARNA = { kayu: '#a86b40', kayuTua: '#70452c', kayuMuda: '#c99258', kain: '#fff3da', toska: '#2f8580', bata: '#c1553c', emas: '#e8b23f', besi: '#59666e', daun: '#4c8057' };

/* ---------- Bentuk perabot. Tengahnya di titik nol, menghadap ke depan (+z). ---------- */

const kotak = (l, t, d, warna, x = 0, y = 0, z = 0) => [new THREE.BoxGeometry(l, t, d), warna, x, y + t / 2, z];
const tabung = (a, b, t, warna, x = 0, y = 0, z = 0, sisi = 10) => [new THREE.CylinderGeometry(a, b, t, sisi), warna, x, y + t / 2, z];
const bola = (r, warna, x, y, z) => [new THREE.IcosahedronGeometry(r, 1), warna, x, y, z];
const kaki = (l, d, t, warna) => [-1, 1].flatMap((a) => [-1, 1].map((b) => kotak(0.1, t, 0.1, warna, a * (l / 2 - 0.1), 0, b * (d / 2 - 0.1))));

const BENTUK = {
  // Perabot mewah
  permadani: () => [
    kotak(3.86, 0.035, 2.86, EMAS), kotak(3.7, 0.04, 2.7, '#8f2f3a'), kotak(3.2, 0.045, 2.2, '#f1dfb8'), kotak(3.08, 0.05, 2.08, '#8f2f3a'),
    [new THREE.CylinderGeometry(0.8, 0.8, 0.055, 8).scale(1.35, 1, 1), EMAS, 0, 0.0275, 0], [new THREE.CylinderGeometry(0.62, 0.62, 0.06, 8).scale(1.35, 1, 1), '#274b5e', 0, 0.03, 0],
    ...[-1, 1].flatMap((a) => [-1, 1].map((b) => [new THREE.CylinderGeometry(0.24, 0.24, 0.055, 4), EMAS, a * 1.2, 0.0275, b * 0.72])),
  ],
  sofamewah: () => [
    kotak(2.86, 0.12, 0.84, EMAS, 0, 0.08), kotak(2.8, 0.34, 0.8, '#1f5a5c', 0, 0.2), kotak(2.8, 0.72, 0.2, '#1f5a5c', 0, 0.4, -0.32), kotak(2.86, 0.07, 0.24, EMAS, 0, 1.12, -0.32),
    ...[-1.32, 1.32].flatMap((x) => [kotak(0.22, 0.4, 0.82, '#174648', x, 0.42), kotak(0.24, 0.05, 0.86, EMAS, x, 0.82)]),
    ...[-0.8, 0, 0.8].map((x) => kotak(0.76, 0.12, 0.62, '#2b7274', x, 0.52, 0.07)), kotak(0.36, 0.36, 0.13, EMAS, -0.95, 0.62, -0.12), kotak(0.36, 0.36, 0.13, '#f1dfb8', 0.95, 0.62, -0.12),
    ...[-1.3, 1.3].flatMap((x) => [-0.32, 0.32].map((z) => kotak(0.08, 0.1, 0.08, EMAS, x, 0, z))),
  ],
  ranjangmewah: () => [
    kotak(2.5, 0.34, 2.75, '#5b3421'), kotak(2.56, 0.07, 2.8, EMAS, 0, 0.34), kotak(2.36, 0.26, 2.55, '#ffffff', 0, 0.4, 0.05), kotak(2.42, 0.1, 1.7, '#8f2f3a', 0, 0.62, 0.45), kotak(2.42, 0.11, 0.14, EMAS, 0, 0.62, -0.4),
    kotak(2.5, 1.35, 0.14, '#5b3421', 0, 0.3, -1.34), kotak(2.1, 0.9, 0.05, '#e9d3a5', 0, 0.6, -1.25), kotak(2.6, 0.09, 0.18, EMAS, 0, 1.65, -1.34),
    ...[-0.6, 0.6].flatMap((x) => [kotak(0.86, 0.17, 0.42, '#ffffff', x, 0.66, -0.96), kotak(0.5, 0.16, 0.3, EMAS, x, 0.72, -0.68)]),
    ...[-1.24, 1.24].flatMap((x) => [-1.32, 1.32].flatMap((z) => [tabung(0.05, 0.06, 2.5, EMAS, x, 0, z, 6), kotak(0.24, 1.9, 0.24, '#fdf3e0', x * 0.95, 0.5, z * 0.96)])),
    kotak(2.62, 0.12, 2.78, EMAS, 0, 2.45), kotak(2.5, 0.2, 0.05, '#8f2f3a', 0, 2.26, 1.36),
  ],
  mejamakan: () => [
    ...[-0.85, 0.85].flatMap((x) => [tabung(0.12, 0.3, 0.66, EMAS, x, 0, 0, 8)]), kotak(2.8, 0.1, 1.55, MARMER, 0, 0.66), kotak(2.84, 0.04, 1.59, EMAS, 0, 0.63), kotak(0.5, 0.015, 1.56, '#8f2f3a', 0, 0.76),
    ...[-0.85, 0.85].flatMap((x) => [-0.5, 0.5].flatMap((z) => [tabung(0.2, 0.16, 0.03, '#ffffff', x, 0.76, z, 12), tabung(0.12, 0.12, 0.035, EMAS, x, 0.765, z, 10)])),
    tabung(0.3, 0.12, 0.16, EMAS, 0, 0.77, 0), bola(0.11, '#d94f3d', -0.1, 0.98, 0.04), bola(0.11, '#8db662', 0.1, 0.98, 0.05), bola(0.11, '#f0a23c', 0, 1, -0.1),
  ],
  rakmewah: () => [
    kotak(1.86, 2.2, 0.1, '#5b3421', 0, 0.12, -0.36), ...[-0.9, 0.9].map((x) => kotak(0.08, 2.2, 0.6, '#5b3421', x, 0.12, -0.12)), kotak(1.9, 0.12, 0.64, EMAS, 0, 0, -0.12), kotak(1.96, 0.12, 0.7, EMAS, 0, 2.32, -0.12),
    ...[0.62, 1.18, 1.74].map((y) => kotak(1.76, 0.05, 0.54, EMAS, 0, y, -0.12)),
    ...Array.from({ length: 9 }, (_, i) => kotak(0.13, 0.34 + (i % 3) * 0.04, 0.3, ['#8f2f3a', '#274b5e', '#2f8580'][i % 3], -0.7 + i * 0.17, 0.14, -0.12)),
    tabung(0.07, 0.15, 0.32, '#e8f0f2', -0.5, 0.67, -0.1), tabung(0.15, 0.09, 0.26, EMAS, 0.05, 0.67, -0.1), tabung(0.07, 0.13, 0.36, '#2f8580', 0.55, 0.67, -0.1),
    ...Array.from({ length: 8 }, (_, i) => kotak(0.13, 0.36 + (i % 2) * 0.05, 0.3, ['#c99258', '#44719b', '#8f2f3a', '#e8b23f'][i % 4], -0.35 + i * 0.16, 1.23, -0.12)), bola(0.15, EMAS, -0.62, 1.38, -0.1),
    tabung(0.2, 0.1, 0.18, '#ffffff', -0.45, 1.79, -0.1), tabung(0.09, 0.14, 0.34, EMAS, 0.45, 1.79, -0.1),
  ],
  guci: () => [
    kotak(0.56, 0.36, 0.56, MARMER), kotak(0.62, 0.06, 0.62, EMAS, 0, 0.36), tabung(0.27, 0.13, 0.34, '#f4f8fa', 0, 0.42, 0, 12), tabung(0.13, 0.27, 0.26, '#f4f8fa', 0, 0.76, 0, 12), tabung(0.18, 0.12, 0.12, EMAS, 0, 1.02, 0, 12),
    tabung(0.276, 0.25, 0.09, '#2f6d9b', 0, 0.68, 0, 12), ...[[0, 0], [0.13, 0.06], [-0.12, 0.08], [0.02, -0.13]].map(([x, z], i) => bola(0.12, ['#f6a9b8', '#fff0cf', '#f28f79', '#c9a2dc'][i], x, 1.3 + (i % 2) * 0.1, z)),
  ],
  mancur: () => [
    tabung(0.9, 0.96, 0.36, MARMER, 0, 0, 0, 16), tabung(0.97, 0.97, 0.06, EMAS, 0, 0.34, 0, 16), tabung(0.8, 0.8, 0.03, '#5fb0c0', 0, 0.38, 0, 16), tabung(0.12, 0.2, 0.75, MARMER, 0, 0.36, 0, 10), tabung(0.5, 0.16, 0.18, MARMER, 0, 1.05, 0, 14),
    tabung(0.52, 0.52, 0.05, EMAS, 0, 1.2, 0, 14), tabung(0.44, 0.44, 0.03, '#8fd0da', 0, 1.23, 0, 14), tabung(0.03, 0.1, 0.55, '#d4f0f4', 0, 1.24, 0, 6),
    ...Array.from({ length: 8 }, (_, i) => tabung(0.025, 0.05, 0.82, '#bfe6ec', Math.sin(i * 0.785) * 0.55, 0.4, Math.cos(i * 0.785) * 0.55, 5)),
  ],
  lampukristal: () => [
    tabung(0.26, 0.32, 0.08, EMAS, 0, 0, 0, 12), tabung(0.045, 0.06, 1.75, EMAS, 0, 0.08), bola(0.1, EMAS, 0, 1.15, 0), kotak(0.72, 0.05, 0.05, EMAS, 0, 1.8), kotak(0.05, 0.05, 0.72, EMAS, 0, 1.8),
    ...[[0.34, 0], [-0.34, 0], [0, 0.34], [0, -0.34], [0, 0]].flatMap(([x, z]) => [tabung(0.055, 0.055, 0.2, '#fff8e2', x, 1.85, z, 6), bola(0.075, '#ffdf8a', x, 2.12, z)]),
    ...[[0.34, 0], [-0.34, 0], [0, 0.34], [0, -0.34]].map(([x, z]) => [new THREE.OctahedronGeometry(0.075).scale(1, 1.7, 1), '#cdeef5', x, 1.66, z]),
  ],
  tikar: () => [kotak(1.8, 0.03, 1.7, '#d9b36c'), kotak(1.8, 0.032, 0.12, WARNA.bata, 0, 0, 0.6), kotak(1.8, 0.032, 0.12, WARNA.bata, 0, 0, -0.6)],
  karpet: () => [kotak(2.8, 0.04, 1.8, WARNA.toska), kotak(2.5, 0.045, 1.5, '#f3e2bd'), kotak(2.2, 0.05, 1.2, WARNA.toska), kotak(0.9, 0.055, 0.5, WARNA.emas)],
  kasur: () => [kotak(0.86, 0.22, 1.86, '#f6ecd6'), kotak(0.88, 0.08, 1.2, '#4d86b8', 0, 0.2, 0.32), kotak(0.6, 0.12, 0.34, '#ffffff', 0, 0.2, -0.68)],
  ranjang: () => [
    kotak(1.86, 0.3, 1.9, WARNA.kayu), kotak(1.9, 0.95, 0.12, WARNA.kayuTua, 0, 0, -0.9), kotak(1.74, 0.2, 1.72, '#fdf6e6', 0, 0.3, 0.05),
    kotak(1.78, 0.08, 1.15, WARNA.bata, 0, 0.46, 0.34), kotak(0.66, 0.14, 0.36, '#ffffff', -0.43, 0.48, -0.56), kotak(0.66, 0.14, 0.36, '#ffffff', 0.43, 0.48, -0.56),
  ],
  kursi: () => [...kaki(0.6, 0.6, 0.45, WARNA.kayuTua), kotak(0.6, 0.08, 0.6, WARNA.kayuMuda, 0, 0.45), kotak(0.6, 0.6, 0.08, WARNA.kayuMuda, 0, 0.5, -0.26)],
  meja: () => [...kaki(1.7, 0.8, 0.7, WARNA.kayuTua), kotak(1.75, 0.09, 0.85, WARNA.kayuMuda, 0, 0.7), tabung(0.1, 0.08, 0.16, '#ffffff', 0.4, 0.79, 0.1), tabung(0.17, 0.12, 0.2, WARNA.toska, -0.3, 0.79, 0)],
  sofa: () => [
    kotak(1.86, 0.4, 0.86, '#c8744f'), kotak(1.86, 0.55, 0.22, '#b5623f', 0, 0.35, -0.32), kotak(0.2, 0.3, 0.86, '#b5623f', -0.84, 0.35), kotak(0.2, 0.3, 0.86, '#b5623f', 0.84, 0.35),
    kotak(0.36, 0.34, 0.14, WARNA.emas, -0.46, 0.42, -0.12),
  ],
  lemari: () => [kotak(1.8, 1.95, 0.72, WARNA.kayu, 0, 0, -0.08), kotak(0.84, 1.75, 0.05, WARNA.kayuMuda, -0.44, 0.1, 0.3), kotak(0.84, 1.75, 0.05, WARNA.kayuMuda, 0.44, 0.1, 0.3), kotak(0.05, 0.3, 0.06, WARNA.emas, -0.1, 0.9, 0.34), kotak(0.05, 0.3, 0.06, WARNA.emas, 0.1, 0.9, 0.34)],
  rak: () => [
    kotak(1.8, 1.8, 0.08, WARNA.kayuTua, 0, 0, -0.34), kotak(0.08, 1.8, 0.5, WARNA.kayu, -0.86, 0, -0.12), kotak(0.08, 1.8, 0.5, WARNA.kayu, 0.86, 0, -0.12),
    ...[0, 0.58, 1.16, 1.74].map((y) => kotak(1.8, 0.07, 0.5, WARNA.kayu, 0, y, -0.12)),
    ...Array.from({ length: 21 }, (_, i) => kotak(0.13, 0.32 + (i % 3) * 0.05, 0.3, ['#c1553c', '#2f8580', '#e8b23f', '#44719b', '#7f629f'][i % 5], -0.7 + (i % 7) * 0.22, 0.07 + Math.floor(i / 7) * 0.58, -0.12)),
  ],
  kompor: () => [
    kotak(1.86, 0.8, 0.8, '#efe3c8'), kotak(1.9, 0.08, 0.84, '#6d5a48', 0, 0.8), kotak(0.8, 0.05, 0.6, WARNA.besi, -0.45, 0.88), tabung(0.14, 0.14, 0.04, '#2c3a42', -0.64, 0.93), tabung(0.14, 0.14, 0.04, '#2c3a42', -0.28, 0.93),
    tabung(0.2, 0.17, 0.22, WARNA.bata, -0.64, 0.97), kotak(0.56, 0.03, 0.44, '#9fb4bc', 0.5, 0.88), kotak(0.05, 0.3, 0.05, WARNA.besi, 0.5, 0.88, -0.28),
  ],
  laptop: () => [...kaki(1.7, 0.8, 0.7, WARNA.besi), kotak(1.75, 0.08, 0.85, '#e9dcc0', 0, 0.7), kotak(0.6, 0.03, 0.4, WARNA.besi, -0.1, 0.78, 0.08), kotak(0.6, 0.4, 0.03, '#2c3a42', -0.1, 0.8, -0.14), kotak(0.52, 0.32, 0.035, '#9ed4dc', -0.1, 0.84, -0.13), kotak(0.3, 0.16, 0.36, WARNA.bata, 0.6, 0.78, 0)],
  lampu: () => [tabung(0.2, 0.24, 0.06, WARNA.besi), tabung(0.03, 0.03, 1.5, WARNA.besi), tabung(0.16, 0.3, 0.36, '#ffe2a0', 0, 1.4)],
  tanaman: () => [tabung(0.26, 0.18, 0.4, WARNA.bata), bola(0.3, WARNA.daun, 0, 0.72, 0), bola(0.22, '#64995f', 0.18, 0.98, 0.05), bola(0.2, '#64995f', -0.16, 0.95, -0.08)],
  akuarium: () => [kotak(1.7, 0.55, 0.7, WARNA.kayu), kotak(1.6, 0.6, 0.6, '#7cc4d0', 0, 0.55), kotak(1.62, 0.06, 0.62, WARNA.besi, 0, 1.15), kotak(1.55, 0.08, 0.62, '#e8cf9a', 0, 0.56), ...[[-0.5, 0.85], [0.1, 1], [0.45, 0.78]].map(([x, y]) => [new THREE.OctahedronGeometry(0.1).scale(1.5, 0.8, 0.5), '#ee7a3c', x, y, 0.31])],
};

// Banyak bentuk disatukan menjadi satu benda supaya ringan.
function rakit(bagian) {
  const posisi = [];
  const warna = [];
  const c = new THREE.Color();
  for (const [bentuk, w, x, y, z] of bagian) {
    const g = bentuk.index ? bentuk.toNonIndexed() : bentuk;
    g.translate(x, y, z);
    c.set(w);
    posisi.push(...g.attributes.position.array);
    for (let i = 0; i < g.attributes.position.count; i++) warna.push(c.r, c.g, c.b);
    g.dispose();
  }
  const hasil = new THREE.BufferGeometry();
  hasil.setAttribute('position', new THREE.Float32BufferAttribute(posisi, 3));
  hasil.setAttribute('color', new THREE.Float32BufferAttribute(warna, 3));
  hasil.computeVertexNormals();
  return hasil;
}

export function buatRuang({ kanvas, saatPilih, saatUbah }) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#24424c');
  scene.add(new THREE.HemisphereLight('#fff4e0', '#a08466', 2.1));
  const lampu = new THREE.DirectionalLight('#ffe0b0', 1.7);
  lampu.position.set(6, 9, 7);
  scene.add(lampu);
  const kamera = new THREE.PerspectiveCamera(32, 1, 0.5, 120);
  const bahan = new THREE.MeshLambertMaterial({ vertexColors: true });
  const bentuk = new Map();
  const bentukDari = (id) => {
    if (!bentuk.has(id)) bentuk.set(id, rakit(BENTUK[id]()));
    return bentuk.get(id);
  };
  const badan = buatBadan();
  const isi = new THREE.Group(); // perabot
  const tapak = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#7be0a0', transparent: true, opacity: 0.5, depthWrite: false }));
  scene.add(isi, badan.grup, tapak);
  let bangunan = null;

  let aktif = false;
  let kotor = true; // ada yang berubah dan perlu digambar lagi
  let tahap = 0;
  let lebar = 5;
  let dalam = 5;
  let daftar = []; // { id, x, z, putar }
  let menata = false;
  let dipilih = -1; // nomor perabot yang sedang dipilih
  let baru = null; // perabot dari gudang yang menunggu tempat
  let jalur = [];
  let kini = [0, 0];

  // Petak (0,0) ada di sudut belakang kiri. Fungsi ini mengubah petak menjadi letak di ruangan.
  const keX = (x) => x - lebar / 2;
  const keZ = (z) => z - dalam / 2;
  const tinggiDinding = () => (tahap === 4 ? TINGGI_ISTANA : TINGGI_BIASA);

  // Pilar, lis emas, jendela tinggi, tirai, dan lampu gantung kristal.
  function hiasIstana(bagian) {
    const belakang = keZ(0);
    const kiri = keX(0);
    const t = TINGGI_ISTANA;
    // Sudut pandangnya dari depan kanan, jadi yang dihias dua dinding yang terlihat.
    const lis = (y, tebal, warna) => bagian.push(kotak(lebar, tebal, 0.08, warna, 0, y, belakang + 0.03), kotak(0.08, tebal, dalam, warna, kiri + 0.03, y, 0));
    lis(0, 0.3, MARMER);
    lis(0.3, 0.05, EMAS);
    lis(1.05, 0.04, EMAS);
    lis(t - 0.42, 0.06, EMAS);
    lis(t - 0.16, 0.16, EMAS);
    const pilar = (x, z) => bagian.push(
      tabung(0.15, 0.17, t - 0.3, MARMER, x, 0.15, z, 12), tabung(0.24, 0.26, 0.18, EMAS, x, 0, z, 12), tabung(0.28, 0.18, 0.24, EMAS, x, t - 0.4, z, 12),
    );
    // Pilarnya menempel di dinding, di luar petak perabot.
    for (let i = 0; i <= 4; i++) pilar(keX((lebar * i) / 4), belakang - 0.02);
    for (let i = 1; i <= 3; i++) pilar(kiri - 0.02, keZ((dalam * i) / 3));
    const jendela = (x, z, samping) => {
      const k = (l, ti, d, w, y, geser = 0) => (samping ? kotak(d, ti, l, w, x, y, z + geser) : kotak(l, ti, d, w, x + geser, y, z));
      bagian.push(k(1.42, 2.3, 0.06, EMAS, 1.2), k(1.22, 2.1, 0.08, '#ffeab8', 1.3), k(0.05, 2.1, 0.1, EMAS, 1.3), k(1.22, 0.05, 0.1, EMAS, 2.5));
      for (const s of [-0.8, 0.8]) bagian.push(k(0.34, 2.75, 0.14, '#8f2f3a', 0.85, s), k(0.36, 0.09, 0.16, EMAS, 1.75, s));
      bagian.push(k(2.1, 0.26, 0.17, '#8f2f3a', 3.5), k(2.1, 0.05, 0.18, EMAS, 3.46));
    };
    for (const i of [1, 3, 5, 7]) jendela(keX((lebar * i) / 8), belakang + 0.04, false);
    for (const i of [1, 3, 5]) jendela(kiri + 0.04, keZ((dalam * i) / 6), true);
    // Bingkai lantai dan lampu gantung di tengah ruangan.
    bagian.push(
      kotak(lebar + 0.5, 0.12, 0.12, EMAS, 0, -0.12, dalam / 2 + 0.16), kotak(0.12, 0.12, dalam + 0.5, EMAS, lebar / 2 + 0.16, -0.12, 0),
      tabung(0.025, 0.025, 0.7, EMAS, 0.5, t - 0.45, -0.1, 5), tabung(0.62, 0.62, 0.06, EMAS, 0.5, t - 0.55, -0.1, 14), tabung(0.36, 0.36, 0.05, EMAS, 0.5, t - 0.24, -0.1, 12),
    );
    for (let i = 0; i < 10; i++) {
      const s = i * 0.628;
      const x = 0.5 + Math.sin(s) * 0.6;
      const z = -0.1 + Math.cos(s) * 0.6;
      bagian.push(tabung(0.04, 0.04, 0.16, '#fff8e2', x, t - 0.49, z, 5), bola(0.06, '#ffdf8a', x, t - 0.28, z), [new THREE.OctahedronGeometry(0.07).scale(1, 1.8, 1), '#cdeef5', x, t - 0.68, z]);
    }
  }

  function bangunRuang() {
    if (bangunan) {
      scene.remove(bangunan);
      bangunan.geometry.dispose();
    }
    const bagian = [kotak(lebar + 0.4, 0.3, dalam + 0.4, WARNA.kayuTua, 0, -0.32, 0)];
    const lantai = [['#c79a62', '#bf9159'], ['#cfa069', '#c69660'], ['#e6d8bd', '#dccbaa'], ['#e6d8bd', '#dccbaa'], ['#fbf7ee', '#dfe5e4']][tahap];
    const TINGGI_DINDING = tinggiDinding();
    for (let i = 0; i < lebar; i++) for (let j = 0; j < dalam; j++) bagian.push(kotak(1, 0.02, 1, lantai[(i + j) % 2], keX(i + 0.5), -0.02, keZ(j + 0.5)));
    const tembok = ['#c9a36c', '#c98f5c', '#fbeed3', '#f4e6cf', '#f3ead6'][tahap];
    // Hanya dua dinding di belakang, supaya isinya terlihat.
    bagian.push(
      kotak(lebar + 0.4, TINGGI_DINDING, 0.2, tembok, 0, 0, keZ(0) - 0.1), kotak(0.2, TINGGI_DINDING, dalam, tembok, keX(0) - 0.1, 0, 0),
      kotak(lebar + 0.4, 0.18, 0.06, WARNA.kayu, 0, 0, keZ(0) + 0.02), kotak(0.06, 0.18, dalam, WARNA.kayu, keX(0) + 0.02, 0, 0),
    );
    // Jendela di dinding belakang, dan di dinding kiri kalau rumahnya sudah besar.
    const jendela = (x, z, samping) => bagian.push(
      samping ? kotak(0.06, 1, 1.3, WARNA.kayu, x, 1.05, z) : kotak(1.3, 1, 0.06, WARNA.kayu, x, 1.05, z),
      samping ? kotak(0.08, 0.8, 1.1, '#ffe7ad', x, 1.15, z) : kotak(1.1, 0.8, 0.08, '#ffe7ad', x, 1.15, z),
    );
    if (tahap === 4) hiasIstana(bagian);
    else jendela(0, keZ(0) + 0.02, false);
    if (tahap === 2 || tahap === 3) jendela(keX(0) + 0.02, 0, true);
    bangunan = new THREE.Mesh(rakit(bagian), bahan);
    scene.add(bangunan);
  }

  function susun() {
    kotor = true;
    isi.clear();
    daftar.forEach((p, i) => {
      const t = tapakPerabot(p);
      const m = new THREE.Mesh(bentukDari(p.id), bahan);
      m.position.set(keX(t.x + t.l / 2), menata && i === dipilih ? 0.12 : 0, keZ(t.z + t.d / 2));
      m.rotation.y = (p.putar * Math.PI) / 2;
      m.userData.nomor = i;
      isi.add(m);
    });
    const p = daftar[dipilih];
    tapak.visible = menata && Boolean(p);
    if (p) {
      const t = tapakPerabot(p);
      tapak.scale.set(t.l, 1, t.d);
      tapak.position.set(keX(t.x + t.l / 2), 0.06, keZ(t.z + t.d / 2));
    }
  }

  function aturKamera() {
    kotor = true;
    const rasio = window.innerWidth / window.innerHeight;
    kamera.aspect = rasio;
    // Menunduk dari depan kanan, supaya dua dinding ada di belakang. Layar tegak melihat lebih dari atas.
    const arah = new THREE.Vector3(0.5, rasio < 0.8 ? 1.12 : 0.8, 0.86).normalize();
    const pusat = new THREE.Vector3(0, 0.6, 0);
    const sudut = [-1, 1].flatMap((x) => [-1, 1].flatMap((z) => [0, tinggiDinding()]
      .filter((y) => !y || x < 0 || z < 0).map((y) => new THREE.Vector3(x * (lebar / 2 + 0.3), y, z * (dalam / 2 + 0.3)))));
    kamera.clearViewOffset();
    // Mundur sampai semua sudut ruangan masuk layar.
    for (let jarak = 9; jarak < 90; jarak += 0.5) {
      kamera.position.copy(pusat).addScaledVector(arah, jarak);
      kamera.lookAt(pusat);
      kamera.updateProjectionMatrix();
      kamera.updateMatrixWorld();
      if (sudut.every((s) => { const p = s.clone().project(kamera); return Math.abs(p.x) < 0.95 && Math.abs(p.y) < 0.66; })) break;
    }
    // Bilahnya di bawah, jadi ruangan digeser sedikit ke atas.
    kamera.setViewOffset(window.innerWidth, window.innerHeight, 0, window.innerHeight * 0.07, window.innerWidth, window.innerHeight);
  }

  /* ---------- Berjalan di sela perabot ---------- */

  function terisi() {
    const penuh = new Set();
    for (const p of daftar) {
      if (perabot(p.id).alas) continue;
      const t = tapakPerabot(p);
      for (let i = 0; i < t.l; i++) for (let j = 0; j < t.d; j++) penuh.add(`${t.x + i},${t.z + j}`);
    }
    return penuh;
  }
  function jalanKe(x, z) {
    const penuh = terisi();
    const asal = new Map([[kini.join(), null]]);
    const antre = [kini];
    let akhir = kini;
    const jauh = ([a, b]) => Math.hypot(a - x, b - z);
    while (antre.length) {
      const n = antre.shift();
      if (jauh(n) < jauh(akhir)) akhir = n;
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const m = [n[0] + dx, n[1] + dz];
        const k = m.join();
        if (m[0] < 0 || m[1] < 0 || m[0] >= lebar || m[1] >= dalam || penuh.has(k) || asal.has(k)) continue;
        asal.set(k, n);
        antre.push(m);
      }
    }
    jalur = [];
    for (let n = akhir; n && n !== kini; n = asal.get(n.join())) jalur.unshift(n);
  }
  // Tokoh yang tertimpa perabot pindah ke petak kosong terdekat dari pintu.
  function carikanTempat() {
    const penuh = terisi();
    if (kini[0] < lebar && kini[1] < dalam && !penuh.has(kini.join())) return;
    jalur = [];
    for (let j = dalam - 1; j >= 0; j--) for (let i = lebar - 1; i >= 0; i--) if (!penuh.has(`${i},${j}`)) { kini = [i, j]; letakkanTokoh(); return; }
  }
  function letakkanTokoh() { badan.grup.position.set(keX(kini[0] + 0.5), 0, keZ(kini[1] + 0.5)); }

  /* ---------- Ketukan ---------- */

  const pelacak = new THREE.Raycaster();
  const lantaiDatar = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const kena = new THREE.Vector3();
  function ketuk(e) {
    if (!aktif) return;
    pelacak.setFromCamera(new THREE.Vector2(e.clientX / window.innerWidth * 2 - 1, 1 - e.clientY / window.innerHeight * 2), kamera);
    const lantai = pelacak.ray.intersectPlane(lantaiDatar, kena) ? [Math.floor(kena.x + lebar / 2), Math.floor(kena.z + dalam / 2)] : null;
    const didalam = lantai && lantai[0] >= 0 && lantai[1] >= 0 && lantai[0] < lebar && lantai[1] < dalam;
    if (!menata) {
      if (didalam) jalanKe(...lantai);
      return;
    }
    // Yang sudah dipilih dipindah ke petak yang diketuk, kecuali yang diketuk perabot lain.
    const benda = pelacak.intersectObjects(isi.children, false)[0]?.object.userData.nomor;
    if (benda !== undefined && benda !== dipilih && !baru) {
      pilih(benda);
      return;
    }
    if (!didalam) {
      pilih(-1);
      return;
    }
    if (baru) taruh(baru, lantai);
    else if (dipilih >= 0) pindah(lantai);
  }
  // Jari yang bergeser jauh bukan ketukan.
  let tekan = null;
  kanvas.addEventListener('pointerdown', (e) => { tekan = aktif ? [e.clientX, e.clientY] : null; });
  kanvas.addEventListener('pointerup', (e) => {
    if (tekan && Math.hypot(e.clientX - tekan[0], e.clientY - tekan[1]) < 14) ketuk(e);
    tekan = null;
  });

  function pilih(i) {
    dipilih = i;
    baru = null;
    susun();
    saatPilih(daftar[i]?.id ?? null);
  }
  const lain = (i) => daftar.filter((_, j) => j !== i);
  // Titik yang diketuk dianggap tengah perabot, lalu digeser supaya tidak keluar ruangan.
  function rapikanLetak(p, [x, z]) {
    const t = tapakPerabot({ ...p, x, z });
    return {
      ...p,
      x: Math.max(0, Math.min(lebar - t.l, x - Math.floor((t.l - 1) / 2))),
      z: Math.max(0, Math.min(dalam - t.d, z - Math.floor((t.d - 1) / 2))),
    };
  }
  // Letak kosong yang paling dekat dengan petak yang diminta.
  function letakTerdekat(p, titik, lainnya) {
    const mau = rapikanLetak(p, titik);
    let hasil = null;
    let terdekat = Infinity;
    for (let x = 0; x < lebar; x++) {
      for (let z = 0; z < dalam; z++) {
        const c = { ...p, x, z };
        const d = Math.hypot(x - mau.x, z - mau.z);
        if (d < terdekat && muat(c, lainnya, tahap)) {
          terdekat = d;
          hasil = c;
        }
      }
    }
    return hasil;
  }
  function selesaiUbah() {
    carikanTempat();
    susun();
    saatUbah(daftar);
  }
  function taruh(id, titik) {
    const p = letakTerdekat({ id, putar: 0 }, titik, daftar);
    if (!p) return false;
    daftar = [...daftar, p];
    dipilih = daftar.length - 1;
    baru = null;
    selesaiUbah();
    saatPilih(id);
    return true;
  }
  function pindah(titik) {
    const p = letakTerdekat(daftar[dipilih], titik, lain(dipilih));
    if (!p) return;
    daftar = daftar.map((q, i) => (i === dipilih ? p : q));
    selesaiUbah();
  }

  return {
    get aktif() { return aktif; },
    get daftar() { return daftar; },
    get kosong() { return daftar.length === 0; },
    masuk({ tahap: t, tata, rupa }) {
      aktif = true;
      tahap = RUANG[t] ? t : 0;
      [lebar, dalam] = RUANG[tahap];
      daftar = tata.filter((p, i) => muat(p, tata.slice(0, i), tahap));
      menata = false;
      dipilih = -1;
      baru = null;
      badan.aturRupa(rupa);
      kini = [Math.floor(lebar / 2), dalam - 1];
      jalur = [];
      badan.hadapKe(0.6);
      bangunRuang();
      carikanTempat();
      letakkanTokoh();
      susun();
      aturKamera();
    },
    keluar() { aktif = false; },
    aturMenata(nilai) {
      menata = nilai;
      pilih(-1);
    },
    // Memasang perabot dari gudang di tengah ruangan. false kalau sudah penuh.
    pasang: (id) => taruh(id, [Math.floor(lebar / 2), Math.floor(dalam / 2)]),
    putar() {
      const p = daftar[dipilih];
      if (!p) return false;
      for (let i = 1; i < 4; i++) {
        const c = letakTerdekat({ ...p, putar: (p.putar + i) % 4 }, [p.x, p.z], lain(dipilih));
        if (!c) continue;
        daftar = daftar.map((q, j) => (j === dipilih ? c : q));
        selesaiUbah();
        return true;
      }
      return false;
    },
    ambil() {
      if (dipilih < 0) return;
      daftar = lain(dipilih);
      dipilih = -1;
      selesaiUbah();
      saatPilih(null);
    },
    ukuran: aturKamera,
    bingkai(dt, renderer) {
      if (jalur.length) {
        const p = badan.grup.position;
        const dx = keX(jalur[0][0] + 0.5) - p.x;
        const dz = keZ(jalur[0][1] + 0.5) - p.z;
        const d = Math.hypot(dx, dz);
        const langkah = 3.4 * dt;
        if (d > 0.01) badan.hadapKe(Math.atan2(dx, dz));
        if (d <= langkah) {
          p.x += dx;
          p.z += dz;
          kini = jalur.shift();
        } else {
          p.x += (dx / d) * langkah;
          p.z += (dz / d) * langkah;
        }
      }
      if (badan.gerakkan(dt, jalur.length > 0)) kotor = true;
      if (!kotor) return;
      kotor = false;
      renderer.render(scene, kamera);
    },
  };
}
