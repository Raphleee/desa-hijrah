// tokoh.js: bentuk tokoh, tokoh yang dikendalikan pengunjung, dan cara ia mencari jalan.
// Tokoh sengaja dibuat tanpa wajah.

import * as THREE from 'three';
import {
  POSTUR, PUSAT_KOTA, RIMBA, RUPA_AWAL, airDi, blokDi, diDarat, diJembatanTaman, diPerumahan, diRimba, letakBlok, nomorDiSel,
} from './pilihan.js';
import { buatKendaraan } from './kendaraan.js';
import { bentukBadan } from './rupa.js';
import { GERAK, GERAK_KERJA, GERAK_PANAH, LAMA_KERJA } from './usaha.js';

/* ---------- Peta: kotak-kotak kecil, boleh dilewati atau tidak ---------- */

const UKURAN = 0.5;
const AWAL_Z = -38; // tepi belakang peta
const TEPI_KIRI = RIMBA.x - RIMBA.jari - 5;
const BERAT_AIR = 3; // jalan kaki lebih disukai daripada berenang
const BADAN = 0.35;
const PINGGIR = 80; // kotak tambahan di sekeliling dua titik saat mencari jalan

export function buatPeta(rintangan) {
  let AWAL_X = TEPI_KIRI;
  let SISI = 0; // jumlah kotak ke samping
  let BARIS = 0; // jumlah kotak ke depan
  let halang = new Uint8Array(0);
  let basah = new Uint8Array(0); // 1 berarti air yang boleh direnangi
  let jumlahBlok = 1;
  let jembatanBuka = false;
  const tengahX = (i) => (i + 0.5) * UKURAN + AWAL_X;
  const tengahZ = (j) => (j + 0.5) * UKURAN + AWAL_Z;
  const selX = (x) => Math.floor((x - AWAL_X) / UKURAN);
  const selZ = (z) => Math.floor((z - AWAL_Z) / UKURAN);
  const jepit = (v, batas) => Math.min(batas - 1, Math.max(0, v));

  // Menyusun ulang peta. Dipanggil lagi setiap kali ada blok baru.
  function susun(jumlah, daftar) {
    jumlahBlok = jumlah;
    let kiri = TEPI_KIRI;
    let kanan = 84; // ujung Pulau Jelajah
    let depan = 90;
    for (let n = PUSAT_KOTA; n <= jumlah; n++) {
      const b = letakBlok(n);
      kiri = Math.min(kiri, b.x - 30);
      kanan = Math.max(kanan, b.x + 30);
      depan = Math.max(depan, b.z + 30);
    }
    AWAL_X = kiri;
    SISI = Math.ceil((kanan - kiri) / UKURAN);
    BARIS = Math.ceil((depan - AWAL_Z) / UKURAN);
    halang = new Uint8Array(SISI * BARIS);
    basah = new Uint8Array(SISI * BARIS);
    for (let j = 0; j < BARIS; j++) {
      for (let i = 0; i < SISI; i++) {
        const x = tengahX(i);
        const z = tengahZ(j);
        if (diRimba(x, z)) basah[j * SISI + i] = airDi(x, z) ? 1 : 0; // pantainya landai, jadi tidak ada tepi yang tertutup
        else if (!diDarat(x, z, 1, jumlah)) halang[j * SISI + i] = 1;
      }
    }
    // Tiap rintangan cukup menandai kotak di sekitarnya.
    for (const r of daftar) {
      const jari = r.jari + BADAN;
      for (let j = jepit(selZ(r.z - jari), BARIS); j <= jepit(selZ(r.z + jari), BARIS); j++) {
        for (let i = jepit(selX(r.x - jari), SISI); i <= jepit(selX(r.x + jari), SISI); i++) {
          if (Math.hypot(tengahX(i) - r.x, tengahZ(j) - r.z) < jari) halang[j * SISI + i] = 1;
        }
      }
    }
    aturJembatan(jembatanBuka);
  }

  // Jembatan Taman baru bisa dilewati setelah proyeknya selesai.
  function aturJembatan(terbuka) {
    jembatanBuka = terbuka;
    for (let j = 0; j < selZ(38); j++) {
      for (let i = selX(30); i < selX(45); i++) {
        const x = tengahX(i);
        const z = tengahZ(j);
        if (diJembatanTaman(x, z)) halang[j * SISI + i] = terbuka && diDarat(x, z, 1) ? 0 : 1;
      }
    }
  }
  susun(1, rintangan);

  function bebas(x, z) {
    const i = selX(x);
    const j = selZ(z);
    return i >= 0 && j >= 0 && i < SISI && j < BARIS && !halang[j * SISI + i];
  }

  const air = (x, z) => diRimba(x, z) && basah[selZ(z) * SISI + selX(x)] === 1;

  // Bisakah berjalan lurus dari a ke b tanpa menabrak dan tanpa tiba-tiba menyeberangi air?
  function lurus(a, b) {
    const bolehBasah = air(a.x, a.z) || air(b.x, b.z);
    const jarak = Math.hypot(b.x - a.x, b.z - a.z);
    const n = Math.ceil(jarak / 0.2);
    for (let k = 1; k <= n; k++) {
      const x = a.x + ((b.x - a.x) * k) / n;
      const z = a.z + ((b.z - a.z) * k) / n;
      if (!bebas(x, z) || (!bolehBasah && air(x, z))) return false;
    }
    return true;
  }

  // Kotak bebas terdekat, misalnya saat yang diketuk adalah pohon.
  function selTerdekat(x, z) {
    const ci = jepit(selX(x), SISI);
    const cj = jepit(selZ(z), BARIS);
    let hasil = -1;
    let terdekat = Infinity;
    for (let r = 0; r < BARIS && hasil < 0; r++) {
      for (let j = Math.max(0, cj - r); j <= Math.min(BARIS - 1, cj + r); j++) {
        for (let i = Math.max(0, ci - r); i <= Math.min(SISI - 1, ci + r); i++) {
          if (halang[j * SISI + i]) continue;
          const d = Math.hypot(tengahX(i) - x, tengahZ(j) - z);
          if (d < terdekat) {
            terdekat = d;
            hasil = j * SISI + i;
          }
        }
      }
    }
    return hasil;
  }

  // Batas blok yang harus dilewati dari satu blok ke blok lain, dicari per blok supaya tetap cepat di peta besar.
  function lewatBlok(dari, ke) {
    const nomor = (t) => (diPerumahan(t.x, t.z) ? blokDi(t.x, t.z, jumlahBlok) : 1);
    const awal = nomor(dari);
    const akhir = nomor(ke);
    if (awal === akhir) return [];
    const asal = new Map([[akhir, null]]); // ditelusuri dari tujuan supaya urutannya langsung benar
    const antre = [akhir];
    for (let k = 0; k < antre.length && !asal.has(awal); k++) {
      const { kol, baris } = letakBlok(antre[k]);
      for (const [dk, db] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const n = nomorDiSel(kol + dk, baris + db);
        if (n > jumlahBlok || asal.has(n)) continue;
        asal.set(n, antre[k]);
        antre.push(n);
      }
    }
    const titik = [];
    for (let n = awal; asal.get(n) != null; n = asal.get(n)) { // Pusat Kota bernomor 0
      const a = letakBlok(n);
      const b = letakBlok(asal.get(n));
      titik.push({ x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 + (a.baris === b.baris ? 1.9 : 0) });
    }
    return titik;
  }

  function cariJalur(dari, ke) {
    const jalur = [];
    let kini = dari;
    for (const t of [...lewatBlok(dari, ke), ke]) {
      const potongan = cariPotongan(kini, t);
      jalur.push(...potongan);
      kini = potongan.at(-1) ?? kini;
    }
    return jalur;
  }

  // Algoritma A*: selalu memeriksa kotak yang paling menjanjikan lebih dulu.
  function cariPotongan(dari, ke) {
    if (bebas(ke.x, ke.z) && lurus(dari, ke)) return [{ x: ke.x, z: ke.z }];
    const selAwal = selTerdekat(dari.x, dari.z);
    const selAkhir = selTerdekat(ke.x, ke.z);
    // Cukup memeriksa daerah di sekitar kedua titik.
    const [i1, i2] = [selAwal % SISI, selAkhir % SISI];
    const [j1, j2] = [Math.floor(selAwal / SISI), Math.floor(selAkhir / SISI)];
    const kiri = Math.max(0, Math.min(i1, i2) - PINGGIR);
    const atas = Math.max(0, Math.min(j1, j2) - PINGGIR);
    const lebar = Math.min(SISI, Math.max(i1, i2) + PINGGIR + 1) - kiri;
    const panjang = Math.min(BARIS, Math.max(j1, j2) + PINGGIR + 1) - atas;
    const tutup = (i, j) => halang[(j + atas) * SISI + i + kiri];
    const awal = (j1 - atas) * lebar + i1 - kiri;
    const akhir = (j2 - atas) * lebar + i2 - kiri;
    const ai = i2 - kiri;
    const aj = j2 - atas;
    const sisa = (n) => Math.hypot((n % lebar) - ai, Math.floor(n / lebar) - aj);

    const biaya = new Float32Array(lebar * panjang).fill(Infinity);
    const asal = new Int32Array(lebar * panjang).fill(-1);
    const selesai = new Uint8Array(lebar * panjang);
    const antre = []; // tumpukan biner [nilai, kotak], terkecil di depan
    const masuk = (nilai, n) => {
      let k = antre.push([nilai, n]) - 1;
      while (k > 0) {
        const induk = (k - 1) >> 1;
        if (antre[induk][0] <= antre[k][0]) break;
        [antre[induk], antre[k]] = [antre[k], antre[induk]];
        k = induk;
      }
    };
    const ambil = () => {
      const pertama = antre[0];
      const terakhir = antre.pop();
      if (antre.length) {
        antre[0] = terakhir;
        let k = 0;
        for (;;) {
          let kecil = k;
          for (const anak of [2 * k + 1, 2 * k + 2]) {
            if (anak < antre.length && antre[anak][0] < antre[kecil][0]) kecil = anak;
          }
          if (kecil === k) break;
          [antre[k], antre[kecil]] = [antre[kecil], antre[k]];
          k = kecil;
        }
      }
      return pertama[1];
    };

    biaya[awal] = 0;
    masuk(sisa(awal), awal);
    let terbaik = awal; // kalau tujuan terkurung, berhenti di titik terdekatnya
    while (antre.length) {
      const n = ambil();
      if (selesai[n]) continue;
      selesai[n] = 1;
      if (sisa(n) < sisa(terbaik)) terbaik = n;
      if (n === akhir) break;
      const i = n % lebar;
      const j = (n - i) / lebar;
      for (let dj = -1; dj <= 1; dj++) {
        for (let di = -1; di <= 1; di++) {
          if (!di && !dj) continue;
          const ni = i + di;
          const nj = j + dj;
          if (ni < 0 || nj < 0 || ni >= lebar || nj >= panjang) continue;
          const m = nj * lebar + ni;
          // Tidak boleh menyerobot sudut rintangan.
          if (tutup(ni, nj) || tutup(ni, j) || tutup(i, nj)) continue;
          const berat = basah[(nj + atas) * SISI + ni + kiri] ? BERAT_AIR : 1;
          const b = biaya[n] + (di && dj ? Math.SQRT2 : 1) * berat;
          if (b >= biaya[m]) continue;
          biaya[m] = b;
          asal[m] = n;
          masuk(b + sisa(m), m);
        }
      }
    }

    const titik = [];
    for (let n = terbaik; n !== -1; n = asal[n]) titik.push({ x: tengahX((n % lebar) + kiri), z: tengahZ(Math.floor(n / lebar) + atas) });
    titik.reverse();
    if (terbaik === akhir && bebas(ke.x, ke.z)) titik.push({ x: ke.x, z: ke.z });

    // Luruskan jalur: lewati titik yang tidak perlu supaya jalannya wajar.
    const jalur = [];
    let kini = { x: dari.x, z: dari.z };
    let k = 0;
    while (k < titik.length) {
      let jauh = k;
      for (let c = titik.length - 1; c > k; c--) {
        if (lurus(kini, titik[c])) {
          jauh = c;
          break;
        }
      }
      kini = titik[jauh];
      jalur.push(kini);
      k = jauh + 1;
    }
    return jalur;
  }

  return { bebas, cariJalur, aturJembatan, susun };
}

