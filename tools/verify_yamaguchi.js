// 山口市 国保照合（照合前：公式の計算例・目安表・試算システムが見つかっていないため）
// 料率: 山口市公式「令和8年度 福祉の手びき」PDF p.53「国民健康保険保険料及び任意給付等一覧」
//   https://www.city.yamaguchi.lg.jp/uploaded/attachment/122921.pdf
//   （医療 9.3%/24,600/23,000/67万円、支援 3.0%/8,200/7,400/26万円、
//    介護 3.1%/9,200/6,100/17万円、子ども 0.33%/1,040/900/3万円。
//    3方式、応能：応益 54：46、納期10期、軽減 7割・5割・2割）
// 軽減制度: 令和7年度第2回山口市国民健康保険運営協議会会議録（2026-02-05開催）
//   https://www.city.yamaguchi.lg.jp/uploaded/attachment/119723.pdf
//   （低所得世帯軽減、未就学児の均等割5割軽減、特定世帯の平等割5年間2分の1・その後3年間4分の1軽減、
//    旧被扶養者減免、非自発的失業者軽減）
// 再現源は二次情報：taishokushiori.com「国民健康保険料が安い自治体・高い自治体」
//   https://taishokushiori.com/kokuho-hikaku/
// 早見表は区分ごと10円未満切捨てで全件一致するが、
// 二次情報のため照合源には使わず、status は「照合前」のまま。
// 端数: 区分ごとの端数処理は市公式資料に記載がなく未確認。二次情報の
// 単身3ケースは区分ごと10円未満切捨てで全件再現できるため floor_10yen
// としているが、公式確認ではない（JSON の rounding.status は unconfirmed）。
// 算定基礎額の千円未満切捨ても未確認のため base_floor_unit は未設定。
// 特定世帯: 対象区分の限定が会議録にないため per_household_fixed には入れず、
// エンジンの一般則（全区分の平等割を0.5／0.75倍）で計算している。
//
// A節は二次情報の単身早見表の再現確認（参考値）。
// B節は特定世帯の派生チェック（エンジンの一般則が会議録の定めと一致することの確認）。
// C節は代表ケースのエンジン期待値の表示のみ（公式照合が可能になったときの比較用）。
const fs = require('fs');
const path = require('path');
const Engine = require('../js/kokuho-engine.js');
const data = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'kokuho', 'yamaguchi.json'), 'utf8'));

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
// 給与収入のみの世帯。合計のみの再現確認。区分ごと10円未満切捨て。
function salaryTotal(revenue, age) {
  return Engine.compute(data, { roundingUnit: 10 }, {
    members: [M(age, Engine.salaryIncome(revenue), { earner: true })],
    householdType: 'normal',
  }).total;
}
// 40歳未満（介護分なし）。出典: taishokushiori.com「国民健康保険料が安い自治体・高い自治体」の山口市欄
[[3000000, 265950], [4000000, 359410], [5000000, 460450]].forEach(([rev, want]) => {
  check(`山口 二次情報(参考) 単身40歳未満 給与${rev / 10000}万円`, salaryTotal(rev, 30), want);
});

// ---------- B. 特定世帯・特定継続世帯の派生チェック ----------
// 単身70歳・所得0円・軽減なし。会議録の定めから導かれる平等割額は
// 医療23,000→11,500円／支援7,400→3,700円／子ども900→450円（特定世帯）、
// 医療23,000→17,250円／支援7,400→5,550円／子ども900→675円（特定継続世帯）。
// 介護分は対象年齢外。端数処理の影響を除くため roundingUnit: 1 で計算する。
function single70(householdType) {
  return Engine.compute(data, { roundingUnit: 1 }, {
    members: [M(70, 0, { judgement: 2000000, earner: true })],
    householdType,
  });
}
const tn = single70('normal');
check('山口 特定世帯(比較用・通常) 医療分', tn.components.medical, 47600);
check('山口 特定世帯(比較用・通常) 支援分', tn.components.support, 15600);
check('山口 特定世帯(比較用・通常) 子ども分', tn.components.child, 1940);
const tt = single70('tokutei');
check('山口 特定世帯 医療分', tt.components.medical, 36100);
check('山口 特定世帯 支援分', tt.components.support, 11900);
check('山口 特定世帯 子ども分', tt.components.child, 1490);
check('山口 特定世帯 合計', tt.total, 49490);
const tk = single70('tokutei_keizoku');
check('山口 特定継続世帯 医療分', tk.components.medical, 41850);
check('山口 特定継続世帯 支援分', tk.components.support, 13750);
check('山口 特定継続世帯 子ども分', tk.components.child, 1715);
check('山口 特定継続世帯 合計', tk.total, 57315);

// ---------- C. 代表ケースのエンジン期待値（表示のみ。公式照合が可能になったときの比較用） ----------
// 区分ごと10円未満切捨て（floor_10yen・status unconfirmed の仮定）。
function ref(label, members) {
  const r = Engine.compute(data, { roundingUnit: 10 }, { members, householdType: 'normal' });
  console.log(`参考 山口 ${label}: 合計 ${r.total}（医療 ${r.components.medical}／支援 ${r.components.support}／介護 ${r.components.care}／子ども ${r.components.child}、軽減 ${Math.round(r.reductionRate * 100)}%）`);
}
ref('単身40歳・給与収入300万円', [M(40, Engine.salaryIncome(3000000), { earner: true })]);
ref('夫45歳・給与収入400万円＋妻42歳＋子10歳', [M(45, Engine.salaryIncome(4000000), { earner: true }), M(42, 0), M(10, 0)]);
ref('夫45歳・給与収入400万円＋妻42歳・給与収入150万円＋子10歳', [M(45, Engine.salaryIncome(4000000), { earner: true }), M(42, Engine.salaryIncome(1500000), { earner: true }), M(10, 0)]);
ref('夫婦＋子2人（45歳・45歳・10歳・5歳未就学）・夫の給与収入300万円', [M(45, Engine.salaryIncome(3000000), { earner: true }), M(45, 0), M(10, 0), M(5, 0, { preschool: true })]);
ref('単身45歳・給与収入150万円（2割軽減）', [M(45, Engine.salaryIncome(1500000), { earner: true })]);

console.log(`\n山口: pass=${pass} fail=${fail}`);
process.exit(fail ? 1 : 0);
