import { load, update } from './state.js';
import { tenpoOf } from '../lib/tenpo-view.mjs';
import { MEASURES, LINE, state, judge, barHtml } from '../lib/mise-view.mjs';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const get = () => tenpoOf(load().tenpo).mise;
const put = (d) => update((s) => { s.tenpo = tenpoOf(s.tenpo); s.tenpo.mise = { ...s.tenpo.mise, ...d }; });

// 店を選ぶ（切り替えは CSS。ここでは覚えるだけ）
const pick = $('.m-pick'), shop = $$('input', pick).find((i) => i.value === (get().shop || 'meishi')); if (shop) shop.checked = true;
pick.addEventListener('change', (e) => put({ shop: e.target.value }));
pick.addEventListener('submit', (e) => e.preventDefault());

// 開店の準備
const boxes = $$('.m-junbi input');
const left = () => $$('[data-left]').forEach((p) => { const n = boxes.filter((b) => b.value.startsWith(p.dataset.left + ':') && !b.checked).length; p.textContent = n ? `残り${n}つ` : '全部そろいました。公開の日を決められます。'; });
boxes.forEach((b) => { b.checked = (get().junbi || []).includes(b.value); b.addEventListener('change', () => { put({ junbi: boxes.filter((x) => x.checked).map((x) => x.value) }); left(); }); });
left();
$$('.m-junbi').forEach((d) => { if (boxes.some((b) => b.checked && b.value.startsWith(d.dataset.shop))) d.open = true; });

// 線
const f = $('[data-sen]');
const fresh = () => MEASURES.map((m) => ({ ...m }));
const now = fresh().map((m) => ({ ...m, ...(get().sen?.[m.id] || {}) }));
function paint(write) {
  for (const m of now) {
    const r = $(`[data-m="${m.id}"]`), s = state(m);
    if (write) for (const k of ['v', 'go', 'stop']) { const i = f.elements[`${m.id}-${k}`]; if (i) { i.value = m[k]; i.removeAttribute('aria-invalid'); } }
    $('.m-v b', r).textContent = Number(m.v).toLocaleString('ja-JP'); $('[data-bar]', r).innerHTML = barHtml(m);
    const j = $('[data-j]', r); j.dataset.s = s; j.textContent = LINE[s];
  }
  $('[data-hantei]').innerHTML = judge(now).html;
}
f.addEventListener('input', (e) => {
  const [id] = e.target.name.split('-'), m = now.find((x) => x.id === id), r = $(`[data-m="${id}"]`), err = $('[data-err]', r);
  const val = (x) => { const i = f.elements[`${id}-${x}`]; return i ? (i.value.trim() === '' ? NaN : +i.value) : m[x]; };
  const n = { v: val('v'), go: val('go'), stop: val('stop') };
  const bad = Object.values(n).some((x) => !Number.isFinite(x) || x < 0) ? '0以上の数字を入れてください。' : (m.up ? n.stop >= n.go : n.stop <= n.go) ? `閉じる線は、続ける線より${m.up ? '小さく' : '大きく'}してください。` : '';
  err.textContent = bad; $$('input', r).forEach((i) => i.removeAttribute('aria-invalid'));
  if (bad) { e.target.setAttribute('aria-invalid', 'true'); return; }
  Object.assign(m, n); put({ sen: Object.fromEntries(now.map((x) => [x.id, { v: x.v, go: x.go, stop: x.stop }])) }); paint();
});
f.addEventListener('submit', (e) => e.preventDefault());
$('[data-sen-back]').addEventListener('click', () => { fresh().forEach((m, i) => Object.assign(now[i], m)); put({ sen: null }); $$('[data-err]').forEach((p) => (p.textContent = '')); paint(true); });
paint(true);
