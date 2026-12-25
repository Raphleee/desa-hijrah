// blok.js: tanah semua blok, serta rumah dan taman blok ke-2 dan seterusnya. Jalan raya di antaranya ada di jalan-raya.js.
// Semuanya benda kembar, dan hanya blok di sekitar tokoh yang digambar, jadi seribu rumah pun tetap ringan.

import * as THREE from 'three';
import { JUMLAH_PETAK, KAMPUNG, PETAK_KOTA, PUSAT_KOTA, letakBlok, nomorDiSel } from './pilihan.js';
import { satukanWarna } from './rupa.js';

const JAUH_GAMBAR = 2; // dalam hitungan blok ke tiap arah
export const MAKS_BLOK_TAMPIL = (JAUH_GAMBAR * 2 + 1) ** 2;
export const MAKS_BLOK_RINCI = 9; // blok ini dan yang bersebelahan
const WARNA_TANAH = ['#86ad5a', '#93b065', '#7ba565', '#9bb35c'];

/* ---------- Taman di ujung tiap blok, bergantian empat macam ---------- */

// Semuanya di samping jalan utama (x = 0, lebar 5), supaya jalan itu tembus sampai Jalan Raya.
function lapangan(p, _, { kotak, tabung }) {
  const X = 10;
  const Z = 75.1;
  p.tambah(kotak(10.4, 0.05, 4.4), '#6fa04c', X, 0.05, Z);
  for (const z of [-2, 2]) p.tambah(kotak(9.8, 0.02, 0.1), '#fff3da', X, 0.1, Z + z);
  for (const x of [-4.9, 0, 4.9]) p.tambah(kotak(0.1, 0.02, 4), '#fff3da', X + x, 0.1, Z);
  for (const x of [-4.7, 4.7]) {
    for (const z of [-0.9, 0.9]) p.tambah(tabung(0.06, 0.06, 1.3, 6), '#ffffff', X + x, 0, Z + z);
    p.tambah(kotak(0.12, 0.12, 1.92), '#ffffff', X + x, 1.25, Z);
    p.tambah(kotak(0.03, 1.2, 1.8), '#dfe9ea', X + x + Math.sign(x) * 0.45, 0, Z);
  }
  p.tambah(new THREE.IcosahedronGeometry(0.2, 1), '#fff3da', X + 1.1, 0.28, Z - 0.6);
  for (let i = 0; i < 3; i++) p.tambah(kotak(6, 0.42 * (i + 1), 0.7), i % 2 ? '#c48d57' : '#d79a62', -8, 0, 75.8 - i * 0.7); // bangku penonton
}

function kolamIkan(p, _, { kotak, tabung, cakram, atap }) {
  p.tambah(cakram(2.9, 16), '#dcc99c', -8, 0.08, 75.4);
  p.tambah(cakram(2.5, 16), '#56a5b3', -8, 0.12, 75.4);
  for (const [x, z] of [[-9.2, 74.6], [-7, 76.4], [-8.5, 76.7]]) p.tambah(cakram(0.42, 7), '#4c8057', x, 0.15, z);
  for (const [x, z] of [[-7.6, 74.6], [-8.8, 75.7], [-6.9, 75.2]]) p.tambah(new THREE.OctahedronGeometry(0.2).scale(1.6, 0.4, 0.7), '#e8703f', x, 0.16, z);
  p.tambah(kotak(3, 0.3, 2.4), '#c99258', 7.4, 0, 75.1);
  for (const x of [6.1, 8.7]) for (const z of [74.1, 76.1]) p.tambah(tabung(0.08, 0.09, 1.9, 6), '#70452c', x, 0.3, z);
  p.tambah(atap(4, 1.2, 3.4, 0.15), '#b98d4a', 7.4, 2.15, 75.1);
  for (const [x, z, t] of [[-12.8, 76.4, 4.2], [12, 76, 3.6]]) {
    p.tambah(tabung(0.14, 0.22, t, 6), '#8a6242', x, 0, z);
    for (let i = 0; i < 7; i++) {
      const daun = new THREE.ConeGeometry(0.34, 1.9, 3).scale(1, 1, 0.35).rotateX(1.95).translate(0, 0, 0.9).rotateY(i * 0.898);
      p.tambah(daun, '#5c9a55', x, t, z);
    }
    p.tambah(new THREE.IcosahedronGeometry(0.3), '#b8652f', x, t - 0.35, z);
  }
}

