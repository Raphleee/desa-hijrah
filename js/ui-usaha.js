// ui-usaha.js: menu profesi, gudang, lapak warga, lomba blok, studi kasus, dan gua teka-teki.
// Koin dan barang dihitung server. Di sini hanya ditampilkan dan diingat salinannya.

import { nomorHari, tanggalLokal } from './progres.js';
import {
  BONUS_KURIR, ISI_PAKET, KURIR_SEHARI, MAKS_PERABOT, PERABOT, TINGKAT, UPAH_KURIR, tingkatDari,
  BARANG, BIAYA_GANTI_PROFESI, HADIAH_GUA, HADIAH_JUARA, HADIAH_TARGET, HARI_LAPAK, KOIN_SULIT, MAKS_HARGA, MAKS_JUMLAH, MAKS_LAPAK, MAKS_SETOR,
  POIN, PROFESI, RESEP, RUMAH_LOMBA, TEMPAT_KERJA, TENAGA_BEKAL, TENAGA_HARIAN, barang,
} from './usaha.js';

const KUNCI = 'desa-hijrah-usaha-v1';
const KUNCI_LANGKAH = 'desa-hijrah-langkah-v1';
const RAK_PASAR = [['rumah', 'Barang rumah'], ['lapak', 'Lapak warga'], ['pedagang', 'Pedagang desa']];
export const KOTAK_LAPAK = ['jumlah-lapak', 'harga-lapak'];
export const PANEL_USAHA = ['kerja', 'perabot', 'bengkel', 'lomba', 'gua', 'pasar', 'papan', 'kegiatan', 'desaku', 'cerita', ...TEMPAT_KERJA.map((t) => t.id)];

