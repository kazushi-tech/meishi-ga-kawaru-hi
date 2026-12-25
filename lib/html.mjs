import { esc } from './noshi.mjs';
export { esc };
export const BASE = (typeof process !== 'undefined' && process.env && process.env.BASE) || (typeof document !== 'undefined' && document.documentElement.dataset.base) || '/';
// サイト内の道。u('shoshin/') → '/…/shoshin/'
export const u = (p = '') => BASE + String(p).replace(/^\//, '');
export const yen = (n) => Number(n).toLocaleString('ja-JP') + '円';
export const man = (n) => (n % 10000 === 0 ? `${n / 10000}万円` : n >= 10000 ? `${Math.floor(n / 10000)}万${(n % 10000).toLocaleString('ja-JP')}円` : yen(n));
export const range = (a, b) => (a % 10000 === 0 && b % 10000 === 0 ? `${a / 10000}万〜${b / 10000}万円` : a < 10000 && a % 1000 === 0 && b % 1000 === 0 && b < 10000 ? `${a / 1000}千〜${b / 1000}千円` : `${a % 10000 ? a / 1000 + '千' : a / 10000 + '万'}〜${b % 10000 ? b / 1000 + '千' : b / 10000 + '万'}円`);
// 見出しの折り返し：「名刺が|変わる日に、|贈る。」のように | で区切る
export const seg = (s) => String(s).split('|').map((x) => `<span class="seg">${esc(x)}</span>`).join('');
// 写真。元の幅の候補から選ばせる
export const pic = (name, alt, { w = [1600, 800], sizes = '100vw', cls = '', lazy = true, ratio = '' } = {}) => {
  const set = (ext) => w.map((x) => `${u(`img/${name}-${x}.${ext}`)} ${x}w`).join(', ');
  return `<picture${cls ? ` class="${cls}"` : ''}><source type="image/webp" srcset="${set('webp')}" sizes="${sizes}"><img src="${u(`img/${name}-${w[w.length - 1]}.jpg`)}" srcset="${set('jpg')}" sizes="${sizes}" alt="${esc(alt)}"${ratio ? ` width="${ratio.split('x')[0]}" height="${ratio.split('x')[1]}"` : ''}${lazy ? ' loading="lazy"' : ' fetchpriority="high"'} decoding="async"></picture>`;
};
export const jsonld = (o) => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`;
