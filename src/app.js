'use strict';
const $=q=>document.querySelector(q), main=$('main'), foot=$('footer');
const key='orbit-duo-sunum-2027-v1';
let drawMode='wheel',spinSeconds=6,draft=null;
const demos=new Map();
let duration=90;
let tr=true,state=null,snapshot=null,busy=false;
const t=(en,tu)=>tr?tu:en, art='';
const gift='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M4 12v9h16v-9M2 7h20v5H2zM12 7v14M12 7C2 8 4-4 12 7C20-4 22 8 12 7Z"/></svg>';
const people='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="9" cy="7" r="4"/><path d="M2 21v-2a7 6 0 0 1 14 0v2M16 3a4 4 0 0 1 0 8m1 3q5 1 5 7"/></svg>';
function clean(s){return s.normalize('NFC').trim().replace(/\s+/gu,' ')}
function lines(id){return $(id).value.split(/\r\n?|\n/).map(clean).filter(Boolean)}
function duplicate(names){
 const seen=new Set();
 for(const n of names){
   const k=n.replaceAll('ı','i').toLowerCase().replace(/i\u0307/g,'i');
   if(seen.has(k))return n;
   seen.add(k);
 }
}
function remaining(s){
 const taken=new Set(s.results.map(r=>r.item)),won=new Set(s.results.map(r=>r.person));
 return {items:s.items.map((_,i)=>i).filter(i=>!taken.has(i)),names:s.names.map((_,i)=>i).filter(i=>!won.has(i))}
}
function verifyWheel(s){
 const fail=()=>{throw Error('invalid')};
 if(!s||s.version!==1||typeof s.demo!=='boolean'||typeof s.reveal!=='boolean')fail();
 for(const list of [s.items,s.names]){
   if(!Array.isArray(list)||!list.length||!list.every(n=>typeof n==='string'&&n&&n===clean(n)))fail();
 }
 if(s.names.length>500||s.items.length>s.names.length||duplicate(s.names)||!Array.isArray(s.results))fail();
 const validIndex=(i,list)=>Number.isInteger(i)&&i>=0&&i<list.length;
 for(const r of s.results)if(!r||!validIndex(r.item,s.items)||!validIndex(r.person,s.names)||!Number.isFinite(Date.parse(r.time)))fail();
 const left=remaining(s),n=s.items.length-s.results.length;
 if(left.items.length!==n||left.names.length!==s.names.length-s.results.length)fail();
 if(s.results.some((r,i)=>r.mode==='automatic'&&i!==s.names.length-1))fail();
 if(s.reveal?(!s.results.length||s.current!==s.results.at(-1).item):!left.items.includes(s.current))fail();
 return s;
}
function verify(s){
 if(s?.version===1)return verifyWheel(s);
 const fail=()=>{throw Error('invalid')};
 if(!s||s.version!==8||typeof s.demo!=='boolean')fail();
 for(const list of [s.items,s.names]){
   if(!Array.isArray(list)||!list.length||list.length>500||!list.every(n=>typeof n==='string'&&n&&n===clean(n)))fail();
 }
 const n=s.names.length;
 if(s.items.length>n||duplicate(s.names)||!Array.isArray(s.results))fail();
 if(!s.results.length&&s.grid==null)return s;
 const validIndex=i=>Number.isInteger(i)&&i>=0&&i<n;
 if(!s.grid||s.results.length!==s.items.length)fail();
 const {slots,tie,clockwise,phase,swirl}=s.grid;
 for(const a of [slots,tie])if(!Array.isArray(a)||a.length!==n||!a.every(validIndex)||new Set(a).size!==n)fail();
 if(![0,1].includes(clockwise)||!Number.isInteger(phase)||phase<0||phase>=2**32||!Number.isInteger(swirl)||swirl<0||swirl>=1024)fail();
  if(new Set(s.results.map(r=>r.person)).size!==s.items.length)fail();
 s.results.forEach((r,i)=>{
   if(!validIndex(r.person)||r.item!==i||!Number.isFinite(r.seconds)||r.seconds<=0||r.seconds>180||(i&&r.seconds<s.results[i-1].seconds))fail();
 });
 return s;
}
function errorSave(){alert(t('Cannot save in this browser. Use a normal window with local storage enabled. No changes saved.','Bu tarayıcıda kayıt yapılamadı. Yerel depolamayı açıp normal bir pencere kullanın. Değişiklik kaydedilmedi.'))}
async function commit(change,animate=false){
 if(busy)return;
 busy=true;
 let ok=false;
 function store(){
   if(localStorage.getItem(key)!==snapshot){
     alert(t('Another tab changed this draw. Reload before continuing.','Çekiliş başka bir sekmede değişti. Devam etmeden önce sayfayı yenileyin.'));
     return;
   }
   const next=change(),raw=next?JSON.stringify(verify(next)):null;
   if(raw)localStorage.setItem(key,raw);else localStorage.removeItem(key);
   snapshot=raw;state=next;ok=true;
 }
 try{
   if(navigator.locks)await navigator.locks.request(key,store);else store();
 }catch{errorSave()}
 if(!ok){busy=false;if(state)render();return}
 if(typeof animate==='object'){
   if(animate.round){
     try{await playWheel(animate)}catch(err){console.error(err)}
   }else try{await playRace(animate.race)}catch(err){console.error(err);$('.run3')?.remove()}
 }
 busy=false;render();
 if(animate&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
   for(let n=0;n<62;n++){
     const bit=document.createElement('i');
     bit.style.cssText='left:'+Math.random()*100+'%;background:'+['#ffe298','#ef805b','#caefce','#ffbe47'][n%4]+';animation-delay:'+Math.random()*.65+'s';
     $('.hero').append(bit);bit.onanimationend=()=>bit.remove();
   }
 }
}
// Discard the incomplete range so every remaining index is equally likely.
function randomIndex(n){
 const value=new Uint32Array(1),limit=2**32-(2**32%n);
 do{crypto.getRandomValues(value)}while(value[0]>=limit);
 return value[0]%n;
}
function setup(){
 const a=$('#items')?.value??draft?.a??'',b=$('#names')?.value??draft?.b??'',wheel=drawMode==='wheel';
 const list=(id,icon,title,hint,example)=>`<section class="box"><div class="row"><h2><label for="${id}">${icon}${title}</label></h2>${id==="items"?'<span class="pill" id="itemsCount"></span>':""}</div>
 <p>${hint}</p><textarea autocomplete="off" spellcheck="false" id="${id}" placeholder="${example}"></textarea></section>`;
 main.innerHTML=`<section class="hero landing ${wheel?'wheelLanding':''}">${wheel?'<div class="sampleDial" aria-hidden="true"><canvas id="sampleWheel" width="900" height="900"></canvas></div>':''}
 <div class="tag">✦　${t('NEW YEAR DRAW','YILBAŞI ÇEKİLİŞİ')}　/　2027</div>
 <h1>${wheel?t('Prize wheel','Çarkıfelek'):t('3D marble race','3D Misket Yarışı')}</h1>
 <p>${wheel?t('Choose a prize and spin. Each winner leaves the wheel.','Ödülü seç, çarkı çevir. Her kazanan çarktan çıkar.'):t('One race decides the winners in prize order.','Kazananlar tek yarışta belirlenir. Birinci ilk ödülü alır.')}</p>
 <div class="demoActions">
 <button id="wheelDemo" class="${wheel?'shine':''}">${t('Try the wheel','Çark demosu')}</button>
 <button id="demo" class="${wheel?'':'shine'}">${t('Try the race','Misket demosu')}</button>
 </div></section>
 <div class="cols">${list('items',gift,t('Products','Ürünler'),wheel?t('Paste one prize per row from Excel. Repeats are allowed.','Excel’den her satıra bir ödül yapıştırın. Aynı ürün tekrarlanabilir.'):t('One prize per row in finish order.','Her satıra bir ödül girin. İlk satır birincinin ödülüdür.'),t('Wireless headphones&#10;Coffee machine&#10;Gift card','Kablosuz kulaklık&#10;Kahve makinesi&#10;Hediye çeki'))}
 ${list('names',people,t('Participants','Katılımcılar'),t('Enter eligible names only, one per line. Distinguish identical names.','Yalnızca çekilişe katılacak isimleri girin. Aynı isimleri ayırt etmek için kod ekleyin.'),'Deniz Kaya&#10;Ece Yılmaz&#10;Can Demir')}</div>
 <div class="actions"><span id="msg" aria-live="polite"></span><button class="primary" id="start">${wheel?t('Open wheel','Çarkı aç'):t('Open race','Yarışı aç')} &nbsp; →</button></div>`;
 $('#items').value=a;$('#names').value=b;
 function validate(){
   const items=lines('#items'),names=lines('#names'),dup=duplicate(names);
   $('#itemsCount').textContent=items.length;
   const error=names.length>500||items.length>500?t('List limit exceeded.','Liste sınırı aşıldı.'):
     dup?t('Duplicate name — ','Tekrarlanan isim — ')+dup:
     items.length>names.length?t('Add eligible names or remove prizes.','Katılımcı ekleyin veya ödül listesini kısaltın.'):'';
   if(wheel)$('#start').textContent=items.length===1&&names.length===1?t('Match automatically','Otomatik eşleştir'):t('Open wheel','Çarkı aç');
   $('#start').disabled=!items.length||!!error;
   $('#msg').className=error?'bad':'';
   $('#msg').textContent=error||t('Each person can win at most once. The draw ends when all prizes are awarded.','Her kişi en fazla bir kez kazanır. Ödüller bitince çekiliş tamamlanır.');
   return {names,items};
 }
 $('#items').oninput=$('#names').oninput=validate;validate();
 if(wheel)paintWheel($('#sampleWheel'),Array.from({length:24},(_,i)=>String(i+1).padStart(2,'0')),true);
 function start(data,demo,mode=drawMode){commit(()=>newDraw(data,demo,mode))}
 $('#start').onclick=()=>{const lists=validate();if(!$('#start').disabled)start(lists,false)};
 $('#demo').onclick=()=>openDemo('race');
 $('#wheelDemo').onclick=()=>openDemo('wheel');
 function openDemo(mode){
   if(busy)return;
   draft={a:$('#items').value,b:$('#names').value};
   const products=tr?['Kablosuz kulaklık','Kahve makinesi','Akıllı saat','Bluetooth hoparlör','Hediye çeki']:['Wireless headphones','Coffee machine','Smartwatch','Bluetooth speaker','Gift card'];
   const first='Deniz Ece Can Naz Efe Sude Arda İpek Zeynep Melis Ali Yiğit Emre Işıl Ada Cem Elif Bora Derya Mert'.split(' ');
   const last='Kaya Yılmaz Şahin Demir Çelik Öztürk Koç Aydın Arslan Aksoy'.split(' ');
   start({items:Array.from({length:200},(_,i)=>products[i%5]),names:Array.from({length:200},(_,i)=>first[i%20]+' '+last[Math.floor(i/20)])},true,mode);
 };
 foot.innerHTML=`<span>${t('Offline · Draws are saved in this browser on this device.','Çevrimdışı · Çekilişler bu cihazdaki tarayıcıya kaydedilir.')}</span><button id="restore" class="ghost">${t('Restore backup','Yedeği yükle')}</button>`;
 $('#restore').onclick=()=>$('#file').click();
}
function download(name,content,mime){
 const link=document.createElement('a');
 link.href=URL.createObjectURL(new Blob([content],{type:mime}));
 link.download=(state.demo?'DEMO-':'')+'draw-'+state.results.length+'-'+Date.now()+name;
 link.click();setTimeout(()=>URL.revokeObjectURL(link.href),30000)
}
function results(){
 const s=state;
 const data=[[t('Rank','Sıra'),t('Name','Katılımcı'),t('Prize','Ödül'),t('Finish (seconds)','Finiş (saniye)')],...s.results.map((r,i)=>[i+1,s.names[r.person],s.items[i],r.seconds.toFixed(6).replace('.',tr?',':'.')])];
 function field(v){
   let x=String(v);
   if(/^[=+@\-＝＋＠－]/u.test(x))x="'"+x;
   return '"'+x.replaceAll('"','""')+'"';
 }
 download('.csv','\uFEFF'+data.map(row=>row.map(field).join(tr?';':',')).join('\r\n'),'text/csv;charset=utf-8');
}
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),mix=(a,b,f)=>a+(b-a)*f;
const way=[],step=.5;
let px=0,pz=0,py=108,angle=0,run=0,bank=0;
function track(len,turn,grade){
 const count=Math.round(len/step),delta=turn*Math.PI/(180*count);
 for(let i=0;i<count;i++){
   const k=delta/step;
   bank+=(-k*6-bank)*.095;
   way.push({x:px,y:py,z:pz,a:angle,b:bank,k,grade});
   px+=step*Math.sin(angle+delta/2);pz-=step*Math.cos(angle+delta/2);
   py-=step*grade;angle+=delta;run+=step;
 }
}
track(46,0,.12);
track(54,88,.19);
track(33,0,.12);
track(73,-128,.165);
track(39,0,.23);
track(156,360,.167);
track(38,0,.22);
track(61,115,.135);
track(37,0,.15);
track(54,-90,.14);
track(92,0,.032);
track(70,-140,.16);
track(66,-120,.12);
track(50,80,.19);
track(90,0,.035);
track(80,170,.16);
track(72,-70,.11);
track(122,0,.12);
const finish=run-24;
track(50,0,.1);
const drops=[{s:610,h:32},{s:887,h:23}];
const fallAt=s=>(s<610?0:s<887?32:55)+(s>=208?19:0)+(s>=502?19:0)+(s>=1114?19:0)+(s>=1140?34:0);
function road(s){
 const j=clamp(s/step,0,way.length-1.001),i=Math.floor(j),f=j-i,a=way[i],b=way[i+1];
 return {x:mix(a.x,b.x,f),y:mix(a.y,b.y,f)-fallAt(s),z:mix(a.z,b.z,f),a:mix(a.a,b.a,f),b:mix(a.b,b.b,f),k:a.k,grade:a.grade};
}
const gates=[115,127,139,396,415,428,557,566,803,827,974,984,1063,1081,1101];
const posts=gates.flatMap((s,i)=>(i%2?[-3.7,0,3.7]:[-2,2]).map(x=>({s,x,amp:i%3===1?.99:0})));
const pads=[[65,-2.9],[71,2.9],[163,0],[212,2.9],[268,-2.9],[300,3.8],[327,-3.8],[366,-2.9],[390,2.8],[462,-2.8],[485,1],[537,3],[576,-2.8],[581,2.5],[599,0],[680,2.6],[748,-2.4],[775,2.4],[960,-2.9],[996,0],[1040,2.6],[1092,-2.5],[1189,0]];
function postX(p,time){return p.x+p.amp*Math.sin(time*2.5+p.s)}
const hz=45,dt=1/hz,R=.47;
function atHeight(s,x){const p=road(s);return p.y+x*p.b+.022*x*x}
// Randomness is confined to the shuffle and common bowl settings. No participant data enters the physics.
const tau=Math.PI*2, throat=4.55, bowlY=125, bowlS=8;
const startRadius=n=>Math.max(16,n*1.13/tau);
const floorY=r=>bowlY+.39*(r-throat);
function newGrid(n){
 const slots=Array.from({length:n},(_,i)=>i);
 for(let i=n-1;i>0;i--){
   const j=randomIndex(i+1);
   [slots[j],slots[i]]=[slots[i],slots[j]];
 }
 const tie=Array.from({length:n},(_,i)=>i);
 for(let i=n-1;i>0;i--){const j=randomIndex(i+1);[tie[j],tie[i]]=[tie[i],tie[j]]}
 return {slots,tie,phase:randomIndex(2**32),clockwise:randomIndex(2),swirl:randomIndex(1024)};
}
function funnel(n){
 const radius=startRadius(n),pins=[];
 for(const [level,count,angle] of [[.71,11,0],[.36,7,.31]]){
   const r=throat+level*(radius-throat);
   for(let j=0;j<count;j++){
     const a=j*tau/count+angle;
     pins.push({x:r*Math.cos(a),y:r*Math.sin(a),r});
   }
 }
 return {radius,pins};
}
// Each bowl replaces a section of the route. U points along the entry straight.
const cups=[{s:208,color:0xff47aa,accent:0xffad52,dir:1,title:['Pinwheel','Çarpışma çanağı']},
 {s:502,color:0x19f2d3,accent:0xfaff74,dir:-1,title:['Rotor','Döner çark']},
 {s:1114,color:0xffac27,accent:0xff5486,dir:1,title:['Pulse gate','Nabız kapısı']}];
