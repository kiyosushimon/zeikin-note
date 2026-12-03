// 海老名市 国保照合（照合前）
// 出典1: 海老名市公式「国民健康保険税について」
//   https://www.city.ebina.kanagawa.jp/guide/hoken/kokuho/1002930.html
//   （令和8年4月1日更新。料率表・算出方法・法定軽減・未就学児軽減・
//    特定世帯・旧被扶養者減免。子ども分均等割は18歳以上1,200円、
//    18歳未満は全額軽減。内訳は1,170円＋18歳以上30円）
// 出典2: 神奈川県公式「令和8年度 神奈川県内の市町村における国民健康保険料
//   （税）率等の状況」PDF（海老名市は16番目の行）
//   https://www.pref.kanagawa.jp/documents/23428/hokennryouritu.pdf
//   （料率・賦課限度額は出典1と同値）
// 出典3（二次情報）: kokuhoryo.jp『海老名市の国民健康保険税』
//   https://kokuhoryo.jp/city/ebina/
//   （給与早見表48セル・年金早見表20セル・端数処理の記載。
//    同ページは「公式の計算例と一致を確認済み」と表示するが、その公式
//    計算例の所在を特定できていないため、公式照合の根拠には使わない。
//    【2026-12-03追記】同ページを全文確認したところ、出典リンクは市公式の
//    料率ページへの1件のみで、計算例の所在を示す別資料へのリンクはない。
//    市公式の料率ページ自体に数値の計算例はないため、バッジがどの公式計算例と
//    照合したものかはページからは判別不能。バッジ自体を照合源には使わない。
//    同日の探索: 運営協議会議事録は令和4年度第1回・平成30年度第2回までしか
//    特定できず、令和7・8年度分の議事録・配付資料は見つからず。広報えびなの
//    国保特集・市公式試算システム・条例全文・令和8年第1回定例会の議案資料も
//    検索で特定できず。詳細は data/kokuho/ebina.json の
//    provenance.verification・unconfirmed を参照）
//
// 注意: 市公式の計算例・早見表・試算システムは見つかっていないため
//   provenance.verification.status は「照合前」。このスクリプトは公式の
//   計算例との照合ではなく、(a) JSONの料率・限度額の転記が出典1・出典2と
//   一致すること、(b) 二次情報（出典3）の早見表のうち軽減なしセルが
//   エンジン（区分ごと100円未満切捨て）で全件一致すること（転記の裏付け）、
//   (c) 特定世帯の平等割額が市公式ページの割合（2分の1・4分の3）と一致
//   すること、(d) エンジンの計算が手計算と一致すること（自己整合性）、
//   を確認する。軽減ありセルはエンジン（1人当たり1円未満切上げ）と
//   出典3（世帯合計額を100円単位で切り上げ）の軽減額の端数処理の方式の
//   違いにより最大200円の差が出るため、参考表示のみとし合否には含めない。
//   年金ケースの軽減判定は市公式ページの定め（年金所得から15万円控除）
//   に従い judgementIncome を15万円引いて入力する。公式の試算が見つかり
//   次第、照合済みに格上げする。
const fs = require('fs');
const path = require('path');
const Engine = require('../js/kokuho-engine.js');
const data = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'kokuho', 'ebina.json'), 'utf8'));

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

let pass = 0, fail = 0, ref = 0;
function check(name, got, want) {
  if (got === want) { pass++; console.log(`OK ${name}: ${got}`); }
  else { fail++; console.log(`NG ${name}: got ${got}, want ${want}`); }
}
function note(name, got, want) {
  ref++;
  console.log(`REF ${name}: got ${got}, want ${want} (diff ${got - want}、軽減ありのため参考表示のみ)`);
}

