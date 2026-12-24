// ui-obrolan.js: obrolan umum, obrolan pribadi, dan halaman pantau admin. Pesan disaring di server sebelum sampai ke sini.
// Isi pesan selalu dipasang sebagai teks biasa, tidak pernah sebagai HTML.

import { DURASI_DIAM, PANJANG_OBROLAN } from './pilihan.js';

export const KOTAK_OBROLAN = ['tulis-obrolan'];
const KUNCI_BACA = 'desa-hijrah-obrolan-baca-v1'; // pesan pribadi terakhir yang sudah dibaca dari tiap warga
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
  let tab = 'umum'; // umum, pribadi, atau pantau (khusus admin)
  let lawan = null; // { alamat, nama } yang sedang diajak mengobrol
  let pasangan = null; // dua alamat yang percakapannya sedang dipantau admin
  let pemakai = null; // rumah pemilik data ini, supaya diambil ulang setelah daftar atau pindah rumah
  let terbaca = {};
  const tulisan = new Map(); // ketikan yang belum dikirim, terpisah untuk tiap tujuan
  let sembunyi = new Set();
  try {
    const simpanan = JSON.parse(localStorage.getItem(KUNCI));
    if (Array.isArray(simpanan)) sembunyi = new Set(simpanan.filter((s) => typeof s === 'string'));
    const baca = JSON.parse(localStorage.getItem(KUNCI_BACA));
    if (baca && typeof baca === 'object' && !Array.isArray(baca)) terbaca = baca;
  } catch { /* mulai tanpa daftar */ }

  function aturSembunyi(dari, nilai) {
    if (nilai) sembunyi.add(dari);
    else sembunyi.delete(dari);
    try {
      localStorage.setItem(KUNCI, JSON.stringify([...sembunyi]));
    } catch { /* berlaku sampai halaman ditutup */ }
  }

  const singkat = (nama) => nama.replace(/^Rumah /, '');
  const tampil = () => (data?.pesan ?? []).filter((p) => !sembunyi.has(p.dari));
  const lawanDari = (p) => (p.milikku ? { alamat: p.ke, nama: p.namaKe } : { alamat: p.dari, nama: p.nama });
  const pribadi = () => (data?.pribadi ?? []).filter((p) => !sembunyi.has(lawanDari(p).alamat));
  const belumUmum = () => tampil().filter((p) => p.id > dibaca && !p.milikku);
  const belumPribadi = () => pribadi().filter((p) => !p.milikku && p.id > (terbaca[p.dari] ?? 0));

  function jam(waktu) {
    const w = new Date(waktu);
    const teks = `${String(w.getHours()).padStart(2, '0')}.${String(w.getMinutes()).padStart(2, '0')}`;
    return w.toDateString() === new Date().toDateString() ? teks : `${w.getDate()}/${w.getMonth() + 1} ${teks}`;
  }

  // Kotak tulis dan daftar pesan dibuat sekali saja, supaya ketikan tidak hilang saat ada pesan baru.
  const kotak = el('input', { id: 'tulis-obrolan', type: 'text', maxlength: PANJANG_OBROLAN, autocomplete: 'off', enterkeyhint: 'send', placeholder: 'Tulis pesan' });
  const kirim = el('button', { type: 'submit', kelas: 'utama', id: 'kirim-obrolan' }, 'Kirim');
  const formulir = el('form', { kelas: 'formulir-nama tulis-obrolan' }, el('label', { for: 'tulis-obrolan', kelas: 'hanya-dibaca' }, 'Tulis pesan'), kotak, kirim);
  const info = el('div', { kelas: 'info-obrolan', role: 'status' });
  const kepala = el('div', { kelas: 'kepala-obrolan' });
  const wadah = el('div', { kelas: 'pesan-pesan' });
  const terbuka = () => wadah.getClientRects().length > 0 && !document.hidden; // popup yang ditutup masih ada di halaman, tapi tidak terlihat

  // Menandai yang sedang tampil di layar sebagai sudah dibaca.
  function tandaiBaca() {
    if (!data || !terbuka()) return;
    if (tab === 'umum') dibaca = Math.max(dibaca, data.pesan.at(-1)?.id ?? 0);
    const akhir = tab === 'pribadi' && lawan && data.pribadi.findLast((p) => p.dari === lawan.alamat)?.id;
    if (akhir && akhir > (terbaca[lawan.alamat] ?? 0)) {
      terbaca[lawan.alamat] = akhir;
      try {
        localStorage.setItem(KUNCI_BACA, JSON.stringify(terbaca));
      } catch { /* berlaku sampai halaman ditutup */ }
    }
  }

  function terima(baru) {
    const lama = data;
    data = { ...baru, pantau: baru.pantau ?? (tab === 'pantau' ? lama?.pantau : undefined) };
    if (!lama) dibaca = data.pesan.at(-1)?.id ?? 0;
    tandaiBaca();
    const dulu = Math.max(lama?.pesan.at(-1)?.id ?? 0, lama?.pribadi.at(-1)?.id ?? 0);
    const kabar = [...(lama ? belumUmum() : []), ...belumPribadi()].filter((p) => p.id > dulu).sort((a, b) => a.id - b.id).at(-1);
    if (kabar && !terbuka()) {
      cuplikan.textContent = `${singkat(kabar.nama)}${kabar.ke ? ' (pribadi)' : ''}: ${kabar.isi}`;
      cuplikan.dataset.dari = kabar.ke ? kabar.dari : '';
      cuplikan.dataset.nama = kabar.nama;
      cuplikan.hidden = false;
      clearTimeout(penutup);
      penutup = setTimeout(() => { cuplikan.hidden = true; }, LAMA_CUPLIKAN);
    } else if (terbuka() || !(belumUmum().length + belumPribadi().length)) cuplikan.hidden = true;
    lencana();
    gambarPesan();
  }

  function lencana() {
    const n = belumUmum().length + belumPribadi().length;
    angka.hidden = !n;
    angka.textContent = n > 9 ? '9+' : String(n);
    tombol.setAttribute('aria-label', n ? `Obrolan desa, ${n} pesan baru` : 'Obrolan desa');
  }

  async function muat() {
    if (memuat) return;
    memuat = true;
    const { warga } = tetangga;
    const kini = warga ? `${warga.kampung}-${warga.petak}` : '';
    try {
      let hasil = await tetangga.obrolan(kini === pemakai ? data?.versi ?? 0 : 0);
      if (kini !== pemakai) {
        if (pemakai !== null) { lawan = null; tab = 'umum'; }
        pemakai = kini;
      }
      if (tab === 'pantau' && (hasil.pesan || !data?.pantau)) hasil = await tetangga.obrolkan('pantau', {});
      if (hasil.pesan) terima(hasil);
    } catch { /* dicoba lagi pada kabar berikutnya */ }
    memuat = false;
  }

  async function jalankan(aksi, isi, pesan) {
    try {
      const hasil = await tetangga.obrolkan(aksi, { ...isi, ...(tab === 'pantau' && { pantau: true }) });
      if (aksi !== 'kirim') dipilih = null;
      terima(hasil);
      if (pesan) ui.kabari(pesan);
      return hasil;
    } catch (galat) {
      ui.kabari(galat.kode ? galat.message : 'Server desa sedang istirahat. Coba lagi nanti.');
      return null;
    }
  }

  const lawanKini = () => (tab === 'pribadi' && lawan ? lawan.alamat : null);

  // Pindah tab atau lawan bicara. Ketikan yang belum dikirim disimpan untuk tujuannya masing-masing.
  function pindah(tabBaru, lawanBaru = null) {
    tulisan.set(lawanKini(), kotak.value);
    tab = tabBaru;
    lawan = lawanBaru;
    pasangan = null;
    dipilih = null;
    kotak.value = tulisan.get(lawanKini()) ?? '';
    if (!terbuka()) return;
    tandaiBaca();
    lencana();
    gambarPesan();
    if (tab === 'pantau') muat();
  }

  function bukaPribadi(alamat, nama) {
    pindah('pribadi', { alamat, nama });
    ui.buka('obrolan');
  }

  formulir.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (mengirim || !kotak.value.trim()) return;
    mengirim = true;
    kirim.disabled = true;
    const tujuan = lawanKini();
    const hasil = await jalankan('kirim', { isi: kotak.value, ...(tujuan && { ke: tujuan }) });
    if (hasil) {
      tulisan.delete(tujuan);
      if (tujuan === lawanKini()) kotak.value = '';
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
      tetangga.warga && tab === 'umum' && pilih('Chat pribadi', () => pindah('pribadi', { alamat: p.dari, nama: p.nama })),
      tab !== 'pantau' && pilih('Sembunyikan warga ini', () => {
        aturSembunyi(p.dari, true);
        dipilih = null;
        if (lawan?.alamat === p.dari) lawan = null;
        lencana();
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

  // Satu baris untuk tiap percakapan, yang terbaru di atas.
  function daftarPercakapan(semua, kunciDari, namaDari, belum, klik) {
    const terakhir = new Map();
    for (const p of semua) {
      terakhir.delete(kunciDari(p));
      terakhir.set(kunciDari(p), p);
    }
    return el('ul', {}, [...terakhir].reverse().map(([kunci, p]) => {
      const n = belum(kunci);
      return el('li', {}, el('button', { type: 'button', kelas: 'pilih percakapan', id: `obrol-${kunci}`, klik: () => klik(kunci, p) },
        el('span', {}, el('strong', {}, namaDari(p)), el('small', {}, `${p.milikku ? 'Kamu: ' : ''}${p.isi}`)),
        n ? el('span', { kelas: 'lencana' }, n) : el('small', {}, jam(p.waktu))));
    }));
  }

  const kembali = (teks, klik) => el('button', { type: 'button', kelas: 'tombol-teks', id: 'kembali-obrolan', klik }, `‹ ${teks}`);
  const daftarPesan = (semua, kosong) => (semua.length
    ? el('ul', { 'aria-label': 'Pesan terbaru di atas' }, semua.toReversed().map(baris)) // dekat kotak tulis
    : el('p', { kelas: 'keterangan' }, kosong));

  function isiUmum() {
    return [
      daftarPesan(tampil(), 'Belum ada pesan. Mulailah dengan salam.'),
      sembunyi.size > 0 && el('button', {
        type: 'button', kelas: 'tombol-teks', id: 'tampilkan-semua',
        klik: () => { for (const d of [...sembunyi]) aturSembunyi(d, false); lencana(); gambarPesan(); },
      }, `Tampilkan lagi ${sembunyi.size} warga yang kamu sembunyikan`),
    ];
  }

  function isiPribadi() {
    if (lawan) return [daftarPesan(pribadi().filter((p) => lawanDari(p).alamat === lawan.alamat), 'Belum ada pesan. Mulailah dengan salam.')];
    const semua = pribadi();
    return [
      semua.length
        ? daftarPercakapan(semua, (p) => lawanDari(p).alamat, (p) => lawanDari(p).nama, (a) => belumPribadi().filter((p) => p.dari === a).length,
          (a, p) => pindah('pribadi', lawanDari(p)))
        : el('p', { kelas: 'keterangan' }, 'Belum ada chat pribadi. Untuk memulai, ketuk rumah atau tokoh warga, lalu pilih “Chat pribadi”.'),
    ];
  }

  function isiPantau() {
    const semua = data.pantau;
    if (!semua) return [el('p', { kelas: 'keterangan' }, 'Sedang membuka…')];
    const kunci = (p) => [p.dari, p.ke].sort().join('_');
    if (pasangan) return [daftarPesan(semua.filter((p) => kunci(p) === pasangan), 'Percakapan ini sudah tidak ada.')];
    const dilaporkan = semua.filter((p) => p.laporan);
    return [
      dilaporkan.length > 0 && el('section', {}, el('h3', {}, 'Dilaporkan warga'), daftarPesan(dilaporkan, '')),
      el('section', {},
        el('h3', {}, 'Semua chat pribadi'),
        semua.length
          ? daftarPercakapan(semua, kunci, (p) => [singkat(p.nama), singkat(p.namaKe)].sort().join(' dan '), () => 0, (k) => { pasangan = k; dipilih = null; gambarPesan(); })
          : el('p', { kelas: 'keterangan' }, 'Belum ada chat pribadi di desa.')),
      el('section', {},
        el('h3', {}, 'Atur obrolan'),
        el('button', {
          type: 'button', kelas: 'pilih', id: 'tutup-obrolan',
          klik: () => jalankan('tutup', { tutup: !data.tutup }, data.tutup ? 'Obrolan dibuka lagi.' : 'Obrolan ditutup. Hanya admin yang bisa menulis.'),
        }, data.tutup ? 'Buka obrolan untuk warga' : 'Tutup semua obrolan sementara'),
        data.bisu.length > 0 && el('ul', {}, data.bisu.map((b) => el('li', { kelas: 'kegiatan' },
          el('div', {}, b.nama, el('small', {}, `Dilarang menulis ${b.sisa} lagi`)),
          el('button', { type: 'button', kelas: 'pilih', 'aria-label': `Izinkan ${b.nama} menulis lagi`, klik: () => jalankan('bukaDiam', { rumah: b.id }, `${b.nama} bisa menulis lagi.`) }, 'Izinkan'))))),
    ];
  }

  function keterangan() {
    if (tab === 'pantau') return 'Hanya admin yang melihat halaman ini. Warga sudah diberi tahu bahwa admin bisa membaca chat pribadi.';
    if (tab === 'umum') return 'Terbaca semua orang, disimpan 7 hari. Jangan tulis nomor HP, alamat, atau kata sandi.';
    // Warga berhak tahu siapa saja yang bisa membaca pesannya. Jangan dihapus selama admin masih bisa memantau.
    return lawan
      ? `Bisa dibaca kamu, ${lawan.nama}, dan admin desa. Disimpan 7 hari.`
      : 'Chat pribadi bisa dibaca kamu, lawan bicaramu, dan admin desa. Disimpan 7 hari.';
  }

  function gambarPesan() {
    const fokus = document.activeElement;
    const idFokus = fokus && (kepala.contains(fokus) || wadah.contains(fokus)) ? fokus.id : null;
    const admin = Boolean(data?.bisu);
    if (tab === 'pantau' && data && !admin) tab = 'umum';
    const tombolTab = (id, nama, n) => el('button', {
      type: 'button', kelas: 'pilih', id: `tab-${id}`, 'aria-pressed': String(tab === id), klik: () => pindah(id),
    }, nama, n > 0 && el('span', { kelas: 'lencana' }, n > 9 ? '9+' : n));
    kepala.replaceChildren(...[
      tetangga.warga && el('div', { kelas: admin ? 'pilihan tiga' : 'pilihan dua', role: 'group', 'aria-label': 'Jenis obrolan' },
        tombolTab('umum', 'Umum', belumUmum().length),
        tombolTab('pribadi', 'Pribadi', belumPribadi().length),
        admin && tombolTab('pantau', 'Pantau', data.laporanPribadi)),
      tab === 'pribadi' && lawan && kembali('Semua chat pribadi', () => pindah('pribadi')),
      tab === 'pantau' && pasangan && kembali('Semua percakapan', () => { pasangan = null; dipilih = null; gambarPesan(); }),
      tab === 'pribadi' && lawan && el('h3', {}, lawan.nama),
      el('p', { kelas: 'keterangan' }, keterangan()),
    ].filter(Boolean));
    const adaTujuan = tab === 'umum' || (tab === 'pribadi' && lawan);
    formulir.hidden = !(adaTujuan && tetangga.warga && data && !data.diam && (!data.tutup || admin));
    kotak.placeholder = tab === 'pribadi' && lawan ? `Untuk ${singkat(lawan.nama)}` : 'Tulis untuk semua';
    info.replaceChildren(...[
      data?.tutup && el('p', { kelas: 'tukang' }, 'Obrolan sedang ditutup admin desa.'),
      data?.diam && el('p', { kelas: 'tukang' }, `Kamu belum bisa menulis selama ${data.diam} lagi.`),
    ].filter(Boolean));
    wadah.replaceChildren(...(data
      ? { umum: isiUmum, pribadi: isiPribadi, pantau: isiPantau }[tab]()
      : [el('p', { kelas: 'keterangan' }, 'Sedang membuka obrolan…')]).filter(Boolean));
    if (idFokus) document.getElementById(idFokus)?.focus({ preventScroll: true });
  }

  tombol.addEventListener('click', () => {
    if (belumUmum().length) pindah('umum');
    else if (belumPribadi().length) pindah('pribadi');
    ui.buka('obrolan');
  });
  cuplikan.addEventListener('click', () => {
    const { dari, nama } = cuplikan.dataset;
    if (dari) bukaPribadi(dari, nama);
    else {
      pindah('umum');
      ui.buka('obrolan');
    }
  });
  setInterval(() => { if (terbuka()) muat(); }, JEDA_PERIKSA);

  return {
    // Tombol untuk memulai chat pribadi, dipasang di popup rumah dan popup bertemu.
    tombolPribadi: (alamat, nama) => tetangga.warga
      && el('button', { type: 'button', kelas: 'pilih', id: 'chat-pribadi', klik: () => bukaPribadi(alamat, nama) }, 'Chat pribadi'),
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
          tandaiBaca();
          cuplikan.hidden = true;
          lencana();
          muat();
        });
        gambarPesan();
        return [
          !tetangga.warga && ui.ajakanDaftar('Tamu bisa membaca. Untuk ikut menulis, daftar jadi warga dulu. Gratis.'),
          kepala, info, formulir, wadah,
        ];
      },
    },
  };
}
