// 秦野市 国保照合
// 出典1: 秦野市公式「一世帯当たりの保険税額の決まり方(令和8年度)」
// https://www.city.hadano.kanagawa.jp/soshiki/5/1038/5/4/3561.html
// （料率表・計算例・軽減判定表。更新日2026年04月01日）
// 出典2: 秦野市議会議案第15号「秦野市国民健康保険税条例の一部を改正する条例」
// （令和8年2月26日提出）
// https://www.city.hadano.kanagawa.jp/material/files/group/70/gg15.pdf
// （子ども分均等割1,150円・18歳以上均等割50円・世帯別平等割1,000円を
// 第12条の3〜第12条の5で、軽減減額額27値を第16条で定める。
// 資料1 (3) 所得階層別の保険税額（50歳2人世帯・改定後）9行も同PDF内。
// 第16条第2項は未就学児の均等割半額が「法定軽減後の被保険者均等割額」に
// 10分の5を乗じて減額する旨、第16条第4項は18歳未満被保険者の子ども分
// 均等割額の全額減額を定める。第12条の2の子ども分所得割に年齢の限定は
// なく、所得割は全年齢の加入者の賦課基準額に課す（エンジンと同じ）。）
// 出典3: 神奈川県公式「令和8年度 神奈川県内の市町村における国民健康保険料
// （税）率等の状況」PDF（秦野市は12番目の行）
// https://www.pref.kanagawa.jp/documents/23428/hokennryouritu.pdf
// （料率・賦課限度額は出典1・出典2と同値。ただし子ども分均等割欄の1,200円は
// 条例の内訳1,150円＋50円の成人合計額で、他市の同欄（被保険者均等割額のみ）
// と定義が異なる。JSONは条例の内訳を採用）
// 出典4: 市公式「令和8年度用保険税計算式」PDF（出典1からリンク）
// https://www.city.hadano.kanagawa.jp/material/files/group/39/R8sisan.pdf
// （料率表・軽減判定基準・試算用シート。試算用シートは区分ごとの年税額に
// 「100円未満切捨」を明記する。端数処理の公式確認の根拠）
// 出典5: 市公式「国民健康保険税の試算」ページ
// https://www.city.hadano.kanagawa.jp/soshiki/5/1038/5/4/3684.html
// 試算システム本体は外部サイト https://hscloud.sunnet.co.jp/kokuho_hadano_R8/
// （入力フォーム式のため本スクリプトでは操作せず、URLのみ記録。
// なお同ページの注意事項に「保険税の減免または軽減が適用になる場合は
// 正しく試算ができない場合がございます」とあり、軽減世帯の照合源には
// 向かない。軽減なしの世帯の試算システム照合は未実施のまま残置）
// 出典1の計算例は公表額そのままでは照合に使えない。3点の不整合がある:
// (1) 見出しが「令和7年度」（令和8年度の料率で計算しているのに年度が違う）
// (2) 2割軽減に当たる世帯（判定所得202万円≦43万円＋57万円×3人＝214万円）を
// 軽減なしで計算している
// (3) 各区分の公表額が「100円未満切捨て」の表示と合わず、1,000円未満切捨ての値
// （医療212,000円は212,221円の1,000円未満切捨て、支援83,000円は83,885円の
// 同様、介護68,000円は68,385円の同様、子ども8,000円は8,011円の同様）
// ただし計算例の入力値（夫の給与収入300万円→所得2,020,000円→課税所得
// 1,590,000円）と区分ごとの中間値（所得割・均等割・平等割の額）は公式の
// 印刷値として使える。B節では中間値12件を料率から再計算して確認し、
// 公式の軽減判定基準（2割軽減）と公式の端数規則（区分ごと100円未満切捨て、
// 出典1の表記＋出典4の試算用シート）を適用した正しい額（合計343,300円）を
// エンジン出力と照合する。公表額371,000円との差27,700円は市の計算例の誤り
// （軽減の脱落＋端数の誤り）として KNOWN に分離する。
// 端数: 区分ごと100円未満切捨て。出典1の計算例は各区分に「（100円未満
// 切捨て）」と明記し、出典4の試算用シートも区分ごとの年税額に「100円未満
// 切捨」を明記する。条例本文での端数処理の条文確認は未実施（議案第15号は
// 改正部分のみで端数条文を含まない）。
// 所得割は加入者ごとに算出（出典1の算定方法「対象者個人ごと」＋県一覧の注記
// 「旧ただし書方式」による）。
// 子ども分均等割は18歳以上1,200円／人（1,150円＋50円）、18歳未満は全額軽減で
// 0円（出典1の注記原文＋出典2の第12条の3・第12条の4・第16条第4項）。
// D・E節は二次情報（kokuhoryo.jp「秦野市の国民健康保険税」ページ
// https://kokuhoryo.jp/city/hadano/ 、更新日2026年11月3日）の年収別早見表・
// 年金早見表との再現確認。二次情報のため照合ケースには数えない。
// モデルケースは同ページの注記による（小田原市と同じ型。判定所得は年金所得
// −15万円で渡す）。
const fs = require('fs');
const path = require('path');
const Engine = require('../js/kokuho-engine.js');
const data = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'kokuho', 'hadano.json'), 'utf8'));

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

