import { load, update, current } from './state.js';
import { products, occasions, data } from './data.js';
import { copy } from './common.js';
import { thanksHtml, techoHtml, shareOrder, SAMPLE } from '../lib/kau.mjs';

const root = document.querySelector('[data-thanks]');
const [P, O, G] = await Promise.all([products(), occasions(), data('geo')]);
const o = current() || SAMPLE;
const p = P.find((x) => x.slug === o.slug) || P[0];
const v = { o, p, course: p.courses.find((c) => c.id === o.course) || p.courses[0], occ: O.find((x) => x.id === o.occasion) || O[0] };
const kept = load().techoAdd.includes(o.id);
if (o !== SAMPLE || kept) root.innerHTML = thanksHtml({ ...v, geo: G['gift-set'], kept });
root.addEventListener('click', (e) => {
  if (e.target.closest('[data-share]')) copy(shareOrder(v), '部署に回す文を写しました。');
  if (e.target.closest('[data-keep]')) {
    update((s) => { if (!s.techoAdd.includes(o.id)) s.techoAdd.push(o.id); });
    const t = root.querySelector('[data-techo]'); t.innerHTML = techoHtml(true); t.querySelector('a').focus();
  }
});
