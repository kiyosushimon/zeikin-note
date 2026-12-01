// 平塚市（神奈川県・中核市）国保税 令和8年度（fiscal_year 2026）照合スクリプト
// ============================================================================
// A節: 市公式『令和8年度平塚市国民健康保険税試算用紙・試算例』PDF
//      https://www.city.hiratsuka.kanagawa.jp/common/200198494.pdf
//      試算例: 世帯主67歳・年金収入320万円＋妻64歳・給与収入120万円の2人世帯。
//      市の表示する所得（夫の年金所得2,100,000円・妻の給与所得650,000円）で入力。
//      区分別合計は市公式の料率表と試算例の内訳から手計算した派生値（コメント参照）。
// KNOWN差異: 給与収入120万円からの端から端までは市の試算用紙の給与所得控除が
//      改正前55万円のため一致せず、既知の差異として分離。令和7年度税制改正で
//      令和7年中の給与所得控除の最低保障額は65万円に引き上げられており
//      （北九州市公式の令和8年度国保速算表・江田島市広報・群馬県公式で確認。
//      松戸市公式早見表の給与108万円→80,000円でも裏付け）、正しい妻の給与所得は
//      55万円で、エンジンの端から端までは334,455円。市の試算用紙側の改正前表の
//      取り違えで、料率・端数処理の確定には影響しない。
// B節: 二次情報 kokuhoryo.jp『平塚市の国民健康保険税』ページ
//      https://kokuhoryo.jp/city/hiratsuka/ （更新日 2026年10月17日）
//      の年収別早見表（給与）48セル。参考値（二次情報のため照合源には使わない）。
// C節: 同ページの年金早見表20セル。参考値。判定所得は年金所得-15万円。
// D節: 特定世帯の派生チェック（市公式の割合から導いた額。照合には数えない）。
// 端数処理: 公式試算例は全ての積が整数ちょうどのため判別不能。二次情報の
//      『区分ごとの年額：1円未満切り捨て』の記載とB・C節72セルの再現から
//      floor_1yen としたが、rounding.status は unconfirmed のまま。
//      status は「照合前」のまま（verified_cases 0）。
// ============================================================================
const fs = require('fs');
const path = require('path');
const Engine = require('../js/kokuho-engine.js');

const data = JSON.parse(fs.readFileSync(path.join(__dirname, '../data/kokuho/hiratsuka.json'), 'utf8'));

function M(age, income, opts = {}) {
  return {
    age,
    income,
    judgementIncome: opts.judgement !== undefined ? opts.judgement : income,
    earner: !!opts.earner,
    preschool: !!opts.preschool,
    depNd: 0,
    depD: 0,
    selfCredit: false,
  };
}

let pass = 0, known = 0, fail = 0;
const fails = [];
const knowns = [];
function check(name, got, want) {
  if (got === want) { pass++; }
  else { fail++; fails.push(`${name}: got ${got}, want ${want}`); }
}
function checkKnown(name, got, want) {
  known++;
  knowns.push(`${name}: エンジン ${got} / 公表 ${want}（既知の差異）`);
}
const OPTS = { roundingUnit: 1 };

// ============================================================================
// A節: 市公式試算例（市の表示所得で入力）
// 市の内訳: 均等割 99,506円（妻55,753円＋夫43,753円）、所得割 214,957円
// （妻 220,000円×13.98%=30,756円、夫 1,670,000円×11.03%=184,201円）、
// 平等割 33,972円、合計 348,435円。
// 区分別合計の手計算（市公式の料率表×試算例の表示所得・年齢帯）:
//   医療: 所得割 (1,670,000+220,000)×7.79%=147,231
//         均等割 30,900×2=61,800 / 平等割 19,900 → 228,931円
//   支援: 所得割 1,890,000×2.94%=55,566
//         均等割 11,600×2=23,200 / 平等割 7,500 → 86,266円
//   介護: 所得割 220,000×2.95%=6,490（妻のみ40〜64歳）
//         均等割 12,000 / 平等割 5,800 → 24,290円
//   子ども: 所得割 1,890,000×0.30%=5,670
//         均等割 1,253×2=2,506 / 平等割 772 → 8,948円
//   合計 228,931+86,266+24,290+8,948 = 348,435円（市の合計と一致）
// ============================================================================
const a = Engine.compute(data, OPTS, {
  members: [
    M(67, 2100000, { judgement: 1950000, earner: true }),  // 夫: 年金所得2,100,000円（年金収入320万円）。判定は年金所得-15万円
    M(64, 650000, { judgement: 650000, earner: true }),    // 妻: 給与所得650,000円（市の表示所得。改正前控除55万円の値）
  ],
  householdType: 'normal',
});
check('公式試算例 医療分', a.components.medical, 228931);
check('公式試算例 支援分', a.components.support, 86266);
check('公式試算例 介護分', a.components.care, 24290);
check('公式試算例 子ども分', a.components.child, 8948);
check('公式試算例 合計', a.total, 348435);

