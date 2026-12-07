// Zona buatan pengguna (kotak di kanvas 1920x1080): template AUTO dan Party Voice berusaha tidak menaruh frame di atas zona blok (merah).
// Zona izinkan (hijau, allow: true): bila ada, frame hanya boleh di dalam zona hijau; blok di dalam hijau tetap menang.
// Hanya panduan editor; tidak dikirim ke OBS.
import { clampRect } from './geometry.js';

const C = { w: 1920, h: 1080 };
export const MAX_ZONES = 20;
export const MAX_ZONE_SETS = 30;
const EDGE = new Set(['bottom', 'top', 'left', 'right', 'sides']);

export function validateZones(z) {
  const rects = (Array.isArray(z?.rects) ? z.rects : [])
    .filter(r => r && [r.x, r.y, r.w, r.h].every(Number.isFinite) && r.w >= 8 && r.h >= 8)
    .slice(0, MAX_ZONES)
    .map(r => ({ ...clampRect({ x: r.x, y: r.y, w: r.w, h: r.h }, C), ...(r.allow === true && { allow: true }) }));
  return { on: !!z?.on && rects.length > 0, rects, set: typeof z?.set === 'string' ? z.set.slice(0, 40) : '' }; // set = id zona tersimpan yang dipakai
}

// Zona tersimpan (popup Zona): [{ id, name, rects }], dipilih lewat dropdown di Beranda. Terpisah dari preset.
export function validateZoneSets(list) {
  const seen = new Set();
  return (Array.isArray(list) ? list : [])
    .filter(s => s && typeof s.id === 'string' && s.id && !seen.has(s.id) && seen.add(s.id))
    .slice(0, MAX_ZONE_SETS)
    .map(s => ({ id: s.id.slice(0, 40), name: String(s.name ?? '').trim().slice(0, 40) || 'Zona', rects: validateZones({ rects: s.rects }).rects, ...(typeof s.kind === 'string' && /^[a-z0-9-]{1,24}$/.test(s.kind) ? { kind: s.kind } : {}), ...(s.off === true ? { off: true } : {}) })); // kind: susunan Party Voice scene itu
}

// Semua zona -> daftar kotak terlarang untuk avoidZones: zona blok + area kanvas di luar gabungan zona hijau
// (dipecah jadi sel grid dari tepi-tepi zona hijau, sel bersebelahan dalam satu baris digabung).
export function blockRects(rects, c = C) {
  const allow = rects.filter(r => r.allow), out = rects.filter(r => !r.allow).map(({ x, y, w, h }) => ({ x, y, w, h }));
  if (!allow.length) return out;
  const cuts = (p, l, max) => [...new Set([0, max, ...allow.flatMap(r => [r[p], r[p] + r[l]])])].sort((a, b) => a - b);
  const xs = cuts('x', 'w', c.w), ys = cuts('y', 'h', c.h);
  for (let j = 0; j + 1 < ys.length; j++) {
    let run = null;
    for (let i = 0; i + 1 < xs.length; i++) {
      const cx = (xs[i] + xs[i + 1]) / 2, cy = (ys[j] + ys[j + 1]) / 2;
      const open = allow.some(r => cx > r.x && cx < r.x + r.w && cy > r.y && cy < r.y + r.h);
      if (open) { run = null; continue; }
      if (run) run.w = xs[i + 1] - run.x;
      else out.push(run = { x: xs[i], y: ys[j], w: xs[i + 1] - xs[i], h: ys[j + 1] - ys[j] });
    }
  }
  return out;
}

const hit = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
const clear = (rs, zs) => !rs.some(r => zs.some(z => hit(r, z)));