export function buatUiUsaha({ el, progres, tetangga, dunia, soal, soalSulit, ui }) {
  let u = null; // salinan terakhir dari server
  let lapak = [];
  let lomba = null;
  let kurir = null; // pesanan yang sedang diantar: { ke, nama, isi, mulai, batas }
  let tersetor = ''; // tanda isi terakhir yang sudah dikabarkan
  let antre = null;
  let rakPasar = 'rumah';
  let gantiKe = null; // profesi yang menunggu persetujuan
  const titipan = { barang: '', jumlah: '1', harga: '' };

  try {
    const m = JSON.parse(localStorage.getItem(KUNCI));
    if (m && Number.isSafeInteger(m.koin) && Number.isSafeInteger(m.disetor) && m.gudang && typeof m.gudang === 'object') u = m;
  } catch { /* rusak atau diblokir: diambil lagi dari server */ }

  // Panduan warga baru. Yang sudah pernah dilakukan tidak muncul lagi, walau barangnya sudah terjual.
  const LANGKAH = [
    { id: 'misi', judul: 'Jawab misi cerita', guna: 'Jawaban benar memberi bahan rumah dan koin.', tombol: 'Ke Rumah Cerita', ke: 'cerita', beres: () => progres.pernahMisi },
    { id: 'profesi', judul: 'Pilih profesi', guna: 'Hasil kerjamu lebih banyak di tempat profesimu.', tombol: 'Ke Bengkel', ke: 'bengkel', beres: () => Boolean(u?.profesi) },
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
  const profesi = () => PROFESI.find((p) => p.id === u?.profesi) ?? null;
  const siap = () => tetangga.status === 'buka' && Boolean(ui.warga()) && u !== null;

  function terima(hasil) {
    if (hasil.usaha) {
      ingat(hasil.usaha);
      progres.terimaBarang(hasil.usaha.punya);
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
          ui.modeDaftar() ? tombol('antar-pesanan', 'Antarkan', antarPesanan) : tombol('ke-pesanan', 'Datangi', () => { ui.lihatBlokku(kurir.ke); ui.datangi(kurir.ke); }),
          tombol('batal-antar', 'Batalkan', () => aksi('batalAntar', {}, () => 'Pesanan dikembalikan ke Pasar.'), { kelas: 'pilih' })));
    }
    const sisa = u.sisaKurir ?? KURIR_SEHARI;
    return el('section', {},
      el('h3', {}, 'Kurir desa'),
      el('p', {}, `Antar pesanan ke rumah warga. Upahnya ${UPAH_KURIR} koin, ditambah ${BONUS_KURIR} kalau cepat. Tidak memakai tenaga.`),
      tombol('ambil-pesanan', sisa ? `Ambil pesanan (sisa ${sisa})` : 'Pesanan hari ini habis', () => aksi('pesanan', {}, () => `Antar ${kurir.isi} ke ${kurir.nama}. Ikuti papan kuning.`, () => {
        ui.lihatBlokku(kurir.ke);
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
      el('p', { kelas: 'pengantar' }, 'Kamu punya ', el('strong', {}, `${koin()} koin`), '. Perabot kayu dan besi dibuat dari isi gudangmu.'),
      simpanan.length > 0 && el('section', {},
        el('h3', {}, 'Belum dipasang'),
        el('ul', {}, simpanan.map((p) => baris(`${p.nama} × ${sisa(p.id)}`, null,
          ui.isiRuang() && tombol(`pasang-${p.id}`, 'Pasang', () => ui.pasangPerabot(p.id, p.nama), { sebut: `Pasang ${p.nama}` })))),
        !ui.isiRuang() && !ui.modeDaftar() && el('p', { kelas: 'keterangan' }, 'Masuk ke rumahmu untuk memasangnya.')),
      el('section', {},
        el('h3', {}, 'Tambah perabot'),
        penuh && el('p', { kelas: 'keterangan' }, `Paling banyak ${MAKS_PERABOT} perabot.`),
        el('ul', {}, PERABOT.map((p) => {
          const terkunci = progres.rumah < (p.syarat ?? 0);
          const cukup = p.bahan ? Object.entries(p.bahan).every(([id, n]) => punya(id) >= n) : koin() >= p.harga;
          const biaya = p.bahan ? tulisBahan(p.bahan) : `${p.harga} koin`;
          return baris(p.nama, terkunci ? `${biaya} · ${ui.namaTahap(p.syarat)} dulu` : biaya,
            !terkunci && tombol(`perabot-${p.id}`, p.bahan ? 'Buat' : 'Beli', () => aksi('perabot', { id: p.id }, () => `${p.nama} siap dipasang.`), { mati: !cukup || penuh, sebut: `${p.bahan ? 'Buat' : 'Beli'} ${p.nama}, ${biaya}` }));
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
    if (!siap()) return el('p', { kelas: 'tukang' }, tetangga.status === 'memuat' ? 'Sedang membuka gudangmu…' : 'Gudang sedang istirahat karena server desa mati. Coba lagi nanti.');
    return null;
  }

  function batangTenaga() {
    const penuh = TENAGA_HARIAN + (u?.sudahBekal ? TENAGA_BEKAL : 0);
    return el('div', { kelas: 'kemajuan' },
      el('p', {}, el('strong', {}, 'Tenaga'), ` ${tenaga()} dari ${penuh}`),
      el('progress', { max: penuh, value: tenaga(), 'aria-label': 'Tenaga hari ini' }));
  }

  const tulisBahan = (bahan) => Object.entries(bahan).map(([id, n]) => `${n} ${barang(id).nama.toLowerCase()}`).join(' + ');

  function tombolBekal() {
    if (!punya('bekal') || u.sudahBekal) return null;
    return tombol('makan-bekal', `Makan bekal, +${TENAGA_BEKAL} tenaga`, () => aksi('bekal', {}, () => `Tenagamu bertambah ${TENAGA_BEKAL}.`), { kelas: 'pilih' });
  }

  /* ---------- Tempat kerja ---------- */

  const tenang = window.matchMedia('(prefers-reduced-motion: reduce)');

  // Penunjuk yang bergerak. Menekan saat di tengah menambah satu hasil.
  function tombolKerja(t) {
    const adaBonus = t.tenaga === 1;
    const kurang = tenaga() < t.tenaga;
    const jarum = el('span', { kelas: 'jarum' });
    const bergerak = adaBonus && !tenang.matches && !kurang && !ui.modeDaftar() && jarum.animate;
    const gerak = bergerak ? jarum.animate([{ left: '0%' }, { left: '100%' }], { duration: 850, iterations: Infinity, direction: 'alternate' }) : null;
    const kerja = () => {
      const letak = gerak ? gerak.effect.getComputedTiming().progress : 0.5; // tanpa gerak selalu dianggap pas
      gerak?.pause();
      const pas = adaBonus && Math.abs(letak - 0.5) <= 0.13;
      aksi('kerja', { tempat: t.id, pas }, (h) => `${gerak && pas ? 'Pas! ' : ''}Kamu mendapat ${h.dapat} ${barang(t.hasil).nama.toLowerCase()}.`);
    };
    return el('section', {},
      gerak && el('div', { kelas: 'sasaran', 'aria-hidden': 'true' }, el('span', { kelas: 'tengah' }), jarum),
      gerak && el('p', { kelas: 'keterangan' }, 'Tekan saat garisnya di bagian hijau untuk 1 hasil tambahan.'),
      tombol(`kerja-${t.id}`, kurang ? 'Tenaga belum cukup' : `${t.aksi}, ${t.tenaga} tenaga`, kerja, { kelas: 'utama lebar', mati: kurang }));
  }

  function isiTempat(t) {
    const p = profesi();
    const cocok = p?.tempat.includes(t.id);
    const pemilik = PROFESI.find((d) => d.tempat.includes(t.id));
    return [
      t.id === 'dermaga' && el('section', { kelas: 'tukang' },
        el('p', {}, 'Perahu siap mengantarmu ke Pulau Jelajah. Di sana ada Pantai Mutiara dan Gua Teka-teki.'),
        tombol('naik-perahu', 'Naik perahu', () => ui.naikPerahu())),
      ...(belumSiap(`Warga bisa ${t.aksi.toLowerCase()} di sini, lalu mengolah dan menjual hasilnya.`) ? [belumSiap(`Warga bisa ${t.aksi.toLowerCase()} di sini, lalu mengolah dan menjual hasilnya.`)] : [
        batangTenaga(),
        cocok && batangKeahlian(),
        tombolKerja(t),
        el('p', {}, `Di gudangmu ada ${punya(t.hasil)} ${barang(t.hasil).nama.toLowerCase()}.`),
        u.perkakas > 0 && t.tenaga === 1 && el('p', { kelas: 'keterangan' }, `Perkakasmu menambah 1 hasil, masih bisa dipakai ${u.perkakas} kali.`),
        el('p', { kelas: 'keterangan' }, cocok ? `Kamu ${p.nama.toLowerCase()}, jadi hasilmu di sini lebih banyak.` : `${pemilik.nama} mendapat hasil lebih banyak di sini.${p ? '' : ' Pilih profesimu di Bengkel.'}`),
        tombolBekal(),
        !ui.modeDaftar() && tombol('ke-bengkel', 'Olah di Bengkel', () => ui.datangi('bengkel'), { kelas: 'tombol-teks' }),
      ]),
    ];
  }

  function isiKerja() {
    const tahan = belumSiap('Warga bisa bekerja, mengolah hasilnya, lalu menjualnya di Pasar.');
    if (tahan) return [tahan];
    return [
      el('p', { kelas: 'pengantar' }, profesi() ? `Profesimu ${profesi().nama.toLowerCase()}. Semua tempat boleh didatangi, tetapi hasil terbanyak ada di tempat profesimu.` : 'Pilih profesi di Bengkel dulu supaya hasilmu lebih banyak.'),
      batangTenaga(),
      tombolBekal(),
      el('ul', {}, TEMPAT_KERJA.map((t) => baris(t.nama, `${barang(t.hasil).nama} · ${t.tenaga} tenaga${profesi()?.tempat.includes(t.id) ? ' · profesimu' : ''}`,
        ui.modeDaftar()
          ? tombol(`kerja-${t.id}`, t.aksi, () => aksi('kerja', { tempat: t.id, pas: false }, (h) => `Kamu mendapat ${h.dapat} ${barang(t.hasil).nama.toLowerCase()}.`), { mati: tenaga() < t.tenaga })
          : tombol(`ke-${t.id}`, 'Datangi', () => ui.datangi(t.id), { sebut: `Datangi ${t.nama}` })))),
      !ui.modeDaftar() && tombol('ke-bengkel', profesi() ? 'Ke Bengkel' : 'Pilih profesi di Bengkel', () => ui.datangi('bengkel'), { kelas: 'utama lebar' }),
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
      if (kini) {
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
        el('p', {}, `Ganti menjadi ${baru.nama.toLowerCase()} dengan ${BIAYA_GANTI_PROFESI} koin? Barang di gudangmu tetap ada.`),
        tombol('ya-profesi', 'Ya, ganti', () => aksi('profesi', { id: baru.id }, () => `Sekarang kamu ${baru.nama.toLowerCase()}.`, () => { gantiKe = null; }), { mati: koin() < BIAYA_GANTI_PROFESI }),
        tombol('batal-profesi', 'Tidak jadi', () => { gantiKe = null; ui.gambar(`profesi-${kini.id}`); }, { kelas: 'batal' })));
  }

  function daftarResep() {
    const milik = RESEP.filter((r) => r.profesi === u.profesi);
    if (!milik.length) return null;
    return el('section', {},
      el('h3', {}, 'Buat barang'),
      el('ul', {}, milik.map((r) => {
        const b = barang(r.hasil);
        const bisa = Math.min(MAKS_JUMLAH, ...Object.entries(r.bahan).map(([id, n]) => Math.floor(punya(id) / n)));
        const buat = (n) => aksi('olah', { hasil: r.hasil, jumlah: n }, () => `${n} ${b.nama.toLowerCase()} selesai dibuat.`);
        return baris(b.nama, `Butuh ${tulisBahan(r.bahan)}`,
          tombol(`olah-${b.id}`, 'Buat 1', () => buat(1), { mati: bisa < 1, sebut: `Buat 1 ${b.nama}` }),
          bisa > 1 && tombol(`olah-semua-${b.id}`, `Buat ${bisa}`, () => buat(bisa), { kelas: 'pilih', sebut: `Buat ${bisa} ${b.nama}` }));
      })),
      el('p', { kelas: 'keterangan' }, 'Bahan dari profesi lain bisa dibeli di Lapak warga atau Pedagang desa.'));
  }

  function daftarGudang() {
    const isi = BARANG.filter((b) => punya(b.id));
    return el('section', {},
      el('h3', {}, 'Gudangmu'),
      isi.length ? el('ul', {}, isi.map((b) => baris(`${b.nama} × ${punya(b.id)}`, b.guna,
        b.id === 'bekal' && !u.sudahBekal && tombol('pakai-bekal', 'Makan', () => aksi('bekal', {}, () => `Tenagamu bertambah ${TENAGA_BEKAL}.`), { sebut: 'Makan bekal' }),
        b.id === 'perkakas' && tombol('pakai-perkakas', 'Pakai', () => aksi('perkakas', {}, (h) => `Perkakas siap dipakai ${h.usaha.perkakas} kali.`), { sebut: 'Pakai perkakas' }),
        b.hiasan && !progres.punya.includes(b.id) && tombol(`hias-${b.id}`, 'Pasang', () => aksi('rumah', { id: b.id }, () => `${b.nama} terpasang di rumahmu.`, () => progres.pakai(b.id)), { sebut: `Pasang ${b.nama} di rumah` }))))
        : el('p', { kelas: 'keterangan' }, 'Masih kosong. Bekerja dulu di sawah, dermaga, hutan, atau tambang.'));
  }

  function isiBengkel() {
    const tahan = belumSiap('Warga bisa memilih profesi dan membuat barang di sini.');
    if (tahan) return [tahan];
    return [
      !profesi() && el('p', { kelas: 'pengantar' }, 'Tiap profesi membuat barang yang berbeda, jadi warga saling membutuhkan. Memilih pertama kali gratis.'),
      !profesi() && pilihProfesi(),
      batangKeahlian(),
      daftarResep(),
      daftarGudang(),
      profesi() && pilihProfesi(),
      !ui.modeDaftar() && tombol('ke-pasar', 'Jual di Pasar', () => { rakPasar = 'lapak'; ui.datangi('pasar'); }, { kelas: 'utama lebar' }),
    ];
  }

  /* ---------- Pasar: lapak warga dan pedagang desa ---------- */

  function isiLapak() {
    const terlihat = tetangga.status === 'buka';
    const beli = (l, n) => aksi('ambil', { id: l.id, jumlah: n, harga: l.harga }, () => `Kamu membeli ${n} ${barang(l.barang).nama.toLowerCase()} dari ${l.penjual}.`);
    const daftar = lapak.filter((l) => barang(l.barang));
    return [
      el('p', { kelas: 'pengantar' }, 'Barang buatan warga, dengan harga dari penjualnya.'),
      !terlihat && el('p', { kelas: 'tukang' }, 'Lapak sedang tutup karena server desa mati.'),
      terlihat && (daftar.length ? el('ul', {}, daftar.map((l) => {
        const b = barang(l.barang);
        const total = l.harga * l.jumlah;
        return baris(`${b.nama} × ${l.jumlah}`, `${l.harga} koin per buah · ${l.milikku ? 'titipanmu' : l.penjual}`,
          l.milikku && tombol(`tarik-${l.id}`, 'Tarik', () => aksi('tarik', { id: l.id }, () => `${b.nama} kembali ke gudangmu.`), { kelas: 'pilih', sebut: `Tarik ${b.nama}` }),
          siap() && !l.milikku && tombol(`ambil-${l.id}`, 'Beli 1', () => beli(l, 1), { mati: koin() < l.harga, sebut: `Beli 1 ${b.nama}, ${l.harga} koin` }),
          siap() && !l.milikku && l.jumlah > 1 && koin() >= total && tombol(`ambil-semua-${l.id}`, `Semua, ${total}`, () => beli(l, l.jumlah), { kelas: 'pilih', sebut: `Beli semua ${b.nama}, ${total} koin` }));
      })) : el('p', { kelas: 'keterangan' }, 'Belum ada yang berjualan. Jadilah yang pertama!')),
      siap() ? formulirLapak() : !ui.warga() && ui.ajakanDaftar('Warga bisa ikut berjualan dan berbelanja di lapak.'),
    ];
  }

  function formulirLapak() {
    const isi = BARANG.filter((b) => punya(b.id));
    if (!isi.length) return el('p', { kelas: 'keterangan' }, 'Gudangmu kosong, jadi belum ada yang bisa dijual.');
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
      el('p', { kelas: 'keterangan' }, `Pedagang desa membelinya ${saran} koin${barang(titipan.barang).jual ? ` dan menjualnya ${barang(titipan.barang).jual} koin` : ''}. Paling banyak ${MAKS_LAPAK} titipan. Yang tidak laku dalam ${HARI_LAPAK} hari kembali ke gudangmu.`),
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
      el('p', { kelas: 'pengantar' }, 'Pedagang selalu ada, tetapi harganya pas-pasan. Berdagang dengan warga lebih menguntungkan.'),
      el('section', {},
        el('h3', {}, 'Jual barangmu'),
        isi.length ? el('ul', {}, isi.map((b) => {
          const n = Math.min(MAKS_JUMLAH, punya(b.id));
          return baris(`${b.nama} × ${punya(b.id)}`, `${b.beli} koin per buah`,
            tombol(`jual-${b.id}`, 'Jual 1', () => jual(b, 1), { sebut: `Jual 1 ${b.nama}, ${b.beli} koin` }),
            n > 1 && tombol(`jual-semua-${b.id}`, `Jual ${n}`, () => jual(b, n), { kelas: 'pilih', sebut: `Jual ${n} ${b.nama}, ${b.beli * n} koin` }));
        })) : el('p', { kelas: 'keterangan' }, 'Gudangmu masih kosong.')),
      el('section', {},
        el('h3', {}, 'Beli bahan'),
        el('ul', {}, BARANG.filter((b) => b.jual).map((b) => baris(b.nama, `${b.jual} koin`,
          tombol(`belanja-${b.id}`, 'Beli 1', () => aksi('belanja', { barang: b.id, jumlah: 1 }, () => `Kamu membeli 1 ${b.nama.toLowerCase()}.`), { mati: koin() < b.jual, sebut: `Beli 1 ${b.nama}, ${b.jual} koin` }))))),
    ];
  }

  function isiPasar(barangRumah) {
    return [
      ui.warga() && el('p', { kelas: 'pengantar' }, 'Kamu punya ', el('strong', {}, `${koin()} koin`), '.'),
      el('div', { kelas: 'pilihan tiga', role: 'group', 'aria-label': 'Bagian Pasar' }, RAK_PASAR.map(([id, nama]) => el('button', {
        type: 'button', kelas: 'pilih', id: `pasar-${id}`, 'aria-pressed': String(rakPasar === id), klik: () => { rakPasar = id; ui.gambar(`pasar-${id}`); },
      }, nama))),
      ...({ rumah: barangRumah, lapak: isiLapak, pedagang: isiPedagang }[rakPasar]()),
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
          : el('p', {}, 'Belum ada beras, ikan asin, papan, atau besi di gudangmu.')),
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
    beliBarang: (b, pesan) => aksi('rumah', { id: b.id }, () => pesan, () => { progres.terimaBarang([b.id]); progres.pakai(b.id); }),
    saatBuka(id) {
      gantiKe = null;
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
    antarPesanan,
    simpanTata,
    ambilUlang,
    get tata() { return u?.tata ?? []; },
    get siap() { return siap(); },
    ringkas() {
      if (!siap()) return null;
      return el('section', {},
        el('h3', {}, 'Kerja dan lomba'),
        el('ul', {},
          baris(profesi() ? gelar() : 'Mulai bekerja', `Tenaga ${tenaga()} · ${kurir ? `sedang mengantar ke ${kurir.nama}` : `${u.sisaKurir ?? 0} pesanan kurir`}`, tombol('ke-kerja', 'Pilih', () => ui.buka('kerja'), { sebut: 'Pilih tempat kerja' })),
          lomba?.milikku && baris(`Lomba Blok ${lomba.milikku.nama}`, `${lomba.milikku.poin} dari ${lomba.milikku.target} poin minggu ini`, tombol('ke-lomba', 'Lihat', () => ui.buka('lomba'), { sebut: 'Lihat lomba blok' }))));
    },
    papan: () => lomba && el('section', {},
      el('h3', {}, 'Lomba blok'),
      lomba.juara.length > 0 && el('p', {}, 'Juara minggu lalu: ', el('strong', {}, lomba.juara.map((n) => `Blok ${n}`).join(' dan ')), '.'),
      !ui.modeDaftar() && tombol('baca-lomba', 'Lihat lomba minggu ini', () => ui.buka('lomba'), { kelas: 'pilih' })),
    panel: {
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
