// 続ける線・閉じる線。up: 大きいほど良い
export const MEASURES = [
  { id: 'chumon', name: '注文', unit: '件', v: 63, go: 42, stop: 15, max: 100, step: 1, up: true },
  { id: 'homon', name: '訪問', unit: '', v: 4820, go: 3000, stop: 1000, max: 8000, step: 10, up: true },
  { id: 'heikin', name: '平均の注文額', unit: '円', v: 20400, go: 15000, stop: 8000, max: 30000, step: 100, up: true },
  { id: 'naoshi', name: 'のしの直し', unit: '%', v: 1.6, go: 3, stop: 8, max: 12, step: 0.1, up: false },
];
export const WORD = { go: '続ける', fix: '直して、もう3か月', stop: '閉じる' };
export const LINE = { go: '線に届いている', fix: '線のあいだ', stop: '閉じる線の外' };
export const state = (m) => (m.up ? (m.v >= m.go ? 'go' : m.v < m.stop ? 'stop' : 'fix') : m.v <= m.go ? 'go' : m.v > m.stop ? 'stop' : 'fix');
const f = (m, n) => `${Number(n).toLocaleString('ja-JP')}${m.unit}`;
export function judge(ms) {
  const o = ms[0], s = state(o), bad = ms.slice(1).filter((m) => state(m) !== 'go').map((m) => m.name);
  const why = s === 'go' ? `注文${f(o, o.v)}は、続ける線の${f(o, o.go)}以上です。` : s === 'stop' ? `注文${f(o, o.v)}は、閉じる線の${f(o, o.stop)}を下回っています。` : `注文${f(o, o.v)}は、2本の線のあいだです。`;
  return { s, html: `<b data-s="${s}">${WORD[s]}</b><span>${why}${bad.length ? `先に直すのは、${bad.join('と')}です。` : s === 'go' ? 'ほかの3つも、続ける線に届いています。' : 'ほかの3つは、続ける線に届いています。'}</span>` };
}
export const barHtml = (m) => {
  const p = (n) => Math.max(0, Math.min(100, (n / m.max) * 100)).toFixed(1), a = Math.min(m.go, m.stop), b = Math.max(m.go, m.stop);
  return `<div class="m-bar" aria-hidden="true" data-up="${m.up}" style="--a:${p(a)}%;--b:${p(b)}%;--v:${p(m.v)}%"><i></i></div>`;
};
const inp = (m, k, label, tail) => `<label class="field"><span>${label}</span><span class="m-in2"><input class="input num" type="number" inputmode="decimal" name="${m.id}-${k}" min="0" step="any" value="${m[k]}"><i>${m.unit}${tail}</i></span></label>`;
export const rowHtml = (m) => `<div class="m-row" data-m="${m.id}"><h3>${m.name}</h3><p class="m-v num"><b>${Number(m.v).toLocaleString('ja-JP')}</b>${m.unit}</p><div data-bar>${barHtml(m)}</div><p class="m-j" data-j data-s="${state(m)}">${LINE[state(m)]}</p>
<div class="m-ins">${m.id === 'chumon' ? inp(m, 'v', '3か月の注文', '') : ''}${inp(m, 'go', '続ける線', m.up ? '以上' : '以下')}${inp(m, 'stop', '閉じる線', m.up ? '未満' : '超')}</div><p class="m-err" role="alert" data-err></p></div>`;
