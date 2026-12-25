import { load, update, place } from './state.js';
import { products, occasions } from './data.js';
import { u, yen } from '../lib/html.mjs';
import { cartHtml, emptyHtml, eachWord, readPeople } from '../lib/kau.mjs';

const root = document.querySelector('[data-cart]'), $ = (s) => root.querySelector(s);
const [P, O] = await Promise.all([products(), occasions()]);
let p, occ, sent = false;
function draw() {
  const s = load(), c = s.cart;
  p = c && P.find((x) => x.slug === c.slug);
  if (!p) { root.innerHTML = emptyHtml(O); return; }
  occ = O.find((x) => x.id === (c.occasion || s.finder.occasion)) || O[0];
  const people = readPeople(c.people ?? (s.finder.mode === 'total' ? 1 : s.finder.people)) || 1;
  root.innerHTML = cartHtml({ p, occ, people, course: p.courses.find((x) => x.id === c.course) || p.courses[0] });
}
const course = () => p.courses.find((c) => c.id === $('[name=course]').value);
function check() {
  const i = $('[name=people]'), ok = !!readPeople(i.value);
  $('#ppl-err').hidden = ok; i.setAttribute('aria-invalid', String(!ok));
  return ok;
}
function sums() {
  const c = course(), n = readPeople($('[name=people]').value);
  $('[data-price]').textContent = $('[data-total]').textContent = yen(c.price);
  $('[data-each]').textContent = n ? eachWord(c.price, n) : '';
  $('[data-item-link]').href = u(`item/${p.slug}/#${c.id}`);
}
root.addEventListener('input', (e) => { if (e.target.name === 'people') { if (!$('#ppl-err').hidden) check(); sums(); } });
root.addEventListener('change', (e) => {
  if (e.target.name === 'people') { if (!check()) return; e.target.value = readPeople(e.target.value); }
  else if (e.target.name !== 'course') return;
  sums();
  update((s) => { s.cart = { ...s.cart, course: course().id, people: readPeople($('[name=people]').value) || s.cart.people }; });
});
root.addEventListener('click', (e) => {
  if (!e.target.closest('[data-remove]')) return;
  update((s) => { s.cart = null; }); draw();
  const h = $('h1'); h.tabIndex = -1; h.focus();
});
root.addEventListener('submit', (e) => {
  e.preventDefault();
  if (sent) return; // 続けて押しても、注文は1件だけ
  if (!check()) { $('[name=people]').focus(); return; }
  const c = course(), s = load(), k = occ.card, now = $('[name=noshi]:checked').value === 'ima';
  sent = true;
  place({
    slug: p.slug, course: c.id, price: c.price, occasion: occ.id, relation: s.cart?.relation || s.finder.relation, pay: $('[name=pay]:checked').value,
    buyer: { name: '佐伯 直人', dept: '営業部', people: readPeople($('[name=people]').value) },
    to: { company: /株式会社/.test(k.org) ? k.org : '', title: occ.id === 'eiten' ? '' : k.to || k.from, name: k.name, place: '' },
  });
  update((x) => { x.cart = null; });
  location.href = u(now ? 'gift/' : 'thanks/');
});
draw();