const rotors=[{s:105,w:1.76},{s:159,w:-1.87},{s:437,w:2.2},{s:587,w:-1.63},{s:846,w:2.12},{s:1014,w:-2}];
const springs=[[368,3.9],[382,-4.05],[774,4],[790,-4],[1046,4.05]];
const forkWidth=s=>Math.max(0,Math.min(1,(s-283)/11,(351-s)/11))*1.63;
function iris(t){return clamp((Math.cos(t*1.81)+.04)*3+.5,0,1)}
function cupHeight(c,r){return c.final?c.y+.39*(r-throat):c.y+.38*(r-3.45)}
function cupLocal(c,x,u,h){
 return {x:c.x+x*c.cos+u*c.sin,y:h,z:c.z+x*c.sin-u*c.cos};
}
cups.forEach((c,i)=>{
 const a=road(c.s-.001),distance=15;
 c.mid=c.s+distance;c.sin=Math.sin(a.a);c.cos=Math.cos(a.a);
 c.x=a.x+c.sin*distance;c.z=a.z-c.cos*distance;
 c.y=a.y-5.4;c.i=i;
 c.pins=[];
 for(const [r,n,offset] of (i===0?[[11.3,10,.24],[7.35,6,0]]:i===1?[[12.8,6,.64]]:[[11.7,7,.3],[8.1,4,0]])){
   for(let j=0;j<n;j++){
     const a=j*2*Math.PI/n+offset;
     c.pins.push({x:r*Math.cos(a),u:r*Math.sin(a),r});
   }
 }
});
// The pulse gate drops onto the outer ring of a second full-size starting bowl.
const lastShape=funnel(200),lip=cups[2],lastMid=lip.mid+32,base=road(lastMid);
const lastBowl={i:cups.length,final:true,dir:-1,s:1134,mid:lastMid,x:base.x,z:base.z,
 sin:lip.sin,cos:lip.cos,y:lip.y-30,limit:lastShape.radius+.55,hole:throat,
 pins:lastShape.pins.map(p=>({x:p.x,u:-p.y})),title:['Final vortex','Final hunisi']};
cups.push(lastBowl);
function armAngle(t,idx){return t*1.36+idx*2*Math.PI/3}
function insideCup(c,b,t){
 const radius=Math.max(1e-4,Math.hypot(b.x,b.y)),nx=b.x/radius,ny=b.y/radius;
 const tangential=c.dir*(c.final?2.4:c.i===1?1.0:1.85);
 b.vx+=dt*(-17*nx-tangential*ny-.62*b.vx);
 b.vy+=dt*(-17*ny+tangential*nx-.62*b.vy);
 b.x+=b.vx*dt;b.y+=b.vy*dt;
 b.spin+=dt*Math.hypot(b.vx,b.vy)/R;
 for(const p of c.pins){
   const dx=b.x-p.x,dy=b.y-p.u;
   if(dx*dx+dy*dy>1.22**2)continue;
   const dist=Math.hypot(dx,dy)||.001,a=dx/dist,k=dy/dist;
   const impact=1.59*Math.min(0,a*b.vx+k*b.vy);
   b.x+=a*(1.22-dist);b.y+=k*(1.22-dist);
   b.vx-=impact*a+2*c.dir*k;b.vy-=impact*k-2*c.dir*a;
 }
 if(c.i===1){
   for(let j=0;j<3;j++){
     const angle=armAngle(t,j),cs=Math.cos(angle),sn=Math.sin(angle);
     const d=clamp(b.x*cs+b.y*sn,5.6,10.1);
     const x=b.x-cs*d,y=b.y-sn*d;
     if(x*x+y*y>.81*.81)continue;
     const l=Math.hypot(x,y)||.001,ax=x/l,ay=y/l;
     const force=1.28*Math.min(0,(b.vx+sn*d*1.36)*ax+(b.vy-cs*d*1.36)*ay);
     b.x+=ax*(.81-l);b.y+=ay*(.81-l);
     b.vx-=force*ax;b.vy-=force*ay;
   }
 }
}
function traffic(b,t){
 if(b.z>0)return;
 for(const p of rotors){
   const y=b.s-p.s;
   if(Math.abs(y)>4.55)continue;
   const angle=p.w*t,cs=Math.cos(angle),sn=Math.sin(angle);
   const along=clamp(b.x*cs+y*sn,-3.48,3.48);
   const dx=b.x-along*cs,dy=y-along*sn;
   const d=Math.hypot(dx,dy);
   if(d>.82)continue;
   const nx=dx/(d||1),ny=dy/(d||1);
   const impact=1.36*Math.min(0,(b.u+along*p.w*sn)*nx+(b.v-along*p.w*cs)*ny);
   b.x+=nx*(.82-d);b.s+=ny*(.82-d);
   b.u-=nx*impact;b.v-=ny*impact;
   if(b.v<5){b.u+=Math.sign(b.x||p.w)*3.2;b.v=5}
 }
 for(const [s,x] of springs)if(b.prev<s&&b.s>=s&&Math.abs(b.x-x)<1.53){
   b.vz=14.5;b.z=.09;b.v+=2;
 }
}
// The moving conveyor spans the width before the fork. Its speed and direction
// depend only on the track clock and are shared by every marble on the belt.
function guide(t){return 4.6*Math.sin(2.52*t)}
function split(b){
 if(b.s<=283||b.s>=351)return;
 const side=b.branch||(b.branch=Math.sign(b.x||b.u||1));
 const rail=forkWidth(b.s)+R;
 if(b.x*side<rail){
   b.x=side*rail;
   b.u=side*(1.4+.58*Math.abs(b.u));
   b.v*=.972;
 }
}
function rollCups(pools,sorted,t,events){
 for(const c of cups){
   const pool=pools[c.i];
   if(!pool.length)continue;
   for(const b of pool)insideCup(c,b,t);
   for(let iter=0;iter<2;iter++){
     pool.sort((a,b)=>a.x-b.x);
     for(let i=0;i<pool.length;i++)for(let j=i+1;j<pool.length;j++){
       const a=pool[i],b=pool[j],x=b.x-a.x,y=b.y-a.y;
       if(x>1.25)break;
       if(x*x+y*y>=4*R*R)continue;
       const d=Math.hypot(x,y)||.001,nx=x/d,ny=y/d,gap=R-d*.5;
       const f=.81*Math.min(0,(b.vx-a.vx)*nx+(b.vy-a.vy)*ny);
       a.x-=nx*gap;a.y-=ny*gap;b.x+=nx*gap;b.y+=ny*gap;
       a.vx+=nx*f;a.vy+=ny*f;b.vx-=nx*f;b.vy-=ny*f;
     }
   }
   for(let j=pool.length-1;j>=0;j--){
     const b=pool[j],r=Math.hypot(b.x,b.y)||.00001;
     const nx=b.x/r,ny=b.y/r;
     const limit=c.limit||16.12;
     if(r>limit){
       const f=Math.max(0,b.vx*nx+b.vy*ny)*1.5;
       b.x=nx*limit;b.y=ny*limit;b.vx-=nx*f;b.vy-=ny*f;
     }
     if(r>(c.hole||3.45))continue;
     if(c.i===2&&iris(t)<.85){
       const f=Math.min(0,b.vx*nx+b.vy*ny)*1.45;
       b.x=nx*3.45;b.y=ny*3.45;
       b.vx-=nx*f+ny*1.2;b.vy-=ny*f-nx*1.2;
       continue;
     }
     pool.splice(j,1);b.cup=null;
     b.s=c.mid+b.y;b.prev=b.s;b.chute=true;
     b.z=c.y-atHeight(b.s,b.x);b.vz=0;b.v=0;b.u=0;
     sorted.push(b);events[c.i].out.push([b.id,t]);
   }
 }
}

// Flux sections use the same clock for contacts and visuals. Phase is stored with the race.
const pendulums=[540,568,966,991],flippers=[685,704,723],lanes=[816,837,861];
function pendulum(s,t){
 const rate=2.08,a=rate*t+s*.153,theta=.68*Math.sin(a),length=7.35;
 const x=length*Math.sin(theta),h=8.61-length*Math.cos(theta);
 return {x,h,dx:rate*.68*Math.cos(a)*length*Math.cos(theta)};
}
function flipper(i,t){
 const wall=i%2===0?-1:1,phase=t*3.4+i*1.7,angle=.61+.96*Math.sin(phase);
 const x=wall*5.97,dx=-wall*Math.cos(angle),ds=Math.sin(angle);
 return {x,dx,ds,omega:-wall*.96*3.4*Math.cos(phase),length:6.45};
}
function fastSide(i,t){return Math.sin(3.1*t+i*2.4)>0?1:-1}
function hit(b,x,s,r,u,v){
 const dx=b.x-x,ds=b.s-s;
 if(dx*dx+ds*ds>=r*r)return;
 const d=Math.hypot(dx,ds)||.001,nx=dx/d,ny=ds/d;
 const j=1.44*Math.min(0,nx*(b.u-u)+ny*(b.v-v));
 b.x+=nx*(r-d);b.s+=ny*(r-d);
 b.u=clamp(b.u-nx*j,-20,20);b.v=clamp(b.v-ny*j,5,34);
 if(b.v<7)b.u+=Math.sign(dx||u||1)*3;
}
function flux(b,t){
 if((b.s>537&&b.s<571)||(b.s>963&&b.s<994)){
   for(const s of pendulums){
     if(Math.abs(b.s-s)>1.7)continue;
     const p=pendulum(s,t);
     const dh=p.h-(road(s).b*b.x+.022*b.x*b.x+R);
     const square=(R+1.19)**2-dh*dh;
     if(square>0)hit(b,p.x,s,Math.sqrt(square),p.dx,0);
   }
 }else if(b.s>676&&b.s<732){
   for(let i=0;i<flippers.length;i++){
     const s=flippers[i];
     if(Math.abs(b.s-s)>7.4)continue;
     const {x,dx,ds,omega,length}=flipper(i,t);
     const r=clamp((b.x-x)*dx+(b.s-s)*ds,0,length);
     hit(b,x+r*dx,s+r*ds,R+.34,-r*ds*omega,r*dx*omega);
   }
 }else if(b.s>815&&b.s<869){
   for(let i=0;i<lanes.length;i++){
     const s=lanes[i];
     if(b.s>=s&&b.s<s+7&&Math.abs(b.x)>.15){
       b.v=clamp(b.v+dt*(fastSide(i,t)*b.x>0?32:-24),7,34);
     }
   }
 }
}

