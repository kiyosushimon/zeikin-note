// 市川市 国保照合（公式試算システム）
// 出典: 市川市公式「市川市国民健康保険税概算計算表」（LogoForm）
//   https://logoform.jp/form/cGft/1454349
//   （市公式ページ https://www.city.ichikawa.lg.jp/page/4872.html からリンク）
// フォームは合計（年税額）のみ表示し、区分別内訳は出ない。入力は世帯員ごとの
// 総所得金額と「40歳以上65歳未満」のチェックのみで、年齢そのものは聞かない。
// 端数: 区分ごと100円未満切捨て。ケース1の合計242,400円で確定
//   （10円未満切捨てなら242,600円、1円単位なら242,612円になり一致しない）。
// 子ども分は市公式ページの定め（18歳に達する日以後の最初の3月31日までにある
// 方を除く）どおり、エンジンは18歳未満の均等割を全額軽減する。
// KNOWN差異（ケース2）: フォームは年齢を入力しないため、10歳の子を成人扱いで
// 子ども分均等割2,000円＋18歳以上加算100円＝2,100円を課した値になる。
// 子を19歳扱いにしたエンジン計算は388,200円と完全一致し、差の原因が年齢の
// 扱いであることを裏付ける。料率・端数処理の確定には影響しない。
const fs = require('fs');
const path = require('path');
const Engine = require('../js/kokuho-engine.js');
const data = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'kokuho', 'ichikawa.json'), 'utf8'));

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

let pass = 0, fail = 0, known = 0;
const knowns = [];
function check(name, got, want) {
  if (got === want) { pass++; console.log(`OK ${name}: ${got}`); }
  else { fail++; console.log(`NG ${name}: got ${got}, want ${want}`); }
}
function checkKnown(name, got, want) {
  known++; knowns.push(`${name}: エンジン=${got} 公式=${want} 差=${got - want}`);
  console.log(`KNWN ${name}: エンジン=${got} 公式=${want} 差=${got - want}`);
}

// ケース1: 単身40歳・給与収入300万円（給与所得202万円）。合計のみ照合。
const c1 = Engine.compute(data, { roundingUnit: 100 }, {
  members: [M(40, 2020000, { earner: true })],
  householdType: 'normal',
});
check('市川 ケース1 合計', c1.total, 242400);

// 端数の裏付け: 10円未満切捨て・1円単位ではケース1の合計は再現できない。
const c1u10 = Engine.compute(data, { roundingUnit: 10 }, {
  members: [M(40, 2020000, { earner: true })],
  householdType: 'normal',
});
check('市川 ケース1 roundingUnit=10なら242600', c1u10.total, 242600);
const c1u1 = Engine.compute(data, { roundingUnit: 1 }, {
  members: [M(40, 2020000, { earner: true })],
  householdType: 'normal',
});
check('市川 ケース1 roundingUnit=1なら242612', c1u1.total, 242612);

// ケース2: 夫45歳・給与収入400万円（給与所得276万円）＋妻42歳・所得なし＋子10歳・所得なし。
// エンジン386,100円に対しフォーム388,200円で2,100円差（KNOWNとして分離）。
const c2 = Engine.compute(data, { roundingUnit: 100 }, {
  members: [M(45, 2760000, { earner: true }), M(42, 0), M(10, 0)],
  householdType: 'normal',
});
checkKnown('市川 ケース2 合計', c2.total, 388200);

// 差の原因の裏付け: 子を19歳扱いにするとエンジンも388,200円になる
// （子ども分均等割2,000円＋18歳以上加算100円の2,100円分が加算される）。
const c2b = Engine.compute(data, { roundingUnit: 100 }, {
  members: [M(45, 2760000, { earner: true }), M(42, 0), M(19, 0)],
  householdType: 'normal',
});
check('市川 ケース2 子を19歳扱いにすると388200', c2b.total, 388200);

console.log(`\n市川 公式試算: pass=${pass} known=${known} fail=${fail}`);
if (knowns.length) { console.log('--- 既知の差異（上記コメント参照） ---'); knowns.forEach(f => console.log(f)); }
process.exit(fail ? 1 : 0);
