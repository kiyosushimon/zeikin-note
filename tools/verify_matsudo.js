// 松戸市 国保照合
// 出典1: 松戸市公式「国民健康保険料の計算方法」— 計算例（5人世帯）
//   https://www.city.matsudo.chiba.jp/kurashi/hoken_nenkin/kokuho/ryounosantei/hoken.html
//   （賦課限度額・計算例・未就学児の均等割5割軽減・子ども分18歳未満の全額軽減）
// 出典2: 市公式「令和8年度 松戸市国民健康保険料早見表（総所得等・給与収入）」PDF
//   https://www.city.matsudo.chiba.jp/kurashi/hoken_nenkin/kokuho/ryounosantei/ryouhayamihyou.files/R8-sousyotoku-kyuuyo.pdf
//   ※早見表は軽減措置を考慮しない金額のため、判定所得を大きくして軽減なしで照合する。
// 端数: 区分ごとに10円未満切捨て（計算例に「（10円未満切り捨て）」と明記）。
// 所得割は加入者ごとに10円未満切捨て（計算例の子ども分所得割は世帯主7,905円→
// 7,900円と表示され、早見表の全行でも一致）。
// 子ども分均等割1,860円は18歳未満は全額軽減、18歳以上均等割140円は18歳以上の
// 加入者1人ごとに加算。平等割は医療分のみ。
// 特定世帯の平等割額（9,000円・13,500円）は平成25年の条例改正の2分の1・
// 4分の1の仕組みから現行の平等割18,000円に同率を適用した算出値で、市公式の
// 軽減ページでの直接確認は未実施。派生チェックとして分離する。
const fs = require('fs');
const path = require('path');
const Engine = require('../js/kokuho-engine.js');
const data = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'kokuho', 'matsudo.json'), 'utf8'));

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

// 計算例（公式）: 40歳以上65歳未満の世帯主（総所得298万円）と配偶者（0円）、
// 10歳の子、5歳の子（未就学児）、71歳の親（総所得113万円）の5人世帯。
// 医療387,150円／支援160,450円／介護93,630円／子ども16,070円／合計657,300円。
const t1 = Engine.compute(data, { roundingUnit: 10 }, {
  members: [
    M(45, 2980000, { earner: true }),
    M(43, 0),
    M(10, 0),
    M(5, 0, { preschool: true }),
    M(71, 1130000),
  ],
  householdType: 'normal',
});
check('松戸 計算例 医療分', t1.components.medical, 387150);
check('松戸 計算例 支援分', t1.components.support, 160450);
check('松戸 計算例 介護分', t1.components.care, 93630);
check('松戸 計算例 子ども分', t1.components.child, 16070);
check('松戸 計算例 合計', t1.total, 657300);

