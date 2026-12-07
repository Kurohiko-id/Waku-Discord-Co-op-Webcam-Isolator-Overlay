import test from 'node:test';
import assert from 'node:assert/strict';
import { discordTiles } from '../public/shared/discord-grid.js';

// Angka dari screenshot Discord maximize 1920x1032 (tile utuh, tanpa inset)
const near = (a, b, tol = 4) => Math.abs(a - b) <= tol;
const check = (n, expect) => {
  const t = discordTiles(n, undefined, 1);
  assert.equal(t.length, n);
  for (const [i, x, y, w, h] of expect) {
    const r = t[i];
    assert.ok(near(r.x, x) && near(r.y, y) && near(r.w, w) && near(r.h, h), `n=${n} tile ${i}: ${JSON.stringify(r)}`);
  }
};

test('discordTiles cocok dengan susunan Discord di screenshot', () => {
  check(5, [[0, 295, 222, 535, 301], [3, 566, 529, 535, 301]]);
  check(6, [[5, 1378, 529, 535, 301]]);
  check(8, [[0, 307, 78, 527, 296], [6, 573, 684, 527, 296]]);
  check(7, [[6, 841, 684, 527, 296]]); // screenshot 7 orang sidebarnya lebih sempit (geser -7 px); di sini: tile terakhir di tengah
  check(13, [[0, 309, 77, 393, 220], [12, 908, 760, 393, 220]]);
});

test('discordTiles: inset tetap di tengah tile', () => {
  const [a] = discordTiles(2, undefined, 1), [b] = discordTiles(2, undefined, 0.9);
  assert.ok(near(a.x + a.w / 2, b.x + b.w / 2, 0.01) && near(b.w, a.w * 0.9, 0.01));
});

test('partySlots: tepat n frame DC 1..n, deteksi nonaktif, virtual tetap, kelebihan dibuang', async () => {
  const { partySlots } = await import('../public/shared/discord-grid.js');
  const { newSlot } = await import('../public/shared/layout.js');
  const mk = (id, name, y, extra = {}) => ({ ...newSlot(id, 0), name, discordId: 'u' + id, detect: true, crop: { x: 300, y, w: 100, h: 56 }, ...extra });
  const make = (slots) => newSlot('n' + slots.length, slots.length);
  const slots = [mk('a', 'Piggy', 500), { ...newSlot('v', 0), image: 'x.png' }, mk('b', 'Pai', 100), mk('c', 'Poi', 300, { enabled: false })];
  const two = partySlots(structuredClone(slots), 2, { w: 1920, h: 1032 }, make);
  assert.deepEqual(two.slots.map(s => s.image ? 'V' : s.name), ['DC 1', 'V', 'DC 2']);
  assert.deepEqual(two.dropped, ['c']);
  assert.ok(two.slots.every(s => s.image || (!s.detect && !s.discordId && s.enabled)));
  const five = partySlots(structuredClone(slots), 5, { w: 1920, h: 1032 }, make);
  assert.equal(five.slots.filter(s => !s.image).length, 5);
  assert.equal(five.slots.find(s => s.name === 'DC 5').crop.y > 400, true);
});

test('partyPlace: sampai 7 rata bawah, 8-9 rata atas, 10+ kiri-kanan; virtual tidak dipindah', async () => {
  const { partyPlace, partyKind } = await import('../public/shared/discord-grid.js');
  const { newSlot } = await import('../public/shared/layout.js');
  assert.deepEqual([2, 7, 8, 9, 10, 16].map(partyKind), ['bottom', 'bottom', 'top', 'top', 'sides', 'sides']);
  const mk = n => [...Array.from({ length: n }, (_, i) => ({ ...newSlot('c' + i, i), crop: { x: 0, y: 0, w: 160, h: 90 } })), { ...newSlot('v', 0), image: 'x.png', place: { x: 5, y: 6, w: 100, h: 100 } }];
  const cams = out => out.filter(s => !s.image);
  const b = partyPlace(mk(5), 32);
  assert.ok(cams(b).every(s => Math.abs(s.place.y + s.place.h - (1080 - 32)) < 1));
  assert.deepEqual(b.find(s => s.image).place, { x: 5, y: 6, w: 100, h: 100 });
  assert.ok(cams(partyPlace(mk(8), 32)).every(s => Math.abs(s.place.y - 32) < 1));
  assert.ok(cams(partyPlace(mk(12), 32)).every(s => Math.abs(s.place.x - 32) < 1 || Math.abs(s.place.x + s.place.w - (1920 - 32)) < 1));
});

