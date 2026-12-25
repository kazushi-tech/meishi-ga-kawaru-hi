// 総務のまとめ注文：気づきの決まり、表の読み取り、見せ方。組み立てと画面で同じ物を使う
import { u, yen, esc } from './html.mjs';
import { noshi, variantsOf } from './noshi.mjs';
import { pick } from './pick.mjs';

export const TODAY = '2027-04-01', SHIP = '2027-04-07';
export const FROM = { company: '株式会社みなも製作所', title: '代表取締役', names: ['三浦 惠一'] };
export const OCC = { shoshin: '昇進', shunin: '就任', eiten: '栄転', taishoku: '退職' };
export const OMOTE = { shoshin: '御昇進御祝', shunin: '御就任御祝', eiten: '御栄転御祝', taishoku: '御退職御祝' };
const YAKUIN = /取締役|社長|会長|執行役|監査役|役員|代表|理事/;
const YAKUIN_NOSHI = /取締役|社長|会長|監査役|代表|理事/; // 執行役員は社員のこともあるので、直しを勧めない
const isShacho = (t) => /社長|代表|会長/.test(t || '');
export const relationOf = (r) => (isShacho(r.title) ? 'shacho' : 'yakuin');
const bare = (s) => String(s || '').replace(/[\s\u3000]/g, '');
const norm = (s) => [...bare(s)].map((c) => (variantsOf(c) || [c])[0]).join('');
const surname = (n) => { const s = String(n || '').trim(); const m = s.split(/[\s\u3000]+/); return m.length > 1 ? m[0] : [...s].slice(0, 2).join(''); };
export const itemOf = (P, r) => { const p = P.find((x) => x.slug === r.slug) || P[0]; return { p, c: p.courses.find((x) => x.id === r.course) || p.courses[0] }; };
export const priceOf = (P, r) => itemOf(P, r).c.price;
const W = '日月火水木金土';
export const day = (d) => { const t = new Date(d + 'T00:00:00Z'); return isNaN(t) ? '' : `${t.getUTCMonth() + 1}月${t.getUTCDate()}日（${W[t.getUTCDay()]}）`; };
export const noshiOf = (r, label) => noshi({ omote: OMOTE[r.occasion], ...FROM, ...(label ? { label } : {}) });
export const live = (rows) => rows.filter((r) => !r.off);
export const total = (P, rows) => live(rows).reduce((a, r) => a + priceOf(P, r), 0);
export const start = (list) => list.map((r, i) => ({ id: i + 1, ok: {}, done: [], ...r }));

// 箱に付ける札：表書き・氏名・会社
export const fudaOf = (r) => `<span class="fuda"><b>${r.off ? '外した行' : OMOTE[r.occasion]}</b> <span>${esc(r.name || '氏名が空')} 様</span><small>${esc(r.company || '会社が空')}</small></span>`;
export const boxOf = (r) => (r ? (r.off ? '' : noshiOf(r, 'のしの見本')) + fudaOf(r) : '');

