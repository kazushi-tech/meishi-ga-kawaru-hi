import { load, current, place, patch } from './state.js';
import { products, occasions, data } from './data.js';
import { copy } from './common.js';
import { u } from '../lib/html.mjs';
import * as G from '../lib/gift-view.mjs';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const [P, O, geo] = await Promise.all([products(), occasions(), data('geo')]);
let o = structuredClone(current() || G.sample());
G.seedDone(o);
const occ = O.find((x) => x.id === o.occasion) || O[0], prod = P.find((x) => x.slug === o.slug);
let d = G.draftOf(o, occ);
const lock = ['hasso', 'sumi'].includes(o.status);
const list = $('[data-list]'), slot = () => $('[data-noshi-slot]');
const box = (k) => $(`[data-key="${k}"]`, list);
const byF = (f, r = document) => r.querySelector(`[data-f="${CSS.escape(f)}"]`);
const link = () => location.origin + u('gift/miru/');

const sig = () => JSON.stringify(current());
let mine = sig();
// 保存。注文が無いときは、最初に触ったときに見本の注文を入れる
function keep() {
  const g = o.gift, done = (k) => !!g.done[k];
  if (done('omote')) g.omote = d.omote.trim();
  if (done('name')) Object.assign(g, G.compose(d));
  if (done('paper')) g.paper = d.paper;
  if (done('card')) g.card = d.card.trim();
  if (done('paper')) { g.kake = d.kake; g.bag = d.bag; }
  g.draft = { omote: d.omote, mode: d.mode, paper: d.paper, kake: d.kake, bag: d.bag, card: d.card, place: d.place, ship: d.ship, rows: d.rows, dept: d.dept, company: d.company, title: d.title, person: d.person };
  g.kotowari = d.kotowari; Object.assign(o.to, { address: d.address, home: d.home, zip: d.zip, tel: d.tel, homeZip: d.homeZip, homeTel: d.homeTel });
  if (done('place')) { o.to.place = d.place; o.ship = d.ship; }
  G.settle(o, d);
  if (!current()) o.id = place(o).id;
  else patch(o.id, (x) => Object.assign(x, structuredClone(o)));
  mine = sig();
}

let last = '';
function paint({ anim = true } = {}) {
  const s = slot(), html = G.noshiOf(o, d, occ);
  if (html !== last) {
    const old = [$('.ns-omote', s)?.outerHTML, $('.ns-names', s)?.outerHTML];
    s.innerHTML = html;
    if (last && anim) ['.ns-omote', '.ns-names'].forEach((c, i) => { const e = $(c, s); if (e.outerHTML !== old[i]) e.classList.add('kawaru'); });
    last = html;
  }
  const no = !G.isDone('omote', o, d), nn = !G.isDone('name', o, d);
  s.classList.toggle('usu-o', no); s.classList.toggle('usu-n', nn);
  $('[data-usui]').hidden = !(no || nn);
  const dai = $('.dai'); dai.dataset.paper = d.paper; dai.dataset.kake = d.kake; dai.style.setProperty('--iro', G.iroOf(d));
  const pg = G.progressHtml(o, d), pe = $('[data-progress]'); if (pe.innerHTML !== pg) pe.innerHTML = pg;
  for (const k of G.KEYS) $('[data-kotae]', box(k)).innerHTML = G.answer(k, o, d);
  $$('[data-ship]').forEach((x) => (x.textContent = G.day(d.ship)));
  const en = $('[data-end]'), eh = G.endHtml(o, d); if (en.dataset.h !== eh) { en.innerHTML = eh; en.dataset.h = eh; }
  $('[data-fumi]').textContent = G.shareText(o, d, occ, link());
}
// 中身を書き直しても、押していた所へ戻す
function body(k, focus) {
  const el = $('[data-body]', box(k)), f = focus || (el.contains(document.activeElement) ? document.activeElement.dataset.f : '');
  const open = $('.bessi', el)?.open;
  el.innerHTML = G.bodyHtml(k, o, d, occ, geo);
  if (open && $('.bessi', el)) $('.bessi', el).open = true;
  if (f) { let t = byF(f, el); if (t?.disabled) t = byF(f.startsWith('up') ? f.replace('up', 'down') : f.startsWith('down') ? f.replace('down', 'up') : 'add', el); t?.focus({ preventScroll: true }); }
}
function changed({ redraw = [], focus, anim } = {}) { keep(); redraw.forEach((k) => body(k, k === redraw[0] ? focus : '')); paint({ anim }); }
function fail(k, [f, text]) {
  const el = box(k), t = byF(f, el), e = $('[data-err]', el);
  e.textContent = text;
  if (t) { t.closest('details.bessi')?.setAttribute('open', ''); t.setAttribute('aria-invalid', 'true'); (t.closest('.rows li, .field, .tashika, .ji-row, fieldset') || t).after(e); t.focus(); }
}
const clearErr = (el) => { const e = $('[data-err]', el); if (e) e.textContent = ''; $$('[aria-invalid]', el).forEach((x) => x.removeAttribute('aria-invalid')); };
const go = (el) => el.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });
function next(k) {
  box(k).open = false;
  const i = G.KEYS.indexOf(k), n = [...G.KEYS.slice(i + 1), ...G.KEYS.slice(0, i)].filter((x) => !G.isDone(x, o, d));
  const t = n.find((x) => G.KEYS.indexOf(x) > i) || (o.gift.done[k] ? n[0] : null);
  if (t) { box(t).open = true; $('summary', box(t)).focus({ preventScroll: true }); go(box(t)); }
  else { const h = $('[data-end-h]'); if (h) { h.focus({ preventScroll: true }); go($('[data-end]')); } else $('summary', box(k)).focus(); }
}