test('partyPlace: susunan yang diingat menang atas aturan jumlah orang', async () => {
  const { partyPlace } = await import('../public/shared/discord-grid.js');
  const { newSlot } = await import('../public/shared/layout.js');
  const cams = Array.from({ length: 7 }, (_, i) => ({ ...newSlot('c' + i, i), crop: { x: 0, y: 0, w: 160, h: 90 } }));
  assert.ok(partyPlace(cams, 32, 'top').every(s => Math.abs(s.place.y - 32) < 1), '7 orang tetap rata atas');
  assert.ok(partyPlace(cams, 32).every(s => Math.abs(s.place.y + s.place.h - 1048) < 1), 'tanpa ingatan: rata bawah');
});

test('Kalibrasi: tile mengikuti area yang ditandai, capture ukuran lain diskalakan, data rusak dibuang', async () => {
  const { validateCallArea } = await import('../public/shared/layout.js');
  const call = { x: 100, y: 50, w: 800, h: 450, fw: 1280, fh: 720 };
  const t = discordTiles(1, { w: 1280, h: 720, call }, 1);
  assert.ok(t[0].x >= 100 && t[0].y >= 50 && t[0].x + t[0].w <= 900.5 && t[0].y + t[0].h <= 500.5);
  assert.ok(Math.abs(t[0].w - 800) < 1); // 16:9 pas di area 16:9
  const big = discordTiles(1, { w: 2560, h: 1440, call }, 1); // capture 2x: posisi ikut 2x
  assert.ok(Math.abs(big[0].x - t[0].x * 2) < 1 && Math.abs(big[0].w - t[0].w * 2) < 1);
  assert.equal(validateCallArea({ x: 0, y: 0, w: 10, h: 10, fw: 1280, fh: 720 }), null);
  assert.equal(validateCallArea({ x: 0, y: 0, w: 100, h: 100 }), null);
  assert.deepEqual(validateCallArea({ x: -5, y: 0, w: 200, h: 100, fw: 1280, fh: 720 }), { x: 0, y: 0, w: 200, h: 100, fw: 1280, fh: 720 });
});

test('Kamera saya: tile sendiri dilewati, n tile Discord jadi n-1 frame', async () => {
  const { partySlots, discordTiles } = await import('../public/shared/discord-grid.js');
  const { newSlot } = await import('../public/shared/layout.js');
  const make = (slots) => newSlot('n' + slots.length, slots.length);
  const f = { w: 1920, h: 1032 }, t = discordTiles(4, f);
  const crops = self => partySlots([], 4, f, make, 32, 'bottom', [], self).slots.map(s => s.crop);
  const near = (a, b) => Math.abs(a.x - b.x) < 1 && Math.abs(a.y - b.y) < 1;
  const first = crops('first'), last = crops('last');
  assert.equal(first.length, 3);
  assert.ok(near(first[0], t[1]) && near(first[2], t[3]));
  assert.ok(near(last[0], t[0]) && near(last[2], t[2]));
  assert.equal(crops('').length, 4);
  assert.equal(partySlots([], 2, f, make, 32, 'bottom', [], 'first').slots.length, 1);
});

test('partyAuto: tile kita dari urutan nama (abaikan huruf besar/kecil), dilewati partySlots', async () => {
  const { partyAuto, partySlots, discordTiles } = await import('../public/shared/discord-grid.js');
  const { newSlot } = await import('../public/shared/layout.js');
  const members = [{ id: 'a', name: 'rin' }, { id: 'me', name: 'Hiro' }, { id: 'b', name: 'Bima' }, { id: 'c', name: 'Kuro' }];
  const auto = partyAuto(members, 'me');
  assert.deepEqual([auto.n, auto.self], [4, 1]); // Bima, Hiro, Kuro, rin
  assert.equal(partyAuto(members, 'x').self, ''); // akun kita tidak ketemu: tidak ada tile dilewati
  const f = { w: 1920, h: 1032 }, t = discordTiles(4, f);
  const crops = partySlots([], 4, f, s => newSlot('n' + s.length, s.length), 32, 'bottom', [], auto.self).slots.map(s => s.crop);
  const near = (p, q) => Math.abs(p.x - q.x) < 1 && Math.abs(p.y - q.y) < 1;
  assert.equal(crops.length, 3);
  assert.ok(near(crops[0], t[0]) && near(crops[1], t[2]) && near(crops[2], t[3]));
  const owned = partySlots([], 4, f, s => newSlot('n' + s.length, s.length), 32, 'bottom', [], auto.self, auto.sorted).slots;
  assert.deepEqual(owned.map(s => [s.discordId, s.name, s.detect]), [['b', 'Bima', true], ['c', 'Kuro', true], ['a', 'rin', true]]); // frame ke-i = akun tile ke-i, kita dilewati
});

