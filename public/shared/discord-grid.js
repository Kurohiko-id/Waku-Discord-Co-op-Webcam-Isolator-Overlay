// Posisi tile di panggilan suara Discord untuk n orang, dalam koordinat capture.
// Diukur dari Discord maximize 1920x1032 dengan sidebar terbuka: tile 16:9, jarak 7 px; Discord memilih jumlah kolom
// yang membuat tile paling besar, baris terakhir yang tidak penuh ditaruh di tengah.
// Area panggilan default: sidebar kiri 293 px, atas 76 px, bawah 54 px. Jendela kecil, sidebar lain, atau zoom berbeda:
// pakai Kalibrasi (frame.call). ponytail: jarak tile tetap 7 px; zoom Discord/Windows besar = selisih beberapa px.
// inset: crop sedikit masuk dari tepi tile supaya outline hijau dan sudut membulat tidak ikut.
import { clampRect } from './geometry.js';
import { autoLayout } from './bulk.js';
import { avoidZones } from './zones.js';
import { unionRect } from './align.js';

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
// live: id yang sedang share screen (ditandai sendiri; RPC tidak memberi tanda ini). Discord menaruh mereka di depan, lalu sisanya urut nama.
export function partyAuto(members, selfId, live = new Set()) {
  const sorted = [...members].sort((a, b) => live.has(b.id) - live.has(a.id) || String(a.name).localeCompare(String(b.name), undefined, { sensitivity: 'base' }) || (a.id < b.id ? -1 : 1));
  const i = sorted.findIndex(m => m.id === selfId);
  return { n: sorted.length, self: i >= 0 ? i : '', sorted };
}

// Party Voice N orang: n tile Discord, tile sendiri (self) dilewati, sisanya jadi frame kamera DC 1.. (nama/akun lama dikosongkan,
// deteksi nonaktif), crop ikut tile. members (urutan tile dari partyAuto, termasuk kita): tiap frame langsung diisi akun pemilik tilenya. Kurang = makeSlot(slots, ref) ditambah; lebih = dibuang. Frame virtual tetap di posisinya di daftar.
// Mengubah objek slot yang dipakai.
// frame.shares: jumlah tile share screen; Discord menaruhnya paling depan di grid, jadi tile orang mulai sesudahnya.
export function partySlots(slots, n, frame, makeSlot, gap = 32, kind, zones, self, members) {
  const sh = Math.max(0, frame.shares | 0);
  const tiles = discordTiles(n + sh, frame).slice(sh);
  const at = selfAt(self, tiles.length);
  if (at >= 0) tiles.splice(at, 1);
  const owners = members?.filter((_, i) => i !== at);
  n = tiles.length;
  const row = s => Math.round(s.crop.y / 100); // urutan baca kiri-atas ke kanan-bawah, toleran selisih kecil antar baris
  const cams = slots.filter(s => !s.image).sort((a, b) => b.enabled - a.enabled || row(a) - row(b) || a.crop.x - b.crop.x);
  // Akun yang masih di call tetap memakai frame-nya (di Bebas posisinya ikut orangnya); frame orang yang keluar yang dibuang.
  const keep = Array(n), rest = [...cams];
  owners?.forEach((m, i) => { const j = rest.findIndex(s => s.discordId && s.discordId === m.id); if (j >= 0 && i < n) keep[i] = rest.splice(j, 1)[0]; });
  for (let i = 0; i < n; i++) keep[i] ??= rest.shift();
  const drop = new Set(rest.map(s => s.id)), added = new Set();
  const out = slots.filter(s => !drop.has(s.id));
  for (let i = 0; i < n; i++) if (!keep[i]) { const s = makeSlot(out, keep.find(Boolean)); out.push(s); keep[i] = s; added.add(s.id); }
  tiles.forEach((c, i) => {
    const s = keep[i];
    s.probe = clampRect({ ...s.probe, x: s.probe.x + c.x - s.crop.x, y: s.probe.y + c.y - s.crop.y }, frame); // kotak deteksi ikut pindah
    s.crop = clampRect(c, frame);
    const m = owners?.[i];
    Object.assign(s, m ? { name: m.name, discordId: m.id, discordName: m.name, detect: true, enabled: true } : { name: 'DC ' + (i + 1), discordId: '', discordName: '', detect: false, enabled: true });
  });
  const order = keep.values(); // urutan daftar frame = DC 1..n
  const was = cams.filter(s => s.enabled).map(s => s.place); // kelompok sebelum ada yang keluar: Bebas tetap rata tengah di titik ini
  return { slots: partyPlace(out.map(s => (s.image ? s : order.next().value)), gap, kind, zones, added, was), dropped: [...drop] };
}