// rects: posisi frame hasil template `kind` (urutan sama). Hasil: { rects, ok }; ok=false = tidak ada tempat, rects asli dikembalikan.
// Rata tepi: frame digeser ke celah kosong di sepanjang tepinya. Lainnya: seluruh kelompok digeser ke tempat kosong terdekat.
// Tidak muat: semua frame mengecil 10% lalu dicoba lagi (maks 10 kali).
// Rata tepi yang tetap tidak muat di tepinya (mis. tepinya sendiri tertutup strip zona): seluruh kelompok digeser seperti lainnya.
export function avoidZones(rects, kind, zones, g = 32, c = C) {
  if (!zones?.length || !rects.length || clear(rects, zones)) return { rects, ok: true };
  const tries = EDGE.has(kind) ? [k => packEdges(shrinkEdge(rects, kind, k, c), kind, zones, g, c)] : [];
  if (kind === 'sides') tries.push(k => shiftSides(rects, k, zones, c)); // kolom kiri dan kanan dicarikan tempat masing-masing
  tries.push(k => shiftGroup(shrinkGroup(rects, k), zones, c));
  for (const tryAt of tries) {
    for (let i = 0, k = 1; i < 10; i++, k *= 0.9) {
      const out = tryAt(k);
      if (out) return { rects: out, ok: true };
    }
  }
  const out = refit(rects, zones, g, c); // bentuk kelompok tidak muat di mana pun: susun ulang di area kosong terbaik
  return out ? { rects: out, ok: true } : { rects, ok: false };
}

// Area kosong maksimal: tiap pasangan batas x (tepi kanvas/zona), celah vertikal di antara zona yang memotong rentang x itu.
function freeRects(zones, c) {
  const xs = [...new Set([0, c.w, ...zones.flatMap(z => [z.x, z.x + z.w])])].sort((a, b) => a - b), out = [];
  for (let i = 0; i < xs.length; i++) {
    for (let j = i + 1; j < xs.length; j++) {
      const x = xs[i], w = xs[j] - x;
      let y = 0;
      for (const z of zones.filter(z => z.x < x + w && x < z.x + z.w).sort((a, b) => a.y - b.y)) {
        if (z.y > y) out.push({ x, y, w, h: z.y - y });
        y = Math.max(y, z.y + z.h);
      }
      if (c.h > y) out.push({ x, y, w, h: c.h - y });
    }
  }
  return out;
}

// Frame (urutan tetap) dalam baris-baris setinggi sama di area kosong yang memberi frame terbesar; tidak lebih besar dari semula.
// Hasil null bila tidak ada area yang muat frame setinggi minimal 40 px.
function refit(rs, zones, g, c) {
  const ratio = rs.map(r => r.w / r.h), hMax = Math.max(...rs.map(r => r.h)), n = rs.length;
  let best = null;
  for (const F of freeRects(zones, c)) {
    const W = F.w - g, H = F.h - g; // g/2 dari tiap sisi area
    for (let cols = 1; cols <= n; cols++) {
      const rows = Math.ceil(n / cols), split = Array.from({ length: rows }, (_, r) => ratio.slice(r * cols, r * cols + cols));
      const h = Math.min(hMax, (H - g * (rows - 1)) / rows, ...split.map(row => (W - g * (row.length - 1)) / row.reduce((a, b) => a + b, 0)));
      if (h >= 40 && h > (best?.h ?? 0)) best = { h, F, split };
    }
  }
  if (!best) return null;
  const { h, F, split } = best, out = [];
  let y = F.y + (F.h - (split.length * h + (split.length - 1) * g)) / 2;
  for (const row of split) {
    let x = F.x + (F.w - (h * row.reduce((a, b) => a + b, 0) + g * (row.length - 1))) / 2;
    for (const q of row) { out.push({ x, y, w: h * q, h }); x += h * q + g; }
    y += h + g;
  }
  return out;
}

// mengecil dengan tepi kanvasnya tetap menempel
function shrinkEdge(rs, kind, k, c) {
  return rs.map(r => {
    const w = r.w * k, h = r.h * k;
    const right = kind === 'right' || (kind === 'sides' && r.x + r.w / 2 > c.w / 2);
    return { x: right ? r.x + r.w - w : r.x, y: kind === 'bottom' ? r.y + r.h - h : r.y, w, h };
  });
}

function packEdges(rs, kind, zones, g, c) {
  if (kind === 'bottom' || kind === 'top') return pack(rs, 'x', zones, g, c);
  if (kind !== 'sides') return pack(rs, 'y', zones, g, c);
  const idx = rs.map((r, i) => i), left = idx.filter(i => rs[i].x + rs[i].w / 2 <= c.w / 2), right = idx.filter(i => !left.includes(i));
  const out = rs.slice();
  for (const part of [left, right]) {
    if (!part.length) continue;
    const p = pack(part.map(i => rs[i]), 'y', zones, g, c);
    if (!p) return null;
    part.forEach((i, j) => { out[i] = p[j]; });
  }
  return out;
}

