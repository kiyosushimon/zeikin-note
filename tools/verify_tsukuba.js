// つくば市 国保照合（二次情報による再現確認。公式照合ではない）
// 出典1: つくば市公式「国保税の計算方法」
//   https://www.city.tsukuba.lg.jp/soshikikarasagasu/hokembukokuminkenkohokenka/gyomuannai/4/1/1001243.html
//   （令和8年度税率表・計算方法・軽減判定基準・子育て世帯の負担軽減・
//    後期高齢者移行時の軽減を直接確認。平等割なし）
// 出典2: 茨城県公式「令和8年度 国保保険料(税)率一覧（暫定版）」PDF
//   https://www.pref.ibaraki.jp/hokenfukushi/koso/kokumin/koso/guide/documents/kokuhoryou09.pdf
//   （つくば市行: 7.70／38,500／670,000／3.15／15,500／260,000／
//    2.50／15,500／170,000／0.29／1,400／30,000／18歳以上均等割200）
// 出典3: つくば市議会 議案第135号（令和8年3月18日）
//   https://tsukuba.gijiroku.com/voices/GikaiDoc/attach/Gk/Gk4380_gianndai135gou.pdf
//   （子ども分新設の条例。別表第4: 所得割100分の0.29、被保険者均等割額
//    1,400円、18歳以上被保険者均等割額200円）
// 参考（二次情報・照合源には使わない）: taishokushiori.com「つくば市の
//   国民健康保険料 早見表（2026年度）」
//   https://taishokushiori.com/kokuho/tsukuba/
//   （計算例・早見表・「区分ごとに100円未満を切り捨てて足します」の記載）
// 端数: 区分ごと100円未満切捨て（二次情報の記載＋計算例1件の再現による。
// 公式確認ではないため rounding.status は unconfirmed）。
// 子ども分均等割は18歳以上1,600円／人（1,400円＋200円）、18歳未満は
// 全額軽減で0円（市公式ページに明記）。
// 注意: 18歳以下（未就学児を除く）の均等割半額減免（市の減免制度）は
// エンジン未対応のため、子がいる世帯の二次情報の再現は実施していない。
// 本スクリプトは単身世帯の計算例1件のみを再現確認する。
const fs = require('fs');
const path = require('path');
const Engine = require('../js/kokuho-engine.js');
const data = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'kokuho', 'tsukuba.json'), 'utf8'));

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
// taishokushiori.com の計算例（前の年の所得300万円・42歳・1人）。
// 課税対象額は 3,000,000円−430,000円＝2,570,000円。
// 医療236,300円／後期96,400円／介護79,700円／子ども9,000円／合計421,400円。
const t1 = Engine.compute(data, { roundingUnit: 100 }, {
  members: [M(42, 3000000, { earner: true })],
  householdType: 'normal',
});
check('つくば 参考(二次情報) 医療分', t1.components.medical, 236300);
check('つくば 参考(二次情報) 支援分', t1.components.support, 96400);
check('つくば 参考(二次情報) 介護分', t1.components.care, 79700);
check('つくば 参考(二次情報) 子ども分', t1.components.child, 9000);
check('つくば 参考(二次情報) 合計', t1.total, 421400);

console.log(`\nつくば: pass=${pass} fail=${fail}（二次情報の再現確認のみ。公式照合ではないため status は「照合前」のまま）`);
process.exit(fail ? 1 : 0);
