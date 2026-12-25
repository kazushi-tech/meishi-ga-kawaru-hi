import { current, place, patch } from './state.js';
import { occasions } from './data.js';
import * as G from '../lib/gift-view.mjs';
const $ = (s, r = document) => r.querySelector(s);
const O = await occasions();
const o = structuredClone(current() || G.sample());
G.seedDone(o);
const occ = O.find((x) => x.id === o.occasion) || O[0], d = G.draftOf(o, occ), out = $('[data-mina]');
const paint = (f) => { out.innerHTML = G.miruHtml(o, d, occ); if (f) out.querySelector(`[data-f="${CSS.escape(f)}"]`)?.focus({ preventScroll: true }); };
$('[data-noshi-slot]').innerHTML = G.noshiOf(o, d, occ);
const dai = $('.dai'); dai.dataset.paper = d.paper; dai.dataset.kake = d.kake; dai.style.setProperty('--iro', G.iroOf(d));
$('[data-hikae]').innerHTML = G.hikaeHtml(o, d);
$('[data-head] .lead').textContent = `${o.to.name}さんの${occ.iwai}に掛けるのしです。自分の名前だけ見て、返してください。${G.dueText(o.due)}までにお願いします。`;
paint();
function send(nk, v, f) {
  (o.gift.review ||= {})[nk] = v; G.settle(o, d);
  if (!current()) o.id = place(o).id; else patch(o.id, (x) => { x.gift.review = o.gift.review; x.gift.done = o.gift.done; x.checks = o.checks; x.status = o.status; });
  paint(f);
}
out.addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return; const li = b.closest('li'), nk = li.dataset.nk;
  if (b.dataset.ok) send(nk, { ok: b.dataset.ok }, `ok-${nk}`);
  else if ('naoshi' in b.dataset) { const f = $('form', li); f.hidden = !f.hidden; b.setAttribute('aria-expanded', String(!f.hidden)); if (!f.hidden) f.fix.focus(); }
  else if (b.dataset.put) { const [i, g] = b.dataset.put.split(':'), t = $('form', li).fix, a = [...t.value]; a[+i] = g; t.value = a.join(''); }
});
out.addEventListener('submit', (e) => {
  e.preventDefault(); const li = e.target.closest('li'), nk = li.dataset.nk, v = e.target.fix.value.trim(), now = $('[data-ok]', li).dataset.ok;
  if (!v || v === now) { $('[data-err]', li).textContent = v ? 'いまの字と同じです。違う字に直してから押してください。' : '正しい書き方を入れてください。'; e.target.fix.focus(); return; }
  send(nk, { fix: v }, `no-${nk}`);
});
addEventListener('pageshow', (e) => { if (e.persisted) location.reload(); });
