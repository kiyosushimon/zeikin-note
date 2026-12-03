// 春日部市 国保照合
// 出典1: 春日部市公式「国民健康保険税の計算方法」
// https://www.city.kasukabe.lg.jp/soshikikarasagasu/kokuminkenkohokenka/gyomuannai/2/3/4710.html
// （料率表・基礎控除額表・公式計算例1件。計算例: 夫43歳・妻42歳・子10歳、
// 夫の給与収入400万円（給与所得276万円）。区分別・合計が全件一致）
// 出典2: 埼玉県公式「令和8年度 保険税率等の状況」PDF（春日部市は014番目の行）
// https://www.pref.saitama.lg.jp/documents/37629/r8kokuhozeiritu.pdf
// （料率・賦課限度額は出典1と同値。医療分限度額66万円、平等割0円）
// 出典3: 市広報2025年5月号（軽減基準の改正後値: 7割43万円＋調整額／
// 5割＋31万円×加入者数／2割＋57万円×加入者数）
// https://www.city.kasukabe.lg.jp/material/files/group/2/20250505.pdf
// 端数: 区分ごとに100円未満切捨て（出典1の計算例に各区分「100円未満切り捨て」と
// 明記され、4区分すべて再現）。所得割は加入者ごとに算出（エンジン既定。
// 公式計算例は世帯主のみに所得があるため世帯合算との区別はつかず、条例本文の
// 確認が次の手）。
// 子ども分均等割は18歳以上1,600円／人（1,500円＋100円）、18歳未満は全額減額で
// 0円（出典1の計算例で10歳の子は対象外と明記）。
// B・C節は二次情報（kokuhoryo.jp「春日部市の国民健康保険税」ページ
// https://kokuhoryo.jp/city/kasukabe/ 、更新日2026年10月17日）の年収別早見表・
// 年金早見表との再現確認。二次情報のため照合ケースには数えない。
// モデルケースは同ページの注記による: 給与は単身20〜39歳を30歳・単身40〜64歳を
// 45歳・夫婦40〜64歳を2人とも45歳・夫婦＋子2人を45歳・45歳・10歳・5歳（未就学児）
// とし、収入は1人のみ。年金は65〜74歳を70歳とし、判定所得は年金所得−15万円
// （同ページの軽減判定の注記による。エンジンは年金15万円控除を未実装のため
// judgement で明示して渡す）。
const fs = require('fs');
const path = require('path');
const Engine = require('../js/kokuho-engine.js');
const data = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'kokuho', 'kasukabe.json'), 'utf8'));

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
const OPTS = { roundingUnit: 100 };

// ---------- A. 市公式の計算例 ----------
// 夫43歳・妻42歳・子10歳の3人世帯、夫の給与収入400万円（給与所得2,760,000円）。
// 算定基礎額2,330,000円。軽減なし。
const ex = Engine.compute(data, OPTS, {
  members: [
    M(43, Engine.salaryIncome(4000000), { earner: true }),
    M(42, 0),
    M(10, 0),
  ],
  householdType: 'normal',
});
check('春日部 公式計算例 医療分', ex.components.medical, 344000);
check('春日部 公式計算例 支援分', ex.components.support, 115100);
check('春日部 公式計算例 介護分', ex.components.care, 90500);
check('春日部 公式計算例 子ども分', ex.components.child, 9200);
check('春日部 公式計算例 合計', ex.total, 558800);

// ---------- B. 二次情報：年収別早見表（給与収入） ----------
// [給与収入, 単身20〜39歳, 単身40〜64歳, 夫婦40〜64歳, 夫婦＋子2人]
const salaryRows = [
  [0, 19300, 24200, 48600, 77100],
  [1000000, 19300, 24200, 48600, 77100],
  [1500000, 101400, 125000, 141200, 188600],
  [2000000, 170000, 208400, 257200, 255800],
  [2500000, 211300, 258400, 339800, 305900],
  [3000000, 252800, 308500, 389900, 433100],
  [4000000, 340300, 414200, 495600, 590400],
  [5000000, 435000, 528500, 609900, 704600],
  [6000000, 529600, 642800, 724200, 819000],
  [7000000, 628900, 762800, 844200, 939100],
  [8000000, 735400, 891400, 970200, 1065000],
  [10000000, 916100, 1086100, 1103800, 1113000],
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
    const t = Engine.compute(data, OPTS, salaryHousehold(k, r[0]));
    check(`春日部 早見表 給与${r[0]}円 列${k + 1}`, t.total, r[k + 1]);
  }
});

// ---------- C. 二次情報：年金収入の早見表（65歳以上） ----------
// [年金収入, 単身65〜74歳, 夫婦65〜74歳]
const pensionRows = [
  [1000000, 19300, 38700],
  [1200000, 19300, 38700],
  [1500000, 19300, 38700],
  [1800000, 64200, 96600],
  [2000000, 107300, 120200],
  [2200000, 131000, 143900],
  [2500000, 179400, 218200],
  [2800000, 214900, 253800],
  [3000000, 238500, 303300],
  [4000000, 336100, 400900],
];
function pensionHousehold(kind, revenue) {
  const income = Engine.pensionIncome(revenue, 70);
  const judgement = Math.max(0, income - 150000);
  if (kind === 0) return { members: [M(70, income, { judgement, earner: true })], householdType: 'normal' };
  return { members: [M(70, income, { judgement, earner: true }), M(70, 0)], householdType: 'normal' };
}
pensionRows.forEach(function (r) {
  for (let k = 0; k < 2; k++) {
    const t = Engine.compute(data, OPTS, pensionHousehold(k, r[0]));
    check(`春日部 早見表 年金${r[0]}円 列${k + 1}`, t.total, r[k + 1]);
  }
});

// ---------- D. 構造チェック ----------
// 賦課限度額の合計は66万＋26万＋17万＋3万＝112万円。
const comp = data.rate_record.components;
check('春日部 賦課限度額合計',
  comp.medical.cap + comp.support.cap + comp.care.cap + comp.child.cap, 1120000);
// 子ども分均等割は18歳以上1,600円（1,500円＋100円）。
check('春日部 子ども分18歳以上均等割合計',
  comp.child.per_capita + comp.child.per_capita_adult_addon, 1600);
// 2方式のため平等割は全区分なし。
check('春日部 平等割なし',
  (comp.medical.per_household || 0) + (comp.support.per_household || 0)
  + (comp.care.per_household || 0) + (comp.child.per_household || 0), 0);

console.log(`\n春日部: pass=${pass} fail=${fail}`);
if (fails.length) fails.forEach(function (f) { console.log(`NG ${f}`); });
process.exit(fail ? 1 : 0);
