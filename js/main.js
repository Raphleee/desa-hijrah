// main.js: titik awal. Memuat data, menyiapkan dunia 3D, lalu menyambungkannya ke menu.

import { buatProgres } from './progres.js';
import { buatUI, muatData } from './ui.js';
import {
  JELAJAH, PUSAT_KOTA, RAYA_DESA, RIMBA, TAMAN, WARGA, WARNA_ATAP, airDi, blokDi, diDarat, diJelajah, diPerumahan, diRimba, letakBlok, namaBlok, nomorRumah,
} from './pilihan.js';
import { garisBis, halteDekat, halteDi, ruteBis, titikDiGaris } from './rute.js';
import { buatTetangga } from './tetangga.js';
import { GERAK_KERJA, GERAK_PANAH } from './usaha.js';

const JARAK_MIN = 9;
const JARAK_MAKS = 165;
// Tiga cara melihat desa. Pilihannya diingat di perangkat ini.
const CARA_PANDANG = [
  { id: 'atas', nama: 'Kamera dari atas' },
  { id: 'belakang', nama: 'Kamera dari belakang tokoh' },
  { id: 'mata', nama: 'Kamera dari mata tokoh' },
];
const KUNCI_KAMERA = 'desa-hijrah-kamera-v1';
const BIDANG = 42; // lebar pandang kamera dari atas, dalam derajat
const BATAS_GESER = 32; // titik pandang tidak boleh lebih jauh dari ini dari pusat desa

// Arah dan jarak kamera saat mendekati tiap tempat.
const SUDUT = {
  gerbang: { arah: 0.12, tinggi: 1.24, jarak: 21, y: 2.6 },
  masjid: { arah: 0.3, tinggi: 1.2, jarak: 30, y: 4 },
  cerita: { arah: 0.55, tinggi: 1.14, jarak: 21, y: 2.2 },
  kebun: { arah: 0.1, tinggi: 0.95, jarak: 20, y: 0.8 },
  balai: { arah: 0.5, tinggi: 1.08, jarak: 17, y: 1.8 },
  pasar: { arah: 0.5, tinggi: 1.08, jarak: 15, y: 1.5 },
  papan: { arah: 0.3, tinggi: 1.12, jarak: 12, y: 1.4 },
  proyek: { arah: 0.3, tinggi: 0.95, jarak: 24, y: 0.8 },
  bengkel: { arah: 0.45, tinggi: 1.1, jarak: 15, y: 1.5 },
  hutan: { arah: 0.7, tinggi: 1.08, jarak: 17, y: 1.6 },
  tambang: { arah: 0.3, tinggi: 1.1, jarak: 15, y: 1.5 },
  dermaga: { arah: 0.2, tinggi: 0.95, jarak: 22, y: 0.8 },
  sawah: { arah: 0.2, tinggi: 0.95, jarak: 17, y: 0.6 },
  gua: { arah: 0.2, tinggi: 1.15, jarak: 15, y: 1.6 },
  karang: { arah: 0.2, tinggi: 0.9, jarak: 13, y: 0.5 },
  perahu: { arah: 0.3, tinggi: 1, jarak: 20, y: 0.8 },
  telaga: { arah: 0.1, tinggi: 1.12, jarak: 22, y: 1.8 },
  pacuan: { arah: 0.15, tinggi: 0.9, jarak: 24, y: 0.8 },
  panahan: { arah: 0.35, tinggi: 1.1, jarak: 17, y: 1.5 },
  kebunbuah: { arah: 0.3, tinggi: 1, jarak: 19, y: 1.2 },
  kemah: { arah: 1.32, tinggi: 1.24, jarak: 13, y: 1.2 },
  rumah: { arah: 0.42, tinggi: 1.1, jarak: 16, y: 1.8 },
  tokoh: { arah: 0.42, tinggi: 1.2, jarak: 7, y: 0.95 },
  kampung: { arah: 0.42, tinggi: 1.12, jarak: 14, y: 1.4 },
  kota: { arah: 0.42, tinggi: 1.05, jarak: 26, y: 2 },
  studio: { arah: 0.2, tinggi: 1.22, jarak: 16, y: 3.4 },
  halte: { arah: 0.42, tinggi: 1.1, jarak: 14, y: 1.2 },
  musala: { arah: 0.42, tinggi: 1.1, jarak: 15, y: 1.8 },
  warga: { arah: 0.42, tinggi: 1.12, jarak: 13, y: 1.4 },
};

const JAUH_BIS = 90; // ke tujuan yang lebih jauh dari ini tokoh naik bis, supaya tidak perlu berjalan lama

