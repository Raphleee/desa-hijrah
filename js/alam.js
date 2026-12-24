// alam.js: langit, laut, bukit jauh, pulau kecil, dan perahu di sekeliling desa.

import * as THREE from 'three';
import { JARI_DESA, JELAJAH, RIMBA, TAMAN } from './pilihan.js';

const PERMUKAAN = -1.15; // tinggi air laut
const JARI_LANGIT = 330;
// Daratan perumahan digambar blok.js, lengkap dengan pantainya.
const PULAU = [{ x: 0, z: 0, jari: JARI_DESA }, TAMAN, JELAJAH, RIMBA];

export function buatAlam(scene) {
  const grup = new THREE.Group();
  const darat = { posisi: [], warna: [] };
  const c = new THREE.Color();
  const letak = new THREE.Matrix4();
  function tambah(tujuan, bentuk, warna, x, y, z, putar = 0) {
    const g = bentuk.index ? bentuk.toNonIndexed() : bentuk;
    g.applyMatrix4(letak.makeRotationY(putar).setPosition(x, y, z));
    c.set(warna);
    const p = g.attributes.position.array;
    for (let i = 0; i < p.length; i += 3) {
      tujuan.posisi.push(p[i], p[i + 1], p[i + 2]);
      tujuan.warna.push(c.r, c.g, c.b);
    }
  }
  const jauh = new THREE.Group(); // laut lepas dan bukit: bergeser bersama kamera, jadi tidak pernah terkejar
  function jadikan(isi, bahan, induk = grup) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(isi.posisi, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(isi.warna, 3));
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, bahan);
    m.frustumCulled = false;
    induk.add(m);
    return m;
  }

  // Langit: kubah yang selalu mengelilingi kamera.
  const bentukLangit = new THREE.SphereGeometry(JARI_LANGIT, 20, 24);
  bentukLangit.setAttribute('color', new THREE.BufferAttribute(new Float32Array(bentukLangit.attributes.position.count * 3), 3));
  const langit = new THREE.Mesh(bentukLangit, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false }));
  langit.renderOrder = -1;
  langit.frustumCulled = false;
  grup.add(langit);

  // Matahari, bulan, dan bintang. Ikut bergerak bersama langit.
  const bulatan = (jari, warna, opacity = 1) => {
    const m = new THREE.Mesh(new THREE.CircleGeometry(jari, 28), new THREE.MeshBasicMaterial({ color: warna, fog: false, depthWrite: false, transparent: opacity < 1, opacity }));
    m.renderOrder = -0.5;
    m.frustumCulled = false;
    return m;
  };
  const matahari = new THREE.Group();
  matahari.add(bulatan(26, '#ffd890', 0.3), bulatan(15, '#ffe9b8'));
  const bulan = new THREE.Group();
  bulan.add(bulatan(17, '#9fb6ea', 0.22), bulatan(9, '#f3f1df'));
  bulan.position.set(-190, 125, -190);
  bulan.lookAt(0, 0, 0);
  const letakBintang = [];
  for (let i = 0; i < 260; i++) {
    const y = 0.13 + ((i * 0.618) % 1) * 0.85;
    const r = Math.sqrt(1 - y * y);
    letakBintang.push(Math.sin(i * 2.39996) * r * 315, y * 315, Math.cos(i * 2.39996) * r * 315);
  }
  const bintang = new THREE.Points(
    new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(letakBintang, 3)),
    new THREE.PointsMaterial({ color: '#f4f6ff', size: 2.2, sizeAttenuation: false, fog: false, transparent: true, opacity: 0, depthWrite: false }),
  );
  bintang.renderOrder = -0.7;
  bintang.frustumCulled = false;
  langit.add(matahari, bulan, bintang);

  // Laut: dalam, lalu makin dangkal ke arah pantai.
  const air = { posisi: [], warna: [] };
  const lepas = { posisi: [], warna: [] };
  const bukit = { posisi: [], warna: [] };
  const cakram = (jari, sisi) => new THREE.CircleGeometry(jari, sisi).rotateX(-Math.PI / 2);
  tambah(lepas, cakram(520, 40), '#2c7a94', 10, PERMUKAAN, 25);
  PULAU.forEach((p, i) => tambah(air, cakram(p.jari + 11, 30), '#3b92a5', p.x, PERMUKAAN + 0.05 + i * 0.005, p.z));
  PULAU.forEach((p, i) => tambah(air, cakram(p.jari + 5.5, 30), '#66b9bd', p.x, PERMUKAAN + 0.12 + i * 0.005, p.z));
  const laut = jadikan(air, new THREE.MeshBasicMaterial({ vertexColors: true }));
  jadikan(lepas, laut.material, jauh);
  grup.add(jauh);

  // Pantai landai di tiap pulau.
  for (const p of PULAU) tambah(darat, new THREE.CylinderGeometry(p.jari - 0.3, p.jari + 2.7, 1.1, 34, 1, true), '#e8cf9a', p.x, -0.85, p.z);

  // Bukit di kejauhan. Letaknya tidak rata supaya terlihat alami.
  for (let i = 0; i < 17; i++) {
    const s = (i / 17) * Math.PI * 2 + (i % 3) * 0.09;
    if (Math.sin(s) < -0.84) continue; // barat dibiarkan laut lepas, tempat matahari terbenam
    const r = 215 + (i % 4) * 14;
    const besar = 26 + ((i * 7) % 5) * 7;
    const x = 10 + Math.sin(s) * r;
    const z = 25 + Math.cos(s) * r;
    tambah(bukit, new THREE.ConeGeometry(besar, besar * 0.85, 7), i % 2 ? '#5d8a72' : '#6b9478', x, PERMUKAAN + besar * 0.42, z, i);
    tambah(bukit, new THREE.ConeGeometry(besar * 0.7, besar * 0.5, 6), '#7aa07c', x + besar * 0.8, PERMUKAAN + besar * 0.25, z + 6, i * 2);
  }
  // Pulau kecil dengan pohon kelapa. Letaknya di utara daratan perumahan.
  for (const [x, z, j] of [[-104, 22, 5], [-104, -46, 7], [44, -56, 6], [106, 14, 5.5], [82, -30, 4.5]]) {
    tambah(darat, new THREE.CylinderGeometry(j, j + 2, 1, 14), '#e8cf9a', x, PERMUKAAN + 0.4, z);
    tambah(darat, new THREE.CylinderGeometry(j * 0.62, j * 0.8, 0.6, 11), '#7fa957', x, PERMUKAAN + 1.1, z);
    for (const [dx, dz, t] of [[-1, 0.4, 4.4], [1.2, -0.5, 3.5]]) {
      tambah(darat, new THREE.CylinderGeometry(0.12, 0.2, t, 5), '#8a6242', x + dx, PERMUKAAN + 1.2 + t / 2, z + dz);
      for (let i = 0; i < 6; i++) {
        const daun = new THREE.ConeGeometry(0.42, 2, 3).scale(1, 1, 0.35).rotateX(1.95).translate(0, -0.15, 0.95);
        tambah(darat, daun, '#4f9159', x + dx, PERMUKAAN + 1.3 + t, z + dz, i * 1.047);
      }
    }
  }
  const bahanDarat = new THREE.MeshLambertMaterial({ vertexColors: true });
  jadikan(darat, bahanDarat);
  jadikan(bukit, bahanDarat, jauh);

  // Perahu nelayan yang mengapung pelan.
  const perahu = [[-42, 20, 0.7], [24, 34.5, 2.2], [40, -34, 4]].map(([x, z, putar]) => {
    const isi = { posisi: [], warna: [] };
    tambah(isi, new THREE.CylinderGeometry(1, 0.6, 0.7, 6).scale(0.8, 1, 2.4), '#a86b40', 0, 0.2, 0);
    tambah(isi, new THREE.CylinderGeometry(0.06, 0.08, 3.2, 5), '#70452c', 0, 2, 0.2);
    const layar = new THREE.BufferGeometry();
    layar.setAttribute('position', new THREE.Float32BufferAttribute([0, 0.9, 0.3, 0, 0.9, 2.1, 0, 3.5, 0.3, 0, 0.9, 2.1, 0, 0.9, 0.3, 0, 3.5, 0.3], 3));
    tambah(isi, layar, '#fff3da', 0, 0, 0);
    const m = jadikan(isi, new THREE.MeshLambertMaterial({ vertexColors: true }));
    m.position.set(x, PERMUKAAN, z);
    m.rotation.y = putar;
    return m;
  });

  // Garis ombak kecil.
  const JUMLAH_OMBAK = 70;
  const ombak = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(2.6, 0.16).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: '#d5eef0', transparent: true, opacity: 0.55, depthWrite: false }),
    JUMLAH_OMBAK,
  );
  ombak.frustumCulled = false;
  let n = 0;
  for (let i = 0; n < JUMLAH_OMBAK && i < 600; i++) {
    const s = i * 2.39996;
    const r = 38 + ((i * 37) % 90);
    const x = 10 + Math.sin(s) * r;
    const z = 22 + Math.cos(s) * r;
    if (z > 34 || PULAU.some((p) => Math.hypot(x - p.x, z - p.z) < p.jari + 5)) continue; // di z > 34 bisa muncul blok baru
    ombak.setMatrixAt(n, letak.makeRotationY(0.35 + (i % 5) * 0.06).setPosition(x, PERMUKAAN + 0.2, z));
    n += 1;
  }
  ombak.count = n;
  grup.add(ombak);

  const kabut = new THREE.Fog('#f3d3a4', 175, 325); // laut menyatu dengan ufuk
  scene.fog = kabut;
  scene.add(grup);

  return {
    // w: suasana menurut jam desa, dari waktu.js.
    aturWaktu(w) {
      const { atas, tengah, ufuk } = w;
      const { position, color } = bentukLangit.attributes;
      for (let i = 0; i < position.count; i++) {
        const y = Math.max(0, position.getY(i) / JARI_LANGIT);
        if (y < 0.28) c.lerpColors(ufuk, tengah, y / 0.28);
        else c.lerpColors(tengah, atas, Math.min(1, (y - 0.28) / 0.45));
        color.setXYZ(i, c.r, c.g, c.b);
      }
      color.needsUpdate = true;
      kabut.color.copy(ufuk);
      laut.material.color.copy(w.laut);
      ombak.material.color.set('#d5eef0').multiplyScalar(1 - w.malam * 0.5);
      matahari.position.fromArray(w.matahari).setLength(300);
      matahari.lookAt(langit.position);
      matahari.visible = w.matahari[1] > -0.12;
      bulan.visible = w.malam > 0.45;
      bintang.visible = w.malam > 0.4;
      bintang.material.opacity = Math.max(0, w.malam - 0.4) * 1.5;
    },
    bahanAir: laut.material,
    ikutiKamera(posisi) {
      langit.position.copy(posisi);
      jauh.position.set(Math.sign(posisi.x) * Math.max(0, Math.abs(posisi.x) - 20), 0, Math.max(0, posisi.z - 100));
    },
    suasana(waktu) {
      const d = waktu / 1000;
      ombak.position.x = Math.sin(d * 0.35) * 1.6;
      ombak.material.opacity = 0.42 + Math.sin(d * 0.7) * 0.14;
      perahu.forEach((p, i) => {
        p.position.y = PERMUKAAN + Math.sin(d * 0.9 + i * 2) * 0.12;
        p.rotation.z = Math.sin(d * 0.7 + i) * 0.05;
      });
    },
  };
}
