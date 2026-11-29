// Popup Zona: gambar zona izinkan (hijau) / blok (merah), simpan dengan nama. Selama terbuka, kotak juga tampil di OBS (onDraft).
import { place, addCorners } from '/editor-dom.js';
import { attachDrag } from '/shared/drag.js';
import { clampRect } from '/shared/geometry.js';
import { MAX_ZONES, MAX_ZONE_SETS } from '/shared/zones.js';

const $ = id => document.getElementById(id);
const C = { w: 1920, h: 1080 };
const SVG = 'http://www.w3.org/2000/svg';
// ditarik/diperbesar melewati tepi kanvas = dipotong di tepi (clampRect malah menggeser kotak ke dalam)
const clip = r => {
  const x = Math.max(r.x, 0), y = Math.max(r.y, 0);
  return { x, y, w: Math.max(0, Math.min(r.x + r.w, C.w) - x), h: Math.max(0, Math.min(r.y + r.h, C.h) - y) };
};

function thumb(rects) {
  const s = document.createElementNS(SVG, 'svg');
  s.setAttribute('viewBox', '0 0 1920 1080');
  s.setAttribute('aria-hidden', 'true');
  for (const r of rects) {
    const e = document.createElementNS(SVG, 'rect');
    for (const [a, v] of [['x', r.x], ['y', r.y], ['width', r.w], ['height', r.h]]) e.setAttribute(a, v);
    if (r.allow) e.classList.add('allow');
    s.append(e);
  }
  return s;
}