const MUSALA = { x: 9.6, z: 75.1 };
function tamanMusala(p, kaca, { musala, cakram, WARNA }) {
  musala(p, kaca, MUSALA.x - KAMPUNG.x, MUSALA.z - KAMPUNG.z, -Math.PI / 2);
  p.di(-KAMPUNG.x, -KAMPUNG.z);
  kaca.di(-KAMPUNG.x, -KAMPUNG.z);
  p.tambah(cakram(2.2, 14), '#ddd2b6', -8, 0.08, 75.3);
  for (let i = 0; i < 8; i++) {
    const [x, z] = [-8 + Math.sin(i * 0.785) * 1.8, 75.3 + Math.cos(i * 0.785) * 1.8];
    p.tambah(new THREE.IcosahedronGeometry(0.42).scale(1.1, 0.7, 1.1), '#5b9258', x, 0.25, z);
    p.tambah(new THREE.OctahedronGeometry(0.16), ['#f28f79', '#f6c453', '#fff0cf', '#c9a2dc'][i % 4], x, 0.62, z);
  }
  p.tambah(new THREE.CylinderGeometry(0.16, 0.26, 2, 6), WARNA.kayuTua, -8, 1, 75.3);
  p.tambah(new THREE.IcosahedronGeometry(1.4, 1).scale(1, 0.8, 1), '#5c9a55', -8, 2.8, 75.3);
}

const RINTANGAN_TAMAN = [
  [[-6.2, 76, 1.7], [-11.6, 75.2, 2], [7.4, 74.9, 2.5]],
  [[5.3, 74.2, 0.4], [5.3, 76, 0.4], [14.7, 74.2, 0.4], [14.7, 76, 0.4], [-10.2, 75.1, 1.2], [-8, 75.1, 1.2], [-5.8, 75.1, 1.2]],
  [[MUSALA.x, MUSALA.z, 2.5], [-8, 75.3, 2.2]],
  [[-8, 75.4, 2.6], [7.4, 75.1, 1.9], [-12.8, 76.4, 0.3], [12, 76, 0.3]],
];
// Disusun menurut letaknya, sehingga tiap blok punya musala atau bersebelahan dengan blok yang punya.
// Satu-satunya yang tidak kebagian giliran ditutup oleh masjid di Pusat Kota.
function ragamTaman(nomor) {
  const { kol, baris } = letakBlok(nomor);
  return (((kol + 2 * baris) % 4) + 4) % 4;
}
export const adaMusala = (nomor) => nomor === PUSAT_KOTA || ragamTaman(nomor) === 2;
export const LETAK_MUSALA = { x: MUSALA.x - KAMPUNG.x, z: MUSALA.z - KAMPUNG.z };

/* ---------- Blok ---------- */