test('Bebas: kolom ditumpuk ulang tanpa celah dan tetap rata tengah; frame keluar jalur ditarik masuk', async () => {
  const { partySlots } = await import('../public/shared/discord-grid.js');
  const { newSlot } = await import('../public/shared/layout.js');
  const f = { w: 1920, h: 1032 }, make = s => newSlot('n' + s.length, s.length);
  const m = [{ id: 'a', name: 'A' }, { id: 'b', name: 'B' }, { id: 'c', name: 'C' }, { id: 'd', name: 'D' }];
  // kolom kanan yang digeser sendiri: x 1600, y 40 / 300 / 560
  const three = partySlots([], 3, f, make, 32, 'right', [], undefined, m.slice(0, 3)).slots
    .map((s, i) => ({ ...s, place: { x: 1600, y: 40 + i * 260, w: 300, h: 200 } }));
  const left = partySlots(structuredClone(three), 2, f, make, 32, 'free', [], undefined, [m[0], m[2]]).slots; // B keluar
  assert.deepEqual(left.map(s => [s.discordId, s.place.y]), [['a', 170], ['c', 430]]); // tengah kolom tetap di y 400
  const join = partySlots(structuredClone(three), 4, f, make, 32, 'free', [], undefined, m).slots; // D masuk: tinggi 1020 > ruang, mulai dari atas
  assert.deepEqual(join.map(s => s.place.y), [0, 260, 520, 780]);
  assert.ok(join.every(s => s.place.x === 1600 && s.place.w === 300));
  const stray = structuredClone(three); stray[1].place = { x: 900, y: 300, w: 250, h: 170 }; // B nyasar ke kiri
  const back = partySlots(stray, 3, f, make, 32, 'free', [], undefined, m.slice(0, 3)).slots;
  assert.ok(back.every(s => s.place.x === 1600 && s.place.w === 300));
  assert.deepEqual(back.map(s => s.place.y), [68, 300, 532]); // kolom berlubang: jarak bawaan 32, tengah tetap y 400
  // 14 orang di kolom tengah: dibagi ke beberapa kolom dan diperkecil, semua masuk kanvas
  const m14 = Array.from({ length: 14 }, (_, i) => ({ id: 'p' + i, name: 'P' + String(i).padStart(2, '0') }));
  const mid3 = three.map(s => ({ ...s, place: { ...s.place, x: 800 } }));
  const many = partySlots(structuredClone(mid3), 14, f, make, 32, 'free', [], undefined, m14).slots;
  const inside = r => r.x >= 0 && r.y >= 0 && r.x + r.w <= 1920.01 && r.y + r.h <= 1080.01;
  assert.equal(many.length, 14);
  assert.ok(many.every(s => inside(s.place)), JSON.stringify(many.map(s => s.place)));
  assert.ok(!many.some((s, i) => many.some((o, j) => j > i && s.place.x < o.place.x + o.place.w - 0.01 && o.place.x < s.place.x + s.place.w - 0.01 && s.place.y < o.place.y + o.place.h - 0.01 && o.place.y < s.place.y + s.place.h - 0.01)));
  const fewer = partySlots(structuredClone(many), 12, f, make, 32, 'free', [], undefined, m14.slice(0, 12)).slots; // grid tetap satu kelompok
  assert.ok(fewer.every(s => inside(s.place)));
  // kolom kanan yang dibagi: kolom pertama tetap menempel di tepi kanan
  const right14 = partySlots(structuredClone(three), 14, f, make, 32, 'free', [], undefined, m14).slots;
  assert.ok(right14.every(s => inside(s.place)) && Math.max(...right14.map(s => s.place.x + s.place.w)) >= 1899);
  const right = partySlots(structuredClone(three), 2, f, make, 32, 'right', [], undefined, [m[0], m[2]]).slots; // susunan otomatis: tetap kolom kanan
  assert.ok(right.every(s => s.place.x === right[0].place.x) && right[0].place.y !== right[1].place.y);
});

