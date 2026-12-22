// ui.js: memuat dan memeriksa data JSON, lalu menampilkan popup, menu, dan versi daftar.

import { nomorHari, tanggalLokal } from './progres.js';
import {
  JENIS_TOKOH, NAMA_RUMAH, RUPA_AWAL, SALAM_TETANGGA, TAHAP_RUMAH, TAMBAHAN, WARGA, WARNA_ATAP, WARNA_BAJU, tugasUntuk,
} from './pilihan.js';

const PENANDA_ISI = '[ISI'; // awal teks yang belum diisi

/* ---------- Memuat dan memeriksa data ---------- */

const terisi = (nilai) => typeof nilai === 'string' && nilai.trim() !== '';

export function linkYoutubeSah(alamat) {
  try {
    const u = new URL(alamat);
    return u.protocol === 'https:'
      && ['youtube.com', 'www.youtube.com', 'm.youtube.com', 'youtu.be'].includes(u.hostname);
  } catch {
    return false;
  }
}

// Alamat server kampung. Kosong berarti sama dengan alamat web ini.
function alamatServerSah(alamat) {
  try {
    const u = new URL(alamat);
    return u.protocol === 'https:' ? `${u.origin}/` : null;
  } catch {
    return null;
  }
}

function tanggalSah(teks) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(teks)) return false;
  const [y, m, d] = teks.split('-').map(Number);
  const t = new Date(y, m - 1, d);
  return t.getMonth() === m - 1 && t.getDate() === d;
}

// Memeriksa tiap baris. Baris yang salah dilewati dan dicatat alasannya.
export function periksaBaris(daftar, berkas, kolom, periksaLain = () => null) {
  if (!Array.isArray(daftar)) return { baik: [], masalah: [`${berkas}: isinya harus berupa daftar [ ... ].`] };
  const baik = [];
  const masalah = [];
  const dipakai = new Set();
  daftar.forEach((baris, i) => {
    const kosong = kolom.filter((k) => !terisi(baris?.[k]));
    let alasan = kosong.length ? `kolom ${kosong.join(', ')} kosong` : periksaLain(baris);
    if (!alasan && dipakai.has(baris.id)) alasan = `id "${baris.id}" dipakai dua kali`;
    if (alasan) {
      masalah.push(`${berkas}, data ke-${i + 1}: ${alasan}.`);
      return;
    }
    dipakai.add(baris.id);
    baik.push(baris);
  });
  return { baik, masalah };
}

async function ambilJson(berkas) {
  const jawaban = await fetch(berkas, { cache: 'no-cache' });
  if (!jawaban.ok) throw new Error(`tidak ditemukan (kode ${jawaban.status})`);
  return JSON.parse((await jawaban.text()).replace(/^\uFEFF/, ''));
}

async function ambil(berkas, olah) {
  try {
    return olah(await ambilJson(berkas));
  } catch (galat) {
    const sebab = galat instanceof SyntaxError ? 'penulisan JSON salah' : 'berkas gagal dimuat';
    return { baik: [], gagal: true, masalah: [`${berkas}: ${sebab}. Coba muat ulang halaman.`] };
  }
}

export async function muatData() {
  const [konfigurasi, video, soal, sapaan] = await Promise.all([
    ambil('data/konfigurasi.json', (isi) => {
      const f = 'data/konfigurasi.json';
      const doa = periksaBaris(isi?.doaHarian, `${f} (doaHarian)`, ['id', 'judul', 'arab', 'latin', 'arti', 'sumber']);
      const salat = isi?.pengingatSalat;
      const masalah = [...doa.masalah];
      if (!terisi(salat?.teks)) masalah.push(`${f}: pengingatSalat.teks kosong.`);
      if (terisi(isi?.alamatServer) && !alamatServerSah(isi.alamatServer)) masalah.push(`${f}: alamatServer harus diawali https://.`);
      return {
        alamatServer: terisi(isi?.alamatServer) ? alamatServerSah(isi.alamatServer) ?? '' : '',
        doa: doa.baik,
        salat: { teks: terisi(salat?.teks) ? salat.teks : '', waktu: Array.isArray(salat?.waktu) ? salat.waktu.filter(terisi) : [] },
        namaChannel: terisi(isi?.namaChannel) ? isi.namaChannel : 'YouTube',
        tagline: terisi(isi?.tagline) ? isi.tagline : null,
        linkChannel: linkYoutubeSah(isi?.linkChannel) ? isi.linkChannel : null,
        masalah,
      };
    }),
    ambil('data/video.json', (isi) => periksaBaris(isi, 'data/video.json', ['id', 'judul', 'youtubeUrl', 'tanggal'], (b) => {
      if (!linkYoutubeSah(b.youtubeUrl)) return 'link harus dari youtube.com atau youtu.be';
      if (!tanggalSah(b.tanggal)) return 'tanggal harus berbentuk YYYY-MM-DD';
      return null;
    })),
    ambil('data/soal.json', (isi) => periksaBaris(isi, 'data/soal.json', ['id', 'tanya', 'penjelasan', 'sumber'], (b) => {
      if (!Array.isArray(b.pilihan) || b.pilihan.length < 2 || !b.pilihan.every(terisi)) return 'pilihan harus berisi minimal dua jawaban';
      if (!Number.isInteger(b.jawaban) || b.jawaban < 1 || b.jawaban > b.pilihan.length) return 'jawaban harus nomor urut pilihan yang benar, mulai dari 1';
      return null;
    })),
    ambil('data/sapaan.json', (isi) => periksaBaris(isi, 'data/sapaan.json', ['id', 'tanya', 'teks', 'belum'])),
  ]);
  video.baik.sort((a, b) => b.tanggal.localeCompare(a.tanggal));
  return { konfigurasi, video, soal, sapaan };
}

