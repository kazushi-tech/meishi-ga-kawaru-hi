// 買ったあとのギフト設定。組み立てと画面側の両方で使う（見本の注文、のしの組み方、6つの決めごとのHTML）
import { esc, u, yen, pic } from './html.mjs';
import { noshi, variantsOf, missingChars, VARIANTS } from './noshi.mjs';

export const KEYS = ['omote', 'name', 'ji', 'paper', 'card', 'place'];
export const HEAD = { omote: '表書き', name: '名前', ji: '字の確認', paper: '包み紙', card: 'ひとことカード', place: 'お届け先' };
export const PAPERS = [
  ['shiro', '白', '', 'どの相手にも使えます。のしの字がいちばんはっきり見える色です。'],
  ['beni', '紅', '#c22235', '昇進や就任を、明るく祝う日に向きます。'],
  ['sumi', '墨', '#4a5355', '役員や社長へ、落ち着いた席で渡すときに。黒を気にする人もいるので、迷ったら白にします。'],
  ['ai', '藍', '#28508f', '年上の上司へ、職場で手渡すときに。'],
  ['kinari', '生成り', '#dccdae', '退職のお祝いや、家で開けてもらう贈り物に。'],
];
const OMOTE = {
  御昇進御祝: '課長から部長へ、のように役職が上がった人に。正式な発表のあとに使います。',
  祝御昇進: '意味は「御昇進御祝」と同じです。4文字を縁起で気にする人がいるので、目上の人には上の書き方が無難です。',
  御就任御祝: '社長や役員など、新しい役に就いた人に。就任の日から使います。',
  祝御就任: '意味は「御就任御祝」と同じです。4文字を縁起で気にする人には、上の書き方にします。',
  御栄転御祝: '本社や大きな拠点へ、よい形で移る人に。',
  祝御栄転: '意味は「御栄転御祝」と同じです。4文字を縁起で気にする人には、上の書き方にします。',
  御退職御祝: '勤めを終えて会社を離れる人に。送別会や最後に出社する日に渡します。',
  御定年御祝: '定年で退く人だけに。早めの退職には使いません。',
  御礼: '退職の事情が分からないときや、感謝を伝えたいときに。',
  御祝: '昇進か栄転か就任か、迷ったときに。どのお祝いにも使えます。',
};
const CARDS = {
  shoshin: ['部長へのご昇進、おめでとうございます。これからも、どうぞよろしくお願いいたします。', 'ご昇進おめでとうございます。困ったときに真っ先に席まで来てくださること、みんな覚えています。', 'ご昇進おめでとうございます。今夜はご家族と、おいしいものを召し上がってください。'],
  shunin: ['ご就任おめでとうございます。ますますのご活躍をお祈り申し上げます。', 'このたびのご就任を、心よりお祝い申し上げます。今後ともよろしくお願いいたします。', 'ご就任おめでとうございます。落ち着かれたころに、あらためてごあいさつに伺います。'],
  eiten: ['ご栄転おめでとうございます。新しい職場でのご活躍をお祈りしています。', 'ご栄転おめでとうございます。こちらへお越しの折は、ぜひ席に寄ってください。', '新しい街でも、おいしい店を見つけたら教えてください。ご栄転おめでとうございます。'],
  taishoku: ['長いあいだ、ありがとうございました。教わったことを、これからも使っていきます。', 'たくさんのことを教えていただき、ありがとうございました。どうぞお元気で。', '毎朝のあいさつがなくなるのは寂しいです。長いあいだ、ありがとうございました。'],
};
const WORDS = [
  [/ご苦労/, '「ご苦労さまでした」は、目上の人には使わない言い方です。「ありがとうございました」に替えます。'],
  [/お疲れ/, '「お疲れさまでした」は目上の人にも使えます。ただ、カードに残す言葉としては「ありがとうございました」のほうが丁寧です。'],
  [/頑張|がんば/, '「頑張ってください」は、目上の人には励ます側の言い方に聞こえます。「ご活躍をお祈りしています」にします。'],
];
export const advice = (t) => (WORDS.find(([re]) => re.test(t || '')) || [])[1] || '';
export const CARD_TIP = '相手が目上なら、「お疲れさまでした」より「ありがとうございました」が丁寧です。「ご苦労さまでした」は使いません。';

