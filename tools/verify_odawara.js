// 小田原市 国保照合
// 出典1: 小田原市公式「国民健康保険料率について」
// https://www.city.odawara.kanagawa.jp/field/welfare/national-h/hokenryou/h28-ryouritu.html
// （料率表・公式計算例1件。計算例: 夫66歳・賦課基準額1,500,000円＋
// 妻62歳・0円の2人世帯。区分別・合計が全件一致）
// 出典2: 神奈川県公式「令和8年度 神奈川県内の市町村における国民健康保険料
// （税）率等の状況」PDF（小田原市は7番目の行）
// https://www.pref.kanagawa.jp/documents/23428/hokennryouritu.pdf
// （料率・賦課限度額は出典1と同値。子ども分は均等割1,108円・平等割782円・
// 18歳以上均等割52円）
// 出典3: 小田原市議会令和8年3月定例会議案第41号説明資料
// https://www.city.odawara.kanagawa.jp/global-image/units/717106/1-20260206181755_b6985b1c35af1d.pdf
// （子ども・子育て支援納付金賦課額の新設、軽減基準の5割31万円・2割57万円への引上げ）
// 端数: 区分ごとに100円未満切捨て（出典1の計算例に各区分「※100円未満切り捨て」と
// 明記され、4区分すべて再現。条例本文での条文確認は未実施）。所得割は加入者
// ごとに算出（県公式ページの一般説明「被保険者ごとに計算したものを世帯単位で
// 合算」＋県一覧の注記「旧ただし書方式」による。市条例本文での確認は未実施）。
// 子ども分均等割は18歳以上1,160円／人（1,108円＋52円）、18歳に達する日以後の
// 最初の3月31日以前である者は全額減額で0円（出典1の注記原文）。
// B・C節は二次情報（kokuhoryo.jp「小田原市の国民健康保険料」ページ
// https://kokuhoryo.jp/city/odawara/ 、更新日2026年10月17日）の年収別早見表・
// 年金早見表との再現確認。二次情報のため照合ケースには数えない。
// モデルケースは同ページの注記による: 給与は単身20〜39歳を30歳・単身40〜64歳を
// 45歳・夫婦40〜64歳を2人とも45歳・夫婦＋子2人を45歳・45歳・10歳・5歳（未就学児）
// とし、収入は1人のみ。年金は65〜74歳を70歳とし、判定所得は年金所得−15万円
// （同ページの軽減判定の注記による。エンジンは年金15万円控除を未実装のため
// judgement で明示して渡す）。
const fs = require('fs');
const path = require('path');
const Engine = require('../js/kokuho-engine.js');
const data = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'kokuho', 'odawara.json'), 'utf8'));

function M(age, income, opts = {}) {
return {
age,
income,
judgementIncome: opts.judgement!== undefined? opts.judgement: income,
earner:!!opts.earner,
preschool:!!opts.preschool,
depNd: 0, depD: 0, selfCredit: false,
};
}

let pass = 0, fail = 0;
const fails = [];
function check(name, got, want) {
if (got === want) { pass++;}
else { fail++; fails.push(`${name}: got ${got}, want ${want}`);}
}
const OPTS = { roundingUnit: 100};

// ---------- A. 市公式の計算例 ----------
// 夫66歳（賦課基準額1,500,000円＝総所得1,930,000円）＋妻62歳（0円）の2人世帯。
// 夫は医療・後期・子ども分が該当、妻は全区分が該当（介護分は妻のみ）。
const ex = Engine.compute(data, OPTS, {
members: [M(66, 1930000, { earner: true}), M(62, 0)],
householdType: 'normal',
});
check('小田原 公式計算例 医療分', ex.components.medical, 182300);
check('小田原 公式計算例 支援分', ex.components.support, 71400);
check('小田原 公式計算例 介護分', ex.components.care, 17000);
check('小田原 公式計算例 子ども分', ex.components.child, 7300);
check('小田原 公式計算例 合計', ex.total, 278000);

// ---------- B. 二次情報：年収別早見表（給与収入） ----------
// [給与収入, 単身20〜39歳, 単身40〜64歳, 夫婦40〜64歳, 夫婦＋子2人]
const salaryRows = [
[0, 20100, 25200, 40300, 57600],
[1000000, 20100, 25200, 40300, 57600],
[1500000, 97000, 122000, 121900, 150700],
[2000000, 158800, 199900, 223300, 211600],
[2500000, 194700, 245300, 295800, 257100],
[3000000, 230600, 290700, 341200, 360400],
[4000000, 306700, 386900, 437200, 494900],
[5000000, 388800, 490600, 541100, 598700],
[6000000, 471000, 594500, 645000, 702700],
[7000000, 557200, 703500, 754000, 811500],
[8000000, 649600, 819600, 859200, 916900],
[10000000, 849900, 1019900, 1059500, 1117000],
];
function salaryHousehold(kind, revenue) {
const income = Engine.salaryIncome(revenue);
if (kind === 0) return { members: [M(30, income, { earner: true})], householdType: 'normal'};
if (kind === 1) return { members: [M(45, income, { earner: true})], householdType: 'normal'};
if (kind === 2) return { members: [M(45, income, { earner: true}), M(45, 0)], householdType: 'normal'};
return {
members: [M(45, income, { earner: true}), M(45, 0), M(10, 0), M(5, 0, { preschool: true})],
householdType: 'normal',
};
}
salaryRows.forEach(function (r) {
for (let k = 0; k < 4; k++) {
const t = Engine.compute(data, OPTS, salaryHousehold(k, r[0]));
check(`小田原 早見表 給与${r[0]}円 列${k + 1}`, t.total, r[k + 1]);
}
});

// ---------- C. 二次情報：年金収入の早見表（65歳以上） ----------
// [年金収入, 単身65〜74歳, 夫婦65〜74歳]
const pensionRows = [
[1000000, 20100, 32000],
[1200000, 20100, 32000],
[1500000, 20100, 32000],
[1800000, 61400, 81200],
[2000000, 102100, 101600],
[2200000, 122700, 122200],
[2500000, 167000, 185100],
[2800000, 197800, 215900],
[3000000, 218300, 257900],
[4000000, 303100, 342700],
];
function pensionHousehold(kind, revenue) {
const income = Engine.pensionIncome(revenue, 70);
const judgement = Math.max(0, income - 150000);
if (kind === 0) return { members: [M(70, income, { judgement, earner: true})], householdType: 'normal'};
return { members: [M(70, income, { judgement, earner: true}), M(70, 0)], householdType: 'normal'};
}
pensionRows.forEach(function (r) {
for (let k = 0; k < 2; k++) {
const t = Engine.compute(data, OPTS, pensionHousehold(k, r[0]));
check(`小田原 早見表 年金${r[0]}円 列${k + 1}`, t.total, r[k + 1]);
}
});

// ---------- D. 構造チェック ----------
// 賦課限度額の合計は67万＋26万＋17万＋3万＝113万円。
const comp = data.rate_record.components;
check('小田原 賦課限度額合計',
comp.medical.cap + comp.support.cap + comp.care.cap + comp.child.cap, 1130000);
// 子ども分均等割は18歳以上1,160円（1,108円＋52円）。
check('小田原 子ども分18歳以上均等割合計',
comp.child.per_capita + comp.child.per_capita_adult_addon, 1160);

console.log(`\n小田原: pass=${pass} fail=${fail}`);
if (fails.length) fails.forEach(function (f) { console.log(`NG ${f}`);});
process.exit(fail? 1: 0);
