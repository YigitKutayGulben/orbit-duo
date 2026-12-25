const fs=require('node:fs'),assert=require('node:assert/strict');
const html=fs.readFileSync(require('node:path').join(__dirname,'../index.html'),'utf8');
const extract=(a,b)=>html.slice(html.indexOf(a),html.indexOf(b,html.indexOf(a)));
const code=extract('function clean(s){','function verify(s){')+extract('function newDraw(data','function renderModes()')+extract('function completeLastPair(s){','function wheelScreen(){');
const {newDraw,remaining,spinResult,verifyWheel}=new Function(code+';return {newDraw,remaining,spinResult,verifyWheel}')();
const names=['A','B','C','D'],items=['Prize A','Prize B','Prize C','Prize D'];
let cases=0;
const orders=new Map();
function check(s,spins){
 verifyWheel(s);
 const left=remaining(s);
 if(!left.names.length){
  assert.equal(spins,3);
  assert.deepEqual(s.results.map(r=>r.mode),['wheel','quick','wheel','automatic']);
  const key=s.results.slice().sort((a,b)=>a.item-b.item).map(r=>r.person).join('');
  orders.set(key,(orders.get(key)||0)+1);cases++;return;
 }
 assert(left.names.length>1);
 for(const current of left.items)for(const person of left.names){
  const next=spinResult({...s,current,reveal:false},person,spins===1);
  if(spins===2)assert.equal(next.results[3].person,left.names.find(x=>x!==person));
  check(next,spins+1);
 }
}
check(newDraw({names,items},false,'wheel'),0);
assert.equal(cases,576);
assert.equal(orders.size,24);
assert([...orders.values()].every(v=>v===24));
console.log(cases,'scenarios passed,',orders.size,'distinct mappings, 3 spins each.');
