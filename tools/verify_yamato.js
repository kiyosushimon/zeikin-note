// 大和市 国保照合（照合前）
// 出典1: 神奈川県公式「令和8年度 神奈川県内の市町村における国民健康保険料
//   （税）率等の状況」PDF（大和市は14番目の行）
//   https://www.pref.kanagawa.jp/documents/23428/hokennryouritu.pdf
//   （医療分 7.80%・24,600円・25,200円・67万円／支援分 2.95%・10,200円・
//    10,200円・26万円／介護分 2.70%・12,600円・9,000円・17万円／子ども分
//    0.26%・1,200円・900円・18歳以上均等割60円・3万円）
// 出典2: 大和市公式 令和8年大和市議会第1回定例会議案書 議案第7号
//   「大和市国民健康保険税条例の一部を改正する条例について」
//   https://www.city.yamato.lg.jp/material/files/group/59/R803giannsyo.pdf
//   （令和8年2月25日提出・令和8年4月1日施行。子ども分の新設:
//    所得割0.26%（第12条）・均等割1,200円（第13条）・18歳以上均等割60円
//    （第14条）・平等割900円／特定世帯450円／特定継続世帯675円（第15条）。
//    軽減額も同議案の第23条第1項第1〜3号キ・ク・ケで確認）
// 出典3: 大和市国民健康保険税条例の一部を改正する条例（令和6年条例第8号、
//   令和6年3月28日公布）
//   https://www.city.yamato.lg.jp/material/files/group/10/jorei-R6-8.pdf
//   （医療・支援・介護分の現行税率と法定軽減の減額額表（第23条第1項）を確認。
//    医療分 7.80%・24,600円・25,200円、支援分 2.95%・10,200円・10,200円、
//    介護分 2.70%・12,600円・9,000円。平等割の特定世帯・特定継続世帯額は
//    医療分12,600円・18,900円、支援分5,100円・7,650円）
// 出典4: 大和市告示第68号（令和8年3月31日）減免取扱要綱の一部改正
//   （第27条＝旧第23条の条文番号の繰り下げと旧被扶養者減免を確認）
//
// 注意: 市公式の計算例・早見表・目安表・試算システムは見つかっていないため
//   provenance.verification.status は「照合前」。このスクリプトは公式の
//   計算例との照合ではなく、(a) JSONの料率・限度額の転記が出典1〜3と一致
//   すること、(b) エンジンの計算が手計算と一致すること（自己整合性）、
//   (c) 7割軽減ケースでエンジンの減額額が条例第23条第1項第1号の減額額表
//   （医療分均等割17,220円・平等割17,640円・支援分均等割7,140円・平等割
//   7,140円・介護分均等割8,820円・平等割6,300円・子ども分均等割840円・
//   18歳以上均等割42円・平等割630円）と一致すること、を確認する。
//   端数処理は未確認のため roundingUnit=1（1円単位）で計算し、合計値は
//   参考値として表示する。公式の試算が見つかり次第、照合済みに格上げする。
//   県の標準保険税率（大和市 医療分7.53%）は理論値であり実際の税率では
//   ないため使わない。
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

let pass = 0, fail = 0;
function check(name, got, want) {
  if (got === want) { pass++; console.log(`OK ${name}: ${got}`); }
  else { fail++; console.log(`NG ${name}: got ${got}, want ${want}`); }
}

// (a) 転記チェック: JSONの料率・限度額が出典1（県一覧PDF）・出典2（議案第7号）・
// 出典3（令和6年条例第8号）の値と一致する。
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

// (b) エンジン自己整合性チェック（手計算値。端数未確認のため roundingUnit=1）。
// ケースA: 単身・30歳・給与収入300万円（所得2,020,000円・軽減なし）。
// 医療173,820円／支援67,305円／介護0円／子ども6,294円／計247,419円。
const tA = Engine.compute(data, { roundingUnit: 1 }, {
  members: [M(30, Engine.salaryIncome(3000000), { earner: true })],
  householdType: 'normal',
});
check('大和 単身30歳 年収300万円 医療分', tA.components.medical, 173820);
check('大和 単身30歳 年収300万円 支援分', tA.components.support, 67305);
check('大和 単身30歳 年収300万円 介護分', tA.components.care, 0);
check('大和 単身30歳 年収300万円 子ども分', tA.components.child, 6294);
check('大和 単身30歳 年収300万円 合計', tA.total, 247419);

// ケースB: 単身・45歳・給与収入300万円（介護分あり）。
// 医療173,820円／支援67,305円／介護64,530円／子ども6,294円／計311,949円。
const tB = Engine.compute(data, { roundingUnit: 1 }, {
  members: [M(45, Engine.salaryIncome(3000000), { earner: true })],
  householdType: 'normal',
});
check('大和 単身45歳 年収300万円 介護分', tB.components.care, 64530);
check('大和 単身45歳 年収300万円 合計', tB.total, 311949);

// ケースC: 夫45歳・妻42歳・子15歳・子12歳、世帯主のみ給与収入500万円
// （所得3,560,000円・軽減なし）。子ども分均等割は大人2人分のみ。
// 医療367,740円／支援143,335円／介護118,710円／子ども11,558円／計641,343円。
const tC = Engine.compute(data, { roundingUnit: 1 }, {
  members: [
    M(45, Engine.salaryIncome(5000000), { earner: true }),
    M(42, 0),
    M(15, 0),
    M(12, 0),
  ],
  householdType: 'normal',
});
check('大和 4人世帯 年収500万円 医療分', tC.components.medical, 367740);
check('大和 4人世帯 年収500万円 支援分', tC.components.support, 143335);
check('大和 4人世帯 年収500万円 介護分', tC.components.care, 118710);
check('大和 4人世帯 年収500万円 子ども分', tC.components.child, 11558);
check('大和 4人世帯 年収500万円 合計', tC.total, 641343);

