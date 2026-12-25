import { esc, u, BASE, jsonld } from './html.mjs';

export const STORE = '名刺が変わる日';
const FONTS = 'https://fonts.googleapis.com/css2?family=Shippori+Mincho+B1:wght@600;700;800&family=Yuji+Syuku&family=Zen+Kaku+Gothic+New:wght@400;500;700;900&family=Noto+Serif+JP:wght@600&display=swap';

const VIEWS = [
  ['kyaku', '', 'お客さま'],
  ['tenpo', 'tenpo/', '店の担当'],
  ['shacho', 'houkoku/', '社長'],
];

const obi = (view) => `<div class="obi" role="region" aria-label="見本の切り替え">
  <p class="obi-mark"><span class="obi-long">ご提案用の</span>見本</p>
  <nav class="obi-tabs" aria-label="立場を切り替える">${VIEWS.map(([k, p, l]) => `<a href="${u(p)}"${k === view ? ' aria-current="true"' : ''}>${l}</a>`).join('')}</nav>
  <div class="obi-tools"><button type="button" data-tour-open>見どころ案内</button><button type="button" data-open="about">この見本について</button></div>
</div>`;

const miseHeader = (over) => `<header class="mise${over ? ' mise-over' : ''}">
  <a class="logo" href="${u()}"><span>${STORE}</span><small>昇進・就任・栄転・退職の贈り物</small></a>
  <nav class="mise-nav" aria-label="店の中">
    <a href="${u('shoshin/')}">昇進</a><a href="${u('shunin/')}">就任</a><a href="${u('eiten/')}">栄転</a><a href="${u('taishoku/')}">退職</a>
    <span class="nav-gap"></span>
    <a href="${u('houjin/')}">総務の方へ</a><a href="${u('techo/')}">贈り物の手帳</a>
  </nav>
  <a class="cart" href="${u('cart/')}" aria-label="買い物かご"><svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M4 8h16l-1.4 11.2a1 1 0 0 1-1 .8H6.4a1 1 0 0 1-1-.8zM8.5 10V7a3.5 3.5 0 0 1 7 0v3" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"/></svg><b data-cart-count>1</b></a>
  <details class="menu"><summary aria-label="メニュー"><span></span></summary><div>
    <a href="${u('shoshin/')}">昇進祝い</a><a href="${u('shunin/')}">就任祝い</a><a href="${u('eiten/')}">栄転祝い</a><a href="${u('taishoku/')}">退職祝い</a>
    <a href="${u('kakikata/noshi/')}">のしの書き方</a><a href="${u('houjin/')}">総務の方へ</a><a href="${u('techo/')}">贈り物の手帳</a><a href="${u('gift/')}">注文したあとのギフト設定</a><button type="button" data-open="about">この見本について</button>
  </div></details>
</header>`;

const miseFooter = () => `<footer class="foot">
  <div class="wrap foot-in">
    <div><p class="foot-logo">${STORE}</p><p>昇進・就任・栄転・退職のお祝いだけを扱う、贈り物専門店です（店名は仮）。</p></div>
    <nav aria-label="用途"><p>用途</p><a href="${u('shoshin/')}">昇進祝い</a><a href="${u('shunin/')}">就任祝い</a><a href="${u('eiten/')}">栄転祝い</a><a href="${u('taishoku/')}">退職祝い</a></nav>
    <nav aria-label="書き方"><p>書き方</p><a href="${u('kakikata/noshi/')}">のしと表書き</a><a href="${u('kakikata/renmei/')}">連名の順番</a><a href="${u('kakikata/ji/')}">役職と字の確かめ方</a><a href="${u('kakikata/okuranai/')}">贈らないほうがよい場合</a></nav>
    <nav aria-label="お店のこと"><p>お店のこと</p><a href="${u('houjin/')}">総務の方へ</a><a href="${u('gift/')}">注文したあとのギフト設定</a><a href="${u('techo/')}">贈り物の手帳</a></nav>
  </div>
  <p class="wrap foot-note">扱っていないもの：内祝い、お中元・お歳暮、胡蝶蘭と立て札、品物への名入れ。</p>
  <p class="wrap foot-note foot-mihon">これはご提案用の見本です。注文はできません。<button type="button" data-open="about">この見本について</button></p>
</footer>`;

