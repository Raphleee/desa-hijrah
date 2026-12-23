// gambar-barang.js: gambar kecil tiap barang untuk Tas dan hasil kerja. Semuanya bentuk sederhana, tanpa berkas gambar.

const ISI = {
  telur: '<path d="M4 22c2 8 22 8 24 0z" fill="#c99258"/><ellipse cx="11" cy="17" rx="5" ry="7" fill="#fff3da" transform="rotate(-12 11 17)"/><ellipse cx="21" cy="17" rx="5" ry="7" fill="#f0c9a0" transform="rotate(12 21 17)"/><path d="M4 21h24l-1.500 3h-21z" fill="#a9814d"/>',
  buah: '<path d="M16 10c-1-3 0-5 3-7" stroke="#7a4d2c" stroke-width="2" stroke-linecap="round"/><path d="M18 7c3-4 7-3 8-2-2 4-5 4-8 2z" fill="#5b9f56"/><path d="M16 11c-4-3-11-1-11 7 0 6 4 11 8 11 1.500 0 2-.7 3-.7s1.500.7 3 .7c4 0 8-5 8-11 0-8-7-10-11-7z" fill="#e8583f"/><ellipse cx="10" cy="16" rx="1.800" ry="3" fill="#f7a08c" transform="rotate(20 10 16)"/>',
  padi: '<path d="M12 29V12" stroke="#8a9a3c" stroke-width="2"/><g fill="#e3b341"><ellipse cx="12" cy="7" rx="2.4" ry="4"/><ellipse cx="7.6" cy="12" rx="2.2" ry="3.8" transform="rotate(-28 7.6 12)"/><ellipse cx="16.4" cy="12" rx="2.2" ry="3.8" transform="rotate(28 16.4 12)"/><ellipse cx="7.6" cy="18" rx="2.2" ry="3.8" transform="rotate(-28 7.6 18)"/><ellipse cx="16.4" cy="18" rx="2.2" ry="3.8" transform="rotate(28 16.4 18)"/></g><path d="M22 29V15" stroke="#8a9a3c" stroke-width="2"/><g fill="#eec65c"><ellipse cx="22" cy="11" rx="2.2" ry="3.6"/><ellipse cx="25.6" cy="16" rx="2" ry="3.4" transform="rotate(28 25.6 16)"/><ellipse cx="25.6" cy="21.500" rx="2" ry="3.4" transform="rotate(28 25.6 21.500)"/></g>',
  ikan: '<path d="M3 16c5-8 14-8 19 0-5 8-14 8-19 0z" fill="#5b9fb5"/><path d="M20.500 16l8-6v12z" fill="#3f7f96"/><path d="M5 18c5 5 11 5 15 0z" fill="#cfe6ea"/><circle cx="8.500" cy="14.500" r="1.300" fill="#21373d"/>',
  kayu: '<g stroke="#7a4d2c" stroke-width="1"><rect x="4" y="17" width="20" height="9" rx="4.500" fill="#a06a40"/><circle cx="24" cy="21.500" r="4.500" fill="#e6c08c"/><rect x="6" y="7" width="18" height="9" rx="4.500" fill="#b67c4e"/><circle cx="24" cy="11.500" r="4.500" fill="#e6c08c"/></g><circle cx="24" cy="11.500" r="1.800" fill="none" stroke="#a06a40"/><circle cx="24" cy="21.500" r="1.800" fill="none" stroke="#a06a40"/>',
  bijih: '<path d="M5 24l3-12 8-5 9 5 3 11-6 5H10z" fill="#7d7a76"/><path d="M8 12l8-5 9 5-8 4z" fill="#a09c96"/><path d="M12 20l3-2 2 3-3 2zM20 17l3 1-1 3-3-1zM17 25l2-2 2 2-2 2z" fill="#d98a4f"/>',
  mutiara: '<path d="M3 19c3 10 23 10 26 0z" fill="#e2a98f"/><path d="M4 18C6 4 26 4 28 18z" fill="#f0c6b0"/><path d="M10 17l-2-7M16 17V6M22 17l2-7" stroke="#d99c82" stroke-width="1.500"/><circle cx="16" cy="18.500" r="5" fill="#fff"/><circle cx="14.300" cy="16.800" r="1.500" fill="#d8ecf2"/>',
  beras: '<path d="M8 11c-5 6-5 17 1 18h14c6-1 6-12 1-18z" fill="#d9bd8b"/><path d="M9 11c-1-4 15-4 14 0-2 3-12 3-14 0z" fill="#fff"/><path d="M8 12h16" stroke="#a9814d" stroke-width="2"/><g fill="#fffaf0"><ellipse cx="13" cy="20" rx="1.200" ry="2.400"/><ellipse cx="18.500" cy="20" rx="1.200" ry="2.400"/><ellipse cx="16" cy="25" rx="1.200" ry="2.400"/></g>',
  'ikan-asin': '<path d="M4 4h24" stroke="#8a5a35" stroke-width="2"/><g fill="#d3a565" stroke="#9c6f38"><path d="M10 6c-5 6-4 13 0 17 4-4 5-11 0-17z"/><path d="M10 22l-4 6h8z"/><path d="M22 6c-5 6-4 13 0 17 4-4 5-11 0-17z"/><path d="M22 22l-4 6h8z"/></g>',
  papan: '<g stroke="#8a5a35" stroke-width="1"><path d="M3 23l6-4h20l-6 4z" fill="#e6c08c"/><path d="M3 23h20v4H3z" fill="#c99258"/><path d="M3 15l6-4h20l-6 4z" fill="#efcf9f"/><path d="M3 15h20v4H3z" fill="#d6a269"/><path d="M23 15l6-4v4l-6 4zM23 23l6-4v4l-6 4z" fill="#b67c4e"/></g>',
  besi: '<g stroke="#56636b" stroke-width="1"><path d="M3 26l3-8h10l3 8z" fill="#9fb0b9"/><path d="M14 26l3-8h9l3 8z" fill="#8698a2"/><path d="M9 17l3-8h9l3 8z" fill="#bccad1"/></g>',
  bekal: '<rect x="4" y="13" width="24" height="14" rx="3" fill="#c1553c"/><path d="M4 16h24" stroke="#8f3a27" stroke-width="2"/><path d="M6 13c1-7 9-8 12-3 4-3 8-1 8 3z" fill="#fff"/><circle cx="21" cy="10.500" r="2.500" fill="#8db662"/><path d="M12 9c2-2 4-1 5 1" stroke="#d3a565" stroke-width="2.500" fill="none"/>',
  perkakas: '<path d="M8 28L19 13" stroke="#a06a40" stroke-width="4" stroke-linecap="round"/><path d="M12 8l5-4 10 7-3 6-5-3-2 2-5-4z" fill="#8698a2"/>',
  bangku: '<g fill="#b67c4e"><rect x="3" y="7" width="26" height="4" rx="1"/><rect x="3" y="16" width="26" height="4" rx="1"/></g><path d="M6 8v19M26 8v19" stroke="#7a4d2c" stroke-width="3"/>',
  lampion: '<path d="M16 2v5" stroke="#7a4d2c" stroke-width="2"/><rect x="10" y="6" width="12" height="3" rx="1" fill="#7a4d2c"/><path d="M9 10h14l3 8-3 8H9l-3-8z" fill="#ffd27a"/><path d="M13 10l-2 8 2 8M19 10l2 8-2 8" stroke="#d1933b" fill="none"/><circle cx="16" cy="18" r="3.500" fill="#fff"/><rect x="10" y="26" width="12" height="3" rx="1" fill="#7a4d2c"/>',
};

export function gambarBarang(id) {
  const wadah = document.createElement('span');
  wadah.className = 'gambar-barang';
  wadah.setAttribute('aria-hidden', 'true');
  wadah.innerHTML = `<svg viewBox="0 0 32 32" fill="none">${ISI[id] ?? ''}</svg>`; // isinya tetap, bukan dari pengunjung
  return wadah;
}
