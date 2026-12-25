// 贈り物の手帳：記録のまとめ方と見せ方。組み立てと画面で同じ物を使う
import { u, yen, esc, pic } from './html.mjs';
import { pick, RELATIONS } from './pick.mjs';

export const TODAY = '2027-04-01';
export const OCC = { shoshin: '昇進', shunin: '就任', eiten: '栄転', taishoku: '退職' };
const W = '日月火水木金土';
const T = (d) => new Date(d + 'T00:00:00Z');
export const until = (d) => Math.round((T(d) - T(TODAY)) / 864e5);
export const day = (d, w = true) => { const t = T(d); return `${t.getUTCMonth() + 1}月${t.getUTCDate()}日${w ? `（${W[t.getUTCDay()]}）` : ''}`; };
const ymd = (d) => `${d.slice(0, 4)}年${day(d, false)}`;
const month = (d) => (d.startsWith('2027') ? '' : `${d.slice(0, 4)}年`) + `${+d.slice(5, 7)}月`;
export const left = (d) => { const n = until(d); return n === 0 ? '今日' : n === 1 ? '明日' : `あと${n}日`; };
// きょう注文した物は、まだ届いていない
const did = (r) => (r.dir === 'in' ? 'いただいた' : r.order || r.date >= TODAY ? '注文した' : '贈った');
// 次に来る同じ日
export function nextYear(d) { let y = +d.slice(0, 4), r; do { y++; r = `${y}-${d.slice(5)}`; } while (r <= TODAY); return isNaN(T(r)) || T(r).toISOString().slice(0, 10) !== r ? `${y}-02-28` : r; }
const bare = (s) => String(s || '').replace(/[\s\u3000]/g, '');
const itemOf = (P, r) => { const p = P.find((x) => x.slug === r.slug); return p ? { p, c: p.courses.find((c) => c.id === r.course) } : null; };
export const itemName = (P, r) => { const x = itemOf(P, r); return x ? x.p.name + (x.c ? `・${x.c.label}` : '') : r.item || '品'; };
export const kaeshi = (n) => ({ lo: Math.round(n / 3 / 100) * 100, hi: Math.round(n / 2 / 100) * 100 });
export const kaeshiWord = (n) => { const k = kaeshi(n); return `${yen(k.lo)}から${yen(k.hi)}`; };

