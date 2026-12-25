// 用途 × 相手 × 予算 で、品を3つまで選ぶ。組み立てと画面で同じ物を使う。
export const RELATIONS = {
  joshi: { label: '職場の上司', souba: { shoshin: '上司へ（部署の連名・総額）', shunin: '社内の上司（部署の連名・総額）', eiten: '上司へ（連名・総額）', taishoku: '部署・有志（総額）' } },
  shacho: { label: '取引先の社長', souba: { shoshin: '取引先', shunin: '取引先の社長（会社から）', eiten: '取引先', taishoku: null } },
  yakuin: { label: '取引先の役員', souba: { shoshin: '取引先', shunin: '取引先の役員（会社から）', eiten: '取引先', taishoku: null } },
  doryo: { label: '同僚・後輩', souba: { shoshin: '同僚（個人で）', shunin: '友人・知人', eiten: '同僚（個人で）', taishoku: '同僚へ（個人で）' } },
  kazoku: { label: '家族・親族', souba: { shoshin: '家族・親族', shunin: '親族', eiten: null, taishoku: '家族から' } },
};
export const TRAITS = {
  taberu: '食べることが好き', dekakeru: '出かけるのが好き', ie: '家で過ごすのが好き', nokoranai: '物は増やしたくない',
  tanshin: '一人で赴任する', kazoku: '家族と暮らしている', fufu: '夫婦で過ごす時間が増える', watasu: 'その場で手渡したい',
};
// 用途と相手への向き・不向き（0〜3）。店の担当の「用途の札」がこの表のもと。
export const FIT = {
  aka: { shoshin: 3, shunin: 3, eiten: 2, taishoku: 2, joshi: 3, shacho: 3, yakuin: 3, doryo: 1, kazoku: 2 },
  wagyu: { shoshin: 3, shunin: 2, eiten: 1, taishoku: 2, joshi: 3, shacho: 2, yakuin: 2, doryo: 2, kazoku: 3 },
  tabi: { shoshin: 2, shunin: 2, eiten: 1, taishoku: 3, joshi: 2, shacho: 2, yakuin: 2, doryo: 1, kazoku: 3 },
  hana: { shoshin: 1, shunin: 0, eiten: 0, taishoku: 3, joshi: 3, shacho: 0, yakuin: 0, doryo: 2, kazoku: 2 },
  daidokoro: { shoshin: 2, shunin: 0, eiten: 3, taishoku: 1, joshi: 1, shacho: 0, yakuin: 0, doryo: 3, kazoku: 2 },
  coffee: { shoshin: 2, shunin: 0, eiten: 2, taishoku: 1, joshi: 1, shacho: 0, yakuin: 0, doryo: 3, kazoku: 1 },
  totonoeru: { shoshin: 3, shunin: 2, eiten: 2, taishoku: 1, joshi: 3, shacho: 1, yakuin: 2, doryo: 1, kazoku: 2 },
  sonae: { shoshin: 0, shunin: 0, eiten: 3, taishoku: 1, joshi: 1, shacho: 0, yakuin: 0, doryo: 2, kazoku: 2 },
};

export function pick(products, q, limit = 3) {
  const { occasion = 'shoshin', relation = 'joshi', total = 24000, traits = [], hidden = [] } = q;
  const min = total >= (q.min || 0) ? q.min || 0 : 0; // 目安の下限。総額そのものが下限に届かないときは見ない
  const out = [];
  for (const p of products) {
    if (hidden.includes(p.slug)) continue;
    const f = FIT[p.slug] || {};
    if (!f[occasion] || !f[relation]) continue;
    // 予算を超えない中で一番近いコース
    const c = [...p.courses].reverse().find((x) => x.price <= total);
    if (!c) continue;
    const near = c.price / total;
    const hit = traits.filter((t) => (p.traits || []).includes(t));
    const score = f[occasion] * 3 + f[relation] * 2 + hit.length * 4 + (near >= 0.85 ? 4 : near >= 0.65 ? 2.4 : near >= 0.45 ? 1 : -2);
    out.push({ p, course: c, score, near, hit, reason: p.reasons[occasion], left: total - c.price, under: c.price < min ? min : 0 });
  }
  // 目安の下限に届く品が先。2つ以上あれば、届かない品は出さない
  out.sort((a, b) => !!a.under - !!b.under || b.score - a.score || b.near - a.near);
  const ok = out.filter((x) => !x.under);
  return (ok.length > 1 ? ok : out).slice(0, limit);
}
// 総額で目安の下限に届く品が無いとき、あといくらで届くか
export function reach(products, { occasion, relation, total, min, hidden = [] }) {
  if (!min || total < min) return null;
  const l = products.filter((p) => !hidden.includes(p.slug) && FIT[p.slug]?.[occasion] && FIT[p.slug]?.[relation]).flatMap((p) => p.courses.filter((c) => c.price >= min).map((c) => ({ p, c }))).sort((a, b) => a.c.price - b.c.price);
  return l[0] && l[0].c.price > total ? l[0] : null;
}