/** 1行を見て、注文の前に確かめることを返す。文には、どこを見てそう言うのかを入れる */
export function check(P, r) {
  if (r.off) return [];
  const out = [], ok = r.ok || {}, note = r.note || '';
  const blank = [!bare(r.company) && '会社', !bare(r.name) && '氏名'].filter(Boolean);
  if (blank.length) return [{ kind: 'kara', stop: true, text: `表の${blank.join('と')}が空いています。書き入れるか、この行を外してください。`, fixes: [{ label: 'この行を外す', off: true, msg: 'この行を外しました。' }] }];
  // 断っている会社には、ほかの確認をしない
  if (/辞退|お断り|ご遠慮/.test(note) && !ok.jitai) {
    return [{ kind: 'jitai', text: `表の覚え書きに、${(note.match(/「[^」]*(?:辞退|お断り|ご遠慮)[^」]*」/) || [''])[0] ? `${/お知らせ/.test(note) ? 'お知らせは' : ''}${note.match(/「[^」]*(?:辞退|お断り|ご遠慮)[^」]*」/)[0]}` : `「${note}」`}とあります。この会社には送らないほうが、相手を困らせません。`, fixes: [{ label: 'この会社は外す', off: true, msg: 'この会社を外しました。' }, { label: '確かめたので贈る', ok: { jitai: true }, msg: '贈ることにしました。' }] }];
  }
  // 名字の字：覚え書きの字と違うか、似た字がある
  if (ok.ji !== r.name) {
    const q = [...note.matchAll(/「([^」]+)」/g)].map((m) => bare(m[1])).filter((x) => [...x].length > 1);
    const b = bare(r.name), nb = norm(r.name);
    const same = q.some((x) => b.includes(x));
    const diff = q.find((x) => !b.includes(x) && nb.includes(norm(x)));
    const s = surname(r.name), src = (note.match(/あいさつ状|挨拶状|名刺|お知らせ/) || [''])[0];
    if (diff) {
      const at = [...nb.slice(0, nb.indexOf(norm(diff)))].length, a = [...diff];
      let k = -1; const name = [...r.name].map((c) => { if (/[\s\u3000]/.test(c)) return c; k++; return k >= at && k < at + a.length ? a[k - at] : c; }).join('');
      out.push({ kind: 'ji', text: `表の覚え書きに、${src ? src + 'は' : ''}「${diff}」とあります。表の氏名は「${s}」です。どちらの字で贈りますか。`, fixes: [{ label: `${src || '覚え書き'}の「${diff}」`, set: { name }, ok: { ji: name }, msg: `「${diff}」に直しました。` }, { label: `氏名の「${s}」のまま`, ok: { ji: r.name }, msg: `「${s}」で確かめました。` }] });
    } else if (!same) {
      const cs = [...s], hit = cs.filter((c) => variantsOf(c));
      if (hit.length) {
        let opts = [''];
        for (const c of cs) { const g = variantsOf(c); opts = opts.flatMap((o) => (g ? [c, ...g.filter((x) => x !== c)] : [c]).map((x) => o + x)); }
        out.push({ kind: 'ji', text: `表の氏名は「${s}」です。「${hit[0]}」には${variantsOf(hit[0]).filter((x) => x !== hit[0]).map((x) => `「${x}」`).join('')}もあるので、あいさつ状か名刺の字を選んでください。`, fixes: opts.slice(0, 8).map((o, i) => { const name = r.name.replace(s, o); return { label: o, big: true, set: { name }, ok: { ji: name }, msg: i ? `「${o}」に直しました。` : `「${o}」で確かめました。` }; }) });
      }
    }
  }
  if (!bare(r.title) && !ok.yaku) out.push({ kind: 'yaku', text: '表の役職が空いています。あいさつ状を見て選ぶか、役職の欄に書いてください。', fixes: ['代表取締役社長', '代表取締役', '取締役'].map((t) => ({ label: t, set: { title: t }, msg: `役職を「${t}」にしました。` })).concat({ label: '役職なしで贈る', ok: { yaku: true }, msg: '役職なしで贈ります。' }) });
  if (r.occasion === 'shoshin' && YAKUIN_NOSHI.test(r.title || '') && ok.yoto !== r.title) out.push({ kind: 'yoto', text: `表の用途は「昇進」ですが、役職の「${r.title}」は役員です。役員になった人には「就任」と書きます。`, fixes: [{ label: '「就任」に直す', set: { occasion: 'shunin' }, msg: '用途を「就任」に直しました。のしの表書きも変わりました。' }, { label: '「昇進」のまま', ok: { yoto: r.title }, msg: '「昇進」のまま贈ります。' }] });
  if (/去年.*同じ/.test(note) && ok.onaji !== r.slug && (!r.last || r.last === r.slug)) {
    const { p, c } = itemOf(P, r);
    const alt = pick(P, { occasion: r.occasion, relation: relationOf(r), total: Math.round(c.price * 1.1), hidden: [r.slug] }, 2);
    out.push({ kind: 'onaji', text: `表の覚え書きに「${note}」とあります。同じ「${p.name}」でなく、近い金額の別の品にしますか。`, fixes: [...alt.map((x) => ({ label: `${x.p.name} ${yen(x.course.price)}`, set: { slug: x.p.slug, course: x.course.id, last: r.slug }, msg: `「${x.p.name}」に変えました。` })), { label: '同じ品のまま', ok: { onaji: r.slug }, msg: '去年と同じ品で贈ります。' }] });
  }
  if (r.raw && !ok.shina) { const { p, c } = itemOf(P, r); out.push({ kind: 'shina', text: `表の品「${r.raw}」は、この店で扱っていません。近い金額の「${p.name}・${c.label}」を入れてあります。`, fixes: [{ label: 'この品でよい', ok: { shina: true }, msg: `「${p.name}」で贈ります。` }] }); }
  if (!r.ship || r.ship < SHIP) out.push({ kind: 'hi', stop: true, text: `表の届ける日が${r.ship ? `${day(r.ship)}` : '空'}です。いちばん早く届けられるのは、${day(SHIP)}です。`, fixes: [{ label: `${day(SHIP)}にする`, set: { ship: SHIP }, msg: `${day(SHIP)}に届けます。` }] });
  return out;
}
export const allChecks = (P, rows) => rows.flatMap((r, i) => check(P, r).map((c) => ({ ...c, row: r, n: i + 1 })));
export function applyFix(r, kind, f) {
  const keys = Object.keys(f.set || {});
  // 戻すときに、ほかの気づきの答えまで戻さないよう、変えた所だけを覚える
  const was = (o, ks) => Object.fromEntries(ks.map((k) => [k, o?.[k] ?? null]));
  const prev = { set: was(r, keys), ok: was(r.ok, Object.keys(f.ok || {})), off: !!f.off };
  Object.assign(r, f.set || {}); r.ok = { ...r.ok, ...(f.ok || {}) }; if (f.off) r.off = true;
  r.done = [...(r.done || []).filter((d) => d.kind !== kind), { kind, msg: f.msg, prev }];
}
export function undo(r, kind) {
  const d = (r.done || []).find((x) => x.kind === kind); if (!d) return;
  for (const [k, v] of Object.entries(d.prev.set)) { if (v === null) delete r[k]; else r[k] = v; }
  r.ok = { ...r.ok }; for (const [k, v] of Object.entries(d.prev.ok)) { if (v === null) delete r.ok[k]; else r.ok[k] = v; }
  if (d.prev.off) r.off = false;
  r.done = r.done.filter((x) => x !== d);
}