test('fillBox: zona hijau diisi grid sebesar mungkin, sedikit = besar sampai sisi kotak, banyak = mengecil di dalam', async () => {
  const { fillBox } = await import('../public/shared/discord-grid.js');
  const { newSlot } = await import('../public/shared/layout.js');
  const box = { x: 400, y: 200, w: 1000, h: 700 };
  const cams = n => Array.from({ length: n }, (_, i) => ({ ...newSlot('c' + i, i), enabled: true, place: { x: 0, y: 0, w: 160, h: 90 } }));
  const inBox = r => r.x >= box.x - 0.01 && r.y >= box.y - 0.01 && r.x + r.w <= box.x + box.w + 0.01 && r.y + r.h <= box.y + box.h + 0.01;
  // dua kotak sama besar: frame dibagi rata, satu ukuran, semua di dalam kotaknya
  const b2 = [{ x: 1000, y: 100, w: 600, h: 300 }, { x: 100, y: 100, w: 600, h: 300 }];
  const split = fillBox(cams(6), b2, 20).map(s => s.place);
  const inB = (r, b) => r.x >= b.x - 0.01 && r.y >= b.y - 0.01 && r.x + r.w <= b.x + b.w + 0.01 && r.y + r.h <= b.y + b.h + 0.01;
  assert.deepEqual([split.filter(r => inB(r, b2[1])).length, split.filter(r => inB(r, b2[0])).length], [3, 3]);
  assert.ok(split.every(r => Math.abs(r.w - split[0].w) < 0.01));
  assert.ok(inB(split[0], b2[1])); // kotak kiri diisi duluan
  // bentuk L (dua kotak tumpuk di sudut): frame tidak bertabrakan
  const L = fillBox(cams(11), [{ x: 0, y: 0, w: 1900, h: 160 }, { x: 0, y: 0, w: 260, h: 1000 }], 20).map(s => s.place);
  const overlap = (p, q) => p.x < q.x + q.w - 0.01 && q.x < p.x + p.w - 0.01 && p.y < q.y + q.h - 0.01 && q.y < p.y + p.h - 0.01;
  assert.ok(!L.some((p, i) => L.some((q, j) => j > i && overlap(p, q))), JSON.stringify(L));
  const box1 = [box];
  const two = fillBox(cams(2), box1, 20).map(s => s.place);
  assert.ok(two.every(inBox));
  assert.ok(Math.abs(two[0].w * 2 + 20 - 1000) < 0.01 || Math.abs(two[0].h * 2 + 20 - 700) < 0.01); // menyentuh sisi kotak
  assert.ok(Math.abs(two[0].w / two[0].h - 16 / 9) < 0.001); // rasio tetap
  const many = fillBox(cams(16), box1, 20).map(s => s.place);
  assert.ok(many.every(inBox) && many[0].w < two[0].w);
  const virt = { ...newSlot('v', 0), image: 'x.png', place: { x: 5, y: 5, w: 50, h: 50 } };
  assert.deepEqual(fillBox([virt, ...cams(2)], box1, 20)[0].place, virt.place); // frame virtual tidak dipindah
});

test('Share: tile share screen di depan grid dilewati, tile orang mulai sesudahnya', async () => {
  const { partySlots, discordTiles } = await import('../public/shared/discord-grid.js');
  const { newSlot } = await import('../public/shared/layout.js');
  const make = (slots) => newSlot('n' + slots.length, slots.length);
  const f = { w: 1920, h: 1032, shares: 2 }, t = discordTiles(7, f); // 2 share + 5 orang, kita tile orang pertama
  const crops = partySlots([], 5, f, make, 32, 'bottom', [], 0).slots.map(s => s.crop);
  assert.equal(crops.length, 4);
  crops.forEach((c, i) => assert.ok(Math.abs(c.x - t[i + 3].x) < 1 && Math.abs(c.y - t[i + 3].y) < 1, 'frame ' + i));
});

test('partyAuto: yang share screen di depan, sisanya urut nama', async () => {
  const { partyAuto } = await import('../public/shared/discord-grid.js');
  const members = [{ id: 'me', name: 'AAAAA' }, { id: 'b', name: 'Binx' }, { id: 'x', name: 'aXo' }, { id: 'k', name: 'Kawai' }];
  const a = partyAuto(members, 'me', new Set(['b']));
  assert.deepEqual(a.sorted.map(m => m.name), ['Binx', 'AAAAA', 'aXo', 'Kawai']);
  assert.equal(a.self, 1);
});