export function soubaOf(occ, relation) {
  const to = RELATIONS[relation]?.souba?.[occ.id];
  return to ? occ.souba.find((s) => s.to === to) || null : null;
}
// 「総額は相場のどのあたりか」を1文で返す
export const yenWord = (n) => (n % 10000 === 0 ? n / 10000 + '万円' : n >= 10000 ? (n / 10000).toFixed(1) + '万円' : n / 1000 + '千円');
export function soubaWord(occ, relation, total, products, hidden) {
  const s = soubaOf(occ, relation);
  if (!s) return '';
  const w = yenWord;
  const base = `${occ.iwai}で「${s.to}」の目安は${w(s.min)}〜${w(s.max)}。`;
  if (total < s.min) return base + '少し控えめです。ひとことカードを添える方法もあります。';
  if (total > s.max) return base + '少し高めです。相手がお返しに気をつかうので、下げても失礼になりません。';
  const up = products && reach(products, { occasion: occ.id, relation, total, min: s.min, hidden });
  if (up) return `${base}この総額で${w(s.min)}に届く品が無いので、近い品を出しています。${up.c.price.toLocaleString('ja-JP')}円まで上げると、「${up.p.name}」の${up.c.label}を選べます。`;
  return base + 'ちょうど目安の中です。';
}

