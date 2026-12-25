// のしの部品。組み立て（サーバー側）と画面側の両方で同じ物を使う。
// 座標は横1420×縦1000。文字は HTML の縦書きで重ね、大きさは部品の幅に合わせて変わる（cqw）。

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// 筆の書体では正しく出ない字（この字は明朝で出し、店の担当が確かめる）
// 𠮷 は書体に無い。栁 は「柳」と同じ形に出る（2026-12-25 に全部の異体字を並べて目で確かめた）
const MISSING = new Set(['𠮷', '栁']);
// 取り違えやすい字の仲間
export const VARIANTS = [
  ['高', '髙'], ['崎', '﨑', '嵜', '碕'], ['徳', '德'], ['斉', '斎', '齋', '齊'], ['辺', '邉', '邊'],
  ['浜', '濱', '濵'], ['沢', '澤'], ['広', '廣'], ['柳', '栁'], ['桑', '桒'], ['吉', '𠮷'],
  ['桜', '櫻'], ['恵', '惠'], ['竜', '龍'], ['滝', '瀧'], ['国', '國'], ['島', '嶋', '嶌'], ['富', '冨'],
];
export const variantsOf = (ch) => VARIANTS.find((g) => g.includes(ch)) || null;
export const missingChars = (s) => [...String(s ?? '')].filter((c) => MISSING.has(c));

// ---- 水引（紅白の蝶結び）。向かって左が白、右が紅。
// 芯の曲線を細かい点にし、法線の方向へ等間隔にずらして、紐を平行に並べる（輪の先でもすき間が開かない）
const bez = (p, n = 26) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, u = 1 - t; const f = (k) => u * u * u * p[0][k] + 3 * u * u * t * p[1][k] + 3 * u * t * t * p[2][k] + t * t * t * p[3][k]; return [f(0), f(1)]; });
const chain = (...seg) => seg.flatMap((s, i) => (i ? bez(s).slice(1) : bez(s)));
const shift = (pts, d) => pts.map(([x, y], i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)]; const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return [x - (dy / l) * d, y + (dx / l) * d]; });
const toPath = (pts) => 'M' + pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L');
const C = [710, 500];
const LOOP = [[[14, -8], [96, -150], [262, -166], [300, -66]], [[300, -66], [322, 20], [150, 52], [14, 6]]];
const TAIL = [[12, 6], [58, 58], [150, 84], [264, 140]];
const at = (seg, s) => seg.map(([x, y]) => [C[0] + x * s, C[1] + y]);
function mizuhiki(n = 5) {
  const g = 10.4, off = Array.from({ length: n }, (_, i) => (i - (n - 1) / 2) * g);
  const cords = (list, side) => {
    const [e, m, h] = side === 'w' ? ['#a59d96', '#f3eee8', '#ffffff'] : ['#7d0b11', '#c0131b', '#e2585a'];
    const d = list.join('');
    return `<path class="mz-${side}e" d="${d}" stroke="${e}" stroke-width="10.6"/><path d="${d}" stroke="${m}" stroke-width="8.6"/><path d="${d}" stroke="${h}" stroke-width="2.8"${side === 'w' ? '' : ' opacity=".5"'}/>`;
  };
  const both = (fn) => cords(off.map((o) => fn(-1, o)), 'w') + cords(off.map((o) => fn(1, o)), 'r');
  const fBand = (s, o) => (s < 0 ? `M-260 ${500 + o}H700` : `M720 ${500 + o}H1680`); // 長めに描き、写真の上では箱の辺で切る（noshi.css の --nobi）
  const fTail = (s, o) => toPath(shift(bez(at(TAIL, s)), o * s));
  const fLoop = (s, o) => toPath(shift(chain(at(LOOP[0], s), at(LOOP[1], s)), o * s));
  const band = both(fBand), tails = both(fTail), loops = both(fLoop);
  const knot = `<rect x="683" y="462" width="54" height="76" rx="19" fill="#7d0b11"/>${off.map((o, i) => { const x = 710 + (o / g) * (48 / n), w = i < n / 2 - 0.5 || (n % 2 && i === (n - 1) / 2 && false); return `<path d="M${x.toFixed(1)} 466q${((o / g) * 1.6).toFixed(1)} 34 0 68" stroke="${w ? '#f3eee8' : '#c0131b'}" stroke-width="${(48 / n - 1.1).toFixed(1)}"/>`; }).join('')}`;
  // 小さく出すとき用：紐1本ずつの線は画面の点より細くなって途切れるので、束の形を先に描き、筋は2本だけにする
  const W = (n - 1) * g + 10.6;
  const bundle = (fn) => [-1, 1].map((s) => { const [e, m, h] = s < 0 ? ['#aaa098', '#fcf9f5', '#d9d0c7'] : ['#8a0c13', '#c4151d', '#a01018']; const d = fn(s, 0); return `<path d="${d}" stroke="${e}" stroke-width="${W + 5}"/><path d="${d}" stroke="${m}" stroke-width="${W - 5}"/><path d="${fn(s, -9)}${fn(s, 9)}" stroke="${h}" stroke-width="3.4"/>`; }).join('');
  return `<g class="mz-l" fill="none" stroke-linejoin="round"><g>${band}</g><g class="mz-up">${tails}</g><g class="mz-up">${loops}</g><g class="mz-up">${knot}</g></g><g class="mz-s" fill="none" stroke-linejoin="round">${bundle(fBand)}${bundle(fTail)}${bundle(fLoop)}${knot}</g>`;
}

