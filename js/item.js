import { load, update } from './state.js';
import { products, occasions } from './data.js';
import { copy } from './common.js';
import { noshi } from '../lib/noshi.mjs';
import { u, yen } from '../lib/html.mjs';
import { eachWord, fitOf, others, othersHtml, owari, readPeople, shareItem } from '../lib/kau.mjs';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const [P, O] = await Promise.all([products(), occasions()]);
const f = $('[data-item]'), p = P.find((x) => x.slug === f.dataset.item), err = $('#ppl-err');
const s = load(), mine = s.cart?.slug === p.slug ? s.cart : null, saved = localStorageHas();
function localStorageHas() { try { return !!localStorage.getItem('meishi.v1'); } catch { return false; } }

// 前に選んだ用途と人数を引き継ぐ。初めての人には、この品にいちばん合う用途を見せる
if (saved) {
  f.occasion.value = mine?.occasion || s.finder.occasion;
  f.people.value = mine?.people || (s.finder.mode === 'total' ? 1 : s.finder.people);
}
if (mine?.course) choose(mine.course);
function choose(id) { const r = $$('[name=course]', f).find((x) => x.value === id); if (r) r.checked = true; return !!r; }
const fromHash = () => choose(location.hash.slice(1));
fromHash();

const now = () => ({ course: p.courses.find((c) => c.id === f.course.value), occ: O.find((x) => x.id === f.occasion.value), people: readPeople(f.people.value) });
let lastOcc = '', lastOthers = '';
function paint() {
  const { course, occ, people } = now();
  $('[data-price]').textContent = yen(course.price);
  $('[data-each]').textContent = people ? eachWord(course.price, people) : '人数を入れると、1人分が出ます';
  const fit = fitOf(p.slug, occ.id);
  const warn = fit ? '' : `${occ.iwai}には向きません。${p.reasons[occ.id]}`;
  if ($('[data-warn]').textContent !== warn) $('[data-warn]').innerHTML = owari(warn);
  if (lastOcc !== occ.id) {
    $$('[data-reason]').forEach((r) => r.classList.toggle('is-on', r.dataset.reason === occ.id));
    $(`[name=kake][value="${occ.id}"]`).checked = true;
    $('[data-noshi-slot]').innerHTML = noshi({ ...occ.noshi, strands: occ.strands });
    if (lastOcc) $('[data-noshi-slot]').firstElementChild.classList.add('kawaru');
    $('[data-omote]').innerHTML = owari(`表書きは「${occ.omotegaki[0]}」。「${occ.omotegaki.slice(1).join('」「')}」にも変えられます。`);
    lastOcc = occ.id;
  }
  const h = othersHtml(others(P, p, course, { occasion: occ.id, relation: mine?.relation || s.finder.relation }));
  if (h !== lastOthers) { $('[data-others]').innerHTML = h; lastOthers = h; }
}
function check() {
  const ok = !!readPeople(f.people.value);
  err.hidden = ok; f.people.setAttribute('aria-invalid', String(!ok));
  return ok;
}
f.addEventListener('change', (e) => {
  if (e.target.name === 'course') history.replaceState(history.state, '', '#' + e.target.value);
  if (e.target.name === 'people' && check()) f.people.value = readPeople(f.people.value);
  paint();
});
f.people.addEventListener('input', () => { if (!err.hidden) check(); paint(); });
$$('[name=kake]').forEach((r) => r.addEventListener('change', () => { f.occasion.value = r.value; paint(); }));
addEventListener('hashchange', () => { if (fromHash()) paint(); });
f.addEventListener('submit', (e) => {
  e.preventDefault();
  if (!check()) { f.people.focus(); return; }
  const { course, occ, people } = now();
  update((x) => { x.cart = { slug: p.slug, course: course.id, occasion: occ.id, relation: mine?.relation || x.finder.relation, people }; });
  location.href = u('cart/');
});
$('[data-share]').addEventListener('click', () => copy(shareItem({ p, ...now() }), '部署に回す文を写しました。'));
paint();
