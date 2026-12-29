'use strict';
/* Original tactile closeups. Chain the object's existing context and actions, so the
 * same timer, task, and work data remain the sole source of truth. */
(() => {
 const views=window.DeskObjectViews, priorEnter=window.DeskObjectEnter, priorAction=window.DeskObjectAction, priorMounted=window.DeskObjectMounted;
 if(!views)return;
 let screen='home',timerObserver=null;
 const old={tasks:views.tasks,works:views.works};
 const date=()=>new Intl.DateTimeFormat('zh-CN',{month:'long',day:'numeric',weekday:'short'}).format(new Date());
 const clock=()=>new Date().toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit',hour12:false});
 const icons={pairs:'<svg viewBox="0 0 24 24"><rect x="2" y="4" width="9" height="15" rx="2"/><rect x="14" y="4" width="8" height="15" rx="2"/></svg>', 
 game:'<svg viewBox="0 0 24 24"><path d="M8 8h8c2 0 3 1 4 4l.9 3.5a2.5 2.5 0 0 1-4 2.4l-2.6-2.5h-4.6L7 17.9a2.5 2.5 0 0 1-4-2.4L4 12c1-3 2-4 4-4Z"/><path d="M7 11v5m-2.5-2.5h5m6-1h.1m3 2h.1"/></svg>',
 chat:'<svg viewBox="0 0 24 24"><path d="M20 10.2c0 4.2-4 7.4-8.4 7.4h-1.5l-3.8 3 .4-4.8C4.4 14.5 3 12.7 3 10.2 3 6 6.7 3 11.6 3 16.3 3 20 6.1 20 10.2Z"/><path d="M8 10.5h.1m3.8 0h.1m3.8 0h.1"/></svg>',
 works:'<svg viewBox="0 0 24 24"><rect x="4" y="4" width="16" height="16" rx="2"/><path d="m4 16 5-5 3.4 3.4L16 10l4 5M15 8h.1"/></svg>'
 };
 const apps={pairs:['找同伴',''],game:['小游戏','一处还未布置的小游乐场。'],chat:['自言自语','一扇等待打开的对话窗。'],works:['小作品','']};
 const item=(key,dock=false)=>'<button type="button" data-act="objV3Screen" data-app="'+key+'" class="'+(dock?'v3-dock-icon':'v3-app')+' '+key+'" aria-label="'+apps[key][0]+'"><span class="v3-app-icon">'+icons[key]+'</span>'+(dock?'':'<span>'+apps[key][0]+'</span>')+'</button>';
 function computer(c){
  const desktop='<header class="v3-menu"><span>窗边</span><span class="v3-screen-date">'+date()+' · '+clock()+'</span></header><div class="v3-desktop-apps">'+['game','pairs','chat','works'].map(a=>item(a)).join('')+'</div><time class="v3-desktop-time">'+clock()+'<small>'+date()+'</small></time><nav class="v3-dock" aria-label="电脑应用栏">'+['game','pairs','chat','works'].map(a=>item(a,true)).join('')+'</nav>';
  const win=screen==='pairs'?'<section class="v3-screen-window stars"><header><button id="shuffle" type="button">重新洗牌</button><span id="pairHint">翻开两张相同的牌</span><button data-act="objV3Screen" data-app="home">×</button></header><div id="pairBoard"></div></section>':screen==='game'?'<section class="v3-screen-window stars"><header>连起星光 · 点亮相邻的星<button data-act="objV3Screen" data-app="home">×</button></header><div id="sky">'+Array.from({length:9},(_,i)=>'<button aria-label="星星'+(i+1)+'">✦</button>').join('')+'</div></section>':screen==='chat'?'<section class="v3-screen-window"><header>写给自己<button data-act="objV3Screen" data-app="home">×</button></header><textarea id="selfNote" placeholder="此刻想说的话…"></textarea></section>':'';
  return '<div class="obj-layout computer-view v3-computer"><div class="monitor-stage v3-monitor"><div class="monitor-frame"><div class="monitor-display">'+desktop+win+'</div><span class="monitor-led"></span></div><div class="monitor-neck"></div><div class="monitor-foot"></div><div class="keyboard" aria-hidden="true"><div></div></div></div></div>';
 }
 function timer(c){
  const burning=!!c.state.timer, action=burning?'stopTimer':'startTimer';
  return '<div class="obj-layout v3-focus-view"><div class="v3-focus-stage '+(burning?'burning':'')+'"><figure class="v3-candle-photo"><div class="v3-photo-frame"><img class="v3-focus-image" src="assets/v3-focus-empty.webp" alt="窗边的玻璃杯香薰蜡烛"><span class="v3-wax"></span><div class="v3-ambient-glow"></div><button type="button" class="v3-candle-target" data-act="'+action+'" aria-label="'+(burning?'吹灭蜡烛':'点燃蜡烛')+'"><span class="v3-timer-track" id="timerCandle"><span class="v3-candle-flame"></span></span></button><div class="v3-focus-clock" id="timerRead">--:--</div><span class="v3-focus-caption">'+(burning?'这一刻只属于你':'轻点蜡烛，点燃这一段')+'</span></div></figure><div class="v3-focus-options"><div class="obj-duration">'+[5,15,25,45,60].map(n=>'<button type="button" data-act="duration" data-min="'+n+'" '+(burning?'disabled':'')+' class="'+(n===c.duration?'selected':'')+'">'+n+'<small> 分</small></button>').join('')+'</div><button class="v3-focus-ritual" data-act="'+action+'">'+(burning?'吹灭':'点燃')+'</button><details class="focus-record"><summary>专注记录</summary>'+(c.state.focus.length?c.state.focus.slice(0,8).map(r=>'<div>'+c.esc(String(r.day).replaceAll('-',' / '))+'　'+Math.round(r.seconds/60)+' 分钟'+(r.complete?'':' · 已结束')+'</div>').join(''):'<div>等一段安静的时间。</div>')+'</details></div></div></div>';
 }
 function rabbit(c){
  return '<div class="obj-layout v3-rabbit-view"><figure class="v3-rabbit-figure"><button type="button" class="v3-rabbit-touch" data-act="patRabbit" aria-label="摸摸小灰灰的耳朵"><img src="assets/hop0.webp" alt="坐在暖色木桌上的灰兔玩偶，两只耳朵软软垂下"><span class="v3-rabbit-ear" aria-hidden="true"></span><span class="v3-rabbit-caress" aria-hidden="true"></span></button><figcaption id="rabbitReply">它安静地陪着你。</figcaption></figure></div>';
 }
 function tea(c){
  const hot=!!c.state.teaAt&&Date.now()-c.state.teaAt<180000;
  return '<div class="obj-layout v3-tea-view"><figure class="v3-tea-figure"><button type="button" id="paperCup" class="v3-tea-touch '+(hot?'hot':'')+'" data-act="pourTea" aria-label="倒一杯热茶"><img src="assets/v3-tea.webp" alt="窗边木桌上的奶油白陶瓷茶杯，茶汤冒着热气"><span class="tea-steam" aria-hidden="true"><i></i><i></i><i></i></span></button><figcaption id="teaText">'+(hot?'热气慢慢散去。':'轻点茶杯，倒一杯热茶。')+'</figcaption></figure></div>';
 }

 const cdDiscs=[['rain','雨声'],['fire','壁炉'],['pages','翻书'],['wind','夜风']];
 const cdSelected=c=>{const raw=Array.isArray(c.state.cdDiscs)?c.state.cdDiscs.filter(k=>cdDiscs.some(d=>d[0]===k)):[];return raw.length?raw:['rain']};
 let cdAngle=0,cdPlayingSince=null;
 function cd(c){
  const selected=cdSelected(c),playing=(c.soundApi?.playing()||[]).length>0;
  if(playing&&!cdPlayingSince)cdPlayingSince=Date.now();
  if(!playing&&cdPlayingSince){cdAngle=(cdAngle+(Date.now()-cdPlayingSince)/10)%360;cdPlayingSince=null}
  const angle=cdAngle+(playing&&cdPlayingSince?(Date.now()-cdPlayingSince)/10:0);
  const vol=Math.max(0,Math.min(1,c.state.cdVolume??.7));
  const names=selected.map(k=>cdDiscs.find(d=>d[0]===k)[1]).join(' · ');
  return '<div class="obj-layout v3-cd-view"><figure class="v3-cd-figure"><div class="v3-cd-stage">'
   +'<img src="assets/v3-cd.webp" alt="胡桃木与黄铜的小 CD 机，银色唱片在圆形窗里">'
   +'<div class="v3-cd-disc '+(playing?'spinning':'')+'" style="--cd-angle:'+(angle%360).toFixed(1)+'deg" aria-hidden="true"><span class="v3-cd-label">'+c.esc(names)+'</span><i class="v3-cd-marker"></i></div>'
   +'<div class="v3-cd-discs" role="group" aria-label="选择碟片，可叠加">'+cdDiscs.map(d=>'<button type="button" data-act="objCdDisc" data-disc="'+d[0]+'" aria-pressed="'+selected.includes(d[0])+'" class="'+(selected.includes(d[0])?'current':'')+'">'+d[1]+'</button>').join('')+'</div>'
   +'<button type="button" class="v3-cd-btn v3-cd-prev" data-act="objCdStep" data-dir="-1" aria-label="上一张碟">⏮︎</button>'
   +'<button type="button" class="v3-cd-btn v3-cd-play" data-act="objCdPlay" aria-label="'+(playing?'暂停':'播放')+'" aria-pressed="'+playing+'">'+(playing?'❚❚':'▶︎')+'</button>'
   +'<button type="button" class="v3-cd-btn v3-cd-next" data-act="objCdStep" data-dir="1" aria-label="下一张碟">⏭︎</button>'
   +'<button type="button" class="v3-cd-btn v3-cd-vol-down" data-act="objCdVolume" data-dir="-1" aria-label="音量减小">−</button>'
   +'<span class="v3-cd-knob-dot" style="--knob:'+(-120+vol*240)+'deg" aria-hidden="true"></span>'
   +'<button type="button" class="v3-cd-btn v3-cd-vol-up" data-act="objCdVolume" data-dir="1" aria-label="音量增大">＋</button>'
   +'</div><figcaption>'+(playing?'正在放：'+c.esc(names):'碟已放好：'+c.esc(names)+'。轻点播放。')+'</figcaption></figure></div>';
 }
 const plantKinds=[['hydrangea','绣球','assets/plant-hydrangea.webp'],['pothos','绿萝','assets/plant-pothos.webp'],['succulent','多肉','assets/plant-succulent.webp'],['daisy','小雏菊','assets/plant-daisy.webp']];
 const plantKindOf=c=>plantKinds.find(k=>k[0]===c.state.plantKind)||plantKinds[0];
 function syncPlantOverlay(){return; // sprite layer owns the plant now
  const world=document.getElementById('world'),deskEl=document.getElementById('desk');
  if(!world)return;
  let kind='hydrangea';
  try{kind=JSON.parse(localStorage.getItem('windowside-desk-v1'))?.plantKind||'hydrangea'}catch{}
  let el=document.getElementById('plantSwap');
  if(kind==='hydrangea'){if(el)el.remove();return}
  const found=plantKinds.find(k=>k[0]===kind);if(!found)return;
  if(!el){el=document.createElement('div');el.id='plantSwap';el.setAttribute('aria-hidden','true');
   const hs=document.getElementById('hotspots');if(hs&&hs.parentNode===world)world.insertBefore(el,hs);else world.appendChild(el)}
  const mobile=deskEl&&deskEl.dataset.scene==='mobile';
  Object.assign(el.style,mobile?{left:'79.5%',top:'39%',width:'17%',height:'28%'}:{left:'80%',top:'30%',width:'15.5%',height:'36%'});
  el.style.backgroundImage="url('"+found[2]+"')";
 }
 function plant(c){
  const kind=plantKindOf(c),wet=!!c.state.waterAt&&Date.now()-c.state.waterAt<2400;
  return '<div class="obj-layout v3-plant-view"><figure class="v3-plant-figure"><button type="button" class="v3-plant-touch '+(wet?'watered':'')+'" data-act="water" aria-label="给'+kind[1]+'浇水"><img class="v3-plant-img grow" src="'+kind[2]+'" alt="窗边的'+kind[1]+'盆栽"><span class="watering-drops" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span></button><figcaption id="plantReply">'+(wet?'叶子上落了几滴水。':'轻点盆栽，给它一点水。')+(c.state.waterCount?'　浇水 '+c.state.waterCount+' 次':'')+'</figcaption><div class="v3-plant-picker" role="group" aria-label="换一盆植物">'+plantKinds.map(k=>'<button type="button" data-act="objPlantKind" data-kind="'+k[0]+'" aria-pressed="'+(k[0]===kind[0])+'" aria-label="换成'+k[1]+'" class="'+(k[0]===kind[0]?'current':'')+'"><img src="'+k[2]+'" alt=""><span>'+k[1]+'</span></button>').join('')+'</div></figure></div>';
 }
 let drawerIndex=0,drawerAdd=false,drawerItem=null;
 const drawerNamesOf=c=>Array.isArray(c.state.drawerNames)&&c.state.drawerNames.length===4?c.state.drawerNames:['第一个抽屉','第二个抽屉','第三个抽屉','第四个抽屉'];
 function migrateDrawerItems(c){
  const byType={'链接卡':0,'信':1,'贴纸':2,'糖果':2,'收藏小物':3};
  let changed=false;
  (c.state.drawer||[]).forEach(item=>{if(typeof item.drawer!=='number'){item.drawer=byType[item.type]??0;changed=true}});
  if(changed)c.save();
 }
 function drawer(c){
  migrateDrawerItems(c);
  const names=drawerNamesOf(c),name=names[drawerIndex]||'抽屉';
  const items=(c.state.drawer||[]).filter(item=>(item.drawer||0)===drawerIndex);
  const selected=items.find(item=>item.id===drawerItem);
  const piece=item=>{const i=['链接卡','信','贴纸','糖果','收藏小物'].indexOf(item.type);
   return '<article class="drawer-piece dp'+(i<0?0:i)+'"><button type="button" class="piece-physical" data-act="objDrawerView" data-id="'+item.id+'" aria-label="'+c.esc(item.type+'：'+item.title)+'"><i class="piece-mark"><b></b></i><span>'+c.esc(item.title)+'</span><small>'+c.esc(item.type)+'</small></button><button type="button" class="obj-small" data-act="removeDrawer" data-id="'+item.id+'" aria-label="移除 '+c.esc(item.title)+'">×</button></article>'};
  return '<div class="obj-layout drawer-view v3-drawer-view"><div class="v3-drawer-head"><input id="drawerNameInput" value="'+c.esc(name)+'" maxlength="12" aria-label="抽屉名字"><button type="button" class="obj-small" data-act="objDrawerRename">改名</button></div><div class="drawer-case drawer-open"><div class="drawer-tray"><div class="drawer-pieces">'+(window.stowed?.(drawerIndex)||'')+items.map(piece).join('')+'<article class="drawer-piece add-piece"><button data-act="objDrawerAdd" type="button" aria-label="放入小物" class="piece-physical"><span class="plus-mark">＋</span><small>放入小物</small></button></article></div>'
   +(selected?'<div class="drawer-inspect loose-paper"><strong>'+c.esc(selected.title)+'</strong><small>'+c.esc(selected.type)+'</small>'+(c.safeUrl(selected.detail)?'<a class="ink-action" target="_blank" rel="noopener noreferrer" href="'+c.esc(c.safeUrl(selected.detail))+'">打开链接</a>':'<p>'+c.esc(selected.detail||'')+'</p>')+'<button type="button" class="obj-small" data-act="objDrawerBack">放回去</button></div>'
   :drawerAdd?'<form class="drawer-add loose-paper" data-form="drawer"><select name="type" aria-label="物件类型"><option>链接卡</option><option>信</option><option>贴纸</option><option>糖果</option><option>收藏小物</option></select><input name="title" placeholder="小物的名字" required maxlength="80" aria-label="小物的名字"><input name="detail" placeholder="链接或备注（选填）" maxlength="1000" aria-label="链接或备注"><div class="paper-btns"><button class="ink-action" type="submit">放进'+c.esc(name)+'</button><button type="button" class="obj-small" data-act="objDrawerAdd">收起</button></div></form>'
   :(items.length||window.stowed?.(drawerIndex))?'':'<p class="obj-whisper ink">这个抽屉还空着，等你想好放什么。</p>')
   +'</div></div></div>';
 }
 views.computer=computer;views.candle=timer;views.rabbit=rabbit;views.tea=tea;views.cd=cd;views.plant=plant;views.drawer=drawer;views.drawer2=drawer;views.drawer3=drawer;views.drawer4=drawer;
 syncPlantOverlay();setInterval(syncPlantOverlay,1500);
 window.DeskObjectEnter=name=>{priorEnter?.(name);screen='home';drawerAdd=false;drawerItem=null;const di=['drawer','drawer2','drawer3','drawer4'].indexOf(name);if(di>=0){drawerIndex=di;window.__deskDrawerIndex=di}};
 window.DeskObjectAction=c=>{
  if(c.action==='objV3Screen'||c.action==='objScreen'){const a=c.dataset.app;if(a==='works')c.open('works');else{screen=['home','game','pairs','chat'].includes(a)?a:'home';c.refresh();if(screen==='pairs')window.startPairs();const note=document.querySelector('#selfNote');if(note){note.value=c.state.selfNote||'';note.oninput=()=>{c.state.selfNote=note.value;c.save()}}}return true}
  if(c.action==='patRabbit'&&c.name==='rabbit'){let touch=c.root.querySelector('.v3-rabbit-touch'),reply=c.root.querySelector('#rabbitReply');if(reply)reply.textContent='它的耳朵轻轻蹭了一下你的手。';if(touch){touch.querySelector("img").src="assets/hop1.webp";touch.classList.remove('petted');void touch.offsetWidth;touch.classList.add('petted')}return true}
  if(c.action==='objCdPlay'){const playing=(c.soundApi?.playing()||[]).length>0;if(playing)c.soundApi.pause();else c.soundApi.play(cdSelected(c));c.refresh();return true}
  if(c.action==='objCdDisc'){const k=c.dataset.disc;if(!cdDiscs.some(d=>d[0]===k))return true;let selected=cdSelected(c);selected=selected.includes(k)?selected.filter(x=>x!==k):[...selected,k];if(!selected.length)selected=[k];c.state.cdDiscs=selected;c.save();if((c.soundApi?.playing()||[]).length)c.soundApi.sync(selected);c.refresh();return true}
  if(c.action==='objCdStep'){const dir=Number(c.dataset.dir)||1,selected=cdSelected(c);const idx=cdDiscs.findIndex(d=>d[0]===selected[selected.length-1]);const next=cdDiscs[(idx+dir+cdDiscs.length)%cdDiscs.length][0];c.state.cdDiscs=[next];c.save();if((c.soundApi?.playing()||[]).length)c.soundApi.sync([next]);c.refresh();return true}
  if(c.action==='objCdVolume'){const dir=Number(c.dataset.dir)||1;const vol=Math.max(0,Math.min(1,Math.round(((c.state.cdVolume??.7)+dir*.1)*10)/10));c.soundApi.setMaster(vol);c.refresh();return true}
  if(c.action==='objPlantKind'){const k=plantKinds.find(x=>x[0]===c.dataset.kind);if(k&&c.state.plantKind!==k[0]){c.state.plantKind=k[0];c.save();c.refresh();syncPlantOverlay();c.toast('换上了'+k[1]+'。')}return true}
  if(c.action==='objDrawerAdd'){drawerAdd=!drawerAdd;drawerItem=null;c.refresh();return true}
  if(c.action==='objDrawerView'){drawerItem=c.dataset.id;drawerAdd=false;c.refresh();return true}
  if(c.action==='objDrawerBack'){drawerItem=null;c.refresh();return true}
  if(c.action==='objDrawerRename'){const input=c.root.querySelector('#drawerNameInput');const value=(input?.value||'').trim().slice(0,12);if(value){const names=[...drawerNamesOf(c)];names[drawerIndex]=value;c.state.drawerNames=names;c.save();c.refresh();c.toast('这个抽屉叫「'+value+'」。')}return true}
  return priorAction?.(c)||false;
 };
 function dragRope(c){
  const cards=[...c.root.querySelectorAll('.hung-card')];if(!cards.length)return;
  cards.forEach(card=>{
   const clip=card.querySelector('.wood-clip'),main=card.querySelector('[data-act="toggleTask"],[data-act="viewWork"]');
   if(!clip||!main)return;
   clip.setAttribute('title','轻拖夹子 · 移动纸片');
   clip.classList.add('v3-drag-clip');
   let d=null;
   clip.addEventListener('pointerdown',e=>{if(e.button!==0)return;d={x:e.clientX,y:e.clientY,id:e.pointerId,moved:false};clip.setPointerCapture?.(e.pointerId);card.classList.add('v3-grabbed');e.preventDefault()});
   clip.addEventListener('pointermove',e=>{if(!d)return;const dx=e.clientX-d.x,dy=e.clientY-d.y;if(Math.hypot(dx,dy)<8&&!d.moved)return;d.moved=true;card.style.setProperty('--drag-x',dx+'px');card.style.setProperty('--drag-y',dy+'px')});
   const end=(e,cancel=false)=>{if(!d)return;const p=d;d=null;card.classList.remove('v3-grabbed');card.style.removeProperty('--drag-x');card.style.removeProperty('--drag-y');if(cancel||!p.moved)return;
     if(c.name==='tasks'&&e.clientY-p.y>65){main.click();return}
     let target=cards.filter(x=>x!==card).map(x=>({x,r:x.getBoundingClientRect()})).find(({r})=>e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top-25&&e.clientY<=r.bottom+25)?.x;
     const id=main.dataset.id,to=target?.querySelector('[data-act="toggleTask"],[data-act="viewWork"]')?.dataset.id, arr=c.name==='tasks'?c.state.tasks:c.state.works;
     if(!id||!to||id===to)return;const from=arr.findIndex(x=>x.id===id),dest=arr.findIndex(x=>x.id===to);if(from<0||dest<0)return;arr.splice(dest,0,arr.splice(from,1)[0]);c.save();c.refresh();
   };
   clip.addEventListener('pointerup',e=>end(e));clip.addEventListener('pointercancel',e=>end(e,true));
  });
 }
 const priorSubmitted=window.DeskObjectSubmitted;
 window.DeskObjectSubmitted=kind=>{priorSubmitted?.(kind);if(kind==='drawer')drawerAdd=false};
 window.DeskObjectMounted=c=>{
  priorMounted?.(c);timerObserver?.disconnect();timerObserver=null;
  if(c.name==='tasks'||c.name==='works')dragRope(c);
 };
})();