const MEMBERS = ['高橋 徳子', '岡崎 祐子', '佐伯 直人', '柳 健', '中村 亮', '石井 美咲', '小川 翔', '森下 葵'];
export const DAYS = [['07', '水'], ['08', '木'], ['09', '金'], ['10', '土'], ['11', '日'], ['12', '月'], ['13', '火'], ['14', '水']].map(([d, w]) => ({ v: `2027-04-${d}`, d: +d, w, off: w === '土' || w === '日' }));

// 見本の注文（保存が無いとき）。6つのうち3つが決まった所から始める
export const sample = () => ({
  id: 'M-0401-041', at: '2027-04-01 12:24', kind: 'kojin', slug: 'wagyu', course: 'c', price: 22000, occasion: 'shoshin', relation: 'joshi',
  buyer: { name: '佐伯 直人', dept: '営業部', people: 8 }, to: { company: '', title: '部長', name: '渡邉 誠一', place: '' },
  status: 'mitei', due: '2027-04-05 17:00', ship: '2027-04-09', checks: [],
  gift: {
    omote: '御昇進御祝', mode: 'names', dept: '', names: ['高橋 徳子'], company: '', title: '', others: true, paper: 'shiro', kake: 'soto', bag: false, card: '', members: [...MEMBERS],
    done: { omote: true, name: true, paper: true }, ji: { '柳 健@0': '柳', '渡辺 誠一@1': '邉' }, review: {},
  },
});

// 筆の書体でふつうの字と同じ形に出る字は、noshi.mjs の missingChars が拾い、明朝で出す（2026-12-25 に共通化）
const SAME = {};
const sameChars = (s) => [...String(s ?? '')].filter((c) => SAME[c]);
const clean = (a) => (a || []).map((s) => String(s).trim()).filter(Boolean);
const norm = (s) => [...String(s).trim()].map((c) => (variantsOf(c) || [c])[0]).join('');
const len = (s) => [...String(s || '').replace(/\s/g, '')].length;

// 注文 → 画面で使う下書き。決めていない所には案を入れる
export function draftOf(o, occ) {
  const g = o.gift, d = g.draft || {};
  const isCo = g.mode === 'company';
  const people = Math.max(1, o.buyer?.people || 1);
  let rows = d.rows || (isCo ? null : g.members?.length ? g.members : g.names?.length ? g.names : null);
  if (!rows?.length) rows = people === 1 && o.buyer?.name ? [o.buyer.name] : o.buyer?.name === '佐伯 直人' ? (people < 3 ? ['佐伯 直人', '岡崎 祐子'] : MEMBERS.slice(0, people)) : [o.buyer?.name || ''];
  return {
    omote: d.omote ?? (g.omote || occ.omotegaki[0]), mode: d.mode || g.mode || (o.kind === 'houjin' ? 'company' : 'names'), rows: [...rows],
    dept: d.dept ?? (g.dept || `${o.kind !== 'houjin' && o.buyer?.dept || '営業部'}一同`),
    company: d.company ?? (g.company || '株式会社みなも製作所'), title: d.title ?? (g.title || (isCo ? '' : '代表取締役')), person: d.person ?? (isCo && g.names?.[0] || '三浦 惠一'),
    paper: d.paper || g.paper || 'shiro', kake: d.kake || g.kake || 'soto', bag: d.bag ?? !!g.bag, card: d.card ?? (g.card || ''), place: d.place ?? (o.to.place || ''), address: o.to.address ?? '大阪市中央区見本町1-2-3 5階 営業部', home: o.to.home || '', zip: o.to.zip ?? '000-0000', tel: o.to.tel ?? '000-0000-0000', homeZip: o.to.homeZip || '', homeTel: o.to.homeTel || '', kotowari: !!g.kotowari, ship: d.ship || o.ship,
  };
}
// 下書き → のしに出す形（orders.json の gift と同じ）
export function compose(d) {
  const rows = clean(d.rows);
  if (d.mode === 'dept') return { mode: 'dept', dept: d.dept.trim(), names: [], company: '', title: '', others: false, members: rows };
  if (d.mode === 'company') return { mode: 'company', dept: '', names: clean([d.person]), company: d.company.trim(), title: d.title.trim(), others: false, members: [] };
  const many = rows.length > 3;
  return { mode: 'names', dept: '', names: many ? rows.slice(0, 1) : rows, company: '', title: '', others: many, members: many ? rows : [] };
}
export const people = (d) => (d.mode === 'company' ? clean([d.person]) : clean(d.rows));

