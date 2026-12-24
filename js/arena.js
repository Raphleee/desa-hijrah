// arena.js: permainan di Hutan Rimba. Panahan, pacuan kuda, dan lomba renang. Hanya gambar dan gerak; menunya di ui-arena.js.

import * as THREE from 'three';
import { JALUR_KUDA, TELAGA } from './pilihan.js';
import { LEBAR_JALUR, PEMANAH, SASARAN_PANAH, jarakJalur, titikJalur } from './rimba.js';
import { ARENA } from './usaha.js';

const DEPAN_SASARAN = SASARAN_PANAH.z + 0.12;
const MULAI_ANAK = { x: PEMANAH.x + 0.1, y: 1.45, z: PEMANAH.z - 1 };
const LAMA_TERBANG = 0.42; // detik anak panah di udara
const JUMLAH_GERBANG = 6; // tiap putaran

// "bidik", "bebaskan", dan "selesai" mengatur kamera dan tokoh, lihat main.js.
export function buatArena({ scene, tokoh, lapor, bidik, bebaskan, selesai }) {
  let main = null;

  const bidikan = new THREE.Mesh(
    new THREE.RingGeometry(0.13, 0.19, 20),
    new THREE.MeshBasicMaterial({ color: '#fff6d8', depthTest: false, transparent: true }),
  );
  bidikan.renderOrder = 9;
  const garis = [[4, 0.03], [0.03, 4]].map(([l, t]) => {
    const g = new THREE.Mesh(new THREE.PlaneGeometry(l, t), new THREE.MeshBasicMaterial({ color: '#fff6d8', depthTest: false, transparent: true, opacity: 0.7 }));
    g.renderOrder = 8;
    return g;
  });
  const bahanAnak = new THREE.MeshLambertMaterial({ color: '#8a5a35' });
  const bahanBulu = new THREE.MeshLambertMaterial({ color: '#fff3da' });
  const buatAnak = () => {
    const g = new THREE.Group();
    const bulu = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.03, 0.2), bahanBulu);
    bulu.position.z = 0.95;
    const bulu2 = bulu.clone();
    bulu2.rotation.z = Math.PI / 2;
    const batang = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 1.1), bahanAnak);
    batang.position.z = 0.5;
    g.add(batang, bulu, bulu2);
    g.visible = false;
    return g;
  };
  const anak = Array.from({ length: ARENA.panah.jumlah }, buatAnak);

  // Gapura yang harus dilewati, dan bola apung di telaga.
  const gapura = new THREE.Group();
  const kuning = new THREE.MeshBasicMaterial({ color: '#ffd23f' });
  for (const x of [-1, 1]) {
    const tiang = new THREE.Mesh(new THREE.BoxGeometry(0.2, 3.2, 0.2), kuning);
    tiang.position.set(x * (LEBAR_JALUR / 2 + 0.2), 1.6, 0);
    gapura.add(tiang);
  }
  const palang = new THREE.Mesh(new THREE.BoxGeometry(LEBAR_JALUR + 0.6, 0.4, 0.22), kuning);
  palang.position.y = 3.2;
  gapura.add(palang);
  const bola = new THREE.Mesh(new THREE.IcosahedronGeometry(0.42, 1), new THREE.MeshLambertMaterial({ color: '#ff6b3d', flatShading: true, emissive: '#7a2408' }));
  // Penunjuk di tanah ke arah gerbang atau bola berikutnya.
  const penunjuk = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1, 3).rotateX(Math.PI / 2).scale(1, 0.15, 1), new THREE.MeshBasicMaterial({ color: '#ffd23f', depthTest: false, transparent: true }));
  penunjuk.renderOrder = 7;
  const semua = [bidikan, ...garis, ...anak, gapura, bola, penunjuk];
  for (const o of semua) o.visible = false;
  scene.add(...semua);

  const angin = () => Math.round((Math.random() * 2 - 1) * 3) * 0.16; // seberapa jauh anak panah terbawa ke samping

  function kabarPanah() {
    const { ke, total, tahap, angin: a, akhir } = main;
    lapor({ id: 'panah', ke: Math.min(ke + 1, ARENA.panah.jumlah), total, tahap, angin: Math.round(a / 0.16), akhir });
  }

  function gerbangKe(n) {
    const t = ((n % JUMLAH_GERBANG) / JUMLAH_GERBANG) * Math.PI * 2;
    const p = titikJalur(t);
    gapura.position.set(p.x, 0, p.z);
    gapura.rotation.y = Math.atan2(-JALUR_KUDA.rz * Math.sin(t), JALUR_KUDA.rx * Math.cos(t)) + Math.PI / 2;
    gapura.visible = true;
  }

  function bolaBaru() {
    let x = 0;
    let z = 0;
    for (let i = 0; i < 30; i++) {
      const s = Math.random() * Math.PI * 2;
      const r = Math.sqrt(Math.random()) * (TELAGA.jari - 1.3);
      x = TELAGA.x + Math.sin(s) * r;
      z = TELAGA.z + Math.cos(s) * r;
      if (z > TELAGA.z - 3 && tokoh.jarakKe({ x, z }) > 3.2) break;
    }
    bola.position.set(x, 0.3, z);
    bola.visible = true;
  }

  const kabarWaktu = () => lapor({ id: main.id, ke: main.ke, dari: main.dari, detik: main.detik, jalan: main.jalan });

  function mulai(id) {
    if (id === 'panah') {
      main = { id, ke: 0, total: 0, tahap: 'siap', t: 0, x: 0, y: 0, angin: 0, akhir: null };
      bidik(PEMANAH, SASARAN_PANAH, () => {
        if (main?.id !== 'panah') return;
        main.tahap = 'datar';
        main.angin = angin();
        kabarPanah();
      });
      kabarPanah();
      return;
    }
    main = { id, ke: 0, dari: id === 'kuda' ? JUMLAH_GERBANG * ARENA.kuda.putaran : ARENA.renang.jumlah, detik: 0, jalan: false, kabar: 0 };
    if (id === 'kuda') {
      const p = titikJalur(-0.16);
      bebaskan({ ...p, hadap: Math.PI / 2 }, 'kuda');
      gerbangKe(1);
    } else {
      bebaskan({ x: TELAGA.x + 1.5, z: TELAGA.z + TELAGA.jari - 1.6, hadap: Math.PI }, null);
      bolaBaru();
    }
    kabarWaktu();
  }

  // Ketukan pertama mengunci kiri-kanan, ketukan kedua mengunci tinggi lalu melepas anak panah.
  function lepas() {
    if (main?.id !== 'panah') return;
    if (main.tahap === 'datar') {
      main.tahap = 'tegak';
      main.t = 0;
      kabarPanah();
    } else if (main.tahap === 'tegak') {
      main.tahap = 'terbang';
      main.t = 0;
      main.kena = { x: SASARAN_PANAH.x + main.x + main.angin, y: SASARAN_PANAH.y + main.y };
      const jauh = Math.hypot(main.x + main.angin, main.y) / SASARAN_PANAH.jari;
      main.akhir = jauh >= 1 ? 0 : 10 - Math.floor(jauh * 5) * 2;
      tokoh.aturTarik(0);
      kabarPanah();
    }
  }

  function majukanPanah(dt) {
    main.t += dt;
    const { tahap, t } = main;
    const cepat = 1.9 + main.ke * 0.28;
    const luas = SASARAN_PANAH.jari * 1.35;
    if (tahap === 'datar') main.x = Math.sin(t * cepat - Math.PI / 2) * luas;
    if (tahap === 'tegak') main.y = Math.sin(t * cepat - Math.PI / 2) * luas;
    const membidik = tahap === 'datar' || tahap === 'tegak';
    if (membidik) tokoh.aturTarik(Math.min(1, tahap === 'tegak' ? 1 : t * 1.5));
    bidikan.visible = membidik;
    garis[0].visible = tahap === 'tegak';
    garis[1].visible = tahap === 'datar';
    const y = tahap === 'datar' ? 0 : main.y;
    for (const o of [bidikan, ...garis]) o.position.set(SASARAN_PANAH.x + main.x, SASARAN_PANAH.y + y, DEPAN_SASARAN);
    garis[1].position.y = SASARAN_PANAH.y;
    garis[0].position.x = SASARAN_PANAH.x;
    if (tahap !== 'terbang') return;

    const a = anak[main.ke];
    const h = Math.min(1, t / LAMA_TERBANG);
    const meleset = main.akhir === 0 && main.kena.y < 0.4; // jatuh ke tanah di depan sasaran
    const jauh = main.akhir === 0 && !meleset ? 1.12 : 1; // lewat di samping sasaran
    a.visible = true;
    a.position.set(
      MULAI_ANAK.x + (main.kena.x - MULAI_ANAK.x) * h * jauh,
      MULAI_ANAK.y + (main.kena.y - MULAI_ANAK.y) * h + Math.sin(h * Math.PI) * 0.35,
      MULAI_ANAK.z + (DEPAN_SASARAN - MULAI_ANAK.z) * h * jauh,
    );
    a.rotation.x = -Math.cos(h * Math.PI) * 0.06;
    if (h < 1 || main.dihitung === main.ke) {
      if (h === 1 && t > LAMA_TERBANG + 0.95) berikutnya();
      return;
    }
    main.dihitung = main.ke;
    main.total += main.akhir;
    if (main.akhir === 0) a.visible = meleset;
    kabarPanah();
    lapor({ id: 'panah', kena: main.akhir });
  }

  function berikutnya() {
    main.ke += 1;
    if (main.ke >= ARENA.panah.jumlah) {
      const { total } = main;
      hentikan(false);
      lapor({ id: 'panah', selesai: true, hasil: total });
      return;
    }
    Object.assign(main, { tahap: 'datar', t: 0, x: 0, y: 0, angin: angin(), akhir: null });
    kabarPanah();
  }

  function majukanWaktu(dt, bergerak, waktu) {
    if (bergerak) main.jalan = true; // waktunya mulai saat pemain bergerak
    if (main.jalan) main.detik += dt;
    const p = tokoh.grup.position;
    let sampai = false;
    if (main.id === 'kuda') {
      tokoh.aturRem(jarakJalur(p.x, p.z) > LEBAR_JALUR / 2 + 0.4 ? 0.35 : 0.72);
      sampai = tokoh.jarakKe(gapura.position) < LEBAR_JALUR / 2 + 0.7;
    } else {
      bola.position.y = 0.28 + Math.sin(waktu / 260) * 0.08;
      sampai = tokoh.jarakKe(bola.position) < 1.15;
    }
    if (sampai) {
      main.ke += 1;
      if (main.ke >= main.dari) {
        const { id, detik } = main;
        hentikan(false);
        lapor({ id, selesai: true, hasil: Math.round(detik * 10) / 10 });
        return;
      }
      if (main.id === 'kuda') gerbangKe(main.ke + 1);
      else bolaBaru();
    }
    const tuju = main.id === 'kuda' ? gapura.position : bola.position;
    const arah = Math.atan2(tuju.x - p.x, tuju.z - p.z);
    penunjuk.visible = tokoh.jarakKe(tuju) > 2.6;
    penunjuk.position.set(p.x + Math.sin(arah) * 2.3, 0.3, p.z + Math.cos(arah) * 2.3);
    penunjuk.rotation.y = arah;
    if (sampai || waktu - main.kabar > 100) {
      main.kabar = waktu;
      kabarWaktu();
    }
  }

  // "langsung" dipakai saat menu lain harus tampil sekarang juga.
  function hentikan(langsung) {
    if (!main) return;
    const { id } = main;
    main = null;
    for (const o of semua) o.visible = false;
    tokoh.aturRem(1);
    selesai(id, langsung);
  }

  return {
    mulai, lepas, hentikan,
    get id() { return main?.id ?? null; },
    // Mengembalikan true selama ada permainan.
    majukan(dt, bergerak, waktu) {
      if (!main) return false;
      if (main.id === 'panah') majukanPanah(dt);
      else majukanWaktu(dt, bergerak, waktu);
      return true;
    },
  };
}
