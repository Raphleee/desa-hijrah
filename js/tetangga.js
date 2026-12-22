// tetangga.js: penghubung ke server Kampung Tetangga.
// Kalau server mati, statusnya "istirahat" dan bagian desa yang lain tetap berjalan.

const KUNCI = 'desa-hijrah-tetangga-v1';

export function buatTetangga(alamat) {
  let kunci = null; // tanda pemilik rumah, hanya ada di perangkat ini
  let status = 'memuat'; // memuat, buka, istirahat
  let data = null;
  let terkirim = '';
  let urutan = 0;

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
      signal: AbortSignal.timeout(7000),
    });
    const hasil = await jawaban.json();
    if (!jawaban.ok) throw Object.assign(new Error(hasil.galat), { kode: jawaban.status });
    return hasil;
  }

  // Rumah sudah tidak ada di server, misalnya lama tidak dibuka.
  function periksaHilang(galat) {
    if (galat.kode === 401) simpanKunci(null);
  }

  return {
    get status() { return status; },
    get data() { return data; },
    get aku() { return data?.aku ?? null; },

    async muat(kampung) {
      const nomor = ++urutan;
      try {
        const hasil = await minta('GET', `kampung${kampung ? `?k=${kampung}` : ''}`);
        if (nomor !== urutan) return;
        if (!Array.isArray(hasil.rumah)) throw new Error('jawaban tidak dikenal');
        if (kunci && !hasil.aku) simpanKunci(null);
        data = hasil;
        status = 'buka';
      } catch {
        if (nomor !== urutan) return;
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
