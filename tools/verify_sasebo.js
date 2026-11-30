// 佐世保市 国保照合
// 出典: 佐世保市公式「国民健康保険税額の算定」—「保険税の計算例」
//   https://www.city.sasebo.lg.jp/hokenhukusi/iryoho/sante.html
// 料率は同ページの「令和8年度の税率（年額）」で確認（医療7.8%/24,600円/18,000円、
// 支援3.3%/10,600円/7,300円、介護2.7%/10,600円/5,000円、
// 子ども0.33%/1,142円/691円、限度額67万/26万/17万/3万円）。
// 子ども分均等割の内訳は長崎県公式「令和8年度 国民健康保険料（税）率一覧表」PDFで
// 1,084円＋18歳以上58円と確定（市公式ページは合計1,142円とだけ表示）。
// 端数: 区分ごとに100円未満切捨て（市公式ページの計算例の末尾に
// 「各区分ごとに100円未満切捨てして合計」と明記）。
// 所得割は加入者ごとに計算（計算例で世帯主・子それぞれに
// （所得−43万円）×料率と明記。levy_aggregation は設定しない）。
// 収入→所得の換算はエンジンの換算表（令和7年分・給与所得控除の最低保障
// 65万円）で再現し、端から端まで照合する。
// 公式計算例の給与所得（160万円→95万円、155万円→90万円）は
// エンジンの salaryIncome と一致する。
// 市は平等割を「世帯割」と呼ぶ。JSONの statutory_reduction.applies_to には
// 「世帯割額（平等割額）」と書き、エンジンの平等割軽減の判定（文字列に
// 「平等割」を含むこと）を満たすようにしている。
//
// KNOWN差異（例Aの子ども分小計のみ、1円差。大阪市・大津市と同一パターン）:
//   公式は均等割合計1,142円×3人×0.8＝2,740.8円を1円未満切捨てして2,740円と
//   するのに対し、エンジンは均等割1,084円と18歳以上均等割58円を個別に
//   切上げて減額する（1,084円の2割減額 ceil(216.8)＝217円×3人、58円の2割減額
//   ceil(11.6)＝12円×3人で均等割ネット2,739円）ため、子ども分小計は公式
//   6,559円に対しエンジン6,558円になる。区分ごと100円未満切捨て後の区分額
//   （6,500円）と合計（284,200円）は一致する。roundingUnit=1 での小計の
//   再現確認として分離表示し、exit code には影響させない。
// 特定世帯のチェックは派生（公式の公表数値ではない）。
const fs = require('fs');
const path = require('path');
const Engine = require('../js/kokuho-engine.js');
const data = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'kokuho', 'sasebo.json'), 'utf8'));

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
const knowns = [], failures = [];
function check(name, got, want, isKnown) {
  if (got === want) { pass++; console.log(`OK   ${name}: ${got}`); }
  else if (isKnown) { known++; knowns.push(`${name}: エンジン=${got} 公式=${want} 差=${got - want}`); console.log(`KNWN ${name}: エンジン=${got} 公式=${want} 差=${got - want}`); }
  else { fail++; failures.push(`${name}: エンジン=${got} 公式=${want} 差=${got - want}`); console.log(`NG   ${name}: got ${got}, want ${want}`); }
}

// 計算例（A）: 世帯主45歳・給与収入160万円（給与所得95万円）、妻43歳・所得なし、
// 子22歳・給与収入155万円（給与所得90万円）、子16歳・所得なし。2割軽減
// （世帯所得185万円、2割基準281万円、5割基準177万円、7割基準53万円）。
// 公式の区分別小計: 医療170,340円／支援72,430円／介護35,000円／子ども6,559円。
const tA = Engine.compute(data, { roundingUnit: 100 }, {
  members: [
    M(45, Engine.salaryIncome(1600000), { earner: true }),
    M(43, 0),
    M(22, Engine.salaryIncome(1550000), { earner: true }),
    M(16, 0),
  ],
  householdType: 'normal',
});
check('佐世保 計算例(A) 医療分', tA.components.medical, 170300);
check('佐世保 計算例(A) 支援分', tA.components.support, 72400);
check('佐世保 計算例(A) 介護分', tA.components.care, 35000);
check('佐世保 計算例(A) 子ども分', tA.components.child, 6500);
check('佐世保 計算例(A) 合計', tA.total, 284200);

