// 松本市 国保照合
// 出典: 松本市公式「令和8年度 国民健康保険税額計算の方法」
//   https://www.city.matsumoto.nagano.jp/site/kokuho/3600.html
//   （更新日2026-10-23。料率表・モデルケース①〜④・軽減額表はいずれも画像）
//   軽減基準・特定世帯: 同「国民健康保険税の軽減・徴収猶予・減免制度のご案内」
//   https://www.city.matsumoto.nagano.jp/site/kokuho/3602.html
// 料率（市公式画像で確認）: 医療8.10%/18,800円/21,700円、支援3.20%/6,500円/7,400円、
// 介護2.60%/6,400円/6,700円、子ども0.32%/780円＋18歳以上45円/850円、
// 限度額67万/26万/17万/3万円（医療分は66万円から67万円へ引上げ）。
// 端数: 区分ごとに100円未満切捨て（モデルケース①〜④に明記）。
// 所得割は世帯合算（課税総所得金額＝被保険者ごとの基礎控除後額の合計に料率）。
// 収入→所得の換算はエンジンの換算表（令和7年分。給与所得控除の最低保障
// 65万円、年金控除110万円）で再現し、端から端まで照合する。
// 公式モデルケースの給与所得（160万円→95万円、500万円→356万円、
// 300万円→202万円、150万円→85万円、100万円→35万円）・年金所得
// （160万円→50万円、130万円→20万円）はいずれもエンジンの換算と一致する。
//
// KNOWN差異（1件）: モデルケース①の子ども分小計。公式は均等割合計
// （1,560円＋90円）に7割を掛けて減額1,155円・小計974円とするのに対し、
// エンジンは均等割780円・18歳以上均等割45円を個別に1円未満切上げして
// 減額1,156円・小計973円となる。軽減額表（市公式画像）では18歳以上
// 均等割の7割軽減額は32円／人で、エンジンの個別切上げと一致する。
// 区分ごと100円未満切捨て後の最終額（900円）は両方式で一致するため、
// 小計のみKNOWNとして分離し、端数処理後の額で照合する（西宮市と同型）。
// 特定世帯のチェックは派生（公式の公表数値ではない。固定額は倍率からの算出値）。
const fs = require('fs');
const path = require('path');
const Engine = require('../js/kokuho-engine.js');
const data = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'kokuho', 'matsumoto.json'), 'utf8'));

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
const failures = [], knowns = [];
function check(name, got, want, isKnown) {
  const ok = got === want;
  if (ok) { pass++; console.log(`OK   ${name}: ${got}`); }
  else if (isKnown) { known++; knowns.push(`${name}: エンジン=${got} 公式=${want} 差=${got - want}`); console.log(`KNWN ${name}: エンジン=${got} 公式=${want} 差=${got - want}`); }
  else { fail++; failures.push(`${name}: エンジン=${got} 公式=${want} 差=${got - want}`); console.log(`NG   ${name}: エンジン=${got} 公式=${want} 差=${got - want}`); }
}
const OPTS = { roundingUnit: 100 };

// モデルケース①: 年金受給の夫婦（世帯主68歳・年金収入160万円→年金所得50万円、
// 妻67歳・年金収入130万円→年金所得20万円）。課税総所得金額は7万円＋0円＝7万円。
// 軽減判定所得は年金所得から15万円控除して35万円＋5万円＝40万円で7割軽減。介護分なし。
const t1 = Engine.compute(data, OPTS, {
  members: [
    M(68, Engine.pensionIncome(1600000, 68), { judgement: 350000, earner: true }),
    M(67, Engine.pensionIncome(1300000, 67), { judgement: 50000, earner: true }),
  ],
  householdType: 'normal',
});
check('松本 モデル① 医療分', t1.components.medical, 23400);
check('松本 モデル① 支援分', t1.components.support, 8300);
check('松本 モデル① 子ども分', t1.components.child, 900);
check('松本 モデル① 介護分', t1.components.care, 0);
check('松本 モデル① 合計', t1.total, 32600);
// 小計（端数処理前）のKNOWN差異: 公式974円に対しエンジン973円。
const t1u = Engine.compute(data, { roundingUnit: 1 }, {
  members: [
    M(68, Engine.pensionIncome(1600000, 68), { judgement: 350000, earner: true }),
    M(67, Engine.pensionIncome(1300000, 67), { judgement: 50000, earner: true }),
  ],
  householdType: 'normal',
});
check('松本 モデル① 子ども分小計', t1u.components.child, 974, true);

// モデルケース②: 一人暮らし（45歳・給与収入160万円→給与所得95万円）。
// 課税総所得金額52万円。軽減判定所得95万円で2割軽減。
const t2 = Engine.compute(data, OPTS, {
  members: [M(45, Engine.salaryIncome(1600000), { earner: true })],
  householdType: 'normal',
});
check('松本 モデル② 医療分', t2.components.medical, 74500);
check('松本 モデル② 支援分', t2.components.support, 27700);
check('松本 モデル② 子ども分', t2.components.child, 3000);
check('松本 モデル② 介護分', t2.components.care, 24000);
check('松本 モデル② 合計', t2.total, 129200);

// モデルケース③: 4人世帯（世帯主51歳・給与収入500万円→給与所得356万円、
// 妻50歳・給与収入300万円→給与所得202万円、子20歳・給与収入150万円→給与所得85万円、
// 子16歳・給与収入5万円→給与所得0円）。課税総所得金額は313万円＋159万円＋42万円＝514万円。
// 軽減判定所得643万円で軽減なし。介護分は40〜64歳の世帯主・妻のみが対象。
const t3 = Engine.compute(data, OPTS, {
  members: [
    M(51, Engine.salaryIncome(5000000), { earner: true }),
    M(50, Engine.salaryIncome(3000000), { earner: true }),
    M(20, Engine.salaryIncome(1500000), { earner: true }),
    M(16, Engine.salaryIncome(50000)),
  ],
  householdType: 'normal',
});
check('松本 モデル③ 医療分', t3.components.medical, 513200);
check('松本 モデル③ 支援分', t3.components.support, 197800);
check('松本 モデル③ 子ども分', t3.components.child, 19700);
check('松本 モデル③ 介護分', t3.components.care, 142200);
check('松本 モデル③ 合計', t3.total, 872900);