/* ---- 表の読み取り ---- */
const COLS = [
  ['company', '会社', /会社|社名|取引先|宛先|法人/], ['title', '役職', /役職|肩書/], ['name', '氏名', /氏名|名前|担当者|お相手/],
  ['occasion', '用途', /用途|お祝い|祝い|種類|区分/], ['course', 'コース', /コース/], ['item', '品', /品|商品|ギフト/], ['price', '金額', /金額|予算|単価|価格/],
  ['ship', '届ける日', /日/], ['note', '覚え書き', /備考|覚え|メモ|摘要/],
];
function cells(text) {
  const rows = [[]]; let c = '', q = false; const s = String(text).replace(/\r\n?/g, '\n');
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (q) { if (ch === '"' && s[i + 1] === '"') { c += '"'; i++; } else if (ch === '"') q = false; else c += ch === '\n' ? ' ' : ch; }
    else if (ch === '"' && !c) q = true;
    else if (ch === '\t') { rows.at(-1).push(c.trim()); c = ''; }
    else if (ch === '\n') { rows.at(-1).push(c.trim()); c = ''; rows.push([]); }
    else c += ch;
  }
  rows.at(-1).push(c.trim());
  return rows.filter((r) => r.some(Boolean));
}
const half = (s) => String(s || '').replace(/[０-９／．－]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0));
function readDate(s) {
  const m = half(s).match(/(?:(\d{4})\s*[年\/.\-]\s*)?(\d{1,2})\s*[月\/.\-]\s*(\d{1,2})/); if (!m) return '';
  const y = m[1] || '2027', mo = +m[2], d = +m[3], t = new Date(Date.UTC(+y, mo - 1, d));
  return t.getUTCMonth() === mo - 1 && t.getUTCDate() === d ? `${y}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}` : '';
}
/** 貼った文字から行を作る。{ rows, error, says } */
export function readTable(P, text) {
  if (!String(text).trim()) return { rows: [], error: '表がまだ入っていません。表計算の表を選んでコピーし、この欄に貼ってください。', says: [] };
  const t = cells(text);
  if (!t.some((r) => r.length > 1)) return { rows: [], error: '列の区切りが見つかりません。表計算の画面で、セルを選んでコピーしたものを貼ってください。', says: [] };
  const map = {}; t[0].forEach((h, i) => { const c = COLS.find(([k, , re]) => !(k in map) && re.test(h) && [...h].length <= 12); if (c) map[c[0]] = i; });
  const says = []; let body = t;
  const co = /株式会社|有限会社|合同会社|（株）|\(株\)|㈱/;
  if (Object.keys(map).length >= 2 && !t[0].some((c) => co.test(c))) body = t.slice(1);
  else { for (const k in map) delete map[k]; ['company', 'title', 'name', 'occasion', 'item', 'ship', 'note'].forEach((k, i) => { if (i < t[0].length) map[k] = i; }); says.push('見出しの行がないので、左から「会社・役職・氏名・用途・品・届ける日・覚え書き」の順に読みました。'); }
  const miss = COLS.filter(([k]) => ['company', 'name'].includes(k) && !(k in map)).map((c) => c[1]);
  if (miss.length) return { rows: [], error: `「${miss.join('」と「')}」の列が見つかりません。1行目に列の名前を入れて、もう一度貼ってください。`, says: [] };
  if (!body.length) return { rows: [], error: '見出しの行だけで、中身の行がありません。', says: [] };
  const no = (k) => !(k in map);
  if (no('title')) says.push('「役職」の列がありません。表に入れたあと、1件ずつ確かめます。');
  if (no('occasion')) says.push('「用途」の列がないので、役職から「就任」か「昇進」を入れます。');
  if (no('item')) says.push(no('price') ? '「品」の列がないので、相手に合う品を入れておきます。' : '「品」の列がないので、金額に合う品を入れておきます。');
  if (no('ship')) says.push(`「届ける日」の列がないので、${day(SHIP)}にします。`);
  let badDate = 0;
  const rows = body.map((r, i) => {
    const g = (k) => (no(k) ? '' : r[map[k]] || '');
    const o = { id: Date.now() % 1e8 * 100 + i, company: g('company'), title: g('title'), name: g('name'), note: g('note'), ok: {}, done: [] };
    const occ = Object.entries(OCC).find(([, l]) => g('occasion').includes(l));
    o.occasion = occ ? occ[0] : YAKUIN.test(o.title) || !o.title ? 'shunin' : 'shoshin';
    const it = `${g('item')} ${g('course')}`.trim(), price = +half(g('price')).replace(/[^\d]/g, '') || 0;
    const p = P.find((x) => it.includes(x.name)) || P.find((x) => { const k = x.name.replace(/のカタログ|とカタログ|道具/g, ''); return it.includes(k); });
    if (p) {
      const h = half(it), c = p.courses.find((x) => h.includes(x.label)) || (price && ([...p.courses].reverse().find((x) => x.price <= price) || p.courses[0])) || p.courses[Math.min(1, p.courses.length - 1)];
      o.slug = p.slug; o.course = c.id;
    } else {
      const x = pick(P, { occasion: o.occasion, relation: relationOf(o), total: price * 1.05 || (isShacho(o.title) ? 35000 : 18000) }, 1)[0];
      o.slug = x ? x.p.slug : 'aka'; o.course = x ? x.course.id : '15'; if (g('item')) o.raw = g('item');
    }
    const d = readDate(g('ship')); if (!d && !no('ship')) badDate++; o.ship = d || SHIP;
    return o;
  });
  if (badDate) says.push(`届ける日を読めない行が${badDate}件ありました。${day(SHIP)}にしてあります。`);
  return { rows, error: '', says, found: COLS.filter(([k]) => k in map).map((c) => c[1]) };
}
export const SAMPLE = [
  ['会社名', '役職', 'お名前', 'お祝い', '商品', '金額', 'お届け日', '備考'],
  ['株式会社 白浪電機', '代表取締役社長', '高田 真理', '就任', '赤のカタログ', '33,000', '2027/4/8', '名刺は「髙田」'],
  ['冬木製缶株式会社', '取締役', '沢村 光', '就任', '和牛のカタログ', '11,000', '2027/4/8', ''],
  ['有限会社 千草印刷', '', '千草 望', '就任', '赤のカタログ', '17,600', '2027/4/8', ''],
  ['株式会社 遠見ロジスティクス', '常務取締役', '堀 健太郎', '昇進', '体を整える道具のカタログ', '12,100', '2027/4/8', ''],
  ['株式会社 小春紙器', '代表取締役', '小春 進', '就任', '胡蝶蘭', '33,000', '2027/4/9', ''],
  ['霧島台ねじ株式会社', '営業部長', '中野 修', '昇進', '和牛のカタログ', '11,000', '2027/4/9', '去年も同じ品'],
  ['株式会社 八重垣樹脂', '監査役', '森川 静', '就任', '旅と湯のカタログ', '11,000', '2027/4/9', ''],
  ['南風建材株式会社', '支店長', '大西 誠', '栄転', '台所道具のカタログ', '9,900', '2027/4/12', ''],
  ['株式会社 白詰運輸', '専務取締役', '白川 亮', '就任', '赤のカタログ', '17,600', '2027/4/12', '贈り物はお断りとのこと'],
  ['月見坂化成株式会社', '代表取締役社長', '西田 薫', '就任', '赤のカタログ', '33,000', '2027/4/12', ''],
].map((r) => r.join('\t')).join('\n');