/* ---------- Pembuat elemen ---------- */

// Teks selalu dimasukkan sebagai teks biasa, tidak pernah sebagai HTML.
function el(tag, atribut = {}, ...anak) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(atribut)) {
    if (v === null || v === undefined || v === false) continue;
    if (k === 'klik') e.addEventListener('click', v);
    else if (k === 'kelas') e.className = v;
    else e.setAttribute(k, v === true ? '' : v);
  }
  e.append(...anak.flat().filter((a) => a !== null && a !== undefined && a !== false));
  return e;
}

function kotakMasalah(masalah) {
  if (!masalah?.length) return null;
  return el('div', { kelas: 'masalah' },
    el('strong', {}, 'Ada data yang belum bisa ditampilkan'),
    el('ul', {}, masalah.map((m) => el('li', {}, m))));
}

const tanggalIndonesia = (t) => {
  const [y, m, d] = t.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
};

/* ---------- Antarmuka ---------- */

const AKSI_KEBUN = {
  tanam: { tombol: 'Tanam benih', ajakan: 'Petaknya kosong. Tanam benih hari ini.', kabar: 'Benih sudah ditanam. Besok waktunya menyiram.' },
  siram: { tombol: 'Siram tanaman', ajakan: 'Benihmu sudah bertunas. Siram hari ini.', kabar: 'Tanaman sudah disiram. Besok siap dipanen.' },
  panen: { tombol: 'Panen', ajakan: 'Bunganya mekar dan siap dipanen.', kabar: 'Panen berhasil! Besok kamu bisa menanam lagi.' },
};
const SALAM = [
  'Assalamu’alaikum! Senang kamu mampir.',
  'Cuacanya enak untuk jalan-jalan, ya.',
  'Rumahmu makin bagus saja.',
  'Hati-hati di jalan, ya.',
];