let pass = 0, known = 0, fail = 0;
const fails = [];
const knowns = [];
function check(name, got, want) {
if (got === want) { pass++;}
else { fail++; fails.push(`${name}: got ${got}, want ${want}`);}
}
function checkKnown(name, got, want) {
known++;
knowns.push(`${name}: エンジン ${got} / 公表 ${want}（既知の差異）`);
}
function ceilYen(x) { return Math.ceil(x - 1e-9);}
function floorYen(x) { return Math.floor(x + 1e-9);}
const OPTS = { roundingUnit: 100};
const comp = data.rate_record.components;

// ---------- A. 議案第15号資料1 (3) 所得階層別の保険税額（50歳2人世帯・改定後） ----------
// 「所得」は世帯の総所得金額等（夫のみ所得あり・妻0円と読む。6行がこの前提で
// 完全一致すること自体が前提の裏付け）。50歳2人世帯のため介護分は2人分、
// 子ども分均等割は18歳以上1,200円×2人。軽減行: 145万円は2割軽減
// （判定所得145万円≦43万円＋57万円×2人＝157万円）、99万円は5割軽減
// （≦43万円＋31万円×2人＝105万円）、43万円は7割軽減（≦43万円）。
// 所得500万円以上の3行は、市の表が介護分の賦課限度額17万円を適用して
// いない。エンジン（限度額適用）は500万円787,400円／600万円898,700円／
// 700万円1,010,000円だが、市の表は限度額なしの計算（介護分500万円173,800円・
// 600万円205,300円・700万円236,800円）とちょうど一致する。限度額は条例・
// 料率ページで定められており、表側の限度額の脱落として KNOWN に分離し、
// 限度額なしの手計算が市の表と一致すること自体は check() で確認する。
// 99万円行のみ200円の差がある。内訳を手計算すると医療81,400円／支援32,000円／
// 介護32,500円／子ども3,300円＝149,200円で、他の行・議案第16条の減額額27値・
// 公式計算例の中間値と整合する前提では再現できないため、市の表側の誤記
// （熊本市の誤記判定と同じ扱い）として KNOWN に分離する。
function uncappedTotal(income) {
const b = Math.max(0, income - 430000);
function floor100(x) { return Math.floor(x / 100 + 1e-9) * 100; }
function cpt(rate, pc, ph) {
return floor100(floorYen(b * rate) + pc + ph);
}
return cpt(comp.medical.income_rate, 26500 * 2, 23700)
+ cpt(comp.support.income_rate, 10000 * 2, 8800)
+ cpt(comp.care.income_rate, 11600 * 2, 6700)
+ cpt(comp.child.income_rate, 1200 * 2, 1000);
}
const incomeRows = [
[7000000, 1076800],
[6000000, 934000],
[5000000, 791200],
[4000000, 648400],
[3000000, 505600],
[2000000, 362800],
[1450000, 256400],
[990000, 149000],
[430000, 41500],
];
incomeRows.forEach(function (r) {
const t = Engine.compute(data, OPTS, {
members: [M(50, r[0], { earner: true}), M(50, 0)],
householdType: 'normal',
});
if (r[0] >= 5000000) {
check(`秦野 議案資料1 所得${r[0]}円・50歳2人世帯（限度額なしの表の再計算）`, uncappedTotal(r[0]), r[1]);
checkKnown(`秦野 議案資料1 所得${r[0]}円・50歳2人世帯（介護分限度額の脱落）`, t.total, r[1]);
} else if (r[0] === 990000) {
checkKnown(`秦野 議案資料1 所得${r[0]}円・50歳2人世帯`, t.total, r[1]);
} else {
check(`秦野 議案資料1 所得${r[0]}円・50歳2人世帯`, t.total, r[1]);
}
});

