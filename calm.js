document.addEventListener('click',e=>{
 const b=e.target.closest('#sky button');if(!b)return;
 const a=[...b.parentElement.children],i=a.indexOf(b);
 a.forEach((k,j)=>{if(Math.abs(i%3-j%3)+Math.abs(Math.floor(i/3)-Math.floor(j/3))<=1)k.classList.toggle('glow')});
 if(a.every(k=>k.classList.contains('glow')))b.parentElement.parentElement.querySelector('header').firstChild.textContent='星光亮起来了'
});
const poses=['assets/hop0.webp','assets/hop1.webp','assets/hop2.webp','assets/hop3.webp','assets/hop4.webp','assets/hop5.webp'].map(src=>Object.assign(new Image(),{src,className:'bunny',alt:''}));
let last=0,route=null,idleUntil=3500,home=.85,activity=0,awake=0
const lowMotion=matchMedia('(prefers-reduced-motion: reduce)')
function travel(to,t){
 to=Math.max(.264,to);const from=home,span=to-from
 route={from,to,span,t,steps:Math.max(1,Math.round(Math.abs(span)/.085))}
}
document.getElementById('stage').addEventListener('click',e=>{
 if(lowMotion.matches||e.target.closest('button')||document.querySelector('#desk.focused'))return
 const rect=document.getElementById('world').getBoundingClientRect(),x=(e.clientX-rect.left)/rect.width,y=(e.clientY-rect.top)/rect.height
 if(y>.61&&y<.775&&x>.055&&x<.945)travel(x,performance.now())
})
function hop(t){
 requestAnimationFrame(hop)
 if(t-last<40||document.hidden)return
 const el=document.querySelector('.desk-sprite[data-obj=rabbit]')
 if(!el)return
 const dt=Math.min(t-last,70);last=t
 if(document.querySelector('#desk.focused')){if(route)route.t+=dt;idleUntil+=dt;return}
 if(!route&&t>idleUntil&&!lowMotion.matches){
  const spots=[.93,.72,.41,.29,.57,.83].filter(x=>Math.abs(x-home)>.068)
  travel(spots[Math.floor(Math.random()*spots.length)],t)
 }
 let n=0,y=0,way=1
 if(route){
  const u=Math.min(route.steps,(t-route.t)/525),f=u%1,p=Math.min(1,Math.max(0,(f-.14)/.73))
  home=route.from+route.span*(Math.floor(u)+p)/route.steps
  way=Math.sign(route.span)||1;n=f<.2||f>.92?3:f<.68?4:5;y=-112*p*(1-p)
  if(u>=route.steps){route=null;n=0;way=1;awake=t;idleUntil=t+4300+Math.random()*5600;activity=Math.random()}
 }else if(!lowMotion.matches){let age=t-awake;n=age>2400&&activity<.35?2:age>800&&age<2050?1:0;y=Math.sin(t/660)*.65}
 const pic=poses[n];if(el.lastElementChild!==pic){el.querySelector('.bunny')?.remove();el.append(pic)}
 const back=Math.min(1,Math.max(0,(.84-home)/.12))
 el.style.left=home*100+'%';el.style.top=(64.8-8.7*back)+'%';el.style.zIndex=back>.1?'1':'19'
 for(const cfg of [window.DESK_HOTSPOTS,window.DESK_MOBILE_CONFIG.hotspots]){cfg.rabbit.x=home;cfg.rabbit.y=.648-.087*back}
 pic.style.width=[100,100,116,108,120,110][n]*(1-.16*back)+'%'
 pic.style.transform='translate(-50%,'+y+'%) scaleX('+way+')'
}
requestAnimationFrame(hop)
;(()=>{
 const world=document.getElementById('world');
 world.insertAdjacentHTML('beforeend','<div id="roomDim"></div><div id="roomLight"></div><div id="shadeRig"><button id="pendant" type="button" aria-label="拉绳开关花瓣吊灯"><span id="tassel"></span><img src="assets/petal.webp" draggable="false" alt=""></button></div>');
 const rig=document.getElementById('shadeRig'),button=document.getElementById('pendant');
 function place(){rig.style.setProperty('--drop',Math.min(24,18+Math.max(0,1-innerHeight/world.offsetHeight)*65)+'%')}
 new ResizeObserver(place).observe(world);addEventListener('resize',place);place()
 const desk=window.__desk;let on=desk.state.petalLight!==false,start=null,dy=0;
 function paint(){world.classList.toggle('unlit',!on);button.setAttribute('aria-pressed',String(on))}
 paint()
 window.addEventListener('deskrestore',()=>{on=desk.state.petalLight!==false;paint()})
 function switchLamp(){
  on=!on;paint();desk.state.petalLight=on;desk.save()
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
   rig.getAnimations().forEach(a=>a.cancel())
   rig.animate([0,1.7,-1.1,.65,-.25,0].map(d=>({transform:'translateX(-50%) rotate('+d+'deg)'})),{duration:1450,easing:'ease-out'})
  }
 }
 button.onpointerdown=e=>{if(start!==null||e.button!==0)return;e.stopPropagation();start=e.clientY;dy=0;button.setPointerCapture(e.pointerId);button.classList.add('held')}
 button.onpointermove=e=>{if(start===null)return;dy=e.clientY-start;button.style.setProperty('--pull',Math.min(44,Math.max(0,dy*.7))+'px')}
 function release(e){if(start===null)return;start=null;button.classList.remove('held');button.style.removeProperty('--pull');if(e.type==='pointerup'&&(dy>14||Math.abs(dy)<7))switchLamp()}
 button.onpointerup=button.onpointercancel=button.onlostpointercapture=release
 button.onclick=e=>{e.stopPropagation();if(e.detail===0)switchLamp()}
})();
;(()=>{
 let prev
 const ro=new ResizeObserver(()=>{
 const page=prev;if(!page?.isConnected)return
 const W=page.offsetWidth,H=page.offsetHeight,s=page.parentElement.clientWidth/480
 if(!W||!H)return
 const [a,b,c,d]=[[40,160],[261,172],[326,445],[78,479]].map(([x,y])=>[(72+(x-72)*1.22)*s,(324+(y-324)*1.22)*s])
 const [u,v]=[0,1].map(i=>a[i]-b[i]+c[i]-d[i]),X=b[0]-c[0],Y=b[1]-c[1],P=d[0]-c[0],Q=d[1]-c[1],det=X*Q-Y*P,g=(u*Q-v*P)/det,h=(v*X-u*Y)/det
 page.style.transform='matrix3d('+[(b[0]*(1+g)-a[0])/W,(b[1]*(1+g)-a[1])/W,0,g/W,(d[0]*(1+h)-a[0])/H,(d[1]*(1+h)-a[1])/H,0,h/H,0,0,1,0,a[0],a[1],0,1].join(',')+')'
 })
 new MutationObserver(()=>{const p=document.querySelector('.v4-cal-paper');if(p!==prev){ro.disconnect();prev=p;if(p)ro.observe(p)}}).observe(document.getElementById('objectBody'),{childList:true,subtree:true})
})();
;(()=>{
 const sprites=document.getElementById('deskSprites')
 for(const path of ['7.8% 47.7%,23.3% 46.7%,24.2% 61.2%,8.5% 63.6%','41.4% 64.2%,50.3% 64.2%,51% 74%,40.3% 74%','52.6% 64%,57% 61.5%,62% 62%,65% 62.6%,67.7% 70%,52.6% 70%']){
  const mask=document.createElement('div');mask.className='inFront';mask.style.clipPath='polygon('+path+')';sprites.append(mask)
 }
 document.addEventListener('click',e=>{
 const key=e.target.id==='stock'?'paper':e.target.id==='pen'?'pen':null
 if(!key)return
 const paper=e.target.closest('.nv-paper'),s=__desk.state,opts=key==='pen'?['ink','moss','wine']:['lines','dots','plain']
 if(!paper)return
 const value=s[key]=opts[(opts.indexOf(s[key]||opts[0])+1)%3]
 if(key==='pen')paper.dataset.pen=value
 else{paper.dataset.stock=value;e.target.textContent={lines:'横线',dots:'点阵',plain:'素纸'}[value]}
 __desk.save()
 })
})();
window.startPairs=()=>{
 const board=document.getElementById('pairBoard'),hint=document.getElementById('pairHint')
 if(!board)return
 const cards=['assets/charm0.webp','assets/charm1.webp','assets/charm5.webp','assets/charm6.webp'].flatMap(x=>[x.trim(),x.trim()])
 for(let i=cards.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[cards[i],cards[j]]=[cards[j],cards[i]]}
 let first=null,locked=false,found=0
 board.replaceChildren();hint.textContent='翻开两张相同的牌'
 cards.forEach((url,i)=>{
  const b=document.createElement('button'),img=new Image();img.src=url;b.append(img);b.ariaLabel='翻牌 '+(i+1)
  b.onclick=()=>{
   if(locked||b.disabled||first===b)return
   b.classList.add('flipped')
   if(!first){first=b;return}
   const a=first;first=null
   if(a.firstChild.src===img.src){a.disabled=b.disabled=true;found++;if(found===4)hint.textContent='都找到同伴了'}
   else{locked=true;setTimeout(()=>{a.classList.remove('flipped');b.classList.remove('flipped');locked=false},750)}
  }
  board.append(b)
 })
 document.getElementById('shuffle').onclick=window.startPairs
}