/* ---------- Tokoh ---------- */

const KECEPATAN = 6.5;
const LAJU_RENANG = 0.62; // dibanding berjalan
const LANGKAH_MAKS = 0.45; // sekali geser tidak boleh melompati rintangan tipis
const SERONG = [0, 0.4, 0.8, 1.2, 1.6, 2]; // sudut menghindar, dalam radian
const PANDANG = 0.6; // jarak yang diperiksa di depan tokoh

const bahan = (warna) => new THREE.MeshLambertMaterial({ color: warna, flatShading: true });

// Bentuk dan bahan yang sama untuk semua tokoh cukup dibuat sekali.
let bersama = null;
function bagianBersama() {
  bersama ??= {
    warnaTitik: new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }),
    bayangan: new THREE.MeshBasicMaterial({ color: '#16281f', transparent: true, opacity: 0.3, depthWrite: false }),

    lingkaran: new THREE.CircleGeometry(0.48, 16).rotateX(-Math.PI / 2),
  };
  return bersama;
}

/* ---------- Alat dan gerak bekerja ---------- */

const KERJA = new Set([...Object.values(GERAK_KERJA), GERAK_PANAH]);
const PANJANG_JORAN = 2;
const LETAK_JORAN = { y: 0.92, z: 0.42 };
const AIR = { y: -0.42, z: 3.1 }; // tempat pelampung, dihitung dari kaki pemancing

