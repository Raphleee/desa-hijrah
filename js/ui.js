// ui.js: memuat dan memeriksa data JSON, lalu menampilkan popup, menu, dan versi daftar.

import { buatPertemuan } from './bertemu.js';
import { nomorHari, tanggalLokal } from './progres.js';
import { GERAK, bacaTata, tulisTata } from './usaha.js';
import { PANEL_ARENA, buatUiArena } from './ui-arena.js';
import { KOTAK_ADMIN, buatUiAdmin, tulisHadiah } from './ui-admin.js';
import { KOTAK_OBROLAN, buatUiObrolan } from './ui-obrolan.js';
import { KOTAK_LAPAK, PANEL_USAHA, buatUiUsaha } from './ui-usaha.js';
import { HALTE_DESA } from './rute.js';
import {
  AKSESORI, CERITA_MULAI, CORAK, HIAS, JENIS_BARANG, JENIS_TOKOH, JUMLAH_PETAK, KENDARAAN, KOIN_KEGIATAN, KOIN_SAPA, PASAR, POSTUR, PUSAT_KOTA, RUPA_AWAL, SALAM_TETANGGA, SAPAAN_BERTEMU, TAHAP_RUMAH, TAHAP_WARGA,
  TAMBAHAN, TINGKAT_DESA, WARGA, WARNA_ATAP, WARNA_BAJU, WARNA_BAWAHAN, WARNA_KULIT, WARNA_TUTUP, kemajuanProyek, letakBunga, namaBlok, nomorRumah, tingkatDesa, tugasUntuk,
} from './pilihan.js';

const PENANDA_ISI = '[ISI'; // awal teks yang belum diisi

/* ---------- Memuat dan memeriksa data ---------- */

const terisi = (nilai) => typeof nilai === 'string' && nilai.trim() !== '';

export function linkSaweriaSah(alamat) {
  try {
    const u = new URL(alamat);
    return u.protocol === 'https:' && ['saweria.co', 'www.saweria.co'].includes(u.hostname) && u.pathname.length > 1;
  } catch {
    return false;
  }
}

export function linkYoutubeSah(alamat) {
  try {
    const u = new URL(alamat);
    return u.protocol === 'https:'
      && ['youtube.com', 'www.youtube.com', 'm.youtube.com', 'youtu.be'].includes(u.hostname);
  } catch {
    return false;
  }
}

// Alamat server perumahan. Kosong berarti sama dengan alamat web ini.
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

