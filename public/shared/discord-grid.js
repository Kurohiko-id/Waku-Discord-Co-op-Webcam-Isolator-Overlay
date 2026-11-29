// Posisi tile di panggilan suara Discord untuk n orang, dalam koordinat capture.
// Diukur dari Discord maximize 1920x1032 dengan sidebar terbuka: tile 16:9, jarak 7 px; Discord memilih jumlah kolom
// yang membuat tile paling besar, baris terakhir yang tidak penuh ditaruh di tengah.
// Area panggilan default: sidebar kiri 293 px, atas 76 px, bawah 54 px. Jendela kecil, sidebar lain, atau zoom berbeda:
// pakai Kalibrasi (frame.call). ponytail: jarak tile tetap 7 px; zoom Discord/Windows besar = selisih beberapa px.
// inset: crop sedikit masuk dari tepi tile supaya outline hijau dan sudut membulat tidak ikut.
import { clampRect } from './geometry.js';
import { autoLayout } from './bulk.js';
import { avoidZones } from './zones.js';

const GAP = 7;
// frame.call: hasil Kalibrasi { x, y, w, h, fw, fh } diukur di capture fw x fh; capture ukuran lain = diskalakan.
export function callArea(frame = { w: 1920, h: 1032 }) {
  const c = frame.call;
  if (!c) return { x: 293, y: 76, w: frame.w - 298, h: frame.h - 130 };
  const kx = frame.w / c.fw, ky = frame.h / c.fh;
  return { x: c.x * kx, y: c.y * ky, w: c.w * kx, h: c.h * ky };
}

export function discordTiles(n, frame, inset = 0.95) {
  const A = callArea(frame);
  let best = null;
  for (let c = 1; c <= n; c++) {
    const r = Math.ceil(n / c);
    const w = Math.min((A.w - (c - 1) * GAP) / c, ((A.h - (r - 1) * GAP) / r) * 16 / 9);
    if (!best || w > best.w) best = { c, r, w };
  }
  const { c, r, w } = best, h = w * 9 / 16;
  const y0 = A.y + (A.h - (r * h + (r - 1) * GAP)) / 2;
  return Array.from({ length: n }, (_, i) => {
    const row = Math.floor(i / c), inRow = row < r - 1 ? c : n - c * (r - 1);
    const x = A.x + (A.w - (inRow * w + (inRow - 1) * GAP)) / 2 + (i % c) * (w + GAP), y = y0 + row * (h + GAP);
    return { x: x + w * (1 - inset) / 2, y: y + h * (1 - inset) / 2, w: w * inset, h: h * inset };
  });
}

// Kamera saya: tile kamera sendiri di grid Discord ('first' / 'last', atau nomor tile 0.. dari partyAuto), dilewati Party Voice.
// selfSkip = jumlah tile yang dilewati.
export const SELF_TILES = ['first', 'last'];
export const selfSkip = self => (SELF_TILES.includes(self) || Number.isInteger(self) ? 1 : 0);
const selfAt = (self, n) => (self === 'first' ? 0 : self === 'last' ? n - 1 : Number.isInteger(self) && self >= 0 && self < n ? self : -1);

// Party Voice otomatis: semua anggota voice channel (dari RPC) = tile Discord; tile kita = urutan nama akun kita (selfId).
// Nama sudah nama yang tampil di server itu (nick, lalu display name, lalu username; lihat memberName di discord.js).
// ponytail: anggap Discord mengurutkan tile menurut nama (abaikan huruf besar/kecil) dan "Show Non-Video Participants" nyala.
// Kalau ternyata meleset: koreksi lewat glow hijau saat hanya kita yang bicara.
export function partyAuto(members, selfId) {
  const sorted = [...members].sort((a, b) => String(a.name).localeCompare(String(b.name), undefined, { sensitivity: 'base' }) || (a.id < b.id ? -1 : 1));
  const i = sorted.findIndex(m => m.id === selfId);
  return { n: sorted.length, self: i >= 0 ? i : '', sorted };
}