// Bentuk dan warnanya dipakai bersama oleh semua tokoh.
const simpananAlat = new Map();
function bagianAlat(nama, buat) {
  if (!simpananAlat.has(nama)) simpananAlat.set(nama, buat());
  return simpananAlat.get(nama);
}
const balokAlat = (x, y, z) => bagianAlat(`b${x},${y},${z}`, () => new THREE.BoxGeometry(x, y, z));
const warnaAlat = (kode) => bagianAlat(kode, () => bahan(kode));

function buatAlat(id, grup, tangan) {
  const semua = [];
  const taruh = (bentuk, warna, [x, y, z], induk = grup) => {
    const m = new THREE.Mesh(bentuk, warnaAlat(warna));
    m.position.set(x, y, z);
    induk.add(m);
    semua.push(m);
    return m;
  };
  const alat = { semua };
  const gagang = (panjang) => taruh(balokAlat(0.06, 0.06, panjang), '#a06a40', [0, -0.46, panjang / 2 - 0.18], tangan);
  if (id === 'tebang') {
    gagang(1);
    taruh(balokAlat(0.07, 0.34, 0.24), '#aab4ba', [0, -0.6, 0.72], tangan);
    alat.kayu = taruh(bagianAlat('kayu', () => new THREE.CylinderGeometry(0.17, 0.17, 0.42, 8)), '#c08a56', [0, 0.66, 1]);
    alat.belah = [-1, 1].map((sisi) => {
      const b = taruh(balokAlat(0.15, 0.42, 0.24), '#e0b983', [0, 0.3, 1]);
      b.userData.sisi = sisi;
      return b;
    });
  } else if (id === 'gali') {
    gagang(1);
    taruh(balokAlat(0.08, 0.8, 0.1), '#7e8a92', [0, -0.46, 0.76], tangan);
    alat.serpih = [-1, 0, 1].map((sisi) => {
      const b = taruh(balokAlat(0.13, 0.13, 0.13), '#c98253', [0, 0.3, 1.1]);
      b.userData.sisi = sisi;
      return b;
    });
  } else if (id === 'panen') {
    taruh(balokAlat(0.06, 0.06, 0.24), '#a06a40', [0, -0.46, 0.06], tangan);
    const sabit = taruh(bagianAlat('sabit', () => new THREE.TorusGeometry(0.2, 0.03, 4, 10, Math.PI * 1.1)), '#c5ced3', [0, -0.46, 0.36], tangan);
    sabit.rotation.set(Math.PI / 2, 0, -0.6);
    alat.ikat = taruh(bagianAlat('ikat', () => new THREE.ConeGeometry(0.17, 0.62, 6)), '#e3b341', [-0.3, 1.75, 0.3]);
    alat.ikat.rotation.x = Math.PI;
  } else if (id === 'pancing') {
    alat.joran = new THREE.Group();
    alat.joran.position.set(0, LETAK_JORAN.y, LETAK_JORAN.z);
    grup.add(alat.joran);
    semua.push(alat.joran);
    const batang = new THREE.Mesh(bagianAlat('joran', () => new THREE.CylinderGeometry(0.014, 0.035, PANJANG_JORAN, 5).translate(0, PANJANG_JORAN / 2, 0)), warnaAlat('#8a5a35'));
    alat.joran.add(batang);
    alat.tali = taruh(balokAlat(0.014, 1, 0.014), '#f4f1e8', [0, 0, 0]);
    alat.pelampung = taruh(bagianAlat('pelampung', () => new THREE.IcosahedronGeometry(0.09, 1)), '#d1402f', [0, AIR.y, AIR.z]);
    alat.ikan = taruh(bagianAlat('ikan', () => new THREE.OctahedronGeometry(0.2).scale(0.5, 1.5, 0.8)), '#74bcc4', [0, 0, 0]);
    const ekor = new THREE.Mesh(bagianAlat('ekor', () => new THREE.ConeGeometry(0.13, 0.2, 4)), warnaAlat('#4f97a8'));
    ekor.position.y = -0.34;
    alat.ikan.add(ekor);
  } else if (id === GERAK_PANAH) {
    const kiri = grup.userData.lenganKiri;
    alat.busur = new THREE.Group();
    alat.busur.position.set(0, -0.5, 0.06);
    kiri.add(alat.busur);
    semua.push(alat.busur);
    const kayu = new THREE.Mesh(bagianAlat('busur', () => new THREE.TorusGeometry(0.62, 0.03, 5, 14, Math.PI * 0.84).rotateZ(-Math.PI * 0.42).rotateY(-Math.PI / 2).rotateX(Math.PI / 2).translate(0, 0.5, 0)), warnaAlat('#8a5a35'));
    alat.busur.add(kayu);
    alat.anak = taruh(balokAlat(0.025, 0.025, 0.95), '#c9a26a', [0, 1.06, 0.6]);
    alat.tarik = 0;
  } else {
    alat.mutiara = taruh(bagianAlat('mutiara', () => new THREE.IcosahedronGeometry(0.13, 1)), '#ffffff', [0, 1.12, 0.6]);
    alat.gelembung = [-0.25, 0.05, 0.3].map((x) => taruh(bagianAlat('gelembung', () => new THREE.IcosahedronGeometry(0.09, 1)), '#eafaff', [x, 0, x]));
  }
  return alat;
}

