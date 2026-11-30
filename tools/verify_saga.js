// 佐賀市 国保照合
// 出典: 佐賀市公式「令和8年度国民健康保険税の算出方法について」
//   https://www.city.saga.lg.jp/kenko-fukushi/hoken-nenkin/1/4/7570.html
// 料率は同ページの料率表で確認（医療9.2%/30,500円/32,500円、
// 支援2.7%/10,000円/8,800円、介護2.1%/10,700円/5,500円、
// 子ども0.2%/1,000円/600円、限度額67万/26万/17万/3万円）。
// 子ども分の均等割は一律1,000円で、18歳以上被保険者均等割の加算は
// 公式の料率表にない。高校生世代以下の均等割は10割軽減。
// 端数: 区分ごとに100円未満切捨て（kokuhoryo.jp の「計算の細かい決まり」
// による二次情報。市公式ページ・条例での確認は未実施）。
// 所得割は被保険者ごとに算出して世帯で合計（市公式ページに明記。
// levy_aggregation はエンジン既定の加入者ごと）。
// 市公式ページに計算例・目安表がないため公式照合は未実施で「照合前」。
// 以下のチェックはすべて参考チェック（二次情報 kokuhoryo.jp
// https://kokuhoryo.jp/city/saga/ の早見表の再現。照合ケースに数えない）。
// kokuhoryo.jp は「公式の計算例と一致を確認済み」と表示しているが、
// その計算例の所在は市公式ページ上で確認できていない。
// 収入→所得の換算はエンジンの換算表（令和7年分。給与所得控除の最低保障
// 65万円、年金控除110万円）で再現し、端から端まで確認する。
// 特定世帯のチェックは派生（公式の公表数値ではない）。
// 退職のしおりの佐賀市値（単身・40歳未満・給与300万円275,600円、
// 400万円365,200円、500万円462,000円）は kokuhoryo 値と一致。
const fs = require('fs');
const path = require('path');
const Engine = require('../js/kokuho-engine.js');
const data = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'kokuho', 'saga.json'), 'utf8'));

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

// ---- 参考チェック（二次情報 kokuhoryo.jp 佐賀市ページの早見表。照合に数えない） ----
let rpass = 0, rfail = 0;
function rcheck(name, got, want) {
  if (got === want) { rpass++; console.log(`OK [参考] ${name}: ${got}`); }
  else { rfail++; console.log(`NG [参考] ${name}: got ${got}, want ${want}`); }
}
function single(revenue, age) {
  return Engine.compute(data, { roundingUnit: 100 }, {
    members: [M(age, Engine.salaryIncome(revenue), { earner: true })],
    householdType: 'normal',
  }).total;
}
// 夫婦・40〜64歳（2人とも45歳）・収入は1人のみ
function couple(revenue) {
  return Engine.compute(data, { roundingUnit: 100 }, {
    members: [
      M(45, Engine.salaryIncome(revenue), { earner: true }),
      M(45, 0),
    ],
    householdType: 'normal',
  }).total;
}
// 夫婦＋子2人（45歳・45歳・10歳・5歳）・収入は1人のみ
function family(revenue) {
  return Engine.compute(data, { roundingUnit: 100 }, {
    members: [
      M(45, Engine.salaryIncome(revenue), { earner: true }),
      M(45, 0),
      M(10, 0),
      M(5, 0, { preschool: true }),
    ],
    householdType: 'normal',
  }).total;
}
// 年金・単身65〜74歳（70歳）。判定所得は年金所得から15万円控除。
function pensionSingle(revenue) {
  const inc = Engine.pensionIncome(revenue, 70);
  return Engine.compute(data, { roundingUnit: 100 }, {
    members: [M(70, inc, { judgement: inc - 150000, earner: true })],
    householdType: 'normal',
  }).total;
}
// 年金・夫婦65〜74歳（2人とも70歳）・年金は1人のみ
function pensionCouple(revenue) {
  const inc = Engine.pensionIncome(revenue, 70);
  return Engine.compute(data, { roundingUnit: 100 }, {
    members: [
      M(70, inc, { judgement: inc - 150000, earner: true }),
      M(70, 0),
    ],
    householdType: 'normal',
  }).total;
}

// 給与収入の早見表（12行×4列）
const salaryRows = [
  [0, 24900, 29700, 45300, 63500],
  [1000000, 24900, 29700, 45300, 63500],
  [1500000, 117400, 139100, 135300, 165700],
  [2000000, 190900, 225700, 247600, 232500],
  [2500000, 233200, 275400, 327600, 282100],
  [3000000, 275600, 325100, 377300, 395600],
  [4000000, 365200, 430300, 482500, 543300],
  [5000000, 462000, 543900, 596100, 656900],
  [6000000, 558800, 657500, 709700, 770500],
  [7000000, 660400, 776700, 828900, 889600],
  [8000000, 769300, 904500, 956700, 1017400],
  [10000000, 911300, 1081300, 1092300, 1107300],
];
for (const [rev, s20, s40, cp, fm] of salaryRows) {
  const label = rev === 0 ? '収入なし' : `給与${rev / 10000}万円`;
  rcheck(`佐賀 早見表 単身20〜39歳 ${label}`, single(rev, 30), s20);
  rcheck(`佐賀 早見表 単身40〜64歳 ${label}`, single(rev, 45), s40);
  rcheck(`佐賀 早見表 夫婦40〜64歳 ${label}`, couple(rev), cp);
  rcheck(`佐賀 早見表 夫婦＋子2人 ${label}`, family(rev), fm);
}

// 年金収入の早見表（10行×2列）
const pensionRows = [
  [1000000, 24900, 37300],
  [1200000, 24900, 37300],
  [1500000, 24900, 37300],
  [1800000, 74200, 94900],
  [2000000, 123500, 119100],
  [2200000, 147700, 143300],
  [2500000, 200600, 217200],
  [2800000, 236900, 253500],
  [3000000, 261100, 302600],
  [4000000, 360900, 402400],
];
for (const [rev, sg, cp] of pensionRows) {
  rcheck(`佐賀 早見表 単身65〜74歳 年金${rev / 10000}万円`, pensionSingle(rev), sg);
  rcheck(`佐賀 早見表 夫婦65〜74歳 年金${rev / 10000}万円`, pensionCouple(rev), cp);
}

console.log(`佐賀 参考（早見表）: pass=${rpass} fail=${rfail}`);

// ---- 派生チェック（公式の公表数値ではない）: 単身70歳・年金収入300万円・特定世帯。
// 判定所得175万円のため軽減なし。平等割は医療16,250円・支援4,400円・
// 介護5,500円（対象外のため通常額）。子ども分は300円。
const t1 = Engine.compute(data, { roundingUnit: 100 }, {
  members: [M(70, Engine.pensionIncome(3000000, 70), { judgement: 1750000, earner: true })],
  householdType: 'tokutei',
});
check('佐賀 特定世帯(派生) 医療分', t1.components.medical, 181900);
check('佐賀 特定世帯(派生) 支援分', t1.components.support, 54000);
check('佐賀 特定世帯(派生) 介護分', t1.components.care, 0);
check('佐賀 特定世帯(派生) 子ども分', t1.components.child, 4200);
check('佐賀 特定世帯(派生) 合計', t1.total, 240100);

console.log(`\n佐賀 合計: pass=${pass} fail=${fail} (参考: pass=${rpass} fail=${rfail})`);
process.exit(fail || rfail ? 1 : 0);
