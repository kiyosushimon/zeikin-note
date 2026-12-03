// 大和市 国保照合
// 出典1: 大和市公式「国民健康保険税について」
//   https://www.city.yamato.lg.jp/gyosei/soshik/2020/kokuminkenkohoken/kokuho_zeikin/6920.html
//   （更新日2026年8月10日。料率表・基礎控除の段階表・所得割は加入者ごと・
//    子ども分均等割は18歳未満全額軽減で18歳以上均等割60円、を明記。
//    同ページから令和8年度 試算シート（Excel）へリンクあり）
// 出典2: 大和市公式「令和8年度 国民健康保険税チラシ」PDF
//   https://www.city.yamato.lg.jp/material/files/group/21/R8kokuhozeichirashi.pdf
//   （p.3に公式の計算例1件。3人世帯（世帯主44歳・給与収入500万円（給与所得
//    356万円）＋妻38歳・給与収入90万円（給与所得25万円）＋子5歳・未就学児）。
//    4区分すべてに「（100円未満切捨て）」と明記。p.2に軽減判定の所得基準と
//    非自発的失業者・未就学児・産前産後の軽減の説明あり）
// 出典3: 大和市公式「令和8年度 大和市国民健康保険税 試算シート」（Excel）
//   https://www.city.yamato.lg.jp/material/files/group/21/R8shisan.xlsx
//   （市公式の保険税試算システム。試算結果の合計欄は「合計(100円未満切捨)」、
//    職員用シートの区分合計は ROUNDDOWN(小計−限度超過額,-2)。B節は同シートに
//    10ケースを入力してLibreOfficeで再計算した公式の出力値との照合。
//    なお同シートは法定軽減を適用しない（軽減は表1の目安のみ）ため、B節は
//    軽減なしのケースに限る。軽減の減額額は出典5・6の条例の減額額表で照合）
// 出典4: 神奈川県公式「令和8年度 神奈川県内の市町村における国民健康保険料
//   （税）率等の状況」PDF（大和市は14番目の行）
//   https://www.pref.kanagawa.jp/documents/23428/hokennryouritu.pdf
//   （医療分 7.80%・24,600円・25,200円・67万円／支援分 2.95%・10,200円・
//    10,200円・26万円／介護分 2.70%・12,600円・9,000円・17万円／子ども分
//    0.26%・1,200円・900円・18歳以上均等割60円・3万円）
// 出典5: 大和市公式 令和8年大和市議会第1回定例会議案書 議案第7号
//   「大和市国民健康保険税条例の一部を改正する条例について」
//   https://www.city.yamato.lg.jp/material/files/group/59/R803giannsyo.pdf
//   （令和8年2月25日提出・令和8年4月1日施行。子ども分の新設:
//    所得割0.26%（第12条）・均等割1,200円（第13条）・18歳以上均等割60円
//    （第14条）・平等割900円／特定世帯450円／特定継続世帯675円（第15条）。
//    軽減額も同議案の第23条第1項第1〜3号キ・ク・ケで確認）
// 出典6: 大和市国民健康保険税条例の一部を改正する条例（令和6年条例第8号、
//   令和6年3月28日公布）
//   https://www.city.yamato.lg.jp/material/files/group/10/jorei-R6-8.pdf
//   （医療・支援・介護分の現行税率と法定軽減の減額額表（第23条第1項）を確認。
//    医療分 7.80%・24,600円・25,200円、支援分 2.95%・10,200円・10,200円、
//    介護分 2.70%・12,600円・9,000円。平等割の特定世帯・特定継続世帯額は
//    医療分12,600円・18,900円、支援分5,100円・7,650円）
// 端数: 区分ごとに100円未満切捨て（出典2の計算例に4区分すべて「100円未満
//   切捨て」と明記され再現。出典3の合計式でも同じ。条例本文での条文確認は
//   未実施）。所得割は加入者ごとに算出（出典1・出典2に明記）。
// 子ども分均等割は18歳以上1,260円／人（1,200円＋60円）、18歳未満は全額軽減で
//   0円（出典1・出典2の注記原文）。
// 既知の差異（H節・KNOWN）: 給与収入の4,000円区間平坦部。出典3の試算シートは
//   給与収入1,900,001〜6,599,999円を4,000円単位に切り捨ててから給与所得を
//   求めるが、エンジンは所得税法別表第五の平坦部を再現しない（簡易式）。
//   4,000円の倍数でない給与収入では最大200円程度ずれる。照合ケースは
//   4,000円の倍数の給与収入に限り、平坦部の影響を受けない。
// 県の標準保険税率（大和市 医療分7.53%）は理論値であり実際の税率ではないため
//   使わない。
const fs = require('fs');
const path = require('path');
const Engine = require('../js/kokuho-engine.js');
const data = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'kokuho', 'yamato.json'), 'utf8'));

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

