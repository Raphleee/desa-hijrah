// ui-arena.js: menu Hutan Rimba. Permainan, kebun buah, dan pencarian bunga langka.

import { JUMLAH_BUNGA, KOIN_ARENA, KOIN_BUNGA } from './pilihan.js';
import { ARENA, TENAGA_BUAH } from './usaha.js';

export const PANEL_ARENA = ['rimba', 'telaga', 'pacuan', 'panahan', 'kebunbuah', 'kemah'];
const TEMPAT = { panah: 'panahan', kuda: 'pacuan', renang: 'telaga' };
const detik = (n) => `${n.toFixed(1).replace('.', ',')} detik`;
const TULIS = { panah: (n) => `${n} poin`, kuda: detik, renang: detik };
const lulus = (id, hasil) => (id === 'panah' ? hasil >= ARENA.panah.target : hasil <= ARENA[id].target);

export function buatUiArena({ el, progres, dunia, usaha, ui }) {
  const bilah = document.getElementById('bilah-arena');
  const pesan = document.getElementById('hasil-kerja');
  let hasil = null; // { id, nilai, rekor, koin } permainan yang baru selesai
  let gambarnya = null; // bagian bilah yang sering berganti

  const tombol = (id, teks, klik, kelas = 'utama lebar', mati = false) => el('button', { type: 'button', kelas, id, klik, disabled: mati }, teks);

  /* ---------- Bilah selama bermain ---------- */

  function gambarBilah(id) {
    bilah.hidden = !id;
    document.body.classList.toggle('sedang-lomba', Boolean(id) && id !== 'panah');
    document.body.classList.toggle('sedang-kerja', id === 'panah');
    gambarnya = null;
    if (!id) {
      bilah.replaceChildren();
      return;
    }
    const judul = el('strong', {});
    const ket = el('span', {});
    const aksi = id === 'panah' && tombol('lepas-panah', 'Kunci arah', () => dunia.lepasPanah(), 'utama');
    gambarnya = { judul, ket, aksi };
    bilah.replaceChildren(el('p', {}, judul, ket), el('div', {}, tombol('berhenti-main', 'Berhenti', () => berhenti(false), 'pilih'), aksi || ''));
    (aksi || document.getElementById('berhenti-main')).focus({ preventScroll: true });
  }

  function melayang(teks) {
    pesan.replaceChildren(el('span', {}, teks));
    pesan.animate?.([{ opacity: 0, transform: 'translate(-50%, 24px) scale(0.8)' }, { opacity: 1, transform: 'translate(-50%, 0)', offset: 0.2 }, { opacity: 1, transform: 'translate(-50%, -6px)', offset: 0.75 }, { opacity: 0, transform: 'translate(-50%, -30px)' }], { duration: 1300, easing: 'ease-out' });
  }

  const tulisAngin = (n) => (n ? `Angin ${Math.abs(n)} ke ${n > 0 ? 'kanan' : 'kiri'}` : 'Tidak ada angin');

  // Dipanggil dunia 3D tiap ada perubahan.
  function lapor(k) {
    if (k.kena !== undefined) {
      melayang(k.kena === 10 ? 'Tepat di tengah! 10' : k.kena ? `${k.kena} poin` : 'Meleset');
      return;
    }
    if (k.selesai) {
      selesai(k);
      return;
    }
    if (!gambarnya) return;
    if (k.id === 'panah') {
      gambarnya.judul.textContent = `Anak panah ${k.ke} dari ${ARENA.panah.jumlah} · ${k.total} poin`;
      gambarnya.ket.textContent = k.tahap === 'siap' ? 'Mengambil busur…' : `${tulisAngin(k.angin)}. ${k.angin ? 'Bidik ke arah sebaliknya.' : 'Bidik lurus.'}`;
      gambarnya.aksi.textContent = k.tahap === 'tegak' ? 'Lepaskan' : 'Kunci arah';
      gambarnya.aksi.setAttribute('aria-disabled', String(!['datar', 'tegak'].includes(k.tahap)));
      return;
    }
    gambarnya.judul.textContent = k.id === 'kuda' ? `Gerbang ${k.ke} dari ${k.dari}` : `Bola ${k.ke} dari ${k.dari}`;
    gambarnya.ket.textContent = k.jalan ? detik(k.detik) : 'Bergerak untuk mulai';
  }

  function mulai(id) {
    hasil = null;
    ui.setelahTutup(() => {
      gambarBilah(id);
      dunia.mulaiArena(id);
    });
  }

  function berhenti(langsung) {
    if (!dunia?.arena) return;
    dunia.hentikanArena(langsung);
    gambarBilah(null);
  }

  function selesai({ id, hasil: nilai }) {
    gambarBilah(null);
    const lama = progres.rekor[id];
    const rekor = progres.catatRekor(id, nilai);
    const koin = Boolean(ui.warga()) && lulus(id, nilai) && progres.hadiahArena(id);
    hasil = { id, nilai, rekor: rekor && lama !== undefined, koin };
    if (koin) ui.sinkron();
    ui.buka(TEMPAT[id]);
  }

  /* ---------- Panel ---------- */

  function bagianMain(id, ajakan, cara, target) {
    const rekor = progres.rekor[id];
    const h = hasil?.id === id ? hasil : null;
    return [
      h && el('div', { kelas: 'tukang', id: 'hasil-arena' },
        el('p', { kelas: 'tanya' }, TULIS[id](h.nilai)),
        el('p', {}, [
          lulus(id, h.nilai) ? 'Sasarannya tercapai.' : `Sasarannya ${target}.`,
          h.rekor && 'Ini rekor barumu!',
          h.koin && `Kamu mendapat ${KOIN_ARENA} koin.`,
        ].filter(Boolean).join(' '))),
      !h && el('p', { kelas: 'pengantar' }, ajakan),
      dunia && !ui.modeDaftar()
        ? tombol(`main-${id}`, h ? 'Main lagi' : 'Mulai', () => mulai(id))
        : el('p', { kelas: 'keterangan' }, 'Permainan ini hanya ada di desa 3D.'),
      !h && el('p', {}, cara),
      el('p', { kelas: 'keterangan' }, `Sasaran: ${target}. ${rekor === undefined ? 'Kamu belum punya rekor.' : `Rekormu ${TULIS[id](rekor)}, hanya kamu yang melihatnya.`} ${
        !ui.warga() ? `Warga mendapat ${KOIN_ARENA} koin sekali sehari.` : progres.arenaSudah(id) ? 'Koin hari ini sudah kamu ambil, tetapi kamu tetap boleh bermain.' : `Capai sasarannya untuk ${KOIN_ARENA} koin hari ini.`}`),
    ];
  }

  const TARGET = {
    panah: `${ARENA.panah.target} poin dari ${ARENA.panah.jumlah} anak panah`,
    kuda: `${ARENA.kuda.putaran} putaran dalam ${ARENA.kuda.target} detik`,
    renang: `${ARENA.renang.jumlah} bola dalam ${ARENA.renang.target} detik`,
  };

  function bagianBuah() {
    if (!ui.warga()) return ui.ajakanDaftar('Warga boleh memetik buah sekali sehari untuk menambah tenaga.');
    if (!usaha.siap) return el('p', { kelas: 'tukang' }, 'Kebun belum bisa dipetik karena server desa sedang istirahat.');
    return tombol('petik-buah', usaha.sudahBuah ? 'Sudah memetik hari ini' : `Petik buah, +${TENAGA_BUAH} tenaga`, () => usaha.petikBuah(), 'utama lebar', usaha.sudahBuah);
  }

  function bagianBunga() {
    const n = progres.bunga.length;
    if (!ui.warga()) return ui.ajakanDaftar(`Warga bisa mencari ${JUMLAH_BUNGA} bunga langka setiap hari di hutan ini.`);
    return el('div', { kelas: 'kemajuan' },
      el('p', {}, el('strong', {}, 'Bunga langka'), ` ${n} dari ${JUMLAH_BUNGA}`),
      el('progress', { max: JUMLAH_BUNGA, value: n, 'aria-label': 'Bunga langka yang ditemukan hari ini' }),
      el('p', { kelas: 'keterangan' }, n === JUMLAH_BUNGA
        ? 'Semua sudah kamu temukan. Besok letaknya berganti.'
        : `Bunganya ungu dan berputar pelan. Ada yang di antara pohon, ada yang di air. Temukan semuanya untuk ${KOIN_BUNGA} koin.`));
  }

  const RINGKAS = [
    ['panahan', 'Lapangan Panahan', () => TARGET.panah], ['pacuan', 'Lintasan Kuda', () => TARGET.kuda], ['telaga', 'Air Terjun dan Telaga', () => `Berenang, atau ${TARGET.renang}`],
    ['kebunbuah', 'Kebun Buah', () => (ui.warga() && usaha.sudahBuah ? 'Sudah memetik hari ini' : `Petik untuk +${TENAGA_BUAH} tenaga`)], ['kemah', 'Perkemahan', () => 'Catatan bunga langka dan api unggun'],
  ];

  return {
    lapor, berhenti,
    get sedangMain() { return Boolean(dunia?.arena); },
    lupakanHasil(id) { if (hasil && TEMPAT[hasil.id] !== id) hasil = null; },
    bersihkan() { hasil = null; },
    petik(nomor) {
      if (!progres.petikBunga(nomor)) return;
      const n = progres.bunga.length;
      ui.kabari(n === JUMLAH_BUNGA ? `Kelima bunga langka ditemukan! Kamu mendapat ${KOIN_BUNGA} koin.` : `Bunga langka ditemukan, ${n} dari ${JUMLAH_BUNGA}.`);
      ui.sinkron();
    },
    panel: {
      rimba: {
        judul: 'Hutan Rimba',
        tempat: 'tokoh',
        isi: () => [
          el('p', { kelas: 'pengantar' }, 'Hutan di barat desa. Ada air terjun, telaga untuk berenang, dan arena permainan.'),
          bagianBunga(),
          el('ul', {}, RINGKAS.map(([id, nama, ket]) => el('li', { kelas: 'kegiatan' },
            el('div', {}, el('strong', {}, nama), el('small', {}, ket())),
            el('button', { type: 'button', kelas: 'pilih', id: `rimba-${id}`, 'aria-label': `Ke ${nama}`, klik: () => ui.datangi(id) }, ui.modeDaftar() ? 'Buka' : 'Ke sana')))),
        ],
      },
      panahan: {
        judul: 'Lapangan Panahan',
        isi: () => bagianMain('panah', 'Lepaskan lima anak panah ke sasaran.', 'Tekan sekali untuk mengunci arah kiri-kanan, sekali lagi untuk mengunci tinggi dan melepas. Perhatikan anginnya.', TARGET.panah),
      },
      pacuan: {
        judul: 'Lintasan Kuda',
        isi: () => bagianMain('kuda', 'Pacu kuda melewati gerbang kuning. Waktunya mulai saat kamu bergerak.', 'Kudanya dipinjamkan, jadi kamu tidak harus punya sendiri. Keluar dari lintasan membuatnya melambat.', TARGET.kuda),
      },
      telaga: {
        judul: 'Air Terjun dan Telaga',
        isi: () => [
          ...bagianMain('renang', 'Airnya boleh dimasuki. Berjalan saja ke telaga, tokohmu akan berenang.', 'Untuk lomba renang, ambil bola oranye satu per satu secepatnya.', TARGET.renang),
          el('p', { kelas: 'keterangan' }, 'Laut di sekeliling hutan ini juga bisa direnangi.'),
        ],
      },
      kebunbuah: {
        judul: 'Kebun Buah',
        isi: () => [el('p', { kelas: 'pengantar' }, 'Mangga, jeruk, dan apel milik desa. Semua warga boleh memetik sekali sehari.'), bagianBuah()],
      },
      kemah: {
        judul: 'Perkemahan',
        isi: () => [
          bagianBunga(),
          !ui.modeDaftar() && tombol('duduk-api', 'Duduk di dekat api unggun', () => ui.setelahTutup(() => dunia.aturGerak('duduk')), 'pilih lebar'),
        ],
      },
    },
  };
}