// Jam kumpul mingguan, selalu dalam WIB supaya sama untuk semua orang. null berarti tidak dipakai.
const HARI = ['Ahad', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const menitDari = (jam) => (/^([01]\d|2[0-3])[:.][0-5]\d$/.test(jam) ? Number(jam.slice(0, 2)) * 60 + Number(jam.slice(3)) : null);
function jamKumpulSah(k) {
  const hari = HARI.findIndex((h) => h.toLowerCase() === String(k?.hari).toLowerCase());
  const mulai = menitDari(k?.mulai);
  const selesai = menitDari(k?.selesai);
  if (hari < 0 || mulai === null || selesai === null || selesai <= mulai) return null;
  return { hari, mulai, selesai, teks: terisi(k.teks) ? k.teks : '' };
}

export async function muatData() {
  const periksaSoal = (berkas) => (isi) => periksaBaris(isi, berkas, ['id', 'tanya', 'penjelasan', 'sumber'], (b) => {
    if (!Array.isArray(b.pilihan) || b.pilihan.length < 2 || !b.pilihan.every(terisi)) return 'pilihan harus berisi minimal dua jawaban';
    if (!Number.isInteger(b.jawaban) || b.jawaban < 1 || b.jawaban > b.pilihan.length) return 'jawaban harus nomor urut pilihan yang benar, mulai dari 1';
    return null;
  });
  const [konfigurasi, video, soal, soalSulit, sapaan, cerita, kabar] = await Promise.all([
    ambil('data/konfigurasi.json', (isi) => {
      const f = 'data/konfigurasi.json';
      const doa = periksaBaris(isi?.doaHarian, `${f} (doaHarian)`, ['id', 'judul', 'arab', 'latin', 'arti', 'sumber']);
      const salat = isi?.pengingatSalat;
      const masalah = [...doa.masalah];
      if (!terisi(salat?.teks)) masalah.push(`${f}: pengingatSalat.teks kosong.`);
      if (terisi(isi?.alamatServer) && !alamatServerSah(isi.alamatServer)) masalah.push(`${f}: alamatServer harus diawali https://.`);
      if (terisi(isi?.linkSaweria) && !linkSaweriaSah(isi.linkSaweria)) masalah.push(`${f}: linkSaweria harus seperti https://saweria.co/namakamu.`);
      const jamKumpul = isi?.jamKumpul ? jamKumpulSah(isi.jamKumpul) : null;
      if (isi?.jamKumpul && !jamKumpul) masalah.push(`${f}: jamKumpul perlu hari (misalnya "Ahad"), mulai, dan selesai (misalnya "16:00").`);
      return {
        jamKumpul,
        alamatServer: terisi(isi?.alamatServer) ? alamatServerSah(isi.alamatServer) ?? '' : '',
        doa: doa.baik,
        salat: { teks: terisi(salat?.teks) ? salat.teks : '', waktu: Array.isArray(salat?.waktu) ? salat.waktu.filter(terisi) : [] },
        namaChannel: terisi(isi?.namaChannel) ? isi.namaChannel : 'YouTube',
        tagline: terisi(isi?.tagline) ? isi.tagline : null,
        sloganChannel: terisi(isi?.sloganChannel) ? isi.sloganChannel : '',
        linkChannel: linkYoutubeSah(isi?.linkChannel) ? isi.linkChannel : null,
        linkSaweria: linkSaweriaSah(isi?.linkSaweria) ? isi.linkSaweria : null,
        masalah,
      };
    }),
    ambil('data/video.json', (isi) => periksaBaris(isi, 'data/video.json', ['id', 'judul', 'youtubeUrl', 'tanggal'], (b) => {
      if (!linkYoutubeSah(b.youtubeUrl)) return 'link harus dari youtube.com atau youtu.be';
      if (!tanggalSah(b.tanggal)) return 'tanggal harus berbentuk YYYY-MM-DD';
      return null;
    })),
    ambil('data/soal.json', periksaSoal('data/soal.json')),
    ambil('data/soal-sulit.json', periksaSoal('data/soal-sulit.json')),
    ambil('data/sapaan.json', (isi) => periksaBaris(isi, 'data/sapaan.json', ['id', 'tanya', 'teks', 'belum'])),
    ambil('data/cerita.json', (isi) => periksaBaris(isi, 'data/cerita.json', ['id', 'judul'], (b) => {
      if (!Array.isArray(b.video) || !b.video.length || !b.video.every(terisi)) return 'video harus berisi minimal satu id video';
      if (b.mulai !== undefined && !tanggalSah(b.mulai)) return 'mulai harus berbentuk YYYY-MM-DD';
      return null;
    })),
    ambil('data/kabar.json', (isi) => periksaBaris(isi, 'data/kabar.json', ['id', 'judul', 'teks', 'tanggal'], (b) => {
      if (!tanggalSah(b.tanggal)) return 'tanggal harus berbentuk YYYY-MM-DD';
      if (b.sampai !== undefined && !tanggalSah(b.sampai)) return 'sampai harus berbentuk YYYY-MM-DD';
      return null;
    })),
  ]);
  // Urutan asli dipakai untuk episode. Di rak "Baru", yang tertulis belakangan dianggap lebih baru.
  video.urut = [...video.baik];
  video.baik.reverse().sort((a, b) => b.tanggal.localeCompare(a.tanggal));
  // Id video yang salah ketik dicatat, supaya mudah dicari.
  if (!video.gagal) {
    const ada = new Set(video.baik.map((v) => v.id));
    for (const c of cerita.baik) for (const id of c.video) if (!ada.has(id)) cerita.masalah.push(`data/cerita.json, "${c.id}": video "${id}" tidak ada di data/video.json.`);
    for (const s of soal.baik) if (terisi(s.video) && !ada.has(s.video)) soal.masalah.push(`data/soal.json, "${s.id}": video "${s.video}" tidak ada di data/video.json.`);
  }
  return { konfigurasi, video, soal, soalSulit, sapaan, cerita, kabar };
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
const SALAM_TAMU = [
  'Selamat datang di desa kami!',
  'Mau tinggal di sini? Daftar saja di Balai Warga.',
];
const HADIAH = `Kamu mendapat 1 bahan dan ${KOIN_KEGIATAN} koin.`;
const PANJANG_NAMA = 18; // sama dengan server/saringan.mjs
const RAK = [['baru', 'Baru'], ['belum', 'Belum ditonton'], ['series', 'Series'], ['lepas', 'Cerita lepas']];
const KOTAK_KETIK = ['nama-rumah', 'kode-pulih', 'isi-saran', ...KOTAK_LAPAK, ...KOTAK_ADMIN, ...KOTAK_OBROLAN];
const KUNCI_SEPEDA = 'desa-hijrah-sepeda-v1'; // "0" berjalan kaki, "1" atau nama kendaraan berarti dipakai
const RAK_GAYA = ['kendaraan', 'aksesori']; // jenis barang untuk tokoh, bukan untuk rumah
const TAB_TOKOH = [['badan', 'Badan'], ['pakaian', 'Pakaian'], ['aksesori', 'Aksesori']];
const sedangMengetik = () => KOTAK_KETIK.includes(document.activeElement?.id);

export function buatUI({ data, progres, dunia, tetangga }) {
  const { konfigurasi, video, soal, soalSulit, sapaan, cerita, kabar: kabarDesa } = data;

  const popup = document.getElementById('popup');
  const isiPopup = document.getElementById('isi-popup');
  const daftar = document.getElementById('daftar');
  const toast = document.getElementById('toast');
  const tombolMode = document.getElementById('tombol-mode');
  let panelAktif = null;
  let modeDaftar = !dunia;
  let kartu = null; // bagian yang terbuka di versi teks. null berarti menu utamanya
  let setelahTutup = null; // yang dilakukan setelah popup tertutup, selain kembali ke tokoh
  let baruJadi = null; // nama bangunan yang selesai semalam
  let jawabanBelum = false;
  let mintaReset = false;
  let mintaPindah = false;
  let gantiNama = false; // sedang mengganti nama rumah
  let namaKetik = ''; // nama rumah yang sedang diketik
  let salahNama = ''; // alasan nama ditolak
  let kodeTampil = false; // kode pemulihan sedang diperlihatkan
  let isiKode = false; // sedang mengisi kode pemulihan
  let kodeKetik = '';
  let salahKode = '';
  let saranKetik = '';
  let ruang = null; // bagian dalam rumah yang sedang dimasuki
  let rumahDalam = ''; // nama rumah itu
  let ruangku = false;
  let menata = false;
  let perabotDipilih = null;
  const bisaDukung = Boolean(konfigurasi.linkChannel || konfigurasi.linkSaweria);
  let sudahMasuk = progres.sudahPilihRupa; // pilihan tokoh pertama kali sudah lewat
  let mauNaik = true; // kendaraan yang dimiliki langsung dipakai
  let pilihanNaik = null; // kendaraan yang terakhir dipakai
  let tabTokoh = 'badan';
  let pratinjau = null; // jumlah warga yang sedang dicoba admin, hanya tampil di layarnya
  let pendudukTerakhir = 0; // diingat supaya kotanya tidak hilang saat server istirahat
  function penduduk() {
    pendudukTerakhir = tetangga.data?.penduduk ?? pendudukTerakhir;
    return pendudukTerakhir;
  }
  try {
    const [awal, id] = (localStorage.getItem(KUNCI_SEPEDA) ?? '1').split(':');
    mauNaik = awal !== '0';
    pilihanNaik = id ?? null;
  } catch { /* penyimpanan diblokir */ }
  let rak = 'baru'; // rak video yang sedang dipilih
  let tetanggaDipilih = 0; // nomor kavling yang sedang dikunjungi
  let orangDipilih = null; // { id, nama } warga yang sedang ditemui
  let hadiahBaru = []; // hadiah admin yang baru sampai
  let sibuk = false; // menunggu jawaban server
  let jedaToast;

  if (konfigurasi.namaChannel) document.getElementById('nama-channel').textContent = konfigurasi.namaChannel;
  if (konfigurasi.tagline) document.getElementById('tagline').textContent = konfigurasi.tagline;

  // Doa yang isinya belum lengkap tidak ditampilkan ke pengunjung.
  const doaSiap = (konfigurasi.doa ?? []).filter((d) => ![d.arab, d.latin, d.arti, d.sumber].some((x) => x.trim().startsWith(PENANDA_ISI)));
  const giliran = (isi) => (isi.length ? isi[nomorHari() % isi.length] : null);
  // Cerita minggu ini berganti tiap Senin. "mulai" di cerita.json mendahulukan satu cerita untuk minggu itu.
  const mingguKe = (hari) => Math.floor((hari + 3) / 7);
  const hariDari = (tanggal) => Date.parse(`${tanggal}T00:00:00Z`) / 86400000;
  function ceritaMingguIni() {
    const siap = cerita.baik.filter((c) => soal.baik.some((s) => c.video.includes(s.video)));
    if (!siap.length) return null;
    const minggu = mingguKe(nomorHari());
    const urut = minggu - mingguKe(hariDari(CERITA_MULAI));
    return siap.findLast((c) => c.mulai && mingguKe(hariDari(c.mulai)) === minggu)
      ?? siap[((urut % siap.length) + siap.length) % siap.length];
  }
  function soalUntukHariIni() {
    const c = ceritaMingguIni();
    if (!c) return giliran(soal.baik);
    const isi = soal.baik.filter((s) => c.video.includes(s.video));
    return isi[((nomorHari() + 3) % 7) % isi.length];
  }

  const tugas = () => ({ ...tugasUntuk(nomorHari()), langkah: progres.langkahBantu });

  function kabari(teks) {
    toast.textContent = teks;
    toast.classList.add('tampil');
    clearTimeout(jedaToast);
    jedaToast = setTimeout(() => toast.classList.remove('tampil'), 5200);
  }

  // Tamu boleh berkeliling dan menonton. Kegiatan, bahan, dan rumah hanya untuk warga terdaftar.
  const warga = () => tetangga.warga;
  const alamatRumah = (kampung, petak) => `Blok ${namaBlok(kampung)} No. ${petak + 1}`;

  const garasi = () => (warga() ? KENDARAAN.filter((id) => progres.punya.includes(id)) : []);
  // Kendaraan yang akan dipakai kalau tombolnya ditekan, dan yang sedang dipakai sekarang.
  const kendaraanku = () => (garasi().includes(pilihanNaik) ? pilihanNaik : garasi()[0] ?? null);
  const sedangNaik = () => (mauNaik ? kendaraanku() : null);
  const sebutan = (id) => PASAR.find((b) => b.id === id).nama.toLowerCase();
  const tulisNaik = () => `${sedangNaik() ? 'Turun dari' : 'Naik'} ${sebutan(kendaraanku())}`;
  // id: kendaraan yang dipakai, atau null untuk berjalan kaki.
  function naiki(id) {
    mauNaik = id !== null;
    pilihanNaik = id ?? kendaraanku();
    try {
      localStorage.setItem(KUNCI_SEPEDA, `${mauNaik ? 1 : 0}${pilihanNaik ? `:${pilihanNaik}` : ''}`);
    } catch { /* berlaku sampai halaman ditutup */ }
    dunia?.aturKendaraan(sedangNaik());
    tulisSepeda();
  }
  const tombolSepeda = document.getElementById('tombol-sepeda');
  function tulisSepeda() {
    const id = kendaraanku();
    tombolSepeda.hidden = !id;
    if (!id) return;
    tombolSepeda.classList.toggle('kuda', id.startsWith('kuda'));
    tombolSepeda.setAttribute('aria-pressed', String(sedangNaik() !== null));
    tombolSepeda.setAttribute('aria-label', tulisNaik());
  }
  function gantiSepeda(idFokus) {
    naiki(sedangNaik() ? null : kendaraanku());
    kabari(`Kamu ${sedangNaik() ? 'naik' : 'turun dari'} ${sebutan(kendaraanku())}.`);
    if (idFokus) gambar(idFokus);
  }

  // Menyamakan desa 3D dan bilah bawah dengan status warga.
  function sinkronWarga() {
    usaha.tulisStatus();
    tulisSepeda();
    dunia?.aturKendaraan(sedangNaik());
    dunia?.aturBunga(warga() ? letakBunga(nomorHari()).map((b, nomor) => ({ ...b, nomor })).filter((b) => !progres.bunga.includes(b.nomor)) : []);
    dunia?.aturProyek(tetangga.proyek);
    dunia?.aturTugas(warga() ? tugas() : null);
    dunia?.aturKampung(pratinjau ? rumahContoh(pratinjau) : semuaRumah(), {
      jumlah: Math.max(tetangga.jumlahBlok, pratinjau ? Math.ceil(pratinjau / JUMLAH_PETAK) : 1),
      sungguhan: tetangga.jumlahBlok,
      penduduk: pratinjau ?? penduduk(),
    });
    document.getElementById('jumlah').textContent = warga() ? `${progres.bahan} bahan · ${usaha.koin()} koin` : 'Lihat rumah';
    document.getElementById('tombol-kegiatan').replaceChildren(
      ...(warga() ? ['Kegiatan ', el('span', { id: 'hitung-kegiatan' }, `${progres.kegiatanSelesai}/3`)] : ['Daftar jadi warga']),
    );
  }

  // Menyamakan semuanya dengan progres.
  function sinkron() {
    sinkronDunia();
    usaha.sinkron();
  }

  function sinkronDunia() {
    dunia?.aturRumah({ tahap: progres.rumah, tambahan: progres.tambahan, bangun: progres.bangun, ragam: progres.ragam });
    dunia?.aturKebun(progres.kebun);
    sinkronWarga();
    kabarkanRumah();
  }

  // Profesi, gudang, lapak, dan lomba ada di ui-usaha.js.
  const usaha = buatUiUsaha({
    el, progres, tetangga, dunia, soal, soalSulit,
    ui: {
      warga: () => warga(),
      modeDaftar: () => modeDaftar,
      kabari,
      sinkron,
      sinkronDunia,
      denganServer: (...isi) => denganServer(...isi),
      datangi: (id) => datangi(id),
      buka: (id) => buka(id),
      gambar: (id) => gambar(id),
      ajakanDaftar: (teks) => ajakanDaftar(teks),
      idMisi: () => progres.soal?.id ?? soalUntukHariIni()?.id,
      segarkan() {
        sinkronWarga();
        if (!sedangMengetik() && (modeDaftar || PANEL_USAHA.includes(panelAktif) || PANEL_ARENA.includes(panelAktif))) gambar();
      },
      tutup: () => popup.close(),
      mulaiKerja(id) {
        setelahTutup = () => usaha.mulaiKerja(id);
        popup.close();
      },
      namaTahap: (n) => TAHAP_RUMAH[n].nama,

      isiRuang: () => (ruang && ruangku ? ruang.daftar : null),
      pasangPerabot(id, nama) {
        popup.close();
        if (!menata) aturMenata(true);
        kabari(ruang.pasang(id) ? `${nama} terpasang. Ketuk lantai untuk memindahkannya.` : 'Tidak ada tempat kosong yang cukup. Pindahkan atau simpan perabot lain dulu.');
      },
      naikPerahu() {
        setelahTutup = () => { dunia.naikPerahu(); };
        popup.close();
      },
    },
  });

  const arena = buatUiArena({
    el, progres, dunia, usaha,
    ui: {
      warga: () => warga(),
      modeDaftar: () => modeDaftar,
      kabari,
      sinkron,
      datangi: (id) => datangi(id),
      buka: (id) => buka(id),
      ajakanDaftar: (teks) => ajakanDaftar(teks),
      setelahTutup(lanjut) {
        setelahTutup = lanjut;
        popup.close();
      },
    },
  });

  const admin = buatUiAdmin({
    el, tetangga,
    ui: {
      modeDaftar: () => modeDaftar,
      kabari,
      denganServer: (...isi) => denganServer(...isi),
      buka: (id) => buka(id),
      gambar: (id) => { if (modeDaftar || panelAktif === 'admin') gambar(id); },
      segarkan: () => { setTimeout(() => muatKampung(blokTerlihat())); }, // nama, rumah, dan pengumuman mungkin berubah
    },
  });

  const obrolan = buatUiObrolan({
    el, tetangga,
    ui: { kabari, buka: (id) => buka(id), ajakanDaftar: (teks) => ajakanDaftar(teks) },
  });

  // Hadiah yang sampai: bahannya masuk ke HP ini, koin dan barangnya sudah ada di gudang server.
  async function terimaHadiah() {
    const daftar = tetangga.aku?.hadiah ?? [];
    if (!daftar.length) return;
    const baru = progres.terimaHadiah(daftar);
    if (baru.length) {
      hadiahBaru = baru;
      sinkronDunia();
      usaha.ambilUlang();
      if (modeDaftar || popup.open || ruang || usaha.sedangBekerja || arena.sedangMain) kabari(baru.map((h) => `${h.koin < 0 || h.jumlah < 0 ? 'Admin desa menarik' : 'Hadiah dari admin desa:'} ${tulisHadiah(h)}.${h.pesan ? ` “${h.pesan}”` : ''}`).join(' '));
      else buka('hadiah');
    }
    await tetangga.terimaHadiah(Math.max(...daftar.map((h) => h.id))).catch(() => {}); // kalau gagal, dikabarkan lagi nanti
  }

  /* ---------- Di dalam rumah ---------- */

  const bilahRuang = document.getElementById('bilah-ruang');

  function gambarBilahRuang() {
    bilahRuang.hidden = !ruang;
    if (!ruang) return;
    const tombol = (id, teks, klik, kelas = 'pilih') => el('button', { type: 'button', kelas, id, klik }, teks);
    const kosong = ruang.kosong;
    bilahRuang.replaceChildren(
      el('p', {}, el('strong', {}, rumahDalam), el('span', {}, !menata
        ? (kosong ? (ruangku ? 'Masih kosong. Ayo isi rumahmu.' : 'Rumah ini belum berisi perabot.') : 'Ketuk lantai untuk berjalan.')
        : perabotDipilih ? 'Ketuk lantai untuk memindahkannya.' : 'Ketuk perabot untuk memilihnya.')),
      el('div', {},
        ...(menata ? [
          perabotDipilih && tombol('putar-perabot', 'Putar', () => { if (!ruang.putar()) kabari('Tidak ada ruang untuk memutarnya.'); }),
          perabotDipilih && tombol('ambil-perabot', 'Simpan', () => ruang.ambil()),
          !perabotDipilih && tombol('buka-perabot', 'Perabot', () => buka('perabot')),
          tombol('selesai-menata', 'Selesai', () => aturMenata(false), 'utama'),
        ] : [
          tombol('keluar-rumah', 'Keluar', keluarRumah),
          ruangku && usaha.siap && tombol('mulai-menata', 'Tata rumah', () => { aturMenata(true); if (kosong) buka('perabot'); }, 'utama'),
        ]).filter(Boolean)));
  }

  function aturMenata(nilai) {
    menata = nilai;
    perabotDipilih = null;
    ruang.aturMenata(nilai);
    gambarBilahRuang();
  }

  function masukRumah({ nama, tahap, tata, milikku }) {
    rumahDalam = nama;
    ruangku = milikku;
    menata = false;
    perabotDipilih = null;
    ruang = dunia.masukRuang({
      tahap,
      tata: bacaTata(tata),
      rupa: progres.rupa,
      saatPilih: (id) => { perabotDipilih = id; if (ruang) gambarBilahRuang(); },
      saatUbah: (daftar) => usaha.simpanTata(tulisTata(daftar)),
    });
    gambarBilahRuang();
    document.getElementById('keluar-rumah').focus({ preventScroll: true });
  }

  function keluarRumah() {
    ruang = null;
    gambarBilahRuang();
    dunia.keluarRuang();
    document.getElementById('tombol-kegiatan').focus({ preventScroll: true });
  }

  function masukRumahku() {
    setelahTutup = () => masukRumah({ nama: warga().nama, tahap: progres.rumah, tata: usaha.tata, milikku: true });
    popup.close();
  }

  function bertamu(r) {
    denganServer(() => tetangga.ruang(r.kampung, r.petak), (isi) => {
      setelahTutup = () => masukRumah({ ...isi, milikku: false });
      popup.close();
      return `Assalamu’alaikum. Kamu bertamu ke ${isi.nama}.`;
    });
  }

  /* ---------- Kotak Saran ---------- */

  function kotakSaran() {
    if (tetangga.status !== 'buka') return null;
    const kotak = el('textarea', { id: 'isi-saran', rows: 3, maxlength: 500, required: true, minlength: 5, 'aria-describedby': 'ket-saran' });
    kotak.value = saranKetik;
    kotak.addEventListener('input', () => { saranKetik = kotak.value; });
    const formulir = el('form', { kelas: 'formulir-nama' },
      el('h3', {}, 'Kotak Saran'),
      el('label', { for: 'isi-saran' }, 'Apa yang perlu diperbaiki atau ditambah?'), kotak,
      el('p', { kelas: 'keterangan', id: 'ket-saran' }, 'Hanya dibaca pengelola desa. Nama rumahmu tidak ikut tercatat, jadi jangan tulis data pribadi.'),
      el('button', { type: 'submit', kelas: 'pilih', id: 'kirim-saran' }, 'Kirim saran'));
    formulir.addEventListener('submit', (e) => {
      e.preventDefault();
      denganServer(() => tetangga.saran(saranKetik), () => { saranKetik = ''; return 'Terima kasih! Saranmu sudah masuk ke Kotak Saran.'; });
    });
    return formulir;
  }

  /* ---------- Perumahan Warga ---------- */

  const bentukRumahku = () => ({ tahap: progres.rumah, tambahan: progres.tambahan, atap: progres.rupa.atap, ragam: progres.ragam });

  async function kabarkanRumah() {
    tetangga.titipkan(progres.titipan);
    if (await tetangga.kabarkan(bentukRumahku())) await muatKampung(tetangga.data?.kampung);
  }

  // Blok yang sedang dibuka di panel Perumahan Warga.
  const blokTerlihat = () => tetangga.data?.kampung ?? warga()?.kampung ?? null;


  // Semua rumah yang diketahui, dari blok mana pun. "no" adalah nomor rumah di seluruh desa.
  const rumahkuSendiri = () => ({ ...warga(), no: nomorRumah(warga().kampung, warga().petak), milikku: true, ...bentukRumahku() });
  function semuaRumah() {
    const semua = tetangga.semuaRumah;
    return warga() && !semua.some((r) => r.milikku) ? [...semua, rumahkuSendiri()] : semua;
  }
  const idRumahku = () => `tetangga${nomorRumah(warga().kampung, warga().petak)}`;

  // Untuk percobaan admin: rumah sungguhan ditambah rumah contoh tanpa nama sampai jumlahnya tercapai.
  function rumahContoh(jumlah) {
    const hasil = semuaRumah();
    const terisi = new Set(hasil.map((r) => r.no));
    for (let no = 0; hasil.length < jumlah; no++) {
      if (terisi.has(no)) continue;
      const petak = no % JUMLAH_PETAK;
      hasil.push({
        no, petak, kampung: Math.floor(no / JUMLAH_PETAK) + 1, nama: '', tahap: (no * 7) % 4, atap: (no * 3) % WARNA_ATAP.length,
        tambahan: no % 2 ? ['taman'] : [], ragam: no % 3 ? ['lampu'] : [],
      });
    }
    return hasil;
  }

  // Memuat rumah di sekitar tokoh, paling sering sekali tiap 8 detik kecuali tokohnya pindah blok.
  let petaTerakhir = 0;
  let petaDitunda = 0;
  async function muatPeta(segera = false) {
    if (!dunia || tetangga.status !== 'buka') return;
    clearTimeout(petaDitunda);
    const tunggu = petaTerakhir + 8000 - Date.now();
    if (!segera && tunggu > 0) {
      petaDitunda = setTimeout(muatPeta, tunggu);
      return;
    }
    petaTerakhir = Date.now();
    if (await tetangga.muatPeta(dunia.blokSini)) sinkronWarga();
  }

  // Dipanggil dunia 3D saat tokoh masuk ke blok lain.
  // "turun" adalah halte tempat turun kalau tadi naik bis.
  function pindahBlok(nomor, turun) {
    if (turun !== undefined) kabari(`Bis sampai di ${namaHalte(turun)}.`);
    else if (dunia.diKampung() && !popup.open) kabari(`Kamu sampai di ${nomor === PUSAT_KOTA ? '' : 'Blok '}${namaBlok(nomor)}.`);
    muatPeta(true);
  }

  const namaHalte = (halte) => (halte === HALTE_DESA ? 'Terminal Desa' : `Halte ${halte === PUSAT_KOTA ? '' : 'Blok '}${namaBlok(halte)}`);

  // Menutup menu, lalu naik bis. "id" adalah tempat yang dituju setelah turun.
  function naikBis(ke, id) {
    setelahTutup = () => dunia.naikBis(ke, id);
    popup.close();
  }
  const tombolBis = () => dunia && !modeDaftar && el('button', { type: 'button', kelas: 'tombol-teks', klik: () => buka('halte') }, 'Naik Bis Kota');

  let blokBis = null; // blok yang dipilih di daftar halte
  function isiHalte() {
    const sini = dunia.halteSini();
    const banyak = dunia.jumlahBlok;
    const ke = (halte, teks, id) => el('button', { type: 'button', kelas: 'pilih', id: `bis-${halte}`, disabled: halte === sini, klik: () => naikBis(halte, id) }, halte === sini ? `${teks} (kamu di sini)` : teks);
    if (blokBis === null || blokBis > banyak) blokBis = warga()?.kampung ?? 1;
    const daftarBlok = el('select', { id: 'pilih-blok' },
      Array.from({ length: banyak }, (_, i) => el('option', { value: String(i + 1) }, `Blok ${namaBlok(i + 1)}`)));
    daftarBlok.value = String(blokBis);
    daftarBlok.addEventListener('change', () => { blokBis = Number(daftarBlok.value); });
    return [
      el('p', { kelas: 'pengantar' }, `Kamu di dekat ${namaHalte(sini)}. Bisnya gratis untuk semua orang.`),
      warga() && el('button', { type: 'button', kelas: 'utama lebar', id: 'bis-rumah', klik: () => { setelahTutup = () => dunia.kunjungi(`tetangga${nomorRumah(warga().kampung, warga().petak)}`); popup.close(); } }, 'Pulang ke rumahku'),
      el('div', { kelas: 'dua', role: 'group', 'aria-label': 'Tujuan bis' },
        ke(HALTE_DESA, 'Desa dan Masjid'),
        ke(PUSAT_KOTA, 'Pusat Kota')),
      el('section', { kelas: 'formulir-nama' },
        el('h3', {}, 'Ke blok perumahan'),
        el('label', { for: 'pilih-blok' }, 'Pilih blok'),
        daftarBlok,
        el('button', { type: 'button', kelas: 'utama lebar', id: 'bis-blok', klik: () => { if (blokBis === dunia.halteSini()) kabari('Kamu sudah di blok ini.'); else naikBis(blokBis); } }, 'Berangkat')),
      el('p', { kelas: 'keterangan' }, 'Kalau tujuanmu jauh, tokohmu naik bis sendiri. Kamu cukup mengetuk tempatnya.'),
    ];
  }

  function tampilkanKampung() {
    sinkronWarga();
    if (usaha.sedangBekerja) usaha.segarkanKerja();
    const terlihat = ['kampung', 'tetangga', 'balai', 'proyek', 'admin', ...PANEL_USAHA].includes(panelAktif);
    if (terlihat || modeDaftar) gambar();
  }

  // Bangunan yang selesai semalam baru diterima setelah statusnya warga.
  function menjadiWarga() {
    baruJadi = progres.terimaBangunan();
    sinkron();
  }

  async function muatKampung(nomor) {
    const tadiTamu = !warga();
    await tetangga.muat(nomor);
    if (tadiTamu && warga()) menjadiWarga();
    else usaha.sinkron();
    tampilkanKampung();
    muatPeta(true);
    terimaHadiah();
    kabarkanRumah(); // rumah mungkin bertambah saat server sedang istirahat
  }

  // Menjalankan satu permintaan ke server. Kegagalan selalu diberi tahu dengan kalimat biasa.
  async function denganServer(kerja, berhasil, gagal) {
    if (sibuk) return;
    sibuk = true;
    let kabar;
    try {
      kabar = berhasil(await kerja());
    } catch (galat) {
      kabar = galat.kode ? galat.message : 'Perumahan sedang istirahat. Coba lagi nanti.';
      gagal?.(kabar);
      if (!galat.kode || galat.kode === 401) await tetangga.muat();
    }
    sibuk = false;
    tampilkanKampung();
    if (kabar) kabari(kabar);
  }

  /* ---------- Bertemu warga yang sedang online ---------- */

  const sebutNama = (nama) => (nama.length > 2 ? `${nama.slice(0, 2).join(', ')}, dan ${nama.length - 2} warga lain` : nama.join(' dan '));

  const pertemuan = dunia && buatPertemuan({
    tetangga,
    dunia,
    blok: () => blokTerlihat(),
    rupa: () => progres.rupa,
    saatBerubah: () => { if (!modeDaftar && ['kegiatan', 'kampung', 'bertemu'].includes(panelAktif)) gambar(); },
    saatDisapa: (nama, teks) => kabari(`${nama}: “${teks}” Ketuk orangnya untuk membalas.`),
    saatDatang: (nama, sudahAda) => { if (!popup.open) kabari(`${sebutNama(nama)} ${sudahAda ? 'sedang ada di' : 'datang ke'} desa.`); },
    saatTersambung: () => muatKampung(),
    saatPeta: () => muatPeta(),
    saatObrolan: (versi) => obrolan.saatVersi(versi),
    tersembunyi: (id) => obrolan.tersembunyi(id),
    saatHadiah: (nomor) => { if (nomor > progres.hadiah && !sibuk) muatKampung(blokTerlihat()); },
    saatProyek: () => {
      dunia.aturProyek(tetangga.proyek);
      if (!modeDaftar && ['proyek', 'papan'].includes(panelAktif)) gambar();
    },
  });

  // Memakai menu berbagi milik HP. Kalau tidak ada, alamatnya disalin.
  async function ajakTeman() {
    const url = document.querySelector('meta[property="og:url"]').content;
    try {
      if (navigator.share) await navigator.share({ title: `Desa Hijrah · ${konfigurasi.namaChannel}`, text: `Main bareng di Desa Hijrah dari ${konfigurasi.namaChannel}, yuk. Kita bisa bertemu dan membangun desa bersama.`, url });
      else {
        await navigator.clipboard.writeText(url);
        kabari('Alamat desa sudah disalin. Tempel di chat temanmu.');
      }
    } catch (galat) {
      if (galat.name !== 'AbortError') kabari(`Bagikan alamat ini: ${url}`); // AbortError: temannya batal dipilih
    }
  }

  function sedangDiDesa() {
    if (!pertemuan || modeDaftar || tetangga.status !== 'buka') return null;
    const { daftar: orang, online } = pertemuan;
    return el('section', {},
      el('h3', {}, 'Sedang di desa'),
      orang.length
        ? el('ul', {}, orang.map((o) => el('li', { kelas: 'kegiatan' },
          el('strong', {}, o.nama),
          el('button', { type: 'button', kelas: 'utama', 'aria-label': `Temui ${o.nama}`, klik: () => datangi(`orang${o.id}`) }, 'Temui'))))
        : online === 0 && el('p', { kelas: 'keterangan' }, 'Belum ada warga lain yang sedang bermain. Ajak temanmu membuka desa bersama.'),
      online > orang.length && el('p', { kelas: 'keterangan' }, `${online - orang.length} warga lain sedang di tempat yang belum terlihat dari sini.`),
      el('button', { type: 'button', kelas: 'pilih', id: 'ajak-teman', klik: ajakTeman }, 'Ajak teman'));
  }

  /* ---------- Jam kumpul, proyek bersama, dan Pasar ---------- */

  function jamKumpul() {
    const k = konfigurasi.jamKumpul;
    if (!k) return null;
    const wib = new Date(Date.now() + 7 * 3600e3);
    const menit = wib.getUTCHours() * 60 + wib.getUTCMinutes();
    const jam = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}.${String(m % 60).padStart(2, '0')}`;
    const harinya = wib.getUTCDay() === k.hari;
    return {
      sekarang: harinya && menit >= k.mulai && menit < k.selesai,
      nanti: harinya && menit < k.mulai,
      waktu: `${jam(k.mulai)}–${jam(k.selesai)} WIB`,
      jadwal: `Setiap ${HARI[k.hari]}, ${jam(k.mulai)}–${jam(k.selesai)} WIB`,
      teks: k.teks,
    };
  }

  // Hanya muncul pada harinya, supaya menu tidak penuh.
  function pengingatKumpul() {
    const k = jamKumpul();
    if (!k?.sekarang && !k?.nanti) return null;
    return el('p', { kelas: 'tukang' }, el('strong', {}, k.sekarang ? 'Sedang jam kumpul! ' : 'Hari ini ada jam kumpul. '), k.waktu);
  }

  const proyekBerjalan = () => kemajuanProyek(tetangga.proyek).find((p) => !p.jadi) ?? null;

  function batangProyek(p) {
    return el('div', { kelas: 'kemajuan' },
      el('p', {}, el('strong', {}, p.nama), ` ${p.ada} dari ${p.butuh} balok`),
      el('progress', { max: p.butuh, value: p.ada, 'aria-label': `Balok untuk ${p.nama}` }));
  }

  function pasangBalok() {
    const sebelum = proyekBerjalan();
    denganServer(() => tetangga.sumbang(), (baru) => {
      if (!baru) return 'Kamu sudah memasang balok hari ini.';
      const p = kemajuanProyek(tetangga.proyek).find((d) => d.id === sebelum.id);
      return p.jadi ? `${p.nama} selesai! ${p.selesai}` : `Balokmu terpasang. ${p.nama} sekarang ${p.ada} dari ${p.butuh}.`;
    });
  }

  function bagianBalok() {
    if (!proyekBerjalan()) return null;
    if (!warga()) return ajakanDaftar('Warga bisa ikut memasang balok setiap hari. Mendaftar gratis.');
    if (tetangga.status !== 'buka') return el('p', { kelas: 'tukang' }, 'Tukang sedang istirahat karena server desa mati. Coba lagi nanti.');
    if (tetangga.aku?.sudahMenyumbang) return el('p', { kelas: 'tukang' }, 'Balokmu hari ini sudah terpasang. Terima kasih! Besok bisa memasang lagi.');
    if (progres.soal?.benar) return el('button', { type: 'button', kelas: 'utama lebar', id: 'pasang-balok', klik: pasangBalok }, 'Pasang 1 balok');
    if (progres.soal) return el('p', { kelas: 'tukang' }, 'Jawaban misimu belum tepat hari ini. Besok ada kesempatan baru untuk mendapat balok.');
    return el('section', { kelas: 'tukang' },
      el('p', {}, 'Jawab misi cerita hari ini dengan benar untuk mendapat 1 balok.'),
      el('button', { type: 'button', kelas: 'utama', klik: () => datangi('cerita') }, 'Ke Rumah Cerita'));
  }

  /* ---------- Dukungan untuk channel ---------- */

  const KUNCI_DUKUNG = 'desa-hijrah-dukung-v1';
  let sudahDukung = false; // hanya menyembunyikan pengingat, tidak mengubah permainan
  try {
    sudahDukung = localStorage.getItem(KUNCI_DUKUNG) === '1';
  } catch { /* pengingatnya tampil lagi */ }
  function tandaiDukung(nilai) {
    sudahDukung = nilai;
    try {
      localStorage.setItem(KUNCI_DUKUNG, nilai ? '1' : '0');
    } catch { /* berlaku sampai halaman ditutup */ }
  }
  // Halaman channel dengan kotak konfirmasi subscribe dari YouTube.
  function tombolSubscribe(id = 'subscribe') {
    if (!konfigurasi.linkChannel) return null;
    const u = new URL(konfigurasi.linkChannel);
    u.searchParams.set('sub_confirmation', '1');
    return el('a', { kelas: 'utama lebar subscribe', id, href: u.href, target: '_blank', rel: 'noopener noreferrer' }, 'Subscribe di YouTube');
  }
  const pengingatDukung = () => !sudahDukung && konfigurasi.linkChannel && el('div', { kelas: 'tukang', id: 'pengingat-dukung' },
    el('p', {}, `Suka misinya? Ceritanya berasal dari channel ${konfigurasi.namaChannel}.`),
    tombolSubscribe('subscribe-misi'),
    el('button', { type: 'button', kelas: 'tombol-teks', id: 'sudah-subscribe', klik: () => { tandaiDukung(true); gambar('hasil-soal'); } }, 'Sudah subscribe, sembunyikan'));

  /* ---------- Alat rumah untuk admin ---------- */

  const jadiAdmin = () => Boolean(tetangga.aku?.admin);
  // Server menolak tahap Istana dari yang bukan admin, jadi tombol ini tidak bisa disalahgunakan.
  function ubahRumah(perubahan, kabar) {
    progres.aturBangunan(perubahan);
    sinkron();
    gambar();
    kabari(kabar);
  }
  const semuaHiasan = () => [...progres.ragam.filter((id) => PASAR.find((b) => b.id === id)?.jenis !== 'hiasan'), ...PASAR.filter((b) => b.jenis === 'hiasan').map((b) => b.id)];
  async function jadikanIstana() {
    progres.aturBangunan({ rumah: TAHAP_RUMAH.length - 1, tambahan: TAMBAHAN.map((t) => t.id) });
    await tetangga.kabarkan(bentukRumahku());
    usaha.dekorMewah(() => { progres.aturBangunan({ ragam: semuaHiasan() }); gambar(); });
  }
  function alatRumah() {
    if (!jadiAdmin()) return null;
    const pilih = (id, teks, aktif, klik) => el('button', { type: 'button', kelas: 'pilih', id, 'aria-pressed': String(aktif), klik }, teks);
    return el('section', { kelas: 'tukang', id: 'alat-rumah' },
      el('p', {}, 'Rumahmu sekarang: ', el('strong', {}, TAHAP_RUMAH[progres.rumah].nama), '.'),
      el('button', { type: 'button', kelas: 'utama lebar', id: 'jadi-istana', klik: jadikanIstana }, 'Jadikan istana lengkap dengan isinya'),
      el('p', { kelas: 'keterangan' }, 'Letak perabotmu yang sekarang diganti susunan istana. Perabot lamanya tetap ada di daftar.'),
      el('h4', {}, 'Ganti rumah'),
      el('div', { kelas: 'dua', role: 'group', 'aria-label': 'Ganti rumah' }, TAHAP_RUMAH.map((t, i) => pilih(`tahap-${i}`, t.nama, progres.rumah === i, () => ubahRumah({ rumah: i }, `Rumahmu sekarang ${t.nama}.`)))),
      el('h4', {}, 'Halaman'),
      el('div', { kelas: 'dua' },
        el('button', { type: 'button', kelas: 'pilih', id: 'pasang-dekor', klik: () => denganServer(async () => {
          for (const b of PASAR) if (!progres.punya.includes(b.id)) progres.terimaBarang((await tetangga.usaha('rumah', { id: b.id })).usaha.punya);
        }, () => { ubahRumah({ tambahan: TAMBAHAN.map((t) => t.id), ragam: semuaHiasan() }); return 'Semua dekor terpasang di halamanmu.'; }) }, 'Pasang semua dekor'),
        el('button', { type: 'button', kelas: 'pilih', id: 'lepas-dekor', klik: () => ubahRumah({ tambahan: [], ragam: [] }, 'Halamanmu sekarang kosong.') }, 'Lepas semua')),
      el('p', { kelas: 'keterangan' }, 'Perabot dan barang Pasar gratis untukmu. Cat, bentuk atap, kendaraan, dan aksesori bisa dipilih di Pasar.'),
      dunia && [
        el('h4', {}, 'Coba lihat desa saat ramai'),
        el('div', { kelas: 'dua', role: 'group', 'aria-label': 'Jumlah warga yang dicoba' }, [null, ...TINGKAT_DESA.slice(1).map((t) => t.mulai)].map((n) => pilih(`coba-${n ?? 'asli'}`, n ? `${n} warga` : `Sebenarnya (${penduduk()})`, pratinjau === n, () => {
          pratinjau = n;
          sinkronWarga();
          gambar(`coba-${n ?? 'asli'}`);
        }))),
        el('p', { kelas: 'keterangan' }, 'Hanya terlihat di layarmu. Tutup menu ini, lalu tekan tombol peta untuk melihat dari atas.'),
      ]);
  }

  // Tingkat desa menurut jumlah warga, dan berapa lagi sampai naik.
  function tingkatKini() {
    const n = penduduk();
    if (!n) return null;
    const i = tingkatDesa(n);
    const berikut = TINGKAT_DESA[i + 1];
    return el('section', { id: 'tingkat-desa' },
      el('div', { kelas: 'kemajuan' },
        el('p', {}, el('strong', {}, `Tingkat ${TINGKAT_DESA[i].nama}`), ` ${n} rumah warga`),
        berikut && el('progress', { max: berikut.mulai, value: n, 'aria-label': `Menuju tingkat ${berikut.nama}` })),
      el('p', { kelas: 'keterangan' }, berikut ? `${berikut.mulai - n} rumah lagi menjadi ${berikut.nama}. ${berikut.tampak}` : TINGKAT_DESA[i].tampak));
  }

  // Satu barang: beli, pasang, atau simpan.
  function barisBarang(b) {
    const punya = progres.punya.includes(b.id);
    const dipakai = progres.ragam.includes(b.id);
    if (b.buatan && !punya) return null;
    if (b.jenis === 'kendaraan' && punya) {
      const naik = sedangNaik() === b.id;
      return barisKegiatan(b.nama, naik ? 'Sedang dipakai' : 'Sudah punya', false, el('button', {
        type: 'button', kelas: naik ? 'pilih' : 'utama', id: `barang-${b.id}`, klik: () => { naiki(naik ? null : b.id); gambar(`barang-${b.id}`); },
      }, naik ? 'Simpan' : 'Pakai'));
    }
    if (b.jenis === 'aksesori' && punya) {
      const pakai = progres.rupa[b.slot] === b.id;
      return barisKegiatan(b.nama, pakai ? 'Sedang dipakai' : 'Sudah punya', false, el('button', {
        type: 'button', kelas: pakai ? 'pilih' : 'utama', id: `barang-${b.id}`, klik: () => ubahRupa({ [b.slot]: pakai ? 'tanpa' : b.id }, `barang-${b.id}`),
      }, pakai ? 'Lepas' : 'Pakai'));
    }
    const harga = jadiAdmin() ? 0 : b.harga;
    const kurang = harga - usaha.koin();
    const terkunci = !punya && progres.rumah < b.syarat;
    const tulisHarga = harga ? `${harga} koin` : 'Gratis untuk admin';
    const keterangan = `${dipakai ? 'Sedang dipakai' : punya ? 'Sudah punya' : terkunci ? `Setelah ${TAHAP_RUMAH[b.syarat].nama.toLowerCase()} jadi · ${tulisHarga}` : tulisHarga}${b.guna ? ` · ${b.guna}` : ''}`;
    const setelah = (teks) => { sinkron(); gambar(`barang-${b.id}`); kabari(teks); };
    let tombol = null;
    if (dipakai) {
      tombol = el('button', { type: 'button', kelas: 'pilih', id: `barang-${b.id}`, 'aria-label': `Simpan ${b.nama}`, klik: () => { progres.simpanBarang(b.id); setelah(`${b.nama} disimpan.`); } }, 'Simpan');
    } else if (punya) {
      tombol = el('button', { type: 'button', kelas: 'utama', id: `barang-${b.id}`, 'aria-label': `Pasang ${b.nama}`, klik: () => { progres.pakai(b.id); setelah(`${b.nama} terpasang di rumahmu.`); } }, 'Pasang');
    } else if (!terkunci) {
      tombol = el('button', {
        type: 'button', kelas: 'utama', id: `barang-${b.id}`, disabled: kurang > 0, 'aria-label': `Beli ${b.nama}, ${harga} koin`,
        klik: () => usaha.beliBarang(b, {
          kendaraan: `${b.nama} siap dipakai. Tekan tombol di kanan layar untuk naik atau turun.`, aksesori: `${b.nama} langsung dipakai tokohmu.`,
        }[b.jenis] ?? `${b.nama} terpasang di rumahmu.`, () => {
          if (b.jenis === 'kendaraan') naiki(b.id);
          if (b.jenis === 'aksesori') ubahRupa({ [b.slot]: b.id });
        }),
      }, kurang > 0 ? `Kurang ${kurang}` : 'Beli');
    }
    return el('li', { kelas: 'kegiatan' },
      el('div', { kelas: b.warna ? 'barang-warna' : null },
        b.warna && el('span', { kelas: 'contoh-warna', style: `background-color: ${b.warna}`, 'aria-hidden': 'true' }),
        el('div', {}, el('strong', {}, b.nama), el('small', {}, keterangan))),
      tombol);
  }

  // Warga boleh memilih tidak terlihat.
  function pilihTerlihat() {
    if (!pertemuan) return null;
    const tombol = (teks, nilai) => el('button', {
      type: 'button', kelas: 'pilih', id: `sembunyi-${nilai}`, 'aria-pressed': String(pertemuan.sembunyi === nilai),
      klik: () => { pertemuan.aturSembunyi(nilai); gambar(`sembunyi-${nilai}`); },
    }, teks);
    return el('section', {},
      el('h3', {}, 'Saat berjalan di desa'),
      el('div', { kelas: 'dua', role: 'group', 'aria-label': 'Saat berjalan di desa' }, tombol('Terlihat warga lain', false), tombol('Tidak terlihat', true)));
  }

  const rumahDi = (no) => semuaRumah().find((r) => r.no === no);

  // Dipakai untuk mendaftar dan untuk mengganti nama.
  function formulirNama(teksTombol, kirim) {
    const lihat = el('strong', {}, `Rumah ${namaKetik.trim() || '...'}`);
    const kotak = el('input', {
      id: 'nama-rumah', type: 'text', maxlength: PANJANG_NAMA, autocomplete: 'off', autocapitalize: 'words',
      enterkeyhint: 'done', placeholder: 'Contoh: Pelangi', 'aria-describedby': 'petunjuk-nama',
    });
    kotak.value = namaKetik;
    kotak.addEventListener('input', () => {
      namaKetik = kotak.value;
      lihat.textContent = `Rumah ${namaKetik.trim() || '...'}`;
    });
    const formulir = el('form', { kelas: 'formulir-nama' },
      el('label', { for: 'nama-rumah' }, 'Nama rumahmu'),
      kotak,
      el('p', { kelas: 'keterangan', id: 'petunjuk-nama' }, 'Akan tampil sebagai ', lihat, '. Semua pengunjung bisa membacanya, jadi jangan pakai nama asli, nama sekolah, atau nomor telepon.'),
      salahNama && el('p', { kelas: 'masalah', role: 'alert' }, salahNama),
      el('button', { type: 'submit', kelas: 'utama lebar' }, teksTombol));
    formulir.addEventListener('submit', (e) => {
      e.preventDefault();
      salahNama = '';
      kirim(namaKetik);
    });
    return formulir;
  }

  const catatSalah = (kabar) => { salahNama = kabar; };

  /* ---------- Kode pemulihan ---------- */

  const mintaKode = () => denganServer(
    () => tetangga.buatKode(progres.titipan),
    () => { kodeTampil = true; return 'Kodenya sudah jadi. Simpan baik-baik, ya.'; },
  );

  async function salinKode() {
    try {
      await navigator.clipboard.writeText(tetangga.kode);
      kabari('Kode sudah disalin.');
    } catch {
      kabari('Tidak bisa menyalin. Tulis kodenya di kertas, ya.');
    }
  }

  function bagianKode() {
    const { kode } = tetangga;
    return el('section', {},
      el('h3', {}, 'Kode pemulihan'),
      el('p', {}, 'Desa ini tanpa akun. Yang memegang rumahmu adalah kunci yang tersimpan di browser perangkat ini. Kalau ganti HP atau data browser terhapus, kode pemulihan memindahkan rumahmu ke perangkat baru, dan perangkat lama otomatis menjadi tamu.'),
      !kode && el('button', { type: 'button', kelas: 'utama', id: 'buat-kode', klik: mintaKode }, 'Buat kode'),
      kode && !kodeTampil && el('button', { type: 'button', kelas: 'pilih', id: 'lihat-kode', klik: () => { kodeTampil = true; gambar('salin-kode'); } }, 'Lihat kode'),
      kode && kodeTampil && [
        el('p', { kelas: 'kode' }, kode),
        el('p', {}, 'Simpan di catatan pribadimu. Siapa pun yang tahu kode ini bisa mengambil rumahmu, jadi jangan dibagikan.'),
        el('div', { kelas: 'dua' },
          el('button', { type: 'button', kelas: 'utama', id: 'salin-kode', klik: salinKode }, 'Salin kode'),
          el('button', { type: 'button', kelas: 'pilih', klik: () => { kodeTampil = false; gambar('lihat-kode'); } }, 'Sembunyikan')),
        el('button', { type: 'button', kelas: 'tombol-teks', klik: mintaKode }, 'Ganti dengan kode baru'),
      ]);
  }

  // Untuk tamu yang dulu sudah punya rumah.
  function bagianPulihkan() {
    if (!isiKode) return el('button', { type: 'button', kelas: 'tombol-teks', id: 'punya-kode', klik: () => { isiKode = true; gambar('kode-pulih'); } }, 'Punya kode pemulihan?');
    const kotak = el('input', {
      id: 'kode-pulih', type: 'text', maxlength: 20, autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false',
      enterkeyhint: 'done', placeholder: 'XXXX-XXXX-XXXX',
    });
    kotak.value = kodeKetik;
    kotak.addEventListener('input', () => { kodeKetik = kotak.value; });
    const formulir = el('form', { kelas: 'formulir-nama' },
      el('label', { for: 'kode-pulih' }, 'Kode pemulihan'),
      kotak,
      (progres.rumah > 0 || progres.bahan > 0) && el('p', { kelas: 'keterangan' }, 'Rumah dan bahan di perangkat ini akan diganti dengan yang tersimpan bersama kode.'),
      salahKode && el('p', { kelas: 'masalah', role: 'alert' }, salahKode),
      el('button', { type: 'submit', kelas: 'utama lebar' }, 'Kembalikan rumahku'),
      el('button', { type: 'button', kelas: 'batal', klik: () => { isiKode = false; kodeKetik = ''; salahKode = ''; gambar('punya-kode'); } }, 'Tidak jadi'));
    formulir.addEventListener('submit', (e) => {
      e.preventDefault();
      salahKode = '';
      denganServer(
        () => tetangga.pulihkan(kodeKetik, progres.pulihkan),
        () => {
          usaha.lupakan(false);
          isiKode = false;
          kodeKetik = '';
          dunia?.aturRupa(progres.rupa);
          menjadiWarga();
          return `Selamat datang kembali, ${warga().nama}!`;
        },
        (kabar) => { salahKode = kabar; },
      );
    });
    return formulir;
  }

  const daftarWarga = (nama) => denganServer(
    () => tetangga.gabung(nama, bentukRumahku()),
    () => {
      namaKetik = '';
      menjadiWarga();
      return `Selamat datang! ${warga().nama} ada di ${alamatRumah(warga().kampung, warga().petak)}.`;
    },
    catatSalah,
  );

  function bagianGantiNama() {
    if (!gantiNama) {
      return el('button', {
        type: 'button',
        kelas: 'tombol-teks',
        id: 'minta-nama',
        klik: () => { gantiNama = true; namaKetik = warga().nama.replace(/^Rumah /, ''); salahNama = ''; gambar('nama-rumah'); },
      }, 'Ganti nama rumah');
    }
    return el('section', {},
      formulirNama('Simpan nama', (nama) => denganServer(
        () => tetangga.gantiNama(nama),
        () => { gantiNama = false; namaKetik = ''; return `Sekarang bernama ${warga().nama}.`; },
        catatSalah,
      )),
      el('button', { type: 'button', kelas: 'batal', klik: () => { gantiNama = false; namaKetik = ''; salahNama = ''; gambar('minta-nama'); } }, 'Tidak jadi'));
  }

  // Tampil di tempat yang kegiatannya khusus warga.
  const ajakanDaftar = (teks) => el('section', { kelas: 'tukang' },
    el('p', {}, teks),
    el('button', { type: 'button', kelas: 'utama', klik: () => buka('balai') }, 'Daftar jadi warga'));

  function serverIstirahat(judul, teks) {
    return [
      el('p', { kelas: 'tanya' }, judul),
      el('p', { kelas: 'pengantar' }, teks),
      el('button', { type: 'button', kelas: 'utama', klik: () => { tetangga.tandaiMemuat(); gambar(); muatKampung(); } }, 'Coba lagi'),
      el('p', { kelas: 'keterangan' }, tetangga.sebab),
    ];
  }

  function keRumahku() {
    if (modeDaftar) buka('desaku');
    else datangi(idRumahku());
  }

  function bukaRumahku() {
    if (!warga()) {
      dunia.hentikanTur();
      dunia.kunjungi('kampung'); // tamu diajak berjalan melihat rumah warga
      return;
    }
    buka('desaku');
  }

  function tombolSalam(r) {
    const { aku } = tetangga;
    if (!aku) return ajakanDaftar('Hanya warga yang bisa mengirim salam. Mendaftar gratis.');
    if (aku.disapa?.includes(r.no)) return el('p', { kelas: 'tukang' }, 'Kamu sudah menyapa rumah ini hari ini.');
    return el('div', { kelas: 'pilihan' }, SALAM_TETANGGA.map((teks, i) => el('button', {
      type: 'button',
      kelas: 'pilih',
      klik: () => denganServer(() => tetangga.sapa(r.kampung, r.petak, i), () => 'Salammu sudah sampai.'),
    }, teks)));
  }

  function salamHariIni() {
    const { aku } = tetangga;
    if (!aku) return null;
    return el('section', {},
      el('h3', {}, 'Salam untukmu hari ini'),
      aku.salam.length
        ? el('ul', {}, aku.salam.map((s) => el('li', { kelas: 'kegiatan' }, el('div', {}, el('strong', {}, s.dari), el('small', {}, SALAM_TETANGGA[s.isi])))))
        : el('p', { kelas: 'keterangan' }, 'Belum ada salam. Coba sapa tetanggamu dulu.'));
  }

  function bagianBerhenti() {
    if (!mintaPindah) return el('button', { type: 'button', kelas: 'tombol-teks', id: 'minta-pindah', klik: () => { mintaPindah = true; gambar('batal-pindah'); } }, 'Berhenti jadi warga');
    return el('div', { kelas: 'yakin' },
      el('p', {}, 'Rumahmu dihapus dari perumahan dan kegiatan terkunci lagi. Bahan dan tahap rumahmu tetap tersimpan di perangkat ini. Lanjutkan?'),
      el('button', {
        type: 'button',
        kelas: 'bahaya',
        klik: () => denganServer(async () => { await tetangga.pindah(); usaha.lupakan(true); mintaPindah = false; await tetangga.muat(); }, () => 'Rumahmu sudah dihapus dari perumahan.'),
      }, 'Ya, hapus rumahku'),
      el('button', { type: 'button', kelas: 'batal', id: 'batal-pindah', klik: () => { mintaPindah = false; gambar('minta-pindah'); } }, 'Tidak jadi'));
  }

  function daftarTetangga() {
    const { kampung, jumlahKampung, rumah } = tetangga.data;
    const lain = rumah.filter((r) => !r.milikku);
    const kosong = JUMLAH_PETAK - rumah.length;
    const ke = (nomor, teks) => nomor >= 1 && nomor <= jumlahKampung
      && el('button', { type: 'button', kelas: 'pilih', klik: () => muatKampung(nomor) }, teks);
    return el('section', {},
      el('h3', {}, `Blok ${namaBlok(kampung)}`),
      el('p', { id: 'isi-blok' }, el('strong', {}, `${rumah.length} dari ${JUMLAH_PETAK} lahan terisi. `),
        jumlahKampung > kampung ? `Ada ${jumlahKampung} blok di desa ini.`
          : kosong ? `Kalau penuh, Blok ${namaBlok(kampung + 1)} dibuka otomatis.` : `Warga berikutnya tinggal di Blok ${namaBlok(kampung + 1)}.`),
      !modeDaftar && jumlahKampung > 1 && dunia.blokSini !== kampung
        && el('button', { type: 'button', kelas: 'utama lebar', id: 'ke-blok', klik: () => datangi(`blok${kampung}`) }, `Pergi ke Blok ${namaBlok(kampung)}`),
      lain.length
        ? el('ul', {}, lain.map((r) => el('li', { kelas: 'kegiatan' },
          el('div', {}, el('strong', {}, r.nama), el('small', {}, `No. ${r.petak + 1} · ${TAHAP_RUMAH[r.tahap]?.nama ?? ''}`)),
          !modeDaftar && el('button', { type: 'button', kelas: 'utama', 'aria-label': `Kunjungi ${r.nama}`, klik: () => datangi(`tetangga${nomorRumah(kampung, r.petak)}`) }, 'Kunjungi'))))
        : el('p', { kelas: 'keterangan' }, warga()?.kampung === kampung ? 'Belum ada tetangga lain di blok ini.' : 'Belum ada warga di blok ini.'),
      jumlahKampung > 1 && el('div', { kelas: 'dua' },
        ke(kampung - 1, `Blok ${namaBlok(Math.max(1, kampung - 1))}`), ke(kampung + 1, `Blok ${namaBlok(kampung + 1)}`)));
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
        style: w.kode ? `background-color: ${w.kode}` : 'background: linear-gradient(135deg, #fff 44%, #c1553c 44% 56%, #fff 56%)',
        'aria-label': w.nama,
        'aria-pressed': String(progres.rupa[kunci] === i),
        klik: () => ubahRupa({ [kunci]: i }, `${kunci}-${i}`),
      }))));
  }

  const pilihRupa = (judul, kunci, daftar) => el('section', {},
    el('h3', {}, judul),
    el('div', { kelas: `pilihan ${daftar.length % 3 ? 'dua' : 'tiga'}`, role: 'group', 'aria-label': judul }, daftar.map((j) => el('button', {
      type: 'button',
      kelas: 'pilih',
      id: `${kunci}-${j.id}`,
      'aria-pressed': String(progres.rupa[kunci] === j.id),
      klik: () => ubahRupa({ [kunci]: j.id }, `${kunci}-${j.id}`),
    }, j.nama))));
  const punyaGaya = (daftar) => daftar.filter((d) => !d.beli || progres.punya.includes(d.id));
  const pilihTokoh = () => [
    el('div', { kelas: 'pilihan tiga', role: 'group', 'aria-label': 'Bagian penampilan' }, TAB_TOKOH.map(([id, nama]) => el('button', {
      type: 'button', kelas: 'pilih', id: `tab-${id}`, 'aria-pressed': String(tabTokoh === id), klik: () => { tabTokoh = id; gambar(`tab-${id}`); },
    }, nama))),
    ...{
      badan: () => [pilihRupa('Tokohmu', 'jenis', JENIS_TOKOH), pilihWarna('Warna kulit', 'kulit', WARNA_KULIT), pilihRupa('Postur', 'postur', POSTUR)],
      pakaian: () => [
        pilihWarna('Warna baju', 'baju', WARNA_BAJU), pilihRupa('Motif baju', 'corak', CORAK),
        pilihWarna('Warna penutup kepala atau rambut', 'tutup', WARNA_TUTUP), pilihWarna('Warna bawahan', 'bawahan', WARNA_BAWAHAN),
      ],
      aksesori: () => [
        pilihRupa('Yang dibawa', 'aksesori', punyaGaya(AKSESORI)), pilihRupa('Hiasan', 'hias', punyaGaya(HIAS)),
        warga()
          ? el('button', { type: 'button', kelas: 'pilih lebar', id: 'cari-aksesori', klik: () => keRakGaya() }, 'Beli aksesori lain di Pasar')
          : el('p', { kelas: 'keterangan' }, 'Aksesori lain dijual di Pasar untuk warga.'),
      ],
    }[tabTokoh](),
  ];
  function keRakGaya() {
    usaha.bukaRak('gaya');
    datangi('pasar');
  }

  /* ---------- Bagian kecil yang dipakai panel ---------- */

  function soalHariIni() {
    const jawaban = progres.soal;
    const s = jawaban ? soal.baik.find((b) => b.id === jawaban.id) : soalUntukHariIni();
    if (!warga()) return soal.baik.length > 0 && ajakanDaftar('Warga bisa menjawab pertanyaan kisah dan mendapat bahan bangunan setiap hari.');
    if (!s) return jawaban && el('p', { kelas: 'tukang' }, 'Kamu sudah menjawab hari ini. Besok ada pertanyaan baru.');
    const asal = video.baik.find((v) => v.id === s.video);
    if (!jawaban) {
      return el('section', { kelas: 'soal' },
        el('h3', {}, 'Misi hari ini'),
        el('p', {}, el('strong', {}, s.tanya)),
        asal && el('p', { kelas: 'keterangan' }, `Petunjuknya ada di “${asal.judul}”. Kalau sudah tahu, langsung jawab saja.`),
        el('div', { kelas: 'pilihan' }, s.pilihan.map((teks, i) => el('button', {
          type: 'button',
          kelas: 'pilih',
          klik: () => {
            const benar = i + 1 === s.jawaban;
            progres.jawabSoal(s.id, i + 1, benar);
            sinkron();
            gambar('hasil-soal');
            kabari(benar ? `Benar! ${HADIAH}` : 'Belum tepat. Besok ada pertanyaan baru.');
          },
        }, teks))),
        el('p', { kelas: 'keterangan' }, 'Kamu punya satu kesempatan setiap hari.'));
    }
    return el('section', { kelas: 'soal', id: 'hasil-soal', tabindex: '-1' },
      el('h3', {}, jawaban.benar ? 'Jawabanmu benar' : 'Belum tepat hari ini'),
      el('p', {}, s.tanya),
      el('p', {}, el('strong', {}, `Jawaban: ${s.pilihan[s.jawaban - 1]}. `), s.penjelasan),
      el('p', { kelas: 'keterangan' }, `Sumber: ${s.sumber}`),
      jawaban.benar && proyekBerjalan() && tetangga.status === 'buka' && !tetangga.aku?.sudahMenyumbang
        && el('button', { type: 'button', kelas: 'utama lebar', klik: () => datangi('proyek') }, 'Bawa 1 balok ke proyek bersama'),
      jawaban.benar && pengingatDukung());
  }

  /* Video baru dari channel masuk sendiri lewat server desa, tanpa mengubah data/video.json.
     Yang sudah ditulis di video.json tidak digandakan. Daftar terakhir diingat untuk saat server mati. */
  const KUNCI_VIDEO = 'desa-hijrah-video-v1';
  const kodeYoutube = (url) => /(?:shorts\/|v=|youtu\.be\/|embed\/)([\w-]{11})/.exec(url)?.[1];
  const videoTulisan = [...video.baik];
  let videoDicek = 0;
  function pasangVideo(otomatis) {
    if (!Array.isArray(otomatis)) return false;
    const ada = new Set(videoTulisan.map((v) => kodeYoutube(v.youtubeUrl)));
    const baru = otomatis
      .filter((v) => terisi(v?.judul) && linkYoutubeSah(v.youtubeUrl) && tanggalSah(v.tanggal) && kodeYoutube(v.youtubeUrl) && !ada.has(kodeYoutube(v.youtubeUrl)))
      .map((v) => ({ id: `yt-${kodeYoutube(v.youtubeUrl)}`, judul: v.judul, youtubeUrl: v.youtubeUrl, tanggal: v.tanggal }));
    const susunan = [...baru, ...videoTulisan].sort((a, b) => b.tanggal.localeCompare(a.tanggal));
    const berubah = susunan.map((v) => v.id + v.judul).join() !== video.baik.map((v) => v.id + v.judul).join();
    video.baik.splice(0, Infinity, ...susunan);
    video.urut.splice(0, Infinity, ...video.urut.filter((v) => videoTulisan.includes(v)), ...baru);
    return berubah;
  }
  async function cekVideo() {
    if (Date.now() - videoDicek < 10 * 60e3) return;
    videoDicek = Date.now();
    try {
      const { video: isi } = await tetangga.video();
      if (!isi?.length) return;
      const berubah = pasangVideo(isi);
      try {
        localStorage.setItem(KUNCI_VIDEO, JSON.stringify(isi));
      } catch { /* tidak diingat, diambil lagi nanti */ }
      if (berubah && (modeDaftar || (popup.open && ['cerita', 'studio', 'papan'].includes(panelAktif)))) gambar();
    } catch { videoDicek = Date.now() - 9 * 60e3; /* server istirahat: dicoba lagi semenit kemudian */ }
  }
  try {
    pasangVideo(JSON.parse(localStorage.getItem(KUNCI_VIDEO)));
  } catch { /* belum ada atau rusak: memakai data/video.json */ }

  // Yang dicatat hanya "pernah dibuka". Web tidak bisa tahu videonya ditonton atau tidak.
  function daftarVideo(isi) {
    return el('ul', { kelas: 'video' }, isi.map((v) => el('li', {},
      el('a', {
        href: v.youtubeUrl,
        target: '_blank',
        rel: 'noopener noreferrer',
        klik: () => {
          progres.tandaiDibuka(v.id);
          setTimeout(() => { if (panelAktif === 'cerita' || modeDaftar) gambar(); }, 400);
        },
      },
      el('span', { kelas: 'putar', 'aria-hidden': 'true' }),
      el('span', { kelas: 'teks-video' },
        el('strong', {}, v.judul),
        el('small', {}, `${tanggalIndonesia(v.tanggal)} · ${progres.dibuka.includes(v.id) ? 'sudah pernah dibuka' : 'buka di YouTube'}`))))));
  }

  function ceritaPilihan() {
    const c = ceritaMingguIni();
    const isi = c ? c.video.map((id) => video.baik.find((v) => v.id === id)).filter(Boolean) : [];
    return isi.length > 0 && el('section', {},
      el('h3', {}, 'Cerita minggu ini'),
      el('p', { kelas: 'tanya' }, c.judul),
      daftarVideo(isi));
  }

  function rakVideo() {
    const isiRak = {
      baru: () => daftarVideo(video.baik.slice(0, 5)),
      belum: () => {
        const belum = video.baik.filter((v) => !progres.dibuka.includes(v.id));
        return belum.length ? daftarVideo(belum) : el('p', { kelas: 'belum' }, 'Semua cerita sudah pernah kamu buka.');
      },
      // Urutan episode mengikuti urutan di data/video.json.
      series: () => [...new Set(video.urut.map((v) => v.series).filter(terisi))].map((nama) => {
        const isi = video.urut.filter((v) => v.series === nama);
        return el('div', { kelas: 'series' }, el('h4', {}, `${nama} (${isi.length} video)`), daftarVideo(isi));
      }),
      lepas: () => daftarVideo(video.baik.filter((v) => !terisi(v.series))),
    }[rak]();
    return el('section', {},
      el('h3', {}, 'Rak cerita'),
      el('div', { kelas: 'dua rak', role: 'group', 'aria-label': 'Rak cerita' }, RAK.map(([id, nama]) => el('button', {
        type: 'button', kelas: 'pilih', id: `rak-${id}`, 'aria-pressed': String(rak === id), klik: () => { rak = id; gambar(`rak-${id}`); },
      }, nama))),
      isiRak);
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
      tombol = el('button', { type: 'button', kelas: 'utama', klik: () => { progres.majuBantu(3); sinkron(); gambar(); kabari(`Terima kasih! ${HADIAH}`); } }, 'Bantu');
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
      const gratis = jadiAdmin();
      return el('section', { kelas: 'tukang' },
        el('p', {}, el('strong', {}, `${b.nama} sedang dibangun. `), 'Tukang bekerja malam ini, hasilnya bisa dilihat besok.'),
        (gratis || progres.percepat > 0) && el('button', {
          type: 'button', kelas: 'utama lebar', id: 'percepat',
          klik: () => {
            const nama = progres.percepatBangunan(gratis);
            sinkron();
            gambar();
            kabari(`${nama} sudah jadi!`);
          },
        }, gratis ? 'Selesaikan sekarang' : `Selesaikan sekarang (punya ${progres.percepat})`));
    }
    if (!berikut) return el('p', { kelas: 'tukang' }, progres.rumah >= TAHAP_WARGA.length ? 'Istanamu berdiri megah.' : 'Rumahmu sudah lengkap sampai lantai dua.');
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
        if (!warga()) return [sedangDiDesa(), ajakanDaftar('Kegiatan harian khusus untuk warga. Daftar dulu, lalu kumpulkan bahan untuk membangun rumahmu.')];
        return [
          usaha.panduan(),
          el('p', { kelas: 'pengantar' }, `Tiap kegiatan memberi 1 bahan untuk membangun dan ${KOIN_KEGIATAN} koin untuk belanja di Pasar.`),
          pengingatKumpul(),
          pertemuan?.daftar.length > 0 && sedangDiDesa(),
          el('ul', {},
            soal.baik.length > 0 && barisKegiatan('Misi cerita',
              !s ? `Jawab satu pertanyaan${ceritaMingguIni() ? ` dari cerita “${ceritaMingguIni().judul}”` : ' di Rumah Cerita'}.` : s.benar ? 'Jawabanmu benar.' : 'Belum tepat. Coba lagi besok.',
              s !== null,
              el('button', { type: 'button', kelas: 'utama', klik: () => datangi('cerita') }, 'Datangi')),
            barisKegiatan('Rawat kebun', k.sudah ? 'Kebunmu sudah dirawat.' : AKSI_KEBUN[k.aksi].ajakan, k.sudah,
              el('button', { type: 'button', kelas: 'utama', klik: () => datangi('kebun') }, 'Datangi')),
            barisBantu()),
          kemajuanRumah(),
          usaha.ringkas(),
          proyekBerjalan() && el('section', {},
            el('h3', {}, 'Proyek bersama'),
            batangProyek(proyekBerjalan()),
            el('button', { type: 'button', kelas: 'pilih', id: 'ke-proyek', klik: () => datangi('proyek') }, tetangga.aku?.sudahMenyumbang ? 'Lihat proyeknya' : 'Ikut membangun')),
          !pertemuan?.daftar.length && sedangDiDesa(),
          el('button', { type: 'button', kelas: 'tombol-teks', klik: () => datangi('pasar') }, 'Belanja di Pasar'),
          el('button', { type: 'button', kelas: 'tombol-teks', klik: () => datangi('papan') }, 'Baca Papan Kabar'),
          !progres.sapaanSudah && giliran(sapaan.baik) && el('button', { type: 'button', kelas: 'tombol-teks', klik: () => buka('gerbang') }, 'Buka sapaan hari ini'),
          bisaDukung && el('button', { type: 'button', kelas: 'tombol-teks', klik: () => buka('dukung') }, 'Dukung channel'),
          el('button', { type: 'button', kelas: 'tombol-teks', klik: () => datangi('kampung') }, 'Kunjungi Perumahan Warga'),
          tombolBis(),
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

    gaya: {
      judul: 'Tokohku',
      tempat: 'tokoh',
      hanya3D: true,
      isi: () => [
        el('button', { type: 'button', kelas: 'utama lebar', id: 'ganti-tokoh', klik: () => buka('tokoh') }, 'Ganti penampilan'),
        el('section', {},
          el('h3', {}, 'Gerakan'),
          el('div', { kelas: 'dua' }, GERAK.map((g) => el('button', {
            type: 'button', kelas: 'pilih', id: `gerak-${g.id}`,
            klik: () => { setelahTutup = () => dunia.aturGerak(g.id); popup.close(); },
          }, g.nama))),
          el('p', { kelas: 'keterangan' }, 'Warga lain di dekatmu ikut melihatnya. Berjalan akan menghentikannya.')),
        warga() && el('section', {},
          el('h3', {}, 'Kendaraan'),
          kendaraanku() && el('button', { type: 'button', kelas: 'pilih', id: 'pakai-sepeda', 'aria-pressed': String(sedangNaik() !== null), klik: () => gantiSepeda('pakai-sepeda') }, tulisNaik()),
          garasi().length > 1 && el('div', { kelas: 'dua', id: 'garasi', role: 'group', 'aria-label': 'Pilih kendaraan' }, garasi().map((id) => el('button', {
            type: 'button', kelas: 'pilih', id: `naik-${id}`, 'aria-pressed': String(sedangNaik() === id), klik: () => { naiki(id); gambar(`naik-${id}`); },
          }, PASAR.find((b) => b.id === id).nama))),
          !kendaraanku() && el('p', {}, `Sepeda, skuter, dan kuda dijual mulai ${PASAR.find((b) => b.id === 'sepeda').harga} koin.`),
          garasi().length < KENDARAAN.length && el('button', { type: 'button', kelas: 'pilih', id: 'cari-sepeda', klik: () => keRakGaya() }, 'Beli di Pasar')),
      ],
    },

    hadiah: {
      judul: () => (hadiahBaru.some((h) => h.koin < 0 || h.jumlah < 0) ? 'Kabar dari admin' : 'Kamu mendapat hadiah!'),
      tempat: 'tokoh',
      hanya3D: true,
      isi: () => [
        el('ul', {}, hadiahBaru.map((h) => el('li', { kelas: 'kegiatan' }, el('div', {},
          el('strong', {}, `${h.koin < 0 || h.jumlah < 0 ? 'Ditarik: ' : ''}${tulisHadiah(h)}`), h.pesan && el('small', {}, `“${h.pesan}”`))))),
        el('p', { kelas: 'keterangan' }, 'Dari admin desa. Isinya sudah masuk ke rumah dan Tasmu.'),
        el('button', { type: 'button', kelas: 'utama lebar', id: 'tutup-hadiah', klik: () => popup.close() }, 'Baik'),
      ],
    },

    admin: admin.panel,
    ...arena.panel,

    // Muncul sendiri sebelum berjalan pertama kali. Setelah itu dibuka dari Tokohku.
    tokoh: {
      judul: () => (progres.sudahPilihRupa ? 'Penampilan tokoh' : 'Siapa yang berjalan?'),
      tempat: 'tokoh',
      hanya3D: true,
      isi: () => [
        ...pilihTokoh(),
        progres.sudahPilihRupa && sudahMasuk ? el('button', { type: 'button', kelas: 'utama lebar', id: 'selesai-tokoh', klik: () => popup.close() }, 'Selesai') : el('button', {
          type: 'button',
          kelas: 'utama lebar',
          klik: () => {
            sudahMasuk = true;
            progres.aturRupa({});
            buka(warga() ? 'kegiatan' : 'balai');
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

    // Tempat mendaftar. Setelah terdaftar, isinya menjadi kartu warga.
    balai: {
      judul: 'Balai Warga',
      isi: () => {
        const w = warga();
        if (w) {
          return [
            el('p', { kelas: 'pengantar' }, 'Kamu sudah terdaftar sebagai warga.'),
            el('p', { kelas: 'tanya' }, w.nama),
            el('p', {}, alamatRumah(w.kampung, w.petak)),
            (!tetangga.kode || kodeTampil) && bagianKode(),
            admin.tombol(),
            !modeDaftar && el('button', { type: 'button', kelas: 'utama lebar', klik: keRumahku }, 'Pulang ke rumahku'),
            el('button', { type: 'button', kelas: 'tombol-teks', klik: () => buka('kegiatan') }, 'Lihat kegiatan hari ini'),
            kotakSaran(),
          ];
        }
        const lanjutan = [
          !modeDaftar && el('button', { type: 'button', kelas: 'tombol-teks', klik: () => popup.close() }, 'Lihat-lihat dulu'),
          ...(modeDaftar || !progres.sudahPilihRupa ? [] : pilihTokoh()),
        ];
        if (tetangga.status === 'memuat') return [el('p', { kelas: 'pengantar' }, 'Sedang membuka buku warga…'), ...lanjutan];
        if (tetangga.status === 'istirahat') {
          return [...serverIstirahat('Pendaftaran sedang istirahat (maintenance)', 'Kamu belum bisa mendaftar sekarang. Sambil menunggu, silakan berkeliling dan menonton cerita.'), ...lanjutan];
        }
        return [
          el('p', { kelas: 'pengantar' }, 'Daftar gratis. Kamu mendapat rumah yang bisa dibangun, profesi, dan lapak di Pasar, lalu ikut membawa blokmu di lomba mingguan.'),
          (progres.rumah > 0 || progres.bahan > 0) && el('p', { kelas: 'keterangan' }, 'Bahan dan rumah yang sudah kamu bangun tetap ada setelah mendaftar.'),
          !isiKode && formulirNama('Daftar', daftarWarga),
          bagianPulihkan(),
          !isiKode && el('p', { kelas: 'keterangan' }, 'Blok dan nomor rumah dipilihkan. Pengunjung lain bisa melihat nama rumah, bentuk rumah, warna atapmu, isi rumahmu, dan tokohmu saat berjalan di desa. Rumah yang tidak dibuka 90 hari akan dihapus.'),
          ...lanjutan,
          !isiKode && kotakSaran(),
        ];
      },
    },

    obrolan: obrolan.panel,

    kampung: {
      judul: 'Perumahan Warga',
      isi: () => {
        const pulang = warga() && !modeDaftar && el('button', { type: 'button', kelas: 'utama', klik: keRumahku }, 'Pulang ke rumahku');
        if (tetangga.status === 'memuat') return [el('p', { kelas: 'pengantar' }, 'Sedang mengetuk pintu perumahan…')];
        if (tetangga.status === 'istirahat') {
          return [
            ...serverIstirahat('Perumahan sedang istirahat (maintenance)', 'Rumah warga lain belum bisa dilihat sekarang. Bagian desa yang lain tetap bisa dimainkan.'),
            pulang,
          ];
        }
        return [
          el('p', { kelas: 'pengantar' }, warga() ? 'Di sini warga desa tinggal. Berkunjunglah dan beri salam.' : 'Tamu boleh melihat semua rumah dan bertamu ke dalamnya. Pilih “Kunjungi”.'),
          warga()
            ? el('p', { kelas: 'tanya' }, `${warga().nama}, ${alamatRumah(warga().kampung, warga().petak)}`)
            : null,
          pulang,
          tombolBis(),
          !warga() && daftarTetangga(), // tamu datang untuk melihat rumah, jadi daftarnya paling atas
          tingkatKini(),
          sedangDiDesa(),
          salamHariIni(),
          warga() ? daftarTetangga() : ajakanDaftar('Mau punya rumah di sini? Mendaftar gratis.'),
        ];
      },
    },

    halte: { judul: 'Bis Kota', tempat: 'tokoh', hanya3D: true, isi: isiHalte },

    kota: {
      judul: 'Pusat Kota',
      isi: () => [
        el('p', { kelas: 'pengantar' }, 'Pusat Kota tumbuh bersama warganya. Makin banyak rumah, makin banyak dan makin tinggi bangunannya.'),
        tingkatKini(),
        el('div', { kelas: 'dua' },
          el('button', { type: 'button', kelas: 'pilih', klik: () => buka('masjid', false, 'musala0') }, 'Masjid Kota'),
          el('button', { type: 'button', kelas: 'pilih', klik: () => buka('lomba') }, 'Lomba Blok')),
        el('button', { type: 'button', kelas: 'pilih lebar', id: 'ke-studio', klik: () => buka('studio') }, 'Studio Quran Bercerita'),
        tombolBis(),
      ],
    },

    studio: {
      judul: 'Studio Quran Bercerita',
      isi: () => [
        el('p', { kelas: 'pengantar' }, `Desa ini dibuat oleh channel ${konfigurasi.namaChannel}.${konfigurasi.sloganChannel ? ` ${konfigurasi.sloganChannel}.` : ''}`),
        tombolSubscribe('subscribe-studio'),
        el('p', { kelas: 'keterangan' }, 'Semua fitur desa tetap gratis, subscribe atau tidak.'),
        video.baik.length > 0 && el('section', {}, el('h3', {}, 'Cerita terbaru'), daftarVideo(video.baik.slice(0, 3))),
        !modeDaftar && el('button', { type: 'button', kelas: 'pilih lebar', klik: () => buka('cerita', false, 'studio') }, 'Semua cerita dan soalnya'),
      ],
    },

    dukung: {
      judul: 'Dukung channel',
      tempat: 'tokoh',
      isi: () => [
        el('p', { kelas: 'pengantar' }, `Desa ini dibuat oleh channel ${konfigurasi.namaChannel}. Semua fiturnya tetap gratis, didukung atau tidak.`),
        konfigurasi.linkChannel && el('section', {},
          el('h3', {}, 'Subscribe'),
          tombolSubscribe(),
          el('p', { kelas: 'keterangan' }, 'YouTube akan terbuka dan meminta konfirmasi. Tekan Subscribe di sana.'),
          el('button', { type: 'button', kelas: 'pilih', id: 'tanda-subscribe', 'aria-pressed': String(sudahDukung), klik: () => { tandaiDukung(!sudahDukung); gambar('tanda-subscribe'); } }, 'Saya sudah subscribe, jangan ingatkan lagi')),
        konfigurasi.linkSaweria && el('section', {},
          el('h3', {}, 'Dukungan lewat Saweria'),
          el('p', {}, 'Untuk biaya membuat cerita dan menyalakan server desa. Seikhlasnya, dan tidak memberi koin atau barang di permainan.'),
          el('a', { kelas: 'pilih lebar', id: 'saweria', href: konfigurasi.linkSaweria, target: '_blank', rel: 'noopener noreferrer' }, 'Buka Saweria')),
      ],
    },

    // Warga lain yang sedang online dan berdiri di dekat tokoh.
    bertemu: {
      judul: () => orangDipilih?.nama ?? 'Warga',
      tempat: 'tokoh',
      hanya3D: true,
      isi: () => {
        if (!pertemuan.cari(orangDipilih.id)) return [el('p', { kelas: 'pengantar' }, 'Ia sudah meninggalkan tempat ini. Semoga bertemu lagi.')];
        if (!warga()) return [ajakanDaftar('Hanya warga yang bisa menyapa. Mendaftar gratis.')];
        if (pertemuan.sembunyi) return [el('p', { kelas: 'pengantar' }, 'Kamu sedang memilih tidak terlihat. Pilih “Terlihat warga lain” dulu untuk menyapa.'), pilihTerlihat()];
        const { profesi } = pertemuan.cari(orangDipilih.id);
        return [
          el('p', { kelas: 'pengantar' }, profesi ? `Ia seorang ${profesi.toLowerCase()}. Mau bilang apa?` : 'Mau bilang apa?'),
          el('button', { type: 'button', kelas: 'utama lebar', id: 'lambai-saja', klik: () => { setelahTutup = () => dunia.aturGerak('lambai'); popup.close(); } }, 'Lambaikan tangan'),
          obrolan.tombolPribadi(orangDipilih.id, orangDipilih.nama),
          el('div', { kelas: 'pilihan' }, SAPAAN_BERTEMU.map((teks, i) => el('button', {
            type: 'button',
            kelas: 'pilih',
            klik: () => {
              const { id, nama } = orangDipilih;
              denganServer(() => pertemuan.sapa(id, i), () => {
                if (panelAktif === 'bertemu') popup.close();
                const hadiah = progres.hadiahSapa();
                if (hadiah) sinkron();
                return `Kamu ke ${nama}: “${teks}”${hadiah ? ` Kamu mendapat ${KOIN_SAPA} koin.` : ''}`;
              });
            },
          }, teks))),
        ];
      },
    },

    // Rumah pengunjung lain yang sedang didatangi.
    tetangga: {
      judul: () => rumahDi(tetanggaDipilih)?.nama ?? 'Rumah tetangga',
      hanya3D: true,
      isi: () => {
        const r = rumahDi(tetanggaDipilih);
        if (!r) return [el('p', { kelas: 'pengantar' }, tetangga.status === 'buka' ? 'Rumah ini sudah tidak ada di sini.' : 'Perumahan sedang istirahat. Coba berkunjung lagi nanti.')];
        return [
          el('p', { kelas: 'keterangan' }, alamatRumah(r.kampung, r.petak)),
          el('p', { kelas: 'pengantar' }, `Tetanggamu sudah membangun sampai tahap ${(TAHAP_RUMAH[r.tahap]?.nama ?? 'rumah').toLowerCase()}. Beri salam?`),
          el('button', { type: 'button', kelas: 'utama lebar', id: 'bertamu', klik: () => bertamu(r) }, 'Bertamu ke dalam'),
          obrolan.tombolPribadi(`${r.kampung}-${r.petak}`, r.nama),
          tombolSalam(r),
        ];
      },
    },

    proyek: {
      judul: 'Proyek Bersama',
      isi: () => {
        const semua = kemajuanProyek(tetangga.proyek);
        const kini = proyekBerjalan();
        const hariIni = tetangga.data?.balokHariIni ?? 0;
        return [
          el('p', { kelas: 'pengantar' }, kini ? 'Dibangun oleh semua warga, satu balok sehari dari tiap rumah.' : 'Semua proyek sudah selesai. Terima kasih, warga! Tunggu proyek berikutnya.'),
          kini && batangProyek(kini),
          bagianBalok(),
          kini && hariIni > 0 && el('p', { kelas: 'keterangan' }, `Hari ini sudah terpasang ${hariIni} balok.`),
          el('ol', { kelas: 'perjalanan' }, semua.map((p) => el('li', { kelas: p.jadi ? 'tercapai' : '' },
            el('strong', {}, p.nama),
            el('small', {}, p.jadi ? 'Sudah jadi' : p === semua.find((d) => !d.jadi) ? 'Sedang dibangun' : `${p.butuh} balok`)))),
          el('p', { kelas: 'keterangan' }, 'Balok yang sudah terpasang tidak pernah berkurang. Tidak ada daftar siapa yang paling banyak menyumbang.'),
        ];
      },
    },

    pasar: {
      judul: 'Pasar',
      isi: () => usaha.isiPasar((gaya) => {
        if (!warga()) return [ajakanDaftar('Warga bisa membeli cat, bentuk atap, dan hiasan untuk rumahnya dengan koin dari kegiatan harian.')];
        return [
          JENIS_BARANG.filter((j) => RAK_GAYA.includes(j.id) === gaya).map((j) => {
            const isi = PASAR.filter((b) => b.jenis === j.id);
            const asli = !isi.some((b) => progres.ragam.includes(b.id));
            return el('section', {},
              el('h3', {}, j.nama),
              j.asli && el('p', { kelas: 'keterangan' }, asli ? `Sekarang memakai ${j.asli.toLowerCase()}.` : `Tekan Simpan untuk kembali ke ${j.asli.toLowerCase()}.`),
              el('ul', {}, isi.map(barisBarang)));
          }),
          !modeDaftar && (gaya
            ? el('button', { type: 'button', kelas: 'utama lebar', id: 'lihat-tokoh', klik: () => buka('tokoh') }, 'Lihat tokohku')
            : el('button', { type: 'button', kelas: 'utama lebar', klik: keRumahku }, 'Lihat rumahku')),
        ].flat();
      }),
    },

    papan: {
      judul: 'Papan Kabar',
      isi: () => {
        const hariIni = tanggalLokal();
        const tampil = kabarDesa.baik.filter((k) => k.tanggal <= hariIni && (!k.sampai || k.sampai >= hariIni))
          .sort((a, b) => b.tanggal.localeCompare(a.tanggal)).slice(0, 5);
        // Video yang tayang dalam 7 hari terakhir diumumkan sendiri.
        const terbaru = video.baik.find((v) => v.tanggal <= hariIni);
        const baru = terbaru && hariDari(hariIni) - hariDari(terbaru.tanggal) < 7;
        const k = jamKumpul();
        const kini = proyekBerjalan();
        const jadi = kemajuanProyek(tetangga.proyek).findLast((p) => p.jadi);
        return [
          k && el('section', {},
            el('h3', {}, k.sekarang ? 'Sedang jam kumpul!' : 'Jam kumpul desa'),
            el('p', { kelas: 'tanya' }, k.jadwal),
            k.teks && el('p', {}, k.teks)),
          tetangga.data?.pengumuman?.length > 0 && el('section', { kelas: 'tukang', id: 'pengumuman' },
            el('h3', {}, 'Pengumuman'),
            tetangga.data.pengumuman.map((p) => el('p', {}, p.teks, el('small', { kelas: 'baris-kedua' }, tanggalIndonesia(p.tanggal))))),
          tampil.map((d) => el('section', {},
            el('h3', {}, d.judul),
            el('p', {}, d.teks),
            el('p', { kelas: 'keterangan' }, tanggalIndonesia(d.tanggal)))),
          baru && el('section', {}, el('h3', {}, 'Cerita baru'), daftarVideo([terbaru])),
          usaha.papan(),
          tingkatKini() && el('section', {}, el('h3', {}, 'Pertumbuhan desa'), tingkatKini()),
          el('section', {},
            el('h3', {}, 'Proyek bersama'),
            jadi && el('p', {}, el('strong', {}, `${jadi.nama} sudah jadi. `), jadi.selesai),
            kini && batangProyek(kini),
            el('button', { type: 'button', kelas: 'pilih', klik: () => datangi('proyek') }, 'Ke tempat proyek')),
          kotakMasalah(kabarDesa.masalah),
        ].flat();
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
        ceritaPilihan(),
        soalHariIni(),
        usaha.studiKasus(),
        kotakMasalah([...cerita.masalah, ...soal.masalah, ...soalSulit.masalah]),
        video.baik.length
          ? rakVideo()
          : !video.masalah.length && el('p', { kelas: 'belum' }, 'Belum ada cerita. Tunggu cerita berikutnya, ya.'),
        kotakMasalah(video.masalah),
        pengingatDukung(),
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
        if (!warga()) return [ajakanDaftar('Warga bisa menanam, menyiram, dan memanen di kebun ini, lalu mendapat bahan bangunan.')];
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
                  kabari(`${a.kabar} ${HADIAH}`);
                },
              }, a.tombol)),
          el('p', { kelas: 'keterangan' }, k.panen ? `Sudah ${k.panen} kali panen. Makin sering panen, makin penuh kebunmu.` : 'Makin sering panen, makin penuh kebunmu.'),
        ];
      },
    },

    ...usaha.panel,

    desaku: {
      judul: () => warga()?.nama ?? 'Rumahku',
      khususWarga: true,
      tempat: () => idRumahku(),
      isi: () => [
        el('p', { kelas: 'keterangan' }, alamatRumah(warga().kampung, warga().petak)),
        baruJadi && el('p', { kelas: 'tukang' }, el('strong', {}, `${baruJadi} sudah jadi!`), ' Terima kasih sudah sabar menunggu.'),
        el('p', { kelas: 'pengantar' }, 'Rumahmu sekarang: ', el('strong', {}, TAHAP_RUMAH[progres.rumah].nama), `. Kamu punya ${progres.bahan} bahan dan ${usaha.koin()} koin.`),
        kemajuanRumah(),
        progres.rincian('rumah') && !progres.bangun && tombolBangun('rumah'),
        progres.rincian('rumah') && el('button', { type: 'button', kelas: 'tombol-teks', id: 'ke-rakit', klik: () => datangi('bengkel') }, 'Rakit bahan dari papan dan besi'),
        !modeDaftar && !ruang && el('button', { type: 'button', kelas: 'pilih', id: 'masuk-rumah', klik: masukRumahku }, 'Masuk dan tata isi rumah'),
        el('button', { type: 'button', kelas: 'pilih', id: 'ke-rawat', klik: () => buka('rawat') }, 'Kebutuhan dan perawatan rumah'),
        jadiAdmin() && el('button', { type: 'button', kelas: 'pilih', id: 'ke-alat', klik: () => buka('alat') }, 'Alat admin untuk rumah'),
        admin.tombol(),
        salamHariIni(),
        progres.rumah < TAHAP_WARGA.length && el('ol', { kelas: 'perjalanan' }, TAHAP_WARGA.map(({ bahan, nama }, i) => el('li', { kelas: progres.rumah >= i ? 'tercapai' : '' },
          el('strong', {}, nama),
          el('small', {}, progres.rumah >= i ? 'Sudah jadi' : progres.bangun === 'rumah' && i === progres.rumah + 1 ? 'Jadi besok' : `${bahan} bahan`)))),
        el('section', {},
          el('h3', {}, 'Pelengkap rumah'),
          el('ul', {}, TAMBAHAN.map((t) => barisKegiatan(t.nama,
            `${progres.rumah < t.syarat ? `Setelah ${TAHAP_RUMAH[t.syarat].nama.toLowerCase()} jadi.` : `${t.bahan} bahan.`} ${t.guna}`,
            progres.tambahan.includes(t.id),
            progres.rumah >= t.syarat && tombolBangun(t.id))))),
        el('section', { kelas: 'tukang' },
          el('p', {}, 'Mau rumah yang berbeda? Di Pasar ada cat dinding, bentuk atap, dan hiasan halaman.'),
          el('button', { type: 'button', kelas: 'utama', klik: () => datangi('pasar') }, 'Ke Pasar')),
        !modeDaftar && progres.rumah >= 1 && pilihWarna('Warna atap', 'atap', WARNA_ATAP),
        !modeDaftar && el('button', { type: 'button', kelas: 'pilih', id: 'ke-tokoh', klik: () => buka('tokoh') }, 'Ganti penampilan tokoh'),
        el('button', { type: 'button', kelas: 'pilih', id: 'ke-atur', klik: () => buka('atur') }, 'Pengaturan: nama, kode, dan lainnya'),
      ],
    },

    alat: {
      judul: 'Alat admin rumah',
      tempat: () => panel.desaku.tempat(),
      khususWarga: true,
      khususAdmin: true,
      isi: () => [alatRumah()],
    },

    atur: {
      judul: 'Pengaturan',
      tempat: 'tokoh',
      khususWarga: true,
      isi: () => [
        pilihTerlihat(),
        bagianKode(),
        bagianGantiNama(),
        !progres.bisaSimpan && el('p', { kelas: 'masalah' }, 'Browser ini tidak mengizinkan penyimpanan. Progres akan hilang saat halaman ditutup.'),
        el('p', { kelas: 'keterangan' }, 'Bahan dan koin hanya bagian dari permainan, bukan hitungan pahala. Kegiatan dan bahanmu tersimpan di perangkat ini, sedangkan koin, isi Tas, profesi, perabot, titipan lapak, dan sumbangan untuk blokmu tercatat di server desa. Kalau kamu membuat kode pemulihan, salinannya juga dititipkan di server desa, tanpa jawaban sapaan, lentera, dan daftar tontonanmu. Yang terlihat orang lain hanya nama rumah, bentuk rumah, warna atap, dan isi rumahmu, barang yang kamu titipkan di lapak, serta tokohmu dan profesinya saat sedang berjalan di desa. Posisi tokohmu tidak disimpan.'),
        mintaReset
          ? el('div', { kelas: 'yakin' },
            el('p', {}, 'Rumahmu kembali menjadi gubuk. Bahan, koin, isi Tas, titipan lapak, profesi, barang Pasar, kebun, dan lenteramu akan hilang. Kamu tetap menjadi warga. Lanjutkan?'),
            el('button', {
              type: 'button',
              kelas: 'bahaya',
              // Gudang di server dikosongkan dulu, supaya tidak ada yang tertinggal separuh.
              klik: () => denganServer(() => usaha.ulang(), () => {
                progres.reset();
                mintaReset = false;
                baruJadi = null;
                jawabanBelum = false;
                dunia?.aturCahaya(0);
                dunia?.aturRupa(RUPA_AWAL);
                sinkron();
                gambar('minta-reset');
                return 'Desa kembali seperti semula. Bismillah, mulai lagi.';
              }),
            }, 'Ya, mulai dari awal'),
            el('button', { type: 'button', kelas: 'batal', id: 'batal-reset', klik: () => { mintaReset = false; gambar('minta-reset'); } }, 'Tidak jadi'))
          : el('button', { type: 'button', kelas: 'tombol-teks', id: 'minta-reset', klik: () => { mintaReset = true; gambar('batal-reset'); } }, 'Mulai dari awal'),
        bagianBerhenti(),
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
    if (id.startsWith('orang')) {
      const o = pertemuan.cari(id.slice(5));
      if (!o) kabari('Ia sudah pergi. Semoga bertemu lagi.');
      else if (dunia.jarakOrang(o.id) > 7) kabari(`${o.nama} sudah berjalan lagi. Ketuk orangnya untuk menyusul.`);
      else {
        orangDipilih = { id: o.id, nama: o.nama };
        buka('bertemu');
      }
      return;
    }
    if (id.startsWith('tetangga')) {
      const no = Number(id.slice(8));
      const r = rumahDi(no);
      if (!r) {
        kabari(tetangga.status === 'buka' ? 'Kavling ini masih kosong.' : 'Perumahan sedang istirahat.');
        return;
      }
      tetanggaDipilih = no;
      buka(r.milikku ? 'desaku' : 'tetangga', false, id);
      return;
    }
    if (id.startsWith('halte')) {
      buka('halte', false, id);
      return;
    }
    if (id.startsWith('musala')) {
      buka('masjid', false, id);
      return;
    }
    if (id === 'blok0') {
      buka('kota', false, 'kota');
      return;
    }
    if (id.startsWith('blok')) {
      const nomor = Number(id.slice(4));
      if (nomor > tetangga.jumlahBlok) return; // blok percobaan admin
      buka('kampung', false, id);
      muatKampung(nomor);
      return;
    }
    if (!id.startsWith('warga')) {
      buka(id);
      if (id === 'kampung' && tetangga.status === 'buka') muatKampung(blokTerlihat()); // mungkin ada warga baru
      return;
    }
    const i = Number(id.slice(5));
    const t = tugas();
    if (!warga()) {
      kabari(`${WARGA[i]}: “${SALAM_TAMU[i % SALAM_TAMU.length]}”`);
      return;
    }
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
    else kabari(`${WARGA[t.tujuan]}: “Terima kasih banyak!” ${HADIAH}`);
  }

  /* ---------- Menggambar popup dan versi daftar ---------- */

  const tempatPanel = (id) => {
    const { tempat } = panel[id];
    return typeof tempat === 'function' ? tempat() : tempat ?? id;
  };
  const judulPanel = (p) => (typeof p.judul === 'function' ? p.judul() : p.judul);

  /* ---------- Versi teks: menu, lalu satu bagian saja ---------- */

  const MENU_TEKS = [
    ['Hari ini', ['kegiatan', 'gerbang', 'warga', 'papan', 'proyek']],
    ['Rumah dan barang', ['desaku', 'rawat', 'tas', 'perabot', 'alat', 'atur']],
    ['Bekerja dan belanja', ['kerja', 'bengkel', 'pasar', 'lomba']],
    ['Belajar', ['studio', 'cerita', 'masjid', 'gua', 'kebun']],
    ['Desa dan warga', ['obrolan', 'balai', 'kampung', 'kota', 'rimba', 'admin', 'dukung']],
  ];
  const bolehTampil = (p) => p && !p.hanya3D && (!p.khususWarga || warga()) && (!p.khususAdmin || tetangga.aku?.admin);

  function menuTeks() {
    const dimenu = MENU_TEKS.flatMap(([, isi]) => isi);
    const lain = Object.keys(panel).filter((id) => !dimenu.includes(id) && !PANEL_ARENA.includes(id)); // isi Rimba dibuka dari menunya
    return el('section', { kelas: 'kartu', id: 'menu-teks', 'aria-labelledby': 'judul-menu' },
      el('h2', { id: 'judul-menu', tabindex: '-1' }, warga() ? warga().nama : 'Selamat datang'),
      el('p', { kelas: 'pengantar' }, warga()
        ? `${progres.bahan} bahan · ${usaha.koin()} koin. Pilih satu bagian.`
        : 'Pilih satu bagian yang ingin dibuka.'),
      [...MENU_TEKS, ['Lainnya', lain]].map(([nama, isi]) => {
        const ada = isi.filter((id) => bolehTampil(panel[id]));
        return ada.length > 0 && el('section', {},
          el('h3', {}, nama),
          el('div', { kelas: 'dua' }, ada.map((id) => el('button', { type: 'button', kelas: 'pilih', id: `menu-${id}`, klik: () => buka(id) }, judulPanel(panel[id])))));
      }),
      kendaraanku() && dunia && el('button', { type: 'button', kelas: 'pilih lebar', id: 'menu-sepeda', klik: () => gantiSepeda('menu-sepeda') }, tulisNaik()));
  }

  function keMenu() {
    const asal = kartu;
    kartu = null;
    gambar();
    daftar.scrollTop = 0;
    document.getElementById(`menu-${asal}`)?.focus();
  }

  function gambar(idFokus) {
    // Rumahnya bisa sudah terhapus di server selagi popupnya terbuka.
    if (panel[panelAktif]?.khususWarga && !warga()) panelAktif = 'balai';
    if (panel[panelAktif]?.khususAdmin && !tetangga.aku?.admin && tetangga.status === 'buka') panelAktif = 'balai';
    // Kotak nama yang sedang diketik tidak boleh kehilangan fokus saat popup digambar ulang.
    const fokus = document.activeElement;
    if (!idFokus && fokus?.id && (isiPopup.contains(fokus) || daftar.contains(fokus))) idFokus = fokus.id;
    if (modeDaftar) {
      const gulir = daftar.scrollTop;
      if (kartu && !bolehTampil(panel[kartu])) kartu = null;
      daftar.replaceChildren(...(kartu ? [
        el('div', { kelas: 'kembali' }, el('button', { type: 'button', id: 'ke-menu', klik: keMenu }, '‹ Semua menu')),
        el('section', { kelas: 'kartu', 'aria-labelledby': `judul-${kartu}` },
          el('h2', { id: `judul-${kartu}`, tabindex: '-1' }, judulPanel(panel[kartu])), panel[kartu].isi()),
      ] : [menuTeks()]));
      daftar.scrollTop = gulir;
    } else if (panelAktif) {
      const gulir = isiPopup.scrollTop;
      document.getElementById('judul-popup').textContent = judulPanel(panel[panelAktif]);
      isiPopup.replaceChildren(...panel[panelAktif].isi().filter(Boolean));
      isiPopup.scrollTop = gulir;
    }
    if (idFokus) document.getElementById(idFokus)?.focus({ preventScroll: true });
  }

  function buka(id, langsung = false, tempat = tempatPanel(id)) {
    if (['cerita', 'studio', 'papan'].includes(id)) cekVideo();
    if (modeDaftar && !bolehTampil(panel[id])) return;
    usaha.hentikanKerja(true);
    arena.berhenti(true);
    arena.lupakanHasil(id);
    mintaReset = false;
    mintaPindah = false;
    gantiNama = false;
    namaKetik = '';
    salahNama = '';
    kodeTampil = false;
    isiKode = false;
    kodeKetik = '';
    salahKode = '';
    if (modeDaftar) {
      kartu = id;
      usaha.saatBuka(id);
      gambar();
      daftar.scrollTop = 0;
      document.getElementById(`judul-${id}`).focus({ preventScroll: true });
      return;
    }
    panelAktif = id;
    usaha.saatBuka(id);
    gambar();
    isiPopup.scrollTop = 0;
    document.body.classList.add('popup-terbuka');
    if (!popup.open) popup.showModal();
    isiPopup.scrollTop = 0; // popup yang tertutup menyimpan posisi gulir lamanya
    dunia.hentikanTur();
    dunia.dekati(tempat, langsung);
  }

  function aturMode(keDaftar) {
    usaha.hentikanKerja(true);
    arena.berhenti(true);
    modeDaftar = keDaftar;
    kartu = null;
    if (popup.open) popup.close();
    document.body.classList.toggle('mode-daftar', keDaftar);
    daftar.hidden = !keDaftar;
    tombolMode.textContent = keDaftar ? 'Desa 3D' : 'Versi teks';
    if (keDaftar) {
      dunia?.berhenti();
      pertemuan?.berhenti();
      gambar();
    } else {
      daftar.replaceChildren();
      dunia.mulai();
      pertemuan.mulai();
    }
  }

  popup.addEventListener('close', () => {
    if (panelAktif === 'desaku') baruJadi = null;
    arena.bersihkan();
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
  document.getElementById('tombol-kegiatan').addEventListener('click', () => buka(warga() ? 'kegiatan' : 'balai'));
  document.getElementById('tombol-desaku').addEventListener('click', bukaRumahku);
  document.getElementById('tombol-gaya').addEventListener('click', () => buka('gaya'));
  tombolSepeda.addEventListener('click', () => gantiSepeda());
  const tombolDukung = document.getElementById('tombol-dukung');
  tombolDukung.hidden = !bisaDukung;
  tombolDukung.addEventListener('click', () => buka('dukung'));

  if (dunia) {
    tombolMode.addEventListener('click', () => aturMode(!modeDaftar));
    document.getElementById('tombol-dekat').addEventListener('click', () => { dunia.hentikanTur(); dunia.zoom(0.75); });
    document.getElementById('tombol-jauh').addEventListener('click', () => { dunia.hentikanTur(); dunia.zoom(1.33); });
    document.getElementById('tombol-kamera').addEventListener('click', () => { dunia.hentikanTur(); kabari(`${dunia.gantiKamera()}. Geser layar untuk melihat sekeliling.`); });
    document.getElementById('tombol-awal').addEventListener('click', () => { dunia.hentikanTur(); dunia.gantiPandang(); });
  } else {
    tombolMode.hidden = true;
    document.getElementById('info-daftar').hidden = false;
  }

  // Dipanggil saat desa dibuka, dan saat halaman yang dibiarkan terbuka bertemu hari baru.
  function mulaiHari(langsung) {
    baruJadi = warga() ? progres.terimaBangunan() : null;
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
    if (document.hidden || sibuk || mintaPindah || sedangMengetik()) return;
    if (['kampung', 'proyek'].includes(panelAktif) || (!modeDaftar && dunia?.diKampung())) muatKampung(tetangga.data?.kampung);
  }, 60000);

  // Layar dimatikan atau pindah aplikasi: tokohnya ikut meninggalkan desa.
  window.addEventListener('pagehide', () => pertemuan?.berhenti());
  window.addEventListener('pageshow', () => { if (!modeDaftar) pertemuan?.mulai(); });

  let hariTerakhir = tanggalLokal();
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pertemuan?.berhenti();
    else if (!modeDaftar) pertemuan?.mulai();
    if (document.hidden || tanggalLokal() === hariTerakhir) return;
    hariTerakhir = tanggalLokal();
    mulaiHari(false);
  });

  aturMode(modeDaftar);
  mulaiHari(true);
  muatKampung();
  cekVideo();

  return { sampai, majuTugas, pindahBlok, antarPesanan: usaha.antarPesanan, arena: arena.lapor, petikBunga: arena.petik };
}
