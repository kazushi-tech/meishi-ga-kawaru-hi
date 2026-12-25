import { load, update, patch } from './state.js';
import { products, occasions, data } from './data.js';
import { toast, copy } from './common.js';
import { view, count, lead, filters, listHtml, detailHtml, tenpoOf, soukoRow, soukoTable, STATUS } from '../lib/tenpo-view.mjs';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const [P, O, seeds, geo] = await Promise.all([products(), occasions(), data('orders'), data('geo')]);
const box = $('[data-detail]'), list = $('[data-list]'), ff = $('[data-filters]'), dlg = $('#souko');
const T = () => tenpoOf(load().tenpo);
const edit = (fn) => update((s) => { s.tenpo = tenpoOf(s.tenpo); fn(s.tenpo); });
const all = () => { const t = T(); return [...load().orders.map((o) => ({ ...o, mine: true })), ...seeds].map((o) => view(o, t)); };
let filter = 'all', vs = all();
const fromHash = location.hash.slice(1); // 番号は英数字だけなので、そのまま比べる
let sel = (vs.find((v) => v.id === fromHash) || vs.find((v) => v.mine) || vs.find((v) => v.status === 'kakunin') || vs[0]).id;
const cur = () => vs.find((v) => v.id === sel);

function side() {
  vs = all(); const c = count(vs);
  $('[data-lead]').textContent = lead(c);
  if (!ff.contains(document.activeElement)) ff.innerHTML = filters(c, filter);
  else $$('input', ff).forEach((i) => { $('b', i.parentElement).textContent = c[i.value]; });
  list.innerHTML = listHtml(vs, sel, filter, O);
}
const paint = () => { side(); box.innerHTML = detailHtml(cur(), { products: P, occasions: O, geo, t: T() }); };
function choose(id, move) {
  sel = id; paint();
  const narrow = matchMedia('(max-width:860px)').matches;
  if (move || narrow) { $('[data-dh]').focus({ preventScroll: true }); if (narrow || box.getBoundingClientRect().top < 0) box.scrollIntoView({ block: 'start' }); }
  else $(`[data-id="${CSS.escape(id)}"]`)?.focus();
}
ff.addEventListener('change', (e) => { filter = e.target.value; side(); });
ff.addEventListener('submit', (e) => e.preventDefault());
list.addEventListener('click', (e) => { const b = e.target.closest('[data-id]'); if (b) choose(b.dataset.id); });

const setStatus = (v, st) => { if (v.mine) patch(v.id, (o) => { o.status = st; }); else edit((t) => { t.st = { ...t.st, [v.id]: st }; }); };
box.addEventListener('change', (e) => {
  const i = e.target.closest('[data-ji]'); if (!i) return;
  const { ji: n, pos } = i.dataset, name = i.name, val = i.value;
  edit((t) => { const f = { ...(t.fix[sel] || {}) }, a = [...(f[n] ?? n)]; a[+pos] = val; f[n] = a.join(''); if (f[n] === n) delete f[n]; t.fix = { ...t.fix, [sel]: f }; });
  paint(); $$('input', box).find((x) => x.name === name && x.checked)?.focus();
});
box.addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return; const v = cur();
  if (b.dataset.ok) {
    const k = b.dataset.ok, was = b.getAttribute('aria-pressed') === 'true';
    edit((t) => { const a = (t.ok[sel] || []).filter((x) => x !== k); t.ok = { ...t.ok, [sel]: was ? a : [...a, k] }; });
    // 注文と一緒に「確かめ済み」で届いた物は、確かめ直しても済のまま
    paint();
    const btns = $$('[data-ok]', box), next = was ? btns.find((x) => x.dataset.ok === k) : btns.find((x) => x.getAttribute('aria-pressed') === 'false');
    (next || $('[data-go]:not([disabled])', box) || btns.find((x) => x.dataset.ok === k))?.focus({ preventScroll: true });
  } else if (b.hasAttribute('data-send')) {
    edit((t) => { t.sent = { ...t.sent, [sel]: true }; }); paint(); $('[data-dh]').focus({ preventScroll: true });
    toast(`${v.buyer.name}さんに、のしの名前がまだのことをお知らせしました（見本）。`);
  } else if (b.dataset.go) {
    const st = b.dataset.go; setStatus(v, st); vs = all();
    if (st === 'insatsu') {
      const next = vs.find((x) => x.status === 'kakunin') || vs.find((x) => x.status === 'mitei');
      toast(next ? `${v.buyer.name}さんの注文を、印刷へ回しました。次の注文を開きます。` : '確かめる注文は、全部終わりました。');
      if (next && filter !== 'all' && next.status !== filter) { filter = 'all'; ff.innerHTML = filters(count(vs), filter); }
      choose((next || v).id, true);
    } else { paint(); $('[data-dh]').focus({ preventScroll: true }); toast(`「${STATUS[st]}」にしました。`); }
  } else if (b.hasAttribute('data-back')) {
    const back = { sumi: 'hasso', hasso: 'insatsu', insatsu: v.decided ? 'kakunin' : 'mitei', kakunin: 'mitei', mitei: 'mitei' }[v.status];
    if (v.mine) setStatus(v, back);
    else edit((t) => { const s0 = seeds.find((x) => x.id === v.id).status, st = { ...t.st }; if (s0 === back || (v.status === 'insatsu' && !['insatsu', 'hasso', 'sumi'].includes(s0))) delete st[v.id]; else st[v.id] = back; t.st = st; });
    paint(); $('[data-dh]').focus({ preventScroll: true });
  } else if (b.hasAttribute('data-souko')) {
    $('[data-souko-table]').innerHTML = soukoTable(soukoRow(v, { products: P, occasions: O })); dlg.showModal();
  }
});
const rows = () => soukoRow(cur(), { products: P, occasions: O });
dlg.addEventListener('click', (e) => {
  if (e.target.closest('[data-tsv]')) { dlg.close(); const c = (s) => String(s ?? '').replace(/[\t\n]/g, ' '); copy(rows().map((r) => c(r[0])).join('\t') + '\n' + rows().map((r) => c(r[1])).join('\t'), '写しました。表計算にそのまま貼れます。'); }
  if (e.target.closest('[data-csv]')) {
    // 表計算で式として動かないよう、= + - @ で始まる値の前に ' を付ける
    const q = (s) => `"${String(s ?? '').replace(/^[=+\-@]/, "'$&").replace(/"/g, '""')}"`;
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + rows().map((r) => q(r[0])).join(',') + '\r\n' + rows().map((r) => q(r[1])).join(',') + '\r\n'], { type: 'text/csv' })); a.download = `${cur().id}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }
});
addEventListener('pageshow', (e) => { if (e.persisted) location.reload(); });
paint();
