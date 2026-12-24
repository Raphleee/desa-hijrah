// orang.js: tokoh warga lain yang sedang online. Hanya gambar; datanya datang dari bertemu.js.

import { buatBadan } from './tokoh.js';

const TINGGI_NAMA = 2.3;

// "arahKerja" berisi arah hadap tiap gerak kerja, misalnya menghadap laut saat memancing.
export function buatKerumunan(scene, buatLabel, buangLabel, saatKlik, arahKerja) {
  const semua = new Map();

  function tulis(o, teks) {
    if (o.label.isi.textContent === teks) return;
    o.label.isi.textContent = teks;
    o.label.lebar = o.label.tombol.offsetWidth || o.label.lebar;
  }

  function tambah(d) {
    const badan = buatBadan();
    const [x, z] = d.titik.at(-1);
    badan.grup.position.set(x, 0, z);
    const k = { x, z, tinggi: TINGGI_NAMA };
    const label = buatLabel(d.nama, k, () => saatKlik(d.id));
    label.tombol.classList.add('label-orang');
    label.orang = true;
    scene.add(badan.grup);
    const o = { badan, k, label, nama: d.nama, jalur: [], laju: 0, nomor: d.nomor, gerak: null, tunda: null };
    semua.set(d.id, o);
    return o;
  }

  function buang(id) {
    const o = semua.get(id);
    scene.remove(o.badan.grup);

    buangLabel(o.label);
    semua.delete(id);
  }

  return {
    // jeda: perkiraan detik sampai kabar berikutnya, supaya langkahnya tidak tersendat.
    atur(daftar, jeda) {
      const ada = new Set(daftar.map((d) => d.id));
      for (const id of [...semua.keys()]) if (!ada.has(id)) buang(id);
      for (const d of daftar) {
        const o = semua.get(d.id) ?? tambah(d);
        o.nama = d.nama;
        o.badan.aturRupa(d);
        o.badan.aturKendaraan(d.naik ?? (d.sepeda ? 'sepeda' : null));
        // Geraknya dimulai setelah ia selesai berjalan ke tempatnya.
        const gerak = d.gerak ?? null;
        if (gerak !== o.gerak) {
          o.gerak = gerak;
          o.tunda = gerak;
          if (!gerak) o.badan.aturGerak(null);
        }
        o.label.tombol.classList.toggle('bicara', Boolean(d.ucapan));
        tulis(o, d.ucapan ? `${d.nama}: “${d.ucapan}”` : d.nama);
        // Nomor jejak yang mundur berarti ia baru masuk lagi.
        const baru = d.nomor < o.nomor ? d.titik.length : Math.min(d.titik.length, d.nomor - o.nomor);
        o.nomor = d.nomor;
        if (baru > 0) o.jalur.push(...d.titik.slice(-baru));
        let jarak = 0;
        let kini = [o.k.x, o.k.z];
        for (const t of o.jalur) {
          jarak += Math.hypot(t[0] - kini[0], t[1] - kini[1]);
          kini = t;
        }
        if (jarak > 40) {
          [o.k.x, o.k.z] = kini;
          o.jalur = [];
        }
        o.laju = Math.min(19, Math.max(1.5, jarak / jeda));
      }
    },

    // Dipanggil tiap bingkai. Mengembalikan true selama ada yang bergerak.
    majukan(dt) {
      let bergerak = false;
      for (const o of semua.values()) {
        let sisa = o.laju * dt;
        const jalan = o.jalur.length > 0;
        if (!jalan && o.tunda) {
          if (o.tunda in arahKerja) o.badan.hadapKe(arahKerja[o.tunda]);
          o.badan.aturGerak(o.tunda);
          o.tunda = null;
          bergerak = true;
        }
        while (o.jalur.length && sisa > 0) {
          const dx = o.jalur[0][0] - o.k.x;
          const dz = o.jalur[0][1] - o.k.z;
          const d = Math.hypot(dx, dz);
          if (d > 0.01) o.badan.hadapKe(Math.atan2(dx, dz));
          if (d <= sisa) {
            [o.k.x, o.k.z] = o.jalur.shift();
            sisa -= d;
          } else {
            o.k.x += (dx / d) * sisa;
            o.k.z += (dz / d) * sisa;
            sisa = 0;
          }
        }
        o.badan.grup.position.x = o.k.x;
        o.badan.grup.position.z = o.k.z;
        if (o.badan.gerakkan(dt, jalan)) bergerak = true;
      }
      return bergerak;
    },

    posisi: (id) => semua.get(id)?.k ?? null,
    semua: () => [...semua].map(([id, o]) => ({ id, ...o.k })),
  };
}
