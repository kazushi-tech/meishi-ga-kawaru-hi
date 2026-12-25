// 画面側で使うデータ。一度だけ読む
const base = document.documentElement.dataset.base;
const get = (f) => fetch(`${base}data/${f}.json`).then((r) => r.json());
let p, o;
export const products = () => (p ||= get('products'));
export const occasions = () => (o ||= get('occasions'));
export const data = (f) => get(f);