// 計算例（B）: 世帯主32歳・給与収入160万円（給与所得95万円）、妻30歳・所得なし、
// 子4歳・未就学児。5割軽減（世帯所得95万円、2割基準136万円、5割基準43万円）。
// 未就学児の医療分均等割は（24,600円×2＋12,300円）×0.5＝30,750円。
// 公式の区分別小計: 医療80,310円／支援34,060円／子ども3,203円。
const tB = Engine.compute(data, { roundingUnit: 100 }, {
  members: [
    M(32, Engine.salaryIncome(1600000), { earner: true }),
    M(30, 0),
    M(4, 0, { preschool: true }),
  ],
  householdType: 'normal',
});
check('佐世保 計算例(B) 医療分', tB.components.medical, 80300);
check('佐世保 計算例(B) 支援分', tB.components.support, 34000);
check('佐世保 計算例(B) 介護分', tB.components.care, 0);
check('佐世保 計算例(B) 子ども分', tB.components.child, 3200);
check('佐世保 計算例(B) 合計', tB.total, 117500);

console.log(`\n佐世保 公式計算例: pass=${pass} fail=${fail} known=${known}`);

// ---- KNOWN差異の確認（roundingUnit=1 での小計の再現確認。照合に数えない） ----
// 例Aの子ども分小計は公式6,559円に対しエンジン6,558円（1円差。上記コメント参照）。
// 区分ごと100円未満切捨て後の区分額（6,500円）と合計（284,200円）は一致済み。
const tAraw = Engine.compute(data, { roundingUnit: 1 }, {
  members: [
    M(45, Engine.salaryIncome(1600000), { earner: true }),
    M(43, 0),
    M(22, Engine.salaryIncome(1550000), { earner: true }),
    M(16, 0),
  ],
  householdType: 'normal',
});
check('佐世保 [KNOWN] 計算例(A) 子ども分小計', tAraw.components.child, 6559, true);
check('佐世保 [KNOWN] 計算例(A) 医療分小計', tAraw.components.medical, 170340);
check('佐世保 [KNOWN] 計算例(A) 支援分小計', tAraw.components.support, 72430);
check('佐世保 [KNOWN] 計算例(A) 介護分小計', tAraw.components.care, 35000);

console.log(`佐世保 小計確認: pass=${pass} fail=${fail} known=${known}`);
if (knowns.length) { console.log('--- 既知の差異（上記コメント参照） ---'); knowns.forEach(f => console.log(f)); }
if (failures.length) { console.log('--- 不一致一覧 ---'); failures.forEach(f => console.log(f)); }

// ---- 派生チェック（公式の公表数値ではない）: 単身70歳・年金収入300万円・特定世帯。
// 年金所得190万円、判定所得175万円のため軽減なし。平等割は医療9,000円・支援3,650円・
// 介護5,000円（対象外のため通常額）・子ども691円（対象外のため通常額）。
const t3 = Engine.compute(data, { roundingUnit: 100 }, {
  members: [M(70, Engine.pensionIncome(3000000, 70), { judgement: 1750000, earner: true })],
  householdType: 'tokutei',
});
check('佐世保 特定世帯(派生) 医療分', t3.components.medical, 148200);
check('佐世保 特定世帯(派生) 支援分', t3.components.support, 62700);
check('佐世保 特定世帯(派生) 介護分', t3.components.care, 0);
check('佐世保 特定世帯(派生) 子ども分', t3.components.child, 6600);
check('佐世保 特定世帯(派生) 合計', t3.total, 217500);

// 特定継続世帯（平等割は医療13,500円・支援5,475円）。
const t4 = Engine.compute(data, { roundingUnit: 100 }, {
  members: [M(70, Engine.pensionIncome(3000000, 70), { judgement: 1750000, earner: true })],
  householdType: 'keizoku',
});
check('佐世保 特定継続世帯(派生) 医療分', t4.components.medical, 152700);
check('佐世保 特定継続世帯(派生) 支援分', t4.components.support, 64500);
check('佐世保 特定継続世帯(派生) 子ども分', t4.components.child, 6600);
check('佐世保 特定継続世帯(派生) 合計', t4.total, 223800);

console.log(`\n佐世保 合計: pass=${pass} fail=${fail} known=${known}`);
process.exit(fail ? 1 : 0);