const lunak = (t) => { const k = Math.min(1, Math.max(0, t)); return k * k * (3 - 2 * k); };
const antara = (a, b, t) => a + (b - a) * lunak(t);

// Pose bekerja. "t" adalah detik sejak aksi dimulai, null berarti sedang bersiap.
// Mengembalikan seberapa tinggi badan dinaikkan dan seberapa condong ke depan.
function poseKerja(id, alat, t, waktu, kaki, lengan) {
  const kedua = (x, z = 0.4) => {
    lengan[0].rotation.set(x, 0, z);
    lengan[1].rotation.set(x, 0, -z);
  };
  if (id === 'tebang' || id === 'gali') {
    // Tiga ayunan dalam sekali kerja.
    const satu = LAMA_KERJA / 3;
    const u = t === null ? 0 : (t % satu) / satu;
    const ayun = t === null ? -0.95 : u < 0.62 ? antara(-0.95, -2.75, u / 0.62) : antara(-2.75, -0.95, (u - 0.62) / 0.2);
    kedua(ayun);
    kaki[0].rotation.x = 0.22;
    kaki[1].rotation.x = -0.22;
    const pecah = t === null ? 0 : t - satu * 2.82; // setelah ayunan terakhir
    if (id === 'tebang') {
      alat.kayu.visible = pecah <= 0;
      for (const b of alat.belah) {
        b.visible = pecah > 0;
        b.position.set(b.userData.sisi * (0.1 + Math.min(0.4, pecah * 1.8)), Math.max(0.2, 0.66 - pecah * 1.4), 1);
        b.rotation.z = -b.userData.sisi * Math.min(1.3, pecah * 5);
      }
    } else {
      const lompat = u > 0.8 ? (u - 0.8) / 0.2 : 0;
      for (const b of alat.serpih) {
        b.visible = t !== null && lompat > 0;
        b.position.set(b.userData.sisi * (0.15 + lompat * 0.45), 0.35 + Math.sin(lompat * Math.PI) * 0.5, 1.1);
      }
    }
    return { y: 0, condong: t === null ? 0.05 : u < 0.62 ? -0.08 : 0.2 };
  }
  if (id === 'panen') {
    const angkat = t === null ? 0 : lunak((t - 1.65) / 0.3);
    const sabet = t === null ? 0 : Math.sin(t * 7.5) * (1 - angkat);
    lengan[1].rotation.set(-0.95, 0, -0.15 - sabet * 0.55);
    lengan[0].rotation.set(antara(-0.85, -2.7, angkat), 0, 0.3 * (1 - angkat));
    alat.ikat.visible = angkat > 0.4;
    return { y: 0, condong: t === null ? 0.2 : antara(0.5, 0, angkat) };
  }
  if (id === 'pancing') {
    // Tarik ke belakang, lempar, tunggu sampai pelampung tenggelam, lalu angkat.
    let miring = 0.95;
    if (t !== null) {
      if (t < 0.4) miring = antara(0.95, -0.7, t / 0.4);
      else if (t < 1.7) miring = antara(-0.7, 0.95, (t - 0.4) / 0.2);
      else miring = antara(0.95, 0.1, (t - 1.7) / 0.3);
    }
    const dapat = t !== null && t > 1.75;
    alat.joran.rotation.x = miring;
    const ujung = { y: LETAK_JORAN.y + Math.cos(miring) * PANJANG_JORAN, z: LETAK_JORAN.z + Math.sin(miring) * PANJANG_JORAN };
    const p = alat.pelampung.position;
    if (t !== null && t < 0.5) p.set(0, ujung.y - 0.45, ujung.z); // tali tergulung saat ditarik
    else if (t !== null && t < 0.8) {
      const k = lunak((t - 0.5) / 0.3);
      p.set(0, antara(ujung.y, AIR.y, k) + Math.sin(k * Math.PI) * 0.5, antara(ujung.z, AIR.z, k));
    } else if (dapat) {
      const k = lunak((t - 1.75) / 0.35);
      p.set(0, antara(AIR.y, ujung.y - 0.75, k), antara(AIR.z, ujung.z, k));
    } else {
      const disambar = t !== null && t > 1.35;
      p.set(0, AIR.y + Math.sin(waktu * (disambar ? 24 : 2.6)) * (disambar ? 0.09 : 0.035) - (disambar ? 0.08 : 0), AIR.z);
    }
    alat.ikan.visible = dapat;
    alat.ikan.position.set(0, p.y - 0.34, p.z);
    alat.ikan.rotation.z = Math.sin(waktu * 18) * 0.35;
    const dy = p.y - ujung.y;
    const dz = p.z - ujung.z;
    alat.tali.position.set(0, (p.y + ujung.y) / 2, (p.z + ujung.z) / 2);
    alat.tali.scale.y = Math.hypot(dy, dz);
    alat.tali.rotation.x = Math.atan2(dz, dy);
    kedua(-0.55 - (0.95 - miring) * 0.75, 0.55);
    kaki[0].rotation.x = 0.12;
    kaki[1].rotation.x = -0.12;
    return { y: 0.14, condong: dapat ? -0.12 : 0 };
  }
  if (id === GERAK_PANAH) {
    // Badan menyamping: lengan kiri memegang busur, lengan kanan menarik tali.
    lengan[0].rotation.set(-1.52, 0, 0.12);
    lengan[1].rotation.set(-1.45 + alat.tarik * 0.2, 0, -0.35 - alat.tarik * 0.35);
    alat.anak.position.set(-0.2, 1.06, 0.74 - alat.tarik * 0.34);
    kaki[0].rotation.x = -0.2;
    kaki[1].rotation.x = 0.2;
    return { y: 0, condong: 0 };
  }
  // Menyelam: melompat, hilang di bawah air, lalu muncul membawa mutiara.
  const y = t === null ? -0.3 : t < 0.35 ? antara(-0.3, 0.45, t / 0.35) : t < 0.8 ? antara(0.45, -2.7, (t - 0.35) / 0.45) : t < 1.7 ? -2.7 : antara(-2.7, -0.3, (t - 1.7) / 0.35);
  const muncul = t !== null && t > 1.75;
  if (muncul) kedua(-1.6, 0.5); // memegang mutiara di depan dada
  else kedua(t === null ? -0.5 : -2.9, t === null ? -0.35 : 0.2);
  alat.mutiara.visible = muncul;
  for (const [i, g] of alat.gelembung.entries()) {
    g.visible = t !== null && t > 0.75 && t < 1.8;
    g.position.y = 0.16 - y + ((waktu * 1.4 + i * 0.33) % 1) * 0.5;
  }
  return { y, condong: 0 };
}

