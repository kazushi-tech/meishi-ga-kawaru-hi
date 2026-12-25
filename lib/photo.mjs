import { pic, esc } from './html.mjs';
import { noshi } from './noshi.mjs';
const st = (r) => `--x:${r.x};--y:${r.y};--w:${r.w};--h:${r.h}`;
/** 真上から撮った写真に、のしを重ねる。g は geo['gift-set'] など。client で差し替えるときは [data-noshi-slot] の中を noshi() で書き直す */
export function noshiPhoto(name, g, opts, { alt = '', sizes = '100vw', w = [1600, 800], cls = '', slot = '', box = g.box, lazy = true } = {}) {
  return `<div class="np on-photo${cls ? ' ' + cls : ''}" style="aspect-ratio:${g.ratio}">${pic(name, alt, { sizes, w, lazy })}<div class="np-at" style="${st(box)}" data-noshi-slot="${esc(slot)}">${noshi(opts)}</div></div>`;
}
export { st as geoStyle };
