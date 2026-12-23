// rupa.js: badan tokoh menurut pilihan orangnya. Tutup kepala, warna, dan aksesori disatukan menjadi satu bentuk
// supaya HP cukup menggambarnya sekali. Tokoh sengaja dibuat tanpa wajah.

import * as THREE from 'three';
import { JENIS_TOKOH, WARNA_BAJU, WARNA_KULIT, rapikanRupa } from './pilihan.js';

// Tiap bagian: [bentuk, warna]. Hasilnya satu bentuk dengan warna di tiap titik.
export function satukanWarna(bagian) {
  const posisi = [];
  const warna = [];
  const c = new THREE.Color();
  for (const [bentuk, w] of bagian) {
    const g = bentuk.index ? bentuk.toNonIndexed() : bentuk;
    c.set(w);
    for (const n of g.attributes.position.array) posisi.push(n);
    for (let i = 0; i < g.attributes.position.count; i++) warna.push(c.r, c.g, c.b);
    g.dispose();
    bentuk.dispose();
  }
  const hasil = new THREE.BufferGeometry();
  hasil.setAttribute('position', new THREE.Float32BufferAttribute(posisi, 3));
  hasil.setAttribute('color', new THREE.Float32BufferAttribute(warna, 3));
  hasil.computeVertexNormals();
  return hasil;
}

const tabung = (atas, bawah, tinggi, y, sisi = 9) => new THREE.CylinderGeometry(atas, bawah, tinggi, sisi).translate(0, y + tinggi / 2, 0);
const kotak = (l, t, d, x, y, z) => new THREE.BoxGeometry(l, t, d).translate(x, y, z);
const bola = (r, x, y, z, detail = 1) => new THREE.IcosahedronGeometry(r, detail).translate(x, y, z);
const campur = (a, b, n) => `#${new THREE.Color(a).lerp(new THREE.Color(b), n).getHexString()}`;
const GELAP = '#2c3a42';
const RAMBUT = '#2b221d';

const KEPALA = {
  peci: () => [[tabung(0.23, 0.25, 0.19, 1.43, 12), GELAP]],
  sorban: () => [
    [tabung(0.29, 0.27, 0.13, 1.4, 10), '#fbf6ea'], [tabung(0.25, 0.3, 0.1, 1.53, 10), '#ece3cf'], [bola(0.19, 0, 1.58, 0), '#fbf6ea'],
    [kotak(0.15, 0.42, 0.05, 0.08, 1.22, -0.27), '#ece3cf'],
  ],
  blangkon: () => [
    [tabung(0.2, 0.28, 0.17, 1.41, 10), '#6b4226'], [tabung(0.285, 0.285, 0.05, 1.41, 10), '#c99a4e'], [bola(0.085, 0, 1.42, -0.28), '#6b4226'],
  ],
  caping: () => [[tabung(0.02, 0.52, 0.27, 1.42, 12), '#d9b36c'], [tabung(0.525, 0.525, 0.03, 1.405, 12), '#b88d47']],
  topi: (baju) => [
    [tabung(0.21, 0.275, 0.17, 1.42, 10), campur(baju, '#1c2830', 0.35)], [kotak(0.36, 0.035, 0.26, 0, 1.44, 0.32), campur(baju, '#1c2830', 0.55)],
  ],
  santai: () => [[bola(0.275, 0, 1.4, -0.045), RAMBUT], [kotak(0.36, 0.09, 0.1, 0.03, 1.53, 0.17), RAMBUT]],
};

const KERUDUNG = {
  kerudung: (kain) => [[tabung(0.16, 0.37, 0.4, 0.84), kain]],
  khimar: (kain) => [[tabung(0.17, 0.46, 0.68, 0.58, 10), kain]],
  pasmina: (kain, tua) => [
    [tabung(0.16, 0.34, 0.3, 0.92), kain], [kotak(0.2, 0.56, 0.07, 0.13, 0.86, 0.29), tua], [new THREE.TorusGeometry(0.2, 0.075, 5, 10).rotateX(1.35).translate(0, 1.12, 0.02), tua],
  ],
};

function aksesori(id, putri, baju) {
  if (id === 'ransel') {
    const warna = baju === 1 ? '#44719b' : '#c1553c';
    const z = putri ? -0.4 : -0.36;
    return [
      [kotak(0.4, 0.46, 0.22, 0, 0.84, z), warna], [kotak(0.3, 0.18, 0.06, 0, 0.74, z - 0.13), '#e8b23f'],
      ...[-0.15, 0.15].map((x) => [kotak(0.06, 0.4, 0.05, x, 0.88, 0.27), '#3b2f28']),
    ];
  }
  if (id === 'sarung') {
    const [atas, bawah] = putri ? [0.36, 0.45] : [0.325, 0.35];
    return [[tabung(atas, bawah, 0.42, 0.13), '#6a4c86'], [tabung(bawah + 0.005, bawah + 0.012, 0.06, 0.2), '#e8b23f'], [tabung(atas + 0.012, atas + 0.018, 0.06, 0.42), '#e8b23f']];
  }
  if (id === 'syal') {
    const r = putri ? 0.27 : 0.21;
    return [[new THREE.TorusGeometry(r, 0.075, 5, 12).rotateX(Math.PI / 2).translate(0, 1.09, 0), '#d1604a'], [kotak(0.13, 0.38, 0.06, 0.1, 0.92, r + 0.06), '#d1604a'], [kotak(0.13, 0.06, 0.065, 0.1, 0.78, r + 0.06), '#fff3da']];
  }
  return [];
}

function susun({ jenis, baju, kulit, aksesori: tambahan }) {
  const putri = Boolean(JENIS_TOKOH.find((j) => j.id === jenis).putri);
  const warna = WARNA_BAJU[baju].kode;
  const kulitnya = WARNA_KULIT[kulit].kode;
  if (putri) {
    const kain = campur(warna, '#ffffff', 0.55); // kerudung memakai warna baju yang lebih muda
    return [
      [tabung(0.22, 0.42, 0.98, 0.12), warna], ...KERUDUNG[jenis](kain, campur(warna, '#ffffff', 0.3)),
      [bola(0.31, 0, 1.34, -0.04), kain], [new THREE.IcosahedronGeometry(0.22, 1).scale(1, 1.08, 0.8).translate(0, 1.32, 0.13), kulitnya],
      ...aksesori(tambahan, true, baju),
    ];
  }
  return [
    [tabung(0.22, 0.31, 0.72, 0.38), warna], [new THREE.BoxGeometry(0.07, 0.4, 0.03).rotateX(-0.12).translate(0, 0.88, 0.245), campur(warna, '#ffffff', 0.45)],
    [bola(0.26, 0, 1.33, 0), kulitnya], ...KEPALA[jenis](warna), ...aksesori(tambahan, false, baju),
  ];
}

// Orang dengan rupa yang sama memakai bentuk yang sama.
const simpanan = new Map();
export function bentukBadan(rupa) {
  const r = rapikanRupa(rupa);
  const kunci = `${r.jenis} ${r.baju} ${r.kulit} ${r.aksesori}`;
  if (!simpanan.has(kunci)) {
    const lengan = satukanWarna([[new THREE.BoxGeometry(0.13, 0.46, 0.15).translate(0, -0.2, 0), WARNA_BAJU[r.baju].kode], [bola(0.085, 0, -0.46, 0, 0), WARNA_KULIT[r.kulit].kode]]);
    simpanan.set(kunci, { badan: satukanWarna(susun(r)), lengan });
  }
  return simpanan.get(kunci);
}
