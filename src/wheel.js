
function newDraw(data,demo,mode){
 const base={names:data.names,items:data.items,results:[],demo};
 return mode==='wheel'?completeLastPair({...base,version:1,current:0,reveal:false}):{...base,version:8};
}
function renderModes(){
 const locked=!!(state&&!state.demo&&state.results.length);
 $('#modes').innerHTML=['wheel','race'].map((mode,i)=>`<button data-mode="${mode}" aria-pressed="${mode===drawMode}" ${locked&&mode!==drawMode?'disabled':''}>${i?t('3D marble race','3D Misket'):t('Prize wheel','Çarkıfelek')}</button>`).join('');
 $('#modes').title=locked?t('A draw in progress keeps its selected mode.','İlk ödülden sonra çekiliş aynı modda devam eder.'):'';
 for(const btn of $('#modes').children)btn.onclick=()=>{
   const mode=btn.dataset.mode;
   if(busy||locked||drawMode===mode)return;
   if(!state){drawMode=mode;render();return}
   const s=state;
   if(s.demo)demos.set(drawMode,s);
   commit(()=>s.demo&&demos.has(mode)?demos.get(mode):newDraw(s,s.demo,mode));
 };
}
function paintWheel(canvas,labels,preview=false){
 const ctx=canvas.getContext('2d'),side=canvas.width;
 ctx.setTransform(side/1200,0,0,side/1200,side/2,side/2);
 ctx.clearRect(-600,-600,1200,1200);
 const n=labels.length,arc=2*Math.PI/n;
 const palette=[['#5d38dc','#9b80ff'],['#0b4896','#328eea'],['#04677e','#1ac4ca'],['#1e3384','#5952d1'],['#9b255e','#ed5f98'],['#482487','#8954d4'],['#12609e','#33a8dc'],['#2c2771','#6253cb']];
 const ring=(r,w,color)=>{ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.strokeStyle=color;ctx.lineWidth=w;ctx.stroke()};
 function fill(r,col){ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.fillStyle=col;ctx.fill()}
 const metal=ctx.createLinearGradient(-310,-550,270,570);
 for(const [k,v] of [[0,'#fffad7'],[.19,'#fac660'],[.41,'#fff2b0'],[.68,'#b26529'],[.88,'#ffdc80'],[1,'#fff8dc']])metal.addColorStop(k,v);
 fill(596,metal);fill(583,'#2c1b50');ring(578,3,'#74445d');fill(553,metal);fill(542,'#160f44');
 const gradients=palette.map(([dark,light])=>{
   const g=ctx.createRadialGradient(0,0,60,0,0,546);
   g.addColorStop(0,dark);g.addColorStop(.65,light);g.addColorStop(1,dark);return g;
 });
 ctx.save();
 for(let j=0;j<n;j++){
   ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,538,-arc/2,arc/2+.0008);ctx.closePath();
   ctx.fillStyle=gradients[j%gradients.length];ctx.fill();
   if(n<=260&&n>1){
     ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(538*Math.cos(arc/2),538*Math.sin(arc/2));
     ctx.strokeStyle=n>80?'#f9efff61':'#ffffef99';ctx.lineWidth=n>80?1.1:2.2;ctx.stroke();
   }
   const fs=preview?33:clamp(2110/n,4,41);
   ctx.fillStyle='#fff';ctx.textAlign='right';ctx.textBaseline='middle';ctx.font='700 '+fs+'px system-ui';
   ctx.fillText(labels[j],516,0,n>125?192:340);
   ctx.rotate(arc);
 }
 ctx.restore();
 ring(539,3,'#fff4c2');ring(179,2,'#fff7bd88');
 for(let j=0;j<60;j++){
   ctx.save();ctx.rotate(j*Math.PI/30);ctx.translate(568,0);
   ctx.shadowColor='#ffd678';ctx.shadowBlur=13;
   fill(j%3?6:8,j%3?'#ffc971':'#fff9dd');ctx.restore();
 }
 fill(153,metal);fill(139,'#211b50');ring(124,2,'#8e7092');
}
function wheelAt(index,n){return -index*360/n}
function pointedIndex(degrees,n){return ((Math.round(-degrees*n/360)%n)+n)%n}
function drawWinner(left){return left[randomIndex(left.length)]}
function completeLastPair(s){
 if(s.version!==1||s.items.length-s.results.length!==1||s.names.length-s.results.length!==1)return s;
 const {names,items}=remaining(s);
 if(names.length!==1||items.length!==1)throw Error('Invalid remaining pool');
 const result={item:items[0],person:names[0],time:new Date().toISOString(),mode:'automatic'};
 return {...s,current:result.item,reveal:true,results:[...s.results,result]};
}
function spinResult(s,person,quick){
 const result={item:s.current,person,time:new Date().toISOString(),mode:quick?'quick':'wheel'};
 return completeLastPair({...s,reveal:true,results:[...s.results,result]});
}
function wheelScreen(){
 const s=state,done=s.results.length,show=s.reveal,left=remaining(s),over=!left.items.length;
 // The arrow stays on the last actual spin, even after restoring a finished draw.
 const automatic=over&&s.results.at(-1)?.mode==='automatic';
 const pair=automatic&&done>1;
 const display=show?s.results.at(pair?-2:-1):null;
 const round=done+Number(!show),winner=display?.person;
 const ids=show?remaining({...s,results:s.results.slice(0,pair?-2:-1)}).names:left.names;
 const count=ids.length,from=show?ids.indexOf(winner):0;
 const stat=(v,label)=>`<span><b>${v}</b> ${label}</span>`;
 main.innerHTML=`<section class="hero wheelStage ${show?'revealed':''}">
 <div class="dialZone">
 <div class="dial">
 <canvas id="segments" width="1800" height="1800" role="img" aria-label="${t('Equal slices','Eşit dilimler')}"></canvas>
 <div class="discLabel" aria-hidden="true">${gift}</div>
 <svg class="needle" viewBox="0 0 100 74" aria-hidden="true"><defs><linearGradient id="point" x2="0" y2="1"><stop stop-color="#fffac6"/><stop offset=".48" stop-color="#ffcc51"/><stop offset="1" stop-color="#c77c16"/></linearGradient></defs><path d="M3 37L72 8Q96 7 96 37T72 66Z" fill="url(#point)" stroke="#fff1a4" stroke-width="3"/><circle cx="74" cy="37" r="12" fill="#25194e" stroke="#975a2b" stroke-width="4"/></svg>
 <div class="hoverTag" hidden></div>
 </div>
 </div>
 <div class="wheelPanel">
 <div class="tag">${s.demo?'DEMO　·　':''}${over?t('Draw complete','Çekiliş tamamlandı'):t('Round ','Tur ')+round+' / '+s.items.length}</div>
 <h1 id="prize"></h1>
 ${!show?`<select id="choose" aria-label="${t('Select a prize','Ürün seç')}"></select>`:`<div class="prizeRef"></div>`}
 <div class="readout" ${show?'role="status"':''}>
 <span id="indicator">${pair?t('LAST SPIN','SON ÇEVİRME'):automatic?t('AUTOMATIC MATCH','OTOMATİK EŞLEŞME'):show?t('✦ WINNER ✦','✦ KAZANAN ✦'):t('AT THE POINTER','OKUN GÖSTERDİĞİ İSİM')}</span>
 <div id="winner" dir="auto"></div>
 </div>
 ${pair?`<div class="lastPair" role="status"><span>${t('LAST PRIZE · AUTOMATIC MATCH','SON ÖDÜL · OTOMATİK EŞLEŞME')}</span><strong id="autoName" dir="auto"></strong><div id="autoPrize"></div></div>`:!show&&(left.items.length===1||count===2)?`<p class="lastHint">${t('Final spin','Son çevirme')}</p>`:''}
 <div class="spinControls">
 ${show?`<button id="nextWheel" class="shine">${over?t('Download all winners','Tüm kazananları indir')+' ↓':t('Next prize','Sıradaki ürün')+' →'}</button>`:
 `<button id="spin" class="shine">⟳　${t('Spin the wheel','Çarkı çevir')}</button>
 <select id="spinTime" aria-label="${t('Spin duration','Çevirme süresi')}">${[2,4,6,10,15].map(v=>`<option value="${v}" ${spinSeconds===v?'selected':''}>${v} ${t('s','sn')}</option>`).join('')}</select>
 <button id="go">${t('Quick draw','Hızlı çekiliş')}</button><button id="skipSpin" hidden>${t('Show result','Sonucu göster')} →</button>`}
 </div>
 <div class="wheelStats">${stat(left.items.length,t('Prizes left','Kalan ürün'))}${stat(done,t('Winners','Kazanan'))}</div>
 </div></section>
 <div class="wheelBar"><div><button id="seeLeft" ${over?'hidden':''}>${t('Participants','Katılımcılar')}</button>
 <button id="seeResults" ${!done?'disabled':''}>${t('History','Geçmiş')}</button></div>
 <div>${done?`<button id="csv">${t('CSV export','CSV indir')} ↓</button>`:`<button id="edit">${t('Edit lists','Listeleri düzenle')}</button>`}
 <button id="reset">${s.demo?t('Exit demo','Demodan çık'):t('Clear draw','Çekilişi sil')}</button></div></div>
 <section class="box results wheelTable">
 <div class="row"><h2 id="tableTitle"></h2><input type="search" id="wheelFind" placeholder="${t('Search by name','İsim ara')}"></div>
 <div class="scroll"><table><thead></thead><tbody></tbody></table></div></section>`;
 $('#prize').textContent=s.items[display?.item??s.current];
 if(pair){
   const r=s.results.at(-1);
   $('#autoName').textContent=s.names[r.person];
   $('#autoPrize').textContent='#'+(r.item+1)+' · '+s.items[r.item];
 }
 const dial=$('#segments');
 paintWheel(dial,ids.map(i=>s.names[i]));
 dial.style.transform='rotate('+wheelAt(from,count)+'deg)';
 function name(id){
   $('#winner').textContent=s.names[id];
 }
 name(ids[from]);
 dial.onpointermove=e=>{
   const r=$('.dial').getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2;
   const tag=$('.hoverTag'),d=Math.hypot(x,y)/r.width;
   if(busy||d>.49||d<.125){tag.hidden=true;return}
   const a=Math.atan2(y,x)*180/Math.PI;
   const id=ids[pointedIndex(wheelAt(from,count)-a,count)];
   tag.hidden=false;tag.textContent=s.names[id];
   tag.style.left=clamp(x+r.width/2,tag.offsetWidth/2+3,r.width-tag.offsetWidth/2-3)+'px';
   tag.style.top=clamp(y+r.height/2-45,0,r.height-46)+'px';
 };
 dial.onpointerleave=()=>$('.hoverTag').hidden=true;
 if(!show){
   const chooser=$('#choose');
   for(const i of left.items)chooser.add(new Option('#'+(i+1)+' · '+s.items[i],i,false,i===s.current));
   chooser.onchange=()=>commit(()=>({...s,current:+chooser.value}));
   $('#spinTime').onchange=e=>spinSeconds=+e.target.value;
   const start=quick=>{
     const animation={round:true,quick,name,ids};
     commit(()=>{
       const person=drawWinner(left.names);
       animation.target=left.names.indexOf(person);
       return spinResult(s,person,quick);
     },animation);
   };
   $('#spin').onclick=()=>start(false);
   $('#go').onclick=()=>start(true);
 }else{
   $('.prizeRef').textContent=t('Prize ','Ödül ')+'#'+(display.item+1);
   $('#nextWheel').onclick=()=>over?wheelResults():commit(()=>({...s,reveal:false,current:left.items[0]}));
 }
 function table(history){
   $('#seeLeft').setAttribute('aria-pressed',String(!history));
   $('#seeResults').setAttribute('aria-pressed',String(history));
   $('#tableTitle').textContent=history?t('Draw history','Çekiliş geçmişi'):t('In the next spin','Çarkta kalanlar');
   const labels=history?['#',t('Prize row','Ürün sırası'),t('Prize','Ürün'),t('Winner','Kazanan')]:[t('Participant','Katılımcı')];
   $('thead').innerHTML='<tr>'+labels.map(h=>'<th>'+h+'</th>').join('')+'</tr>';
   const body=$('tbody');body.replaceChildren();$('#wheelFind').value='';
   const values=history?s.results.map((r,i)=>[i+1,r.item+1,s.items[r.item],s.names[r.person]]).reverse():left.names.map(i=>[s.names[i]]);
   for(const cells of values){
     const row=body.insertRow();
     for(const value of cells)row.insertCell().textContent=value;
     if(history&&s.results[cells[0]-1].mode==='automatic'){
       const label=document.createElement('span');label.className='autoTag';
       label.textContent=t('Automatic','Otomatik');row.cells[0].append(label);
     }
   }
   $('#wheelFind').oninput=e=>{
     const query=e.target.value.trim().toLocaleLowerCase('tr');
     for(const row of body.rows)row.hidden=!row.textContent.toLocaleLowerCase('tr').includes(query);
     $('.scroll').scrollTop=0;
   };
 }
 $('#seeLeft').onclick=()=>table(false);$('#seeResults').onclick=()=>table(true);
 table(done>0);
 if(done)$('#csv').onclick=wheelResults;
 else $('#edit').onclick=async()=>{
   if(busy)return;
   await commit(()=>null);
   if(!state){$('#items').value=s.items.join('\n');$('#names').value=s.names.join('\n');$('#names').oninput()}
 };
 foot.innerHTML=`<span>${t('Saved locally. Each person can win at most once.','Yerel kayıt açık. Her kişi en fazla bir kez kazanır.')}</span><button class="ghost" id="backup">${t('Save backup','Yedek indir')}</button>`;
 $('#backup').onclick=()=>download('.json',snapshot,'application/json');
 $('#reset').onclick=()=>{
   if(s.demo||confirm(t('Delete lists and results?','Listeler ve çekiliş sonuçları silinsin mi?')))commit(()=>null);
 };
}
function playWheel({ids,target,quick,name}){
 const n=ids.length,canvas=$('#segments'),ms=quick?850:spinSeconds*1000;
 const end=360*(quick?2:Math.ceil(spinSeconds*.8)+2)+wheelAt(target,n);
 const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
 if(reduce)return Promise.resolve();
 const skip=$('#skipSpin');
 for(const el of document.querySelectorAll('main button,main select,footer button,#modes button,#lang'))el.disabled=el!==skip;
 $('.hoverTag').hidden=true;$('#spin').hidden=true;$('#go').hidden=true;$('#spinTime').hidden=true;skip.hidden=false;
 $('#indicator').textContent=t('DRAWING','ÇEKİLİYOR');
 $('.dial').classList.add('turning');
 return new Promise(resolve=>{
   let start,frame,last=-1,done=false;
   function stop(){if(done)return;done=true;cancelAnimationFrame(frame);$('#lang').disabled=false;resolve()}
   skip.onclick=stop;
   function advance(now){
     start??=now;
     const f=clamp((now-start)/ms,0,1);
     const angle=end*(1-Math.pow(1-f,3.4));
     canvas.style.transform='rotate('+angle+'deg)';
     const i=pointedIndex(angle,n);
     if(i!==last){name(ids[i]);last=i}
     if(f<1)frame=requestAnimationFrame(advance);else stop();
   }
   frame=requestAnimationFrame(advance);
 });
}