let pass = 0, fail = 0, known = 0;
const fails = [], knowns = [];
function check(name, got, want, isKnown) {
  if (got === want) { pass++; }
  else if (isKnown) { known++; knowns.push(`${name}: エンジン=${got} 公式=${want} 差=${got - want}`); console.log(`KNWN ${name}: エンジン=${got} 公式=${want} 差=${got - want}`); }
  else { fail++; fails.push(`${name}: got ${got}, want ${want}`); }
}
const OPTS = { roundingUnit: 100 };

// ---------- A. 市公式チラシの計算例 ----------
// 3人世帯（世帯主・妻・子）が4月から翌年3月までの1年間加入した場合。
// 世帯主（44歳）給与収入500万円（給与所得356万円）＋妻（38歳）給与収入
// 90万円（給与所得25万円）＋子（5歳）収入なし・未就学児。
// 医療分: 所得割244,140円＋均等割73,800円＋平等割25,200円−未就学軽減
// 12,300円＝330,840円→330,800円／支援分: 92,335円＋30,600円＋10,200円
// −5,100円＝128,035円→128,000円／介護分: 84,510円＋12,600円＋9,000円
// ＝106,110円→106,100円／子ども分: 8,138円＋3,600円＋18歳以上均等割
// 120円＋900円−18歳未満軽減1,200円＝11,558円→11,500円／合計576,400円。
const ex = Engine.compute(data, OPTS, {
  members: [
    M(44, Engine.salaryIncome(5000000), { earner: true }),
    M(38, Engine.salaryIncome(900000), { earner: true }),
    M(5, 0, { preschool: true }),
  ],
  householdType: 'normal',
});
check('大和 チラシ計算例 医療分', ex.components.medical, 330800);
check('大和 チラシ計算例 支援分', ex.components.support, 128000);
check('大和 チラシ計算例 介護分', ex.components.care, 106100);
check('大和 チラシ計算例 子ども分', ex.components.child, 11500);
check('大和 チラシ計算例 合計', ex.total, 576400);

// ---------- B. 市公式 試算シートの再計算10ケース ----------
// 出典3の試算シートに下記の入力を与え、LibreOfficeで再計算した公式の
// 出力値（区分合計・年間保険税）との照合。給与収入はすべて4,000円の
// 倍数（H節の平坦部の影響なし）。軽減なしのケースに限る。
// [区分合計 医療分, 支援分, 介護分, 子ども分, 年間保険税]
const sheetCases = [
  // S1: 単身・30歳・給与収入300万円
  ['S1 単身30歳 年収300万円', [M(30, Engine.salaryIncome(3000000), { earner: true })], [173800, 67300, 0, 6200, 247300]],
  // S2: 単身・45歳・給与収入300万円（介護分あり）
  ['S2 単身45歳 年収300万円', [M(45, Engine.salaryIncome(3000000), { earner: true })], [173800, 67300, 64500, 6200, 311800]],
  // S3: 夫45歳・妻42歳・子15歳・子12歳、世帯主のみ給与収入500万円
  ['S3 4人世帯 年収500万円', [M(45, Engine.salaryIncome(5000000), { earner: true }), M(42, 0), M(15, 0), M(12, 0)], [367700, 143300, 118700, 11500, 641200]],
  // S4: 夫45歳・妻42歳・未就学児5歳、世帯主のみ給与収入400万円
  ['S4 夫婦＋未就学児 年収400万円', [M(45, Engine.salaryIncome(4000000), { earner: true }), M(42, 0), M(5, 0, { preschool: true })], [268400, 104400, 97100, 9400, 479300]],
  // S5: 単身・70歳・年金収入300万円（65歳以上。判定所得は年金所得−15万円）
  ['S5 単身70歳 年金300万円', [M(70, Engine.pensionIncome(3000000, 70), { judgement: Engine.pensionIncome(3000000, 70) - 150000, earner: true })], [164400, 63700, 0, 5900, 234000]],
  // S6: 単身・45歳・給与収入1,280万円（賦課限度額）
  ['S6 単身45歳 年収1280万円', [M(45, Engine.salaryIncome(12800000), { earner: true })], [670000, 260000, 170000, 29200, 1129200]],
  // S7: 夫45歳・妻45歳、世帯主のみ給与収入400万円
  ['S7 夫婦 年収400万円', [M(45, Engine.salaryIncome(4000000), { earner: true }), M(45, 0)], [256100, 99300, 97100, 9400, 461900]],
  // S8: 単身・60歳・年金収入200万円（65歳未満。判定所得に15万円控除なし）
  ['S8 単身60歳 年金200万円', [M(60, Engine.pensionIncome(2000000, 60), { earner: true })], [111800, 43800, 43000, 4200, 202800]],
  // S9: 夫70歳・妻68歳、夫のみ年金収入300万円
  ['S9 夫婦70歳・68歳 年金300万円', [M(70, Engine.pensionIncome(3000000, 70), { judgement: Engine.pensionIncome(3000000, 70) - 150000, earner: true }), M(68, 0)], [189000, 73900, 0, 7200, 270100]],
  // S10: 夫45歳・妻42歳・子10歳、世帯主のみ給与収入600万円
  ['S10 夫婦＋子10歳 年収600万円', [M(45, Engine.salaryIncome(6000000), { earner: true }), M(42, 0), M(10, 0)], [405500, 156700, 140300, 13600, 716100]],
];
const compKeys = ['medical', 'support', 'care', 'child'];
const compNames = ['医療分', '支援分', '介護分', '子ども分'];
sheetCases.forEach(function ([label, members, want]) {
  const t = Engine.compute(data, OPTS, { members, householdType: 'normal' });
  compKeys.forEach(function (k, i) {
    check(`大和 試算シート ${label} ${compNames[i]}`, t.components[k], want[i]);
  });
  check(`大和 試算シート ${label} 合計`, t.total, want[4]);
});