// ---------- B. 市公式の計算例（中間値の確認と正しい額） ----------
// 夫40歳・妻30歳・未就学児の3人世帯、夫の給与収入3,000,000円（給与所得控除後
// 2,020,000円、課税所得金額1,590,000円）。公式ページに印刷された区分ごとの
// 中間値を料率から再計算して確認する。
const base = 1590000;
check('秦野 公式計算例 中間値 所得割 医療分', floorYen(base * comp.medical.income_rate), 122271);
check('秦野 公式計算例 中間値 所得割 支援分', floorYen(base * comp.support.income_rate), 50085);
check('秦野 公式計算例 中間値 所得割 介護分', floorYen(base * comp.care.income_rate), 50085);
check('秦野 公式計算例 中間値 所得割 子ども分', floorYen(base * comp.child.income_rate), 4611);
check('秦野 公式計算例 中間値 均等割 医療分', comp.medical.per_capita * 2 + comp.medical.per_capita / 2, 66250);
check('秦野 公式計算例 中間値 均等割 支援分', comp.support.per_capita * 2 + comp.support.per_capita / 2, 25000);
check('秦野 公式計算例 中間値 均等割 介護分', comp.care.per_capita * 1, 11600);
check('秦野 公式計算例 中間値 均等割 子ども分', (comp.child.per_capita + comp.child.per_capita_adult_addon) * 2, 2400);
check('秦野 公式計算例 中間値 平等割 医療分', comp.medical.per_household, 23700);
check('秦野 公式計算例 中間値 平等割 支援分', comp.support.per_household, 8800);
check('秦野 公式計算例 中間値 平等割 介護分', comp.care.per_household, 6700);
check('秦野 公式計算例 中間値 平等割 子ども分', comp.child.per_household, 1000);

// 正しい端から端までの額（2割軽減を適用、区分ごと100円未満切捨て）。
// 医療194,200円／支援77,100円／介護64,700円／子ども7,300円／合計343,300円。
// 公表額371,000円との差27,700円は市の計算例の誤り（軽減の脱落＋端数の誤り）。
const exCorrect = Engine.compute(data, OPTS, {
members: [
M(40, 2020000, { earner: true}),
M(30, 0),
M(5, 0, { preschool: true}),
],
householdType: 'normal',
});
check('秦野 公式計算例の正しい額 医療分', exCorrect.components.medical, 194200);
check('秦野 公式計算例の正しい額 支援分', exCorrect.components.support, 77100);
check('秦野 公式計算例の正しい額 介護分', exCorrect.components.care, 64700);
check('秦野 公式計算例の正しい額 子ども分', exCorrect.components.child, 7300);
check('秦野 公式計算例の正しい額 合計', exCorrect.total, 343300);
checkKnown('秦野 公式計算例 合計（公表額との差）', exCorrect.total, 371000);

// 公表額の再現（軽減なし・各区分1,000円未満切捨て）。これは公表額の再現で
// あって照合ではない。
const exPrinted = Engine.compute(data, { roundingUnit: 1000}, {
members: [
M(40, 2020000, { judgement: 3000000, earner: true}),
M(30, 0),
M(5, 0, { preschool: true}),
],
householdType: 'normal',
});
check('秦野 公式計算例（公表額の再現） 医療分', exPrinted.components.medical, 212000);
check('秦野 公式計算例（公表額の再現） 支援分', exPrinted.components.support, 83000);
check('秦野 公式計算例（公表額の再現） 介護分', exPrinted.components.care, 68000);
check('秦野 公式計算例（公表額の再現） 子ども分', exPrinted.components.child, 8000);
check('秦野 公式計算例（公表額の再現） 合計', exPrinted.total, 371000);