list.addEventListener('input', (e) => {
  const t = e.target, f = t.dataset.f || ''; if (t.type === 'radio' || t.type === 'checkbox') return;
  clearErr(t.closest('[data-key]'));
  if (f === 'omote-own') d.omote = t.value;
  else if (t.dataset.row) d.rows[+t.dataset.row] = t.value;
  else if (['dept', 'company', 'title', 'person', 'address', 'home', 'zip', 'tel', 'homeZip', 'homeTel', 'card'].includes(f)) d[f] = t.value;
  if (f === 'card') { $('[data-nokori]').textContent = `あと${Math.max(0, 60 - [...d.card].length)}字`; $('[data-advice]').textContent = G.advice(d.card) || G.CARD_TIP; byF('kime-card').textContent = d.card.trim() ? 'この言葉にする' : 'カードは付けない'; }
  keep(); paint({ anim: false }); // 打っている途中も、1字ごとに残す
});
list.addEventListener('change', (e) => {
  const t = e.target, f = t.dataset.f || '', n = t.name; clearErr(t.closest('[data-key]'));
  if (n === 'omote') { const own = t.value === ''; $('[data-own]').hidden = !own; d.omote = own ? byF('omote-own').value : t.value; changed(); if (own) byF('omote-own').focus(); }
  else if (n === 'mode') { d.mode = t.value; changed({ redraw: ['name', 'ji'] }); }
  else if (n === 'paper') { d.paper = t.value; const p = G.PAPERS.find((x) => x[0] === d.paper); $('[data-kami-text]').innerHTML = `<b>${p[1]}</b>　${p[3]}`; changed(); }
  else if (n === 'kake') { d.kake = t.value; changed(); }
  else if (n === 'bag') { d.bag = t.value === '1'; changed(); }
  else if (n === 'place') { d.place = t.value; if (d.place === 'kaisha' && G.DAYS.find((x) => x.v === d.ship)?.off) d.ship = '2027-04-09'; changed({ redraw: ['place'] }); }
  else if (n === 'ship') { d.ship = t.value; changed(); }
  else if (f === 'kotowari') { d.kotowari = t.checked; changed(); }
  else if (t.dataset.ji) pickJi(t.dataset.ji, t.value);
  else if (t.dataset.row || ['dept', 'company', 'title', 'person'].includes(f)) {
    if (f === 'dept') { const v = t.value.trim(); d.dept = v && !/一同$/.test(v) ? `${v}一同` : v; t.value = d.dept; }
    keep(); body('ji'); paint({ anim: false });
  } else changed();
});
function rename(nk, to) {
  const sw = (s) => (G.norm(s) === nk ? to(s) : s);
  d.rows = d.rows.map(sw); d.person = sw(d.person); d.company = sw(d.company); d.dept = sw(d.dept); o.to.name = sw(o.to.name);
}
function pickJi(key, g) {
  const [nk, i] = [key.slice(0, key.lastIndexOf('@')), +key.slice(key.lastIndexOf('@') + 1)];
  // norm は字を代表の字に寄せるので、位置は変わらない
  rename(nk, (s) => { const a = [...s.trim()]; a[i] = g; return a.join(''); });
  (o.gift.ji ||= {})[key] = g;
  changed({ redraw: ['ji', 'name'], focus: `ji-${key}` });
  if (nk === G.norm(o.to.name)) $('[data-head]').innerHTML = G.headHtml(o, occ, prod);
}
list.addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return; const s = b.dataset, k = b.closest('[data-key]').dataset.key;
  if (s.kime) {
    const g = o.gift, er = G.errorOf(k, o, d); if (er) { clearErr(box(k)); fail(k, er); return; }
    g.done[k] = true; changed({ redraw: k === 'name' ? ['name', 'ji'] : [k] }); next(k);
  } else if (s.ato) { keep(); paint(); next(k); }
  else if (s.up || s.down) { const i = +(s.up ?? s.down), j = s.up ? i - 1 : i + 1; [d.rows[i], d.rows[j]] = [d.rows[j], d.rows[i]]; changed({ redraw: ['name', 'ji'], focus: `${s.up ? 'up' : 'down'}-${j}` }); }
  else if (s.del) { d.rows.splice(+s.del, 1); changed({ redraw: ['name', 'ji'], focus: `row-${Math.max(0, +s.del - 1)}` }); }
  else if ('add' in s) { d.rows.push(''); changed({ redraw: ['name'], focus: `row-${d.rows.length - 1}` }); }
  else if ('toDept' in s) { d.mode = 'dept'; changed({ redraw: ['name', 'ji'], focus: 'mode-dept' }); }
  else if (s.fix) { const r = o.gift.review[s.fix]; rename(s.fix, () => r.fix); delete o.gift.review[s.fix]; o.gift.review[G.norm(r.fix)] = { ok: r.fix }; changed({ redraw: ['ji', 'name'], focus: 'kime-ji' }); }
  else if (s.bun) { d.card = b.textContent; const t = byF('card'); t.value = d.card; t.dispatchEvent(new Event('input', { bubbles: true })); changed(); t.focus({ preventScroll: true }); }
  else if ('uketori' in s) copy(`${o.to.name}さん\n${occ.iwai}の品をお贈りします。届け先の住所を、このあと届く受け取りのリンクから入れてください。会員登録はいりません。`, '相手に送る文を写しました。');
});
$('[data-utsusu]').addEventListener('click', () => copy(G.shareText(o, d, occ, link()), 'チャットに貼る文を写しました。'));

// 注文に合わせて全部を描く
$('[data-head]').innerHTML = G.headHtml(o, occ, prod);
const hash = location.hash.startsWith('#k-') ? location.hash.slice(3) : '';
list.innerHTML = G.listHtml(o, d, occ, geo, hash || G.firstOpen(o, d));
last = ''; paint({ anim: false });
if (lock) { $('[data-lock]').hidden = false; $$('input,textarea,button', list).forEach((x) => (x.disabled = true)); }
if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
// 別の画面で部署の人が返したら、戻ったときに読み直す
let stale = false;
addEventListener('storage', () => { if (sig() === mine) return; stale = true; if (!document.hidden) location.reload(); }); // この注文が変わったときだけ
document.addEventListener('visibilitychange', () => { if (stale && !document.hidden) location.reload(); });
addEventListener('pageshow', (e) => { if (e.persisted) location.reload(); });
