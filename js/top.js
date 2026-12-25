import { load, update } from './state.js';
import { products, occasions } from './data.js';
import { copy } from './common.js';
import { noshi } from '../lib/noshi.mjs';
import { pick, read, soubaOf, soubaWord, RELATIONS, TRAITS } from '../lib/pick.mjs';
import { picksHtml, shareText } from '../lib/picks-view.mjs';
import { yen, esc, u } from '../lib/html.mjs';
import { meishi } from '../lib/meishi.mjs';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const [P, O] = await Promise.all([products(), occasions()]);
const occ = (id) => O.find((x) => x.id === id);

// 最初の画面：のしと名刺を入れ替える
const hero = $('.hero'), hn = $('[data-noshi]'), hm = $('[data-meishi]'), go = $('[data-hero-go]');

function show(id) {
  const x = occ(id); if (!x || hero.dataset.occ === id) return;
  hero.dataset.occ = id;
  hn.innerHTML = noshi({ ...x.noshi, strands: x.strands });
  hn.firstElementChild.classList.add('swap');
  hm.innerHTML = meishi(x.card); hm.classList.remove('swap'); void hm.offsetWidth; hm.classList.add('swap');
  go.textContent = `${x.iwai}の品を選ぶ`;
}
$$('[name=hero-occ]').forEach((r) => r.addEventListener('change', () => { show(r.value); set({ occasion: r.value }); }));

// 選ぶ文
const f = $('[data-finder]'), out = $('[data-picks]'), ro = $('[data-read-out]');
let q = { ...load().finder };
const total = () => (q.mode === 'total' ? q.total : q.people * q.per);
const near = (sel, v) => { const os = [...sel.options].map((o) => +o.value); return os.reduce((a, b) => (Math.abs(b - v) < Math.abs(a - v) ? b : a)); };
// 店の担当がその用途に札を付けていれば、札のある品だけを候補にする（札が1つも無い用途は、見本の決まりのまま出す）
const byTag = (o) => { const t = (load().tags || []).filter((x) => x.endsWith(':' + o)).map((x) => x.split(':')[0]); return t.length ? P.filter((p) => !t.includes(p.slug)).map((p) => p.slug) : []; };
const cond = () => ({ ...q, total: total(), min: soubaOf(occ(q.occasion), q.relation)?.min, hidden: [...new Set([...(q.hidden || []), ...byTag(q.occasion)])] });
function ensure(sel, v, label) { if (![...sel.options].some((o) => +o.value === +v)) { const n = new Option(label(v), v); const at = [...sel.options].find((o) => +o.value > +v); sel.add(n, at || null); } sel.value = String(v); }
function paint() {
  f.relation.value = q.relation; f.occasion.value = q.occasion;
  ensure(f.people, q.people, (v) => `${v}人`); ensure(f.per, q.per, yen); ensure(f.total, q.total, yen);
  $$('[name=traits]', f).forEach((c) => (c.checked = q.traits.includes(c.value)));
  const t = q.mode === 'total';
  $('[data-mode-people]').hidden = t; $('[data-mode-total]').hidden = !t;
  $('[data-mode-toggle]').textContent = t ? '人数と1人あたりで決める（部署の連名で贈る）' : '総額で決める（1人で、または会社で贈る）';
  const x = occ(q.occasion), all = cond();
  const picks = pick(P, all);
  out.innerHTML = picksHtml({ q: all, picks, occ: x, word: soubaWord(x, q.relation, all.total, P, all.hidden) });
  const hr = $(`[name=hero-occ][value="${q.occasion}"]`); if (hr && !hr.checked) hr.checked = true;
  show(q.occasion);
}
function set(d) { q = { ...q, ...d }; update((s) => { s.finder = q; }); paint(); }
f.addEventListener('change', (e) => {
  const n = e.target.name; if (n === 'kotoba') return;
  if (n === 'traits') set({ traits: $$('[name=traits]:checked', f).map((c) => c.value) });
  else set({ [n]: ['people', 'per', 'total'].includes(n) ? +e.target.value : e.target.value, ...(n === 'occasion' || n === 'relation' ? { hidden: [] } : {}) });
});
$('[data-mode-toggle]').addEventListener('click', () => set(q.mode === 'total' ? { mode: 'people' } : { mode: 'total', total: near(f.total, total()) }));

// ことばから読み取る（決まりで読む見本）
function say(html, bad) { ro.innerHTML = html; ro.classList.toggle('ng', !!bad); }
function readIt() {
  const text = f.kotoba.value.trim();
  if (!text) { say('相手や金額を書いてから押してください。', true); f.kotoba.focus(); return; }
  const { got, seen, out } = read(text);
  if (out.length && !got.occasion) { say(`<b>${esc(out.join('、'))}は、この店では扱っていません。</b>昇進・就任・栄転・退職のお祝いだけの店です。上の文は変えていません。`, true); return; }
  if (!seen.length) { say('読み取れる言葉がありませんでした。お祝いの種類、相手、人数か金額を入れてみてください。上の文は変えていません。', true); return; }
  const d = { hidden: got.hidden || [], traits: got.traits || [] };
  if (got.occasion) d.occasion = got.occasion; if (got.relation) d.relation = got.relation;
  if (got.people && got.people > 1) { d.mode = 'people'; d.people = got.people; d.per = got.per || (got.total ? Math.round(got.total / got.people / 100) * 100 : q.per); }
  else if (got.total || got.per) { d.mode = 'total'; d.total = got.total || got.per; }
  set(d);
  const x = [], no = [];
  if (got.occasion) x.push(occ(got.occasion).name); else no.push(`お祝いの種類（${occ(q.occasion).name}）`);
  if (got.relation) x.push(RELATIONS[got.relation].label); else no.push(`相手（${RELATIONS[q.relation].label}）`);
  if (d.mode === 'people') x.push(`${d.people}人`, `1人${yen(d.per)}`); else if (d.total) x.push(`総額${yen(d.total)}`); else no.push(`金額（${yen(total())}）`);
  (got.traits || []).forEach((t) => x.push(TRAITS[t])); (got.hidden || []).forEach((h) => x.push(`${P.find((p) => p.slug === h).name}は外す`));
  say(`こう読み取りました：<b>${x.map(esc).join('・')}</b>。${no.length ? `書かれていなかった${esc(no.join('、'))}は、いまのままです。` : ''}${out.length ? `${esc(out.join('、'))}は扱っていないので、カタログから選びました。` : ''}違っていたら、上の文で直せます。`);
}
$('[data-read]').addEventListener('click', readIt);
f.kotoba.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); readIt(); } });
f.addEventListener('submit', (e) => e.preventDefault());

out.addEventListener('click', (e) => {
  const t = e.target.closest('[data-take]');
  if (t) { const [slug, course] = t.dataset.take.split(':'); update((s) => { s.cart = { slug, course, occasion: q.occasion, relation: q.relation, people: q.mode === 'total' ? 1 : q.people }; }); location.href = u('cart/'); return; }
  if (e.target.closest('[data-share]')) {
    const x = occ(q.occasion), all = cond();
    copy(shareText({ q: all, picks: pick(P, all), occ: x, noshiText: `表書き「${x.omotegaki[0]}」、紅白の蝶結び、名前は「営業部一同」か連名` }), '部署に回す文を写しました。');
  }
});
paint();
if (location.hash === '#erabu') $('#erabu').scrollIntoView();
