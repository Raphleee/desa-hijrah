// blok.js: blok perumahan ke-2 dan seterusnya. Tiap blok punya pulau sendiri yang tersambung jembatan.
// Semuanya benda kembar, dan hanya blok di sekitar tokoh yang digambar, jadi seribu rumah pun tetap ringan.

import * as THREE from 'three';
import { JUMLAH_PETAK, KAMPUNG, SEL_BLOK, SETENGAH_JEMBATAN, letakBlok, nomorDiSel } from './pilihan.js';
import { satukanWarna } from './rupa.js';

const JAUH_GAMBAR = 2; // dalam hitungan blok ke tiap arah
export const MAKS_BLOK_TAMPIL = (JAUH_GAMBAR * 2 + 1) ** 2;
export const MAKS_BLOK_RINCI = 9; // blok ini dan yang bersebelahan
const WARNA_TANAH = ['#86ad5a', '#93b065', '#7ba565', '#9bb35c'];

/* ---------- Taman di ujung tiap blok, bergantian tiga macam ---------- */

function lapangan(p, { kotak, tabung }) {
  p.tambah(kotak(10.4, 0.05, 4.9), '#6fa04c', 0, 0.05, 76);
  for (const z of [73.8, 78.2]) p.tambah(kotak(9.8, 0.02, 0.1), '#fff3da', 0, 0.1, z);
  for (const x of [-4.9, 0, 4.9]) p.tambah(kotak(0.1, 0.02, 4.4), '#fff3da', x, 0.1, 76);
  for (const x of [-4.7, 4.7]) {
    for (const z of [75.1, 76.9]) p.tambah(tabung(0.06, 0.06, 1.3, 6), '#ffffff', x, 0, z);
    p.tambah(kotak(0.12, 0.12, 1.92), '#ffffff', x, 1.25, 76);
    p.tambah(kotak(0.03, 1.2, 1.8), '#dfe9ea', x + Math.sign(x) * 0.45, 0, 76);
  }
  p.tambah(new THREE.IcosahedronGeometry(0.2, 1), '#fff3da', 1.1, 0.28, 75.4);
}

function kolamIkan(p, { kotak, tabung, cakram, atap }) {
  p.tambah(cakram(3, 16), '#dcc99c', -5.4, 0.08, 75.4);
  p.tambah(cakram(2.6, 16), '#56a5b3', -5.4, 0.12, 75.4);
  for (const [x, z] of [[-6.6, 74.6], [-4.4, 76.4], [-5.9, 76.7]]) p.tambah(cakram(0.42, 7), '#4c8057', x, 0.15, z);
  for (const [x, z] of [[-5, 74.6], [-6.2, 75.7], [-4.3, 75.2]]) p.tambah(new THREE.OctahedronGeometry(0.2).scale(1.6, 0.4, 0.7), '#e8703f', x, 0.16, z);
  p.tambah(kotak(3, 0.3, 2.4), '#c99258', 6, 0, 75.4);
  for (const x of [4.7, 7.3]) for (const z of [74.4, 76.4]) p.tambah(tabung(0.08, 0.09, 1.9, 6), '#70452c', x, 0.3, z);
  p.tambah(atap(4, 1.2, 3.4, 0.15), '#b98d4a', 6, 2.15, 75.4);
  for (const [x, z, t] of [[-2.2, 77.6, 4.2], [2.6, 77.2, 3.6]]) {
    p.tambah(tabung(0.14, 0.22, t, 6), '#8a6242', x, 0, z);
    for (let i = 0; i < 7; i++) {
      const daun = new THREE.ConeGeometry(0.34, 1.9, 3).scale(1, 1, 0.35).rotateX(1.95).translate(0, 0, 0.9).rotateY(i * 0.898);
      p.tambah(daun, '#5c9a55', x, t, z);
    }
    p.tambah(new THREE.IcosahedronGeometry(0.3), '#b8652f', x, t - 0.35, z);
  }
}

const RINTANGAN_TAMAN = [
  [[0, 76.1, 1.7], [-7.6, 75, 2], [7.4, 75, 2.5]],
  [[-4.9, 75.2, 0.5], [-4.9, 76.8, 0.5], [4.9, 75.2, 0.5], [4.9, 76.8, 0.5]],
  [[-5.4, 75.4, 2.7], [6, 75.4, 1.9], [-2.2, 77.6, 0.3], [2.6, 77.2, 0.3]],
];
const ragamTaman = (nomor) => (nomor - 1) % 3;

/* ---------- Blok ---------- */

