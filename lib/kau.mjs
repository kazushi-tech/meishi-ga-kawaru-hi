// 商品ページ・かご・注文の終わりで使う計算と、画面の組み立て。組み立てと画面側で同じ物を使う
import { u, yen, esc, pic, seg } from './html.mjs';
import { pick, FIT } from './pick.mjs';
import { noshiPhoto } from './photo.mjs';
import { day } from './tenpo-view.mjs';

// 文の終わりの6字ほどをまとめ、最後の行に「ます。」だけが残らないようにする
const sg = typeof Intl !== 'undefined' && Intl.Segmenter ? new Intl.Segmenter('ja', { granularity: 'word' }) : null;
export const owari = (s) => {
  if (!sg || s.length < 14) return esc(s);
  const w = [...sg.segment(s)].map((x) => x.segment); let t = '';
  while (w.length && (t.length < 6 || /^[、。」）]/.test(t))) t = w.pop() + t;
  return `${esc(w.join(''))}<span class="seg">${esc(t)}</span>`;
};
export const each = (price, people) => (people > 1 ? Math.ceil(price / people / 10) * 10 : 0);
// 在庫はコースごとに持つ。画面の文字と構造化データの両方が、必ずこの1か所を見る
export const inStock = (c) => c.stock !== 0;
export const stockWord = (c) => (inStock(c) ? '在庫あり' : '在庫切れ');
export const stockLd = (c) => `https://schema.org/${inStock(c) ? 'InStock' : 'OutOfStock'}`;
export const fitOf = (slug, occasion) => FIT[slug]?.[occasion] ?? 0;
export const FIT_WORD = ['向きません', '相手によります', '合います', 'よく合います'];
export const eachWord = (price, people) => (people > 1 ? `${people}人なら、1人およそ${yen(each(price, people))}` : '1人で贈る額');
// 人数の欄を読む。全角の数字も受ける。読めなければ 0
export const readPeople = (v) => { const s = String(v).normalize('NFKC').replace(/[人名\s]/g, ''); return /^\d{1,2}$/.test(s) && +s > 0 ? +s : 0; };
export const PEOPLE_ERR = '人数は、1から99の数字で入れてください。';

