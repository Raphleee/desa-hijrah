// rimba.js: Hutan Rimba di barat desa. Air terjun, telaga, lintasan kuda, lapangan panah, kebun buah, dan perkemahan.

import * as THREE from 'three';
import { JALUR_KUDA, RIMBA, SETENGAH_JEMBATAN, TELAGA } from './pilihan.js';

const di = (x, z) => ({ x: RIMBA.x + x, z: RIMBA.z + z });

// "jari" untuk ketukan dan halangan pohon, "tinggi" untuk papan nama.
export const TEMPAT_RIMBA = {
  telaga: { ...di(3.4, -5.2), jari: 1.6, tinggi: 3 },
  pacuan: { ...di(7.8, -3), jari: 1.6, tinggi: 3 },
  panahan: { ...di(15.6, -5), jari: 1.8, tinggi: 3.4 },
  kebunbuah: { ...JALUR_KUDA, jari: 2.2, tinggi: 3.6 },
  kemah: { ...di(-17.2, -2.2), jari: 2, tinggi: 3 },
};
export const PINTU_RIMBA = {
  telaga: di(2.6, -3.2),
  pacuan: di(9.2, 1.4),
  panahan: di(12.6, -4),
  kebunbuah: { x: JALUR_KUDA.x, z: JALUR_KUDA.z + 2.6 },
  kemah: di(-15, -2.2),
};
export const LAMPU_RIMBA = [di(18.4, 3), di(13.9, -2.6), di(6, -2.5), di(0.8, -2.3), di(-13.200, 3)];
export const PEMANAH = di(12, -5.6);
export const SASARAN_PANAH = { ...di(12, -17), y: 1.7, jari: 1.15 };
const TEBING = di(-4, -17.4);
const TENDA = di(-14.6, -7);
const KURSI = [di(-19.6, 0.4), di(-19.6, 2)]; // menghadap laut

// Garis tengah lintasan, dipakai untuk menggambar, memasang gerbang, dan memeriksa apakah kudanya keluar jalur.
export const titikJalur = (t) => ({ x: JALUR_KUDA.x + Math.sin(t) * JALUR_KUDA.rx, z: JALUR_KUDA.z - Math.cos(t) * JALUR_KUDA.rz });
const GARIS = Array.from({ length: 96 }, (_, i) => titikJalur((i / 96) * Math.PI * 2));
export const jarakJalur = (x, z) => Math.min(...GARIS.map((g) => Math.hypot(g.x - x, g.z - z)));
export const LEBAR_JALUR = 3.4;

const JALAN_RIMBA = [
  [{ x: -29, z: RIMBA.z }, di(12, 0), 4.6],
  [di(12, 0), di(-15.4, -2), 3.4],
  [di(12, 0), di(12.4, -5), 3.4],
];

