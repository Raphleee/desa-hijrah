// tetangga.js: penghubung ke server Kampung Tetangga.
// Kalau server mati, statusnya "istirahat" dan bagian desa yang lain tetap berjalan.

const KUNCI = 'desa-hijrah-tetangga-v1';

export function buatTetangga(alamat) {
  let kunci = null; // tanda pemilik rumah, hanya ada di perangkat ini
  let status = 'memuat'; // memuat, buka, istirahat
  let data = null;
  let terkirim = '';
  let urutan = 0;
  let sebab = ''; // alasan singkat saat kampung tidak bisa dibuka

  try {
    kunci = localStorage.getItem(KUNCI);
  } catch { /* penyimpanan diblokir: tetap bisa melihat-lihat */ }

  function simpanKunci(baru) {
    kunci = baru;
    terkirim = '';
    try {
      if (baru) localStorage.setItem(KUNCI, baru);
      else localStorage.removeItem(KUNCI);
    } catch { /* berlaku sampai halaman ditutup */ }
  }

  async function minta(cara, jalur, isi) {
    const kepala = {};
    if (kunci) kepala.Authorization = `Bearer ${kunci}`;
    if (isi) kepala['Content-Type'] = 'application/json';
    const jawaban = await fetch(`${alamat}api/${jalur}`, {
      method: cara,
      headers: kepala,
      body: isi && JSON.stringify(isi),
      credentials: 'omit',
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

    async muat(kampung) {
      const nomor = ++urutan;
      try {
        const hasil = await lihat(`kampung${kampung ? `?k=${kampung}` : ''}`);
        if (nomor !== urutan) return;
        if (!Array.isArray(hasil.rumah)) throw new Error('jawaban tidak dikenal');
        if (kunci && !hasil.aku) simpanKunci(null);
        data = hasil;
        status = 'buka';
      } catch (galat) {
        if (nomor !== urutan) return;
        sebab = jelaskan(galat);
        data = null;
        status = 'istirahat';
      }
    },

    async gabung(kata, rumah) {
      const { kunci: baru, ...hasil } = await minta('POST', 'rumah', { kata, ...rumah });
      urutan += 1;
      simpanKunci(baru);
      terkirim = JSON.stringify(rumah);
      data = hasil;
      status = 'buka';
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

    async sapa(petak, salam) {
      const { baru } = await minta('POST', 'salam', { petak, salam });
      data?.aku?.sudahDisapa.push(petak);
      return baru;
    },

    async pindah() {
      try {
        await minta('DELETE', 'rumah');
      } catch (galat) {
        periksaHilang(galat);
        if (galat.kode !== 401) throw galat;
      }
      simpanKunci(null);
    },
  };
}
