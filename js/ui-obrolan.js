// ui-obrolan.js: obrolan umum desa. Pesan disaring di server sebelum sampai ke sini.
// Isi pesan selalu dipasang sebagai teks biasa, tidak pernah sebagai HTML.

import { DURASI_DIAM, PANJANG_OBROLAN } from './pilihan.js';

export const KOTAK_OBROLAN = ['tulis-obrolan'];
const KUNCI = 'desa-hijrah-obrolan-v1'; // alamat rumah yang pesannya disembunyikan di perangkat ini
const JEDA_PERIKSA = 3000;
const LAMA_CUPLIKAN = 7000;

export function buatUiObrolan({ el, tetangga, ui }) {
  const tombol = document.getElementById('tombol-obrolan');
  const angka = document.getElementById('angka-obrolan');
  const cuplikan = document.getElementById('cuplikan-obrolan');
  let data = null;
  let memuat = false;
  let dibaca = 0; // nomor pesan terakhir yang sudah dilihat
  let mengirim = false;
  let dipilih = null; // pesan yang menunya sedang terbuka
  let penutup;
  let sembunyi = new Set();
  try {
    const simpanan = JSON.parse(localStorage.getItem(KUNCI));
    if (Array.isArray(simpanan)) sembunyi = new Set(simpanan.filter((s) => typeof s === 'string'));
  } catch { /* mulai tanpa daftar */ }

  function aturSembunyi(dari, nilai) {
    if (nilai) sembunyi.add(dari);
    else sembunyi.delete(dari);
    try {
      localStorage.setItem(KUNCI, JSON.stringify([...sembunyi]));
    } catch { /* berlaku sampai halaman ditutup */ }
  }

  const tampil = () => (data?.pesan ?? []).filter((p) => !sembunyi.has(p.dari));
  const jam = (waktu) => {
    const w = new Date(waktu);
    return `${String(w.getHours()).padStart(2, '0')}.${String(w.getMinutes()).padStart(2, '0')}`;
  };

  // Kotak tulis dan daftar pesan dibuat sekali saja, supaya ketikan tidak hilang saat ada pesan baru.
  const kotak = el('input', { id: 'tulis-obrolan', type: 'text', maxlength: PANJANG_OBROLAN, autocomplete: 'off', enterkeyhint: 'send', placeholder: 'Tulis pesan' });
  const kirim = el('button', { type: 'submit', kelas: 'utama', id: 'kirim-obrolan' }, 'Kirim');
  const formulir = el('form', { kelas: 'formulir-nama tulis-obrolan' }, el('label', { for: 'tulis-obrolan', kelas: 'hanya-dibaca' }, 'Tulis pesan'), kotak, kirim);
  const info = el('div', { kelas: 'info-obrolan', role: 'status' });
  const wadah = el('div', { kelas: 'pesan-pesan' });
  const terbuka = () => wadah.isConnected && !document.hidden;

  function terima(baru) {
    const pertama = data === null;
    data = baru;
    const akhir = data.pesan.at(-1)?.id ?? 0;
    const belum = tampil().filter((p) => p.id > dibaca && !p.milikku);
    if (pertama || terbuka()) dibaca = Math.max(dibaca, akhir);
    else if (belum.length) {
      const p = belum.at(-1);
      cuplikan.textContent = `${p.nama.replace(/^Rumah /, '')}: ${p.isi}`;
      cuplikan.hidden = false;
      clearTimeout(penutup);
      penutup = setTimeout(() => { cuplikan.hidden = true; }, LAMA_CUPLIKAN);
    }
    if (pertama || terbuka() || !belum.length) cuplikan.hidden = true;
    lencana();
    gambarPesan();
  }

  function lencana() {
    const n = tampil().filter((p) => p.id > dibaca && !p.milikku).length;
    angka.hidden = !n;
    angka.textContent = n > 9 ? '9+' : String(n);
    tombol.setAttribute('aria-label', n ? `Obrolan desa, ${n} pesan baru` : 'Obrolan desa');
  }

  async function muat() {
    if (memuat) return;
    memuat = true;
    try {
      const hasil = await tetangga.obrolan(data?.versi ?? 0);
      if (hasil.pesan) terima(hasil);
    } catch { /* dicoba lagi pada kabar berikutnya */ }
    memuat = false;
  }

  async function jalankan(aksi, isi, pesan) {
    try {
      const hasil = await tetangga.obrolkan(aksi, isi);
      if (aksi !== 'kirim') dipilih = null;
      terima(hasil);
      if (pesan) ui.kabari(pesan);
      return hasil;
    } catch (galat) {
      ui.kabari(galat.kode ? galat.message : 'Server desa sedang istirahat. Coba lagi nanti.');
      return null;
    }
  }

  formulir.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (mengirim || !kotak.value.trim()) return;
    mengirim = true;
    kirim.disabled = true;
    const hasil = await jalankan('kirim', { isi: kotak.value });
    if (hasil) {
      kotak.value = '';
      if (hasil.disensor) ui.kabari('Terkirim. Sebagian isinya disensor.');
    }
    mengirim = false;
    kirim.disabled = false;
    kotak.focus({ preventScroll: true });
  });

  function menu(p) {
    const pilih = (teks, klik, kelas = 'pilih') => el('button', { type: 'button', kelas, klik }, teks);
    const admin = tetangga.aku?.admin;
    return el('div', { kelas: 'menu-pesan' },
      p.kulaporkan ? el('p', { kelas: 'keterangan' }, 'Sudah kamu laporkan.')
        : tetangga.warga && !admin && pilih('Laporkan', () => jalankan('lapor', { id: p.id }, 'Terima kasih. Admin akan memeriksanya.')),
      pilih('Sembunyikan warga ini', () => {
        aturSembunyi(p.dari, true);
        dipilih = null;
        gambarPesan();
        ui.kabari(`Pesan ${p.nama} tidak tampil lagi di perangkatmu.`);
      }),
      admin && [
        pilih('Hapus pesan', () => jalankan('hapus', { id: p.id }, 'Pesan dihapus.')),
        p.sembunyi && pilih('Tampilkan lagi', () => jalankan('tampilkan', { id: p.id }, 'Pesan tampil lagi.')),
        ...(p.admin ? [] : DURASI_DIAM).map((d) => pilih(`Larang menulis ${d.nama}`, () => jalankan('diamkan', { id: p.id, jam: d.jam }, `${p.nama} tidak bisa menulis selama ${d.nama}.`))),
      ]);
  }

  function baris(p) {
    const bisa = !p.milikku || tetangga.aku?.admin;
    const buka = dipilih === p.id;
    return el('li', { kelas: `pesan${p.milikku ? ' milikku' : ''}${p.sembunyi ? ' tertahan' : ''}` },
      el('div', { kelas: 'kepala-pesan' },
        el('strong', {}, p.nama), p.admin && el('span', { kelas: 'lencana' }, 'Admin'), el('small', {}, jam(p.waktu)),
        bisa && el('button', {
          type: 'button', id: `menu-pesan-${p.id}`, 'aria-expanded': String(buka), 'aria-label': `Pilihan untuk pesan ${p.nama}`,
          klik: () => { dipilih = buka ? null : p.id; gambarPesan(); },
        }, '⋯')),
      el('p', {}, p.isi),
      p.laporan > 0 && el('small', {}, `Dilaporkan ${p.laporan} warga.${p.sembunyi ? ' Disembunyikan dari warga sampai kamu periksa.' : ''}`),
      buka && (p.milikku ? el('div', { kelas: 'menu-pesan' }, el('button', { type: 'button', kelas: 'pilih', klik: () => jalankan('hapus', { id: p.id }, 'Pesan dihapus.') }, 'Hapus pesan')) : menu(p)));
  }

  function gambarPesan() {
    const fokus = document.activeElement?.id;
    const bolehTulis = tetangga.warga && data && !data.diam && (!data.tutup || tetangga.aku?.admin);
    formulir.hidden = !bolehTulis;
    info.replaceChildren(...[
      data?.tutup && el('p', { kelas: 'tukang' }, 'Obrolan sedang ditutup admin desa.'),
      data?.diam && el('p', { kelas: 'tukang' }, `Kamu belum bisa menulis selama ${data.diam} lagi.`),
    ].filter(Boolean));
    const semua = tampil().toReversed(); // yang terbaru di atas, dekat kotak tulis
    wadah.replaceChildren(...[
      !data ? el('p', { kelas: 'keterangan' }, 'Sedang membuka obrolan…')
        : semua.length ? el('ul', { 'aria-label': 'Pesan terbaru di atas' }, semua.map(baris))
          : el('p', { kelas: 'keterangan' }, 'Belum ada pesan. Mulailah dengan salam.'),
      sembunyi.size > 0 && el('button', {
        type: 'button', kelas: 'tombol-teks', id: 'tampilkan-semua',
        klik: () => { for (const d of [...sembunyi]) aturSembunyi(d, false); gambarPesan(); },
      }, `Tampilkan lagi ${sembunyi.size} warga yang kamu sembunyikan`),
      data?.bisu && el('section', {},
        el('h3', {}, 'Untuk admin'),
        el('button', {
          type: 'button', kelas: 'pilih', id: 'tutup-obrolan',
          klik: () => jalankan('tutup', { tutup: !data.tutup }, data.tutup ? 'Obrolan dibuka lagi.' : 'Obrolan ditutup. Hanya admin yang bisa menulis.'),
        }, data.tutup ? 'Buka obrolan untuk warga' : 'Tutup obrolan sementara'),
        data.bisu.length > 0 && el('ul', {}, data.bisu.map((b) => el('li', { kelas: 'kegiatan' },
          el('div', {}, b.nama, el('small', {}, `Dilarang menulis ${b.sisa} lagi`)),
          el('button', { type: 'button', kelas: 'pilih', 'aria-label': `Izinkan ${b.nama} menulis lagi`, klik: () => jalankan('bukaDiam', { rumah: b.id }, `${b.nama} bisa menulis lagi.`) }, 'Izinkan'))))),
    ].filter(Boolean));
    if (fokus?.startsWith('menu-pesan-')) document.getElementById(fokus)?.focus({ preventScroll: true });
  }

  tombol.addEventListener('click', () => ui.buka('obrolan'));
  cuplikan.addEventListener('click', () => ui.buka('obrolan'));
  setInterval(() => { if (terbuka()) muat(); }, JEDA_PERIKSA);

  return {
    tersembunyi: (dari) => sembunyi.has(dari),
    // Server mengabarkan nomor versi obrolan bersama kabar posisi. Isinya hanya diambil kalau berubah.
    saatVersi(versi) {
      tombol.hidden = false;
      if (versi !== data?.versi) muat();
    },
    panel: {
      judul: 'Obrolan desa',
      tempat: 'tokoh',
      isi() {
        queueMicrotask(() => { // setelah panelnya terpasang di halaman
          dibaca = Math.max(dibaca, data?.pesan.at(-1)?.id ?? 0);
          cuplikan.hidden = true;
          lencana();
          muat();
        });
        gambarPesan();
        return [
          el('p', { kelas: 'keterangan' }, 'Terbaca semua orang dan hilang setelah 24 jam. Jangan tulis nomor HP, alamat, atau kata sandi.'),
          !tetangga.warga && ui.ajakanDaftar('Tamu bisa membaca. Untuk ikut menulis, daftar jadi warga dulu. Gratis.'),
          info, formulir, wadah,
        ];
      },
    },
  };
}