// Posisi di kanvas OBS untuk Party Voice, selalu rapi: sampai 7 orang satu baris rata bawah, 8-9 rata atas, 10+ kiri-kanan.
// Hanya frame kamera; frame virtual tetap di tempatnya.
export const partyKind = n => (n >= 10 ? 'sides' : n >= 8 ? 'top' : 'bottom');
// kind: susunan yang sedang dipakai (diingat pemanggil); kosong = aturan jumlah orang; 'free' = Bebas (posisi frame dibiarkan).
// added: id frame yang baru dibuat; before: posisi frame kamera sebelum ada yang keluar (dipakai Bebas: titik tengah dan jarak).
export function partyPlace(slots, gap = 32, kind, zones, added = new Set(), before) {
  if (kind === 'free') return freePlace(slots, gap, zones, added, before);
  const cams = slots.filter(s => !s.image), k = kind || partyKind(cams.length);
  const laid = autoLayout(cams, k, gap);
  const { rects } = avoidZones(laid.map(s => s.place), k, zones, gap); // zona aktif: frame tidak ditaruh di atasnya
  const placed = new Map(laid.map((s, i) => [s.id, rects[i]]));
  return slots.map(s => (placed.has(s.id) ? { ...s, place: placed.get(s.id) } : s));
}

// Bebas, frame membentuk kolom atau baris (paling banyak satu frame keluar jalur): ditumpuk ulang tanpa celah
// (orang baru di ujung, yang keluar celahnya ditutup), jarak antar frame tetap, rata tengah di titik tengah kelompok sebelumnya (before).
// Frame yang keluar jalur dan frame baru ikut ukuran dan jalur kolom/baris itu. Satu frame saja: dekat tepi kiri/kanan = kolom, lainnya baris.
// Selain itu (berserakan): frame lama diam, frame baru di sebelah frame terakhir (kanan, kiri, bawah, atas yang kosong).
// Tidak ada frame lama sama sekali: susunan aturan jumlah orang. ponytail: kolom lebih tinggi dari kanvas = mulai dari atas dan lewat bawah.
const C = { w: 1920, h: 1080 };
const hit = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
const mid = (r, a) => r[a] + r[a === 'x' ? 'w' : 'h'] / 2;
function lineOf(rs) { // a = 'y': kolom (tersusun ke bawah), 'x': baris; grp = frame yang sejajar
  if (rs.length === 1) { const cx = mid(rs[0], 'x') / C.w; return { a: cx < 0.25 || cx > 0.75 ? 'y' : 'x', grp: rs }; }
  let best = null;
  for (const a of ['y', 'x']) {
    const b = a === 'y' ? 'x' : 'y', W = a === 'y' ? 'w' : 'h';
    for (const r of rs) {
      const grp = rs.filter(o => Math.abs(mid(o, b) - mid(r, b)) <= r[W] / 2);
      if (grp.length >= Math.max(2, rs.length - 1) && grp.length > (best?.grp.length ?? 0)) best = { a, grp };
    }
  }
  if (best || rs.length < 4) return best;
  // Beberapa kolom/baris seukuran (hasil kolom yang dibagi karena tidak muat): satu kelompok; arah = sisi yang lebih banyak frame.
  const same = rs.every(r => Math.abs(r.w - rs[0].w) < 2 && Math.abs(r.h - rs[0].h) < 2);
  const lanes = (b, W) => { const cs = rs.map(r => mid(r, b)).sort((p, q) => p - q); return cs.filter((c, i) => !i || c - cs[i - 1] > rs[0][W] / 2).length; };
  const nx = lanes('x', 'w'), ny = lanes('y', 'h');
  return same && nx * ny >= rs.length && nx * ny < rs.length + Math.max(nx, ny) ? { a: ny >= nx ? 'y' : 'x', grp: rs } : null;
}
function freePlace(slots, gap, zones = [], added, before) {
  const old = slots.filter(s => !s.image && !added.has(s.id) && s.enabled);
  if (!old.length) return partyPlace(slots, gap, '', zones);
  const line = lineOf(old.map(s => s.place));
  if (line) {
    const { a, grp } = line, b = a === 'y' ? 'x' : 'y', L = a === 'y' ? 'h' : 'w';
    const inLine = old.filter(s => grp.includes(s.place)).sort((p, q) => p.place[a] - q.place[a]);
    const ref = inLine.at(-1).place;
    const sorted = [...old].sort((p, q) => p.place[a] - q.place[a]);
    // jarak terkecil antar frame sejajar, diukur dari kelompok sebelum ada yang keluar: celah bekasnya tidak ikut dipakai
    const ref0 = (before ?? []).filter(r => Math.abs(mid(r, b) - mid(ref, b)) <= ref[b === 'x' ? 'w' : 'h'] / 2);
    const lane = (ref0.length > 1 ? ref0 : inLine.map(s => s.place)).toSorted((p, q) => p[a] - q[a]);
    const spaces = lane.slice(1).map((r, i) => r[a] - lane[i][a] - lane[i][L]).filter(d => d >= 0 && d < ref[L]); // muat satu frame = lubang, bukan jarak
    const g = spaces.length ? Math.min(...spaces) : gap;
    const all = [...sorted, ...slots.filter(s => added.has(s.id))]
      .map(s => ({ id: s.id, r: grp.includes(s.place) ? s.place : { ...s.place, w: ref.w, h: ref.h, [b]: ref[b] } }));
    const total = all.reduce((t, o) => t + o.r[L], 0) + g * (all.length - 1);
    const box = unionRect(before?.length ? before : old.map(s => s.place));
    const clampTo = (v, len, max) => Math.max(0, Math.min(max - len, v));
    let placed;
    if (total <= C[L]) {
      let p = clampTo(box[a] + box[L] / 2 - total / 2, total, C[L]);
      placed = new Map(all.map(o => { const r = { ...o.r, [a]: p }; p += o.r[L] + g; return [o.id, r]; }));
    } else {
      // Tidak muat satu kolom/baris: dibagi ke beberapa kolom/baris seukuran ref, diperkecil secukupnya supaya semua masuk kanvas.
      // Jumlah kolom dipilih yang membuat frame paling besar. Kolom di tepi kanan/kiri bertambah ke dalam, di tengah melebar ke dua sisi.
      const W = a === 'y' ? 'w' : 'h', N = all.length;
      let best;
      for (let cols = 1; cols <= N; cols++) {
        const per = Math.ceil(N / cols);
        const k = Math.min(1, C[L] / (per * ref[L] + (per - 1) * g), C[W] / (cols * ref[W] + (cols - 1) * g));
        if (!best || k > best.k + 1e-9) best = { cols, per, k };
      }
      const { cols, per, k } = best, sl = ref[L] * k, sw = ref[W] * k, gg = g * k;
      const span = cols * sw + (cols - 1) * gg, cr = (box[b] + box[W] / 2) / C[W];
      const cs = clampTo(cr > 0.75 ? box[b] + box[W] - span : cr < 0.25 ? box[b] : box[b] + box[W] / 2 - span / 2, span, C[W]);
      const colLen = per * sl + (per - 1) * gg, start = clampTo(box[a] + box[L] / 2 - colLen / 2, colLen, C[L]);
      placed = new Map(all.map((o, j) => {
        const col = Math.floor(j / per), row = j % per, inCol = Math.min(per, N - col * per);
        const lane = cr > 0.75 ? cols - 1 - col : col; // kolom pertama menempel di tepi
        const off = (colLen - (inCol * sl + (inCol - 1) * gg)) / 2; // kolom terakhir yang tidak penuh: rata tengah
        return [o.id, { [b]: cs + lane * (sw + gg), [a]: start + off + row * (sl + gg), [W]: sw, [L]: sl }];
      }));
    }
    return slots.map(s => (placed.has(s.id) ? { ...s, place: placed.get(s.id) } : s));
  }
  const cams = old.map(s => s.place);
  const taken = [...slots.filter(s => !added.has(s.id) && s.enabled).map(s => s.place), ...zones];
  return slots.map(s => {
    if (!added.has(s.id)) return s;
    const r = cams.at(-1), { w, h } = r;
    const tries = [
      { x: r.x + w + gap, y: r.y }, { x: r.x - w - gap, y: r.y }, { x: r.x, y: r.y + h + gap }, { x: r.x, y: r.y - h - gap },
    ].map(t => ({ ...t, w, h }));
    const place = tries.find(t => t.x >= 0 && t.y >= 0 && t.x + w <= C.w && t.y + h <= C.h && !taken.some(o => hit(o, t))) ?? clampRect(tries[0], C);
    cams.push(place); taken.push(place);
    return { ...s, place };
  });
}

