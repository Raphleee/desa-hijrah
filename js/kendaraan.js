// kendaraan.js: sepeda, skuter, dan kuda. Bentuknya dibuat sekali, lalu dipakai bersama oleh semua tokoh.

import * as THREE from 'three';
import { satukanWarna } from './rupa.js';

const kotak = (l, t, d, x = 0, y = 0, z = 0, miring = 0) => new THREE.BoxGeometry(l, t, d).rotateX(miring).translate(x, y, z);

// "laju": berapa kali lebih cepat daripada berjalan. "sadel": seberapa tinggi tokohnya dinaikkan.
export const SIFAT = {
  sepeda: { laju: 1.9, sadel: 0.34, sebut: 'sepeda' },
  skuter: { laju: 2.2, sadel: 0.2, sebut: 'skuter', berdiri: true },
  kuda: { laju: 2.5, sadel: 1.08, sebut: 'kuda' },
  'kuda-putih': { laju: 2.5, sadel: 1.08, sebut: 'kuda putih' },
};

const GELAP = '#2c3a42';
const roda = (jari, tebal) => [
  [new THREE.TorusGeometry(jari, tebal, 5, 14).rotateY(Math.PI / 2), GELAP],
  [kotak(0.03, jari * 1.8, 0.03), '#aab4ba'], [kotak(0.03, 0.03, jari * 1.8), '#aab4ba'],
];

const PEMBUAT = {
  sepeda: () => ({
    badan: [
      [kotak(0.06, 0.06, 0.9, 0, 0.62, 0.05, 0.12), '#c1553c'], [kotak(0.06, 0.06, 0.62, 0, 0.48, -0.28, 0.75), '#c1553c'], [kotak(0.06, 0.06, 0.62, 0, 0.52, 0.42, -1.1), '#c1553c'],
      [kotak(0.56, 0.05, 0.05, 0, 0.98, 0.36), GELAP], [kotak(0.2, 0.07, 0.3, 0, 0.76, -0.2), GELAP],
    ],
    roda: [roda(0.33, 0.045), [[0, 0.37, -0.55], [0, 0.37, 0.6]]],
  }),
  skuter: () => ({
    badan: [
      [kotak(0.26, 0.07, 0.86, 0, 0.17, -0.08), '#2f8580'], [kotak(0.2, 0.02, 0.7, 0, 0.215, -0.1), GELAP], [kotak(0.07, 1.05, 0.07, 0, 0.68, 0.42, -0.16), '#d7dde0'],
      [kotak(0.6, 0.05, 0.05, 0, 1.2, 0.34), GELAP], [kotak(0.13, 0.12, 0.08, 0, 1.08, 0.42), '#ffd98a'], [kotak(0.2, 0.05, 0.28, 0, 0.33, 0.5), '#2f8580'],
    ],
    roda: [roda(0.13, 0.045), [[0, 0.17, -0.56], [0, 0.17, 0.52]]],
  }),
  kuda: (bulu = '#8a5533', surai = '#3b261a', kaki = '#5f3a24') => ({
    badan: [
      [new THREE.CylinderGeometry(0.36, 0.33, 1.25, 9).rotateX(Math.PI / 2).translate(0, 1.02, -0.12), bulu],
      [new THREE.IcosahedronGeometry(0.38, 1).translate(0, 1.04, 0.46), bulu], [new THREE.IcosahedronGeometry(0.37, 1).translate(0, 1.04, -0.72), bulu],
      [kotak(0.24, 0.72, 0.34, 0, 1.5, 0.78, 0.55), bulu], [kotak(0.23, 0.26, 0.56, 0, 1.86, 1.14, 0.42), bulu], [kotak(0.19, 0.18, 0.16, 0, 1.75, 1.42, 0.42), surai],
      ...[-0.08, 0.08].map((x) => [new THREE.ConeGeometry(0.05, 0.17, 4).translate(x, 2.05, 0.95), bulu]),
      [kotak(0.08, 0.8, 0.13, 0, 1.6, 0.6, 0.55), surai], [kotak(0.13, 0.7, 0.15, 0, 0.86, -1.1, -0.28), surai],
      [kotak(0.6, 0.07, 0.62, 0, 1.38, -0.1), '#a8432f'], [kotak(0.34, 0.12, 0.44, 0, 1.44, -0.1), '#5a3724'],
      [kotak(0.25, 0.04, 0.3, 0, 1.82, 1.2, 0.42), '#e8b23f'], ...[-0.13, 0.13].map((x) => [kotak(0.02, 0.03, 1, x, 1.68, 0.62, 0.24), '#5a3724']),
    ],
    kaki: [[[kotak(0.15, 0.72, 0.17, 0, -0.34, 0), kaki], [kotak(0.17, 0.12, 0.2, 0, -0.72, 0.01), '#2b211b']], [[-0.18, 0.8, 0.46], [0.18, 0.8, 0.46], [-0.18, 0.8, -0.68], [0.18, 0.8, -0.68]]],
  }),
  'kuda-putih': () => PEMBUAT.kuda('#f1ece0', '#b9ad98', '#ddd4c2'),
};

let bahan = null;
const simpanan = new Map();
function bentuk(id) {
  if (!simpanan.has(id)) {
    const { badan, roda: r, kaki } = PEMBUAT[id]();
    const gerak = r ?? kaki;
    simpanan.set(id, { badan: satukanWarna(badan), gerak: satukanWarna(gerak[0]), letak: gerak[1] });
  }
  return simpanan.get(id);
}

export function buatKendaraan(id) {
  bahan ??= new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
  const b = bentuk(id);
  const sifat = SIFAT[id];
  const grup = new THREE.Group();
  const bagian = b.letak.map((l) => {
    const m = new THREE.Mesh(b.gerak, bahan);
    m.position.set(...l);
    return m;
  });
  const badan = new THREE.Mesh(b.badan, bahan);
  grup.add(badan, ...bagian);
  const berkuda = id.startsWith('kuda');
  return {
    id, grup, sifat,
    // ayun: 0 diam, 1 melaju. langkah: sudut langkah tokohnya.
    gerakkan(dt, ayun, langkah) {
      if (!berkuda) {
        for (const r of bagian) r.rotation.x += dt * 14 * ayun;
        return 0;
      }
      // Kaki yang bersilangan berayun bersama, badannya naik turun.
      bagian.forEach((k, i) => { k.rotation.x = Math.sin(langkah * 1.15 + (i === 0 || i === 3 ? 0 : Math.PI) + (i > 1 ? 0.5 : 0)) * 0.72 * ayun; });
      return Math.abs(Math.sin(langkah * 1.15)) * 0.11 * ayun;
    },
  };
}
