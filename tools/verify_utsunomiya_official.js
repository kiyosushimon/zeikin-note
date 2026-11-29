// 宇都宮市 国保照合（公式簡易試算表2ケース。2026-11-30にライブブラウザで実行）
// 出典: 宇都宮市公式「国民健康保険税を試算してみましょう」
//   https://www.city.utsunomiya.lg.jp/kurashi/hokennenkin/kokuho/1039538.html
//   （市公式ページ内の「国民健康保険税額簡易試算表」。内訳結果つき）
// 端数: 区分ごと100円未満切捨て。市公式リーフレットの算定表でも明記。
//   試算表の表示でもケースA医療分は所得割110,505＋均等割26,500＋平等割19,400＝
//   156,405円に対し表示合計156,400円で、区分ごと100円未満切捨てを裏付ける。
//   ケースA: 単身40歳・給与収入300万円（給与所得202万円、軽減なし）
//   ケースB: 夫45歳・給与収入400万円（給与所得276万円）＋妻42歳・所得なし＋子10歳・所得なし
// 注意: 試算表には「この試算表による税額は概算ですので、実際の税額と異なる場合が
//   あります」との注意書きあり。長崎市・川口市と同じく公式試算ツールによる照合として扱う。
//   試算ページの最高限度額の記載は計109万円（医療65万円・支援24万円）で、公式ページ・
//   リーフレットの計112万円（医療66万円・支援26万円）と食い違う（試算ページ側が改正前の
//   限度額のままの可能性）。照合ケースは限度額に到達しないため影響なし。JSONの限度額は
//   112万円側（議会の改正・リーフレットと整合）を採用（unconfirmed に記録済み）。
const fs = require('fs');
const path = require('path');
const Engine = require('../js/kokuho-engine.js');
const data = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'kokuho', 'utsunomiya.json'), 'utf8'));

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

// ケースA: 単身40歳・給与収入300万円→給与所得2,020,000円。判定所得2,020,000円で軽減なし。
const exA = Engine.compute(data, { roundingUnit: 100 }, {
  members: [M(40, 2020000, { earner: true })],
  householdType: 'normal',
});
check('宇都宮 公式試算表A 医療分', exA.components.medical, 156400);
check('宇都宮 公式試算表A 支援分', exA.components.support, 61400);
check('宇都宮 公式試算表A 介護分', exA.components.care, 53000);
check('宇都宮 公式試算表A 子ども分', exA.components.child, 6900);
check('宇都宮 公式試算表A 合計', exA.total, 277700);

// ケースB: 夫45歳・給与収入400万円→給与所得2,760,000円、妻42歳・所得0円、子10歳・所得0円。
const exB = Engine.compute(data, { roundingUnit: 100 }, {
  members: [
    M(45, 2760000, { earner: true }),
    M(42, 0),
    M(10, 0),
  ],
  householdType: 'normal',
});
check('宇都宮 公式試算表B 医療分', exB.components.medical, 260800);
check('宇都宮 公式試算表B 支援分', exB.components.support, 102100);
check('宇都宮 公式試算表B 介護分', exB.components.care, 80300);
check('宇都宮 公式試算表B 子ども分', exB.components.child, 10500);
check('宇都宮 公式試算表B 合計', exB.total, 453700);

console.log(`\n宇都宮 公式試算表: pass=${pass} fail=${fail}`);
process.exit(fail ? 1 : 0);