// 字の確認が要る名前
export function jiList(o, d) {
  const ji = o.gift.ji || {}, rv = o.gift.review || {}, c = compose(d);
  const on = new Set(c.names);
  const src = [...people(d).map((n) => [n, on.has(n) ? 'のしに書く名前' : '別紙に書く名前', 'who']), ...(d.mode === 'company' && c.company ? [[c.company, 'のしに書く会社名', 'company']] : []), ...(d.mode === 'dept' ? [[c.dept, 'のしに書く部署名', 'dept']] : []), ...(o.to.name ? [[o.to.name, 'お相手の名前', 'to']] : [])];
  const seen = new Set();
  return src.filter(([n]) => !seen.has(n) && seen.add(n)).map(([name, role, kind]) => {
    const nk = norm(name), r = kind === 'who' ? rv[nk] : null;
    const self = !!(r && r.ok === name);
    const chars = [...name].map((ch, i) => ({ ch, i, key: `${nk}@${i}`, group: variantsOf(ch) })).filter((x) => x.group).map((x) => ({ ...x, set: self || ji[x.key] === x.ch }));
    return { name, role, kind, nk, chars, self, fix: r && r.fix && r.fix !== name ? r : null, missing: missingChars(name), same: sameChars(name) };
  });
}
export const pending = (list) => list.filter((x) => x.chars.some((c) => !c.set) || x.fix);

// 入力の誤り。[欄の名前, 言葉]
export function errorOf(key, o, d) {
  if (key === 'omote') return d.omote.trim() ? null : ['omote-own', '表書きを入れてください。'];
  if (key === 'name') {
    if (d.mode === 'dept') return d.dept.replace(/一同$/, '').trim() ? null : ['dept', '部署の名前を入れてください。'];
    if (d.mode === 'company') return !d.company.trim() ? ['company', '会社の名前を入れてください。'] : !d.person.trim() ? ['person', '氏名を入れてください。'] : null;
    const i = d.rows.findIndex((r) => !r.trim());
    return i >= 0 ? [`row-${i}`, `${i + 1}人目の名前が空です。入れるか、「外す」を押してください。`] : null;
  }
  if (key === 'ji') {
    const p = pending(jiList(o, d)); if (!p.length) return null;
    const c = p[0].chars.find((x) => !x.set);
    return c ? [`ji-${c.key}`, `「${p[0].name}」の「${c.ch}」を選んでください。`] : ['ji-fix', `「${p[0].name}」さんからの直しが残っています。`];
  }
  if (key === 'place') {
    if (!d.place) return ['place', '届け方を1つ選んでください。'];
    if (d.place === 'kaisha' && !d.address.trim()) return ['address', '会社の住所を入れてください。'];
    if (d.place === 'jitaku' && !d.home.trim()) return ['home', '自宅の住所を入れてください。分からなければ、相手に入れてもらう方法もあります。'];
    if (d.place === 'kaisha' && !d.kotowari) return ['kotowari', 'お知らせの最後の一文を見て、印を付けてください。'];
    if (d.place === 'kaisha' && DAYS.find((x) => x.v === d.ship)?.off) return ['ship', '土日は会社で受け取れないことがあります。平日を選んでください。'];
  }
  return null;
}
export const isDone = (key, o, d) => !!(o.gift.done || {})[key] && !errorOf(key, o, d);
// 前から入っている注文（done を持たない）は、値があれば決まったものとみなす
export function seedDone(o) {
  const g = o.gift; if (g.done) return;
  g.done = {}; if (g.omote) g.done.omote = true; if (g.mode && (g.dept || g.names?.length)) g.done.name = true; if (g.paper) g.done.paper = true; if (g.card) g.done.card = true; if (o.to.place && o.to.place !== 'kaisha') g.done.place = true;
}

