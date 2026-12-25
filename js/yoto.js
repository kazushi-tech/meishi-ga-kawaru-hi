import { update } from './state.js';
import { copy } from './common.js';
// 選んでいた相手と金額を、店のトップの「選ぶ文」に引き継ぐ
document.querySelectorAll('[data-finder-set]').forEach((a) => a.addEventListener('click', () => update((s) => { s.finder = { ...s.finder, hidden: [], ...JSON.parse(a.dataset.finderSet) }; })));
document.querySelectorAll('[data-copy]').forEach((b) => { b.hidden = false; b.addEventListener('click', () => copy(b.parentElement.querySelector('[data-kotoba]').textContent)); });
