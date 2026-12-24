// waktu.js: jam desa. Satu hari di desa berlangsung 24 menit dan sama untuk semua orang.
// Ini waktu permainan, bukan jam sungguhan, jadi tidak dihubungkan dengan waktu salat.

import * as THREE from 'three';

export const MENIT_SEHARI = 24;
export const PILIHAN_WAKTU = [
  { id: 'otomatis', nama: 'Berganti sendiri' },
  { id: 'pagi', nama: 'Pagi', jam: 6.4 },
  { id: 'siang', nama: 'Siang', jam: 11 },
  { id: 'sore', nama: 'Sore', jam: 17.1 },
  { id: 'malam', nama: 'Malam', jam: 21 },
];

export const jamDesa = (kini = Date.now()) => ((kini / 60000 / MENIT_SEHARI) * 24) % 24;
export const bagianHari = (jam) => (jam < 5 || jam >= 18.5 ? 'malam' : jam < 9 ? 'pagi' : jam < 15.5 ? 'siang' : 'sore');

// Warna langit, laut, dan cahaya. "malam" adalah kuatnya lampu, dari 0 sampai 1.
const CORAK = {
  malam: { atas: '#0a1734', tengah: '#1c3561', ufuk: '#40598a', laut: '#4a6699', kubah: '#a9bdf0', tanah: '#4d5878', sinar: '#b9cbff', kuatKubah: 1.25, kuatSinar: 0.9, arah: [-14, 30, 14], malam: 1 },
  pagi: { atas: '#5a8dbd', tengah: '#e6c6bd', ufuk: '#ffdcab', laut: '#dcd6e6', kubah: '#e6e3f2', tanah: '#8f7a5c', sinar: '#ffd2a0', kuatKubah: 1.8, kuatSinar: 2.2, arah: [32, 15, 14], malam: 0.12 },
  siang: { atas: '#3f8fc6', tengah: '#a3d3e8', ufuk: '#e3f1e8', laut: '#ffffff', kubah: '#e2f0f8', tanah: '#8f8258', sinar: '#ffedc8', kuatKubah: 2.15, kuatSinar: 2.5, arah: [-16, 30, 16], malam: 0 },
  sore: { atas: '#43618f', tengah: '#dd9a78', ufuk: '#ffb766', laut: '#dfae9d', kubah: '#f0d3c4', tanah: '#8a6650', sinar: '#ff9c55', kuatKubah: 1.65, kuatSinar: 2.4, arah: [-34, 13, 14], malam: 0.3 },
};
// Jam tiap corak. Di antaranya warnanya bercampur perlahan.
const URUTAN = [[0, 'malam'], [4.6, 'malam'], [6.2, 'pagi'], [8.6, 'siang'], [15, 'siang'], [17.2, 'sore'], [18, 'sore'], [19.3, 'malam'], [24, 'malam']];

const WARNA = ['atas', 'tengah', 'ufuk', 'laut', 'kubah', 'tanah', 'sinar'];
const c1 = new THREE.Color();
export const hasil = Object.fromEntries(WARNA.map((n) => [n, new THREE.Color()]));

export function suasanaJam(jam) {
  let i = 0;
  while (i < URUTAN.length - 2 && jam >= URUTAN[i + 1][0]) i += 1;
  const [mulai, a] = URUTAN[i];
  const [akhir, b] = URUTAN[i + 1];
  const t = Math.min(1, Math.max(0, (jam - mulai) / (akhir - mulai)));
  const [dari, ke] = [CORAK[a], CORAK[b]];
  for (const n of WARNA) hasil[n].set(dari[n]).lerp(c1.set(ke[n]), t);
  for (const n of ['kuatKubah', 'kuatSinar', 'malam']) hasil[n] = dari[n] + (ke[n] - dari[n]) * t;
  hasil.arah = dari.arah.map((x, n) => x + (ke.arah[n] - x) * t);
  // Matahari terbit di timur dan terbenam di barat, di laut depan perkemahan.
  const s = ((jam - 6) / 12) * Math.PI;
  hasil.matahari = [Math.cos(s), Math.sin(s) * 0.4, -0.1];
  return hasil;
}