// 店の担当へ渡す状態と確認の行
export function settle(o, d) {
  if (o.status === 'hasso' || o.status === 'sumi') return;
  const ok = (k) => isDone(k, o, d), L = jiList(o, d), left = pending(L), out = [];
  const add = (kind, state, text) => out.push({ kind, state, text, by: 'gift' });
  const lack = ['omote', 'name', 'place'].filter((k) => !ok(k));
  if (lack.length) add('wait', 'ask', `${lack.map((k) => HEAD[k]).join('・')}がまだ。4月2日 9時に、決めていないことをお知らせする`);
  const by = (self) => [...new Set(L.filter((x) => x.self === self).flatMap((x) => x.chars.filter((c) => c.set).map((c) => `「${c.ch}」`)))].join('');
  // 注文した人が選んだ字でも、印刷の前に店の担当が一度見る
  const chosen = by(false);
  if (chosen) add('ji', 'ask', `${chosen}は注文した人が選んだ字。印刷の前に、もう一度見る`);
  if (by(true)) add('ji', 'ok', `${by(true)}は本人が確かめた`);
  for (const x of left) add('ji', 'ask', x.fix ? `「${x.name}」に、本人から直しの希望がある` : `「${x.name}」の${x.chars.filter((c) => !c.set).map((c) => `「${c.ch}」`).join('')}がまだ確かめられていない`);
  const miss = [...new Set([...L.flatMap((x) => x.missing), ...missingChars(d.omote)])];
  if (miss.length) add('ji', 'ask', `「${miss.join('」「')}」は筆の書体では正しい形に出ない。印刷の前に明朝の字で確かめる`);
  if (ok('place') && d.place === 'kaisha') add('kotowari', 'ok', '贈り物を断っていないことを、注文した人がお知らせで確かめた');
  if (ok('place') && d.place === 'link') add('link', 'ask', '受け取る人の住所がまだ。4月2日 9時に、もう一度お知らせする');
  const same = [...new Set(L.flatMap((x) => x.same))];
  if (same.length) add('ji', 'ask', `「${same.join('」「')}」は筆の書体で「${same.map((c) => SAME[c]).join('」「')}」と同じ形に出る。印刷の前に字の形を直す`);
  o.checks = [...(o.checks || []).filter((c) => c.by !== 'gift'), ...out];
  o.status = lack.length ? 'mitei' : left.length || miss.length || same.length || chosen ? 'kakunin' : 'insatsu';
}

// ---- 表示 ----
const W = '日月火水木金土';
export const day = (s) => { const [y, m, d] = s.slice(0, 10).split('-').map(Number); return `${m}月${d}日（${W[new Date(Date.UTC(y, m - 1, d)).getUTCDay()]}）`; };
export const dueText = (s) => `${day(s)}${+s.slice(11, 13)}時`;
export const noshiOf = (o, d, occ) => noshi({ omote: d.omote || ' ', ...compose(d), strands: occ.strands });
export const doneCount = (o, d) => KEYS.filter((k) => isDone(k, o, d)).length;
const br = (s) => `<span class="fude">${esc(s)}</span>`;
export const nameLine = (d) => { const c = compose(d); return c.mode === 'dept' ? c.dept : c.mode === 'company' ? [c.company, c.title, c.names[0]].filter(Boolean).join(' ') : c.others ? `${c.names[0]} 外一同` : c.names.join('、'); };
export function answer(k, o, d) {
  if (!isDone(k, o, d)) return k === 'ji' && pending(jiList(o, d)).length ? `<span class="mada">あと${pending(jiList(o, d)).length}人ぶん</span>` : '<span class="mada">まだ決めていません</span>';
  if (k === 'omote') return br(d.omote);
  if (k === 'name') return br(nameLine(d));
  if (k === 'ji') return '確かめました';
  if (k === 'paper') return `${PAPERS.find((p) => p[0] === d.paper)[1]}・${d.kake === 'uchi' ? '内のし' : '外のし'}・<span class="seg">手提げ袋${d.bag ? 'あり' : 'なし'}</span>`;
  if (k === 'card') return d.card ? esc([...d.card].slice(0, 16).join('') + ([...d.card].length > 16 ? '…' : '')) : '付けない';
  return `${{ kaisha: '会社へ', jitaku: '自宅へ', link: '相手に住所を入れてもらう' }[d.place]}、${day(d.ship)}`;
}
const radio = (name, v, on, inner, cls = '') => `<label class="era ${cls}"><input type="radio" name="${name}" value="${esc(v)}"${on ? ' checked' : ''} data-f="${name}-${esc(v)}"><span>${inner}</span></label>`;
const yuubin = (z, zv, k, kv) => `<div class="yuubin">${field(z, '郵便番号', zv, 8, ' inputmode="numeric" placeholder="000-0000"')}${field(k, '電話番号（配送の連絡用）', kv, 13, ' inputmode="tel" placeholder="000-0000-0000"')}</div>`;
const field = (f, label, v, max, extra = '') => `<label class="field"><span>${label}</span><input class="input" data-f="${f}" value="${esc(v)}" maxlength="${max}" autocomplete="off"${extra}></label>`;

