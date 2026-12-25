import { load, update, place } from './state.js';
import { data } from './data.js';
import { u, esc } from '../lib/html.mjs';
// 見どころ案内。state.tour = { on, step, min（たたんでいる）, go（案内のボタンでこの画面に来た） }
const root = document.getElementById('tour-root');
const here = (document.body.dataset.path || '/').replace(/^\//, '');
let steps = [], marked = null, watch = null;
const set = (t) => update((s) => { s.tour = { on: false, step: 0, ...(s.tour || {}), ...t }; });
const tour = () => { const t = load().tour || {}; return { ...t, step: Math.min(Math.max(+t.step || 0, 0), steps.length - 1) }; };

async function boot() {
  if (!load().tour?.on) return;
  await ready();
  sync(); if (fresh()) return; draw(); arrive();
}
const ready = async () => { if (!steps.length) steps = await data('tour'); };
// 自分で別の画面へ進んだときは、その画面の番号に合わせる
function sync() {
  const now = tour().step;
  if (steps[now].path === here) return;
  const same = steps.map((s, i) => (s.path === here ? i : -1)).filter((i) => i >= 0);
  if (same.length) set({ step: same.find((i) => i > now) ?? same[0] });
}
// 5番目は、お客さまが決めたのしが店に届いた所を見せる。この端末に注文が無ければ、見本の注文を1件入れる
function putOrder(s) {
  if (!s.order || load().orders.length) return false;
  place({
    status: 'kakunin', annai: true, to: { company: '', title: '部長', name: '渡邉 誠一', place: 'kaisha', address: '大阪市中央区見本町1-2-3 5階 営業部' },
    gift: { omote: '御昇進御祝', mode: 'dept', dept: '営業部一同', paper: 'shiro' },
  });
  return true;
}
// もう開いている画面に入れたときは、読み直して一覧に出す。保存できない環境では読み直さない
function fresh() {
  const s = steps[tour().step]; if (s.path !== here || !putOrder(s)) return false;
  let kept = false; try { kept = !!JSON.parse(localStorage.getItem('meishi.v1'))?.orders?.length; } catch { /* 保存できない */ }
  if (kept) location.reload();
  return kept;
}
function arrive() {
  if (!tour().go) return;
  set({ go: false });
  point(true); root.querySelector('.tour')?.focus({ preventScroll: true });
}

function unmark() { marked?.classList.remove('tour-here'); marked = null; watch?.disconnect(); watch = null; }
// 触ってみる所を輪郭で示す。あとから描かれる画面もあるので、少しのあいだ待つ
function point(move) {
  unmark();
  const s = steps[tour().step];
  if (s.path !== here || !tour().on) return;
  const find = (list) => { for (const q of list) for (const el of document.querySelectorAll(q)) if (el.getClientRects().length) return el; return null; };
  const show = (el) => {
    marked = el; el.classList.add('tour-here');
    if (!move) return;
    if (s.scroll === 'top') scrollTo({ top: 0, behavior: 'instant' });
    else el.scrollIntoView({ block: 'start', behavior: 'instant' });
    lift(); clear(el);
    // ほかにも押す所があれば、文が隠れない範囲で見えるまで送る
    const see = s.see && document.querySelector(s.see); if (see) clear(see, 120);
  };
  const el = find(s.target);
  if (el) show(el);
  // 画面が描き直されたら、同じ所を指し直す。描かれるのが遅い画面では、出てきたときに送る
  let sent = !!el;
  watch = new MutationObserver(() => {
    if (marked?.isConnected) return; const e = find(s.target); if (!e) return; if (sent) move = false; sent = true; show(e);
  });
  watch.observe(document.getElementById('main'), { childList: true, subtree: true });
}

// 画面の下に貼り付いた帯（注文の合計、印刷へ回す、店の担当の下の帯など）の上に置く
const BARS = '.side,.hero-choice,.matome,.u-act,.it-buy,.f-bar,[data-bottom-bar]';
function lift() {
  const t = root.querySelector('.tour'); if (!t) return;
  let top = innerHeight; const small = innerWidth <= 860;
  for (const el of document.querySelectorAll(BARS)) {
    // 狭い画面では、開いた面を合計の帯の上に積まない（たためば帯が見える）
    if (small && (el.matches('.hero-choice') || (el.matches('.matome') && !t.matches('.tour-min')))) continue;
    const r = el.getBoundingClientRect(), p = getComputedStyle(el).position;
    if (!r.height || r.top < innerHeight / 2 || r.top >= innerHeight) continue;
    if (el.matches('.hero-choice') || ((p === 'fixed' || p === 'sticky') && r.bottom >= innerHeight - 70)) top = Math.min(top, r.top);
  }
  t.style.setProperty('--lift', Math.round(innerHeight - top) + 'px');
}
let tick = 0;
const later = () => { if (root.firstElementChild && !tick) tick = requestAnimationFrame(() => { tick = 0; lift(); }); };
addEventListener('scroll', later, { passive: true }); addEventListener('resize', later);
// 触ってみる所が面の下に隠れるときは、その分だけ送る
function clear(el, max = Infinity) {
  const t = root.querySelector('.tour')?.getBoundingClientRect(), r = el.getBoundingClientRect(); if (!t) return;
  if (r.right > t.left && r.top < t.bottom && r.bottom + 14 > t.top && r.height < t.top - 60 && r.bottom + 14 - t.top <= max) scrollBy({ top: r.bottom + 14 - t.top, behavior: 'instant' });
}

function draw(focus) {
  const t = tour();
  document.documentElement.classList.toggle('has-tour', !!t.on);
  if (!t.on) { root.innerHTML = ''; unmark(); return; }
  const s = steps[t.step], n = steps.length, away = s.path !== here;
  const no = `<span class="tour-no"><b>${t.step + 1}</b>／${n}</span>`;
  root.innerHTML = `<section class="tour${t.min ? ' tour-min' : ''}" aria-label="見どころ案内" tabindex="-1">
    ${t.min ? `<button type="button" class="tour-head" data-tour="open" aria-expanded="false">${no}<span class="tour-t">${esc(s.title)}</span><i aria-hidden="true"></i></button>`
      : `<div class="tour-head">${no}<h2 class="tour-t">${esc(s.title)}</h2><button type="button" class="tour-fold" data-tour="fold" aria-expanded="true" aria-label="案内をたたむ"><i aria-hidden="true"></i></button></div>
    <div class="tour-body" aria-live="polite">${away ? `<p>ここは案内の外の画面です。続きは、${t.step + 1}番目の画面から見られます。</p>` : `<p class="tour-say">「${esc(s.say)}」</p><p class="tour-try">${esc(s.try)}</p>${s.order && load().orders[0]?.annai ? '<p class="tour-ask">一番上の注文は、案内が入れた見本です。</p>' : ''}<p class="tour-ask"><span>答えている疑問</span>${esc(s.ask)}</p>`}</div>
    <div class="tour-foot"><button type="button" class="tour-end" data-tour="end">やめる</button>
      ${away ? '' : `<button type="button" class="tour-prev" data-tour="prev"${t.step ? '' : ' disabled'}>前へ</button>`}
      <button type="button" class="tour-next" data-tour="${away ? 'back' : t.step === n - 1 ? 'end' : 'next'}">${away ? '続きを見る' : t.step === n - 1 ? '案内を終える' : '次へ'}</button></div>`}
  </section>`;
  lift();
  if (focus) root.querySelector(focus)?.focus({ preventScroll: true });
}

function go(i) {
  const s = steps[i];
  set({ on: true, step: i, min: false, go: true });
  if (s.path === here) { if (fresh()) return; draw(); arrive(); }
  else { putOrder(s); location.href = u(s.path) + (s.hash ? '#' + s.hash : ''); }
}
function end() { set({ on: false, step: 0, min: false, go: false }); draw(); document.querySelector('[data-tour-open]')?.focus({ preventScroll: true }); }
function fold(min) { set({ min }); draw(min ? '.tour-head' : '.tour-fold'); }

document.addEventListener('click', async (e) => {
  if (e.target.closest('[data-tour-open]')) {
    await ready();
    if (tour().on) { set({ min: false }); draw(); point(true); root.querySelector('.tour')?.focus({ preventScroll: true }); return; }
    // いまの画面が8つの中にあればそこから、無ければ1番目から始める
    const i = steps.findIndex((s) => s.path === here); go(i < 0 ? 0 : i); return;
  }
  const b = e.target.closest('#tour-root [data-tour]');
  // スマホでは、画面を触りはじめたら案内をたたんで場所を空ける
  if (!b && innerWidth <= 860 && e.composedPath().some((n) => n.id === 'main') && root.firstElementChild && !tour().min) { set({ min: true }); draw(); }
  if (!b) return;
  const i = tour().step;
  ({ next: () => go(i + 1), prev: () => go(i - 1), back: () => go(i), end, fold: () => fold(true), open: () => fold(false) })[b.dataset.tour]();
});
root.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !tour().min) fold(true); });
// 「戻る」で前の画面がそのまま復元されると、記憶が古いままになる。読み直してそろえる
addEventListener('pageshow', (e) => { if (e.persisted) location.reload(); });
boot().catch(() => { root.innerHTML = ''; });
