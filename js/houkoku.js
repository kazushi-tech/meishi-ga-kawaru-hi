import { load, update } from './state.js';
import { yen, esc } from '../lib/html.mjs';
import { tsuriai, head1, head2, kotae } from '../lib/tsuriai.mjs';
const $ = (s, r = document) => r.querySelector(s);
// この端末で入れた見本の注文を、1行で足して見せる
const el = $('[data-mine]');
function mine() {
  const a = (load().orders || []).filter((o) => o.mine);
  el.hidden = !a.length;
  if (a.length) el.innerHTML = `この端末で入れた見本の注文が、ほかに<b>${a.length}件・${esc(yen(a.reduce((t, o) => t + (Number(o.price) || 0), 0)))}</b>あります。`;
}
mine(); addEventListener('meishi:change', mine);

// 釣り合いの計算。入れた数字は state.houkoku = { rate, cost } に残す
const box = $('[data-ts]'), base = JSON.parse(box.dataset.ts), f = $('form', box), back = $('[data-ts-back]', box), first = { rate: base.rate, cost: base.cost };
const num = (s) => { const t = String(s).normalize('NFKC').replace(/[,\s%円万]/g, ''); return /^\d+(\.\d+)?$/.test(t) ? +t : NaN; };
const okRate = (n) => n >= 1 && n <= 100, okCost = (n) => n >= 0 && n <= 1e7;
function err(name, text) { const i = f.elements[name]; if (text) i.setAttribute('aria-invalid', 'true'); else i.removeAttribute('aria-invalid'); $(`#ts-${name}-e`).textContent = text; }
function show(v) {
  const r = tsuriai(base, v.rate, v.cost), h = $('[data-head2]'), a = head2(r), b = kotae(r), out = $('[data-ts-out]', box);
  const s = $('[data-head1]'); s.textContent = head1(r); s.classList.toggle('is-naosu', r.state === 'tooi');
  if (h.innerHTML !== a) h.innerHTML = a;
  if (out.innerHTML !== b) out.innerHTML = b;
  back.hidden = v.rate === first.rate && v.cost === first.cost;
}
f.addEventListener('submit', (e) => e.preventDefault());
f.addEventListener('input', () => {
  const v = { rate: num(f.elements.rate.value), cost: num(f.elements.cost.value) * 10000 };
  err('rate', okRate(v.rate) ? '' : '1から100までの数字で入れてください。');
  err('cost', okCost(v.cost) ? '' : '0から1000までの数字で入れてください。');
  if (okRate(v.rate) && okCost(v.cost)) { show(v); update((s) => { s.houkoku = v; }); }
});
const fill = (v) => { f.elements.rate.value = v.rate; f.elements.cost.value = v.cost / 10000; err('rate', ''); err('cost', ''); show(v); };
back.addEventListener('click', () => { update((s) => { delete s.houkoku; }); fill(first); f.elements.rate.focus(); });
const kept = load().houkoku;
if (kept && okRate(kept.rate) && okCost(kept.cost)) fill(kept);
