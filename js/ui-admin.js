// ui-admin.js: Menu Admin. Hanya tampil untuk rumah yang ditandai admin, dan server memeriksa setiap perintahnya.

import { BARANG, MAKS_BAHAN_HADIAH, MAKS_JUMLAH, MAKS_KOIN_HADIAH, MAKS_PENGUMUMAN, barang } from './usaha.js';

export const KOTAK_ADMIN = ['koin-hadiah', 'bahan-hadiah', 'jumlah-hadiah', 'pesan-hadiah', 'nama-warga', 'teks-umum'];

// Isi satu hadiah sebagai kalimat, misalnya "50 koin, 2 bahan bangunan".
export const tulisHadiah = (h) => [
  h.koin && `${Math.abs(h.koin)} koin`,
  h.bahan && `${h.bahan} bahan bangunan`,
  h.jumlah && barang(h.barang) && `${Math.abs(h.jumlah)} ${barang(h.barang).nama.toLowerCase()}`,
  h.percepat && '1 percepat bangunan',
].filter(Boolean).join(', ');

export function buatUiAdmin({ el, tetangga, ui }) {
  let data = null;
  let memuat = false;
  let ke = null; // 'semua' atau nomor rumah
  let yakin = null; // perintah yang menunggu persetujuan: { teks, tombol, jalan }
  const kosong = () => ({ koin: '', bahan: '', barang: '', jumlah: '', pesan: '', percepat: false });
  let isian = kosong();
  let namaBaru = '';
  let teksUmum = '';

  async function muat() {
    if (memuat) return;
    memuat = true;
    try {
      data = await tetangga.admin();
      if (ke !== 'semua' && !data.warga.some((w) => w.id === ke)) ke = data.warga.find((w) => w.milikku)?.id ?? null;
    } catch (galat) {
      ui.kabari(galat.kode ? galat.message : 'Server desa sedang istirahat. Coba lagi nanti.');
    }
    memuat = false;
    ui.gambar();
  }

  function jalankan(aksi, isi, pesan, setelah) {
    ui.denganServer(() => tetangga.admin(aksi, isi), (hasil) => {
      data = hasil;
      yakin = null;
      if (ke !== 'semua' && !data.warga.some((w) => w.id === ke)) ke = data.warga.find((w) => w.milikku)?.id ?? null;
      setelah?.();
      ui.segarkan();
      return pesan;
    });
  }

  function minta(teks, tombol, jalan) {
    yakin = { teks, tombol, jalan };
    ui.gambar('ya-admin');
  }
  const kotakYakin = () => el('div', { kelas: 'yakin' },
    el('p', {}, yakin.teks),
    el('button', { type: 'button', kelas: 'bahaya', id: 'ya-admin', klik: () => yakin.jalan() }, yakin.tombol),
    el('button', { type: 'button', kelas: 'batal', id: 'batal-admin', klik: () => { yakin = null; ui.gambar('pilih-warga'); } }, 'Tidak jadi'));

  const angka = (id, nama, kunci, maks) => {
    const k = el('input', { id, type: 'number', inputmode: 'numeric', min: 0, max: maks, placeholder: '0' });
    k.value = isian[kunci];
    k.addEventListener('input', () => { isian[kunci] = k.value; });
    return el('div', {}, el('label', { for: id }, nama), k);
  };

  function pilihWarga() {
    const pilih = el('select', { id: 'pilih-warga' },
      data.warga.map((w) => el('option', { value: w.id }, `${w.nama}${w.milikku ? ' (rumahmu)' : ''}, ${w.alamat}`)),
      el('option', { value: 'semua' }, `Semua warga (${data.warga.length} rumah)`));
    pilih.value = String(ke);
    pilih.addEventListener('change', () => {
      ke = pilih.value === 'semua' ? 'semua' : Number(pilih.value);
      yakin = null;
      namaBaru = '';
      ui.gambar('pilih-warga');
    });
    return el('div', { kelas: 'formulir-nama' }, el('label', { for: 'pilih-warga' }, 'Untuk siapa?'), pilih);
  }

  function kirimHadiah(tarik) {
    const n = (t) => Number(t || 0);
    const isi = { ke, tarik, percepat: !tarik && isian.percepat, koin: n(isian.koin), bahan: tarik ? 0 : n(isian.bahan), barang: isian.barang, jumlah: isian.barang ? n(isian.jumlah) : 0, pesan: isian.pesan };
    const rinci = tulisHadiah(isi);
    const nama = ke === 'semua' ? 'semua warga' : data.warga.find((w) => w.id === ke).nama;
    const jalan = () => jalankan('hadiah', isi, `${tarik ? 'Ditarik dari' : 'Terkirim ke'} ${nama}: ${rinci}.`, () => { isian = kosong(); });
    if (!rinci) ui.kabari('Isi dulu koin, bahan, atau barangnya.');
    else if (tarik) minta(`Tarik ${rinci} dari ${nama}? Warga itu akan diberi tahu.`, 'Ya, tarik', jalan);
    else if (ke === 'semua') minta(`Kirim ${rinci} ke ${data.warga.length} rumah? Tiap rumah mendapat sebanyak itu.`, 'Ya, kirim ke semua', jalan);
    else jalan();
  }

  function formulirHadiah() {
    const pilih = el('select', { id: 'barang-hadiah' }, el('option', { value: '' }, 'Tanpa barang'), BARANG.map((b) => el('option', { value: b.id }, b.nama)));
    pilih.value = isian.barang;
    pilih.addEventListener('change', () => {
      isian.barang = pilih.value;
      if (pilih.value && !isian.jumlah) isian.jumlah = '1';
      ui.gambar('barang-hadiah');
    });
    const pesan = el('input', { id: 'pesan-hadiah', type: 'text', maxlength: 120, autocomplete: 'off', placeholder: 'Contoh: Terima kasih sudah ikut gotong royong!' });
    pesan.value = isian.pesan;
    pesan.addEventListener('input', () => { isian.pesan = pesan.value; });
    const formulir = el('form', { kelas: 'formulir-nama' },
      el('h3', {}, 'Beri koin atau hadiah'),
      el('div', { kelas: 'dua' },
        angka('koin-hadiah', 'Koin', 'koin', MAKS_KOIN_HADIAH),
        angka('bahan-hadiah', 'Bahan bangunan', 'bahan', MAKS_BAHAN_HADIAH)),
      el('label', { for: 'barang-hadiah' }, 'Barang untuk Tasnya'), pilih,
      isian.barang && angka('jumlah-hadiah', 'Jumlah barang', 'jumlah', MAKS_JUMLAH),
      el('button', {
        type: 'button', kelas: 'pilih', id: 'percepat-hadiah', 'aria-pressed': String(isian.percepat),
        klik: () => { isian.percepat = !isian.percepat; ui.gambar('percepat-hadiah'); },
      }, 'Sertakan 1 percepat bangunan (bangunan langsung jadi)'),
      el('label', { for: 'pesan-hadiah' }, 'Pesan (boleh kosong)'), pesan,
      el('button', { type: 'submit', kelas: 'utama lebar', id: 'kirim-hadiah' }, 'Kirim'),
      ke !== 'semua' && el('button', { type: 'button', kelas: 'tombol-teks', id: 'tarik-hadiah', klik: () => { if (formulir.reportValidity()) kirimHadiah(true); } }, 'Tarik koin atau barang ini'));
    formulir.addEventListener('submit', (e) => {
      e.preventDefault();
      kirimHadiah(false);
    });
    return formulir;
  }

  function kelolaRumah(w) {
    const kotak = el('input', { id: 'nama-warga', type: 'text', maxlength: 18, required: true, autocomplete: 'off', placeholder: w.nama.replace(/^Rumah /, '') });
    kotak.value = namaBaru;
    kotak.addEventListener('input', () => { namaBaru = kotak.value; });
    const formulir = el('form', { kelas: 'formulir-nama' },
      el('h3', {}, `Ubah ${w.nama}`),
      el('label', { for: 'nama-warga' }, 'Nama rumah yang baru'), kotak,
      el('button', { type: 'submit', kelas: 'pilih', id: 'simpan-nama-warga' }, 'Ganti nama'),
      !w.admin && el('button', {
        type: 'button', kelas: 'tombol-teks', id: 'hapus-warga',
        klik: () => minta(`Hapus ${w.nama} beserta koin, isi Tas, dan perabotnya? Tidak bisa dibatalkan.`, 'Ya, hapus rumah ini', () => jalankan('hapus', { ke: w.id }, `${w.nama} sudah dihapus.`)),
      }, 'Hapus rumah ini'));
    formulir.addEventListener('submit', (e) => {
      e.preventDefault();
      jalankan('nama', { ke: w.id, nama: namaBaru }, 'Nama rumahnya sudah diganti.', () => { namaBaru = ''; });
    });
    return formulir;
  }

  function formulirUmum() {
    const kotak = el('textarea', { id: 'teks-umum', rows: 3, minlength: 5, maxlength: 300, required: true });
    kotak.value = teksUmum;
    kotak.addEventListener('input', () => { teksUmum = kotak.value; });
    const formulir = el('form', { kelas: 'formulir-nama' },
      el('h3', {}, 'Pengumuman'),
      el('ul', {}, data.pengumuman.map((p) => el('li', { kelas: 'kegiatan' },
        el('div', {}, p.teks, el('small', {}, p.tanggal)),
        el('button', { type: 'button', kelas: 'pilih', id: `hapus-umum-${p.id}`, 'aria-label': 'Hapus pengumuman ini', klik: () => jalankan('hapusUmum', { id: p.id }, 'Pengumuman dihapus.') }, 'Hapus')))),
      data.pengumuman.length < MAKS_PENGUMUMAN && [
        el('label', { for: 'teks-umum' }, 'Tampil di Papan Kabar untuk semua pengunjung'), kotak,
        el('button', { type: 'submit', kelas: 'pilih', id: 'kirim-umum' }, 'Umumkan'),
      ]);
    formulir.addEventListener('submit', (e) => {
      e.preventDefault();
      jalankan('umumkan', { teks: teksUmum }, 'Pengumumannya sudah tampil di Papan Kabar.', () => { teksUmum = ''; });
    });
    return formulir;
  }

  function isi() {
    if (!data) return [el('button', { type: 'button', kelas: 'utama', id: 'buka-admin', disabled: memuat, klik: muat }, memuat ? 'Sedang membuka…' : 'Buka Menu Admin')];
    const w = data.warga.find((d) => d.id === ke);
    return [
      pilihWarga(),
      w && el('p', { kelas: 'keterangan' }, `${w.rumah} · ${w.koin} koin · terakhir membuka desa ${w.dibuka}`),
      yakin ? kotakYakin() : formulirHadiah(),
      w && !yakin && kelolaRumah(w),
      formulirUmum(),
      el('section', {},
        el('h3', {}, 'Kotak Saran'),
        data.saran.length ? el('ul', {}, data.saran.map((s) => el('li', { kelas: 'kegiatan' },
          el('div', {}, s.isi, el('small', {}, `${s.tanggal} · ${s.dari}`)),
          el('button', { type: 'button', kelas: 'pilih', id: `hapus-saran-${s.id}`, 'aria-label': 'Hapus saran ini', klik: () => jalankan('hapusSaran', { id: s.id }, 'Saran dihapus.') }, 'Hapus'))))
          : el('p', { kelas: 'keterangan' }, 'Belum ada saran.')),
      el('section', {},
        el('h3', {}, 'Ringkasan desa'),
        el('ul', {}, data.ringkasan.map(([nama, n]) => el('li', { kelas: 'kegiatan' }, el('div', {}, nama), el('strong', {}, String(n)))))),
      data.catatan.length > 0 && el('details', { kelas: 'doa' },
        el('summary', {}, 'Catatan perintah admin'),
        el('ul', {}, data.catatan.map((c) => el('li', { kelas: 'kegiatan' }, el('div', {}, c.teks, el('small', {}, c.tanggal)))))),
    ];
  }

  return {
    muat,
    panel: {
      judul: 'Menu Admin',
      tempat: 'balai',
      khususAdmin: true,
      isi,
    },
    // Tombol pembukanya, dipasang di popup rumah sendiri dan Balai Warga.
    tombol: () => tetangga.aku?.admin && !ui.modeDaftar()
      && el('button', { type: 'button', kelas: 'pilih', klik: () => { ui.buka('admin'); muat(); } }, 'Menu Admin'),
  };
}
