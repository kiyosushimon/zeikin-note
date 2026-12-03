// 座間市 国保照合（照合前）
// 出典1: 神奈川県公式「令和8年度 神奈川県内の市町村における国民健康保険料
//   （税）率等の状況」PDF（座間市は17番目の行）
//   https://www.pref.kanagawa.jp/documents/23428/hokennryouritu.pdf
//   （医療分 7.50%・46,700円・67万円／支援分 2.90%・17,700円・26万円／
//    介護分 2.50%・18,200円・17万円／子ども分 0.30%・1,900円・
//    18歳以上均等割100円・3万円。平等割なし）
// 出典2: 座間市公式「国民健康保険税の税額」
//   https://www.city.zama.kanagawa.jp/kurashi/nenkin/kenkouhoken/zei/1002028.html
//   （令和8年度の税率表。神奈川県の示す都道府県標準保険料率と同率同額、
//    平等割を廃止し2方式、子ども分均等割は18歳未満10割軽減。所得割は
//    各加入者1人当たり、総所得金額から基礎控除43万円を差し引いた額）
// 出典3: 座間市公式 令和7年度第3回国民健康保険運営協議会会議録
//   https://www.city.zama.kanagawa.jp/_res/projects/default_project/_page_/001/004/561/gijiroku_080129.pdf
//   （令和8年1月29日開催。県標準保険料率への統一を諮問のとおり答申。
//    モデルケース2件の金額のみ記載: 子育て世代・所得400万円・5人世帯＝
//    783,100円／2人加入・所得250万円＋90万円＝424,100円。世帯構成の
//    記載はなく、仮説スイープでも再現できなかったため照合不可。
//    詳細は data/kokuho/zama.json の provenance.verification を参照）
//
// 注意: 市公式の計算例・早見表・試算システムは見つかっていないため
//   provenance.verification.status は「照合前」。このスクリプトは公式の
//   計算例との照合ではなく、(a) JSONの料率・限度額の転記が出典1・出典2と
//   一致すること、(b) エンジンの計算が手計算と一致すること（自己整合性）、
//   を確認する。端数処理は未確認のため roundingUnit=100（100円単位）で
//   計算し、合計値は参考値として表示する。二次情報 kokuhoryo.jp の早見表
//   とは端数処理が未確認でエンジンに合計額の端数処理の機能がないため
//   突合せを行っていない。公式の試算が見つかり次第、照合済みに格上げする。
const fs = require('fs');
const path = require('path');
const Engine = require('../js/kokuho-engine.js');
const data = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'kokuho', 'zama.json'), 'utf8'));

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

// (a) 転記チェック: JSONの料率・限度額が出典1（県一覧PDF）・出典2（市公式
// ページ）の値と一致する。平等割はなし（2方式）のため per_household は null。
const c = data.rate_record.components;
check('座間 医療分 所得割', c.medical.income_rate, 0.075);
check('座間 医療分 均等割', c.medical.per_capita, 46700);
check('座間 医療分 平等割なし', c.medical.per_household, null);
check('座間 医療分 限度額', c.medical.cap, 670000);
check('座間 支援分 所得割', c.support.income_rate, 0.029);
check('座間 支援分 均等割', c.support.per_capita, 17700);
check('座間 支援分 平等割なし', c.support.per_household, null);
check('座間 支援分 限度額', c.support.cap, 260000);
check('座間 介護分 所得割', c.care.income_rate, 0.025);
check('座間 介護分 均等割', c.care.per_capita, 18200);
check('座間 介護分 平等割なし', c.care.per_household, null);
check('座間 介護分 限度額', c.care.cap, 170000);
check('座間 子ども分 所得割', c.child.income_rate, 0.003);
check('座間 子ども分 均等割', c.child.per_capita, 1900);
check('座間 子ども分 18歳以上均等割', c.child.per_capita_adult_addon, 100);
check('座間 子ども分 平等割なし', c.child.per_household, null);
check('座間 子ども分 限度額', c.child.cap, 30000);