// ---------- A. 転記チェック: JSONの料率・限度額が出典1・出典2の値と一致 ----------
// （出典1の料率表と出典2の県一覧PDFは全項目で同値）
const c = data.rate_record.components;
check('海老名 医療分 所得割', c.medical.income_rate, 0.0606);
check('海老名 医療分 均等割', c.medical.per_capita, 28000);
check('海老名 医療分 平等割', c.medical.per_household, 21500);
check('海老名 医療分 限度額', c.medical.cap, 670000);
check('海老名 支援分 所得割', c.support.income_rate, 0.026);
check('海老名 支援分 均等割', c.support.per_capita, 12000);
check('海老名 支援分 平等割', c.support.per_household, 9400);
check('海老名 支援分 限度額', c.support.cap, 260000);
check('海老名 介護分 所得割', c.care.income_rate, 0.0242);
check('海老名 介護分 均等割', c.care.per_capita, 12800);
check('海老名 介護分 平等割', c.care.per_household, 7100);
check('海老名 介護分 限度額', c.care.cap, 170000);
check('海老名 子ども分 所得割', c.child.income_rate, 0.0031);
check('海老名 子ども分 均等割', c.child.per_capita, 1170);
check('海老名 子ども分 18歳以上均等割', c.child.per_capita_adult_addon, 30);
check('海老名 子ども分 平等割', c.child.per_household, 900);
check('海老名 子ども分 限度額', c.child.cap, 30000);

// ---------- B. 特定世帯・特定継続世帯の平等割額 ----------
// 市公式ページに医療分・後期分・子ども分の平等割が5年間2分の1、その後
// 3年間4分の3と明記。現行の平等割額に同じ割合を適用した算出値。
// 1円未満の端数は出ないため切上げ・切捨ての区別なし。
check('海老名 特定世帯 医療分平等割', c.medical.per_household_fixed.tokutei, 10750);
check('海老名 特定継続世帯 医療分平等割', c.medical.per_household_fixed.keizoku, 16125);
check('海老名 特定世帯 支援分平等割', c.support.per_household_fixed.tokutei, 4700);
check('海老名 特定継続世帯 支援分平等割', c.support.per_household_fixed.keizoku, 7050);
check('海老名 特定世帯 子ども分平等割', c.child.per_household_fixed.tokutei, 450);
check('海老名 特定継続世帯 子ども分平等割', c.child.per_household_fixed.keizoku, 675);
// 介護分は特定世帯の軽減なし（市公式ページは医療分・後期分・子ども分の
// み対象と明記。per_household_fixed には通常額と同額を入れ、倍率が
// 適用されないようにしている）。
check('海老名 特定世帯 介護分平等割＝通常額', c.care.per_household_fixed.tokutei, c.care.per_household);
check('海老名 特定継続世帯 介護分平等割＝通常額', c.care.per_household_fixed.keizoku, c.care.per_household);

// ---------- C. 構造チェック ----------
// 賦課限度額の合計は67万＋26万＋17万＋3万＝113万円。
check('海老名 賦課限度額合計',
  c.medical.cap + c.support.cap + c.care.cap + c.child.cap, 1130000);
// 子ども分18歳以上の均等割は1,170円＋30円＝1,200円（市公式ページの注記）。
check('海老名 子ども分18歳以上均等割合計',
  c.child.per_capita + c.child.per_capita_adult_addon, 1200);