const BODY = {
  omote(o, d, occ) {
    const own = !occ.omotegaki.includes(d.omote);
    return `<fieldset><legend class="vh">表書きを選ぶ</legend><div class="era-list">${occ.omotegaki.map((w) => radio('omote', w, d.omote === w, `<b class="fude">${w}</b><small>${OMOTE[w] || ''}</small>`, 'era-omote')).join('')}${radio('omote', '', own, '<b>自分で書く</b><small>8字まで。</small>', 'era-omote')}</div></fieldset>
    <div data-own${own ? '' : ' hidden'}>${field('omote-own', '表書き（8字まで）', own ? d.omote : '', 8, ' placeholder="例：感謝"')}</div>`;
  },
  name(o, d) {
    const modes = [['dept', '部署の一同'], ['names', '連名'], ['company', '会社の名前']];
    const many = clean(d.rows).length > 3, bessi = d.mode === 'dept';
    const rows = `<ol class="rows">${d.rows.map((r, i) => `<li><label class="vh" for="row-${i}">${i + 1}人目の名前</label><input class="input" id="row-${i}" data-f="row-${i}" data-row="${i}" value="${esc(r)}" maxlength="12" autocomplete="off" placeholder="例：山田 太郎"><button type="button" class="mv" data-up="${i}" data-f="up-${i}" aria-label="${esc(r || `${i + 1}人目`)}を1つ上へ"${i ? '' : ' disabled'}><i class="ya"></i></button><button type="button" class="mv" data-down="${i}" data-f="down-${i}" aria-label="${esc(r || `${i + 1}人目`)}を1つ下へ"${i < d.rows.length - 1 ? '' : ' disabled'}><i class="ya ya-d"></i></button><button type="button" class="mv mv-x" data-del="${i}" data-f="del-${i}" aria-label="${esc(r || `${i + 1}人目`)}を外す"${d.rows.length > 1 ? '' : ' disabled'}>外す</button></li>`).join('')}</ol>${d.rows.length < 20 ? '<button type="button" class="btn btn-text" data-add data-f="add">名前を足す</button>' : ''}`;
    let main;
    if (d.mode === 'company') main = `<div class="fields">${field('company', '会社の名前', d.company, 24)}${field('title', '役職', d.title, 12)}${field('person', '氏名', d.person, 12)}</div><p class="small muted">会社の名前は、氏名の右上に小さく入ります。</p>`;
    else if (bessi) main = `${field('dept', '部署の名前', d.dept, 14)}<p class="small muted">のしにはこの1行だけ。全員の名前は、別の紙に書いて箱に添えます。</p><details class="bessi"><summary>別紙に書く名前（${clean(d.rows).length}人）</summary>${rows}</details>`;
    else main = `${many ? `<div class="annai" role="status"><p><b>${clean(d.rows).length}人なので、のしは「${esc(clean(d.rows)[0])} 外一同」にしました。</b>4人から先を並べると字が小さくなり、読めなくなるためです。全員の名前は、別の紙に書いて箱に添えます。</p><button type="button" class="btn btn-line" data-to-dept data-f="to-dept">「${esc(d.dept)}」にする</button></div>` : ''}<p class="label">${many ? 'いちばん上の人が、のしに出ます' : '目上の人から順に。上から順に、のしの右から並びます'}</p>${rows}`;
    return `<fieldset><legend class="vh">名前の書き方</legend><div class="modes">${modes.map(([v, l]) => radio('mode', v, d.mode === v, l)).join('')}</div></fieldset>${main}`;
  },
  ji(o, d) {
    const L = jiList(o, d), need = L.filter((x) => x.chars.length || x.fix || x.missing.length || x.same.length), rest = L.filter((x) => !need.includes(x)), okN = L.filter((x) => x.self).length;
    const row = (x) => `<li><p class="ji-name"><b>${esc(x.name)}</b><small>${x.role}${x.self ? '・本人が確かめました' : ''}</small></p>
      ${x.fix ? `<div class="annai" data-f="ji-fix" tabindex="-1"><p><b>本人から「${esc(x.fix.fix)}」に直してほしいと届きました。</b></p><button type="button" class="btn btn-line" data-fix="${esc(x.nk)}" data-f="fix-${esc(x.nk)}">この字に直す</button></div>` : ''}
      ${x.self ? '' : x.chars.map((c) => `<fieldset><legend class="vh">${esc(x.name)}の「${c.ch}」の字を選ぶ</legend><div class="ji-row">${c.group.map((g) => `<label class="ji"><input type="radio" name="ji-${esc(c.key)}" value="${g}" data-ji="${esc(c.key)}"${c.set && c.ch === g ? ' checked' : ''} data-f="ji-${esc(c.key)}${g === c.ch ? '' : '-' + g}"><span>${g}${g === c.ch && !c.set ? '<small>いまの字</small>' : ''}</span></label>`).join('')}</div></fieldset>`).join('')}
      ${x.missing.length ? `<p class="small">「${x.missing[0]}」は筆の書体では正しい形に出ないので、明朝で出しています。印刷の前に、店の担当が確かめます。</p>` : ''}${x.same.length ? `<p class="small">「${x.same[0]}」は、筆の書体では「${SAME[x.same[0]]}」と同じ形に見えます。印刷の前に、店の担当が字の形を直します。</p>` : ''}</li>`;
    const me = d.mode !== 'company';
    return `${need.length ? '<p>名刺かあいさつ状と同じ字を押してください。のしの字も替わります。</p>' : '<p>取り違えやすい字はありませんでした。漢字の間違いだけ、もう一度見てください。</p>'}
    ${me ? `<p class="small muted">${okN ? `部署の${okN}人が「合っています」と返しました。` : '自分では分からない字は、本人に見てもらえます。'}<a href="#mite">部署の人に見てもらう</a></p>` : ''}
    ${need.length ? `<ul class="ji-list">${need.map(row).join('')}</ul>` : ''}
    ${rest.length && need.length ? `<p class="small muted">${rest.map((x) => esc(x.name)).join('、')}には、取り違えやすい字がありません。</p>` : ''}`;
  },
  paper(o, d, occ, geo) {
    const p = PAPERS.find((x) => x[0] === d.paper);
    return `<fieldset><legend>写真の箱を押して選びます。</legend><div class="kami"><div class="kami-in">${pic('papers', '左から白、紅、墨、藍、生成りの紙で包んだ箱', { w: [2400, 1200], sizes: '(max-width:900px) 120vw, 660px', ratio: '2560x1440' })}${PAPERS.map(([v, l], i) => { const b = geo.papers.boxes[i]; return `<label class="hako1" style="--x:${b.x};--y:${b.y};--w:${b.w};--h:${b.h}"><input type="radio" name="paper" value="${v}"${v === d.paper ? ' checked' : ''} data-f="paper-${v}"><span>${l}</span></label>`; }).join('')}</div></div></fieldset>
    <p data-kami-text aria-live="polite"><b>${p[1]}</b>　${p[3]}</p>
    <fieldset><legend class="label">のしの掛け方</legend><div class="era-list era-2">${radio('kake', 'soto', d.kake !== 'uchi', '<b>外のし</b><small>包み紙の上に掛けます。手渡し向きです。</small>')}${radio('kake', 'uchi', d.kake === 'uchi', '<b>内のし</b><small>包み紙の下に掛けます。配送向きで、控えめです。</small>')}</div><p class="small muted">送るときは内のし、手渡しのときは外のしにすることが多いです。</p></fieldset>
    <fieldset><legend class="label">手提げ袋</legend><div class="modes modes-2">${radio('bag', '1', d.bag, '付ける')}${radio('bag', '0', !d.bag, '付けない')}</div></fieldset>`;
  },
  card(o, d, occ) {
    return `<p>文例を押すと下に入ります。そのままでも、直しても使えます。</p><ul class="bunrei">${(CARDS[occ.id] || CARDS.shoshin).map((t, i) => `<li><button type="button" data-bun="${i}" data-f="bun-${i}">${esc(t)}</button></li>`).join('')}</ul>
    <label class="field"><span>カードの言葉（60字まで。空のままなら付けません）</span><textarea class="input" rows="3" maxlength="60" data-f="card">${esc(d.card)}</textarea></label>
    <p class="small muted nokori"><span data-nokori>あと${60 - [...d.card].length}字</span></p><p class="small" data-advice role="status">${esc(advice(d.card) || CARD_TIP)}</p>`;
  },
  place(o, d, occ) {
    const ways = [['kaisha', '会社に届ける', '会社の受付あてに届きます。'], ['jitaku', '自宅に届ける', '持ち帰る荷物が増えません。'], ['link', '相手に住所を入れてもらう', '住所を聞かずに贈れます。受け取りのリンクを送ります。']];
    return `<fieldset data-f="place" tabindex="-1"><legend class="vh">届け方</legend><div class="era-list">${ways.map(([v, l, s]) => radio('place', v, d.place === v, `<b>${l}</b><small>${s}</small>`)).join('')}</div></fieldset>
    ${d.place === 'kaisha' ? `${yuubin('zip', d.zip, 'tel', d.tel)}${field('address', '会社の住所', d.address, 60)}<label class="tashika"><input type="checkbox" data-f="kotowari"${d.kotowari ? ' checked' : ''}><span><b>贈り物を断っていないか、確かめました</b><small>人事や就任のお知らせの最後に「お祝いは辞退いたします」とあれば、届けません。</small></span></label>` : ''}
    ${d.place === 'jitaku' ? yuubin('homeZip', d.homeZip, 'homeTel', d.homeTel) + field('home', '自宅の住所', d.home, 60, ' placeholder="例：西宮市見本町4-5-6"') : ''}
    ${d.place === 'link' ? '<div class="annai"><p>相手には、品の名前とのしだけが見えます。金額は出ません。4月2日までに住所が入らなければ、もう一度お知らせします。</p><button type="button" class="btn btn-line" data-uketori data-f="uketori">相手に送る文を写す</button></div>' : ''}
    <fieldset data-f="ship" tabindex="-1"><legend class="label">届ける日</legend><div class="hi">${DAYS.map((x) => `<label><input type="radio" name="ship" value="${x.v}"${d.ship === x.v ? ' checked' : ''}${x.off && d.place === 'kaisha' ? ' disabled' : ''} data-f="ship-${x.v}"><span><b>${x.d}</b><small>${x.w}</small></span></label>`).join('')}</div></fieldset>
    <p class="small muted">2027年4月。${esc(occ.id === 'shoshin' ? '4月1日の発表なら、14日までが目安の2週間以内です。' : occ.timing)}${d.place === 'kaisha' ? '会社あては、土日を選べません。' : ''}</p>`;
  },
};
export const bodyHtml = (k, o, d, occ, geo) => `${BODY[k](o, d, occ, geo)}<p class="ayamari" data-err role="alert"></p><p class="kime"><button type="button" class="btn btn-main" data-kime="${k}" data-f="kime-${k}">${{ omote: 'この表書きにする', name: 'この名前にする', ji: 'この字にする', paper: 'この包み方にする', card: d.card ? 'この言葉にする' : 'カードは付けない', place: 'ここに届ける' }[k]}</button>${isDone(k, o, d) ? '' : `<button type="button" class="btn btn-text" data-ato="${k}">あとで決める</button>`}</p>`;

