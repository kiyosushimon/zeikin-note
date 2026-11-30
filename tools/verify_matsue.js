// 松江市 国保照合
// 出典: 松江市公式「保険料一般」
//   https://www.city.matsue.lg.jp/soshikikarasagasu/kenkofukushibu_hokennenkinka/kokuho_kokuminnenkin/1/kokuhoryou/26775.html
// 料率は同ページの料率表で確認（医療7.98%/31,380円/19,560円、
// 支援2.61%/11,560円/7,320円、介護2.38%/11,280円/5,640円、
// 子ども0.28%/1,200円＋18歳以上60円/820円、限度額67万/26万/17万/3万円）。
// 特定世帯・特定継続世帯の平等割額は医療分（9,780円／14,670円）と
// 支援分（3,660円／5,490円）のみ市公式ページに明記。介護分・子ども分は
// 公式ページに記載なし（子ども分は per_household_fixed に入れず
// エンジンの一般則で計算。介護分は通常額と同額で固定）。
// 端数: 区分ごとに10円未満切捨て（kokuhoryo.jp の「計算の細かい決まり」
// による二次情報。市公式ページ・条例での確認は未実施）。
// 所得割の算定方式（加入者ごと/世帯合算）は市公式ページに明記なし。
// エンジン既定の加入者ごとで計算し早見表と一致する（1人稼ぎ世帯では
// 両方式の差は出ない。kokuhoryo.jp は「所得割（世帯合計）：1円未満
// 切り捨て」としている）。
// 市公式ページに計算例・目安表がないため公式照合は未実施で「照合前」。
// 以下のチェックはすべて参考チェック（二次情報 kokuhoryo.jp
// https://kokuhoryo.jp/city/matsue/ の早見表の再現。照合ケースに数えない）。
// kokuhoryo.jp は「公式の計算例と一致を確認済み」と表示しているが、
// その計算例の所在は市公式ページ上で確認できていない。
// 収入→所得の換算はエンジンの換算表（令和7年分。給与所得控除の最低保障
// 65万円、年金控除110万円）で再現し、端から端まで確認する。
// 特定世帯のチェックは派生（公式の公表数値ではない）。
// KNOWN差異: 退職のしおりの松江市値（単身・40歳未満・給与300万円
// 244,600円）は kokuhoryo 値244,720円と120円違う。kokuhoryo 値を優先する。
const fs = require('fs');
const path = require('path');
const Engine = require('../js/kokuho-engine.js');
const data = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'kokuho', 'matsue.json'), 'utf8'));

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

// ---- 参考チェック（二次情報 kokuhoryo.jp 松江市ページの早見表。照合に数えない） ----
let rpass = 0, rfail = 0;
function rcheck(name, got, want) {
  if (got === want) { rpass++; console.log(`OK [参考] ${name}: ${got}`); }
  else { rfail++; console.log(`NG [参考] ${name}: got ${got}, want ${want}`); }
}
function single(revenue, age) {
  return Engine.compute(data, { roundingUnit: 10 }, {
    members: [M(age, Engine.salaryIncome(revenue), { earner: true })],
    householdType: 'normal',
  }).total;
}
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
// 年金・単身65〜74歳（70歳）。判定所得は年金所得から15万円控除。
function pensionSingle(revenue) {
  const inc = Engine.pensionIncome(revenue, 70);
  return Engine.compute(data, { roundingUnit: 10 }, {
    members: [M(70, inc, { judgement: inc - 150000, earner: true })],
    householdType: 'normal',
  }).total;
}
// 年金・夫婦65〜74歳（2人とも70歳）・年金は1人のみ
function pensionCouple(revenue) {
  const inc = Engine.pensionIncome(revenue, 70);
  return Engine.compute(data, { roundingUnit: 10 }, {
    members: [
      M(70, inc, { judgement: inc - 150000, earner: true }),
      M(70, 0),
    ],
    householdType: 'normal',
  }).total;
}

// 給与収入の早見表（12行×4列）
const salaryRows = [
  [0, 21560, 26630, 43280, 62600],
  [1000000, 21560, 26630, 43280, 62600],
  [1500000, 103160, 126690, 127780, 159990],
  [2000000, 168630, 206730, 233350, 222260],
  [2500000, 206680, 253110, 308590, 268640],
  [3000000, 244720, 299480, 354960, 377630],
  [4000000, 325160, 397530, 453010, 517420],
  [5000000, 412120, 503530, 559010, 623420],
  [6000000, 499080, 609530, 665010, 729420],
  [7000000, 590380, 720820, 776300, 840710],
  [8000000, 688210, 840070, 895550, 959960],
  [10000000, 900180, 1070180, 1093990, 1111330],
];
for (const [rev, s20, s40, cp, fm] of salaryRows) {
  const label = rev === 0 ? '収入なし' : `給与${rev / 10000}万円`;
  rcheck(`松江 早見表 単身20〜39歳 ${label}`, single(rev, 30), s20);
  rcheck(`松江 早見表 単身40〜64歳 ${label}`, single(rev, 45), s40);
  rcheck(`松江 早見表 夫婦40〜64歳 ${label}`, couple(rev), cp);
  rcheck(`松江 早見表 夫婦＋子2人 ${label}`, family(rev), fm);
}

// 年金収入の早見表（10行×2列）
const pensionRows = [
  [1000000, 21560, 34820],
  [1200000, 21560, 34820],
  [1500000, 21560, 34820],
  [1800000, 65280, 87380],
  [2000000, 108600, 109120],
  [2200000, 130340, 130860],
  [2500000, 177320, 198300],
  [2800000, 209930, 230910],
  [3000000, 231670, 275870],
  [4000000, 321350, 365550],
];
for (const [rev, sg, cp] of pensionRows) {
  rcheck(`松江 早見表 単身65〜74歳 年金${rev / 10000}万円`, pensionSingle(rev), sg);
  rcheck(`松江 早見表 夫婦65〜74歳 年金${rev / 10000}万円`, pensionCouple(rev), cp);
}

console.log(`松江 参考（早見表）: pass=${rpass} fail=${rfail}`);

// ---- 派生チェック（公式の公表数値ではない）: 単身70歳・年金収入300万円・特定世帯。
// 判定所得175万円のため軽減なし。平等割は医療9,780円・支援3,660円・
// 介護5,640円（対象外のため通常額）。子ども分は820円の2分の1＝410円で
// 計算（円単位の端数処理は未確認。区分の10円未満切捨てで吸収される）。
const t1 = Engine.compute(data, { roundingUnit: 10 }, {
  members: [M(70, Engine.pensionIncome(3000000, 70), { judgement: 1750000, earner: true })],
  householdType: 'tokutei',
});
check('松江 特定世帯(派生) 医療分', t1.components.medical, 158460);
check('松江 特定世帯(派生) 支援分', t1.components.support, 53580);
check('松江 特定世帯(派生) 介護分', t1.components.care, 0);
check('松江 特定世帯(派生) 子ども分', t1.components.child, 5780);
check('松江 特定世帯(派生) 合計', t1.total, 217820);

console.log(`\n松江 合計: pass=${pass} fail=${fail} (参考: pass=${rpass} fail=${rfail})`);
process.exit(fail || rfail ? 1 : 0);
