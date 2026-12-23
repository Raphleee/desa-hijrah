// tokoh.js: bentuk tokoh, tokoh yang dikendalikan pengunjung, dan cara ia mencari jalan.
// Tokoh sengaja dibuat tanpa wajah.

import * as THREE from 'three';
import { WARNA_BAJU, diDarat, diJembatanTaman } from './pilihan.js';

/* ---------- Peta: kotak-kotak kecil, boleh dilewati atau tidak ---------- */

const UKURAN = 0.5;
const SISI = 236; // jumlah kotak ke samping: 236 x 0,5 = 118, sampai ujung Pulau Jelajah
const BARIS = 232; // jumlah kotak ke depan, sampai ujung kampung
const AWAL = -34; // tepi kiri dan tepi belakang peta
const BADAN = 0.35;

export function buatPeta(rintangan) {
  const halang = new Uint8Array(SISI * BARIS);
  const tengah = (i) => (i + 0.5) * UKURAN + AWAL;
  const keSel = (v) => Math.floor((v - AWAL) / UKURAN);
  const jepit = (v, batas) => Math.min(batas - 1, Math.max(0, v));

  for (let j = 0; j < BARIS; j++) {
    for (let i = 0; i < SISI; i++) if (!diDarat(tengah(i), tengah(j), 1)) halang[j * SISI + i] = 1;
  }
  // Tiap rintangan cukup menandai kotak di sekitarnya.
  for (const r of rintangan) {
    const jari = r.jari + BADAN;
    for (let j = jepit(keSel(r.z - jari), BARIS); j <= jepit(keSel(r.z + jari), BARIS); j++) {
      for (let i = jepit(keSel(r.x - jari), SISI); i <= jepit(keSel(r.x + jari), SISI); i++) {
        if (Math.hypot(tengah(i) - r.x, tengah(j) - r.z) < jari) halang[j * SISI + i] = 1;
      }
    }
  }

  // Jembatan Taman baru bisa dilewati setelah proyeknya selesai.
  function aturJembatan(terbuka) {
    for (let j = 0; j < BARIS; j++) {
      for (let i = 0; i < SISI; i++) {
        const x = tengah(i);
        const z = tengah(j);
        if (diJembatanTaman(x, z)) halang[j * SISI + i] = terbuka && diDarat(x, z, 1) ? 0 : 1;
      }
    }
  }
  aturJembatan(false);

  function bebas(x, z) {
    const i = keSel(x);
    const j = keSel(z);
    return i >= 0 && j >= 0 && i < SISI && j < BARIS && !halang[j * SISI + i];
  }

  // Bisakah berjalan lurus dari a ke b tanpa menabrak?
  function lurus(a, b) {
    const jarak = Math.hypot(b.x - a.x, b.z - a.z);
    const n = Math.ceil(jarak / 0.2);
    for (let k = 1; k <= n; k++) {
      if (!bebas(a.x + ((b.x - a.x) * k) / n, a.z + ((b.z - a.z) * k) / n)) return false;
    }
    return true;
  }

  // Kotak bebas terdekat, misalnya saat yang diketuk adalah pohon.
  function selTerdekat(x, z) {
    const ci = jepit(keSel(x), SISI);
    const cj = jepit(keSel(z), BARIS);
    let hasil = -1;
    let terdekat = Infinity;
    for (let r = 0; r < BARIS && hasil < 0; r++) {
      for (let j = Math.max(0, cj - r); j <= Math.min(BARIS - 1, cj + r); j++) {
        for (let i = Math.max(0, ci - r); i <= Math.min(SISI - 1, ci + r); i++) {
          if (halang[j * SISI + i]) continue;
          const d = Math.hypot(tengah(i) - x, tengah(j) - z);
          if (d < terdekat) {
            terdekat = d;
            hasil = j * SISI + i;
          }
        }
      }
    }
    return hasil;
  }

  // Algoritma A*: selalu memeriksa kotak yang paling menjanjikan lebih dulu.
  function cariJalur(dari, ke) {
    if (bebas(ke.x, ke.z) && lurus(dari, ke)) return [{ x: ke.x, z: ke.z }];
    const awal = selTerdekat(dari.x, dari.z);
    const akhir = selTerdekat(ke.x, ke.z);
    const ai = akhir % SISI;
    const aj = (akhir - ai) / SISI;
    const sisa = (n) => Math.hypot((n % SISI) - ai, Math.floor(n / SISI) - aj);

    const biaya = new Float32Array(SISI * BARIS).fill(Infinity);
    const asal = new Int32Array(SISI * BARIS).fill(-1);
    const selesai = new Uint8Array(SISI * BARIS);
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
      const i = n % SISI;
      const j = (n - i) / SISI;
      for (let dj = -1; dj <= 1; dj++) {
        for (let di = -1; di <= 1; di++) {
          if (!di && !dj) continue;
          const ni = i + di;
          const nj = j + dj;
          if (ni < 0 || nj < 0 || ni >= SISI || nj >= BARIS) continue;
          const m = nj * SISI + ni;
          // Tidak boleh menyerobot sudut rintangan.
          if (halang[m] || halang[j * SISI + ni] || halang[nj * SISI + i]) continue;
          const b = biaya[n] + (di && dj ? Math.SQRT2 : 1);
          if (b >= biaya[m]) continue;
          biaya[m] = b;
          asal[m] = n;
          masuk(b + sisa(m), m);
        }
      }
    }

    const titik = [];
    for (let n = terbaik; n !== -1; n = asal[n]) titik.unshift({ x: tengah(n % SISI), z: tengah(Math.floor(n / SISI)) });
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

  return { bebas, cariJalur, aturJembatan };
}

