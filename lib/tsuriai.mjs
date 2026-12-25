import { seg, yen, esc } from './html.mjs';
// 釣り合いの計算。組み立てと画面の両方で同じ物を使う
// b = { uri 3か月の売上, orders 3か月の注文, recent 直近1か月の注文, kojin・houjin 1件の平均 }、rate 粗利の率（％）、cost 1か月の運用費（円）
export function tsuriai(b, rate, cost) {
  const avg = b.uri / b.orders, one = avg * rate / 100;
  const arari = Math.round(b.uri * rate / 100), unyo = Math.round(cost * 3), sa = arari - unyo;
  const need = Math.max(0, Math.ceil(cost / one - 1e-9)), tarinai = Math.max(0, need - b.recent);
  return { avg: Math.round(avg), arari, unyo, sa, need, tarinai, recent: b.recent, one: Math.round(one), state: need > b.recent * 1.5 ? 'tooi' : tarinai ? 'mada' : sa < 0 ? 'ima' : 'go', times: Math.round(b.houjin / b.kojin * 10) / 10, houjinOne: Math.round(b.houjin * rate / 100) };
}
const k = (n) => n.toLocaleString('ja-JP');
// 釣り合う件数がいまの1.5倍を超えるときは、「続けます」と言わない
export const head1 = (r) => (r.state === 'tooi' ? '直します。' : '続けます。');
export const head2 = (r) => seg({ tooi: 'いまの|注文では、|運用費に|大きく|届きません。', mada: '2店目に広げるのは、|運用費と|釣り合ってから。', ima: '直近1か月は、|運用費と|釣り合いました。', go: '運用費と|釣り合いました。|2店目へ|進めます。' }[r.state]);
export const kotae = (r) => `<dl class="ts-shiki"><div><dt>3か月の粗利</dt><dd>${yen(r.arari)}</dd></div><div><dt>3か月の運用費</dt><dd>${yen(r.unyo)}</dd></div><div class="ts-sa"><dt>差し引き</dt><dd class="${r.sa < 0 ? 'minus' : ''}">${r.sa < 0 ? '−' : r.sa > 0 ? '＋' : ''}${yen(Math.abs(r.sa))}</dd></div></dl>
<div class="ts-ken${r.need > 9999 ? ' ts-dai' : ''}"><p><span>釣り合うのは</span><b>月${k(r.need)}<small>件</small></b></p><p><span>直近1か月は</span><b>${k(r.recent)}<small>件</small></b></p><p class="ts-ato"><span>${r.tarinai ? 'あと' : '上回った分'}</span><b>${k(r.tarinai || r.recent - r.need)}<small>件</small></b></p></div>
<p class="ts-dakara">${esc({
  tooi: `注文は続ける線を超えましたが、釣り合う件数が、いまの1.5倍より多くなっています。広げる前に、運用費と粗利の率から見直します。`,
  mada: `まだ、運用費に月${k(r.tarinai)}件ぶん届いていません。だから2店目より先に、法人の注文を増やします。`,
  ima: '直近1か月は釣り合いましたが、開店からの合計では、まだ運用費に届いていません。来月も同じ件数が続くかを見て、2店目を決めます。',
  go: '直近1か月でも、開店からの合計でも、運用費に届いています。2店目をどれにするかを決める番です。',
}[r.state])}</p><p class="ts-naze">法人の注文1件の粗利は${yen(r.houjinOne)}。個人の約${r.times}件分です。</p>`;
