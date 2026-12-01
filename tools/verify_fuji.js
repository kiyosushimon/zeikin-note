// 富士市 国保照合（二次情報による再現確認。公式照合ではない）
// 出典1: 富士市公式ページ「令和8年度国民健康保険税に関すること」
//   http://www.city.fuji.shizuoka.jp/1025250000/p007645.html
//   （料率・限度額・軽減制度・子ども分均等割の内訳・算定方式を直接確認）
// 出典2: 静岡県公式「令和8年度 国民健康保険市町保険料（税）率」PDF
//   https://www.pref.shizuoka.jp/_res/projects/default_project/_page_/001/024/897/r8hokenryouritsu.pdf
//   （富士市行で料率が市公式ページと一致。子ども分は均等割1,970円・
//    18歳以上均等割130円の2欄）
// 参考（二次情報・照合源には使わない）: kokuhoryo.jp 富士市ページ
//   https://kokuhoryo.jp/city/fuji/
//   （早見表・「区分ごとの年額：100円未満切り捨て」の記載あり。
//    同ページは「公式の計算例と一致を確認済み」と表示しているが、
//    ページ内に富士市公式の計算例の全文転載はなく、前提条件・金額を
//    一次ソースから書き写すことはできなかったため、本スクリプトは
//    二次情報の再現確認にとどめ、status は「照合前」のまま）
// 端数: 区分ごと100円未満切捨て（二次情報の記載＋早見表2件の再現による。
// 公式確認ではないため rounding.status は unconfirmed）。
// 所得割は世帯合算方式（富士市公式ページの基準総所得金額の定義文で確認）。
// 子ども分均等割は18歳以上2,100円／人（1,970円＋130円）、18歳年度末
// までは全額免除で0円。
const fs = require('fs');
const path = require('path');
const Engine = require('../js/kokuho-engine.js');
const data = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'kokuho', 'fuji.json'), 'utf8'));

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

// 参考チェック（二次情報のため照合源には使わない）:
// kokuhoryo.jp 富士市ページの早見表（給与収入のみ）。
// 給与収入300万円 → 給与所得は Engine.salaryIncome で 2,020,000円
// （3,000,000×0.3＋80,000＝980,000円控除）。基準総所得金額は
// 2,020,000円−430,000円＝1,590,000円。
// 単身30歳: 医療152,300円／支援69,600円／子ども6,800円／合計228,700円。
const income300 = Engine.salaryIncome(3000000);
check('富士 参考(二次情報) 給与300万円→給与所得', income300, 2020000);

const t1 = Engine.compute(data, { roundingUnit: 100 }, {
  members: [M(30, income300, { earner: true })],
  householdType: 'normal',
});
check('富士 参考(二次情報) 単身30歳 医療分', t1.components.medical, 152300);
check('富士 参考(二次情報) 単身30歳 支援分', t1.components.support, 69600);
check('富士 参考(二次情報) 単身30歳 介護分', t1.components.care, 0);
check('富士 参考(二次情報) 単身30歳 子ども分', t1.components.child, 6800);
check('富士 参考(二次情報) 単身30歳 合計', t1.total, 228700);

// 単身45歳: 医療152,300円／支援69,600円／介護58,400円／子ども6,800円／
// 合計287,100円。
const t2 = Engine.compute(data, { roundingUnit: 100 }, {
  members: [M(45, income300, { earner: true })],
  householdType: 'normal',
});
check('富士 参考(二次情報) 単身45歳 医療分', t2.components.medical, 152300);
check('富士 参考(二次情報) 単身45歳 支援分', t2.components.support, 69600);
check('富士 参考(二次情報) 単身45歳 介護分', t2.components.care, 58400);
check('富士 参考(二次情報) 単身45歳 子ども分', t2.components.child, 6800);
check('富士 参考(二次情報) 単身45歳 合計', t2.total, 287100);

console.log(`\n富士: pass=${pass} fail=${fail}（二次情報の再現確認のみ。公式照合ではないため status は「照合前」のまま）`);
process.exit(fail ? 1 : 0);