export const hizukeHtml = (o, more = '') => `<dl class="hizuke"><div><dt>のしの締め切り</dt><dd>${dueText(o.due)}</dd></div><div><dt>お届け</dt><dd data-ship>${day(o.ship)}</dd></div>${more}</dl>`;
export const headHtml = (o, occ, prod) => { const c = prod?.courses.find((x) => x.id === o.course); return `<h1><span class="seg">のしと届け先を、</span><span class="seg">決める。</span></h1>
  <p class="lead">${esc(prod?.name || '')}（${esc(c?.label || '')}・<span class="num">${yen(o.price)}</span>）は、ご注文済みです。<span class="seg">${esc(o.to.name)}さん</span>への${occ.iwai}に掛けるのしを、部署で相談しながら決められます。会員登録はいりません。</p>
  ${hizukeHtml(o)}`; };
export const listHtml = (o, d, occ, geo, open) => KEYS.map((k) => `<details class="kime1" data-key="${k}" id="k-${k}"${k === open ? ' open' : ''}><summary><h2>${HEAD[k]}</h2><span class="kotae" data-kotae>${answer(k, o, d)}</span></summary><div class="kime1-in" data-body>${bodyHtml(k, o, d, occ, geo)}</div></details>`).join('');
export const progressHtml = (o, d) => { const n = doneCount(o, d); return n === 6 ? '<b>6つとも決まりました</b>' : `6つのうち<b class="num">${n}つ</b>決まりました`; };
export const iroOf = (d) => (PAPERS.find((p) => p[0] === d.paper) || PAPERS[0])[2] || '#fff';
// 外のし：包み紙の色は、のし紙の上と下にだけ見える。内のし：包み紙を左右に開いた中に、のしが見える
export const photoHtml = (o, d, occ, geo, { lazy = false } = {}) => `<div class="dai on-photo" data-paper="${d.paper}" data-kake="${d.kake}" style="--iro:${iroOf(d)}"><div class="dai-in">${pic('gift-set', '紙で包んだ箱に、のしが掛かっている', { sizes: '(max-width:900px) 100vw, 58vw', lazy, ratio: '1820x1225' })}<div class="iro"></div><div class="kakegami"><div data-noshi-slot="gift">${noshiOf(o, d, occ)}</div></div><div class="hiraku"><i></i></div><div class="hiraku hiraku-r"><i></i></div></div><p class="uchi">内のし：包み紙を開けると、このしが出ます</p></div>`;
export const shareText = (o, d, occ, url) => `${o.to.name}さんの${occ.iwai}、のしの案です。\n表書きは「${d.omote}」、名前は「${nameLine(d)}」です。\n自分の名前の字が合っているかだけ、見てください。登録はいりません。\n${url}\n${dueText(o.due)}までにお願いします。`;
export const endHtml = (o, d) => {
  const n = doneCount(o, d), three = ['omote', 'name', 'place'].every((k) => isDone(k, o, d));
  if (n < 6 && !three) return '';
  const wait = o.status === 'kakunin';
  return `<h2 tabindex="-1" data-end-h>店の担当に<span class="seg">届きました。</span></h2><p>${n === 6 ? '6つとも決まりました。' : 'のしに要る3つが決まりました。残りは締め切りまでに決めれば間に合います。'}${wait ? '字を確かめてから、印刷へ進みます。' : 'このまま印刷へ進みます。'}${dueText(o.due)}までは直せます。</p><p>注文番号　<b class="num">${esc(o.id)}</b></p><a class="btn btn-main" href="${u('tenpo/')}">店の担当の画面で見る</a>`;
};
export const firstOpen = (o, d) => KEYS.find((k) => !isDone(k, o, d)) || '';

