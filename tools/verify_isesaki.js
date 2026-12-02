// 伊勢崎市 国保照合（照合済み）
// 料率・限度額・基礎控除・軽減制度: 伊勢崎市公式「国民健康保険の課税」
//   https://www.city.isesaki.lg.jp/soshiki/kensui/kokumin/huka/2111.html
//   （令和8年度税率表: 医療6.9%・26,000円・20,500円・67万円／支援2.6%・
//    10,000円・7,500円・26万円／介護2.1%・11,000円・6,100円・17万円／
//    子ども0.3%・1,200円＋18歳以上100円・800円・3万円。基礎控除額表、
//    法定軽減の判定基準、特定世帯・特定継続世帯の平等割軽減、未就学児の
//    均等割額表、非自発的失業者・産前産後の軽減、月割課税）
// 料率の裏取り: 群馬県公式「令和8年度 実際の市町村別国民健康保険税率」PDF
//   https://www.pref.gunma.jp/uploaded/attachment/701029.pdf
//   （伊勢崎市行で医療・支援・介護の料率が市公式ページと一致。子ども分は
//    県内統一保険税率）
// 端数: 区分ごと100円未満切捨て（市公式「国民健康保険税の計算例」の
//   （注意2）に「百円未満切捨て」と明記。公式計算例の4区分すべてで再現）。
// 子ども分は群馬県の県内統一保険税率（第3期群馬県国民健康保険運営方針・
// 令和8年3月一部改定）。前橋市・高崎市・太田市の条例・市公式確認値とも
// 0.30%・1,200円・100円・800円で一致。
// 特定世帯・特定継続世帯の平等割額は市公式ページ軽減制度2（平等割額の
// 2分の1・4分の3）から算出。介護分は特定世帯の区別なし（国民健康保険法・
// 地方税法の定め。前橋市条例でも介護分は一律）。
//
// A節は市公式の計算例1件（照合の本体）。B節は市公式ページ軽減制度4の
// 就学前均等割額表（7割・5割・2割の3行）からの派生照合（世帯合計での
// 再現であり、表の金額そのものとの直接照合ではない）。C節は二次情報
// （taishokushiori.com）の単身早見表2件の再現確認で、照合源には使わず
// status には数えない。
const fs = require('fs');
const path = require('path');
const Engine = require('../js/kokuho-engine.js');
const data = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'kokuho', 'isesaki.json'), 'utf8'));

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

// ---------- A. 公式計算例（令和8年度分） ----------
// 世帯主45歳・給与収入400万円（給与所得276万円）＋配偶者43歳・所得なし＋
// 子14歳・所得なし。基礎控除後 2,330,000円。軽減なし。
// 医療259,200円／支援98,000円／介護77,000円／子ども10,300円／合計444,500円。
// 子ども分均等割は18歳以上の2人分のみ（1,200円×2＋100円×2）。
const tA = Engine.compute(data, { roundingUnit: 100 }, {
  members: [
    M(45, Engine.salaryIncome(4000000), { earner: true }),
    M(43, 0),
    M(14, 0),
  ],
  householdType: 'normal',
});
check('伊勢崎 公式計算例 医療分', tA.components.medical, 259200);
check('伊勢崎 公式計算例 支援分', tA.components.support, 98000);
check('伊勢崎 公式計算例 介護分', tA.components.care, 77000);
check('伊勢崎 公式計算例 子ども分', tA.components.child, 10300);
check('伊勢崎 公式計算例 合計', tA.total, 444500);

// ---------- B. 就学前均等割額表からの派生照合（市公式ページ軽減制度4） ----------
// 大人1人＋未就学児（5歳）1人の2人世帯。表の金額は就学前の子の均等割額
// （医療・支援のみ。子ども分は18歳未満全額減額のため対象外）。
// 7割行: 医療3,900円・支援1,500円。5割行: 医療6,500円・支援2,500円。
// 2割行: 医療10,400円・支援4,000円。
function householdWithPreschool(income) {
  return Engine.compute(data, { roundingUnit: 100 }, {
    members: [
      M(30, income, { earner: true }),
      M(5, 0, { preschool: true }),
    ],
    householdType: 'normal',
  });
}
// B1: 所得0円（7割軽減）。医療17,800円／支援6,700円／介護0円／
// 子ども600円／合計25,100円。
const tB1 = householdWithPreschool(0);
check('伊勢崎 未就学児7割 医療分', tB1.components.medical, 17800);
check('伊勢崎 未就学児7割 支援分', tB1.components.support, 6700);
check('伊勢崎 未就学児7割 介護分', tB1.components.care, 0);
check('伊勢崎 未就学児7割 子ども分', tB1.components.child, 600);
check('伊勢崎 未就学児7割 合計', tB1.total, 25100);
// B2: 総所得金額等100万円（5割軽減）。医療69,000円／支援26,000円／
// 介護0円／子ども2,700円／合計97,700円。
const tB2 = householdWithPreschool(1000000);
check('伊勢崎 未就学児5割 医療分', tB2.components.medical, 69000);
check('伊勢崎 未就学児5割 支援分', tB2.components.support, 26000);
check('伊勢崎 未就学児5割 介護分', tB2.components.care, 0);
check('伊勢崎 未就学児5割 子ども分', tB2.components.child, 2700);
check('伊勢崎 未就学児5割 合計', tB2.total, 97700);
// B3: 総所得金額等150万円（2割軽減）。医療121,400円／支援45,800円／
// 介護0円／子ども4,800円／合計172,000円。
const tB3 = householdWithPreschool(1500000);
check('伊勢崎 未就学児2割 医療分', tB3.components.medical, 121400);
check('伊勢崎 未就学児2割 支援分', tB3.components.support, 45800);
check('伊勢崎 未就学児2割 介護分', tB3.components.care, 0);
check('伊勢崎 未就学児2割 子ども分', tB3.components.child, 4800);
check('伊勢崎 未就学児2割 合計', tB3.total, 172000);

// ---------- C. 二次情報の再現確認（参考・照合には数えない） ----------
// taishokushiori.com「任意継続と国民健康保険どっちが安い？」の
// 主な市の保険料表・伊勢崎市行（単身・40歳未満・給与収入のみ）。
// 給与収入→給与所得は Engine.salaryIncome（令和7年分の表）で換算。
function single(revenue, age) {
  return Engine.compute(data, { roundingUnit: 100 }, {
    members: [M(age, Engine.salaryIncome(revenue), { earner: true })],
    householdType: 'normal',
  }).total;
}
check('伊勢崎 二次情報 単身40歳未満 給与300万円', single(3000000, 30), 221800);
check('伊勢崎 二次情報 単身40歳未満 給与500万円', single(5000000, 30), 372600);

console.log(`\n伊勢崎: pass=${pass} fail=${fail}`);
process.exit(fail ? 1 : 0);
