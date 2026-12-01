// 長岡市 国保照合
// 出典1: 長岡市公式「令和8年度保険料の計算例と計算表」PDF（計算例①②）
//   https://www.city.nagaoka.niigata.jp/kurashi/cate03/file/kokuho-calc08.pdf
//   （料率・賦課限度額は市公式「令和8年度 国民健康保険料のお知らせ」ページと
//    「保険料について」ページでも確認。料率表そのものは画像のため数値は
//    計算例PDFの本文と計算表から直接確認した）
// 出典2: 長岡市公式「保険料について」
//   https://www.city.nagaoka.niigata.jp/kurashi/cate03/hokenryo1.html
//   （賦課割合 所得割50%・均等割35%・平等割15%（医療分のみ）、賦課限度額
//    医療67万円・支援26万円・介護17万円・子ども3万円、合計最高額113万円）
// 出典3: 長岡市公式「保険料の減免・軽減」
//   https://www.city.nagaoka.niigata.jp/kurashi/cate03/hokenryo2.html
//   （法定軽減の判定基準・未就学児5割軽減・産前産後減額・減免）
// 端数: 区分ごとに100円未満切捨て（計算例①②に各区分で明記。計算表にも
// 「100円未満の端数が出た場合は、切り捨てしてください」と明記）。
// 賦課標準額は千円未満切捨て（計算表に「※千円未満切捨て」と明記）。
// 子ども分均等割1,615円は18歳に達する日以後の最初の3月31日までの
// 被保険者にはかからない（計算例①では17歳・16歳の子の均等割が0円）。
// 未就学児の均等割は医療分11,553円・支援分7,027円（計算表の未就学児額）。
// 特定世帯は医療分の平等割のみ5年間2分の1（7,393円）、その後3年間
// 4分の1軽減（11,089.5円）。継続額は非整数のため per_household_fixed
// には入れずエンジンの一般則（4分の3倍）で計算する（松本市の子ども分と
// 同じ扱い）。派生チェックとして分離する。
const fs = require('fs');
const path = require('path');
const Engine = require('../js/kokuho-engine.js');
const data = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'kokuho', 'nagaoka.json'), 'utf8'));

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

// 計算例①（公式）: 40歳代夫婦と未成年の子2人世帯。
// 世帯主43歳・事業所得4,100,000円、妻41歳・給与所得300,000円、
// 子17歳・子16歳（所得なし）。合計所得4,400,000円。
// 医療293,200円／支援136,900円／介護98,500円／子ども12,400円／合計541,000円。
const t1 = Engine.compute(data, { roundingUnit: 100 }, {
  members: [
    M(43, 4100000),
    M(41, 300000, { earner: true }),
    M(17, 0),
    M(16, 0),
  ],
  householdType: 'normal',
});
check('長岡 計算例① 医療分', t1.components.medical, 293200);
check('長岡 計算例① 支援分', t1.components.support, 136900);
check('長岡 計算例① 介護分', t1.components.care, 98500);
check('長岡 計算例① 子ども分', t1.components.child, 12400);
check('長岡 計算例① 合計', t1.total, 541000);

// 計算例②（公式）: 65歳以上の夫婦世帯。
// 世帯主67歳・年金所得2,100,000円、妻66歳・年金所得100,000円。
// 判定所得は65歳以上年金の15万円控除後（夫1,950,000円・妻0円）。
// 医療145,600円／支援64,800円／介護0円／子ども7,400円／合計217,800円。
const t2 = Engine.compute(data, { roundingUnit: 100 }, {
  members: [
    M(67, 2100000, { earner: true, judgement: 1950000 }),
    M(66, 100000, { earner: true, judgement: 0 }),
  ],
  householdType: 'normal',
});
check('長岡 計算例② 医療分', t2.components.medical, 145600);
check('長岡 計算例② 支援分', t2.components.support, 64800);
check('長岡 計算例② 介護分', t2.components.care, 0);
check('長岡 計算例② 子ども分', t2.components.child, 7400);
check('長岡 計算例② 合計', t2.total, 217800);