// ---------- C. 議案第15号 第16条の軽減減額額27値 ----------
// 減額額 = 料額×軽減割合の1円未満切上げ。子ども分均等割は1,150円分と
// 18歳以上均等割50円分を別々に切り上げて合算する。
const table16 = {
// [軽減割合, 均等割1人当たり（医療・後期・介護・子ども）, 平等割1世帯当たり（同）]
0.7: {
perCapita: [18550, 7000, 8120, 840],
perHousehold: [16590, 6160, 4690, 700],
},
0.5: {
perCapita: [13250, 5000, 5800, 600],
perHousehold: [11850, 4400, 3350, 500],
},
0.2: {
perCapita: [5300, 2000, 2320, 240],
perHousehold: [4740, 1760, 1340, 200],
},
};
Object.keys(table16).forEach(function (rateKey) {
const rate = parseFloat(rateKey);
const want = table16[rateKey];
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
check(`秦野 議案15条 軽減${rate * 10}割 均等割 ${['医療', '後期', '介護', '子ども'][i]}`, g, want.perCapita[i]);
});
gotPh.forEach(function (g, i) {
check(`秦野 議案15条 軽減${rate * 10}割 平等割 ${['医療', '後期', '介護', '子ども'][i]}`, g, want.perHousehold[i]);
});
});

// ---------- D. 二次情報：年収別早見表（給与収入） ----------
// [給与収入, 単身20〜39歳, 単身40〜64歳, 夫婦40〜64歳, 夫婦＋子2人]
const salaryRows = [
[0, 21200, 26600, 41500, 57900],
[1000000, 21200, 26600, 41500, 57900],
[1500000, 103500, 131300, 129200, 156600],
[2000000, 170100, 216400, 238000, 223600],
[2500000, 209000, 266300, 315600, 273600],
[3000000, 248000, 316300, 365600, 381800],
[4000000, 330300, 421900, 471200, 526000],
[5000000, 419300, 536100, 585400, 640200],
[6000000, 508400, 650400, 699700, 754400],
[7000000, 602000, 770500, 809700, 864400],
[8000000, 702200, 872200, 909900, 964600],
[10000000, 919100, 1089100, 1118000, 1125400],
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
check(`秦野 早見表 給与${r[0]}円 列${k + 1}`, t.total, r[k + 1]);
}
});

// ---------- E. 二次情報：年金収入の早見表（65歳以上） ----------
// [年金収入, 単身65〜74歳, 夫婦65〜74歳]
const pensionRows = [
[1000000, 21200, 32600],
[1200000, 21200, 32600],
[1500000, 21200, 32600],
[1800000, 65500, 84400],
[2000000, 109200, 106600],
[2200000, 131400, 128900],
[2500000, 179000, 194900],
[2800000, 212400, 228400],
[3000000, 234700, 272400],
[4000000, 326400, 364100],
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
check(`秦野 早見表 年金${r[0]}円 列${k + 1}`, t.total, r[k + 1]);
}
});

// ---------- F. 構造チェック ----------
// 賦課限度額の合計は67万＋26万＋17万＋3万＝113万円。
check('秦野 賦課限度額合計',
comp.medical.cap + comp.support.cap + comp.care.cap + comp.child.cap, 1130000);
// 子ども分均等割は18歳以上1,200円（1,150円＋50円）。
check('秦野 子ども分18歳以上均等割合計',
comp.child.per_capita + comp.child.per_capita_adult_addon, 1200);

console.log(`\n秦野: pass=${pass} known=${known} fail=${fail}`);
if (fails.length) fails.forEach(function (f) { console.log(`NG ${f}`);});
if (knowns.length) knowns.forEach(function (k) { console.log(`KNOWN ${k}`);});
process.exit(fail? 1: 0);
