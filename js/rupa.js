// rupa.js: badan tokoh menurut pilihan orangnya. Tutup kepala, warna, dan aksesori disatukan menjadi satu bentuk
// supaya HP cukup menggambarnya sekali. Tokoh sengaja dibuat tanpa wajah.

import * as THREE from 'three';
import { JENIS_TOKOH, WARNA_BAJU, WARNA_BAWAHAN, WARNA_KULIT, WARNA_TUTUP, rapikanRupa } from './pilihan.js';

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
  // "w" adalah warna tutup kepala pilihan orangnya, atau null kalau memakai bawaan modelnya.
  peci: (baju, w) => [[tabung(0.23, 0.25, 0.19, 1.43, 12), w ?? GELAP]],
  sorban: (baju, w = null, tua = w ? campur(w, '#1c2830', 0.14) : '#ece3cf') => [
    [tabung(0.29, 0.27, 0.13, 1.4, 10), w ?? '#fbf6ea'], [tabung(0.25, 0.3, 0.1, 1.53, 10), tua], [bola(0.19, 0, 1.58, 0), w ?? '#fbf6ea'],
    [kotak(0.15, 0.42, 0.05, 0.08, 1.22, -0.27), tua],
  ],
  blangkon: (baju, w) => [
    [tabung(0.2, 0.28, 0.17, 1.41, 10), w ?? '#6b4226'], [tabung(0.285, 0.285, 0.05, 1.41, 10), '#c99a4e'], [bola(0.085, 0, 1.42, -0.28), w ?? '#6b4226'],
  ],
  caping: (baju, w) => [[tabung(0.02, 0.52, 0.27, 1.42, 12), w ?? '#d9b36c'], [tabung(0.525, 0.525, 0.03, 1.405, 12), w ? campur(w, '#1c2830', 0.25) : '#b88d47']],
  topi: (baju, w) => [
    [tabung(0.21, 0.275, 0.17, 1.42, 10), w ?? campur(baju, '#1c2830', 0.35)], [kotak(0.36, 0.035, 0.26, 0, 1.44, 0.32), campur(w ?? baju, '#1c2830', 0.55)],
  ],
  santai: (baju, w) => [[bola(0.275, 0, 1.4, -0.045), w ?? RAMBUT], [kotak(0.36, 0.09, 0.1, 0.03, 1.53, 0.17), w ?? RAMBUT]],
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
  if (id === 'jubah') {
    const [atas, bawah] = putri ? [0.31, 0.5] : [0.28, 0.42];
    return [[selubung(atas, bawah, 0.92, 0.16, 0.85), '#39424d'], [selubung(atas + 0.012, atas + 0.05, 0.12, 0.98, 0.95), '#e8b23f'], [selubung(bawah + 0.004, bawah + 0.012, 0.05, 0.16, 0.85), '#e8b23f']];
  }
  if (id === 'selempang') {
    const r = putri ? 0.4 : 0.3;
    return [
      [new THREE.TorusGeometry(r, 0.032, 4, 14).rotateX(Math.PI / 2).rotateZ(-0.8).translate(0, 0.84, 0), '#4b3527'],
      [kotak(0.12, 0.26, 0.32, r + 0.04, 0.56, 0.02), '#8b5e3c'], [kotak(0.13, 0.1, 0.33, r + 0.045, 0.66, 0.02), '#6b4530'],
    ];
  }
  if (id === 'keranjang') {
    const z = putri ? -0.46 : -0.4;
    const isi = [[-0.1, -0.06, '#d1402f'], [0.1, -0.05, '#f0a83c'], [0, 0.09, '#7fb04e'], [0.02, -0.12, '#e8703f']];
    return [
      [new THREE.CylinderGeometry(0.25, 0.18, 0.44, 9).translate(0, 0.8, z), '#c99258'], [new THREE.TorusGeometry(0.25, 0.03, 4, 10).rotateX(Math.PI / 2).translate(0, 1.02, z), '#8a5a35'],
      ...isi.map(([x, dz, w]) => [bola(0.1, x, 1.06, z + dz, 0), w]),
      ...[-0.15, 0.15].map((x) => [kotak(0.05, 0.4, 0.05, x, 0.88, putri ? 0.33 : 0.27), '#70452c']),
    ];
  }
  if (id === 'busur') {
    const z = putri ? -0.4 : -0.32;
    return [
      [new THREE.TorusGeometry(0.46, 0.028, 4, 12, Math.PI).rotateZ(-0.9).translate(0.04, 0.92, z), '#8a5a35'], [new THREE.BoxGeometry(0.016, 0.92, 0.016).rotateZ(0.67).translate(0.04, 0.92, z), '#f4f1e8'],
      [new THREE.CylinderGeometry(0.09, 0.08, 0.52, 7).rotateZ(-0.45).translate(-0.08, 0.94, z - 0.05), '#a8432f'],
      ...[-0.05, 0.05].map((x) => [new THREE.BoxGeometry(0.05, 0.16, 0.05).rotateZ(-0.45).translate(0.07 + x, 1.25, z - 0.05), '#fff3da']),
    ];
  }
  return [];
}