// 熨斗（右上の飾り）。白い紙を左右から折り合わせ、合わせ目に紅、中に黄の伸し
const ornament = `<g class="mz-up" transform="translate(1160 70)">
  <path d="M12 38L36 4h58l24 34-17 170H29z" fill="#fbf7f2" stroke="#b3aaa1" stroke-width="1.8" stroke-linejoin="round"/>
  <path d="M36 4h58L65 74z" fill="#b8121a"/>
  <path d="M58 -6h14l3 232H55z" fill="#d6a03c"/><path d="M58 -6h5l1 232h-9z" fill="#ecca7c"/>
  <path d="M12 38L36 4l33 74v130H29z" fill="#fdfaf6" stroke="#b3aaa1" stroke-width="1.6" stroke-linejoin="round"/>
  <path d="M36 4l33 74v26L30 13z" fill="#c0131b"/>
  <path d="M118 38L94 4 58 88v120h43z" fill="#f6f0e9" stroke="#b3aaa1" stroke-width="1.6" stroke-linejoin="round"/>
  <path d="M94 4L58 88v26l42-101z" fill="#c0131b"/>
  <path d="M23 148h84l-1.4 15H24.5z" fill="#fdfaf6" stroke="#b3aaa1" stroke-width="1.2"/><path d="M65 148h42l-1.4 15H65z" fill="#c0131b"/>
</g>`;

const glyphs = (s) => [...String(s ?? '').trim()].map((c) => (/[\s\u3000]/.test(c) ? '<i class="ns-gap"></i>' : MISSING.has(c) ? `<span class="ns-alt">${esc(c)}</span>` : esc(c))).join('');

/**
 * のしの見本を返す。
 * @param {{omote:string, names?:string[], company?:string, title?:string, dept?:string, strands?:number, others?:boolean, label?:string}} o
 *  names 1〜3名は右から目上の順。4名以上は先頭の1名＋「外一同」。dept があれば「営業部一同」。
 */
export function noshi(o = {}) {
  const omote = o.omote || '御祝';
  const names = (o.names || []).map((s) => String(s).trim()).filter(Boolean);
  const count = (s) => [...String(s ?? '').replace(/[\s\u3000]/g, '')].length;
  const omoteSize = Math.min(7.6, 24.6 / count(omote) / 1.03);
  let cols = [];
  if (o.dept && !names.length) cols = [{ t: o.dept }];
  else if (names.length > 3 || (o.others && names.length)) cols = [{ t: names[0] }, { t: '外一同', small: true }];
  else cols = names.map((t) => ({ t }));
  const H = 25.6; // 名前に使える高さ（幅に対する％）
  const titleLen = count(o.title);
  const titleSize = titleLen ? Math.min(2.1, 9 / titleLen) : 0;
  const room = H - (titleLen ? titleLen * titleSize * 1.04 + 1 : 0);
  const longest = Math.max(1, ...cols.filter((c) => !c.small).map((c) => count(c.t) + (/[\s\u3000]/.test(c.t) ? 0.3 : 0)));
  const base = cols.length <= 1 || cols[1]?.small ? 5.2 : cols.length === 2 ? 4.6 : 4.1;
  const nameSize = Math.min(base, room / (longest * 1.05));
  // 「外一同」は代表者の左下に添え、代表者の列を中央に保つ
  const rep = cols.length === 2 && cols[1].small;
  const nameHtml = rep ? `<span class="ns-name">${glyphs(cols[0].t)}<span class="ns-hoka">${cols[1].t}</span></span>` : cols.map((c) => `<span class="ns-name">${glyphs(c.t)}</span>`).join('');
  const co = o.company ? `<span class="ns-co" style="--n:${Math.min(2.35, (H - 0.6) / (count(o.company) * 1.04)).toFixed(2)}">${glyphs(o.company)}</span>` : '';
  const ti = o.title ? `<span class="ns-title" style="--t:${titleSize.toFixed(2)}">${glyphs(o.title)}</span>` : '';
  const who = [o.company, o.title, o.dept && !names.length ? o.dept : names.length > 3 || (o.others && names.length) ? `${names[0]} 外一同` : names.join('、')].filter(Boolean).join(' ');
  return `<div class="noshi" role="img" aria-label="${esc(o.label || `のしの見本。表書きは「${omote}」、水引は紅白の蝶結び${o.strands || 5}本、贈り主は「${who || '未記入'}」`)}">
<svg viewBox="0 0 1420 1000" aria-hidden="true">${mizuhiki(o.strands || 5)}${ornament}</svg>
<div class="ns-omote" aria-hidden="true" style="--s:${omoteSize.toFixed(2)}">${glyphs(omote)}</div>
<div class="ns-names" aria-hidden="true" style="--s:${nameSize.toFixed(2)}">${co}<span class="ns-main">${ti}<span class="ns-cols">${nameHtml}</span></span></div>
</div>`;
}
