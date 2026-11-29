// 岐阜市 国保照合（公式試算システム2ケース。2026-11-30にライブブラウザで実行）
// 出典: 岐阜市公式「令和8年度 岐阜市 国民健康保険料 試算システム」
// https://www.city.gifu.lg.jp/kurashi/kokuminnenkin/1001829/1001876/1036537.html
// （令和8年9月5日更新）経由の試算システム
// 試算システム本体: https://hscloud.sunnet.co.jp/kokuho_gifu_R8/
// （サンネットのクラウド試算。市公式ページからの外部リンク）
// 端数: 区分ごと10円未満切捨て。試算結果の「端数処理後合計」列で確認
// （例：医療分 177,425円→177,420円、子ども分 7,578円→7,570円）。
// ケースA: 単身40歳・給与収入300万円（給与所得202万円、軽減なし）
// ケースB: 夫45歳・給与収入400万円（給与所得276万円）＋妻42歳・所得なし＋子10歳・所得なし
// 注意: 試算システムには「試算結果はあくまで「概算」です」との注意書きあり。
// 長崎市・川口市・福島市と同じく公式試算ツールによる照合として扱う。
// 個人別詳細は参考値で試算総額と異なる場合がある旨の注記があるため、
// 照合には区分別の「端数処理後合計」を使用。
const fs = require('fs');
const path = require('path');
const Engine = require('../js/kokuho-engine.js');
const data = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'kokuho', 'gifu.json'), 'utf8'));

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
const exA = Engine.compute(data, { roundingUnit: 10 }, {
  members: [M(40, 2020000, { earner: true })],
  householdType: 'normal',
});
check('岐阜 公式試算A 医療分', exA.components.medical, 177420);
check('岐阜 公式試算A 支援分', exA.components.support, 53850);
check('岐阜 公式試算A 介護分', exA.components.care, 39830);
check('岐阜 公式試算A 子ども分', exA.components.child, 7570);
check('岐阜 公式試算A 合計', exA.total, 278670);

// ケースB: 夫45歳・給与収入400万円→給与所得2,760,000円、妻42歳・所得0円、子10歳・所得0円。
const exB = Engine.compute(data, { roundingUnit: 10 }, {
  members: [
    M(45, 2760000, { earner: true }),
    M(42, 0),
    M(10, 0),
  ],
  householdType: 'normal',
});
check('岐阜 公式試算B 医療分', exB.components.medical, 290450);
check('岐阜 公式試算B 支援分', exB.components.support, 88410);
check('岐阜 公式試算B 介護分', exB.components.care, 59800);
check('岐阜 公式試算B 子ども分', exB.components.child, 11230);
check('岐阜 公式試算B 合計', exB.total, 449890);

console.log(`\n岐阜 公式試算: pass=${pass} fail=${fail}`);
process.exit(fail ? 1 : 0);