// Satu tokoh: tampilan dan ayunan langkahnya. Dipakai pengunjung dan warga lain.
export function buatBadan() {
  const b = bagianBersama();
  const { warnaTitik } = b;
  const grup = new THREE.Group();
  const benda = (bentuk, warna, x = 0, y = 0, z = 0, induk = grup) => {
    const m = new THREE.Mesh(bentuk, warna);
    m.position.set(x, y, z);
    induk.add(m);
    return m;
  };

  // Kaki dan lengan berporos di pangkalnya supaya bisa berayun.
  const awal = bentukBadan(RUPA_AWAL);
  const kaki = [-0.12, 0.12].map((x) => benda(awal.kaki, warnaTitik, x, 0.44));
  const lengan = [-0.31, 0.31].map((x) => benda(awal.lengan, warnaTitik, x, 1.02));
  grup.userData.lenganKiri = lengan[0];
  const tubuh = benda(awal.badan, warnaTitik);

  const bayangan = benda(b.lingkaran, b.bayangan, 0, 0.17);
  bayangan.renderOrder = 1;
  grup.scale.setScalar(1.12);
  grup.rotation.order = 'YXZ'; // berputar dulu, baru condong ke depan

  const alat = {}; // alat kerja, dibuat saat pertama kali dipakai
  let aksi = null; // detik sejak aksi kerja dimulai
  let berulang = true; // warga lain mengulang sendiri, tokoh kita menunggu tombol
  let waktu = 0;
  const bekerja = () => KERJA.has(gerak);
  function pasangAlat() {
    if (bekerja()) alat[gerak] ??= buatAlat(gerak, grup, lengan[1]);
    for (const [id, a] of Object.entries(alat)) for (const m of a.semua) m.visible = id === gerak;
    for (const k of garasi.values()) k.grup.visible = k === naik && !bekerja() && !basah;
  }

  const garasi = new Map(); // kendaraan yang pernah dipakai tokoh ini
  let naik = null; // kendaraan yang sedang dipakai
  let basah = false; // sedang di air, kendaraannya ditinggal di tepi
  let selam = 0; // seberapa dalam badannya, dihaluskan supaya tidak melompat di tepi air
  let telungkup = 0;
  let hadap = 0;
  let langkah = 0;
  let ayun = 0;
  let gerak = null; // lambaian dan lainnya, lihat GERAK di usaha.js
  let sisaGerak = 0;

  return {
    grup,
    hadapKe(sudut) { hadap = sudut; },
    get gerak() { return gerak; },
    aturGerak(id, ulangi = true) {
      gerak = id;
      sisaGerak = KERJA.has(id) ? Infinity : GERAK.find((g) => g.id === id)?.lama ?? 0;
      berulang = ulangi;
      aksi = ulangi && KERJA.has(id) ? 0 : null;
      pasangAlat();
    },
    mulaiAksi() { aksi = 0; },
    aturTarik(nilai) { if (alat[GERAK_PANAH]) alat[GERAK_PANAH].tarik = nilai; },
    get kendaraan() { return naik?.id ?? null; },
    get laju() { return basah ? LAJU_RENANG : naik?.sifat.laju ?? 1; },
    get berenang() { return basah; },
    get naikan() { return basah ? -0.6 : naik && !bekerja() ? naik.sifat.sadel : 0; }, // untuk tinggi kamera
    aturKendaraan(id) {
      if ((naik?.id ?? null) === id) return;
      if (id && !garasi.has(id)) {
        const k = buatKendaraan(id);
        garasi.set(id, k);
        grup.add(k.grup);
      }
      naik = id ? garasi.get(id) : null;
      pasangAlat();
    },
    aturRupa(rupa) {
      const bentuk = bentukBadan(rupa);
      tubuh.geometry = bentuk.badan;
      for (const l of lengan) l.geometry = bentuk.lengan;
      for (const k of kaki) k.geometry = bentuk.kaki;
      const [lebar, tinggi] = (POSTUR.find((p) => p.id === rupa.postur) ?? POSTUR[0]).ukuran;
      grup.scale.set(lebar, tinggi, lebar);
    },

    // Memutar badan dan mengayunkan langkah. Mengembalikan true selama masih terlihat bergerak.
    gerakkan(dt, bergerak) {
      const selisih = Math.atan2(Math.sin(hadap - grup.rotation.y), Math.cos(hadap - grup.rotation.y));
      grup.rotation.y += selisih * Math.min(1, dt * 12);
      ayun += ((bergerak ? 1 : 0) - ayun) * Math.min(1, dt * 10);
      langkah += dt * 11;
      const s = Math.sin(langkah) * 0.75 * ayun;
      kaki[0].rotation.x = s;
      kaki[1].rotation.x = -s;
      lengan[0].rotation.x = -s * 0.8;
      lengan[1].rotation.x = s * 0.8;
      for (const l of lengan) l.rotation.z = 0;
      for (const k of kaki) k.rotation.z = 0;
      const air = airDi(grup.position.x, grup.position.z);
      const renang = Boolean(air?.renang) && !bekerja();
      if (renang !== basah) {
        basah = renang;
        pasangAlat();
      }
      grup.position.y = Math.abs(Math.cos(langkah)) * 0.06 * ayun;
      grup.rotation.x = 0;

      if (gerak && (bergerak || (sisaGerak -= dt) <= 0)) {
        gerak = null;
        pasangAlat();
      }
      if (bekerja()) {
        waktu += dt;
        if (aksi !== null) {
          aksi += dt;
          if (aksi >= LAMA_KERJA + (berulang ? 0.9 : 0)) aksi = berulang ? 0 : null;
        }
        const pose = poseKerja(gerak, alat[gerak], aksi === null || aksi >= LAMA_KERJA ? null : aksi, waktu, kaki, lengan);
        grup.position.y = pose.y;
        grup.rotation.x = pose.condong;
      } else if (naik?.grup.visible && gerak !== 'duduk') {
        const { sadel, berdiri } = naik.sifat;
        const guncang = naik.gerakkan(dt, ayun, langkah);
        grup.position.y = sadel + guncang;
        naik.grup.position.y = -sadel / grup.scale.y;
        for (const l of lengan) l.rotation.x = -0.95;
        if (berdiri) {
          kaki[0].rotation.x = 0.16;
          kaki[1].rotation.x = -0.16;
        } else if (naik.id === 'sepeda') { // kakinya mengayuh
          kaki[0].rotation.x = -0.5 + s * 0.7;
          kaki[1].rotation.x = -0.5 - s * 0.7;
        } else { // kakinya mengapit kuda
          for (const [i, k] of kaki.entries()) k.rotation.set(-0.45, 0, i ? 0.95 : -0.95);
        }
      }
      const irama = Math.sin(langkah);
      if (gerak === 'lambai') {
        lengan[1].rotation.x = 0;
        lengan[1].rotation.z = 2.6 + irama * 0.35;
      } else if (gerak === 'tepuk') {
        for (const [i, l] of lengan.entries()) {
          l.rotation.x = -1.35;
          l.rotation.z = (i ? -1 : 1) * (0.42 + irama * 0.22);
        }
      } else if (gerak === 'lompat') {
        grup.position.y += Math.abs(Math.sin(langkah * 0.6)) * 0.55;
        lengan[0].rotation.z = -2.5;
        lengan[1].rotation.z = 2.5;
      } else if (gerak === 'duduk') {
        grup.position.y = -0.34;
        for (const k of kaki) k.rotation.x = -1.45;
        for (const l of lengan) l.rotation.x = -0.5;
      }
      // Masuk ke air: turun mengikuti dasar yang landai, lalu berenang di permukaan.
      const tujuanSelam = !air ? 0 : renang ? air.muka - (ayun > 0.4 ? 0.3 : 1.08) + Math.sin(langkah * 0.35) * 0.05 : air.dasar;
      selam += (tujuanSelam - selam) * Math.min(1, dt * 7);
      telungkup += ((renang && ayun > 0.4 ? 1.32 : 0) - telungkup) * Math.min(1, dt * 7);
      if (air || Math.abs(selam) > 0.02) grup.position.y += selam;
      if (renang) {
        grup.rotation.x = telungkup;
        if (ayun > 0.4) { // gaya bebas
          for (const [i, l] of lengan.entries()) l.rotation.set(-langkah * 0.55 - i * Math.PI, 0, i ? 0.15 : -0.15);
          for (const [i, k] of kaki.entries()) k.rotation.x = Math.sin(langkah * 1.6 + i * Math.PI) * 0.4;
        } else for (const [i, l] of lengan.entries()) l.rotation.set(-0.4, 0, (i ? 1 : -1) * (1.15 + Math.sin(langkah * 0.4) * 0.3));
      }
      bayangan.position.y = 0.17 - grup.position.y / grup.scale.y;
      bayangan.visible = gerak !== 'selam' && gerak !== 'pancing' && !air;
      const diam = !gerak || gerak === 'duduk';
      return bergerak || !diam || renang || Math.abs(tujuanSelam - selam) > 0.02 || ayun > 0.02 || Math.abs(selisih) > 0.02;
    },
  };
}

