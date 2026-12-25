// 画面をまたぐ記憶。localStorage の1つの鍵だけを使う。使えない環境でも見本のデータで動く。
const KEY = 'meishi.v1';
const blank = () => ({
  v: 1,
  finder: { occasion: 'shoshin', relation: 'joshi', mode: 'people', people: 8, per: 3000, total: 24000, traits: [], hidden: [] },
  cart: { slug: 'wagyu', course: 'c' },
  orders: [],            // この端末で入れた見本の注文。新しい順
  gift: null,            // 設定中のギフト（いまの注文の id を持つ）
  techo: null,           // 手帳。null のときは見本のデータを使う
  houjin: null,          // 総務の表。null のときは見本のデータを使う
  tenpo: null,           // 店の担当が変えた注文の状態
  techoAdd: [],          // 手帳に残すと決めた注文の番号
  tags: [],              // 店の担当が付けた札 ['wagyu:shoshin', …]
  tour: { on: false, step: 0 },
});
let mem = null;
const OCC = ['shoshin', 'shunin', 'eiten', 'taishoku'], arr = (x) => (Array.isArray(x) ? x : []);
// 保存の形がくずれていても、使える所だけを拾う
function read() {
  const b = blank();
  try {
    const r = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (!r || r.v !== 1) return b;
    const s = { ...b, ...r, finder: { ...b.finder, ...(r.finder || {}) }, tour: { ...b.tour, ...(r.tour || {}) } };
    if (!OCC.includes(s.finder.occasion)) s.finder.occasion = b.finder.occasion;
    for (const k of ['traits', 'hidden']) s.finder[k] = arr(s.finder[k]);
    for (const k of ['people', 'per', 'total']) if (!(+s.finder[k] > 0)) s.finder[k] = b.finder[k];
    s.orders = arr(r.orders).filter((o) => o && o.id && o.gift && o.to && OCC.includes(o.occasion));
    s.tags = arr(r.tags).filter((x) => typeof x === 'string'); s.techoAdd = arr(r.techoAdd);
    return s;
  } catch { return b; }
}
export function load() { return (mem ||= read()); }
export function save() {
  try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch { /* 保存できない環境でも続ける */ }
  dispatchEvent(new CustomEvent('meishi:change', { detail: mem }));
}
let locked = null; // 保存できない環境では、画面の中の記憶を使い続ける
const canSave = () => { if (locked === null) { try { localStorage.setItem(KEY + '.t', '1'); localStorage.removeItem(KEY + '.t'); locked = false; } catch { locked = true; } } return !locked; };
// 変える直前に読み直す。別のタブで入れた注文を消さないため
export function update(fn) { if (canSave() || !mem) mem = canSave() ? read() : mem || read(); fn(mem); save(); return mem; }
addEventListener('storage', (e) => { if (e.key === KEY || e.key === null) { mem = null; dispatchEvent(new CustomEvent('meishi:change', { detail: load() })); } });
export function reset() { mem = blank(); try { localStorage.removeItem(KEY); } catch { /* 何もしない */ } dispatchEvent(new CustomEvent('meishi:change', { detail: mem })); return mem; }
export const nextId = () => 'M-0401-' + String(41 + load().orders.length).padStart(3, '0');

// 注文を1件つくる（見本）。b は { slug, course, price, occasion, relation, people, kind, to, gift } の一部でよい
export function place(b) {
  const o = {
    id: nextId(), at: '2027-04-01 12:24', kind: 'kojin', slug: 'wagyu', course: 'c', price: 22000, occasion: 'shoshin', relation: 'joshi',
    buyer: { name: '佐伯 直人', dept: '営業部', people: 8 }, to: { company: '', title: '部長', name: '渡邉 誠一', place: '' },
    status: 'mitei', due: '2027-04-05 17:00', ship: '2027-04-09', checks: [], mine: true, ...b,
    gift: { omote: '', mode: '', dept: '', names: [], company: '', title: '', others: false, paper: '', card: '', members: [], ...(b.gift || {}) },
  };
  update((s) => { s.orders = [o, ...s.orders]; if (o.kind === 'kojin') s.gift = o.id; });
  return o;
}
export const current = () => { const s = load(); return s.orders.find((o) => o.id === s.gift && o.kind === 'kojin') || s.orders.find((o) => o.kind === 'kojin') || null; };
export const patch = (id, fn) => update((s) => { const o = s.orders.find((x) => x.id === id); if (o) fn(o); });
