/*
 * 国保 自治体ページ自動生成
 * 使い方: node tools/gen_kokuho_city_page.js [slug ...] | --all | --list
 * - 対象は provenance.verification.status === '照合済み' の自治体のみ。
 * - 全数値は js/kokuho-engine.js の出力そのまま（手計算・転記なし）。
 * - 順位・平均・中央値は照合済み自治体だけで計算する。
 * - 出力: kokuho/<slug>/index.html + tools/gen-manifest.json（検証用）
 * - sitemap.xml に未登録のページを追加する。
 */
const fs = require('fs');
const path = require('path');
const Engine = require('../js/kokuho-engine.js');

const ROOT = path.join(__dirname, '..');
const DATA_DIR = path.join(ROOT, 'data', 'kokuho');
const OUT_DIR = path.join(ROOT, 'kokuho');

const REVENUES_HAYAMI = [150, 200, 250, 300, 400, 500, 600, 800]; // 万円
const REVENUES_QA = [200, 300, 400, 500, 600, 800]; // 万円
const REP_REVENUE = 300; // 万円（代表ケース: 単身40〜64歳・給与収入300万円）

function yen(n) { return Math.round(n).toLocaleString('ja-JP'); }
function pct(r) {
  if (r === null || r === undefined) return '—';
  return (Math.round(r * 10000) / 100).toString().replace(/\.0$/, '') + '%';
}
function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function money(v) { return v === null || v === undefined ? '—' : yen(v) + '円'; }

