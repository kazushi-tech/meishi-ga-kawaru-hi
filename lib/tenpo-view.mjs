// 店の担当「受注とのし」の見せ方。組み立てと画面で同じ物を使う
import { esc, yen, u } from './html.mjs';
import { noshi, variantsOf, missingChars } from './noshi.mjs';
import { noshiPhoto } from './photo.mjs';

export const STATUS = { mitei: 'のし待ち', kakunin: '字の確認', insatsu: '印刷へ', hasso: '発送待ち', sumi: '発送済み' };
export const PAPER = { shiro: '白', beni: '紅', sumi: '墨', ai: '藍', kinari: '生成り' };
const PLACE = { jitaku: 'ご自宅', kaisha: '会社', link: '受け取る人が、自分で住所を入れる', tewatashi: '贈る人が受け取って、手渡しする' };
const LATE = ['insatsu', 'hasso', 'sumi'];
export const KAKE = { soto: '外のし', uchi: '内のし' };
const BAG = { true: '付ける', false: 'なし', ari: '付ける', nashi: 'なし', 1: '付ける', 0: 'なし' };
// 見本の受注8件の届け先。架空と分かる住所と電話だけを使う
const SAMPLE = { kaisha: 'みなと市中央1-2-3', jitaku: 'みなと市山手4-5-6', link: 'みなと市港町7-8-9' };
export const blankTenpo = () => ({ st: {}, ok: {}, fix: {}, sent: {}, mise: {} });
// 保存の中身が欠けていても、使える所だけを拾う
export const tenpoOf = (x) => { const b = blankTenpo(); for (const k of Object.keys(b)) if (x?.[k] && typeof x[k] === 'object' && !Array.isArray(x[k])) b[k] = x[k]; return b; };
export const day = (s) => { const [y, m, d] = String(s).slice(0, 10).split('-').map(Number); return `${m}月${d}日（${'日月火水木金土'[new Date(Date.UTC(y, m - 1, d)).getUTCDay()]}）`; };
const time = (s) => String(s).slice(11, 16).replace(/^0/, '');
const hour = (s) => `${+String(s).slice(11, 13)}時`;

const decided = (g) => !!g.omote && !!(g.dept || (g.names || []).filter(Boolean).length || (g.mode && !['dept', 'names', 'company'].includes(g.mode)));

// 注文に、店の担当が直した字と状態を重ねる
export function view(o, t) {
  const fix = t.fix?.[o.id] || {}, f = (s) => fix[s] ?? s;
  const v = { ...o, raw: o, to: { ...(o.to || {}), name: f(o.to?.name || '') }, buyer: o.buyer || {}, gift: { ...o.gift, names: (o.gift?.names || []).map(f), members: (o.gift?.members || []).map(f) }, checks: o.checks || [] };
  const got = v.checks.some((c) => c.kind === 'link' && c.state === 'ok'), at = v.to.place;
  if (!o.mine) Object.assign(v.gift, { kake: v.gift.kake || 'soto', bag: v.gift.bag ?? false });
  v.addr = at === 'kaisha' ? v.to.address : at === 'jitaku' ? v.to.home : v.to.address;
  v.zip = at === 'jitaku' ? v.to.homeZip : v.to.zip; v.tel = at === 'jitaku' ? v.to.homeTel : v.to.tel;
  if (!o.mine && (at !== 'link' || got)) { v.addr ||= SAMPLE[at]; v.zip ||= '000-0000'; v.tel ||= '000-0000-0000'; }
  v.kake = KAKE[v.gift.kake] || v.gift.kake || ''; v.bag = v.gift.bag == null || v.gift.bag === '' ? '' : BAG[v.gift.bag] || String(v.gift.bag);
  // 名前が並ぶ注文は、並んだ名前の数を人数にする
  v.people = v.gift.members.length || (v.gift.mode === 'names' && !v.gift.others && v.gift.names.length) || v.buyer.people || 1;
  v.decided = decided(v.gift);
  v.status = (!o.mine && t.st?.[o.id]) || o.status || 'mitei';
  if (v.status === 'kakunin' && !v.decided) v.status = 'mitei';
  v.label = v.status === 'mitei' && v.decided ? '届け先待ち' : STATUS[v.status];
  return v;
}