/** 見本の記録・足した人・この端末の注文を1つにまとめる */
export function compile(base, over, orders = []) {
  const o = { added: [], remind: {}, got: {}, ...(over || {}) };
  const people = structuredClone([...o.added, ...base.people]);
  for (const p of people) p.records.forEach((r, i) => { r.key ||= `${p.id}-${r.date}-${i}`; });
  const front = [];
  for (const x of [...orders].filter((y) => y.mine).reverse()) {
    const side = x.kind === 'houjin' ? 'houjin' : 'kojin', nm = bare(x.to?.name); if (!nm) continue;
    let p = people.find((q) => bare(q.name) === nm && q.side === side);
    const at = String(x.at || TODAY).slice(0, 10), n = x.buyer?.people || 1;
    if (!p) { p = { id: 'o' + x.id, side, name: x.to.name, relation: x.relation || 'joshi', next: x.occasion, traits: [], memo: '', plans: [], records: [], fresh: true }; people.push(p); }
    p.org = x.to.company || p.org || ''; p.title = x.to.title || p.title || ''; p.next = x.occasion; p.refuse = false;
    // 見本に入っている同じ日・同じ用途の記録は、本物の注文に置きかえる
    p.records = p.records.filter((r) => r.order || !(r.dir === 'out' && r.date === at && r.occasion === x.occasion));
    p.records.unshift({ key: 'o' + x.id, order: x.id, date: at, dir: 'out', occasion: x.occasion, slug: x.slug, course: x.course, price: x.price, with: side === 'houjin' ? '会社から' : n > 1 ? `${n}人で` : '1人で', note: `注文番号 ${x.id}`, remind: true });
    if (x.ship && !p.plans.some((q) => q.date === x.ship)) p.plans.unshift({ date: x.ship, chumon: true, label: `${OCC[x.occasion] || 'お'}祝いが届く日` });
    p.now = true; const i = front.indexOf(p); if (i >= 0) front.splice(i, 1); front.unshift(p);
  }
  // 総務のまとめ注文は、2件からは1つにまとめて見せる
  const mato = front.filter((p) => p.side === 'houjin'); if (mato.length > 1) mato.forEach((p) => { p.mato = true; });
  const out = [...front.filter((p) => !p.mato), ...people.filter((p) => !front.includes(p)), ...front.filter((p) => p.mato)];
  for (const p of out) {
    p.records = [...(o.got[p.id] || []), ...p.records].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
    for (const r of p.records) if (r.key in o.remind) r.remind = o.remind[r.key];
  }
  return out;
}
export function plansOf(people) {
  const l = [];
  for (const p of people) {
    for (const q of p.plans) if (q.date >= TODAY) l.push({ ...q, p });
    for (const r of p.records) if (r.dir === 'out' && r.remind) { const d = nextYear(r.date); l.push({ date: d, label: `${OCC[r.occasion] || 'お'}祝いから${+d.slice(0, 4) - +r.date.slice(0, 4)}年`, p, chumon: !!r.order }); }
  }
  // まとめ注文の予定は、同じ日の分を1行にする
  const by = new Map(), one = [];
  for (const x of l) { if (!(x.p.mato && x.chumon)) { one.push(x); continue; } const k = x.date; if (!by.has(k)) { const g = { ...x, all: [] }; by.set(k, g); one.push(g); } by.get(k).all.push(x.p); }
  for (const g of by.values()) if (g.all.length > 1) { g.who = `${g.all[0].org || g.all[0].name} ほか${g.all.length - 1}件`; g.label = +g.date.slice(0, 4) > 2027 ? 'まとめて贈ったお祝いから1年' : 'まとめて注文したお祝いが届く日'; }
  return one.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
}
export function planHtml(people) {
  const l = plansOf(people); if (!l.length) return '<p class="yo-none">これからの予定はありません。人を足すか、記録の「来年の同じ日に知らせる」を入れてください。</p>';
  const by = []; for (const x of l) { const m = month(x.date); if (by.at(-1)?.m !== m) by.push({ m, l: [] }); by.at(-1).l.push(x); }
  return by.map((g) => `<section class="tsuki"><h3 class="num">${g.m}</h3><ol>${g.l.map((x) => `<li><a href="#${x.who ? 'matome' : `p-${esc(x.p.id)}`}"><span class="yo-d num">${day(x.date)}</span><span class="yo-w"><b>${x.who ? esc(x.who) : `${esc(x.p.name)}さん`}</b><span>${esc(x.label)}</span></span><span class="yo-n num">${left(x.date)}</span></a></li>`).join('')}</ol></section>`).join('');
}
/** 次に贈る品。前に贈った品は外す */
export function suggest(P, p) {
  const gave = p.records.filter((r) => r.dir === 'out' && r.slug), hidden = [...new Set(gave.map((r) => r.slug))];
  const std = { joshi: 24000, shacho: 35000, yakuin: 18000, doryo: 6000, kazoku: 25000 }[p.relation] || 12000;
  // 今回の相場を下回らないようにする
  const total = Math.max(std, Math.round((gave[0]?.price || 0) * 1.1));
  return { gave: gave.some((r) => did(r) === '贈った'), hidden, total, list: pick(P, { occasion: p.next, relation: p.relation, traits: p.traits || [], total, hidden }) };
}
const recHtml = (P, p, r) => {
  const out = r.dir === 'out';
  return `<li class="ki-r"><p class="ki-d num">${ymd(r.date)}</p><div><p class="ki-i"><b>${esc(itemName(P, r))}</b><span class="num">${yen(r.price)}</span></p>
<p>${out ? `${OCC[r.occasion] || 'お'}祝い${did(r) === '贈った' ? 'に贈った' : 'を注文した'}${r.with ? `（${esc(r.with)}）` : ''}` : `いただいた${r.with ? `（${esc(r.with)}）` : ''}`}。${esc(r.note || '')}</p>
${out ? `<label class="sw"><input type="checkbox" role="switch" data-remind="${esc(r.key)}"${r.remind ? ' checked' : ''}><i aria-hidden="true"></i><span>来年の同じ日に知らせる</span></label>` : r.price ? `<p class="kae"><span>お返しの目安</span><b class="num">${kaeshiWord(r.price)}</b><small>いただいた額の3分の1から半分</small></p>` : ''}</div></li>`;
};
export function personHtml(P, p, open) {
  const s = suggest(P, p), last = p.records[0];
  const names = s.hidden.map((h) => `「${P.find((x) => x.slug === h)?.name}」`).join('と');
  const sub = [p.org, p.title].filter(Boolean).join(' ') || RELATIONS[p.relation]?.label || '';
  return `<details class="hito" id="p-${esc(p.id)}" data-side="${p.side}"${open ? ' open' : ''}>
<summary><span class="hi-n"><b>${esc(p.name)}</b><small>${esc(sub)}</small></span><span class="hi-l">${p.now && !p.mato ? '<em>いまの注文</em>' : ''}${last ? `${ymd(last.date)}に${did(last)}<b>${esc(itemName(P, last))}</b>` : p.refuse ? '贈り物を断っている会社' : 'まだ記録がありません'}</span></summary>
<div class="hi-in"><div class="hi-rec">${p.memo ? `<p class="hi-memo">${esc(p.memo)}</p>` : ''}
${p.records.length ? `<ol>${p.records.map((r) => recHtml(P, p, r)).join('')}</ol>` : ''}
<button type="button" class="btn btn-line" data-got="${esc(p.id)}">もらった物を書いておく</button></div>
<div class="hi-next">${p.refuse ? '<h3>品は選びません</h3><p>贈り物を断っているので、この人には品を出していません。</p>' : `<h3>次に${OCC[p.next] || ''}祝いを贈るなら</h3>
<p>${names ? `${s.gave ? '前に贈った' : 'いま注文した'}${names}は外しました。` : ''}${yen(s.total)}までで、合う品です。</p>
${s.list.length ? `<ul class="hi-s">${s.list.map((x) => `<li><a href="${u(`item/${x.p.slug}/#${x.course.id}`)}">${pic(x.p.img, '', { sizes: '(max-width:760px) 34vw, 200px', ratio: '1600x1200' })}<span><b>${esc(x.p.name)}</b><span class="num">${yen(x.course.price)}</span></span></a></li>`).join('')}</ul>` : '<p>この条件に合う品がありません。</p>'}`}</div></div></details>`;
}
/** 人ごとの記録。まとめ注文は、個人の注文のすぐ下に1つにまとめて置く */
export function peopleHtml(P, list, open = null) {
  const m = list.filter((p) => p.mato), rest = list.filter((p) => !p.mato), top = rest.filter((p) => p.now), other = rest.filter((p) => !p.now);
  const one = (p) => personHtml(P, p, open ? open.includes(p.id) : p === rest[0]);
  const sum = m.reduce((a, p) => a + (p.records.find((r) => r.order)?.price || 0), 0);
  const box = m.length ? `<details class="mato" id="matome"${open?.includes('matome') ? ' open' : ''}><summary><span class="hi-n"><b>取引先へのお祝い ${m.length}件</b><small>総務のまとめ注文</small></span><span class="hi-l"><em>いまの注文</em>${ymd(TODAY)}に注文した<b class="num">合わせて${yen(sum)}</b></span></summary><div class="mato-in">${m.map(one).join('')}</div></details>` : '';
  return top.map(one).join('') + box + other.map(one).join('');
}
/** 写真の手帳に書く、去年の1件。金額のいちばん大きい記録を選ぶ */
export function kyonenHtml(P, people) {
  const y = String(+TODAY.slice(0, 4) - 1);
  const [x] = people.flatMap((p) => p.records.filter((r) => r.dir === 'out' && r.date.startsWith(y)).map((r) => ({ p, r }))).sort((a, b) => b.r.price - a.r.price);
  if (!x) return ''; const { p, r } = x, it = P.find((q) => q.slug === r.slug), c = it?.courses.find((q) => q.id === r.course);
  return `<div class="ky ky-l"><p class="ky-d">${ymd(r.date)}</p><p class="ky-n">${esc(p.name)}さん</p><p>${OCC[r.occasion] || 'お'}祝い</p></div><div class="ky ky-r"><p class="ky-i">${esc(it?.name || r.item || '')}</p><p>${esc(c?.label || '')}</p><p class="ky-y">${yen(r.price)}</p><p>${esc(r.with || '')}</p></div>`;
}
export function nextHtml(people) {
  const x = plansOf(people)[0]; if (!x) return '';
  return `<p class="tsugi-n num">${left(x.date)}</p><p class="tsugi-w"><b>${x.who ? esc(x.who) : `${esc(x.p.name)}さん`}</b><span>${day(x.date)}　${esc(x.label)}</span></p>`;
}