// (c) 法定軽減の減額額が条例第23条第1項の減額額表と一致することの確認。
// ケースD: 単身・30歳・給与収入98万円（所得330,000円・7割軽減）。
// 医療14,940円（均等割24,600−17,220＝7,380円＋平等割25,200−17,640＝7,560円）
// 支援6,120円（10,200−7,140＝3,060円×2）
// 子ども648円（均等割1,260−882＝378円＋平等割900−630＝270円）／計21,708円。
const tD = Engine.compute(data, { roundingUnit: 1 }, {
  members: [M(30, Engine.salaryIncome(980000), { earner: true })],
  householdType: 'normal',
});
check('大和 単身30歳 年収98万円 7割軽減 医療分', tD.components.medical, 14940);
check('大和 単身30歳 年収98万円 7割軽減 支援分', tD.components.support, 6120);
check('大和 単身30歳 年収98万円 7割軽減 子ども分', tD.components.child, 648);
check('大和 単身30歳 年収98万円 7割軽減 合計', tD.total, 21708);

// ケースE: 単身・30歳・給与収入130万円（所得650,000円・5割軽減）。
// 医療42,060円／支援16,690円／子ども1,652円／計60,402円。
const tE = Engine.compute(data, { roundingUnit: 1 }, {
  members: [M(30, Engine.salaryIncome(1300000), { earner: true })],
  householdType: 'normal',
});
check('大和 単身30歳 年収130万円 5割軽減 医療分', tE.components.medical, 42060);
check('大和 単身30歳 年収130万円 5割軽減 支援分', tE.components.support, 16690);
check('大和 単身30歳 年収130万円 5割軽減 子ども分', tE.components.child, 1652);
check('大和 単身30歳 年収130万円 5割軽減 合計', tE.total, 60402);

// ケースF: 単身・45歳・給与収入1,280万円（賦課限度額）。
// 医療670,000円／支援260,000円／介護170,000円／子ども29,252円／計1,129,252円。
const tF = Engine.compute(data, { roundingUnit: 1 }, {
  members: [M(45, Engine.salaryIncome(12800000), { earner: true })],
  householdType: 'normal',
});
check('大和 単身45歳 年収1280万円 医療分', tF.components.medical, 670000);
check('大和 単身45歳 年収1280万円 支援分', tF.components.support, 260000);
check('大和 単身45歳 年収1280万円 介護分', tF.components.care, 170000);
check('大和 単身45歳 年収1280万円 子ども分', tF.components.child, 29252);
check('大和 単身45歳 年収1280万円 合計', tF.total, 1129252);

// ケースG: 夫45歳・妻42歳・未就学児5歳、世帯主のみ給与収入400万円
// （所得2,760,000円・軽減なし）。未就学児の均等割5割軽減と子ども分
// 18歳未満全額軽減の両方が働き、子の子ども分均等割は0円になる。
// 医療268,440円／支援104,435円／介護97,110円／子ども9,478円／計479,463円。
const tG = Engine.compute(data, { roundingUnit: 1 }, {
  members: [
    M(45, Engine.salaryIncome(4000000), { earner: true }),
    M(42, 0),
    M(5, 0, { preschool: true }),
  ],
  householdType: 'normal',
});
check('大和 夫婦＋未就学児 年収400万円 医療分', tG.components.medical, 268440);
check('大和 夫婦＋未就学児 年収400万円 支援分', tG.components.support, 104435);
check('大和 夫婦＋未就学児 年収400万円 介護分', tG.components.care, 97110);
check('大和 夫婦＋未就学児 年収400万円 子ども分', tG.components.child, 9478);
check('大和 夫婦＋未就学児 年収400万円 合計', tG.total, 479463);

// ケースH: 特定世帯の平等割（夫婦のうち夫が後期高齢者医療へ移行し加入者1人）。
// 単身・45歳・給与収入300万円で householdType='tokutei'。
// 医療173,820−(25,200−12,600)＝161,220円／支援67,305−(10,200−5,100)＝62,205円／
// 介護64,530円（対象外のため通常額）／子ども6,294−(900−450)＝5,844円／
// 計293,799円。
const tH = Engine.compute(data, { roundingUnit: 1 }, {
  members: [M(45, Engine.salaryIncome(3000000), { earner: true })],
  householdType: 'tokutei',
});
check('大和 特定世帯 単身45歳 年収300万円 医療分', tH.components.medical, 161220);
check('大和 特定世帯 単身45歳 年収300万円 支援分', tH.components.support, 62205);
check('大和 特定世帯 単身45歳 年収300万円 介護分', tH.components.care, 64530);
check('大和 特定世帯 単身45歳 年収300万円 子ども分', tH.components.child, 5844);
check('大和 特定世帯 単身45歳 年収300万円 合計', tH.total, 293799);

console.log(`\n大和: pass=${pass} fail=${fail}（照合前: 公式の計算例との照合は未実施）`);
process.exit(fail ? 1 : 0);