// 印刷の前に確かめること
export function checksOf(v, t) {
  const o = v.raw, late = LATE.includes(v.status), ok = t.ok?.[v.id] || [];
  // 注文した人や本人が、先に確かめた字
  const said = (chars, names) => { const js = v.checks.filter((c) => c.kind === 'ji'); return !js.some((c) => c.state === 'ask' && names.some((n) => c.text.includes(n))) && chars.every((x) => js.some((c) => c.state === 'ok' && c.text.includes(x))); };
  const seed = (k) => v.checks.find((c) => c.kind === k);
  const out = [], seen = new Set();
  const add = (c) => { c.done = late || ok.includes(c.key) || !!c.pre; out.push(c); };
  if (!v.decided) add({ key: 'wait', kind: 'wait', title: o.gift?.omote || !o.mine ? 'のしの名前が、まだ決まっていません' : 'のしが、まだ決まっていません', text: '4月2日 9時に、お客さまへ自動でお知らせします。' });
  const ji = (names, title, key) => {
    const hit = [...new Set(names.filter(Boolean))].map((n) => ({ n, at: [...n].map((ch, pos) => ({ ch, pos })).filter((x) => variantsOf(x.ch)) })).map((x) => ({ ...x, chars: x.at.map((y) => y.ch) })).filter((x) => x.chars.length);
    if (!hit.length) return;
    const s = seed('ji'), m = key === 'to' && s?.text.match(/注文は「(.+?)」、あいさつ状は「(.+?)」/);
    const mine = hit.flatMap((x) => x.chars), told = (c) => c.kind === 'ji' && (hit.some((x) => c.text.includes(x.n)) || mine.some((x) => c.text.includes(`「${x}」`)));
    v.checks.filter(told).forEach((c) => seen.add(c)); if (m) seen.add(s);
    const chose = v.checks.some((c) => told(c) && c.state === 'ask' && c.text.includes('注文した人が選んだ'));
    add({ key: `${key}:${hit.map((x) => x.n).join('/')}`, kind: 'ji', title, hit, ordered: m?.[1] || '', card: m?.[2] || '', pre: said(hit.flatMap((x) => x.chars), hit.map((x) => x.n)), memo: m ? '' : v.checks.filter((c) => c.kind === 'ji' && c.state === 'ask' && hit.some((x) => c.text.includes(x.n))).map((c) => c.text).join('。') || (chose ? '注文した人が選んだ字です' : '') });
  };
  ji([o.to?.name], '贈られる人の字', 'to');
  ji(o.gift?.names || [], 'のしに入る名前の字', 'names');
  ji((o.gift?.members || []).filter((n) => !(o.gift?.names || []).includes(n)), '別紙に入る名前の字', 'members');
  const ti = [o.to?.title && ['贈られる人', o.to.title], v.decided && o.gift?.title && ['のし', o.gift.title]].filter(Boolean);
  if (ti.length) add({ key: 'yaku:' + ti.map((x) => x[1]).join('/'), kind: 'yaku', title: '役職', rows: ti, text: 'あいさつ状か、会社の発表と同じかを見ます。' });
  else if (o.kind === 'houjin' && o.to?.name) add({ key: 'yaku:none', kind: 'yaku', title: '役職が空です', rows: [], text: '役職なしで送ってよいかを、注文した人に確かめます。' });
  if (o.to?.place === 'link') { const s = seed('link'); add({ key: 'link', kind: 'link', title: s?.state === 'ok' ? '届け先' : '届け先の返事を待っています', text: s?.text || '受け取る人の住所がまだ。4月2日 9時に、もう一度お知らせする', pre: s?.state === 'ok' }); }
  else if (v.decided && !o.to?.place) add({ key: 'place', kind: 'link', title: '届け先が、まだ決まっていません', text: '4月2日 9時に、お客さまへ自動でお知らせします。' });
  const MORE = { okuranai: '贈ってよい相手か', kotowari: '贈ってよい相手か', shina: '品', onaji: '品', yoto: '祝いごと', hi: '届ける日', ji: '字の形' }, OWN = ['wait', 'yaku', 'link', 'date'];
  // 上で扱わなかった知らせも、落とさずに出す
  v.checks.filter((c) => !OWN.includes(c.kind) && !(c.kind === 'ji' && (seen.has(c) || c.state === 'ok'))).forEach((c) => add({ key: `${c.kind}:${c.text}`, kind: 'more', title: MORE[c.kind] || '確かめること', text: c.text, pre: c.state === 'ok' }));
  const d = seed('date'); if (d) add({ key: 'date', kind: 'date', title: '届ける日', text: d.text, pre: d.state === 'ok' });
  return out;
}