/* ---- 見せ方 ---- */
const cell = (id, l, input, cls) => `<td class="c-${cls}"><label for="${id}"><span class="cl">${l}</span></label>${input}</td>`;
export function noteHtml(P, r) {
  const list = check(P, r);
  const ask = list.map((c) => `<div class="ki" data-ki="${c.kind}"><p>${esc(c.text)}</p><div class="ki-b">${c.fixes.map((f, i) => `<button type="button" class="ki-btn${i ? '' : ' ki-1'}${f.big ? ' ki-ji' : ''}" data-fix="${r.id}:${c.kind}:${i}">${esc(f.label)}</button>`).join('')}</div></div>`).join('');
  const done = (r.done || []).filter((d) => !list.some((c) => c.kind === d.kind)).map((d) => `<p class="zumi"><span>${esc(d.msg)}</span><button type="button" data-undo="${r.id}:${d.kind}">元に戻す</button></p>`).join('');
  return (r.note ? `<p class="oboe"><span>覚え書き</span>${esc(r.note)}</p>` : '') + ask + done;
}
// スマホ：1件を文で読ませ、欄は「書き直す」で開く
export function sumHtml(P, r, i) {
  const { p, c } = itemOf(P, r);
  return `<span class="su-n num">${i + 1}</span><span class="su-w"><b>${esc(r.company || '会社が空いています')}</b><span>${esc([r.title, r.name].filter(Boolean).join(' ') || '氏名が空いています')} 様</span><span>${OCC[r.occasion]}・${esc(p.name)} ${esc(c.label)}</span><span class="num">${r.off ? '外した行' : `${day(r.ship)}　<b>${yen(c.price)}</b>`}</span></span>`;
}
export function rowHtml(P, r, i) {
  const id = `r${r.id}`, inp = (k, l, w) => cell(`${id}-${k}`, l, `<input id="${id}-${k}" data-k="${k}" type="text" value="${esc(r[k])}" autocomplete="off">`, w);
  const opts = P.map((p) => `<optgroup label="${esc(p.name)}">${p.courses.map((c) => `<option value="${p.slug}:${c.id}"${p.slug === r.slug && c.id === r.course ? ' selected' : ''}>${esc(p.name)}・${esc(c.label)}</option>`).join('')}</optgroup>`).join('');
  return `<tbody class="gyo${r.off ? ' is-off' : ''}" data-row="${r.id}">
<tr class="gyo-s"><td colspan="9"><div data-sum>${sumHtml(P, r, i)}</div><button type="button" class="btn-text btn" data-aku="${r.id}" aria-expanded="false" aria-label="${i + 1}件目を書き直す">書き直す</button></td></tr>
<tr class="gyo-m"><th scope="row"><button type="button" class="ban num" data-sel="${r.id}" aria-label="${i + 1}件目を選ぶ">${i + 1}</button></th>
${inp('company', '会社', 'co')}${inp('title', '役職', 'ti')}${inp('name', '氏名', 'na')}
${cell(`${id}-occasion`, '用途', `<select id="${id}-occasion" data-k="occasion">${Object.entries(OCC).map(([k, l]) => `<option value="${k}"${k === r.occasion ? ' selected' : ''}>${l}</option>`).join('')}</select>`, 'oc')}
${cell(`${id}-item`, '品とコース', `<select id="${id}-item" data-k="item">${opts}</select>`, 'it')}
${cell(`${id}-ship`, '届ける日', `<input id="${id}-ship" data-k="ship" type="date" min="${SHIP}" value="${esc(r.ship)}">`, 'sh')}
<td class="c-pr num" data-price>${yen(priceOf(P, r))}</td>
<td class="c-del"><button type="button" data-del="${r.id}" aria-label="${i + 1}件目を消す"><svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><path d="M4 4l12 12M16 4L4 16" stroke="currentColor" stroke-width="1.8" fill="none"/></svg><span>この行を消す</span></button></td></tr>
<tr class="gyo-n"><td></td><td colspan="8" data-note>${noteHtml(P, r)}</td></tr></tbody>`;
}
export function headWord(n, done) {
  if (n) return ['注文の前に、', `${n}か所`, '見つけました。'];
  return done ? ['全部、', '確かめました。'] : ['直す所は、', 'ありません。'];
}
export const taxOf = (t) => Math.floor((t * 10) / 110);
export function mitsuHtml(P, rows) {
  const L = live(rows), t = total(P, rows), tax = taxOf(t);
  const days = [...new Set(L.map((r) => r.ship))].sort();
  return `<div class="mt-top"><div><p class="mt-to">${FROM.company} 御中</p><p>総務部 三浦様</p></div><div class="mt-from"><p>2027年4月1日</p><p><b>名刺が変わる日</b><br>法人ご注文の係</p></div></div>
<h2 id="mitsu-h">お見積書</h2>
<p class="mt-sum"><span>合計（税込）</span><b class="num">${yen(t)}</b></p>
<p class="mt-meta">${L.length}件${days.length ? `・お届け ${days.length > 1 ? `${day(days[0])}から${day(days.at(-1))}` : day(days[0])}` : ''}・請求書1枚にまとめます</p>
<table class="mt"><thead><tr><th scope="col">届け先</th><th scope="col">品とコース</th><th scope="col">のし</th><th scope="col" class="num">税込</th></tr></thead><tbody>
${L.map((r) => { const { p, c } = itemOf(P, r); return `<tr><td>${esc(r.company)}<br>${esc([r.title, r.name].filter(Boolean).join(' '))} 様</td><td>${esc(p.name)}<br>${esc(c.label)}</td><td>${OMOTE[r.occasion]}</td><td class="num">${yen(c.price)}</td></tr>`; }).join('') || '<tr><td colspan="4">注文する行がありません。</td></tr>'}
</tbody></table>
<dl class="mt-tax num"><div><dt>10%対象（税抜）</dt><dd>${yen(t - tax)}</dd></div><div><dt>消費税（10%）</dt><dd>${yen(tax)}</dd></div><div><dt>合計（税込）</dt><dd>${yen(t)}</dd></div></dl>
<p class="mt-note">のし・包み紙・送料を含みます。のしの直しは4月5日（月）17時まで受け付けます。</p>`;
}
