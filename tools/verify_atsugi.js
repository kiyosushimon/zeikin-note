// 厚木市 国保照合
// 出典1: 厚木市公式『令和8年度所得別年間国民健康保険料額の目安表』
//   https://www.city.atsugi.kanagawa.jp/material/files/group/21/meyasu5.pdf
//   （料率表・所得別年間保険料額の目安表33セル。前年所得金額11行×
//    被保険者数1〜3人。表の見方: 被保険者数2人目までは介護第2号被保険者
//    該当（40〜64歳）、3人目は介護非該当、世帯内で所得がある被保険者は
//    1人、軽減賦課を考慮）
// 出典2: 厚木市公式『令和8年度厚木市国民健康保険料計算シート』
//   https://www.city.atsugi.kanagawa.jp/material/files/group/21/keisan2.pdf
//   （算出方法・表1 軽減割合確認表・表2 軽減額確認表24値・未就学児／
//    18歳未満の注記・月割りと納付回数の注記）
// 出典3: 神奈川県公式「令和8年度 神奈川県内の市町村における国民健康保険料
//   （税）率等の状況」PDF（厚木市は13番目の行）
//   https://www.pref.kanagawa.jp/documents/23428/hokennryouritu.pdf
//   （料率・賦課限度額は出典1と同値）
// 出典4: 厚木市公式 令和7年度第1回国民健康保険運営協議会資料1
//   https://www.city.atsugi.kanagawa.jp/material/files/group/21/R7-1kaigishiryou.pdf
//   （料率表の特定世帯・特定継続世帯平等割額。医療分11,788円・17,682円／
//    後期分4,069円・6,104円が現行の平等割額の2分の1・4分の3（1円未満
//    切上げ）と一致し、特定世帯軽減が医療分・後期分の平等割のみに適用
//    されることを確認。介護分・子ども分には特定世帯額の記載なし）
// 出典5: 厚木市公式 厚木市国民健康保険条例の一部を改正する条例（案）の概要
//   https://www.city.atsugi.kanagawa.jp/material/files/group/5/0129_kokuho.pdf
//   （軽減判定基準額の令和8年度値・賦課限度額の引上げ・算出方法の式）
// 出典6: 厚木市公式 令和8年度第1回国民健康保険運営協議会会議録
//   https://www.city.atsugi.kanagawa.jp/shiseijoho/shingikai_iinkai/2/3/52944.html
//   （令和8年5月21日開催、案件1「令和8年度厚木市国民健康保険の保険料率等
//    について」了承。答申書は5月25日に市長へ提出。市から5月下旬中に告示予定）
// 端数: 区分ごとに100円未満切捨て（目安表33セルの再計算で確定。条例本文での
// 条文確認は未実施）。所得割は加入者ごとに算出（計算シートに「加入者ごとに
// 計算し、マイナスの場合は0円とする」と明記）。
// 軽減額は料額×軽減割合の1円未満切上げ（計算シート表2の24値で確認。子ども分
// 均等割は1,009円分と18歳以上均等割58円分を別々に切り上げて合算）。
// 目安表の3人世帯の3人目の年齢は明記がないため、18歳以上で介護非該当の70歳
// と置く（18歳以上・40〜64歳外の年齢なら同じ結果になることを確認済み）。
// 第1行（0〜43万円）は所得43万円で入力（0〜43万円の範囲内では所得割0円・
// 7割軽減で結果は同じ）。
const fs = require('fs');
const path = require('path');
const Engine = require('../js/kokuho-engine.js');
const data = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'kokuho', 'atsugi.json'), 'utf8'));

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

// モデルケース共通: 世帯内で所得がある被保険者は1人（世帯主）のみ。
// 1人・2人世帯は全員40〜64歳（介護第2号該当）。3人世帯は2人が40〜64歳、
// 3人目は18歳以上で介護非該当の70歳と置く。
function household(n, income) {
  const members = [M(45, income, { earner: true })];
  if (n >= 2) members.push(M(42, 0));
  if (n >= 3) members.push(M(70, 0));
  return { members, householdType: 'normal' };
}

