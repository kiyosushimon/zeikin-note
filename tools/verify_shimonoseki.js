// 下関市 国保照合
// 出典1: 下関市公式「国民健康保険 保険料の算定方法」— 令和8年度料率表・軽減基準・未就学児軽減
//   https://www.city.shimonoseki.lg.jp/site/gyousei/4992.html
//   （医療 8.0%・25,000円・21,500円・67万円／介護 2.5%・9,100円・5,900円・17万円／
//    支援 2.7%・8,600円・7,400円・26万円／子ども 0.3%・1,023円（18歳以上均等割73円を含む）・
//    820円・3万円。軽減 7割・5割・2割の判定基準、未就学児の均等割半額軽減）
// 出典2: 下関市公式「国民健康保険料 Q＆A」Q.1 — 計算例（夫婦2人・ともに60歳）
//   https://www.city.shimonoseki.lg.jp/site/gyousei/4993.html
//   （夫の給与支払総額250万円→賦課所得額1,240,000円。医療170,700円／介護55,100円／
//    支援58,000円／子ども6,500円／合計290,300円。各区分に「（100円未満切捨て）」と明記）
// 出典3: 下関市国民健康保険条例（例規集）
//   https://www1.g-reiki.net/city.shimonoseki/reiki_honbun/r147RG00000421.html
//   （第12条・第21条：特定世帯の平等割2分の1・特定継続世帯4分の3。第37条の4：
//    保険料の確定金額に100円未満の端数があるときは切捨て。第37条の2：未就学児5割減額。
//    第37条：特例対象被保険者等（非自発的失業者）の給与所得30/100。第37条の3：産前産後減額。
//    第42条第1項第2号：旧被扶養者減免。ただし例規集の条文テキストは2025-11-13時点の
//    クロールで、軽減判定の5割・2割の係数が旧値（30.5万円・56万円）のため、現行の
//    市公式ページ（31万円・57万円）を正とする）
// 端数: 区分ごとに100円未満切捨て（Q&Aの計算例で確認。支援分58,080円→58,000円、
// 子ども分6,586円→6,500円で、合計だけの切捨てでは290,400円になり一致しない）。
// 所得割は被保険者ごとに算出（条例第11条・第20条）。所得割額の段階の端数処理は
// 公式計算例の所得割額が全て10円単位のため判別不能で、エンジンは1円単位（floor）で計算。
// 子ども分均等割1,023円は18歳以上均等割額73円を含むため、per_capita=950円＋
// per_capita_adult_addon=73円として、エンジンの子ども分18歳未満全額軽減で再現する。
// 特定世帯の平等割額（医療10,750円・16,125円／支援3,700円・5,550円）は現行の平等割額に
// 同率を適用した算出値で、市公式ページでの直接確認は未実施。派生チェックとして分離する。
// なお single_member_household の例外エントリは意図的に置いていない。エンジンはこの
// 例外があると per_household_fixed のない全区分の平等割を2分の1・4分の3にしてしまうが、
// 下関市条例第30条には介護分の特定世帯の定めがないため、医療分・支援分のみ
// per_household_fixed で実装する。派生ケースで介護分平等割が通常額のままであることも確認する。
const fs = require('fs');
const path = require('path');
const Engine = require('../js/kokuho-engine.js');
const data = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'kokuho', 'shimonoseki.json'), 'utf8'));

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

// 計算例（公式）: 夫婦2人（ともに60歳）、夫の給与支払総額250万円、妻の収入なし。
// 給与所得控除830,000円・基礎控除430,000円で賦課所得額1,240,000円。
// 医療170,700円／介護55,100円／支援58,000円／子ども6,500円／合計290,300円。
// 判定所得1,670,000円は2割軽減の基準（1,570,000円）を超えるため軽減なし。
const t1 = Engine.compute(data, { roundingUnit: 100 }, {
  members: [
    M(60, Engine.salaryIncome(2500000), { earner: true }),
    M(60, 0),
  ],
  householdType: 'normal',
});
check('下関 計算例 医療分', t1.components.medical, 170700);
check('下関 計算例 介護分', t1.components.care, 55100);
check('下関 計算例 支援分', t1.components.support, 58000);
check('下関 計算例 子ども分', t1.components.child, 6500);
check('下関 計算例 合計', t1.total, 290300);

