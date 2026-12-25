// 名前の字の候補。組み立てと画面で同じ物を使う
import { variantsOf, missingChars, noshi, esc } from '../lib/noshi.mjs';
export function jiView(name) {
  const cs = [...String(name)].filter((c) => !/[\s\u3000]/.test(c));
  if (!cs.length) return '<p class="ji-msg">名前を入れると、似た字の候補が出ます。</p>';
  let i = -1;
  const rows = [...String(name)].map((c) => { i++; const g = variantsOf(c); return g ? `<div class="ji-row"><p>${esc(c)}の候補</p><div class="ji-opts" role="group" aria-label="「${esc(c)}」の字の候補">${g.map((x) => `<button type="button" data-ji="${i}:${esc(x)}" aria-pressed="${x === c}">${esc(x)}</button>`).join('')}</div></div>` : ''; }).join('');
  const miss = missingChars(name);
  return `${rows || '<p class="ji-msg">取り違えやすい字の一覧に、この名前の字はありません。あいさつ状の字と見比べてください。</p>'}${miss.length ? `<p class="ji-msg">「${esc(miss[0])}」は筆の書体に無いため、明朝の字で表しています。印刷の前に、店の担当が確かめます。</p>` : ''}`;
}
export const jiNoshi = (name) => noshi({ omote: '御祝', names: [String(name).trim()].filter(Boolean) });