// alat: bentuk dasar dan bagian Blok 1 milik desa.js, supaya semua blok satu gaya.
export function buatBlok(alat) {
  const { Perakit, kotak, tabung, bahanWarna, WARNA, dasar, isiJalan, gapura, tamanAwal, pohon, umbul, aspal } = alat;
  const grup = new THREE.Group();
  const boneka = new THREE.Object3D();
  const { bahanKaca, merek, papanGapura } = alat;

  function kembar(bentuk, bahan, maks) {
    const m = new THREE.InstancedMesh(bentuk, bahan, maks);
    m.frustumCulled = false;
    m.count = 0;
    m.visible = false;
    grup.add(m);
    return m;
  }
  function taruh(m, x, z, putar = 0, y = 0, skala = 1) {
    boneka.position.set(x, y, z);
    boneka.rotation.set(0, putar, 0);
    boneka.scale.setScalar(skala);
    boneka.updateMatrix();
    m.setMatrixAt(m.count, boneka.matrix);
    m.count += 1;
  }
  // Bagian ditulis dengan koordinat Blok 1, lalu digeser supaya pusatnya di titik nol.
  function cetak(isi) {
    const p = new Perakit().di(-KAMPUNG.x, -KAMPUNG.z);
    const kaca = new Perakit().di(-KAMPUNG.x, -KAMPUNG.z);
    isi(p, kaca);
    return [p, kaca];
  }

  const tanah = kembar(new THREE.BoxGeometry(PETAK_KOTA, 1.6, PETAK_KOTA).translate(0, -0.8, 0), new THREE.MeshLambertMaterial({ flatShading: true }), MAKS_BLOK_TAMPIL);
  const [bentukDasar] = cetak((p) => {
    dasar(p);
    for (const d of pohon) {
      p.tambah(tabung(0.22, 0.32, 1.4, 5).scale(d.skala, d.skala, d.skala), WARNA.kayuTua, d.x, 0, d.z);
      p.tambah(new THREE.ConeGeometry(1.45, 2.4, 6).translate(0, 2.3, 0).scale(d.skala, d.skala, d.skala), WARNA.daun, d.x, 0, d.z);
      p.tambah(new THREE.ConeGeometry(1.05, 2, 6).translate(0, 3.7, 0).scale(d.skala, d.skala, d.skala), '#64995f', d.x, 0, d.z);
    }
  });
  const meshDasar = kembar(bentukDasar.bentuk(), bahanWarna, MAKS_BLOK_TAMPIL);
  const pantai = kembar(new Perakit().tambah(kotak(PETAK_KOTA + 5, 0.8, PETAK_KOTA + 5), '#e8cf9a', 0, -1.2, 0).bentuk(), bahanWarna, MAKS_BLOK_TAMPIL);
  const hiasan = [tamanAwal, lapangan, tamanMusala, kolamIkan].map((taman, i) => {
    const [p, kaca] = cetak((a, b) => { isiJalan(a, b, i === 0); taman(a, b, alat); });
    return [kembar(p.bentuk(), bahanWarna, MAKS_BLOK_RINCI), kembar(kaca.bentuk(), bahanKaca, MAKS_BLOK_RINCI)];
  });
  // Gapura utara untuk blok yang sisi utaranya juga menghadap Jalan Raya.
  const gapuraUtara = cetak((a, b) => gapura(a, b, 42.6)).map((p, i) => kembar(p.bentuk(), i ? bahanKaca : bahanWarna, MAKS_BLOK_RINCI));
  // Nama channel di atas gapura.
  const [merekSelatan, merekUtara] = ['selatan', 'utara'].map((sisi) => kembar(merek.papan(papanGapura(sisi), { x: -KAMPUNG.x, z: -KAMPUNG.z }), merek.bahan, MAKS_BLOK_RINCI));
  // Bulatan cahaya di bawah lampu jalan. Terang tidaknya diatur desa.js menurut jam.
  const sinar = kembar(alat.bentukSinar(), alat.bahanSinar, MAKS_BLOK_RINCI);
  const meshUmbul = kembar(cetak(umbul)[0].bentuk(), bahanWarna, MAKS_BLOK_RINCI);
  const meshAspal = kembar(cetak(aspal)[0].bentuk(), bahanWarna, MAKS_BLOK_TAMPIL);

  // Air dangkal di sekeliling tiap blok. Bahannya dipinjam dari laut supaya ikut berubah warna.
  const air = kembar(satukanWarna([
    [new THREE.PlaneGeometry(PETAK_KOTA + 38, PETAK_KOTA + 38).rotateX(-Math.PI / 2).translate(0, -1.075, 0), '#3b92a5'],
    [new THREE.PlaneGeometry(PETAK_KOTA + 28, PETAK_KOTA + 28).rotateX(-Math.PI / 2).translate(0, -1.005, 0), '#66b9bd'],
  ]), bahanKaca, MAKS_BLOK_TAMPIL);

  // Rumah di blok yang jauh cukup bentuk sederhana.
  const badanJauh = new Perakit();
  badanJauh.tambah(kotak(2.6, 1.8, 2.1), '#f6ead0', 0, 0, -0.4);
  badanJauh.tambah(kotak(1.9, 0.5, 0.08), WARNA.nyala, 0, 0.8, 0.66);
  const MAKS_JAUH = (MAKS_BLOK_TAMPIL - 1) * JUMLAH_PETAK;
  const rumahJauh = kembar(badanJauh.bentuk(), bahanWarna, MAKS_JAUH);
  const atapJauh = kembar(alat.atap(3.3, 1.55, 2.8).translate(0, 1.8, -0.4), new THREE.MeshLambertMaterial({ flatShading: true }), MAKS_JAUH);

  const warna = new THREE.Color();
  let sekitar = []; // [{ nomor, x, z, rinci }]

  // Memilih blok yang digambar di sekitar blok "pusat".
  function atur(pusat, jumlah, tingkat) {
    const c = letakBlok(pusat);
    sekitar = [];
    for (let baris = Math.max(0, c.baris - JAUH_GAMBAR); baris <= c.baris + JAUH_GAMBAR; baris++) {
      for (let kol = c.kol - JAUH_GAMBAR; kol <= c.kol + JAUH_GAMBAR; kol++) {
        const nomor = nomorDiSel(kol, baris);
        if (nomor > jumlah) continue;
        sekitar.push({ nomor, ...letakBlok(nomor), rinci: Math.max(Math.abs(kol - c.kol), Math.abs(baris - c.baris)) <= 1 });
      }
    }
    const semua = [tanah, pantai, meshDasar, air, meshUmbul, meshAspal, sinar, merekSelatan, merekUtara, ...gapuraUtara, ...hiasan.flat()];
    for (const m of semua) m.count = 0;
    for (const b of sekitar) {
      tanah.setColorAt(tanah.count, warna.set(WARNA_TANAH[b.nomor % WARNA_TANAH.length]));
      taruh(tanah, b.x, b.z);
      taruh(pantai, b.x, b.z);
      taruh(air, b.x, b.z);
      if (b.nomor === PUSAT_KOTA) continue; // isinya digambar kota.js
      if (b.rinci) taruh(sinar, b.x, b.z, 0, 0.15);
      if (tingkat >= 1 && b.rinci) taruh(meshUmbul, b.x, b.z);
      if (tingkat >= 2) taruh(meshAspal, b.x, b.z);
      if (b.nomor === 1) continue; // rumah dan taman Blok 1 digambar di desa.js
      taruh(meshDasar, b.x, b.z);
      if (b.rinci && b.baris > 0) for (const m of [...gapuraUtara, merekUtara]) taruh(m, b.x, b.z);
      if (b.rinci) for (const m of [...hiasan[ragamTaman(b.nomor)], merekSelatan]) taruh(m, b.x, b.z);
    }
    selesai(semua);
  }

  // rumah: daftar { x, z, tahap, atap } di blok yang jauh.
  function aturJauh(rumah, warnaAtap) {
    rumahJauh.count = 0;
    atapJauh.count = 0;
    for (const r of rumah.slice(0, MAKS_JAUH)) {
      const skala = [0.75, 0.9, 1, 1.25, 1.7][r.tahap] ?? 1;
      atapJauh.setColorAt(atapJauh.count, warnaAtap[r.atap] ?? warnaAtap[0]);
      taruh(rumahJauh, r.x, r.z, 0, 0, skala);
      taruh(atapJauh, r.x, r.z, 0, 0, skala);
    }
    selesai([rumahJauh, atapJauh]);
  }

  function selesai(daftar) {
    for (const m of daftar) {
      m.visible = m.count > 0;
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    }
  }

  return {
    grup, atur, aturJauh,
    get sekitar() { return sekitar; },
    pakaiAir(bahan) { air.material = bahan; },
    // Rintangan taman, dengan koordinat dari pusat blok.
    rintanganTaman: (nomor) => RINTANGAN_TAMAN[ragamTaman(nomor)].map(([x, z, r]) => ({ x: x - KAMPUNG.x, z: z - KAMPUNG.z, jari: r })),
  };
}
