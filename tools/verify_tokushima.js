// 徳島市 国保照合（公式Excel試算シート2ケース。2026-12-01）
// 出典: 徳島市公式「国民健康保険の保険料について」
// https://www.city.tokushima.tokushima.jp/kenko_fukushi/kokuho/price/about.html
// 経由の「令和8年度 国民健康保険料 試算（エクセル：30KB）」
// https://www.city.tokushima.tokushima.jp/kenko_fukushi/kokuho/price/about.files/R08.xlsx
// （市公式ページ掲載の試算シートそのもの。2026-12-01に同一URLから直接取得し、
//  31,544バイト。シートの数式を全て読み取った上で、LibreOfficeでモデルケースの
//  入力を入れて再計算し、シート自身の計算結果（入力表!C29:C32・計算書!D49:D53）と
//  照合した。豊橋市と同型の「公式試算シートの数式＋再計算による照合」として扱う。
//  シートには「計算結果はあくまで試算であるため、実際の保険料とは異なることがあり
//  ます。保険料の減免、所得の低い世帯への軽減措置は反映しておりません」との
//  注意書きあり。前橋市・川口市・豊橋市と同じく公式試算ツールによる照合。）
//
// 端数（シートの数式から確定）:
//  ・区分ごとの算定額：ROUNDDOWN(,-2)＝100円未満切捨て
//    （計算書!D49:D52。D53の合計はSUM(D49:D52））
//  ・所得割：計算書!D20:D23はROUNDDOWN(,2)＝小数点以下2桁への切捨てで、
//    基礎額×料率は小数第2位までしか出ないため実質1円未満切捨てと等価。
//    介護分はROUNDDOWN(,0)＝1円未満切捨て（計算書!D22）。
//  ・均等割・平等割に切捨て関数なし（区分合計で100円未満切捨て）。
//  ・基礎控除の逓減は計算書!D18の数式で確認（2,400万円以下43万円／
//    2,450万円以下29万円／2,500万円以下15万円／2,500万円超0円）。
//  ・所得割は加入者ごと計算（計算書!D20:D23＝加入者ごとの賦課基礎額×料率）。
//  ・子ども分均等割は19歳以上のみカウントする簡易処理（計算書!D38の
//    COUNTIF>=19、条例数値!D18＝662円＝600円＋62円の合算）。エンジンの
//    18歳以上判定（per_capita=600円＋per_capita_adult_addon=62円）とは
//    18歳の境界で異なる可能性がある。照合ケースは境界外の条件に限定。
//  ・軽減（7法・5法・2法）の行はシート内に数式として存在するが、入力表の
//    表示は軽減なしの合計のみ。照合は軽減なしの2ケースで行う。
//
// ケースA: 単身40歳・給与収入300万円（給与所得202万円、軽減なし）
// ケースB: 夫45歳・給与収入400万円（給与所得276万円）＋妻42歳・所得なし＋子10歳・所得なし
// （妻42歳も介護2号被保険者のため介護分均等割は2人分。シートの再計算でも
//  介護分均等割25,000円＝12,500円×2人を確認）
const fs = require('fs');
const path = require('path');
const Engine = require('../js/kokuho-engine.js');
const data = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'kokuho', 'tokushima.json'), 'utf8'));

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
// シート再計算値：医療186,000／支援67,300／介護60,200／子ども2,900／合計316,400
// （二次情報 taishokushiori.com の徳島市値「単身・40歳未満・給与収入300万円＝256,200円」
//  とは介護分の有無が異なるため比較対象外。なお同サイトの40歳未満の値は県一覧の料率＋
//  区分ごと100円未満切捨てで再現できることを手検算で確認済み）
const exA = Engine.compute(data, { roundingUnit: 100 }, {
  members: [M(40, Engine.salaryIncome(3000000), { earner: true })],
  householdType: 'normal',
});
check('徳島 公式試算A 医療分', exA.components.medical, 186000);
check('徳島 公式試算A 支援分', exA.components.support, 67300);
check('徳島 公式試算A 介護分', exA.components.care, 60200);
check('徳島 公式試算A 子ども分', exA.components.child, 2900);
check('徳島 公式試算A 合計', exA.total, 316400);

// ケースB: 夫45歳・給与収入400万円→給与所得2,760,000円、妻42歳・所得0円、子10歳・所得0円。
// シート再計算値：医療312,600／支援113,300／介護91,900／子ども4,500／合計522,300
const exB = Engine.compute(data, { roundingUnit: 100 }, {
  members: [
    M(45, Engine.salaryIncome(4000000), { earner: true }),
    M(42, 0),
    M(10, 0),
  ],
  householdType: 'normal',
});
check('徳島 公式試算B 医療分', exB.components.medical, 312600);
check('徳島 公式試算B 支援分', exB.components.support, 113300);
check('徳島 公式試算B 介護分', exB.components.care, 91900);
check('徳島 公式試算B 子ども分', exB.components.child, 4500);
check('徳島 公式試算B 合計', exB.total, 522300);

console.log(`\n徳島 公式試算: pass=${pass} fail=${fail}`);

// ---- 派生チェック（公式の公表数値ではない）: 単身70歳・年金収入300万円・特定世帯。
// 年金所得190万円、判定所得175万円のため軽減なし。平等割は医療10,750円・支援3,850円・
// 介護3,200円（市公式ページは対象区分の限定なし）・子ども200円。
const t3 = Engine.compute(data, { roundingUnit: 100 }, {
  members: [M(70, Engine.pensionIncome(3000000, 70), { judgement: 1750000, earner: true })],
  householdType: 'tokutei',
});
check('徳島 特定世帯(派生) 医療分', t3.components.medical, 165300);
check('徳島 特定世帯(派生) 支援分', t3.components.support, 59800);
check('徳島 特定世帯(派生) 介護分', t3.components.care, 0);
check('徳島 特定世帯(派生) 子ども分', t3.components.child, 2600);
check('徳島 特定世帯(派生) 合計', t3.total, 227700);

// 特定継続世帯（平等割は医療16,125円・支援5,775円・介護4,800円・子ども300円）。
const t4 = Engine.compute(data, { roundingUnit: 100 }, {
  members: [M(70, Engine.pensionIncome(3000000, 70), { judgement: 1750000, earner: true })],
  householdType: 'keizoku',
});
check('徳島 特定継続世帯(派生) 医療分', t4.components.medical, 170700);
check('徳島 特定継続世帯(派生) 支援分', t4.components.support, 61700);
check('徳島 特定継続世帯(派生) 子ども分', t4.components.child, 2700);
check('徳島 特定継続世帯(派生) 合計', t4.total, 235100);

console.log(`\n徳島 合計: pass=${pass} fail=${fail}`);
process.exit(fail ? 1 : 0);