async function buatDunia(kanvas, wadahLabel, saatSampai, saatMajuTugas, saatAntar, saatPindahBlok, saatArena, saatPetik) {
  // Dimuat di sini, bukan di atas berkas. Kalau gagal, menu versi daftar tetap jalan.
  const [THREE, { MapControls }, { buatDesa }, { buatTokoh }, { buatKerumunan }, { buatAlam }, { buatRuang }, { buatArena }, { jamDesa, suasanaJam }] = await Promise.all([
    import('three'),
    import('../lib/MapControls.js'),
    import('./desa.js'),
    import('./tokoh.js'),
    import('./orang.js'),
    import('./alam.js'),
    import('./ruang.js'),
    import('./arena.js'),
    import('./waktu.js'),
  ]);

  const tenang = window.matchMedia('(prefers-reduced-motion: reduce)');
  const renderer = new THREE.WebGLRenderer({ canvas: kanvas, antialias: true, alpha: true });
  let kerapatan = Math.min(window.devicePixelRatio, 1.5); // layar HP bisa 3x, dibatasi agar ringan
  renderer.setPixelRatio(kerapatan);

  const scene = new THREE.Scene();
  const langit = new THREE.HemisphereLight('#dcecf5', '#8f7a55', 2);
  const matahari = new THREE.DirectionalLight('#ffd9a0', 2.4);
  matahari.position.set(-20, 26, 16);
  const desa = buatDesa();
  const tokoh = buatTokoh(desa.rintangan);
  const alam = buatAlam(scene);
  desa.pakaiAir(alam.bahanAir);

  const penanda = new THREE.Mesh(
    new THREE.RingGeometry(0.38, 0.55, 24).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: '#fff3c9', transparent: true, opacity: 0.9, depthWrite: false }),
  );
  penanda.visible = false;
  // Panah di atas kepala, hanya tampil saat tokoh tertutup bangunan. Selalu tembus pandang.
  const panah = new THREE.Mesh(
    new THREE.ConeGeometry(0.42, 0.75, 4).rotateX(Math.PI),
    new THREE.MeshBasicMaterial({ color: '#ffd27a', depthTest: false, depthWrite: false, transparent: true }),
  );
  panah.renderOrder = 10;
  panah.visible = false;
  scene.add(langit, matahari, desa.grup, tokoh.grup, penanda, panah);

  const kamera = new THREE.PerspectiveCamera(BIDANG, 1, 1, 345);

  // MapControls: satu jari menggeser, dua jari memperbesar dan memutar.
  const kontrol = new MapControls(kamera, kanvas);
  kontrol.enableDamping = true;
  kontrol.dampingFactor = 0.1;
  kontrol.minDistance = JARAK_MIN;
  kontrol.maxDistance = JARAK_MAKS;
  kontrol.minPolarAngle = 0.35;
  kontrol.maxPolarAngle = 1.25; // kamera tidak bisa masuk ke bawah tanah

  let ruang = null; // bagian dalam rumah, dibuat saat pertama kali masuk
  const diRuang = () => Boolean(ruang?.aktif);
  let leluasa = true; // false selama popup terbuka atau di dalam rumah
  let pandangJauh = false; // sedang melihat seluruh desa
  let cara = 'atas';
  try {
    cara = CARA_PANDANG.find((c) => c.id === localStorage.getItem(KUNCI_KAMERA))?.id ?? 'atas';
  } catch { /* penyimpanan diblokir: mulai dari atas */ }
  let paksaAtas = false; // lomba selalu dilihat dari atas
  const dariAtas = () => cara === 'atas' || pandangJauh || paksaAtas;
  function aturLeluasa(nilai) {
    leluasa = nilai && !diRuang();
    kontrol.enabled = leluasa && dariAtas();
    document.body.classList.toggle('kamera-mata', !dariAtas() && cara === 'mata');
  }

  let perluGambar = true;
  const mintaGambar = () => { perluGambar = true; };
  kontrol.addEventListener('change', mintaGambar);

  const tegak = () => window.innerWidth < 800;

  /* ---------- Papan nama yang mengikuti bangunan ---------- */

  const NAMA = { gerbang: 'Gerbang', masjid: 'Masjid', cerita: 'Rumah Cerita', kebun: 'Kebun', balai: 'Balai Warga', pasar: 'Pasar', papan: 'Papan Kabar', proyek: 'Proyek Bersama', rimba: 'Hutan Rimba', kampung: 'Perumahan Warga' };
  const titik = new THREE.Vector3();
  function buatLabel(teks, k, saatKlik) {
    const tombol = document.createElement('button');
    tombol.type = 'button';
    tombol.className = 'label';
    const isi = document.createElement('span');
    isi.textContent = teks;
    tombol.append(isi);
    tombol.addEventListener('click', saatKlik);
    wadahLabel.append(tombol);
    return { tombol, isi, k, lebar: tombol.offsetWidth, aktif: true };
  }
  const label = Object.entries(NAMA).map(([id, teks]) => buatLabel(teks, desa.tempat[id], () => kunjungi(id)));
  // Dari desa, papan perumahan berada di atas jembatan supaya jalannya ketahuan.
  const labelKampung = label.at(-1);
  const labelRimba = label.at(-2);
  const DI_JEMBATAN = { x: 0, z: 37, tinggi: 1.6 };
  // Papan tempat kerja hanya tampil di sekitar tokoh, supaya layar HP tidak penuh.
  const NAMA_KERJA = {
    bengkel: 'Bengkel', sawah: 'Sawah', hutan: 'Hutan Kayu', tambang: 'Tambang', dermaga: 'Dermaga', gua: 'Gua Teka-teki', karang: 'Pantai Mutiara', perahu: 'Perahu',
    telaga: 'Air Terjun', pacuan: 'Lintasan Kuda', panahan: 'Panahan', kebunbuah: 'Kebun Buah', kemah: 'Perkemahan',
  };
  const labelKerja = Object.entries(NAMA_KERJA).map(([id, teks]) => buatLabel(teks, desa.tempat[id], () => kunjungi(id)));
  label.push(...labelKerja);
  // Satu papan khusus yang menunjuk warga atau barang pada tugas hari ini.
  const labelTugas = buatLabel('', { x: 0, z: 0, tinggi: 0 }, () => kunjungi(tujuanTugas()));
  labelTugas.tombol.classList.add('label-tugas');
  labelTugas.aktif = false;
  // Tujuan pesanan yang sedang diantar kurir.
  const labelKurir = buatLabel('', { x: 0, z: 0, tinggi: 0 }, () => kunjungi(kurir.ke));
  labelKurir.tombol.classList.add('label-tugas');
  labelKurir.aktif = false;
  label.push(labelTugas, labelKurir);
  // Nama rumah tetangga hanya tampil saat tokoh sudah dekat. Rumah sendiri terlihat dari seluruh perumahan.
  // Papannya dipakai bergantian, jadi jumlahnya tetap sedikit walau rumahnya seribu.
  const papanBergantian = (jumlah) => Array.from({ length: jumlah }, () => {
    const l = buatLabel('', { x: 0, z: 0, tinggi: 0 }, () => kunjungi(l.id));
    l.aktif = false;
    l.id = null;
    return l;
  });
  const labelTetangga = papanBergantian(12);
  const labelBlok = papanBergantian(8);
  for (const l of labelBlok) l.tombol.classList.add('label-blok');
  label.push(...labelTetangga, ...labelBlok);

  // tujuan: daftar { id, teks } yang harus tampil sekarang.
  function bagikanPapan(papan, tujuan) {
    const perlu = new Map(tujuan.map((t) => [t.id, t.teks]));
    for (const l of papan) if (!perlu.has(l.id)) { l.id = null; l.aktif = false; }
    for (const [id, teks] of perlu) {
      const l = papan.find((p) => p.id === id) ?? papan.find((p) => p.id === null);
      if (!l) break;
      l.id = id;
      l.k = desa.tempat[id];
      l.aktif = true;
      if (l.isi.textContent === teks) continue;
      l.isi.textContent = teks;
      l.lebar = l.tombol.offsetWidth || l.lebar;
    }
  }

  let jumlahBlok = 1; // blok yang tampil di layar ini
  let blokServer = 1; // blok yang benar-benar ada. Berbeda hanya saat admin mencoba desa ramai
  let blokSini = 1;
  let isiBlok = new Map(); // nomor blok -> jumlah rumah yang diketahui

  function perbaruiPapanRumah() {
    const { x, z } = tokoh.grup.position;
    const dekat = desa.rumahTampil
      .filter((k) => k.r.nama && (Math.hypot(k.x - x, k.z - z) < 9 || (k.r.milikku && diPerumahan(x, z))))
      .map((k) => ({ id: `tetangga${k.no}`, teks: k.r.milikku ? `${k.r.nama} (kamu)` : k.r.nama }));
    bagikanPapan(labelTetangga, dekat);
    const blokLain = [];
    if (diPerumahan(x, z)) {
      for (let n = PUSAT_KOTA; n <= jumlahBlok; n++) {
        const b = letakBlok(n);
        if (n === blokSini || Math.hypot(b.x - x, b.z - z) > 66) continue;
        blokLain.push({ id: `blok${n}`, teks: n === PUSAT_KOTA ? 'Pusat Kota' : `Blok ${namaBlok(n)}${isiBlok.has(n) ? ` · ${isiBlok.get(n)} rumah` : ''}` });
      }
    }
    // Halte dan musala cukup ditandai saat sudah dekat.
    for (const [id, teks] of [[halteDi(halteDekat({ x, z }, jumlahBlok)).id, 'Halte bis'], [`musala${blokSini}`, blokSini === PUSAT_KOTA ? 'Masjid Kota' : 'Musala'], ...(blokSini === PUSAT_KOTA ? [['studio', 'Studio Quran Bercerita']] : [])]) {
      const k = desa.tempat[id];
      if (k && Math.hypot(k.x - x, k.z - z) < 26) blokLain.unshift({ id, teks });
    }
    bagikanPapan(labelBlok, blokLain.slice(0, labelBlok.length));
  }

  // Tokoh masuk ke blok lain: yang digambar rinci ikut berpindah.
  function periksaBlok() {
    const { x, z } = tokoh.grup.position;
    const n = diPerumahan(x, z) ? blokDi(x, z, jumlahBlok) : 1;
    if (n === blokSini) return;
    blokSini = n;
    desa.aturPusat(n);
    if (!naik) saatPindahBlok(n);
    mintaGambar();
  }
  const orang = buatKerumunan(scene, (...isi) => {
    const l = buatLabel(...isi);
    label.push(l);
    return l;
  }, (l) => {
    l.tombol.remove();
    label.splice(label.indexOf(l), 1);
  }, (id) => temui(id), Object.fromEntries(Object.entries(GERAK_KERJA).map(([id, gerak]) => [gerak, desa.kerja[id].hadap])));
  const TINGGI_LABEL = 30;

  function perbaruiLabel() {
    const terpasang = [];
    labelKampung.k = tokoh.grup.position.z > 38 ? desa.tempat.kampung : DI_JEMBATAN;
    perbaruiPapanRumah();
    labelRimba.aktif = !diRimba(tokoh.grup.position.x, tokoh.grup.position.z);
    for (const l of labelKerja) l.aktif = !pandangJauh && tokoh.jarakKe(l.k) < 19;
    for (const l of label) {
      if (l.orang) l.aktif = !pandangJauh && tokoh.jarakKe(l.k) < 26;
      const kejauhan = !dariAtas() && l !== labelTugas && l !== labelKurir && tokoh.jarakKe(l.k) > (labelBlok.includes(l) ? 66 : 30);
      titik.set(l.k.x, l.k.tinggi, l.k.z).project(kamera);
      const y = (1 - titik.y) / 2 * window.innerHeight;
      // Papan di balik judul halaman (120 px teratas) disembunyikan.
      const terlihat = l.aktif && !kejauhan && Math.abs(titik.x) < 1.05 && y > 120 && y < window.innerHeight && titik.z < 1;
      l.tombol.style.visibility = terlihat ? '' : 'hidden';
      if (!terlihat) continue;
      // Jaga agar papan tidak keluar dari tepi layar.
      const tepi = l.lebar / 2 + 4;
      const x = Math.min(window.innerWidth - tepi, Math.max(tepi, (titik.x + 1) / 2 * window.innerWidth));
      terpasang.push({ l, x, y });
    }
    // Dari yang paling bawah: papan yang bertumpuk dinaikkan.
    terpasang.sort((a, b) => b.y - a.y);
    terpasang.forEach((a, i) => {
      for (const b of terpasang.slice(0, i)) {
        const tumpuk = Math.abs(a.x - b.x) < (a.l.lebar + b.l.lebar) / 2 && Math.abs(a.y - b.y) < TINGGI_LABEL;
        if (tumpuk) a.y = b.y - TINGGI_LABEL;
      }
      a.l.tombol.style.transform = `translate(${a.x.toFixed(1)}px, ${a.y.toFixed(1)}px) translate(-50%, -100%)`;
    });
  }

  /* ---------- Kamera ---------- */

  let terbang = null;
  let turKe = 0; // nomor tur perayaan yang sedang berjalan
  let ikuti = true; // kamera mengikuti tokoh
  // Menggeser gambar agar bangunan tidak tertutup popup (nilai 0 sampai 1 dari layar).
  const geser = { x: 0, y: 0 };

  function pasangGeser() {
    const l = window.innerWidth;
    const t = window.innerHeight;
    if (geser.x || geser.y) kamera.setViewOffset(l, t, geser.x * l, geser.y * t, l, t);
    else kamera.clearViewOffset();
  }

  function keadaanKamera() {
    const s = new THREE.Spherical().setFromVector3(kamera.position.clone().sub(kontrol.target));
    return { pusat: kontrol.target.clone(), jarak: s.radius, tinggi: s.phi, arah: s.theta, gx: geser.x, gy: geser.y, bidang: kamera.fov };
  }

  function pasangKamera(k) {
    kontrol.target.copy(k.pusat);
    kamera.position.setFromSphericalCoords(k.jarak, k.tinggi, k.arah).add(k.pusat);
    geser.x = k.gx;
    geser.y = k.gy;
    const bidang = k.bidang ?? BIDANG;
    const dekat = bidang > BIDANG + 1 ? 0.15 : 1;
    if (kamera.fov !== bidang || kamera.near !== dekat) {
      kamera.fov = bidang;
      kamera.near = dekat;
      kamera.updateProjectionMatrix();
    }
    pasangGeser();
    kamera.lookAt(k.pusat);
    kamera.updateMatrixWorld();
    mintaGambar();
  }

  // Habiskan sisa ayunan dari geseran terakhir, supaya kamera tidak hanyut lagi.
  function hentikanAyunan() {
    if (kamera.position.distanceTo(kontrol.target) < 7) return; // kamera dekat tidak memakai kontrol peta
    kontrol.enableDamping = false;
    kontrol.update();
    kontrol.enableDamping = true;
  }

  function terbangKe(tujuan, lama = 1100) {
    hentikanAyunan();
    const dari = keadaanKamera();
    // Pilih putaran terpendek.
    dari.arah = tujuan.arah + Math.atan2(Math.sin(dari.arah - tujuan.arah), Math.cos(dari.arah - tujuan.arah));
    if (tenang.matches) lama = 1;
    terbang = { dari, tujuan, lama, mulai: null };
  }

  function majukanTerbang(waktu) {
    if (!terbang) return;
    terbang.mulai ??= waktu;
    const { dari, tujuan, lama, mulai } = terbang;
    // Tokoh bisa saja sedang berjalan, jadi tujuannya ikut bergerak.
    if (tujuan.keTokoh && dariAtas()) tujuan.pusat.set(tokoh.grup.position.x, 1, tokoh.grup.position.z);
    else if (tujuan.keTokoh) Object.assign(tujuan, sudutTokoh());
    const t = Math.min(1, (waktu - mulai) / lama);
    const e = t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
    const antara = (a, b) => a + (b - a) * e;
    pasangKamera({
      pusat: dari.pusat.clone().lerp(tujuan.pusat, e),
      jarak: antara(dari.jarak, tujuan.jarak),
      tinggi: antara(dari.tinggi, tujuan.tinggi),
      arah: antara(dari.arah, tujuan.arah),
      gx: antara(dari.gx, tujuan.gx),
      gy: antara(dari.gy, tujuan.gy),
      bidang: antara(dari.bidang, tujuan.bidang ?? BIDANG),
    });
    if (t === 1) terbang = null;
  }

  function rumahKamera() {
    // Layar tegak lebih sempit, jadi kamera berada lebih jauh.
    const sempit = kamera.aspect < 0.8;
    if (diJelajah(tokoh.grup.position.x, tokoh.grup.position.z)) {
      return { pusat: new THREE.Vector3(JELAJAH.x, 0, JELAJAH.z), jarak: sempit ? 52 : 34, tinggi: 0.9, arah: 0.42, gx: 0, gy: 0 };
    }
    if (diRimba(tokoh.grup.position.x, tokoh.grup.position.z)) {
      return { pusat: new THREE.Vector3(RIMBA.x, 0, RIMBA.z), jarak: sempit ? 104 : 60, tinggi: 0.9, arah: 0.3, gx: 0, gy: 0 };
    }
    if (tokoh.grup.position.z > 38) {
      // Kalau sudah ada beberapa blok, blok tetangganya ikut terlihat.
      const b = letakBlok(blokSini);
      const jarak = jumlahBlok > 1 ? (sempit ? 150 : 96) : (sempit ? 88 : 50);
      const dekat = desa.blokSekitar;
      const tengah = (sumbu) => (b[sumbu] + dekat.reduce((n, d) => n + d[sumbu], 0) / dekat.length) / 2;
      return { pusat: new THREE.Vector3(tengah('x'), 0, tengah('z')), jarak, tinggi: 0.9, arah: 0.42, gx: 0, gy: 0 };
    }
    return { pusat: new THREE.Vector3(0, 0, sempit ? 0 : 1), jarak: sempit ? 138 : 78, tinggi: 0.98, arah: 0.42, gx: 0, gy: 0 };
  }

  /* ---------- Kamera dari belakang dan dari mata tokoh ---------- */

  const lihat = { arah: 0.42, belakang: 1.27, mata: 1.6, jarak: 6, lapang: 6, disentuh: 0 };
  let tapakLalu = '';

  // Ruang kosong di belakang tokoh sebelum tertutup pohon atau rumah.
  function jarakLapang(x, z) {
    const ux = Math.sin(lihat.arah);
    const uz = Math.cos(lihat.arah);
    const rumahIsi = desa.rumahTampil.map((k) => ({ x: k.x, z: k.z, jari: 2 }));
    let hasil = 12;
    for (const r of [...desa.tinggi, ...rumahIsi]) {
      const dx = r.x - x;
      const dz = r.z - z;
      const maju = dx * ux + dz * uz;
      const samping2 = dx * dx + dz * dz - maju * maju;
      if (maju <= 0 || samping2 >= r.jari * r.jari || Math.hypot(dx, dz) <= r.jari) continue;
      hasil = Math.min(hasil, maju - Math.sqrt(r.jari * r.jari - samping2) - 0.3);
    }
    return hasil;
  }

  function sudutDekat() {
    const { x, z } = tokoh.grup.position;
    const bidang = kamera.aspect < 0.8 ? 66 : 56;
    if (cara === 'belakang') {
      // Kalau di belakang ada rumah, kamera mendekat dulu, lalu naik sedikit.
      const jarak = THREE.MathUtils.clamp(lihat.lapang, 3.4, lihat.jarak);
      const tinggi = Math.min(lihat.belakang, Math.max(0.95, Math.asin(Math.min(1, lihat.lapang / jarak))));
      return { pusat: new THREE.Vector3(x, 1.65 + tokoh.naikan, z), jarak, tinggi, arah: lihat.arah, gx: 0, gy: 0, bidang, keTokoh: true };
    }
    // Titik pandang ditaruh satu langkah di depan mata.
    const mendatar = Math.sin(lihat.mata);
    return {
      pusat: new THREE.Vector3(x - Math.sin(lihat.arah) * mendatar, 1.55 + tokoh.naikan - Math.cos(lihat.mata), z - Math.cos(lihat.arah) * mendatar),
      jarak: 1, tinggi: lihat.mata, arah: lihat.arah, gx: 0, gy: 0, bidang, keTokoh: true,
    };
  }

  // Kamera berputar pelan mengikuti arah jalan, kecuali baru saja diputar dengan jari.
  function ikutiDekat(dt, waktu, berjalan) {
    const kemudi = tuas.x + (ditekan.has('ArrowRight') || ditekan.has('KeyD') ? 1 : 0) - (ditekan.has('ArrowLeft') || ditekan.has('KeyA') ? 1 : 0);
    if (kemudi) lihat.arah -= kemudi * dt * 1.7;
    else if (berjalan && !ditekan.size && tuas.jari === null && waktu - lihat.disentuh > 900) {
      const tuju = tokoh.grup.rotation.y + Math.PI;
      lihat.arah += Math.atan2(Math.sin(tuju - lihat.arah), Math.cos(tuju - lihat.arah)) * Math.min(1, dt * 2.6);
    }
    if (!ikuti) return;
    const { x, z } = tokoh.grup.position;
    const selisih = jarakLapang(x, z) - lihat.lapang;
    lihat.lapang += Math.abs(selisih) < 0.02 ? selisih : selisih * Math.min(1, dt * 5);
    const tapak = [cara, x, z, lihat.arah, lihat[cara], lihat.jarak, lihat.lapang, kamera.aspect, tokoh.naikan].join();
    if (tapak === tapakLalu) return;
    tapakLalu = tapak;
    pasangKamera(sudutDekat());
  }

  function sudutTokoh() {
    if (!dariAtas()) return sudutDekat();
    const { x, z } = tokoh.grup.position;
    const sempit = kamera.aspect < 0.8;
    return { pusat: new THREE.Vector3(x, 1, z), jarak: sempit ? 34 : 27, tinggi: 0.96, arah: 0.42, gx: 0, gy: 0, keTokoh: true };
  }

  const pandanganUtama = () => (pandangJauh ? rumahKamera() : sudutTokoh());

  function ikutiTokoh(dt) {
    if (!ikuti || pandangJauh) return;
    const dx = tokoh.grup.position.x - kontrol.target.x;
    const dz = tokoh.grup.position.z - kontrol.target.z;
    if (Math.hypot(dx, dz) < 0.03) return;
    const e = Math.min(1, dt * 4);
    for (const v of [kontrol.target, kamera.position]) {
      v.x += dx * e;
      v.z += dz * e;
    }
    kamera.updateMatrixWorld();
    mintaGambar();
  }

  function sudutTempat(id, denganPopup) {
    const s = SUDUT[id] ?? SUDUT[/^(halte|musala)/.exec(id)?.[0]] ?? (id === 'blok0' ? SUDUT.kota : null) ?? (id.startsWith('tetangga') ? SUDUT.rumah : SUDUT.warga);
    const k = id === 'tokoh' ? tokoh.grup.position : desa.tempat[id];
    const sempit = tegak();
    return {
      pusat: new THREE.Vector3(k.x, s.y, k.z),
      jarak: s.jarak * (sempit ? 1.55 : 1.1),
      tinggi: s.tinggi,
      arah: s.arah,
      gx: denganPopup && !sempit ? 0.17 : 0,
      gy: denganPopup && sempit ? 0.31 : 0,
    };
  }

  function batasiGeser() {
    const t = kontrol.target;
    if (diDarat(t.x, t.z, 2, jumlahBlok) || ((Math.abs(t.x) < 4 || Math.abs(t.x - RAYA_DESA) < 4) && t.z > 26 && t.z < 46) || (Math.abs(t.z - TAMAN.z) < 4 && t.x > 28 && t.x < 46)
      || diRimba(t.x, t.z) || (Math.abs(t.z - RIMBA.z) < 4 && t.x < -28 && t.x > -46)) return;
    if (t.z > 40) { // tepi daratan kota berupa garis lurus: cari titik darat terdekat
      for (let r = 0.25; r < 90; r += r < 3 ? 0.25 : 1.5) {
        for (let i = 0; i < 32; i++) {
          const dx = Math.sin(i * 0.19635) * r;
          const dz = Math.cos(i * 0.19635) * r;
          if (!diDarat(t.x + dx, t.z + dz, 2, jumlahBlok)) continue;
          geserPandang(dx, dz);
          return;
        }
      }
      return;
    }
    // Kembali ke pulau yang paling dekat.
    const pulau = [{ x: 0, z: 0, jari: BATAS_GESER }, ...[TAMAN, JELAJAH, RIMBA].map((p) => ({ ...p, jari: p.jari - 2 }))]
      .map((p) => ({ ...p, jauh: Math.hypot(t.x - p.x, t.z - p.z) - p.jari }))
      .reduce((a, b) => (b.jauh < a.jauh ? b : a));
    const jauh = Math.hypot(t.x - pulau.x, t.z - pulau.z);
    if (jauh <= pulau.jari) return;
    geserPandang((t.x - pulau.x) * (pulau.jari / jauh - 1), (t.z - pulau.z) * (pulau.jari / jauh - 1));
  }

  // Titik pandang dan kamera digeser bersama agar sudutnya tidak berubah.
  function geserPandang(dx, dz) {
    for (const v of [kontrol.target, kamera.position]) {
      v.x += dx;
      v.z += dz;
    }
    kamera.updateMatrixWorld();
    mintaGambar();
  }

  function zoom(faktor) {
    if (!dariAtas()) {
      lihat.jarak = THREE.MathUtils.clamp(lihat.jarak * faktor, 3, 10);
      return;
    }
    const k = keadaanKamera();
    // Tekan berkali-kali: lanjutkan dari tujuan sebelumnya, bukan dari tengah jalan.
    const dasar = terbang ? { ...terbang.tujuan, pusat: terbang.tujuan.pusat.clone() } : k;
    terbangKe({ ...dasar, jarak: THREE.MathUtils.clamp(dasar.jarak * faktor, JARAK_MIN, JARAK_MAKS) }, 260);
  }

  function sesuaikanUkuran() {
    kamera.aspect = window.innerWidth / window.innerHeight;
    pasangGeser();
    kamera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    if (diRuang()) ruang.ukuran();
    for (const l of label) l.lebar = l.tombol.offsetWidth || l.lebar;
    mintaGambar();
  }

  /* ---------- Berjalan ---------- */

  let menuju = null; // tempat yang sedang didatangi tokoh

  function jalanKe(x, z, saatTiba) {
    // Dari pandangan jauh, kamera mendekat lagi ke tokoh.
    if (pandangJauh) {
      pandangJauh = false;
      aturLeluasa(leluasa);
      terbangKe(sudutTokoh(), 900);
    }
    ikuti = true;
    const akhir = tokoh.jalanKe(x, z, saatTiba);
    penanda.position.set(akhir.x, 0.2, akhir.z);
    penanda.visible = true;
    mintaGambar();
  }

  // Mendatangi warga lain. Ia bisa saja terus berjalan, jadi jaraknya diperiksa lagi saat tiba.
  function temui(id) {
    const o = orang.posisi(id);
    if (!o || tokoh.jarakKe(o) < 4) {
      if (o) {
        berhentiJalan();
        tokoh.hadapKe(Math.atan2(o.x - tokoh.grup.position.x, o.z - tokoh.grup.position.z));
      }
      saatSampai(`orang${id}`);
      return;
    }
    menuju = null;
    const d = tokoh.jarakKe(o);
    const { x, z } = tokoh.grup.position;
    jalanKe(o.x + ((x - o.x) / d) * 1.5, o.z + ((z - o.z) / d) * 1.5, () => saatSampai(`orang${id}`));
  }

  // Warga yang gambarnya paling dekat dengan titik ketukan.
  function orangDi(e) {
    let hasil = null;
    let terdekat = 34;
    for (const o of orang.semua()) {
      titik.set(o.x, 1, o.z).project(kamera);
      const d = Math.hypot((titik.x + 1) / 2 * window.innerWidth - e.clientX, (1 - titik.y) / 2 * window.innerHeight - e.clientY);
      if (titik.z < 1 && d < terdekat) {
        terdekat = d;
        hasil = o.id;
      }
    }
    return hasil;
  }

  /* ---------- Berlayar ke Pulau Jelajah ---------- */

  const LAMA_LAYAR = 5.5; // detik
  let berlayar = null;
  let tujuanLayar = null; // tempat di seberang yang sebenarnya ingin didatangi

  function naikPerahu() {
    if (berlayar || naik) return;
    const { x, z } = tokoh.grup.position;
    const pulang = diJelajah(x, z);
    berhentiJalan();
    pandangJauh = false;
    ikuti = true;
    aturLeluasa(true);
    const [dari, ke] = pulang ? [desa.sandar[1], desa.sandar[0]] : desa.sandar;
    berlayar = { t: 0, dari, ke, asal: { x, z }, tiba: desa.pintu[pulang ? 'dermaga' : 'perahu'], arah: Math.atan2(ke.x - dari.x, ke.z - dari.z) };
    lihat.arah = berlayar.arah + Math.PI;
    terbangKe(sudutTokoh(), 900);
  }

  function majukanLayar(dt) {
    if (!berlayar) return;
    berlayar.t = tenang.matches ? 1 : Math.min(1, berlayar.t + dt / LAMA_LAYAR);
    const { t, dari, ke, tiba, arah } = berlayar;
    const h = t * t * (3 - 2 * t);
    const x = dari.x + (ke.x - dari.x) * h;
    const z = dari.z + (ke.z - dari.z) * h;
    desa.perahu.position.set(x, 0, z);
    desa.perahu.rotation.y = arah;
    tokoh.grup.position.set(x, 0.15, z);
    tokoh.grup.rotation.y = arah;
    mintaGambar();
    if (t < 1) return;
    berlayar = null;
    tokoh.grup.position.set(tiba.x, 0, tiba.z);
    terbangKe(sudutTokoh(), 700);
    const id = tujuanLayar;
    tujuanLayar = null;
    if (id && desa.ditempatJelajah(id) === diJelajah(tiba.x, tiba.z)) kunjungi(id);
  }

  /* ---------- Bis Kota ---------- */

  let naik = null; // { t, lama, garis, ke, id, asal }

  // Naik bis dari halte terdekat ke halte "ke". Setelah turun, tokoh berjalan ke tempat "id" kalau ada.
  function naikBis(ke, id = null) {
    if (berlayar || naik) return;
    const { x, z } = tokoh.grup.position;
    if (diJelajah(x, z)) { // pulau tidak punya jalan raya
      kunjungi('haltedesa');
      return;
    }
    const dari = halteDekat({ x, z }, jumlahBlok);
    const rute = dari === ke ? null : ruteBis(dari, ke, jumlahBlok);
    if (!rute) {
      if (id) kunjungi(id, false);
      return;
    }
    const garis = garisBis(rute);
    berhentiJalan();
    pandangJauh = false;
    ikuti = true;
    paksaAtas = true;
    naik = { t: 0, lama: Math.min(8, Math.max(3.5, garis.at(-1).jauh / 50)), garis, ke, id, asal: { x, z } };
    aturLeluasa(leluasa);
    desa.jalanRaya.sepi();
    desa.jalanRaya.bis.visible = true;
    tokoh.grup.position.set(garis[0].x, 0, garis[0].z);
    terbangKe(sudutTokoh(), 700);
  }

  function majukanBis(dt) {
    if (!naik) return;
    naik.t = tenang.matches ? 1 : Math.min(1, naik.t + dt / naik.lama);
    const { t, garis, ke, id } = naik;
    const p = titikDiGaris(garis, garis.at(-1).jauh * t * t * (3 - 2 * t));
    const bis = desa.jalanRaya.bis;
    bis.position.set(p.x, 0.05, p.z);
    bis.rotation.y = p.arah;
    const lama = tokoh.grup.position;
    if (!terbang && leluasa) geserPandang(p.x - lama.x, p.z - lama.z);
    lama.set(p.x, 0, p.z);
    tokoh.grup.rotation.y = p.arah;
    mintaGambar();
    if (t < 1) return;
    const { tunggu } = halteDi(ke);
    lama.set(tunggu.x, 0, tunggu.z);
    bis.visible = false;
    paksaAtas = false;
    periksaBlok();
    naik = null;
    saatPindahBlok(blokSini, ke);
    if (!leluasa) return; // sedang membuka menu
    aturLeluasa(true);
    tapakLalu = '';
    terbangKe(sudutTokoh(), 700);
    if (id) kunjungi(id, false);
  }

  function kunjungi(id, bolehBis = true) {
    if (berlayar || naik) return;
    if (id.startsWith('orang')) {
      temui(id.slice(5));
      return;
    }
    if (id === 'benda') {
      menuju = null;
      jalanKe(tugas.letak.x, tugas.letak.z, null);
      return;
    }
    // Tempat di seberang laut dicapai lewat perahu dulu.
    const { x, z } = tokoh.grup.position;
    if (desa.ditempatJelajah(id) !== diJelajah(x, z)) {
      tujuanLayar = id;
      id = diJelajah(x, z) ? 'perahu' : 'dermaga';
    } else if (id !== 'dermaga' && id !== 'perahu') tujuanLayar = null;
    const p = desa.pintu[id];
    if (!p) return;
    if (bolehBis && !diJelajah(x, z) && tokoh.jarakKe(p) > JAUH_BIS) {
      const ke = halteDekat(p, jumlahBlok);
      if (ke !== halteDekat({ x, z }, jumlahBlok)) {
        naikBis(ke, id);
        return;
      }
    }
    // Sudah di depan pintu, atau mengetuk dua kali karena tidak sabar: langsung masuk.
    if (menuju === id || tokoh.jarakKe(p) < 1.5) {
      saatSampai(id);
      return;
    }
    menuju = id;
    jalanKe(p.x, p.z, () => saatSampai(id));
  }

  function berhentiJalan() {
    menuju = null;
    tokoh.berhenti();
    penanda.visible = false;
  }

  /* ---------- Membantu warga ---------- */

  let tugas = null; // { jenis, langkah, pemberi, tujuan, letak }

  function tujuanTugas() {
    if (tugas.langkah === 1) return 'benda';
    return `warga${tugas.langkah === 0 ? tugas.pemberi : tugas.tujuan}`;
  }

  // null berarti pengunjung masih tamu, jadi belum ada permintaan bantuan.
  function aturTugas(baru) {
    const lama = tugas;
    tugas = baru;
    if (!baru) {
      for (const b of Object.values(desa.benda)) b.visible = false;
      labelTugas.aktif = false;
      mintaGambar();
      return;
    }
    for (const [jenis, b] of Object.entries(desa.benda)) {
      b.visible = jenis === baru.jenis && (baru.langkah === 1 || baru.langkah === 2 || (baru.langkah === 3 && jenis === 'kambing'));
    }
    const b = desa.benda[baru.jenis];
    if (baru.langkah === 1) b.position.set(baru.letak.x, 0.1, baru.letak.z);
    if (baru.langkah === 2 && lama?.langkah !== 1) b.position.copy(tokoh.grup.position);
    if (baru.langkah === 3) {
      const r = desa.pintu[`warga${baru.tujuan}`];
      b.position.set(r.x - 1.6, 0.1, r.z - 0.6); // kambing beristirahat di depan rumahnya
    }

    labelTugas.aktif = baru.langkah < 3;
    if (labelTugas.aktif) {
      const id = tujuanTugas();
      labelTugas.k = id === 'benda' ? { ...baru.letak, tinggi: 1.8 } : desa.tempat[id];
      labelTugas.isi.textContent = [
        'Butuh bantuan',
        baru.jenis === 'kambing' ? 'Kambing' : 'Ember air',
        `Antar ke ${WARGA[baru.tujuan]}`,
      ][baru.langkah];
      labelTugas.lebar = labelTugas.tombol.offsetWidth || labelTugas.lebar;
    }
    mintaGambar();
  }

  function majukanTugas(dt) {
    if (!tugas || tugas.langkah === 0 || tugas.langkah === 3) return;
    const b = desa.benda[tugas.jenis];
    const t = tokoh.grup.position;
    if (tugas.langkah === 1) {
      const jarak = tokoh.jarakKe(tugas.letak);
      // Kambing harus dicari: papannya baru muncul kalau sudah dekat.
      labelTugas.aktif = tugas.jenis !== 'kambing' || jarak < 9;
      if (leluasa && jarak < 1.7) saatMajuTugas(2);
      return;
    }
    if (tugas.jenis === 'kambing') {
      const dx = t.x - b.position.x;
      const dz = t.z - b.position.z;
      const jarak = Math.hypot(dx, dz);
      if (jarak > 1.2) {
        const e = Math.min(1, dt * 5) * (1 - 1.2 / jarak);
        b.position.x += dx * e;
        b.position.z += dz * e;
        b.rotation.y = Math.atan2(dx, dz);
      }
    } else {
      const s = tokoh.grup.rotation.y;
      b.position.set(t.x + Math.sin(s) * 0.5, 0.85, t.z + Math.cos(s) * 0.5);
    }
    if (leluasa && tokoh.jarakKe(desa.pintu[`warga${tugas.tujuan}`]) < 1.2) {
      berhentiJalan();
      saatMajuTugas(3);
    }
  }

  /* ---------- Kurir desa ---------- */

  let kurir = null; // { ke, nama, mulai, dicoba }
  const paket = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.34, 0.36), new THREE.MeshLambertMaterial({ color: '#c99258', flatShading: true }));
  paket.position.set(0, 0.95, -0.42); // digendong di punggung
  paket.visible = false;
  tokoh.grup.add(paket);

  function majukanKurir(waktu) {
    if (!kurir || !leluasa || waktu - kurir.mulai < 2500 || waktu - kurir.dicoba < 3000) return;
    if (tokoh.jarakKe(desa.pintu[kurir.ke]) > 1.4) return;
    kurir.dicoba = waktu;
    berhentiJalan();
    saatAntar();
  }

  /* ---------- Bekerja: tokoh memegang alat di tempat kerjanya ---------- */

  let bekerja = null; // id tempat kerja

  function mulaiKerja(id) {
    bekerja = id;
    berhentiJalan();
    pandangJauh = false;
    aturLeluasa(false);
    document.body.classList.add('sedang-kerja');
    const k = desa.kerja[id];
    const sempit = tegak();
    terbangKe({
      pusat: new THREE.Vector3(k.x + Math.sin(k.hadap) * (k.depan ?? 0.9), 0.9, k.z + Math.cos(k.hadap) * (k.depan ?? 0.9)),
      jarak: (sempit ? 12 : 9.5) * (k.jauh ?? 1), tinggi: 1.15, arah: k.arah, gx: 0, gy: sempit ? 0.1 : 0.08,
    }, 1000);
    tokoh.jalanLurus(k.x, k.z, () => {
      if (bekerja !== id) return;
      tokoh.hadapKe(k.hadap);
      tokoh.aturGerak(GERAK_KERJA[id], false);
    });
  }

  /* ---------- Permainan di Hutan Rimba ---------- */

  let berkaca = false; // sedang melihat penampilan: kendaraannya disembunyikan dulu
  let kendaraan = null; // yang dipilih pemiliknya. Lintasan Kuda bisa memakai kuda pinjaman
  const arena = buatArena({
    scene, tokoh,
    lapor: (k) => saatArena(k),
    // Panahan: berdiri di garis tembak, kamera di belakang bahu.
    bidik(di, ke, siap) {
      berhentiJalan();
      pandangJauh = false;
      aturLeluasa(false);
      const sempit = kamera.aspect < 0.8;
      terbangKe({ pusat: new THREE.Vector3(ke.x, sempit ? 1.5 : 1.75, ke.z + 5), jarak: 11.5, tinggi: 1.42, arah: 0.1, gx: 0, gy: sempit ? 0.1 : 0.06, bidang: sempit ? 38 : 30 }, 1000);
      tokoh.jalanLurus(di.x, di.z, () => {
        tokoh.hadapKe(Math.PI);
        tokoh.aturGerak(GERAK_PANAH, false);
        siap();
      });
    },
    // Pacuan dan renang: pemain mengemudikan sendiri, dilihat dari atas.
    bebaskan(di, pinjam) {
      berhentiJalan();
      pandangJauh = false;
      paksaAtas = true;
      ikuti = true;
      aturLeluasa(true);
      if (pinjam && !kendaraan?.startsWith('kuda')) tokoh.aturKendaraan(pinjam);
      tokoh.grup.position.set(di.x, 0, di.z);
      tokoh.hadapKe(di.hadap);
      terbangKe(sudutTokoh(), 700);
    },
    selesai(id) {
      paksaAtas = false;
      berhentiJalan();
      lepasTuas();
      ditekan.clear();
      tokoh.aturGerak(null);
      tokoh.aturKendaraan(kendaraan);
      if (id === 'panah') document.body.classList.remove('sedang-kerja');
      aturLeluasa(true);
      ikuti = true;
      tapakLalu = '';
      terbangKe(pandanganUtama(), 700);
    },
  });

  let bungaTampil = []; // { nomor, x, z }
  function periksaBunga() {
    if (!leluasa || !bungaTampil.length || arena.id) return;
    const b = bungaTampil.find((d) => tokoh.jarakKe(d) < 1.6);
    if (b) saatPetik(b.nomor);
  }

  // Kembali ke depan tempatnya dulu, supaya tokoh tidak tersangkut di dalam rintangan.
  function selesaiKerja(langsung) {
    if (!bekerja) return;
    const p = desa.pintu[bekerja];
    bekerja = null;
    tokoh.aturGerak(null);
    const beres = () => {
      document.body.classList.remove('sedang-kerja');
      aturLeluasa(true);
      ikuti = true;
      tapakLalu = '';
      terbangKe(pandanganUtama(), 700);
    };
    if (langsung) {
      tokoh.berhenti();
      tokoh.grup.position.set(p.x, 0, p.z);
      beres();
    } else tokoh.jalanLurus(p.x, p.z, beres);
    mintaGambar();
  }

  const TOMBOL_ARAH = {
    ArrowUp: [0, 1], KeyW: [0, 1], ArrowDown: [0, -1], KeyS: [0, -1],
    ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0],
  };
  const ditekan = new Set();
  const tuas = { jari: null, x: 0, y: 0 }; // analog di layar sentuh, nilai -1 sampai 1

  // Pengguna mulai mengemudikan tokoh sendiri: batalkan semua gerak otomatis.
  function mulaiKemudi() {
    berhentiJalan();
    turKe += 1;
    ikuti = true;
    if (dariAtas()) terbang = null;
    if (pandangJauh) {
      pandangJauh = false;
      aturLeluasa(leluasa);
      terbangKe(sudutTokoh(), 900);
    }
  }

  const analog = document.getElementById('analog');
  const kenop = analog?.firstElementChild;

  function lepasTuas() {
    tuas.jari = null;
    tuas.x = 0;
    tuas.y = 0;
    if (kenop) kenop.style.transform = '';
  }

  function geserTuas(e) {
    const k = analog.getBoundingClientRect();
    const jari = k.width * 0.34; // sejauh ini kenop bisa ditarik dari tengah
    let x = (e.clientX - k.left - k.width / 2) / jari;
    let y = (e.clientY - k.top - k.height / 2) / jari;
    const jauh = Math.hypot(x, y);
    if (jauh > 1) {
      x /= jauh;
      y /= jauh;
    }
    kenop.style.transform = `translate(${(x * jari).toFixed(1)}px, ${(y * jari).toFixed(1)}px)`;
    // Dekat tengah dianggap diam supaya jari yang bergetar tidak menggerakkan tokoh.
    const diam = jauh < 0.18;
    tuas.x = diam ? 0 : x;
    tuas.y = diam ? 0 : y;
  }

  if (analog) {
    analog.addEventListener('pointerdown', (e) => {
      if (tuas.jari !== null || !leluasa) return;
      e.preventDefault();
      mulaiKemudi();
      tuas.jari = e.pointerId;
      analog.setPointerCapture(e.pointerId);
      geserTuas(e);
    });
    analog.addEventListener('pointermove', (e) => { if (e.pointerId === tuas.jari) geserTuas(e); });
    for (const nama of ['pointerup', 'pointercancel', 'lostpointercapture']) {
      analog.addEventListener(nama, (e) => { if (e.pointerId === tuas.jari) lepasTuas(); });
    }
    analog.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  window.addEventListener('keydown', (e) => {
    if (!TOMBOL_ARAH[e.code] || !leluasa || e.ctrlKey || e.metaKey || e.altKey) return;
    if (document.body.classList.contains('mode-daftar')) return;
    e.preventDefault();
    if (!ditekan.size) mulaiKemudi();
    ditekan.add(e.code);
  });
  window.addEventListener('keyup', (e) => ditekan.delete(e.code));
  window.addEventListener('blur', () => { ditekan.clear(); lepasTuas(); });

  function arahKemudi() {
    let kanan = tuas.x;
    let depan = -tuas.y;
    for (const kode of ditekan) {
      kanan += TOMBOL_ARAH[kode][0];
      depan += TOMBOL_ARAH[kode][1];
    }
    // Analog yang ditarik sedikit membuat tokoh berjalan pelan.
    const panjang = Math.max(1, Math.hypot(kanan, depan));
    if (!kanan && !depan) return null;
    // "Atas" selalu berarti menjauh dari kamera.
    const s = Math.atan2(kamera.position.x - kontrol.target.x, kamera.position.z - kontrol.target.z);
    return {
      x: (kanan * Math.cos(s) - depan * Math.sin(s)) / panjang,
      z: (-kanan * Math.sin(s) - depan * Math.cos(s)) / panjang,
    };
  }

  /* ---------- Ketukan: dibedakan dari geseran ---------- */

  const pelacak = new THREE.Raycaster();
  const pengintip = new THREE.Raycaster();
  const kepala = new THREE.Vector3();

  function perbaruiPanah() {
    const { x, z } = tokoh.grup.position;
    kepala.set(x, 1.2, z);
    pengintip.set(kamera.position, kepala.clone().sub(kamera.position).normalize());
    pengintip.far = kamera.position.distanceTo(kepala) - 0.8;
    panah.visible = leluasa && dariAtas() && pengintip.intersectObjects(desa.sasaran, false).length > 0;
    panah.position.set(x, 2.6, z);
  }
  const lantai = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const titikTanah = new THREE.Vector3();
  let tekan = null;
  let jumlahJari = 0;

  function arahkanPelacak(e) {
    const m = new THREE.Vector2(e.clientX / window.innerWidth * 2 - 1, 1 - e.clientY / window.innerHeight * 2);
    pelacak.setFromCamera(m, kamera);
  }

  function bangunanDi(e) {
    arahkanPelacak(e);
    const kena = pelacak.intersectObjects(desa.sasaran, false)[0];
    return kena && (kena.object.userData.ids?.[kena.instanceId] ?? kena.object.userData.id);
  }

  kanvas.addEventListener('pointerdown', (e) => {
    jumlahJari += 1;
    // Sentuhan pengguna selalu menang atas gerak kamera otomatis.
    if (leluasa && dariAtas()) terbang = null;
    tekan = jumlahJari === 1 ? { x: e.clientX, y: e.clientY, t: performance.now() } : null;
  });
  kanvas.addEventListener('pointerup', (e) => {
    jumlahJari = Math.max(0, jumlahJari - 1);
    const ketukan = tekan && !tekan.geser && e.button === 0 && performance.now() - tekan.t < 600;
    tekan = null;
    if (!ketukan || !leluasa || berlayar || naik) return;
    if (arena.id) { // selama lomba, ketukan hanya untuk bergerak
      arahkanPelacak(e);
      if (pelacak.ray.intersectPlane(lantai, titikTanah)) jalanKe(titikTanah.x, titikTanah.z, null);
      return;
    }
    const siapa = pandangJauh ? null : orangDi(e);
    if (siapa) {
      temui(siapa);
      return;
    }
    const id = bangunanDi(e);
    if (id) {
      kunjungi(id);
      return;
    }
    if (pelacak.ray.intersectPlane(lantai, titikTanah) 
      && (diDarat(titikTanah.x, titikTanah.z, -1, jumlahBlok) || airDi(titikTanah.x, titikTanah.z))) {
      menuju = null;
      jalanKe(titikTanah.x, titikTanah.z, null);
    }
  });
  kanvas.addEventListener('pointercancel', () => { jumlahJari = 0; tekan = null; });
  kanvas.addEventListener('pointermove', (e) => {
    if (tekan && !tekan.geser && Math.hypot(e.clientX - tekan.x, e.clientY - tekan.y) >= 9) {
      tekan.geser = true;
      if (dariAtas()) ikuti = false; // pengguna ingin melihat-lihat; kamera ikut lagi saat tokoh berjalan
      else Object.assign(tekan, { x: e.clientX, y: e.clientY }); // mulai memutar tanpa lompatan
    }
    if (tekan?.geser && leluasa && !dariAtas()) {
      lihat.arah -= (e.clientX - tekan.x) * 0.006;
      const batas = cara === 'mata' ? [1.15, 2.05] : [0.75, 1.5];
      lihat[cara] = THREE.MathUtils.clamp(lihat[cara] - (e.clientY - tekan.y) * 0.004, ...batas);
      lihat.disentuh = performance.now();
      tekan.x = e.clientX;
      tekan.y = e.clientY;
    }
    if (e.pointerType === 'mouse' && !e.buttons) kanvas.style.cursor = bangunanDi(e) ? 'pointer' : 'default';
  });

  /* ---------- Cahaya desa mengikuti jumlah lentera ---------- */

  let terang = 0; // makin banyak lentera, makin terang desanya
  let jam = jamDesa();
  let jamGambar = null;

  function aturTerang(total) {
    terang = Math.min(1, total / 14);
    terapkanWaktu();
  }
  function terapkanWaktu() {
    jamGambar = jam;
    const w = suasanaJam(jam);
    const kuat = 0.86 + 0.14 * terang;
    langit.color.copy(w.kubah);
    langit.groundColor.copy(w.tanah);
    langit.intensity = w.kuatKubah * kuat;
    matahari.color.copy(w.sinar);
    matahari.intensity = w.kuatSinar * kuat;
    matahari.position.fromArray(w.arah);
    alam.aturWaktu(w);
    desa.aturMalam(w.malam);
    document.documentElement.style.setProperty('--redup', w.malam.toFixed(3));
    mintaGambar();
  }
  // Jam bergeser perlahan. Setelah halaman lama ditinggal, langitnya menyusul dalam sekitar dua detik.
  function majukanWaktu(dt) {
    const beda = ((jamDesa() - jam + 36) % 24) - 12;
    if (beda === 0) return;
    jam = (jam + (Math.abs(beda) < 0.05 || tenang.matches ? beda : beda * Math.min(1, dt * 2.4)) + 24) % 24;
    if (jamGambar === null || Math.abs(jam - jamGambar) > 0.012) terapkanWaktu();
  }

  /* ---------- Putaran gambar ---------- */

  let lalu = 0;
  let suasanaLalu = 0;
  let suasanaNyala = true;
  let kendaraanLewat = false;
  const catatan = { jumlah: 0, total: 0 };

  // Kalau HP kewalahan, kurangi kerapatan gambar dulu, lalu matikan gerak suasana.
  function pantauKelancaran(selisih) {
    if (selisih > 250) return; // tab baru dibuka lagi, bukan karena berat
    catatan.jumlah += 1;
    catatan.total += selisih;
    if (catatan.jumlah < 60) return;
    const rata = catatan.total / catatan.jumlah;
    catatan.jumlah = 0;
    catatan.total = 0;
    if (rata < 38) return;
    if (kerapatan > 1) {
      kerapatan = 1;
      renderer.setPixelRatio(1);
      sesuaikanUkuran();
    } else if (suasanaNyala) {
      suasanaNyala = false;
    } else if (kerapatan > 0.7) {
      kerapatan = 0.7; // pilihan terakhir: gambar agak kabur, tetapi jalannya tetap lancar
      renderer.setPixelRatio(kerapatan);
      sesuaikanUkuran();
    }
  }

  function bingkai(waktu) {
    pantauKelancaran(waktu - lalu);
    const dt = Math.min(0.1, (waktu - lalu) / 1000);
    lalu = waktu;
    if (diRuang()) {
      ruang.bingkai(dt, renderer);
      return;
    }

    majukanLayar(dt);
    majukanBis(dt);
    majukanWaktu(dt);
    if (leluasa && !berlayar && !naik) tokoh.arahkan(arahKemudi());
    if (tuas.jari !== null) ikuti = true; // jari lain boleh menggeser, kamera tetap kembali
    const berjalan = tokoh.majukan(dt);
    if (orang.majukan(dt) || berjalan) mintaGambar();
    if (arena.majukan(dt, tokoh.berjalan, waktu)) mintaGambar();
    periksaBunga();
    majukanTugas(dt);
    majukanKurir(waktu);
    if (penanda.visible) {
      penanda.scale.setScalar(1 + Math.sin(waktu / 130) * 0.12);
      if (tokoh.jarakKe(penanda.position) < 0.3) penanda.visible = false;
      mintaGambar();
    }

    periksaBlok();
    if (terbang) {
      majukanTerbang(waktu);
    } else if (leluasa && !dariAtas()) {
      ikutiDekat(dt, waktu, berjalan);
    } else if (leluasa) {
      kontrol.update();
      if (!naik) ikutiTokoh(dt);
      if (!berlayar && !naik) batasiGeser();
    }
    if (desa.majukan(waktu)) mintaGambar();
    // Suasana cukup 30 kali per detik supaya hemat baterai.
    const { x, z } = tokoh.grup.position;
    const diKota = z > 12 && !naik && !diRimba(x, z) && !diJelajah(x, z);
    if (diKota && desa.jalanRaya.lampu()) mintaGambar();
    // Kendaraan hanya ada di sekitar tokoh. Dihilangkan di HP yang lambat dan saat gerakan dikurangi.
    if (kendaraanLewat && !(diKota && suasanaNyala && !tenang.matches)) {
      kendaraanLewat = false;
      desa.jalanRaya.sepi();
      mintaGambar();
    }
    if (suasanaNyala && !tenang.matches && waktu - suasanaLalu > 32) {
      if (diKota) {
        kendaraanLewat = true;
        desa.jalanRaya.lewat(Math.min(0.1, (waktu - suasanaLalu) / 1000), { x, z });
      }
      suasanaLalu = waktu;
      desa.suasana(waktu);
      alam.suasana(waktu);
      mintaGambar();
    }
    if (!perluGambar) return;
    perluGambar = false;
    perbaruiPanah();
    alam.ikutiKamera(kamera.position);
    tokoh.grup.visible = !naik && (cara !== 'mata' || !leluasa || pandangJauh || !ikuti || kamera.position.distanceTo(tokoh.grup.position) > 2.4);
    renderer.render(scene, kamera);
    perbaruiLabel();
  }

  window.addEventListener('resize', sesuaikanUkuran);
  kanvas.addEventListener('webglcontextrestored', mintaGambar);
  sesuaikanUkuran();
  pasangKamera(rumahKamera());

  let posisiSah = { x: 0, z: 24 };

  // Menyamakan peta dan jalan dengan jumlah blok.
  function bukaBlok(jumlah) {
    jumlahBlok = jumlah;
    desa.aturLuas(jumlah);
    tokoh.aturLuas(jumlah, desa.rintangan);
    const { x, z } = tokoh.grup.position;
    if (diPerumahan(x, z) && !diDarat(x, z, 0, jumlah)) { // bloknya hilang, misalnya percobaan admin selesai
      berhentiJalan();
      tokoh.grup.position.set(desa.pintu.kampung.x, 0, desa.pintu.kampung.z);
      if (ikuti && leluasa) pasangKamera(sudutTokoh());
    }
    periksaBlok();
  }

  return {
    zoom,
    kunjungi: (id) => kunjungi(id),
    naikPerahu,
    naikBis,
    // Halte terdekat dari tokoh, dan jumlah blok yang sedang tampil.
    halteSini: () => halteDekat(tokoh.grup.position, jumlahBlok),
    get jumlahBlok() { return jumlahBlok; },
    // Tanpa nama tempat berarti tamu: mulai di luar gerbang, menghadap desa.
    mulaiDi(id) {
      const p = desa.pintu[id] ?? { x: 0, z: 24 };
      // Sedikit diacak supaya dua orang yang baru datang tidak berdiri di titik yang sama.
      const acak = () => (Math.random() - 0.5) * (desa.pintu[id] ? 1.2 : 4);
      let x = p.x;
      let z = p.z;
      for (let i = 0; i < 20; i++) {
        const cx = p.x + acak();
        const cz = p.z + acak();
        if (!tokoh.bebas(cx, cz)) continue;
        x = cx;
        z = cz;
        break;
      }
      tokoh.grup.position.set(x, 0, z);
      periksaBlok();
      if (!desa.pintu[id]) { // tamu datang dari luar dan menghadap gerbang
        tokoh.grup.rotation.y = Math.PI;
        tokoh.hadapKe(Math.PI);
      }
      // Kamera mata mulai menghadap jalan, bukan tembok rumah sendiri.
      if (desa.pintu[id]) lihat.arah = cara === 'mata' ? Math.PI : 0.42;
      else lihat.arah = 0;
      lihat.lapang = jarakLapang(x, z);
      pasangKamera(rumahKamera());
    },
    aturTugas,
    aturKurir(baru) {
      kurir = baru && { ...baru, mulai: performance.now(), dicoba: -Infinity };
      paket.visible = Boolean(baru);
      labelKurir.aktif = Boolean(baru);
      if (baru) {
        labelKurir.k = desa.tempat[baru.ke];
        labelKurir.isi.textContent = `Antar ke ${baru.nama}`;
        labelKurir.lebar = labelKurir.tombol.offsetWidth || labelKurir.lebar;
      }
      mintaGambar();
    },
    // Melambai, duduk, dan lainnya. Berhenti sendiri begitu tokoh berjalan.
    // Duduk di perkemahan sambil memandang laut di sebelah barat.
    dudukMenghadapLaut() {
      tokoh.hadapKe(-Math.PI / 2);
      tokoh.aturGerak('duduk');
      if (!dariAtas()) return;
      const { x, z } = tokoh.grup.position;
      terbangKe({ pusat: new THREE.Vector3(x, 1.9, z), jarak: tegak() ? 13 : 9.5, tinggi: 1.33, arah: 1.42, gx: 0, gy: 0 }, 1200);
    },
    aturGerak(id) {
      berhentiJalan();
      tokoh.aturGerak(id);
      mintaGambar();
    },
    mulaiKerja,
    selesaiKerja,
    ayunkanAlat: () => tokoh.mulaiAksi(),
    mulaiArena: arena.mulai,
    hentikanArena: arena.hentikan,
    lepasPanah: arena.lepas,
    get arena() { return arena.id; },
    // daftar: { nomor, x, z } bunga langka yang belum ditemukan.
    aturBunga(daftar) {
      if (daftar.map((b) => b.nomor).join() === bungaTampil.map((b) => b.nomor).join()) return;
      bungaTampil = daftar;
      desa.aturBunga(daftar.map((b) => ({ ...b, y: airDi(b.x, b.z)?.muka ?? 0 })));
      mintaGambar();
    },
    // null berarti berjalan kaki.
    aturKendaraan(id) {
      kendaraan = id;
      if (arena.id !== 'kuda' && !berkaca) tokoh.aturKendaraan(id);
      mintaGambar();
    },
    gaya: () => ({ gerak: tokoh.gerak, sepeda: (tokoh.kendaraan ?? kendaraan) !== null, naik: tokoh.kendaraan ?? kendaraan }),
    // Masuk ke dalam rumah. Desa di luar berhenti digambar sampai keluar lagi.
    masukRuang({ saatPilih, saatUbah, ...isi }) {
      ruang ??= buatRuang({ kanvas, saatPilih: (id) => ruang.saatPilih(id), saatUbah: (daftar) => ruang.saatUbah(daftar) });
      Object.assign(ruang, { saatPilih, saatUbah });
      berhentiJalan();
      ruang.masuk(isi);
      aturLeluasa(false);
      document.body.classList.add('di-ruang');
      return ruang;
    },
    keluarRuang() {
      ruang.keluar();
      document.body.classList.remove('di-ruang');
      aturLeluasa(true);
      ikuti = true;
      terbang = null;
      tapakLalu = '';
      pasangKamera(pandanganUtama());
    },
    aturCahaya(jumlah) {
      desa.aturCahaya(jumlah);
      aturTerang(jumlah);
    },
    aturRumah(rumah) {
      desa.aturRumah(rumah);
      mintaGambar();
    },
    aturKebun: desa.aturKebun,
    // rumah: semua rumah yang sudah diketahui. jumlah: blok yang tampil. sungguhan: blok yang ada di server.
    aturKampung(rumah, { jumlah, sungguhan, penduduk = 0 }) {
      blokServer = sungguhan;
      if (jumlah !== jumlahBlok) bukaBlok(jumlah);
      isiBlok = new Map();
      for (const r of rumah) isiBlok.set(r.kampung, (isiBlok.get(r.kampung) ?? 0) + 1);
      desa.aturPenduduk(penduduk);
      desa.aturKampung(rumah);
      labelKampung.isi.textContent = penduduk ? `Perumahan Warga · ${penduduk} rumah · ${jumlah} blok` : 'Perumahan Warga';
      labelKampung.lebar = labelKampung.tombol.offsetWidth || labelKampung.lebar;
      mintaGambar();
    },
    bukaBlok,
    get blokSini() { return blokSini; },
    aturProyek(jumlah) {
      tokoh.aturJembatan(desa.aturProyek(jumlah));
      mintaGambar();
    },
    diKampung: () => tokoh.grup.position.z > 38,
    // Selama berlayar atau naik bis, yang dikabarkan tempat berangkatnya. Blok percobaan admin tidak dikabarkan ke server.
    posisi() {
      const p = berlayar?.asal ?? naik?.asal ?? tokoh.grup.position;
      if (!diPerumahan(p.x, p.z) || diDarat(p.x, p.z, 0, blokServer)) posisiSah = { x: p.x, z: p.z };
      return posisiSah;
    },
    aturOrang(daftar, jeda) {
      orang.atur(daftar, jeda);
      mintaGambar();
    },
    jarakOrang(id) {
      const o = orang.posisi(id);
      return o ? tokoh.jarakKe(o) : Infinity;
    },
    aturRupa(rupa) {
      tokoh.aturRupa(rupa);
      desa.aturAtap(WARNA_ATAP[rupa.atap].kode);
      mintaGambar();
    },
    dekati(id, langsung = false) {
      aturLeluasa(false);
      ditekan.clear();
      lepasTuas();
      berhentiJalan();
      berkaca = id === 'tokoh';
      tokoh.aturKendaraan(berkaca ? null : kendaraan);
      if (berkaca) tokoh.hadapKe(SUDUT.tokoh.arah);
      if (langsung) {
        terbang = null;
        pasangKamera(sudutTempat(id, true));
      } else {
        terbangKe(sudutTempat(id, true));
      }
    },
    pulang(lama = 1100) {
      berkaca = false;
      tokoh.aturKendaraan(kendaraan);
      aturLeluasa(true);
      ikuti = true;
      terbangKe(pandanganUtama(), lama);
    },
    // Berganti cara melihat. Mengembalikan namanya untuk diberitahukan.
    gantiKamera() {
      const baru = CARA_PANDANG[(CARA_PANDANG.findIndex((c) => c.id === cara) + 1) % CARA_PANDANG.length];
      cara = baru.id;
      const { x, z } = tokoh.grup.position;
      const depan = tokoh.grup.rotation.y + Math.PI;
      lihat.arah = depan;
      lihat.lapang = jarakLapang(x, z);
      // Membelakangi rumah: geser ke arah terdekat yang cukup lapang.
      for (let i = 1; cara === 'belakang' && lihat.lapang < 5 && i <= 12; i++) {
        const lama = lihat.arah;
        lihat.arah = depan + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * (Math.PI / 6);
        const baruLapang = jarakLapang(x, z);
        if (baruLapang > lihat.lapang) lihat.lapang = baruLapang;
        else lihat.arah = lama;
      }
      pandangJauh = false;
      ikuti = true;
      tapakLalu = '';
      aturLeluasa(leluasa);
      terbangKe(sudutTokoh(), 800);
      try {
        localStorage.setItem(KUNCI_KAMERA, cara);
      } catch { /* berlaku sampai halaman ditutup */ }
      return baru.nama;
    },
    // Berganti antara mengikuti tokoh dan melihat seluruh desa.
    gantiPandang() {
      pandangJauh = !pandangJauh;
      tapakLalu = '';
      aturLeluasa(leluasa);
      ikuti = true;
      terbangKe(pandanganUtama(), 900);
    },
    // Tur singkat setelah menjawab sapaan: satu lentera menyala, lalu kembali ke tokoh.
    async rayakan(jumlah) {
      desa.aturCahaya(jumlah, { rayakan: true });
      aturTerang(jumlah);
      const l = desa.lentera[jumlah - 1];
      if (!l) return;
      const nomor = ++turKe;
      ikuti = false; // kamera dekat tidak menarik pandangan kembali selama tur
      terbangKe({ ...sudutTempat('gerbang', false), pusat: new THREE.Vector3(l.x, 1.2, l.z), arah: 0.35, tinggi: 1.05 }, 1000);
      await new Promise((r) => { setTimeout(r, 2900); });
      // Berhenti kalau pengguna menyentuh layar atau membuka tempat lain.
      if (nomor !== turKe) return;
      ikuti = true;
      terbangKe(pandanganUtama(), 1300);
    },
    hentikanTur() {
      turKe += 1;
      if (dariAtas() || ikuti) return;
      ikuti = true;
      tapakLalu = '';
    },
    mulai() { renderer.setAnimationLoop(bingkai); },
    berhenti() { renderer.setAnimationLoop(null); },
    aturMerek(isi) {
      desa.merek.gambar(isi);
      mintaGambar();
    },
  };
}

