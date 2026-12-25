import { load, update } from './state.js';
import { products, data } from './data.js';
import { toast } from './common.js';
import { esc } from '../lib/html.mjs';
import { compile, planHtml, peopleHtml, nextHtml, kyonenHtml, kaeshiWord, day, nextYear, TODAY } from '../lib/techo-view.mjs';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const [P, base] = await Promise.all([products(), data('techo')]);
let side = 'all', people = [], first = true;
const edit = (fn) => update((s) => { s.techo = { added: [], remind: {}, got: {}, ...(s.techo || {}) }; fn(s.techo); });
function paint(openId) {
  const s = load(); people = compile(base, s.techo, s.orders);
  const show = people.filter((p) => side === 'all' || p.side === side);
  const was = $$('.hito[open], .mato[open]').map((d) => d.id.replace(/^p-/, ''));
  $('[data-next]').innerHTML = nextHtml(show); $('[data-plans]').innerHTML = planHtml(show);
  $('[data-kyonen]').innerHTML = kyonenHtml(P, show);
  const open = openId ? [...was, openId] : was;
  $('[data-people]').innerHTML = peopleHtml(P, show, first || !open.length ? null : open); first = false;
}
$$('[name=side]').forEach((r) => r.addEventListener('change', () => { side = r.value; paint(); }));

// 予定を押すと、その人の記録を開く
function openHash() {
  let id = ''; try { id = decodeURIComponent(location.hash.slice(1)); } catch { return; } // 「#%」のような読めない印は、無いものとして扱う
  if (id !== 'matome' && !id.startsWith('p-')) return;
  const d = document.getElementById(id); if (d) { d.open = true; const m = d.parentElement.closest('details'); if (m) m.open = true; d.scrollIntoView(); $('summary', d).focus({ preventScroll: true }); } }
$('[data-plans]').addEventListener('click', (e) => { const a = e.target.closest('a'); if (!a) return; e.preventDefault(); history.replaceState(null, '', a.getAttribute('href')); openHash(); });

// 知らせるかどうか。予定だけを書き直す
document.addEventListener('change', (e) => {
  const k = e.target.dataset.remind; if (!k) return;
  const on = e.target.checked; edit((t) => { t.remind[k] = on; });
  const s = load(); people = compile(base, s.techo, s.orders);
  const show = people.filter((p) => side === 'all' || p.side === side);
  $('[data-plans]').innerHTML = planHtml(show); $('[data-next]').innerHTML = nextHtml(show);
  const r = people.flatMap((p) => p.records).find((x) => x.key === k), d = r && nextYear(r.date);
  toast(on ? `${d.slice(0, 4)}年${day(d)}を、予定に入れました。` : '予定から外しました。');
});

const err = (id, text, el) => { const e = $('#' + id); e.textContent = text; e.hidden = !text; el?.setAttribute('aria-invalid', String(!!text)); return !!text; };
// 直し始めたら、その欄の誤りの文を消す
document.addEventListener('input', (e) => {
  const i = e.target.getAttribute('aria-describedby'); if (!i || !/^(mo|tasu)-e/.test(i)) return;
  $('#' + i).hidden = true; $$(`[aria-describedby="${i}"]`).forEach((x) => x.setAttribute('aria-invalid', 'false'));
});
// 人を足す
const fa = $('[data-tasu]');
fa.addEventListener('submit', (e) => {
  e.preventDefault(); const v = Object.fromEntries(new FormData(fa)); v.name = v.name.trim();
  const a = err('tasu-e1', v.name ? '' : '名前を書いてください。', fa.elements.name);
  const b = err('tasu-e2', !v.date ? '日付を選んでください。' : v.date < TODAY ? '今日より後の日付を選んでください。' : '', fa.elements.date);
  if (a || b) { fa.elements[a ? 'name' : 'date'].focus(); return; }
  const id = 'a' + Date.now(), label = { shoshin: '昇進の日', shunin: '就任の日', eiten: '栄転の日', taishoku: '退職の日' }[v.next];
  edit((t) => { t.added.unshift({ id, side: ['shacho', 'yakuin'].includes(v.relation) ? 'houjin' : 'kojin', name: v.name, org: '', title: '', relation: v.relation, next: v.next, traits: [], memo: v.memo.trim(), plans: [{ date: v.date, label }], records: [] }); });
  side = 'all'; $('[name=side][value=all]').checked = true;
  $('#tasu').close(); fa.reset(); paint(id); toast(`${v.name}さんを、手帳に足しました。`);
  const d = document.getElementById('p-' + id); d.scrollIntoView({ block: 'center' }); $('summary', d).focus({ preventScroll: true });
});
// もらった物
const fm = $('[data-moratta]'), dm = $('#moratta'); let who = null;
const money = () => { const s = fm.elements.price.value.replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0)).replace(/[,，円\s]/g, ''); return /^\d+$/.test(s) ? +s : 0; };
const hint = () => { const n = money(); $('[data-mo-k]').innerHTML = n >= 300 ? `お返しの目安は <b class="num">${kaeshiWord(n)}</b>。いただいてから1か月以内に渡します。` : '金額を入れると、お返しの目安が出ます。'; };
fm.elements.price.addEventListener('input', hint);
$('[data-people]').addEventListener('click', (e) => { const b = e.target.closest('[data-got]'); if (!b) return; who = people.find((p) => p.id === b.dataset.got); fm.reset(); hint(); err('mo-e1', '', fm.elements.mono); err('mo-e2', '', fm.elements.price); $('[data-mo-h]').innerHTML = `<span class="seg">${esc(who.name)}さんから、</span><span class="seg">もらった物</span>`; dm.showModal(); });
fm.addEventListener('submit', (e) => {
  e.preventDefault(); const n = money(), item = fm.elements.mono.value.trim(), date = fm.elements.date.value;
  const a = err('mo-e1', item ? '' : 'もらった物を書いてください。', fm.elements.mono);
  const b = err('mo-e2', n < 300 ? '金額を、300円以上の数字で書いてください。' : !date || date > TODAY ? 'もらった日を、今日までの日付で選んでください。' : '', n < 300 ? fm.elements.price : fm.elements.date);
  if (a || b) { fm.elements[a ? 'mono' : n < 300 ? 'price' : 'date'].focus(); return; }
  edit((t) => { (t.got[who.id] ||= []).unshift({ key: 'g' + Date.now(), date, dir: 'in', item, price: n, with: '', note: '' }); });
  dm.close(); paint(who.id); toast(`手帳に書きました。お返しの目安は${kaeshiWord(n)}です。`);
  $(`[data-got="${who.id}"]`)?.focus({ preventScroll: true });
});

paint(); openHash();
