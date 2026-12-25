import { esc } from '../lib/html.mjs';
const NAME = { FAQPage: 'よくある質問', BreadcrumbList: '現在地', ItemList: '品の一覧', Product: '品の情報', ProductGroup: '品の情報（コースつき）', Article: '読みもの', WebSite: '店の情報', Organization: '会社の情報', HowTo: '手順' };
const text = (n) => { n.querySelectorAll('script,style,svg,button,select,input,textarea,.yomu,[hidden]').forEach((x) => x.remove()); return n.textContent.replace(/[ \t\u3000]+/g, ' ').replace(/\s*\n\s*/g, '\n').trim(); };
async function open() {
  let d = document.getElementById('yomu-dlg');
  if (!d) { d = document.createElement('dialog'); d.id = 'yomu-dlg'; d.className = 'dlg yomu-dlg'; d.setAttribute('aria-labelledby', 'yomu-h'); document.body.append(d); }
  d.innerHTML = '<h2 id="yomu-h">最初に届く中身</h2><p>読み込んでいます。</p>'; d.showModal();
  try {
    const html = await fetch(location.pathname, { cache: 'no-store' }).then((r) => r.text());
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const ld = [...doc.querySelectorAll('script[type="application/ld+json"]')].map((s) => JSON.parse(s.textContent));
    const body = text(doc.querySelector('main').cloneNode(true));
    d.innerHTML = `<h2 id="yomu-h">検索エンジンやAIには、こう届く</h2>
      <p>画面の動きを使わなくても、最初の1回の読み込みで、題・本文・印がすべて入っています。</p>
      <dl class="yomu-dl"><dt>題</dt><dd>${esc(doc.title)}</dd><dt>説明</dt><dd>${esc(doc.querySelector('meta[name=description]')?.content || '')}</dd>
      <dt>本文の長さ</dt><dd class="num">${body.replace(/\s/g, '').length.toLocaleString('ja-JP')}字</dd>
      <dt>付けている印</dt><dd>${ld.map((x) => NAME[x['@type']] || x['@type']).map(esc).join('、') || 'なし'}</dd></dl>
      <h3>本文（はじめの600字）</h3><p class="yomu-body">${esc(body.slice(0, 600))}…</p>
      ${ld.map((x) => `<details><summary>印の中身：${esc(NAME[x['@type']] || x['@type'])}</summary><pre>${esc(JSON.stringify(x, null, 1).slice(0, 5000))}</pre></details>`).join('')}
      <div class="dlg-foot"><button type="button" class="btn btn-main" data-close>閉じる</button></div>`;
  } catch { d.innerHTML = '<h2 id="yomu-h">読み込めませんでした</h2><p>通信を確かめて、もう一度押してください。</p><div class="dlg-foot"><button type="button" class="btn btn-main" data-close>閉じる</button></div>'; }
}
document.addEventListener('click', (e) => { if (e.target.closest('[data-yomu]')) open(); });