// Zona hijau (izin): frame kamera mengisi semua kotak hijau. Satu ukuran untuk semua frame, sebesar mungkin selama semuanya muat
// (sampai menyentuh sisi kotak, lebar atau tinggi). Frame dibagi ke kotak sebanding daya tampungnya (rata), kotak diurutkan
// kiri-atas ke kanan-bawah, urutan frame = urutan daftar (DC 1..n / urutan tile). Di tiap kotak: grid rata tengah, baris terakhir
// yang tidak penuh di tengah. Rasio = frame kamera pertama. Frame virtual tidak dipindah.
// Kotak yang saling tumpuk dipisah dulu: kotak terbesar utuh, kotak lain dikurangi bagian yang sudah dipakai (frame tidak bertabrakan).
// ponytail: zona merah di dalam kotak hijau diabaikan.
const minus = (a, b) => { // a dikurangi b: sampai 4 potongan (atas, bawah, kiri, kanan)
  if (!hit(a, b)) return [a];
  const y0 = Math.max(a.y, b.y), y1 = Math.min(a.y + a.h, b.y + b.h);
  return [
    { x: a.x, y: a.y, w: a.w, h: b.y - a.y },
    { x: a.x, y: b.y + b.h, w: a.w, h: a.y + a.h - b.y - b.h },
    { x: a.x, y: y0, w: b.x - a.x, h: y1 - y0 },
    { x: b.x + b.w, y: y0, w: a.x + a.w - b.x - b.w, h: y1 - y0 },
  ].filter(r => r.w > 1 && r.h > 1);
};
function disjoint(boxes) {
  const out = [];
  for (const b of boxes.toSorted((p, q) => q.w * q.h - p.w * p.h)) out.push(...out.reduce((ps, o) => ps.flatMap(p => minus(p, o)), [b]));
  return out;
}
export function fillBox(slots, boxes, gap = 32) {
  const cams = slots.filter(s => !s.image && s.enabled), N = cams.length;
  boxes = disjoint((boxes ?? []).filter(b => b.w > 0 && b.h > 0).map(({ x, y, w, h }) => ({ x, y, w, h })))
    .toSorted((p, q) => Math.round(p.y / 100) - Math.round(q.y / 100) || p.x - q.x);
  if (!N || !boxes.length) return slots;
  const ar = cams[0].place.w / cams[0].place.h;
  const fit = (len, size) => Math.max(0, Math.floor((len + gap) / (size + gap)));
  const caps = w => boxes.map(b => ({ c: fit(b.w, w), r: fit(b.h, w / ar) }));
  const room = w => caps(w).reduce((t, k) => t + k.c * k.r, 0);
  let lo = 1, hi = Math.max(...boxes.map(b => Math.min(b.w, b.h * ar)));
  if (room(lo) < N) return slots; // kotak terlalu kecil untuk semua frame: dibiarkan
  for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (room(m) >= N) lo = m; else hi = m; }
  const w = lo, h = w / ar, cap = caps(w);
  // bagi rata: tiap frame ke kotak yang paling longgar (isi / daya tampung paling kecil)
  const count = boxes.map(() => 0);
  for (let i = 0; i < N; i++) {
    let k = -1;
    cap.forEach((c, j) => { const t = c.c * c.r; if (count[j] < t && (k < 0 || count[j] / t < count[k] / (cap[k].c * cap[k].r))) k = j; });
    count[k]++;
  }
  const placed = new Map();
  let next = 0;
  boxes.forEach((b, j) => {
    const n = count[j], cols = Math.min(cap[j].c, n), rows = Math.ceil(n / cols || 0);
    const top = b.y + (b.h - (rows * h + (rows - 1) * gap)) / 2;
    for (let i = 0; i < n; i++) {
      const row = Math.floor(i / cols), inRow = Math.min(cols, n - row * cols);
      const left = b.x + (b.w - (inRow * w + (inRow - 1) * gap)) / 2;
      placed.set(cams[next++].id, { x: left + (i % cols) * (w + gap), y: top + row * (h + gap), w, h });
    }
  });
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
