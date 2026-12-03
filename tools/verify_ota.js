// 太田市 国保照合（照合前。A・C節は公式の軽減額表・未就学児減額表からの派生照合）
// 出典1: 太田市公式「国民健康保険-国民健康保険税」
// https://www.city.ota.gunma.jp/page/2505.html
// （令和8年度税率表・軽減基準表・軽減額表・未就学児減額表・特定世帯の定め・
// 月割課税。計算例・早見表・端数処理の掲載なし）
// 出典2: 群馬県公式「令和8年度 実際の市町村別国民健康保険税率」PDF（太田市は5番目の行）
// https://www.pref.gunma.jp/uploaded/attachment/701029.pdf
// （医療・支援・介護分の料率は出典1と同値。子ども分は県内統一税率）
// 出典3: 太田市条例第20号（令和8年3月31日公布の改正条例）
// https://www.city.ota.gunma.jp/uploaded/attachment/40197.pdf
// （医療分限度額66万円→67万円・子ども分限度額3万円・軽減基準31万円/57万円への改定）
// 端数: 未確認。市公式ページに計算例・端数処理の記載はなく、市公式の試算表
// （Excel）はテキスト取得できず、例規集の条例全文にも到達できなかった。
// 二次情報（kokuhoryo.jp）は区分ごと100円未満切捨てとしているが照合源には
// 使わない。A・C節の派生照合は端数処理を中立化するため roundingUnit=1 で実施
// しており、端数処理の確認にはならない。
// 子ども分均等割は18歳以上1,300円／人（1,200円＋100円）、18歳未満はかからない
// （出典1の税率表に「被保険者一人につき（18歳以上）」と明記）。
// 特定世帯・特定継続世帯の平等割額は、出典1の定め（移行後最初の5年間は平等割
// （介護分を除く）の2分の1、その後の3年間は4分の1の減額）からの算出で、
// 医療11,500円・17,250円／支援3,850円・5,775円／子ども400円・600円、
// 介護分は減額なしで5,400円一律とした。
// B節は二次情報（kokuhoryo.jp「太田市の国民健康保険税」ページ
// https://kokuhoryo.jp/city/ota/ 、更新日2026年10月17日）の年収別早見表・
// 年金早見表との再現確認（区分ごと100円未満切捨てで実施）。二次情報のため
// 照合ケースには数えない。
// モデルケースは同ページの注記による: 給与は単身20〜39歳を30歳・単身40〜64歳を
// 45歳・夫婦40〜64歳を2人とも45歳・夫婦＋子2人を45歳・45歳・10歳・5歳（未就学児）
// とし、収入は1人のみ。年金は65〜74歳を70歳とし、判定所得は年金所得−15万円
// （同ページの軽減判定の注記による。エンジンは年金15万円控除を未実装のため
// judgement で明示して渡す）。
const fs = require('fs');
const path = require('path');
const Engine = require('../js/kokuho-engine.js');
const data = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'kokuho', 'ota.json'), 'utf8'));

function M(age, income, opts = {}) {
  return {
    age,
    income,
    judgementIncome: opts.judgement !== undefined ? opts.judgement : income,
    earner: !!opts.earner,
    preschool: !!opts.preschool,
    depNd: 0, depD: 0, selfCredit: false,
  };
}

let pass = 0, fail = 0;
const fails = [];
function check(name, got, want) {
  if (got === want) { pass++; }
  else { fail++; fails.push(`${name}: got ${got}, want ${want}`); }
}
// A・C節は端数処理を中立化するため roundingUnit=1。B節は二次情報の前提に合わせ
// roundingUnit=100。
const OPTS1 = { roundingUnit: 1 };
const OPTS100 = { roundingUnit: 100 };