// ---------- D. 二次情報（出典3）の早見表との突合せ（公式照合ではない） ----------
// 軽減なしセルだけを check() で照合し、軽減ありセルは参考表示のみとする。
// 給与収入表: 夫婦＋子2人ケースは45歳・45歳・10歳・5歳（未就学児）。
// 年金表: 65歳以上の軽減判定は年金所得から15万円控除（市公式ページの定め）。
const salaryRows = [
  // [給与収入, 単身20-39歳, 単身40-64歳, 夫婦40-64歳, 夫婦＋子2人]
  [0, 21700, 27600, 43800, 61800],
  [1000000, 21700, 27600, 43800, 61800],
  [1500000, 95900, 121800, 121000, 151000],
  [2000000, 152700, 194100, 218500, 204500],
  [2500000, 184100, 234000, 288000, 244400],
  [3000000, 215500, 273800, 327800, 346200],
  [4000000, 281800, 358000, 412000, 472000],
  [5000000, 353600, 449200, 503200, 563200],
  [6000000, 425300, 540300, 594300, 654300],
  [7000000, 500700, 636000, 690000, 750000],
  [8000000, 581500, 738600, 792600, 852600],
  [10000000, 756400, 926400, 967600, 1027600],
];
salaryRows.forEach(function (r) {
  const rev = r[0], inc = Engine.salaryIncome(rev);
  const cases = [
    ['単身20-39歳', { members: [M(30, inc, { earner: true })], householdType: 'normal' }, r[1]],
    ['単身40-64歳', { members: [M(45, inc, { earner: true })], householdType: 'normal' }, r[2]],
    ['夫婦40-64歳', { members: [M(45, inc, { earner: true }), M(45, 0)], householdType: 'normal' }, r[3]],
    ['夫婦＋子2人', { members: [M(45, inc, { earner: true }), M(45, 0), M(10, 0), M(5, 0, { preschool: true })], householdType: 'normal' }, r[4]],
  ];
  cases.forEach(function (cs) {
    const t = Engine.compute(data, { roundingUnit: 100 }, cs[1]);
    if (t.reductionRate === 0) check(`海老名 早見表 給与${rev}円 ${cs[0]} 合計`, t.total, cs[2]);
    else note(`海老名 早見表 給与${rev}円 ${cs[0]} 合計`, t.total, cs[2]);
  });
});

const pensionRows = [
  // [年金収入, 単身65-74歳, 夫婦65-74歳]
  [1000000, 21700, 34100],
  [1200000, 21700, 34100],
  [1500000, 21700, 34100],
  [1800000, 60500, 81100],
  [2000000, 100300, 99000],
  [2200000, 118300, 117000],
  [2500000, 159900, 178200],
  [2800000, 186800, 205100],
  [3000000, 204700, 245900],
  [4000000, 278700, 319900],
];
pensionRows.forEach(function (r) {
  const rev = r[0], inc = Engine.pensionIncome(rev, 70);
  const j = inc - 150000; // 市公式ページの定め: 年金所得から15万円を控除して軽減判定
  const cases = [
    ['単身65-74歳', { members: [M(70, inc, { earner: true, judgement: j })], householdType: 'normal' }, r[1]],
    ['夫婦65-74歳', { members: [M(70, inc, { earner: true, judgement: j }), M(70, 0)], householdType: 'normal' }, r[2]],
  ];
  cases.forEach(function (cs) {
    const t = Engine.compute(data, { roundingUnit: 100 }, cs[1]);
    if (t.reductionRate === 0) check(`海老名 早見表 年金${rev}円 ${cs[0]} 合計`, t.total, cs[2]);
    else note(`海老名 早見表 年金${rev}円 ${cs[0]} 合計`, t.total, cs[2]);
  });
});

// ---------- E. エンジン自己整合性チェック（手計算値。端数は二次情報により floor_100yen） ----------
// ケースA: 単身・30歳・給与収入300万円（所得2,020,000円・軽減なし）。
// 医療145,800円／支援62,700円／介護0円／子ども7,000円／計215,500円。
const tA = Engine.compute(data, { roundingUnit: 100 }, {
  members: [M(30, Engine.salaryIncome(3000000), { earner: true })],
  householdType: 'normal',
});
check('海老名 単身30歳 年収300万円 医療分', tA.components.medical, 145800);
check('海老名 単身30歳 年収300万円 支援分', tA.components.support, 62700);
check('海老名 単身30歳 年収300万円 介護分', tA.components.care, 0);
check('海老名 単身30歳 年収300万円 子ども分', tA.components.child, 7000);
check('海老名 単身30歳 年収300万円 合計', tA.total, 215500);

// ケースB: 単身・45歳・給与収入300万円（介護分あり）。
// 医療145,800円／支援62,700円／介護58,300円／子ども7,000円／計273,800円。
const tB = Engine.compute(data, { roundingUnit: 100 }, {
  members: [M(45, Engine.salaryIncome(3000000), { earner: true })],
  householdType: 'normal',
});
check('海老名 単身45歳 年収300万円 介護分', tB.components.care, 58300);
check('海老名 単身45歳 年収300万円 合計', tB.total, 273800);