function jarakGaris(x, z, a, b) {
  const dx = b.x - a.x;
  const dz = b.z - a.z;
  const t = Math.min(1, Math.max(0, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(x - a.x - dx * t, z - a.z - dz * t);
}

// Pohon buah di dalam lintasan, tiga baris rapi.
const BUAH = [-7.6, -4.2, 4.2, 7.6].flatMap((x) => [-3, 0.4, 3.6].filter((z) => Math.abs(x) < 7 || Math.abs(z) < 3).map((z) => ({ x: JALUR_KUDA.x + x, z: JALUR_KUDA.z + z, skala: 1 })));

// Pohon hutan. Tidak menimpa jalan, air, lapangan panah, atau lintasan.
export function pohonRimba(acak) {
  const hasil = [];
  for (let i = 0; i < 2600 && hasil.length < 60; i++) {
    const s = acak() * Math.PI * 2;
    const r = Math.sqrt(acak()) * (RIMBA.jari - 1.4);
    const x = RIMBA.x + Math.sin(s) * r;
    const z = RIMBA.z + Math.cos(s) * r;
    const dx = x - RIMBA.x;
    const dz = z - RIMBA.z;
    if (Math.hypot(x - TELAGA.x, z - TELAGA.z) < TELAGA.jari + 1.7 || Math.hypot(x - TEBING.x, (z - TEBING.z) * 1.5) < 8.4) continue;
    if (jarakJalur(x, z) < LEBAR_JALUR / 2 + 1.3 || Math.hypot((x - JALUR_KUDA.x) / JALUR_KUDA.rx, (z - JALUR_KUDA.z) / JALUR_KUDA.rz) < 1) continue;
    if (dx > 8.8 && dx < 15.6 && dz < 0) continue;
    if (dx < -7 && dz > -11 && dz < 7) continue; // perkemahan memandang laut, jadi pantainya dibiarkan lapang
    if (Math.hypot(dx - 15.6, dz + 1.5) < 5.4) continue; // supaya gubuk panahan terlihat
    if (JALAN_RIMBA.some(([a, b, lebar]) => jarakGaris(x, z, a, b) < lebar / 2 + 1)) continue;
    if ([...Object.values(TEMPAT_RIMBA), ...Object.values(PINTU_RIMBA)].some((t) => Math.hypot(x - t.x, z - t.z) < 2.6)) continue;
    if (hasil.some((h) => Math.hypot(x - h.x, z - h.z) < 2.9)) continue;
    hasil.push({ x, z, putar: acak() * Math.PI, skala: 0.85 + acak() * 0.75 });
  }
  return hasil;
}

const bundar = (k, jari, dx = 0, dz = 0) => ({ x: k.x + dx, z: k.z + dz, jari });
export const RINTANGAN_RIMBA = [
  ...[-6, -3, 0, 3, 6].map((x) => bundar(TEBING, 2.3, x, Math.abs(x) > 4 ? 0.7 : 0)),
  bundar(TEMPAT_RIMBA.telaga, 0.6), bundar(TEMPAT_RIMBA.pacuan, 0.6), bundar(TEMPAT_RIMBA.panahan, 1),
  bundar(SASARAN_PANAH, 1), bundar(TENDA, 1.6), bundar(TEMPAT_RIMBA.kemah, 0.6), ...KURSI.map((k) => bundar(k, 0.5)),
  ...BUAH.map((b) => bundar(b, 0.4)),
];
export const TINGGI_RIMBA = [...RINTANGAN_RIMBA.slice(0, 5).map((r) => ({ ...r, jari: 2.6 })), ...BUAH.map((b) => ({ ...b, jari: 1.1 }))];

export function buatRimba({ Perakit, kotak, tabung, cakram, atap, bahanWarna, WARNA }, kaca) {
  const grup = new THREE.Group();
  const p = new Perakit().di(0, 0);
  p.tambah(new THREE.CylinderGeometry(RIMBA.jari, RIMBA.jari - 0.7, 1.6, 34), '#6b9c50', RIMBA.x, -0.8, RIMBA.z);
  for (const [x, z, j] of [[16, 4, 3], [-13, 15, 3.4], [6, -15, 2.8], [-14, -12, 3]]) p.tambah(cakram(j, 9), '#7cad5b', RIMBA.x + x, 0.02, RIMBA.z + z);
  const jalan = ([a, b, lebar], w = WARNA.jalan) => {
    const dx = b.x - a.x;
    const dz = b.z - a.z;
    p.tambah(new THREE.PlaneGeometry(lebar, Math.hypot(dx, dz)).rotateX(-Math.PI / 2), w, a.x + dx / 2, 0.045, a.z + dz / 2, { ry: Math.atan2(dx, dz) });
  };
  p.tambah(cakram(6.2, 18), '#ecd6a4', RIMBA.x - 15.6, 0.03, RIMBA.z - 1.8); // pasir perkemahan
  for (const j of JALAN_RIMBA) jalan(j);

  // Jembatan kayu dari desa, dengan gapura bambu di ujungnya.
  const lebar = SETENGAH_JEMBATAN * 2;
  for (let i = 0; i < 17; i++) p.tambah(kotak(0.54, 0.16, lebar), i % 2 ? WARNA.kayu : '#b97a4c', -33 - i * 0.6, -0.07, RIMBA.z);
  for (const sisi of [-1, 1]) {
    p.tambah(kotak(9.8, 0.12, 0.14), WARNA.kayuTua, -37.8, 0.85, RIMBA.z + sisi * (SETENGAH_JEMBATAN - 0.05));
    for (let i = 0; i < 7; i++) p.tambah(kotak(0.18, 1, 0.18), WARNA.kayuTua, -33 - i * 1.6, 0, RIMBA.z + sisi * (SETENGAH_JEMBATAN - 0.05));
    p.tambah(tabung(0.14, 0.18, 4, 7), '#8fae57', -32.4, 0, RIMBA.z + sisi * 3.2);
  }
  p.tambah(kotak(0.3, 0.3, 7.4), '#7c9a49', -32.4, 3.7, RIMBA.z);
  p.tambah(kotak(0.14, 0.8, 3.4), WARNA.kayu, -32.3, 2.9, RIMBA.z);
  for (const z of [-0.8, 0, 0.8]) p.tambah(new THREE.ConeGeometry(0.24, 0.5, 5), '#dff0c0', -32.2, 3.3, RIMBA.z + z);

  // Tebing batu bertingkat dan telaganya.
  p.di(TEBING.x, TEBING.z);
  for (const [x, y, z, l, t, d, w, r] of [
    [-5.6, 0, 0.5, 4.4, 4, 3.6, '#8b8f8a', 0.2], [5.6, 0, 0.5, 4.4, 4.4, 3.6, '#848a86', -0.25], [-2.9, 0, -0.6, 4, 6.4, 3.4, '#979b94', 0.1],
    [2.9, 0, -0.6, 4, 6.8, 3.4, '#8f948f', -0.12], [0, 0, -1, 4.6, 6.1, 3, '#7c827f', 0], [-7.4, 0, 1.6, 2.4, 2, 2.4, '#9ca098', 0.5], [7.5, 0, 1.7, 2.4, 2.3, 2.4, '#959a92', -0.4],
  ]) {
    p.tambah(kotak(l, t, d), w, x, y, z, { ry: r });
    p.tambah(kotak(l * 0.96, 0.3, d * 0.96), '#6fa453', x, y + t, z, { ry: r });
  }
  p.tambah(kotak(2.2, 0.16, 2.2), '#79c3d2', 0, 6.42, -0.5);
  p.di(0, 0);
  p.tambah(cakram(TELAGA.jari + 0.8, 26), '#d9c793', TELAGA.x, 0.05, TELAGA.z);
  p.tambah(cakram(TELAGA.jari, 26), '#5db4c0', TELAGA.x, 0.09, TELAGA.z);
  p.tambah(cakram(TELAGA.jari * 0.72, 20), '#4aa0b4', TELAGA.x, 0.11, TELAGA.z - 0.2);
  p.tambah(cakram(2.1, 14), '#c9eef2', TELAGA.x, 0.13, TELAGA.z - 4.1);
  for (let i = 0; i < 13; i++) {
    const s = 0.75 + i * 0.41;
    p.tambah(new THREE.DodecahedronGeometry(0.34 + (i % 3) * 0.12), i % 2 ? '#a6aaa1' : '#8f948d', TELAGA.x + Math.sin(s) * (TELAGA.jari + 0.35), 0.1, TELAGA.z + Math.cos(s) * (TELAGA.jari + 0.35), { ry: i });
  }
  for (const [x, z] of [[-3.8, 1.4], [3.4, 2.4], [-2.6, 3]]) p.tambah(cakram(0.42, 7), '#4c8f57', TELAGA.x + x, 0.14, TELAGA.z + z);

  const papan = (k, putar, w) => {
    p.di(k.x, k.z, putar);
    for (const x of [-0.7, 0.7]) p.tambah(kotak(0.13, 1.7, 0.13), WARNA.kayuTua, x, 0, 0);
    p.tambah(kotak(1.8, 0.85, 0.12), WARNA.krem, 0, 0.75, 0);
    p.tambah(atap(2.2, 0.4, 0.7), w, 0, 1.7, 0);
    p.tambah(kotak(1.3, 0.14, 0.05), w, 0, 1.25, 0.07);
    p.tambah(kotak(0.9, 0.12, 0.05), WARNA.emas, 0, 0.98, 0.07);
  };
  papan(TEMPAT_RIMBA.telaga, 0.2, '#4aa0b4');
  papan(TEMPAT_RIMBA.pacuan, 0.15, WARNA.bata);

  // Lintasan kuda: jalur tanah, pagar pendek di sisi luar, dan garis mulai.
  p.di(0, 0);
  const pita = (r1, r2, y, w) => {
    const titik = [];
    for (let i = 0; i < 72; i++) {
      const [a, b] = [i, i + 1].map((n) => (n / 72) * Math.PI * 2);
      const t = (s, r) => [JALUR_KUDA.x + Math.sin(s) * (JALUR_KUDA.rx + r), y, JALUR_KUDA.z - Math.cos(s) * (JALUR_KUDA.rz + r)];
      titik.push(...t(a, r1), ...t(b, r2), ...t(a, r2), ...t(a, r1), ...t(b, r1), ...t(b, r2));
    }
    // Digambar dari dua arah supaya sisi atasnya pasti terlihat.
    const balik = [];
    for (let i = 0; i < titik.length; i += 9) balik.push(...titik.slice(i, i + 3), ...titik.slice(i + 6, i + 9), ...titik.slice(i + 3, i + 6));
    p.tambah(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(titik, 3)), w);
    p.tambah(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(balik, 3)), w);
  };
  pita(-LEBAR_JALUR / 2 - 0.25, LEBAR_JALUR / 2 + 0.25, 0.06, '#efe0b8');
  pita(-LEBAR_JALUR / 2, LEBAR_JALUR / 2, 0.075, '#c08d5c');
  for (let i = 0; i < 40; i++) {
    const t = (i / 40) * Math.PI * 2;
    if (Math.abs(Math.sin(t / 2)) < 0.24) continue; // pintu masuk di dekat garis mulai
    p.tambah(kotak(0.12, 0.6, 0.12), '#fff3da', JALUR_KUDA.x + Math.sin(t) * (JALUR_KUDA.rx + 2.2), 0, JALUR_KUDA.z - Math.cos(t) * (JALUR_KUDA.rz + 2.2));
  }
  for (let i = 0; i < 6; i++) for (const j of [0, 1]) p.tambah(kotak(0.3, 0.02, 0.56), (i + j) % 2 ? '#ffffff' : '#2c3a42', JALUR_KUDA.x + (j - 0.5) * 0.3, 0.08, JALUR_KUDA.z - JALUR_KUDA.rz - 1.4 + i * 0.56);

  // Lapangan panah: garis tembak, gubuk alat, dan sasaran jerami.
  p.di(0, 0);
  p.tambah(kotak(4.6, 0.03, 13), '#8abb63', PEMANAH.x, 0.03, PEMANAH.z - 5.6);
  p.tambah(kotak(3.4, 0.03, 0.14), '#ffffff', PEMANAH.x, 0.07, PEMANAH.z - 0.6);
  p.di(TEMPAT_RIMBA.panahan.x, TEMPAT_RIMBA.panahan.z, -0.5);
  for (const x of [-0.9, 0.9]) for (const z of [-0.6, 0.6]) p.tambah(kotak(0.12, 1.9, 0.12), WARNA.kayuTua, x, 0, z);
  p.tambah(atap(2.5, 0.8, 1.9), '#c98a3c', 0, 1.9, 0);
  p.tambah(kotak(1.9, 0.7, 0.5), WARNA.kayu, 0, 0, 0.3);
  for (const x of [-0.5, 0, 0.5]) p.tambah(new THREE.TorusGeometry(0.42, 0.03, 4, 10, Math.PI * 0.9).rotateZ(-1.4), '#7a4b2c', x, 1.2, -0.5);
  p.di(SASARAN_PANAH.x, SASARAN_PANAH.z);
  for (const x of [-0.7, 0.7]) p.tambah(kotak(0.14, 2.9, 0.14), WARNA.kayuTua, x, 0, -0.35, { rx: -0.12 });
  const r = SASARAN_PANAH.jari;
  const lingkar = (jari, z, w) => p.tambah(new THREE.CylinderGeometry(jari, jari, 0.06, 22).rotateX(Math.PI / 2), w, 0, SASARAN_PANAH.y, z);
  p.tambah(new THREE.CylinderGeometry(r + 0.14, r + 0.14, 0.32, 22).rotateX(Math.PI / 2), '#d9b36c', 0, SASARAN_PANAH.y, -0.2);
  ['#f7f3e8', '#2c3a42', '#3f86b8', '#d1402f', '#f4c542'].forEach((w, i) => lingkar(r * (1 - i * 0.2), i * 0.012, w));

  // Kebun buah.
  p.di(0, 0);
  const warnaBuah = ['#d1402f', '#f0a83c', '#e8703f', '#b7c94a'];
  BUAH.forEach((b, n) => {
    p.tambah(tabung(0.14, 0.2, 1.2, 6), WARNA.kayuTua, b.x, 0, b.z);
    p.tambah(new THREE.IcosahedronGeometry(1.05, 1).scale(1, 0.88, 1), '#5f9e4e', b.x, 1.95, b.z);
    for (let i = 0; i < 7; i++) p.tambah(new THREE.IcosahedronGeometry(0.13, 0), warnaBuah[n % 4], b.x + Math.sin(i * 0.9 + n) * 0.98, 1.6 + (i % 3) * 0.3, b.z + Math.cos(i * 0.9 + n) * 0.98);
  });
  for (const x of [-1.5, 1.5]) {
    p.tambah(kotak(0.8, 0.4, 0.6), WARNA.kayu, JALUR_KUDA.x + x, 0, JALUR_KUDA.z - 0.6);
    for (let i = 0; i < 5; i++) p.tambah(new THREE.IcosahedronGeometry(0.14, 0), warnaBuah[(i + (x > 0 ? 1 : 0)) % 4], JALUR_KUDA.x + x - 0.24 + (i % 3) * 0.24, 0.46, JALUR_KUDA.z - 0.72 + Math.floor(i / 3) * 0.26);
  }

  // Perkemahan: tenda, api unggun, dan batang kayu untuk duduk.
  const k = TEMPAT_RIMBA.kemah;
  p.di(TENDA.x, TENDA.z, 0.7);
  p.tambah(new THREE.CylinderGeometry(1.5, 1.5, 2.8, 3).rotateX(Math.PI / 2).rotateZ(Math.PI).scale(1, 0.95, 1), '#d9793f', 0, 0.72, 0);
  p.tambah(new THREE.CylinderGeometry(0.9, 0.9, 0.05, 3).rotateX(Math.PI / 2).rotateZ(Math.PI), '#4a3527', 0, 0.44, 1.41);
  p.di(k.x, k.z);
  kaca.di(k.x, k.z);
  for (let i = 0; i < 7; i++) p.tambah(new THREE.DodecahedronGeometry(0.15), '#8f948d', Math.sin(i * 0.9) * 0.5, 0.08, Math.cos(i * 0.9) * 0.5);
  for (const s of [0.3, 1.4, 2.5]) p.tambah(tabung(0.06, 0.06, 0.8, 5), WARNA.kayuTua, 0, 0.12, 0, { rz: 1.3, ry: s });
  kaca.tambah(new THREE.ConeGeometry(0.26, 0.8, 5), '#ff9d3c', 0, 0.5, 0);
  kaca.tambah(new THREE.ConeGeometry(0.15, 0.5, 5), '#ffe08a', 0.05, 0.42, 0.12);
  for (const z of [-1.6, 1.6]) p.tambah(new THREE.CylinderGeometry(0.2, 0.2, 1.7, 7).rotateZ(Math.PI / 2), WARNA.kayu, 0.2, 0.2, z);
  for (const s of KURSI) {
    p.di(s.x, s.z, -Math.PI / 2);
    p.tambah(kotak(0.8, 0.1, 0.8), '#f3e3c0', 0, 0.36, 0);
    p.tambah(kotak(0.8, 0.8, 0.1), '#2f8580', 0, 0.42, -0.42, { rx: -0.25 });
    for (const x of [-0.36, 0.36]) p.tambah(kotak(0.09, 0.4, 0.8), WARNA.kayuTua, x, 0, 0);
  }
  grup.add(new THREE.Mesh(p.bentuk(), bahanWarna));

  // Air terjun: tirai air yang diam dan garis-garis putih yang jatuh.
  const tirai = new THREE.Mesh(new THREE.BoxGeometry(2.1, 6.3, 0.18), new THREE.MeshBasicMaterial({ color: '#8fd3e2', transparent: true, opacity: 0.82 }));
  tirai.position.set(TEBING.x, 3.3, TEBING.z + 2.55);
  const JUMLAH = 22;
  const garis = new THREE.InstancedMesh(new THREE.BoxGeometry(0.13, 1.1, 0.06), new THREE.MeshBasicMaterial({ color: '#f3fcff' }), JUMLAH);
  const buih = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.34, 0), new THREE.MeshBasicMaterial({ color: '#eafaff', transparent: true, opacity: 0.85 }), 9);
  grup.add(tirai, garis, buih);
  const m = new THREE.Matrix4();
  const letak = new THREE.Vector3();
  const besar = new THREE.Vector3();
  const lurus = new THREE.Quaternion();
  function alirkan(d) {
    for (let i = 0; i < JUMLAH; i++) {
      const y = 6.2 - ((d * (3.4 + (i % 4) * 0.5) + i * 1.37) % 6);
      garis.setMatrixAt(i, m.makeTranslation(TEBING.x - 0.95 + ((i * 0.61) % 1.9), y, TEBING.z + 2.68));
    }
    for (let i = 0; i < 9; i++) {
      const u = (d * 0.9 + i * 0.37) % 1;
      letak.set(TEBING.x + Math.sin(i * 2.4) * (0.4 + u * 1.2), 0.1 + Math.sin(u * Math.PI) * 0.5, TEBING.z + 3.1 + Math.cos(i * 2.4) * 0.4 + u * 0.7);
      buih.setMatrixAt(i, m.compose(letak, lurus, besar.setScalar(0.5 + Math.sin(u * Math.PI) * 0.7)));
    }
    garis.instanceMatrix.needsUpdate = true;
    buih.instanceMatrix.needsUpdate = true;
  }
  garis.frustumCulled = false;
  buih.frustumCulled = false;
  alirkan(0);

  // Bunga langka yang dicari tiap hari.
  const rakit = new Perakit();
  rakit.tambah(tabung(0.03, 0.04, 0.5, 5), '#3f7d4c');
  for (let i = 0; i < 6; i++) rakit.tambah(new THREE.OctahedronGeometry(0.17).scale(0.7, 0.35, 1.3), '#c86bd6', Math.sin(i * 1.047) * 0.2, 0.58, Math.cos(i * 1.047) * 0.2, { ry: i * 1.047 });
  rakit.tambah(new THREE.IcosahedronGeometry(0.12, 1), '#ffe58a', 0, 0.64, 0);
  const bentukBunga = rakit.bentuk();
  const bahanBunga = new THREE.MeshBasicMaterial({ vertexColors: true });
  let bunga = [];
  function aturBunga(daftar) {
    for (const b of bunga) grup.remove(b);
    bunga = daftar.map((d) => {
      const b = new THREE.Mesh(bentukBunga, bahanBunga);
      b.position.set(d.x, d.y, d.z);
      grup.add(b);
      return b;
    });
  }

  return {
    grup,
    aturBunga,
    suasana(d) {
      alirkan(d);
      bunga.forEach((b, i) => {
        b.rotation.y = d * 0.9 + i;
        b.scale.setScalar(1.15 + Math.sin(d * 2.2 + i) * 0.12);
      });
    },
  };
}
