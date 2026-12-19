/*
 * 独自コンテンツ層 /notes/ の生成
 * 使い方: node tools/gen_notes.js
 * - 照合の記録・制度変更・検証方法・ケース集。数値はエンジン出力とデータ集計のみ。
 * - 出力: notes/index.html + notes/<slug>/index.html、sitemap.xml へ追加。
 */
const fs = require('fs');
const path = require('path');
const Engine = require('../js/kokuho-engine.js');
require('../js/kenpo-engine.js');
const Kenpo = global.KenpoEngine;

const ROOT = path.join(__dirname, '..');
const DATA_DIR = path.join(ROOT, 'data', 'kokuho');
const GEN_DATE = new Date(Date.now() + 9 * 3600 * 1000).toISOString().slice(0, 10);

function yen(n) { return Math.round(n).toLocaleString('ja-JP'); }
function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
function pct(r) { return (Math.round(r * 10000) / 100).toString().replace(/\.0$/, '') + '%'; }

function loadRoundingUnits() {
  const app = fs.readFileSync(path.join(ROOT, 'js', 'kokuho-app.js'), 'utf8');
  const map = {};
  for (const m of app.matchAll(/['"]?([a-z0-9-]+)['"]?\s*:\s*\{[^}]*?roundingUnit:\s*(\d+)/g)) map[m[1]] = parseInt(m[2], 10);
  return map;
}
function loadTotalRoundingUnits() {
  const app = fs.readFileSync(path.join(ROOT, 'js', 'kokuho-app.js'), 'utf8');
  const map = {};
  for (const m of app.matchAll(/['"]?([a-z0-9-]+)['"]?\s*:\s*\{[^}]*?totalRoundingUnit:\s*(\d+)/g)) map[m[1]] = parseInt(m[2], 10);
  return map;
}
const RU = loadRoundingUnits(), TRU = loadTotalRoundingUnits();
const cities = {};
for (const f of fs.readdirSync(DATA_DIR).filter(f => f.endsWith('.json'))) {
  cities[f.replace(/\.json$/, '')] = JSON.parse(fs.readFileSync(path.join(DATA_DIR, f), 'utf8'));
}
const verified = Object.keys(cities)
  .filter(s => cities[s].provenance.verification.status === '照合済み')
  .map(slug => ({ slug, data: cities[slug] }));
const unverifiedCount = Object.keys(cities).length - verified.length;

function M(age, income, o) {
  o = o || {};
  return { age, income, judgementIncome: o.j !== undefined ? o.j : income, earner: !!o.earner, preschool: !!o.preschool, depNd: 0, depD: 0, selfCredit: false };
}
function compute(slug, members) {
  return Engine.compute(cities[slug], { roundingUnit: RU[slug], totalRoundingUnit: TRU[slug] || 0 }, { members });
}
function single45(revMan) { return [M(45, Engine.salaryIncome(revMan * 10000), { earner: true })]; }

const repTotals = verified.map(c => ({ ...c, rep: compute(c.slug, single45(300)).total }))
  .sort((a, b) => b.rep - a.rep);
const allMean = Math.round(repTotals.reduce((s, c) => s + c.rep, 0) / repTotals.length);
const totalCases = verified.reduce((s, c) => s + (c.data.provenance.verification.verified_cases || 0), 0);
const prefCount = new Set(verified.map(c => c.data.prefecture)).size;

function headerFooter(depth) {
  const idx = fs.readFileSync(path.join(ROOT, 'about', 'index.html'), 'utf8');
  let header = idx.match(/<header[\s\S]*?<\/header>/)[0];
  let footer = idx.match(/<footer>[\s\S]*?<\/footer>/)[0];
  const up = '../'.repeat(depth);
  const fix = s => s.replace(/href="\.\.\//g, `href="${up}`).replace(/src="\.\.\//g, `src="${up}`);
  header = fix(header); footer = fix(footer);
  /* フッターに読みものへの導線を足す */
  footer = footer.replace(`<li><a href="${up}about/">運営者情報</a></li>`,
    `<li><a href="${up}notes/">読みもの（照合の記録・ケース集）</a></li>\n        <li><a href="${up}about/">運営者情報</a></li>`);
  return { header, footer };
}

const XBANNER = depth => `<a class="x-banner x-banner-machi" href="https://machikurabe.net/">
  <span class="xb-label">まちくらべ</span>
  <span class="xb-title">住む街によって国民健康保険料は変わる</span>
  <span class="xb-desc">同じ条件で自治体を比較した、まちくらべのランキング。</span>
  <span class="xb-go">まちくらべでランキングを見る →</span>
</a>`;

function page({ slug, title, desc, body, depth }) {
  const url = `https://zeikin-note.com/notes/${slug ? slug + '/' : ''}`;
  const up = '../'.repeat(depth);
  const { header, footer } = headerFooter(depth);
  const ld = JSON.stringify({
    '@context': 'https://schema.org',
    '@graph': [{
      '@type': slug ? 'Article' : 'WebPage', name: `${title}｜ぜいきんノート`, description: desc, url, inLanguage: 'ja',
      headline: title,
      datePublished: GEN_DATE,
      dateModified: GEN_DATE,
      isPartOf: { '@type': 'WebSite', name: 'ぜいきんノート', url: 'https://zeikin-note.com/' },
      author: { '@type': 'Person', name: '清須史門' }
    }]
  }, null, 2);
  return `<!DOCTYPE html>
<html lang="ja">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}｜ぜいきんノート</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${url}">
<meta property="og:type" content="article">
<meta property="og:site_name" content="ぜいきんノート">
<meta property="og:title" content="${esc(title)}｜ぜいきんノート">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${url}">
<meta name="twitter:card" content="summary">
<script type="application/ld+json">
${ld}
</script>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=M+PLUS+Rounded+1c:wght@500;700;800&display=swap" rel="stylesheet">
<link rel="stylesheet" href="${up}css/style.css">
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
  <p class="crumb"><a href="${up}">トップ</a> ＞ <a href="${up}notes/">読みもの</a>${slug ? ` ＞ ${esc(title)}` : ''}</p>
${slug ? body.replace('</h1>', `</h1>\n  <p class="small">公開日: ${GEN_DATE}／更新日: ${GEN_DATE}／運営者: 清須史門</p>`) : body}
</main>
${XBANNER(depth)}
${footer}
</body>
</html>
`;
}

function badgeCategory(method) {
  if (/計算例|計算参考例|モデルケース|モデル世帯/.test(method)) return '公式の計算例';
  if (/試算システム|試算サービス|オンラインシミュレーション/.test(method)) return '公式の試算システム';
  if (/試算表|試算シート/.test(method)) return '公式の試算表';
  if (/早見表|目安|概算表/.test(method)) return '公式の目安表';
  return '公式資料';
}

/* ---- 各ページ ---- */
function verificationLogBody() {
  const byDate = [...verified].sort((a, b) =>
    (a.data.provenance.verification.verified_at || '').localeCompare(b.data.provenance.verification.verified_at || '') ||
    a.slug.localeCompare(b.slug));
  const rows = byDate.map(c => {
    const v = c.data.provenance.verification;
    const ref = v.reference_url || c.data.provenance.source_url || '';
    return `<tr><th><a href="../../kokuho/${c.slug}/">${esc(c.data.prefecture)} ${esc(c.data.name)}</a></th><td>${esc(v.verified_at || '')}</td><td>${esc(badgeCategory(v.method || ''))}</td><td>${v.verified_cases || '—'}件</td><td>${ref ? `<a href="${esc(ref)}">公式資料</a>` : '—'}</td></tr>`;
  }).join('\n');
  return `
  <h1>国民健康保険料の照合の記録</h1>
  <p class="lead">ぜいきんノートの国保シミュレーターに載せている自治体は、料率を自治体の公式情報で確認し、公式の計算例・目安表・試算システムと計算エンジンの出力が一致した自治体だけです。このページは、その照合の記録の一覧です。</p>
  <div class="summary">
    <p class="big">照合済み${verified.length}自治体（${prefCount}都道府県）、照合したケースは合計${yen(totalCases)}件です。</p>
    <p class="small">${GEN_DATE}時点。代表ケース（単身・45歳・給与収入300万円）の掲載自治体の平均は年額${yen(allMean)}円です。</p>
  </div>
  <h2>照合のやり方</h2>
  <div class="card">
    <p>自治体ごとに、条例・告示・公式ページで令和8年度の料率（所得割率・均等割・平等割・賦課限度額）と端数処理を確定します。次に、その自治体が公表している計算例や目安表の数値を、計算エンジンに同じ条件で入れて再現できるかを確かめます。一致した自治体だけを「照合済み」として公開します。</p>
    <p>公式の計算例や目安表を出していない自治体は、料率が分かっていても照合の材料がないため公開しません。現在、調査済みで公開を見送っている自治体は${unverifiedCount}件あります。推測で料率や端数処理を置くことはしません。</p>
    <p>照合の方法の詳細と、既知の差異の開示は<a href="../verification-method/">検証の取り組み</a>にまとめています。</p>
  </div>
  <h2>照合済み自治体の一覧</h2>
  <p class="lead">照合した日付の順です。自治体名を押すと、その自治体の料率表と早見表のページへ移動します。</p>
  <div class="table-wrap"><table>
  <tr><th>自治体</th><th>照合日</th><th>照合の材料</th><th>ケース数</th><th>出典</th></tr>
${rows}
  </table></div>
  <p class="small">ケース数は、公式資料の数値とエンジン出力を突き合わせた件数です。自治体によって、計算例数件の場合もあれば、目安表の全セル（200件超）の場合もあります。</p>
  <h2>次にやること</h2>
  <p class="crosslink"><a href="../../kokuho/">国民健康保険料シミュレーターで自分の条件で計算する</a></p>
  <p class="crosslink"><a href="../verification-method/">検証の取り組みを読む</a></p>`;
}

function changesBody() {
  const childRates = verified.map(c => c.data.rate_record.components.child.income_rate).filter(r => r !== null && r !== undefined);
  const childCaps = [...new Set(verified.map(c => c.data.rate_record.components.child.cap).filter(Boolean))];
  const medCaps = [...new Set(verified.map(c => c.data.rate_record.components.medical.cap).filter(Boolean))].sort((a, b) => a - b);
  /* 子ども分の金額感: 代表ケースでの子ども分 */
  const childAmounts = repTotals.map(c => compute(c.slug, single45(300)).components.child).sort((a, b) => a - b);
  const childMedian = childAmounts[Math.floor(childAmounts.length / 2)];
  return `
  <h1>令和8年度の国民健康保険料、何が変わったか</h1>
  <p class="lead">令和8年度（2026年度）の国保料で一番大きな変更は、「子ども・子育て支援金分」という新しい区分が加わったことです。ぜいきんノートが照合した${verified.length}自治体の実データから、変更の中身をまとめます。</p>
  <h2>区分が3つから4つになった</h2>
  <div class="card">
    <p>これまでの国保料は、医療分・後期高齢者支援金分・介護分（40〜64歳）の3区分でした。令和8年度からは、ここに子ども・子育て支援金分が加わり、4区分の合計が年額になります。照合済み${verified.length}自治体のすべてで、この区分が料率表に入っていることを確認しています。</p>
    <p>子ども・子育て支援金分の所得割率は自治体ごとに違い、照合済み自治体では${pct(Math.min(...childRates))}から${pct(Math.max(...childRates))}の範囲でした。賦課限度額は${childCaps.map(c => yen(c) + '円').join('／')}です。18歳未満の被保険者は均等割が全額減額されます。</p>
    <p>金額の目安として、代表ケース（単身・45歳・給与収入300万円）で子ども・子育て支援金分は中央値で年${yen(childMedian)}円でした。年額全体（掲載自治体の平均${yen(allMean)}円）と比べると小さい区分ですが、すべての加入者に上乗せされる分です。</p>
  </div>
  <h2>賦課限度額は自治体で差がある</h2>
  <div class="card">
    <p>医療分の賦課限度額は、照合済み自治体では${medCaps.map(c => yen(c) + '円').join('・')}のいずれかでした。限度額は政令の上限に合わせて引き上げられてきましたが、自治体によって引き上げの時期がずれるため、同じ所得でも上限で止まる金額が自治体で違います。</p>
    <p>所得が高い世帯ほど、この限度額の差が年額の差になります。自分の自治体の限度額は、各自治体ページの料率表で確認できます。</p>
  </div>
  <h2>給与所得控除の最低保障額</h2>
  <div class="card">
    <p>国保料の所得割は、前年の所得から基礎控除を差し引いた額にかかります。給与収入から給与所得への換算では、令和7年度の税制改正で給与所得控除の最低保障額が55万円から65万円に引き上げられました。令和8年度の国保料は令和7年中の所得が基礎になるため、この65万円の基準で換算します。</p>
    <p>年収が同じでも、換算の基準が変わると所得割の基礎が変わります。ぜいきんノートのエンジンは年度ごとに換算表を切り替え、収入から所得への換算経路そのものもテストで検証しています。</p>
  </div>
  <h2>次にやること</h2>
  <p class="crosslink"><a href="../../kokuho/">自分の自治体の令和8年度の保険料を計算する</a></p>
  <p class="crosslink"><a href="../kokuho-verification-log/">照合の記録を見る</a></p>`;
}

function methodBody() {
  return `
  <h1>検証の取り組み — 計算が合っていることをどう確かめるか</h1>
  <p class="lead">税金や保険料の計算ツールは、答えが合っていなければ意味がありません。ぜいきんノートでは、数値を出す前に「公式の数値と一致するか」を機械的に確かめる仕組みを回しています。その中身を開示します。</p>
  <h2>公式の計算例・目安表との照合</h2>
  <div class="card">
    <p>国保の料率は自治体ごとに違います。料率表を写すだけでは、端数処理や軽減の判定順序のような細部でずれが出ます。そこで自治体ごとに、その自治体が公表している計算例・目安表・試算システムの数値を、計算エンジンに同じ条件で入れて再現できるかを確かめています。</p>
    <p>現在、照合済みは${verified.length}自治体、突き合わせたケースは合計${yen(totalCases)}件です。一覧と出典は<a href="../kokuho-verification-log/">照合の記録</a>にあります。照合の材料を公表していない自治体は、料率が分かっていても公開しません。調査済みで公開を見送っている自治体は${unverifiedCount}件あります。</p>
  </div>
  <h2>入力経路の端から端までのテスト</h2>
  <div class="card">
    <p>利用者は「年収」を入れますが、保険料の計算は「所得」が基礎です。年収から所得への換算表に誤りがあると、計算本体が合っていても答えがずれます。実際に開発の初期、換算式の符号ミスで答えが過大に出る不具合がありました。</p>
    <p>その反省から、検証は利用者が通る入力経路（収入→所得換算→計算）の端から端までで行い、換算表そのものも法定の値と突き合わせるテストを常設しています。15本のツールのテストは、公開のたびに全件実行して全て通ることを確認しています。</p>
  </div>
  <h2>既知の差異の開示</h2>
  <div class="card">
    <p>照合の過程で、公式資料とエンジン出力に1円の差が出る自治体が2件見つかりました。どちらも料率データの誤りではなく、端数処理の方式差です。</p>
    <ul class="compact">
      <li>西宮市: 7割軽減時の子ども・子育て支援金分で、公式のモデルケースより1円安く出ます。公式は軽減後の残額を要素ごとに切り上げるのに対し、エンジンは減額額を要素ごとに切り上げるためです。5割・2割軽減では両方式は一致します。</li>
      <li>金沢市: 公式の目安表の年金表の一部セルで、表の金額が条例の計算より1円多くなっています。条例は1円未満切捨てのため、ぜいきんノートでは条例の計算を正としています。</li>
    </ul>
    <p>差異が分かっているものは、隠さずにここへ書きます。自治体ページの数値は、エンジンの出力そのままです。ページ側で手計算や転記で数値を作ることはありません。</p>
  </div>
  <h2>載せない判断</h2>
  <div class="card">
    <p>一次ソースで白黒がつかない論点は、推測で埋めずに「このツールで計算できないケース」として各ページに明記します。例えば国保では、年度途中の加入・脱退による月割は計算していません。正確に計算できないものを、できるように見せないことが、このサイトの品質の基準です。</p>
  </div>
  <h2>次にやること</h2>
  <p class="crosslink"><a href="../../kokuho/">国民健康保険料シミュレーターを使う</a></p>
  <p class="crosslink"><a href="../../about/">運営者情報とデータの出典の方針</a></p>`;
}

function caseRetirementBody() {
  const kenpo = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'kenpo', 'rates-2026.json'), 'utf8'));
  /* ケース: 45歳単身、退職前年収600万円（月給40万円・賞与年120万円想定を月給換算50万円）、名古屋市在住 */
  const slug = 'nagoya';
  const rows = [300, 400, 500, 600, 800].map(rev => {
    const kokuho = compute(slug, single45(rev)).total;
    const monthlyBase = Math.round(rev * 10000 / 12);
    const ninni = Kenpo.ninniMonthly(kenpo, monthlyBase, kenpo.prefectures['愛知県'], true);
    return { rev, kokuho, ninniYear: ninni.total * 12, capped: ninni.cappedApplied };
  });
  return `
  <h1>ケース集: 退職したら国保と任意継続、どっちが安いか</h1>
  <p class="lead">会社を辞めたあとの健康保険は、国民健康保険に入るか、会社の健康保険を任意継続するかで保険料が変わります。名古屋市在住・45歳・単身のケースで、退職前の年収別に実計算で比べました。</p>
  <h2>前提</h2>
  <div class="card">
    <p>国保は、前年の給与収入を基礎に名古屋市の令和8年度料率で計算しました。任意継続は、協会けんぽ愛知支部の令和8年度料率（健康保険料率${pct(kenpo.prefectures['愛知県'].health_rate)}、介護保険料率${pct(kenpo.prefectures['愛知県'].care_rate)}、子ども・子育て支援金率${pct(kenpo.prefectures['愛知県'].child_rate)}）で、標準報酬月額を年収÷12として計算しました。任意継続は会社負担がなくなり全額自己負担で、標準報酬月額には上限${yen(kenpo.cap_standard_remuneration)}円があります。</p>
  </div>
  <h2>年収別の比較（年額）</h2>
  <div class="table-wrap"><table>
  <tr><th>退職前の年収</th><th>国保（名古屋市）</th><th>任意継続（協会けんぽ愛知）</th><th>安い方</th></tr>
${rows.map(r => `<tr><th>${r.rev}万円</th><td>${yen(r.kokuho)}円</td><td>${yen(r.ninniYear)}円${r.capped ? '（上限適用）' : ''}</td><td>${r.kokuho < r.ninniYear ? '国保が' + yen(r.ninniYear - r.kokuho) + '円安い' : '任意継続が' + yen(r.kokuho - r.ninniYear) + '円安い'}</td></tr>`).join('\n')}
  </table></div>
  <div class="card">
    <p>任意継続には標準報酬月額の上限があるため、年収が高い人ほど任意継続が相対的に安くなります。逆に、退職後に収入が下がる見込みの人は、翌年度の国保料が前年の所得で決まる点に注意が必要です。退職直後の年度は前年の高い所得が基礎になり、翌年度に下がります。</p>
    <p>扶養家族がいる場合は結果が変わります。任意継続では扶養家族の保険料はかかりませんが、国保では人数分の均等割がかかります。家族構成を入れた計算は、退職後の健康保険比較ツールでできます。</p>
  </div>
  <h2>次にやること</h2>
  <p class="crosslink"><a href="../../taishoku-hoken/">退職後の健康保険（国保と任意継続）を自分の条件で比べる</a></p>
  <p class="crosslink"><a href="../../kokuho/nagoya/">名古屋市の国保料の料率と早見表</a></p>`;
}

function caseCityGapBody() {
  const top = repTotals.slice(0, 5), bottom = repTotals.slice(-5).reverse();
  const gap = repTotals[0].rep - repTotals[repTotals.length - 1].rep;
  const row = c => `<tr><th><a href="../../kokuho/${c.slug}/">${esc(c.data.prefecture)} ${esc(c.data.name)}</a></th><td>${yen(c.rep)}円</td><td>${c.rep >= allMean ? '+' : ''}${yen(c.rep - allMean)}円</td></tr>`;
  return `
  <h1>ケース集: 同じ年収でも、住む街で国保料は年${yen(gap)}円違う</h1>
  <p class="lead">国民健康保険料の料率は自治体ごとに決まります。同じ条件（単身・45歳・給与収入300万円）で、照合済み${verified.length}自治体の年額を比べると、最も高い自治体と最も安い自治体で年${yen(gap)}円の差がありました。</p>
  <h2>高い自治体・安い自治体</h2>
  <div class="table-wrap"><table>
  <tr><th>自治体</th><th>年額</th><th>掲載自治体の平均との差</th></tr>
${top.map(row).join('\n')}
${bottom.map(row).join('\n')}
  </table></div>
  <p class="small">掲載自治体の平均は照合済み${verified.length}自治体の単純平均で年額${yen(allMean)}円です。集計は${GEN_DATE}時点。</p>
  <div class="card">
    <p>差が生まれる理由は、所得割率と均等割・平等割の組み合わせが自治体ごとに違うからです。均等割が重い自治体は家族が多い世帯ほど高くなり、所得割率が高い自治体は所得が高い人ほど高くなります。同じ自治体でも、世帯構成によって「高い・安い」の順位は入れ替わります。</p>
    <p>引っ越しを考えるときは、家賃だけでなく国保料の差も年額で効いてきます。自分の条件での金額は、シミュレーターで自治体を切り替えて比べられます。</p>
  </div>
  <h2>次にやること</h2>
  <p class="crosslink"><a href="../../kokuho/">自治体を切り替えて国保料を比べる</a></p>
  <p class="crosslink"><a href="../kokuho-verification-log/">照合の記録を見る</a></p>`;
}

function caseFamilyBody() {
  const slug = 'nagoya';
  const income = Engine.salaryIncome(5000000);
  const patterns = [
    { label: '単身（45歳）', members: [M(45, income, { earner: true })] },
    { label: '夫婦2人（45歳・42歳）', members: [M(45, income, { earner: true }), M(42, 0)] },
    { label: '夫婦＋未就学児1人（5歳）', members: [M(45, income, { earner: true }), M(42, 0), M(5, 0, { preschool: true })] },
    { label: '夫婦＋小学生1人（8歳）', members: [M(45, income, { earner: true }), M(42, 0), M(8, 0)] },
    { label: '夫婦＋子2人（8歳・5歳）', members: [M(45, income, { earner: true }), M(42, 0), M(8, 0), M(5, 0, { preschool: true })] }
  ].map(p => ({ ...p, total: compute(slug, p.members).total }));
  return `
  <h1>ケース集: 子どもが増えると国保料はいくら増えるか</h1>
  <p class="lead">国保料は人数分の均等割がかかるため、家族が増えると保険料も増えます。名古屋市・世帯主の給与収入500万円のケースで、家族構成別に実計算しました。</p>
  <h2>家族構成別の年額（名古屋市・給与収入500万円）</h2>
  <div class="table-wrap"><table>
  <tr><th>家族構成</th><th>年額</th><th>単身との差</th></tr>
${patterns.map(p => `<tr><th>${esc(p.label)}</th><td>${yen(p.total)}円</td><td>${p.total === patterns[0].total ? '—' : '+' + yen(p.total - patterns[0].total) + '円'}</td></tr>`).join('\n')}
  </table></div>
  <div class="card">
    <p>未就学児は均等割が5割減額されます。上の表で、未就学児1人の世帯と小学生1人の世帯の差が、その減額の効き目です。また、子ども・子育て支援金分の均等割は18歳未満が全額減額されるため、子どもの分は医療分と後期高齢者支援金分の均等割が中心になります。</p>
    <p>会社の健康保険では扶養家族の保険料はかかりませんが、国保では人数分かかります。退職や独立で国保に移るときは、家族構成込みで金額を確認することが大事です。</p>
  </div>
  <h2>次にやること</h2>
  <p class="crosslink"><a href="../../kokuho/">家族構成を入れて国保料を計算する</a></p>
  <p class="crosslink"><a href="../case-retirement/">ケース集: 退職したら国保と任意継続、どっちが安いか</a></p>`;
}


function caseJobChangeBody() {
  const slug = 'nagoya';
  const rows = [0, 1, 2, 3, 6].map(months => {
    const annual = compute(slug, single45(500)).total;
    return { months, annual, prorated: Math.round(annual * months / 12) };
  });
  return `
  <h1>ケース集: 転職で保険が切れる期間、国保料はいくらか</h1>
  <p class="lead">転職で会社を辞めてから次の会社に入るまで、健康保険が切れる期間があります。その期間は国民健康保険に入るのが原則で、保険料は月割りでかかります。名古屋市・45歳・単身・前年給与収入500万円のケースで計算しました。</p>
  <h2>空白期間の長さでいくらかかるか</h2>
  <div class="table-wrap"><table>
  <tr><th>国保に入る期間</th><th>保険料の目安</th></tr>
${rows.map(r => `<tr><th>${r.months === 0 ? '空白なし（退職日の翌日に次の会社へ）' : r.months + 'か月'}</th><td>${r.months === 0 ? '国保料はかかりません' : '約' + yen(r.prorated) + '円'}</td></tr>`).join('\n')}
  </table></div>
  <p class="small">年額${yen(rows[0].annual)}円を月割りした目安です。実際の月割の計算方法と端数処理は自治体ごとに違うため、確定額は市の賦課決定によります。</p>
  <div class="card">
    <p>手続きの期限に注意が必要です。国保への加入は、会社の健康保険の資格を失った日から14日以内に市区町村へ届け出るのが原則です。届出が遅れても、資格は資格喪失日にさかのぼって発生し、保険料もその分かかります。「入らなければ払わなくてよい」にはなりません。</p>
    <p>退職日の翌日に次の会社の健康保険に入る場合は、国保の手続きは不要です。1日でも空くと、その月は国保の対象になります。退職日と入社日の組み合わせで保険料が変わるため、転職の時期を決めるときは空白期間の有無を確認してください。</p>
    <p>空白が長くなる場合は、任意継続との比較も必要です。任意継続の申し出は退職日の翌日から20日以内で、期限を過ぎると原則として選べません。金額の比べ方は<a href="../case-retirement/">退職したら国保と任意継続、どっちが安いか</a>にまとめています。</p>
  </div>
  <h2>次にやること</h2>
  <p class="crosslink"><a href="../../kokuho/">自分の自治体の国保料を計算する</a></p>
  <p class="crosslink"><a href="../../taishoku-hoken/">国保と任意継続を比べる</a></p>`;
}

function caseChildbirthBody() {
  const slug = 'nagoya';
  const income = Engine.salaryIncome(4000000);
  const couple = compute(slug, [M(38, income, { earner: true }), M(35, 0)]).total;
  const withBaby = compute(slug, [M(38, income, { earner: true }), M(35, 0), M(0, 0, { preschool: true })]).total;
  return `
  <h1>ケース集: 出産で国保料はどう変わるか</h1>
  <p class="lead">国民健康保険に入っている人が出産すると、産前産後期間の保険料が免除され、子どもが増えた分は均等割がかかります。名古屋市・夫婦・世帯主の給与収入400万円のケースで、産前産後の減額制度を説明し、子の加入による年額の増加を試算しました。</p>
  <h2>産前産後期間の免除</h2>
  <div class="card">
    <p>令和6年1月から、出産する被保険者の産前産後期間の国保料が免除されます。単胎の場合は出産予定月（または出産月）の前月から翌々月までの4か月分、多胎の場合は3か月前から翌々月までの6か月分で、所得割と均等割が対象です。妊娠85日以上の出産が対象で、届出が必要です。出産予定日の6か月前から届出できます。</p>
    <p>免除は「その期間の納付がゼロになる」形ではなく、その年度の年額から期間相当分を差し引く形です。届出をしないと適用されないため、出産予定が分かったら市区町村の窓口で手続きを確認してください。</p>
  </div>
  <h2>子どもが増えた分の均等割</h2>
  <div class="table-wrap"><table>
  <tr><th>家族構成</th><th>年額（名古屋市・給与収入400万円）</th></tr>
  <tr><th>夫婦2人</th><td>${yen(couple)}円</td></tr>
  <tr><th>夫婦＋0歳の子1人</th><td>${yen(withBaby)}円（+${yen(withBaby - couple)}円）</td></tr>
  </table></div>
  <div class="card">
    <p>子どもは生まれた月から被保険者になり、均等割がかかります。ただし未就学児は均等割が5割減額され、子ども・子育て支援金分の均等割は18歳未満が全額減額されます。上の差額は子どもの均等割軽減を適用した通年の比較です。出生月による月割や出産した被保険者の産前産後の減額は含めていません。</p>
    <p>会社の健康保険では扶養家族の保険料はかかりませんが、国保では人数分かかります。自営業やフリーランスで出産を迎える場合は、産前産後の免除と、子ども分の均等割の両方を見込んでおく必要があります。</p>
  </div>
  <h2>次にやること</h2>
  <p class="crosslink"><a href="../../kokuho/">家族構成を入れて国保料を計算する</a></p>
  <p class="crosslink"><a href="../case-family/">ケース集: 子どもが増えると国保料はいくら増えるか</a></p>`;
}

function caseMovingBody() {
  const from = repTotals[0], to = repTotals[repTotals.length - 1];
  return `
  <h1>ケース集: 引越しで国保料はどう変わるか</h1>
  <p class="lead">国民健康保険料の料率は自治体ごとに決まるため、引越しで金額が変わります。同じ条件（単身・45歳・給与収入300万円）でも、照合済み${verified.length}自治体では最も高い${esc(from.data.name)}の年額${yen(from.rep)}円と、最も安い${esc(to.data.name)}の年額${yen(to.rep)}円で、年${yen(from.rep - to.rep)}円の差があります。</p>
  <h2>引越しの年の保険料</h2>
  <div class="card">
    <p>年度の途中で引っ越した場合、保険料は資格の取得・喪失月に応じて月割りで計算されます。転出先の自治体で新たに賦課され、転出元の分は原則として資格喪失月の前月分までで精算されます（自治体に確認してください）。料率の高い自治体へ移るか安い自治体へ移るかで、その年度の合計も変わります。</p>
    <p>手続きは、転出先の市区町村で国保の加入手続きを行います。転出元での脱退手続きも必要です。届出が遅れると、さかのぼって保険料がかかる場合があります。</p>
  </div>
  <h2>料率の差はどこから来るか</h2>
  <div class="card">
    <p>差の正体は、所得割率と均等割・平等割の組み合わせの違いです。均等割が重い自治体は家族が多い世帯ほど高く、所得割率が高い自治体は所得が高い人ほど高くなります。単身で安い自治体が、子育て世帯でも安いとは限りません。</p>
    <p>引っ越し先を比べるときは、自分の世帯構成と所得で両方の自治体を計算するのが確実です。シミュレーターで自治体を切り替えて比べられます。</p>
  </div>
  <h2>次にやること</h2>
  <p class="crosslink"><a href="../../kokuho/">引っ越し先の自治体で国保料を計算する</a></p>
  <p class="crosslink"><a href="../case-city-gap/">ケース集: 同じ年収でも、住む街で国保料は大きく違う</a></p>`;
}

function caseIncomeDropBody() {
  const slug = 'nagoya';
  const rows = [600, 400, 300, 200, 150, 100].map(rev => ({ rev, total: compute(slug, single45(rev)).total }));
  const income600 = Engine.salaryIncome(6000000);
  const reduced = compute(slug, [M(45, Math.floor(income600 * 0.3), { earner: true })]).total;
  return `
  <h1>ケース集: 収入が下がったとき、国保料はどうなるか</h1>
  <p class="lead">国保料は前年の所得で決まるため、収入が下がった直後の年度は、高い所得を基礎にした保険料がかかります。名古屋市・45歳・単身のケースで、所得の水準別の年額と、使える軽減をまとめました。</p>
  <h2>前年の給与収入別の年額（名古屋市・単身・45歳）</h2>
  <div class="table-wrap"><table>
  <tr><th>前年の給与収入</th><th>年額</th></tr>
${rows.map(r => `<tr><th>${r.rev}万円</th><td>${yen(r.total)}円</td></tr>`).join('\n')}
  </table></div>
  <div class="card">
    <p>所得が低い世帯には、均等割・平等割の軽減（7割・5割・2割）があります。上の表の年収100万円・150万円の行は、軽減が適用された金額です。軽減の判定は世帯の所得で行われ、申請は不要で自動判定されます。</p>
    <p>倒産や解雇など、非自発的な理由で離職した人は、申請により前年の給与所得を100分の30とみなして保険料を計算する軽減があります。例えば前年給与収入600万円のケースでは、通常の年額${yen(rows[0].total)}円が、この軽減を使うと約${yen(reduced)}円になります。対象は雇用保険の特定受給資格者・特定理由離職者で、離職日の翌日から翌年度末までが期間です。申請が必要なので、市区町村の窓口で確認してください。</p>
    <p>災害や事業の休廃止など、特別な事情で支払いが難しい場合は、自治体独自の減免制度がある場合があります。基準は自治体ごとに違うため、窓口への相談が必要です。滞納すると延滞金や資格の制限につながるため、払えないときほど早めの相談が大事です。</p>
  </div>
  <h2>次にやること</h2>
  <p class="crosslink"><a href="../../kokuho/">自分の所得で国保料を計算する</a></p>
  <p class="crosslink"><a href="../case-retirement/">ケース集: 退職したら国保と任意継続、どっちが安いか</a></p>`;
}

function casePensionBody() {
  const slug = 'nagoya';
  const rows = [100, 150, 200, 250, 300].map(rev => {
    const inc = Engine.pensionIncome(rev * 10000, 68);
    const total = compute(slug, [M(68, inc, { j: inc - 150000, earner: true })]).total;
    const total45 = compute(slug, single45(rev)).total;
    return { rev, inc, total, total45 };
  });
  return `
  <h1>ケース集: 年金生活に入ると国保料はいくらになるか</h1>
  <p class="lead">65歳を過ぎると介護分の保険料がなくなり、所得の基礎も年金に変わります。名古屋市・68歳・単身・年金収入のみのケースで計算しました。</p>
  <h2>年金収入別の年額（名古屋市・68歳・単身）</h2>
  <div class="table-wrap"><table>
  <tr><th>年金収入</th><th>年金所得</th><th>年額</th></tr>
${rows.map(r => `<tr><th>${r.rev}万円</th><td>${yen(r.inc)}円</td><td>${yen(r.total)}円</td></tr>`).join('\n')}
  </table></div>
  <div class="card">
    <p>年金収入は、公的年金等控除を差し引いた年金所得が保険料の基礎になります。65歳以上の年金受給者は、軽減の判定で年金所得からさらに15万円が差し引かれます。上の表はその判定も含めた金額です。</p>
    <p>40〜64歳の間は介護分が上乗せされますが、65歳になると介護保険料は国保とは別に、原則として年金から天引きされる形に変わります。国保料そのものは介護分の分だけ下がりますが、介護保険料の負担が消えるわけではありません。</p>
    <p>75歳になると後期高齢者医療制度へ移り、国保からは外れます。保険料の決まり方も変わるため、75歳の前後で負担額を確認しておくと安心です。</p>
  </div>
  <h2>次にやること</h2>
  <p class="crosslink"><a href="../../kokuho/">年金収入を入れて国保料を計算する</a></p>
  <p class="crosslink"><a href="../case-income-drop/">ケース集: 収入が下がったとき、国保料はどうなるか</a></p>`;
}

const CASE_SOURCES = {
  "case-retirement": "<h2>計算・制度の出典</h2>\n  <ul><li><a href=\"https://www.city.nagoya.jp/kurashi/hoken/1011736/1011793/1011794/1011799.html\">名古屋市・令和8年度国民健康保険料</a></li><li><a href=\"https://www.kyoukaikenpo.or.jp/~/media/Files/shared/hokenryouritu/r8/ninkei/23aichi.pdf\">協会けんぽ・令和8年度愛知支部の任意継続保険料額表</a></li></ul>\n  ",
  "case-city-gap": "<h2>計算・制度の出典</h2>\n  <ul><li><a href=\"../kokuho-verification-log/\">自治体別の料率と公式資料一覧</a></li><li><a href=\"https://www.city.sendai.jp/kenko-hoken/kurashi/tetsuzuki/kokumin/kenkohoken/genmen.html\">仙台市・国保料の軽減基準</a></li></ul>\n  ",
  "case-family": "<h2>計算・制度の出典</h2>\n  <ul><li><a href=\"https://www.city.nagoya.jp/kurashi/hoken/1011736/1011793/1011794/1011799.html\">名古屋市・令和8年度国民健康保険料</a></li><li><a href=\"https://www.city.nagoya.jp/kurashi/hoken/1011736/1011793/1011807/1011810.html\">名古屋市・国保料を軽減する制度</a></li></ul>\n  ",
  "case-job-change": "<h2>計算・制度の出典</h2>\n  <ul><li><a href=\"https://www.city.nagoya.jp/kurashi/hoken/1011736/1011793/1011794/1011799.html\">名古屋市・令和8年度国民健康保険料</a></li><li><a href=\"https://www.city.nagoya.jp/kurashi/hoken/1011736/1011812/1011813.html\">名古屋市・加入・脱退・保険料のFAQ</a></li></ul>\n  ",
  "case-childbirth": "<h2>計算・制度の出典</h2>\n  <ul><li><a href=\"https://www.city.nagoya.jp/kurashi/hoken/1011736/1011793/1011794/1011799.html\">名古屋市・令和8年度国民健康保険料</a></li><li><a href=\"https://www.city.nagoya.jp/kurashi/hoken/1011736/1011793/1011807/1011811.html\">名古屋市・産前産後期間の減額制度</a></li></ul>\n  ",
  "case-moving": "<h2>計算・制度の出典</h2>\n  <ul><li><a href=\"../kokuho-verification-log/\">自治体別の料率と公式資料一覧</a></li><li><a href=\"https://www.city.nagoya.jp/_res/projects/default_project/_page_/001/049/804/gaitoukasho.pdf\">名古屋市・被保険者資格と保険料について</a></li></ul>\n  ",
  "case-income-drop": "<h2>計算・制度の出典</h2>\n  <ul><li><a href=\"https://www.city.nagoya.jp/kurashi/hoken/1011736/1011793/1011794/1011799.html\">名古屋市・令和8年度国民健康保険料</a></li><li><a href=\"https://www.city.nagoya.jp/kurashi/hoken/1011736/1011793/1011807/1011808.html\">名古屋市・会社都合等で退職した人の軽減制度</a></li><li><a href=\"https://www.city.nagoya.jp/kurashi/hoken/1011736/1011793/1011807/1011810.html\">名古屋市・国保料を軽減する制度</a></li></ul>\n  ",
  "case-pension": "<h2>計算・制度の出典</h2>\n  <ul><li><a href=\"https://www.city.nagoya.jp/kurashi/hoken/1011736/1011793/1011794/1011799.html\">名古屋市・令和8年度国民健康保険料</a></li><li><a href=\"https://www.nta.go.jp/taxes/shiraberu/taxanswer/shotoku/1600.htm\">国税庁・公的年金等の課税関係</a></li><li><a href=\"https://www.mhlw.go.jp/web/t_doc?dataId=84081000&amp;dataType=0&amp;pageNo=8\">厚生労働省・国民健康保険法施行令（附則第5条）</a></li></ul>\n  "
};

const ARTICLES = [
  { slug: 'kokuho-verification-log', title: '国民健康保険料の照合の記録', desc: `照合済み${verified.length}自治体の一覧。どの自治体を、どの公式資料で、いつ照合したかの記録です。`, body: verificationLogBody },
  { slug: 'kokuho-2026-changes', title: '令和8年度の国民健康保険料、何が変わったか', desc: '子ども・子育て支援金分の新設など、令和8年度の国保料の変更を照合済み自治体の実データからまとめました。', body: changesBody },
  { slug: 'verification-method', title: '検証の取り組み — 計算が合っていることをどう確かめるか', desc: '公式の計算例との照合、入力経路のテスト、既知の1円差分の開示。ぜいきんノートの検証方法の開示です。', body: methodBody },
  { slug: 'case-retirement', title: 'ケース集: 退職したら国保と任意継続、どっちが安いか', desc: '名古屋市在住・45歳・単身のケースで、退職前の年収別に国保と任意継続の保険料を実計算で比べました。', body: caseRetirementBody },
  { slug: 'case-city-gap', title: 'ケース集: 同じ年収でも、住む街で国保料は大きく違う', desc: `照合済み${verified.length}自治体で同じ条件の国保料を比べ、高い自治体と安い自治体の差を示しました。`, body: caseCityGapBody },
  { slug: 'case-job-change', title: 'ケース集: 転職で保険が切れる期間、国保料はいくらか', desc: '転職の空白期間に国保へ入る場合の保険料を月割りで計算し、手続きの期限（14日・20日）をまとめました。', body: caseJobChangeBody },
  { slug: 'case-childbirth', title: 'ケース集: 出産で国保料はどう変わるか', desc: '産前産後期間の保険料免除と、子どもが増えた分の均等割を実計算で示しました。', body: caseChildbirthBody },
  { slug: 'case-moving', title: 'ケース集: 引越しで国保料はどう変わるか', desc: '自治体ごとの料率差と、年度途中に引っ越した場合の月割りの考え方をまとめました。', body: caseMovingBody },
  { slug: 'case-income-drop', title: 'ケース集: 収入が下がったとき、国保料はどうなるか', desc: '前年所得で決まる国保料の水準別年額と、非自発的失業の軽減（給与所得30%みなし）を実計算で示しました。', body: caseIncomeDropBody },
  { slug: 'case-pension', title: 'ケース集: 年金生活に入ると国保料はいくらになるか', desc: '65歳以降の介護分の終了と、年金収入別の国保料を実計算で示しました。', body: casePensionBody },
  { slug: 'case-family', title: 'ケース集: 子どもが増えると国保料はいくら増えるか', desc: '名古屋市・給与収入500万円のケースで、家族構成別の国保料と未就学児の均等割減額の効き目を実計算しました。', body: caseFamilyBody }
];

function indexBody() {
  return `
  <h1>読みもの — 照合の記録とケース集</h1>
  <p class="lead">ぜいきんノートの計算の裏側にある記録と、実計算のケース集です。数値はすべて、公式資料と照合したデータと計算エンジンの出力に基づきます。</p>
  <div class="tool-cards">
${[...ARTICLES].sort((a, b) => a.slug.localeCompare(b.slug)).map(a => `    <a class="tool-card" href="${a.slug}/"><span class="tool-card-body"><span class="tool-card-title">${esc(a.title)}</span><span class="tool-card-text">${GEN_DATE} 公開／運営者: 清須史門<br>${esc(a.desc)}</span><span class="tool-card-go">読む →</span></span></a>`).join('\n')}
  </div>
  <h2>この読みものについて</h2>
  <div class="card">
    <p>ぜいきんノートは、税金と社会保険料の計算ツール集です。計算の正確さをどう確かめているか、制度の変更で何が変わったか、実際の条件ではいくらになるかを、記録として残すためにこの読みものを置いています。</p>
    <p>運営者とデータの出典の方針は<a href="../about/">運営者情報</a>にあります。</p>
  </div>`;
}

function main() {
  const outDir = path.join(ROOT, 'notes');
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, 'index.html'),
    page({ slug: '', title: '読みもの — 照合の記録とケース集', desc: 'ぜいきんノートの照合の記録、制度変更の解説、検証方法の開示、実計算のケース集の一覧です。', body: indexBody(), depth: 1 }));
  console.log('generated: notes/index.html');
  for (const a of ARTICLES) {
    const dir = path.join(outDir, a.slug);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'index.html'),
      page({ slug: a.slug, title: a.title, desc: a.desc, body: CASE_SOURCES[a.slug] ? a.body().replace('<h2>次にやること</h2>', CASE_SOURCES[a.slug] + '<h2>次にやること</h2>') : a.body(), depth: 2 }));
    console.log('generated: notes/' + a.slug + '/index.html');
  }
  /* sitemap */
  const sitemapPath = path.join(ROOT, 'sitemap.xml');
  let sitemap = fs.readFileSync(sitemapPath, 'utf8');
  let added = 0;
  for (const loc of ['https://zeikin-note.com/notes/', ...ARTICLES.map(a => `https://zeikin-note.com/notes/${a.slug}/`)]) {
    if (!sitemap.includes(`<loc>${loc}</loc>`)) {
      sitemap = sitemap.replace('</urlset>', `  <url>\n    <loc>${loc}</loc>\n    <changefreq>monthly</changefreq>\n    <priority>0.6</priority>\n  </url>\n</urlset>`);
      added++;
    }
  }
  fs.writeFileSync(sitemapPath, sitemap);
  console.log(`notes pages: ${ARTICLES.length + 1}, sitemap added: ${added}`);
}
main();