/* kokuho-app.js の CITIES から roundingUnit を読む */
function loadRoundingUnits() {
  const app = fs.readFileSync(path.join(ROOT, 'js', 'kokuho-app.js'), 'utf8');
  const map = {};
  for (const m of app.matchAll(/['"]?([a-z0-9-]+)['"]?\s*:\s*\{[^}]*?roundingUnit:\s*(\d+)/g)) {
    map[m[1]] = parseInt(m[2], 10);
  }
  return map;
}

/* kokuho-app.js の CITIES から totalRoundingUnit（合計額の切捨て単位）を読む */
function loadTotalRoundingUnits() {
  const app = fs.readFileSync(path.join(ROOT, 'js', 'kokuho-app.js'), 'utf8');
  const map = {};
  for (const m of app.matchAll(/['"]?([a-z0-9-]+)['"]?\s*:\s*\{[^}]*?totalRoundingUnit:\s*(\d+)/g)) {
    map[m[1]] = parseInt(m[2], 10);
  }
  return map;
}

function loadCities() {
  const out = {};
  for (const f of fs.readdirSync(DATA_DIR).filter(f => f.endsWith('.json'))) {
    const slug = f.replace(/\.json$/, '');
    out[slug] = JSON.parse(fs.readFileSync(path.join(DATA_DIR, f), 'utf8'));
  }
  return out;
}

function M(age, income, o) {
  o = o || {};
  return {
    age, income,
    judgementIncome: o.j !== undefined ? o.j : income,
    earner: !!o.earner,
    preschool: !!o.preschool,
    depNd: o.depNd || 0, depD: o.depD || 0, selfCredit: !!o.selfCredit
  };
}
function singleMember(age, revenue) {
  const income = Engine.salaryIncome(revenue * 10000);
  return M(age, income, { earner: true });
}
function coupleMembers(revenue) {
  const income = Engine.salaryIncome(revenue * 10000);
  return [M(45, income, { earner: true }), M(42, 0)];
}
function compute(city, roundingUnit, members, totalRoundingUnit) {
  return Engine.compute(city, { roundingUnit, totalRoundingUnit: totalRoundingUnit || 0 }, { members, householdType: 'normal' });
}
function baseDeductionOf(city, totalIncome) {
  const tiers = city.rate_record.base_deduction.tiers;
  for (const t of tiers) {
    if (t.max_total_income === null || totalIncome <= t.max_total_income) return t.deduction;
  }
  return 0;
}
/* 法定軽減の年収目安（単身・給与収入のみ）: エンジンの判定関数で境界を走査 */
function reductionRevenueThresholds() {
  const out = {};
  for (const want of [0.7, 0.5, 0.2]) {
    let maxRev = 0;
    for (let rev = 500000; rev <= 3000000; rev += 1000) {
      const inc = Engine.salaryIncome(rev);
      if (Engine.statutoryReductionRate(inc, 1, 1) >= want) maxRev = rev;
    }
    out[want] = maxRev;
  }
  return out;
}

/* バッジ文言: 照合方法から事実に即して選ぶ */
function badgeText(city) {
  const method = (city.provenance.verification.method || '');
  if (method.indexOf('計算例') >= 0 || method.indexOf('計算参考例') >= 0 || method.indexOf('モデルケース') >= 0 || method.indexOf('モデル世帯') >= 0) return '公式の計算例と一致を確認済み';
  if (method.indexOf('試算システム') >= 0 || method.indexOf('試算サービス') >= 0 || method.indexOf('オンラインシミュレーション') >= 0) return '公式の試算システムと一致を確認済み';
  if (method.indexOf('試算表') >= 0 || method.indexOf('試算シート') >= 0) return '公式の試算表と一致を確認済み';
  if (method.indexOf('早見表') >= 0 || method.indexOf('目安') >= 0 || method.indexOf('概算表') >= 0) return '公式の目安表と一致を確認済み';
  return '公式資料と照合済み';
}

/* 端数処理の表示文（JSONのroundingをそのまま並べる。機械用トークンは出さない） */
function roundingLines(city) {
  const r = city.rate_record.rounding || {};
  const labels = {
    income_levy_per_person: '所得割（1人あたり）',
    component_total: '区分ごとの合計',
    final_total: '年額の合計',
    statutory_reduction_per_person: '法定軽減の減額額（1人あたり）',
    preschool_reduction: '未就学児の減額額',
    note: '備考',
    confirmed_at: '確認日'
  };
  const lines = [];
  for (const k of Object.keys(r)) {
    if (!r[k]) continue;
    if (k === 'status' || k === 'source_url' || k === 'structure') continue; // 内部管理用のキーは表示しない
    if (/^(floor|ceil|round)_\d+yen$/.test(String(r[k]).trim())) continue; // 機械用トークンは表示しない
    lines.push(`${labels[k] || k}: ${r[k]}`);
  }
  return lines;
}

function rateRow(label, c) {
  const pc = c.per_capita !== null && c.per_capita !== undefined
    ? yen(c.per_capita) + '円' + (c.per_capita_adult_addon ? `（18歳以上はさらに${yen(c.per_capita_adult_addon)}円）` : '')
    : '—';
  return `<tr><th>${label}</th><td>${pct(c.income_rate)}</td><td>${pc}</td><td>${money(c.per_household)}</td><td>${money(c.cap)}</td></tr>`;
}

/* 相互リンクバナー（まちくらべ）。tools/add_xbanner.js の挿入分と同じ文面 */
const XBANNER = `<a class="x-banner x-banner-machi" href="https://machikurabe.net/">
  <span class="xb-label">まちくらべ</span>
  <span class="xb-title">住む街によって国民健康保険料は変わる</span>
  <span class="xb-desc">同じ条件で自治体を比較した、まちくらべのランキング。</span>
  <span class="xb-go">まちくらべでランキングを見る →</span>
</a>`;

function headerFooter() {  const idx = fs.readFileSync(path.join(ROOT, 'kokuho', 'index.html'), 'utf8');
  const header = idx.match(/<header[\s\S]*?<\/header>/)[0];
  const footer = idx.match(/<footer>[\s\S]*?<\/footer>/)[0];
  const fix = s => s.replace(/href="\.\.\//g, 'href="../../').replace(/src="\.\.\//g, 'src="../../');
  return { header: fix(header), footer: fix(footer) };
}

function buildPage(slug, city, ctx) {
  const name = city.name;
  const pref = city.prefecture;
  const ru = ctx.roundingUnits[slug];
  const tru = ctx.totalRoundingUnits[slug] || 0;
  const comp = city.rate_record.components;
  const ver = city.provenance.verification;
  const verifiedAt = ver.verified_at || city.provenance.retrieved_at || '';
  const badge = badgeText(city);
  const { header, footer } = ctx;

  /* 代表ケース */
  const rep = compute(city, ru, [singleMember(45, REP_REVENUE)], tru);
  const repTotal = rep.total;

  /* 早見表 */
  const hayami = REVENUES_HAYAMI.map(rev => {
    const young = compute(city, ru, [singleMember(30, rev)], tru);
    const mid = compute(city, ru, [singleMember(45, rev)], tru);
    const couple = compute(city, ru, coupleMembers(rev), tru);
    return { rev, young: young.total, mid: mid.total, couple: couple.total };
  });

  /* 計算例（単身45歳・給与収入300万円） */
  const exRevenue = 3000000;
  const exIncome = Engine.salaryIncome(exRevenue);
  const exBase = Math.max(0, exIncome - baseDeductionOf(city, exIncome));
  const exDeduction = exRevenue - exIncome;
  const exBaseDeduction = baseDeductionOf(city, exIncome);

  /* Q&A */
  const qa = REVENUES_QA.map(rev => {
    const single = compute(city, ru, [singleMember(45, rev)], tru);
    const couple = compute(city, ru, coupleMembers(rev), tru);
    const median = ctx.medianByRevenue[rev];
    return { rev, single: single.total, singleMonthly: Math.floor(single.total / 12), couple: couple.total, median, diff: single.total - median };
  });

  /* 順位・平均（代表ケース・単身45歳・給与300万円） */
  const prefCities = ctx.verifiedList.filter(c => c.data.prefecture === pref);
  const prefTotals = prefCities.map(c => ({ slug: c.slug, name: c.data.name, total: c.repTotal })).sort((a, b) => b.total - a.total || (a.slug < b.slug ? -1 : 1));
  /* 同額は同順位（競争順位: 自分より高い自治体の数+1） */
  const rank = prefTotals.filter(t => t.total > repTotal).length + 1;
  const prefMean = Math.round(prefTotals.reduce((s, t) => s + t.total, 0) / prefTotals.length);
  const allMean = Math.round(ctx.verifiedList.reduce((s, c) => s + c.repTotal, 0) / ctx.verifiedList.length);

  /* 軽減の年収目安 */
  const thr = ctx.thresholds;

  /* 近隣比較（同一都道府県の照合済み自治体） */
  const neighbors = prefTotals.filter(t => t.slug !== slug);

  /* FAQ用の料率要約 */
  const rateSummary = [
    `医療分: 所得割${pct(comp.medical.income_rate)}・均等割${money(comp.medical.per_capita)}${comp.medical.per_household ? `・平等割${money(comp.medical.per_household)}` : ''}・限度額${money(comp.medical.cap)}`,
    `後期高齢者支援金分: 所得割${pct(comp.support.income_rate)}・均等割${money(comp.support.per_capita)}${comp.support.per_household ? `・平等割${money(comp.support.per_household)}` : ''}・限度額${money(comp.support.cap)}`,
    `介護分: 所得割${pct(comp.care.income_rate)}・均等割${money(comp.care.per_capita)}${comp.care.per_household ? `・平等割${money(comp.care.per_household)}` : ''}・限度額${money(comp.care.cap)}`,
    `子ども・子育て支援金分: 所得割${pct(comp.child.income_rate)}・均等割${money(comp.child.per_capita)}${comp.child.per_capita_adult_addon ? `＋18歳以上${money(comp.child.per_capita_adult_addon)}` : ''}${comp.child.per_household ? `・平等割${money(comp.child.per_household)}` : ''}・限度額${money(comp.child.cap)}`
  ];

  const rounding = roundingLines(city);
  const unconfirmed = city.unconfirmed || [];
  const sourceUrl = city.provenance.source_url || (city.official_pages && city.official_pages.rate_page) || '';
  const refUrl = ver.reference_url || '';

  const neighborSection = neighbors.length ? `
<h2>近隣自治体との比較</h2>
<p class="lead">同じ条件（単身・45歳・給与収入300万円）で、${esc(pref)}内の照合済み自治体と比べました。</p>
<div class="table-wrap"><table>
<tr><th>自治体</th><th>年額</th><th>${esc(name)}との差</th></tr>
${neighbors.map(n => `<tr><th><a href="../${n.slug}/">${esc(n.name)}</a></th><td>${yen(n.total)}円</td><td>${n.total > repTotal ? '+' : ''}${yen(n.total - repTotal)}円</td></tr>`).join('\n')}
<tr class="total-row"><th>${esc(name)}</th><td>${yen(repTotal)}円</td><td>—</td></tr>
</table></div>
<p class="small">比較は照合済みの自治体のみが対象です。引っ越しの判断材料としてお使いください。</p>` : '';

  const unconfirmedSection = unconfirmed.length ? `
<p>このページで計算していないこと・未確認の事項は次のとおりです。</p>
<ul class="compact">
${unconfirmed.map(u => `<li>${esc(u)}</li>`).join('\n')}
</ul>` : '';

  const fixedHouseholdNote = (() => {
    const fixed = ['medical', 'support', 'care', 'child'].filter(k => comp[k] && comp[k].per_household_fixed);
    const hasSingleMember = (city.exceptions || []).some(e => e.type === 'single_member_household');
    if (fixed.length) return '<li>特定世帯・特定継続世帯の平等割は、市の定める減額後の額で計算します（料率表の平等割の定めによります）。</li>';
    if (hasSingleMember) return '<li>特定世帯・特定継続世帯の平等割は、特定世帯は通常額の2分の1、特定継続世帯は4分の3で計算します。</li>';
    return '<li>特定世帯・特定継続世帯の平等割の減額は、この市の分を確認できていないため計算に入っていません。</li>';
  })();

  /* 集計日（ページ生成日・JST） */
  const nowJst = new Date(Date.now() + 9 * 60 * 60 * 1000);
  const genDate = nowJst.toISOString().slice(0, 10);

  /* SEO: canonical・OGP・構造化データ（tools/add_seo_head.js の注入形と一致させる） */
  const pageUrl = `https://zeikin-note.com/kokuho/${slug}/`;
  const pageTitle = `${name}の国民健康保険料はいくら？令和8年度の料率・早見表・計算例｜ぜいきんノート`;
  const pageDesc = `${name}の令和8年度の国民健康保険料を、公式の料率で試算した早見表と計算例です。単身・夫婦の年収別に年額と月あたりを掲載。料率は自治体の公式情報で確認し、公式の計算例・目安表と照合した自治体だけを公開しています。`;
  const seoJsonLd = JSON.stringify({
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebPage',
        name: pageTitle,
        description: pageDesc,
        url: pageUrl,
        inLanguage: 'ja',
        isPartOf: { '@type': 'WebSite', name: 'ぜいきんノート', url: 'https://zeikin-note.com/' }
      },
      {
        '@type': 'FAQPage',
        mainEntity: [
          { '@type': 'Question', name: `${name}の国保の料率はいくらですか`, acceptedAnswer: { '@type': 'Answer', text: rateSummary.join(' ') } },
          { '@type': 'Question', name: '賦課限度額はいくらですか', acceptedAnswer: { '@type': 'Answer', text: `医療分${money(comp.medical.cap)}、後期高齢者支援金分${money(comp.support.cap)}、介護分${money(comp.care.cap)}、子ども・子育て支援金分${money(comp.child.cap)}です。区分ごとの保険料が限度額を超えた場合、その区分は限度額で止まります。` } },
          { '@type': 'Question', name: '軽減はありますか', acceptedAnswer: { '@type': 'Answer', text: `所得の低い世帯への軽減（7割・5割・2割）があります。単身・給与収入のみの目安は、7割軽減が年収${yen(thr[0.7])}円以下、5割軽減が年収${yen(thr[0.5])}円以下、2割軽減が年収${yen(thr[0.2])}円以下です。未就学児の均等割5割減額と、子ども・子育て支援金分の18歳未満の均等割全額減額もあります。` } },
          { '@type': 'Question', name: 'この試算は正確ですか', acceptedAnswer: { '@type': 'Answer', text: `${name}の料率は市の公式情報で確認し、${badge}（${ver.verified_cases || '—'}件のケースで照合、${verifiedAt}確認）です。ただし、個別の事情（市独自の減免など）が反映されない場合があります。実際の保険料は市の賦課決定（納入通知書）によります。` } }
        ]
      }
    ]
  }, null, 2);

  /* 市ごとの特徴文（データから機械的に導ける事実のみ。文型はslugで変える） */
  const featurePara = (() => {
    const pcSum = ['medical','support','care','child'].reduce((t,k)=>t+(comp[k].per_capita||0),0);
    const irSum = ['medical','support','care','child'].reduce((t,k)=>t+(comp[k].income_rate||0),0);
    const phSum = ['medical','support','care','child'].reduce((t,k)=>t+(comp[k].per_household||0),0);
    const natRank = ctx.nationalSorted.filter(c=>c.repTotal>repTotal).length+1;
    const natCount = ctx.nationalSorted.length;
    const pcDiff = pcSum - ctx.featureMedians.perCapita;
    const irDiffPt = Math.round((irSum - ctx.featureMedians.incomeRate)*10000)/100;
    const fixedShare = Math.round((pcSum+phSum)/repTotal*100);
    const level = repTotal >= allMean*1.1 ? '高い水準' : repTotal <= allMean*0.9 ? '低い水準' : '平均に近い水準';
    const struct = pcDiff >= 5000 ? '均等割（人数で決まる部分）が重く、家族が増えるほど効いてくる形' : pcDiff <= -5000 ? '均等割（人数で決まる部分）が軽く、所得割の比重が大きい形' : '均等割と所得割のバランスは標準的な形';
    const hash = [...slug].reduce((t,ch)=>t+ch.charCodeAt(0),0)%3;
    const s1 = [
      `${name}の国保料は、照合済み${natCount}自治体の中で高い方から${natRank}位、掲載自治体の平均${yen(allMean)}円に対して${level}です。`,
      `代表ケースで比べると、${name}は照合済み${natCount}自治体中${natRank}位（高い順）で、掲載自治体の平均${yen(allMean)}円と比べて${level}の位置にあります。`,
      `${name}は照合済み${natCount}自治体のうち高い方から${natRank}位で、掲載自治体の平均${yen(allMean)}円に対しては${level}です。`
    ][hash];
    const s2 = `${name}の均等割の合計は1人あたり${yen(pcSum)}円（照合済み自治体の中央値${yen(ctx.featureMedians.perCapita)}円と比べて${pcDiff>=0?yen(pcDiff)+'円高い':yen(-pcDiff)+'円安い'}）、所得割率の合計は${pct(irSum)}（中央値との差${irDiffPt>=0?'+':''}${irDiffPt}ポイント）で、${struct}です。`;
    const s3 = phSum > 0
      ? `平等割（世帯で決まる部分）は合計${yen(phSum)}円あり、代表ケースでは固定部分（均等割＋平等割）が年額の約${fixedShare}%を占めます。所得が下がってもこの部分は軽減判定に入らない限り残ります。`
      : `平等割（世帯で決まる部分）はなく、代表ケースでは均等割が年額の約${fixedShare}%を占めます。所得が下がってもこの部分は軽減判定に入らない限り残ります。`;
    const s4 = prefTotals.length > 1
      ? `${pref}内では${prefTotals.length}自治体中${rank}位（高い順）で、県平均${yen(prefMean)}円との差は${repTotal>=prefMean?'+':''}${yen(repTotal-prefMean)}円です。`
      : `${pref}内で照合済みの自治体は現時点で${name}だけのため、県内比較はまだ出せません。`;
    return `<h2>${esc(name)}の国保料の特徴</h2>\n<p>${esc(s1)}${esc(s2)}</p>\n<p>${esc(s3)}${esc(s4)}</p>`;
  })();

  const html = `<!DOCTYPE html>
<html lang="ja">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(name)}の国民健康保険料はいくら？令和8年度の料率・早見表・計算例｜ぜいきんノート</title>
<meta name="description" content="${esc(name)}の令和8年度の国民健康保険料を、公式の料率で試算した早見表と計算例です。単身・夫婦の年収別に年額と月あたりを掲載。料率は自治体の公式情報で確認し、公式の計算例・目安表と照合した自治体だけを公開しています。">
<link rel="canonical" href="${pageUrl}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="ぜいきんノート">
<meta property="og:title" content="${esc(pageTitle)}">
<meta property="og:description" content="${esc(pageDesc)}">
<meta property="og:url" content="${pageUrl}">
<meta name="twitter:card" content="summary">
<script type="application/ld+json">
${seoJsonLd}
</script>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=M+PLUS+Rounded+1c:wght@500;700;800&display=swap" rel="stylesheet">
<link rel="stylesheet" href="../../css/style.css">
  <script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-3785696031006214" crossorigin="anonymous"></script>
  <!-- Google tag (gtag.js) -->
  <script async src="https://www.googletagmanager.com/gtag/js?id=G-NYC15XQ95K"></script>
  <script>
    window.dataLayer = window.dataLayer || [];
    function gtag(){dataLayer.push(arguments);}
    gtag('js', new Date());
    gtag('config', 'G-NYC15XQ95K');
  </script>
</head>
<body>
${header}
<main>
  <p class="crumb"><a href="../../">トップ</a> ＞ <a href="../../kokuho/?city=${slug}">国民健康保険料シミュレーター</a> ＞ ${esc(name)}</p>
  <h1>${esc(name)}の<br>国民健康保険料</h1>
  <p class="lead">令和8年度（2026年度）の料率で、${esc(name)}の国民健康保険料を試算しました。料率は市の公式情報で確認し、公式の計算例・目安表と照合した内容だけを載せています。</p>

  <div class="summary">
    <p class="big">${esc(name)}で年収300万円（単身・40〜64歳）の国保料は、年額${yen(repTotal)}円です。</p>
    <p><span class="badge">${esc(badge)}</span></p>
    <p class="small">更新日: ${esc(verifiedAt)}（料率・出典を確かめた日）。照合したケース数: ${ver.verified_cases || '—'}件。実際の保険料は市の賦課決定（納入通知書）によります。</p>
  </div>

  <div class="disclaimer">
    本ページは一般的な仕組みに基づく試算であり、実際の保険料はお住まいの自治体の賦課決定（納入通知書）によります。個別の事情がある場合は、${esc(name)}の窓口にご確認ください。
  </div>

${featurePara}

<h2>料率表（令和8年度）</h2>
<div class="table-wrap"><table>
<tr><th>区分</th><th>所得割率</th><th>均等割</th><th>平等割</th><th>賦課限度額</th></tr>
${rateRow('医療分', comp.medical)}
${rateRow('後期高齢者支援金分', comp.support)}
${rateRow('介護分（40〜64歳）', comp.care)}
${rateRow('子ども・子育て支援金分', comp.child)}
</table></div>
<ul class="compact">
<li>方式: ${esc(city.rate_record.method || '—')}。所得割の算定基礎は、前年の総所得金額等から基礎控除（合計所得金額に応じて43万円／29万円／15万円／0円）を差し引いた額です。</li>
${rounding.map(l => `<li>端数処理 — ${esc(l)}</li>`).join('\n')}
<li>所得の低い世帯への軽減（7割・5割・2割）は、世帯の判定用所得で自動判定します。未就学児の均等割5割減額と、子ども・子育て支援金分の18歳未満の均等割全額減額を適用します。</li>
</ul>
<p class="small">出典: <a href="${esc(sourceUrl)}">${esc(sourceUrl)}</a>（確認日: ${esc(city.provenance.retrieved_at || '')}）。${refUrl ? `照合の参考: <a href="${esc(refUrl)}">${esc(refUrl)}</a>` : ''}</p>

<h2>${esc(pref)}内での位置づけ</h2>
<p class="lead">代表ケース（単身・45歳・給与収入300万円、年額${yen(repTotal)}円）で比べました。</p>
<ul class="compact">
${prefTotals.length > 1 ? `<li>${esc(pref)}内で高い方から${rank}位／${prefTotals.length}自治体中です。${prefTotals.filter(t => t.total === repTotal).length > 1 ? `（同額の自治体が${prefTotals.filter(t => t.total === repTotal).length}自治体あります）` : ''}</li>` : `<li>${esc(pref)}内で照合済みの自治体は、いまのところ${esc(name)}だけです。</li>`}
${prefTotals.length > 1 ? `<li>${esc(pref)}の平均（${prefTotals.length}自治体・単純平均）は年額${yen(prefMean)}円で、${esc(name)}は平均より${repTotal >= prefMean ? '年' + yen(repTotal - prefMean) + '円高い' : '年' + yen(prefMean - repTotal) + '円安い'}です。</li>` : ''}
<li>当サイトで照合済みの${ctx.verifiedList.length}自治体の平均は年額${yen(allMean)}円で、${esc(name)}は平均より${repTotal >= allMean ? '年' + yen(repTotal - allMean) + '円高い' : '年' + yen(allMean - repTotal) + '円安い'}です。</li>
<li>軽減になる年収の目安（単身・給与収入のみ）: 7割軽減は年収${yen(thr[0.7])}円以下、5割軽減は年収${yen(thr[0.5])}円以下、2割軽減は年収${yen(thr[0.2])}円以下が目安です。</li>
</ul>
<p class="small">集計は${esc(genDate)}時点で照合済みの自治体のみが対象です（単純平均）。未照合の自治体は順位・平均に入れていません。</p>

<h2>年収別早見表</h2>
<p class="lead">給与収入別の年額です。単身は世帯主1人、2人世帯は夫婦（45歳・42歳、収入は世帯主のみ）の前提です。</p>
<div class="table-wrap"><table>
<tr><th>給与収入</th><th>単身（20〜39歳）</th><th>単身（40〜64歳）</th><th>2人世帯</th></tr>
${hayami.map(h => `<tr><th>${h.rev}万円</th><td>${yen(h.young)}円</td><td>${yen(h.mid)}円</td><td>${yen(h.couple)}円</td></tr>`).join('\n')}
</table></div>
<p class="small">年額は1年間（4月〜翌3月）加入した前提です。年度途中の加入・脱退による月割は計算していません。</p>

<h2>計算例（単身・45歳・給与収入300万円）</h2>
<p class="lead">給与所得から合計まで、段階を追って示します。</p>
<div class="table-wrap"><table>
<tr><th>段階</th><th>金額</th></tr>
<tr><th>給与収入</th><td>${yen(exRevenue)}円</td></tr>
<tr><th>給与所得控除</th><td>−${yen(exDeduction)}円</td></tr>
<tr><th>給与所得</th><td>${yen(exIncome)}円</td></tr>
<tr><th>基礎控除</th><td>−${yen(exBaseDeduction)}円</td></tr>
<tr><th>算定基礎額（所得割の基礎）</th><td>${yen(exBase)}円</td></tr>
</table></div>
<div class="table-wrap"><table>
<tr><th>区分</th><th>保険料（年額）</th></tr>
<tr><th>医療分</th><td>${yen(rep.components.medical)}円</td></tr>
<tr><th>後期高齢者支援金分</th><td>${yen(rep.components.support)}円</td></tr>
<tr><th>介護分</th><td>${yen(rep.components.care)}円</td></tr>
<tr><th>子ども・子育て支援金分</th><td>${yen(rep.components.child)}円</td></tr>
<tr class="total-row"><th>合計</th><td>${yen(rep.total)}円</td></tr>
</table></div>
<p class="small">区分ごとの保険料と合計は、国民健康保険料シミュレーターのエンジン（${esc(name)}の料率データ）で計算した結果です。${ru === 1 ? '端数は1円単位です。' : `区分ごとに${ru}円未満を切り捨ててから合算しています。`}賦課限度額を超えた区分は限度額で止まります。</p>

<h2>年収別Q&amp;A — ${esc(name)}で年収◯万円の国保料はいくら？</h2>
<p class="lead">単身（45歳）と夫婦（45歳・42歳、収入は世帯主のみ）の年額と、単身の月あたり（年額÷12）です。中央値との差は、照合済み${ctx.verifiedList.length}自治体の中央値と比べたものです。</p>
<div class="table-wrap"><table>
<tr><th>年収</th><th>単身（年額）</th><th>単身（月あたり）</th><th>夫婦（年額）</th><th>中央値との差</th></tr>
${qa.map(q => `<tr><th>${q.rev}万円</th><td>${yen(q.single)}円</td><td>${yen(q.singleMonthly)}円</td><td>${yen(q.couple)}円</td><td>${q.diff >= 0 ? '+' : ''}${yen(q.diff)}円</td></tr>`).join('\n')}
</table></div>
<p class="small">中央値は照合済みの自治体だけで計算しています。未照合の自治体は含みません。</p>
${neighborSection}

<h2>計算方法の細かい決まり</h2>
<ul class="compact">
${rounding.map(l => `<li>端数処理 — ${esc(l)}</li>`).join('\n')}
<li>未就学児の均等割は、所得基準による減額を適用した後の額の5割を減額します（医療分・後期高齢者支援金分・子ども・子育て支援金分）。介護分は対象外です。</li>
<li>子ども・子育て支援金分の均等割は、18歳未満の被保険者は全額減額します。</li>
${fixedHouseholdNote}
<li>年度途中の加入・脱退による月割は計算しません。</li>
</ul>
${unconfirmedSection}

<h2>よくある質問</h2>
<details>
<summary>${esc(name)}の国保の料率はいくらですか</summary>
<p>${rateSummary.map(esc).join('<br>')}</p>
</details>
<details>
<summary>賦課限度額はいくらですか</summary>
<p>医療分${money(comp.medical.cap)}、後期高齢者支援金分${money(comp.support.cap)}、介護分${money(comp.care.cap)}、子ども・子育て支援金分${money(comp.child.cap)}です。区分ごとの保険料が限度額を超えた場合、その区分は限度額で止まります。</p>
</details>
<details>
<summary>軽減はありますか</summary>
<p>所得の低い世帯への軽減（7割・5割・2割）があります。単身・給与収入のみの目安は、7割軽減が年収${yen(thr[0.7])}円以下、5割軽減が年収${yen(thr[0.5])}円以下、2割軽減が年収${yen(thr[0.2])}円以下です。未就学児の均等割5割減額と、子ども・子育て支援金分の18歳未満の均等割全額減額もあります。</p>
</details>
<details>
<summary>この試算は正確ですか</summary>
<p>${esc(name)}の料率は市の公式情報で確認し、${esc(badge)}（${ver.verified_cases || '—'}件のケースで照合、${esc(verifiedAt)}確認）です。ただし、個別の事情（市独自の減免など）が反映されない場合があります。実際の保険料は市の賦課決定（納入通知書）によります。</p>
</details>

<h2>次にやること</h2>
<p class="crosslink"><a href="../../kokuho/?city=${slug}">国民健康保険料シミュレーターで自分の条件で計算する</a></p>
<p class="crosslink"><a href="../../taishoku-hoken/">退職後の健康保険（国保と任意継続）を比べる</a></p>
<p class="crosslink"><a href="../../juminzei/">住民税を計算する</a></p>
<p class="crosslink"><a href="../../notes/kokuho-verification-log/">料率の照合の記録を見る</a></p>

  <details>
    <summary>料率の出典と照合</summary>
    <ul class="source-list">
      <li>料率の出典: <a href="${esc(sourceUrl)}">${esc(sourceUrl)}</a>（${esc(city.provenance.source_type || '')}、確認日: ${esc(city.provenance.retrieved_at || '')}）</li>
      ${refUrl ? `<li>照合の参考: <a href="${esc(refUrl)}">${esc(refUrl)}</a></li>` : ''}
      <li>照合方法: ${esc(ver.method || '')}</li>
    </ul>
  </details>

</main>
${XBANNER}
${footer}
</body>
</html>
`;

  const manifest = {
    slug, name, repTotal,
    repComponents: rep.components,
    hayami,
    example: { revenue: exRevenue, income: exIncome, deduction: exDeduction, baseDeduction: exBaseDeduction, base: exBase },
    qa,
    prefRank: rank, prefCount: prefTotals.length, prefMean, allMean,
    thresholds: thr,
    neighbors: neighbors.map(n => ({ slug: n.slug, total: n.total }))
  };
  return { html, manifest };
}

function main() {
  const args = process.argv.slice(2);
  const cities = loadCities();
  const roundingUnits = loadRoundingUnits();
  const totalRoundingUnits = loadTotalRoundingUnits();
  const verifiedList = Object.keys(cities)
    .filter(s => cities[s].provenance && cities[s].provenance.verification && cities[s].provenance.verification.status === '照合済み')
    .sort();
  if (args.includes('--list')) {
    console.log('verified:', verifiedList.join(' '));
    console.log('count:', verifiedList.length);
    return;
  }
  let targets;
  if (args.includes('--all')) targets = verifiedList;
  else {
    targets = args.filter(a => !a.startsWith('--'));
    for (const t of targets) {
      if (!cities[t]) { console.error('unknown slug:', t); process.exit(1); }
      if (!verifiedList.includes(t)) { console.error('not verified (no page):', t); process.exit(1); }
      if (!roundingUnits[t]) { console.error('no roundingUnit in kokuho-app.js CITIES:', t); process.exit(1); }
    }
  }
  /* 事前計算: 代表ケース（全照合済み市）と中央値（Q&A用） */
  const verifiedWithRep = verifiedList.map(slug => {
    const ru = roundingUnits[slug];
    if (!ru) throw new Error('no roundingUnit for verified city: ' + slug);
    const rep = compute(cities[slug], ru, [singleMember(45, REP_REVENUE)], totalRoundingUnits[slug]);
    return { slug, data: cities[slug], repTotal: rep.total };
  });
  const medianByRevenue = {};
  for (const rev of REVENUES_QA) {
    const totals = verifiedWithRep.map(c => compute(cities[c.slug], roundingUnits[c.slug], [singleMember(45, rev)], totalRoundingUnits[c.slug]).total).sort((a, b) => a - b);
    const n = totals.length;
    medianByRevenue[rev] = n % 2 ? totals[(n - 1) / 2] : Math.round((totals[n / 2 - 1] + totals[n / 2]) / 2);
  }
  const thresholds = reductionRevenueThresholds();
  const medianOf = arr => { const a=[...arr].sort((x,y)=>x-y); const n=a.length; return n%2?a[(n-1)/2]:(a[n/2-1]+a[n/2])/2; };
  const compSum = (city, key) => ['medical','support','care','child'].reduce((t,k)=>t+((city.rate_record.components[k]||{})[key]||0),0);
  const featureMedians = {
    perCapita: medianOf(verifiedWithRep.map(c=>compSum(c.data,'per_capita'))),
    incomeRate: medianOf(verifiedWithRep.map(c=>compSum(c.data,'income_rate'))),
    perHousehold: medianOf(verifiedWithRep.map(c=>compSum(c.data,'per_household')))
  };
  const nationalSorted = [...verifiedWithRep].sort((a,b)=>b.repTotal-a.repTotal);
  const ctx = {
    roundingUnits, totalRoundingUnits, verifiedList: verifiedWithRep, medianByRevenue, thresholds, featureMedians, nationalSorted,
    ...headerFooter()
  };
  const manifestAll = JSON.parse(fs.existsSync(path.join(__dirname, 'gen-manifest.json'))
    ? fs.readFileSync(path.join(__dirname, 'gen-manifest.json'), 'utf8') : '{}');
  const sitemapPath = path.join(ROOT, 'sitemap.xml');
  let sitemap = fs.readFileSync(sitemapPath, 'utf8');
  let added = 0;
  for (const slug of targets) {
    const { html, manifest } = buildPage(slug, cities[slug], ctx);
    const dir = path.join(OUT_DIR, slug);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'index.html'), html);
    manifestAll[slug] = manifest;
    const loc = `https://zeikin-note.com/kokuho/${slug}/`;
    if (!sitemap.includes(`<loc>${loc}</loc>`)) {
      sitemap = sitemap.replace('</urlset>', `  <url>\n    <loc>${loc}</loc>\n    <changefreq>monthly</changefreq>\n    <priority>0.7</priority>\n  </url>\n</urlset>`);
      added++;
    }
    console.log('generated:', slug, cities[slug].name);
  }
  fs.writeFileSync(path.join(__dirname, 'gen-manifest.json'), JSON.stringify(manifestAll, null, 1));
  fs.writeFileSync(sitemapPath, sitemap);
  console.log(`pages: ${targets.length}, sitemap added: ${added}`);
}

main();