// ---------- C. 試算シート 表1「低所得者層の軽減が適用になる目安」 ----------
// 表1の給与収入・年金収入の目安額が、エンジンの法定軽減の判定と一致する
// ことの確認。2人世帯の①は2人とも同額の収入、②は1人目のみ収入あり。
// 年金（65歳以上）は判定所得＝年金所得−15万円。
function redSalary(rev, n, earners) {
  return Engine.statutoryReductionRate(Engine.salaryIncome(rev), n, earners);
}
function redPension(rev, n, earners) {
  const inc = Engine.pensionIncome(rev, 70);
  return Engine.statutoryReductionRate(inc - 150000, n, earners);
}
// 1人世帯（給与）: 7割1,080,000円／5割1,390,000円／2割1,650,000円
check('大和 表1 1人世帯 給与7割', redSalary(1080000, 1, 1), 0.7);
check('大和 表1 1人世帯 給与5割', redSalary(1390000, 1, 1), 0.5);
check('大和 表1 1人世帯 給与2割', redSalary(1650000, 1, 1), 0.2);
// 1人世帯（年金65歳以上）: 7割1,680,000円／5割1,990,000円／2割2,250,000円
check('大和 表1 1人世帯 年金7割', redPension(1680000, 1, 1), 0.7);
check('大和 表1 1人世帯 年金5割', redPension(1990000, 1, 1), 0.5);
check('大和 表1 1人世帯 年金2割', redPension(2250000, 1, 1), 0.2);
// 2人世帯（給与）①2人とも収入あり: 7割1,830,000円／5割2,450,000円／2割2,970,000円
check('大和 表1 2人世帯 給与7割①', Engine.statutoryReductionRate(Engine.salaryIncome(915000) * 2, 2, 2), 0.7);
check('大和 表1 2人世帯 給与5割①', Engine.statutoryReductionRate(Engine.salaryIncome(1225000) * 2, 2, 2), 0.5);
check('大和 表1 2人世帯 給与2割①', Engine.statutoryReductionRate(Engine.salaryIncome(1485000) * 2, 2, 2), 0.2);
// 2人世帯（給与）②1人目のみ収入あり: 7割1,080,000円／5割1,700,000円／
// 2割2,359,999円（2割②はシートの4,000円端数処理を経た所得1,569,200円で判定）
check('大和 表1 2人世帯 給与7割②', redSalary(1080000, 2, 1), 0.7);
check('大和 表1 2人世帯 給与5割②', redSalary(1700000, 2, 1), 0.5);
check('大和 表1 2人世帯 給与2割②', Engine.statutoryReductionRate(Engine.salaryIncome(Math.floor(2359999 / 4000) * 4000), 2, 1), 0.2);
// 2人世帯（年金65歳以上）①: 7割3,030,000円／5割3,650,000円／2割4,170,000円
check('大和 表1 2人世帯 年金7割①', Engine.statutoryReductionRate((Engine.pensionIncome(1515000, 70) - 150000) * 2, 2, 2), 0.7);
check('大和 表1 2人世帯 年金5割①', Engine.statutoryReductionRate((Engine.pensionIncome(1825000, 70) - 150000) * 2, 2, 2), 0.5);
check('大和 表1 2人世帯 年金2割①', Engine.statutoryReductionRate((Engine.pensionIncome(2085000, 70) - 150000) * 2, 2, 2), 0.2);
// 2人世帯（年金65歳以上）②: 7割1,680,000円／5割2,300,000円／2割2,820,000円
check('大和 表1 2人世帯 年金7割②', redPension(1680000, 2, 1), 0.7);
check('大和 表1 2人世帯 年金5割②', redPension(2300000, 2, 1), 0.5);
check('大和 表1 2人世帯 年金2割②', redPension(2820000, 2, 1), 0.2);

