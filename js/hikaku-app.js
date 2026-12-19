/* 退職後の健康保険 比較（国保 vs 任意継続・2年度またぎ） */
(function () {
'use strict';
var CITIES = [
{ file: 'nagoya', label: '名古屋市（愛知県）', roundingUnit: 10},
{ file: 'osaka', label: '大阪市（大阪府）', roundingUnit: 1},
{ file: 'sakai', label: '堺市（大阪府）', roundingUnit: 1},
{ file: 'yokohama', label: '横浜市（神奈川県）', roundingUnit: 10},
{ file: 'kawasaki', label: '川崎市（神奈川県）', roundingUnit: 10},
{ file: 'kyoto', label: '京都市（京都府）', roundingUnit: 1},
{ file: 'kobe', label: '神戸市（兵庫県）', roundingUnit: 1},
{ file: 'chiba', label: '千葉市（千葉県）', roundingUnit: 10},
{ file: 'shizuoka', label: '静岡市（静岡県）', roundingUnit: 100},
{ file: 'kitakyushu', label: '北九州市（福岡県）', roundingUnit: 10},
{ file: 'sagamihara', label: '相模原市（神奈川県）', roundingUnit: 100},
{ file: 'fukuoka', label: '福岡市（福岡県）', roundingUnit: 100},
{ file: 'sapporo', label: '札幌市（北海道）', roundingUnit: 10},
{ file: 'sendai', label: '仙台市（宮城県）', roundingUnit: 10},
{ file: 'saitama', label: 'さいたま市（埼玉県）', roundingUnit: 100},
{ file: 'niigata', label: '新潟市（新潟県）', roundingUnit: 100},
{ file: 'hamamatsu', label: '浜松市（静岡県）', roundingUnit: 100},
{ file: 'okayama', label: '岡山市（岡山県）', roundingUnit: 1},
{ file: 'kumamoto', label: '熊本市（熊本県）', roundingUnit: 1},
{ file: 'tokyo-chiyoda', label: '千代田区（東京都）', roundingUnit: 1},
{ file: 'tokyo-chuo', label: '中央区（東京都）', roundingUnit: 1},
{ file: 'tokyo-minato', label: '港区（東京都）', roundingUnit: 1},
{ file: 'tokyo-shinjuku', label: '新宿区（東京都）', roundingUnit: 1},
{ file: 'tokyo-bunkyo', label: '文京区（東京都）', roundingUnit: 1},
{ file: 'tokyo-taito', label: '台東区（東京都）', roundingUnit: 1},
{ file: 'tokyo-sumida', label: '墨田区（東京都）', roundingUnit: 1},
{ file: 'tokyo-koto', label: '江東区（東京都）', roundingUnit: 1},
{ file: 'tokyo-shinagawa', label: '品川区（東京都）', roundingUnit: 1},
{ file: 'tokyo-meguro', label: '目黒区（東京都）', roundingUnit: 1},
{ file: 'tokyo-ota', label: '大田区（東京都）', roundingUnit: 1},
{ file: 'tokyo-setagaya', label: '世田谷区（東京都）', roundingUnit: 1},
{ file: 'tokyo-shibuya', label: '渋谷区（東京都）', roundingUnit: 1},
{ file: 'tokyo-nakano', label: '中野区（東京都）', roundingUnit: 1},
{ file: 'tokyo-suginami', label: '杉並区（東京都）', roundingUnit: 1},
{ file: 'tokyo-toshima', label: '豊島区（東京都）', roundingUnit: 1},
{ file: 'tokyo-kita', label: '北区（東京都）', roundingUnit: 1},
{ file: 'tokyo-arakawa', label: '荒川区（東京都）', roundingUnit: 1},
{ file: 'tokyo-itabashi', label: '板橋区（東京都）', roundingUnit: 1},
{ file: 'tokyo-nerima', label: '練馬区（東京都）', roundingUnit: 1},
{ file: 'tokyo-adachi', label: '足立区（東京都）', roundingUnit: 1},
{ file: 'tokyo-katsushika', label: '葛飾区（東京都）', roundingUnit: 1},
{ file: 'tokyo-edogawa', label: '江戸川区（東京都）', roundingUnit: 1},
{ file: 'osaka-kishiwada', label: '岸和田市（大阪府）', roundingUnit: 1},
{ file: 'osaka-toyonaka', label: '豊中市（大阪府）', roundingUnit: 1},
{ file: 'osaka-ikeda', label: '池田市（大阪府）', roundingUnit: 1},
{ file: 'osaka-suita', label: '吹田市（大阪府）', roundingUnit: 1},
{ file: 'osaka-izumiotsu', label: '泉大津市（大阪府）', roundingUnit: 1},
{ file: 'osaka-takatsuki', label: '高槻市（大阪府）', roundingUnit: 1},
{ file: 'osaka-kaizuka', label: '貝塚市（大阪府）', roundingUnit: 1},
{ file: 'osaka-moriguchi', label: '守口市（大阪府）', roundingUnit: 1},
{ file: 'osaka-hirakata', label: '枚方市（大阪府）', roundingUnit: 1},
{ file: 'osaka-ibaraki', label: '茨木市（大阪府）', roundingUnit: 1},
{ file: 'osaka-yao', label: '八尾市（大阪府）', roundingUnit: 1},
{ file: 'osaka-izumisano', label: '泉佐野市（大阪府）', roundingUnit: 1},
{ file: 'osaka-tondabayashi', label: '富田林市（大阪府）', roundingUnit: 1},
{ file: 'osaka-neyagawa', label: '寝屋川市（大阪府）', roundingUnit: 1},
{ file: 'osaka-kawachinagano', label: '河内長野市（大阪府）', roundingUnit: 1},
{ file: 'osaka-matsubara', label: '松原市（大阪府）', roundingUnit: 1},
{ file: 'osaka-daito', label: '大東市（大阪府）', roundingUnit: 1},
{ file: 'osaka-izumi', label: '和泉市（大阪府）', roundingUnit: 1},
{ file: 'osaka-minoh', label: '箕面市（大阪府）', roundingUnit: 1},
{ file: 'osaka-kashiwara', label: '柏原市（大阪府）', roundingUnit: 1},
{ file: 'osaka-habikino', label: '羽曳野市（大阪府）', roundingUnit: 1},
{ file: 'osaka-kadoma', label: '門真市（大阪府）', roundingUnit: 1},
{ file: 'osaka-settsu', label: '摂津市（大阪府）', roundingUnit: 1},
{ file: 'osaka-takaishi', label: '高石市（大阪府）', roundingUnit: 1},
{ file: 'osaka-fujiidera', label: '藤井寺市（大阪府）', roundingUnit: 1},
{ file: 'osaka-higashiosaka', label: '東大阪市（大阪府）', roundingUnit: 1},
{ file: 'osaka-sennan', label: '泉南市（大阪府）', roundingUnit: 1},
{ file: 'osaka-shijonawate', label: '四條畷市（大阪府）', roundingUnit: 1},
{ file: 'osaka-katano', label: '交野市（大阪府）', roundingUnit: 1},
{ file: 'osaka-osakasayama', label: '大阪狭山市（大阪府）', roundingUnit: 1},
{ file: 'osaka-hannan', label: '阪南市（大阪府）', roundingUnit: 1},
{ file: 'osaka-shimamoto', label: '島本町（大阪府）', roundingUnit: 1},
{ file: 'osaka-toyono', label: '豊能町（大阪府）', roundingUnit: 1},
{ file: 'osaka-nose', label: '能勢町（大阪府）', roundingUnit: 1},
{ file: 'osaka-tadaoka', label: '忠岡町（大阪府）', roundingUnit: 1},
{ file: 'osaka-kumatori', label: '熊取町（大阪府）', roundingUnit: 1},
{ file: 'osaka-tajiri', label: '田尻町（大阪府）', roundingUnit: 1},
{ file: 'osaka-misaki', label: '岬町（大阪府）', roundingUnit: 1},
{ file: 'osaka-taishi', label: '太子町（大阪府）', roundingUnit: 1},
{ file: 'osaka-kanan', label: '河南町（大阪府）', roundingUnit: 1},
{ file: 'osaka-chihayaakasaka', label: '千早赤阪村（大阪府）', roundingUnit: 1},
{ file: 'toyota', label: '豊田市（愛知県）', roundingUnit: 100},
{ file: 'toyama', label: '富山市（富山県）', roundingUnit: 10},
{ file: 'yamagata', label: '山形市（山形県）', roundingUnit: 100},
{ file: 'himeji', label: '姫路市（兵庫県）', roundingUnit: 10},
{ file: 'matsuyama', label: '松山市（愛媛県）', roundingUnit: 10},
{ file: 'takamatsu', label: '高松市（香川県）', roundingUnit: 100},
{ file: 'wakayama', label: '和歌山市（和歌山県）', roundingUnit: 10},
{ file: 'kagoshima', label: '鹿児島市（鹿児島県）', roundingUnit: 100},
{ file: 'oita', label: '大分市（大分県）', roundingUnit: 100},
{ file: 'miyazaki', label: '宮崎市（宮崎県）', roundingUnit: 100},
{ file: 'nagasaki', label: '長崎市（長崎県）', roundingUnit: 100},
{ file: 'nara', label: '奈良市（奈良県）', roundingUnit: 100},
{ file: 'kurashiki', label: '倉敷市（岡山県）', roundingUnit: 1},
{ file: 'amagasaki', label: '尼崎市（兵庫県）', roundingUnit: 1},
{ file: 'nishinomiya', label: '西宮市（兵庫県）', roundingUnit: 1},
{ file: 'kanazawa', label: '金沢市（石川県）', roundingUnit: 1},
{ file: 'nagano', label: '長野市（長野県）', roundingUnit: 10},
{ file: 'kurume', label: '久留米市（福岡県）', roundingUnit: 100},
{ file: 'kawagoe', label: '川越市（埼玉県）', roundingUnit: 100},
{ file: 'machida', label: '町田市（東京都）', roundingUnit: 100},
{ file: 'kashiwa', label: '柏市（千葉県）', roundingUnit: 100},
{ file: 'okazaki', label: '岡崎市（愛知県）', roundingUnit: 100},
{ file: 'asahikawa', label: '旭川市（北海道）', roundingUnit: 10},
{ file: 'iwaki', label: 'いわき市（福島県）', roundingUnit: 100},
{ file: 'mito', label: '水戸市（茨城県）', roundingUnit: 100},
{ file: 'hiroshima', label: '広島市（広島県）', roundingUnit: 1},
{ file: 'funabashi', label: '船橋市（千葉県）', roundingUnit: 10},
{ file: 'takasaki', label: '高崎市（群馬県）', roundingUnit: 100},
{ file: 'otsu', label: '大津市（滋賀県）', roundingUnit: 1},
{ file: 'fujisawa', label: '藤沢市（神奈川県）', roundingUnit: 10},
{ file: 'ichinomiya', label: '一宮市（愛知県）', roundingUnit: 100},
{ file: 'akita', label: '秋田市（秋田県）', roundingUnit: 100},
{ file: 'kawaguchi', label: '川口市（埼玉県）', roundingUnit: 100},
{ file: 'utsunomiya', label: '宇都宮市（栃木県）', roundingUnit: 100},
{ file: 'yokkaichi', label: '四日市市（三重県）', roundingUnit: 1},
{ file: 'fukushima', label: '福島市（福島県）', roundingUnit: 100},
{ file: 'gifu', label: '岐阜市（岐阜県）', roundingUnit: 10},
{ file: 'hachioji', label: '八王子市（東京都）', roundingUnit: 100},
{ file: 'maebashi', label: '前橋市（群馬県）', roundingUnit: 100},
{ file: 'yokosuka', label: '横須賀市（神奈川県）', roundingUnit: 1},
{ file: 'toyohashi', label: '豊橋市（愛知県）', roundingUnit: 100},
{ file: 'naha', label: '那覇市（沖縄県）', roundingUnit: 100},
{ file: 'fukui', label: '福井市（福井県）', roundingUnit: 100},
{ file: 'tsu', label: '津市（三重県）', roundingUnit: 10},
{ file: 'tokushima', label: '徳島市（徳島県）', roundingUnit: 100},
{ file: 'sasebo', label: '佐世保市（長崎県）', roundingUnit: 100},
{ file: 'matsumoto', label: '松本市（長野県）', roundingUnit: 100},
{ file: 'tottori', label: '鳥取市（鳥取県）', roundingUnit: 100},
{ file: 'matsudo', label: '松戸市（千葉県）', roundingUnit: 10},
{ file: 'ichikawa', label: '市川市（千葉県）', roundingUnit: 100},
{ file: 'nagaoka', label: '長岡市（新潟県）', roundingUnit: 100},
{ file: 'shimonoseki', label: '下関市（山口県）', roundingUnit: 100},
{ file: 'chigasaki', label: '茅ヶ崎市（神奈川県）', roundingUnit: 100},
{ file: 'atsugi', label: '厚木市（神奈川県）', roundingUnit: 100},
{ file: 'isesaki', label: '伊勢崎市（群馬県）', roundingUnit: 100},
{ file: 'odawara', label: '小田原市（神奈川県）', roundingUnit: 100},
{ file: 'yamato', label: '大和市（神奈川県）', roundingUnit: 100},
{ file: 'hadano', label: '秦野市（神奈川県）', roundingUnit: 100},
{ file: 'kasukabe', label: '春日部市（埼玉県）', roundingUnit: 100},
{ file: 'ota', label: '太田市（群馬県）', roundingUnit: 100},
{ file: 'fuchu', label: '府中市（東京都）', roundingUnit: 100},
{ file: 'ageo', label: '上尾市（埼玉県）', roundingUnit: 100},
{ file: 'narashino', label: '習志野市（千葉県）', roundingUnit: 100},
{ file: 'yachiyo', label: '八千代市（千葉県）', roundingUnit: 100},
{ file: 'kasugai', label: '春日井市（愛知県）', roundingUnit: 100},
{ file: 'ichihara', label: '市原市（千葉県）', roundingUnit: 100},
{ file: 'hachinohe', label: '八戸市（青森県）', roundingUnit: 100},
{ file: 'chofu', label: '調布市（東京都）', roundingUnit: 100},
{ file: 'nishitokyo', label: '西東京市（東京都）', roundingUnit: 100},
{ file: 'kure', label: '呉市（広島県）', roundingUnit: 10},
{ file: 'suzuka', label: '鈴鹿市（三重県）', roundingUnit: 100},
{ file: 'higashihiroshima', label: '東広島市（広島県）', roundingUnit: 100},
{ file: 'hitachi', label: '日立市（茨城県）', roundingUnit: 100},
{ file: 'tomakomai', label: '苫小牧市（北海道）', roundingUnit: 100},
{ file: 'obihiro', label: '帯広市（北海道）', roundingUnit: 100},
{ file: 'numazu', label: '沼津市（静岡県）', roundingUnit: 100},
{ file: 'joetsu', label: '上越市（新潟県）', roundingUnit: 100},
{ file: 'hino', label: '日野市（東京都）', roundingUnit: 100},
{ file: 'tachikawa', label: '立川市（東京都）', roundingUnit: 100},
{ file: 'izumo', label: '出雲市（島根県）', roundingUnit: 1},
{ file: 'nishio', label: '西尾市（愛知県）', roundingUnit: 100},
{ file: 'iwata', label: '磐田市（静岡県）', roundingUnit: 1, totalRoundingUnit: 100},
{ file: 'kushiro', label: '釧路市（北海道）', roundingUnit: 100},
{ file: 'miyakonojo', label: '都城市（宮崎県）', roundingUnit: 100},
{ file: 'kawanishi', label: '川西市（兵庫県）', roundingUnit: 100},
{ file: 'noda', label: '野田市（千葉県）', roundingUnit: 100},
{ file: 'kakogawa', label: '加古川市（兵庫県）', roundingUnit: 100},
{ file: 'koshigaya', label: '越谷市（埼玉県）', roundingUnit: 100},
{ file: 'akashi', label: '明石市（兵庫県）', roundingUnit: 100},
{ file: 'kamakura', label: '鎌倉市（神奈川県）', roundingUnit: 1},
{ file: 'koriyama', label: '郡山市（福島県）', roundingUnit: 100},
{ file: 'musashino', label: '武蔵野市（東京都）', roundingUnit: 100},
{ file: 'iruma', label: '入間市（埼玉県）', roundingUnit: 100},
{ file: 'toyokawa', label: '豊川市（愛知県）', roundingUnit: 100},
{ file: 'tochigi', label: '栃木市（栃木県）', roundingUnit: 100},
{ file: 'yaizu', label: '焼津市（静岡県）', roundingUnit: 100},
{ file: 'isahaya', label: '諫早市（長崎県）', roundingUnit: 1},
{ file: 'tsuchiura', label: '土浦市（茨城県）', roundingUnit: 100},
{ file: 'misato', label: '三郷市（埼玉県）', roundingUnit: 100},
{ file: 'toda', label: '戸田市（埼玉県）', roundingUnit: 100},
{ file: 'kisarazu', label: '木更津市（千葉県）', roundingUnit: 100},
{ file: 'ashikaga', label: '足利市（栃木県）', roundingUnit: 100},
{ file: 'abiko', label: '我孫子市（千葉県）', roundingUnit: 100},
{ file: 'ome', label: '青梅市（東京都）', roundingUnit: 100},
{ file: 'koganei', label: '小金井市（東京都）', roundingUnit: 100},
{ file: 'uruma', label: 'うるま市（沖縄県）', roundingUnit: 100},
{ file: 'kokubunji', label: '国分寺市（東京都）', roundingUnit: 100},
{ file: 'handa', label: '半田市（愛知県）', roundingUnit: 100},
{ file: 'nagahama', label: '長浜市（滋賀県）', roundingUnit: 1},
{ file: 'mishima', label: '三島市（静岡県）', roundingUnit: 100},
{ file: 'kirishima', label: '霧島市（鹿児島県）', roundingUnit: 100},
{ file: 'ebetsu', label: '江別市（北海道）', roundingUnit: 100},
{ file: 'iizuka', label: '飯塚市（福岡県）', roundingUnit: 100},
{ file: 'omuta', label: '大牟田市（福岡県）', roundingUnit: 100},
{ file: 'tsuruoka', label: '鶴岡市（山形県）', roundingUnit: 1, totalRoundingUnit: 100},
{ file: 'higashikurume', label: '東久留米市（東京都）', roundingUnit: 100},
{ file: 'konosu', label: '鴻巣市（埼玉県）', roundingUnit: 100},
{ file: 'aizuwakamatsu', label: '会津若松市（福島県）', roundingUnit: 100},
{ file: 'fujimino', label: 'ふじみ野市（埼玉県）', roundingUnit: 100},
{ file: 'niihama', label: '新居浜市（愛媛県）', roundingUnit: 10},
{ file: 'nasushiobara', label: '那須塩原市（栃木県）', roundingUnit: 1, totalRoundingUnit: 100},
{ file: 'hakusan', label: '白山市（石川県）', roundingUnit: 100},
{ file: 'akishima', label: '昭島市（東京都）', roundingUnit: 100},
{ file: 'fujimi', label: '富士見市（埼玉県）', roundingUnit: 100},
{ file: 'onojo', label: '大野城市（福岡県）', roundingUnit: 100},
{ file: 'sakado', label: '坂戸市（埼玉県）', roundingUnit: 100},
{ file: 'saijo', label: '西条市（愛媛県）', roundingUnit: 100},
{ file: 'sakata', label: '酒田市（山形県）', roundingUnit: 100},
{ file: 'chitose', label: '千歳市（北海道）', roundingUnit: 100},
{ file: 'eniwa', label: '恵庭市（北海道）', roundingUnit: 100},
{ file: 'urasoe', label: '浦添市（沖縄県）', roundingUnit: 100},
{ file: 'ikoma', label: '生駒市（奈良県）', roundingUnit: 100},
{ file: 'kamagaya', label: '鎌ケ谷市（千葉県）', roundingUnit: 100},
{ file: 'sanda', label: '三田市（兵庫県）', roundingUnit: 100},
{ file: 'konan', label: '江南市（愛知県）', roundingUnit: 100},
{ file: 'inagi', label: '稲城市（東京都）', roundingUnit: 100},
{ file: 'yotsukaido', label: '四街道市（千葉県）', roundingUnit: 100},
{ file: 'fukuroi', label: '袋井市（静岡県）', roundingUnit: 100},
{ file: 'yawata', label: '八幡市（京都府）', roundingUnit: 10},
{ file: 'shiojiri', label: '塩尻市（長野県）', roundingUnit: 100},
{ file: 'yachimata', label: '八街市（千葉県）', roundingUnit: 100},
{ file: 'chino', label: '茅野市（長野県）', roundingUnit: 100}
];
var cityData = {}, kenpo = null, state = { result: null};

function $(id) { return document.getElementById(id);}
function fmt(n) { return Math.round(n).toLocaleString('ja-JP');}
function toast(msg) {
var t = $('toast'); t.textContent = msg; t.classList.add('show');
setTimeout(function () { t.classList.remove('show');}, 2600);
}

var memberSeq = 0;
function addMember(age, kind, before, after) {
memberSeq++;
var row = document.createElement('div');
row.className = 'member';
row.innerHTML =
'<div class="member-head"><strong>メンバー</strong><button type="button" class="btn-del">削除</button></div>' +
'<div class="grid2">' +
'<div class="field"><label>年齢</label><div class="yen-wrap"><input type="number" class="m-age" min="0" max="100" value="' + age + '"><span class="unit">歳</span></div></div>' +
'<div class="field"><label>所得の種類</label><select class="m-kind">' +
'<option value="salary"' + (kind === 'salary'? ' selected': '') + '>給与</option>' +
'<option value="pension"' + (kind === 'pension'? ' selected': '') + '>公的年金</option>' +
'<option value="other"' + (kind === 'other'? ' selected': '') + '>その他（事業など）</option>' +
'<option value="none"' + (kind === 'none'? ' selected': '') + '>所得なし</option></select></div>' +
'<div class="field"><label>退職前の所得金額（年）</label><div class="yen-wrap"><input type="number" class="m-before" min="0" step="10000" value="' + before + '"><span class="unit">円</span></div></div>' +
'<div class="field"><label>退職後の所得金額（年・見込み）</label><div class="yen-wrap"><input type="number" class="m-after" min="0" step="10000" value="' + after + '"><span class="unit">円</span></div></div>' +
'</div>' +
'<label class="check"><input type="checkbox" class="m-before-earner"> 退職前：給与所得0円で給与収入が55万円超</label>' +
'<label class="check"><input type="checkbox" class="m-after-earner"> 退職後：給与所得0円で給与収入が55万円超（令和8年度基準で試算）</label>' +
'<label class="check"><input type="checkbox" class="m-preschool"> 未就学児（6歳未満）</label>';
row.querySelector('.btn-del').addEventListener('click', function () { row.remove(); calc();});
function syncEarnerOptions() {
var salary = row.querySelector('.m-kind').value === 'salary';
['.m-before', '.m-after'].forEach(function (selector) {
var amount = row.querySelector(selector).value;
var option = row.querySelector(selector + '-earner');
var visible = salary && amount !== '' && Number(amount) === 0;
option.parentElement.style.display = visible ? '' : 'none';
if (!visible) option.checked = false;
});
}
function updateMember() { syncEarnerOptions(); calc(); }
syncEarnerOptions();
row.querySelectorAll('input, select').forEach(function (el) {
el.addEventListener('input', updateMember); el.addEventListener('change', updateMember);
});
$('members').appendChild(row);
}

function readMembers(which) {
var list = [];
document.querySelectorAll('#members .member').forEach(function (row) {
var age = parseInt(row.querySelector('.m-age').value, 10) || 0;
var kind = row.querySelector('.m-kind').value;
var income = parseInt(row.querySelector(which === 1? '.m-before': '.m-after').value, 10) || 0;
if (kind === 'none') income = 0;
list.push({
age: age, income: income,
judgementIncome: (kind === 'pension' && age >= 65)? Math.max(0, income - 150000): income,
earner: kind === 'salary' ? (income > 0 || (income === 0 && row.querySelector(which === 1 ? '.m-before-earner' : '.m-after-earner').checked)) : (kind === 'pension' && income > (age >= 65 ? 150000 : 0)),
preschool: row.querySelector('.m-preschool').checked
});
});
return list;
}

function currentBase() {
if ($('baseMode').value === 'salary') {
var g = KenpoEngine.gradeFromSalary(kenpo.grade_table, parseInt($('baseSalary').value, 10) || 0);
return g.standard;
}
return parseInt($('baseDirect').value, 10) || 0;
}

function calc() {
if (!kenpo) return;
var cityFile = $('city').value;
var data = cityData[cityFile];
if (!data) return;
var meta = CITIES.filter(function (c) { return c.file === cityFile;})[0];
var pref = kenpo.prefectures[data.prefecture];
var age = parseInt($('age').value, 10) || 0;
var base = currentBase();

var n1 = KenpoEngine.ninniMonthly(kenpo, base, pref, age >= 40 && age <= 64);
var n2 = KenpoEngine.ninniMonthly(kenpo, base, pref, (age + 1) >= 40 && (age + 1) <= 64);
var k1 = KokuhoEngine.compute(data, { roundingUnit: meta.roundingUnit, totalRoundingUnit: meta.totalRoundingUnit }, { members: readMembers(1), householdType: 'normal' });
var k2 = KokuhoEngine.compute(data, { roundingUnit: meta.roundingUnit, totalRoundingUnit: meta.totalRoundingUnit }, { members: readMembers(2), householdType: 'normal' });

var res = {
cityLabel: meta.label, prefName: data.prefecture, age: age, baseInput: base,
n1: n1, n2: n2, k1: k1.total, k2: k2.total,
nY1: n1.total * 12, nY2: n2.total * 12
};
res.nT = res.nY1 + res.nY2; res.kT = res.k1 + res.k2;
state.result = res;

$('k1').textContent = fmt(res.k1) + '円';
$('k2').textContent = fmt(res.k2) + '円';
$('kT').textContent = fmt(res.kT) + '円';
$('n1').textContent = fmt(res.nY1) + '円';
$('n2').textContent = fmt(res.nY2) + '円';
$('nT').textContent = fmt(res.nT) + '円';

var diff = Math.abs(res.kT - res.nT);
if (diff === 0) {
$('verdict').textContent = '2年合計はほぼ同額です。金額以外の違い（給付・手続き）で選んでください。';
} else if (res.kT < res.nT) {
$('verdict').textContent = '2年合計では国民健康保険が ' + fmt(diff) + '円 安い見込みです。';
} else {
$('verdict').textContent = '2年合計では任意継続が ' + fmt(diff) + '円 安い見込みです。';
}
$('ninniDetail').textContent = '任意継続の月額: 1年目 ' + fmt(n1.total) + '円（健康保険 ' + fmt(n1.health + n1.child) + '円' +
(n1.care? '＋介護 ' + fmt(n1.care) + '円': '') + '）／2年目 ' + fmt(n2.total) + '円。標準報酬月額は ' + fmt(n1.base) + '円で計算' +
(n1.cappedApplied? '（上限32万円を適用）': '') + '。';

var rd = $('retireDate').value;
if (rd) {
var d = new Date(rd + 'T00:00:00');
d.setDate(d.getDate() + 20);
$('deadlineNote').textContent = '任意継続の申出期限の目安: ' + d.getFullYear() + '年' + (d.getMonth() + 1) + '月' + d.getDate() + '日まで（退職日の翌日から20日以内。20日目が土日・祝日の場合は翌営業日、郵送は必着）。';
}
}

function buildPrompt() {
var r = state.result; if (!r) return '';
var pref = kenpo ? kenpo.prefectures[r.prefName] : null;
function rateText(x) { return (Math.round(x * 10000) / 100) + '%'; }
return [
'退職後の健康保険について相談です。国民健康保険と任意継続（協会けんぽ）の保険料を試算しました。',
'',
'【条件】',
'・住まい: ' + r.cityLabel,
'・退職時の年齢: ' + r.age + '歳',
'・退職時の標準報酬月額: ' + fmt(r.baseInput) + '円（計算には上限32万円を適用する場合あり）',
'',
'【試算結果（年額）】',
'・国民健康保険: 1年目 ' + fmt(r.k1) + '円／2年目 ' + fmt(r.k2) + '円／2年合計 ' + fmt(r.kT) + '円',
'・任意継続: 1年目 ' + fmt(r.nY1) + '円／2年目 ' + fmt(r.nY2) + '円／2年合計 ' + fmt(r.nT) + '円',
'',
'【計算過程】',
'・任意継続の月額（1年目）: 標準報酬月額 ' + fmt(r.n1.base) + '円' + (r.n1.cappedApplied ? '（上限32万円を適用）' : '') + ' に料率を掛け、区分ごとに円未満を切り捨てて合算。健康保険 ' + fmt(r.n1.health) + '円＋子ども・子育て支援金 ' + fmt(r.n1.child) + '円' + (r.n1.care ? '＋介護保険 ' + fmt(r.n1.care) + '円' : '') + ' ＝ ' + fmt(r.n1.total) + '円（全額自己負担）',
(pref ? '・任意継続の料率（' + r.prefName + '・協会けんぽ令和8年度）: 健康保険 ' + rateText(pref.health_rate) + '／子ども・子育て支援金 ' + rateText(pref.child_rate) + '／介護保険 ' + rateText(pref.care_rate) : ''),
'・任意継続の年額: 月額 × 12（1年目 ' + fmt(r.nY1) + '円／2年目 ' + fmt(r.nY2) + '円。2年目は年齢が1歳上がった条件で介護保険の有無を判定）',
'・国民健康保険の年額: 前年の所得をもとに ' + r.cityLabel + ' の料率（医療分・後期高齢者支援金分・介護分・子ども・子育て支援金分の所得割＋均等割＋平等割、区分ごとに端数処理）で計算（1年目 ' + fmt(r.k1) + '円／2年目 ' + fmt(r.k2) + '円）。区分ごとの内訳はこの比較の結果データに含まれないため、式の一般形で示します。計算方式は国民健康保険料シミュレーターと同じです',
'',
'【根拠】',
'・国民健康保険料: ' + r.cityLabel + 'の公式料率（国民健康保険料シミュレーターの結果画面に一次ソースを明記）',
'・任意継続: 協会けんぽ「令和8年度の都道府県単位保険料率」 https://www.kyoukaikenpo.or.jp/about/business/insurance_rate/rate_prefectures/r08/index.html （標準報酬月額の上限32万円・保険料は全額自己負担）',
'',
'【前提】',
'・国保は前年所得で計算。2年目は現在の料率による仮計算',
'・任意継続は料率が2年間変わらない前提の仮計算。被扶養者の人数で保険料は変わらない',
'・非自発的失業者の国保軽減は未反映',
'',
'【聞きたいこと】',
'1. 金額以外の違い（給付・扶養の扱い・手続き）で注意すべき点は？',
'2. 2年目以降（任意継続が終わった後）の進め方は？',
'3. この試算で見落としている前提はありますか？',
'',
'※最終確認は、加入先の健康保険と自治体の窓口で行います。'
].join('\n');
}

function init() {
var sel = $('city');
CITIES.forEach(function (c) {
var o = document.createElement('option'); o.value = c.file; o.textContent = c.label; sel.appendChild(o);
});
var jobs = CITIES.map(function (c) {
return fetch('/data/kokuho/' + c.file + '.json').then(function (r) { return r.json();})
.then(function (j) { cityData[c.file] = j;});
});
jobs.push(fetch('/data/kenpo/rates-2026.json').then(function (r) { return r.json();})
.then(function (j) { kenpo = j;}));
Promise.all(jobs).then(function () {
addMember(45, 'salary', 4300000, 0);
addMember(42, 'none', 0, 0);
$('retireDate').value = '2026-03-31';
calc();
});
['city', 'retireDate', 'age', 'baseDirect', 'baseSalary'].forEach(function (id) {
$(id).addEventListener('input', calc); $(id).addEventListener('change', calc);
});
$('baseMode').addEventListener('change', function () {
var salary = $('baseMode').value === 'salary';
$('baseDirectWrap').hidden = salary;
$('baseSalaryWrap').hidden =!salary;
calc();
});
$('addMember').addEventListener('click', function () { addMember(10, 'none', 0, 0); calc();});
$('copyPrompt').addEventListener('click', function () {
var text = buildPrompt(); if (!text) return;
function done() { toast('コピーしました。貼る前に、個人が特定できる情報が入っていないか確認してください');}
if (navigator.clipboard && navigator.clipboard.writeText) {
navigator.clipboard.writeText(text).then(done, function () { fallback();});
} else { fallback();}
function fallback() {
var ta = document.createElement('textarea');
ta.value = text; document.body.appendChild(ta); ta.select();
try { document.execCommand('copy'); done();} catch (e) { toast('コピーできませんでした');}
document.body.removeChild(ta);
}
});
}
document.addEventListener('DOMContentLoaded', init);
})();
