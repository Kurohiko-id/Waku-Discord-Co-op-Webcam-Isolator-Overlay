import test from 'node:test';
import assert from 'node:assert/strict';
import { avoidZones, validateZones, validateZoneSets, blockRects } from '../public/shared/zones.js';
import { autoLayout } from '../public/shared/bulk.js';
import { newSlot } from '../public/shared/layout.js';

const hit = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
const slots = n => Array.from({ length: n }, (_, i) => ({ ...newSlot('c' + i, i), crop: { x: 0, y: 0, w: 160, h: 90 } }));
const placed = (n, kind) => autoLayout(slots(n), kind, 32).map(s => s.place);
const inCanvas = r => r.x >= -0.5 && r.y >= -0.5 && r.x + r.w <= 1920.5 && r.y + r.h <= 1080.5;

test('validateZones: buang kotak rusak, jepit ke kanvas, on hanya bila ada kotak', () => {
  assert.deepEqual(validateZones({ on: true, rects: [] }), { on: false, rects: [], set: '' });
  const v = validateZones({ on: true, rects: [{ x: -10, y: 0, w: 100, h: 50 }, { x: 0, y: 0, w: 2, h: 50 }, null, { x: 'a' }] });
  assert.deepEqual(v, { on: true, rects: [{ x: 0, y: 0, w: 100, h: 50 }], set: '' });
});

test('avoidZones: tanpa tabrakan = tidak berubah', () => {
  const rs = placed(5, 'bottom');
  assert.equal(avoidZones(rs, 'bottom', [{ x: 0, y: 0, w: 300, h: 300 }]).rects, rs);
});

test('avoidZones rata bawah: zona di tengah bawah, frame pindah ke celah kiri/kanan tetap di bawah', () => {
  const zone = { x: 760, y: 900, w: 400, h: 180 };
  const { rects, ok } = avoidZones(placed(5, 'bottom'), 'bottom', [zone]);
  assert.ok(ok);
  assert.ok(rects.every(r => !hit(r, zone) && inCanvas(r) && Math.abs(r.y + r.h - 1048) < 1));
});

test('avoidZones kiri-kanan dan tengah: tidak menimpa zona', () => {
  const zones = [{ x: 0, y: 400, w: 400, h: 300 }, { x: 860, y: 440, w: 200, h: 200 }];
  for (const kind of ['sides', 'center', 'grid']) {
    const { rects, ok } = avoidZones(placed(8, kind), kind, zones);
    assert.ok(ok, kind);
    assert.ok(rects.every(r => inCanvas(r) && zones.every(z => !hit(r, z))), kind);
  }
});

test('avoidZones: kanvas penuh zona = ok false, posisi asli', () => {
  const rs = placed(3, 'top');
  const r = avoidZones(rs, 'top', [{ x: 0, y: 0, w: 1920, h: 1080 }]);
  assert.equal(r.ok, false);
  assert.equal(r.rects, rs);
});

test('avoidZones rata tepi: tepinya sendiri tertutup zona, kelompok pindah ke celah tersisa (layout pemilik)', () => {
  const zones = [{ x: 0, y: 0, w: 1920, h: 873 }, { x: 11, y: 1020, w: 1909, h: 60 }, { x: 1575, y: 873, w: 345, h: 163 }, { x: 4, y: 864, w: 586, h: 202 }];
  for (const kind of ['bottom', 'top', 'sides']) {
    const { rects, ok } = avoidZones(placed(3, kind), kind, zones, 32);
    assert.ok(ok, kind);
    assert.ok(rects.every(r => inCanvas(r) && !zones.some(z => hit(r, z))), kind);
  }
});

test('avoidZones: kelompok tidak muat digeser, disusun ulang di area kosong terbesar (layout pemilik, rata kiri 4 frame)', () => {
  const zones = [{ x: 0, y: 0, w: 1920, h: 873 }, { x: 11, y: 1020, w: 1909, h: 60 }, { x: 1575, y: 873, w: 345, h: 163 }, { x: 4, y: 864, w: 586, h: 202 }];
  for (const kind of ['left', 'right', 'grid', 'column']) {
    const { rects, ok } = avoidZones(placed(4, kind), kind, zones, 32);
    assert.ok(ok, kind);
    assert.ok(rects.every(r => inCanvas(r) && !zones.some(z => hit(r, z)) && r.w > 150), kind);
    assert.ok(!rects.some((a, i) => rects.some((b, j) => i < j && hit(a, b))), kind + ' saling tumpuk');
  }
});