// 派生チェック（公式の公表数値ではない）: 二次情報（taishokushiori.com
// 『国民健康保険料が安い自治体・高い自治体』記事の単身・40歳未満の年収300万円／
// 400万円／500万円）との再現確認。区分ごと100円未満切捨てで全件一致するが、
// 二次情報のため照合源には使わない。
// https://taishokushiori.com/kokuho-hikaku/
const NO_RED = 999999999;
const secondary = [
  // [給与収入, 単身40歳未満の年額]
  [3000000, 239200],
  [4000000, 320600],
  [5000000, 408600],
];
secondary.forEach(([revenue, want]) => {
  const income = Engine.salaryIncome(revenue);
  const got = Engine.compute(data, { roundingUnit: 100 }, {
    members: [M(30, income, { judgement: NO_RED, earner: true })],
    householdType: 'normal',
  }).total;
  check(`下関 派生（二次情報） 給与${revenue / 10000}万円 単身40歳未満`, got, want);
});

// 派生チェック（公式の公表数値ではない）: 70歳単身・所得なし・7割軽減・特定世帯。
// 医療分は均等割25,000円→7割軽減で7,500円、平等割は特定世帯で10,750円→
// 7割軽減で3,225円、合計10,725円→100円未満切捨てで10,700円。支援分は均等割
// 8,600円→7割軽減で2,580円、平等割は特定世帯で3,700円→7割軽減で1,110円、
// 合計3,690円→3,600円。介護0円。子ども分は均等割950円→7割軽減で285円＋
// 18歳以上均等割73円→7割軽減で21円（1円未満切上げ）＋平等割820円→7割軽減で
// 246円、合計552円→500円。合計14,800円。
const t2 = Engine.compute(data, { roundingUnit: 100 }, {
  members: [M(70, 0)],
  householdType: 'tokutei',
});
check('下関 特定世帯(派生) 医療分', t2.components.medical, 10700);
check('下関 特定世帯(派生) 支援分', t2.components.support, 3600);
check('下関 特定世帯(派生) 介護分', t2.components.care, 0);
check('下関 特定世帯(派生) 子ども分', t2.components.child, 500);
check('下関 特定世帯(派生) 合計', t2.total, 14800);

// 派生チェック（公式の公表数値ではない）: 60歳単身・所得なし・7割軽減・特定世帯。
// 介護分は条例第30条に特定世帯の定めがないため、平等割は通常額5,900円のまま。
// 均等割9,100円→7割軽減で2,730円、平等割5,900円→7割軽減で1,770円、合計4,500円。
// （もし介護分平等割が2分の1になっていれば3,600円・合計18,400円になるため、
// このケースで介護分平等割が減額されないことを確認する）
// 医療10,700円／支援3,600円／子ども500円は上記と同じ。合計19,300円。
const t3 = Engine.compute(data, { roundingUnit: 100 }, {
  members: [M(60, 0)],
  householdType: 'tokutei',
});
check('下関 特定世帯・介護分平等割(派生) 医療分', t3.components.medical, 10700);
check('下関 特定世帯・介護分平等割(派生) 支援分', t3.components.support, 3600);
check('下関 特定世帯・介護分平等割(派生) 介護分', t3.components.care, 4500);
check('下関 特定世帯・介護分平等割(派生) 子ども分', t3.components.child, 500);
check('下関 特定世帯・介護分平等割(派生) 合計', t3.total, 19300);

console.log(`\n下関: pass=${pass} fail=${fail}`);
process.exit(fail ? 1 : 0);
