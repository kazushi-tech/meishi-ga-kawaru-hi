// 店の担当「用途の札」の数え方と見せ方。組み立てと画面で同じ物を使う
import { esc, yen, pic, u } from './html.mjs';
import { noshi } from './noshi.mjs';
import { FIT, RELATIONS, TRAITS, pick } from './pick.mjs';

export const OCCS = ['shoshin', 'shunin', 'eiten', 'taishoku'];
const all = (ps) => ps.reduce((a, p) => a + p.courses.length, 0);
export const has = (tags, slug, occ) => tags.includes(`${slug}:${occ}`);
export const plan = (ps, occ) => ps.filter((p) => (FIT[p.slug]?.[occ] || 0) >= 2);
// 品の名前だけで探したときの件数（コースの名前も含める）
export const byName = (ps, word) => ps.reduce((a, p) => a + p.courses.filter((c) => `${p.name} ${c.label}`.includes(word)).length, 0);
export const byTag = (ps, tags, occ) => all(ps.filter((p) => has(tags, p.slug, occ)));
export const shown = (ps, tags, occ) => ps.filter((p) => has(tags, p.slug, occ));
const LOOK = { shoshin: ['joshi', 24000], shunin: ['shacho', 35000], eiten: ['joshi', 24000], taishoku: ['joshi', 35000] };
const look3 = (ps, tags, o) => pick(shown(ps, tags, o.id), { occasion: o.id, relation: LOOK[o.id][0], total: LOOK[o.id][1] });
export const PAGES = {
  shoshin: [['bucho-1man', '部長へ・1万円台', 'joshi', 19999], ['renmei-2man', '部署の連名で・2万円台', 'joshi', 29999], ['buka-5sen', '同僚や後輩へ・5千円台', 'doryo', 5999], ['torihikisaki-2man', '取引先へ・2万円台', 'yakuin', 29999]],
  shunin: [['shacho-3man', '取引先の社長へ・3万円台', 'shacho', 39999], ['shacho-5man', '取引先の社長へ・5万円台', 'shacho', 59999], ['yakuin-1man', '取引先の役員へ・1万円台', 'yakuin', 19999], ['yakuin-2man', '取引先の役員へ・2万円台', 'yakuin', 29999]],
  eiten: [['joshi-renmei', '上司へ・部署の連名で', 'joshi', 24000], ['torihikisaki', '取引先へ', 'yakuin', 20000]],
  taishoku: [['joshi-renmei-3man', '上司へ・連名で3万円台', 'joshi', 39999], ['chichi', '父へ', 'kazoku', 30000]],
};
const KAKI = [['noshi', 'のしと表書き'], ['renmei', '連名の順番'], ['ji', '役職と字の確かめ方'], ['okuranai', '贈らないほうがよい場合']];

// 用途のページと、相手・予算のページ。札の付いた品が1つでもあれば公開中
export function pagesOf(ps, tags, o) {
  const got = shown(ps, tags, o.id), n = got.length;
  return [{ path: `${o.id}/`, label: o.iwai, n }, ...PAGES[o.id].map(([s, label, relation, total]) => ({ path: `${o.id}/${s}/`, label, n: pick(got, { occasion: o.id, relation, total }, 99).length }))];
}
export const omoteOf = (ps, tags, o) => (shown(ps, tags, o.id).length ? o.omotegaki[0] : '御祝');
export const leadText = (tags) => (tags.length ? `いま、${tags.length}枚の札が付いています。` : '札を付ける前の状態です。');

// 札を付けると同時に変わる4つ。before は、押す前に公開中だったページの道
export function kazuHtml(ps, tags, o, before = null) {
  const n = byTag(ps, tags, o.id), max = all(plan(ps, o.id)), top = n ? look3(ps, tags, o) : [], pages = pagesOf(ps, tags, o), open = pages.filter((p) => p.n).length;
  return `<div class="f-side f-now${n ? ' is-on' : ''}"><h2>探して出る品</h2><b class="f-big num" data-n="${n}"><span data-num>${n}</span><small>件</small></b><p class="f-sub">${n >= max && n ? '付ける案の札が、全部付きました。' : `案の札を全部付けると${max}件。`}品の名前だけで探すと${byName(ps, o.iwai)}件です。</p></div>
  <div class="f-side"><h2>お客さまの候補</h2>${top.length ? `<ol class="f-mini">${top.map((x) => `<li>${pic(x.p.img, '', { sizes: '80px', w: [800], ratio: '1600x1200', lazy: false })}<span>${esc(x.p.name)}</span></li>`).join('')}</ol>` : `<p class="f-none">「${o.iwai}」に合う品は、見つかりませんでした。</p>`}</div>
  <div class="f-side"><h2>読ませるページ<span class="num">${open}／${pages.length}</span></h2><ul class="f-po">${pages.map((p) => `<li class="${p.n ? 'is-open' : ''}${before && p.n && !before.includes(p.path) ? ' is-new' : ''}"><span>${p.label}</span><b>${p.n ? (before && !before.includes(p.path) ? 'いま公開' : '公開中') : '札待ち'}</b></li>`).join('')}</ul></div>
  <div class="f-side"><h2>のしの初期値</h2><div class="f-noshi paper">${noshi({ omote: omoteOf(ps, tags, o), strands: 5, label: `のしの初期値。表書きは「${omoteOf(ps, tags, o)}」` })}</div><p class="f-sub">${n ? `表書きは「${o.omotegaki[0]}」に決まります。` : '何の祝いか分からないので「御祝」のままです。'}</p></div>`;
}
export function bulkHtml(ps, tags, o) {
  const rest = plan(ps, o.id).filter((p) => !has(tags, p.slug, o.id)), on = shown(ps, tags, o.id).length;
  return `${rest.length ? `<button type="button" class="btn btn-main" data-one="${rest[0].slug}:${o.id}">「${rest[0].name}」に${o.name}の札を付ける</button><button type="button" class="btn btn-line" data-all="${o.id}">${rest.length > 1 ? `${rest.length}品にまとめて付ける` : '残りを付ける'}</button>` : ''}${on ? `<button type="button" class="btn btn-line" data-none="${o.id}">全部はずす</button>` : ''}`;
}