// Susun ulang frame satu baris/kolom (urutan tetap) di celah yang tidak terhalang zona; tiap kelompok di tengah celahnya.
function pack(rs, X, zones, g, c) {
  const L = X === 'x' ? 'w' : 'h', Y = X === 'x' ? 'y' : 'x', YL = X === 'x' ? 'h' : 'w';
  const lo = Math.min(...rs.map(r => r[Y])), hi = Math.max(...rs.map(r => r[Y] + r[YL]));
  const blocks = zones.filter(z => z[Y] < hi && lo < z[Y] + z[YL]).map(z => [z[X] - g, z[X] + z[L] + g]).sort((a, b) => a[0] - b[0]);
  const free = [];
  let cur = g;
  for (const [a, b] of blocks) { if (a > cur) free.push([cur, a]); cur = Math.max(cur, b); }
  if (c[L] - g > cur) free.push([cur, c[L] - g]);
  const out = rs.map(r => ({ ...r })), groups = [];
  let f = 0, pos = free[0]?.[0];
  for (let i = 0; i < out.length; i++) {
    while (f < free.length && pos + out[i][L] > free[f][1]) { f++; pos = free[f]?.[0]; }
    if (f >= free.length) return null;
    out[i][X] = pos; pos += out[i][L] + g;
    (groups[f] ||= []).push(i);
  }
  groups.forEach((idx, fi) => {
    if (!idx) return;
    const a = out[idx[0]], b = out[idx.at(-1)];
    const shift = (free[fi][1] - free[fi][0] - (b[X] + b[L] - a[X])) / 2;
    for (const i of idx) out[i][X] += shift;
  });
  return out;
}

const union = rs => {
  const x = Math.min(...rs.map(r => r.x)), y = Math.min(...rs.map(r => r.y));
  return { x, y, w: Math.max(...rs.map(r => r.x + r.w)) - x, h: Math.max(...rs.map(r => r.y + r.h)) - y };
};
function shrinkGroup(rs, k) {
  const b = union(rs), cx = b.x + b.w / 2, cy = b.y + b.h / 2;
  return rs.map(r => ({ x: cx + (r.x - cx) * k, y: cy + (r.y - cy) * k, w: r.w * k, h: r.h * k }));
}
// Geser seluruh kelompok ke posisi kosong terdekat (langkah 16 px, tetap di dalam kanvas).
// ponytail: pencarian kasar O(posisi x frame x zona); cukup untuk 16 frame x 20 zona, ganti ke sweep-line kalau terasa lambat.
// Kiri-kanan: tiap kolom digeser sendiri ke tempat kosong terdekat dari tepinya; kolom kanan tidak boleh menimpa kolom kiri.
function shiftSides(rs, k, zones, c) {
  const idx = rs.map((r, i) => i), left = idx.filter(i => rs[i].x + rs[i].w / 2 <= c.w / 2), right = idx.filter(i => !left.includes(i));
  const out = rs.slice();
  let block = zones;
  for (const part of [left, right]) {
    if (!part.length) continue;
    const p = shiftGroup(shrinkGroup(part.map(i => rs[i]), k), block, c);
    if (!p) return null;
    part.forEach((i, j) => { out[i] = p[j]; });
    block = [...block, ...p];
  }
  return out;
}
function shiftGroup(rs, zones, c) {
  const b = union(rs);
  // kandidat: grid 16 px + posisi menempel tepi kanvas/zona (supaya benar-benar mentok, bukan berhenti beberapa px sebelumnya)
  const at = (len, max, lo, hi) => [...new Set([...Array.from({ length: Math.floor((max - len) / 16) + 1 }, (_, i) => i * 16), max - len,
    ...zones.flatMap(z => [z[lo] + z[hi], z[lo] - len])])].filter(v => v >= 0 && v + len <= max);
  let best = null;
  for (const y of at(b.h, c.h, 'y', 'h')) {
    for (const x of at(b.w, c.w, 'x', 'w')) {
      const d = (x - b.x) ** 2 + (y - b.y) ** 2;
      if (best && d >= best.d) continue;
      const moved = rs.map(r => ({ ...r, x: r.x + x - b.x, y: r.y + y - b.y }));
      if (clear(moved, zones)) best = { d, moved };
    }
  }
  return best?.moved ?? null;
}