// ---------- A. 公式軽減額表からの派生照合 ----------
// 単身45歳・所得0円（7割軽減）。軽減額表の7割行:
// 医療(25,000-17,500)+(23,000-16,100)=14,400／支援(10,600-7,420)+(7,700-5,390)=5,490／
// 介護(11,400-7,980)+(5,400-3,780)=5,040／子ども(1,300-910)+(800-560)=630。
const a1 = Engine.compute(data, OPTS1, {
  members: [M(45, 0)],
  householdType: 'normal',
});
check('太田 軽減額表 7割単身 医療分', a1.components.medical, 14400);
check('太田 軽減額表 7割単身 支援分', a1.components.support, 5490);
check('太田 軽減額表 7割単身 介護分', a1.components.care, 5040);
check('太田 軽減額表 7割単身 子ども分', a1.components.child, 630);
check('太田 軽減額表 7割単身 合計', a1.total, 25560);

// 単身45歳・所得700,000円（5割軽減）。算定基礎270,000円。
const a2 = Engine.compute(data, OPTS1, {
  members: [M(45, 700000, { earner: true })],
  householdType: 'normal',
});
check('太田 軽減額表 5割単身 医療分', a2.components.medical, 42900);
check('太田 軽減額表 5割単身 支援分', a2.components.support, 16170);
check('太田 軽減額表 5割単身 介護分', a2.components.care, 14070);
check('太田 軽減額表 5割単身 子ども分', a2.components.child, 1860);
check('太田 軽減額表 5割単身 合計', a2.total, 75000);

// 単身45歳・所得1,000,000円（2割軽減の境界）。算定基礎570,000円。
const a3 = Engine.compute(data, OPTS1, {
  members: [M(45, 1000000, { earner: true })],
  householdType: 'normal',
});
check('太田 軽減額表 2割単身 医療分', a3.components.medical, 78300);
check('太田 軽減額表 2割単身 支援分', a3.components.support, 29460);
check('太田 軽減額表 2割単身 介護分', a3.components.care, 25410);
check('太田 軽減額表 2割単身 子ども分', a3.components.child, 3390);
check('太田 軽減額表 2割単身 合計', a3.total, 136560);

// ---------- B. 二次情報：年収別早見表（給与収入） ----------
// [給与収入, 単身20〜39歳, 単身40〜64歳, 夫婦40〜64歳, 夫婦＋子2人]
const salaryRows = [
  [0, 20400, 25400, 39900, 55900],
  [1000000, 20400, 25400, 39900, 55900],
  [1500000, 96200, 118400, 117000, 143700],
  [2000000, 156400, 191800, 213400, 200000],
  [2500000, 191100, 233900, 282200, 242100],
  [3000000, 225700, 275800, 324100, 340100],
  [4000000, 298900, 364600, 412900, 466300],
  [5000000, 378100, 460600, 508900, 562300],
  [6000000, 457300, 556600, 604900, 658300],
  [7000000, 540600, 657500, 705800, 759200],
  [8000000, 629700, 765500, 813800, 867200],
  [10000000, 822700, 992700, 1029600, 1083000],
];
function salaryHousehold(kind, revenue) {
  const income = Engine.salaryIncome(revenue);
  if (kind === 0) return { members: [M(30, income, { earner: true })], householdType: 'normal' };
  if (kind === 1) return { members: [M(45, income, { earner: true })], householdType: 'normal' };
  if (kind === 2) return { members: [M(45, income, { earner: true }), M(45, 0)], householdType: 'normal' };
  return {
    members: [M(45, income, { earner: true }), M(45, 0), M(10, 0), M(5, 0, { preschool: true })],
    householdType: 'normal',
  };
}
salaryRows.forEach(function (r) {
  for (let k = 0; k < 4; k++) {
    const t = Engine.compute(data, OPTS100, salaryHousehold(k, r[0]));
    check(`太田 早見表 給与${r[0]}円 列${k + 1}`, t.total, r[k + 1]);
  }
});