// モデルケース④: 4人世帯（世帯主30歳・給与収入300万円→給与所得202万円、
// 妻28歳・給与収入100万円→給与所得35万円、子4歳・子2歳・未就学児2人・所得なし）。
// 課税総所得金額159万円。軽減判定所得237万円で2割軽減。介護分なし。
const t4 = Engine.compute(data, OPTS, {
  members: [
    M(30, Engine.salaryIncome(3000000), { earner: true }),
    M(28, Engine.salaryIncome(1000000), { earner: true }),
    M(4, 0, { preschool: true }),
    M(2, 0, { preschool: true }),
  ],
  householdType: 'normal',
});
check('松本 モデル④ 医療分', t4.components.medical, 191200);
check('松本 モデル④ 支援分', t4.components.support, 72400);
check('松本 モデル④ 子ども分', t4.components.child, 7000);
check('松本 モデル④ 介護分', t4.components.care, 0);
check('松本 モデル④ 合計', t4.total, 270600);

// ---- 市公式 軽減額表との確認（均等割＋平等割の減額額。端数の影響を除くため roundingUnit: 1） ----
// 公式の軽減額表（1人当たり・1世帯当たり）:
//   7割＝医療13,160＋15,190円／支援4,550＋5,180円／介護4,480＋4,690円／子ども546＋32＋595円
//   5割＝医療 9,400＋10,850円／支援3,250＋3,700円／介護3,200＋3,350円／子ども390＋23＋425円
//   2割＝医療 3,760＋ 4,340円／支援1,300＋1,480円／介護1,280＋1,340円／子ども156＋ 9＋170円
// 単身45歳・所得0円。判定所得だけを変えて軽減率を切り替え、軽減なしとの
// 差額が市公式ページの減額額と一致することを確認する。
function reducedDiff(judgement) {
  const base = Engine.compute(data, { roundingUnit: 1 }, {
    members: [M(45, 0, { judgement: 2000000, earner: true })],
    householdType: 'normal',
  });
  const red = Engine.compute(data, { roundingUnit: 1 }, {
    members: [M(45, 0, { judgement, earner: true })],
    householdType: 'normal',
  });
  const d = {};
  ['medical', 'support', 'care', 'child'].forEach((k) => { d[k] = base.components[k] - red.components[k]; });
  return d;
}
const d7 = reducedDiff(0);       // 判定所得0円 → 7割軽減
check('松本 公式軽減額 7割 医療分', d7.medical, 28350);
check('松本 公式軽減額 7割 支援分', d7.support, 9730);
check('松本 公式軽減額 7割 介護分', d7.care, 9170);
check('松本 公式軽減額 7割 子ども分', d7.child, 1173);
const d5 = reducedDiff(500000);  // 判定所得50万円 → 5割軽減
check('松本 公式軽減額 5割 医療分', d5.medical, 20250);
check('松本 公式軽減額 5割 支援分', d5.support, 6950);
check('松本 公式軽減額 5割 介護分', d5.care, 6550);
check('松本 公式軽減額 5割 子ども分', d5.child, 838);
const d2 = reducedDiff(800000);  // 判定所得80万円 → 2割軽減
check('松本 公式軽減額 2割 医療分', d2.medical, 8100);
check('松本 公式軽減額 2割 支援分', d2.support, 2780);
check('松本 公式軽減額 2割 介護分', d2.care, 2620);
check('松本 公式軽減額 2割 子ども分', d2.child, 335);

// ---- 派生チェック（公式の公表数値ではない）: 単身70歳・年金収入300万円・特定世帯 ----
// 判定所得175万円のため軽減なし。平等割は医療10,850円・支援3,700円・
// 子ども425円、介護分は対象外のため通常額6,700円。
function single70(householdType) {
  return Engine.compute(data, OPTS, {
    members: [M(70, Engine.pensionIncome(3000000, 70), { judgement: 1750000, earner: true })],
    householdType,
  });
}
const tn = single70('normal');
check('松本 特定世帯(派生・通常) 医療分', tn.components.medical, 159500);
check('松本 特定世帯(派生・通常) 合計', tn.total, 226700);
const tt = single70('tokutei');
check('松本 特定世帯(派生) 医療分', tt.components.medical, 148700);
check('松本 特定世帯(派生) 支援分', tt.components.support, 57200);
check('松本 特定世帯(派生) 子ども分', tt.components.child, 5900);
check('松本 特定世帯(派生) 合計', tt.total, 211800);
const tk = single70('tokutei_keizoku');
check('松本 特定継続世帯(派生) 医療分', tk.components.medical, 154100);
check('松本 特定継続世帯(派生) 支援分', tk.components.support, 59000);
check('松本 特定継続世帯(派生) 子ども分', tk.components.child, 6100);
check('松本 特定継続世帯(派生) 合計', tk.total, 219200);

console.log(`\n=== 松本: pass=${pass} known=${known} fail=${fail} ===`);
if (knowns.length) { console.log('--- 既知の差異（上記コメント参照） ---'); knowns.forEach((f) => console.log(f)); }
if (failures.length) { console.log('--- 不一致一覧 ---'); failures.forEach((f) => console.log(f)); }
process.exit(fail ? 1 : 0);
