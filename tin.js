(()=>{
const pics=['assets/charm0.webp','assets/charm1.webp','assets/charm2.webp','assets/charm3.webp','assets/charm4.webp','assets/charm5.webp','assets/charm6.webp','assets/charm7.webp','assets/charm8.webp','assets/charm9.webp','assets/charm10.webp','assets/charm11.webp','assets/hop0.webp']
const names='磁带 樱桃 拍立得 钢笔 眼镜 蝴蝶结 雏菊 信封 钥匙 幸运草 邮票 贝壳 小灰灰'.split(' ')
const sizes=[33,20,25,26,42,27,24,35,24,20,19,19,29]
const keys=['drawer','drawer2','drawer3','drawer4'],views=window.DeskObjectViews,enter=window.DeskObjectEnter,mount=window.DeskObjectMounted
let manage=false
window.DeskObjectEnter=k=>{manage=false;enter?.(k)}
keys.forEach((k,i)=>{
 const old=views[k]
 views[k]=c=>{
 const title=c.esc(c.state.drawerNames?.[i]||'拾光')
 if(manage)return '<button id="tinSwitch">摆放小物</button>'+old(c)
 return '<div class="tinStage"><button id="tinSwitch">收纳与改名</button><div class="tinTitle">'+title+'</div><div class="drawer-case drawer-open"><div class="drawer-tray tins"></div><div class="drawer-front"><span class="drawer-handle"></span></div></div><div class="tinStrip"></div><div class="tinHint">轻点添入 · 拖动摆放 · 点小物留字</div><div class="tinEdit" hidden><input maxlength="90" placeholder="给这件小东西留句话"><div><button>左转</button><button>右转</button><button>缩小</button><button>放大</button><button>取出</button><button>放好</button></div></div></div>'
 }
})
window.DeskObjectMounted=c=>{
 mount?.(c)
 const idx=keys.indexOf(c.name);if(idx<0)return
 const q=s=>c.root.querySelector(s)
 q('#tinSwitch').onclick=()=>{manage=!manage;c.refresh()}
 if(manage)return
 const face=q('.drawer-front')
 face.setAttribute('role','button');face.tabIndex=0;face.ariaLabel='推回抽屉'
 face.onclick=()=>c.close();face.onkeydown=e=>{if(e.key==='Enter'||e.key===' ')c.close()}
 let y0;face.onpointerdown=e=>{y0=e.clientY;face.setPointerCapture(e.pointerId)}
 face.onpointerup=e=>{if(y0-e.clientY>24)c.close()}
 const st=c.state.tins??={}
 const layout=[[0,23,15,-5],[3,76,13,12],[2,24,34,-13],[12,52,29,8],[1,79,32,16],[4,29,63,-11],[5,43,76,8],[6,74,81,4],[8,21,87,24],[10,80,61,12]]
 let items=st[idx]??=layout.map(([n,x,y,r],j)=>({n:idx?(n+idx*3+j)%13:n,x,y,r,w:sizes[idx?(n+idx*3+j)%13:n]})).slice(0,idx?5:10)
 const box=q('.tins'),edit=q('.tinEdit'),input=q('.tinEdit input')
 let current
 function pos(b,o){b.style.cssText='left:'+o.x+'%;top:'+o.y+'%;width:'+o.w+'%;transform:translate(-50%,-50%) rotate('+o.r+'deg)'}
 function finish(){edit.hidden=true;current=null;c.save();draw()}
 function pick(o){current=o;input.value=o.note||'';input.placeholder=(names[o.n]||'我的照片')+' · 写一句想留住的话';edit.hidden=false;draw()}
 input.oninput=()=>{if(current){current.note=input.value;c.save()}}
 function clamp(o){const a=o.w*.49,b=a*box.clientWidth/box.clientHeight;o.x=Math.max(a+1,Math.min(99-a,o.x));o.y=Math.max(b+1,Math.min(99-b,o.y))}
 edit.querySelectorAll('button').forEach((b,i)=>b.onclick=()=>{
 const o=current;if(!o)return
 if(i<2)o.r+=i?12:-12
 else if(i<4)o.w=Math.min(42,Math.max(12,o.w+(i===2?-3:3)))
 else if(i===4){items.splice(items.indexOf(o),1);return finish()}
 else return finish()
 clamp(o);draw();c.save()
 })
 function draw(){
 box.querySelectorAll('button').forEach(b=>b.remove())
 items.forEach(o=>{
 const b=document.createElement('button');b.className='charm'+(o===current?' picked':'');b.ariaLabel=names[o.n]||'我的照片';const photo=new Image();photo.draggable=false;photo.src=o.photo||pics[o.n];b.append(photo);if(o.photo)b.classList.add('personal');box.append(b);pos(b,o)
 let drag=null
 b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,a:o.x,b:o.y};b.style.zIndex=4}
 b.onpointermove=e=>{if(!drag)return;let dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(Math.hypot(dx,dy)<5&&!drag.moved)return;drag.moved=true;o.x=drag.a+100*dx/box.clientWidth;o.y=drag.b+100*dy/box.clientHeight;clamp(o);pos(b,o);b.style.zIndex=4}
 b.onpointerup=b.onpointercancel=e=>{if(!drag)return;let moved=drag.moved;drag=null;if(moved){items.splice(items.indexOf(o),1);items.push(o);finish()}else pick(o)}
 b.onclick=e=>{if(e.detail===0)pick(o)}
 })
 }
 box.onclick=e=>{if(e.target===box)finish()}
 const uploader=document.createElement('input');uploader.type='file';uploader.accept='image/png,image/jpeg,image/webp,image/heic';uploader.hidden=true
 const plus=document.createElement('button');plus.className='photoAdd';plus.textContent='＋ 照片';plus.onclick=()=>uploader.click();q('.tinStrip').append(plus,uploader)
 uploader.onchange=async()=>{
  const f=uploader.files[0];if(!f)return
  const url=URL.createObjectURL(f)
  try{
   let im=new Image();im.src=url;await im.decode()
   const canvas=document.createElement('canvas'),scale=Math.min(1,520/Math.max(im.naturalWidth,im.naturalHeight))
   canvas.width=Math.max(1,Math.round(im.naturalWidth*scale));canvas.height=Math.max(1,Math.round(im.naturalHeight*scale))
   canvas.getContext('2d').drawImage(im,0,0,canvas.width,canvas.height)
   let o={photo:canvas.toDataURL('image/webp',.83),x:50,y:45,w:32,r:-6}
   items.push(o);if(c.save()===false){items.pop();return}
   if(box.isConnected)pick(o)
  }catch{c.toast('这张照片没能读出来，试试 JPG 或 PNG。')}
  finally{URL.revokeObjectURL(url);uploader.value=''}
 }
 pics.forEach((src,n)=>{let b=document.createElement('button');b.ariaLabel='放入'+names[n];b.innerHTML='<img draggable="false" src="'+src+'">';q('.tinStrip').append(b);b.onclick=()=>{let o={n,x:52,y:65,r:0,w:sizes[n]};items.push(o);c.save();pick(o)}})
 draw()
}
})();