// sets(): zona tersimpan [{ id, name, rects }]. active(): id zona yang dipakai. slots(): frame sekarang (latar samar).
// onSave({ id, name, rects }): simpan dan pakai. onDelete(id). onDraft(rects | null): gambar sementara di OBS (null = hapus).
export function createZoneDialog({ sets, active, slots, onSave, onDelete, onDraft }) {
  const stage = $('zStage'), k = () => stage.clientWidth / C.w;
  let draft = null, allow = true, sure = false, sureTimer = 0;
  const msg = t => { $('zMsg').textContent = t; };

  // OBS cukup sekali per frame layar walau mouse gaming mengirim ratusan pointermove per detik
  let pending = null, raf = 0;
  const draw = rects => { pending = rects; raf ||= requestAnimationFrame(() => { raf = 0; onDraft(pending); }); };
  const changed = () => { draw(draft.rects); msg(''); };

  const nextName = () => { let i = 1; while (sets().some(s => s.name.toLowerCase() === 'scene ' + i)) i++; return 'Scene ' + i; };

  function renderLib() {
    const cards = sets().map(s => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'z-card'; b.title = s.name;
      b.setAttribute('aria-pressed', String(s.id === draft.id));
      const name = document.createElement('span');
      name.textContent = s.name;
      b.append(thumb(s.rects), name);
      b.onclick = () => load(s);
      return b;
    });
    const fresh = document.createElement('button');
    fresh.type = 'button'; fresh.className = 'z-card new'; fresh.textContent = '+ Baru';
    fresh.setAttribute('aria-pressed', String(!draft.id));
    fresh.onclick = () => load(null);
    $('zLib').replaceChildren(...cards, fresh);
  }

  function render() {
    const kk = k();
    const ghosts = slots().filter(s => s.enabled).map(s => { const d = document.createElement('div'); d.className = 'zf'; place(d, s.place, kk); return d; });
    const boxes = draft.rects.map((r, i) => {
      const d = document.createElement('div');
      d.className = r.allow ? 'zn allow' : 'zn';
      place(d, r, kk);
      const x = document.createElement('button');
      Object.assign(x, { type: 'button', className: 'zx', textContent: '✕', title: 'Hapus kotak' });
      x.setAttribute('aria-label', 'Hapus kotak');
      x.addEventListener('pointerdown', e => e.stopPropagation());
      x.onclick = () => { draft.rects.splice(i, 1); render(); changed(); };
      d.append(x);
      const upd = nr => { draft.rects[i] = draft.rects[i].allow ? { ...nr, allow: true } : nr; place(d, draft.rects[i], k()); changed(); };
      attachDrag(d, addCorners(d), { get: () => draft.rects[i], scale: k, canResize: () => true, move: nr => upd(clampRect(nr, C)), resize: nr => upd(clip(nr)), end: () => {} });
      return d;
    });
    stage.replaceChildren(...ghosts, ...boxes);
    for (const b of $('zKind').children) b.setAttribute('aria-pressed', String((b.dataset.k === 'allow') === allow));
    $('zCount').textContent = draft.rects.length + ' / ' + MAX_ZONES + ' kotak';
    $('zDelete').hidden = !draft.id;
  }

  function armDelete(on) {
    clearTimeout(sureTimer);
    sure = on;
    $('zDelete').textContent = on ? 'Yakin hapus?' : 'Hapus';
    $('zDelete').classList.toggle('danger', on);
    if (on) sureTimer = setTimeout(() => armDelete(false), 3000);
  }

  function load(s) {
    draft = s ? { id: s.id, rects: structuredClone(s.rects) } : { id: null, rects: [] };
    $('zName').value = s ? s.name : nextName();
    armDelete(false);
    renderLib(); render(); changed();
  }

  // tarik di area kosong = kotak baru (jenis = pilihan Izinkan/Blok)
  stage.addEventListener('pointerdown', e => {
    if (e.target !== stage || e.button !== 0) return;
    if (draft.rects.length >= MAX_ZONES) return msg('Maksimal ' + MAX_ZONES + ' kotak');
    e.preventDefault();
    const pt = ev => { const b = stage.getBoundingClientRect(), kk = k(); return { x: (ev.clientX - b.left) / kk, y: (ev.clientY - b.top) / kk }; };
    const a = pt(e), d = document.createElement('div');
    d.className = allow ? 'zn allow' : 'zn';
    stage.append(d);
    let r = { x: a.x, y: a.y, w: 0, h: 0 };
    const kind = nr => (allow ? { ...nr, allow: true } : nr);
    stage.setPointerCapture(e.pointerId);
    const mv = ev => {
      const b = pt(ev);
      r = clip({ x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), w: Math.abs(b.x - a.x), h: Math.abs(b.y - a.y) });
      place(d, r, k());
      draw([...draft.rects, kind(r)]);
    };
    const up = () => {
      stage.removeEventListener('pointermove', mv); stage.removeEventListener('pointerup', up); stage.removeEventListener('pointercancel', up);
      d.remove();
      if (r.w >= 16 && r.h >= 16) draft.rects.push(kind(r));
      render(); changed();
    };
    stage.addEventListener('pointermove', mv); stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
  });

  for (const b of $('zKind').children) b.onclick = () => { allow = b.dataset.k === 'allow'; render(); };
  $('zClear').onclick = () => { draft.rects = []; render(); changed(); };
  $('zSave').onclick = () => {
    const name = $('zName').value.trim() || nextName();
    // Scene yang sedang diedit: nama baru = ganti nama (id tetap). Popup scene baru: nama yang sudah ada = timpa scene itu.
    const same = sets().find(s => s.name.toLowerCase() === name.toLowerCase());
    if (draft.id && same && same.id !== draft.id) return msg('Nama scene sudah dipakai');
    if (!draft.id && !same && sets().length >= MAX_ZONE_SETS) return msg('Maksimal ' + MAX_ZONE_SETS + ' zona tersimpan');
    const id = draft.id ?? same?.id ?? 'z' + Date.now().toString(36);
    onSave({ id, name, rects: structuredClone(draft.rects) });
    draft.id = id;
    $('zName').value = name;
    renderLib(); render();
    msg('Tersimpan dan dipakai: ' + name);
  };
  $('zDelete').onclick = () => {
    if (!sure) return armDelete(true);
    onDelete(draft.id);
    load(null);
  };
  $('zClose').onclick = () => $('zDialog').close();
  $('zDialog').addEventListener('close', () => { cancelAnimationFrame(raf); raf = 0; onDraft(null); }); // gambar di OBS hilang
  new ResizeObserver(() => { if ($('zDialog').open && draft) render(); }).observe(stage);

  return {
    open(fresh = false) {
      $('zDialog').showModal();
      load(fresh ? null : sets().find(s => s.id === active()) ?? sets()[0] ?? null);
    },
  };
}
