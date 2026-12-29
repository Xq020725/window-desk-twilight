'use strict';
(() => {
const KEY='windowside-desk-atmosphere-v3';
const validSeasons=['auto','spring','summer','autumn','winter','mist','clear'], validTimes=['auto','morning','afternoon','dusk','night'];
const seasonLabels={auto:'随季节',spring:'春花',summer:'夏雨',autumn:'秋叶',winter:'冬雪',mist:'山雾',clear:'晴空'};
const timeLabels={auto:'随时间',morning:'清晨',afternoon:'午后',dusk:'黄昏',night:'夜晚'};
const period=d=>{const h=d.getHours();return h>=5&&h<11?'morning':h>=11&&h<17?'afternoon':h>=17&&h<20?'dusk':'night'};
const season=d=>{const m=d.getMonth();return m>=2&&m<=4?'spring':m>=5&&m<=7?'summer':m>=8&&m<=10?'autumn':'winter'};
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
let prefs={season:'auto',time:'auto'}, current=null, initialized=false, applyNight=()=>{}, cancelFrame=0, canvas, ctx, desktop, menu, trigger;
let particles=[], lastFrame=0, lastDraw=0, config='desktop', w=960,h=320;
const reduce=()=>typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
const getResolved=(d=new Date())=>({season:prefs.season==='auto'?season(d):prefs.season,time:prefs.time==='auto'?period(d):prefs.time});
function load(){try{let p=JSON.parse(localStorage.getItem(KEY));if(p){if(validSeasons.includes(p.season))prefs.season=p.season;if(validTimes.includes(p.time))prefs.time=p.time}}catch{}}
function save(){try{localStorage.setItem(KEY,JSON.stringify(prefs))}catch{}}
const r=(a,b)=>a+Math.random()*(b-a);
const counts={mist:0,clear:0,spring:35,summer:76,autumn:32,winter:130};
function createParticle(initial=false){
 const type=current?.season||'winter',limits=config==='mobile'?[.12,.60]:[.12,.60];
 const p={x:r(.06,1),y:initial?r(...limits):limits[0]-.02,size:r(.8,1.55),phase:r(0,Math.PI*2),speed:r(.7,1.2),turn:r(-1,1),palette:Math.floor(r(0,4)),depth:type==='winter'?Math.pow(Math.random(),1.7):r(.45,1)};
 return p;
}
function resetParticles(){particles=Array.from({length:counts[current?.season||'winter']},()=>createParticle(true))}
function dimension(){let m=desktop.dataset.scene==='mobile';let selected=m?'mobile':'desktop';if(config!==selected||canvas.width!==w||canvas.height!==Math.round(w/(1.5))){config=selected;h=Math.round(w/(1.5));canvas.width=w;canvas.height=h;resetParticles()}}
const panes={
 desktop:[[.078,0,.226,.552],[.300,0,.350,.552],[.648,0,.277,.552],[.925,0,.075,.552]],
 mobile:[[.078,.118,.226,.148],[.078,.278,.226,.306],[.302,.118,.352,.148],[.302,.278,.352,.306],[.652,.118,.272,.148],[.652,.278,.272,.306],[.924,.118,.076,.148],[.924,.278,.076,.306]]
};
const holes={
 desktop:[[.460,.030,.080,.145],[.079,.298,.165,.262],[.695,.185,.152,.115],[.830,.295,.135,.265]],
 mobile:[[.495,0,.011,.262],[.460,.252,.080,.095],[.079,.467,.169,.12],[.698,.402,.152,.062],[.815,.470,.145,.115]]
};
panes.mobile=panes.desktop=[[.085,.118,.214,.48],[.308,.118,.337,.48],[.658,.118,.26,.48],[.93,.118,.07,.48]];holes.mobile=holes.desktop=[[.079,.475,.159,.13]];
function clipWindow(withHoles=true){
 // Normalized geometry mirrors both V2 source images. Each pane is independent
 // to avoid showing snow/rain on timber mullions or foreground objects.
 ctx.beginPath();
 for(let [x,y,a,b] of panes[config])ctx.rect(x*w,y*h,a*w,b*h);
 // Intersections keep the path's even-odd exclusions inside actual panes.
 if(withHoles)for(const [x,y,a,b] of holes[config])for(const [px,py,pa,pb] of panes[config]){
  const left=Math.max(x,px),top=Math.max(y,py),right=Math.min(x+a,px+pa),bottom=Math.min(y+b,py+pb);
  if(right>left&&bottom>top)ctx.rect(left*w,top*h,(right-left)*w,(bottom-top)*h)
 }
 ctx.clip('evenodd');
}
function wash(){
 // Cinematic tonal overlays only on glass: furniture, lights and geometry untouched.
 let colors={morning:['rgba(216,232,244,.32)','rgba(250,221,187,.20)','rgba(183,210,221,.12)'],afternoon:['rgba(215,230,244,.20)','rgba(243,217,177,.12)','rgba(162,185,195,.06)'],dusk:['transparent','transparent','transparent'],night:['transparent','transparent','transparent']}[current.time];
 if(colors&&current.time!=='night'&&current.time!=='dusk'){let g=ctx.createLinearGradient(0,0,0,h*.59);g.addColorStop(0,colors[0]);g.addColorStop(.48,colors[1]);g.addColorStop(1,colors[2]);ctx.fillStyle=g;ctx.fillRect(0,0,w,h)}
 // A subtle seasonal tint rather than recoloring the room or substituting assets.
 const tint={mist:'rgba(183,208,225,.20)',clear:'rgba(255,235,205,.02)',spring:'rgba(238,190,201,.045)',summer:'rgba(147,183,213,.012)',autumn:'rgba(226,159,86,.045)',winter:'rgba(198,222,240,.065)'}[current.season];
 ctx.fillStyle=tint;ctx.fillRect(0,0,w,h);
 if(current.season==='winter'){
  // A whisper of mist on the glass for depth. The winter scene photos
  // themselves have clean, dry panes, so snow never shares the frame
  // with rain streaks; this layer only softens the far view.
  let g=ctx.createLinearGradient(0,0,0,h*.62);
  g.addColorStop(0,'rgba(206,224,240,.07)');g.addColorStop(.55,'rgba(198,218,236,.09)');g.addColorStop(1,'rgba(214,230,244,.17)');
  ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
  for(let [px,py,pa,pb] of panes[config]){
   for(let [cx,cy] of [[px,py+pb],[px+pa,py+pb]]){
    let rad=Math.max(pa*w,pb*h)*.55,rg=ctx.createRadialGradient(cx*w,cy*h,0,cx*w,cy*h,rad);
    rg.addColorStop(0,'rgba(222,236,248,.11)');rg.addColorStop(1,'rgba(222,236,248,0)');
    ctx.fillStyle=rg;ctx.fillRect(px*w,py*h,pa*w,pb*h)
   }
  }
 }
}
const petals=['#c79ba4','#dcc1bf','#ce889b','#f9e4db'],leaves=['#b77d48','#b99957','#ad6847','#cda472'];
function drawParticle(p){
 let x=p.x*w,y=p.y*h,s=p.size;
 const type=current.season,light=current.time==='night'?.68:1;
 ctx.save();ctx.translate(x,y);
 if(type==='summer'){ctx.strokeStyle='rgba(207,227,244,'+(.22+.18*p.depth)+')';ctx.lineWidth=.6;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(-1.7*s,9*s);ctx.stroke()}
 else if(type==='winter'){
  // Aperveil-style depth snowfall, lightweight canvas: far flakes tiny, slow
  // and soft; near flakes larger, softer-edged, a few showing a six-arm
  // crystal that slowly rotates and tilts; faint twinkle and motion trail.
  const d=p.depth,now=performance.now()/1000;
  const twinkle=.82+.18*Math.sin(now*2.1+p.phase*3.7);
  const alpha=(.22+.60*d)*light*twinkle;
  const rad=(.55+2.8*d*d)*s;
  if(d>.55){ // motion trail behind near flakes
   ctx.globalAlpha=alpha*.10;ctx.strokeStyle='#e8f0f6';ctx.lineWidth=Math.max(.6,rad*.7);ctx.lineCap='round';
   ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(-rad*.8,-rad*(1.6+1.7*d));ctx.stroke()
  }
  if(d>.8&&p.palette===0){ // occasional legible ice crystal
   ctx.globalAlpha=Math.min(.92,alpha*1.25);ctx.strokeStyle='#f2f7fb';ctx.lineWidth=Math.max(.55,rad*.16);ctx.lineCap='round';
   ctx.rotate(p.phase*.35);ctx.scale(Math.max(.35,Math.abs(Math.cos(p.phase*.6))),1);
   for(let i=0;i<6;i++){ctx.rotate(Math.PI/3);ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(0,-rad*1.7);
    ctx.moveTo(0,-rad*.95);ctx.lineTo(-rad*.42,-rad*1.3);ctx.moveTo(0,-rad*.95);ctx.lineTo(rad*.42,-rad*1.3);ctx.stroke()}
   ctx.beginPath();ctx.arc(0,0,rad*.22,0,Math.PI*2);ctx.fillStyle='#f6fafc';ctx.fill()
  }else{
   const soft=d<.35?1:.72; // far flakes fully soft, near flakes keep a core
   let g=ctx.createRadialGradient(0,0,0,0,0,rad*(1.6-soft*.6));
   g.addColorStop(0,'rgba(246,250,252,'+alpha+')');
   g.addColorStop(soft,'rgba(238,245,250,'+(alpha*.55)+')');
   g.addColorStop(1,'rgba(238,245,250,0)');
   ctx.fillStyle=g;ctx.beginPath();ctx.arc(0,0,rad*(1.6-soft*.6),0,Math.PI*2);ctx.fill()
  }
 }else{
  const spring=type==='spring';ctx.rotate(p.phase);ctx.scale(Math.max(.21,Math.abs(Math.cos(p.phase))),1);
  ctx.globalAlpha=(.45+.30*p.depth)*light;
  let g=ctx.createLinearGradient(-s*3,-s*4,s*3,s*4);g.addColorStop(0,spring?'#f0d0c9':'#d8b77b');g.addColorStop(.7,(spring?petals:leaves)[p.palette]);g.addColorStop(1,spring?'#976d7b':'#83513a');ctx.fillStyle=g;
  ctx.beginPath();
  if(spring){ctx.moveTo(0,-4*s);ctx.bezierCurveTo(4*s,-5*s,5*s,1*s,0,3.5*s);ctx.bezierCurveTo(-4*s,1*s,-4*s,-3*s,0,-4*s)}
  else{ctx.moveTo(0,-5*s);ctx.bezierCurveTo(5*s,-3*s,4*s,2*s,.2*s,5*s);ctx.bezierCurveTo(-5*s,2*s,-4*s,-3*s,0,-5*s)}
  ctx.fill()
 }ctx.restore()
}
function render(dt=0){
 if(!ctx||!current)return;
 dimension();ctx.clearRect(0,0,w,h);ctx.save();clipWindow(false);wash();
 // Fade the glass wash out before the sill (and below the top beam on
 // mobile) so its clipped edge never draws a horizontal seam across
 // the hydrangea, the rabbit, or the window itself.
 const paneBottom=.604;
 ctx.globalCompositeOperation='destination-out';
 let fade=ctx.createLinearGradient(0,h*(paneBottom-.17),0,h*paneBottom);
 fade.addColorStop(0,'rgba(0,0,0,0)');fade.addColorStop(1,'rgba(0,0,0,1)');
 ctx.fillStyle=fade;ctx.fillRect(0,h*(paneBottom-.17),w,h*.17);
 if(config==='mobile'){
  let fadeTop=ctx.createLinearGradient(0,h*.118,0,h*.21);
  fadeTop.addColorStop(0,'rgba(0,0,0,1)');fadeTop.addColorStop(1,'rgba(0,0,0,0)');
  ctx.fillStyle=fadeTop;ctx.fillRect(0,h*.118,w,h*.092);
 }
 ctx.restore();ctx.save();clipWindow();
 if(current.season==='mist'||current.season==='summer'){
 const clock=reduce()?0:performance.now()/1000
 ctx.save();ctx.scale(w,h)
 for(let i=0;i<9;i++){
  let x=(i*.271+clock*.009)%1.7-.36,y=.4+.052*Math.sin(i*17+clock*.09)
  ctx.save();ctx.translate(x,y);ctx.scale(.35,.052)
  const fade=ctx.createRadialGradient(0,0,0,0,0,1);fade.addColorStop(0,current.season==='mist'?'rgba(226,234,242,.37)':'rgba(198,215,238,.14)');fade.addColorStop(1,'transparent')
  ctx.fillStyle=fade;ctx.fillRect(-1,-1,2,2);ctx.restore()
 }
 if(current.season==='summer')for(let i=1;i<=210;i++){
  let x=(i*.7549)%1,y=.12+((i*.3132+(i%5===0?clock*.019:0))%.48)
  ctx.fillStyle='rgba(236,248,255,.44)';ctx.beginPath();ctx.ellipse(x,y,.00085,.0014+(i%5===0?.002:0),0,0,7);ctx.fill()
 }
 ctx.restore()
 }
 if(!reduce())for(let i=0;i<particles.length;i++){
  let p=particles[i],type=current.season;
  let step=dt/1000;
  const speed={spring:.026,summer:.34,autumn:.044,winter:.021}[type];
  if(type==='winter'){ // far snow drifts slow, near snow falls faster
   p.y+=step*(.008+.024*p.depth)*p.speed;
   p.x+=step*(Math.sin(p.phase)*.007*(0.5+p.depth)+.0035);
   p.phase+=step*(.3+.55*p.depth)
  }else{
   p.y+=step*speed*p.speed;p.x+=step*((type==='summer'?-.018:Math.sin(p.phase)*.011)+(type==='autumn'?.015:0));
   p.phase+=step*p.turn*1.15
  }
  if(p.y>(config==='mobile'?.62:.62)||p.x<.055||p.x>1.02){p=particles[i]=createParticle()}
  drawParticle(p)
 }
 ctx.restore();
}
function frame(t){
 if(document.hidden||reduce()){cancelFrame=0;return}
 if(!lastFrame)lastFrame=t;
 if(t-lastDraw>=33){render(clamp(t-lastFrame,0,70));lastFrame=t;lastDraw=t}
 cancelFrame=requestAnimationFrame(frame)
}
const sceneSrc={desktop:{plain:['assets/lake.webp','assets/lake.webp'],winter:['assets/lake.webp','assets/lake.webp']},mobile:{plain:['assets/lake.webp','assets/lake.webp'],winter:['assets/lake.webp','assets/lake.webp']}};
function applySceneImages(){
 // Winter uses the clean-glass scene photos (no baked rain droplets);
 // other seasons keep the original rainy panes. Re-checked every frame
 // so responsive scene swaps in app.js cannot resurrect rain in winter.
 if(!current||!desktop)return;
 const cfg=desktop.dataset.scene==='mobile'?'mobile':'desktop';
 const set=sceneSrc[cfg][current.season==='winter'?'winter':'plain'];
 [['duskImage',set[0]],['nightImage',set[1]]].forEach(([id,src])=>{
  const img=document.getElementById(id);if(!img)return;
  const abs=src.startsWith('data:')?src:new URL(src,document.baseURI).href;
  if(img.src!==abs)img.src=abs
 })
}
function ensureMotion(){if(cancelFrame)cancelAnimationFrame(cancelFrame);cancelFrame=0;lastFrame=0;render();if(!document.hidden&&!reduce())cancelFrame=requestAnimationFrame(frame)}
function update(force=false){
 const next=getResolved(),changed=force||!current||next.season!==current.season||next.time!==current.time;
 if(changed){current=next;desktop.dataset.season=next.season;desktop.dataset.daypart=next.time;applyNight(next.time==='night');resetParticles();ensureMotion()}
 applySceneImages();
 const d=new Date(),value=d.getMonth()+1+'月'+d.getDate()+'日 · '+seasonLabels[next.season].slice(0,1)+' · '+timeLabels[next.time];
 trigger.querySelector('span').textContent=value;trigger.setAttribute('aria-label','季节和时间设置，当前'+value);
 for(let b of menu.querySelectorAll('button[data-choice]'))b.setAttribute('aria-pressed',String(prefs[b.dataset.group]===b.dataset.choice));
}
function choose(group,value){
 const valid=group==='time'?validTimes:group==='season'?validSeasons:[];if(!valid.includes(value))return;
 prefs[group]=value;save();update(true)
}
function toggleMenu(open){menu.hidden=!open;trigger.setAttribute('aria-expanded',String(open))}
function mount(){
 desktop=document.getElementById('desk');const world=document.getElementById('world');
 if(!desktop||!world)return false;
 canvas=document.createElement('canvas');canvas.className='season-sky';canvas.setAttribute('aria-hidden','true');
 const hotspots=document.getElementById('hotspots');if(hotspots&&hotspots.parentNode===world)world.insertBefore(canvas,hotspots);else world.appendChild(canvas);
 ctx=canvas.getContext('2d');if(!ctx){canvas.remove();return false}
 trigger=document.createElement('button');trigger.type='button';trigger.className='desk-season-switch';trigger.setAttribute('aria-controls','deskSeasonMenu');trigger.setAttribute('aria-expanded','false');trigger.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.3" aria-hidden="true"><circle cx="12" cy="12" r="3.6"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2m10 10 2 2M19 5l-2 2M7 17l-2 2"/></svg><span></span>';
 menu=document.createElement('section');menu.id='deskSeasonMenu';menu.className='desk-season-menu';menu.hidden=true;menu.setAttribute('aria-label','窗外四季与时段');
 const group=(title,name,opts,labels)=>'<div><p class="desk-season-menu-title">'+title+'</p><div class="desk-season-menu-group">'+opts.map(v=>'<button type="button" data-group="'+name+'" data-choice="'+v+'" aria-pressed="false">'+labels[v]+'</button>').join('')+'</div></div>';
 menu.innerHTML=group('四季 · 窗外', 'season',validSeasons,seasonLabels)+group('昼夜 · 灯光','time',validTimes,timeLabels);
 desktop.append(trigger,menu);trigger.addEventListener('click',e=>{e.stopPropagation();toggleMenu(menu.hidden)});
 menu.addEventListener('click',e=>{const b=e.target.closest('button[data-choice]');if(b)choose(b.dataset.group,b.dataset.choice);e.stopPropagation()});
 document.addEventListener('pointerdown',e=>{if(!menu.hidden&&!menu.contains(e.target)&&!trigger.contains(e.target))toggleMenu(false)});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!menu.hidden){toggleMenu(false);trigger.focus()}});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden){update();ensureMotion()}else if(cancelFrame){cancelAnimationFrame(cancelFrame);cancelFrame=0}});
 const mq=matchMedia('(prefers-reduced-motion: reduce)');mq.addEventListener?.('change',ensureMotion);
 new MutationObserver(()=>{if(desktop.classList.contains('focused'))toggleMenu(false)}).observe(desktop,{attributes:true,attributeFilter:['class']});
 desktop.dataset.seasonReady='true';
 ['assets/lake.webp','assets/lake.webp','assets/lake.webp','assets/lake.webp'].forEach(src=>{const im=new Image();im.src=src});
 return true;
}
window.DeskSeasons={
 get active(){return initialized},
 init(options={}){if(initialized)return;applyNight=typeof options.setNight==='function'?options.setNight:()=>{};load();if(!mount())return;initialized=true;update(true);setInterval(update,30000)},
 toggleLight(){if(!initialized)return false;choose('time',current.time==='night'?'dusk':'night');return current.time==='night'},
 choose,
 getResolved:()=>({...getResolved()}),resolveAt:d=>({season:season(d),time:period(d)})
};
})();