// 部署の人が見る画面
export function miruHtml(o, d, occ) {
  const L = jiList(o, d).filter((x) => x.kind === 'who'), rv = o.gift.review || {}, c = compose(d);
  return `<ul class="mina">${L.map((x) => {
    const r = rv[x.nk], ok = r?.ok === x.name, fix = r?.fix && r.fix !== x.name;
    return `<li data-nk="${esc(x.nk)}"><p class="mina-name">${esc(x.name)}</p><div class="mina-btn"><button type="button" class="btn ${ok ? 'btn-ok' : 'btn-line'}" aria-pressed="${ok}" data-ok="${esc(x.name)}" data-f="ok-${esc(x.nk)}">${ok ? '<i class="shirushi" aria-hidden="true"></i>確かめました' : 'この字で合っています'}</button><button type="button" class="btn btn-text" data-naoshi data-f="no-${esc(x.nk)}" aria-expanded="false">直してほしい</button></div>
    <p class="small mina-st" role="status">${ok ? 'ありがとうございます。違っていたら「直してほしい」から直せます。' : fix ? `「${esc(r.fix)}」に直すよう、${esc(o.buyer?.name || '注文した人')}さんに伝えました。` : ''}</p>
    <form class="naoshi" hidden>${x.chars.length ? `<p class="small">正しい字を押すか、下の欄で直してください。</p><div class="ji-row">${x.chars.flatMap((ch) => ch.group.filter((g) => g !== ch.ch).map((g) => `<button type="button" class="ji-btn" data-put="${ch.i}:${g}" aria-label="「${ch.ch}」を「${g}」にする">${g}</button>`)).join('')}</div>` : ''}<label class="field"><span>正しい書き方</span><input class="input" name="fix" value="${esc(fix ? r.fix : x.name)}" maxlength="12" autocomplete="off"></label><p class="ayamari" data-err role="alert"></p><button class="btn btn-main">この字に直してほしい</button></form></li>`;
  }).join('')}</ul>${c.members.length ? `<p class="small muted">のしに出るのは「${esc(nameLine(d))}」です。${c.members.length}人の名前は、別の紙に書いて箱に添えます。</p>` : ''}`;
}
// 見る人の画面で、写真の下に置く控え（広い画面だけ）
export const hikaeHtml = (o, d) => hizukeHtml(o, `<div><dt>表書き</dt><dd>${esc(d.omote)}</dd></div><div><dt>のしの名前</dt><dd>${esc(nameLine(d))}</dd></div>`);
export { norm, VARIANTS };
