// ui-usaha.js: menu profesi, gudang, lapak warga, lomba blok, studi kasus, dan gua teka-teki.
// Koin dan barang dihitung server. Di sini hanya ditampilkan dan diingat salinannya.

import { gambarBarang } from './gambar-barang.js';
import { nomorHari, tanggalLokal } from './progres.js';
import { hasilHalaman } from './pilihan.js';
import {
  BONUS_KURIR, ISI_PAKET, KURIR_SEHARI, MAKS_PERABOT, PERABOT, TINGKAT, UPAH_KURIR, tingkatDari,
  BARANG, BIAYA_GANTI_PROFESI, HADIAH_GUA, HADIAH_JUARA, HADIAH_TARGET, HARI_LAPAK, KOIN_SULIT, MAKS_HARGA, MAKS_JUMLAH, MAKS_LAPAK, MAKS_SETOR,
  POIN, PROFESI, RESEP, RUMAH_LOMBA, TEMPAT_KERJA, TENAGA_HARIAN, barang,
  KEBUTUHAN, NYAMAN_PER_TENAGA, TENAGA_KEBUTUHAN, bacaTata, nilaiNyaman, tenagaIstirahat,
  BONUS_DAPUR, LAMA_KERJA, MAKANAN, TENAGA_BUAH, MAKAN_SEHARI, RAKIT, RAKIT_SEHARI, asalBarang, gunaBarang, pekerja, tulisBahan,
} from './usaha.js';

const KUNCI = 'desa-hijrah-usaha-v1';
const KUNCI_LANGKAH = 'desa-hijrah-langkah-v1';
const RAK_PASAR = [['rumah', 'Barang rumah'], ['gaya', 'Untuk tokoh'], ['lapak', 'Lapak warga'], ['pedagang', 'Pedagang desa']];
export const KOTAK_LAPAK = ['jumlah-lapak', 'harga-lapak'];
export const PANEL_USAHA = ['tas', 'rawat', 'kerja', 'perabot', 'bengkel', 'lomba', 'gua', 'pasar', 'papan', 'kegiatan', 'desaku', 'cerita', ...TEMPAT_KERJA.map((t) => t.id)];