// ケースC: 夫45歳・妻45歳・子10歳・子5歳（未就学児）、世帯主のみ給与収入500万円
// （所得3,560,000円・軽減なし）。子ども分均等割は大人2人分のみ。
// 医療309,100円／支援132,700円／介護108,400円／子ども13,000円／計563,200円。
const tC = Engine.compute(data, { roundingUnit: 100 }, {
  members: [
    M(45, Engine.salaryIncome(5000000), { earner: true }),
    M(45, 0),
    M(10, 0),
    M(5, 0, { preschool: true }),
  ],
  householdType: 'normal',
});
check('海老名 4人世帯 年収500万円 医療分', tC.components.medical, 309100);
check('海老名 4人世帯 年収500万円 支援分', tC.components.support, 132700);
check('海老名 4人世帯 年収500万円 介護分', tC.components.care, 108400);
check('海老名 4人世帯 年収500万円 子ども分', tC.components.child, 13000);
check('海老名 4人世帯 年収500万円 合計', tC.total, 563200);

// ケースD: 単身・70歳・年金収入200万円（年金所得900,000円・判定750,000円で2割軽減）。
// 医療68,000円／支援29,300円／子ども3,100円／計100,400円。
// （二次情報の同セルは100,300円で、軽減額の端数処理の方式の違いによる100円差。
//  ここではエンジンと手計算の一致を確認する自己整合性チェック）
const tD = Engine.compute(data, { roundingUnit: 100 }, {
  members: [M(70, Engine.pensionIncome(2000000, 70), { earner: true, judgement: Engine.pensionIncome(2000000, 70) - 150000 })],
  householdType: 'normal',
});
check('海老名 単身70歳 年金200万円 医療分', tD.components.medical, 68000);
check('海老名 単身70歳 年金200万円 支援分', tD.components.support, 29300);
check('海老名 単身70歳 年金200万円 子ども分', tD.components.child, 3100);
check('海老名 単身70歳 年金200万円 合計', tD.total, 100400);

// ケースE: 特定世帯の平等割（加入者1人・45歳・給与収入300万円）。
// 医療135,100円／支援58,000円／介護58,300円（対象外のため通常額）／
// 子ども6,500円／計257,900円。
const tE = Engine.compute(data, { roundingUnit: 100 }, {
  members: [M(45, Engine.salaryIncome(3000000), { earner: true })],
  householdType: 'tokutei',
});
check('海老名 特定世帯 単身45歳 年収300万円 医療分', tE.components.medical, 135100);
check('海老名 特定世帯 単身45歳 年収300万円 支援分', tE.components.support, 58000);
check('海老名 特定世帯 単身45歳 年収300万円 介護分', tE.components.care, 58300);
check('海老名 特定世帯 単身45歳 年収300万円 子ども分', tE.components.child, 6500);
check('海老名 特定世帯 単身45歳 年収300万円 合計', tE.total, 257900);

// ケースF: 単身・45歳・給与収入1,280万円（賦課限度額）。
// 医療670,000円／支援260,000円／介護170,000円／子ども30,000円／計1,130,000円。
const tF = Engine.compute(data, { roundingUnit: 100 }, {
  members: [M(45, Engine.salaryIncome(12800000), { earner: true })],
  householdType: 'normal',
});
check('海老名 単身45歳 年収1280万円 医療分', tF.components.medical, 670000);
check('海老名 単身45歳 年収1280万円 支援分', tF.components.support, 260000);
check('海老名 単身45歳 年収1280万円 介護分', tF.components.care, 170000);
check('海老名 単身45歳 年収1280万円 子ども分', tF.components.child, 30000);
check('海老名 単身45歳 年収1280万円 合計', tF.total, 1130000);

console.log(`\n海老名: pass=${pass} fail=${fail} ref=${ref}（照合前: 公式の計算例との照合は未実施。REFは軽減ありセルの参考表示）`);
process.exit(fail ? 1 : 0);
