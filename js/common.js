import { load, reset } from './state.js';
// 小窓、見本の初期化、かごの数
const $ = (s, r = document) => r.querySelector(s);
let downOut = false;
document.addEventListener('pointerdown', (e) => { downOut = false; if (e.target instanceof HTMLDialogElement) { const r = e.target.getBoundingClientRect(); downOut = e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom; } });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { const m = $('.menu[open]'); if (m) { m.open = false; m.querySelector('summary').focus(); } } });
document.addEventListener('click', (e) => {
  const o = e.target.closest('[data-open]');
  if (o) { const d = document.getElementById(o.dataset.open); d?.showModal(); return; }
  const c = e.target.closest('[data-close]');
  if (c) { c.closest('dialog')?.close(); return; }
  if (e.target.closest('[data-reset]')) { reset(); location.reload(); return; }
  if (e.target instanceof HTMLDialogElement) { const r = e.target.getBoundingClientRect(); const inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom; if (!inside && downOut) e.target.close(); } // 外側で押して外側で離したときだけ閉じる
  const m = $('.menu[open]'); if (m && !m.contains(e.target)) m.open = false;
});
export function toast(text) {
  $('.toast')?.remove();
  const t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); t.textContent = text;
  document.body.append(t); setTimeout(() => t.remove(), 3200);
}
export async function copy(text, done = '写しました。そのまま貼り付けられます。') {
  try { await navigator.clipboard.writeText(text); toast(done); }
  catch { const a = document.createElement('textarea'); a.value = text; document.body.append(a); a.select(); document.execCommand?.('copy'); a.remove(); toast(done); }
}
const count = () => { const b = $('[data-cart-count]'); if (b) b.textContent = load().cart ? '1' : '0'; };
count(); addEventListener('meishi:change', count);
// 「戻る」で画面がそのまま復元されたときは、読み直して新しい記憶に合わせる
addEventListener('pageshow', (e) => { if (e.persisted) location.reload(); });
// 文節の折り返し：CSS で効かないブラウザ（Safari）だけ、プログラムで包む
if (!CSS.supports('word-break', 'auto-phrase')) import('./bunsetsu.js').catch(() => {});