async function mulai() {
  const progres = buatProgres();
  const kanvas = document.getElementById('kanvas');
  let ui = null;

  const [data, dunia] = await Promise.all([
    muatData(),
    buatDunia(
      kanvas,
      document.getElementById('label'),
      (id) => ui?.sampai(id),
      (langkah) => ui?.majuTugas(langkah),
      () => ui?.antarPesanan(),
      (nomor, turun) => ui?.pindahBlok(nomor, turun),
      (kabar) => ui?.arena(kabar),
      (nomor) => ui?.petikBunga(nomor),
    ).catch((galat) => {
      console.warn('Tampilan 3D tidak tersedia, memakai versi daftar.', galat);
      return null;
    }),
  ]);

  const { namaChannel, sloganChannel, linkChannel } = data.konfigurasi;
  dunia?.aturMerek({ nama: namaChannel, slogan: sloganChannel, akun: /@[\w.-]+/.exec(linkChannel ?? '')?.[0] });
  dunia?.aturCahaya(progres.cahaya);
  dunia?.aturRupa(progres.rupa);
  const tetangga = buatTetangga(data.konfigurasi.alamatServer ?? '');
  // Warga mulai di depan rumahnya.
  const { warga } = tetangga;
  if (warga) dunia?.bukaBlok(warga.kampung);
  dunia?.mulaiDi(warga ? `tetangga${nomorRumah(warga.kampung, warga.petak)}` : null);
  ui = buatUI({ data, progres, dunia, tetangga });
  // Sentuhan di desa menghentikan tur kamera.
  kanvas.addEventListener('pointerdown', () => dunia?.hentikanTur());
  document.getElementById('memuat').remove();
}

mulai();
