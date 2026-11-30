// 函館市 国保照合（照合前：公式の計算例・目安表・試算システムが見つかっていないため）
// 料率: 函館市公式「こくほ：保険料の料率」
//   https://www.city.hakodate.hokkaido.jp/docs/2018053000036/
//   （更新日2026年6月1日。医療7.72%/28,930円/24,400円、支援2.23%/8,740円/7,370円、
//   介護1.96%/8,740円/5,880円、子ども0.29%/1,000円＋18歳以上100円/1,000円、
//   限度額67万/26万/17万/3万円。18歳未満の子ども分均等割は全額軽減と明記）
// 再現源は二次情報：kokuhoryo.jp「函館市の国民健康保険料」
//   https://kokuhoryo.jp/city/hakodate/
//   （更新日2026-10-17。早見表は1円単位）
// 二次情報のため照合源には使わず、status は「照合前」のまま。
// 端数: 区分ごとの端数処理は市公式ページに記載がなく未確認。二次情報の
// 早見表は1円単位で全件再現できるため floor_1yen としているが、公式確認では
// ない（JSON の rounding.status は unconfirmed）。
// 注意：別の二次情報 taishokushiori.com は単身・給与300万円を234,200円としており、
// 区分ごと100円未満切捨てとも一致する。2つの二次情報が食い違うため、
// 端数処理は公式確認が取れるまで未確認のままにする。
// 算定基礎額の千円未満切捨ても未確認のため base_floor_unit は未設定。
// 所得割の算定方式は市公式ページの式（加入者ごとの所得−基礎控除43万円×率）
// に従いエンジン既定（加入者ごと）で実装。特定世帯・特定継続世帯の
// 平等割額は市公式ページに記載がなく、JSON には入れていない。
const fs = require('fs');
const path = require('path');
const Engine = require('../js/kokuho-engine.js');
const data = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'kokuho', 'hakodate.json'), 'utf8'));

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

// ---------- 二次情報（kokuhoryo.jp）の早見表の再現確認（参考値） ----------
// 給与収入のみの世帯。合計のみの再現確認。
function salaryTotal(revenue, age) {
  return Engine.compute(data, { roundingUnit: 1 }, {
    members: [M(age, Engine.salaryIncome(revenue), { earner: true })],
    householdType: 'normal',
  }).total;
}
check('函館 早見表(参考) 単身20〜39歳 給与300万円', salaryTotal(3000000, 30), 234356);
check('函館 早見表(参考) 単身40〜64歳 給与300万円', salaryTotal(3000000, 45), 280140);

// 夫婦40〜64歳（45歳・45歳）。収入は1人のみ。
check('函館 早見表(参考) 夫婦40〜64歳 給与300万円', Engine.compute(data, { roundingUnit: 1 }, {
  members: [
    M(45, Engine.salaryIncome(3000000), { earner: true }),
    M(45, 0),
  ],
  householdType: 'normal',
}).total, 327650);

// 夫婦＋子2人（45歳・45歳・10歳・5歳。5歳は未就学児）。収入は夫のみ。
check('函館 早見表(参考) 夫婦＋子2人 給与500万円', Engine.compute(data, { roundingUnit: 1 }, {
  members: [
    M(45, Engine.salaryIncome(5000000), { earner: true }),
    M(45, 0),
    M(10, 0),
    M(5, 0, { preschool: true }),
  ],
  householdType: 'normal',
}).total, 572035);

// 年金収入（65歳以上・計算は70歳）。判定所得は年金所得−15万円。
const pension = Engine.pensionIncome(2000000, 70);
check('函館 早見表(参考) 年金単身 年金200万円', Engine.compute(data, { roundingUnit: 1 }, {
  members: [M(70, pension, { judgement: Math.max(0, pension - 150000), earner: true })],
  householdType: 'normal',
}).total, 105360);

console.log(`\n函館: pass=${pass} fail=${fail}`);
process.exit(fail ? 1 : 0);