export const noshiOpts = (v, occ) => ({ omote: v.gift.omote || occ?.omotegaki?.[0] || '御祝', names: v.gift.mode === 'dept' ? [] : v.gift.names, dept: v.gift.dept, company: v.gift.company, title: v.gift.title, others: v.gift.others });
const noshiName = (v) => { const g = v.gift; if (!v.decided) return ''; if (g.dept && (g.mode === 'dept' || !g.names.length)) return g.dept; return g.others || g.names.length > 3 ? `${g.names[0]} 外一同` : g.names.join('、'); };
const san = (s) => (s ? `${s} さん` : 'お名前はまだ');

export const count = (vs) => Object.fromEntries([['all', vs.length], ...Object.keys(STATUS).map((k) => [k, vs.filter((v) => v.status === k).length])]);
export const lead = (c) => `${c.kakunin ? `字を確かめる注文が${c.kakunin}件` : '字を確かめる注文は、もうありません'}${c.mitei ? `${c.kakunin ? '、' : '。'}お客さまの返事を待つ注文が${c.mitei}件あります。` : c.kakunin ? 'あります。' : '。'}`;
export const filters = (c, cur) => [['all', 'すべて'], ...Object.entries({ ...STATUS, mitei: '返事待ち' })].map(([k, l]) => `<label><input type="radio" name="st" value="${k}"${k === cur ? ' checked' : ''}><span><b class="num">${c[k]}</b>${l}</span></label>`).join('');

export function listHtml(vs, sel, filter, occasions) {
  const xs = vs.filter((v) => filter === 'all' || v.status === filter), fresh = vs.find((v) => v.mine)?.id;
  const note = filter === 'mitei' ? '<p class="u-note">のしの名前か届け先が、まだ決まっていない注文です。<b>4月2日 9時に、お客さまへ自動でお知らせします。</b></p>' : '';
  if (!xs.length) return `${note}<p class="u-none">いま、この状態の注文はありません。</p>`;
  return `${note}<ul class="u-rows">${xs.map((v) => {
    const occ = occasions.find((x) => x.id === v.occasion);
    return `<li><button type="button" class="u-row${v.mine ? ' is-mine' : ''}" data-id="${esc(v.id)}"${v.id === sel ? ' aria-current="true"' : ''}>
    <span class="u-when num">${v.id === fresh ? '<b>いま届いた</b>' : ''}${String(v.at).slice(0, 10) === '2027-04-01' ? '' : day(v.at) + ' '}${time(v.at)}</span>
    <span class="u-who">${esc(v.buyer.name)}<small>${esc(v.buyer.dept)}</small></span>
    <span class="u-what">${occ?.iwai || ''}／${esc(san(v.to.name))}へ</span>
    <span class="u-st" data-st="${v.status}">${v.label}</span></button></li>`; }).join('')}</ul>`;
}

const swatch = (id, geo) => { const i = Object.keys(PAPER).indexOf(id), b = geo.papers?.boxes?.[i]; return b ? `<i class="u-sw" style="background-image:url(${u('img/papers-1200.webp')});background-size:${(10000 / b.w).toFixed(1)}% ${(10000 / b.h).toFixed(1)}%;background-position:${((b.x / (100 - b.w)) * 100).toFixed(2)}% ${((b.y / (100 - b.h)) * 100).toFixed(2)}%" aria-hidden="true"></i>` : ''; };

const nameHtml = (s) => `<p class="u-ji-name">${[...s].map((x) => (variantsOf(x) ? `<em>${esc(x)}</em>` : esc(x))).join('')}</p>`;
const jiHtml = (c, v, t) => c.hit.map(({ n, at: spots }) => {
  const now = t.fix?.[v.id]?.[n] ?? n;
  return `<div class="u-ji">${c.hit.length > 1 ? nameHtml(now) : ''}${spots.map(({ ch, pos }) => {
    const cur = [...now][pos], from = (c.ordered && [...c.ordered][pos]) || ch;
    return `<fieldset class="u-kouho"${c.done ? ' disabled' : ''}><legend class="vh">「${esc(n)}」の${pos + 1}文字目「${esc(ch)}」の字を選ぶ</legend>${variantsOf(ch).map((x) => `<label><input type="radio" name="ji-${esc(c.key)}-${esc(n)}-${pos}" value="${esc(x)}" data-ji="${esc(n)}" data-pos="${pos}" data-key="${esc(c.key)}"${x === cur ? ' checked' : ''}><span><b${missingChars(x).length ? ' class="is-min"' : ''}>${esc(x)}</b><small>${c.card && [...c.card][pos] === x ? 'あいさつ状' : x === from ? '注文の字' : '&nbsp;'}</small></span></label>`).join('')}</fieldset>${missingChars(cur || '').length ? '<p class="small">この字は筆の書体に無いので、明朝の字で刷ります。</p>' : ''}`;
  }).join('')}</div>`;
}).join('');

