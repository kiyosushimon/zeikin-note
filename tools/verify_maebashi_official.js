// 前橋市 国保照合（公式試算システム2ケース。2026-11-30にライブブラウザで実行）
// 出典: 前橋市公式「令和8年度国民健康保険税の試算をしたいとき」
// https://www.city.maebashi.gunma.jp/soshiki/kenko/kokuminkenkohoken/gyomu/3/3/47850.html
// 経由の試算システム
// 試算システム本体: https://hscloud.sunnet.co.jp/kokuho_maebashi_R8/
// （サンネットのクラウド試算。市公式ページからの外部リンク）
// 端数: 区分ごと100円未満切捨て。試算結果の「端数処理後合計」列で確認
// （例：支援金分 70,290円→70,200円、子ども分 6,870円→6,800円）。
// 条例・規則に年税額算定時の100円未満切捨ての直接規定はなく、過去の
// 運営協議会資料2件（R1siryou.pdf・3simonsiryo.pdf）の数値検算でも
// 区分ごと切捨てが確認されている（エッジケースで合算後一括切捨てと
// 100円の差が生じ、公式総計は区分ごと切捨てと完全一致）。
// ケースA: 単身40歳・給与収入300万円（給与所得202万円、軽減なし）
// ケースB: 夫45歳・給与収入400万円（給与所得276万円）＋妻42歳・所得なし＋子10歳・所得なし
// 注意: 試算システムには「計算結果はあくまで試算です。実際の保険税額と
// 異なる場合があります。」との注意書きあり。長崎市・川口市・福島市・
// 岐阜市・八王子市と同じく公式試算ツールによる照合として扱う。
// 個人別詳細は参考値で試算総額と異なる場合がある旨の注記があるため、
// 照合には区分別の「端数処理後合計」を使用。
const fs = require('fs');
const path = require('path');
const Engine = require('../js/kokuho-engine.js');
const data = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'kokuho', 'maebashi.json'), 'utf8'));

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
check('前橋 公式試算A 医療分', exA.components.medical, 159700);
check('前橋 公式試算A 支援分', exA.components.support, 70200);
check('前橋 公式試算A 介護分', exA.components.care, 58100);
check('前橋 公式試算A 子ども分', exA.components.child, 6800);
check('前橋 公式試算A 合計', exA.total, 294800);

// ケースB: 夫45歳・給与収入400万円→給与所得2,760,000円、妻42歳・所得0円、子10歳・所得0円。
const exB = Engine.compute(data, { roundingUnit: 100 }, {
  members: [
    M(45, 2760000, { earner: true }),
    M(42, 0),
    M(10, 0),
  ],
  householdType: 'normal',
});
check('前橋 公式試算B 医療分', exB.components.medical, 269500);
check('前橋 公式試算B 支援分', exB.components.support, 118400);
check('前橋 公式試算B 介護分', exB.components.care, 88800);
check('前橋 公式試算B 子ども分', exB.components.child, 10300);
check('前橋 公式試算B 合計', exB.total, 487000);

console.log(`\n前橋 公式試算: pass=${pass} fail=${fail}`);
process.exit(fail ? 1 : 0);
