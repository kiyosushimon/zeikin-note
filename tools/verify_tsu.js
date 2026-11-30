// 津市 国保照合
// 出典: 津市公式「国民健康保険料」—「保険料の計算例（令和8年度分）」計算例（1）・（2）
//   https://www.info.city.tsu.mie.jp/www/contents/1001000008308/index.html
// 料率は同ページの「令和8年度保険料率」で確認（医療8.0%/29,100円/21,600円、
// 支援2.9%/10,500円/7,600円、介護2.9%/12,500円/6,000円、
// 子ども0.26%/1,102円＋18歳以上89円/727円、限度額67万/26万/17万/3万円）。
// 端数: 区分ごとに10円未満切捨て（市公式ページの計算例に明記）。
// 所得割は世帯合算（加入者ごとの基準総所得金額を合算してから料率を掛ける。
// levy_aggregation: household）。基礎額の千円未満切捨ての有無は公式資料で
// 未確認のため、エンジンは切捨てなしで計算する。
// 収入→所得の換算はエンジンの換算表（令和7年分。給与所得控除の最低保障
// 65万円、年金控除110万円）で再現し、端から端まで照合する。
// 公式計算例の給与所得（125万円→60万円、120万円→55万円、550万円→396万円）
// はエンジンの salaryIncome と一致する。
// 参考チェック（kokuhoryo.jp の早見表）は二次情報のため照合ケースに数えない。
// 特定世帯のチェックは派生（公式の公表数値ではない）。
const fs = require('fs');
const path = require('path');
const Engine = require('../js/kokuho-engine.js');
const data = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'kokuho', 'tsu.json'), 'utf8'));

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

// 計算例（1）: 世帯主72歳・年金収入250万円（年金所得140万円）、妻63歳・
// 給与収入125万円（給与所得60万円）。軽減なし。基準総所得は97万円＋17万円。
const t1 = Engine.compute(data, { roundingUnit: 10 }, {
  members: [
    M(72, Engine.pensionIncome(2500000, 72), { judgement: 1250000, earner: true }),
    M(63, Engine.salaryIncome(1250000), { earner: true }),
  ],
  householdType: 'normal',
});
check('津 計算例(1) 医療分', t1.components.medical, 171000);
check('津 計算例(1) 支援分', t1.components.support, 61660);
check('津 計算例(1) 介護分', t1.components.care, 23430);
check('津 計算例(1) 子ども分', t1.components.child, 6070);
check('津 計算例(1) 合計', t1.total, 262160);

// 計算例（2）: 世帯主48歳・給与収入550万円（給与所得396万円）、妻46歳・
// 給与収入120万円（給与所得55万円）、子19歳・子16歳・所得なし。軽減なし。
// 基準総所得は353万円＋12万円。子ども分は子2（16歳）の均等割1,102円を
// 全額減額し、18歳以上均等割は89円×3人。
const t2 = Engine.compute(data, { roundingUnit: 10 }, {
  members: [
    M(48, Engine.salaryIncome(5500000), { earner: true }),
    M(46, Engine.salaryIncome(1200000), { earner: true }),
    M(19, 0),
    M(16, 0),
  ],
  householdType: 'normal',
});
check('津 計算例(2) 医療分', t2.components.medical, 430000);
check('津 計算例(2) 支援分', t2.components.support, 155450);
check('津 計算例(2) 介護分', t2.components.care, 136850);
check('津 計算例(2) 子ども分', t2.components.child, 13790);
check('津 計算例(2) 合計', t2.total, 736090);

console.log(`\n津 公式計算例: pass=${pass} fail=${fail}`);

// ---- 参考チェック（二次情報 kokuhoryo.jp 津市ページの早見表。照合に数えない） ----
let rpass = 0, rfail = 0;
function rcheck(name, got, want) {
  if (got === want) { rpass++; console.log(`OK [参考] ${name}: ${got}`); }
  else { rfail++; console.log(`NG [参考] ${name}: got ${got}, want ${want}`); }
}
function meyasu(revenue, age) {
  return Engine.compute(data, { roundingUnit: 10 }, {
    members: [M(age, Engine.salaryIncome(revenue), { earner: true })],
    householdType: 'normal',
  }).total;
}
rcheck('津 早見表 単身20〜39歳 給与300万円', meyasu(3000000, 30), 248160);
rcheck('津 早見表 単身20〜39歳 給与400万円', meyasu(4000000, 30), 330740);
rcheck('津 早見表 単身20〜39歳 給与500万円', meyasu(5000000, 30), 420020);
rcheck('津 早見表 単身40〜64歳 給与300万円', meyasu(3000000, 45), 312770);
rcheck('津 早見表 単身40〜64歳 給与500万円', meyasu(5000000, 45), 529290);

// 夫婦・40〜64歳（2人とも45歳）・収入は1人のみ
function couple(revenue) {
  return Engine.compute(data, { roundingUnit: 10 }, {
    members: [
      M(45, Engine.salaryIncome(revenue), { earner: true }),
      M(45, 0),
    ],
    householdType: 'normal',
  }).total;
}
rcheck('津 早見表 夫婦40〜64歳 給与500万円', couple(5000000), 582580);

// 夫婦＋子2人（45歳・45歳・10歳・5歳）・収入は1人のみ
function family(revenue) {
  return Engine.compute(data, { roundingUnit: 10 }, {
    members: [
      M(45, Engine.salaryIncome(revenue), { earner: true }),
      M(45, 0),
      M(10, 0),
      M(5, 0, { preschool: true }),
    ],
    householdType: 'normal',
  }).total;
}
rcheck('津 早見表 夫婦＋子2人 収入なし', family(0), 60560);
rcheck('津 早見表 夫婦＋子2人 給与150万円', family(1500000), 159990);
rcheck('津 早見表 夫婦＋子2人 給与200万円', family(2000000), 226070);
rcheck('津 早見表 夫婦＋子2人 給与500万円', family(5000000), 641980);

// 単身・65〜74歳・年金収入200万円（2割軽減）
const tp = Engine.compute(data, { roundingUnit: 10 }, {
  members: [M(70, Engine.pensionIncome(2000000, 70), { judgement: 750000, earner: true })],
  householdType: 'normal',
});
rcheck('津 早見表 単身65〜74歳 年金200万円', tp.total, 109020);

console.log(`津 参考（早見表）: pass=${rpass} fail=${rfail}`);

// ---- 派生チェック（公式の公表数値ではない）: 単身70歳・年金収入300万円・特定世帯。
// 判定所得175万円のため軽減なし。平等割は医療10,800円・支援3,800円・
// 介護6,000円（対象外のため通常額）。子ども分は727円の2分の1＝363.5円で
// 計算（円単位の端数処理は未確認。区分の10円未満切捨てで吸収される）。
const t3 = Engine.compute(data, { roundingUnit: 10 }, {
  members: [M(70, Engine.pensionIncome(3000000, 70), { judgement: 1750000, earner: true })],
  householdType: 'tokutei',
});
check('津 特定世帯(派生) 医療分', t3.components.medical, 157500);
check('津 特定世帯(派生) 支援分', t3.components.support, 56930);
check('津 特定世帯(派生) 介護分', t3.components.care, 0);
check('津 特定世帯(派生) 子ども分', t3.components.child, 5370);
check('津 特定世帯(派生) 合計', t3.total, 219800);

console.log(`\n津 合計: pass=${pass} fail=${fail} (参考: pass=${rpass} fail=${rfail})`);
process.exit(fail || rfail ? 1 : 0);