// ---------- D. 転記チェック ----------
// JSONの料率・限度額が出典1（市公式ページの料率表）・出典2（チラシ）・
// 出典4（県一覧PDF）・出典5（議案第7号）・出典6（令和6年条例第8号）の値と一致する。
const c = data.rate_record.components;
check('大和 医療分 所得割', c.medical.income_rate, 0.078);
check('大和 医療分 均等割', c.medical.per_capita, 24600);
check('大和 医療分 平等割', c.medical.per_household, 25200);
check('大和 医療分 限度額', c.medical.cap, 670000);
check('大和 支援分 所得割', c.support.income_rate, 0.0295);
check('大和 支援分 均等割', c.support.per_capita, 10200);
check('大和 支援分 平等割', c.support.per_household, 10200);
check('大和 支援分 限度額', c.support.cap, 260000);
check('大和 介護分 所得割', c.care.income_rate, 0.027);
check('大和 介護分 均等割', c.care.per_capita, 12600);
check('大和 介護分 平等割', c.care.per_household, 9000);
check('大和 介護分 限度額', c.care.cap, 170000);
check('大和 子ども分 所得割', c.child.income_rate, 0.0026);
check('大和 子ども分 均等割', c.child.per_capita, 1200);
check('大和 子ども分 18歳以上均等割', c.child.per_capita_adult_addon, 60);
check('大和 子ども分 平等割', c.child.per_household, 900);
check('大和 子ども分 限度額', c.child.cap, 30000);
check('大和 医療分 平等割 特定世帯', c.medical.per_household_fixed.tokutei, 12600);
check('大和 医療分 平等割 特定継続世帯', c.medical.per_household_fixed.keizoku, 18900);
check('大和 支援分 平等割 特定世帯', c.support.per_household_fixed.tokutei, 5100);
check('大和 支援分 平等割 特定継続世帯', c.support.per_household_fixed.keizoku, 7650);
check('大和 子ども分 平等割 特定世帯', c.child.per_household_fixed.tokutei, 450);
check('大和 子ども分 平等割 特定継続世帯', c.child.per_household_fixed.keizoku, 675);