// 予算が近いほかの品を2つ。選ぶ仕組みで足りないときは、用途に合う品を値段の近い順に足す
export function others(products, p, course, q) {
  const got = pick(products, { ...q, total: Math.round(course.price * 1.12), traits: [], hidden: [p.slug] }, 8).filter((x) => x.course.price >= course.price * 0.6).slice(0, 2);
  const rest = products.filter((x) => x.slug !== p.slug && fitOf(x.slug, q.occasion) > 0 && !got.some((g) => g.p.slug === x.slug))
    .map((x) => ({ p: x, course: x.courses.reduce((a, b) => (Math.abs(b.price - course.price) < Math.abs(a.price - course.price) ? b : a)), reason: x.reasons[q.occasion] }))
    .sort((a, b) => Math.abs(a.course.price - course.price) - Math.abs(b.course.price - course.price));
  return [...got, ...rest].slice(0, 2);
}
export const othersHtml = (list) => list.map((x) => `<li><a href="${u(`item/${x.p.slug}/#${x.course.id}`)}">${pic(x.p.img, '', { sizes: '(max-width:700px) 100vw, 50vw', ratio: '1600x1208' })}<h3>${esc(x.p.name)}</h3><p class="num ta-price"><b>${yen(x.course.price)}</b><span>${esc(x.course.label)}</span></p><p>${owari(x.reason)}</p></a></li>`).join('');

export function shareItem({ p, course, occ, people }) {
  const fit = fitOf(p.slug, occ.id);
  return `【${occ.iwai}の相談】\n${p.name}（${course.label}）${yen(course.price)}${people > 1 ? `\n${people}人で、1人およそ${yen(each(course.price, people))}` : ''}\n\n${fit ? 'この品にしたい理由' : '気になる点'}：${p.reasons[occ.id]}\n選べる物：${p.contents.join('、')}\n先に知っておくこと：${p.care.join('')}\n渡す時期：${occ.timing}\n\n${fit ? 'この品でよいか' : 'この品でよいか、ほかの品にするか'}、返事をください。のしの名前は、買ったあとに決められます。`;
}

const option = (v, l, on) => `<option value="${esc(v)}"${on ? ' selected' : ''}>${esc(l)}</option>`;
export function cartHtml({ p, course, occ, people }) {
  return `<div class="ka">
  <div class="ka-photo">${pic(p.img, `${p.name}の中身の例`, { sizes: '(max-width:900px) 100vw, 46vw', ratio: '1600x1208', lazy: false })}</div>
  <form class="ka-body" data-order novalidate>
    <h1>${seg('この品を、|注文します。')}</h1>
    <section class="ka-item" aria-labelledby="ka-name">
      <p class="ka-occ">${occ.iwai}に贈る</p>
      <h2 id="ka-name"><a href="${u(`item/${p.slug}/#${course.id}`)}" data-item-link>${esc(p.name)}</a></h2>
      <div class="ka-row">
        <label class="field"><span>コース</span><select class="input" name="course">${p.courses.map((c) => option(c.id, `${c.label}　${yen(c.price)}`, c.id === course.id)).join('')}</select></label>
        <label class="field ka-ppl"><span>贈る人数</span><input class="input num" name="people" inputmode="numeric" autocomplete="off" value="${people}" aria-describedby="ppl-err"></label>
      </div>
      <p class="err" id="ppl-err" role="alert" hidden>${PEOPLE_ERR}</p>
      <button type="button" class="btn btn-text small" data-remove>この品をやめる</button>
    </section>
    <dl class="ka-sum num">
      <div><dt>品の代金</dt><dd data-price>${yen(course.price)}</dd></div>
      <div><dt>送料・のし・包み紙・カード</dt><dd>0円</dd></div>
      <div class="ka-total"><dt>合計（税込）</dt><dd><b data-total>${yen(course.price)}</b><small data-each>${eachWord(course.price, people)}</small></dd></div>
    </dl>
    <fieldset class="ka-noshi"><legend class="h3">のしと名前</legend>
      <label class="era"><input type="radio" name="noshi" value="ato" checked><span><b>あとで決める</b>部署で相談してからで間に合います。<span class="seg">4月5日（月）17時まで。</span></span></label>
      <label class="era"><input type="radio" name="noshi" value="ima"><span><b>いま決める</b>注文のあと、のしの画面へ進みます。</span></label>
    </fieldset>
    <section class="ka-who" aria-labelledby="who-h"><h2 class="h3" id="who-h">お客さま</h2>
      <p>佐伯 直人さん（営業部）<br>naoto.saeki@example.jp</p>
      <p class="small muted">会員登録はいりません。<span class="seg">4月9日（金）に届きます。</span></p>
      <fieldset><legend class="label">お支払い</legend><div class="chips"><label class="chip"><input type="radio" name="pay" value="seikyu" checked><span>請求書</span></label><label class="chip"><input type="radio" name="pay" value="card"><span>カード</span></label></div></fieldset>
    </section>
    <button type="submit" class="btn btn-main ka-go">注文する</button>
  </form></div>`;
}
export const emptyHtml = (occasions) => `<div class="wrap kara"><h1>${seg('かごは、|空です。')}</h1><p class="lead">お祝いの種類から選べます。</p>
  <ul>${occasions.map((x) => `<li><a href="${u(x.path + '/')}">${pic(x.img, '', { sizes: '(max-width:700px) 50vw, 25vw', ratio: '1600x1067', lazy: false })}<b>${x.iwai}</b><span>${x.change}</span></a></li>`).join('')}</ul></div>`;

export const SAMPLE = { id: 'M-0401-041', slug: 'wagyu', course: 'c', price: 22000, occasion: 'shoshin', relation: 'joshi', buyer: { people: 8 }, status: 'mitei', ship: '2027-04-09', gift: {} };
const shipDay = (o) => day(o.ship || SAMPLE.ship);
export function shareOrder({ o, p, course, occ }) {
  const n = o.buyer?.people || 1;
  return `【${occ.iwai}の品を注文しました】\n${p.name}（${course.label}）${yen(o.price)}${n > 1 ? `／${n}人で、1人およそ${yen(each(o.price, n))}` : ''}\n届く日：${shipDay(o)}\n\nのしの名前の並びを決めます。表書きは「${o.gift?.omote || occ.omotegaki[0]}」の予定です。\n名前の字（高と髙など）に気をつける人は、4月5日（月）の昼までに教えてください。`;
}
export function thanksHtml({ o, p, course, occ, geo, kept = false }) {
  const n = o.buyer?.people || 1, g = o.gift || {}, open = !o.status || o.status === 'mitei';
  const nos = open ? { omote: occ.omotegaki[0], strands: occ.strands, label: `のしの見本。表書きは「${occ.omotegaki[0]}」、名前はまだ空いている` } : { omote: g.omote || occ.omotegaki[0], names: g.names, dept: g.dept, company: g.company, title: g.title, others: g.others, strands: occ.strands };
  return `<section class="ow">
    <div class="ow-photo">${noshiPhoto('gift-set', geo, nos, { alt: '白い紙で包んだ箱', sizes: '(max-width:900px) 100vw, 56vw', lazy: false })}</div>
    <div class="ow-next">
      <h1>ご注文を受け付けました。</h1>
      <h2>${open ? seg('次は、のしと|名前を決めます。') : seg('のしと名前は、|決まっています。')}</h2>
      ${open ? `<p class="ow-due"><b>4月5日（月）17時</b>まで。</p><p>${owari('それまでは何度でも直せます。部署の返事を待ってからでも間に合います。')}</p>` : '<p>4月5日（月）17時までなら、まだ直せます。</p>'}
      <a class="btn btn-main" href="${u('gift/')}">${open ? 'のしと名前を決める' : 'のしを見直す'}</a>
    </div>
  </section>
  <section class="band ow-after"><div class="wrap ow-in">
    <div><h2 class="h3">ご注文の内容</h2>
      <dl class="ow-dl"><div><dt>注文番号</dt><dd class="num">${esc(o.id)}</dd></div><div><dt>品</dt><dd>${esc(p.name)}<br>${esc(course.label)}</dd></div><div><dt>合計</dt><dd class="num"><b>${yen(o.price)}</b>${n > 1 ? `<br>${n}人で、1人およそ${yen(each(o.price, n))}` : ''}</dd></div><div><dt>お届け</dt><dd data-ship>${shipDay(o)}</dd></div></dl></div>
    <ul class="ow-list">
      <li><div><h3>部署のみんなに知らせる</h3><p>品と1人分の額を、チャットに貼れます。</p></div><button type="button" class="btn btn-line" data-share>部署に回す文を写す</button></li>
      <li><div><h3>来年の同じ日に知らせる</h3><p>だれに何を贈ったかを、手帳に残します。</p></div><span data-techo>${techoHtml(kept)}</span></li>
      <li><div><h3>店の担当に届いています</h3><p>受注のいちばん上に並びました。</p></div><a class="link" href="${u('tenpo/')}">店の担当の画面を見る</a></li>
    </ul>
  </div></section>`;
}
export const techoHtml = (kept) => (kept ? `<a class="link" href="${u('techo/')}">残しました。手帳を見る</a>` : '<button type="button" class="btn btn-line" data-keep>手帳に残す</button>');
