// progres.js: menyimpan, membaca, dan mereset progres di HP pengunjung.
// Aturan utamanya: yang sudah didapat atau dibangun tidak pernah berkurang sendiri.

import { KOIN_SULIT } from './usaha.js';
import { JENIS_TOKOH, JUMLAH_BUNGA, KOIN_ARENA, KOIN_BUNGA, KOIN_KEGIATAN, KOIN_SAPA, PASAR, RUPA_AWAL, TAHAP_RUMAH, TAHAP_WARGA, TAMBAHAN, rapikanRagam, rapikanRupa } from './pilihan.js';

const KUNCI = 'desa-hijrah-progres-v1';
const POLA_TANGGAL = /^\d{4}-\d{2}-\d{2}$/;

const PERMAINAN = ['panah', 'kuda', 'renang'];

const kosong = () => ({
  cahaya: 0, // lentera yang menyala, dari sapaan harian
  sapaan: null, // tanggal terakhir menjawab "Sudah"
  bahan: 0, // bahan bangunan yang belum dipakai
  hadiah: 0, // nomor hadiah admin terakhir yang sudah diterima
  percepat: 0, // hadiah "selesaikan sekarang" yang belum dipakai
  rakitan: 0, // bahan rakitan Bengkel yang sudah masuk ke "bahan"
  koin: 0, // seluruh koin yang pernah didapat dari kegiatan. Sisa koinnya dihitung server.
  punya: [], // id barang yang sudah dibeli
  ragam: [], // id barang yang sedang dipakai rumah
  sapa: null, // tanggal terakhir mendapat koin dari menyapa
  arena: {}, // { panah, kuda, renang }: tanggal terakhir mendapat koin
  rekor: {}, // rekor sendiri di arena, tidak ditampilkan ke siapa pun
  bunga: null, // { tanggal, ada: [nomor bunga langka yang sudah ditemukan] }
  soal: null, // { tanggal, id, pilihan, benar }
  sulit: null, // jawaban studi kasus, bentuknya sama dengan soal
  gua: null, // jawaban teka-teki gua, bentuknya sama dengan soal
  kebun: { fase: 0, tanggal: null, panen: 0 }, // fase 0 kosong, 1 ditanam, 2 disiram
  bantu: null, // { tanggal, langkah }: 1 mencari, 2 mengantar, 3 selesai
  rumah: 0, // nomor tahap di TAHAP_RUMAH
  tambahan: [],
  bangun: null, // { id, tanggal }: selesai saat tanggalnya berganti
  rupa: null,
  dibuka: [], // id video yang pernah dibuka, tidak pernah dikirim ke mana pun
});

// Tanggal menurut jam HP, misalnya "2026-12-22". Sengaja bukan UTC.
export function tanggalLokal(waktu = new Date()) {
  const dua = (n) => String(n).padStart(2, '0');
  return `${waktu.getFullYear()}-${dua(waktu.getMonth() + 1)}-${dua(waktu.getDate())}`;
}

// Nomor urut hari, dipakai untuk mengganti soal, sapaan, dan permintaan warga.
export function nomorHari(waktu = new Date()) {
  return Math.floor(Date.UTC(waktu.getFullYear(), waktu.getMonth(), waktu.getDate()) / 86400000);
}

