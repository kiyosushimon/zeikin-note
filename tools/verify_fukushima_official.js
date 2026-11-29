// 福島市 国保照合（公式試算サービス2ケース。2026-11-30にライブブラウザで実行）
// 出典: 福島市公式「国民健康保険税の試算」ページ経由の試算サービス
// https://www.city.fukushima.fukushima.jp/soshiki/7/1030/2/1416.html
// 試算サービス本体: https://hscloud.sunnet.co.jp/kokuho_fukushima_R8/
// （サンネットのクラウド試算。市公式ページからの外部リンク）
// 端数: 区分ごと100円未満切捨て。市公式『国民健康保険税』ページの計算式にも
// として「100円未満切捨て」と明記。試算結果の「端数処理後合計」でも確認。
// ケースA: 単身40歳・給与収入300万円（給与所得202万円、軽減なし）
// ケースB: 夫45歳・給与収入400万円（給与所得276万円）＋妻42歳・所得なし＋子10歳・所得なし
// 注意: 試算サービスには「計算結果はあくまで試算です。正確な保険税額は、毎年7月中旬頃に
// 送付される納税通知書でご確認ください。」との注意書きあり。長崎市・川口市と同じく
// 公式試算ツールによる照合として扱う。個人別詳細は参考値で試算総額と異なる場合が
// ある旨の注記があるため、照合には区分別の「端数処理後合計」を使用。
const fs = require('fs');
const path = require('path');
const Engine = require('../js/kokuho-engine.js');
const data = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'kokuho', 'fukushima.json'), 'utf8'));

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

let pass = 0, fail = 0;
function check(name, got, want) {
if (got === want) { pass++; console.log(`OK ${name}: ${got}`);}
else { fail++; console.log(`NG ${name}: got ${got}, want ${want}`);}
}

// ケースA: 単身40歳・給与収入300万円→給与所得2,020,000円。判定所得2,020,000円で軽減なし。
const exA = Engine.compute(data, { roundingUnit: 100}, {
members: [M(40, 2020000, { earner: true})],
householdType: 'normal',
});
check('福島 公式試算A 医療分', exA.components.medical, 137600);
check('福島 公式試算A 支援分', exA.components.support, 62100);
check('福島 公式試算A 介護分', exA.components.care, 54300);
check('福島 公式試算A 子ども分', exA.components.child, 6900);
check('福島 公式試算A 合計', exA.total, 260900);

// ケースB: 夫45歳・給与収入400万円→給与所得2,760,000円、妻42歳・所得0円、子10歳・所得0円。
const exB = Engine.compute(data, { roundingUnit: 100}, {
members: [
M(45, 2760000, { earner: true}),
M(42, 0),
M(10, 0),
],
householdType: 'normal',
});
check('福島 公式試算B 医療分', exB.components.medical, 228300);
check('福島 公式試算B 支援分', exB.components.support, 101800);
check('福島 公式試算B 介護分', exB.components.care, 82500);
check('福島 公式試算B 子ども分', exB.components.child, 10500);
check('福島 公式試算B 合計', exB.total, 423100);

console.log(`\n福島 公式試算: pass=${pass} fail=${fail}`);
process.exit(fail? 1: 0);