// ---------- E. 法定軽減の減額額が条例の減額額表と一致することの確認 ----------
// 出典5・出典6の第23条第1項の減額額表（7割: 医療分均等割17,220円・平等割
// 17,640円・支援分均等割7,140円・平等割7,140円・介護分均等割8,820円・
// 平等割6,300円・子ども分均等割840円・18歳以上均等割42円・平等割630円。
// 5割・2割も同表の額と一致）との照合。試算シートは軽減を適用しないため、
// ここは条例の減額額表との直接照合。
// ケースD: 単身・30歳・給与収入98万円（所得330,000円・7割軽減）。
const tD = Engine.compute(data, OPTS, {
  members: [M(30, Engine.salaryIncome(980000), { earner: true })],
  householdType: 'normal',
});
check('大和 単身30歳 年収98万円 7割軽減 医療分', tD.components.medical, 14900);
check('大和 単身30歳 年収98万円 7割軽減 支援分', tD.components.support, 6100);
check('大和 単身30歳 年収98万円 7割軽減 子ども分', tD.components.child, 600);
check('大和 単身30歳 年収98万円 7割軽減 合計', tD.total, 21600);
// ケースE: 単身・30歳・給与収入130万円（所得650,000円・5割軽減）。
const tE = Engine.compute(data, OPTS, {
  members: [M(30, Engine.salaryIncome(1300000), { earner: true })],
  householdType: 'normal',
});
check('大和 単身30歳 年収130万円 5割軽減 医療分', tE.components.medical, 42000);
check('大和 単身30歳 年収130万円 5割軽減 支援分', tE.components.support, 16600);
check('大和 単身30歳 年収130万円 5割軽減 子ども分', tE.components.child, 1600);
check('大和 単身30歳 年収130万円 5割軽減 合計', tE.total, 60200);
// ケースF: 単身・30歳・給与収入165万円（所得1,000,000円・2割軽減）。
const tF = Engine.compute(data, OPTS, {
  members: [M(30, Engine.salaryIncome(1650000), { earner: true })],
  householdType: 'normal',
});
check('大和 単身30歳 年収165万円 2割軽減 医療分', tF.components.medical, 84300);
check('大和 単身30歳 年収165万円 2割軽減 支援分', tF.components.support, 33100);
check('大和 単身30歳 年収165万円 2割軽減 子ども分', tF.components.child, 3200);
check('大和 単身30歳 年収165万円 2割軽減 合計', tF.total, 120600);

// ---------- F. 特定世帯の平等割 ----------
// 単身・45歳・給与収入300万円で householdType='tokutei'。
// 医療173,800−(25,200−12,600)＝161,200円／支援67,300−(10,200−5,100)
// ＝62,200円／介護64,500円（対象外のため通常額）／子ども6,200−(900−450)
// ＝5,800円／計293,700円。
const tH = Engine.compute(data, OPTS, {
  members: [M(45, Engine.salaryIncome(3000000), { earner: true })],
  householdType: 'tokutei',
});
check('大和 特定世帯 単身45歳 年収300万円 医療分', tH.components.medical, 161200);
check('大和 特定世帯 単身45歳 年収300万円 支援分', tH.components.support, 62200);
check('大和 特定世帯 単身45歳 年収300万円 介護分', tH.components.care, 64500);
check('大和 特定世帯 単身45歳 年収300万円 子ども分', tH.components.child, 5800);
check('大和 特定世帯 単身45歳 年収300万円 合計', tH.total, 293700);

// ---------- G. 構造チェック ----------
// 賦課限度額の合計は67万＋26万＋17万＋3万＝113万円。
const comp = data.rate_record.components;
check('大和 賦課限度額合計',
  comp.medical.cap + comp.support.cap + comp.care.cap + comp.child.cap, 1130000);
// 子ども分均等割は18歳以上1,260円（1,200円＋60円）。
check('大和 子ども分18歳以上均等割合計',
  comp.child.per_capita + comp.child.per_capita_adult_addon, 1260);

// ---------- H. 既知の差異: 給与収入の4,000円区間平坦部 ----------
// 単身・45歳・給与収入3,150,000円。試算シートは収入を4,000円単位に切り
// 捨てた3,148,000円から給与所得2,123,600円を求めるが、エンジンは簡易式で
// 給与所得2,125,000円とするため、医療分・支援分が100円ずつずれる。
// エンジンの既定の仕様（js/kokuho-engine.js の salaryIncome の注記）のため
// KNOWNとして分離し、合否には数えない。
const tK = Engine.compute(data, OPTS, {
  members: [M(45, Engine.salaryIncome(3150000), { earner: true })],
  householdType: 'normal',
});
check('大和 KNOWN 単身45歳 年収315万円 医療分', tK.components.medical, 181900, true);
check('大和 KNOWN 単身45歳 年収315万円 支援分', tK.components.support, 70300, true);
check('大和 KNOWN 単身45歳 年収315万円 介護分', tK.components.care, 67300, true);
check('大和 KNOWN 単身45歳 年収315万円 子ども分', tK.components.child, 6500, true);
check('大和 KNOWN 単身45歳 年収315万円 合計', tK.total, 326000, true);

console.log(`\n大和: pass=${pass} known=${known} fail=${fail}（照合済み: チラシ計算例1件＋試算シート10ケース＋表1の軽減目安18件）`);
if (knowns.length) { console.log('--- 既知の差異（上記コメント参照） ---'); knowns.forEach(function (k) { console.log(k); }); }
if (fails.length) fails.forEach(function (f) { console.log(`NG ${f}`); });
process.exit(fail ? 1 : 0);