// alat: bentuk dasar dan bagian Blok 1 milik desa.js, supaya semua blok satu gaya.
export function buatBlok(alat) {
  const { Perakit, kotak, tabung, bahanWarna, WARNA, dasar, isiJalan, tamanAwal, pohon, umbul, aspal } = alat;
  const grup = new THREE.Group();
  const boneka = new THREE.Object3D();
  const { bahanKaca } = alat;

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

  const { jari } = KAMPUNG;
  const tanah = kembar(new THREE.CylinderGeometry(jari, jari - 0.7, 1.6, 30).translate(0, -0.8, 0), new THREE.MeshLambertMaterial({ flatShading: true }), MAKS_BLOK_TAMPIL);
  const [bentukDasar] = cetak((p) => {
    dasar(p);
    p.tambah(new THREE.CylinderGeometry(jari - 0.3, jari + 2.7, 1.1, 34, 1, true), '#e8cf9a', KAMPUNG.x, -0.85, KAMPUNG.z);
    for (const d of pohon) {
      p.tambah(tabung(0.22, 0.32, 1.4, 5).scale(d.skala, d.skala, d.skala), WARNA.kayuTua, d.x, 0, d.z);
      p.tambah(new THREE.ConeGeometry(1.45, 2.4, 6).translate(0, 2.3, 0).scale(d.skala, d.skala, d.skala), WARNA.daun, d.x, 0, d.z);
      p.tambah(new THREE.ConeGeometry(1.05, 2, 6).translate(0, 3.7, 0).scale(d.skala, d.skala, d.skala), '#64995f', d.x, 0, d.z);
    }
  });
  const meshDasar = kembar(bentukDasar.bentuk(), bahanWarna, MAKS_BLOK_TAMPIL);
  const hiasan = [tamanAwal, lapangan, kolamIkan].map((taman, i) => {
    const [p, kaca] = cetak((a, b) => { isiJalan(a, b, i === 0); taman(a, alat); });
    return [kembar(p.bentuk(), bahanWarna, MAKS_BLOK_RINCI), kembar(kaca.bentuk(), bahanKaca, MAKS_BLOK_RINCI)];
  });
  // Bulatan cahaya di bawah lampu jalan. Terang tidaknya diatur desa.js menurut jam.
  const sinar = kembar(alat.bentukSinar(), alat.bahanSinar, MAKS_BLOK_RINCI);
  const meshUmbul = kembar(cetak(umbul)[0].bentuk(), bahanWarna, MAKS_BLOK_RINCI);
  const meshAspal = kembar(cetak(aspal)[0].bentuk(), bahanWarna, MAKS_BLOK_TAMPIL);

  // Air dangkal di sekeliling tiap blok. Bahannya dipinjam dari laut supaya ikut berubah warna.
  const air = kembar(satukanWarna([
    [new THREE.CircleGeometry(jari + 11, 30).rotateX(-Math.PI / 2).translate(0, -1.075, 0), '#3b92a5'],
    [new THREE.CircleGeometry(jari + 5.5, 30).rotateX(-Math.PI / 2).translate(0, -1.005, 0), '#66b9bd'],
  ]), bahanKaca, MAKS_BLOK_TAMPIL);

  // Jembatan antarblok, memanjang ke arah x. Ujung jalannya ikut tersambung.
  const titian = new Perakit();
  for (let i = 0; i < 12; i++) titian.tambah(kotak(0.54, 0.16, SETENGAH_JEMBATAN * 2), i % 2 ? WARNA.kayu : '#b97a4c', -3.3 + i * 0.6, -0.07, 0);
  for (const sisi of [-SETENGAH_JEMBATAN + 0.05, SETENGAH_JEMBATAN - 0.05]) {
    titian.tambah(kotak(7, 0.12, 0.14), WARNA.kayuTua, 0, 0.85, sisi);
    for (let i = 0; i < 5; i++) titian.tambah(kotak(0.18, 1, 0.18), WARNA.kayuTua, -3.3 + i * 1.65, 0, sisi);
  }
  for (const x of [-6.2, 6.2]) titian.tambah(kotak(5.8, 0.03, 4.4), WARNA.jalan, x, 0.03, 0);
  const jembatan = kembar(titian.bentuk(), bahanWarna, MAKS_BLOK_TAMPIL * 2);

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
    const semua = [tanah, meshDasar, air, jembatan, meshUmbul, meshAspal, sinar, ...hiasan.flat()];
    for (const m of semua) m.count = 0;
    for (const b of sekitar) {
      if (b.rinci) taruh(sinar, b.x, b.z, 0, 0.15);
      if (tingkat >= 1 && b.rinci) taruh(meshUmbul, b.x, b.z);
      if (tingkat >= 2) taruh(meshAspal, b.x, b.z);
      if (nomorDiSel(b.kol + 1, b.baris) <= jumlah) taruh(jembatan, b.x + SEL_BLOK / 2, b.z + 1.9);
      if (nomorDiSel(b.kol, b.baris + 1) <= jumlah) taruh(jembatan, b.x, b.z + SEL_BLOK / 2, Math.PI / 2);
      if (b.nomor === 1) continue; // Blok 1 menyatu dengan desa, digambar di desa.js
      tanah.setColorAt(tanah.count, warna.set(WARNA_TANAH[b.nomor % WARNA_TANAH.length]));
      taruh(tanah, b.x, b.z);
      taruh(meshDasar, b.x, b.z);
      taruh(air, b.x, b.z);
      if (b.rinci) for (const m of hiasan[ragamTaman(b.nomor)]) taruh(m, b.x, b.z);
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
