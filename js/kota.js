// kota.js: lahan di seberang laut yang melebar dan berubah menjadi kota, mengikuti jumlah rumah warga.
// Semua bangunan digambar sebagai benda kembar, jadi seribu warga pun tetap ringan.

import * as THREE from 'three';
import { tingkatDesa } from './pilihan.js';
import { satukanWarna } from './rupa.js';

// Diisi berurutan. Letaknya di belakang dan di kiri desa supaya terlihat dari kamera biasa.
const LAHAN = [{ x: 14, z: -98 }, { x: -58, z: -78 }, { x: -102, z: 6 }];
const JARI_AWAL = 9;
const JARI_AKHIR = 28;
const JARAK = 4.3; // jarak antar kapling
const PENUH = 1000; // jumlah warga saat semua kapling terisi

const kotak = (l, t, d, x = 0, y = 0, z = 0) => new THREE.BoxGeometry(l, t, d).translate(x, y + t / 2, z);
const limas = (l, t, d, y) => new THREE.CylinderGeometry(0, Math.SQRT1_2, 1, 4, 1).rotateY(Math.PI / 4).scale(l, t, d).translate(0, y + t / 2, 0);
const tabung = (a, b, t, y = 0, sisi = 8, x = 0, z = 0) => new THREE.CylinderGeometry(a, b, t, sisi).translate(x, y + t / 2, z);

// Dinding berwarna putih supaya bisa diwarnai per bangunan. Jendela dan lisnya tetap.
const PUTIH = '#ffffff';
const NYALA = '#ffe39c';
const KACA = '#7fb4c8';
const pita = (l, d, lantai, tinggi, warna, awal) => Array.from({ length: lantai }, (_, i) => [kotak(l, 0.34, d, 0, awal + i * tinggi), i % 3 === 1 ? NYALA : warna]);
const BANGUNAN = {
  rumah: () => [[kotak(2.2, 1.4, 1.9), '#f6ead0'], [kotak(0.5, 0.95, 0.06, 0, 0, 0.96), '#70452c'], ...[-0.72, 0.72].map((x) => [kotak(0.4, 0.42, 0.06, x, 0.6, 0.96), NYALA])],
  atap: () => [[limas(2.8, 1.2, 2.5, 1.4), PUTIH]],
  ruko: () => [
    [kotak(2.9, 2.9, 2.5), PUTIH], [kotak(3, 0.14, 2.6, 0, 2.9), '#e8dcc0'], [kotak(2.6, 0.9, 0.08, 0, 0.1, 1.25), '#5b3b28'],
    [kotak(2.9, 0.12, 0.8, 0, 1.15, 1.5), '#c1553c'], ...[-0.9, 0, 0.9].map((x) => [kotak(0.55, 0.62, 0.08, x, 1.75, 1.25), NYALA]),
  ],
  gedung: () => [[kotak(2.7, 6.4, 2.7), PUTIH], ...pita(2.76, 2.76, 7, 0.86, KACA, 0.5), [kotak(2.9, 0.16, 2.9, 0, 6.4), '#d9d3c5'], [kotak(0.9, 0.5, 0.9, 0.5, 6.5, -0.4), '#8c9298']],
  menara: () => [
    [kotak(3.2, 1.1, 3.2), '#dcd6c8'], [kotak(2.5, 13, 2.5, 0, 1), PUTIH], ...pita(2.56, 2.56, 14, 0.88, KACA, 1.6),
    [kotak(1.7, 1.4, 1.7, 0, 14), '#cfd8dc'], [tabung(0.04, 0.1, 2.4, 15.4, 5), '#8c9298'],
  ],
};
const WARNA_ATAP = ['#b9543f', '#2f8580', '#c98a3c', '#44719b', '#7f629f'];
const WARNA_DINDING = ['#f3e6cb', '#dfe9ea', '#f0cfb4', '#cfe0c8', '#e9d9ee', '#fbf6ea'];

// Kapling tiap lahan, diurutkan dari tengah. Dua jalan besar bersilang di tengahnya.
const KAPLING = LAHAN.flatMap((l, nomor) => {
  const hasil = [];
  const n = Math.ceil(JARI_AKHIR / JARAK);
  for (let i = -n; i < n; i++) {
    for (let j = -n; j < n; j++) {
      const x = (i + 0.5) * JARAK + Math.sign(i + 0.5) * 0.9;
      const z = (j + 0.5) * JARAK + Math.sign(j + 0.5) * 0.9;
      const jauh = Math.hypot(x, z);
      if (jauh < JARI_AKHIR - 2.6) hasil.push({ x: l.x + x, z: l.z + z, jauh, lahan: nomor, acak: Math.abs((i * 7 + j * 13 + nomor * 5) % 11) });
    }
  }
  return hasil.sort((a, b) => a.jauh - b.jauh);
});

export function kaplingTerisi(penduduk) {
  if (penduduk < 25) return 0;
  return Math.min(KAPLING.length, Math.round(KAPLING.length * Math.min(1, (penduduk - 10) / (PENUH - 10)) ** 0.62));
}