export function rowsHtml(ps, tags, occs, cur) {
  const o = occs.find((x) => x.id === cur);
  return ps.map((p) => {
    const f = FIT[p.slug] || {}, on = has(tags, p.slug, cur), fit = f[cur] >= 2;
    const chips = OCCS.map((k) => { const x = occs.find((q) => q.id === k), t = has(tags, p.slug, k), here = k === cur ? ' is-cur' : '';
      if (t) return `<button type="button" class="f-tag is-on${here}" data-tag="${p.slug}:${k}" aria-pressed="true" aria-label="${p.name}の「${x.name}」の札をはずす">${x.name}<i>はずす</i></button>`;
      return f[k] >= 1 ? `<button type="button" class="f-tag${f[k] >= 2 ? '' : ' is-weak'}${here}" data-tag="${p.slug}:${k}" aria-pressed="false" aria-label="${p.name}に「${x.name}」の札を付ける">${x.name}<i>付ける</i></button>` : `<span class="f-tag is-no">${x.name}<i>付けない</i></span>`; }).join('');
    const who = Object.entries(RELATIONS).filter(([k]) => f[k] >= 2).map(([, v]) => v.label);
    return `<li class="f-row"><div class="f-photo">${pic(p.img, '', { sizes: '160px', w: [800], ratio: '1600x1200' })}</div>
    <div class="f-main"><h3>${esc(p.name)}</h3><div class="f-tags" role="group" aria-label="${esc(p.name)}の用途の札">${chips}</div>
    <p class="f-why"><b>${on ? `「${o.name}」を付けた理由` : fit ? `「${o.name}」を付ける理由` : f[cur] ? `「${o.name}」は案の外。付けるなら` : `「${o.name}」を付けない理由`}</b>${esc(p.reasons[cur])}</p></div>
    <dl class="f-more"><div><dt>相手</dt><dd>${who.join('、')}</dd></div><div><dt>予算</dt><dd class="num">${yen(p.courses[0].price)}〜${yen(p.courses.at(-1).price)}</dd></div><div><dt>好み</dt><dd>${p.traits.filter((t) => TRAITS[t]).map((t) => TRAITS[t]).join('、')}</dd></div></dl>
    <details class="f-course"><summary>${p.courses.length}コースを見る</summary><ul>${p.courses.map((c) => `<li>${esc(c.label)}<span class="num">${yen(c.price)}</span></li>`).join('')}</ul></details></li>`;
  }).join('');
}
export function lookHtml(ps, tags, o) {
  const [relation, total] = LOOK[o.id], xs = look3(ps, tags, o), n = byTag(ps, tags, o.id);
  return `<p class="f-q"><span>${o.iwai}</span><b class="num">${n}件</b></p>
  ${xs.length ? `<p class="f-cond">${RELATIONS[relation].label}へ、${yen(total)}まで。先に出る${xs.length}品</p><ol>${xs.map((x) => `<li><a href="${u(`item/${x.p.slug}/#${x.course.id}`)}">${pic(x.p.img, '', { sizes: '(max-width:1180px) 33vw, 300px', w: [800], ratio: '1600x1200' })}<span><b>${esc(x.p.name)}</b><span class="num">${yen(x.course.price)}</span></span></a></li>`).join('')}</ol>`
    : `<p class="f-zero">「${o.iwai}」に合う品は、見つかりませんでした。</p><p class="f-cond">品はあっても、札が無いとこう出ます。</p>`}
  <dl class="f-also"><div><dt>読ませるページ</dt><dd class="num">${pagesOf(ps, tags, o).filter((p) => p.n).length}／${pagesOf(ps, tags, o).length}が公開中</dd></div><div><dt>のしの初期値</dt><dd>${omoteOf(ps, tags, o)}</dd></div></dl>`;
}
export function pagesHtml(ps, tags, occs) {
  let open = 0, sum = 0;
  const li = (path, label, ok, n) => { sum++; if (ok) open++; return `<li${ok ? ' class="is-open"' : ''}><a href="${u(path)}">${label}</a><span>${ok ? `公開中・${n}品` : '札を待っています'}</span></li>`; };
  const cols = OCCS.map((k) => {
    const o = occs.find((x) => x.id === k);
    return `<section class="f-pg">${pic(o.img, '', { sizes: '(max-width:700px) 100vw, 280px', w: [800], ratio: '1600x1067' })}<ul>${pagesOf(ps, tags, o).map((p, i) => li(p.path, i ? p.label : `<b>${p.label}</b>`, p.n > 0, p.n)).join('')}</ul></section>`;
  }).join('');
  return `<p class="f-open"><b class="num">${open}</b><span>／${sum}ページが公開中</span></p><div class="f-pgs">${cols}</div>
  <div class="f-kaki"><h3>書き方の${KAKI.length}ページ<small>札が無くても読めます</small></h3><ul>${KAKI.map(([s, l]) => `<li><a href="${u(`kakikata/${s}/`)}">${l}</a></li>`).join('')}</ul></div>`;
}
