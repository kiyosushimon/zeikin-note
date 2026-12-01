// 草加市 国保照合（二次情報での再現確認。公式照合ではないため status は「照合前」）
// 出典1: 草加市公式「国民健康保険税の課税・算定・納付方法」— 令和8年度の料率表
//   https://www.city.soka.saitama.jp/cont/s1504/1/1-2/02.html
//   （医療8.78%・45,800円・66万円／支援2.91%・14,800円・26万円／
//    介護2.52%・16,000円・17万円／子ども0.30%・1,900円・3万円。
//    個人ごとに所得割額・均等割額を算出して世帯で合算。子ども分均等割は
//    18歳未満（18歳到達後、最初の年度末まで）はかからない）
// 出典2: 埼玉県公式「令和8年度 保険税率等の状況」PDF（草加市行）
//   https://www.pref.saitama.lg.jp/documents/37629/r8kokuhozeiritu.pdf
//   （子ども分均等割の内訳 1,800円＋18歳以上100円・賦課限度額を確認）
// 出典3（二次情報）: taishokushiori.com「草加市の国民健康保険料」
//   https://taishokushiori.com/kokuho/soka/
//   （計算例・年収別早見表。市公式の計算例・早見表・試算システムが見つからず、
//    公式照合の代わりにこの二次情報での再現確認のみ実施する。
//    市公式の試算システム（サンネット）は https://hscloud.sunnet.co.jp/kokuho_soka_R8/
//    が404で存在せず）
// 端数: 区分ごと100円未満切捨て（二次情報の計算例に「区分ごとに100円未満を
// 切り捨てて足します」と明記。市公式ページ・県公式一覧に明記なしのため
// rounding.status は unconfirmed）。
// 2方式（平等割なし）のため特定世帯・特定継続世帯の軽減額は発生しない。
const fs = require('fs');
const path = require('path');
const Engine = require('../js/kokuho-engine.js');
const data = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'kokuho', 'soka.json'), 'utf8'));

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
function check(name, got, want) {
  if (got === want) { pass++; console.log(`OK ${name}: ${got}`); }
  else { fail++; console.log(`NG ${name}: got ${got}, want ${want}`); }
}

// 計算例（二次情報）: 前の年の所得300万円・42歳・1人。
// 医療271,400円／支援89,500円／介護80,700円／子ども9,600円／合計451,200円。
// 所得300万円を総所得金額等として直接入れる（給与収入からの換算ではない）。
const t1 = Engine.compute(data, { roundingUnit: 100 }, {
  members: [M(42, 3000000, { earner: true })],
  householdType: 'normal',
});
check('草加 計算例 医療分', t1.components.medical, 271400);
check('草加 計算例 支援分', t1.components.support, 89500);
check('草加 計算例 介護分', t1.components.care, 80700);
check('草加 計算例 子ども分', t1.components.child, 9600);
check('草加 計算例 合計', t1.total, 451200);

// 早見表（二次情報・1人世帯）: 年収200〜800万円×2列（40歳未満／40〜64歳）。
// 給与収入→給与所得は Engine.salaryIncome（令和7年分）で換算する。
const hayamiSingle = [
  // [給与収入, 1人40歳未満, 1人40〜64歳]
  [2000000, 169000, 207400],
  [3000000, 253000, 309000],
  [4000000, 341700, 416400],
  [5000000, 437600, 532400],
  [6000000, 533500, 648500],
  [8000000, 742200, 901000],
];
hayamiSingle.forEach(([revenue, w18, w40]) => {
  const income = Engine.salaryIncome(revenue);
  const single = (age) => Engine.compute(data, { roundingUnit: 100 }, {
    members: [M(age, income, { earner: true })],
    householdType: 'normal',
  }).total;
  check(`草加 早見表（1人） 給与${revenue / 10000}万円 40歳未満`, single(30), w18);
  check(`草加 早見表（1人） 給与${revenue / 10000}万円 40〜64歳`, single(45), w40);
});

// 早見表（二次情報・夫婦）: 配偶者は収入なし。夫婦とも40歳未満。
const hayamiCouple = [
  // [給与収入, 夫婦]
  [2000000, 206600],
  [3000000, 315500],
  [4000000, 404200],
  [5000000, 500100],
  [6000000, 596000],
  [8000000, 804700],
];
hayamiCouple.forEach(([revenue, want]) => {
  const income = Engine.salaryIncome(revenue);
  const t = Engine.compute(data, { roundingUnit: 100 }, {
    members: [M(30, income, { earner: true }), M(30, 0)],
    householdType: 'normal',
  });
  check(`草加 早見表（夫婦） 給与${revenue / 10000}万円`, t.total, want);
});

// 早見表（二次情報・夫婦＋子1人）: 子は小学生〜高校生（10歳で代表）。
// 子の均等割は18歳未満全額減額、所得割は子に所得がないため0円。
const hayamiFamily = [
  // [給与収入, 夫婦＋子1人]
  [2000000, 199300],
  [3000000, 339000],
  [4000000, 464800],
  [5000000, 560700],
  [6000000, 656600],
  [8000000, 865300],
];
hayamiFamily.forEach(([revenue, want]) => {
  const income = Engine.salaryIncome(revenue);
  const t = Engine.compute(data, { roundingUnit: 100 }, {
    members: [M(30, income, { earner: true }), M(30, 0), M(10, 0)],
    householdType: 'normal',
  });
  check(`草加 早見表（夫婦＋子1人） 給与${revenue / 10000}万円`, t.total, want);
});

// 追加（二次情報の本文）: 夫婦とも40〜64歳・年収400万円＝494,900円、
// 子1人を加えて555,500円。
const t40 = Engine.compute(data, { roundingUnit: 100 }, {
  members: [M(45, Engine.salaryIncome(4000000), { earner: true }), M(45, 0)],
  householdType: 'normal',
});
check('草加 夫婦40〜64歳 給与400万円', t40.total, 494900);
const t40f = Engine.compute(data, { roundingUnit: 100 }, {
  members: [M(45, Engine.salaryIncome(4000000), { earner: true }), M(45, 0), M(10, 0)],
  householdType: 'normal',
});
check('草加 夫婦＋子1人40〜64歳 給与400万円', t40f.total, 555500);

console.log(`\n草加: pass=${pass} fail=${fail}`);
process.exit(fail ? 1 : 0);
