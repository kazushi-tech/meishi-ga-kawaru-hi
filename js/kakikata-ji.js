import { jiView, jiNoshi } from './ji-view.mjs';
const f = document.querySelector('[data-ji-form]'), out = document.querySelector('[data-ji-out]'), slot = document.querySelector('[data-noshi-slot="ji"]');
const inp = f.elements.namae;
const paint = () => { out.innerHTML = jiView(inp.value); slot.innerHTML = jiNoshi(inp.value); };
f.addEventListener('submit', (e) => e.preventDefault());
inp.addEventListener('input', (e) => { if (!e.isComposing) paint(); });
inp.addEventListener('compositionend', paint);
out.addEventListener('click', (e) => {
  const b = e.target.closest('[data-ji]'); if (!b) return;
  const key = b.dataset.ji, [i, c] = key.split(':'); const cs = [...inp.value]; cs[+i] = c; inp.value = cs.join(''); paint();
  out.querySelector(`[data-ji="${key}"]`)?.focus();
});
paint();