// Kain yang terbuka di depan. "celah" dalam radian ke tiap sisi.
const selubung = (atas, bawah, tinggi, y, celah) => new THREE.CylinderGeometry(atas, bawah, tinggi, 12, 1, true, celah, Math.PI * 2 - celah * 2).translate(0, y + tinggi / 2, 0);

function hiasan(id, putri) {
  const z = putri ? 0.31 : 0.25;
  const y = 1.35;
  if (id === 'kacamata') return [...[-0.1, 0.1].map((x) => [new THREE.TorusGeometry(0.07, 0.014, 4, 10).translate(x, y, z), GELAP]), [kotak(0.07, 0.02, 0.02, 0, y, z), GELAP]];
  if (id === 'kacamata-hitam') return [...[-0.1, 0.1].map((x) => [kotak(0.16, 0.1, 0.04, x, y, z), '#15191c']), [kotak(0.4, 0.025, 0.03, 0, y + 0.045, z - 0.01), '#15191c']];
  if (id === 'masker') return [[kotak(0.24, 0.14, 0.08, 0, 1.24, z - 0.05), '#e6f1f3'], [kotak(0.245, 0.02, 0.085, 0, 1.25, z - 0.05), '#b9d6db']];
  if (id === 'janggut') return putri ? [] : [[bola(0.13, 0, 1.17, 0.15), RAMBUT], [new THREE.ConeGeometry(0.09, 0.2, 6).rotateX(Math.PI).translate(0, 1.06, 0.17), RAMBUT]];
  if (id === 'headphone') {
    const r = putri ? 0.34 : 0.31;
    return [[new THREE.TorusGeometry(r, 0.03, 5, 12, Math.PI).translate(0, 1.36, -0.02), '#2c3a42'], ...[-r, r].map((x) => [new THREE.CylinderGeometry(0.1, 0.1, 0.08, 9).rotateZ(Math.PI / 2).translate(x, 1.34, -0.02), '#c1553c'])];
  }
  if (id === 'pin-emas') return [[new THREE.OctahedronGeometry(0.075).scale(1, 1, 0.5).translate(-0.12, 0.96, putri ? 0.33 : 0.25), '#f4c542']];
  return [];
}