/* ---------- Tokoh ---------- */

const KECEPATAN = 6.5;
const KULIT = '#d9a06f';
const bahan = (warna) => new THREE.MeshLambertMaterial({ color: warna, flatShading: true });

// Bentuk dan bahan yang sama untuk semua tokoh cukup dibuat sekali.
let bersama = null;
function bagianBersama() {
  const tabung = (a, b, t, sisi = 9) => new THREE.CylinderGeometry(a, b, t, sisi).translate(0, t / 2, 0);
  bersama ??= {
    kulit: bahan(KULIT),
    gelap: bahan('#2c3a42'),
    bayangan: new THREE.MeshBasicMaterial({ color: '#16281f', transparent: true, opacity: 0.3, depthWrite: false }),
    kaki: new THREE.BoxGeometry(0.15, 0.44, 0.19).translate(0, -0.2, 0.01),
    lengan: new THREE.BoxGeometry(0.13, 0.46, 0.15).translate(0, -0.2, 0),
    tangan: new THREE.IcosahedronGeometry(0.085),
    badanPeci: tabung(0.22, 0.31, 0.72),
    kepalaPeci: new THREE.IcosahedronGeometry(0.26, 1),
    peci: tabung(0.23, 0.25, 0.19, 12),
    gamis: tabung(0.22, 0.42, 0.98),
    kerudungBawah: tabung(0.16, 0.37, 0.4),
    kerudungAtas: new THREE.IcosahedronGeometry(0.31, 1),
    wajah: new THREE.IcosahedronGeometry(0.22, 1).scale(1, 1.08, 0.8),
    lingkaran: new THREE.CircleGeometry(0.48, 16).rotateX(-Math.PI / 2),
  };
  return bersama;
}