// 賦課限度額の合計は67万＋26万＋17万＋3万＝113万円。
check('座間 賦課限度額合計',
  c.medical.cap + c.support.cap + c.care.cap + c.child.cap, 1130000);
// 子ども分18歳以上の均等割は1,900円＋100円＝2,000円（市公式ページの税率表）。
check('座間 子ども分18歳以上均等割合計',
  c.child.per_capita + c.child.per_capita_adult_addon, 2000);

// (b) エンジン自己整合性チェック（手計算値。端数未確認のため roundingUnit=100）。
// ケースA: 単身・30歳・給与収入300万円（所得2,020,000円・軽減なし）。
// 医療165,900円／支援63,800円／介護0円／子ども6,700円／計236,400円。
const tA = Engine.compute(data, { roundingUnit: 100 }, {
  members: [M(30, Engine.salaryIncome(3000000), { earner: true })],
  householdType: 'normal',
});
check('座間 単身30歳 年収300万円 医療分', tA.components.medical, 165900);
check('座間 単身30歳 年収300万円 支援分', tA.components.support, 63800);
check('座間 単身30歳 年収300万円 介護分', tA.components.care, 0);
check('座間 単身30歳 年収300万円 子ども分', tA.components.child, 6700);
check('座間 単身30歳 年収300万円 合計', tA.total, 236400);

// ケースB: 単身・45歳・給与収入300万円（介護分あり）。
// 医療165,900円／支援63,800円／介護57,900円／子ども6,700円／計294,300円。
const tB = Engine.compute(data, { roundingUnit: 100 }, {
  members: [M(45, Engine.salaryIncome(3000000), { earner: true })],
  householdType: 'normal',
});
check('座間 単身45歳 年収300万円 介護分', tB.components.care, 57900);
check('座間 単身45歳 年収300万円 合計', tB.total, 294300);

// ケースC: 夫45歳・妻45歳、世帯主のみ給与収入500万円
// （所得3,560,000円・軽減なし）。
// 医療328,100円／支援126,100円／介護114,600円／子ども13,300円／計582,100円。
const tC = Engine.compute(data, { roundingUnit: 100 }, {
  members: [
    M(45, Engine.salaryIncome(5000000), { earner: true }),
    M(45, 0),
  ],
  householdType: 'normal',
});
check('座間 夫婦 年収500万円 医療分', tC.components.medical, 328100);
check('座間 夫婦 年収500万円 支援分', tC.components.support, 126100);
check('座間 夫婦 年収500万円 介護分', tC.components.care, 114600);
check('座間 夫婦 年収500万円 子ども分', tC.components.child, 13300);
check('座間 夫婦 年収500万円 合計', tC.total, 582100);

// ケースD: 夫45歳・妻45歳・子10歳・子5歳（未就学児）、世帯主のみ給与収入500万円
// （所得3,560,000円・軽減なし）。子ども分均等割は大人2人分のみ。
// 医療398,200円／支援152,700円／介護114,600円／子ども13,300円／計678,800円。
const tD = Engine.compute(data, { roundingUnit: 100 }, {
  members: [
    M(45, Engine.salaryIncome(5000000), { earner: true }),
    M(45, 0),
    M(10, 0),
    M(5, 0, { preschool: true }),
  ],
  householdType: 'normal',
});
check('座間 4人世帯 年収500万円 医療分', tD.components.medical, 398200);
check('座間 4人世帯 年収500万円 支援分', tD.components.support, 152700);
check('座間 4人世帯 年収500万円 介護分', tD.components.care, 114600);
check('座間 4人世帯 年収500万円 子ども分', tD.components.child, 13300);
check('座間 4人世帯 年収500万円 合計', tD.total, 678800);

