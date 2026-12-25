import { load, update, place, nextId } from './state.js';
import { products, data } from './data.js';
import { toast } from './common.js';
import { yen, esc, u } from '../lib/html.mjs';
import { missingChars } from '../lib/noshi.mjs';
import { start, rowHtml, sumHtml, noteHtml, check, allChecks, applyFix, undo, readTable, SAMPLE, noshiOf, boxOf, headWord, total, priceOf, itemOf, live, mitsuHtml, relationOf, day, OMOTE, FROM, SHIP } from '../lib/houjin-view.mjs';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const [P, base] = await Promise.all([products(), data('houjin')]);
const fresh = () => ({ rows: start(base), sel: 1, sent: null, prev: null });
let h = load().houjin ? structuredClone(load().houjin) : fresh();
const table = $('.hyo-t');
const keep = () => update((s) => { s.houjin = structuredClone(h); });
const at = (id) => h.rows.findIndex((r) => String(r.id) === String(id));
const rowEl = (id) => $(`[data-row="${id}"]`);
const setHtml = (el, x) => { if (el && el._h !== x) { el.innerHTML = x; el._h = x; } };
const setText = (el, x) => { if (el.textContent !== x) el.textContent = x; };

const opened = new Set();
function aku(b, id) { const on = opened.has(id), t = $('[data-aku]', b); b.classList.toggle('is-aku', on); t.setAttribute('aria-expanded', String(on)); setText(t, on ? '欄を閉じる' : '書き直す'); }
// 変わった所だけを書き直す（入力中の欄は触らない）
function paint(full) {
  if (at(h.sel) < 0) h.sel = h.rows[0]?.id ?? null;
  const sent = !!h.sent;
  $('[data-edit]').hidden = sent; $('[data-done]').hidden = !sent;
  if (full) { $$('tbody', table).forEach((b) => b.remove()); table.insertAdjacentHTML('beforeend', h.rows.map((r, i) => rowHtml(P, r, i)).join('')); }
  h.rows.forEach((r, i) => {
    const b = rowEl(r.id);
    setHtml($('[data-sum]', b), sumHtml(P, r, i)); aku(b, r.id);
    for (const k of ['company', 'title', 'name', 'occasion', 'ship']) { const e = $(`[data-k="${k}"]`, b); if (e.value !== (r[k] || '')) e.value = r[k] || ''; }
    const it = $('[data-k="item"]', b); it.value = `${r.slug}:${r.course}`; it.title = it.selectedOptions[0]?.textContent || '';
    $$('[data-k]', b).forEach((e) => (e.disabled = !!r.off));
    setText($('[data-price]', b), r.off ? '外した行' : yen(priceOf(P, r)));
    setHtml($('[data-note]', b), noteHtml(P, r));
    b.classList.toggle('is-off', !!r.off); b.classList.toggle('is-ask', check(P, r).length > 0); b.classList.toggle('is-on', r.id === h.sel);
    $('.ban', b).setAttribute('aria-pressed', String(r.id === h.sel));
  });
  const all = allChecks(P, h.rows), L = live(h.rows), done = h.rows.some((r) => r.done?.length);
  setHtml($('[data-head]'), headWord(all.length, done).map((x) => `<span class="seg">${x}</span>`).join(''));
  setText($('[data-lead]'), all.length ? '赤い所の答えを押すと、表とのしが直ります。' : L.length ? `${L.length}件を、このまま注文できます。` : '注文する行がありません。');
  $('[data-none]').hidden = h.rows.length > 0; table.hidden = !h.rows.length;
  $('[data-back]').hidden = !h.prev;
  setText($('[data-count]'), `${L.length}件`); setText($('[data-total]'), yen(total(P, h.rows)));
  const go = $('[data-order]'); setText(go, L.length ? `${L.length}件を注文する` : '注文する行がありません'); go.disabled = !L.length;
  boxes(); if (sent) owari();
}
// 6つの箱。7件目からは、選んだ行のある6件を映す
let page = 0;
function boxes() {
  const s = Math.max(0, at(h.sel)); page = Math.floor(s / 6);
  $$('[data-box]').forEach((b, i) => {
    const n = page * 6 + i, r = h.rows[n];
    b.disabled = !r; b.classList.toggle('is-on', !!r && r.id === h.sel); b.classList.toggle('is-kara', !r || !!r.off);
    setHtml(b, boxOf(r));
    b.setAttribute('aria-label', r ? `${n + 1}件目 ${r.company} ${r.name}様の行へ。${r.off ? '外した行' : `表書きは${OMOTE[r.occasion]}`}` : '空の箱');
  });
  const r = h.rows[s];
  setHtml($('[data-who]'), r ? `<b>${s + 1}件目ののし</b><span>${r.off ? '外した行です' : OMOTE[r.occasion]}</span>` : '');
  $('.mm-noshi').hidden = !r;
  if (r) { setHtml($('[data-mini]'), noshiOf(r, 'のしの見本')); setHtml($('[data-ooki]'), noshiOf(r)); setText($('[data-ooki-h]'), `${s + 1}件目ののし`); }
}
function select(id) { if (h.sel === id) return; h.sel = id; h.rows.forEach((r) => { const b = rowEl(r.id); b.classList.toggle('is-on', r.id === id); $('.ban', b).setAttribute('aria-pressed', String(r.id === id)); }); boxes(); }
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
function goRow(id, sel = '.ban') { const b = rowEl(id); if (!b) return; b.scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' }); ($(sel, b) || vis($('.ban', b)) || $('[data-aku]', b)).focus({ preventScroll: true }); }
function vis(e) { return e && e.offsetParent ? e : null; }

table.addEventListener('focusin', (e) => { const b = e.target.closest('[data-row]'); if (b) select(h.rows[at(b.dataset.row)].id); });
table.addEventListener('change', (e) => {
  const k = e.target.dataset.k; if (!k) return;
  const r = h.rows[at(e.target.closest('[data-row]').dataset.row)];
  const kinds = { name: ['ji'], title: ['yaku', 'yoto'], occasion: ['yoto'], item: ['onaji', 'shina'], ship: ['hi'] }[k] || [];
  r.done = (r.done || []).filter((d) => !kinds.includes(d.kind)); // 手で直したら「元に戻す」は消す
  if (k === 'item') { const old = r.slug; [r.slug, r.course] = e.target.value.split(':'); if (/去年.*同じ/.test(r.note || '') && old !== r.slug) r.last ||= old; delete r.raw; }
  else r[k] = e.target.value.trim();
  paint(); keep();
});
table.addEventListener('click', (e) => {
  const q = (s) => e.target.closest(s); let t;
  if ((t = q('[data-row]'))) select(h.rows[at(t.dataset.row)].id); // Safari はボタンに焦点が移らない
  if ((t = q('[data-aku]'))) { const b = t.closest('[data-row]'), id = h.sel; opened.has(id) ? opened.delete(id) : opened.add(id); aku(b, id); return; }
  if ((t = q('[data-fix]'))) {
    const [id, kind, i] = t.dataset.fix.split(':'), r = h.rows[at(id)], f = check(P, r).find((c) => c.kind === kind)?.fixes[+i];
    if (!f) return;
    applyFix(r, kind, f); paint(); keep();
    ($('[data-fix]', rowEl(id)) || $(`[data-undo="${id}:${kind}"]`))?.focus({ preventScroll: true });
    if (r.off && live(h.rows).length) { select(live(h.rows)[0].id); keep(); } // 外したら、のしの見本は残っている行へ
  } else if ((t = q('[data-undo]'))) {
    const [id, kind] = t.dataset.undo.split(':'); undo(h.rows[at(id)], kind); paint(); keep();
    $(`[data-fix^="${id}:${kind}:"]`)?.focus({ preventScroll: true });
  } else if ((t = q('[data-del]'))) {
    const i = at(t.dataset.del), was = h.rows[i];
    h.prev = structuredClone(h.rows); h.prevWord = `${i + 1}件目${was.company ? `（${was.company}）` : ''}を消しました。`;
    h.rows.splice(i, 1); h.sel = (h.rows[i] || h.rows[i - 1])?.id; paint(true); back(); keep();
    h.rows.length ? (vis($('.ban', rowEl(h.sel))) || $('[data-aku]', rowEl(h.sel))).focus({ preventScroll: true }) : $('[data-add]').focus();
  }
});
function back() { setText($('[data-back] span'), h.prevWord || '貼り付けた表に入れ替えました。'); }
$('[data-revert]').addEventListener('click', () => { h.rows = h.prev; h.prev = null; paint(true); keep(); toast('前の表に戻しました。'); $('[data-head]').focus({ preventScroll: true }); });
$('[data-add]').addEventListener('click', () => {
  const id = Math.max(0, ...h.rows.map((r) => r.id)) + 1;
  h.rows.push({ id, company: '', title: '', name: '', occasion: 'shunin', slug: 'aka', course: '15', ship: SHIP, note: '', ok: {}, done: [] });
  opened.add(id); h.sel = id; paint(true); keep(); goRow(id, '[data-k="company"]');
});
$('.hj-photo-in').addEventListener('click', (e) => { const b = e.target.closest('[data-box]'); if (!b) return; const r = h.rows[page * 6 + +b.dataset.box]; if (!r || h.sent) return; select(r.id); goRow(r.id); });

// 貼り付け
const ta = $('#hari-t'), er = $('#hari-e'), st = $('#hari-s');
function look(strict) {
  const x = readTable(P, ta.value), quiet = !strict && !ta.value.trim();
  er.hidden = quiet || !x.error; er.textContent = quiet ? '' : x.error; ta.setAttribute('aria-invalid', String(!er.hidden));
  st.innerHTML = x.rows.length ? `<p><b>${x.rows.length}行を読みました。</b>読んだ列は、${x.found.map(esc).join('・')}です。</p>${x.says.map((s) => `<p>${esc(s)}</p>`).join('')}` : '';
  $('[data-take]').textContent = x.rows.length ? `この${x.rows.length}行に入れ替える` : 'この表に入れ替える';
  return x;
}
ta.addEventListener('input', () => look());
$('[data-sample]').addEventListener('click', () => { ta.value = SAMPLE; look(); ta.focus(); ta.setSelectionRange(0, 0); ta.scrollTop = 0; ta.scrollLeft = 0; });
$('[data-take]').addEventListener('click', () => {
  const x = look(true); if (x.error) { ta.focus(); return; }
  h.prev = structuredClone(h.rows); h.prevWord = `貼り付けた${x.rows.length}行に入れ替えました。`; h.rows = x.rows; h.sel = x.rows[0].id; h.sent = null; paint(true); back(); keep();
  $('#hari').close(); $('#hyo').scrollIntoView({ behavior: 'auto' }); $('[data-head]').focus({ preventScroll: true });
});

// 見積書
document.addEventListener('click', (e) => { if (e.target.closest('[data-open="mitsu"]')) $('[data-mitsu]').innerHTML = mitsuHtml(P, h.rows); }, true);
$('[data-print]').addEventListener('click', () => print());

// 注文
const nok = $('#nokori');
$('[data-order]').addEventListener('click', () => {
  const all = allChecks(P, h.rows); if (!all.length) return order();
  const stop = all.filter((c) => c.stop).length;
  $('[data-nokori-h]').textContent = `まだ${all.length}か所、残っています。`;
  $('[data-nokori]').innerHTML = all.map((c) => `<li><b>${c.n}件目 ${esc(c.row.company || '会社が空')}</b>${esc(c.text)}</li>`).join('');
  $('[data-nokori-p]').textContent = stop ? '空いている所を書き入れると、注文できます。' : 'このまま注文すると、店の担当が印刷の前に確かめて、お電話します。';
  $('[data-force]').hidden = !!stop; nok.showModal();
});
$('[data-naosu]').addEventListener('click', () => { const c = allChecks(P, h.rows)[0]; nok.close(); if (c) { select(c.row.id); goRow(c.row.id, '[data-fix]'); } });
$('[data-force]').addEventListener('click', () => { nok.close(); order(); });
function order() {
  const L = live(h.rows), gift = load().gift, sent = [], first = +nextId().split('-').at(-1);
  // 新しい注文が先頭に入るので、下の行から入れて、表と同じ順に並べる。番号は上の行から振る
  L.map((r, i) => [r, i]).reverse().forEach(([r, i]) => {
    const ask = check(P, r), ji = missingChars(r.name);
    const checks = [...ask.map((c) => ({ kind: { jitai: 'okuranai', onaji: 'shina' }[c.kind] || c.kind, state: 'ask', text: c.text })), ...ji.map((c) => ({ kind: 'ji', state: 'ask', text: `「${c}」は筆の書体に無い字。明朝で出してよいかを確かめる` })), ...(r.done || []).map((d) => ({ kind: d.kind, state: 'ok', text: d.msg }))];
    const o = place({ id: `M-0401-${String(first + i).padStart(3, '0')}`, kind: 'houjin', slug: r.slug, course: r.course, price: priceOf(P, r), occasion: r.occasion, relation: relationOf(r),
      buyer: { name: '総務部 三浦', dept: FROM.company, people: 1 }, to: { company: r.company, title: r.title, name: r.name, place: 'kaisha' },
      status: checks.some((c) => c.state === 'ask') ? 'kakunin' : 'insatsu', ship: r.ship, checks,
      gift: { omote: OMOTE[r.occasion], mode: 'company', names: [...FROM.names], company: FROM.company, title: FROM.title, paper: 'shiro' } });
    const { p, c } = itemOf(P, r);
    sent.unshift({ id: o.id, company: r.company, who: [r.title, r.name].filter(Boolean).join(' '), item: `${p.name}・${c.label}`, ship: r.ship, price: c.price });
  });
  update((s) => { s.gift = gift; }); // 個人の「設定中のギフト」は変えない
  h.sent = sent; h.prev = null; paint(); keep();
  $('#hyo').scrollIntoView({ behavior: 'auto' }); $('[data-owari-h]').focus({ preventScroll: true });
}
function owari() {
  const t = h.sent.reduce((a, x) => a + x.price, 0);
  setHtml($('[data-done]'), `<h2 tabindex="-1" data-owari-h><span class="seg">${h.sent.length}件の注文を、</span><span class="seg">受け付けました。</span></h2>
  <p class="lead">合計${yen(t)}（税込）。請求書は1枚にまとめます。のしの直しは、4月5日（月）17時まで受け付けます。</p>
  <div class="owari-b"><a class="btn btn-main" href="${u('tenpo/')}">店の担当の画面で見る</a><a class="btn btn-line" href="${u('techo/')}">贈り物の手帳を見る</a></div>
  <ol class="owari-l">${h.sent.map((x) => `<li><span class="num">${x.id}</span><p><b>${esc(x.company)}</b>${esc(x.who)} 様</p><p>${esc(x.item)}<br>${day(x.ship)}に届きます</p><span class="num">${yen(x.price)}</span></li>`).join('')}</ol>
  <button type="button" class="btn btn-text" data-again>注文の表に戻る</button>`);
}
$('[data-done]').addEventListener('click', (e) => { if (e.target.closest('[data-again]')) { h = fresh(); paint(true); keep(); $('[data-head]').focus({ preventScroll: true }); $('#hyo').scrollIntoView({ behavior: 'auto' }); } });

// 合計の帯は、表が見えてから出す（最初の画面では、画面の下で切れてしまうため）
const obi = $('.matome'), seen = () => { const r = table.getBoundingClientRect(), t = r.height ? r.top : $('[data-none]').getBoundingClientRect().top; obi.classList.toggle('is-mieru', t < innerHeight - obi.offsetHeight - 120); };
addEventListener('scroll', seen, { passive: true }); addEventListener('resize', seen);

back(); paint(true); seen();
