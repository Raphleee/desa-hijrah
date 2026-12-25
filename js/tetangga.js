// tetangga.js: penghubung ke server Perumahan Warga.
// Kalau server mati, statusnya "istirahat" dan bagian desa yang lain tetap berjalan.

import { JUMLAH_PETAK, nomorRumah } from './pilihan.js';

const KUNCI = 'desa-hijrah-tetangga-v1';
const KUNCI_WARGA = 'desa-hijrah-warga-v1';
const KUNCI_KODE = 'desa-hijrah-kode-v1';
const KUNCI_PROYEK = 'desa-hijrah-proyek-v1';

export function buatTetangga(alamat) {
  let kunci = null; // tanda pemilik rumah, hanya ada di perangkat ini
  let warga = null; // { nama, kampung, petak }, diingat supaya tetap warga saat server istirahat
  let kode = null; // kode pemulihan, kalau sudah dibuat
  let tertitip = ''; // progres terakhir yang dititipkan
  let antrean = Promise.resolve();
  let status = 'memuat'; // memuat, buka, istirahat
  let data = null;
  let terkirim = '';
  let urutan = 0;
  const peta = new Map(); // nomor blok -> rumah-rumahnya, yang sudah pernah diterima
  let jumlahBlok = 1;
  let versiPeta = null; // berubah kalau ada rumah baru atau rumah yang berganti bentuk
  let sebab = ''; // alasan singkat saat kampung tidak bisa dibuka
  let proyek = 0; // jumlah balok proyek bersama, diingat supaya jembatannya tetap ada saat server istirahat

  try {
    const n = Number(localStorage.getItem(KUNCI_PROYEK));
    if (Number.isSafeInteger(n) && n > 0) proyek = n;
    kunci = localStorage.getItem(KUNCI);
    if (kunci) kode = localStorage.getItem(KUNCI_KODE);
    const w = kunci && JSON.parse(localStorage.getItem(KUNCI_WARGA));
    if (w && typeof w.nama === 'string' && Number.isInteger(w.kampung) && w.kampung > 0 && Number.isInteger(w.petak) && w.petak >= 0 && w.petak < JUMLAH_PETAK) warga = w;
  } catch { /* penyimpanan diblokir atau rusak: tetap bisa melihat-lihat */ }

  function ingatWarga(aku) {
    warga = aku && { nama: aku.nama, kampung: aku.kampung, petak: aku.petak };
    try {
      if (warga) localStorage.setItem(KUNCI_WARGA, JSON.stringify(warga));
      else localStorage.removeItem(KUNCI_WARGA);
    } catch { /* berlaku sampai halaman ditutup */ }
  }

  // Peta hanya melebar selama halaman terbuka, supaya tokoh tidak tiba-tiba berdiri di laut.
  function catatBlok(kampung, rumah, jumlah) {
    peta.set(kampung, rumah.map((r) => Object.assign(r, { kampung, no: nomorRumah(kampung, r.petak) })));
    if (Number.isInteger(jumlah)) jumlahBlok = Math.max(jumlahBlok, jumlah);
  }
  function pasangData(hasil) {
    data = hasil;
    catatBlok(hasil.kampung, hasil.rumah, hasil.jumlahKampung);
  }

  // Mengembalikan true kalau jumlahnya berubah.
  function ingatProyek(jumlah) {
    if (!Number.isSafeInteger(jumlah) || jumlah < 0 || jumlah === proyek) return false;
    proyek = jumlah;
    try {
      localStorage.setItem(KUNCI_PROYEK, String(jumlah));
    } catch { /* berlaku sampai halaman ditutup */ }
    return true;
  }

  function ingatKode(baru) {
    kode = baru;
    tertitip = '';
    try {
      if (baru) localStorage.setItem(KUNCI_KODE, baru);
      else localStorage.removeItem(KUNCI_KODE);
    } catch { /* berlaku sampai halaman ditutup */ }
  }

  function simpanKunci(baru) {
    kunci = baru;
    terkirim = '';
    if (!baru) {
      ingatWarga(null);
      ingatKode(null);
    }
    try {
      if (baru) localStorage.setItem(KUNCI, baru);
      else localStorage.removeItem(KUNCI);
    } catch { /* berlaku sampai halaman ditutup */ }
  }

  async function minta(cara, jalur, isi, { dikenal = true, keepalive = false } = {}) {
    const kepala = {};
    if (kunci && dikenal) kepala.Authorization = `Bearer ${kunci}`;
    if (isi) kepala['Content-Type'] = 'application/json';
    const jawaban = await fetch(`${alamat}api/${jalur}`, {
      method: cara,
      headers: kepala,
      body: isi && JSON.stringify(isi),
      credentials: 'omit',
      keepalive,
      signal: AbortSignal.timeout(15000), // jaringan seluler bisa lambat
    });
    const hasil = await jawaban.json();
    if (!jawaban.ok) throw Object.assign(new Error(hasil.galat), { kode: jawaban.status });
    return hasil;
  }

  // Melihat kampung aman diulang, jadi sambungan yang putus dicoba sekali lagi.
  async function lihat(jalur) {
    try {
      return await minta('GET', jalur);
    } catch (galat) {
      if (galat.kode) throw galat;
      await new Promise((r) => { setTimeout(r, 1500); });
      return minta('GET', jalur);
    }
  }

  function jelaskan(galat) {
    if (navigator.onLine === false) return 'Perangkatmu sedang tidak tersambung ke internet.';
    if (galat.name === 'TimeoutError') return 'Server terlalu lama menjawab.';
    if (galat.kode) return `Server menjawab dengan kode ${galat.kode}.`;
    return galat instanceof SyntaxError ? 'Jawaban server tidak dikenal.' : 'Server tidak bisa dijangkau dari jaringanmu.';
  }

  // Rumah sudah tidak ada di server, misalnya lama tidak dibuka.
  function periksaHilang(galat) {
    if (galat.kode === 401) simpanKunci(null);
  }

  return {
    get status() { return status; },
    get data() { return data; },
    get sebab() { return sebab; },
    tandaiMemuat() { status = 'memuat'; },
    get aku() { return data?.aku ?? null; },
    get warga() { return warga; }, // null berarti tamu
    get kode() { return kode; },
    get proyek() { return proyek; },
    get jumlahBlok() { return Math.max(jumlahBlok, warga?.kampung ?? 1); },
    get semuaRumah() { return [...peta.values()].flat(); },
    ingatProyek,

    // Rumah di blok ini dan blok-blok di sekelilingnya. Mengembalikan true kalau berhasil.
    async muatPeta(kampung) {
      try {
        const hasil = await minta('GET', `peta?k=${kampung}`);
        for (const b of hasil.blok) catatBlok(b.kampung, b.rumah, hasil.jumlahKampung);
        if (data) data.penduduk = hasil.penduduk;
        versiPeta = hasil.versi;
        return true;
      } catch {
        return false; // blok yang sudah diterima tetap tampil
      }
    },
    petaBerubah: (versi) => versi !== undefined && versiPeta !== null && versi !== versiPeta,

    // Memasang satu balok di proyek bersama. Server membatasi satu kali sehari.
    async sumbang() {
      const hasil = await minta('POST', 'sumbang', {});
      ingatProyek(hasil.proyek);
      if (data) data.balokHariIni = hasil.balokHariIni;
      if (data?.aku) data.aku.sudahMenyumbang = true;
      return hasil.baru;
    },

    // Gudang, lapak, dan lomba. Aturannya dijaga server, lihat server/usaha.mjs.
    lihatUsaha: () => minta('GET', 'usaha'),
    usaha: (aksi, isi) => minta('POST', 'usaha', { aksi, ...isi }),

    video: () => minta('GET', 'video'),
    ruang: (blok, petak) => lihat(`ruang?k=${blok}&p=${petak}`),
    saran: (isi) => minta('POST', 'saran', { isi }),
    admin: (aksi, isi) => (aksi ? minta('POST', 'admin', { aksi, ...isi }) : minta('GET', 'admin')),
    terimaHadiah: (sampai) => minta('POST', 'hadiah', { sampai }),

    async muat(kampung) {
      const nomor = ++urutan;
      try {
        const hasil = await lihat(`kampung${kampung ? `?k=${kampung}` : ''}`);
        if (nomor !== urutan) return;
        if (!Array.isArray(hasil.rumah)) throw new Error('jawaban tidak dikenal');
        if (kunci && !hasil.aku) simpanKunci(null);
        if (hasil.aku) ingatWarga(hasil.aku);
        ingatProyek(hasil.proyek);
        pasangData(hasil);
        status = 'buka';
      } catch (galat) {
        if (nomor !== urutan) return;
        sebab = jelaskan(galat);
        data = null;
        peta.clear();
        status = 'istirahat';
      }
    },

    async gabung(nama, rumah) {
      const { kunci: baru, ...hasil } = await minta('POST', 'rumah', { nama, ...rumah });
      urutan += 1;
      simpanKunci(baru);
      ingatWarga(hasil.aku);
      terkirim = JSON.stringify(rumah);
      peta.clear();
      pasangData(hasil);
      status = 'buka';
    },

    async gantiNama(nama) {
      const hasil = await minta('PUT', 'nama', { nama });
      if (data?.aku) data.aku.nama = hasil.nama;
      for (const r of peta.get(warga.kampung) ?? []) if (r.milikku) r.nama = hasil.nama;
      ingatWarga({ ...warga, nama: hasil.nama });
    },

    // Mengabarkan bentuk rumah terbaru, hanya kalau memang berubah.
    async kabarkan(rumah) {
      const teks = JSON.stringify(rumah);
      if (!data?.aku || teks === terkirim) return false;
      terkirim = teks;
      try {
        await minta('PUT', 'rumah', rumah);
        return true;
      } catch (galat) {
        terkirim = '';
        periksaHilang(galat);
        return false;
      }
    },

    // Membuat kode pemulihan. Kode lama langsung tidak berlaku.
    async buatKode(progres) {
      const hasil = await minta('POST', 'kode', { progres });
      ingatKode(hasil.kode);
      tertitip = JSON.stringify(progres);
    },

    // Memperbarui titipan, hanya kalau warga pernah membuat kode. Dikirim berurutan.
    titipkan(progres) {
      const teks = JSON.stringify(progres);
      if (!kode || !data?.aku || teks === tertitip) return;
      tertitip = teks;
      antrean = antrean.then(() => minta('PUT', 'progres', { progres })).catch((galat) => {
        tertitip = '';
        periksaHilang(galat);
      });
    },

    // Rumah pindah ke perangkat ini. Progres dipasang dulu, baru kuncinya disimpan.
    async pulihkan(kodeKetik, pasangProgres) {
      const { kunci: baru, kode: kodeRapi, progres, ...hasil } = await minta('POST', 'pulih', { kode: kodeKetik });
      urutan += 1;
      pasangProgres(progres);
      simpanKunci(baru);
      ingatKode(kodeRapi);
      ingatWarga(hasil.aku);
      peta.clear();
      pasangData(hasil);
      status = 'buka';
    },

    // Menyapa rumah di blok mana saja.
    async sapa(kampung, petak, salam) {
      const { baru } = await minta('POST', 'salam', { kampung, petak, salam });
      data?.aku?.disapa?.push(nomorRumah(kampung, petak));
      return baru;
    },

    // Kabar posisi saat ini. "dikenal" false berarti hanya melihat, tidak terlihat.
    hadir: (isi, dikenal) => minta('POST', 'hadir', isi, { dikenal }),
    pamit() {
      if (kunci) minta('POST', 'hadir', { pergi: true }, { keepalive: true }).catch(() => {}); // kalau gagal, server melupakannya sendiri
    },
    obrolan: (versi) => minta('GET', `obrolan?v=${versi}`),
    obrolkan: (aksi, isi) => minta('POST', 'obrolan', { aksi, ...isi }),
    ucap: (ke, isi) => minta('POST', 'ucap', { ke, isi }),

    async pindah() {
      try {
        await minta('DELETE', 'rumah');
      } catch (galat) {
        periksaHilang(galat);
        if (galat.kode !== 401) throw galat;
      }
      simpanKunci(null);
      peta.clear();
    },
  };
}
