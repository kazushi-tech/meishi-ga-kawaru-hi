import { u, yen, esc, pic } from './html.mjs';
import { yenWord } from './pick.mjs';
// 候補の3品の見せ方。組み立てと画面で同じ物を使う
export function picksHtml({ q, picks, occ, word }) {
  const total = q.total;
  const who = q.people && q.per && q.mode !== 'total' ? `${q.people}人 × ${yen(q.per)}` : '総額';
  if (!picks.length) {
    return `<div class="picks-sum"><p class="picks-total"><small>${who}</small><b class="num">${yen(total)}</b></p><div><p>${esc(word)}</p><p>${esc(occ.timing)}</p></div></div>
    <p class="picks-none">この条件に合う品がありません。金額を少し上げるか、「相手のこと」を減らしてください。</p>`;
  }
  return `<div class="picks-sum"><p class="picks-total"><small>${who}</small><b class="num">${yen(total)}</b></p><div><p>${esc(word)}</p><p>${esc(occ.timing)}</p></div></div>
  <ol class="picks-list">${picks.map((x, i) => {
    const each = q.people && q.mode !== 'total' ? Math.ceil(x.course.price / q.people / 10) * 10 : 0;
    return `<li class="picks-item">
      <a class="picks-photo" href="${u(`item/${x.p.slug}/#${x.course.id}`)}" tabindex="-1" aria-hidden="true">${pic(x.p.img, '', { sizes: '(max-width:760px) 100vw, 33vw', ratio: '1600x1200', lazy: i > 0 })}</a>
      <div class="picks-body"><h3><a href="${u(`item/${x.p.slug}/#${x.course.id}`)}">${esc(x.p.name)}</a></h3>
      <p class="picks-price num"><b>${yen(x.course.price)}</b><span>${esc(x.course.label)}${each ? `・1人およそ${yen(each)}` : ''}</span></p>
      ${x.under ? `<p class="picks-under">目安の${yenWord(x.under)}より控えめです</p>` : ''}<p class="picks-why">${esc(x.reason)}</p></div>
      <button type="button" class="btn ${i === 0 ? 'btn-main' : 'btn-line'}" data-take="${x.p.slug}:${x.course.id}">この品にする</button>
    </li>`;
  }).join('')}</ol>
  <div class="picks-share"><p><b>まだ決められないときは、部署に回せます。</b>${picks.length}つの候補と、1人いくらになるか、のしの案を、チャットに貼れる文にまとめます。</p><button type="button" class="btn btn-line" data-share>部署に回す文を写す</button></div>`;
}
export function shareText({ q, picks, occ, noshiText }) {
  const line = (x, i) => `${i + 1}. ${x.p.name}（${x.course.label}）${yen(x.course.price)}${q.people && q.mode !== 'total' ? `／1人およそ${yen(Math.ceil(x.course.price / q.people / 10) * 10)}` : ''}\n   ${x.reason}`;
  return `【${occ.iwai}の相談】\n${q.people && q.mode !== 'total' ? `${q.people}人・1人${yen(q.per)}で、総額${yen(q.total)}までの候補です。` : `総額${yen(q.total)}までの候補です。`}\n\n${picks.map(line).join('\n')}\n\nのしの案：${noshiText}\n渡す時期：${occ.timing}\n\nどれがよいか、番号で返事をください。のしの名前は、買ったあとに決められます。`;
}