// Motif di baju atau gamis. "jari(y)" adalah jari-jari kain di ketinggian y.
function corakBaju(id, warna, putri) {
  const [dasar, puncak, bawah, atas] = putri ? [0.12, 1.1, 0.42, 0.22] : [0.38, 1.1, 0.31, 0.22];
  const jari = (y) => bawah + ((atas - bawah) * (y - dasar)) / (puncak - dasar);
  const pita = (y, t, w) => [tabung(jari(y + t) + 0.008, jari(y) + 0.008, t, y), w];
  const muda = campur(warna, '#ffffff', 0.5);
  const tua = campur(warna, '#1c2830', 0.45);
  const tinggi = putri ? [0.2, 0.36, 0.52] : [0.46, 0.64, 0.82];
  if (id === 'garis') return tinggi.map((y) => pita(y, 0.07, muda));
  if (id === 'batik') {
    return [pita(tinggi[0] - 0.05, 0.05, '#e8b23f'), ...Array.from({ length: 21 }, (_, i) => {
      const y = tinggi[i % 3] + 0.06;
      const s = (i / 21) * Math.PI * 2 + (i % 3) * 0.2;
      return [new THREE.OctahedronGeometry(0.06).scale(1, 1.3, 0.35).translate(0, y, jari(y) + 0.005).rotateY(s), i % 2 ? '#e8b23f' : tua];
    })];
  }
  if (id === 'rompi') return [[selubung(jari(1.06) + 0.03, jari(0.56) + 0.03, 0.5, 0.56, 0.5), tua]];
  if (id === 'jaket') {
    return [
      [selubung(jari(1.06) + 0.045, jari(0.42) + 0.045, 0.64, 0.42, 0.22), tua], pita(0.4, 0.07, campur(tua, '#ffffff', 0.25)),
      [new THREE.TorusGeometry(0.2, 0.06, 5, 10).rotateX(Math.PI / 2).translate(0, 1.08, -0.01), campur(tua, '#ffffff', 0.25)],
    ];
  }
  if (id === 'koko') {
    return [
      ...[-0.09, 0.09].map((x) => [kotak(0.03, 0.42, 0.03, x, 0.86, jari(0.86) + 0.012), '#e8b23f']), pita(tinggi[0] - 0.05, 0.04, '#e8b23f'),
      ...[0.72, 0.84, 0.96].map((y) => [new THREE.OctahedronGeometry(0.035).translate(0, y, jari(y) + 0.03), '#fff3da']),
    ];
  }
  return [];
}

function susun({ jenis, baju, kulit, aksesori: tambahan, hias, corak, tutup }) {
  const putri = Boolean(JENIS_TOKOH.find((j) => j.id === jenis).putri);
  const warna = WARNA_BAJU[baju].kode;
  const kulitnya = WARNA_KULIT[kulit].kode;
  const kepala = WARNA_TUTUP[tutup].kode;
  if (putri) {
    const kain = kepala ?? campur(warna, '#ffffff', 0.55); // bawaannya warna baju yang lebih muda
    return [
      [tabung(0.22, 0.42, 0.98, 0.12), warna], ...corakBaju(corak, warna, true), ...hiasan(hias, true),
      ...KERUDUNG[jenis](kain, kepala ? campur(kepala, '#1c2830', 0.2) : campur(warna, '#ffffff', 0.3)),
      [bola(0.31, 0, 1.34, -0.04), kain], [new THREE.IcosahedronGeometry(0.22, 1).scale(1, 1.08, 0.8).translate(0, 1.32, 0.13), kulitnya],
      ...aksesori(tambahan, true, baju),
    ];
  }
  return [
    [tabung(0.22, 0.31, 0.72, 0.38), warna], [new THREE.BoxGeometry(0.07, 0.4, 0.03).rotateX(-0.12).translate(0, 0.88, 0.245), campur(warna, '#ffffff', 0.45)],
    [bola(0.26, 0, 1.33, 0), kulitnya],
    ...corakBaju(corak, warna, false), ...hiasan(hias, false), ...KEPALA[jenis](warna, kepala), ...aksesori(tambahan, false, baju),
  ];
}

// Orang dengan rupa yang sama memakai bentuk yang sama.
const simpanan = new Map();
export function bentukBadan(rupa) {
  const r = rapikanRupa(rupa);
  const kunci = [r.jenis, r.baju, r.kulit, r.aksesori, r.hias, r.corak, r.tutup, r.bawahan].join(' ');
  if (!simpanan.has(kunci)) {
    const lengan = satukanWarna([[new THREE.BoxGeometry(0.13, 0.46, 0.15).translate(0, -0.2, 0), WARNA_BAJU[r.baju].kode], [bola(0.085, 0, -0.46, 0, 0), WARNA_KULIT[r.kulit].kode]]);
    const kaki = satukanWarna([[new THREE.BoxGeometry(0.15, 0.44, 0.19).translate(0, -0.2, 0.01), WARNA_BAWAHAN[r.bawahan].kode]]);
    simpanan.set(kunci, { badan: satukanWarna(susun(r)), lengan, kaki });
  }
  return simpanan.get(kunci);
}
