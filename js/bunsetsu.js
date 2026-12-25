// Safari 用：日本語の文を、文節の切れ目で折り返す（Chrome と Edge は CSS の word-break:auto-phrase が同じことをする）。
// 札のあいだに <wbr> を置く（無いと Safari は、箱の最小の幅を1行ぶんと数えて横にはみ出す）。文字の並びは変えず、ひとまとまりを <b-n>（途中で行を変えない）で包むだけ。span に付けた見た目が効かないよう、専用の札にしている。
const LONG = 8;
const width = (s) => [...s].reduce((a, c) => a + (/[\x20-\x7e]/.test(c) ? 0.55 : 1), 0);
const seg = new Intl.Segmenter('ja', { granularity: 'word' });
const UNIT = '万円|千円|円|時間|週間|分|名|人|社|件|回目|回|本|か月|日間|日|年|月|％|%|枚|通|品|つ|時|点|字|ページ|番';
// 辞書が切り違える言葉は、先に1語として取り出す
const WORDS = 'そろえ[てるたず]|あいさつ状|持ち点|送り状|外一同|かんたん|見どころ案内';
const FIXED = new RegExp(`${WORDS}|\\d+月\\d+日(?:（[月火水木金土日]）)?|\\d+(?:[,.]\\d+)*[万千]?〜\\d+(?:[,.]\\d+)*(?:${UNIT})|(?:約|第|全|月)?\\d+(?:[,.:]\\d+)*(?:${UNIT})?(?:（[月火水木金土日]）)?`, 'g');
const PART = /^(?:で|に|を|は|が|と|も|の|へ|や|から|まで|では|には|とは)$/;
const AUX = /^(?:です|でし.*|ます|まし.*|ませ.*|した|して|する|すれ.*|され.*|さん|さま|ない|なく|なら|なり|なる|なっ.*|たち|ごと|など|ほど|だけ|まで|から|より|ので|のに|では|には|とは|でも|にも|とも|こそ|しか|ばかり|くらい|ぐらい|って|いる|いう|いい|ある|あり|おり|おき|こと|もの|とき|よう|ため|はず|つい.*|よっ.*|とっ.*)$/;
const AFTER = /^(?:[ぁ-ん].*|目|分|後|前|台|内|末|上旬|中旬|下旬|以内|以上|以下|以降|未満)$/;

export function phrases(text) {
  const parts = [], nums = new Set(); let at = 0;
  const cut = (a, b) => { for (const { segment } of seg.segment(text.slice(a, b))) parts.push(segment); };
  for (const m of text.matchAll(FIXED)) { cut(at, m.index); if (/\d/.test(m[0])) nums.add(parts.length); parts.push(m[0]); at = m.index + m[0].length; }
  cut(at, text.length);
  const out = []; let now = '', num = false, prev = '';
  const flush = () => { if (now) out.push(now); now = ''; };
  parts.forEach((p, i) => {
    const after = num; num = nums.has(i);
    if (/^\s+$/.test(p)) { flush(); out.push(p); return; }
    const back = !now && /\S$/.test(out.at(-1) ?? ' ');
    if (/^[、。，．」』）)】？！?!・…〜：／]+$/.test(p)) { if (back) out.push(out.pop() + p); else { now += p; flush(); } return; } // 句読点と閉じ括弧は前に付ける
    if (back && /[」』）)】]$/.test(out.at(-1)) && /^[ぁ-ん]{1,3}$/.test(p)) { now = out.pop() + p; return; } // 閉じ括弧のあとの助詞も離さない
    if (/^[「『（(【]+$/.test(p)) { flush(); now = p; return; }
    const kana = /^[ぁ-んー]+$/.test(p), joined = now.length + p.length, begin = kana && p.length > 1 && now.length > 2 && PART.test(prev) && !AUX.test(p);
    const keep = kana ? !begin && width(now + p) <= LONG && !(joined > 7 && p.length > 2) : !/[ぁ-ん]$/.test(now) && joined <= 7 && (!after || num || AFTER.test(p));
    if (!now || /[「『（(【]$/.test(now) || /^[ごお御]$/.test(now) || keep) now += p; else { flush(); now = p; }
    prev = p;
  });
  flush(); return out;
}

const PICK = 'p,li,dd,h1,h2,h3,h4,figcaption,blockquote,td';
const SKIP = 'b-n,label,button,select,textarea,summary,svg,script,style,.noshi,.meishi,.btn,[contenteditable]';
function wrap(root) {
  const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: (n) => (n.data.trim().length > 7 && n.parentElement && !n.parentElement.closest(SKIP) && n.parentElement.closest(PICK) ? 1 : 2) });
  const list = []; while (walk.nextNode()) list.push(walk.currentNode);
  // 幅の読み取りを先にまとめて行い、狭い箱（12字ぶん未満）と、横に並べる箱、縦書きは包まない
  const wide = list.map((n) => { const b = n.parentElement.closest(PICK), s = getComputedStyle(n.parentElement); return !/flex|grid/.test(s.display) && s.writingMode === 'horizontal-tb' && (b.clientWidth === 0 || b.clientWidth > 12 * parseFloat(s.fontSize)); });
  list.forEach((n, i) => {
    if (!wide[i]) return; const f = document.createDocumentFragment(); let any = false;
    for (const p of phrases(n.data)) {
      if (p.trim().length > 1 && width(p) <= LONG + 2) { const s = document.createElement('b-n'); s.textContent = p; f.append(s, document.createElement('wbr')); any = true; } else f.append(p);
    }
    if (any) n.replaceWith(f);
  });
}
const main = document.querySelector('main');
// Safari は、書体も含めて全部の CSS を読み終えるまで、正しい見た目を返さない。待たないと、横に並べる箱の中まで包んでしまう
const css = [...document.querySelectorAll('link[rel=stylesheet]')].filter((l) => !l.sheet).map((l) => new Promise((r) => { l.addEventListener('load', r, { once: true }); l.addEventListener('error', r, { once: true }); }));
await Promise.race([Promise.all(css), new Promise((r) => setTimeout(r, 3000))]);
if (main) {
  wrap(main); let t = 0; const q = new Set();
  new MutationObserver((ms) => {
    for (const m of ms) for (const n of m.addedNodes) { const e = n.nodeType === 1 ? n : n.nodeType === 3 ? m.target : null; if (e && !e.closest('b-n') && e.localName !== 'wbr') q.add(e); }
    if (q.size && !t) t = requestAnimationFrame(() => { t = 0; const now = [...q].filter((n) => n.isConnected); q.clear(); now.forEach(wrap); });
  }).observe(main, { childList: true, subtree: true });
}