// 早見表（給与収入のみ・軽減なし）: 48行×2列。給与収入→給与所得は
// Engine.salaryIncome（令和7年分）で換算し、表の「総所得」欄と一致する。
// 1人世帯は30歳（18〜39歳欄）・45歳（40〜64歳欄）。判定所得を大きくして
// 軽減を無効化する。
const NO_RED = 999999999;
const hayamiKyuuyo = [
  // [給与収入, 1人40〜64歳, 1人18〜39歳]
  [1080000, 80000, 62000],
  [1200000, 95650, 74940],
  [1400000, 121750, 96520],
  [1600000, 147850, 118100],
  [1800000, 173950, 139680],
  [2000000, 196120, 158010],
  [2200000, 214390, 173120],
  [2400000, 232670, 188230],
  [2600000, 250940, 203340],
  [2800000, 269220, 218450],
  [3000000, 287470, 233540],
  [3200000, 305740, 248650],
  [3400000, 324020, 263760],
  [3600000, 342290, 278870],
  [3800000, 363170, 296130],
  [4000000, 384040, 313390],
  [4200000, 404920, 330650],
  [4400000, 425820, 347930],
  [4600000, 446690, 365190],
  [4800000, 467570, 382450],
  [5000000, 488440, 399710],
  [5200000, 509320, 416970],
  [5400000, 530220, 434250],
  [5600000, 551090, 451510],
  [5800000, 571970, 468770],
  [6000000, 592840, 486030],
  [6200000, 613720, 503290],
  [6400000, 634620, 520570],
  [6600000, 655490, 537830],
  [6800000, 678970, 557240],
  [7000000, 702470, 576670],
  [7200000, 725970, 596100],
  [7400000, 749440, 615510],
  [7600000, 772940, 634940],
  [7800000, 796420, 654350],
  [8000000, 819920, 673780],
  [8200000, 843420, 693210],
  [8400000, 866890, 712620],
  [8600000, 891700, 733130],
  [8800000, 917800, 754710],
  [9000000, 943900, 776290],
  [9200000, 967870, 797870],
  [9400000, 989450, 819450],
  [9600000, 1011030, 841030],
  [9800000, 1032610, 862610],
  [10000000, 1054190, 884190],
  [11000000, 1128720, 958720],
  [12000000, 1130000, 960000],
];
hayamiKyuuyo.forEach(([revenue, w40, w18]) => {
  const income = Engine.salaryIncome(revenue);
  const single = (age) => Engine.compute(data, { roundingUnit: 10 }, {
    members: [M(age, income, { judgement: NO_RED, earner: true })],
    householdType: 'normal',
  }).total;
  check(`松戸 早見表（給与） 給与${revenue / 10000}万円 1人40〜64歳`, single(45), w40);
  check(`松戸 早見表（給与） 給与${revenue / 10000}万円 1人18〜39歳`, single(30), w18);
});

// 早見表（総所得等・軽減なし）: 11行×2列を抜粋。総所得をそのまま所得として入れ、
// 判定所得を大きくして軽減を無効化する。
const hayamiSoushotoku = [
  // [総所得金額等, 1人40〜64歳, 1人18〜39歳]
  [430000, 80000, 62000],
  [1000000, 154370, 123490],
  [2000000, 284870, 231390],
  [3000000, 415370, 339290],
  [4000000, 545870, 447190],
  [5000000, 676370, 555090],
  [6000000, 806870, 662990],
  [7000000, 937370, 770890],
  [8000000, 1048790, 878790],
  [9000000, 1128560, 958560],
  [9600000, 1130000, 960000],
];
hayamiSoushotoku.forEach(([income, w40, w18]) => {
  const single = (age) => Engine.compute(data, { roundingUnit: 10 }, {
    members: [M(age, income, { judgement: NO_RED, earner: true })],
    householdType: 'normal',
  }).total;
  check(`松戸 早見表（総所得） 所得${income / 10000}万円 1人40〜64歳`, single(45), w40);
  check(`松戸 早見表（総所得） 所得${income / 10000}万円 1人18〜39歳`, single(30), w18);
});

// 派生チェック（公式の公表数値ではない）: 70歳単身・所得なし・7割軽減・特定世帯。
// 医療分は均等割27,000円→7割軽減で8,100円、平等割は特定世帯で9,000円→
// 7割軽減で2,700円、合計10,800円。支援4,500円／介護0円／子ども600円／
// 合計15,900円。
const t2 = Engine.compute(data, { roundingUnit: 10 }, {
  members: [M(70, 0)],
  householdType: 'tokutei',
});
check('松戸 特定世帯(派生) 医療分', t2.components.medical, 10800);
check('松戸 特定世帯(派生) 支援分', t2.components.support, 4500);
check('松戸 特定世帯(派生) 介護分', t2.components.care, 0);
check('松戸 特定世帯(派生) 子ども分', t2.components.child, 600);
check('松戸 特定世帯(派生) 合計', t2.total, 15900);

console.log(`\n松戸: pass=${pass} fail=${fail}`);
process.exit(fail ? 1 : 0);