// Satu tokoh: tampilan dan ayunan langkahnya. Dipakai pengunjung dan warga lain.
export function buatBadan() {
  const b = bagianBersama();
  const { kulit, gelap } = b;
  const grup = new THREE.Group();
  const baju = bahan(WARNA_BAJU[0].kode);
  const kain = bahan('#ffffff');
  const benda = (bentuk, warna, x = 0, y = 0, z = 0, induk = grup) => {
    const m = new THREE.Mesh(bentuk, warna);
    m.position.set(x, y, z);
    induk.add(m);
    return m;
  };

  // Kaki dan lengan berporos di pangkalnya supaya bisa berayun.
  const kaki = [-0.12, 0.12].map((x) => benda(b.kaki, gelap, x, 0.44));
  const lengan = [-0.31, 0.31].map((x) => {
    const l = benda(b.lengan, baju, x, 1.02);
    benda(b.tangan, kulit, 0, -0.46, 0, l);
    return l;
  });

  const peci = new THREE.Group();
  benda(b.badanPeci, baju, 0, 0.38, 0, peci);
  benda(b.kepalaPeci, kulit, 0, 1.33, 0, peci);
  benda(b.peci, gelap, 0, 1.43, 0, peci);

  const kerudung = new THREE.Group();
  benda(b.gamis, baju, 0, 0.12, 0, kerudung);
  benda(b.kerudungBawah, kain, 0, 0.84, 0, kerudung);
  benda(b.kerudungAtas, kain, 0, 1.34, -0.04, kerudung);
  benda(b.wajah, kulit, 0, 1.32, 0.13, kerudung);
  grup.add(peci, kerudung);

  benda(b.lingkaran, b.bayangan, 0, 0.17).renderOrder = 1;
  grup.scale.setScalar(1.12);

  let hadap = 0;
  let langkah = 0;
  let ayun = 0;

  return {
    grup,
    hadapKe(sudut) { hadap = sudut; },
    lepas() {
      baju.dispose();
      kain.dispose();
    },

    aturRupa({ jenis, baju: nomor }) {
      peci.visible = jenis === 'peci';
      kerudung.visible = !peci.visible;
      baju.color.set(WARNA_BAJU[nomor].kode);
      // Kerudung memakai warna baju yang lebih muda.
      kain.color.set(WARNA_BAJU[nomor].kode).lerp(new THREE.Color('#ffffff'), 0.55);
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
      grup.position.y = Math.abs(Math.cos(langkah)) * 0.06 * ayun;
      return bergerak || ayun > 0.02 || Math.abs(selisih) > 0.02;
    },
  };
}

export function buatTokoh(rintangan) {
  const peta = buatPeta(rintangan);
  const { grup, hadapKe, aturRupa, gerakkan } = buatBadan();

  let jalur = [];
  let saatTiba = null;
  let arahTombol = null;

  function berhenti() {
    jalur = [];
    saatTiba = null;
    arahTombol = null;
  }

  function maju(dx, dz) {
    const p = grup.position;
    hadapKe(Math.atan2(dx, dz));
    // Kalau terhalang, coba menyusuri sisi rintangan.
    if (peta.bebas(p.x + dx, p.z + dz)) {
      p.x += dx;
      p.z += dz;
    } else if (peta.bebas(p.x + dx, p.z)) p.x += dx;
    else if (peta.bebas(p.x, p.z + dz)) p.z += dz;
  }

  return {
    grup,
    berhenti,
    bebas: peta.bebas,
    aturJembatan: peta.aturJembatan,
    hadapKe,
    aturRupa,

    jarakKe: (t) => Math.hypot(grup.position.x - t.x, grup.position.z - t.z),

    // Mengembalikan titik akhir yang benar-benar bisa dicapai.
    jalanKe(x, z, tiba = null) {
      jalur = peta.cariJalur(grup.position, { x, z });
      saatTiba = tiba;
      arahTombol = null;
      return jalur.at(-1) ?? { x: grup.position.x, z: grup.position.z };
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
      let sisa = KECEPATAN * dt;
      const bergerak = jalur.length > 0 || arahTombol !== null;

      if (arahTombol) {
        maju(arahTombol.x * sisa, arahTombol.z * sisa);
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
