'use strict';
(() => {
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const stage=$('#stage'), world=$('#world'), desk=$('#desk'), sheet=$('#sheet'), objectSurface=$('#objectSurface');
const sceneControls=[$('#hotspots'),$('#taskPins'),$('#workPins'),$('.desk-rail')];
const sheetBody=$('#sheetBody'),objectBody=$('#objectBody');let body=sheetBody;
const desktopScene={hotspots:window.DESK_HOTSPOTS||{},effects:window.DESK_EFFECTS||window.DESK_HOTSPOTS||{},tags:window.DESK_TAGS||{tasks:[{x:.379,y:.434},{x:.447,y:.434},{x:.514,y:.434}],works:[{x:.045,y:.25},{x:.045,y:.409}]},ear:window.DESK_EAR||{x:.871,y:.674,w:.075,h:.11},ratio:window.DESK_SCENE_RATIO||3,dusk:'assets/lake.webp',night:'assets/lake.webp',rainTransform:{offset:0,scale:1}};
const mobileScene=window.DESK_MOBILE_CONFIG||null;
let sceneMode='desktop',sceneSpec=desktopScene,mobileAssets=null,mobileCheck=null;
let pos=desktopScene.hotspots,effects=desktopScene.effects,tags=desktopScene.tags,earBox=desktopScene.ear;
const isPhysical=name=>!!name&&!['sound','closeDay'].includes(name);
const key='windowside-desk-v1';
const localDate=(d=new Date())=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const id=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
const safeUrl=v=>{try{let u=new URL(v);return ['http:','https:'].includes(u.protocol)?u.href:''}catch{return ''}};
const fresh=()=>({version:1,day:localDate(),night:false,tasks:[],notes:{plan:'',list:'',excerpt:'',idea:''},quotes:[],letters:[],drawer:[],works:[],archive:[],focus:[],timer:null,waterCount:0,waterAt:null,teaAt:null,sound:{rain:.45,fire:.25,pages:.15,wind:.25},cdDiscs:['rain'],cdVolume:.7,closed:false,plantKind:'hydrangea',deskLayout:{mobile:{},desktop:{}},lampOn:true,calendarEvents:[],books:[{id:'seed-window',title:'窗边读物',note:'把喜欢的句子留在这里。',color:0},{id:'seed-slow',title:'慢慢读',note:'',color:1}],drinkKind:'tea',cupKind:'cream',drinkState:'empty',drinkAt:null,brewSound:false,plantWater:{},drawerNames:['第一个抽屉','第二个抽屉','第三个抽屉','第四个抽屉']});
let state=fresh(),storeError=false;
try{let loaded=JSON.parse(localStorage.getItem(key));if(loaded&&loaded.version===1) state={...state,...loaded,notes:{...state.notes,...loaded.notes},sound:{...state.sound,...loaded.sound}}}catch{}
function save(){
 try{localStorage.setItem(key,JSON.stringify(state));storeError=false;return true}
 catch(e){storeError=true;toast('空间可能已满，本次修改暂未保存。');return false}
}
const names={works:'作品绳',computer:'电脑',drawer:'第一个抽屉',drawer2:'第二个抽屉',drawer3:'第三个抽屉',drawer4:'第四个抽屉',candle:'专注一刻',notebook:'笔记本',excerpts:'摘抄本',tasks:'今日纸条',letter:'信',tea:'喝杯茶',plant:'盆栽',rabbit:'小灰灰',cd:'CD 机',lamp:'黄铜台灯',calendar:'台历',bookshelf:'书架'};
function archiveDay(day, manual=false){
 const currentTasks=state.tasks.map(t=>({...t}));
 if(currentTasks.length||manual){
  let entry=state.archive.find(a=>a.day===day);
  if(!entry){entry={id:id(),day,tasks:[],time:Date.now()};state.archive.unshift(entry)}
  const seen=new Set(entry.tasks.map(t=>t.id));
  entry.tasks.push(...currentTasks.filter(t=>!seen.has(t.id)));
 }
 state.tasks=[];state.closed=manual;
}
function rollover(today=localDate()){
 if(state.day!==today){archiveDay(state.day);state.day=today;state.closed=false;save();return true}
 return false;
}
rollover();
let panel=null,pan=.5,viewW=1,viewH=1,worldW=1,worldH=1,drag=null,blockClickUntil=0,toastTimer,tab='plan',workOpen=null,duration=25,expanded=false,returnTimer=null;
let naturalRatio=desktopScene.ratio;
function toast(text){const el=$('#toast');el.textContent=text;el.classList.add('visible');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('visible'),2300)}
function clock(){}
function theme(){desk.classList.toggle('night',!!state.night);$('#nightImage').setAttribute('aria-hidden',String(!state.night));}
function applyScene(){
 viewW=stage.clientWidth;viewH=stage.clientHeight;
 // Image always retains the original photographic aspect ratio, with no stretching.
 worldH=Math.max(viewH,viewW/naturalRatio);
 worldW=worldH*naturalRatio;
 Object.assign(world.style,{width:worldW+'px',height:worldH+'px'});
 const ear=$('#rabbitEffect');Object.assign(ear.style,{left:earBox.x*100+'%',top:earBox.y*100+'%',width:earBox.w*100+'%',height:earBox.h*100+'%',backgroundSize:worldW+'px '+worldH+'px',backgroundPosition:(-earBox.x*worldW)+'px '+(-earBox.y*worldH)+'px'});
 transformScene();
}
function transformScene(){
 if(stage.scrollLeft)stage.scrollLeft=0;if(stage.scrollTop)stage.scrollTop=0;
 const pFocus=panel&&pos[panel],targetWidth=viewW*(viewW<620?.94:.58);
 const scale=pFocus?Math.min(2.5,Math.max(viewW<620?1.48:1.65,targetWidth/(worldW*(pFocus.w||.1)))):1;
 let x=-(Math.max(0,worldW-viewW)*pan),y=-Math.min(worldH-viewH,Math.max((worldH-viewH)*.68,worldH*.86-viewH*.94));
 if(scale!==1){
  const p=pos[panel];
  x=viewW*.5-p.x*worldW*scale;
  y=viewH*.47-p.y*worldH*scale;
  x=Math.min(0,Math.max(viewW-worldW*scale,x));
  y=Math.min(0,Math.max(viewH-worldH*scale,y));
 }
 world.style.transform='translate3d('+x.toFixed(1)+'px,'+y.toFixed(1)+'px,0) scale('+scale+')';
 $('#panThumb').style.width=(100*viewW/worldW)+'%';
 $('#panThumb').style.left=(100*(1-viewW/worldW)*pan)+'%';
 $('#panTrack').setAttribute('aria-valuenow',String(Math.round(pan*100)));
}
function movePan(n){pan=Math.min(1,Math.max(0,n));transformScene()}
function locate(key,p){const el=$(key);if(el&&p)Object.assign(el.style,{left:(p.x*100)+'%',top:(p.y*100)+'%'})}
function setupHotspots(){
 const host=$('#hotspots');host.innerHTML='';
 Object.entries(pos).forEach(([name,p])=>{
  if(["lamp","tea","candle","plant","cd","rabbit","calendar","bookshelf"].includes(name))return;
  let hit=document.createElement('button');hit.type='button';hit.className='hotspot';hit.dataset.panel=name;hit.style.left=p.x*100+'%';hit.style.top=p.y*100+'%';if(p.w)hit.style.width=p.w*100+'%';if(p.h)hit.style.height=p.h*100+'%';hit.setAttribute('aria-label',names[name]||name);
  host.append(hit);
 });
 locate('#candleEffect',effects.candle);locate('#teaEffect',effects.tea);
 locate('#plantEffect',effects.plant);
}
function renderPins(){
 $('#taskPins').innerHTML=state.tasks.filter(t=>!t.done).slice(0,tags.tasks.length).map((t,i)=>'<button type="button" class="actual-tag" style="left:'+tags.tasks[i].x*100+'%;top:'+tags.tasks[i].y*100+'%" data-panel="tasks" aria-label="查看纸条：'+esc(t.text)+'"><span class="ink-mark"></span></button>').join('');
 $('#workPins').innerHTML=state.works.slice(0,tags.works.length).map((w,i)=>'<button type="button" class="actual-work" style="left:'+tags.works[i].x*100+'%;top:'+tags.works[i].y*100+'%" data-act="viewWork" data-id="'+w.id+'" aria-label="查看作品：'+esc(w.title)+'">'+(w.image?'<img src="'+esc(w.image)+'" alt="'+esc(w.title)+'">':'<span class="ink-mark"></span>')+'</button>').join('');
 $('#candleEffect').classList.toggle('on',!!state.timer);
 $('#teaEffect').classList.toggle('on',state.drinkState==='ready'&&!!state.drinkAt&&Date.now()-state.drinkAt<300000);
}
let revealTimer=null,returnPan=null;
function setPanel(name){
 if(!names[name]&&!['sound','closeDay'].includes(name))return;
 if(name==='sound'&&!Object.keys(audioNodes).length)audioOn('rain');
 const wasPhysical=isPhysical(panel);if(!panel)returnPan=pan;
 clearTimeout(returnTimer);clearTimeout(revealTimer);
 objectBody.scrollTop=0;panel=name;expanded=false;
 if(!wasPhysical&&/^drawer/.test(name)){
   const slot=document.createElement('div'),front=document.createElement('div'),p=pos[name]
   slot.className='pullSlot';slot.style.left=(p.x-.118)*100+'%';slot.innerHTML='<i></i>'
   front.style.backgroundPosition=(p.x-.118)/.764*100+'% 82.82%'
   slot.append(front);world.append(slot);setTimeout(()=>slot.remove(),1050)
 }workOpen=null;sheet.classList.remove('expanded');sceneControls.forEach(el=>{if(el)el.inert=true});
 desk.classList.add('focused');stage.classList.remove('dragging');
 if(pos[name]) pan=Math.min(1,Math.max(0,(pos[name].x*worldW-viewW/2)/Math.max(1,worldW-viewW)));
 if(isPhysical(name)){
  sheet.classList.remove('open');sheet.hidden=true;
  body=objectBody;
  objectSurface.hidden=false;objectSurface.dataset.object=name;objectSurface.setAttribute('aria-label',names[name]||name);
  if(window.DeskObjectEnter)window.DeskObjectEnter(name);
  objectSurface.classList.remove('open');desk.classList.remove('object-live');desk.classList.add('object-focus');
  renderPanel();transformScene();
  revealTimer=setTimeout(()=>{if(panel===name){objectSurface.classList.add('open');desk.classList.add('object-live')}},wasPhysical?160:/^drawer/.test(name)?520:340);
 }else{
  objectSurface.classList.remove('open');objectSurface.hidden=true;desk.classList.remove('object-focus','object-live');
  body=sheetBody;sheet.hidden=false;
  renderPanel();transformScene();requestAnimationFrame(()=>sheet.classList.add('open'));
  $('#sheetGrab').setAttribute('aria-expanded','false');
 }
}
function closePanel(){
 if(!panel)return;
 if(/^drawer/.test(panel))objectBody.querySelector('.tinStage .drawer-case')?.animate([{transform:'translateY(0)'},{transform:'translateY(-12%) scale(.88)',clipPath:'inset(0 0 75% 0)'}],{duration:330,fill:'forwards'})
 panel=null;expanded=false;clearTimeout(revealTimer);sceneControls.forEach(el=>{if(el)el.inert=false});
 sheet.classList.remove('open','expanded');objectSurface.classList.remove('open');desk.classList.remove('focused','object-focus','object-live');if(returnPan!==null){pan=returnPan;returnPan=null}transformScene();
 clearTimeout(returnTimer);returnTimer=setTimeout(()=>{if(!panel){sheet.hidden=true;objectSurface.hidden=true;body=sheetBody}},500);
}
function setExpanded(val){if(isPhysical(panel))return;expanded=val;sheet.classList.toggle('expanded',val);$('#sheetGrab').setAttribute('aria-expanded',String(val));transformScene()}
const head=(title,sub)=>{$('#sheetTitle').textContent=title;$('#sheetEyebrow').textContent=sub;if(panel&&isPhysical(panel))objectSurface.setAttribute('aria-label',title)}
const btn=(name,label,cls='action',extra='')=>'<button type="button" class="'+cls+'" data-act="'+name+'" '+extra+'>'+label+'</button>';
const empty=(txt='这里还是空的，慢慢填就好。')=>'<p class="quiet empty">'+txt+'</p>';
const formInput=(name,placeholder,type='text',attrs='')=>'<input type="'+type+'" name="'+name+'" placeholder="'+placeholder+'" '+attrs+'>';
const taskHTML=()=>state.tasks.length?state.tasks.map(t=>'<div class="paper">'+btn('toggleTask',t.done?'✓':'','pin-mark','data-id="'+t.id+'" aria-label="'+(t.done?'重新夹上':'取下完成')+'" aria-pressed="'+t.done+'"')+'<span class="'+(t.done?'done':'')+'">'+esc(t.text)+'</span>'+btn('removeTask','×','remove','data-id="'+t.id+'" aria-label="移除纸条"')+'</div>').join(''):empty('今天的挂绳上，等着新的纸条。');
function objectContext(extra={}){
 return {state,tab,duration,workOpen,esc,btn,safeUrl,taskHTML,empty,name:panel,panel,
  root:body,setTab:n=>{tab=n;renderPanel()},setPanel,open:setPanel,refresh:renderPanel,save,toast,close:closePanel,
  soundApi:{
   playing:()=>Object.keys(audioNodes),
   play:discs=>discs.forEach(k=>{if(!audioNodes[k])audioOn(k)}),
   pause:()=>Object.keys(audioNodes).forEach(audioOff),
   sync:discs=>{Object.keys(audioNodes).forEach(k=>{if(!discs.includes(k))audioOff(k)});discs.forEach(k=>{if(!audioNodes[k])audioOn(k)})},
   setMaster:v=>{state.cdVolume=Math.max(0,Math.min(1,v));save();Object.keys(audioNodes).forEach(k=>volume(k,state.sound[k]))}
  },
  setWork:id=>{workOpen=id;renderPanel()},renderPins,id,localDate,...extra};
}
function renderPanel(){
 if(!panel)return;
 const keepScroll=body.scrollTop;let html='';
 switch(panel){
 case 'candle':
  head('专注一刻','烛光慢慢燃着');
  html='<div class="timer-layout"><div class="timer-candle-box"><div class="timer-candle" id="timerCandle"><div class="flame"></div></div></div></div><div class="timer-read" id="timerRead"></div><p class="quiet center">不跟时间赛跑，只留一段安静给自己。</p><div class="duration">'+[5,15,25,45,60].map(n=>btn('duration',n+' 分钟',n===duration?'selected':'','data-min="'+n+'" '+(state.timer?'disabled':''))).join('')+'</div><div class="timer-controls">'+(state.timer?btn('stopTimer','吹灭蜡烛','action secondary'):btn('startTimer','点燃蜡烛'))+'</div><div class="focus-log"><strong>专注记录</strong>'+ (state.focus.length?state.focus.slice(0,6).map(r=>'<div>'+esc(r.day)+' · '+Math.round(r.seconds/60)+' 分钟'+(r.complete?' · 完整':' · 已结束')+'</div>').join(''):'<div>慢慢开始。</div>')+'</div>';
  break;
 case 'tasks':
  head('今日纸条','窗边的挂绳');
  html='<p class="quiet">写下一件想做的事。完成后，亲手取下它。</p><form class="row" data-form="task">'+formInput('text','今天想……','text','maxlength="120" required')+'<button class="action">夹上纸条</button></form><div class="list">'+taskHTML()+'</div><p class="quiet">已完成的纸条会在收桌时放进日期信封。</p>';break;
 case 'notebook':
  head('纸质笔记本','一页一页地写');
  html='<div class="tabs">'+[['plan','计划'],['list','清单'],['excerpt','摘抄'],['idea','灵感']].map(([k,n])=>btn('tab',n,k===tab?'active':'','data-tab="'+k+'"')).join('')+'</div><textarea id="noteText" class="notebook" rows="7" placeholder="从一行开始……">'+esc(state.notes[tab])+'</textarea><div class="row"><span class="save-note" id="noteSaved">自动保存于本机</span></div>'+ (tab==='list'?'<p class="quiet">想把某件事挂到窗边？从纸条区新增即可。</p>':'');break;
 case 'excerpts':
  head('摘抄本','纸页与夹花书签');
  html='<form data-form="quote"><label class="field"><textarea name="text" placeholder="抄下一句喜欢的话……" required maxlength="3000"></textarea></label><div class="row">'+formInput('from','出处 / 随手记','text','maxlength="150"')+'<button class="action">留在书页</button></div></form><div class="list">'+(state.quotes.length?state.quotes.map(q=>'<div class="quote">'+esc(q.text)+'<small>'+esc(q.from||q.day)+' · '+esc(q.day)+'</small>'+btn('removeQuote','移除','remove','data-id="'+q.id+'"')+'</div>').join(''):empty())+'</div>';break;
 case 'tea':
  head('喝杯热茶','放下手头的事一会儿');
  html='<div class="paper-cup '+(state.teaAt&&Date.now()-state.teaAt<180000?'hot':'')+'" id="paperCup"><div class="steam"><i></i><i></i><i></i></div></div><p class="quiet center" id="teaText">'+(state.teaAt&&Date.now()-state.teaAt<180000?'茶是热的。等热气慢慢散去。':'桌角有茶杯，给自己一个小小的休息。')+'</p><div class="center">'+btn('pourTea','倒一杯热茶')+'</div>';break;
 case 'rabbit':
  head('小灰灰','安静的桌角');
  html='<p class="quiet center">一只旧旧的灰色兔子，趴在桌角。它不催你，也不要求你做完什么。</p><div class="center">'+btn('patRabbit','摸摸耳朵')+'</div><p id="rabbitReply" class="quiet center" style="margin-top:16px">它轻轻趴着。</p>';break;
 case 'plant':
  head('窗边盆栽','听雨，也要喝水');
  html='<p class="quiet">'+(state.waterAt?'上一次浇水：'+new Date(state.waterAt).toLocaleDateString('zh-CN'):'还没浇过水。')+'　已浇水 '+state.waterCount+' 次。</p><div class="center">'+btn('water','浇一点水')+'</div><p class="quiet center" style="margin-top:18px" id="plantReply">叶子在窗边安静生长。</p>';break;
 case 'computer':
  head('窗边电脑','一扇通往其他世界的小窗');
  html='<div class="screen"><strong>WINDOWSIDE</strong><small>游戏与聊天入口 · 预览占位</small></div><p class="quiet" style="margin-top:14px">这版先留一台安静的电脑。今后可从这里打开小网页玩具和聊天区。</p>'+btn('showWorks','看看作品绳','action secondary');break;
 case 'drawer':case 'drawer2':case 'drawer3':case 'drawer4':
  head(state.drawerNames?.[['drawer','drawer2','drawer3','drawer4'].indexOf(panel)]||'木质抽屉','把小物件收纳起来');
  html='<form data-form="drawer"><div class="row"><select name="type" aria-label="物件类型"><option>链接卡</option><option>信</option><option>贴纸</option><option>糖果</option><option>收藏小物</option></select>'+formInput('title','小物的名字','text','required maxlength="80"')+'</div><label class="field">'+formInput('detail','链接或备注（选填）','text','maxlength="1000"')+'</label><button class="action secondary">放进抽屉</button></form><div class="woodbox" style="margin-top:16px"><div class="drawer-grid">'+(state.drawer.length?state.drawer.map(item=>'<div class="drawer-card"><span class="type">'+esc(item.type)+'</span><strong>'+esc(item.title)+'</strong>'+(safeUrl(item.detail)?'<a target="_blank" rel="noopener noreferrer" href="'+esc(safeUrl(item.detail))+'">打开链接</a>':'<p class="quiet">'+esc(item.detail)+'</p>')+btn('removeDrawer','×','remove','data-id="'+item.id+'" aria-label="移除收藏"')+'</div>').join(''):empty('抽屉里留出了位置。'))+'</div></div>';break;
 case 'letter':
  head('寄给未来的信','写信、装入信封');
  html='<form data-form="letter"><label class="field"><span>信封标题</span>'+formInput('title','给未来的自己','text','required maxlength="80"')+'</label><label class="field"><span>拆信日期</span><input name="date" type="date" value="'+state.day+'" min="'+state.day+'" required></label><textarea name="text" placeholder="见字如晤……" required maxlength="10000"></textarea><div style="margin-top:10px"><button class="action">封入信封</button></div></form><div class="list">'+(state.letters.length?state.letters.map(m=>'<article class="envelope"><strong>'+esc(m.title)+'</strong><span class="date">'+esc(m.date)+' 拆封</span><div class="row" style="margin-top:10px">'+(m.open?'<span class="seal">已拆封</span>':m.date<=state.day?btn('openLetter','拆开信封','action secondary','data-id="'+m.id+'"'):'<span class="seal">等到那一天再打开</span>')+btn('removeLetter','移除','remove','data-id="'+m.id+'"')+'</div>'+(m.open?'<div class="envelope-content">'+esc(m.text)+'</div>':'')+'</article>').join(''):empty())+'</div>';break;
 case 'works':
  if(workOpen){
   let w=state.works.find(x=>x.id===workOpen);if(!w){workOpen=null;return renderPanel()}
   head(w.title,'作品绳 · 正在欣赏');
   html=(w.image?'<img class="work-preview" src="'+esc(w.image)+'" alt="'+esc(w.title)+'">':'<p class="quiet">一张网页作品卡片。</p>')+(safeUrl(w.url)?'<a class="action" style="display:inline-block;text-decoration:none" href="'+esc(safeUrl(w.url))+'" target="_blank" rel="noopener noreferrer">打开作品</a> ':'')+btn('worksBack','回到作品绳','action secondary');break;
  }
  head('作品绳','挂上小小的创作');
  html='<p class="quiet">可以挂网页玩具、表情包或一张自己喜欢的图。</p><form data-form="work"><label class="field">'+formInput('title','作品名字','text','required maxlength="80"')+'</label><label class="field">'+formInput('url','网页链接（选填）','url')+'</label><label class="field"><span>或选一张图片（最多 2 MB）</span><input name="image" type="file" accept="image/png,image/jpeg,image/webp,image/gif"></label><button class="action secondary">挂到绳上</button></form><div class="works-grid" style="margin-top:14px">'+(state.works.length?state.works.map(w=>'<article class="work-card"><button data-act="viewWork" data-id="'+w.id+'">'+(w.image?'<img src="'+esc(w.image)+'" alt="'+esc(w.title)+'">':'<small>小网页</small>')+'<h3>'+esc(w.title)+'</h3></button>'+btn('removeWork','取下','remove','data-id="'+w.id+'"')+'</article>').join(''):empty('作品绳还没有纸片。'))+'</div>';break;
 case 'cd':
  head('CD 机','窗边的声音');
  html='<p class="quiet center">选一张碟，轻点播放。</p>';break;
 case 'sound':
  head('窗外的声音','只在你愿意听的时候');
  html='<p class="quiet">点击声音开启，可叠加四种环境声。默认静音。</p>'+[['rain','雨声'],['fire','壁炉'],['pages','翻页'],['wind','夜风']].map(([k,n])=>'<div class="sound-row"><span>'+n+'</span><input data-volume="'+k+'" aria-label="'+n+'音量" type="range" min="0" max="1" step=".01" value="'+state.sound[k]+'">'+btn('sound',audioNodes[k]?'关':'开','sound-toggle '+(audioNodes[k]?'on':''),'data-sound="'+k+'"')+'</div>').join('')+'<div style="margin-top:16px">'+btn('mute','安静下来','action secondary')+'</div>';break;
 case 'closeDay':
  head('收桌','把今天留在纸上');
  html='<div class="day-fold"><div class="folded-paper"><span>'+esc(state.day)+'</span><i></i><i></i><i></i><small>已完成 '+state.tasks.filter(t=>t.done).length+' 张 · 共 '+state.tasks.length+' 张</small></div><div class="day-envelope"><i class="day-flap"></i><i class="day-seal"></i></div></div><p class="quiet center">吹熄蜡烛，把今天的纸条放进日期信封。</p><div class="center">'+btn('archiveToday','封好今天的信封')+'</div><div style="margin-top:20px"><p class="quiet">过往的日期信封</p>'+(state.archive.length?state.archive.map(a=>'<details class="archive-group"><summary>'+esc(a.day)+' <small>· '+a.tasks.length+' 张纸条</small></summary>'+ (a.tasks.length?'<ul>'+a.tasks.map(t=>'<li>'+ (t.done?'已完成 · ':'未完成 · ')+esc(t.text)+'</li>').join('')+'</ul>': '<p class="quiet">安静的一天。</p>')+'</details>').join(''):empty('今天，或许就是第一封。'))+'</div><details class="backup-details"><summary>记录备份</summary><p class="quiet">文件仅保存于设备。可导出此页记录，再导入另一设备或版本。合并时保留本机已有记录。</p><div class="row">'+btn('exportDesk','导出 JSON','action secondary')+'<label class="backup-import">导入 JSON<input id="importDeskFile" type="file" accept="application/json,.json"></label></div></details>';break;
 }
 if(isPhysical(panel)&&window.DeskObjectViews?.[panel]){
  try{body.innerHTML=window.DeskObjectViews[panel](objectContext({panelHtml:html}))}
  catch(error){console.error('Object view error',panel,error);body.innerHTML=html}
 }else body.innerHTML=html;
 body.scrollTop=keepScroll;
 if(isPhysical(panel)&&window.DeskObjectMounted){try{window.DeskObjectMounted(objectContext({panelHtml:html}))}catch(e){console.error(e)}}
 if(panel==='candle')updateTimerDisplay();
}
function finishTimer(complete){
 if(!state.timer)return;let t=state.timer; const now=Date.now();
 state.focus.unshift({id:id(),day:localDate(new Date(t.start)),seconds:Math.max(0,Math.round((Math.min(now,t.end)-t.start)/1000)),complete:!!complete});
 state.lastWax=.24+.76*Math.max(0,Math.min(1,(t.end-now)/(t.end-t.start)));state.timer=null;save();renderPins();
 if(panel==='candle')renderPanel();
 if(complete)toast('这一段专注，已经好好记下了。');
}
function updateTimerDisplay(){
 const t=state.timer;
 const fill=t? .24+.76*Math.max(0,Math.min(1,(t.end-Date.now())/(t.end-t.start))):(state.lastWax??1)
 world.style.setProperty('--deskWax',fill)
 const timerRead=$('#timerRead');if(!timerRead)return;
 let ms=t?Math.max(0,t.end-Date.now()):duration*60000;
 let secs=Math.ceil(ms/1000), ratio=t?Math.max(0,Math.min(1,ms/(t.end-t.start))):1;
 timerRead.textContent=String(Math.floor(secs/60)).padStart(2,'0')+':'+String(secs%60).padStart(2,'0');
 const cand=$('#timerCandle');if(!cand)return;cand.closest('.v3-photo-frame')?.style.setProperty('--wax-ratio',fill);cand.style.height=(18+67*ratio)+'px';cand.classList.toggle('lit',!!t);
}
const audioNodes={};let audioCtx=null;
function masterVol(){return Math.max(0,Math.min(1,state.cdVolume??.7))}
function ensureAudio(){if(!audioCtx){const AC=window.AudioContext||window.webkitAudioContext;if(!AC)throw Error('unsupported');audioCtx=new AC()}if(audioCtx.state==='suspended')audioCtx.resume();return audioCtx}
function makeNoise(ctx,k){
 const len=ctx.sampleRate*4,buf=ctx.createBuffer(1,len,ctx.sampleRate),data=buf.getChannelData(0);let brown=0;
 for(let i=0;i<len;i++){const w=(Math.random()*2-1);brown=(brown+.025*w)/1.025;data[i]=k==='wind'?brown*3:k==='fire'?(brown*2+(Math.random()<.003?w*.4:0)):k==='pages'?w*.65:w*.6;}
 return buf;
}
function audioOn(k){
 try{const ctx=ensureAudio(),source=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain();
 source.buffer=makeNoise(ctx,k);source.loop=true;
 filter.type=k==='rain'?'lowpass':k==='fire'?'lowpass':k==='pages'?'bandpass':'lowpass';
 filter.frequency.value={rain:2400,fire:900,pages:1800,wind:410}[k];filter.Q.value=.35;
 gain.gain.value=0;source.connect(filter).connect(gain).connect(ctx.destination);source.start();
 gain.gain.linearRampToValueAtTime(state.sound[k]*masterVol()*({rain:.45,fire:.65,pages:.20,wind:.7}[k]),ctx.currentTime+.45);
 let interval=null;if(k==='pages'){gain.gain.setTargetAtTime(0,ctx.currentTime,.1);interval=setInterval(()=>{const now=ctx.currentTime;gain.gain.setTargetAtTime(state.sound[k]*masterVol()*.25,now,.1);gain.gain.setTargetAtTime(0,now+.65,.13)},5200)}
 audioNodes[k]={source,gain,interval,ctx,k};
 }catch{toast('这台设备暂时无法播放声音。')}
}
function audioOff(k){const n=audioNodes[k];if(!n)return;if(n.interval)clearInterval(n.interval);try{n.gain.gain.setTargetAtTime(0,n.ctx.currentTime,.06);n.source.stop(n.ctx.currentTime+.3)}catch{}delete audioNodes[k]}
function volume(k,v){state.sound[k]=v;save();const n=audioNodes[k];if(n&&k!=='pages')n.gain.gain.setTargetAtTime(v*masterVol()*({rain:.45,fire:.65,wind:.7}[k]),n.ctx.currentTime,.1)}
$('#sheetClose').onclick=closePanel;$('#backDesk').onclick=closePanel;$('#objectClose').onclick=closePanel;$('#objectBack').onclick=closePanel;
$('#sheetGrab').onclick=()=>setExpanded(!expanded);$('#sheetGrab').onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();setExpanded(!expanded)}};
let sheetTouch=null;
$('#sheetGrab').addEventListener('pointerdown',e=>{sheetTouch=e.clientY;$('#sheetGrab').setPointerCapture(e.pointerId)});
$('#sheetGrab').addEventListener('pointerup',e=>{if(sheetTouch===null)return;let d=e.clientY-sheetTouch;sheetTouch=null;if(Math.abs(d)<35)return;e.preventDefault();blockClickUntil=Date.now()+250; if(d<0)setExpanded(true);else if(expanded)setExpanded(false);else closePanel()});
$('#sheetGrab').addEventListener('click',e=>{if(Date.now()<blockClickUntil)e.stopImmediatePropagation()},true);
stage.addEventListener('pointerdown',e=>{
 if(panel||drag||e.button!==0||!e.isPrimary)return;
 drag={id:e.pointerId,x:e.clientX,y:e.clientY,last:e.clientX,lastTime:e.timeStamp,v:0,moved:false};
});
stage.addEventListener('pointermove',e=>{
 if(!drag||e.pointerId!==drag.id)return;
 let dx=e.clientX-drag.x,range=worldW-viewW;
 if(!drag.moved){
  if(range<1||Math.abs(dx)<7||Math.abs(dx)<Math.abs(e.clientY-drag.y))return;
  const matrix=new DOMMatrixReadOnly(getComputedStyle(world).transform);
  drag.pan=Math.min(1,Math.max(0,-matrix.m41/range));drag.moved=true;
  stage.setPointerCapture(e.pointerId);stage.classList.add('dragging')
 }
 const dt=Math.max(8,e.timeStamp-drag.lastTime);
 drag.v=.48*drag.v+.52*(e.clientX-drag.last)/dt;
 drag.last=e.clientX;drag.lastTime=e.timeStamp;
 movePan(drag.pan-dx/Math.max(1,range))
});
function stopDrag(e){
 if(!drag||drag.id!==e.pointerId)return;
 if(drag.moved){
  blockClickUntil=Date.now()+150;
  const speed=e.type==='pointercancel'||e.timeStamp-drag.lastTime>90?0:drag.v;
  const carry=Math.min(viewW*.51,Math.max(-viewW*.51,speed*135));
  void world.offsetWidth;stage.classList.remove('dragging');
  movePan(pan-carry/Math.max(1,worldW-viewW))
 }
 drag=null
}
stage.addEventListener('pointerup',stopDrag);stage.addEventListener('pointercancel',stopDrag);
stage.addEventListener('wheel',e=>{if(panel)return;e.preventDefault();movePan(pan+(Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY)/Math.max(1,worldW-viewW))},{passive:false});
document.addEventListener('click',e=>{
 if(Date.now()<blockClickUntil)return;
 let p=e.target.closest('[data-panel]');if(p){setPanel(p.dataset.panel);return}
 let panBtn=e.target.closest('[data-pan]');if(panBtn){movePan(Number(panBtn.dataset.pan));return}
 let a=e.target.closest('[data-act]');if(!a)return;
 const x=a.dataset, action=x.act, find=(arr)=>arr.find(t=>t.id===x.id);
 if(isPhysical(panel)&&window.DeskObjectAction){try{if(window.DeskObjectAction(objectContext({action,dataset:x,event:e,target:a})))return}catch(err){console.error(err)}}
 switch(action){
 case 'duration':duration=Number(x.min);renderPanel();return;
 case 'startTimer':state.timer={start:Date.now(),end:Date.now()+duration*60000,mins:duration};break;
 case 'stopTimer':finishTimer(false);toast('蜡烛吹灭了，这段专注已保存。');return;
 case 'toggleTask': {const t=find(state.tasks);if(t){t.done=!t.done;toast(t.done?'取下纸条。今天做得很好。':'又夹回挂绳了。')}}break;
 case 'removeTask':state.tasks=state.tasks.filter(v=>v.id!==x.id);break;
 case 'tab':tab=x.tab;renderPanel();return;
 case 'removeQuote':state.quotes=state.quotes.filter(v=>v.id!==x.id);break;
 case 'pourTea':state.drinkState='ready';state.drinkAt=Date.now();state.teaAt=state.drinkAt;toast('已经倒好。');break;
 case 'patRabbit': {const el=$('#rabbitReply');el.textContent='它的耳朵轻轻蹭了一下你的手。';pulse('#rabbitEffect');return}
 case 'water':state.waterAt=Date.now();state.waterCount++;pulse('#plantEffect');toast('叶子沾了几滴水。');break;
 case 'showWorks':setPanel('works');return;
 case 'removeDrawer':state.drawer=state.drawer.filter(v=>v.id!==x.id);break;
 case 'openLetter': {const m=find(state.letters);if(m&&m.date<=state.day)m.open=true;}break;
 case 'removeLetter':if(!__deskConfirm('移除这封信？'))return;state.letters=state.letters.filter(v=>v.id!==x.id);break;
 case 'viewWork':if(panel!=='works')setPanel('works');workOpen=x.id;renderPanel();return;
 case 'worksBack':workOpen=null;renderPanel();return;
 case 'removeWork':state.works=state.works.filter(v=>v.id!==x.id);break;
 case 'sound':audioNodes[x.sound]?audioOff(x.sound):audioOn(x.sound);renderPanel();return;
 case 'mute':Object.keys(audioNodes).forEach(audioOff);renderPanel();return;
 case 'archiveToday':
  if(state.timer)finishTimer(false);
  archiveDay(state.day,true);save();renderPins();
  $('.day-fold')?.classList.add('sealed');a.disabled=true;
  setTimeout(()=>{if(panel==='closeDay')closePanel();toast('今天已好好收藏起来。')},950);
  return;
 case 'exportDesk':exportBackup();return;
 default:return;
 }
 save();renderPins();renderPanel();
});
function exportBackup(){
 try{
  const payload={format:'windowside-desk',version:1,exportedAt:new Date().toISOString(),data:state};
  const url=URL.createObjectURL(new Blob([JSON.stringify(payload,null,2)],{type:'application/json'}));
  const a=document.createElement('a');a.href=url;a.download='窗边书桌-'+state.day+'.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1200);
  toast('备份文件已准备好。');
 }catch{toast('此设备未能创建下载文件。')}
}
const textLimit=(x,max)=>typeof x==='string'?x.slice(0,max):'';
const dateOK=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v);
const safeId=v=>typeof v==='string'&&/^[a-zA-Z0-9_-]{1,100}$/.test(v)?v:id();
function importRecord(v,kind){
 if(!v||typeof v!=='object')return null;
 const base={id:safeId(v.id),day:dateOK(v.day)?v.day:localDate()};
 switch(kind){
  case 'tasks': return {...base,text:textLimit(v.text,120),done:!!v.done};
  case 'quotes': return {...base,text:textLimit(v.text,3000),from:textLimit(v.from,150)};
  case 'letters':return {...base,title:textLimit(v.title,80),date:dateOK(v.date)?v.date:base.day,text:textLimit(v.text,10000),open:!!v.open&&v.date<=localDate()};
  case 'drawer':return {...base,type:['链接卡','信','贴纸','糖果','收藏小物'].includes(v.type)?v.type:'收藏小物',title:textLimit(v.title,80),detail:textLimit(v.detail,1000),drawer:Math.max(0,Math.min(3,Number(v.drawer)||0))};
  case 'works':return {...base,title:textLimit(v.title,80),url:safeUrl(v.url)||'',image:typeof v.image==='string'&&v.image.length<2900000&&/^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(v.image)?v.image:''};
  case 'focus':return {...base,seconds:Math.max(0,Math.min(86400,Math.round(Number(v.seconds)||0))),complete:!!v.complete};
  default:return null;
 }
}
function importBackup(parsed){
 const incoming=parsed?.format==='windowside-desk'&&parsed.version===1?parsed.data:parsed?.version===1?parsed:null;
 if(!incoming||!dateOK(incoming.day)||!Array.isArray(incoming.tasks)||!incoming.notes)throw Error('not_backup');

 const prior=state;state=JSON.parse(JSON.stringify(prior));
 state.tins??={}
 for(let j=0;j<4;j++){
  const list=incoming.tins?.[j];if(!Array.isArray(list))continue
  const dst=state.tins[j]??=[]
  const hash=o=>JSON.stringify([o.n,o.photo,o.x,o.y,o.r,o.w,o.note||''])
  const counts=new Map()
  for(const o of dst)counts.set(hash(o),(counts.get(hash(o))||0)+1)
  for(const raw of list.slice(0,500)){
   if(!raw||![raw.x,raw.y,raw.w,raw.r].every(Number.isFinite))continue
   const o={x:Math.min(99,Math.max(1,raw.x)),y:Math.min(99,Math.max(1,raw.y)),w:Math.min(42,Math.max(12,raw.w)),r:raw.r,note:textLimit(raw.note,90)}
   if(Number.isInteger(raw.n)&&raw.n>=0&&raw.n<13)o.n=raw.n
   else if(typeof raw.photo==='string'&&/^data:image\/(webp|png|jpeg);base64,[a-zA-Z0-9+/=]+$/.test(raw.photo))o.photo=raw.photo
   else continue
   const h=hash(o);if(counts.get(h)){counts.set(h,counts.get(h)-1);continue}
   dst.push(o)
  }
 }
 if(!state.selfNote)state.selfNote=textLimit(incoming.selfNote,50000)
 if(!state.pen&&['ink','moss','wine'].includes(incoming.pen))state.pen=incoming.pen
 if(!state.paper&&['lines','dots','plain'].includes(incoming.paper))state.paper=incoming.paper
 if(state.petalLight==null&&typeof incoming.petalLight==='boolean'){state.petalLight=incoming.petalLight}
 if(state.lastWax==null&&Number.isFinite(incoming.lastWax))state.lastWax=Math.max(.24,Math.min(1,incoming.lastWax))

 for(const kind of ['books','calendarEvents']){
  const seen=new Set(state[kind].map(x=>x.id));
  for(const it of (Array.isArray(incoming[kind])?incoming[kind]:[]).slice(0,500)){
   if(!it||typeof it!=='object')continue;
   const id=safeId(it.id);if(seen.has(id))continue;
   if(kind==='books'&&textLimit(it.title,24))state.books.push({id,title:textLimit(it.title,24),note:textLimit(it.note,10000),color:Math.abs(parseInt(it.color)||0)%8});
   if(kind==='calendarEvents'&&dateOK(it.date)&&textLimit(it.name,24))state.calendarEvents.push({id,date:it.date,name:textLimit(it.name,24),yearly:!!it.yearly});
   seen.add(id)
  }
 }
 for(const device of ['desktop','mobile']){
  const dest=state.deskLayout[device]??={};
  for(const k of ['lamp','cd','tea','calendar','rabbit','plant','bookshelf','candle']){
   const v=incoming.deskLayout?.[device]?.[k];
   if(!dest[k]?.foot&&Number.isFinite(v?.foot)&&Number.isFinite(v.x))
    dest[k]={x:v.x,foot:v.foot,scale:Number(v.scale)||1,angle:Number(v.angle)||0,bin:[0,1,2,3].includes(v.bin)?v.bin:null}
  }
 }
 for(const k of ['hydrangea','pothos','succulent','daisy']){
  const v=incoming.plantWater?.[k];
  if(dateOK(v?.day)&&Number.isInteger(v.total)&&v.total>(state.plantWater[k]?.total||0))
   state.plantWater[k]={day:v.day,total:v.total,count:Math.min(3,Math.max(0,parseInt(v.count)||0))}
 }
 state.drawerNames=state.drawerNames.map((v,i)=>v===fresh().drawerNames[i]?textLimit(incoming.drawerNames?.[i],12)||v:v);
 const merge=(dest,list,kind)=>{const seen=new Set(dest.map(x=>x.id));for(const raw of (Array.isArray(list)?list.slice(0,1500):[])){const r=importRecord(raw,kind);if(r&&!seen.has(r.id)){dest.push(r);seen.add(r.id)}}};
 for(const kind of ['quotes','letters','drawer','works','focus'])merge(state[kind],incoming[kind],kind);
 const notebookSanitize=window.DeskNotebookV3Sanitize;
 let omittedBookItems=false;
 if(notebookSanitize&&(incoming.bookV3||state.bookV3||['plan','list','excerpt','idea'].some(k=>state.notes[k]&&incoming.notes[k]&&state.notes[k]!==incoming.notes[k]))){
  const existing=!!state.bookV3, a=notebookSanitize(state.bookV3), b=notebookSanitize(incoming.bookV3);
  if(!existing&&incoming.bookV3){a.tabs=b.tabs;a.sound=b.sound}
  const mergePageMeta=(sourceKey,targetKey)=>{
   if(b.marks[sourceKey])a.marks[targetKey]=true;
   const old=a.decor[targetKey]||[],seen=new Set(old.map(v=>v.id));
   for(const d of b.decor[sourceKey]||[])if(!seen.has(d.id)){if(old.length>=12){omittedBookItems=true;continue}old.push(d);seen.add(d.id)}
   a.decor[targetKey]=old;
   if(b.pinned[sourceKey])a.pinned[targetKey]=[...new Set([...(a.pinned[targetKey]||[]),...b.pinned[sourceKey]])].slice(-250);
  };
  for(const k of ['plan','list','excerpt','idea']){
   let imported=textLimit(incoming.notes[k],50000),destination=k;
   if(imported&&state.notes[k]&&imported!==state.notes[k]){
    // Keep both versions of a conflicting first page instead of overwriting either.
    let i=a.pages[k].findIndex(p=>p.text===imported);
    if(i<0&&a.pages[k].length<18){a.pages[k].push({id:id(),text:imported});i=a.pages[k].length-1}
    if(i>=0)destination=k+':'+(i+1);else{omittedBookItems=true;destination=null}
   }else if(!state.notes[k])state.notes[k]=imported;
   if(destination)mergePageMeta(k,destination);
   for(let i=0;i<b.pages[k].length;i++){
    const p=b.pages[k][i];let n=a.pages[k].findIndex(v=>v.id===p.id&&v.text===p.text);
    let importedId=p.id;
    if(n<0&&a.pages[k].some(v=>v.id===p.id)){let hash=2166136261;for(const ch of p.id+'\0'+p.text)hash=Math.imul(hash^ch.charCodeAt(0),16777619);importedId='import-'+(hash>>>0).toString(36);let suffix=0;while(a.pages[k].some(v=>v.id===importedId&&v.text!==p.text)){suffix++;importedId='import-'+(hash>>>0).toString(36)+'-'+suffix}n=a.pages[k].findIndex(v=>v.id===importedId&&v.text===p.text)}
    if(n<0){if(a.pages[k].length>=18){omittedBookItems=true;continue}a.pages[k].push({...p,id:importedId});n=a.pages[k].length-1}
    mergePageMeta(k+':'+(i+1),k+':'+(n+1))
   }
  }
  state.bookV3=notebookSanitize(a)
 }else for(const tab of ['plan','list','excerpt','idea'])if(!state.notes[tab])state.notes[tab]=textLimit(incoming.notes[tab],50000);
 const mergeArchive=(day,list)=>{let entry=state.archive.find(a=>a.day===day);if(!entry){entry={id:id(),day,time:Date.now(),tasks:[]};state.archive.push(entry)}merge(entry.tasks,list,'tasks')};
 for(const arc of (Array.isArray(incoming.archive)?incoming.archive.slice(0,1000):[]))if(arc&&dateOK(arc.day))mergeArchive(arc.day,arc.tasks);
 if(incoming.day===state.day)merge(state.tasks,incoming.tasks,'tasks');else if(incoming.tasks.length)mergeArchive(incoming.day,incoming.tasks);
 state.archive.sort((a,b)=>b.day.localeCompare(a.day));
 state.focus.sort((a,b)=>b.day.localeCompare(a.day));
 if(Number.isFinite(incoming.waterCount))state.waterCount=Math.max(state.waterCount,Math.min(100000,Math.round(incoming.waterCount)));
 if(Number.isFinite(incoming.waterAt)&&incoming.waterAt<=Date.now())state.waterAt=Math.max(state.waterAt||0,incoming.waterAt);
 if(!save()){state=prior;toast('本机空间不足，未导入，原记录仍保留。');return false}
 window.dispatchEvent(new Event("deskrestore"));renderPins();renderPanel();toast(omittedBookItems?'记录已合并；部分手账内页数量已达上限，请保留原备份。':'记录已合并。');return true;
}
document.addEventListener('change',async e=>{
 const field=e.target;if(field.id!=='importDeskFile')return;
 const file=field.files?.[0];if(!file)return;
 if(file.size>16000000){toast('备份文件过大，请分开保留原文件。');field.value='';return}
 try{
 const data=JSON.parse(await file.text()),box=field.closest('details');
 box.querySelector('.confirm-merge')?.remove();
 const button=document.createElement('button');button.type='button';button.className='action confirm-merge';button.textContent='确认合并 · 保留本机记录';
 button.onclick=()=>{const before=state;try{importBackup(data)}catch{state=before;toast('备份格式有误，未导入。')}button.remove()};
 box.append(button);button.scrollIntoView({block:'nearest'})
 }catch{toast('无法识别这份书桌备份。')}finally{field.value=''}
});
function pulse(id){const el=$(id);el.classList.remove('on');void el.offsetWidth;el.classList.add('on');setTimeout(()=>el.classList.remove('on'),1500)}
$('#panTrack').onclick=e=>movePan((e.clientX-e.currentTarget.getBoundingClientRect().left)/e.currentTarget.clientWidth);
document.addEventListener('keydown',e=>{if(e.key==='Escape')closePanel();if(!panel&&['ArrowLeft','ArrowRight'].includes(e.key))movePan(pan+(e.key==='ArrowLeft'?-.11:.11))});
document.addEventListener('input',e=>{if(e.target.id==='noteText'){state.notes[tab]=e.target.value;save();if($('#noteSaved'))$('#noteSaved').textContent=storeError?'未保存：存储空间不足':'已自动保存 · '+new Date().toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit'})}if(e.target.dataset.volume)volume(e.target.dataset.volume,Number(e.target.value))});
document.addEventListener('focusin',e=>{if(panel&&!isPhysical(panel)&&e.target.matches('input,textarea,select')&&window.innerWidth<620)setExpanded(true)});
document.addEventListener('submit',async e=>{
 if(!e.target.dataset.form)return;e.preventDefault();const f=e.target,d=new FormData(f),kind=f.dataset.form, str=n=>String(d.get(n)||'').trim(),now=Date.now();
 let item={id:id(),day:state.day};let added=null,arr=null;
 if(kind==='task'){if(!str('text'))return;arr=state.tasks;added={...item,text:str('text'),done:false};state.closed=false}
 else if(kind==='quote'){if(!str('text'))return;arr=state.quotes;added={...item,text:str('text'),from:str('from')}}
 else if(kind==='drawer'){if(!str('title'))return;arr=state.drawer;added={...item,type:str('type'),title:str('title'),detail:str('detail'),drawer:window.__deskDrawerIndex||0}}
 else if(kind==='letter'){if(!str('text')||!str('title')||str('date')<state.day)return;arr=state.letters;added={...item,title:str('title'),date:str('date'),text:str('text'),open:false}}
 else if(kind==='work'){
  let file=d.get('image'),url=str('url'),image='';
  if(file&&file.size){if(file.size>2*1024*1024){toast('图片太大，请选择 2 MB 以内的图片。');return}
   if(!/^image\/(jpeg|png|webp|gif)$/.test(file.type)){toast('请选择 JPG、PNG、WEBP 或 GIF 图片。');return}
   image=await new Promise((resolve,reject)=>{let r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=reject;r.readAsDataURL(file)}).catch(()=>null);if(!image){toast('图片读取失败。');return}
  }
  if(url&&!safeUrl(url)){toast('请输入 http 或 https 网页链接。');return}
  if(!url&&!image){toast('请给作品添加链接或图片。');return}
  arr=state.works;added={...item,title:str('title'),url,image};
 }
 if(!arr||!added)return;arr.unshift(added);if(!save()){arr.shift();return}
 if(window.DeskObjectSubmitted&&isPhysical(panel))window.DeskObjectSubmitted(kind);renderPins();renderPanel();toast({task:'纸条夹上去了。',quote:'一句话，留在这里。',drawer:'小物已收好。',letter:'信封封好了。',work:'作品挂好了。'}[kind]||'已保存');
});
function tick(){
 if(rollover()){renderPins();if(panel)renderPanel()}
 if(state.timer&&Date.now()>=state.timer.end)finishTimer(true);
 if(state.teaAt&&Date.now()-state.teaAt>=180000){$('#teaEffect').classList.remove('on');$('#paperCup')?.classList.remove('hot')}
 updateTimerDisplay();clock();
}
let rainGeneration=0;
function rain(){
 const generation=++rainGeneration,canvas=$('#rainCanvas'),ctx=canvas.getContext('2d');if(!ctx)return;
 const w=960,h=Math.round(w/naturalRatio);canvas.width=w;canvas.height=h;
 const mask=sceneSpec.rainTransform||{offset:0,scale:1};
 const yMin=Math.max(0,mask.offset),yMax=Math.min(1,mask.offset+.60*mask.scale);
 let drops=Array.from({length:80},()=>({x:Math.random()*w,y:(yMin+Math.random()*(yMax-yMin))*h,dy:1+Math.random()*2.1,l:3+Math.random()*9,a:.11+Math.random()*.24}));
 let last=0;
 const loop=ts=>{
  if(generation!==rainGeneration)return;
  if(ts-last>30){last=ts;ctx.clearRect(0,0,w,h);
   if(state.night){for(let d of drops){d.y+=d.dy;if(d.y>h*yMax){d.y=h*yMin-20;d.x=Math.random()*w}
    const rx=d.x/w,ry=(d.y/h-mask.offset)/Math.max(.001,mask.scale);
    if(!((rx>.086&&rx<.292)||(rx>.313&&rx<.629)||(rx>.655&&rx<.895)||rx>.932)||ry>.55||ry<0)continue;
    if((rx>.432&&rx<.575&&ry<.302)||(rx>.079&&rx<.247&&ry>.319)||(rx>.276&&rx<.312&&ry>.466)||(rx>.334&&rx<.352&&ry>.374)||(rx>.689&&rx<.837&&ry>.176&&ry<.316)||(rx>.820&&rx<.95&&ry>.314))continue;
    ctx.beginPath();ctx.moveTo(d.x,d.y);ctx.lineTo(d.x-1.5,d.y+d.l);ctx.strokeStyle='rgba(210,226,235,'+d.a+')';ctx.lineWidth=.65;ctx.stroke();
   }}
  }
  requestAnimationFrame(loop);
 };
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches)requestAnimationFrame(loop);
}
function assetInfo(src){
 return new Promise(resolve=>{let img=new Image();img.onload=()=>resolve({w:img.naturalWidth,h:img.naturalHeight});img.onerror=()=>resolve(null);img.src=src});
}
function chooseScene(mode,info=null){
 if(mode===sceneMode)return;
 sceneMode=mode;sceneSpec=mode==='mobile'?mobileScene:desktopScene;
 pos=sceneSpec.hotspots;effects=sceneSpec.effects||pos;tags=sceneSpec.tags||desktopScene.tags;earBox=sceneSpec.ear||desktopScene.ear;
 naturalRatio=info?.w&&info?.h?info.w/info.h:sceneSpec.ratio;
 desk.dataset.scene=mode;
 desk.style.setProperty('--dusk-scene','url("'+sceneSpec.dusk+'")');desk.style.setProperty('--night-scene','url("'+sceneSpec.night+'")');
 $('#duskImage').src=sceneSpec.dusk;$('#nightImage').src=sceneSpec.night;
 setupHotspots();renderPins();applyScene();rain();
}
async function ensureResponsiveScene(){
 // Both matching photos must be available before mobile perspective is enabled.
 if(stage.clientWidth>640||!mobileScene||typeof Image==='undefined'){if(sceneMode!=='desktop')chooseScene('desktop');return}
 if(!mobileCheck)mobileCheck=Promise.all([assetInfo(mobileScene.dusk),assetInfo(mobileScene.night)]).then(([d,n])=>{
  mobileAssets=d&&n&&Math.abs(d.w/d.h-n.w/n.h)<.025?d:null;return mobileAssets;
 });
 const ready=await mobileCheck;
 if(stage.clientWidth<=640&&ready)chooseScene('mobile',ready);
}
const photo=$('#duskImage');photo.addEventListener('load',()=>{naturalRatio=photo.naturalWidth/photo.naturalHeight;applyScene()});
if(photo.complete&&photo.naturalWidth)naturalRatio=photo.naturalWidth/photo.naturalHeight;
window.addEventListener('resize',()=>{applyScene();ensureResponsiveScene()});document.addEventListener('visibilitychange',()=>{if(!document.hidden)tick()});
window.__desk={movePan,get pan(){return pan},get state(){return state},save,toast,setPanel,closePanel,renderPins,audioPlaying:()=>Object.keys(audioNodes),cancelPan:()=>{drag=null;stage.classList.remove('dragging');blockClickUntil=Date.now()+400}};
setupHotspots();theme();applyScene();renderPins();rain();ensureResponsiveScene();tick();setInterval(tick,1000);
window.DeskSeasons?.init({setNight:night=>{if(state.night!==night){state.night=night;theme();save()}else theme()}});
if(!matchMedia('(prefers-reduced-motion: reduce)').matches)setInterval(()=>{if(!panel&&!document.hidden&&Math.random()>.4)pulse('#rabbitEffect')},22000);
})();
