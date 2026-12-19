/* Regression checks for the R8 reduction thresholds and actual form input mapping. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const E = require('../js/kokuho-engine');
const src = fs.readFileSync(path.join(__dirname, '../js/kokuho-app.js'), 'utf8');
const comparison = fs.readFileSync(path.join(__dirname, '../js/hikaku-app.js'), 'utf8');
const city = require('../data/kokuho/sendai.json');
for (const [kind, age, boundary] of [['salary',35,550000],['pension',64,600000],['pension',65,1250000]]) {
  for (const delta of [-1,0,1]) assert.equal(E.isReductionEarner(kind,boundary+delta,age),delta>0);
}
assert.equal(E.isReductionEarner('other',999999,35),false);
function formMember(age, kind, amount) {
  return {querySelector: selector=>({value: ({'.m-age':age,'.m-kind':kind,'.m-amount':amount})[selector] ?? '0'})};
}
function compute(kind,age,amount) {
  const rows = [formMember(35,'salary',1130000),formMember(age,kind,amount)];
  const start = src.indexOf('function collectMembers()');
  const end = src.indexOf('function animateCounts',start);
  const collected = vm.runInNewContext(src.slice(start,end)+'\ncollectMembers()', {
    document:{querySelectorAll:()=>rows},window:{KokuhoEngine:E}
  });
  assert.equal(collected.errors.length,0);
  const r=E.compute(city,{roundingUnit:10},{members:collected.members,householdType:'normal'});
  return [r.reductionRate,r.total];
}
assert.deepEqual(compute('salary',35,550000),[0.5,63670]);
assert.deepEqual(compute('salary',35,550001),[0.7,40450]);
assert.deepEqual(compute('salary',35,600000),[0.7,40450]);
assert.deepEqual(compute('pension',68,1200000),[0.5,63670]);
assert.deepEqual(compute('pension',68,1250000),[0.5,63670]);
assert.deepEqual(compute('pension',68,1250001),[0.7,40450]);
function compare(kind,age,income,checked,which) {
  const row={querySelector:k=>({value:({'.m-age':age,'.m-kind':kind,'.m-before':income,'.m-after':income})[k],checked:k===(which===1?'.m-before-earner':'.m-after-earner')&&checked})};
  return vm.runInNewContext(comparison.slice(comparison.indexOf('function readMembers('),comparison.indexOf('function currentBase('))+'\nreadMembers('+which+')[0]',{document:{querySelectorAll:()=>[row]}}).earner;
}
for (let which of [1,2]) {
  assert.equal(compare('salary',35,0,true,which),true);
  assert.equal(compare('salary',35,0,false,which),false);
  assert.equal(compare('pension',68,150000,true,which),false);
  assert.equal(compare('pension',68,150001,false,which),true);
}
const init = src.slice(src.indexOf('var requestedCity ='),src.lastIndexOf('})();'));
for (const [query,expected] of [['?city=sendai','sendai'],['?city=constructor','nagoya'],['?city=unknown','nagoya'],['','nagoya']]) {
  const select={options:[{value:'nagoya'},{value:'sendai'}]};
  let loaded;
  vm.runInNewContext(init,{URLSearchParams,window:{location:{search:query}},CITIES:{nagoya:{},sendai:{}},el:()=>select,loadCity:k=>loaded=k});
  assert.equal(select.value,expected);assert.equal(loaded,expected);
}
async function checkCityRace() {
  const pending = {};
  const elements = {};
  const el = id => elements[id] ||= {innerHTML:''};
  let calculations = 0;
  const context = vm.createContext({
    el, fetch: url => new Promise(resolve => {pending[url]=resolve;}),
    refreshCityExtras:()=>{},renderSources:()=>{},calculate:()=>{calculations++;},
    cityData:null,cityKey:'nagoya'
  });
  const start = src.indexOf('var cityRequest =');
  const end = src.indexOf('/* ---------- 初期化',start);
  vm.runInContext(src.slice(start,end),context);
  vm.runInContext("loadCity('nagoya'); loadCity('sendai');",context);
  pending['../data/kokuho/sendai.json']({ok:true,json:()=>Promise.resolve({name:'sendai'})});
  await new Promise(resolve=>setImmediate(resolve));
  pending['../data/kokuho/nagoya.json']({ok:true,json:()=>Promise.resolve({name:'nagoya'})});
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(vm.runInContext('cityData.name',context),'sendai');
  assert.equal(calculations,1);
  console.log('R8 boundary, form mapping, retirement comparison, city parameter, fetch race: PASS');
}
checkCityRace().catch(error=>{console.error(error);process.exitCode=1;});