// 派生チェック（公式の公表数値ではない）: 計算表の未就学児額の再現。
// 世帯主40歳・所得3,000,000円＋子4歳（未就学児）。
// 医療分は均等割23,106円＋未就学児11,553円、支援分は14,055円＋7,027円。
// 医療179,700円／支援77,600円／介護63,200円／子ども8,000円／合計328,500円。
const t3 = Engine.compute(data, { roundingUnit: 100 }, {
  members: [
    M(40, 3000000, { earner: true }),
    M(4, 0, { preschool: true }),
  ],
  householdType: 'normal',
});
check('長岡 未就学児(派生) 医療分', t3.components.medical, 179700);
check('長岡 未就学児(派生) 支援分', t3.components.support, 77600);
check('長岡 未就学児(派生) 介護分', t3.components.care, 63200);
check('長岡 未就学児(派生) 子ども分', t3.components.child, 8000);
check('長岡 未就学児(派生) 合計', t3.total, 328500);

// 派生チェック（公式の公表数値ではない）: 特定世帯・特定継続世帯。
// 70歳単身・所得なし・7割軽減。
// 特定世帯: 医療9,100円／支援4,200円／介護0円／子ども400円／合計13,700円。
// 特定継続世帯: 医療10,200円／支援4,200円／介護0円／子ども400円／合計14,800円。
const t4 = Engine.compute(data, { roundingUnit: 100 }, {
  members: [M(70, 0)],
  householdType: 'tokutei',
});
check('長岡 特定世帯(派生) 医療分', t4.components.medical, 9100);
check('長岡 特定世帯(派生) 支援分', t4.components.support, 4200);
check('長岡 特定世帯(派生) 介護分', t4.components.care, 0);
check('長岡 特定世帯(派生) 子ども分', t4.components.child, 400);
check('長岡 特定世帯(派生) 合計', t4.total, 13700);

const t5 = Engine.compute(data, { roundingUnit: 100 }, {
  members: [M(70, 0)],
  householdType: 'tokutei_keizoku',
});
check('長岡 特定継続世帯(派生) 医療分', t5.components.medical, 10200);
check('長岡 特定継続世帯(派生) 支援分', t5.components.support, 4200);
check('長岡 特定継続世帯(派生) 介護分', t5.components.care, 0);
check('長岡 特定継続世帯(派生) 子ども分', t5.components.child, 400);
check('長岡 特定継続世帯(派生) 合計', t5.total, 14800);

// 派生チェック（公式の公表数値ではない）: 賦課標準額の千円未満切捨て。
// 45歳単身・所得3,000,999円 → 賦課標準額は2,570,999円→2,570,000円。
// 切捨てなしなら医療分は168,200円になるが、切捨てありで168,100円。
// 医療168,100円／支援70,500円／介護63,200円／子ども8,000円／合計309,800円。
const t6 = Engine.compute(data, { roundingUnit: 100 }, {
  members: [M(45, 3000999, { earner: true })],
  householdType: 'normal',
});
check('長岡 千円未満切捨て(派生) 医療分', t6.components.medical, 168100);
check('長岡 千円未満切捨て(派生) 支援分', t6.components.support, 70500);
check('長岡 千円未満切捨て(派生) 介護分', t6.components.care, 63200);
check('長岡 千円未満切捨て(派生) 子ども分', t6.components.child, 8000);
check('長岡 千円未満切捨て(派生) 合計', t6.total, 309800);

// 参考チェック（二次情報のため照合源には使わない）:
// 退職のしおり「長岡市の国民健康保険料」ページの計算例
// （前の年の所得300万円・42歳・1人）:
// 医療168,100円／支援70,500円／介護63,200円／子ども8,000円／合計309,800円。
// https://taishokushiori.com/kokuho/nagaoka/
const t7 = Engine.compute(data, { roundingUnit: 100 }, {
  members: [M(42, 3000000, { earner: true })],
  householdType: 'normal',
});
check('長岡 参考(二次情報) 医療分', t7.components.medical, 168100);
check('長岡 参考(二次情報) 支援分', t7.components.support, 70500);
check('長岡 参考(二次情報) 介護分', t7.components.care, 63200);
check('長岡 参考(二次情報) 子ども分', t7.components.child, 8000);
check('長岡 参考(二次情報) 合計', t7.total, 309800);

console.log(`\n長岡: pass=${pass} fail=${fail}`);
process.exit(fail ? 1 : 0);
