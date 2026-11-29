// 八王子市 国保照合（公式試算システム2ケース。2026-11-30にライブブラウザで実行）
// 出典: 八王子市公式「令和8年度（2026年度）国民健康保険税の試算について」
// https://www.city.hachioji.tokyo.jp/kurashi/nenkin/001/003/001/p035404.html
// （令和8年4月1日更新）経由の試算システム
// 試算システム本体: https://shisan.city.hachioji.tokyo.jp/
// （市独自の試算システム。サンネットのクラウド試算ではない）
// 端数: 区分ごと100円未満切捨て。試算結果の「端数処理後合計」列で確認
// （例：医療分 160,478円→160,400円、子ども分 6,670円→6,600円）。
// 条例・施行規則・市税賦課徴収条例に賦課額自体の端数処理を定める明文はなく
// （賦課徴収条例第13条は滞納分の100円未満切捨てのみ、施行規則第7条は
// 減額後の額の100円未満切捨てのみ）、100円未満切捨ては試算システムの
// 挙動で確定した。運営協議会資料1のモデル世帯は会議録PDFに添付されて
// おらず別途事前配付のため、照合源には使っていない。
// ケースA: 単身40歳・給与収入300万円（給与所得202万円、軽減なし）
// ケースB: 夫45歳・給与収入400万円（給与所得276万円）＋妻42歳・所得なし＋子10歳・所得なし
// 注意: 試算システムには「計算結果はあくまで試算です。必ずしも試算結果どおりの
// 保険税額になるとは限らないため、ご注意ください。」との注意書きあり。
// 長崎市・川口市・福島市・岐阜市と同じく公式試算ツールによる照合として扱う。
// 個人別詳細は参考値で試算総額と異なる場合がある旨の注記があるため、
// 照合には区分別の「端数処理後合計」を使用。
// 結果画面の「1期あたり」は総額/9期（ケースA 31,823円、ケースB 58,100円）。
const fs = require('fs');
const path = require('path');
const Engine = require('../js/kokuho-engine.js');
const data = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'kokuho', 'hachioji.json'), 'utf8'));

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
check('八王子 公式試算A 医療分', exA.components.medical, 160400);
check('八王子 公式試算A 支援分', exA.components.support, 63100);
check('八王子 公式試算A 介護分', exA.components.care, 56300);
check('八王子 公式試算A 子ども分', exA.components.child, 6600);
check('八王子 公式試算A 合計', exA.total, 286400);

// ケースB: 夫45歳・給与収入400万円→給与所得2,760,000円、妻42歳・所得0円、子10歳・所得0円。
const exB = Engine.compute(data, { roundingUnit: 100 }, {
  members: [
    M(45, 2760000, { earner: true }),
    M(42, 0),
    M(10, 0),
  ],
  householdType: 'normal',
});
check('八王子 公式試算B 医療分', exB.components.medical, 300300);
check('八王子 公式試算B 支援分', exB.components.support, 119800);
check('八王子 公式試算B 介護分', exB.components.care, 92100);
check('八王子 公式試算B 子ども分', exB.components.child, 10700);
check('八王子 公式試算B 合計', exB.total, 522900);

console.log(`\n八王子 公式試算: pass=${pass} fail=${fail}`);
process.exit(fail ? 1 : 0);