function simulate({slots,tie,phase,clockwise,swirl}){
 const n=slots.length,{radius,pins}=funnel(n);
 const fluxPhase=phase/2**32*10;
 const sign=clockwise?1:-1;
 const speed=sign*(3.1+swirl/1024*2.45);
 const balls=Array.from({length:n},(_,id)=>{
   const a=tau*(id/n+phase/2**32);
   return {id,s:0,x:radius*Math.cos(a),y:radius*Math.sin(a),vx:-speed*Math.sin(a),vy:speed*Math.cos(a),spin:0,z:0,vz:0};
 });
 const bowl=balls.slice(),frames=[],sorted=[],order=[];
 let released=0;
 const pools=cups.map(()=>[]),events=cups.map(()=>({in:[],out:[]}));
 function save(){
   const frame=new Float32Array(n*4);
   for(const b of balls){
     const j=4*b.id;
     if(b.cup){
       const c=b.cup;
       frame[j]=c.final?c.s+.66*clamp(c.limit-Math.hypot(b.x,b.y),0,c.limit-throat):c.s+clamp((16.12-Math.hypot(b.x,b.y))*.86,.001,11);
       frame[j+1]=b.x;frame[j+2]=b.spin;frame[j+3]=(c.i+1)*1000+b.y;
       continue;
     }
     frame[j]=b.onRoad?b.s:-Math.hypot(b.x,b.y);
     frame[j+1]=b.x;
     frame[j+2]=b.spin;
     frame[j+3]=b.onRoad?b.z-fallAt(b.s):b.y;
   }
   frames.push(frame);
 }
 function roll(tick){
   for(const b of bowl){
     const r=Math.hypot(b.x,b.y)||.001;
     const acceleration=12.5;
     b.vx+=dt*(-acceleration*b.x/r-b.vx*.42);
     b.vy+=dt*(-acceleration*b.y/r-b.vy*.42);
     b.x+=b.vx*dt;b.y+=b.vy*dt;b.spin+=dt*Math.hypot(b.vx,b.vy)/R;
     for(const p of pins){
       const x=b.x-p.x,y=b.y-p.y;
       if(x*x+y*y>=1.22*1.22)continue;
       const d=Math.hypot(x,y)||.001,nx=x/d,ny=y/d;
       b.x+=nx*(1.22-d);b.y+=ny*(1.22-d);
       const impact=Math.min(0,b.vx*nx+b.vy*ny);
       b.vx-=1.6*impact*nx;b.vy-=1.6*impact*ny;
       // A rotating bumper applies the same tangential impulse to each contacting ball.
       b.vx-=sign*ny*1.7;b.vy+=sign*nx*1.7;
     }
   }
   for(let pass=0;pass<3;pass++){
     bowl.sort((a,b)=>a.x-b.x);
     for(let i=0;i<bowl.length;i++){
       const a=bowl[i];
       for(let j=i+1;j<bowl.length;j++){
         const b=bowl[j],x=b.x-a.x,y=b.y-a.y;
         if(x>1.35)break;
         if(x*x+y*y>=4*R*R)continue;
         const d=Math.hypot(x,y)||.001,nx=x/d,ny=y/d,delta=R-d/2;
         a.x-=nx*delta;a.y-=ny*delta;b.x+=nx*delta;b.y+=ny*delta;
         const impulse=.84*Math.min(0,(b.vx-a.vx)*nx+(b.vy-a.vy)*ny);
         a.vx+=nx*impulse;a.vy+=ny*impulse;b.vx-=nx*impulse;b.vy-=ny*impulse;
       }
     }
   }
   const opened=tick>=hz;
   for(let j=bowl.length-1;j>=0;j--){
     const b=bowl[j],r=Math.hypot(b.x,b.y);
     if(r>radius+.55){
       const scale=(radius+.55)/r;
       const out=Math.max(0,(b.x*b.vx+b.y*b.vy)/r);
       b.vx-=1.65*out*b.x/r;b.vy-=1.65*out*b.y/r;
       b.x*=scale;b.y*=scale;
     }
     if(!opened||r>throat)continue;
     if(!released)released=tick;
     b.onRoad=true;
     b.s=bowlS-b.y;b.prev=b.s;
     b.z=bowlY-atHeight(b.s,b.x);b.vz=0;
     b.u=0;b.v=0;
     sorted.push(b);bowl.splice(j,1);
   }
 }
 save();
 for(let tick=1;tick<=hz*180;tick++){
   for(const b of sorted){
     const a=way[Math.max(0,Math.floor(b.s/step))];
     for(const c of cups)if(!c.final&&b.s>=c.s&&b.s<c.s+3)b.s=c.s-.0001;
     b.prev=b.s;
     if(b.chute!==false){
       b.z+=b.vz*dt-16*dt*dt;b.vz-=32*dt;
       // Hold horizontal coordinates through the drop, then transfer to the conical surface.
       if(b.s>lip.s&&b.s<lastBowl.s){
         const u=b.s-lastBowl.mid;
         if(b.z+atHeight(b.s,b.x)<=cupHeight(lastBowl,Math.hypot(b.x,u))){
           b.cup=lastBowl;b.y=u;
           b.vx=lastBowl.dir*(8+Math.abs(b.vz)*.17);b.vy=-b.vz*.21;
           b.vz=0;b.z=0;
           events[lastBowl.i].in.push([b.id,tick*dt]);
           pools[lastBowl.i].push(b);
         }
         continue;
       }
       if(b.z<=0){b.z=0;b.vz=0;b.chute=false;b.v=9;b.u=0}
       continue;
     }
     const metric=1-a.k*b.x;
     b.v+=dt*(21*a.grade+1.65-.0064*b.v*b.v);
     if(b.s>=256&&b.s<=283){
       b.u+=dt*(28*(guide(tick*dt)-b.x)-7.2*b.u);
     }else b.u+=dt*(-a.k*b.v*b.v/metric-32*(a.b+.044*b.x)-.75*b.u);
     b.v=clamp(b.v,7,34);
     b.s+=dt*b.v/metric;b.x+=dt*b.u;b.spin+=dt*b.v/R;
     const entry=cups.find(c=>!c.final&&b.prev<c.s&&b.s>=c.s);
     if(entry){
       b.cup=entry;
       b.y=-15+(b.s-entry.s);
       b.vx=b.u*.6+entry.dir*(5+b.v*.29);b.vy=b.v*.62;
       events[entry.i].in.push([b.id,tick*dt]);
       pools[entry.i].push(b);continue;
     }
     if(fallAt(b.s)>fallAt(b.prev))b.z+=fallAt(b.s)-fallAt(b.prev);
     if(b.z>0||b.vz>0){
       b.z+=b.vz*dt-16*dt*dt;b.vz-=32*dt;
       if(b.z<=0){b.z=0;b.vz=b.vz<-4?-b.vz*.185:0}
     }
     for(const [s,x] of pads)if(b.prev<s&&b.s>=s&&Math.abs(b.x-x)<1.47){b.v+=8}
     traffic(b,tick*dt);
     if(b.z>0)continue;
     flux(b,tick*dt+fluxPhase);
     for(const p of posts){
       const ds=b.s-p.s;if(Math.abs(ds)>1.26)continue;
       const dx=b.x-postX(p,tick*dt),d=Math.hypot(dx,ds);
       if(d>=1.2||!d)continue;
       const nx=dx/d,ns=ds/d,force=Math.min(0,b.u*nx+b.v*ns)*1.32;
       b.x+=nx*(1.2-d);b.s+=ns*(1.2-d);
       b.u-=nx*force;b.v-=ns*force;
       if(b.v<5){b.u+=nx>=0?6:-6;b.v=5}
     }
   }
   for(let i=sorted.length-1;i>=0;i--)if(sorted[i].cup)sorted.splice(i,1);
   rollCups(pools,sorted,tick*dt,events);
   if(bowl.length)roll(tick);
   sorted.sort((a,b)=>a.s-b.s);
   for(let i=0;i<sorted.length;i++){
     const a=sorted[i];
     for(let j=i+1;j<sorted.length;j++){
       const b=sorted[j],ds=b.s-a.s;
       if(ds>1.25)break;
       const dx=b.x-a.x;if(Math.abs(dx)>2*R||Math.abs(b.z-a.z)>.72||a.z>0||b.z>0)continue;
       const d=Math.hypot(ds,dx);if(!d||d>=2*R)continue;
       const nx=dx/d,ns=ds/d,f=.82*Math.min(0,nx*(b.u-a.u)+ns*(b.v-a.v)),dist=R-d*.5;
       a.x-=nx*dist;b.x+=nx*dist;a.s-=ns*dist;b.s+=ns*dist;
       a.u+=nx*f;b.u-=nx*f;a.v+=ns*f;b.v-=ns*f;
     }
     split(a);
     if(Math.abs(a.x)>5.48){a.x=Math.sign(a.x)*5.48;a.u=-Math.sign(a.x)*Math.abs(a.u)*.64;a.v*=.995}
   }
   const crossed=[];
   for(let i=sorted.length-1;i>=0;i--){
     const b=sorted[i];
     if(b.s+R<finish)continue;
     const time=tick-1+(finish-R-b.prev)/(b.s-b.prev);
     crossed.push({id:b.id,time});
     sorted.splice(i,1);
   }
   // Photo finishes use sub-step crossing times. Exact ties use an independent random permutation.
   crossed.sort((a,b)=>a.time-b.time||tie[a.id]-tie[b.id]);
   order.push(...crossed);
   save();
   if(!sorted.length&&!bowl.length&&order.length===n)return {slots,frames,order,released,events,fluxPhase};
 }
 throw Error('incomplete race '+JSON.stringify([sorted.map(b=>b.s),pools.map(p=>p.length)]));
}
const V=(x,y,z)=>new T.Vector3(x,y,z);
function at(s,x=0,h=0){
 const p=road(s);
 return V(p.x+x*Math.cos(p.a),p.y+x*p.b+.022*x*x+h,p.z+x*Math.sin(p.a));
}
let arena;
function world(){
 if(arena&&!arena.web.getContext().isContextLost())return arena;
 let seed=93751;
 const rand=()=>((seed=seed*16807%2147483647)/2147483647);
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(57,1,.12,1150);
 const canvas=document.createElement('canvas');
 const web=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
 web.setClearColor(0x0c0b28);
 scene.fog=new T.FogExp2(0x251748,.0032);
 scene.add(new T.HemisphereLight(0xcceeff,0xb5aaff,2.3));
 const sun=new T.DirectionalLight(0xffe0f6,1.8);sun.position.set(-50,60,35);scene.add(sun);
 const sky=new T.Mesh(new T.SphereGeometry(840,48,28),new T.ShaderMaterial({
 side:T.BackSide,depthWrite:false,
 vertexShader:'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec3 v;void main(){
 vec3 d=normalize(v);
 float q=d.y+.17*sin(d.x*5.+d.z*2.)+.15;
 float band=exp(-abs(q)*3.);
 vec3 sky=mix(vec3(.018,.028,.089),vec3(.135,.09,.35),band);
 float wave=sin(d.x*9.+sin(d.z*17.)+q*6.);
 sky+=vec3(.26,.018,.23)*exp(-4.*abs(q+.2*wave))*smoothstep(-.65,.48,d.x);
 sky+=vec3(.002,.16,.2)*exp(-4.*abs(q-.13*wave))*(1.-smoothstep(-.8,.25,d.x));
 float stripe=sin(d.y*45.+sin(d.x*49.)+cos(d.z*24.));
 sky+=vec3(.05,.04,.11)*stripe*band*.42;
 vec3 axis=normalize(vec3(.44,.19,-1.));
 float halo=length(d-axis);
 sky+=vec3(.43,.13,.08)*exp(-6.*abs(halo-.235));
 if(halo<.235){
   float dep=sqrt(max(0.,.235*.235-halo*halo));
   float k=dot(normalize(d-axis+axis*dep),normalize(vec3(-.75,.65,.13)));
   sky=mix(vec3(.1,.06,.24),vec3(1.,.61,.39),smoothstep(-.14,.9,k));
   sky+=vec3(.15,.05,.01)*sin(78.*d.y+19.*d.x+dep*4.)*max(0.,k);
 }
 float rr=length(vec2((d.x-axis.x)*.91,(d.y-axis.y+(d.x-axis.x)*.24)*4.6));
 if(d.z<-.49&&rr>.285&&rr<.41&&(halo>=.235||d.y<axis.y))sky+=vec3(.68,.42,.34)*(.61+.22*sin(rr*347.));
 gl_FragColor=vec4(sky,1.);
 }`
 }));
 scene.add(sky);
 const night=new T.BufferGeometry(),dust=[];
 for(let i=0;i<6500;i++){
   const az=rand()*Math.PI*2,el=rand()*2-1,d=Math.sqrt(1-el*el);
   dust.push(470*d*Math.sin(az),470*el,470*d*Math.cos(az));
 }
 night.setAttribute('position',new T.Float32BufferAttribute(dust,3));
 sky.add(new T.Points(night,new T.PointsMaterial({color:0xddf5ff,size:1.36,sizeAttenuation:false,opacity:.83,transparent:true,fog:false})));
 // Batch terrain, track, and winter scenery into a single opaque mesh.
 const pos=[],colors=[],colorCache=new Map();
 function tri(a,b,c,col){
   pos.push(a.x,a.y,a.z,b.x,b.y,b.z,c.x,c.y,c.z);
   if(!colorCache.has(col))colorCache.set(col,new T.Color(col));
   const {r,g,b:blue}=colorCache.get(col);
   for(let i=0;i<3;i++)colors.push(r,g,blue);
 }
 function quad(a,b,c,d,col){tri(a,b,c,col);tri(a,c,d,col)}
 function frustum(center,r,top,height,col,n=7){
   const point=(i,y,w)=>V(center.x+Math.sin(i*2*Math.PI/n)*w,center.y+y,center.z+Math.cos(i*2*Math.PI/n)*w);
   for(let i=0;i<n;i++){
     const a=point(i,0,r),b=point(i+1,0,r),c=point(i+1,height,top),d=point(i,height,top);
     tri(a,b,c,col);if(top){tri(a,c,d,col);tri(c,d,point(0,height,0),col)}
   }
 }
 // A city of luminous pylons below the circuit.
 for(let i=0;i<800;i++){
   const x=rand()*780-345,z=rand()*770-590;
   const h=rand()*78+10,rad=rand()*7+2;
   const y=-311;
   frustum(V(x,y,z),rad,rad,h,rand()>.6?0x201a43:0x152648,4);
   frustum(V(x,y+h,z),rad,rad,.85,rand()>.5?0x68eaff:0xde68fa,4);
   frustum(V(x,y+h+1,z),rad*.82,rad*.82,rad*.8,0x342d64,4);
 }
 for(let i=0;i<420;i++){
   const x=rand()*640-290,z=rand()*660-540,y=rand()*265-125;
   if(way.some((v,j)=>j%8===0&&Math.hypot(v.x-x,v.z-z)<45))continue;
   const r=rand()*8+1;
   frustum(V(x,y,z),r,0,r*1.8,0x54479e,5);
   frustum(V(x,y,z),r,0,-r*1.1,0x3c275a,5);
   if(i%3===0)frustum(V(x,y,z),r*1.05,r*1.02,.34,0x77f9ff,5);
 }
  const strip=(s,t,x,y,h,k,c)=>{
    const delta=fallAt(t)-fallAt(s);
    quad(at(s,x,h),at(s,y,k),at(t,y,k+delta),at(t,x,h+delta),c);
 };
 const dark=0x13172d,pink=0xff2859;
 const zone=s=>s<185?0:s<407?1:s<610?2:s<821?3:s<959?4:5;
 const accents=[0x4ffbff,0xff59ad,0x92ff85,0xffab42,0xe65eff,0x6affff];
 for(let s=0;s<run-1;s++){
   if((s>=lip.s&&s<lastBowl.mid-6)||cups.some(c=>s>=c.s&&s<c.mid-5)||drops.some(d=>s>=d.s&&s<d.s+7))continue;
   const ice=accents[zone(s)],edge=0x252c53;
   for(let j=-6;j<6;j++){
     strip(s,s+1,j,j+1,0,0,Math.abs(j+.5)>4.5?0x282d52:[0x344b71,0x443067,0x244357,0x52305a,0x38285d,0x244664][zone(s)]);
   }
   for(const side of [-1,1]){
     const band=(a,b,h,k,c)=>strip(s,s+1,side*a,side*b,h,k,c);
     band(5,5.65,.04,.04,s%6<3?ice:0x192543);
     band(5.8,6,.04,.04,dark);band(6,6,.0,1.06,edge);
     band(6,6.38,1.06,1.06,ice);band(6.38,6.38,1.06,-.93,dark);
     band(6.38,6.4,.66,.86,ice);band(5.98,5.98,.7,.85,0xe0feff);
     if(s%7<3)band(4.6,4.69,.06,.06,ice);
     band(5.84,5.99,.14,.14,ice);
     if(s%8===0)band(0,4.95,.032,.032,0x55608a);
     if(s%9<4)band(1.95,2.04,.04,.04,0x7784aa);
     if(s%16===0){
       const point=at(s,side*6.19,1);
       frustum(point,.13,.13,1.6,dark);
       frustum(point.clone().add(V(0,1.45,0)),.23,.23,.46,0xffaf30);
     }
     if(s%34===0){
       const p=at(s,side*6.25,-3);
       frustum(p,.6,.3,2.3,ice);
       frustum(p,.6,0,-1.8,dark);
     }
   }
   strip(s,s+1,-6.38,6.38,-1.8,-1.8,dark);
 }
  for(const [s,x] of pads){
   strip(s-3,s+1,x-1.48,x+1.48,.12,.12,0x02799a);
   for(let j=0;j<3;j++)for(const dir of [-1,1]){
     const d=s-2.9+j*1.16;
     quad(at(d,x+dir*1.3,.226),at(d+.56,x,.155),at(d+1.07,x,.155),at(d+.51,x+dir*1.3,.226),0x5dffff);
   }
 }
 for(let j=0;j<4;j++)for(let i=-10;i<10;i++)strip(finish+j*.6,finish+(j+1)*.6,i*.6,(i+1)*.6,.055,.055,(i+j)%2?0x142045:0xffffff);
 function hoop(s,r,color){
   for(let i=0;i<32;i++){
     const p=(i,d)=>at(s+d,Math.cos(i*Math.PI/32)*r,Math.sin(i*Math.PI/32)*r*.76+.6);
     const q=i%8===0?0xffcf51:color;
     quad(p(i,-.35),p(i+1,-.35),p(i+1,.35),p(i,.35),q);
     const out=i=>at(s-.36,Math.cos(i*Math.PI/32)*(r+.45),Math.sin(i*Math.PI/32)*(r+.45)*.76+.6);
     quad(out(i),out(i+1),p(i+1,-.35),p(i,-.35),q);
   }
 }
 for(const s of [44,187,194,201,277,359,400,451,458,465,598,605,679,728,737,746,755,764,773,782,791,879,946,950,954,1020,1055,1178,1186,1194,finish])hoop(s,6.6,s===finish?0xff414b:accents[zone(s)]);
 for(const d of drops){
   const p=at(d.s-1,0),q=at(d.s+15,0),a=road(d.s).a;
   for(let k=0;k<4;k++){
     const y=p.y-(k+1)*d.h/5;
     for(let i=0;i<48;i++){
       const hoopPoint=(j,off)=>{
         const phi=2*Math.PI*j/48;
         const u=10*Math.cos(phi),v=21*Math.sin(phi);
         return V(q.x+u*Math.cos(a)+v*Math.sin(a),y+off,q.z+u*Math.sin(a)-v*Math.cos(a));
       };
       quad(hoopPoint(i,0),hoopPoint(i+1,0),hoopPoint(i+1,.31),hoopPoint(i,.31),i%6?accents[zone(d.s)]:0xffffff);
     }
   }
 }
 
 // Shallow funnels, each open to the track at its upstream lip.
 function cupPoint(c,r,phi,h=0){
   const p=cupLocal(c,r*Math.cos(phi),r*Math.sin(phi),cupHeight(c,r)+h);
   return V(p.x,p.y,p.z);
 }
 for(const c of cups){
   if(c.final)continue;
   const sections=120,cols=[[0x452344,0x301e46],[0x0d454c,0x112d46],[0x522e3e,0x3c263c]][c.i];
   function ring(from,to,h1,h2,tint,split=0,cut=false){
     for(let j=0;j<sections;j++){
       const a=j*tau/sections,b=(j+1)*tau/sections;
       if(cut&&Math.sin((a+b)/2)<-.907)continue;
       if(split&&j%split!==0)continue;
       quad(cupPoint(c,from,a,h1),cupPoint(c,to,a,h2),cupPoint(c,to,b,h2),cupPoint(c,from,b,h1),tint);
     }
   }
   for(let j=0;j<8;j++){
     const r=3.45+j*1.65;
     ring(r,r+1.65,0,0,cols[j%2]);
     ring(r,r+.043,.016,.016,c.color);
     ring(r+.06,r+1.59,.013,.013,j%2?0x475276:0x333a6c,10);
   }
   ring(16.65,16.65,0,1.17,0x232541,0,true);
   ring(16.6,17,1.17,1.17,c.color,0,true);
   ring(16.62,16.62,.4,.65,c.accent,0,true);
   ring(17,17,1.17,-.82,0x323056,0,true);
   ring(3.45,3.9,.08,.08,c.color);
   ring(3.45,3.45,.03,-.84,0x151733);
   for(let j=1;j<=4;j++)ring(3.75,3.75,-j*2,-j*2-.12,c.color);
   for(const p of c.pins){
     const q=cupLocal(c,p.x,p.u,cupHeight(c,p.r));
     frustum(V(q.x,q.y-.36,q.z),.75,.75,1.32,0x182040,14);
     frustum(V(q.x,q.y+.93,q.z),.76,.76,.17,c.color,14);
     frustum(V(q.x,q.y+1.1,q.z),.45,.45,.12,c.accent,14);
   }
 }
 for(const [s,x] of springs){
   // Launch strips with a raised lip and three alternating arrows.
   for(let j=0;j<8;j++){
     const a=s-3+j*.375,b=a+.375;
     quad(at(a,x-1.5,.12+.04*j),at(a,x+1.5,.12+.04*j),at(b,x+1.5,.16+.04*j),at(b,x-1.5,.16+.04*j),j%2?0xffce40:0x9b2948);
   }
 }
 for(let s=283;s<351;s++){
   for(const side of [-1,1]){
     const x=forkWidth(s)*side,y=forkWidth(s+1)*side;
     const top=side<0?0x3cf7ff:0xff4c94;
     quad(at(s,x,0),at(s,x,.88),at(s+1,y,.88),at(s+1,y,0),0x18213b);
     quad(at(s,0,.88),at(s,x,.88),at(s+1,y,.88),at(s+1,0,.88),0x161938);
     quad(at(s,x,.92),at(s,x*.82,.92),at(s+1,y*.82,.92),at(s+1,y,.92),top);
     strip(s,s+1,side*4.45,side*4.62,.1,.1,top);
     if(s%8===0){
       for(const d of [-1,1]){
         const u=side*3.45;
         quad(at(s,u+d*.7,.12),at(s+.5,u,.12),at(s+.91,u,.12),at(s+.41,u+d*.7,.12),top);
       }
     }
   }
 }
 for(let s=256;s<283;s++){
   for(let j=-6;j<6;j++){
     strip(s,s+1,j,j+1,.024,.024,s%2?(j<0?0x1b598a:0x893570):0x272755);
   }
 }

 // Pendulum supports, flipper markings and lane dividers are part of the static mesh.
 for(const s of pendulums){
   const base=road(s).y;
   for(const side of [-1,1]){
     const p=at(s,6.48*side);
     frustum(p,.41,.34,base+8.61-p.y,0x192840,8);
     for(let j=0;j<4;j++)frustum(V(p.x,base+4+j*.86,p.z),.41,.41,.41,j%2?0xff6a38:0xffec90,8);
   }
   for(let k=-7;k<7;k++){
     const a=at(s,k),b=at(s,k+1);
     a.y=b.y=base+8.61;
     const low=V(0,-.38,0),high=V(0,.38,0);
     quad(a.clone().add(low),a.clone().add(high),b.clone().add(high),b.clone().add(low),k%2?0xff9946:0x251e51);
   }
   for(const x of [-5,-3,-1,1,3,5])strip(s-.19,s+.19,x-.61,x+.61,.09,.09,0xffb135);
 }
 for(const [i,s] of flippers.entries()){
   const wall=i%2===0?-1:1;
   for(let j=0;j<36;j+=2){
     const point=(k,r)=>at(s+r*Math.sin(k*.054-.35),wall*(5.97-r*Math.cos(k*.054-.35)),.113);
     quad(point(j,6.35),point(j,6.55),point(j+1,6.55),point(j+1,6.35),0xffe55c);
   }
 }
 for(const s of lanes){
   for(let j=0;j<7;j++)strip(s+j,s+j+1,-.15,.15,.122,.122,0xf5eec7);
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.computeVertexNormals();
 const landscape=new T.Mesh(geo,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));
 scene.add(landscape);
 const palette=['#f54739','#23a6ff','#ffb400','#25dc85','#ff4ead','#8157fe','#09cbd4','#bf30a0','#89ff40','#fd713e'];
 const mat=new T.ShaderMaterial({
 vertexShader:`varying vec3 eye; varying vec3 norm; varying vec3 tint; varying vec3 st;
 void main(){
 vec4 p=modelViewMatrix*instanceMatrix*vec4(position,1.);
 eye=-p.xyz; norm=normalMatrix*mat3(instanceMatrix)*normal;tint=instanceColor;st=normal;
 gl_Position=projectionMatrix*p;
 }`,
 fragmentShader:`varying vec3 eye; varying vec3 norm; varying vec3 tint; varying vec3 st;
 void main(){
 vec3 n=normalize(norm),v=normalize(eye),r=reflect(-v,n);
 float fres=pow(1.-max(dot(v,n),0.),2.);
 float line=abs(st.z+.32*sin(4.*st.y));
 vec3 pigment=mix(tint,vec3(1.),.88*(1.-smoothstep(.065,.095,line))+.48*(1.-smoothstep(.012,.03,abs(line-.16))));
 vec3 col=pigment*(.19+.77*max(0.,dot(n,normalize(vec3(-.3,.73,.65)))))+.17*vec3(.3,.32,.48)*max(-r.y,0.);
 col+=.4*fres*vec3(.5,.83,1.)+.24*smoothstep(.1,.5,r.y);
 col+=.68*smoothstep(.965,.993,dot(r,normalize(vec3(-.46,.55,.7))))+.3*smoothstep(.96,.995,dot(r,normalize(vec3(.8,.35,.5))));
 gl_FragColor=vec4(col,1.);
 #include <colorspace_fragment>
 }`});
 const marbles=new T.InstancedMesh(new T.SphereGeometry(R,22,16),mat,500);
 const shadow=new T.InstancedMesh(new T.CircleGeometry(.53,16),new T.MeshBasicMaterial({color:0x060b27,transparent:true,opacity:.61,depthWrite:false}),500);
 for(let i=0;i<500;i++)marbles.setColorAt(i,new T.Color(palette[i%10]));
 const tmp=new T.Object3D(),bumpers=[];
 for(const p of posts){
   const group=new T.Group();
   for(const [r,y,h,c] of [[.73,.49,.99,pink],[.78,1,.19,dark],[.6,1.15,.15,0xffb022],[.36,1.26,.12,0xfff7db]]){
     const m=new T.Mesh(new T.CylinderGeometry(r,r,h,16),new T.MeshPhongMaterial({color:c}));
     m.position.y=y;group.add(m);
   }
   scene.add(group);bumpers.push(group);
 }
 for(const mesh of [marbles,shadow]){mesh.frustumCulled=false;scene.add(mesh)}
 // Render each bar between the same endpoints used by the collision solver.
 const barMeshes=[];
 function cylinder(r,h,col){
   const mesh=new T.Mesh(new T.CylinderGeometry(r,r,h,12),new T.MeshPhongMaterial({color:col}));
   scene.add(mesh);return mesh;
 }
 const upright=V(0,1,0);
 function bar(col,accent,sample){
   const tube=cylinder(.335,1,col),ends=[cylinder(.39,.92,accent),cylinder(.39,.92,accent)];
   barMeshes.push(t=>{
     const [a,b]=sample(t);
     tube.position.copy(a).lerp(b,.5);
     const delta=b.clone().sub(a);
     tube.scale.y=delta.length();
     tube.quaternion.setFromUnitVectors(upright,delta.normalize());
     ends[0].position.copy(a);ends[1].position.copy(b);
   });
 }
 for(const r of rotors){
   cylinder(.5,1.12,0xffbd20).position.copy(at(r.s,0,.55));
   bar(0xff3262,0xffdc59,t=>[-3.48,3.48].map(q=>at(r.s+q*Math.sin(t*r.w),q*Math.cos(t*r.w),.51)));
 }
 const rotorCup=cups[1];
 for(let j=0;j<3;j++)bar(0xfd4675,rotorCup.accent,t=>[5.6,10.1].map(r=>cupPoint(rotorCup,r,armAngle(t,j),.5)));
 const hatch=cylinder(3.5,.28,0xff4766);
 hatch.position.set(cups[2].x,cups[2].y-.1,cups[2].z);
 const advance=t=>{
   for(const act of barMeshes)act(t);
   const w=1-iris(t);hatch.visible=w>0;hatch.scale.set(w,1,w);
 };
 const belt=[];
 for(let k=257;k<283;k+=2){
   const marker=cylinder(.45,.065,0xffdd30);
   belt.push([k,marker]);
 }
 const fluxUpdates=[];
 for(const s of pendulums){
   const pivot=at(s,0,8.61);
   const cable=cylinder(.105,7.35,0xffb656);
   const head=new T.Mesh(new T.SphereGeometry(1.19,28,18),new T.MeshPhongMaterial({color:0xff443d,emissive:0x4b0612,shininess:80}));
   scene.add(head);
   for(const tilt of [0,Math.PI/2]){
     const rim=new T.Mesh(new T.CylinderGeometry(1.218,1.218,.14,36,1,true),new T.MeshBasicMaterial({color:0xffdf62}));
     rim.rotation.x=tilt;head.add(rim);
   }
   cylinder(.64,1.04,0xffb656).position.copy(pivot);
   fluxUpdates.push(t=>{
     const p=pendulum(s,t);
     const tip=at(s,p.x);tip.y=road(s).y+p.h;
     head.position.copy(tip);
     cable.position.copy(tip).lerp(pivot,.5);
     cable.quaternion.setFromUnitVectors(upright,pivot.clone().sub(tip).normalize());
     head.quaternion.copy(cable.quaternion);
   });
 }
 for(const [i,s] of flippers.entries()){
   const pivot=at(s,flipper(i,0).x,.48);
   cylinder(.55,1.35,0xffc93c).position.copy(pivot);
   const tube=cylinder(.34,1,0x22ffe1),end=cylinder(.34,.93,0xff4173);
   fluxUpdates.push(t=>{
     const a=flipper(i,t);
     const tip=at(s+a.ds*a.length,a.x+a.dx*a.length,.48);
     const delta=tip.clone().sub(pivot);
     tube.position.copy(tip).lerp(pivot,.5);tube.scale.y=delta.length();
     tube.quaternion.setFromUnitVectors(upright,delta.normalize());
     end.position.copy(tip);
   });
 }
 // Two surfaces per lane. Both are sampled from the banked road, including the arrows.
 for(const [i,s] of lanes.entries())for(const side of [-1,1]){
   for(const fast of [true,false]){
     const vertices=[],shades=[];
     function panel(a,b,c,d,col){
       const color=new T.Color(col);
       for(const v of [a,b,c,a,c,d]){vertices.push(v.x,v.y,v.z);shades.push(color.r,color.g,color.b)}
     }
     const pt=(d,x,h=.13)=>at(s+d,x*side,h);
     for(let j=0;j<7;j++)for(let k=0;k<6;k++){
       const x=Math.max(.15,k),y=Math.min(5.88,k+1);
       panel(pt(j,x),pt(j,y),pt(j+1,y),pt(j+1,x),fast?0x007467:0x8d2049);
     }
     for(let j=0;j<3;j++){
       const d=j*2.1+.52;
       for(const sign of [-1,1]){
         const v=3+sign*2.27,h=fast?1:0;
         panel(pt(d,v,.19),pt(d+h,3,.19),pt(d+h+.61,3,.19),pt(d+.61,v,.19),fast?0x68ffb3:0xff9277);
       }
     }
     const surface=new T.BufferGeometry();
     surface.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
     surface.setAttribute('color',new T.Float32BufferAttribute(shades,3));
     const mesh=new T.Mesh(surface,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}));
     scene.add(mesh);fluxUpdates.push(t=>mesh.visible=(fastSide(i,t)===side)===fast);
   }
 }
 const beltUpdate=(t,phase)=>{
   for(const update of fluxUpdates)update(t+phase);
   advance(t);
   for(const [k,marker] of belt)marker.position.copy(at(k,guide(t),.099));
 };

 const banner=document.createElement('canvas');banner.width=768;banner.height=128;
 const bctx=banner.getContext('2d');bctx.fillStyle='#132346';bctx.fillRect(0,0,768,128);
 bctx.fillStyle='#ffcd40';bctx.font='italic 900 90px Arial';bctx.textAlign='center';bctx.fillText('FINISH',384,98);
 for(let j=0;j<4;j++)for(let i=0;i<24;i++)if((j+i)%2===0&&(i<5||i>=19))bctx.fillRect(i*32,j*32,32,32);
 const tex=new T.CanvasTexture(banner);tex.colorSpace=T.SRGBColorSpace;
 const flag=new T.Mesh(new T.PlaneGeometry(10,1.68),new T.MeshBasicMaterial({map:tex,side:T.FrontSide}));
 flag.position.copy(at(finish,0,6.05));flag.rotation.y=-road(finish).a;scene.add(flag);const backFlag=flag.clone();backFlag.rotation.y+=Math.PI;scene.add(backFlag);
 const snowGeo=new T.BufferGeometry(),flakes=[];
 for(let i=0;i<960;i++)flakes.push(rand()*90-45,rand()*45-20,rand()*90-45);
 snowGeo.setAttribute('position',new T.Float32BufferAttribute(flakes,3));
 const snow=new T.Points(snowGeo,new T.PointsMaterial({color:0xfff0da,transparent:true,opacity:.55,size:.041}));scene.add(snow);
 return arena={advance:beltUpdate,scene,cam,web,canvas,sky,snow,marbles,shadow,bumpers,tmp,palette};
}
function ensureBowl(n){
 const w=world();
 if(!w.lastBowl){
   const end=buildBowl(lastShape),g=end.group;
   end.gate.visible=false;
   // Align local -Z with the exit straight. The origin of the start bowl is (0,bowlY,-bowlS).
   g.rotation.y=-road(lastBowl.mid).a;
   g.position.set(lastBowl.x,lastBowl.y-bowlY,lastBowl.z)
     .sub(V(0,0,-bowlS).applyQuaternion(g.quaternion));
   w.scene.add(g);w.lastBowl=end;
 }
 if(w.bowl?.n===n)return w.bowl;
 if(w.bowl){
   w.scene.remove(w.bowl.group);
   w.bowl.group.traverse(obj=>{obj.geometry?.dispose();obj.material?.dispose()});
 }
 const start=buildBowl(funnel(n));
 w.scene.add(start.group);
 return w.bowl={n,...start};
}
function buildBowl({radius,pins}){
 const group=new T.Group();
 const edge=radius+1,pos=[],colors=[];
 function vertex(pt,c){pos.push(...pt);colors.push(c.r,c.g,c.b)}
 const panel=(a,b,c,d,tint)=>{
   const color=new T.Color(tint);
   for(const v of [a,b,c,a,c,d])vertex(v,color);
 };
 function ring(r1,h1,r2,h2,col,alt,skip=0){
   const seg=160;
   const pt=(r,h,i)=>[r*Math.cos(i*tau/seg),floorY(r)+h,r*Math.sin(i*tau/seg)-bowlS];
   for(let i=0;i<seg;i++){
     if(skip&&i%skip!==0)continue;
     panel(pt(r1,h1,i),pt(r1,h1,i+1),pt(r2,h2,i+1),pt(r2,h2,i),alt&&i%4<2?alt:col);
   }
 }
 const cyan=0x59faff,violet=0x8b5fff,night=0x181c45,gold=0xffc640;
 for(let j=0;j<8;j++){
   const r=throat+(edge-throat)*j/8,t=throat+(edge-throat)*(j+1)/8;
   ring(r,0,t,0,j%2?0x28335e:0x222951);
   ring(r,.017,r+.055,.017,j%2?0x42569a:0x483c86);
   ring(r,.025,t,.025,0x324377,null,10);
 }
 ring(edge,0,edge,1.42,night);ring(edge,1.42,edge+.4,1.42,cyan,violet);
 ring(edge+.4,1.42,edge+.4,-1.5,night);ring(edge+.42,.6,edge+.42,.82,cyan);
 ring(radius-.37,.04,radius+.37,.04,0x814dbe);
 ring(throat,.05,throat+.36,.05,gold,0xff714f);
 ring(throat,0,throat,-1.4,night);
 for(let i=1;i<=4;i++)ring(throat+.35,-i*3,throat+.35,-i*3+.12,cyan);
 for(const [idx,p] of pins.entries()){
   const bottom=floorY(p.r)-.36;
   for(const [size,height,tint] of [[.75,1.13,night],[.77,1.19,idx<11?cyan:gold],[.53,1.27,0xdfffff]]){
     const peg=new T.Mesh(new T.CylinderGeometry(size,size,height,18),new T.MeshPhongMaterial({color:tint}));
     peg.position.set(p.x,bottom+height/2,p.y-bowlS);
     group.add(peg);
   }
 }
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));geometry.computeVertexNormals();
 group.add(new T.Mesh(geometry,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})));
 const gate=new T.Mesh(new T.CylinderGeometry(throat,throat,.26,80),new T.MeshPhongMaterial({color:0xeb466c}));
 gate.position.set(0,bowlY-.1,-bowlS);
 group.add(gate);
 return {radius,group,gate};
}
function renderFrame(race,f,ctl,stage){
 const {scene,cam,web,canvas,sky,snow,marbles,shadow,bumpers,tmp,palette}=world();
 const {frames,slots,order}=race,view=ctl.view;
 const width=stage.clientWidth,height=stage.clientHeight;
 if(web.domElement.parentNode!==stage)stage.prepend(canvas);
 const res=Math.min(devicePixelRatio,1920/width,1250/height);
 if(canvas.width!==Math.floor(width*res)||canvas.height!==Math.floor(height*res)){
   web.setSize(width*res,height*res,false);
   cam.aspect=width/height;cam.updateProjectionMatrix();
 }
 const raw=clamp(f,0,1)*(frames.length-1),i=Math.floor(raw),alpha=raw-i;
 const a=frames[i],b=frames[Math.min(i+1,frames.length-1)];
 const val=j=>mix(a[j],b[j],alpha);
 const n=slots.length;
 world().advance(raw/hz,race.fluxPhase);
 function decode(frame,j){
   const s=frame[j],x=frame[j+1],v=frame[j+3];
   if(v>900){
     const i=Math.round(v/1000)-1,c=cups[i],u=v-(i+1)*1000;
     const p=cupLocal(c,x,u,cupHeight(c,Math.hypot(x,u))+R);
     return V(p.x,p.y,p.z);
   }
   return at(s,x,R+v+fallAt(s));
 }
 const bowl=ensureBowl(n);
 const gateScale=clamp((hz-raw)/10,0,1);
 bowl.gate.scale.set(gateScale,1,gateScale);
 const cars=Array.from({length:n},(_,id)=>({id,s:val(id*4),x:val(id*4+1),spin:val(id*4+2),hot:val(id*4+3)})).sort((a,b)=>b.s-a.s);
 const ended=order.filter(r=>r.time<=raw);
 const finished=new Map(ended.map((r,i)=>[r.id,{...r,place:i+1}]));
 const active=cars.filter(c=>!finished.has(c.id));
 const leader=active[0]||cars.find(c=>c.id===order[n-1].id);
 const live=ended.concat(active);
 const focus=cars.find(c=>c.id===ctl.follow) || leader;
 // After crossing, each participant rolls to a numbered place beyond the line.
 for(const car of cars){
   const d=finished.get(car.id);
   if(d){
     const seconds=Math.max(0,(raw-d.time)/hz);
     const dest=8+1.1*Math.floor((d.place-1)/10);
     const u=clamp(seconds*15/(dest*1.5),0,1);
     const v=u*(1.5-.5*u*u);
     car.s=finish-R+dest*v;car.x=mix(car.x,((d.place-1)%10-4.5)*1.12,v);
     car.spin+=dest*v/R;
   }
   const j=car.id*4;
   if(a[j+3]>900||b[j+3]>900){
     car.pos=decode(a,j).lerp(decode(b,j),alpha);
     car.height=100;
     car.cup=cups[Math.round(Math.max(a[j+3],b[j+3])/1000)-1];
     continue;
   }
   if(a[j]<0){
     const before=V(a[j+1],floorY(-a[j])+R,a[j+3]-bowlS);
     const after=b[j]<0?V(b[j+1],floorY(-b[j])+R,b[j+3]-bowlS):at(b[j],b[j+1],R+b[j+3]);
     car.pos=before.lerp(after,alpha);
     car.height=100;
     continue;
   }
   car.height=Math.max(0,car.hot+fallAt(car.s));
   car.pos=at(car.s,car.x,R+car.height);
 }
 const following=ctl.follow!=null;
 const s=following?focus.s:ended.length?finish:leader.s;
 const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
 const opening=1-smooth((f+.035)/.15),end=smooth((s-finish+49)/43);
 const p=road(s);
 let center=0,weight=0;
 for(const car of cars){
   const w=Math.exp(clamp((car.s-s)/5,-80,80));
   center+=car.x*w;weight+=w;
 }
 center=following?focus.x:ended.length?0:center/weight;
 const bendCam=view===0?smooth((s-122)/26)*(1-smooth((s-180)/23))+smooth((s-426)/18)*(1-smooth((s-474)/22)):0;
 let h=4.8+opening*10+6*bendCam;
 let back=11.1+13*opening;
 let side=center*.55+Math.sin(s*.024)*1.4+3.1*bendCam;
 if(view===2){h=16;back=8;side=0}
 if(view===1){h=4.15;back=8;side=center*.65}
 if(cam.aspect<1.25){h+=3.5;back+=4}
 const fp=at(s-back,side,h);
 const target=at(s+2.55,center*.68,.87);
 const finishCam=at(finish+2,12,6.3);
 if(view===0&&((s>122&&s<175)||(s>424&&s<477))||view===3){
   fp.copy(at(s+10,center*.74,5.9));target.copy(at(s-3,center*.55,.9));
 }else if(view===0){
   fp.lerp(finishCam,end);
   target.lerp(at(s,center*.48,.55),end);
 }
 const point=focus.pos;
 if(following){
    fp.copy(at(s-7.6,focus.x*.65,4.45));
    target.copy(point);target.y+=.33;
 }
 const bowlTime=following?1-smooth((s-11)/24):1-smooth((raw-race.released-22)/88);
 if(bowlTime>0&&view!==4){
   const radius=bowl.radius;
   const spin=.16+raw*.0022;
   const distance=(radius+4)*Math.max(2.23,2.48/cam.aspect);
   const zoom=smooth((raw-race.released*.52)/(race.released*.68));
   const center=V(0,floorY(radius)*.68+bowlY*.32-6*zoom,-bowlS);
   const high=V(Math.sin(spin)*distance*.52,center.y+distance*(.94-.29*zoom),center.z+Math.cos(spin)*distance*(.52-.07*zoom));
   if(view===2)high.set(0,center.y+distance,center.z+.1);
   if(following){
     center.copy(point);
     const az=Math.atan2(point.x,point.z+bowlS);
     if(s<0)high.copy(point).add(V(Math.sin(az)*5,8,Math.cos(az)*5));
     else high.copy(point).add(V(0,7,3));
   }
   fp.lerp(high,bowlTime);target.lerp(center,bowlTime);
 }
  for(const d of drops){
   const offset=s-d.s;
   if(offset<-35||offset>84)continue;
   const factor=smooth((offset+35)/31)*(1-smooth((offset-51)/33));
   const a=road(s).a,side=d.s===610?1:-1;
   const air=at(s,0,.6);
   air.y=following?point.y:road(d.s-1).y-d.h*(.2+.63*smooth((offset-2)/38));
   const angleOffset=following?12:25;
   const lift=following?5:10;
   const newEye=V(air.x+side*Math.cos(a)*angleOffset-Math.sin(a)*5,air.y+lift,air.z+side*Math.sin(a)*angleOffset+Math.cos(a)*5);
   fp.lerp(newEye,factor);
   target.lerp(following?point:air.clone().lerp(point,.45),factor);
 }
 ctl.anchor=following?point.clone():at(s,center*.6,.6+(!ended.length?focus.height:0));
 
 if(!following&&raw<race.released+10)ctl.anchor=V(0,bowlY+3,-bowlS);
 if(view===0&&s>239&&s<379){
   const w=smooth((s-239)/32)*(1-smooth((s-339)/40));
   fp.lerp(at(s-10,-1,15),w);target.lerp(at(s+4,0,0),w);
 }
 if(view===0){
   const swing=smooth((s-523)/12)*(1-smooth((s-568)/13))+smooth((s-944)/15)*(1-smooth((s-992)/17));
   const arcade=smooth((s-655)/22)*(1-smooth((s-723)/18))+smooth((s-796)/17)*(1-smooth((s-861)/20));
   fp.lerp(at(s-12,3,6.7),swing);
   fp.lerp(at(s-8,1,15),arcade);
   target.lerp(at(s+5,0,.2),arcade);
 }
 let sector;
 for(const c of cups){
   if(c.final)continue;
   const delta=s-c.s;
   if(delta < -33||delta>53)continue;
   const high=following?focus.cup===c:race.events[c.i].out[0][1]*hz>=raw;
   const side=c.dir;
   const watch=V(c.x,c.y+2,c.z);
   if(high&&view!==4){
     const blend=smooth((delta+32)/28);
     const distance=41*Math.max(1,1.15/cam.aspect),az=raw*.003*side;
     const eye=V(c.x+distance*.43*Math.cos(az),c.y+distance,c.z+distance*.43*Math.sin(az));
     if(following){eye.copy(point).add(V(5,10,4));watch.copy(point)}
     fp.lerp(eye,blend);target.lerp(watch,blend);
     if(blend>.75)sector=c;
   }else if(!high&&view!==4){
     const passed=following?focus.s>c.s+10:raw>=race.events[c.i].out[0][1]*hz;
     if(passed&&delta<42){
       const viewWeight=1-smooth((delta-23)/19);
       const p=cupLocal(c,side*17,-7,c.y-4);
       fp.lerp(V(p.x,p.y,p.z),viewWeight);
       const aim=following?point:V(c.x,c.y-8,c.z);
       target.lerp(aim,viewWeight);
       if(delta<22)sector=c;
     }
   }
   if(focus.cup===c||delta>=0&&delta<13)ctl.anchor=following?point.clone():watch;
 }
 // Film the upper gate, landing, inward spiral and exit as three separate shots.
 if(s>=lip.mid-3.48&&s<lastBowl.mid+29){
   const c=lastBowl;
   const local=(x,u,h)=>{
     const p=cupLocal(c,x,u,c.y+h);return V(p.x,p.y,p.z);
   };
   const falling=s<c.s,inside=s<c.mid-throat;
   const offset=s-c.mid;
   const entryTime=race.events[c.i].in[0][1]*hz;
   const center=local(0,0,5);
   let eye,aim;
   if(falling){
     eye=local(-21,-24,24);
     aim=following?point:local(0,-32,21);
   }else if(inside){
     if(following){
       eye=point.clone().add(local(-6,7,15).sub(local(0,0,0)));
       aim=point;
     }else{
       const blend=smooth((raw-entryTime)/65);
       const distance=72*Math.max(1,1.12/cam.aspect);
       const az=.46*Math.sin((raw-entryTime)*.005);
       eye=local((-34+az*25)*distance/72,34*distance/72,distance+5);
       aim=center.clone().lerp(point,.14);
       // Keep the lip in view as the camera pulls up from the first impact.
       eye.lerp(local(-49,12,42),1-blend);
       aim.lerp(local(0,-14,7),1-blend);
     }
   }else{
     eye=local(-23,5,-9);
     aim=following?point:local(0,2,-12).lerp(point,.44);
   }
   const blend=inside?1:1-smooth((offset-12)/17);
   if(view!==4){fp.lerp(eye,blend);target.lerp(aim,blend)}
   ctl.anchor=following?point.clone():aim.clone();
   if(blend>.5)sector=c;
 }
 if(view===4){
   const o=ctl.orbit;
   const focus=o.lock?point:o.focus;
   target.copy(focus);
   const radius=o.dist*Math.cos(o.pitch);
   fp.copy(target).add(V(radius*Math.sin(o.yaw),o.dist*Math.sin(o.pitch),radius*Math.cos(o.yaw)));
 }
 if(view!==4&&ctl.autoZoom!==1)fp.sub(target).multiplyScalar(ctl.autoZoom).add(target);
 scene.fog.density=view===4?Math.min(.0031,.41/ctl.orbit.dist):.0031;
 ctl.aim=target.clone();
 cam.position.copy(fp);cam.lookAt(target);cam.updateMatrixWorld();
 ctl.navStatus?.(cars,leader,target);
 sky.position.copy(fp);snow.position.copy(fp);snow.rotation.y=raw*.0009;
 for(let i=0;i<posts.length;i++){
   const p=posts[i];bumpers[i].position.copy(at(p.s,postX(p,raw/hz),0));
 }
 let count=0;
 for(const car of cars){
   const {s,x,id,spin}=car,m=road(s),tilt=Math.atan(m.b+.044*x);
   tmp.scale.setScalar(1);
   marbles.setColorAt(count,new T.Color(palette[id%10]));
    tmp.position.copy(car.pos);
   tmp.rotation.set(-spin,-m.a,-tilt,'YXZ');tmp.updateMatrix();marbles.setMatrixAt(count,tmp.matrix);
   tmp.scale.setScalar(car.height>.3?0:1);tmp.position.copy(at(s,x,.062));tmp.rotation.set(-Math.PI/2-Math.atan(m.grade),-m.a,tilt,'YZX');tmp.updateMatrix();
   shadow.setMatrixAt(count++,tmp.matrix);
 }
 marbles.count=shadow.count=count;marbles.instanceColor.needsUpdate=true;
 marbles.instanceMatrix.needsUpdate=shadow.instanceMatrix.needsUpdate=true;
 web.render(scene,cam);
 if(!stage.querySelector('.names3'))return;
 const current=stage.querySelector('.sector3');
 current.textContent=sector?t(...sector.title):(s>=529&&s<574||s>=957&&s<996)?t('Pendulums','Sarkaçlar'):s>=676&&s<731?t('Flippers','Vurucu kollar'):s>=807&&s<869?t('Switch lanes','Hız şeritleri'):s>=256&&s<=283?t('Shuttle belt','Yön bandı'):s>283&&s<351?t('Twin lanes','Çift yol'):s<0?t('Vortex','Girdap'):s<103?t('Launch','Kalkış'):s<241?t('Slalom','Slalom'):s<403?t('Helix','Sarmal'):s<585?t('Comet','Kuyruklu yıldız'):s<666?t('Free fall','Serbest düşüş'):s<860?t('Neon rings','Neon halkalar'):s<948?t('Second drop','İkinci düşüş'):s<1110?t('Switchback','Ters viraj'):t('Finish','Finiş');
  stage.querySelector('.bar3').style.width=(100*f)+'%';
 const awarded=Math.min(ended.length,state.items.length);
 stage.querySelector('.finishTotal').textContent=t('Prizes ','Ödüller ')+awarded+' / '+state.items.length;
 stage.querySelector('.elapsed').textContent=timeText(raw/hz);
 if(awarded){
   stage.querySelector('.recent').hidden=false;
   stage.querySelector('.recent').textContent=awarded+'. '+state.names[slots[ended[awarded-1].id]];
 }
 const places=new Map(live.map((c,i)=>[c.id,i+1]));
 ctl.list.update(live,finished,places,raw);
 ctl.tags.update({active,focus,following,finished,places,cam,width,height,view,now:performance.now()});
}
function createList(dlg,race,ctl){
 const q=sel=>dlg.querySelector(sel);
 const panel=q('.roster'),box=q('.listScroll'),search=q('.findName'),watching=q('.watching');
 const colors=world().palette;
 const rows=race.slots.map((person,id)=>{
   const el=document.createElement('button');
   el.type='button';el.className='driver';el.dataset.id=id;
   const name=state.names[person];
   el.innerHTML='<strong></strong><span></span><small></small>';
   el.children[1].textContent=name;el.title=name;
   el.style.setProperty('--dot',colors[id%10]);
   el.onclick=e=>{
     if(e.detail)el.blur();
     ctl.track(id);
     if(dlg.clientWidth<720)panel.classList.add('closed');
   };
   box.append(el);
   return el;
 });
 let lastUpdate=-Infinity,hold=false;
 const tidy=v=>v.toLocaleLowerCase('tr').replaceAll('ı','i').normalize('NFD').replace(/[\u0300-\u036f]/g,'');
 search.oninput=()=>{
   const key=tidy(search.value.trim());
   rows.forEach(el=>el.hidden=!tidy(el.title).includes(key));
   box.scrollTop=0;
 };
 ctl.track=id=>{ctl.cancelNav();ctl.autoZoom=1;ctl.follow=id;ctl.view=1;q('.view3').value=1};
 const reset=()=>ctl.resetCamera();
 q('.unfollow').onclick=watching.onclick=reset;
 q('.fold').onclick=()=>panel.classList.toggle('closed');
 if(dlg.clientWidth<720)panel.classList.add('closed');
 panel.onpointerenter=()=>hold=true;
 panel.onpointerleave=()=>hold=false;
 // Reuse an element per participant. Keep the order fixed while browsing the roster.
 function update(live,finished,places,raw){
   const v=ctl.follow,ready=raw>=race.released;
   watching.hidden=v==null;
   if(v!=null)watching.textContent=(finished.has(v)?'✓ ':'◉ ')+rows[v].title+'　×';
   const stamp=performance.now();
   if(stamp-lastUpdate<195&&finished.size!==live.length&&v===ctl.shown)return;
   lastUpdate=stamp;ctl.shown=v;
   const frozen=hold||search.value||box.contains(document.activeElement);
   live.forEach(({id},i)=>{
     const row=rows[id],finish=finished.get(id);
     if(!frozen||!row.style.order)row.style.order=i+1;
     row.classList.toggle('selected',id===v);
     row.classList.toggle('crossed',!!finish);
     const status=row.lastChild;
     const statusText=!ready?'':finish?'✓':i===0?'◆':'';
     if(status.textContent!==statusText)status.textContent=statusText;
   });
 }
 return {update};
}
function createLabels(dlg,race,ctl){
 const root=dlg.querySelector('.names3'),option=dlg.querySelector('.tagsMode');
 const tags=new Map(),colors=world().palette;
 let next=0,lastMode='',lastFollow=null;
 const make=id=>{
   const el=document.createElement('span');
   el.textContent=state.names[race.slots[id]];
   el.dataset.id=id;el.style.setProperty('--mark',colors[id%10]);
   root.append(el);
   const entry={el,id,w:Math.min(185,el.offsetWidth+9),cool:0,on:false};
   tags.set(id,entry);return entry;
 };
 function update({active,focus,following,finished,places,cam,width,height,view,now}){
   const mode=option.value,far=view===4&&ctl.orbit.dist>114;
   const capacity=mode==='off'?0:mode==='focus'||far?1:mode==='more'?17:5;
   const pins=[],visible=new Set(),blocked=[];
   const left=dlg.querySelector('.roster');
   const safe=left.getBoundingClientRect();
   const important=following?focus:null;
   const front=active[0];
   if(!following&&front&&ctl.front!==front.id&&now>(ctl.keepFront||0)){
     ctl.front=front.id;ctl.keepFront=now+660;
   }
   const changed=mode!==lastMode||lastFollow!==ctl.follow;
   const renew=changed||now>=next;
   if(renew){next=now+275;lastMode=mode;lastFollow=ctl.follow}
   if(changed)for(const tag of tags.values())tag.cool=0;
   function project(car){
     if(car.cup===lastBowl&&cam.position.y<lastBowl.y)return;
     const ndc=car.pos.clone().project(cam);
     if(ndc.z>=1||ndc.z<=0||Math.abs(ndc.x)>1||Math.abs(ndc.y)>1)return;
     const x=(ndc.x+1)*width*.5,y=(1-ndc.y)*height*.5;
     const dist=car.pos.distanceTo(cam.position);
     const offset=clamp(height*.51/dist,5,62);
     const bottom=y-offset-6;
     return {car,id:car.id,x,y:bottom,dist};
   }
   if(capacity&&(mode!=='focus'||following)){
     if(important){const pin=project(important);if(pin)pins.push(pin)}
     if(!far&&mode!=='focus'){
       for(const car of active){
         if(car===important)continue;
         const entry=tags.get(car.id);
         if(!renew&&!entry?.on)continue;
         if(!changed&&entry?.cool>now)continue;
         const pin=project(car);
         if(pin&&pin.dist<(mode==='more'?105:car.cup===lastBowl?107:60))pins.push(pin);
       }
     }
   }
   const score=p=>p.car===important?-10000:p.id===ctl.front?-5000:(tags.get(p.id)?.on?-1000:0)+p.dist+Math.abs(p.x-width*.55)/100;
   pins.sort((a,b)=>score(a)-score(b));
   for(const p of pins){
     if(visible.size>=capacity)break;
     const entry=tags.get(p.id)||make(p.id);
     const isTarget=p.car===important;
     const w=entry.w+(isTarget?28:0);
     const x=clamp(p.x,w/2+5,width-w/2-5),y=p.y;
     if(!isTarget&&(y<90||y>height-103||x-w/2<safe.right+6&&y>safe.top&&y<safe.bottom+28))continue;
     if(!isTarget&&blocked.some(b=>Math.abs(b.x-x)<(b.w+w)*.5+(entry.on?1:12)&&Math.abs(b.y-y)<(entry.on?20:33)))continue;
     entry.el.classList.toggle('chosen',isTarget);entry.el.classList.toggle('outfront',!following&&p.id===ctl.front);
     entry.el.style.transform='translate3d('+Math.round(x)+'px,'+Math.round(y)+'px,0) translate(-50%,-100%)';
     entry.el.style.opacity='1';entry.on=true;
     visible.add(p.id);blocked.push({x,y,w});
   }
   for(const entry of tags.values())if(entry.on&&!visible.has(entry.id)){
     entry.on=false;entry.el.style.opacity='0';entry.cool=now+780;
   }
 }
 return {update};
}
// The map and the picker share the same track samples. Positive map X is world -Z.
function pilotNav(ctl,dlg,race){
 const q=s=>dlg.querySelector(s),cam=world().cam;
 const opts=new AbortController(),signal=opts.signal;
 const listen=(obj,name,fn,extra={})=>obj.addEventListener(name,fn,{signal,...extra});
 const prefs=key+'-mouse3';
 let pref={edge:true,rate:55,map:true};
 try{Object.assign(pref,JSON.parse(localStorage.getItem(prefs)))}catch{}
 const save=()=>{try{localStorage.setItem(prefs,JSON.stringify(pref))}catch{}};
 const map=q('.pilotMap'),toggle=q('.edgeToggle'),panel=q('.pilotOptions');
 const rate=q('.pilotRate'),help=q('.pilotHelp'),fold=q('.mapFold');
 let drag=null,edge=null,zoom=null,mapDrag=null;
 const over=e=>e.target.closest('button,input,select,.roster,.pilotOptions,.pilotBox,.pilotMap,label');
 const cancelEdge=()=>{edge=null;dlg.removeAttribute('data-edge');dlg.style.cursor=''};
 const cancel=()=>{cancelEdge();drag=null;mapDrag=null;zoom=null;dlg.classList.remove('panning')};
 const update=()=>{
   toggle.textContent=t('Edge pan','Kenar')+(pref.edge?t(' · On',' · Açık'):t(' · Off',' · Kapalı'));
   toggle.setAttribute('aria-pressed',String(pref.edge));
   q('.tip3').textContent=t('Move to an edge to pan · Hold left to orbit','Kenarda gez · Sol tuşa basılı tutarak döndür');
   rate.value=pref.rate;
   q('.pilotVal').textContent=pref.rate+'%';
   map.toggleAttribute('hidden',!pref.map);fold.setAttribute('aria-expanded',String(pref.map));
   fold.textContent=t('Track map','Pist haritası')+(pref.map?'  ▴':'  ▾');
 };
 toggle.onclick=()=>{cancelEdge();pref.edge=!pref.edge;update();save()};
 rate.oninput=()=>{pref.rate=+rate.value;update();save()};
 fold.onclick=()=>{pref.map=!pref.map;update();save()};
 function options(open){panel.hidden=!open;help.setAttribute('aria-expanded',String(open))}
 help.onclick=()=>options(panel.hidden);
 update();
 const stops=[];
 let path='',stepPath=false;
 for(let s=0;s<=finish;s++){
   const gap=(s>=lip.s&&s<lastBowl.mid-6)||cups.some(c=>s>=c.s&&s<c.mid-5)||drops.some(d=>s>=d.s&&s<d.s+7);
   if(gap){stepPath=false;continue}
   const p=at(s,0,.35),r=road(s);
   stops.push({p,r,s});
   path+=(stepPath?'L':'M')+(-p.z).toFixed(1)+' '+p.x.toFixed(1)+' ';stepPath=true;
 }
 const bowls=[{p:V(0,bowlY,-bowlS),rad:startRadius(race.slots.length)+1,hole:throat,s:0},
   ...cups.map(c=>({p:V(c.x,c.y,c.z),rad:c.final?lastShape.radius+1:16.65,hole:c.hole||3.45,s:c.mid}))];
 const mapRadius=r=>Math.min(23,r*.73);
 const coord=p=>(-p.z)+' '+p.x;
 const end=at(finish);
 const mapLeft=Math.min(-44,bowlS-bowls[0].rad-6),mapWidth=425-mapLeft;
 map.setAttribute('viewBox',mapLeft+' -120 '+mapWidth+' 276');
 map.innerHTML='<path d="'+path+'" stroke="#252d54" stroke-width="17" fill="none"/><path d="'+path+'" stroke="#9aacd9" stroke-width="8" fill="none"/>'+
   bowls.map(({p,rad},i)=>'<circle cx="'+(-p.z)+'" cy="'+p.x+'" r="'+mapRadius(rad)+'" fill="#283459" stroke="'+['#83edff','#ff76b5','#4ce6d7','#ffaf68','#a188ff'][i]+'" stroke-width="4"/>').join('')+
   '<g transform="translate('+coord(end)+')"><path d="M0 7V-13H22L17 -6L22 0H0" fill="#ff7296" stroke="white" stroke-width="3"/></g>'+
   '<circle class="mapFront" r="9" fill="#ffd452" stroke="#110d29" stroke-width="3"/><g class="mapView"><circle r="16" stroke="white" fill="#32e7ff44" stroke-width="3"/><path d="M-7 -17L0 -28L7 -17Z" fill="white"/></g>';
 const marker=q('.mapFront'),locator=q('.mapView');
 ctl.navStatus=(cars,leader,look)=>{
   ctl.visibleCars=cars;
   if(map.hasAttribute('hidden'))return;
   marker.setAttribute('transform','translate('+coord(leader.pos)+')');
   const dir=cam.getWorldDirection(V(0,0,0));
   locator.setAttribute('transform','translate('+coord(look)+') rotate('+(Math.atan2(-dir.z,-dir.x)*180/Math.PI)+')');
 };
 function manual(keep=false){
   if(ctl.view!==4){
     const d=cam.position.clone().sub(ctl.aim),dist=clamp(d.length(),2.5,850);
     ctl.orbit={focus:ctl.aim.clone(),dist,yaw:Math.atan2(d.x,d.z),pitch:clamp(Math.asin(clamp(d.y/dist,-1,1)),.045,1.569)};
     ctl.view=4;q('.view3').value='4';ctl.autoZoom=1;
   }
   const o=ctl.orbit;
   if(!keep){
     if(o.lock)o.focus.copy(ctl.aim);
     o.lock=false;ctl.follow=null;
   }else o.lock=ctl.follow!=null;
   return o;
 }
 function go(p,d,pitch=1.04,yaw=Math.PI/2){
   cancelEdge();zoom=null;
   const o=manual();o.focus.copy(p);o.dist=d;o.pitch=pitch;o.yaw=yaw;
 }
 function mapSeek(e){
   const m=map.getScreenCTM().inverse(),{x,y}=new DOMPoint(e.clientX,e.clientY).matrixTransform(m);
   let best=Infinity,pick;
   for(const target of [...stops,...bowls]){
     const p=target.p,r=Math.hypot(x+p.z,y-p.x)-(target.rad?mapRadius(target.rad):0);
     if(r<best){best=r;pick=target}
   }
   if(!pick)return;
   const d=pick.rad?(pick.rad+3)*2.55:cups.some(c=>Math.abs(c.mid-pick.s)<(c.final?43:21))?15:38;
   const pos=pick.p.clone();
   if(pick.rad)pos.y+=4;
   go(pos,d,1.21);
 }
 map.onpointerdown=e=>{
   if(e.button!==0)return;
   mapDrag=e.pointerId;map.setPointerCapture(e.pointerId);mapSeek(e);
 };
 map.onpointermove=e=>{if(e.pointerId===mapDrag)mapSeek(e)};
 map.onlostpointercapture=()=>mapDrag=null;
 function reset(){cancel();ctl.autoZoom=1;ctl.follow=null;ctl.view=0;q('.view3').value='0'}
 ctl.resetCamera=reset;
 q('.view3').onchange=e=>{
   cancel();ctl.autoZoom=1;
   if(e.target.value==='4')manual();else{ctl.follow=null;ctl.view=+e.target.value}
 };
 q('.all3').onclick=()=>{
   const aspect=dlg.clientWidth/dlg.clientHeight;
   go(V(4,0,-161),clamp(Math.max(398,665/aspect+50,(bowls[0].rad+10)*2.75+165),365,850),1.53);
 };
 // Pick on the level under the cursor, including the conical surfaces of the bowls.
 function ray(x,y){
   return V(2*x/dlg.clientWidth-1,1-2*y/dlg.clientHeight,.5).unproject(cam).sub(cam.position).normalize();
 }
 function pick(x,y){
   const dir=ray(x,y),eye=cam.position;
   let nearest=Infinity,point=null;
   if(Math.abs(dir.y)<.0001)return null;
   for(const {p,r} of stops){
     let t=(p.y-eye.y)/dir.y;
     if(t<0||t>nearest+8)continue;
     let dx=eye.x+dir.x*t-p.x,dz=eye.z+dir.z*t-p.z;
     if(dx*dx+dz*dz>225)continue;
     const side=dx*Math.cos(r.a)+dz*Math.sin(r.a);
     t+=(r.b*side+.022*side*side)/dir.y;
     if(t<=0||t>=nearest)continue;
     dx=eye.x+dir.x*t-p.x;dz=eye.z+dir.z*t-p.z;
     if(dx*dx+dz*dz<43){nearest=t;point=eye.clone().addScaledVector(dir,t)}
   }
   for(const {p,rad,hole} of bowls){
     let t=(p.y-eye.y)/dir.y;
     for(let i=0;i<5;i++){
       const r=Math.hypot(eye.x+t*dir.x-p.x,eye.z+t*dir.z-p.z);
       t=(p.y-eye.y+.39*clamp(r-hole,0,rad-hole))/dir.y;
     }
     if(t<=0||t>=nearest)continue;
     const v=eye.clone().addScaledVector(dir,t);
     if(Math.hypot(v.x-p.x,v.z-p.z)<=rad+.5){nearest=t;point=v}
   }
   return point;
 }
 function ball(x,y){
   let chosen=null,best=Infinity;
   const h=dlg.clientHeight;
   for(const car of ctl.visibleCars||[]){
     const v=car.pos.clone().project(cam);
     if(v.z<0||v.z>=1)continue;
     const dist=car.pos.distanceTo(cam.position);
     const px=(1+v.x)*dlg.clientWidth/2,py=(1-v.y)*h/2;
     const delta=Math.hypot(x-px,y-py);
     if(delta<Math.max(6,.46*h/dist+3)&&delta<best){best=delta;chosen=car}
   }
   if(chosen){
     const surface=pick(x,y);
     if(surface&&surface.distanceTo(cam.position)+1.8<chosen.pos.distanceTo(cam.position))return null;
   }
   return chosen;
 }
 function jump(x,y){
   const p=pick(x,y);
   if(p)go(p,clamp(cam.position.distanceTo(p)*.32,9,39),1.03,Math.atan2(cam.position.x-ctl.aim.x,cam.position.z-ctl.aim.z));
 }
 dlg.oncontextmenu=e=>e.preventDefault();
 dlg.ondblclick=e=>{if(!over(e)&&ctl.follow==null)jump(e.clientX,e.clientY)};
 listen(dlg,'wheel',e=>{
   if(over(e)||drag)return;
   e.preventDefault();cancelEdge();
   const delta=clamp(e.deltaY*(e.deltaMode===1?.04:e.deltaMode===2?.55:.00125),-.63,.63);
   const ratio=Math.exp(delta);
   if(ctl.view!==4 || ctl.follow!=null){
     if(ctl.view===4){
       const o=ctl.orbit;
       zoom={goal:clamp((zoom?.goal??o.dist)*ratio,3,200)};
     }else zoom={auto:true,goal:clamp((zoom?.goal??ctl.autoZoom)*ratio,.42,3.8)};
     return;
   }
   const o=ctl.orbit;
   const same=zoom&&Math.hypot(e.clientX-zoom.x,e.clientY-zoom.y)<5;
   let p=same?zoom.p:pick(e.clientX,e.clientY);
   const dir=ray(e.clientX,e.clientY),forward=cam.getWorldDirection(V(0,0,0));
   if(!p)p=cam.position.clone().addScaledVector(dir,o.dist/Math.max(.1,dir.dot(forward)));
   if(!same){
     const depth=p.clone().sub(cam.position).dot(forward);
     if(depth>2.5&&depth<850){
       o.dist=depth;o.focus.copy(cam.position).addScaledVector(forward,depth);
     }
   }
   zoom={x:e.clientX,y:e.clientY,p,goal:clamp((same?zoom.goal:o.dist)*ratio,3,850)};
 },{passive:false});
 // Keep the horizon level and move parallel to the track instead of flying into the sky.
 function translate(o,side,back){
   const f=o.focus,s=Math.sin(o.yaw),c=Math.cos(o.yaw);
   f.x=clamp(f.x+side*c+back*s,-150,174);
   f.z=clamp(f.z-side*s+back*c,-445,115);
   if(o.dist<100){
     let best=Infinity,h;
     for(const {p} of stops){
       const dy=Math.abs(p.y-f.y);
       if(dy>12)continue;
       const d=(p.x-f.x)**2+(p.z-f.z)**2+dy*dy;
       if(d<best){best=d;h=p.y}
     }
     for(const {p,rad,hole} of bowls){
       const d=Math.hypot(p.x-f.x,p.z-f.z);
       if(d>rad+1)continue;
       const level=p.y+Math.max(0,d-hole)*.39;
       if(Math.abs(level-f.y)<10&&best>(level-f.y)**2){h=level;best=(level-f.y)**2}
     }
     if(best<100){
       const adjust=Math.hypot(side,back)*.5;
       f.y+=clamp(h-f.y,-adjust,adjust);
     }
   }
 }
 function sample(e){
   if(!pref.edge||e.pointerType!=='mouse'||e.buttons||over(e)||document.hidden)return cancelEdge();
   const w=dlg.clientWidth,h=dlg.clientHeight,margin=clamp(Math.min(w,h)*.028,12,29);
   const axis=(p,n)=>clamp((p+margin-n)/margin,0,1)-clamp((margin-p)/margin,0,1);
   const x=axis(e.clientX,w-1),y=axis(e.clientY,h-1);
   if(!x&&!y||e.clientX<0||e.clientX>=w||e.clientY<0||e.clientY>=h)return cancelEdge();
   const dir=(y<0?'n':y>0?'s':'')+(x<0?'w':x>0?'e':'');
   if(!edge)edge={since:performance.now()};
   Object.assign(edge,{x,y,dir});
 }
 function frame(now,dt){
   dt=clamp(dt,0,.1);
   if(zoom&&dt){
     const z=zoom.auto?ctl.autoZoom:ctl.orbit.dist;
     const done=Math.abs(zoom.goal-z)<.0005*z;
     const v=done?zoom.goal:mix(z,zoom.goal,1-Math.exp(-dt*20));
     if(zoom.auto)ctl.autoZoom=v;
     else{
       const o=ctl.orbit;
       if(zoom.p)o.focus.sub(zoom.p).multiplyScalar(v/z).add(zoom.p);
       o.dist=v;
     }
     if(done)zoom=null;
   }
   if(!edge||drag||mapDrag!==null||!dt)return;
   const elapsed=now-edge.since-40;
   if(elapsed<=0)return;
   const {x,y,dir}=edge;
   dlg.dataset.edge=dir;dlg.style.cursor=dir+'-resize';
   const o=manual();zoom=null;
   const speed=clamp(o.dist,9,220)*(.18+pref.rate*.012)*dt*clamp(elapsed/180,.25,1)/Math.max(1,Math.hypot(x,y));
   translate(o,x*speed,y*speed);
 }
 function begin(e){
   cancelEdge();
   if(!e.target.closest('.pilotOptions,.pilotHelp'))options(false);
   if(over(e)||drag||!e.isPrimary)return;
   drag={x:e.clientX,y:e.clientY,button:e.button,id:e.pointerId};
   dlg.setPointerCapture(e.pointerId);
 }
 function move(e){
   if(!drag)return sample(e);
   if(drag.id!==e.pointerId)return;
   const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
   if(!drag.active){
     if(dx*dx+dy*dy<9)return;
     drag.active=true;zoom=null;dlg.classList.add('panning');
     manual(true);
   }
   drag.x=e.clientX;drag.y=e.clientY;
   const o=ctl.orbit;
   o.yaw-=dx*.005;o.pitch=clamp(o.pitch+dy*.005,.09,1.56);
 }
 function endDrag(e){
   if(e.type==='lostpointercapture'&&!drag&&mapDrag==null)return;
   const last=drag;drag=null;mapDrag=null;cancelEdge();dlg.classList.remove('panning');
   if(!last||e.type!=='pointerup'||last.id!==e.pointerId)return;
   if(last.active){sample(e);return}
   if(last.button!==0)return;
   const hit=ball(e.clientX,e.clientY);
   if(hit)ctl.track(hit.id);
 }
 listen(dlg,'pointerdown',begin);
 listen(dlg,'pointermove',move);
 for(const ev of ['pointerup','pointercancel','lostpointercapture'])listen(dlg,ev,endDrag);
 listen(dlg,'pointerleave',cancelEdge);
 for(const ev of ['blur','resize','pagehide'])listen(window,ev,cancel);
 listen(document,'visibilitychange',cancel);
 listen(dlg,'keydown',e=>{
   cancelEdge();
   if(e.key==='Escape'&&!panel.hidden){e.preventDefault();options(false);help.focus()}
   if(e.target.closest('input,select')||e.ctrlKey||e.metaKey||e.altKey)return;
   if(e.key.toLowerCase()==='l')reset();
   if(e.key.toLowerCase()==='m')fold.click();
   if(e.key.toLowerCase()==='f')q('.all3').click();
 });
 ctl.cancelNav=cancel;
 ctl.autoZoom=1;
 return {frame,dispose:()=>opts.abort()};
}
function timeText(seconds){
 const ms=Math.round(seconds*1000);
 return String(Math.floor(ms/60000)).padStart(2,'0')+':'+((ms%60000)/1000).toFixed(3).padStart(6,'0');
}
function playRace(race,replay=false){
 // Reserve a little screen time for the last spiral. Playback never changes the race clock or standings.
 const event=race.events[lastBowl.i];
 const enter=event.in[0][1]*hz/(race.frames.length-1);
 const leave=event.out[0][1]*hz/(race.frames.length-1);
 const span=leave-enter,shown=Math.max(span,Math.min(.07,4.25/duration));
 const speed=(1-span)/(1-shown),start=enter/speed;
 function playback(f){
   if(f<=start)return f*speed;
   if(f<start+shown)return enter+(f-start)*span/shown;
   return 1-(1-f)*speed;
 }
 const dlg=document.createElement('dialog');dlg.className='run3';
 dlg.innerHTML=`<div class="names3"></div>
 <div class="top3"><div><b>${state.demo?'DEMO　':''}✦　${t('Orbit Duo','Orbit Duo')}</b>
 <small class="elapsed"></small></div>
 <h2 class="finishTotal"></h2><button class="skip3">${t('Standings','Sonuçlar')}　→</button></div>
 <div class="roster">
 <div class="headList"><button class="fold">${t('Racers','Yarışçılar')} ▾</button>
 <button class="unfollow">${t('Leader','Lider')}</button></div>
 <div class="panelBody"><input autocomplete="off" placeholder="${t('Find a racer','İsim ara')}" class="findName" type="search">
 <div class="listScroll"></div><span class="listTip">${t('Click a name to follow','Takip için bir isme tıkla')}</span></div></div>
 <button class="watching" hidden></button>
  <div class="recent" hidden></div>
 <div class="pilotBox">
 <button class="mapFold" aria-expanded="true"></button>
 <svg class="pilotMap" xmlns="http://www.w3.org/2000/svg" aria-label="${t('Click or drag on the map to navigate','Pist haritasında tıkla veya sürükle')}" role="img"><title>${t('Click to visit','Gitmek için tıkla')}</title></svg>
 </div>
 <div class="lower3">
 <div class="rail3"><div class="bar3"></div></div>
 <div class="tools"><strong class="sector3"></strong>
 <button class="pause3"></button>
 <button class="all3">${t('Whole track','Tüm pist')}</button>
 <select class="view3" aria-label="${t('Camera','Kamera')}">${[t('Auto','Otomatik'),t('Chase','Takip'),t('Aerial','Havadan'),t('Reverse','Önden'),t('Free camera','Serbest kamera')].map((v,i)=>`<option value="${i}">${v}</option>`).join('')}</select>
 <select class="tagsMode" aria-label="${t('Names','İsimler')}"><option value="auto">${t('Names · Auto','İsimler · Otomatik')}</option><option value="focus">${t('Selected only','Yalnızca seçili')}</option><option value="more">${t('More names','Daha çok isim')}</option><option value="off">${t('Hide names','İsimleri gizle')}</option></select>
 <button class="edgeToggle" aria-pressed="true" title="${t('Hold the pointer at an edge to move. Click Leader to resume tracking.','Gezmek için imleci kenarda tut. Takibe dönmek için Lider’e tıkla.')}"></button>
 <button class="pilotHelp" aria-expanded="false">${t('Mouse','Fare')} ⚙</button>
 <span class="tip3"></span>
 </div>
 <section class="pilotOptions" hidden>
 <strong>${t('Mouse controls','Fare ayarları')}</strong>
 <label>${t('Edge speed','Kenar hızı')} <output class="pilotVal"></output>
 <input type="range" class="pilotRate" min="5" max="100" step="5" value="55"></label>
 <p>${t('Move to the edge without pressing a button. Hold the left button and move to orbit. Scroll to zoom. Click a marble to follow it.','İmleci tuşa basmadan kenara götür. Döndürmek için sol tuşa basılı tutup fareyi hareket ettir. Tekerlekle yakınlaş. Takip için miskete tıkla.')}</p>
 <small>${t('L Leader · F Whole track · M Map','L Lider · F Tüm pist · M Harita')}</small>
 </section></div><div class="count3"></div>`;
 document.body.append(dlg);dlg.showModal();
 const q=sel=>dlg.querySelector(sel);
 const ctl={view:0,paused:false,anchor:at(26),aim:at(26),follow:null};
 ctl.list=createList(dlg,race,ctl);
 ctl.tags=createLabels(dlg,race,ctl);
 function pause(){
   q('.pause3').textContent=ctl.paused?t('▶ Resume','▶ Devam'):t('Ⅱ Pause','Ⅱ Duraklat');
 }
 pause();q('.pause3').onclick=()=>{ctl.paused=!ctl.paused;pause()};
 const navigation=pilotNav(ctl,dlg,race);
 return new Promise((resolve,reject)=>{
   let frame,closed=false,last,elapsed=-1900;
   function close(){closed=true;navigation.dispose();cancelAnimationFrame(frame);dlg.close();dlg.remove();resolve()}
   dlg.oncancel=e=>{e.preventDefault();close()};q('.skip3').onclick=close;
   function run(now){
     if(closed)return;
     try{
       if(!ctl.paused&&last!=null)elapsed+=now-last;
       navigation.frame(now,last==null?0:(now-last)/1000);
       last=now;
       const seconds=elapsed/1000;
       const f=clamp(seconds/duration,0,1);
       renderFrame(race,playback(f),ctl,dlg);
       q('.count3').textContent=seconds<0?Math.ceil(-seconds/.64):seconds<.37?t('GO!','BAŞLA!'):'';
       if(seconds>=duration+1.7){close();return}
       frame=requestAnimationFrame(run);
     }catch(e){navigation.dispose();dlg.remove();reject(e)}
   }
   frame=requestAnimationFrame(run);
 });
}
function check3D(){
 try{world();return true}catch(e){
   console.error(e);alert(t('Enable WebGL 2 and hardware acceleration first.','Önce tarayıcıda WebGL 2 ve donanım hızlandırmayı etkinleştirin.'));return false;
 }
}
function drawScreen(){
 const s=state,n=s.names.length,done=!!s.results.length;
 const timer=`<select id="duration" aria-label="${t('Playback time','Gösterim süresi')}">${[30,45,60,75,90,120,180].map(v=>`<option value="${v}" ${duration===v?'selected':''}>${v} ${t('s','sn')}</option>`).join('')}</select>`;
 const play=`<div class="raceGroup"><button class="primary" id="raceBtn">${done?t('Watch replay','Tekrar izle'):t('Start race','Yarışı başlat')}</button>${timer}</div>`;
 main.innerHTML=`<section class="hero stage ${done?'won':''}">
 <div class="tag">${s.demo?'DEMO　·　':''}${done?t('Winners','Kazananlar'):t('One race','Tek yarış')}</div>
 <h1 id="title"></h1>
 <p id="desc"></p>
 <div class="drawButtons">${done?`<button class="primary" id="csv">${t('Download CSV','CSV indir')} ↓</button>`:''}${play}</div>
 </section>
 <section class="box results">
 <div class="row"><h2>${done?t('Prize winners','Ödül kazananlar'):t('Prize order','Ödül sırası')}</h2>
 ${done?`<button id="checkRace">${t('Check results','Sonuçları kontrol et')}</button><input id="search" type="search" placeholder="${t('Find a name, prize or rank','İsim, ödül veya sıra ara')}">`:`<button id="edit">${t('Edit lists','Listeleri düzenle')}</button>`}</div>
 <p>${done?t('Times are simulation times. Playback speed does not affect the result.','Süreler simülasyondaki finiş zamanıdır. Gösterim hızı sıralamayı etkilemez.'):t('A fresh cryptographic shuffle assigns the start positions. All marbles share one radius, speed and drag. Move to an edge to pan. Hold the left button and move to orbit.','İsimler çembere kriptografik olarak rastgele dağıtılır. Başlangıçta merkeze uzaklık, hız ve sürtünme herkes için aynıdır. Gezmek için imleci kenara götürün. Kamerayı döndürmek için sol tuşa basılı tutup fareyi hareket ettirin.')}</p>
 <p id="proof" role="status" hidden></p><div class="scroll"><table><thead><tr><th>${t('Rank','Sıra')}</th>${done?`<th>${t('Name','Katılımcı')}</th>`:''}<th>${t('Prize','Ödül')}</th>${done?`<th>${t('Time','Süre')}</th>`:''}</tr></thead><tbody></tbody></table></div></section>`;
 $('#title').textContent=done?'1. '+s.names[s.results[0].person]:'Orbit Duo';
 $('#desc').textContent=done?s.items[0]:t('Prizes go to the top finishers in the order listed.','Ödüller liste sırasıyla, yarışı en önde bitirenlere verilir.');
 $('#duration').onchange=e=>duration=+e.target.value;
 const body=$('tbody');
 s.items.forEach((item,i)=>{
   const values=done?[i+1,s.names[s.results[i].person],item,timeText(s.results[i].seconds)]:[i+1,item];
   const row=body.insertRow();
   for(const val of values)row.insertCell().textContent=val;
 });
 if(done){
   $('#csv').onclick=results;
   $('#checkRace').onclick=()=>{
     if(busy)return;
     const proof=$('#proof');proof.hidden=false;
     try{
       const check=simulate(s.grid);
       if(!check.order.slice(0,s.items.length).every((r,i)=>s.results[i].person===check.slots[r.id]&&s.results[i].item===i&&Math.abs(s.results[i].seconds-r.time/hz)<1e-6))throw Error('invalid');
       proof.textContent=t('Winner order, times and prizes match the saved race.', 'Kazananların sırası, süreleri ve ödülleri kayıtlı yarışla eşleşti.');
     }catch{proof.textContent=t('Could not reproduce the saved results.','Kayıtlı sonuçlar doğrulanamadı.')}
   };
   $('#search').oninput=e=>{
     const lower=x=>x.toLocaleLowerCase(tr?'tr':'en');
     const term=lower(e.target.value.trim());
     Array.from(body.rows).forEach((row,i)=>{
       row.hidden=!!term&&term!==String(i+1)&&!lower(row.cells[1].textContent+' '+s.items[i]).includes(term);
     });
     $('.scroll').scrollTop=0;
   };
 }else $('#edit').onclick=async()=>{
   if(busy)return;
   await commit(()=>null);
   if(!state){$('#items').value=s.items.join('\n');$('#names').value=s.names.join('\n');$('#names').oninput()}
 };
 $('#raceBtn').onclick=async()=>{
   if(busy||!check3D())return;
   if(done){
     busy=true;
     try{
       const race=simulate(s.grid);
       if(!race.order.slice(0,s.items.length).every((r,i)=>s.results[i].person===race.slots[r.id]&&Math.abs(s.results[i].seconds-r.time/hz)<1e-6))throw Error('mismatch');
       await playRace(race,true);
     }catch(e){console.error(e);alert(t('Replay unavailable. Your saved results are unchanged.','Tekrar açılamadı. Kayıtlı sonuçlar korundu.'))}
     finally{busy=false}
     return;
   }
   const animation={};
   await commit(()=>{
     const grid=newGrid(n);
     const race=animation.race=simulate(grid);
     const results=race.order.slice(0,s.items.length).map((r,item)=>({item,person:grid.slots[r.id],seconds:r.time/hz}));
     return {...s,grid,results};
   },animation);
 };
 foot.innerHTML=`<span>${t('Saved on this device','Bu cihazda kaydedildi')}</span>
 <div class="tools"><button class="ghost" id="backup">${t('Save backup','Yedek indir')}</button>
 <button class="ghost danger" id="reset">${s.demo?t('Exit demo','Demodan çık'):t('Clear draw','Çekilişi sil')}</button></div>`;
 $('#backup').onclick=()=>download('.json',snapshot,'application/json');
 $('#reset').onclick=()=>{
   if(s.demo||confirm(t('Delete the lists and saved standings?','Listeler ve kayıtlı sıralama silinsin mi?')))commit(()=>null);
 };
}
function wheelResults(){
 const s=state;
 const data=[[t('Round','Tur'),t('Product row','Ürün sırası'),t('Product','Ürün'),t('Winner','Kazanan'),t('Mode','Yöntem'),'UTC'],...s.results.map((r,i)=>[i+1,r.item+1,s.items[r.item],s.names[r.person],r.mode==='automatic'?t('Automatic','Otomatik'):r.mode==='wheel'?t('Wheel','Çarkıfelek'):r.mode==='race'?t('Marble race','Misket yarışı'):t('Quick draw','Hızlı çekiliş'),r.time])];
 function field(v){
   let x=String(v);
   if(/^[=+@\-＝＋＠－]/u.test(x))x="'"+x;
   return '"'+x.replaceAll('"','""')+'"';
 }
 download('.csv','\uFEFF'+data.map(row=>row.map(field).join(tr?';':',')).join('\r\n'),'text/csv;charset=utf-8');
}

/* WHEEL */
function render(){
 document.documentElement.lang=tr?'tr':'en';
 document.title=$('#brand').textContent=t('New Year Draw 2027','Yılbaşı Çekilişi 2027');
 if(state)drawMode=state.version===1?'wheel':'race';
 renderModes();
 $('#lang').textContent=tr?'EN':'TR';
 fullscreenLabel();
 if(!state)setup();else if(state.version===1)wheelScreen();else drawScreen();
}
function fullscreenLabel(){
 $('#full').hidden=!document.fullscreenEnabled;
 $('#full').textContent=document.fullscreenElement?t('Exit full screen','Tam ekrandan çık'):t('Full screen','Tam ekran');
}
$('#lang').onclick=()=>{if(!busy){tr=!tr;try{localStorage.setItem(key+'-lang',tr?'tr':'en')}catch{}render()}};
document.onfullscreenchange=fullscreenLabel;
$('#full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen();
$('#file').onchange=async e=>{
 const file=e.target.files[0];e.target.value='';if(!file)return;
 try{
   const loaded=verify(JSON.parse(await file.text()));
   if(loaded.version===8&&loaded.results.length){
     const check=simulate(loaded.grid);
     if(!check.order.slice(0,loaded.items.length).every((r,i)=>loaded.results[i].person===check.slots[r.id]&&Math.abs(loaded.results[i].seconds-r.time/hz)<1e-6))throw Error('invalid replay');
   }
   if(!state&&confirm(t('Restore this draw? Winners so far — ','Çekiliş geri yüklensin mi? Kazanan sayısı — ')+loaded.results.length))commit(()=>completeLastPair(loaded));
 }catch{alert(t('Invalid draw backup.','Geçersiz çekiliş yedeği.'))}
};
try{
 const lang=localStorage.getItem(key+'-lang');if(lang)tr=lang==='tr';
 snapshot=localStorage.getItem(key);
 if(snapshot!==null)state=verify(JSON.parse(snapshot));
 if(state?.version===1&&state.items.length===state.names.length&&state.items.length-state.results.length===1)commit(()=>completeLastPair(state));else render();
}catch{
 main.textContent=t('Local storage is blocked or the saved draw is invalid. Keep this file and open a copy in a normal browser window to restore a backup.','Yerel depolama engellendi veya kayıt geçersiz. Bu dosyayı koruyun ve yedeği yüklemek için kopyasını normal tarayıcı penceresinde açın.');
}
