// bertemu.js: berkabar dengan server siapa saja yang sedang berjalan di desa.
// Posisi hanya dipakai saat itu juga. Server tidak pernah menyimpannya.

import { SAPAAN_BERTEMU } from './pilihan.js';

const KUNCI = 'desa-hijrah-sembunyi-v1';
const JEDA_RAMAI = 1500; // milidetik antar kabar saat ada warga lain
const JEDA_SEPI = 3000;

export function buatPertemuan({ tetangga, dunia, blok, rupa, saatBerubah, saatDisapa, saatDatang, saatTersambung, saatProyek, saatHadiah, saatPeta, saatObrolan, tersembunyi }) {
  let daftar = [];
  let online = 0;
  let jalan = false;
  let putaran = 0;
  let gagal = 0;
  let titik = []; // jejak langkah sejak kabar terakhir
  let akhir = null;
  let pencatat;
  let penunggu;
  let pertama = true;
  let sembunyi = false;
  const ucapanTerakhir = new Map();
  const pernahDatang = new Set();

  try {
    sembunyi = localStorage.getItem(KUNCI) === '1';
  } catch { /* penyimpanan diblokir: tetap terlihat seperti biasa */ }

  function catat() {
    const { x, z } = dunia.posisi();
    if (akhir && Math.hypot(x - akhir[0], z - akhir[1]) < 0.3) return;
    akhir = [Number(x.toFixed(1)), Number(z.toFixed(1))];
    titik.push(akhir);
    titik = titik.slice(-12);
  }

  function pasang(baru, jumlah) {
    const dulu = `${online} ${daftar.map((d) => d.id + d.nama).sort()}`;
    daftar = baru;
    online = jumlah;
    dunia.aturOrang(daftar.map((d) => ({ ...d, ucapan: d.ucapan ? SAPAAN_BERTEMU[d.ucapan.isi] : tersembunyi(d.id) ? null : d.kata })), JEDA_RAMAI / 1000 * 1.2);
    for (const d of daftar) {
      if (!d.ucapan || ucapanTerakhir.get(d.id) === d.ucapan.nomor) continue;
      ucapanTerakhir.set(d.id, d.ucapan.nomor);
      if (d.ucapan.untukku) saatDisapa(d.nama, SAPAAN_BERTEMU[d.ucapan.isi]);
    }
    const pendatang = daftar.filter((d) => !pernahDatang.has(d.id));
    for (const d of pendatang) pernahDatang.add(d.id);
    if (pendatang.length) saatDatang(pendatang.map((d) => d.nama), pertama);
    pertama = false;
    if (dulu !== `${online} ${daftar.map((d) => d.id + d.nama).sort()}`) saatBerubah();
  }

  async function berkabar() {
    const nomor = putaran;
    catat();
    const kirim = titik;
    titik = [];
    const [x, z] = akhir;
    const { jenis, baju, kulit, aksesori } = rupa();
    try {
      const hasil = await tetangga.hadir({ x, z, titik: kirim, blok: blok() ?? 0, jenis, baju, kulit, aksesori, versi: 2, ...dunia.gaya() }, !sembunyi);
      if (nomor !== putaran) return;
      gagal = 0;
      pasang(hasil.warga, hasil.online);
      if (tetangga.ingatProyek(hasil.proyek)) saatProyek();
      if (tetangga.status === 'istirahat') saatTersambung();
      if (hasil.hadiah) saatHadiah(hasil.hadiah);
      if (tetangga.petaBerubah(hasil.peta)) saatPeta();
      if (hasil.obrolan !== undefined) saatObrolan(hasil.obrolan);
    } catch {
      if (nomor !== putaran) return;
      gagal += 1;
      titik = [...kirim, ...titik].slice(-12); // jejak yang belum sampai dikirim lagi
      if (gagal === 2) pasang([], 0);
    }
    penunggu = setTimeout(berkabar, gagal ? Math.min(30000, 2000 * 2 ** gagal) : daftar.length ? JEDA_RAMAI : JEDA_SEPI);
  }

  function berhenti() {
    if (!jalan) return;
    jalan = false;
    putaran += 1;
    clearTimeout(penunggu);
    clearInterval(pencatat);
    if (!sembunyi) tetangga.pamit();
    pasang([], 0);
  }

  function mulai() {
    if (jalan || document.hidden) return;
    jalan = true;
    putaran += 1;
    gagal = 0;
    titik = [];
    akhir = null;
    pencatat = setInterval(catat, 250);
    berkabar();
  }

  return {
    mulai,
    berhenti,
    get daftar() { return daftar; },
    get online() { return online; },
    get sembunyi() { return sembunyi; },
    cari: (id) => daftar.find((d) => d.id === id) ?? null,
    sapa: (id, isi) => tetangga.ucap(id, isi),
    aturSembunyi(nilai) {
      if (nilai) tetangga.pamit();
      sembunyi = nilai;
      try {
        if (nilai) localStorage.setItem(KUNCI, '1');
        else localStorage.removeItem(KUNCI);
      } catch { /* berlaku sampai halaman ditutup */ }
    },
  };
}