// ---------- B2. 二次情報：年金収入の早見表（65歳以上） ----------
// [年金収入, 単身65〜74歳, 夫婦65〜74歳]
const pensionRows = [
  [1000000, 20400, 31500],
  [1200000, 20400, 31500],
  [1500000, 20400, 31500],
  [1800000, 60800, 79300],
  [2000000, 101100, 99100],
  [2200000, 120900, 118900],
  [2500000, 164400, 180200],
  [2800000, 194100, 209900],
  [3000000, 213900, 250800],
  [4000000, 295400, 332300],
];
function pensionHousehold(kind, revenue) {
  const income = Engine.pensionIncome(revenue, 70);
  const judgement = Math.max(0, income - 150000);
  if (kind === 0) return { members: [M(70, income, { judgement, earner: true })], householdType: 'normal' };
  return { members: [M(70, income, { judgement, earner: true }), M(70, 0)], householdType: 'normal' };
}
pensionRows.forEach(function (r) {
  for (let k = 0; k < 2; k++) {
    const t = Engine.compute(data, OPTS100, pensionHousehold(k, r[0]));
    check(`太田 早見表 年金${r[0]}円 列${k + 1}`, t.total, r[k + 1]);
  }
});

// ---------- C. 公式未就学児減額表からの派生照合 ----------
// 大人45歳＋未就学児5歳の2人世帯。未就学児減額表の各行:
// 7割行（医療3,750円・支援1,590円）、5割行（6,250円・2,650円）、
// 2割行（10,000円・4,240円）。
const c1 = Engine.compute(data, OPTS1, {
  members: [M(45, 0), M(5, 0, { preschool: true })],
  householdType: 'normal',
});
check('太田 未就学児表 7割 医療分', c1.components.medical, 18150);
check('太田 未就学児表 7割 支援分', c1.components.support, 7080);
check('太田 未就学児表 7割 介護分', c1.components.care, 5040);
check('太田 未就学児表 7割 子ども分', c1.components.child, 630);
check('太田 未就学児表 7割 合計', c1.total, 30900);

const c2 = Engine.compute(data, OPTS1, {
  members: [M(45, 1000000, { earner: true }), M(5, 0, { preschool: true })],
  householdType: 'normal',
});
check('太田 未就学児表 5割 医療分', c2.components.medical, 70150);
check('太田 未就学児表 5割 支援分', c2.components.support, 26620);
check('太田 未就学児表 5割 介護分', c2.components.care, 20370);
check('太田 未就学児表 5割 子ども分', c2.components.child, 2760);
check('太田 未就学児表 5割 合計', c2.total, 119900);

const c3 = Engine.compute(data, OPTS1, {
  members: [M(45, 1500000, { earner: true }), M(5, 0, { preschool: true })],
  householdType: 'normal',
});
check('太田 未就学児表 2割 医療分', c3.components.medical, 123300);
check('太田 未就学児表 2割 支援分', c3.components.support, 46700);
check('太田 未就学児表 2割 介護分', c3.components.care, 35910);
check('太田 未就学児表 2割 子ども分', c3.components.child, 4890);
check('太田 未就学児表 2割 合計', c3.total, 210800);

// ---------- D. 構造チェック ----------
// 賦課限度額の合計は67万＋26万＋17万＋3万＝113万円。
const comp = data.rate_record.components;
check('太田 賦課限度額合計',
  comp.medical.cap + comp.support.cap + comp.care.cap + comp.child.cap, 1130000);
// 子ども分均等割は18歳以上1,300円（1,200円＋100円）。
check('太田 子ども分18歳以上均等割合計',
  comp.child.per_capita + comp.child.per_capita_adult_addon, 1300);
// 特定世帯の平等割は通常額の2分の1・4分の3（介護分は減額なし）。
check('太田 特定世帯 医療分', comp.medical.per_household_fixed.tokutei, 11500);
check('太田 特定継続世帯 医療分', comp.medical.per_household_fixed.keizoku, 17250);
check('太田 特定世帯 支援分', comp.support.per_household_fixed.tokutei, 3850);
check('太田 特定継続世帯 支援分', comp.support.per_household_fixed.keizoku, 5775);
check('太田 特定世帯 子ども分', comp.child.per_household_fixed.tokutei, 400);
check('太田 特定継続世帯 子ども分', comp.child.per_household_fixed.keizoku, 600);

console.log(`\n太田: pass=${pass} fail=${fail}`);
if (fails.length) fails.forEach(function (f) { console.log(`NG ${f}`); });
process.exit(fail ? 1 : 0);