function checkHtml(c, v, t, live) {
  const sent = t.sent?.[v.id];
  const body = c.kind === 'ji' ? `${c.ordered ? `<p>あいさつ状の「${esc(c.card)}」に合わせています。</p>` : ''}${c.memo && !c.done ? `<p>${esc(c.memo)}。</p>` : ''}${jiHtml(c, v, t)}`
    : `${c.rows?.length ? c.rows.map(([a, b]) => `<p class="u-yaku"><small>${a}</small>${esc(b)}</p>`).join('') : ''}<p>${esc(c.text)}${/。$/.test(c.text) ? '' : '。'}</p>`;
  const act = !live ? '' : c.kind === 'wait' ? (sent ? '<p class="u-ok">お知らせしました</p>' : '<button type="button" class="btn btn-line" data-send>いまお知らせする</button>')
    : `<button type="button" class="btn ${c.done ? 'btn-text' : 'btn-line'}" data-ok="${esc(c.key)}" aria-pressed="${c.done}">${c.done ? '確かめ直す' : c.kind === 'link' ? '先に、のしだけ刷る' : '確かめた'}</button>`;
  const h = `<h4>${c.done ? '<span class="u-mark">済</span>' : ''}${c.title}</h4>`, one = c.kind === 'ji' && c.hit.length === 1 ? c.hit[0].n : '';
  if (c.kind === 'ji') return `<li class="u-check${c.done ? ' is-done' : ''}"><div class="u-ct">${h}${one ? nameHtml(t.fix?.[v.id]?.[one] ?? one) : ''}</div><div class="u-cb">${body}</div>${act}</li>`;
  return `<li class="u-check${c.done ? ' is-done' : ''}"><div class="u-ct2">${h}${body}</div>${act}</li>`;
}