// ---------- A. 市公式目安表33セル（前年所得金額11行×被保険者数1〜3人） ----------
const rows = [
  // [前年所得金額, 1人世帯, 2人世帯, 3人世帯]
  [430000, 25800, 40100, 51000],     // 0〜43万円・7割軽減
  [500000, 51000, 74500, 92900],     // 5割軽減
  [1000000, 132500, 129800, 148200], // 1人2割・2〜3人5割軽減
  [1500000, 205300, 225400, 254900], // 1人軽減なし・2〜3人2割軽減
  [2000000, 260600, 307600, 310100], // 1〜2人軽減なし・3人2割軽減
  [2500000, 316100, 363000, 399700], // 軽減なし
  [3000000, 371400, 418400, 455100],
  [3500000, 426900, 473800, 510500],
  [4000000, 482200, 529200, 565900],
  [4500000, 537700, 584600, 621300],
  [5000000, 593000, 640000, 676700],
];
rows.forEach(function (r) {
  const income = r[0];
  for (let n = 1; n <= 3; n++) {
    const t = Engine.compute(data, { roundingUnit: 100 }, household(n, income));
    check(`厚木 目安表 所得${income}円 ${n}人世帯 合計`, t.total, r[n]);
  }
});

// ---------- B. 市公式計算シート表2 軽減額24値（JSONの料額の照合） ----------
// 軽減額 = 料額×軽減割合の1円未満切上げ。子ども分均等割は1,009円分と
// 18歳以上均等割58円分を別々に切り上げて合算する。
function ceilYen(x) { return Math.ceil(x - 1e-9); }
const comp = data.rate_record.components;
const table2 = {
  // [軽減割合, 均等割1人当たり（医療・後期・介護・子ども）, 平等割1世帯当たり（同）]
  0.7: {
    perCapita: [18585, 6366, 7143, 748],
    perHousehold: [16777, 5747, 4851, 638],
  },
  0.5: {
    perCapita: [13275, 4547, 5102, 534],
    perHousehold: [11984, 4105, 3465, 456],
  },
  0.2: {
    perCapita: [5310, 1819, 2041, 214],
    perHousehold: [4794, 1642, 1386, 183],
  },
};
Object.keys(table2).forEach(function (rateKey) {
  const rate = parseFloat(rateKey);
  const want = table2[rateKey];
  const gotPc = [
    ceilYen(comp.medical.per_capita * rate),
    ceilYen(comp.support.per_capita * rate),
    ceilYen(comp.care.per_capita * rate),
    ceilYen(comp.child.per_capita * rate) + ceilYen(comp.child.per_capita_adult_addon * rate),
  ];
  const gotPh = [
    ceilYen(comp.medical.per_household * rate),
    ceilYen(comp.support.per_household * rate),
    ceilYen(comp.care.per_household * rate),
    ceilYen(comp.child.per_household * rate),
  ];
  gotPc.forEach(function (g, i) {
    check(`厚木 表2 軽減${rate * 10}割 均等割 ${['医療', '後期', '介護', '子ども'][i]}`, g, want.perCapita[i]);
  });
  gotPh.forEach(function (g, i) {
    check(`厚木 表2 軽減${rate * 10}割 平等割 ${['医療', '後期', '介護', '子ども'][i]}`, g, want.perHousehold[i]);
  });
});

// ---------- C. 構造チェック ----------
// 賦課限度額の合計は67万＋26万＋17万＋3万＝113万円。
check('厚木 賦課限度額合計',
  comp.medical.cap + comp.support.cap + comp.care.cap + comp.child.cap, 1130000);
// 特定世帯・特定継続世帯の平等割額は現行の平等割額の2分の1・4分の3
// （1円未満切上げ）。令和7年度資料1で制度を確認した上での算出値。
check('厚木 特定世帯 医療分平等割',
  comp.medical.per_household_fixed.tokutei, ceilYen(comp.medical.per_household * 0.5));
check('厚木 特定継続世帯 医療分平等割',
  comp.medical.per_household_fixed.keizoku, ceilYen(comp.medical.per_household * 0.75));
check('厚木 特定世帯 支援分平等割',
  comp.support.per_household_fixed.tokutei, ceilYen(comp.support.per_household * 0.5));
check('厚木 特定継続世帯 支援分平等割',
  comp.support.per_household_fixed.keizoku, ceilYen(comp.support.per_household * 0.75));
// 介護分・子ども分は特定世帯の軽減なし（通常額と同額）。
check('厚木 特定世帯 介護分平等割＝通常額',
  comp.care.per_household_fixed.tokutei, comp.care.per_household);
check('厚木 特定世帯 子ども分平等割＝通常額',
  comp.child.per_household_fixed.tokutei, comp.child.per_household);

console.log(`\n厚木: pass=${pass} fail=${fail}`);
process.exit(fail ? 1 : 0);
