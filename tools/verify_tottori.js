// 鳥取市 国保照合（照合前：公式の計算例は黒塗り画像で使えず、試算システムは未操作のため）
// 料率: 鳥取市公式「令和8年度国民健康保険料について」
//   https://www.city.tottori.lg.jp/page/31534.html（保険年金課、2026年6月11日更新）
//   （医療 6.5%/22,500/22,500/67万円、支援 2.7%/9,200/9,000/26万円、
//    介護 2.5%/9,600/7,100/17万円、子ども 0.28%/1,000＋100/1,000/3万円。最高113万円）
// 所得割の算定方式: 鳥取市国民健康保険条例施行規則の一部を改正する規則
//   （令和8年3月31日・市規則第23号）PDFの納付通知書説明文
//   https://www.city.tottori.lg.jp/uploaded/attachment/49471.pdf
//   （「被保険者ごとに医療分・支援分・介護分・子ども分を下記に記載した3項目に基づいて算出」）
// 特定世帯: 鳥取市公式「国民健康保険料の軽減・減免について」
//   https://www.city.tottori.lg.jp/page/4738.html
//   （特定世帯は医療分・支援分の平等割を5年間2分の1、その後3年間4分の1軽減。
//    介護分・子ども分は対象外と明記されているため、per_household_fixed には
//    介護分・子ども分の通常額と同額を入れて倍率適用を抑止している）
// 公式の計算例は画像（uploaded/image/12292.png）のみで、世帯構成と収入・所得の
// 記載は読めるが金額部分が黒塗りのため使用不可。市公式の試算システム
//   https://hscloud.sunnet.co.jp/kokuho_tottori_R8/（サンネット製、対話式）
// は子エージェントでは操作できないため、C節にエンジン期待値を記録し、
// 親エージェントが後で試算システムを操作して照合する。
// 再現源は二次情報：taishokushiori.com「国民健康保険料が安い自治体・高い自治体」
//   https://taishokushiori.com/kokuho-hikaku/
// 早見表は区分ごと100円未満切捨てで全件一致するが、
// 二次情報のため照合源には使わず、status は「照合前」のまま。
// 端数: 区分ごとの端数処理は市公式ページ・施行規則改正PDFに記載がなく未確認。
// 二次情報の単身3ケースは区分ごと100円未満切捨てで全件再現できるため floor_100yen
// としているが、公式確認ではない（JSON の rounding.status は unconfirmed）。
// 算定基礎額の千円未満切捨ても未確認のため base_floor_unit は未設定。
//
// A節は二次情報の単身早見表の再現確認（参考値）。
// B節は特定世帯の派生チェック（市公式ページの定めとエンジンの per_household_fixed が一致することの確認）。
// C節は公式試算システム照合用のエンジン期待値の表示のみ（合否に数えない）。
const fs = require('fs');
const path = require('path');
const Engine = require('../js/kokuho-engine.js');
const data = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'kokuho', 'tottori.json'), 'utf8'));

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

// ---------- A. 二次情報（taishokushiori）の単身早見表の再現確認（参考値） ----------
// 給与収入のみの世帯。合計のみの再現確認。区分ごと100円未満切捨て。
function salaryTotal(revenue, age) {
  return Engine.compute(data, { roundingUnit: 100 }, {
    members: [M(age, Engine.salaryIncome(revenue), { earner: true })],
    householdType: 'normal',
  }).total;
}
// 40歳未満（介護分なし）。出典: taishokushiori.com「国民健康保険料が安い自治体・高い自治体」の鳥取市欄
[[3000000, 215900], [4000000, 286100], [5000000, 361900]].forEach(([rev, want]) => {
  check(`鳥取 二次情報(参考) 単身40歳未満 給与${rev / 10000}万円`, salaryTotal(rev, 30), want);
});

// ---------- B. 特定世帯・特定継続世帯の派生チェック ----------
// 単身70歳・所得0円・軽減なし。市公式ページの定めから導かれる平等割額は
// 医療22,500→11,250円／支援9,000→4,500円（特定世帯）、
// 医療22,500→16,875円／支援9,000→6,750円（特定継続世帯）。
// 介護分（7,100円）・子ども分（1,000円）は対象外で通常額のまま。
// 端数処理の影響を除くため roundingUnit: 1 で計算する。
function single70(householdType) {
  return Engine.compute(data, { roundingUnit: 1 }, {
    members: [M(70, 0, { judgement: 2000000, earner: true })],
    householdType,
  });
}
const tn = single70('normal');
check('鳥取 特定世帯(比較用・通常) 医療分', tn.components.medical, 45000);
check('鳥取 特定世帯(比較用・通常) 支援分', tn.components.support, 18200);
check('鳥取 特定世帯(比較用・通常) 子ども分', tn.components.child, 2100);
const tt = single70('tokutei');
check('鳥取 特定世帯 医療分', tt.components.medical, 33750);
check('鳥取 特定世帯 支援分', tt.components.support, 13700);
check('鳥取 特定世帯 子ども分', tt.components.child, 2100);
check('鳥取 特定世帯 合計', tt.total, 49550);
const tk = single70('tokutei_keizoku');
check('鳥取 特定継続世帯 医療分', tk.components.medical, 39375);
check('鳥取 特定継続世帯 支援分', tk.components.support, 15950);
check('鳥取 特定継続世帯 子ども分', tk.components.child, 2100);
check('鳥取 特定継続世帯 合計', tk.total, 57425);

// ---------- C. 公式試算システム照合用のエンジン期待値（表示のみ。合否に数えない） ----------
// 試算システム: https://hscloud.sunnet.co.jp/kokuho_tottori_R8/（サンネット製、対話式）
// 親エージェントが試算システムに下記の世帯構成を入力し、表示される保険料と
// エンジン期待値（下記）を比較して照合する。区分ごと100円未満切捨て
// （floor_100yen・status unconfirmed の仮定）のため、試算結果と差が出た場合は
// 端数処理の仮定（100円未満切捨て）も疑うこと。
function ref(label, members) {
  const r = Engine.compute(data, { roundingUnit: 100 }, { members, householdType: 'normal' });
  console.log(`参考 鳥取 ${label}: 合計 ${r.total}（医療 ${r.components.medical}／支援 ${r.components.support}／介護 ${r.components.care}／子ども ${r.components.child}、軽減 ${Math.round(r.reductionRate * 100)}%）`);
}
ref('単身40歳・給与収入300万円', [M(40, Engine.salaryIncome(3000000), { earner: true })]);
ref('夫45歳・給与収入400万円＋妻42歳＋子10歳', [M(45, Engine.salaryIncome(4000000), { earner: true }), M(42, 0), M(10, 0)]);
ref('夫45歳・給与収入400万円＋妻42歳・給与収入150万円＋子10歳', [M(45, Engine.salaryIncome(4000000), { earner: true }), M(42, Engine.salaryIncome(1500000), { earner: true }), M(10, 0)]);
ref('夫婦＋子2人（45歳・45歳・10歳・5歳未就学）・夫の給与収入300万円', [M(45, Engine.salaryIncome(3000000), { earner: true }), M(45, 0), M(10, 0), M(5, 0, { preschool: true })]);
ref('単身45歳・給与収入150万円（2割軽減）', [M(45, Engine.salaryIncome(1500000), { earner: true })]);

console.log(`\n鳥取: pass=${pass} fail=${fail}`);
process.exit(fail ? 1 : 0);
