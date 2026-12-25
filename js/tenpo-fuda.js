import { load, update } from './state.js';
import { products, occasions } from './data.js';
import { kazuHtml, bulkHtml, rowsHtml, lookHtml, pagesHtml, pagesOf, omoteOf, leadText, plan, byTag } from '../lib/fuda-view.mjs';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const [P, O] = await Promise.all([products(), occasions()]);
let cur = 'shoshin', raf = 0;
const occ = () => O.find((x) => x.id === cur), tags = () => load().tags || [];
const still = matchMedia('(prefers-reduced-motion:reduce)');
const opened = () => pagesOf(P, tags(), occ()).filter((p) => p.n).map((p) => p.path);
function paint(from, before, what) {
  const t = tags(), o = occ(), n = byTag(P, t, cur), unfold = $$('.f-course[open]').map((d) => $('h3', d.parentElement).textContent);
  $('[data-kazu]').innerHTML = kazuHtml(P, t, o, before); $('[data-lead]').textContent = leadText(t); $('[data-bulk]').innerHTML = bulkHtml(P, t, o);
  $('[data-rows]').innerHTML = rowsHtml(P, t, O, cur); $('[data-look]').innerHTML = lookHtml(P, t, o); $('[data-pages]').innerHTML = pagesHtml(P, t, O);
  $$('.f-course').forEach((d) => { d.open = unfold.includes($('h3', d.parentElement).textContent); });
  $('[data-bar]').firstElementChild.firstChild.textContent = o.iwai; $('[data-bar-n]').textContent = `${n}件`; $('[data-bar-t]').textContent = n ? `${opened().length}ページ公開・${omoteOf(P, t, o)}` : 'お客さまの見え方';
  $('[data-say]').textContent = '';
  cancelAnimationFrame(raf);
  if (from != null && from !== n) {
    const now = opened(), add = now.filter((x) => !before.includes(x)).length, cut = before.filter((x) => !now.includes(x)).length;
    $('[data-say]').textContent = `${what}出る品は${from}件から${n}件${add ? `、新しく公開したページは${add}つ` : cut ? `、公開をやめたページは${cut}つ` : ''}、のしの表書きは「${omoteOf(P, t, o)}」です。`;
    $('[data-kazu]').classList.remove('is-hit'); void $('[data-kazu]').offsetWidth; $('[data-kazu]').classList.add('is-hit');
    if (!still.matches) { const el = $('[data-num]'), t0 = performance.now(); const step = (now) => { const k = Math.min(1, (now - t0) / 600); el.textContent = Math.round(from + (n - from) * (1 - (1 - k) ** 3)); if (k < 1) raf = requestAnimationFrame(step); }; el.textContent = from; raf = requestAnimationFrame(step); }
  }
}
const set = (fn, what) => { const from = byTag(P, tags(), cur), before = opened(); update((s) => { s.tags = [...new Set(fn(s.tags || []))]; }); paint(from, before, what); };
$('[data-occ]').addEventListener('change', (e) => { cur = e.target.value; paint(); });
$('[data-occ]').addEventListener('submit', (e) => e.preventDefault());
$('[data-occ]').reset();
const flip = (k) => {
  const [slug, o] = k.split(':'), on = tags().includes(k), name = P.find((p) => p.slug === slug).name;
  // 別の用途の札を押したら、上の4つもその用途に切り替えて、変わる所を見せる
  if (o !== cur) { cur = o; $(`[name=occ][value=${o}]`).checked = true; }
  set((t) => (on ? t.filter((x) => x !== k) : [...t, k]), `「${name}」${on ? 'から' : 'に'}${occ().name}の札を${on ? 'はずしました' : '付けました'}。`);
};
$('[data-rows]').addEventListener('click', (e) => {
  const b = e.target.closest('button[data-tag]'); if (!b) return; const k = b.dataset.tag, y = b.getBoundingClientRect().top;
  flip(k); const a = $(`button[data-tag="${k}"]`); a?.focus({ preventScroll: true });
  if (a) scrollBy({ top: a.getBoundingClientRect().top - y, behavior: 'instant' }); // 押した札が指の下から動かないように
});
$('[data-bulk]').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return; const o = occ();
  if (b.dataset.one) flip(b.dataset.one);
  else if (b.dataset.all) set((t) => [...t, ...plan(P, cur).map((p) => `${p.slug}:${cur}`)], `${o.name}の札をまとめて付けました。`);
  else set((t) => t.filter((x) => !x.endsWith(`:${cur}`)), `${o.name}の札を全部はずしました。`);
  $('[data-bulk] button')?.focus({ preventScroll: true });
});
addEventListener('pageshow', (e) => { if (e.persisted) location.reload(); });
paint();