// Data rusak atau diubah orang tidak boleh membuat desa error. Dipakai juga oleh server.
export function rapikan(m) {
  const hasil = kosong();
  if (!m || typeof m !== 'object') return hasil;
  const bilangan = (n) => (Number.isSafeInteger(n) && n > 0 ? n : 0);
  const tanggal = (t) => (POLA_TANGGAL.test(t) ? t : null);
  const idSah = (id) => typeof id === 'string' && id.length <= 40;

  hasil.cahaya = bilangan(m.cahaya ?? m.total); // "total" dari versi pertama
  hasil.sapaan = tanggal(m.sapaan);
  hasil.bahan = bilangan(m.bahan);
  hasil.hadiah = bilangan(m.hadiah);
  hasil.percepat = bilangan(m.percepat);
  hasil.rakitan = bilangan(m.rakitan);
  hasil.koin = bilangan(m.koin);
  if (Array.isArray(m.punya)) hasil.punya = PASAR.map((b) => b.id).filter((id) => m.punya.includes(id));
  hasil.ragam = rapikanRagam(m.ragam).filter((id) => hasil.punya.includes(id));
  hasil.sapa = tanggal(m.sapa);
  for (const id of PERMAINAN) if (Number.isFinite(m.rekor?.[id]) && m.rekor[id] > 0 && m.rekor[id] < 10000) hasil.rekor[id] = m.rekor[id];
  for (const id of PERMAINAN) if (tanggal(m.arena?.[id])) hasil.arena[id] = m.arena[id];
  if (tanggal(m.bunga?.tanggal) && Array.isArray(m.bunga.ada)) {
    hasil.bunga = { tanggal: m.bunga.tanggal, ada: [...new Set(m.bunga.ada)].filter((n) => Number.isInteger(n) && n >= 0 && n < JUMLAH_BUNGA) };
  }
  for (const jenis of ['soal', 'sulit', 'gua']) {
    const s = m[jenis];
    if (tanggal(s?.tanggal)) hasil[jenis] = { tanggal: s.tanggal, id: idSah(s.id) ? s.id : null, pilihan: bilangan(s.pilihan), benar: s.benar === true };
  }
  if (Array.isArray(m.dibuka)) hasil.dibuka = m.dibuka.filter(idSah).slice(-500);
  if (m.kebun && typeof m.kebun === 'object') {
    hasil.kebun = { fase: Math.min(2, bilangan(m.kebun.fase)), tanggal: tanggal(m.kebun.tanggal), panen: bilangan(m.kebun.panen) };
  }
  if (tanggal(m.bantu?.tanggal)) hasil.bantu = { tanggal: m.bantu.tanggal, langkah: Math.min(3, bilangan(m.bantu.langkah)) };
  hasil.rumah = Math.min(TAHAP_RUMAH.length - 1, bilangan(m.rumah));
  if (Array.isArray(m.tambahan)) hasil.tambahan = TAMBAHAN.map((t) => t.id).filter((id) => m.tambahan.includes(id));
  const dikenal = m.bangun?.id === 'rumah' || TAMBAHAN.some((t) => t.id === m.bangun?.id);
  if (dikenal && tanggal(m.bangun.tanggal)) hasil.bangun = { id: m.bangun.id, tanggal: m.bangun.tanggal };
  if (JENIS_TOKOH.some((j) => j.id === m.rupa?.jenis)) hasil.rupa = rapikanRupa(m.rupa);
  return hasil;
}

// Bagian yang boleh dititipkan ke server bersama kode pemulihan.
// Sapaan ibadah, lentera, dan daftar tontonan tetap di perangkat pengunjung.
export function bagianTitipan(m) {
  const { cahaya, sapaan, dibuka, ...titipan } = rapikan(m);
  return titipan;
}

function bangunanSah({ rumah, tambahan, ragam }) {
  return {
    rumah: Math.max(0, Math.min(TAHAP_RUMAH.length - 1, rumah)),
    tambahan: TAMBAHAN.map((t) => t.id).filter((id) => tambahan.includes(id)),
    ragam: rapikanRagam(ragam),
  };
}

