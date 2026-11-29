// Popup Area scene: gambar area izinkan (hijau) / blok (merah) untuk scene yang dibuka atau scene baru, simpan dengan nama.
// Selama terbuka, kotak juga tampil di OBS (onDraft). Kotak putih = pratinjau posisi frame (preview).
import { place, addCorners } from '/editor-dom.js';
import { attachDrag } from '/shared/drag.js';
import { clampRect } from '/shared/geometry.js';
import { MAX_ZONES, MAX_ZONE_SETS } from '/shared/zones.js';

const $ = id => document.getElementById(id);
const C = { w: 1920, h: 1080 };
const X_ICON = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8"/></svg>';
// ditarik/diperbesar melewati tepi kanvas = dipotong di tepi (clampRect malah menggeser kotak ke dalam)
const clip = r => {
  const x = Math.max(r.x, 0), y = Math.max(r.y, 0);
  return { x, y, w: Math.max(0, Math.min(r.x + r.w, C.w) - x), h: Math.max(0, Math.min(r.y + r.h, C.h) - y) };
};

// sets(): scene tersimpan [{ id, name, rects }]. active(): id scene yang dibuka. slots(): frame sekarang.
// preview(rects): frame dengan posisi yang akan dipakai bila area ini disimpan (kotak putih). Tanpa preview: posisi sekarang.
// onSave({ id, name, rects }): simpan dan pakai. onDelete(id). onDraft(rects | null): gambar sementara di OBS (null = hapus).
export function createZoneDialog({ sets, active, slots, preview = () => slots(), onSave, onDelete, onDraft }) {
  const stage = $('zStage'), dlg = $('zDialog'), k = () => stage.clientWidth / C.w;
  let draft = null, allow = true, sel = -1, sure = false, sureTimer = 0;
  const msg = t => { $('zMsg').textContent = t; };

  // OBS cukup sekali per frame layar walau mouse gaming mengirim ratusan pointermove per detik
  let pending = null, raf = 0;
  const draw = rects => { pending = rects; raf ||= requestAnimationFrame(() => { raf = 0; onDraft(pending); }); };
  let ghostRaf = 0;
  const ghosts = () => { ghostRaf ||= requestAnimationFrame(() => { ghostRaf = 0; drawGhosts(); }); };
  const changed = () => { draw(draft.rects); ghosts(); msg(''); };

  const nextName = () => { let i = 1; while (sets().some(s => s.name.toLowerCase() === 'scene ' + i)) i++; return 'Scene ' + i; };

  function drawGhosts() {
    if (!draft) return;
    const kk = k();
    const els = preview(draft.rects).filter(s => s.enabled).map(s => { const d = document.createElement('div'); d.className = 'zf'; place(d, s.place, kk); return d; });
    $('zGhosts').replaceChildren(...els);
  }

  function hint() {
    $('zHint').textContent = sel >= 0
      ? 'Area dipilih: geser, tarik sudutnya, 1 / 2 ganti jenis, Del hapus'
      : draft.rects.length ? 'Tarik di tempat kosong untuk area baru, klik area untuk memilih' : 'Tarik di kanvas untuk menggambar area';
  }
  function select(i) {
    sel = i;
    stage.querySelectorAll('.zn').forEach((d, j) => d.classList.toggle('sel', j === i));
    hint();
  }

  function render() {
    const kk = k();
    const boxes = draft.rects.map((r, i) => {
      const d = document.createElement('div');
      d.className = (r.allow ? 'zn allow' : 'zn') + (i === sel ? ' sel' : '');
      place(d, r, kk);
      const x = document.createElement('button');
      x.type = 'button'; x.className = 'zx'; x.innerHTML = X_ICON; x.title = 'Hapus area';
      x.setAttribute('aria-label', 'Hapus area');
      x.addEventListener('pointerdown', e => e.stopPropagation());
      x.onclick = () => remove(i);
      d.append(x);
      const upd = nr => { draft.rects[i] = draft.rects[i].allow ? { ...nr, allow: true } : nr; place(d, draft.rects[i], k()); changed(); };
      attachDrag(d, addCorners(d), { get: () => draft.rects[i], scale: k, canResize: () => true, begin: () => select(i), move: nr => upd(clampRect(nr, C)), resize: nr => upd(clip(nr)), end: () => {} });
      return d;
    });
    const g = document.createElement('div');
    g.id = 'zGhosts';
    stage.replaceChildren(g, ...boxes);
    drawGhosts();
    for (const b of $('zKind').children) b.setAttribute('aria-pressed', String((b.dataset.k === 'allow') === allow));
    $('zCount').textContent = draft.rects.length + ' / ' + MAX_ZONES + ' area';
    $('zClear').disabled = !draft.rects.length;
    $('zDelete').hidden = !draft.id;
    hint();
  }

  function remove(i) {
    draft.rects.splice(i, 1);
    sel = -1;
    render(); changed();
  }

  function armDelete(on) {
    clearTimeout(sureTimer);
    sure = on;
    $('zDelete').textContent = on ? 'Yakin hapus scene?' : 'Hapus scene';
    $('zDelete').classList.toggle('danger', on);
    if (on) sureTimer = setTimeout(() => armDelete(false), 3000);
  }

  function load(s) {
    draft = s ? { id: s.id, rects: structuredClone(s.rects) } : { id: null, rects: [] };
    sel = -1;
    $('zName').value = s ? s.name : nextName();
    $('zTitle').textContent = s ? 'Area scene' : 'Scene baru';
    armDelete(false);
    render(); changed();
  }

  // Izinkan / Blok: jenis untuk area berikutnya; ada area dipilih = jenis area itu ikut diganti
  function setKind(a) {
    allow = a;
    if (sel >= 0) { const { allow: _, ...r } = draft.rects[sel]; draft.rects[sel] = a ? { ...r, allow: true } : r; changed(); }
    const keep = sel;
    render();
    select(keep);
  }

  // tarik di area kosong = area baru (jenis = pilihan Izinkan/Blok); klik tanpa tarik = lepas pilihan
  stage.addEventListener('pointerdown', e => {
    if ((e.target !== stage && e.target.id !== 'zGhosts' && !e.target.classList.contains('zf')) || e.button !== 0) return;
    e.preventDefault();
    select(-1);
    if (draft.rects.length >= MAX_ZONES) return msg('Maksimal ' + MAX_ZONES + ' area');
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
      if (!draft) return; // popup ditutup (Esc) di tengah menggambar
      if (r.w >= 16 && r.h >= 16) { draft.rects.push(kind(r)); sel = draft.rects.length - 1; }
      render(); changed();
    };
    stage.addEventListener('pointermove', mv); stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
  });

  dlg.addEventListener('keydown', e => {
    if (!draft || e.target.matches('input, textarea') || e.ctrlKey || e.altKey || e.metaKey) return;
    if (e.key === '1' || e.key === '2') { e.preventDefault(); setKind(e.key === '1'); }
    else if ((e.key === 'Delete' || e.key === 'Backspace') && sel >= 0) { e.preventDefault(); remove(sel); }
  });
  for (const b of $('zKind').children) b.onclick = () => setKind(b.dataset.k === 'allow');
  $('zClear').onclick = () => { draft.rects = []; sel = -1; render(); changed(); };
  $('zSave').onclick = () => {
    const name = $('zName').value.trim() || nextName();
    // Scene yang sedang diedit: nama baru = ganti nama (id tetap). Popup scene baru: nama yang sudah ada = timpa scene itu.
    const same = sets().find(s => s.name.toLowerCase() === name.toLowerCase());
    if (draft.id && same && same.id !== draft.id) return msg('Nama scene sudah dipakai');
    if (!draft.id && !same && sets().length >= MAX_ZONE_SETS) return msg('Maksimal ' + MAX_ZONE_SETS + ' scene');
    const id = draft.id ?? same?.id ?? 'z' + Date.now().toString(36);
    const rects = structuredClone(draft.rects);
    dlg.close();
    onSave({ id, name, rects });
  };
  $('zName').addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); $('zSave').click(); } });
  $('zDelete').onclick = () => {
    if (!sure) return armDelete(true);
    const id = draft.id;
    dlg.close();
    onDelete(id);
  };
  $('zClose').onclick = () => dlg.close();
  dlg.addEventListener('close', () => { cancelAnimationFrame(raf); raf = 0; draft = null; onDraft(null); }); // gambar di OBS hilang
  new ResizeObserver(() => { if (dlg.open && draft) render(); }).observe(stage);

  return {
    open(fresh = false) {
      dlg.showModal();
      load(fresh ? null : sets().find(s => s.id === active()) ?? sets()[0] ?? null);
    },
  };
}