// Party Voice N orang: n tile Discord, tile sendiri (self) dilewati, sisanya jadi frame kamera DC 1.. (nama/akun lama dikosongkan,
// deteksi nonaktif), crop ikut tile. members (urutan tile dari partyAuto, termasuk kita): tiap frame langsung diisi akun pemilik tilenya. Kurang = makeSlot(slots, ref) ditambah; lebih = dibuang. Frame virtual tetap di posisinya di daftar.
// Mengubah objek slot yang dipakai.
export function partySlots(slots, n, frame, makeSlot, gap = 32, kind, zones, self, members) {
  const tiles = discordTiles(n, frame);
  const at = selfAt(self, tiles.length);
  if (at >= 0) tiles.splice(at, 1);
  const owners = members?.filter((_, i) => i !== at);
  n = tiles.length;
  const row = s => Math.round(s.crop.y / 100); // urutan baca kiri-atas ke kanan-bawah, toleran selisih kecil antar baris
  const cams = slots.filter(s => !s.image).sort((a, b) => b.enabled - a.enabled || row(a) - row(b) || a.crop.x - b.crop.x);
  const keep = cams.slice(0, n), drop = new Set(cams.slice(n).map(s => s.id));
  const out = slots.filter(s => !drop.has(s.id));
  while (keep.length < n) { const s = makeSlot(out, keep[0]); out.push(s); keep.push(s); }
  tiles.forEach((c, i) => {
    const s = keep[i];
    s.probe = clampRect({ ...s.probe, x: s.probe.x + c.x - s.crop.x, y: s.probe.y + c.y - s.crop.y }, frame); // kotak deteksi ikut pindah
    s.crop = clampRect(c, frame);
    const m = owners?.[i];
    Object.assign(s, m ? { name: m.name, discordId: m.id, discordName: m.name, detect: true, enabled: true } : { name: 'DC ' + (i + 1), discordId: '', discordName: '', detect: false, enabled: true });
  });
  const order = keep.values(); // urutan daftar frame = DC 1..n
  return { slots: partyPlace(out.map(s => (s.image ? s : order.next().value)), gap, kind, zones), dropped: [...drop] };
}

// Posisi di kanvas OBS untuk Party Voice, selalu rapi: sampai 7 orang satu baris rata bawah, 8-9 rata atas, 10+ kiri-kanan.
// Hanya frame kamera; frame virtual tetap di tempatnya.
export const partyKind = n => (n >= 10 ? 'sides' : n >= 8 ? 'top' : 'bottom');
// kind: susunan yang sedang dipakai (diingat pemanggil); kosong = aturan jumlah orang.
export function partyPlace(slots, gap = 32, kind, zones) {
  const cams = slots.filter(s => !s.image), k = kind || partyKind(cams.length);
  const laid = autoLayout(cams, k, gap);
  const { rects } = avoidZones(laid.map(s => s.place), k, zones, gap); // zona aktif: frame tidak ditaruh di atasnya
  const placed = new Map(laid.map((s, i) => [s.id, rects[i]]));
  return slots.map(s => (placed.has(s.id) ? { ...s, place: placed.get(s.id) } : s));
}

// Deret tombol 2..16 untuk Party Voice. Mengembalikan mark(n): tandai jumlah frame kamera sekarang.
export function partyChips(host, onPick) {
  host.replaceChildren(...Array.from({ length: 15 }, (_, i) => {
    const b = document.createElement('button');
    b.type = 'button'; b.textContent = String(i + 2); b.dataset.n = String(i + 2); b.title = i + 2 + ' orang';
    b.onclick = () => onPick(i + 2);
    return b;
  }));
  return n => { for (const b of host.children) b.classList.toggle('sel', Number(b.dataset.n) === n); };
}