export function buatProgres() {
  let data = kosong();
  let bisaSimpan = true;

  try {
    data = rapikan(JSON.parse(localStorage.getItem(KUNCI)));
  } catch {
    // Isinya rusak, atau penyimpanan diblokir: mulai dari nol.
  }

  function simpan() {
    try {
      localStorage.setItem(KUNCI, JSON.stringify(data));
      bisaSimpan = true;
    } catch {
      bisaSimpan = false; // progres tetap berjalan sampai halaman ditutup
    }
  }
  simpan();

  const hariIni = (tanggal) => tanggal === tanggalLokal();
  const jawabanHariIni = (jenis) => (hariIni(data[jenis]?.tanggal) ? data[jenis] : null);
  const soalHariIni = () => jawabanHariIni('soal');
  const langkahBantu = () => (hariIni(data.bantu?.tanggal) ? data.bantu.langkah : 0);

  function beriHadiah() {
    data.bahan += 1;
    data.koin += KOIN_KEGIATAN;
  }

  // Nama dan harga bangunan. null kalau rumah sudah di tahap terakhir.
  function rincian(id) {
    if (id !== 'rumah') return TAMBAHAN.find((t) => t.id === id);
    return TAHAP_WARGA[data.rumah + 1] ?? null;
  }

  function selesaikan() {
    const { id } = data.bangun;
    const nama = rincian(id)?.nama ?? null;
    if (id === 'rumah') data.rumah = Math.max(data.rumah, Math.min(TAHAP_WARGA.length - 1, data.rumah + 1));
    else if (!data.tambahan.includes(id)) data.tambahan.push(id);
    data.bangun = null;
    simpan();
    return nama;
  }

  return {
    get cahaya() { return data.cahaya; },
    get bahan() { return data.bahan; },
    get koinTotal() { return data.koin; },
    get hadiah() { return data.hadiah; },
    get percepat() { return data.percepat; },
    get sulit() { return jawabanHariIni('sulit'); },
    get gua() { return jawabanHariIni('gua'); },
    get punya() { return data.punya; },
    get ragam() { return data.ragam; },
    get rumah() { return data.rumah; },
    get tambahan() { return data.tambahan; },
    get bangun() { return data.bangun?.id ?? null; },
    get bisaSimpan() { return bisaSimpan; },
    get rupa() { return data.rupa ?? RUPA_AWAL; },
    get sudahPilihRupa() { return data.rupa !== null; },
    get sapaanSudah() { return hariIni(data.sapaan); },
    get soal() { return soalHariIni(); },
    get langkahBantu() { return langkahBantu(); },
    get pernahMisi() { return data.soal !== null; },
    get dibuka() { return data.dibuka; },
    get titipan() { return bagianTitipan(data); },
    get kebun() {
      const { fase, tanggal, panen } = data.kebun;
      const sudah = hariIni(tanggal);
      // Seberapa besar tanaman terlihat: benih, tumbuh, lalu mekar esok harinya.
      const tampak = fase === 0 ? 0 : fase === 1 ? 0.35 : sudah ? 0.65 : 1;
      return { aksi: ['tanam', 'siram', 'panen'][fase], sudah, tampak, panen };
    },
    get kegiatanSelesai() {
      return Number(soalHariIni() !== null) + Number(hariIni(data.kebun.tanggal)) + Number(langkahBantu() === 3);
    },
    rincian,

    aturRupa(perubahan) {
      data.rupa = { ...(data.rupa ?? RUPA_AWAL), ...perubahan };
      simpan();
    },

    // Semua fungsi berikut mengembalikan false kalau hari ini sudah dilakukan.
    jawabSapaan() {
      if (hariIni(data.sapaan)) return false;
      data.sapaan = tanggalLokal();
      data.cahaya += 1;
      simpan();
      return true;
    },

    tandaiDibuka(id) {
      if (data.dibuka.includes(id)) return;
      data.dibuka.push(id);
      simpan();
    },

    // Isi dari kode pemulihan menggantikan rumah dan bahan di perangkat ini.
    pulihkan(titipan) {
      const { cahaya, sapaan, dibuka } = data;
      data = { ...rapikan(titipan), cahaya, sapaan, dibuka };
      simpan();
    },

    jawabSoal(id, pilihan, benar) {
      if (soalHariIni()) return false;
      data.soal = { tanggal: tanggalLokal(), id, pilihan, benar };
      if (benar) beriHadiah();
      simpan();
      return true;
    },

    // Studi kasus dan teka-teki gua, masing-masing sekali sehari.
    jawabLain(jenis, id, pilihan, benar) {
      if (jawabanHariIni(jenis)) return false;
      data[jenis] = { tanggal: tanggalLokal(), id, pilihan, benar };
      if (jenis === 'sulit' && benar) data.koin += KOIN_SULIT;
      simpan();
      return true;
    },

    rawatKebun() {
      const k = data.kebun;
      if (hariIni(k.tanggal)) return false;
      if (k.fase === 2) k.panen += 1;
      k.fase = (k.fase + 1) % 3;
      k.tanggal = tanggalLokal();
      beriHadiah();
      simpan();
      return true;
    },

    majuBantu(langkah) {
      if (langkah <= langkahBantu()) return false;
      data.bantu = { tanggal: tanggalLokal(), langkah };
      if (langkah === 3) beriHadiah();
      simpan();
      return true;
    },

    // Hadiah dari admin. Nomornya diingat supaya bahannya tidak masuk dua kali. Koin dan barangnya dihitung server.
    terimaHadiah(daftar) {
      const baru = daftar.filter((h) => h.id > data.hadiah);
      if (!baru.length) return baru;
      for (const h of baru) {
        data.bahan += Number.isSafeInteger(h.bahan) && h.bahan > 0 ? h.bahan : 0;
        if (h.percepat === true) data.percepat += 1;
      }
      data.hadiah = Math.max(...baru.map((h) => h.id));
      simpan();
      return baru;
    },

    // Server mencatat jumlah seluruh rakitan. Yang belum pernah masuk ditambahkan ke bahan, jadi tidak bisa dobel.
    terimaRakitan(total) {
      if (!Number.isSafeInteger(total) || total === data.rakitan) return;
      data.bahan += Math.max(0, total - data.rakitan);
      data.rakitan = total;
      simpan();
    },

    // Koin dari menyapa warga yang sedang online, sekali sehari.
    hadiahSapa() {
      if (hariIni(data.sapa)) return false;
      data.sapa = tanggalLokal();
      data.koin += KOIN_SAPA;
      simpan();
      return true;
    },

    // Koin dari Lapangan Panahan, Lintasan Kuda, dan lomba renang, masing-masing sekali sehari.
    hadiahArena(id) {
      if (hariIni(data.arena[id])) return false;
      data.arena[id] = tanggalLokal();
      data.koin += KOIN_ARENA;
      simpan();
      return true;
    },
    get rekor() { return data.rekor; },
    // Panahan: makin besar makin baik. Yang lain: makin cepat makin baik.
    catatRekor(id, nilai) {
      const lama = data.rekor[id];
      if (nilai <= 0 || (lama !== undefined && (id === 'panah' ? nilai <= lama : nilai >= lama))) return false;
      data.rekor[id] = nilai;
      simpan();
      return true;
    },
    arenaSudah: (id) => hariIni(data.arena[id]),

    get bunga() { return hariIni(data.bunga?.tanggal) ? data.bunga.ada : []; },
    petikBunga(nomor) {
      const ada = hariIni(data.bunga?.tanggal) ? data.bunga.ada : [];
      if (ada.includes(nomor)) return false;
      data.bunga = { tanggal: tanggalLokal(), ada: [...ada, nomor] };
      if (data.bunga.ada.length === JUMLAH_BUNGA) data.koin += KOIN_BUNGA;
      simpan();
      return true;
    },

    aturKoin(n) {
      data.koin = n;
      simpan();
    },

    // Barang yang sudah dibayar di server. Mengembalikan true kalau ada yang baru.
    terimaBarang(daftar) {
      const baru = daftar.filter((id) => !data.punya.includes(id) && PASAR.some((b) => b.id === id));
      if (!baru.length) return false;
      data.punya.push(...baru);
      simpan();
      return true;
    },

    // Memasang barang yang sudah dibeli. Dinding atau atap yang lama otomatis disimpan.
    pakai(id) {
      const b = PASAR.find((d) => d.id === id);
      if (!b || !data.punya.includes(id)) return;
      const lain = data.ragam.filter((i) => b.jenis === 'hiasan' || PASAR.find((d) => d.id === i).jenis !== b.jenis);
      data.ragam = rapikanRagam([...lain, id]);
      simpan();
    },

    simpanBarang(id) {
      data.ragam = data.ragam.filter((i) => i !== id);
      simpan();
    },

    mulaiBangun(id) {
      const b = rincian(id);
      if (!b || data.bangun || data.bahan < b.bahan) return false;
      if (id !== 'rumah' && (data.tambahan.includes(id) || data.rumah < b.syarat)) return false;
      data.bahan -= b.bahan;
      data.bangun = { id, tanggal: tanggalLokal() };
      simpan();
      return true;
    },

    // Dipanggil saat desa dibuka. Mengembalikan nama bangunan yang baru jadi, atau null.
    terimaBangunan() {
      if (!data.bangun || hariIni(data.bangun.tanggal)) return null;
      return selesaikan();
    },

    // Menyelesaikan bangunan sekarang juga. Warga memakai satu hadiah percepat, admin gratis.
    percepatBangunan(gratis) {
      if (!data.bangun || (!gratis && !data.percepat)) return null;
      if (!gratis) data.percepat -= 1;
      return selesaikan();
    },

    // Alat admin: mengganti tahap rumah dan memasang pelengkap tanpa bahan.
    aturBangunan({ rumah = data.rumah, tambahan = data.tambahan, ragam = data.ragam }) {
      data = { ...data, ...bangunanSah({ rumah, tambahan, ragam }) };
      if (data.bangun && (data.bangun.id === 'rumah' ? rumah >= TAHAP_WARGA.length - 1 : data.tambahan.includes(data.bangun.id))) data.bangun = null;
      simpan();
    },

    reset() {
      data = { ...kosong(), hadiah: data.hadiah };
      simpan();
    },
  };
}