// A節 KNOWN: 給与収入120万円からの端から端まで。
// 妻の給与所得は正しくは55万円（令和7年分・最低保障65万円）。エンジン334,455円。
const aE2E = Engine.compute(data, OPTS, {
  members: [
    M(67, Engine.pensionIncome(3200000, 67), { judgement: Engine.pensionIncome(3200000, 67) - 150000, earner: true }),
    M(64, Engine.salaryIncome(1200000), { judgement: Engine.salaryIncome(1200000), earner: true }),
  ],
  householdType: 'normal',
});
checkKnown('公式試算例 端から端まで（給与収入120万円→給与所得55万円）', aE2E.total, 348435);

// ============================================================================
// B節: kokuhoryo.jp 給与早見表（二次情報・参考値）
// 列: 単身20〜39歳 / 単身40〜64歳 / 夫婦40〜64歳 / 夫婦＋子2人（45歳・45歳・10歳・5歳）
// 行: 給与収入（万円）。収入は1人のみ。
// ============================================================================
const salaryTable = [
  // [収入, 単身20-39, 単身40-64, 夫婦40-64, 夫婦＋子2人]
  [0, 21576, 26916, 43641, 62766],
  [100, 21576, 26916, 43641, 62766],
  [150, 103864, 130494, 131454, 163329],
  [200, 170092, 214147, 240801, 229035],
  [250, 208697, 263077, 318830, 277965],
  [300, 247302, 312007, 367760, 389661],
  [400, 328924, 415459, 471212, 534962],
  [500, 417164, 527299, 583052, 646802],
  [600, 505404, 639139, 694892, 758642],
  [700, 598056, 756571, 811809, 875559],
  [800, 697326, 867326, 911079, 974829],
  [1000, 912411, 1082411, 1120866, 1126138],
];
for (const [rev, singleYoung, singleMid, couple, family] of salaryTable) {
  const inc = Engine.salaryIncome(rev * 10000);
  const mk = (age) => Engine.compute(data, OPTS, {
    members: [M(age, inc, { earner: true })],
    householdType: 'normal',
  });
  check(`給与${rev}万円 単身20-39歳`, mk(30).total, singleYoung);
  check(`給与${rev}万円 単身40-64歳`, mk(45).total, singleMid);
  check(`給与${rev}万円 夫婦40-64歳`, Engine.compute(data, OPTS, {
    members: [M(45, inc, { earner: true }), M(45, 0)],
    householdType: 'normal',
  }).total, couple);
  check(`給与${rev}万円 夫婦＋子2人`, Engine.compute(data, OPTS, {
    members: [M(45, inc, { earner: true }), M(45, 0), M(10, 0), M(5, 0, { preschool: true })],
    householdType: 'normal',
  }).total, family);
}

// ============================================================================
// C節: kokuhoryo.jp 年金早見表（二次情報・参考値）
// 列: 単身65〜74歳 / 夫婦65〜74歳（年金は1人のみ、2人とも70歳で計算）。
// 判定所得は年金所得-15万円（65歳以上の年金所得控除）。
// ============================================================================
const pensionTable = [
  // [年金収入, 単身, 夫婦]
  [100, 21576, 34701],
  [120, 21576, 34701],
  [150, 21576, 34701],
  [180, 65743, 87619],
  [200, 109379, 109679],
  [220, 131439, 131739],
  [250, 178916, 199530],
  [280, 212006, 232620],
  [300, 234066, 277819],
  [400, 325063, 368816],
];
for (const [rev, single, couple] of pensionTable) {
  const inc = Engine.pensionIncome(rev * 10000, 70);
  const jud = Math.max(0, inc - 150000);
  check(`年金${rev}万円 単身65-74歳`, Engine.compute(data, OPTS, {
    members: [M(70, inc, { judgement: jud, earner: rev > 125 })],
    householdType: 'normal',
  }).total, single);
  check(`年金${rev}万円 夫婦65-74歳`, Engine.compute(data, OPTS, {
    members: [M(70, inc, { judgement: jud, earner: rev > 125 }), M(70, 0)],
    householdType: 'normal',
  }).total, couple);
}

// ============================================================================
// D節: 特定世帯の派生チェック（市公式の割合から導いた額。照合には数えない）
// 70歳単身・所得なし・7割軽減・特定世帯。
// 医療: 均等割 30,900-21,630=9,270 / 平等割 9,950-6,965=2,985 → 12,255円
// 支援: 均等割 11,600-8,120=3,480 / 平等割 3,750-2,625=1,125 → 4,605円
// 介護: 対象外 → 0円
// 子ども: 均等割 1,197-838 + 56-40 = 375 / 平等割 772-541=231 → 606円
// 合計 17,466円
// ============================================================================
const d = Engine.compute(data, OPTS, {
  members: [M(70, 0)],
  householdType: 'tokutei',
});
check('派生 特定世帯 医療分', d.components.medical, 12255);
check('派生 特定世帯 支援分', d.components.support, 4605);
check('派生 特定世帯 介護分', d.components.care, 0);
check('派生 特定世帯 子ども分', d.components.child, 606);
check('派生 特定世帯 合計', d.total, 17466);

console.log(`\n平塚市 照合: pass=${pass} known=${known} fail=${fail}`);
if (fails.length) { console.log('--- FAILURES ---'); fails.forEach(f => console.log(f)); }
if (knowns.length) { console.log('--- 既知の差異（上記コメント参照） ---'); knowns.forEach(f => console.log(f)); }
process.exit(fail ? 1 : 0);