test('avoidZones kiri-kanan: tiap kolom menempel ke tepi area kosongnya (layout pemilik)', () => {
  const zones = [{ x: 0, y: 0, w: 1920, h: 873 }, { x: 11, y: 1020, w: 1909, h: 60 }, { x: 1575, y: 873, w: 345, h: 163 }, { x: 4, y: 864, w: 586, h: 202 }];
  const { rects, ok } = avoidZones(placed(4, 'sides'), 'sides', zones, 32);
  assert.ok(ok);
  assert.ok(rects.every(r => !zones.some(z => hit(r, z))));
  assert.equal(Math.round(Math.min(...rects.map(r => r.x))), 590);
  assert.equal(Math.round(Math.max(...rects.map(r => r.x + r.w))), 1575);
});

test('zona izinkan: frame hanya di dalam hijau, blok di dalam hijau tetap dihindari', () => {
  assert.equal(validateZones({ on: true, rects: [{ x: 0, y: 0, w: 100, h: 50, allow: true }] }).rects[0].allow, true);
  const green = { x: 400, y: 600, w: 1200, h: 400, allow: true }, red = { x: 900, y: 600, w: 200, h: 400 };
  const zones = blockRects([green, red]);
  for (const kind of ['bottom', 'left', 'sides', 'grid']) {
    const { rects, ok } = avoidZones(placed(4, kind), kind, zones, 32);
    assert.ok(ok, kind);
    for (const r of rects) {
      assert.ok(r.x >= green.x - 0.5 && r.y >= green.y - 0.5 && r.x + r.w <= green.x + green.w + 0.5 && r.y + r.h <= green.y + green.h + 0.5, kind + ' di dalam hijau');
      assert.ok(!hit(r, red), kind + ' tidak di merah');
    }
  }
  assert.deepEqual(blockRects([red]), [red]);
});

test('zona tersimpan: zona lama jadi "Zona 1", set tidak dikenal dikosongkan, id ganda dibuang', async () => {
  const { validateLayout } = await import('../public/shared/layout.js');
  const old = validateLayout({ slots: [], zones: { on: true, rects: [{ x: 0, y: 0, w: 100, h: 50 }] } });
  assert.deepEqual(old.zoneSets, [{ id: 'z1', name: 'Zona 1', rects: [{ x: 0, y: 0, w: 100, h: 50 }] }]);
  assert.equal(old.zones.set, 'z1');
  const l = validateLayout({ slots: [], zones: { on: false, rects: [], set: 'nope' }, zoneSets: [{ id: 'a', name: ' Val ', rects: [] }, { id: 'a', name: 'dup' }, { name: 'tanpa id' }] });
  assert.deepEqual(l.zoneSets, [{ id: 'sc1', name: 'Scene 1', rects: [] }, { id: 'a', name: 'Val', rects: [] }]);
  assert.equal(l.zones.set, 'sc1');
});

test('scene: scene lain menyimpan susunan frame sendiri, scene yang dibuka memakai slots layout', async () => {
  const { validateLayout } = await import('../public/shared/layout.js');
  const a = newSlot('a', 0), b = newSlot('b', 0);
  const l = validateLayout({ slots: [a], zones: { on: false, rects: [], set: 's1' }, zoneSets: [{ id: 's1', name: 'Freetalk', rects: [], slots: [b] }, { id: 's2', name: 'In game', rects: [], slots: [b] }, { id: 's3', name: 'Rusak', rects: [], slots: 'x' }] });
  assert.equal(l.zones.set, 's1');
  assert.equal(l.slots[0].id, 'a');
  assert.equal(l.zoneSets[0].slots, undefined, 'scene yang dibuka tidak menyimpan salinan');
  assert.equal(l.zoneSets[1].slots[0].id, 'b');
  assert.equal(l.zoneSets[2].slots, undefined, 'susunan rusak dibuang');
});

test('validateZoneSets: susunan Party Voice per scene (kind) disimpan bila valid', () => {
  const [a, b] = validateZoneSets([{ id: 'a', name: 'A', rects: [], kind: 'bottom' }, { id: 'b', name: 'B', rects: [], kind: '<x>' }]);
  assert.equal(a.kind, 'bottom');
  assert.equal('kind' in b, false);
});