export function buatTokoh(rintangan) {
  const peta = buatPeta(rintangan);
  const badan = buatBadan();
  const { grup, hadapKe, aturRupa, gerakkan } = badan;

  let jalur = [];
  let saatTiba = null;
  let arahTombol = null;
  let sisi = 1;
  let sedangJalan = false;
  let rem = 1; // di luar lintasan lomba, lajunya dikurangi

  function berhenti() {
    jalur = [];
    saatTiba = null;
    arahTombol = null;
  }

  function maju(dx, dz) {
    const p = grup.position;
    hadapKe(Math.atan2(dx, dz));
    // Kalau terhalang, serong sedikit demi sedikit sampai bisa mengitari rintangan.
    // Sisi yang dipilih diingat supaya tidak bolak-balik.
    // Yang diperiksa bukan hanya langkah ini, tetapi juga setengah langkah kaki di depannya.
    const jauh = Math.max(1, PANDANG / Math.hypot(dx, dz));
    for (const pandang of [jauh, 1]) {
      for (const arah of [sisi, -sisi]) {
        for (const serong of SERONG) {
          const s = Math.sin(serong * arah);
          const c = Math.cos(serong);
          const kx = dx * c + dz * s;
          const kz = dz * c - dx * s;
          if (!peta.bebas(p.x + kx, p.z + kz) || !peta.bebas(p.x + kx * pandang, p.z + kz * pandang)) continue;
          p.x += kx;
          p.z += kz;
          sisi = arah;
          return;
        }
      }
    }
  }

  return {
    grup,
    berhenti,
    bebas: peta.bebas,
    aturJembatan: peta.aturJembatan,
    aturLuas: peta.susun,
    hadapKe,
    aturRupa,
    aturGerak: badan.aturGerak,
    mulaiAksi: badan.mulaiAksi,
    aturKendaraan: badan.aturKendaraan,
    aturTarik: badan.aturTarik,
    aturRem(nilai) { rem = nilai; },
    get berjalan() { return sedangJalan; },
    get gerak() { return badan.gerak; },
    get kendaraan() { return badan.kendaraan; },
    get naikan() { return badan.naikan; },

    jarakKe: (t) => Math.hypot(grup.position.x - t.x, grup.position.z - t.z),

    // Mengembalikan titik akhir yang benar-benar bisa dicapai.
    jalanKe(x, z, tiba = null) {
      jalur = peta.cariJalur(grup.position, { x, z });
      saatTiba = tiba;
      arahTombol = null;
      return jalur.at(-1) ?? { x: grup.position.x, z: grup.position.z };
    },

    // Berjalan lurus tanpa mencari jalan, untuk naik ke titian atau masuk ke sawah.
    jalanLurus(x, z, tiba) {
      jalur = [{ x, z }];
      saatTiba = tiba;
      arahTombol = null;
    },

    // Untuk papan ketik dan analog: vektor sepanjang 0 sampai 1, atau null.
    arahkan(arah) {
      if (arah) {
        jalur = [];
        saatTiba = null;
      }
      arahTombol = arah;
    },

    // Dipanggil tiap bingkai. Mengembalikan true selama tokoh masih bergerak.
    majukan(dt) {
      let sisa = KECEPATAN * badan.laju * rem * dt;
      const bergerak = jalur.length > 0 || arahTombol !== null;
      sedangJalan = bergerak;

      if (arahTombol) {
        for (; sisa > 0; sisa -= LANGKAH_MAKS) {
          const n = Math.min(sisa, LANGKAH_MAKS);
          maju(arahTombol.x * n, arahTombol.z * n);
        }
      } else {
        while (jalur.length && sisa > 0) {
          const p = grup.position;
          const dx = jalur[0].x - p.x;
          const dz = jalur[0].z - p.z;
          const d = Math.hypot(dx, dz);
          if (d > 0.01) hadapKe(Math.atan2(dx, dz));
          if (d <= sisa) {
            p.x = jalur[0].x;
            p.z = jalur[0].z;
            jalur.shift();
            sisa -= d;
          } else {
            p.x += (dx / d) * sisa;
            p.z += (dz / d) * sisa;
            sisa = 0;
          }
        }
      }

      const masihTerlihat = gerakkan(dt, bergerak);
      if (bergerak && !jalur.length && saatTiba) {
        const tiba = saatTiba;
        saatTiba = null;
        tiba();
      }
      return masihTerlihat;
    },
  };
}