// ケースE: 単身・70歳・年金収入200万円（年金所得900,000円・2割軽減）。
// 医療72,600円／支援27,700円／子ども3,000円／計103,300円。
// （65歳以上の年金所得15万円控除を軽減判定に適用しても判定は750,000円で
//  2割軽減のまま変わらない。市公式ページに同控除の明記は未確認）
const tE = Engine.compute(data, { roundingUnit: 100 }, {
  members: [M(70, Engine.pensionIncome(2000000, 70), { earner: true })],
  householdType: 'normal',
});
check('座間 単身70歳 年金200万円 医療分', tE.components.medical, 72600);
check('座間 単身70歳 年金200万円 支援分', tE.components.support, 27700);
check('座間 単身70歳 年金200万円 子ども分', tE.components.child, 3000);
check('座間 単身70歳 年金200万円 合計', tE.total, 103300);

// ケースF: 単身・30歳・給与収入100万円（所得350,000円・7割軽減）。
// 医療14,000円／支援5,300円／子ども600円／計19,900円。
const tF = Engine.compute(data, { roundingUnit: 100 }, {
  members: [M(30, Engine.salaryIncome(1000000), { earner: true })],
  householdType: 'normal',
});
check('座間 単身30歳 年収100万円 医療分', tF.components.medical, 14000);
check('座間 単身30歳 年収100万円 支援分', tF.components.support, 5300);
check('座間 単身30歳 年収100万円 子ども分', tF.components.child, 600);
check('座間 単身30歳 年収100万円 合計', tF.total, 19900);

// ケースG: 単身・45歳・給与収入1,280万円（賦課限度額）。
// 医療670,000円／支援260,000円／介護170,000円／子ども30,000円／計1,130,000円。
const tG = Engine.compute(data, { roundingUnit: 100 }, {
  members: [M(45, Engine.salaryIncome(12800000), { earner: true })],
  householdType: 'normal',
});
check('座間 単身45歳 年収1280万円 医療分', tG.components.medical, 670000);
check('座間 単身45歳 年収1280万円 支援分', tG.components.support, 260000);
check('座間 単身45歳 年収1280万円 介護分', tG.components.care, 170000);
check('座間 単身45歳 年収1280万円 子ども分', tG.components.child, 30000);
check('座間 単身45歳 年収1280万円 合計', tG.total, 1130000);

// (c) 議事録モデルケース（出典3）は照合不可のためチェックに含めない。
// ケースA（主41歳・所得400万円・5人世帯＝783,100円）: 総所得400万円・
// 配偶者40代・子3人の構成でエンジン833,500円、給与収入400万円で597,200円。
// 配偶者の年齢・子の年齢・所得の種類・端数単位を変えたスイープでも一致せず。
// ケースB（2人加入・所得250万円＋90万円＝424,100円）: 総所得で45歳＋45歳
// 504,400円・45歳＋30歳474,400円、給与収入で45歳＋45歳332,800円・
// 45歳＋30歳314,600円。同じくスイープで一致せず。世帯構成の記載がある
// 配付資料（シミュレーション表本体）の特定が次の手。
// 【2026-12-03追記】同じ議事録の比較額も記録する（同一ケースの別年度の額。
// 世帯構成不明のため照合には使えないが、配付資料が特定できた際の
// スイープの追加目標値）: ケースAは現行（令和7年度）641,300円、
// ケースBは現行（令和7年度）367,000円・令和3年度298,200円。
// 同日の探索: 令和6年度第2回議事録（令和6年11月14日）の全文にモデルケース・
// シミュレーションの記載なし。令和3年度第3回議事録は資料2「市民負担一覧表」
// を挙げるが令和4年度分のため令和8年度の照合に使えず、資料本体の公開もなし。
// 市公式の試算システム・広報ざまの国保特集・条例全文・令和8年第1回定例会の
// 議案資料も検索で特定できず。詳細は data/kokuho/zama.json の
// provenance.verification・unconfirmed を参照。

console.log(`\n座間: pass=${pass} fail=${fail}（照合前: 公式の計算例との照合は未実施）`);
process.exit(fail ? 1 : 0);