// ことばから条件を読む（決まりで読む見本。会話のAIではない）
const Z = { '０': '0', '１': '1', '２': '2', '３': '3', '４': '4', '５': '5', '６': '6', '７': '7', '８': '8', '９': '9', '，': ',', '．': '.' };
const kan = { 一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9 };
// 漢数字 → 数。「三万五千」→ 35000、「十二」→ 12
const kanji = (w) => { let sum = 0, part = 0, d = 0; for (const c of w) { if (kan[c]) d = kan[c]; else if (c === '万') { sum += (part + d || 1) * 10000; part = 0; d = 0; } else { part += (d || 1) * { 十: 10, 百: 100, 千: 1000 }[c]; d = 0; } } return sum + part + d; };
// この店で扱わないお祝いと品
const OUT = [[/還暦|古希|古稀|喜寿|傘寿|米寿|卒寿|白寿|長寿/, '還暦や長寿のお祝い'], [/内祝|出産|赤ちゃん/, '内祝いや出産のお祝い'], [/結婚|入籍|引き?出物/, '結婚のお祝い'], [/香典|法事|法要|お供え|弔/, '香典返しやお供え'], [/お?歳暮|お?中元|母の日|父の日|敬老|クリスマス|バレンタイン|誕生日/, '季節や誕生日の贈り物'], [/開店|開業|創立|周年|永年勤続|記念品/, '開店・創立のお祝いや記念品'], [/新築|入学|卒業|合格|成人/, '新築や入学のお祝い'], [/胡蝶蘭|立て?札|スタンド花|花輪/, '胡蝶蘭と立て札']];
export function read(text) {
  let s = String(text || '').replace(/[０-９，．]/g, (c) => Z[c]).replace(/,/g, '').replace(/(?<![0-9.万千百])[一二三四五六七八九十百千][一二三四五六七八九十百千万]*(?=\s*(?:人|名|円))/g, (w) => String(kanji(w)));
  const got = {}, seen = [];
  const occ = [['taishoku', /退職|定年|勇退|辞め/], ['shunin', /就任|社長にな|役員にな|取締役にな|社長交代|新社長/], ['eiten', /栄転|転勤|異動|赴任/], ['shoshin', /昇進|昇格|部長にな|課長にな|本部長にな|出世/]];
  for (const [k, r] of occ) if (r.test(s)) { got.occasion = k; seen.push('occasion'); break; }
  if (/取引先|お客さま|得意先|先方/.test(s)) { got.relation = /役員|専務|常務|取締役(?!社長)/.test(s) && !/社長/.test(s) ? 'yakuin' : 'shacho'; }
  else if (/父|母|夫(?!婦)|妻|兄|姉|弟|妹|息子|娘|叔|主人|家族(?:に|へ|の)/.test(s)) got.relation = 'kazoku';
  else if (/同僚|後輩|同期|部下|友人|友だち/.test(s)) got.relation = 'doryo';
  else if (/上司|部長|課長|本部長|次長|先輩|係長/.test(s)) got.relation = 'joshi';
  if (got.relation) seen.push('relation');
  const money = (m) => { if (!m) return 0; let v = 0; const a = m[1] ? parseFloat(m[1]) * 10000 : 0, b = m[2] ? parseFloat(m[2]) * 1000 : 0, c = m[3] ? parseFloat(m[3]) : 0; v = a + b + c; return v; };
  const per = s.match(/(?:1人|一人|ひとり|1名)(?:あたり|につき)?\s*(?:([0-9.]+)万)?\s*(?:([0-9.]+)千)?\s*([0-9]+)?\s*円/);
  if (per && money(per)) { got.per = money(per); seen.push('per'); s = s.replace(per[0], ''); }
  const ppl = s.match(/([0-9]+)\s*(?:人|名)/);
  if (ppl && +ppl[1] > 0) { got.people = Math.min(99, +ppl[1]); seen.push('people'); }
  const all = s.match(/(?:([0-9.]+)万)\s*(?:([0-9.]+)千)?\s*([0-9]+)?\s*円?/) || s.match(/()(?:([0-9.]+)千)\s*([0-9]+)?\s*円/) || s.match(/()()([0-9]{4,6})\s*円/);
  if (all && money(all)) { const v = money(all); got.total = /円台|万台/.test(s) && v % 10000 === 0 ? v + 9000 : v; seen.push('total'); }
  const tr = [];
  if (/食べ|肉|グルメ|食いしん/.test(s) && !/肉は食べ|肉を食べな|食べられな/.test(s)) tr.push('taberu');
  if (/旅行|旅|温泉|出かけ/.test(s)) tr.push('dekakeru');
  if (/単身|一人暮らし|ひとり暮らし/.test(s)) tr.push('tanshin');
  if (/物を増やし|物は増やし|荷物|かさばら|残らな/.test(s)) tr.push('nokoranai');
  if (/家族と|夫婦|お子さん|子ども|奥さま|奥さん|旦那/.test(s)) tr.push(/夫婦|奥さま|奥さん|旦那/.test(s) ? 'fufu' : 'kazoku');
  if (/手渡し|送別会|その場/.test(s)) tr.push('watasu');
  if (/家で|家に|料理/.test(s)) tr.push('ie');
  if (tr.length) { got.traits = [...new Set(tr)]; seen.push('traits'); }
  const no = [];
  if (/肉は食べ(?:な|ませ)|肉を食べ(?:な|ませ)|肉が苦手|ベジ/.test(s)) no.push('wagyu');
  if (/花は|花粉|花が苦手/.test(s)) no.push('hana');
  if (/出かけ(?:られ|にく)|介護|小さいお子|小さな子/.test(s)) no.push('tabi');
  if (/珈琲(?:は|を)飲ま|コーヒー(?:は|を)飲ま/.test(s)) no.push('coffee');
  if (no.length) { got.hidden = no; seen.push('hidden'); }
  const out = OUT.filter(([r]) => r.test(s)).map(([, l]) => l);
  return { got, seen, out };
}
