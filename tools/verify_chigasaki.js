// 茅ヶ崎市 国保照合
// 出典1: 茅ヶ崎市公式 令和8年度国民健康保険運営協議会資料2
//   「令和8年度想定保険料率と所得別保険料試算について」
//   https://www.city.chigasaki.kanagawa.jp/_res/projects/default_project/_page_/001/067/651/gidai202606162.pdf
//   （料率案・所得別保険料試算6行。モデルケース: 父母40歳以上2人＋
//    未成年の子供（未就学児ではない）2人の4人世帯、加入者に世帯主を含む）
// 出典2: 神奈川県公式「令和8年度 神奈川県内の市町村における国民健康保険料
//   （税）率等の状況」PDF（茅ヶ崎市は8番目の行）
//   https://www.pref.kanagawa.jp/documents/23428/hokennryouritu.pdf
//   （料率・賦課限度額は資料2と同値。子ども分は均等割919円・平等割1,119円・
//    18歳以上均等割65円）
// 出典3: 茅ヶ崎市公式 令和8年度国民健康保険運営協議会 概要
//   https://www.city.chigasaki.kanagawa.jp/_res/projects/default_project/_page_/001/067/651/gaiyou0616.pdf
//   （令和8年6月16日開催、原案のとおり答申）
// 端数: 区分ごとに100円未満切捨て（試算6行の再計算で確定。条例本文での
// 条文確認は未実施）。所得割は加入者ごとに算出（県公式ページの一般説明
// 「被保険者ごとに計算したものを世帯単位で合算」＋県一覧の注記「旧ただし
// 書方式」による。市条例本文での確認は未実施）。
// 子ども分均等割は18歳以上984円／人（919円＋65円）、18歳未満は全額軽減で
// 0円（資料2の注記原文）。
// 注意: 試算表の列見出しは「7年度保険料額 8年度保険料額」の順に読めるが、
// 再計算により先の金額が8年度額であることを確定（増減額・増減率は8年度−
// 7年度の増加分と一致）。資料1のOCRでは医療分の均等割・平等割が逆に見える
// 箇所があるが、資料2の合計欄（均等割合計42,746円・平等割合計49,355円）と
// 県一覧・試算の再計算で均等割23,464円・平等割28,586円と確定。
// 試算は合計のみの公表のため、区分別の内訳は500万円行・800万円行のみ
// 手計算で確認した派生値（照合スクリプト内で併記するが、公式の区分別公表
// 値ではない）。それ以外の行は合計のみを照合する。
const fs = require('fs');
const path = require('path');
const Engine = require('../js/kokuho-engine.js');
const data = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'kokuho', 'chigasaki.json'), 'utf8'));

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

// モデルケース共通: 父母40歳以上2人＋未成年の子2人（未就学児ではない）。
// 世帯主のみに給与収入があり、「給与所得控除後」の額が総所得金額等。
// 父母の年齢は「40歳以上」とのみあるため45歳・42歳、子は15歳・12歳と置く
// （年齢の詳細は計算結果に影響しない: 父母は介護分の対象、子は18歳未満で
// 子ども分均等割0円・介護分対象外）。
function household(incomeAfterDeduction) {
  return {
    members: [
      M(45, incomeAfterDeduction, { earner: true }),
      M(42, 0),
      M(15, 0),
      M(12, 0),
    ],
    householdType: 'normal',
  };
}

// 試算1行目（公式）: 給与収入98万円・給与所得控除後33万円・7割軽減＝59,900円。
const t1 = Engine.compute(data, { roundingUnit: 100 }, household(330000));
check('茅ヶ崎 試算98万円 合計', t1.total, 59900);

// 試算2行目（公式）: 給与収入230万円・給与所得控除後153万円・5割軽減＝234,900円。
const t2 = Engine.compute(data, { roundingUnit: 100 }, household(1530000));
check('茅ヶ崎 試算230万円 合計', t2.total, 234900);

// 試算3行目（公式）: 給与収入370万円・給与所得控除後252万円・2割軽減＝416,500円。
const t3 = Engine.compute(data, { roundingUnit: 100 }, household(2520000));
check('茅ヶ崎 試算370万円 合計', t3.total, 416500);

// 試算4行目（公式）: 給与収入500万円・給与所得控除後356万円・軽減なし＝584,100円。
// 区分別内訳は手計算の派生値（公式の区分別公表値ではない）:
// 医療335,200円／支援131,000円／介護106,700円／子ども11,200円。
const t4 = Engine.compute(data, { roundingUnit: 100 }, household(3560000));
check('茅ヶ崎 試算500万円 医療分', t4.components.medical, 335200);
check('茅ヶ崎 試算500万円 支援分', t4.components.support, 131000);
check('茅ヶ崎 試算500万円 介護分', t4.components.care, 106700);
check('茅ヶ崎 試算500万円 子ども分', t4.components.child, 11200);
check('茅ヶ崎 試算500万円 合計', t4.total, 584100);

// 試算5行目（公式）: 給与収入800万円・給与所得控除後610万円・軽減なし＝894,400円。
// 区分別内訳は手計算の派生値（公式の区分別公表値ではない）:
// 医療508,000円／支援198,600円／介護170,000円（限度額でキャップ）／
// 子ども17,800円。
const t5 = Engine.compute(data, { roundingUnit: 100 }, household(6100000));
check('茅ヶ崎 試算800万円 医療分', t5.components.medical, 508000);
check('茅ヶ崎 試算800万円 支援分', t5.components.support, 198600);
check('茅ヶ崎 試算800万円 介護分', t5.components.care, 170000);
check('茅ヶ崎 試算800万円 子ども分', t5.components.child, 17800);
check('茅ヶ崎 試算800万円 合計', t5.total, 894400);

// 試算6行目（公式）: 給与収入1,280万円・給与所得控除後1,085万円・軽減なし
// ＝1,130,000円（4区分すべて賦課限度額の合計113万円に到達）。
const t6 = Engine.compute(data, { roundingUnit: 100 }, household(10850000));
check('茅ヶ崎 試算1280万円 医療分', t6.components.medical, 670000);
check('茅ヶ崎 試算1280万円 支援分', t6.components.support, 260000);
check('茅ヶ崎 試算1280万円 介護分', t6.components.care, 170000);
check('茅ヶ崎 試算1280万円 子ども分', t6.components.child, 30000);
check('茅ヶ崎 試算1280万円 合計', t6.total, 1130000);

console.log(`\n茅ヶ崎: pass=${pass} fail=${fail}`);
process.exit(fail ? 1 : 0);
