// 四日市市 国保照合（公式試算システム2ケース。2026-11-30にライブブラウザで実行）
// 出典: 四日市市公式「国民健康保険料の試算（試算システム）」からの外部リンク
//   https://hscloud.sunnet.co.jp/kokuho_city.yokkaichi_R8/
//   （サンネットのクラウド試算。市公式ページ https://www.city.yokkaichi.lg.jp/www/contents/1734946942285/index.html 経由）
// 端数: 1円単位（端数処理なし）。条例・施行規則に賦課額自体の端数規定がないことと整合。
//   ケースBの合計543,533円など1円単位の値がエンジンと完全一致し、100円・10円切捨てを否定。
//   ケースA: 単身40歳・給与収入300万円（給与所得202万円、軽減なし）
//   ケースB: 夫45歳・給与収入400万円（給与所得276万円）＋妻42歳・所得なし＋子10歳・所得なし
// 注意: 試算システムには「計算結果はあくまで試算です。」との注意書きあり。長崎市・
//   川口市と同じく公式試算ツールによる照合として扱う。個人別詳細は参考値で合計と
//   異なる場合がある旨の注意書きもあるが、照合には区分別の「端数処理後合計」を使用。
const fs = require('fs');
const path = require('path');
const Engine = require('../js/kokuho-engine.js');
const data = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'kokuho', 'yokkaichi.json'), 'utf8'));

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
const exA = Engine.compute(data, { roundingUnit: 1 }, {
  members: [M(40, 2020000, { earner: true })],
  householdType: 'normal',
});
check('四日市 公式試算A 医療分', exA.components.medical, 182990);
check('四日市 公式試算A 支援分', exA.components.support, 76360);
check('四日市 公式試算A 介護分', exA.components.care, 66010);
check('四日市 公式試算A 子ども分', exA.components.child, 5880);
check('四日市 公式試算A 合計', exA.total, 331240);

// ケースB: 夫45歳・給与収入400万円→給与所得2,760,000円、妻42歳・所得0円、子10歳・所得0円。
const exB = Engine.compute(data, { roundingUnit: 1 }, {
  members: [
    M(45, 2760000, { earner: true }),
    M(42, 0),
    M(10, 0),
  ],
  householdType: 'normal',
});
check('四日市 公式試算B 医療分', exB.components.medical, 306330);
check('四日市 公式試算B 支援分', exB.components.support, 127720);
check('四日市 公式試算B 介護分', exB.components.care, 100570);
check('四日市 公式試算B 子ども分', exB.components.child, 8913);
check('四日市 公式試算B 合計', exB.total, 543533);

console.log(`\n四日市 公式試算: pass=${pass} fail=${fail}`);
process.exit(fail ? 1 : 0);