const tenpoNav = (cur) => {
  const items = [['uketsuke', 'tenpo/', '受注とのし'], ['fuda', 'tenpo/fuda/', '用途の札'], ['mise', 'tenpo/mise/', 'お店を増やす']];
  return `<nav class="side" aria-label="店の担当の画面"><p class="side-name">${STORE}<small>店の担当の画面</small></p>${items.map(([k, p, l]) => `<a href="${u(p)}"${k === cur ? ' aria-current="page"' : ''}>${l}</a>`).join('')}</nav>`;
};

const about = () => `<dialog id="about" class="dlg" aria-labelledby="about-h">
  <h2 id="about-h">この見本について</h2>
  <ul>
    <li>ご提案のために作った、動く見本です。実在のお店ではありません。注文はできません。</li>
    <li>商品、価格、人の名前、会社の名前、売上などの数字は見本です。「実測」と書いた数字だけが、2026年12月25日に実際に測った値です。</li>
    <li>品の候補と相談の答えは、用意した決まりで選んでいます。会話のできるAIは入っていません。</li>
    <li>この見本は、目指す形をまとめて見せたものです。はじめの店で作る範囲は、別に決めます。</li>
    <li>のしの見本は画面の上のものです。印刷の仕上がりは、印刷の仕組みに合わせて確かめます。</li>
    <li>写真はAIで作ったものです。</li>
    <li>入力した内容は、いまお使いの端末の中だけに残ります。どこにも送りません。</li>
  </ul>
  <div class="dlg-foot"><button type="button" class="btn btn-line" data-reset>見本を最初の状態に戻す</button><button type="button" class="btn btn-main" data-close>閉じる</button></div>
</dialog>`;

/**
 * 1ページ分のHTML。
 * view: 'kyaku' | 'tenpo' | 'shacho'、side: 店の担当の画面のときの現在地、over: 写真の上に店の頭を重ねる
 */
export function page({ path, title, desc, body, ld = [], view = 'kyaku', side = '', over = false, css = [], js = [], cls = '' }) {
  const full = title.includes(STORE) ? title : `${title}｜${STORE}`;
  const inner = view === 'kyaku'
    ? `${miseHeader(over)}<main id="main">${body}</main>${miseFooter()}`
    : view === 'tenpo'
      ? `<div class="desk">${tenpoNav(side)}<main id="main" class="desk-main">${body}</main></div>`
      : `<main id="main" class="hk">${body}</main>`;
  return `<!doctype html>
<html lang="ja" data-base="${BASE}" data-view="${view}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(full)}</title>
<meta name="description" content="${esc(desc)}">
<meta name="robots" content="noindex,nofollow,noarchive">
<meta name="theme-color" content="#1b1b1d">
<style>@media(prefers-reduced-motion:no-preference){@view-transition{navigation:auto}}</style>
<link rel="icon" href="${u('img/favicon.svg')}" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="${FONTS}">
<link rel="stylesheet" href="${u('css/base.css')}"><link rel="stylesheet" href="${u('css/noshi.css')}">
${['tour.css', ...css].map((c) => `<link rel="stylesheet" href="${u('css/' + c)}">`).join('')}
${ld.map(jsonld).join('\n')}
</head>
<body class="${cls}" data-path="${esc(path)}">
<a class="skip" href="#main">本文へ</a>
${obi(view)}
${inner}
${about()}
<div id="tour-root"></div>
<script type="module" src="${u('js/common.js')}"></script>
${['tour.js', ...js].map((s) => `<script type="module" src="${u('js/' + s)}"></script>`).join('')}
</body>
</html>`;
}

// パンくずの構造化データと表示
export const crumbs = (list) => ({
  html: `<nav class="pan" aria-label="現在地"><ol>${list.map(([l, p], i) => `<li>${i < list.length - 1 ? `<a href="${u(p)}">${esc(l)}</a>` : `<span aria-current="page">${esc(l)}</span>`}</li>`).join('')}</ol></nav>`,
  ld: { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: list.map(([l, p], i) => ({ '@type': 'ListItem', position: i + 1, name: l, item: u(p) })) },
});
