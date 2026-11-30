// 福井市 国保照合
// 出典: 福井市公式「国民健康保険税について」—「保険税の計算方法」の計算例
//   https://www.city.fukui.lg.jp/fukusi/hoken/tax/kokuhofuka2012.html
//   （最終更新日: 2026年7月16日。令和8年度税率表・計算例・軽減基準・端数処理）
// 端数: 区分ごとに100円未満切捨て（市公式ページの計算例に明記）。
// 所得割基礎額は総所得金額等－基礎控除43万円。基礎は千円未満切捨て
// （base_floor_unit: 1000。条例未確認のため未確認事項に記録）。
// 子ども分均等割600円は18歳以上均等割額40円を含む（公式ページ注記※2）ため
// per_capita=560円＋per_capita_adult_addon=40円として、エンジンの
// 子ども分18歳未満全額軽減で再現する。
// 特定世帯の平等割軽減（5年間2分の1・その後3年間4分の1）は公式ページに
// 区分の限定がなく、現行モデルは全区分に適用する（未確認事項に記録）。
// 公式の計算例は1件のみ。派生チェック（特定世帯・未就学児）は公式ページの
// 記載ルールからの導出であり、公式の公表数値ではない。
const fs = require('fs');
const path = require('path');
const Engine = require('../js/kokuho-engine.js');
const data = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'kokuho', 'fukui.json'), 'utf8'));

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

// 計算例（公式）: 40歳代夫婦（2人世帯）。夫：給与所得243万円、妻：所得なし。
// 所得割基礎額 2,430,000円－430,000円＝2,000,000円。軽減なし。
const t1 = Engine.compute(data, { roundingUnit: 100 }, {
  members: [
    M(45, 2430000, { earner: true }),
    M(45, 0),
  ],
  householdType: 'normal',
});
check('福井 計算例 医療分', t1.components.medical, 193400);
check('福井 計算例 支援分', t1.components.support, 82200);
check('福井 計算例 介護分', t1.components.care, 83200);
check('福井 計算例 子ども分', t1.components.child, 4600);
check('福井 計算例 合計', t1.total, 363400);

// 派生チェック（公式の公表数値ではない）: 単身70歳・収入なし・7割軽減・特定世帯。
// 公式ページの特定世帯の規則から、平等割は医療8,200円・支援3,100円・
// 介護3,000円・子ども200円（いずれも2分の1）。法定軽減後の均等割・平等割を
// 含めて計算。医療10,500円／支援3,900円／介護0円／子ども200円／合計14,600円。
const t2 = Engine.compute(data, { roundingUnit: 100 }, {
  members: [M(70, 0)],
  householdType: 'tokutei',
});
check('福井 特定世帯(派生) 医療分', t2.components.medical, 10500);
check('福井 特定世帯(派生) 支援分', t2.components.support, 3900);
check('福井 特定世帯(派生) 介護分', t2.components.care, 0);
check('福井 特定世帯(派生) 子ども分', t2.components.child, 200);
check('福井 特定世帯(派生) 合計', t2.total, 14600);

// 派生チェック（公式の公表数値ではない）: 父40歳・収入なし＋子5歳（未就学児）・
// 収入なし。7割軽減。未就学児の均等割5割軽減と子ども分18歳未満全額軽減を含む。
// 医療17,000円／支援6,300円／介護5,200円／子ども300円／合計28,800円。
const t3 = Engine.compute(data, { roundingUnit: 100 }, {
  members: [
    M(40, 0, { earner: true }),
    M(5, 0, { preschool: true }),
  ],
  householdType: 'normal',
});
check('福井 未就学児(派生) 医療分', t3.components.medical, 17000);
check('福井 未就学児(派生) 支援分', t3.components.support, 6300);
check('福井 未就学児(派生) 介護分', t3.components.care, 5200);
check('福井 未就学児(派生) 子ども分', t3.components.child, 300);
check('福井 未就学児(派生) 合計', t3.total, 28800);

console.log(`\n福井: pass=${pass} fail=${fail}`);
process.exit(fail ? 1 : 0);
