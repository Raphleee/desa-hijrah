// merek.js: tanda pengenal channel di dalam desa. Satu gambar dipakai semua papan nama, bis, dan halte.
// Nama channel dan slogannya diambil dari data/konfigurasi.json.
// Papan selalu dipasang tegak dan tinggi, tidak pernah di lantai atau benda yang diinjak.

import * as THREE from 'three';

export const WARNA_MEREK = { biru: '#0f1f3d', emas: '#e0a534', krem: '#fff6df' };

const LEBAR = 1024;
const TINGGI = 1024;
// Letak tiap gambar pada kanvas: x, y, lebar, tinggi.
const BAGIAN = {
  nama: [0, 0, 1024, 160], // logo dan nama, untuk papan panjang
  besar: [0, 176, 1024, 512], // papan reklame
  bundar: [0, 704, 256, 256], // logo saja
};
const HURUF = '"Segoe UI", Roboto, system-ui, sans-serif';

// Logo: buku terbuka dengan balon cerita di atasnya. r adalah jari-jari lingkarannya.
function logo(c, x, y, r) {
  const { biru, emas, krem } = WARNA_MEREK;
  c.save();
  c.translate(x, y);
  c.scale(r / 100, r / 100);
  c.lineJoin = 'round';
  c.lineCap = 'round';
  c.fillStyle = biru;
  c.beginPath(); c.arc(0, 0, 100, 0, Math.PI * 2); c.fill();
  c.strokeStyle = krem;
  c.lineWidth = 6;
  c.beginPath(); c.arc(0, 0, 90, 0, Math.PI * 2); c.stroke();
  for (const s of [-1, 1]) { // dua halaman
    c.fillStyle = krem;
    c.strokeStyle = emas;
    c.lineWidth = 7;
    c.beginPath();
    c.moveTo(0, 52);
    c.bezierCurveTo(s * 18, 34, s * 42, 34, s * 62, 42);
    c.lineTo(s * 52, 2);
    c.bezierCurveTo(s * 34, -4, s * 14, 0, 0, 16);
    c.closePath();
    c.fill();
    c.stroke();
  }
  c.fillStyle = biru;
  c.strokeStyle = emas;
  c.lineWidth = 8;
  c.beginPath();
  c.moveTo(-12, -8);
  c.bezierCurveTo(-60, -12, -56, -66, 0, -66);
  c.bezierCurveTo(56, -66, 58, -8, 8, -8);
  c.quadraticCurveTo(0, 6, -16, 10);
  c.quadraticCurveTo(-8, 0, -12, -8);
  c.closePath();
  c.fill();
  c.stroke();
  c.restore();
}

// Menulis satu baris, mengecil sendiri kalau namanya panjang.
function tulis(c, teks, x, y, besar, lebarMaks, tebal = 900) {
  let ukuran = besar;
  do {
    c.font = `${tebal} ${ukuran}px ${HURUF}`;
    ukuran -= 2;
  } while (c.measureText(teks).width > lebarMaks && ukuran > 16);
  c.fillText(teks, x, y);
}

export function buatMerek() {
  const kanvas = document.createElement('canvas');
  kanvas.width = LEBAR;
  kanvas.height = TINGGI;
  const tekstur = new THREE.CanvasTexture(kanvas);
  tekstur.colorSpace = THREE.SRGBColorSpace;
  tekstur.anisotropy = 4;
  const bahan = new THREE.MeshBasicMaterial({ map: tekstur }); // tetap terbaca saat malam

  function gambar({ nama, slogan = '', akun = '' }) {
    const { biru, emas, krem } = WARNA_MEREK;
    const c = kanvas.getContext('2d');
    c.textBaseline = 'middle';
    c.fillStyle = biru;
    c.fillRect(0, 0, LEBAR, TINGGI);

    const bingkai = ([x, y, l, t], tebal) => {
      c.strokeStyle = emas;
      c.lineWidth = tebal;
      c.strokeRect(x + tebal / 2, y + tebal / 2, l - tebal, t - tebal);
    };
    bingkai(BAGIAN.nama, 10);
    logo(c, 92, 80, 62);
    c.fillStyle = krem;
    c.textAlign = 'center';
    tulis(c, nama, 582, 84, 112, 820);

    const [, y] = BAGIAN.besar;
    bingkai(BAGIAN.besar, 14);
    logo(c, 190, y + 205, 142);
    c.textAlign = 'left';
    c.fillStyle = krem;
    const kata = nama.split(' ');
    const tengah = Math.ceil(kata.length / 2);
    const baris = [kata.slice(0, tengah).join(' '), kata.slice(tengah).join(' ')].filter(Boolean);
    baris.forEach((b, i) => tulis(c, b, 372, y + (baris.length > 1 ? 130 + i * 134 : 200), 142, 610));
    c.fillStyle = emas;
    c.fillRect(40, y + 366, 944, 8);
    c.textAlign = 'center';
    tulis(c, slogan || akun, 512, y + 412, 44, 930, 700);
    if (slogan && akun) {
      c.fillStyle = krem;
      tulis(c, `YouTube ${akun}`, 512, y + 464, 38, 930, 600);
    }
    logo(c, 128, BAGIAN.bundar[1] + 128, 126);
    tekstur.needsUpdate = true;
  }

  // Bidang bergambar. Tingginya mengikuti perbandingan gambarnya.
  function bidang(jenis, lebar) {
    const [x, y, l, t] = BAGIAN[jenis];
    const g = (jenis === 'bundar' ? new THREE.CircleGeometry(lebar / 2, 24) : new THREE.PlaneGeometry(lebar, (lebar * t) / l)).toNonIndexed();
    const uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (x + uv.getX(i) * l) / LEBAR, 1 - (y + (1 - uv.getY(i)) * t) / TINGGI);
    return g;
  }

  // daftar: { jenis, lebar, x, y, z, putar, rebah }. "putar" arah hadapnya, "rebah" condongnya ke belakang.
  // asal: letak dan putaran benda yang ditempeli.
  function papan(daftar, asal = {}) {
    const induk = new THREE.Matrix4().makeRotationY(asal.putar ?? 0).setPosition(asal.x ?? 0, 0, asal.z ?? 0);
    const posisi = [];
    const uv = [];
    for (const { jenis = 'nama', lebar, x = 0, y, z = 0, putar = 0, rebah = 0 } of daftar) {
      const g = bidang(jenis, lebar).rotateX(-rebah).rotateY(putar).translate(x, y, z).applyMatrix4(induk);
      posisi.push(...g.attributes.position.array);
      uv.push(...g.attributes.uv.array);
    }
    return new THREE.BufferGeometry()
      .setAttribute('position', new THREE.Float32BufferAttribute(posisi, 3))
      .setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  }
  // Papan yang terbaca dari depan dan belakang.
  const duaMuka = (isi, tebal = 0.09) => [{ ...isi, z: (isi.z ?? 0) + tebal }, { ...isi, z: (isi.z ?? 0) - tebal, putar: Math.PI }];

  gambar({ nama: 'Quran Bercerita' });
  return { bahan, papan, duaMuka, gambar };
}
