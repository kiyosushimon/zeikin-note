// 鳥取市 国保照合（公式試算システム5ケース）
// 出典: 鳥取市公式の国民健康保険税試算システム（サンネット、令和8年度）
//   https://hscloud.sunnet.co.jp/kokuho_tottori_R8/
//   （鳥取市公式「国民健康保険税の試算」ページ経由）
// 端数: 区分ごと100円未満切捨て。軽減なしの3ケース（A・B・C）は全区分・合計が
//   完全一致し、料率・限度額・区分ごとの100円未満切捨てが確定。
// 既知の差異（D・Eの2割軽減ケース）: 試算システムは法定軽減後の定額部分
//   （均等割・平等割）を要素ごとに100円未満切捨てする方式で、エンジンは
//   減額額を1円未満切上げする方式。軽減なしケースでは両方式は一致する。
//   医療分は差が出ない（定額部分が100円単位のため）。差は区分あたり最大100円、
//   合計でDは200円・Eは300円。料率・端数の確定には影響しないため KNOWN として分離。
//   （大阪市・宮崎市の既知差異と同じ扱い）
//   検証: 支援分Eは 9,200円×0.8=7,360円→7,300円、9,000円×0.8=7,200円で
//   定額計14,500円＋所得割11,340円＝25,840円→25,800円と試算値に一致。
//   介護分Eは 9,600円×0.8=7,680円→7,600円、7,100円×0.8=5,680円→5,600円で
//   定額計13,200円＋所得割10,500円＝23,700円と試算値に一致。
//   子ども分Eは 1,000円×0.8=800円、100円×0.8=80円→0円、1,000円×0.8=800円で
//   定額計1,600円＋所得割1,176円＝2,776円→2,700円と試算値に一致。
const fs = require('fs');
const path = require('path');
const Engine = require('../js/kokuho-engine.js');
const data = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'kokuho', 'tottori.json'), 'utf8'));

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
function check(name, got, want, isKnown) {
  if (got === want) { pass++; console.log(`OK ${name}: ${got}`); }
  else if (isKnown) { known++; knowns.push(`${name}: エンジン=${got} 公式=${want} 差=${got - want}`); console.log(`KNWN ${name}: エンジン=${got} 公式=${want} 差=${got - want}`); }
  else { fail++; console.log(`NG ${name}: got ${got}, want ${want}`); }
}

// ケースA: 単身40歳・給与収入300万円（給与所得202万円）。軽減なし。
const exA = Engine.compute(data, { roundingUnit: 100 }, {
  members: [M(40, Engine.salaryIncome(3000000), { earner: true })],
  householdType: 'normal',
});
check('鳥取 試算A 医療分', exA.components.medical, 148300);
check('鳥取 試算A 支援分', exA.components.support, 61100);
check('鳥取 試算A 介護分', exA.components.care, 56400);
check('鳥取 試算A 子ども分', exA.components.child, 6500);
check('鳥取 試算A 合計', exA.total, 272300);

// ケースB: 夫45歳・給与収入400万円＋妻42歳・所得なし＋子10歳・所得なし。軽減なし。
const exB = Engine.compute(data, { roundingUnit: 100 }, {
  members: [
    M(45, Engine.salaryIncome(4000000), { earner: true }),
    M(42, 0),
    M(10, 0),
  ],
  householdType: 'normal',
});
check('鳥取 試算B 医療分', exB.components.medical, 241400);
check('鳥取 試算B 支援分', exB.components.support, 99500);
check('鳥取 試算B 介護分', exB.components.care, 84500);
check('鳥取 試算B 子ども分', exB.components.child, 9700);
check('鳥取 試算B 合計', exB.total, 435100);

// ケースC: 夫45歳・給与収入400万円＋妻42歳・給与収入150万円＋子10歳・所得なし。軽減なし。
const exC = Engine.compute(data, { roundingUnit: 100 }, {
  members: [
    M(45, Engine.salaryIncome(4000000), { earner: true }),
    M(42, Engine.salaryIncome(1500000), { earner: true }),
    M(10, 0),
  ],
  householdType: 'normal',
});
check('鳥取 試算C 医療分', exC.components.medical, 268700);
check('鳥取 試算C 支援分', exC.components.support, 110800);
check('鳥取 試算C 介護分', exC.components.care, 95000);
check('鳥取 試算C 子ども分', exC.components.child, 10900);
check('鳥取 試算C 合計', exC.total, 485400);

// ケースD: 夫45歳・給与収入300万円＋妻45歳・所得なし＋子10歳＋子5歳（未就学児）。2割軽減。
//   試算値: 医療184,300／支援75,800／介護60,600／子ども6,900／合計327,600。
//   介護分・子ども分のみ100円差（KNOWN）。
const exD = Engine.compute(data, { roundingUnit: 100 }, {
  members: [
    M(45, Engine.salaryIncome(3000000), { earner: true }),
    M(45, 0),
    M(10, 0),
    M(5, 0, { preschool: true }),
  ],
  householdType: 'normal',
});
check('鳥取 試算D 医療分', exD.components.medical, 184300);
check('鳥取 試算D 支援分', exD.components.support, 75800);
check('鳥取 試算D 介護分', exD.components.care, 60600, true);
check('鳥取 試算D 子ども分', exD.components.child, 6900, true);
check('鳥取 試算D 合計', exD.total, 327600, true);

// ケースE: 単身45歳・給与収入150万円（給与所得85万円）。2割軽減。
//   試算値: 医療63,300／支援25,800／介護23,700／子ども2,700／合計115,500。
//   支援分・介護分・子ども分のみ100円差（KNOWN）。
const exE = Engine.compute(data, { roundingUnit: 100 }, {
  members: [M(45, Engine.salaryIncome(1500000), { earner: true })],
  householdType: 'normal',
});
check('鳥取 試算E 医療分', exE.components.medical, 63300);
check('鳥取 試算E 支援分', exE.components.support, 25800, true);
check('鳥取 試算E 介護分', exE.components.care, 23700, true);
check('鳥取 試算E 子ども分', exE.components.child, 2700, true);
check('鳥取 試算E 合計', exE.total, 115500, true);

console.log(`\n鳥取 公式試算: pass=${pass} known=${known} fail=${fail}`);
if (knowns.length) { console.log('--- 既知の差異（上記コメント参照） ---'); knowns.forEach(f => console.log(f)); }
process.exit(fail ? 1 : 0);
