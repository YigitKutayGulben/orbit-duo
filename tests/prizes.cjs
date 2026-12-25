const fs=require('node:fs'),assert=require('node:assert/strict'),crypto=require('node:crypto').webcrypto;
const html=fs.readFileSync(require('node:path').join(__dirname,'../index.html'),'utf8');
const extract=(a,b)=>html.slice(html.indexOf(a),html.indexOf(b,html.indexOf(a)));
const code=extract('function clean(s){','function errorSave()')+extract('function randomIndex(n)','function setup(){')+extract('function newDraw(data','function renderModes()')+extract('function drawWinner(left)','function wheelScreen(){');
const {newDraw,drawWinner,remaining,spinResult,verify,completeLastPair}=new Function('crypto',code+';return {newDraw,drawWinner,remaining,spinResult,verify,completeLastPair}')(crypto);
for (const [total,prizes] of [[2,1],[4,2],[4,3],[200,150],[200,199],[500,1],[500,299],[500,499]]) {
 const names=Array.from({length:total},(_,i)=>'Person '+i);
 const items=Array.from({length:prizes},(_,i)=>'Gift '+(i%7));
 let s=verify(newDraw({names,items},false,'wheel'));
 for(let i=0;i<prizes;i++){
  const left=remaining(s);
  const person=i===0?total-1:drawWinner(left.names);
  s=verify(spinResult({...s,current:left.items.at(-1),reveal:false},person,i%2===0));
  assert.equal(s.results.length,i+1);
  assert.equal(completeLastPair(s),s);
  if(i===0)assert.throws(()=>verify({...s,results:[{...s.results[0],person:total}]}));
  if(i===1)assert.throws(()=>verify({...s,results:[s.results[0],{...s.results[1],person:s.results[0].person}]}));
 }
 assert.deepEqual(remaining(s).items,[]);
 assert.equal(remaining(s).names.length,total-prizes);
 assert.equal(s.results.filter(r=>r.mode==='automatic').length,0);
 assert.deepEqual(verify(JSON.parse(JSON.stringify(s))),s);
 console.log(total,prizes,'passed');
}