export function detailHtml(v, { products, occasions, geo, t }) {
  const p = products.find((x) => x.slug === v.slug), co = p?.courses.find((x) => x.id === v.course), occ = occasions.find((x) => x.id === v.occasion);
  const cs = checksOf(v, t), left = cs.filter((c) => !c.done).length, late = LATE.includes(v.status), g = v.gift, changed = v.mine ? late : !!t.st?.[v.id];
  const main = { insatsu: ['hasso', '刷り終えた。発送待ちにする'], hasso: ['sumi', '倉庫から出た。発送済みにする'] }[v.status];
  const row = (k, x) => `<div><dt>${k}</dt><dd>${x}</dd></div>`;
  const go = late ? (main ? `<button type="button" class="btn btn-main" data-go="${main[0]}">${main[1]}</button>` : '') : `<button type="button" class="btn btn-main" data-go="insatsu"${left ? ' disabled' : ''}>印刷へ回す</button>`;
  return `<header class="u-dh"><h2 tabindex="-1" data-dh><span class="seg">${esc(v.buyer.name)}さんから、</span><span class="seg">${v.to.name ? `${esc(v.to.name)}さんへ` : '贈る注文'}</span></h2><p class="num">${esc(v.id)}<span class="u-st" data-st="${v.status}">${v.label}</span></p></header>
  <div class="u-top"><div class="u-left"><div class="u-noshi">${noshiPhoto('gift-set', geo['gift-set'], noshiOpts(v, occ), { alt: '白い箱に掛けた、のしの仕上がり', sizes: '(max-width:860px) 100vw, 40vw', lazy: false })}${v.decided ? '' : '<p class="u-mada">名前は、まだ入っていません</p>'}</div>
  <button type="button" class="btn btn-line u-souko-b" data-souko>倉庫へ渡す中身を見る</button></div>
  <section class="u-checks" aria-labelledby="u-ch"><div class="u-act"><div><h3 id="u-ch">印刷の前に確かめること</h3><p role="status">${late ? { insatsu: '印刷へ回しました。', hasso: '刷り終えて、倉庫で待っています。', sumi: '発送しました。' }[v.status] : left ? `<b class="num">あと${left}つ</b>${v.decided ? '<span class="u-tail">確かめると、回せます。</span>' : 'のしが決まると、回せます。'}` : '全部、確かめました。'}</p></div><div class="u-go">${go}${changed ? '<button type="button" class="btn btn-text" data-back>ひとつ前に戻す</button>' : ''}</div></div>
  ${cs.length ? `<ul>${cs.map((c) => checkHtml(c, v, t, !late)).join('')}</ul>` : '<p class="u-none">間違えやすい字も役職も、ありません。</p>'}</section>
  <section class="u-info" aria-label="注文の中身"><dl>
    ${row('届ける日', `<b class="u-day">${day(v.ship)}</b><small>のしの締め切り ${day(v.due)}${hour(v.due)}</small>`)}
    ${row('贈る人', `${esc(v.buyer.name)}${v.buyer.dept || v.people > 1 ? `<small>${esc([v.buyer.dept, v.people > 1 ? `${v.people}人で` : ''].filter(Boolean).join('・'))}</small>` : ''}`)}
    ${row('贈られる人', `${esc(san(v.to.name))}${v.to.company || v.to.title ? `<small>${esc([v.to.company, v.to.title].filter(Boolean).join(' '))}</small>` : ''}`)}
    ${row('届け先', `${PLACE[v.to.place] || 'まだ決まっていません'}${v.addr || v.zip || v.tel ? `<small>${v.zip ? `〒${esc(v.zip)} ` : ''}${esc(v.addr || '')}${v.tel ? `<br>電話 ${esc(v.tel)}` : ''}</small>` : ''}`)}
    ${row('品', `${esc(p?.name)}<small>${esc(co?.label)}・${yen(v.price)}</small>`)}
    ${row('包み紙', g.paper && PAPER[g.paper] ? `<span class="u-paper">${swatch(g.paper, geo)}${PAPER[g.paper]}</span>` : 'まだ決まっていません')}
    ${row('のしの掛け方・手提げ袋', `${esc(v.kake || 'まだ決まっていません')}${v.bag ? `<small>手提げ袋 ${esc(v.bag)}</small>` : ''}`)}
    ${row('ひとことカード', g.card ? `<q>${esc(g.card)}</q>` : 'なし')}
  </dl>${g.members.length ? `<div class="u-besshi"><h3>別紙に書く名前<small>${g.members.length}人</small></h3><ol>${g.members.map((n) => `<li>${esc(n)}</li>`).join('')}</ol></div>` : ''}</section></div>`;
}

// 倉庫へ渡す1行
export function soukoRow(v, { products, occasions }) {
  const p = products.find((x) => x.slug === v.slug), co = p?.courses.find((x) => x.id === v.course), o = noshiOpts(v, occasions.find((x) => x.id === v.occasion));
  return [['注文番号', v.id], ['品番', `${v.slug}-${v.course}`.toUpperCase()], ['品名', `${p?.name} ${co?.label}`], ['数', '1'], ['のしの表書き', o.omote], ['水引', '紅白蝶結び5本'],
    ['のしの会社名・役職', [o.company, o.title].filter(Boolean).join(' ')], ['のしの名前', noshiName(v)], ['別紙の名前', v.gift.members.join('、')], ['のしの掛け方', v.kake], ['包み紙', PAPER[v.gift.paper] || ''], ['手提げ袋', v.bag], ['ひとことカード', v.gift.card],
    ['届け先の会社名・役職', [v.to.company, v.to.title].filter(Boolean).join(' ')], ['届け先の名前', v.to.name], ['郵便番号', v.zip], ['届け先の住所', v.addr || (v.to.place === 'link' ? '住所の返事待ち' : '')], ['電話', v.tel], ['届け先の種類', { jitaku: 'ご自宅', kaisha: '会社', link: '本人が入れる', tewatashi: '手渡し' }[v.to.place]], ['届ける日', v.ship]];
}
export const soukoTable = (r) => `<table class="tbl"><thead><tr>${r.map(([k]) => `<th scope="col">${k}</th>`).join('')}</tr></thead><tbody><tr>${r.map(([, x]) => `<td>${x ? esc(x) : '<span class="muted">（空）</span>'}</td>`).join('')}</tr></tbody></table>`;
