'use strict';
/* 2026-12-29 小乔新增一轮：桌面小物件长按拖动摆桌、黄铜台灯开关、台历纪念日倒数、
   交互书架、饮品/杯款选择与自己泡、盆栽浇水生长。数据都在原 localStorage 状态里。 */
(() => {
 const views=window.DeskObjectViews; if(!views)return;
 const priorAction=window.DeskObjectAction, priorMounted=window.DeskObjectMounted, priorEnter=window.DeskObjectEnter;
 const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const bridge=()=>window.__desk;
 const st=()=>bridge()?.state;
 const save=()=>bridge()?.save();
 const toast=t=>bridge()?.toast(t);
 const todayStr=(d=new Date())=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
 const parseDay=s=>{const [y=1970,m=1,d=1]=String(s).split('-').map(Number);return new Date(y,m-1,d)};
 const dayDiff=(a,b)=>Math.round((parseDay(a)-parseDay(b))/86400000);

 /* ---------- 桌面 sprite 与拖动 ---------- */
 const SPRITES={
  lamp:{img:'assets/sprite-lamp.webp',w:{mobile:.075,desktop:.04},label:'黄铜台灯，轻点开关，连点看近景，长按拖动'},
  candle:{img:'assets/sprite-candle.webp',w:{mobile:.085,desktop:.045},label:'蜡烛，轻点打开，长按拖动'},
  cd:{img:'assets/sprite-cd.webp',w:{mobile:.082,desktop:.045},label:'CD 机，轻点打开，长按拖动'},
  tea:{img:'',w:{mobile:.082,desktop:.045},label:'杯子，轻点打开，长按拖动'},
  calendar:{img:'assets/sprite-calendar.webp',w:{mobile:.075,desktop:.04},label:'台历，轻点打开，长按拖动'},
  plant:{img:'',w:{mobile:.098,desktop:.054},label:'盆栽，轻点打开，长按拖动'},
  rabbit:{img:'assets/hop0.webp',w:{mobile:.088,desktop:.048},label:'小灰灰，轻点打开，长按拖动'},
  bookshelf:{img:'assets/sprite-bookshelf.webp',w:{mobile:.11,desktop:.058},label:'书架，轻点打开，长按拖动'}
 };

 const defaults={lamp:[.279,.665,.078],cd:[.306,.754,.06],candle:[.324,.705,.064],calendar:[.711,.666,.064],tea:[.73,.723,.065],plant:[.818,.653,.083],rabbit:[.866,.727,.095],bookshelf:[.948,.664,.091]};
 const base=Object.fromEntries(Object.entries(defaults).map(([k,[x,foot,w]])=>[k,{x,foot,w}]));
 const DEFAULTS={mobile:base,desktop:base};
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 function fit(name,p){
   const img=spriteEls[name]?.querySelector('img'),scale=clamp(+p.scale||1,.72,1.32);
   const foot=clamp(p.foot||base[name].foot,.635,.767);
   const w=base[name].w*scale*(1+(foot-.69)*.72);
   const h=w*1.5*(img?.naturalHeight/img?.naturalWidth||1);
   return {x:clamp(p.x,w/2+.005,.995-w/2),foot,y:foot-h*.5,w,scale,angle:clamp(+p.angle||0,-12,12),bin:p.bin};
 }
 const CUP_SPRITE={cream:'assets/sprite-cup-cream.webp',glass:'assets/sprite-cup-glass.webp',stone:'assets/sprite-cup-stone.webp'};
 const PLANT_SPRITE={hydrangea:'assets/sprite-plant-hydrangea.webp',pothos:'assets/sprite-plant-pothos.webp',succulent:'assets/sprite-plant-succulent.webp',daisy:'assets/sprite-plant-daisy.webp'};
 const mode=()=>document.getElementById('desk')?.dataset.scene==='mobile'?'mobile':'desktop';
 function layoutOf(name){
  const s=st(),m=mode();
  const saved=null;
  if(saved&&Number.isFinite(saved.x)&&Number.isFinite(saved.foot))return fit(name,saved);
  return {...fit(name,DEFAULTS[m][name]),bin:({lamp:0,cd:0,calendar:1,bookshelf:2,plant:3})[name]};
 }
 function ensureState(){
  const s=st(); if(!s)return null;
  s.deskLayout=s.deskLayout||{mobile:{},desktop:{}};
  s.deskLayout.mobile=s.deskLayout.mobile||{}; s.deskLayout.desktop=s.deskLayout.desktop||{};
  if(typeof s.lampOn!=='boolean')s.lampOn=true;
  if(!Array.isArray(s.calendarEvents))s.calendarEvents=[];
  if(!Array.isArray(s.books))s.books=[{id:'seed-window',title:'窗边读物',note:'把喜欢的句子留在这里。',color:0},{id:'seed-slow',title:'慢慢读',note:'',color:1}];
  s.drinkKind=s.drinkKind||'tea'; s.cupKind=s.cupKind||'cream';
  s.drinkState=s.drinkState||(s.teaAt?'ready':'empty'); s.drinkAt=s.drinkAt||s.teaAt||null;
  s.plantWater=s.plantWater||{};
  if(!s.plantWater.hydrangea&&(s.waterCount||s.waterAt))
   s.plantWater.hydrangea={day:s.waterAt?todayStr(new Date(s.waterAt)):'',count:0,total:s.waterCount||0};
  return s;
 }
 const DRINKS={tea:{name:'热茶',liquid:'radial-gradient(ellipse,#e8a34e,#c47a28 70%)',steam:''},
  coffee:{name:'咖啡',liquid:'radial-gradient(ellipse,#4a2a16,#2c170b 72%)',steam:'steam-strong'},
  latte:{name:'拿铁',liquid:'radial-gradient(ellipse at 46% 44%,#f3e2c4 0 18%,#c99a63 34%,#a9763f 78%)',steam:'steam-strong'},
  cocoa:{name:'可可',liquid:'radial-gradient(ellipse,#5d3420,#3c2011 74%)',steam:''}};
 const CUPS={cream:{name:'奶油白陶瓷杯',photo:'assets/v3-tea.webp',liquid:{x:40,y:69.5,w:35},steam:{x:40,y:67},tint:null},
  glass:{name:'玻璃杯',photo:'assets/v3-cup-glass.webp',liquid:{x:42,y:70,w:31},steam:{x:42,y:68},tint:{x:29,y:67,w:26,h:13}},
  stone:{name:'精致粗陶杯',photo:'assets/v3-cup-stone.webp',liquid:{x:42,y:69,w:37},steam:{x:42,y:66},tint:null}};
 const CUP_SPRITE_LIQUID={cream:{x:46,y:18,w:48},glass:{x:47,y:35,w:40},stone:{x:45,y:20,w:46}};
 const isHot=s=>s.drinkState==='ready'&&s.drinkAt&&Date.now()-s.drinkAt<300000;

 function nearestEvent(s){
  const today=todayStr(); let best=null;
  for(const ev of s.calendarEvents||[]){
   let next=ev.date,days=dayDiff(next,today);
   if(ev.yearly){const t=parseDay(today),d=parseDay(ev.date);
    let cand=new Date(t.getFullYear(),d.getMonth(),d.getDate());
    if(dayDiff(todayStr(cand),today)<0)cand=new Date(t.getFullYear()+1,d.getMonth(),d.getDate());
    next=todayStr(cand);days=dayDiff(next,today);}
   if(days>=0&&(!best||days<best.days))best={ev,days,next};
  }
  return best;
 }
 const BOOK_COLORS=['#7a4a3a','#4a5d4f','#51637d','#8a6a42','#6d4a5d','#3f5a5e','#94553f','#5d5340'];
 function spriteHTML(name){
  const extra={
   lamp:'<span class="lamp-glow"></span><span class="lamp-pool"></span>',
   candle:'<span class="sprite-flame"></span>',
   cd:'<span class="sprite-cd-dot"></span>',
   tea:'<span class="sprite-liquid"></span><span class="sprite-steam"><i></i><i></i><i></i></span>',
   calendar:'<span class="sprite-cal-text"></span>',
   bookshelf:'<span class="sprite-books"></span>'
  }[name]||'';
  return '<span class="sprite-shadow"></span>'+extra+'<img alt="" draggable="false">';
 }
 let spriteEls={};
 function buildSprites(){
  const host=document.getElementById('deskSprites'); if(!host)return;
  host.querySelectorAll('.desk-sprite').forEach(e=>e.remove()); spriteEls={};
  for(const name of Object.keys(SPRITES)){
   const el=document.createElement('div');
   el.addEventListener('load',()=>requestAnimationFrame(syncSprites),true);el.className='desk-sprite'; el.dataset.obj=name;
   el.innerHTML=spriteHTML(name)+'<button type="button" class="sprite-hit" aria-label="'+SPRITES[name].label+'"></button>';
   host.appendChild(el); spriteEls[name]=el; const hit=el.querySelector('button');hit.ariaLabel=SPRITES[name].label.split('，')[0];hit.onclick=e=>{e.stopPropagation();openObject(name)};
  }
  const deskEl=document.getElementById('desk');
  if(deskEl&&!document.getElementById('deskTimerChip')){
   const chip=document.createElement('button'); chip.type='button'; chip.id='deskTimerChip';
   chip.setAttribute('aria-label','专注计时中，轻点打开蜡烛');
   chip.addEventListener('click',()=>openObject('candle'));
   deskEl.appendChild(chip);
  }
  const rail=document.querySelector('.desk-rail');
  if(rail&&!document.getElementById('deskLayoutReset')){
   const b=document.createElement('button'); b.type='button'; b.id='deskLayoutReset';
   b.setAttribute('aria-label','恢复默认摆法'); b.title='恢复默认摆法';
   b.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M4 10a8 8 0 1 1 2 6"/><path d="M4 16v-6h6"/></svg>';
   b.addEventListener('click',e=>{e.stopPropagation();const s=ensureState();if(!s)return;
    s.deskLayout[mode()]={};save();syncSprites();toast('桌子摆回原来的样子了。')});
   rail.appendChild(b);
  }
  syncSprites();
 }
 function syncSprites(){
  const s=ensureState(); if(!s)return;
  const m=mode();
  for(const [name,el] of Object.entries(spriteEls)){
   if(name==='rabbit'&&el.querySelector('.bunny'))continue;const p=layoutOf(name),w=p.w;
   el.hidden=p.bin!=null;
   el.style.transform='translate(-50%,-50%) rotate('+p.angle+'deg)';
   el.style.transformOrigin='50% 96%';
   el.style.setProperty('--cast',clamp((p.x-layoutOf('lamp').x)*35,-14,14)+'%');
   el.style.setProperty('--warm',s.lampOn?Math.max(0,1-Math.abs(p.x-layoutOf('lamp').x)*4):0);
   el.style.left=(p.x*100)+'%'; el.style.top=(p.y*100)+'%'; el.style.width=(w*100)+'%';
   el.style.zIndex=String(2+Math.round((p.foot-.63)*180));
   const img=el.querySelector('img');
   const src=name==='tea'?CUP_SPRITE[s.cupKind]||CUP_SPRITE.cream
    :name==='plant'?PLANT_SPRITE[s.plantKind]||PLANT_SPRITE.hydrangea:SPRITES[name].img;
   if(img&&!img.src.endsWith(src))img.src=src;
   // 热区跟随新位置（昼夜共用同一位置）
   const cfg=m==='mobile'?window.DESK_MOBILE_CONFIG?.hotspots:window.DESK_HOTSPOTS;
   if(cfg?.[name]){cfg[name].x=p.x;cfg[name].y=p.y}
   const hit=document.querySelector('#hotspots [data-panel="'+name+'"]');
   if(hit){hit.style.left=(p.x*100)+'%';hit.style.top=(p.y*100)+'%';hit.style.pointerEvents='none'}
   if(name==='lamp')el.classList.toggle('on',!!s.lampOn);
   if(name==='candle')el.classList.toggle('lit',!!s.timer);
   if(name==='cd')el.classList.toggle('playing',(bridge()?.audioPlaying()||[]).length>0);
   if(name==='tea'){
    el.classList.toggle('hot',isHot(s));
    el.classList.toggle('steam-strong',DRINKS[s.drinkKind]?.steam==='steam-strong');
    const liq=el.querySelector('.sprite-liquid'),pos=CUP_SPRITE_LIQUID[s.cupKind]||CUP_SPRITE_LIQUID.cream;
    if(liq){liq.style.left=pos.x+'%';liq.style.top=pos.y+'%';liq.style.width=pos.w+'%';liq.style.aspectRatio='3.4';
     liq.style.background=s.drinkState==='ready'?DRINKS[s.drinkKind].liquid:'rgba(240,228,205,.85)';
     liq.style.opacity=s.drinkState==='ready'?1:0}
    const steam=el.querySelector('.sprite-steam');
    if(steam){steam.style.left=pos.x+'%';steam.style.top=(pos.y-2)+'%'}
   }
   if(name==='plant'){
    const stage=growthStage(s,s.plantKind);
    img.style.transform='scale('+(0.84+stage*0.08)+')'; img.style.transformOrigin='50% 92%';
   }
   if(name==='calendar'){
    const box=el.querySelector('.sprite-cal-text'),near=nearestEvent(s),now=new Date();
    const px=Math.max(44,el.clientWidth||60);
    if(box){box.style.fontSize=Math.max(7,px*.115)+'px';
     box.innerHTML=near?'<b>'+(near.days===0?'就是今天':'还有 '+near.days+' 天')+'</b><span>'+esc(near.ev.name)+'</span>'
      :'<b>'+(now.getMonth()+1)+' 月 '+now.getDate()+' 日</b><span>纪念日</span>'}
   }
   if(name==='bookshelf'){
    const box=el.querySelector('.sprite-books');
    if(box){const rows=[[.40],[.64],[.88]];const books=s.books||[];
     box.innerHTML=rows.map((r,ri)=>'<span class="srow" style="bottom:'+(100-r[0]*100)+'%">'+
      books.filter((_,i)=>Math.min(2,Math.floor(i/6))===ri).slice(0,7).map(b=>'<i class="sbook" style="width:11%;height:'+(52+((b.title?.length||3)%4)*9)+'px;max-height:22px;background:'+BOOK_COLORS[(b.color||0)%BOOK_COLORS.length]+'"></i>').join('')+'</span>').join('')}
   }
  }
  // 特效跟随
  const setFx=(id,name,dy=0)=>{const fx=document.getElementById(id);if(!fx)return;const p=layoutOf(name);
   fx.style.left=(p.x*100)+'%';fx.style.top=((p.y+dy)*100)+'%'};
  setFx('candleEffect','candle',-.045); setFx('teaEffect','tea',-.03); setFx('plantEffect','plant',-.02);
  const chip=document.getElementById('deskTimerChip');
  if(chip){const t=s.timer;
   if(t&&t.end>Date.now()){const secs=Math.ceil((t.end-Date.now())/1000);
    chip.innerHTML='<small>专注</small>'+String(Math.floor(secs/60)).padStart(2,'0')+':'+String(secs%60).padStart(2,'0');
    chip.classList.add('show')}
   else chip.classList.remove('show')}
  const reset=document.getElementById('deskLayoutReset');
  if(reset)reset.classList.toggle('show',Object.keys(s.deskLayout[m]||{}).length>0);
 }
 function openObject(name){bridge()?.setPanel(name)}
 let lastLampTap=0;
 function tapObject(name){
  const s=ensureState(); if(!s)return;
  if(name==='lamp'){
   const now=Date.now();
   if(now-lastLampTap<380){lastLampTap=0;openObject('lamp');return}
   lastLampTap=now; s.lampOn=!s.lampOn; save(); syncSprites();
   toast(s.lampOn?'台灯亮了。连点两下可以看近景。':'台灯关了，只剩窗外的光。');
   return;
  }
  openObject(name);
 }
 function attachDrag(el,name){
  const hit=el.querySelector('.sprite-hit')||el;
  let d=null;
  hit.addEventListener('pointerdown',e=>{
   if(e.button!==0&&e.pointerType==='mouse')return;
   const p=layoutOf(name);
   d={id:e.pointerId,x:e.clientX,y:e.clientY,original:p,startPan:bridge().pan,ox:p.x,oy:p.foot,moved:false,lifted:false,time:Date.now()};
   d.timer=setTimeout(()=>{
    if(!d||d.moved)return;
    d.lifted=true; el.classList.add('lifting'); bridge()?.cancelPan();
    try{hit.setPointerCapture(d.id)}catch{}
    edit(name);
   },360);
  });
  hit.addEventListener('pointermove',e=>{
   if(!d||e.pointerId!==d.id)return;
   const dx=e.clientX-d.x,dy=e.clientY-d.y;
   if(!d.lifted&&Math.hypot(dx,dy)>9){d.moved=true;clearTimeout(d.timer);return}
   if(!d.lifted)return;
   e.preventDefault();
   const world=document.getElementById('world'),rect=world.getBoundingClientRect();
   const s=ensureState(),m=mode();
   const slide=Math.max(0,rect.width-innerWidth);
   if(slide)bridge().movePan(bridge().pan+(e.clientX<36?-12:e.clientX>innerWidth-36?12:0)/slide);
   s.deskLayout[m][name]=fit(name,{...d.original,x:d.ox+(dx+slide*(bridge().pan-d.startPan))/rect.width,foot:d.oy+dy/rect.height});
   syncSprites();
  });
  const end=(e,cancel=false)=>{
   if(!d||e.pointerId!==d.id)return;
   clearTimeout(d.timer); const was=d; d=null;
   el.classList.remove('lifting');
   if(was.lifted){if(cancel)st().deskLayout[mode()][name]=was.original; save();syncSprites();return}
   if(cancel||was.moved)return;
   if(Date.now()-was.time<600)tapObject(name);
  };
  hit.addEventListener('pointerup',e=>end(e));
  hit.addEventListener('pointercancel',e=>end(e,true));
  hit.addEventListener('click',e=>{e.stopPropagation();e.preventDefault()});
  hit.addEventListener('keydown',e=>{
   if(e.key==='Enter'||e.key===' '){e.preventDefault();tapObject(name);return}
   const step={ArrowLeft:[-.012,0],ArrowRight:[.012,0],ArrowUp:[0,-.012],ArrowDown:[0,.012]}[e.key];
   if(step){e.preventDefault();e.stopPropagation();const s=ensureState(),m=mode(),p=layoutOf(name);
    s.deskLayout[m][name]=fit(name,{...p,x:p.x+step[0],foot:p.foot+step[1]});
    save();syncSprites()}
  });
 }

 /* ---------- 台灯近景 ---------- */
 function lampView(c){
  const on=!!c.state.lampOn;
  return '<div class="obj-layout v4-view"><figure class="v4-figure"><div class="v4-stage '+(on?'lamp-on':'')+'">'
   +'<img class="v4-photo" src="assets/v3-lamp.webp" alt="桌上的黄铜台灯，暖色灯罩">'
   +'<span class="v4-lamp-glow"></span>'
   +'<button type="button" class="v4-lamp-switch" data-act="objLampToggle" aria-label="'+(on?'关掉台灯':'打开台灯')+'" aria-pressed="'+on+'"></button>'
   +'</div><figcaption class="v4-caption">'+(on?'灯亮着，桌面被暖光罩住。轻点灯罩关掉。':'灯关着，只剩窗外的光。轻点灯罩打开。')+'</figcaption></figure></div>';
 }

 /* ---------- 台历：纪念日与倒数日 ---------- */
 let calCursor=null,calSelected=todayStr(),calFlip='';
 function eventDays(ev,today=todayStr()){
  if(!ev.yearly)return dayDiff(ev.date,today);
  const near=nearestEvent({calendarEvents:[ev]}); return near?near.days:0;
 }
 function calendarView(c){
  const s=c.state,today=todayStr();
  if(!calCursor){const n=new Date();calCursor={y:n.getFullYear(),m:n.getMonth()}}
  const {y,m}=calCursor,first=new Date(y,m,1),startDow=(first.getDay()+6)%7;
  const daysIn=new Date(y,m+1,0).getDate(),prevDays=new Date(y,m,0).getDate();
  const evOn=ds=>(s.calendarEvents||[]).filter(ev=>ev.yearly?ev.date.slice(5)===ds.slice(5):ev.date===ds);
  let cells='';
  for(let i=0;i<42;i++){
   const dnum=i-startDow+1; let ds,other=false,label;
   if(dnum<1){label=prevDays+dnum;ds=todayStr(new Date(y,m-1,label));other=true}
   else if(dnum>daysIn){label=dnum-daysIn;ds=todayStr(new Date(y,m+1,label));other=true}
   else{label=dnum;ds=todayStr(new Date(y,m,label))}
   cells+='<button type="button" data-act="objCalDay" data-day="'+ds+'" aria-label="'+ds+(evOn(ds).length?'，有纪念日':'')+'" class="'+(other?'other ':'')+(ds===today?'today ':'')+(ds===calSelected?'selected':'')+'">'+label+(evOn(ds).length?'<i></i>':'')+'</button>';
  }
  const near=nearestEvent(s);
  const sorted=[...(s.calendarEvents||[])].sort((a,b)=>eventDays(a)-eventDays(b));
  const dayEvents=evOn(calSelected);
  return '<div class="obj-layout v4-view"><figure class="v4-figure"><div class="v4-stage">'
   +'<img class="v4-photo" src="assets/v3-calendar.webp" alt="木桌上的纸质台历">'
   +'<div class="v4-cal-paper"><div class="v4-cal-head"><button type="button" data-act="objCalMonth" data-dir="-1" aria-label="上一个月">‹</button><b>'+y+' 年 '+(m+1)+' 月</b><button type="button" data-act="objCalMonth" data-dir="1" aria-label="下一个月">›</button></div>'
   +'<div class="v4-cal-count">'+(near?(near.days===0?'今天是「'+esc(near.ev.name)+'」':'「'+esc(near.ev.name)+'」还有 '+near.days+' 天'):'把重要的日子，写在这本台历上')+'</div>'
   +'<div class="v4-cal-week"><span>一</span><span>二</span><span>三</span><span>四</span><span>五</span><span>六</span><span>日</span></div>'
   +'<div class="v4-cal-grid '+calFlip+'">'+cells+'</div></div></div>'
   +(near?'<small class="v4-caption">'+esc(near.ev.name)+(near.days===0?' · 就是今天':' · 还有 '+near.days+' 天')+'</small>':'')+'<form class="v4-cal-form" data-v4form="calendar"><input type="text" name="name" maxlength="24" placeholder="纪念日的名字" aria-label="纪念日名字" required>'
   +'<input type="date" name="date" value="'+calSelected+'" aria-label="纪念日日期" required>'
   +'<label class="yearly"><input type="checkbox" name="yearly"> 每年重复</label>'
   +'<button type="submit">写上台历</button></form>'
   +'<figcaption class="v4-caption">'+(dayEvents.length?calSelected+'：'+dayEvents.map(ev=>esc(ev.name)).join('、'):'点一个日期，再把那天的事写下来。')+'</figcaption>'
   +(sorted.length?'<div class="v4-event-list">'+sorted.map(ev=>{const dd=eventDays(ev);
      return '<div class="v4-event"><div><b>'+esc(ev.name)+'</b><br><small>'+esc(ev.date)+(ev.yearly?' · 每年':'')+'</small></div><span class="days">'+(dd===0?'就是今天':dd>0?'还有 '+dd+' 天':'已经 '+(-dd)+' 天')+'</span><button type="button" data-act="objCalDelete" data-id="'+ev.id+'" aria-label="删掉'+esc(ev.name)+'">×</button></div>'}).join('')+'</div>':'')
   +'</figure></div>';
 }

 /* ---------- 书架 ---------- */
 let bookOpen=null,bookAdding=false,pulledBook=null;
 function shelfRows(books){
  const rows=[[],[],[]]; books.forEach((b,i)=>rows[Math.min(2,Math.floor(i/6))].push({...b,index:i})); return rows;
 }
 function bookshelfView(c){
  const s=c.state,books=s.books||[];
  const rowBottom=[59,41,24];
  const rows=shelfRows(books).map((row,ri)=>'<div class="v4-shelf-row" style="bottom:'+rowBottom[ri]+'%">'
   +row.map(b=>'<div class="v4-spine '+(pulledBook===b.id?'pulled':'')+'" role="button" tabindex="0" data-book="'+b.id+'" data-index="'+b.index+'" aria-label="抽出《'+esc(b.title)+'》" style="width:'+(9+((b.title?.length||3)%4)*1.6)+'%;height:'+(15+((b.title?.length||3)%3)*1.8)+'dvh;max-height:92px;background:linear-gradient(90deg,'+BOOK_COLORS[(b.color||0)%BOOK_COLORS.length]+','+BOOK_COLORS[(b.color||0)%BOOK_COLORS.length]+'dd)"><span>'+esc(b.title)+'</span></div>').join('')
   +'</div>').join('');
  const open=books.find(b=>b.id===bookOpen);
  const overlay=bookAdding
   ?'<form class="v4-book-open" data-v4form="book"><h3>放一本新书</h3><div class="v4-book-sub">写 下 书 名 与 摘 抄</div><input type="text" name="title" maxlength="24" placeholder="书名" aria-label="书名" required><textarea name="note" maxlength="2000" placeholder="摘抄或笔记，慢慢写……" aria-label="摘抄或笔记"></textarea><div class="row"><button type="submit" class="primary">放上书架</button><button type="button" data-act="objBookAddCancel">先不放了</button></div></form>'
   :open?'<div class="v4-book-open"><h3>'+esc(open.title)+'</h3><div class="v4-book-sub">摘 抄 · 笔 记</div><textarea id="v4BookNote" maxlength="2000" aria-label="摘抄或笔记" placeholder="把喜欢的句子留在这里……">'+esc(open.note||'')+'</textarea><div class="row"><button type="button" class="primary" data-act="objBookSave" data-id="'+open.id+'">保存</button><button type="button" data-act="objBookClose">放回书架</button><button type="button" data-act="objBookDelete" data-id="'+open.id+'">取下这本书</button></div></div>':'';
  return '<div class="obj-layout v4-view"><figure class="v4-figure"><div class="v4-stage">'
   +'<img class="v4-photo" src="assets/v3-bookshelf.webp" alt="木桌旁的胡桃木小书架">'
   +'<div class="v4-shelf-books">'+rows+'</div>'+overlay+'</div>'
   +'<div class="v4-chips"><button type="button" data-act="objBookAdd">＋ 放一本自己的书</button></div>'
   +'<figcaption class="v4-caption">轻点书脊抽出一本，长按书脊拖动换位置。</figcaption></figure></div>';
 }

 /* ---------- 饮品选择与自己泡 ---------- */
 const BREW={
  tea:[{prop:'leaves',label:'放茶叶',hint:'轻点茶叶，放进杯里。',fx:'falling'},
       {prop:'kettle',label:'注水',hint:'按住水壶，慢慢注水。',fx:'pour'},
       {prop:'spoon',label:'等茶叶舒展',hint:'轻点勺子，轻轻拨一拨，看茶叶舒展。',fx:'stir'}],
  coffee:[{prop:'grinder',label:'磨豆',hint:'轻点磨豆机，听豆子碎开的声音。',fx:'falling-beans'},
       {prop:'kettle',label:'注水手冲',hint:'按住水壶，绕着圈慢慢注水。',fx:'pour'},
       {prop:'spoon',label:'搅拌',hint:'轻点勺子，搅一搅。',fx:'stir'}],
  latte:[{prop:'grinder',label:'咖啡底',hint:'轻点磨豆机，先备好咖啡底。',fx:'falling-beans'},
       {prop:'pitcher',label:'打奶泡',hint:'轻点奶缸，打出细腻奶泡。',fx:'foam'},
       {prop:'pitcher',label:'拉花',hint:'再点奶缸，慢慢倒出拉花。',fx:'pour-foam'}],
  cocoa:[{prop:'spoon',label:'放可可',hint:'轻点勺子，放一勺可可。',fx:'falling-beans'},
       {prop:'kettle',label:'注热水',hint:'按住水壶，注入热水。',fx:'pour'},
       {prop:'spoon',label:'搅拌',hint:'轻点勺子，搅到顺滑。',fx:'stir'}]
 };
 const PROP_IMG={kettle:'assets/prop-kettle.webp',grinder:'assets/prop-grinder.webp',pitcher:'assets/prop-pitcher.webp',spoon:'assets/prop-spoon.webp',leaves:'assets/prop-leaves.webp',beans:'assets/prop-beans.webp'};
 const PROP_W={kettle:26,grinder:20,pitcher:20,spoon:24,leaves:22};
 let brewStep=-1,brewWorking=false;
 function teaView(c){
  const s=c.state,drink=DRINKS[s.drinkKind]||DRINKS.tea,cup=CUPS[s.cupKind]||CUPS.cream;
  const ready=s.drinkState==='ready',hot=isHot(s),brewing=brewStep>=0;
  const steps=BREW[s.drinkKind]||BREW.tea;
  const props=[...new Set(steps.map(x=>x.prop))];
  const cur=brewing?steps[Math.min(brewStep,steps.length-1)]:null;
  const liquidBg=ready||brewing?drink.liquid:'rgba(238,226,200,.9)';
  const liquidScale=brewing?0.55+0.45*(brewStep/steps.length):1;
  const tint=s.cupKind==='glass'&&cup.tint&&(ready||brewing)
   ?'<span class="v4-cup-tint" style="left:'+cup.tint.x+'%;top:'+(cup.tint.y-cup.tint.h/2)+'%;width:'+cup.tint.w+'%;height:'+cup.tint.h+'%;background:'+(s.drinkKind==='coffee'?'rgba(60,32,14,.55)':s.drinkKind==='cocoa'?'rgba(80,44,22,.5)':s.drinkKind==='latte'?'rgba(190,150,105,.5)':'transparent')+'"></span>':'';
  return '<div class="obj-layout v4-view"><figure class="v4-figure"><div class="v4-stage '+(hot?'hot ':'')+(drink.steam)+' '+(s.drinkKind==='latte'&&(ready||brewStep>=2)?'foamy':'')+'">'
   +'<img class="v4-photo" src="'+cup.photo+'" alt="'+cup.name+'，'+drink.name+'">'
   +tint
   +'<span class="v4-liquid" style="left:'+cup.liquid.x+'%;top:'+cup.liquid.y+'%;width:'+cup.liquid.w+'%;aspect-ratio:3.1;background:'+liquidBg+';transform:translate(-50%,-50%) scale('+liquidScale+');opacity:'+(ready||brewing?1:0)+'"></span>'
   +'<span class="v4-foam" style="left:'+cup.liquid.x+'%;top:'+cup.liquid.y+'%;width:'+(cup.liquid.w*.92)+'% ;aspect-ratio:3.1"></span>'
   +'<span class="v4-brew-steam" style="left:'+cup.steam.x+'%;top:'+cup.steam.y+'%"><i></i><i></i><i></i></span>'
   +'<span class="v4-pour-stream" style="left:'+(cup.liquid.x+7)+'%;top:'+(cup.liquid.y-34)+'%;height:34%"></span>'
   +'<span class="v4-falling" style="left:'+(cup.liquid.x-6)+'%;top:'+(cup.liquid.y-16)+'%">'+[0,1,2,3,4,5].map(i=>'<i style="left:'+(i*13)+'px;animation-delay:'+(i*.13)+'s"></i>').join('')+'</span>'
   +'<img class="v4-stir-spoon" src="'+PROP_IMG.spoon+'" alt="" style="left:'+(cup.liquid.x-4)+'%;top:'+(cup.liquid.y-24)+'%">'
   +'<div class="v4-chips top" role="group" aria-label="选饮品">'+Object.entries(DRINKS).map(([k,d])=>'<button type="button" data-act="objDrinkKind" data-kind="'+k+'" aria-pressed="'+(s.drinkKind===k)+'" class="'+(s.drinkKind===k?'current':'')+'">'+d.name+'</button>').join('')+'</div>'
   +'<div class="v4-chips second" role="group" aria-label="选杯子">'+Object.entries(CUPS).map(([k,d])=>'<button type="button" data-act="objCupKind" data-kind="'+k+'" aria-pressed="'+(s.cupKind===k)+'" class="'+(s.cupKind===k?'current':'')+'">'+d.name.replace('陶瓷杯','').replace('精致','')+'</button>').join('')+'</div>'
   +(brewing?'<div class="v4-props">'+props.map(p=>'<button type="button" class="v4-prop '+(cur.prop===p?'active':'dim')+'" data-brew-prop="'+p+'" style="width:'+(PROP_W[p]||22)+'%" aria-label="'+steps.find(x=>x.prop===p).label+'"><img src="'+PROP_IMG[p]+'" alt=""><small>'+steps.find(x=>x.prop===p).label+'</small></button>').join('')+'</div>':'')
   +'</div>'
   +(brewing?'<div class="v4-brew-dots">'+steps.map((_,i)=>'<i class="'+(i<brewStep?'done':i===brewStep?'now':'')+'"></i>').join('')+'</div>':'')
   +'<figcaption class="v4-caption">'+(brewing?cur.hint:ready?(hot?drink.name+'还热着，热气慢慢散。':drink.name+'放凉了一点。')+'全景桌上也是这一杯。':s.drinkState==='drunk'?'喝完了。想再来一杯，自己慢慢泡。':'选好饮品和杯子，自己泡一杯。')+'</figcaption>'
   +'<div class="v4-chips">'
   +(ready?'<button type="button" data-act="objDrinkFinish">喝掉</button><button type="button" data-act="objBrewStart">再泡一杯</button>'
     :brewing?'<button type="button" data-act="objBrewCancel">先不泡了</button>'
     :'<button type="button" data-act="objBrewStart">自己泡'+drink.name+'</button>')
   +'<button type="button" data-act="objBrewSound" aria-pressed="'+!!s.brewSound+'">泡制声音 '+(s.brewSound?'开':'关')+'</button>'
   +'</div></figure></div>';
 }
 function brewAdvance(c,prop){
  const s=c.state,steps=BREW[s.drinkKind]||BREW.tea,cur=steps[brewStep];
  if(!cur||cur.prop!==prop||brewWorking)return;
  brewWorking=true;
  const root=c.root,stage=root.querySelector('.v4-stage');
  const btn=root.querySelector('[data-brew-prop="'+prop+'"]'); btn?.classList.add('working');
  let soundStarted=false;
  if(s.brewSound&&cur.fx.startsWith('pour')&&!(c.soundApi?.playing()||[]).length){c.soundApi.play(['rain']);soundStarted=true}
  if(cur.fx.startsWith('pour'))root.querySelector('.v4-pour-stream')?.classList.add('on');
  if(cur.fx.startsWith('falling')){const f=root.querySelector('.v4-falling');if(f){f.classList.toggle('beans',cur.fx==='falling-beans');f.classList.add('on')}}
  if(cur.fx==='stir')root.querySelector('.v4-stir-spoon')?.classList.add('on');
  if(cur.fx==='foam'||cur.fx==='pour-foam')stage?.classList.add('foamy');
  setTimeout(()=>{
   if(soundStarted)c.soundApi.pause();
   brewWorking=false; brewStep++;
   if(brewStep>=steps.length){
    brewStep=-1; s.drinkState='ready'; s.drinkAt=Date.now(); s.teaAt=s.drinkAt; c.save(); syncSprites();
    c.toast(DRINKS[s.drinkKind].name+'泡好了，热气正慢慢升起来。');
   }
   c.refresh();
  },1250);
 }

 /* ---------- 盆栽浇水生长 ---------- */
 const PLANTS={hydrangea:'绣球',pothos:'绿萝',succulent:'多肉',daisy:'小雏菊'};
 const PLANT_PHOTO={hydrangea:'assets/plant-hydrangea.webp',pothos:'assets/plant-pothos.webp',succulent:'assets/plant-succulent.webp',daisy:'assets/plant-daisy.webp'};
 function plantRecord(s,kind){
  s.plantWater=s.plantWater||{};
  if(!s.plantWater[kind])s.plantWater[kind]={day:'',count:0,total:0};
  const r=s.plantWater[kind];
  if(r.day!==todayStr()){r.day=todayStr();r.count=0}
  return r;
 }
 function growthStage(s,kind){
  const total=s.plantWater?.[kind]?.total||0;
  return total>=18?3:total>=9?2:total>=3?1:0;
 }
 const STAGE_NAMES=['小芽','小株','茂盛','开花'];
 function plantView(c){
  const s=c.state,kind=s.plantKind||'hydrangea',r=plantRecord(s,kind),stage=growthStage(s,kind);
  const full=r.count>=3;
  return '<div class="obj-layout v4-view"><figure class="v4-figure"><div class="v4-stage v4-plant-stage" style="--grow:'+(0.86+stage*.07)+'">'
   +'<img class="v4-plant-img" src="'+PLANT_PHOTO[kind]+'" alt="窗边的'+PLANTS[kind]+'盆栽" style="transform:scale('+(0.86+stage*.07)+')">'
   +'<span class="v4-water-drops" style="left:38%;top:30%">'+[0,1,2,3,4,5,6].map(i=>'<i style="left:'+(i*17)+'px;animation-delay:'+(i*.11)+'s"></i>').join('')+'</span>'
   +'<button type="button" class="v4-prop v4-kettle-btn" id="v4WaterBtn" '+(full?'disabled':'')+' aria-label="'+(full?'今天已经浇满三次':'长按水壶浇水')+'"><img src="'+PROP_IMG.kettle+'" alt=""><small>'+(full?'今天喝饱了':'长按浇水')+'</small></button>'
   +'</div>'
   +'<div class="v4-water-meter" aria-label="今天浇了 '+r.count+' 次，最多三次">今天 '+[0,1,2].map(i=>'<i class="'+(i<r.count?'full':'')+'"></i>').join('')+' '+r.count+' / 3</div>'
   +'<figcaption class="v4-caption" id="plantReply">'+PLANTS[kind]+' · '+STAGE_NAMES[stage]+'阶段，累计浇水 '+r.total+' 次。'+(full?'今天喝饱了，明天再来。':'长按水壶，水珠落进土里。没浇也不会枯，慢慢长。')+'</figcaption>'
   +'<div class="v4-plant-picker" role="group" aria-label="换一盆植物" style="display:flex;gap:10px;justify-content:center">'+Object.entries(PLANTS).map(([k,n])=>'<button type="button" data-act="objPlantKind" data-kind="'+k+'" aria-pressed="'+(k===kind)+'" aria-label="换成'+n+'" class="'+(k===kind?'current':'')+'" style="width:62px;flex:0 0 62px;min-width:0;padding:0"><img src="'+PLANT_PHOTO[k]+'" alt="" style="width:100%;height:50px;object-fit:cover;display:block"><span>'+n+'</span></button>').join('')+'</div>'
   +'</figure></div>';
 }
 let watering=false;
 function doWater(c){
  const s=c.state,kind=s.plantKind||'hydrangea',r=plantRecord(s,kind);
  if(watering||r.count>=3)return;
  watering=true;
  const stage=c.root.querySelector('.v4-plant-stage'),btn=c.root.querySelector('#v4WaterBtn');
  stage?.classList.add('shaking'); btn?.classList.add('pouring');
  c.root.querySelector('.v4-water-drops')?.classList.add('on');
  setTimeout(()=>{
   const before=growthStage(s,kind);
   r.count++; r.total++; s.waterAt=Date.now(); s.waterCount=(s.waterCount||0)+1; c.save();
   watering=false; syncSprites(); c.refresh();
   const after=growthStage(s,kind);
   c.toast(r.count>=3?'今天喝饱了，明天再浇。':after>before?PLANTS[kind]+'长大了，进入'+STAGE_NAMES[after]+'阶段。':'叶子上落了几滴水，今天第 '+r.count+' 次。');
  },1050);
 }

 /* ---------- 注册视图与动作 ---------- */
 views.lamp=lampView; views.calendar=calendarView; views.bookshelf=bookshelfView;
 views.tea=teaView; views.plant=plantView;
 window.DeskObjectEnter=name=>{priorEnter?.(name);brewStep=-1;bookOpen=null;bookAdding=false;pulledBook=null;
  if(name==='calendar'){calSelected=todayStr();const n=new Date();calCursor={y:n.getFullYear(),m:n.getMonth()}}};
 window.DeskObjectAction=c=>{
  const a=c.action,s=c.state;
  if(a==='objLampToggle'){s.lampOn=!s.lampOn;c.save();syncSprites();c.refresh();return true}
  if(a==='objCalMonth'){const dir=Number(c.dataset.dir)||1;calFlip=dir>0?'flip-next':'flip-prev';
   let {y,m}=calCursor;m+=dir;if(m<0){m=11;y--}if(m>11){m=0;y++}calCursor={y,m};c.refresh();
   setTimeout(()=>calFlip='',600);return true}
  if(a==='objCalDay'){calSelected=c.dataset.day;const d=parseDay(calSelected);
   calCursor={y:d.getFullYear(),m:d.getMonth()};c.refresh();return true}
  if(a==='objCalDelete'){s.calendarEvents=(s.calendarEvents||[]).filter(ev=>ev.id!==c.dataset.id);
   c.save();syncSprites();c.refresh();c.toast('这一天从台历上取下来了。');return true}
  if(a==='objBookAdd'){bookAdding=true;bookOpen=null;c.refresh();return true}
  if(a==='objBookAddCancel'){bookAdding=false;c.refresh();return true}
  if(a==='objBookClose'){bookOpen=null;pulledBook=null;c.refresh();return true}
  if(a==='objBookSave'){const b=(s.books||[]).find(x=>x.id===c.dataset.id);
   if(b){b.note=c.root.querySelector('#v4BookNote')?.value||'';c.save();c.toast('摘抄留在这本书里了。')}return true}
  if(a==='objBookDelete'){s.books=(s.books||[]).filter(x=>x.id!==c.dataset.id);
   bookOpen=null;pulledBook=null;c.save();syncSprites();c.refresh();c.toast('这本书从书架上取下来了。');return true}
  if(a==='objDrinkKind'){if(DRINKS[c.dataset.kind]&&s.drinkKind!==c.dataset.kind){
    s.drinkKind=c.dataset.kind;s.drinkState='empty';s.drinkAt=null;brewStep=-1;c.save();syncSprites();c.refresh()}return true}
  if(a==='objCupKind'){if(CUPS[c.dataset.kind]&&s.cupKind!==c.dataset.kind){
    s.cupKind=c.dataset.kind;c.save();syncSprites();c.refresh();c.toast('换上了'+CUPS[s.cupKind].name+'，桌上也是这一只。')}return true}
  if(a==='objBrewStart'){brewStep=0;s.drinkState='empty';s.drinkAt=null;c.save();syncSprites();c.refresh();return true}
  if(a==='objBrewCancel'){brewStep=-1;c.refresh();return true}
  if(a==='objBrewSound'){s.brewSound=!s.brewSound;c.save();c.refresh();
   c.toast(s.brewSound?'泡制时会有轻轻的水声。':'泡制声音关了。');return true}
  if(a==='objDrinkFinish'){s.drinkState='drunk';s.drinkAt=null;c.save();syncSprites();c.refresh();
   c.toast('喝完了，杯子安静地留在桌上。');return true}
  if(a==='objPlantKind'){const k=c.dataset.kind;
   if(PLANTS[k]&&s.plantKind!==k){s.plantKind=k;plantRecord(s,k);c.save();syncSprites();c.refresh();
    c.toast('换上了'+PLANTS[k]+'，它的生长进度单独记着。')}return true}
  if(a==='water'){doWater(c);return true}
  return priorAction?.(c)||false;
 };
 document.addEventListener('submit',e=>{
  const form=e.target.closest?.('[data-v4form]'); if(!form)return;
  e.preventDefault(); const s=ensureState(); if(!s)return;
  const d=new FormData(form),kind=form.dataset.v4form;
  if(kind==='calendar'){
   const name=String(d.get('name')||'').trim().slice(0,24),date=String(d.get('date')||'');
   if(!name||!/^\d{4}-\d{2}-\d{2}$/.test(date)){toast('写个名字，再选一天。');return}
   s.calendarEvents.push({id:Date.now().toString(36)+Math.random().toString(36).slice(2,7),name,date,yearly:!!d.get('yearly')});
   calSelected=date;const dt=parseDay(date);calCursor={y:dt.getFullYear(),m:dt.getMonth()};
   save();syncSprites();bridge()?.setPanel('calendar');
   const near=nearestEvent(s);
   toast(near&&near.ev.name===name?(near.days===0?'就是今天，写上台历了。':'写上台历了，还有 '+near.days+' 天。'):'写上台历了。');
  }
  if(kind==='book'){
   const title=String(d.get('title')||'').trim().slice(0,24),note=String(d.get('note')||'').slice(0,2000);
   if(!title){toast('先写下书名。');return}
   s.books.push({id:Date.now().toString(36)+Math.random().toString(36).slice(2,7),title,note,color:(s.books.length)%BOOK_COLORS.length});
   bookAdding=false;save();syncSprites();bridge()?.setPanel('bookshelf');toast('《'+title+'》放上书架了。');
  }
 },true);
 window.DeskObjectMounted=c=>{
  priorMounted?.(c);
  if(c.name==='tea'){
   c.root.querySelectorAll('[data-brew-prop]').forEach(btn=>{
    let holdTimer=null;
    btn.addEventListener('pointerdown',e=>{e.preventDefault();
     holdTimer=setTimeout(()=>brewAdvance(c,btn.dataset.brewProp),420)});
    btn.addEventListener('pointerup',()=>{clearTimeout(holdTimer);brewAdvance(c,btn.dataset.brewProp)});
    btn.addEventListener('pointercancel',()=>clearTimeout(holdTimer));
    btn.addEventListener('click',e=>{e.preventDefault();brewAdvance(c,btn.dataset.brewProp)});
   });
  }
  if(c.name==='plant'){
   const btn=c.root.querySelector('#v4WaterBtn');
   if(btn&&!btn.disabled){
    let holdTimer=null;
    btn.addEventListener('pointerdown',e=>{e.preventDefault();
     holdTimer=setTimeout(()=>doWater(c),420)});
    btn.addEventListener('pointerup',()=>{clearTimeout(holdTimer);doWater(c)});
    btn.addEventListener('pointercancel',()=>clearTimeout(holdTimer));
    btn.addEventListener('click',e=>{e.preventDefault();doWater(c)});
   }
  }
  if(c.name==='bookshelf'){
   c.root.querySelectorAll('.v4-spine').forEach(spine=>{
    let d=null;
    spine.addEventListener('pointerdown',e=>{
     d={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false,lifted:false};
     d.timer=setTimeout(()=>{if(d&&!d.moved){d.lifted=true;spine.classList.add('dragging-book');
      try{spine.setPointerCapture(d.id)}catch{}}},340);
    });
    spine.addEventListener('pointermove',e=>{
     if(!d||e.pointerId!==d.id)return;
     const dx=e.clientX-d.x,dy=e.clientY-d.y;
     if(!d.lifted&&Math.hypot(dx,dy)>9){d.moved=true;clearTimeout(d.timer);return}
     if(d.lifted){e.preventDefault();spine.style.transform='translate('+dx+'px,'+dy+'px) rotate(-2deg)'}
    });
    const end=(e,cancel=false)=>{
     if(!d||e.pointerId!==d.id)return;
     clearTimeout(d.timer);const was=d;d=null;spine.classList.remove('dragging-book');spine.style.transform='';
     const s=c.state,books=s.books||[],from=Number(spine.dataset.index);
     if(was.lifted&&!cancel){
      const spines=[...c.root.querySelectorAll('.v4-spine')];
      let target=from,best=1e9;
      spines.forEach(sp=>{const r=sp.getBoundingClientRect();
       const dist=Math.hypot(e.clientX-(r.left+r.width/2),e.clientY-(r.top+r.height/2));
       if(dist<best){best=dist;target=Number(sp.dataset.index)}});
      if(target!==from&&books[from]){const [moved]=books.splice(from,1);books.splice(target,0,moved);
       c.save();syncSprites();c.toast('书换了个位置。')}
      c.refresh();return;
     }
     if(cancel||was.moved)return;
     pulledBook=spine.dataset.book;c.refresh();
     setTimeout(()=>{bookOpen=spine.dataset.book;c.refresh()},430);
    };
    spine.addEventListener('pointerup',e=>end(e));
    spine.addEventListener('pointercancel',e=>end(e,true));
    spine.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();
     bookOpen=spine.dataset.book;c.refresh()}});
   });
  }
 };
 const bar=document.createElement('div');
 bar.id='arrange';bar.hidden=true;document.body.append(bar);
 function edit(name){
  bar.hidden=false;
  bar.innerHTML='<button data-k="scale" data-d="-.06">缩小</button><button data-k="scale" data-d=".06">放大</button><button data-k="angle" data-d="-3">左转</button><button data-k="angle" data-d="3">右转</button><button id="put">收纳</button><button>完成</button>';
  bar.onclick=e=>{
   const btn=e.target.closest('button');if(!btn)return;
   const p=layoutOf(name),k=btn.dataset.k;
   if(btn.id==='put'){
    bar.innerHTML='';
    st().drawerNames.forEach((title,i)=>{const b=document.createElement('button');b.textContent=title;b.dataset.bin=i;bar.append(b)});
    bar.insertAdjacentHTML('beforeend','<button>取消</button>');return
   }
   if(k)p[k]+=Number(btn.dataset.d);
   else{bar.hidden=true;if(!btn.hasAttribute('data-bin'))return;p.bin=Number(btn.dataset.bin)}
   st().deskLayout[mode()][name]=fit(name,p);save();syncSprites()
  }
 }
 document.addEventListener('pointerdown',e=>{if(!e.target.closest('#arrange,.sprite-hit'))bar.hidden=true},true);
 window.stowed=i=>Object.keys(base).filter(k=>layoutOf(k).bin===i).map(k=>'<article class="drawer-piece"><button class="piece-physical" data-unpack="'+k+'"><img width="54" height="62" style="object-fit:contain" src="'+spriteEls[k].querySelector('img').getAttribute('src')+'"><small>'+SPRITES[k].label.split('，')[0]+'</small></button></article>').join('');
 document.addEventListener('click',e=>{
  const k=e.target.closest('[data-unpack]')?.dataset.unpack;if(!Object.hasOwn(base,k))return;
  openObject(k);return;const p=layoutOf(k);delete p.bin;st().deskLayout[mode()][k]=p;save();syncSprites();bridge().closePanel();
  const width=document.getElementById('world').offsetWidth;
  if(width>innerWidth)bridge().movePan((p.x*width-innerWidth/2)/(width-innerWidth))
 },true);

 // app.js 在本模块之后执行，桥就绪后再建 sprite 层
 const init=()=>{if(bridge()&&document.getElementById('deskSprites')){buildSprites();
   setInterval(syncSprites,1200);}
  else setTimeout(init,60)};
 init();
 window.addEventListener('resize',()=>setTimeout(syncSprites,80));
})();