export function buatUiUsaha({ el, progres, tetangga, dunia, soal, soalSulit, ui }) {
  let u = null; // salinan terakhir dari server
  let lapak = [];
  let lomba = null;
  let kurir = null; // pesanan yang sedang diantar: { ke, nama, isi, mulai, batas }
  let tersetor = ''; // tanda isi terakhir yang sudah dikabarkan
  let antre = null;
  let rakPasar = 'rumah';
  let gantiKe = null; // profesi yang menunggu persetujuan
  let dipilih = null; // barang yang sedang dilihat di Tas
  let baruDibeli = null; // id barang yang baru dibeli, supaya jelas ke mana perginya
  let bekerjaDi = null; // tempat kerja yang bilahnya sedang tampil
  const titipan = { barang: '', jumlah: '1', harga: '' };

  try {
    const m = JSON.parse(localStorage.getItem(KUNCI));
    if (m && Number.isSafeInteger(m.koin) && Number.isSafeInteger(m.disetor) && m.gudang && typeof m.gudang === 'object') u = m;
  } catch { /* rusak atau diblokir: diambil lagi dari server */ }

  // Panduan warga baru. Yang sudah pernah dilakukan tidak muncul lagi, walau barangnya sudah terjual.
  const LANGKAH = [
    { id: 'misi', judul: 'Jawab misi cerita', guna: 'Jawaban benar memberi bahan rumah dan koin.', tombol: 'Ke Rumah Cerita', ke: 'cerita', beres: () => progres.pernahMisi },
    { id: 'profesi', judul: 'Pilih profesi', guna: 'Tiap profesi punya tempat kerja sendiri. Barang lainnya kamu beli dari warga lain.', tombol: 'Ke Bengkel', ke: 'bengkel', beres: () => Boolean(u?.profesi) },
    { id: 'kerja', judul: 'Bekerja', guna: 'Tenagamu penuh lagi setiap hari, jadi pakai saja.', tombol: 'Pilih tempat', ke: 'kerja', beres: () => tenaga() < TENAGA_HARIAN || BARANG.some((b) => punya(b.id)) },
    { id: 'olah', judul: 'Olah hasilnya', guna: 'Barang olahan lebih mahal daripada bahan mentahnya.', tombol: 'Ke Bengkel', ke: 'bengkel', beres: () => RESEP.some((r) => r.profesi === u?.profesi && punya(r.hasil)) },
    { id: 'kode', judul: 'Buat kode pemulihan', guna: 'Rumahmu tetap aman kalau ganti HP atau data browser terhapus.', tombol: 'Ke Balai Warga', ke: 'balai', beres: () => Boolean(tetangga.kode) },
    { id: 'bangun', judul: 'Bangun rumahmu', guna: 'Kumpulkan bahan dari kegiatan harian, lalu panggil tukang.', tombol: 'Lihat rumahku', ke: 'desaku', beres: () => progres.rumah > 0 || Boolean(progres.bangun) },
  ];
  let sudahLangkah = [];
  try {
    const m = JSON.parse(localStorage.getItem(KUNCI_LANGKAH));
    if (Array.isArray(m)) sudahLangkah = LANGKAH.map((l) => l.id).filter((id) => m.includes(id));
  } catch { /* panduan mulai dari awal */ }

  function simpanLangkah(daftar) {
    if (daftar.length === sudahLangkah.length) return;
    sudahLangkah = daftar;
    try {
      localStorage.setItem(KUNCI_LANGKAH, JSON.stringify(daftar));
    } catch { /* berlaku sampai halaman ditutup */ }
  }
  const periksaLangkah = () => simpanLangkah(LANGKAH.filter((l) => sudahLangkah.includes(l.id) || l.beres()).map((l) => l.id));

  function panduan() {
    if (!siap()) return null;
    periksaLangkah();
    const kini = LANGKAH.find((l) => !sudahLangkah.includes(l.id));
    if (!kini) return null;
    const menu = ['kerja', 'desaku', 'balai'].includes(kini.ke); // cukup dibuka, tidak perlu berjalan
    return el('section', { kelas: 'tukang', id: 'panduan' },
      el('p', {}, el('strong', {}, kini.judul), el('small', { kelas: 'baris-kedua' }, `Panduan warga baru, ${sudahLangkah.length} dari ${LANGKAH.length} selesai`)),
      el('p', {}, kini.guna),
      el('button', { type: 'button', kelas: 'utama lebar', id: 'langkah-berikut', klik: () => (menu ? ui.buka(kini.ke) : ui.datangi(kini.ke)) }, kini.tombol),
      el('button', { type: 'button', kelas: 'tombol-teks', id: 'lewati-panduan', klik: () => { simpanLangkah(LANGKAH.map((l) => l.id)); ui.gambar('ke-kerja'); } }, 'Lewati panduan'));
  }

  function ingat(baru) {
    u = baru;
    try {
      if (u) localStorage.setItem(KUNCI, JSON.stringify(u));
      else localStorage.removeItem(KUNCI);
    } catch { /* berlaku sampai halaman ditutup */ }
  }

  // Sisa koin: catatan server ditambah koin kegiatan yang belum sempat dikabarkan.
  const koin = () => (u ? u.koin + Math.max(0, progres.koinTotal - u.disetor) : progres.koinTotal);
  const punya = (id) => u?.gudang[id] ?? 0;
  const tenaga = () => u?.tenaga ?? TENAGA_HARIAN;
  const gratis = () => Boolean(tetangga.aku?.admin); // rumah admin tidak membayar, server ikut memeriksa
  const profesi = () => PROFESI.find((p) => p.id === u?.profesi) ?? null;
  const siap = () => tetangga.status === 'buka' && Boolean(ui.warga()) && u !== null;

  function terima(hasil) {
    if (hasil.usaha) {
      ingat(hasil.usaha);
      progres.terimaBarang(hasil.usaha.punya);
      progres.terimaRakitan(hasil.usaha.rakit);
    }
    lapak = hasil.lapak;
    lomba = hasil.lomba;
    samakanKurir(u?.kurir ?? null);
    periksaLangkah();
    return hasil;
  }

  /* ---------- Kurir desa ---------- */

  const papanKurir = document.getElementById('kurir');
  function tulisKurir() {
    papanKurir.hidden = !kurir;
    if (!kurir) return;
    const sisa = Math.ceil((kurir.batas - Date.now()) / 1000);
    papanKurir.textContent = `Ke ${kurir.nama} · ${sisa > 0 ? `bonus ${sisa} detik` : 'bonus habis, santai saja'}`;
  }
  setInterval(() => { if (kurir) tulisKurir(); }, 500);

  function samakanKurir(k) {
    if (k?.mulai === kurir?.mulai) return;
    kurir = k && { ke: k.ke, nama: k.nama, mulai: k.mulai, isi: ISI_PAKET[k.isi] ?? 'sebuah paket', batas: Date.now() + k.sisa * 1000 };
    dunia?.aturKurir(kurir);
    tulisKurir();
  }

  const antarPesanan = () => aksi('antar', {}, (h) => `${h.nama}: “Terima kasih!” Kamu mendapat ${h.koin} koin${h.cepat ? ', termasuk bonus cepat' : ''}.`);

  function bagianKurir() {
    if (kurir) {
      return el('section', { kelas: 'tukang' },
        el('p', {}, el('strong', {}, 'Sedang mengantar. '), `Bawa ${kurir.isi} ke ${kurir.nama}.`),
        el('div', { kelas: 'dua' },
          ui.modeDaftar() ? tombol('antar-pesanan', 'Antarkan', antarPesanan) : tombol('ke-pesanan', 'Datangi', () => ui.datangi(kurir.ke)),
          tombol('batal-antar', 'Batalkan', () => aksi('batalAntar', {}, () => 'Pesanan dikembalikan ke Pasar.'), { kelas: 'pilih' })));
    }
    const sisa = u.sisaKurir ?? KURIR_SEHARI;
    return el('section', {},
      el('h3', {}, 'Kurir desa'),
      el('p', {}, `Antar pesanan ke rumah warga. Upahnya ${UPAH_KURIR} koin, ditambah ${BONUS_KURIR} kalau cepat. Tidak memakai tenaga.`),
      tombol('ambil-pesanan', gratis() ? 'Ambil pesanan' : sisa ? `Ambil pesanan (sisa ${sisa})` : 'Pesanan hari ini habis', () => aksi('pesanan', {}, () => `Antar ${kurir.isi} ke ${kurir.nama}. Ikuti papan kuning.`, () => {

        if (!ui.modeDaftar()) ui.tutup();
      }), { kelas: 'pilih', mati: !sisa }));
  }

  /* ---------- Tingkat keahlian ---------- */

  const gelar = () => {
    const n = u?.keahlian?.[u.profesi] ?? 0;
    return `${profesi().nama} ${TINGKAT[tingkatDari(n)].nama}`;
  };

  function batangKeahlian() {
    if (!profesi()) return null;
    const n = u.keahlian?.[u.profesi] ?? 0;
    const t = tingkatDari(n);
    const lanjut = TINGKAT[t + 1];
    return el('div', { kelas: 'kemajuan' },
      el('p', {}, el('strong', {}, gelar()), lanjut ? ` ${n} dari ${lanjut.mulai} menuju ${lanjut.nama}` : ' Tingkat tertinggi'),
      el('progress', { max: lanjut?.mulai ?? 1, value: lanjut ? n : 1, 'aria-label': 'Pengalaman profesimu' }),
      el('p', { kelas: 'keterangan' }, t ? `Tambahan 1 hasil di ${t === 4 ? 'setiap kerja' : `${t} dari 4 kali kerja`}.` : 'Bekerja dan membuat barang menaikkan tingkatmu, lalu hasil kerjamu bertambah.'));
  }

  /* ---------- Perabot ---------- */

  const jumlahPerabot = (daftar, id) => daftar.filter((p) => p.id === id).length;

  function isiPerabot() {
    const tahan = belumSiap('Warga bisa mengisi rumahnya dengan perabot.');
    if (tahan) return [tahan];
    const terpasang = ui.isiRuang() ?? (u.tata ?? []).map((t) => ({ id: t.split(',')[0] }));
    const milik = u.perabot ?? {};
    const sisa = (id) => (milik[id] ?? 0) - jumlahPerabot(terpasang, id);
    const simpanan = PERABOT.filter((p) => sisa(p.id) > 0);
    const penuh = Object.values(milik).reduce((n, k) => n + k, 0) >= MAKS_PERABOT;
    return [
      el('p', { kelas: 'pengantar' }, 'Kamu punya ', el('strong', {}, `${koin()} koin`), '. Perabot kayu dan besi dibuat dari isi Tasmu.'),
      simpanan.length > 0 && el('section', {},
        el('h3', {}, 'Belum dipasang'),
        el('ul', {}, simpanan.map((p) => baris(`${p.nama} × ${sisa(p.id)}`, null,
          ui.isiRuang() && tombol(`pasang-${p.id}`, 'Pasang', () => ui.pasangPerabot(p.id, p.nama), { sebut: `Pasang ${p.nama}` })))),
        !ui.isiRuang() && !ui.modeDaftar() && el('p', { kelas: 'keterangan' }, 'Masuk ke rumahmu untuk memasangnya.')),
      el('section', {},
        el('h3', {}, 'Tambah perabot'),
        penuh && el('p', { kelas: 'keterangan' }, `Paling banyak ${MAKS_PERABOT} perabot.`),
        el('p', { kelas: 'keterangan' }, 'Makin nyaman rumahmu, makin banyak tenaga saat dirawat tiap hari. Perabot yang sama dihitung sekali.'),
        el('ul', {}, PERABOT.map((p) => {
          const terkunci = progres.rumah < (p.syarat ?? 0);
          const cukup = gratis() || (p.bahan ? Object.entries(p.bahan).every(([id, n]) => punya(id) >= n) : koin() >= p.harga);
          const biaya = `${gratis() ? 'Gratis untuk admin' : p.bahan ? tulisBahan(p.bahan) : `${p.harga} koin`} · nyaman +${p.nyaman ?? 1}${p.guna ? ` · ${p.guna}` : ''}`;
          return baris(p.nama, terkunci ? `${biaya} · ${ui.namaTahap(p.syarat)} dulu` : biaya,
            !terkunci && tombol(`perabot-${p.id}`, p.bahan ? 'Buat' : 'Beli', () => aksi('perabot', { id: p.id }, () => (ui.isiRuang() ? `${p.nama} siap dipasang.` : `${p.nama} ada di rumahmu. Masuk ke rumah untuk memasangnya.`)), { mati: !cukup || penuh, sebut: `${p.bahan ? 'Buat' : 'Beli'} ${p.nama}, ${biaya}` }));
        }))),
      ui.modeDaftar() && el('p', { kelas: 'keterangan' }, 'Perabot ditata di tampilan 3D.'),
    ];
  }

  // Letak perabot dikirim setelah jeda sebentar, supaya geseran beruntun cukup sekali kirim.
  let tundaTata = null;
  let kirimTata = Promise.resolve();
  function simpanTata(tata) {
    if (u) ingat({ ...u, tata });
    clearTimeout(tundaTata);
    tundaTata = setTimeout(() => {
      kirimTata = kirimTata.then(() => tetangga.usaha('tata', { tata })).then((h) => ingat(h.usaha))
        .catch(() => ui.kabari('Letak perabot belum tersimpan. Geser lagi sebentar.'));
    }, 700);
  }

  const benarHariIni = () => [progres.soal?.benar && 'misi', progres.sulit?.benar && 'sulit'].filter(Boolean);
  const tandaKini = () => JSON.stringify([tanggalLokal(), progres.koinTotal, benarHariIni()]);

  // Mengabarkan koin dan jawaban benar hari ini. Aman diulang, server menghitungnya sekali.
  async function setorkan() {
    if (antre) await antre;
    const tanda = tandaKini();
    if (tanda === tersetor) return null;
    antre = tetangga.usaha('buka', { total: progres.koinTotal, punya: progres.punya, benar: benarHariIni() });
    try {
      const hasil = terima(await antre);
      tersetor = tanda;
      return hasil;
    } finally {
      antre = null;
    }
  }

  async function sinkron() {
    if (!ui.warga() || tetangga.status !== 'buka') return;
    try {
      const hasil = await setorkan();
      if (!hasil) return;
      ui.segarkan();
      if (hasil.laku) ui.kabari(`Lapakmu laku ${hasil.laku.jumlah} barang. Kamu mendapat ${hasil.laku.koin} koin.`);
    } catch { /* server istirahat: dicoba lagi saat ada perubahan berikutnya */ }
  }

  // Dipakai saat koin atau gudang berubah dari luar, misalnya karena hadiah admin.
  function ambilUlang() {
    tersetor = '';
    return sinkron();
  }

  // Lapak dan lomba disegarkan saat tempatnya dibuka.
  async function segarkanLapak() {
    if (tetangga.status !== 'buka') return;
    try {
      terima(await tetangga.lihatUsaha());
      ui.segarkan();
    } catch { /* yang lama tetap tampil */ }
  }

  function aksi(nama, isi, pesan, setelah) {
    ui.denganServer(async () => {
      await setorkan().catch((galat) => { if (galat.kode !== 400) throw galat; });
      return tetangga.usaha(nama, isi);
    }, (hasil) => {
      terima(hasil);
      setelah?.();
      ui.sinkronDunia();
      return pesan(hasil);
    });
  }

  /* ---------- Bagian kecil ---------- */

  const tombol = (id, teks, klik, { kelas = 'utama', mati = false, sebut } = {}) => el('button', { type: 'button', kelas, id, disabled: mati, klik, 'aria-label': sebut }, teks);
  const baris = (judul, keterangan, ...tombolnya) => el('li', { kelas: 'kegiatan' },
    el('div', {}, el('strong', {}, judul), keterangan && el('small', {}, keterangan)),
    tombolnya.some(Boolean) && el('div', { kelas: 'aksi' }, tombolnya));

  function belumSiap(ajakan) {
    if (!ui.warga()) return ui.ajakanDaftar(ajakan);
    if (!siap()) return el('p', { kelas: 'tukang' }, tetangga.status === 'memuat' ? 'Sedang membuka Tasmu…' : 'Tas belum bisa dibuka karena server desa mati. Coba lagi nanti.');
    return null;
  }

  const tenagaPenuh = () => Math.max(tenaga(), u?.penuh ?? TENAGA_HARIAN);
  const sisaMakan = () => u?.sisaMakan ?? 0;

  function batangTenaga() {
    const penuh = tenagaPenuh();
    return el('div', { kelas: 'kemajuan' },
      el('p', {}, el('strong', {}, 'Tenaga'), ` ${tenaga()} dari ${penuh}`),
      el('progress', { max: penuh, value: tenaga(), 'aria-label': 'Tenaga hari ini' }));
  }

  // Tenaga dan Tas di pojok atas layar. Hanya untuk warga.
  const papanStatus = document.getElementById('status');
  function tulisStatus() {
    papanStatus.hidden = !ui.warga() || !u;
    if (papanStatus.hidden) return;
    const penuh = tenagaPenuh();
    document.getElementById('angka-tenaga').textContent = `${tenaga()}/${penuh}`;
    document.getElementById('isi-tenaga').style.width = `${(tenaga() / penuh) * 100}%`;
    document.getElementById('tombol-tenaga').setAttribute('aria-label', `Tenaga ${tenaga()} dari ${penuh}. Buka daftar tempat kerja`);
  }
  document.getElementById('tombol-tenaga').addEventListener('click', () => ui.buka('kerja'));
  document.getElementById('tombol-tas').addEventListener('click', () => ui.buka('tas'));

  const makan = (id) => aksi('makan', { barang: id }, (h) => `${barang(id).nama} dimakan. Tenagamu bertambah ${h.tambahan}.`);
  // Makanan yang paling mengenyangkan di Tas. null kalau tidak ada, atau sudah tiga kali makan.
  const makananTerbaik = () => (sisaMakan() > 0 ? Object.keys(MAKANAN).find((id) => punya(id)) ?? null : null);

  function tombolMakan() {
    const id = makananTerbaik();
    return id && tombol('makan', `Makan ${barang(id).nama.toLowerCase()}, tenaga +${MAKANAN[id]}`, () => makan(id), { kelas: 'pilih' });
  }

  /* ---------- Kebutuhan rumah, dan merawat rumah ---------- */

  const kebutuhan = () => (u?.butuh ?? []).flatMap((b) => {
    const k = KEBUTUHAN.find((d) => d.id === b.id);
    return k ? [{ ...k, sudah: b.sudah }] : [];
  });
  const penuhi = (k) => aksi('penuhi', { id: k.id }, (h) => `Kebutuhan rumahmu terpenuhi. Kamu mendapat ${h.koin} koin dan ${TENAGA_KEBUTUHAN} tenaga.`);
  const tulisIsi = (isi) => Object.entries(isi).map(([id, n]) => `${n} ${barang(id).nama.toLowerCase()}`).join(', ');

  function isiRawat() {
    const tahan = belumSiap('Warga punya rumah yang bisa dirawat setiap hari.');
    if (tahan) return [tahan];
    const rumah = { tata: bacaTata(u.tata), ragam: progres.ragam, tambahan: progres.tambahan };
    const nilai = nilaiNyaman(rumah);
    const dapat = tenagaIstirahat(nilai);
    const hasil = tulisIsi(hasilHalaman(rumah));
    const naik = tenagaIstirahat(nilai + NYAMAN_PER_TENAGA) > dapat;
    return [
      batangTenaga(),
      el('section', {},
        el('h3', {}, 'Dibutuhkan rumahmu hari ini'),
        el('ul', {}, kebutuhan().map((k) => {
          const b = barang(k.barang);
          const ada = punya(b.id);
          return el('li', { kelas: 'kegiatan' }, el('div', { kelas: 'barang-warna' }, gambarBarang(b.id),
            el('div', {}, el('strong', {}, `${k.jumlah} ${b.nama.toLowerCase()}`), el('small', {}, k.sudah ? 'Sudah terpenuhi. Terima kasih!' : `${k.cerita} Kamu punya ${ada}.`))),
          !k.sudah && el('div', { kelas: 'aksi' }, ada >= k.jumlah
            ? tombol(`penuhi-${k.id}`, `Berikan, +${k.koin} koin`, () => penuhi(k), { sebut: `Berikan ${k.jumlah} ${b.nama}, dapat ${k.koin} koin` })
            : tombol(`cari-${k.id}`, 'Cara mendapat', () => { dipilih = b.id; ui.buka('tas'); }, { kelas: 'pilih', sebut: `Cara mendapat ${b.nama}` })));
        })),
        el('p', { kelas: 'keterangan' }, `Tiap kebutuhan yang terpenuhi juga memberi ${TENAGA_KEBUTUHAN} tenaga. Besok kebutuhannya berganti.`)),
      el('section', {},
        el('h3', {}, 'Rawat rumah'),
        el('p', {}, 'Kenyamanan rumahmu: ', el('strong', {}, String(nilai)), `. Istirahat di rumah memberi ${dapat} tenaga.`),
        el('p', {}, hasil ? `Hasil halaman hari ini: ${hasil}.` : 'Halamanmu belum menghasilkan apa-apa. Kandang ayam, kolam ikan, sumur, dan kebun buah memberi hasil tiap hari.'),
        u.sudahRawat
          ? el('p', { kelas: 'tukang', id: 'sudah-rawat', tabindex: '-1' }, 'Rumahmu sudah dirawat hari ini. Besok bisa lagi.')
          : tombol('rawat-rumah', dapat ? 'Rawat dan istirahat' : 'Pasang satu perabot dulu', () => aksi('rawat', {}, (h) => {
            const isi = tulisIsi(h.hasil);
            return `Tenagamu bertambah ${h.tambahan}.${isi ? ` Masuk ke Tas: ${isi}.` : ''}`;
          }), { kelas: 'utama lebar', mati: !dapat }),
        naik && el('p', { kelas: 'keterangan' }, 'Pasang perabot dan hiasan yang berbeda-beda supaya tenaganya bertambah. Perabot mewah nilainya lebih besar.')),
      el('div', { kelas: 'dua' },
        tombol('rawat-perabot', 'Lihat perabot', () => ui.buka('perabot'), { kelas: 'pilih' }),
        tombol('rawat-pasar', 'Ke Pasar', () => ui.datangi('pasar'), { kelas: 'pilih' })),
    ];
  }

  // Muncul tepat setelah membeli, supaya jelas barangnya ada di mana dan dipakai untuk apa.
  function kotakBaru() {
    const b = barang(baruDibeli);
    if (!b || !siap()) return null;
    const k = kebutuhan().find((d) => d.barang === b.id && !d.sudah && punya(b.id) >= d.jumlah);
    return el('section', { kelas: 'tukang', id: 'baru-dibeli' },
      el('div', { kelas: 'judul-barang' }, gambarBarang(b.id), el('p', {}, el('strong', {}, `${b.nama} masuk ke Tasmu. `), `Sekarang ada ${punya(b.id)}.`)),
      el('p', {}, `Gunanya: ${gunaBarang(b.id).slice(0, -1).map((t, i) => (i ? t[0].toLowerCase() + t.slice(1) : t)).join('; ')}.`),
      el('div', { kelas: 'aksi' }, [
        k && tombol('baru-penuhi', `Berikan ke rumah, +${k.koin} koin`, () => penuhi(k)),
        MAKANAN[b.id] && sisaMakan() > 0 && punya(b.id) > 0 && tombol('baru-makan', `Makan, +${MAKANAN[b.id]} tenaga`, () => makan(b.id), { kelas: 'pilih' }),
        tombol('baru-tas', 'Buka Tas', () => { dipilih = b.id; ui.buka('tas'); }, { kelas: 'pilih' }),
      ].filter(Boolean)));
  }

  /* ---------- Tas: semua barang, asalnya, dan gunanya ---------- */

  function rincianBarang(b) {
    const n = punya(b.id);
    const milikProfesi = RESEP.some((r) => r.bahan[b.id] && (gratis() || r.profesi === u.profesi));
    return el('section', { kelas: 'rincian', id: 'rincian-barang' },
      el('div', { kelas: 'judul-barang' }, gambarBarang(b.id), el('h3', {}, `${b.nama} × ${n}`)),
      n > 0 && el('div', { kelas: 'aksi' }, [
        kebutuhan().some((k) => k.barang === b.id && !k.sudah && n >= k.jumlah) && tombol('ke-rawat', 'Berikan ke rumah', () => ui.buka('rawat'), { sebut: `Berikan ${b.nama} untuk kebutuhan rumah` }),
        MAKANAN[b.id] && tombol('pakai-makanan', sisaMakan() ? `Makan, +${MAKANAN[b.id]}` : 'Sudah kenyang', () => makan(b.id), { mati: !sisaMakan(), sebut: `Makan ${b.nama}` }),
        b.id === 'perkakas' && tombol('pakai-perkakas', 'Pakai', () => aksi('perkakas', {}, (h) => `Perkakas siap dipakai ${h.usaha.perkakas} kali kerja.`), { sebut: 'Pakai perkakas' }),
        b.hiasan && !progres.punya.includes(b.id) && tombol(`hias-${b.id}`, 'Pasang di rumah', () => aksi('rumah', { id: b.id }, () => `${b.nama} terpasang di rumahmu.`, () => progres.pakai(b.id)), { sebut: `Pasang ${b.nama} di rumah` }),
        (milikProfesi || RAKIT[b.id]) && tombol('olah-barang', 'Olah', () => ui.datangi('bengkel'), { kelas: 'pilih', sebut: `Olah ${b.nama} di Bengkel` }),
        tombol('jual-barang', 'Jual', () => { rakPasar = 'lapak'; titipan.barang = b.id; ui.datangi('pasar'); }, { kelas: 'pilih', sebut: `Jual ${b.nama} di Pasar` }),
      ].filter(Boolean)),
      el('dl', {},
        el('dt', {}, 'Gunanya'), gunaBarang(b.id).map((t) => el('dd', {}, t)),
        el('dt', {}, 'Didapat dari'), asalBarang(b.id).map((t) => el('dd', {}, t))));
  }

  function isiTas() {
    const tahan = belumSiap('Warga punya Tas untuk menyimpan hasil kerja.');
    if (tahan) return [tahan];
    dipilih ??= BARANG.find((b) => punya(b.id))?.id ?? BARANG[0].id;
    return [
      batangTenaga(),
      el('div', { kelas: 'kotak-tas', role: 'group', 'aria-label': 'Barang di Tas' }, BARANG.map((b) => el('button', {
        type: 'button', id: `tas-${b.id}`, kelas: punya(b.id) ? 'slot' : 'slot habis', 'aria-pressed': String(dipilih === b.id), 'aria-label': `${b.nama}, ada ${punya(b.id)}`,
        klik: () => { dipilih = b.id; ui.gambar(`tas-${b.id}`); },
      }, gambarBarang(b.id), ui.modeDaftar()
        ? el('small', {}, `${b.nama} × ${punya(b.id)}`)
        : punya(b.id) > 0 && el('span', { kelas: 'jumlah-barang' }, String(punya(b.id)))))),
      rincianBarang(barang(dipilih)),
      el('p', { kelas: 'keterangan' }, `Hari ini kamu sudah makan ${MAKAN_SEHARI - sisaMakan()} dari ${MAKAN_SEHARI} kali. Kalau ada Dapur di dalam rumahmu, tiap makan menambah ${BONUS_DAPUR} tenaga lagi.`),
      u.perkakas > 0 && el('p', { kelas: 'keterangan' }, `Perkakas yang sedang dipakai masih kuat untuk ${u.perkakas} kali kerja.`),
      el('p', {}, el('strong', {}, `${progres.bahan} bahan bangunan`), ' dan ', el('strong', {}, `${koin()} koin`), '. Bahan bangunan dipakai untuk memperbesar rumah, koin untuk belanja di Pasar.'),
    ];
  }

  /* ---------- Tempat kerja ---------- */

  const tenang = window.matchMedia('(prefers-reduced-motion: reduce)');

  // Di desa 3D tokohnya benar-benar bekerja, lihat bilah kerja di bawah.
  // Kalau gerakan dimatikan di HP, hasilnya langsung diberikan dan selalu dianggap pas.
  function tombolKerja(t) {
    const kurang = tenaga() < t.tenaga;
    if (!tenang.matches) {
      return tombol(`kerja-${t.id}`, kurang && !makananTerbaik() ? 'Tenaga belum cukup' : 'Mulai bekerja', () => ui.mulaiKerja(t.id), { kelas: 'utama lebar', mati: kurang && !makananTerbaik() });
    }
    return tombol(`kerja-${t.id}`, kurang ? 'Tenaga belum cukup' : `${t.aksi}, ${t.tenaga} tenaga`,
      () => aksi('kerja', { tempat: t.id, pas: t.tenaga === 1 }, (h) => `Kamu mendapat ${h.dapat} ${barang(t.hasil).nama.toLowerCase()}.`), { kelas: 'utama lebar', mati: kurang });
  }

  /* ---------- Bekerja dengan gerakan: bilah di bawah layar ---------- */

  const bilahKerja = document.getElementById('bilah-kerja');
  const hasilKerja = document.getElementById('hasil-kerja');
  let sedangAyun = false;

  function tampilkanHasil(t, pas, n) {
    hasilKerja.replaceChildren(gambarBarang(t.hasil), el('span', {}, `${pas ? 'Pas! ' : ''}+${n} ${barang(t.hasil).nama.toLowerCase()}`));
    if (hasilKerja.animate) hasilKerja.animate([{ opacity: 0, transform: 'translate(-50%, 24px) scale(0.8)' }, { opacity: 1, transform: 'translate(-50%, 0)', offset: 0.18 }, { opacity: 1, transform: 'translate(-50%, -8px)', offset: 0.75 }, { opacity: 0, transform: 'translate(-50%, -34px)' }], { duration: 1900, easing: 'ease-out' });
  }

  function gambarBilahKerja(fokus) {
    const t = bekerjaDi;
    bilahKerja.hidden = !t;
    if (!t) return;
    const kurang = tenaga() < t.tenaga;
    const makanan = kurang ? makananTerbaik() : null;
    const jarum = el('span', { kelas: 'jarum' });
    const penunjuk = t.tenaga === 1 && !kurang
      ? jarum.animate([{ left: '0%' }, { left: '100%' }], { duration: 850, iterations: Infinity, direction: 'alternate' }) : null;

    async function kerjakan() {
      if (sedangAyun) return;
      const pas = Boolean(penunjuk) && Math.abs(penunjuk.effect.getComputedTiming().progress - 0.5) <= 0.13;
      penunjuk?.pause();
      sedangAyun = true;
      document.getElementById('ayunkan').disabled = true;
      await ui.denganServer(async () => {
        await setorkan().catch((galat) => { if (galat.kode !== 400) throw galat; });
        dunia.ayunkanAlat();
        // Hasilnya diperlihatkan setelah gerakannya selesai.
        const [h] = await Promise.all([tetangga.usaha('kerja', { tempat: t.id, pas }), new Promise((r) => { setTimeout(r, LAMA_KERJA * 1000); })]);
        return h;
      }, (h) => {
        terima(h);
        ui.sinkronDunia();
        tampilkanHasil(t, pas, h.dapat);
        return '';
      });
      sedangAyun = false;
      gambarBilahKerja('ayunkan');
    }

    bilahKerja.replaceChildren(
      el('p', {}, el('strong', {}, t.nama), el('span', {}, `Tenaga ${tenaga()} · ${punya(t.hasil)} ${barang(t.hasil).nama.toLowerCase()} di Tas`)),
      ...(penunjuk ? [
        el('div', { kelas: 'sasaran', 'aria-hidden': 'true' }, el('span', { kelas: 'tengah' }), jarum),
        el('p', { kelas: 'keterangan' }, 'Tekan saat garisnya di bagian hijau untuk 1 hasil tambahan.'),
      ] : []),
      kurang && !makanan ? el('p', { kelas: 'keterangan' }, 'Tenagamu habis. Makan beras, ikan asin, atau bekal, atau lanjut besok.') : '',
      el('div', {},
        tombol('selesai-kerja', 'Selesai', () => hentikanKerja(false), { kelas: 'pilih' }),
        makanan
          ? tombol('makan-kerja', `Makan ${barang(makanan).nama.toLowerCase()}, +${MAKANAN[makanan]}`, () => makan(makanan))
          : tombol('ayunkan', kurang ? 'Tenaga habis' : `${t.aksi}, ${t.tenaga} tenaga`, kerjakan, { mati: kurang })));
    if (fokus) (document.getElementById(fokus) ?? document.getElementById('selesai-kerja'))?.focus({ preventScroll: true });
  }

  function mulaiKerja(id) {
    bekerjaDi = TEMPAT_KERJA.find((t) => t.id === id);
    dunia.mulaiKerja(id);
    gambarBilahKerja('ayunkan');
  }

  // "langsung" dipakai saat popup lain harus tampil sekarang juga.
  function hentikanKerja(langsung) {
    if (!bekerjaDi) return;
    bekerjaDi = null;
    gambarBilahKerja();
    dunia.selesaiKerja(langsung);
    document.getElementById('tombol-kegiatan').focus({ preventScroll: true });
  }

  const cariDiPasar = () => { rakPasar = 'lapak'; ui.datangi('pasar'); };

  // Barang jadi dari hasil tempat ini, misalnya bijih menjadi besi.
  const olahanDari = (t) => barang(RESEP.find((r) => r.bahan[t.hasil]).hasil).nama.toLowerCase();

  // Tempat kerja profesi lain: hasilnya dibeli, bukan diambil sendiri.
  function bukanTempatku(t) {
    const p = profesi();
    const pemilik = pekerja(t.id).nama.toLowerCase();
    const hasil = barang(t.hasil).nama.toLowerCase();
    return [
      el('p', { kelas: 'pengantar' }, el('strong', {}, `Tempat kerja ${pemilik}. `), p
        ? `Kamu ${p.nama.toLowerCase()}, jadi ${hasil} dan ${olahanDari(t)} kamu beli di Pasar. Mereka juga membutuhkan barang buatanmu.`
        : 'Kamu belum punya profesi. Pilih dulu di Bengkel, gratis.'),
      p ? tombol('cari-pasar', 'Cari di Pasar', cariDiPasar, { kelas: 'utama lebar' }) : tombol('ke-bengkel', 'Pilih profesi', () => ui.datangi('bengkel'), { kelas: 'utama lebar' }),
      p && tombol('ke-tempatku', `Ke ${TEMPAT_KERJA.find((d) => d.id === p.tempat[0]).nama}, tempat kerjamu`, () => ui.datangi(p.tempat[0]), { kelas: 'pilih lebar' }),
    ];
  }

  function isiTempat(t) {
    const p = profesi();
    const cocok = gratis() || p?.tempat.includes(t.id);
    return [
      t.id === 'dermaga' && el('section', { kelas: 'tukang' },
        el('p', {}, 'Perahu siap mengantarmu ke Pulau Jelajah. Di sana ada Pantai Mutiara dan Gua Teka-teki.'),
        tombol('naik-perahu', 'Naik perahu', () => ui.naikPerahu())),
      ...(belumSiap(`Warga bisa ${t.aksi.toLowerCase()} di sini, lalu mengolah dan menjual hasilnya.`) ? [belumSiap(`Warga bisa ${t.aksi.toLowerCase()} di sini, lalu mengolah dan menjual hasilnya.`)] : !cocok ? bukanTempatku(t) : [
        batangTenaga(),
        batangKeahlian(),
        tombolKerja(t),
        el('p', {}, `Di Tasmu ada ${punya(t.hasil)} ${barang(t.hasil).nama.toLowerCase()}.`),
        u.perkakas > 0 && t.tenaga === 1 && el('p', { kelas: 'keterangan' }, `Perkakasmu menambah 1 hasil, masih bisa dipakai ${u.perkakas} kali.`),
        el('p', { kelas: 'keterangan' }, gratis() ? 'Sebagai admin, kamu bisa bekerja di semua tempat dan tenagamu tidak berkurang.' : `Hanya ${p.nama.toLowerCase()} yang bisa bekerja di sini, jadi warga lain mencari ${olahanDari(t)} buatanmu.`),
        tombolMakan(),
        tombol('ke-bengkel', 'Olah di Bengkel', () => ui.datangi('bengkel'), { kelas: 'tombol-teks' }),
      ]),
    ];
  }

  function isiKerja() {
    const tahan = belumSiap('Warga bisa bekerja, mengolah hasilnya, lalu menjualnya di Pasar.');
    if (tahan) return [tahan];
    const milik = TEMPAT_KERJA.filter((t) => gratis() || profesi()?.tempat.includes(t.id));
    const lain = TEMPAT_KERJA.filter((t) => !milik.includes(t));
    return [
      el('p', { kelas: 'pengantar' }, gratis() ? 'Sebagai admin, kamu bisa bekerja di semua tempat dan tenagamu tidak berkurang.' : profesi() ? `Profesimu ${profesi().nama.toLowerCase()}. Barang dari profesi lain kamu beli di Pasar.` : 'Pilih profesi di Bengkel dulu. Tiap profesi punya tempat kerja sendiri.'),
      batangTenaga(),
      tombolMakan(),
      milik.length > 0 && el('ul', {}, milik.map((t) => baris(t.nama, `${barang(t.hasil).nama} · ${t.tenaga} tenaga`,
        ui.modeDaftar()
          ? tombol(`kerja-${t.id}`, t.aksi, () => aksi('kerja', { tempat: t.id, pas: false }, (h) => `Kamu mendapat ${h.dapat} ${barang(t.hasil).nama.toLowerCase()}.`), { mati: tenaga() < t.tenaga })
          : tombol(`ke-${t.id}`, 'Datangi', () => ui.datangi(t.id), { sebut: `Datangi ${t.nama}` })))),
      !ui.modeDaftar() && tombol('ke-bengkel', profesi() ? 'Ke Bengkel' : 'Pilih profesi di Bengkel', () => ui.datangi('bengkel'), { kelas: 'utama lebar' }),
      lain.length > 0 && el('section', {},
        el('h3', {}, profesi() ? 'Tempat profesi lain' : 'Semua tempat kerja'),
        el('ul', {}, lain.map((t) => baris(t.nama, `${barang(t.hasil).nama} · khusus ${pekerja(t.id).nama.toLowerCase()}`,
          !ui.modeDaftar() && tombol(`ke-${t.id}`, 'Datangi', () => ui.datangi(t.id), { kelas: 'pilih', sebut: `Datangi ${t.nama}` })))),
        profesi() && tombol('cari-pasar', 'Cari barangnya di Pasar', cariDiPasar, { kelas: 'pilih lebar' })),
      bagianKurir(),
      el('p', { kelas: 'keterangan' }, 'Tenaga penuh lagi tiap ganti hari. Tidak ada yang hilang kalau kamu libur.'),
    ];
  }

  /* ---------- Bengkel: profesi, olahan, dan gudang ---------- */

  const TENTANG = {
    petani: 'Memanen padi. Membuat beras dan bekal.',
    nelayan: 'Mencari ikan dan mutiara. Membuat ikan asin dan lampion.',
    tukang: 'Menebang kayu. Membuat papan dan bangku.',
    pandai: 'Menggali bijih. Membuat besi dan perkakas.',
  };

  function pilihProfesi() {
    const kini = profesi();
    const pilih = (p) => {
      if (kini?.id === p.id) return;
      if (kini && !gratis()) {
        gantiKe = p.id;
        ui.gambar('batal-profesi');
      } else aksi('profesi', { id: p.id }, () => `Sekarang kamu ${p.nama.toLowerCase()}.`);
    };
    const baru = PROFESI.find((p) => p.id === gantiKe);
    return el('section', {},
      el('h3', {}, kini ? `Profesimu: ${kini.nama}` : 'Pilih profesi'),
      el('div', { kelas: 'pilihan', role: 'group', 'aria-label': 'Profesi' }, PROFESI.map((p) => el('button', {
        type: 'button', kelas: 'pilih', id: `profesi-${p.id}`, 'aria-pressed': String(kini?.id === p.id), klik: () => pilih(p),
      }, el('strong', {}, p.nama), el('small', { kelas: 'baris-kedua' }, TENTANG[p.id])))),
      baru && el('div', { kelas: 'yakin' },
        el('p', {}, `Ganti menjadi ${baru.nama.toLowerCase()} dengan ${BIAYA_GANTI_PROFESI} koin? Kamu tidak bisa lagi bekerja sebagai ${kini.nama.toLowerCase()}, tetapi barang di Tasmu tetap ada.`),
        tombol('ya-profesi', 'Ya, ganti', () => aksi('profesi', { id: baru.id }, () => `Sekarang kamu ${baru.nama.toLowerCase()}.`, () => { gantiKe = null; }), { mati: koin() < BIAYA_GANTI_PROFESI }),
        tombol('batal-profesi', 'Tidak jadi', () => { gantiKe = null; ui.gambar(`profesi-${kini.id}`); }, { kelas: 'batal' })));
  }

  function daftarResep() {
    const milik = RESEP.filter((r) => gratis() || r.profesi === u.profesi);
    if (!milik.length) return null;
    return el('section', {},
      el('h3', {}, 'Buat barang'),
      el('ul', {}, milik.map((r) => {
        const b = barang(r.hasil);
        const bisa = Math.min(MAKS_JUMLAH, ...Object.entries(r.bahan).map(([id, n]) => Math.floor(punya(id) / n)));
        const buat = (n) => aksi('olah', { hasil: r.hasil, jumlah: n }, () => `${n} ${b.nama.toLowerCase()} selesai dibuat.`);
        return baris(`${b.nama}${punya(b.id) ? ` × ${punya(b.id)}` : ''}`, `Butuh ${Object.entries(r.bahan).map(([id, n]) => `${n} ${barang(id).nama.toLowerCase()} (ada ${punya(id)})`).join(' dan ')}`,
          tombol(`olah-${b.id}`, 'Buat 1', () => buat(1), { mati: bisa < 1, sebut: `Buat 1 ${b.nama}` }),
          bisa > 1 && tombol(`olah-semua-${b.id}`, `Buat ${bisa}`, () => buat(bisa), { kelas: 'pilih', sebut: `Buat ${bisa} ${b.nama}` }));
      })),
      el('p', { kelas: 'keterangan' }, 'Bahan dari profesi lain bisa dibeli di Lapak warga atau Pedagang desa.'));
  }

  // Semua profesi boleh merakit, jadi papan dan besi selalu dicari.
  function bagianRakit() {
    const sisa = u.sisaRakit ?? 0;
    const cukup = Object.entries(RAKIT).every(([id, n]) => punya(id) >= n);
    return el('section', {},
      el('h3', {}, 'Rakit bahan bangunan'),
      el('ul', {}, baris('1 bahan bangunan', `Butuh ${Object.entries(RAKIT).map(([id, n]) => `${n} ${barang(id).nama.toLowerCase()} (ada ${punya(id)})`).join(' dan ')}`,
        tombol('rakit-bahan', sisa ? 'Rakit' : 'Besok lagi', () => aksi('rakit', {}, () => `1 bahan bangunan jadi. Sekarang kamu punya ${progres.bahan}.`), { mati: !cukup || !sisa, sebut: 'Rakit 1 bahan bangunan' }))),
      el('p', { kelas: 'keterangan' }, `Untuk memperbesar rumah, tambahan dari kegiatan harian. ${gratis() ? 'Admin boleh merakit sepuasnya.' : `Bisa ${RAKIT_SEHARI} kali sehari, sisa ${sisa}.`}`));
  }

  function isiBengkel() {
    const tahan = belumSiap('Warga bisa memilih profesi dan membuat barang di sini.');
    if (tahan) return [tahan];
    return [
      !profesi() && el('p', { kelas: 'pengantar' }, `Kamu hanya bisa bekerja dan membuat barang sesuai profesimu, jadi warga saling membutuhkan. Memilih pertama kali gratis, menggantinya ${BIAYA_GANTI_PROFESI} koin.`),
      !profesi() && pilihProfesi(),
      batangKeahlian(),
      daftarResep(),
      bagianRakit(),
      tombol('buka-tas', 'Buka Tas', () => ui.buka('tas'), { kelas: 'pilih lebar' }),
      profesi() && pilihProfesi(),
      tombol('ke-pasar', 'Jual di Pasar', () => { rakPasar = 'lapak'; ui.datangi('pasar'); }, { kelas: 'utama lebar' }),
    ];
  }

  /* ---------- Pasar: lapak warga dan pedagang desa ---------- */

  function isiLapak() {
    const terlihat = tetangga.status === 'buka';
    const beli = (l, n) => aksi('ambil', { id: l.id, jumlah: n, harga: l.harga }, () => `Kamu membeli ${n} ${barang(l.barang).nama.toLowerCase()} dari ${l.penjual}. Barangnya ada di Tas.`, () => { baruDibeli = l.barang; });
    const daftar = lapak.filter((l) => barang(l.barang));
    return [
      kotakBaru(),
      el('p', { kelas: 'pengantar' }, 'Barang buatan warga, dengan harga dari penjualnya.'),
      !terlihat && el('p', { kelas: 'tukang' }, 'Lapak sedang tutup karena server desa mati.'),
      terlihat && (daftar.length ? el('ul', {}, daftar.map((l) => {
        const b = barang(l.barang);
        const total = l.harga * l.jumlah;
        return baris(`${b.nama} × ${l.jumlah}`, `${l.harga} koin per buah · ${l.milikku ? 'titipanmu' : l.penjual}`,
          l.milikku && tombol(`tarik-${l.id}`, 'Tarik', () => aksi('tarik', { id: l.id }, () => `${b.nama} kembali ke Tasmu.`), { kelas: 'pilih', sebut: `Tarik ${b.nama}` }),
          siap() && !l.milikku && tombol(`ambil-${l.id}`, 'Beli 1', () => beli(l, 1), { mati: koin() < l.harga, sebut: `Beli 1 ${b.nama}, ${l.harga} koin` }),
          siap() && !l.milikku && l.jumlah > 1 && koin() >= total && tombol(`ambil-semua-${l.id}`, `Semua, ${total}`, () => beli(l, l.jumlah), { kelas: 'pilih', sebut: `Beli semua ${b.nama}, ${total} koin` }));
      })) : el('p', { kelas: 'keterangan' }, 'Belum ada yang berjualan. Jadilah yang pertama! Kalau butuh bahan sekarang, lihat Pedagang desa.')),
      siap() ? formulirLapak() : !ui.warga() && ui.ajakanDaftar('Warga bisa ikut berjualan dan berbelanja di lapak.'),
    ];
  }

  function formulirLapak() {
    const isi = BARANG.filter((b) => punya(b.id));
    if (!isi.length) return el('p', { kelas: 'keterangan' }, 'Tasmu kosong, jadi belum ada yang bisa dijual.');
    if (!isi.some((b) => b.id === titipan.barang)) titipan.barang = isi[0].id;
    const saran = barang(titipan.barang).beli;
    const angka = (id, nama, kunci, maks, contoh) => {
      const k = el('input', { id, type: 'number', inputmode: 'numeric', min: 1, max: maks, required: true, placeholder: contoh });
      k.value = titipan[kunci];
      k.addEventListener('input', () => { titipan[kunci] = k.value; });
      return el('div', {}, el('label', { for: id }, nama), k);
    };
    const pilih = el('select', { id: 'barang-lapak' }, isi.map((b) => el('option', { value: b.id }, `${b.nama} (ada ${punya(b.id)})`)));
    pilih.value = titipan.barang;
    pilih.addEventListener('change', () => { titipan.barang = pilih.value; ui.gambar('barang-lapak'); });
    const formulir = el('form', { kelas: 'formulir-nama' },
      el('h3', {}, 'Jual di lapak'),
      el('label', { for: 'barang-lapak' }, 'Barang'), pilih,
      el('div', { kelas: 'dua' },
        angka('jumlah-lapak', 'Jumlah', 'jumlah', Math.min(MAKS_JUMLAH, punya(titipan.barang)), '1'),
        angka('harga-lapak', 'Harga per buah', 'harga', MAKS_HARGA, String(saran + 2))),
      el('p', { kelas: 'keterangan' }, `Pedagang desa membelinya ${saran} koin${barang(titipan.barang).jual ? ` dan menjualnya ${barang(titipan.barang).jual} koin` : ''}. Paling banyak ${MAKS_LAPAK} titipan. Yang tidak laku dalam ${HARI_LAPAK} hari kembali ke Tasmu.`),
      el('button', { type: 'submit', kelas: 'utama lebar', id: 'titip-lapak' }, 'Titipkan'));
    formulir.addEventListener('submit', (e) => {
      e.preventDefault();
      const b = barang(titipan.barang);
      aksi('titip', { barang: b.id, jumlah: Number(titipan.jumlah), harga: Number(titipan.harga) }, () => `${b.nama} sudah ada di lapak.`, () => { titipan.jumlah = '1'; titipan.harga = ''; });
    });
    return formulir;
  }

  function isiPedagang() {
    const tahan = belumSiap('Warga bisa berjual beli dengan pedagang desa.');
    if (tahan) return [tahan];
    const isi = BARANG.filter((b) => punya(b.id));
    const jual = (b, n) => aksi('jual', { barang: b.id, jumlah: n }, (h) => `Terjual. Kamu mendapat ${h.koin} koin.`);
    return [
      kotakBaru(),
      el('p', { kelas: 'pengantar' }, 'Pedagang membeli murah dan menjual mahal. Pakai kalau belum ada warga yang menjual barangnya.'),
      el('section', {},
        el('h3', {}, 'Jual barangmu'),
        isi.length ? el('ul', {}, isi.map((b) => {
          const n = Math.min(MAKS_JUMLAH, punya(b.id));
          return baris(`${b.nama} × ${punya(b.id)}`, `${b.beli} koin per buah`,
            tombol(`jual-${b.id}`, 'Jual 1', () => jual(b, 1), { sebut: `Jual 1 ${b.nama}, ${b.beli} koin` }),
            n > 1 && tombol(`jual-semua-${b.id}`, `Jual ${n}`, () => jual(b, n), { kelas: 'pilih', sebut: `Jual ${n} ${b.nama}, ${b.beli * n} koin` }));
        })) : el('p', { kelas: 'keterangan' }, 'Tasmu masih kosong.')),
      el('section', {},
        el('h3', {}, 'Beli bahan'),
        el('ul', {}, BARANG.filter((b) => b.jual).map((b) => baris(b.nama, `${b.jual} koin · ${gunaBarang(b.id).slice(0, 2).join('. ')}`,
          tombol(`belanja-${b.id}`, 'Beli 1', () => aksi('belanja', { barang: b.id, jumlah: 1 }, () => `1 ${b.nama.toLowerCase()} masuk ke Tasmu.`, () => { baruDibeli = b.id; }), { mati: koin() < b.jual, sebut: `Beli 1 ${b.nama}, ${b.jual} koin` }))))),
    ];
  }

  function isiPasar(barangRumah) {
    return [
      ui.warga() && el('p', { kelas: 'pengantar' }, 'Kamu punya ', el('strong', {}, `${koin()} koin`), '.'),
      el('div', { kelas: 'pilihan dua', role: 'group', 'aria-label': 'Bagian Pasar' }, RAK_PASAR.map(([id, nama]) => el('button', {
        type: 'button', kelas: 'pilih', id: `pasar-${id}`, 'aria-pressed': String(rakPasar === id), klik: () => { rakPasar = id; ui.gambar(`pasar-${id}`); },
      }, nama))),
      ...({ rumah: () => barangRumah(false), gaya: () => barangRumah(true), lapak: isiLapak, pedagang: isiPedagang }[rakPasar]()),
      el('p', { kelas: 'keterangan' }, 'Koin hanya didapat dari bermain. Tidak dijual dan tidak bisa ditukar dengan uang.'),
    ].flat();
  }

  /* ---------- Lomba blok ---------- */

  function isiLomba() {
    if (tetangga.status !== 'buka' || !lomba) return [el('p', { kelas: 'tukang' }, 'Papan lomba belum bisa dibaca karena server desa sedang istirahat.')];
    const m = lomba.milikku;
    const olahan = BARANG.filter((b) => b.olahan && punya(b.id));
    const hadiah = (jenis, teks) => tombol(`klaim-${jenis}`, teks, () => aksi('klaim', { jenis }, (h) => `Alhamdulillah, kamu mendapat ${h.koin} koin.`), { kelas: 'utama lebar' });
    return [
      el('p', { kelas: 'pengantar' }, 'Tiap minggu semua rumah di satu blok mengumpulkan poin bersama. Mulai lagi setiap Senin.'),
      !m && ui.ajakanDaftar('Warga bisa ikut mengumpulkan poin untuk bloknya.'),
      m && el('div', { kelas: 'kemajuan' },
        el('p', {}, el('strong', {}, `Blok ${m.nama}`), ` ${m.poin} dari ${m.target} poin`),
        el('progress', { max: m.target, value: Math.min(m.poin, m.target), 'aria-label': `Poin Blok ${m.nama}` })),
      m?.bisaTarget && hadiah('target', `Ambil hadiah target, ${HADIAH_TARGET} koin`),
      m?.bisaJuara && hadiah('juara', `Ambil hadiah juara, ${HADIAH_JUARA} koin`),
      m?.sudahTarget && el('p', { kelas: 'tukang' }, 'Target blokmu tercapai dan hadiahnya sudah kamu ambil.'),
      m && !m.ikut && el('p', { kelas: 'keterangan' }, 'Kamu belum menyumbang poin minggu ini. Hadiah hanya untuk yang ikut membantu.'),
      m && siap() && el('section', {},
        el('h3', {}, 'Sumbang barang'),
        el('p', { kelas: 'keterangan' }, `1 barang olahan = ${POIN.setor} poin. Hari ini ${m.setor} dari ${MAKS_SETOR}.`),
        olahan.length ? el('ul', {}, olahan.map((b) => baris(`${b.nama} × ${punya(b.id)}`, null,
          tombol(`setor-${b.id}`, 'Sumbang 1', () => aksi('setorBarang', { barang: b.id }, () => `Terima kasih! Blok ${m.nama} mendapat ${POIN.setor} poin.`), { mati: m.setor >= MAKS_SETOR, sebut: `Sumbang 1 ${b.nama}` }))))
          : el('p', {}, 'Belum ada beras, ikan asin, papan, atau besi di Tasmu.')),
      el('section', {},
        el('h3', {}, 'Cara mendapat poin'),
        el('ul', {},
          baris('Misi cerita benar', `${POIN.misi} poin`), baris('Studi kasus benar', `${POIN.sulit} poin`), baris('Memasang balok proyek', `${POIN.balok} poin`))),
      lomba.juara.length > 0 && el('p', { kelas: 'tukang' }, 'Juara minggu lalu: ', el('strong', {}, lomba.juara.map((n) => `Blok ${n}`).join(' dan ')), '.'),
      el('section', {},
        el('h3', {}, 'Antarblok minggu ini'),
        lomba.blok.length
          ? el('ol', {}, lomba.blok.map((b, i) => baris(`${i + 1}. Blok ${b.nama}`, `Rata-rata ${String(b.rata).replace('.', ',')} poin per rumah`)))
          : el('p', { kelas: 'keterangan' }, `Lomba dimulai saat ada dua blok yang masing-masing berisi minimal ${RUMAH_LOMBA} rumah. Sementara itu, kejar target blokmu.`)),
      el('p', { kelas: 'keterangan' }, 'Yang dibandingkan hanya bloknya. Nilai tiap orang tidak pernah ditampilkan. Poin ini bagian dari permainan, bukan hitungan pahala.'),
    ];
  }

  /* ---------- Studi kasus dan gua teka-teki ---------- */

  function hasilJawaban(s, jawaban, benar, salah, id) {
    return el('section', { kelas: 'soal', id, tabindex: '-1' },
      el('h3', {}, jawaban.benar ? benar : salah),
      el('p', {}, s.tanya),
      el('p', {}, el('strong', {}, `Jawaban: ${s.pilihan[s.jawaban - 1]}. `), s.penjelasan),
      el('p', { kelas: 'keterangan' }, `Sumber: ${s.sumber}`));
  }

  function studiKasus() {
    if (!soalSulit.baik.length || !ui.warga()) return null;
    const jawaban = progres.sulit;
    const s = jawaban ? soalSulit.baik.find((b) => b.id === jawaban.id) : soalSulit.baik[nomorHari() % soalSulit.baik.length];
    if (!s) return null;
    if (jawaban) return hasilJawaban(s, jawaban, 'Studi kasus: tepat', 'Studi kasus: belum tepat', 'hasil-sulit');
    return el('section', { kelas: 'soal' },
      el('h3', {}, 'Studi kasus'),
      el('p', {}, el('strong', {}, s.tanya)),
      el('div', { kelas: 'pilihan' }, s.pilihan.map((teks, i) => el('button', {
        type: 'button', kelas: 'pilih',
        klik: () => {
          const benar = i + 1 === s.jawaban;
          progres.jawabLain('sulit', s.id, i + 1, benar);
          ui.sinkron();
          ui.gambar('hasil-sulit');
          ui.kabari(benar ? `Tepat! Kamu mendapat ${KOIN_SULIT} koin.` : 'Belum tepat. Baca penjelasannya, besok ada kasus baru.');
        },
      }, teks))),
      el('p', { kelas: 'keterangan' }, `Lebih sulit dari misi harian. Hadiahnya ${KOIN_SULIT} koin.`));
  }

  function isiGua() {
    const pengantar = el('p', { kelas: 'pengantar' }, `Tiga pintu batu, satu jawaban. Pilih pintu yang benar untuk menemukan ${HADIAH_GUA} mutiara.`);
    if (!ui.modeDaftar() && !ui.warga()) return [pengantar, ui.ajakanDaftar('Hanya warga yang bisa membuka pintunya.')];
    const tahan = belumSiap('Hanya warga yang bisa membuka pintunya.');
    if (tahan) return [pengantar, tahan];
    const jawaban = progres.gua;
    const pilihan = soal.baik.filter((s) => s.id !== ui.idMisi());
    const s = jawaban ? soal.baik.find((b) => b.id === jawaban.id) : pilihan[(nomorHari() * 7 + 3) % pilihan.length];
    if (!s || (u.sudahGua && !jawaban)) return [el('p', { kelas: 'tukang' }, 'Gua sudah kamu masuki hari ini. Besok teka-tekinya berganti.')];
    if (jawaban) return [hasilJawaban(s, jawaban, 'Pintunya terbuka', 'Pintunya buntu', 'hasil-gua'), el('p', { kelas: 'keterangan' }, 'Besok teka-tekinya berganti.')];
    return [
      pengantar,
      el('section', { kelas: 'soal' },
        el('p', {}, el('strong', {}, s.tanya)),
        el('div', { kelas: 'pilihan' }, s.pilihan.map((teks, i) => tombol(`pintu-${i}`, `Pintu ${i + 1}: ${teks}`, () => {
          const benar = i + 1 === s.jawaban;
          aksi('gua', { benar }, () => (benar ? `Benar! Kamu menemukan ${HADIAH_GUA} mutiara.` : 'Pintunya buntu. Coba lagi besok.'), () => progres.jawabLain('gua', s.id, i + 1, benar));
        }, { kelas: 'pilih' }))),
        el('p', { kelas: 'keterangan' }, 'Kamu hanya bisa memilih satu pintu setiap hari.')),
    ];
  }

  /* ---------- Yang dipakai ui.js ---------- */

  const tempatUmum = Object.fromEntries(TEMPAT_KERJA.map((t) => [t.id, { judul: t.nama, hanya3D: true, isi: () => isiTempat(t) }]));

  return {
    koin,
    sinkron,
    isiPasar,
    studiKasus,
    beliBarang: (b, pesan, setelah) => aksi('rumah', { id: b.id }, () => pesan, () => { progres.terimaBarang([b.id]); progres.pakai(b.id); setelah?.(); }),
    bukaRak(id) { rakPasar = id; },
    petikBuah: () => aksi('petik', {}, () => `Segar! Tenagamu bertambah ${TENAGA_BUAH}.`),
    get sudahBuah() { return u?.sudahBuah ?? false; },
    saatBuka(id) {
      gantiKe = null;
      baruDibeli = null;
      if (['pasar', 'lomba', 'papan'].includes(id)) segarkanLapak();
    },
    // Rumahnya dihapus atau perangkat ini memegang rumah lain. Sisa koin dibawa ke pendaftaran berikutnya.
    lupakan(bawaKoin) {
      if (bawaKoin) progres.aturKoin(koin());
      ingat(null);
      samakanKurir(null);
      tersetor = '';
      lomba = null;
    },
    async ulang() {
      const hasil = await tetangga.usaha('ulang', {});
      terima(hasil);
      tersetor = '';
    },
    panduan,
    // Alat admin: mengisi istana dengan perabot dan semua barang Pasar.
    dekorMewah: (setelah) => aksi('dekorMewah', {}, () => 'Istanamu siap. Masuk dan lihat isinya!', setelah),
    tulisStatus,
    mulaiKerja,
    hentikanKerja,
    get sedangBekerja() { return bekerjaDi !== null; },
    segarkanKerja: () => { if (!sedangAyun) gambarBilahKerja(); },
    antarPesanan,
    simpanTata,
    ambilUlang,
    get tata() { return u?.tata ?? []; },
    get siap() { return siap(); },
    ringkas() {
      if (!siap()) return null;
      return el('section', {},
        el('h3', {}, 'Rumah, kerja, dan lomba'),
        el('ul', {},
          baris('Kebutuhan rumah', `${kebutuhan().filter((k) => k.sudah).length} dari ${kebutuhan().length} terpenuhi · ${u.sudahRawat ? 'sudah dirawat' : 'belum dirawat'}`, tombol('ke-rawat-rumah', 'Lihat', () => ui.buka('rawat'), { sebut: 'Lihat kebutuhan rumah' })),
          baris(profesi() ? gelar() : 'Mulai bekerja', `Tenaga ${tenaga()} · ${kurir ? `sedang mengantar ke ${kurir.nama}` : `${u.sisaKurir ?? 0} pesanan kurir`}`, tombol('ke-kerja', 'Pilih', () => ui.buka('kerja'), { sebut: 'Pilih tempat kerja' })),
          lomba?.milikku && baris(`Lomba Blok ${lomba.milikku.nama}`, `${lomba.milikku.poin} dari ${lomba.milikku.target} poin minggu ini`, tombol('ke-lomba', 'Lihat', () => ui.buka('lomba'), { sebut: 'Lihat lomba blok' }))));
    },
    papan: () => lomba && el('section', {},
      el('h3', {}, 'Lomba blok'),
      lomba.juara.length > 0 && el('p', {}, 'Juara minggu lalu: ', el('strong', {}, lomba.juara.map((n) => `Blok ${n}`).join(' dan ')), '.'),
      tombol('baca-lomba', 'Lihat lomba minggu ini', () => ui.buka('lomba'), { kelas: 'pilih' })),
    panel: {
      rawat: { judul: 'Kebutuhan rumah', tempat: 'tokoh', khususWarga: true, isi: isiRawat },
      tas: { judul: 'Tas', tempat: 'tokoh', khususWarga: true, isi: isiTas },
      kerja: { judul: 'Tempat kerja', tempat: 'tokoh', isi: isiKerja },
      perabot: { judul: 'Perabot rumah', tempat: 'tokoh', khususWarga: true, isi: isiPerabot },
      ...tempatUmum,
      bengkel: { judul: 'Bengkel', isi: isiBengkel },
      lomba: { judul: 'Lomba Blok', tempat: 'papan', isi: isiLomba },
      gua: { judul: 'Gua Teka-teki', isi: isiGua },
      perahu: {
        judul: 'Perahu',
        hanya3D: true,
        isi: () => [
          el('p', { kelas: 'pengantar' }, 'Mau kembali ke desa?'),
          tombol('pulang-perahu', 'Naik perahu ke desa', () => ui.naikPerahu(), { kelas: 'utama lebar' }),
        ],
      },
    },
  };
}