// Makin dekat ke pusat kota dan makin tinggi tingkatnya, makin besar bangunannya.
function jenisBangunan(tingkat, jauh) {
  if (tingkat >= 4 && jauh < 11) return 'menara';
  if (tingkat >= 3 && jauh < (tingkat >= 4 ? 18 : 12)) return 'gedung';
  if (tingkat >= 2 && jauh < (tingkat >= 3 ? 22 : 12)) return 'ruko';
  return 'rumah';
}

export function buatKota() {
  const grup = new THREE.Group();
  const bahan = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
  const boneka = new THREE.Object3D();
  const kembar = (bagian, jumlah) => {
    const m = new THREE.InstancedMesh(satukanWarna(bagian), bahan, jumlah);
    m.frustumCulled = false;
    m.count = 0;
    grup.add(m);
    return m;
  };
  function letakkan(m, i, x, y, z, lebar, tinggi = lebar, dalam = lebar) {
    boneka.position.set(x, y, z);
    boneka.scale.set(lebar, tinggi, dalam);
    boneka.updateMatrix();
    m.setMatrixAt(i, boneka.matrix);
  }

  const tanah = kembar([[new THREE.CylinderGeometry(1, 0.96, 1.6, 30).translate(0, -0.8, 0), '#86ad5a']], LAHAN.length);
  const jalan = kembar([[kotak(1, 0.05, 1), PUTIH]], LAHAN.length * 2);
  const bangunan = Object.fromEntries(Object.entries(BANGUNAN).map(([id, b]) => [id, kembar(b(), KAPLING.length)]));
  const pohon = kembar([[tabung(0.16, 0.22, 1, 0, 5), '#70452c'], [new THREE.ConeGeometry(1, 2.4, 6).translate(0, 2, 0), '#4c8057']], 90);
  const patok = kembar([[kotak(0.14, 0.9, 0.14), '#70452c'], [kotak(1, 0.5, 0.1, 0, 0.6, 0.05), '#fff3da']], 4);
  const warna = new THREE.Color();
  let terakhir = null;

  // Mengatur ulang seluruh lahan untuk jumlah warga tertentu.
  function atur(penduduk) {
    const terisi = kaplingTerisi(penduduk);
    const tingkat = tingkatDesa(penduduk);
    const kunci = `${terisi} ${tingkat}`;
    if (kunci === terakhir) return;
    terakhir = kunci;

    const n = Object.fromEntries(Object.keys(bangunan).map((id) => [id, 0]));
    const jari = LAHAN.map((_, i) => (i ? 0 : JARI_AWAL));
    KAPLING.slice(0, terisi).forEach((k) => {
      jari[k.lahan] = Math.max(jari[k.lahan], JARI_AWAL, k.jauh + 3.4);
      const jenis = jenisBangunan(tingkat, k.jauh);
      const tinggi = jenis === 'rumah' ? 1 : 0.8 + (k.acak % 6) * 0.09;
      letakkan(bangunan[jenis], n[jenis], k.x, 0, k.z, 1, tinggi);
      if (jenis === 'rumah') {
        letakkan(bangunan.atap, n.atap, k.x, 0, k.z, 1);
        bangunan.atap.setColorAt(n.atap++, warna.set(WARNA_ATAP[k.acak % WARNA_ATAP.length]));
      } else bangunan[jenis].setColorAt(n[jenis], warna.set(WARNA_DINDING[k.acak % WARNA_DINDING.length]));
      n[jenis] += 1;
    });
    for (const [id, m] of Object.entries(bangunan)) m.count = n[id];

    let nTanah = 0;
    let nPohon = 0;
    LAHAN.forEach((l, i) => {
      const r = jari[i];
      if (!r) return;
      letakkan(tanah, nTanah, l.x, 0, l.z, r, 1);
      warna.set(tingkat >= 2 ? '#5d646b' : '#e5d3a6');
      letakkan(jalan, nTanah * 2, l.x, 0.02, l.z, 2, 1, r * 2 - 2);
      letakkan(jalan, nTanah * 2 + 1, l.x, 0.03, l.z, r * 2 - 2, 1, 2);
      jalan.setColorAt(nTanah * 2, warna);
      jalan.setColorAt(nTanah * 2 + 1, warna);
      nTanah += 1;
      const banyak = Math.min(30, Math.round(r * 1.1));
      for (let j = 0; j < banyak; j++) {
        const s = (j / banyak) * Math.PI * 2 + 0.12;
        if (Math.min(Math.abs(Math.sin(s)), Math.abs(Math.cos(s))) * r < 1.6) continue; // ujung jalan
        letakkan(pohon, nPohon++, l.x + Math.sin(s) * (r - 1), 0, l.z + Math.cos(s) * (r - 1), 0.62 + (j % 3) * 0.12);
      }
    });
    tanah.count = nTanah;
    jalan.count = nTanah * 2;
    pohon.count = nPohon;
    // Sebelum ada bangunan: kapling kosong yang sudah dipatok.
    patok.count = terisi ? 0 : 4;
    KAPLING.slice(0, 4).forEach((k, i) => letakkan(patok, i, k.x, 0, k.z, 1.2));

    for (const m of [tanah, jalan, pohon, patok, ...Object.values(bangunan)]) {
      m.visible = m.count > 0;
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    }
  }
  atur(0);
  return { grup, atur };
}