export function buatUI({ data, progres, dunia, tetangga }) {
  const { konfigurasi, video, soal, sapaan } = data;

  const popup = document.getElementById('popup');
  const isiPopup = document.getElementById('isi-popup');
  const daftar = document.getElementById('daftar');
  const toast = document.getElementById('toast');
  const tombolMode = document.getElementById('tombol-mode');
  let panelAktif = null;
  let modeDaftar = !dunia;
  let setelahTutup = null; // yang dilakukan setelah popup tertutup, selain kembali ke tokoh
  let baruJadi = null; // nama bangunan yang selesai semalam
  let jawabanBelum = false;
  let mintaReset = false;
  let mintaPindah = false;
  let tetanggaDipilih = 0; // nomor kavling yang sedang dikunjungi
  let sibuk = false; // menunggu jawaban server
  let jedaToast;

  if (konfigurasi.tagline) document.getElementById('tagline').textContent = konfigurasi.tagline;

  // Doa yang isinya belum lengkap tidak ditampilkan ke pengunjung.
  const doaSiap = (konfigurasi.doa ?? []).filter((d) => ![d.arab, d.latin, d.arti, d.sumber].some((x) => x.trim().startsWith(PENANDA_ISI)));
  const giliran = (isi) => (isi.length ? isi[nomorHari() % isi.length] : null);
  const tugas = () => ({ ...tugasUntuk(nomorHari()), langkah: progres.langkahBantu });

  function kabari(teks) {
    toast.textContent = teks;
    toast.classList.add('tampil');
    clearTimeout(jedaToast);
    jedaToast = setTimeout(() => toast.classList.remove('tampil'), 5200);
  }

  // Menyamakan desa 3D dan bilah bawah dengan progres.
  function sinkron() {
    dunia?.aturRumah({ tahap: progres.rumah, tambahan: progres.tambahan, bangun: progres.bangun });
    dunia?.aturKebun(progres.kebun);
    dunia?.aturTugas(tugas());
    document.getElementById('jumlah').textContent = `${progres.bahan} bahan`;
    document.getElementById('hitung-kegiatan').textContent = `${progres.kegiatanSelesai}/3`;
    kabarkanRumah();
  }

  /* ---------- Kampung Tetangga ---------- */

  const bentukRumahku = () => ({ tahap: progres.rumah, tambahan: progres.tambahan, atap: progres.rupa.atap });

  async function kabarkanRumah() {
    if (await tetangga.kabarkan(bentukRumahku())) await muatKampung(tetangga.data?.kampung);
  }

  function tampilkanKampung() {
    dunia?.aturKampung(tetangga.data?.rumah ?? []);
    const terlihat = panelAktif === 'kampung' || panelAktif === 'tetangga';
    if (terlihat || modeDaftar) gambar();
  }

  async function muatKampung(nomor) {
    await tetangga.muat(nomor);
    tampilkanKampung();
    kabarkanRumah(); // rumah mungkin bertambah saat server sedang istirahat
  }

  // Menjalankan satu permintaan ke server. Kegagalan selalu diberi tahu dengan kalimat biasa.
  async function denganServer(kerja, berhasil) {
    if (sibuk) return;
    sibuk = true;
    let kabar;
    try {
      kabar = berhasil(await kerja());
    } catch (galat) {
      kabar = galat.kode ? galat.message : 'Kampung sedang istirahat. Coba lagi nanti.';
      if (!galat.kode || galat.kode === 401) await tetangga.muat();
    }
    sibuk = false;
    tampilkanKampung();
    kabari(kabar);
  }

  const rumahDi = (petak) => tetangga.data?.rumah.find((r) => r.petak === petak);

  function tombolSalam(petak) {
    const { aku, data: isi } = tetangga;
    if (!aku) return el('p', { kelas: 'keterangan' }, 'Ikut tinggal di kampung dulu untuk menyapa tetangga.');
    if (aku.kampung !== isi.kampung) return el('p', { kelas: 'keterangan' }, 'Kamu bisa menyapa tetangga di kampungmu sendiri.');
    if (aku.sudahDisapa.includes(petak)) return el('p', { kelas: 'tukang' }, 'Kamu sudah menyapa rumah ini hari ini.');
    return el('div', { kelas: 'pilihan' }, SALAM_TETANGGA.map((teks, i) => el('button', {
      type: 'button',
      kelas: 'pilih',
      klik: () => denganServer(() => tetangga.sapa(petak, i), () => 'Salammu sudah sampai.'),
    }, teks)));
  }

  function bagianRumahKampung() {
    const { aku } = tetangga;
    if (!aku) {
      return el('section', {},
        el('h3', {}, 'Mau ikut tinggal di sini?'),
        el('p', {}, 'Pilih nama rumahmu. Nomornya dipilihkan.'),
        el('div', { kelas: 'pilihan nama-rumah' }, NAMA_RUMAH.map((nama, i) => el('button', {
          type: 'button',
          kelas: 'pilih',
          klik: () => denganServer(() => tetangga.gabung(i, bentukRumahku()), () => `Selamat datang! Rumahmu bernama ${tetangga.aku.nama}.`),
        }, nama))),
        el('p', { kelas: 'keterangan' }, 'Kalau ikut, pengunjung lain bisa melihat nama rumah, bentuk rumah, dan warna atapmu. Nama aslimu tidak diminta. Rumah yang tidak dibuka 90 hari akan dihapus. Tidak ikut juga boleh.'));
    }
    return el('section', {},
      el('p', { kelas: 'tanya' }, `Rumahmu: ${aku.nama}`),
      aku.salam.length
        ? el('ul', {}, aku.salam.map((s) => el('li', { kelas: 'kegiatan' }, el('div', {}, el('strong', {}, s.dari), el('small', {}, SALAM_TETANGGA[s.isi])))))
        : el('p', { kelas: 'keterangan' }, 'Belum ada salam hari ini. Coba sapa tetanggamu dulu.'),
      mintaPindah
        ? el('div', { kelas: 'yakin' },
          el('p', {}, 'Rumahmu dihapus dari kampung. Rumah di desamu sendiri tetap ada. Lanjutkan?'),
          el('button', {
            type: 'button',
            kelas: 'bahaya',
            klik: () => denganServer(async () => { await tetangga.pindah(); mintaPindah = false; await tetangga.muat(); }, () => 'Rumahmu sudah dihapus dari kampung.'),
          }, 'Ya, hapus dari kampung'),
          el('button', { type: 'button', kelas: 'batal', id: 'batal-pindah', klik: () => { mintaPindah = false; gambar('minta-pindah'); } }, 'Tidak jadi'))
        : el('button', { type: 'button', kelas: 'tombol-teks', id: 'minta-pindah', klik: () => { mintaPindah = true; gambar('batal-pindah'); } }, 'Berhenti tinggal di sini'));
  }

  function daftarTetangga() {
    const { kampung, jumlahKampung, rumah } = tetangga.data;
    const lain = rumah.filter((r) => !r.milikku);
    const ke = (nomor, teks) => nomor >= 1 && nomor <= jumlahKampung
      && el('button', { type: 'button', kelas: 'pilih', klik: () => muatKampung(nomor) }, teks);
    return el('section', {},
      el('h3', {}, `Tetangga di Kampung ${kampung}`),
      lain.length
        ? el('ul', {}, lain.map((r) => el('li', { kelas: 'kegiatan' },
          el('div', {}, el('strong', {}, r.nama), el('small', {}, TAHAP_RUMAH[r.tahap]?.nama ?? '')),
          !modeDaftar && el('button', { type: 'button', kelas: 'utama', 'aria-label': `Kunjungi ${r.nama}`, klik: () => datangi(`tetangga${r.petak}`) }, 'Kunjungi'))))
        : el('p', { kelas: 'keterangan' }, 'Belum ada tetangga lain di sini.'),
      jumlahKampung > 1 && el('div', { kelas: 'dua' }, ke(kampung - 1, 'Kampung sebelumnya'), ke(kampung + 1, 'Kampung berikutnya')));
  }

  // Menutup popup, lalu tokoh berjalan ke tempat tujuan.
  function datangi(id) {
    if (modeDaftar) {
      buka(id);
      return;
    }
    setelahTutup = () => dunia.kunjungi(id);
    popup.close();
  }

  /* ---------- Pilihan rupa tokoh dan rumah ---------- */

  function ubahRupa(perubahan, idFokus) {
    progres.aturRupa(perubahan);
    dunia?.aturRupa(progres.rupa);
    gambar(idFokus);
    kabarkanRumah();
  }

  function pilihWarna(judul, kunci, daftarWarna) {
    return el('section', {},
      el('h3', {}, judul),
      el('div', { kelas: 'warna', role: 'group', 'aria-label': judul }, daftarWarna.map((w, i) => el('button', {
        type: 'button',
        id: `${kunci}-${i}`,
        style: `background-color: ${w.kode}`,
        'aria-label': w.nama,
        'aria-pressed': String(progres.rupa[kunci] === i),
        klik: () => ubahRupa({ [kunci]: i }, `${kunci}-${i}`),
      }))));
  }

  const pilihTokoh = () => [
    el('section', {},
      el('h3', {}, 'Tokohmu'),
      el('div', { kelas: 'dua', role: 'group', 'aria-label': 'Tokohmu' }, JENIS_TOKOH.map((j) => el('button', {
        type: 'button',
        kelas: 'pilih',
        id: `jenis-${j.id}`,
        'aria-pressed': String(progres.rupa.jenis === j.id),
        klik: () => ubahRupa({ jenis: j.id }, `jenis-${j.id}`),
      }, j.nama)))),
    pilihWarna('Warna baju', 'baju', WARNA_BAJU),
  ];

  /* ---------- Bagian kecil yang dipakai panel ---------- */

  function soalHariIni() {
    const s = giliran(soal.baik);
    if (!s) return null;
    const jawaban = progres.soal;
    if (!jawaban) {
      return el('section', { kelas: 'soal' },
        el('h3', {}, 'Pertanyaan hari ini'),
        el('p', {}, s.tanya),
        el('div', { kelas: 'pilihan' }, s.pilihan.map((teks, i) => el('button', {
          type: 'button',
          kelas: 'pilih',
          klik: () => {
            const benar = i + 1 === s.jawaban;
            progres.jawabSoal(i + 1, benar);
            sinkron();
            gambar('hasil-soal');
            kabari(benar ? 'Benar! Kamu mendapat 1 bahan.' : 'Belum tepat. Besok ada pertanyaan baru.');
          },
        }, teks))),
        el('p', { kelas: 'keterangan' }, 'Kamu punya satu kesempatan setiap hari.'));
    }
    return el('section', { kelas: 'soal', id: 'hasil-soal', tabindex: '-1' },
      el('h3', {}, jawaban.benar ? 'Jawabanmu benar' : 'Belum tepat hari ini'),
      el('p', {}, s.tanya),
      el('p', {}, el('strong', {}, `Jawaban: ${s.pilihan[s.jawaban - 1]}. `), s.penjelasan),
      el('p', { kelas: 'keterangan' }, `Sumber: ${s.sumber}`));
  }

  function barisKegiatan(judul, keterangan, selesai, tombol) {
    return el('li', { kelas: selesai ? 'kegiatan beres' : 'kegiatan' },
      el('div', {}, el('strong', {}, judul), el('small', {}, keterangan)),
      selesai ? el('span', { kelas: 'lencana' }, 'Selesai') : tombol);
  }

  function barisBantu() {
    const t = tugas();
    const nama = WARGA[t.pemberi];
    const keterangan = [
      `${nama} sedang butuh bantuan.`,
      t.jenis === 'kambing' ? `Cari kambing ${nama} ${t.letak.petunjuk}.` : `Ambil ember air di tepi kolam untuk ${nama}.`,
      `Antarkan ke rumah ${WARGA[t.tujuan]}.`,
      `Kamu sudah membantu ${nama}.`,
    ][t.langkah];
    let tombol = null;
    if (!dunia) {
      // Tanpa 3D tidak ada tokoh yang bisa berjalan, jadi cukup satu tombol.
      tombol = el('button', { type: 'button', kelas: 'utama', klik: () => { progres.majuBantu(3); sinkron(); gambar(); kabari('Terima kasih! Kamu mendapat 1 bahan.'); } }, 'Bantu');
    } else if (modeDaftar) {
      tombol = el('button', { type: 'button', kelas: 'utama', klik: () => aturMode(false) }, 'Ke desa');
    } else if (t.langkah !== 1 || t.jenis === 'ember') {
      const tujuan = t.langkah === 1 ? 'benda' : `warga${t.langkah === 0 ? t.pemberi : t.tujuan}`;
      tombol = el('button', { type: 'button', kelas: 'utama', klik: () => datangi(tujuan) }, 'Datangi');
    }
    return barisKegiatan('Bantu warga', keterangan, t.langkah === 3, tombol);
  }

  function kemajuanRumah() {
    const berikut = progres.rincian('rumah');
    if (progres.bangun) {
      const b = progres.rincian(progres.bangun);
      return el('p', { kelas: 'tukang' }, el('strong', {}, `${b.nama} sedang dibangun. `), 'Tukang bekerja malam ini, hasilnya bisa dilihat besok.');
    }
    if (!berikut) return el('p', { kelas: 'tukang' }, 'Rumahmu sudah lengkap sampai lantai dua.');
    const punya = Math.min(progres.bahan, berikut.bahan);
    return el('div', { kelas: 'kemajuan' },
      el('p', {}, el('strong', {}, berikut.nama), ` ${punya} dari ${berikut.bahan} bahan`),
      el('progress', { max: berikut.bahan, value: punya, 'aria-label': `Bahan untuk ${berikut.nama}` }));
  }

  function tombolBangun(id) {
    const b = progres.rincian(id);
    const kurang = b.bahan - progres.bahan;
    const teks = progres.bangun ? 'Tukang masih bekerja' : kurang > 0 ? `Kurang ${kurang} bahan` : `Bangun, ${b.bahan} bahan`;
    return el('button', {
      type: 'button',
      kelas: 'utama',
      id: `bangun-${id}`,
      disabled: Boolean(progres.bangun) || kurang > 0,
      'aria-label': `${b.nama}: ${teks}`,
      klik: () => {
        if (!progres.mulaiBangun(id)) return;
        sinkron();
        gambar();
        kabari(`Tukang mulai membangun ${b.nama.toLowerCase()}. Lihat hasilnya besok!`);
      },
    }, teks);
  }

  /* ---------- Isi tiap tempat ---------- */

  const panel = {
    kegiatan: {
      judul: 'Kegiatan hari ini',
      tempat: 'tokoh',
      isi: () => {
        const k = progres.kebun;
        const s = progres.soal;
        return [
          el('p', { kelas: 'pengantar' }, 'Tiap kegiatan memberi 1 bahan bangunan. Kumpulkan, lalu bangun rumahmu sedikit demi sedikit.'),
          el('ul', {},
            soal.baik.length > 0 && barisKegiatan('Jawab pertanyaan kisah',
              !s ? 'Satu pertanyaan di Rumah Cerita.' : s.benar ? 'Jawabanmu benar.' : 'Belum tepat. Coba lagi besok.',
              s !== null,
              el('button', { type: 'button', kelas: 'utama', klik: () => datangi('cerita') }, 'Datangi')),
            barisKegiatan('Rawat kebun', k.sudah ? 'Kebunmu sudah dirawat.' : AKSI_KEBUN[k.aksi].ajakan, k.sudah,
              el('button', { type: 'button', kelas: 'utama', klik: () => datangi('kebun') }, 'Datangi')),
            barisBantu()),
          kemajuanRumah(),
          !progres.sapaanSudah && giliran(sapaan.baik) && el('button', { type: 'button', kelas: 'tombol-teks', klik: () => buka('gerbang') }, 'Buka sapaan hari ini'),
          el('button', { type: 'button', kelas: 'tombol-teks', klik: () => datangi('kampung') }, 'Kunjungi Kampung Tetangga'),
          kotakMasalah(soal.masalah),
        ];
      },
    },

    gerbang: {
      judul: 'Sapaan hari ini',
      isi: () => {
        const s = giliran(sapaan.baik);
        return [
          s && el('p', { kelas: 'tanya' }, s.tanya),
          s && el('p', { kelas: 'pengantar' }, s.teks),
          s && (progres.sapaanSudah
            ? el('p', { kelas: 'tukang' }, 'Alhamdulillah. Satu lentera sudah menyala untuk hari ini.')
            : jawabanBelum
              ? el('div', { kelas: 'tukang' }, el('p', {}, s.belum), el('button', { type: 'button', kelas: 'utama', id: 'sapaan-sudah', klik: jawabSudah }, 'Sekarang sudah'))
              : el('div', { kelas: 'dua' },
                el('button', { type: 'button', kelas: 'utama lebar', klik: jawabSudah }, 'Sudah'),
                el('button', { type: 'button', kelas: 'pilih', klik: () => { jawabanBelum = true; gambar('sapaan-sudah'); } }, 'Belum'))),
          el('p', { kelas: 'keterangan' }, 'Di sini tidak ada yang memeriksamu. Cukup jujur pada dirimu sendiri.'),
          kotakMasalah(sapaan.masalah),
        ];
      },
    },

    // Hanya muncul sekali, sebelum berjalan pertama kali.
    tokoh: {
      judul: 'Siapa yang berjalan?',
      hanya3D: true,
      isi: () => [
        ...pilihTokoh(),
        el('button', {
          type: 'button',
          kelas: 'utama lebar',
          klik: () => {
            progres.aturRupa({});
            buka('kegiatan');
            kabari('Ketuk tanah untuk berjalan. Ketuk bangunan untuk mendatanginya.');
          },
        }, 'Masuk ke desa'),
      ],
    },

    // Warga yang sedang meminta bantuan.
    warga: {
      judul: () => WARGA[tugas().pemberi],
      hanya3D: true,
      isi: () => {
        const t = tugas();
        const cerita = {
          kambing: `Kambingku lepas! Terakhir terlihat ${t.letak.petunjuk}. Bisa tolong carikan dan antar ke sini?`,
          makanan: `Aku memasak agak banyak hari ini. Bisa tolong antarkan ke rumah ${WARGA[t.tujuan]}?`,
          ember: 'Tanamanku haus, tapi embernya tertinggal di tepi kolam. Bisa tolong ambilkan?',
        }[t.jenis];
        return [
          el('p', { kelas: 'tanya' }, cerita),
          el('button', {
            type: 'button',
            kelas: 'utama lebar',
            klik: () => {
              progres.majuBantu(t.jenis === 'makanan' ? 2 : 1);
              sinkron();
              popup.close();
              kabari({
                kambing: `Cari kambingnya ${t.letak.petunjuk}, lalu dekati.`,
                makanan: `Antarkan makanannya ke rumah ${WARGA[t.tujuan]}.`,
                ember: 'Ambil embernya di tepi kolam.',
              }[t.jenis]);
            },
          }, 'Siap, aku bantu'),
          el('button', { type: 'button', kelas: 'tombol-teks', klik: () => popup.close() }, 'Nanti dulu'),
        ];
      },
    },

    kampung: {
      judul: 'Kampung Tetangga',
      isi: () => {
        if (tetangga.status === 'memuat') return [el('p', { kelas: 'pengantar' }, 'Sedang mengetuk pintu kampung…')];
        if (tetangga.status === 'istirahat') {
          return [
            el('p', { kelas: 'tanya' }, 'Kampung sedang istirahat (maintenance)'),
            el('p', { kelas: 'pengantar' }, 'Rumah para tetangga belum bisa dilihat sekarang. Desa, kebun, dan rumahmu sendiri tetap bisa dimainkan.'),
            el('button', { type: 'button', kelas: 'utama', klik: () => { tetangga.tandaiMemuat(); gambar(); muatKampung(); } }, 'Coba lagi'),
            el('p', { kelas: 'keterangan' }, tetangga.sebab),
          ];
        }
        return [
          el('p', { kelas: 'pengantar' }, 'Di sini berdiri rumah pengunjung lain. Berkunjunglah dan beri salam.'),
          bagianRumahKampung(),
          daftarTetangga(),
        ];
      },
    },

    // Rumah pengunjung lain yang sedang didatangi.
    tetangga: {
      judul: () => rumahDi(tetanggaDipilih)?.nama ?? 'Rumah tetangga',
      hanya3D: true,
      isi: () => {
        const r = rumahDi(tetanggaDipilih);
        if (!r) return [el('p', { kelas: 'pengantar' }, tetangga.status === 'buka' ? 'Rumah ini sudah tidak ada di sini.' : 'Kampung sedang istirahat. Coba berkunjung lagi nanti.')];
        return [
          el('p', { kelas: 'pengantar' }, `Tetanggamu sudah membangun sampai tahap ${(TAHAP_RUMAH[r.tahap]?.nama ?? 'rumah').toLowerCase()}. Beri salam?`),
          tombolSalam(r.petak),
        ];
      },
    },

    masjid: {
      judul: 'Masjid',
      isi: () => [
        konfigurasi.salat?.teks && el('section', { kelas: 'pengingat' },
          el('h3', {}, 'Pengingat salat'),
          el('p', {}, konfigurasi.salat.teks),
          el('ul', { kelas: 'waktu' }, konfigurasi.salat.waktu.map((w) => el('li', {}, w)))),
        doaSiap.length > 0 && el('section', {},
          el('h3', {}, 'Doa harian'),
          doaSiap.map((d) => el('details', { kelas: 'doa' },
            el('summary', {}, d.judul),
            el('p', { kelas: 'arab', lang: 'ar', dir: 'rtl' }, d.arab),
            el('p', { kelas: 'latin' }, d.latin),
            el('p', {}, d.arti),
            el('p', { kelas: 'keterangan' }, `Sumber: ${d.sumber}`)))),
        kotakMasalah(konfigurasi.masalah),
      ],
    },

    cerita: {
      judul: 'Rumah Cerita',
      isi: () => [
        soalHariIni(),
        kotakMasalah(soal.masalah),
        el('h3', {}, 'Tonton ceritanya'),
        video.baik.length
          ? el('ul', { kelas: 'video' }, video.baik.map((v) => el('li', {},
            el('a', { href: v.youtubeUrl, target: '_blank', rel: 'noopener noreferrer' },
              el('span', { kelas: 'putar', 'aria-hidden': 'true' }),
              el('span', { kelas: 'teks-video' },
                el('strong', {}, v.judul),
                el('small', {}, `${tanggalIndonesia(v.tanggal)} · buka di YouTube`))))))
          : !video.masalah.length && el('p', { kelas: 'belum' }, 'Belum ada cerita. Tunggu cerita berikutnya, ya.'),
        kotakMasalah(video.masalah),
        konfigurasi.linkChannel && el('a', {
          kelas: 'tombol-teks', href: konfigurasi.linkChannel, target: '_blank', rel: 'noopener noreferrer',
        }, `Lihat channel ${konfigurasi.namaChannel}`),
      ],
    },

    kebun: {
      judul: 'Kebun',
      isi: () => {
        const k = progres.kebun;
        const a = AKSI_KEBUN[k.aksi];
        const besok = { tanam: 'Besok kamu bisa menanam lagi.', siram: 'Besok waktunya menyiram.', panen: 'Besok siap dipanen.' }[k.aksi];
        return [
          el('p', { kelas: 'pengantar' }, 'Tanam hari ini, siram besok, panen lusa. Kalau terlewat sehari, tanamanmu tetap menunggu.'),
          k.sudah
            ? el('p', { kelas: 'tukang', id: 'kebun-beres', tabindex: '-1' }, `Kebunmu sudah dirawat hari ini. ${besok}`)
            : el('section', {},
              el('p', { kelas: 'tanya' }, a.ajakan),
              el('button', {
                type: 'button',
                kelas: 'utama lebar',
                klik: () => {
                  progres.rawatKebun();
                  sinkron();
                  gambar('kebun-beres');
                  kabari(`${a.kabar} Kamu mendapat 1 bahan.`);
                },
              }, a.tombol)),
          el('p', { kelas: 'keterangan' }, k.panen ? `Sudah ${k.panen} kali panen. Makin sering panen, makin penuh kebunmu.` : 'Makin sering panen, makin penuh kebunmu.'),
        ];
      },
    },

    desaku: {
      judul: 'Rumahku',
      isi: () => [
        baruJadi && el('p', { kelas: 'tukang' }, el('strong', {}, `${baruJadi} sudah jadi!`), ' Terima kasih sudah sabar menunggu.'),
        el('p', { kelas: 'pengantar' }, 'Rumahmu sekarang: ', el('strong', {}, TAHAP_RUMAH[progres.rumah].nama), `. Kamu punya ${progres.bahan} bahan.`),
        kemajuanRumah(),
        progres.rincian('rumah') && !progres.bangun && tombolBangun('rumah'),
        el('ol', { kelas: 'perjalanan' }, TAHAP_RUMAH.map(({ bahan, nama }, i) => el('li', { kelas: progres.rumah >= i ? 'tercapai' : '' },
          el('strong', {}, nama),
          el('small', {}, progres.rumah >= i ? 'Sudah jadi' : progres.bangun === 'rumah' && i === progres.rumah + 1 ? 'Jadi besok' : `${bahan} bahan`)))),
        el('section', {},
          el('h3', {}, 'Pelengkap rumah'),
          el('ul', {}, TAMBAHAN.map((t) => barisKegiatan(t.nama,
            progres.rumah < t.syarat ? `Setelah ${TAHAP_RUMAH[t.syarat].nama.toLowerCase()} jadi.` : `${t.bahan} bahan`,
            progres.tambahan.includes(t.id),
            progres.rumah >= t.syarat && tombolBangun(t.id))))),
        !modeDaftar && progres.rumah >= 1 && pilihWarna('Warna atap', 'atap', WARNA_ATAP),
        ...(modeDaftar ? [] : pilihTokoh()),
        !progres.bisaSimpan && el('p', { kelas: 'masalah' }, 'Browser ini tidak mengizinkan penyimpanan. Progres akan hilang saat halaman ditutup.'),
        el('p', { kelas: 'keterangan' }, 'Bahan bangunan hanya bagian dari permainan, bukan hitungan pahala. Progres tersimpan di perangkat ini saja, tanpa nama dan tanpa dikirim ke mana pun.'),
        mintaReset
          ? el('div', { kelas: 'yakin' },
            el('p', {}, 'Rumah, bahan, kebun, dan lenteramu akan hilang. Lanjutkan?'),
            el('button', {
              type: 'button',
              kelas: 'bahaya',
              klik: () => {
                progres.reset();
                mintaReset = false;
                baruJadi = null;
                jawabanBelum = false;
                dunia?.aturCahaya(0);
                dunia?.aturRupa(RUPA_AWAL);
                sinkron();
                gambar('minta-reset');
                kabari('Desa kembali seperti semula. Bismillah, mulai lagi.');
              },
            }, 'Ya, mulai dari awal'),
            el('button', { type: 'button', kelas: 'batal', id: 'batal-reset', klik: () => { mintaReset = false; gambar('minta-reset'); } }, 'Tidak jadi'))
          : el('button', { type: 'button', kelas: 'tombol-teks', id: 'minta-reset', klik: () => { mintaReset = true; gambar('batal-reset'); } }, 'Mulai dari awal'),
      ],
    },
  };

  function jawabSudah() {
    if (!progres.jawabSapaan()) return;
    jawabanBelum = false;
    if (modeDaftar) {
      dunia?.aturCahaya(progres.cahaya);
      gambar();
    } else {
      setelahTutup = () => dunia.rayakan(progres.cahaya);
      popup.close();
    }
    kabari('Alhamdulillah. Satu lentera menyala di desa.');
  }

  /* ---------- Bertemu warga dan mengantar barang ---------- */

  // Dipanggil dunia 3D saat tokoh sampai di depan suatu tempat.
  function sampai(id) {
    if (id.startsWith('tetangga')) {
      const petak = Number(id.slice(8));
      const r = rumahDi(petak);
      if (!r) {
        kabari(tetangga.status === 'buka' ? 'Kavling ini masih kosong.' : 'Kampung sedang istirahat.');
        return;
      }
      tetanggaDipilih = petak;
      buka(r.milikku ? 'kampung' : 'tetangga', false, id);
      return;
    }
    if (!id.startsWith('warga')) {
      buka(id);
      return;
    }
    const i = Number(id.slice(5));
    const t = tugas();
    if (i === t.pemberi && t.langkah === 0) buka('warga', false, id);
    else if (i === t.pemberi && t.langkah === 1) kabari(`${WARGA[i]}: “${t.jenis === 'kambing' ? `Kambingku terakhir terlihat ${t.letak.petunjuk}.` : 'Embernya ada di tepi kolam.'}”`);
    else kabari(`${WARGA[i]}: “${SALAM[(i + nomorHari()) % SALAM.length]}”`);
  }

  // Dipanggil dunia 3D saat tokoh menyentuh barang (2) atau tiba di tujuan (3).
  function majuTugas(langkah) {
    if (!progres.majuBantu(langkah)) return;
    const t = tugas();
    sinkron();
    if (langkah === 2) kabari(t.jenis === 'kambing' ? `Ketemu! Ajak kambingnya pulang ke rumah ${WARGA[t.tujuan]}.` : `Embernya sudah kamu bawa. Antar ke rumah ${WARGA[t.tujuan]}.`);
    else kabari(`${WARGA[t.tujuan]}: “Terima kasih banyak!” Kamu mendapat 1 bahan.`);
  }

  /* ---------- Menggambar popup dan versi daftar ---------- */

  const judulPanel = (p) => (typeof p.judul === 'function' ? p.judul() : p.judul);

  function gambar(idFokus) {
    if (modeDaftar) {
      const gulir = daftar.scrollTop;
      daftar.replaceChildren(...Object.entries(panel).filter(([, p]) => !p.hanya3D).map(([id, p]) => el('section', { kelas: 'kartu', 'aria-labelledby': `judul-${id}` },
        el('h2', { id: `judul-${id}` }, judulPanel(p)), p.isi())));
      daftar.scrollTop = gulir;
    } else if (panelAktif) {
      const gulir = isiPopup.scrollTop;
      document.getElementById('judul-popup').textContent = judulPanel(panel[panelAktif]);
      isiPopup.replaceChildren(...panel[panelAktif].isi().filter(Boolean));
      isiPopup.scrollTop = gulir;
    }
    if (idFokus) document.getElementById(idFokus)?.focus({ preventScroll: true });
  }

  function buka(id, langsung = false, tempat = panel[id].tempat ?? id) {
    if (modeDaftar) {
      document.getElementById(`judul-${id}`)?.scrollIntoView();
      return;
    }
    mintaReset = false;
    mintaPindah = false;
    panelAktif = id;
    gambar();
    isiPopup.scrollTop = 0;
    document.body.classList.add('popup-terbuka');
    if (!popup.open) popup.showModal();
    dunia.hentikanTur();
    dunia.dekati(tempat, langsung);
  }

  function aturMode(keDaftar) {
    modeDaftar = keDaftar;
    if (popup.open) popup.close();
    document.body.classList.toggle('mode-daftar', keDaftar);
    daftar.hidden = !keDaftar;
    tombolMode.textContent = keDaftar ? 'Desa 3D' : 'Daftar';
    if (keDaftar) {
      dunia?.berhenti();
      gambar();
    } else {
      daftar.replaceChildren();
      dunia.mulai();
    }
  }

  popup.addEventListener('close', () => {
    if (panelAktif === 'desaku') baruJadi = null;
    panelAktif = null;
    document.body.classList.remove('popup-terbuka');
    const lanjut = setelahTutup;
    setelahTutup = null;
    if (modeDaftar) return;
    dunia.pulang();
    lanjut?.();
  });
  // Ketuk di luar kotak untuk menutup.
  popup.addEventListener('click', (e) => { if (e.target === popup) popup.close(); });
  document.getElementById('tutup').addEventListener('click', () => popup.close());
  document.getElementById('tombol-kegiatan').addEventListener('click', () => buka('kegiatan'));
  document.getElementById('tombol-desaku').addEventListener('click', () => buka('desaku'));

  if (dunia) {
    tombolMode.addEventListener('click', () => aturMode(!modeDaftar));
    document.getElementById('tombol-dekat').addEventListener('click', () => { dunia.hentikanTur(); dunia.zoom(0.75); });
    document.getElementById('tombol-jauh').addEventListener('click', () => { dunia.hentikanTur(); dunia.zoom(1.33); });
    document.getElementById('tombol-awal').addEventListener('click', () => { dunia.hentikanTur(); dunia.gantiPandang(); });
  } else {
    tombolMode.hidden = true;
    document.getElementById('info-daftar').hidden = false;
  }

  // Dipanggil saat desa dibuka, dan saat halaman yang dibiarkan terbuka bertemu hari baru.
  function mulaiHari(langsung) {
    baruJadi = progres.terimaBangunan();
    jawabanBelum = false;
    sinkron();
    if (modeDaftar) {
      gambar();
      return;
    }
    if (!progres.sudahPilihRupa) {
      buka('tokoh', langsung);
      return;
    }
    const perluSapa = !progres.sapaanSudah && sapaan.baik.length > 0;
    if (baruJadi) {
      if (perluSapa) setelahTutup = () => buka('gerbang');
      buka('desaku', langsung);
    } else if (perluSapa) buka('gerbang', langsung);
    else if (!popup.open) dunia.pulang(1600);
  }

  // Rumah tetangga disegarkan tiap menit, hanya saat kampungnya sedang dilihat.
  setInterval(() => {
    if (document.hidden || sibuk || mintaPindah) return;
    if (panelAktif === 'kampung' || (!modeDaftar && dunia?.diKampung())) muatKampung(tetangga.data?.kampung);
  }, 60000);

  let hariTerakhir = tanggalLokal();
  document.addEventListener('visibilitychange', () => {
    if (document.hidden || tanggalLokal() === hariTerakhir) return;
    hariTerakhir = tanggalLokal();
    mulaiHari(false);
  });

  aturMode(modeDaftar);
  mulaiHari(true);
  muatKampung();

  return { sampai, majuTugas };
}
