'use strict';
/* Original tactile notebook: keeps V2 note/task schema intact; additive page metadata. */
(()=>{
  const K=['plan','list','excerpt','idea'], N=['计划','清单','摘抄','灵感'], C=['#bbcbb5','#c9bed8','#e0bec1','#b7cddc'];
  const old={enter:window.DeskObjectEnter,act:window.DeskObjectAction,mount:window.DeskObjectMounted};
  let opened=false,turn='',activePage=0,editTab='',lastCtx=null,audio=null;
  const uuid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,9);
  const cleanColor=c=>/^#[0-9a-f]{6}$/i.test(c||'')?c:'#bbcbb5';
  // Decor coordinates are percentages of the full-page zone (inset
  // 2.5% sides / 1.5% top-bottom). Legacy saves were percentages of a
  // bottom strip on mobile (or the left sheet on desktop); convert
  // once so existing pieces keep their visual spot on the page.
  const legacyToFullPage=item=>{
    const mobile=typeof window!=='undefined'&&window.innerWidth<=640;
    const old=mobile?{l:8,t:68,w:84,h:25}:{l:6,t:17,w:42,h:73};
    item.x=Math.max(0,Math.min(88,((old.l+old.w*(Number(item.x)||0)/100-2.5)/95)*100));
    item.y=Math.max(0,Math.min(92,((old.t+old.h*(Number(item.y)||0)/100-1.5)/97)*100));
    return item;
  };
  const meta=c=>{
    let m=c.state.bookV3;
    if(!m||typeof m!=='object'||Array.isArray(m))m=c.state.bookV3={};
    if(!m.tabs||typeof m.tabs!=='object')m.tabs={};
    if(!m.pages||typeof m.pages!=='object')m.pages={};
    if(!m.decor||typeof m.decor!=='object')m.decor={};
    if(!m.decorFullPage){
      for(const pid of Object.keys(m.decor))if(Array.isArray(m.decor[pid]))m.decor[pid].forEach(legacyToFullPage);
      m.decorFullPage=true;
    }
    if(!m.marks||typeof m.marks!=='object')m.marks={};
    if(!m.pinned||typeof m.pinned!=='object')m.pinned={};
    for(let i=0;i<K.length;i++){
      const k=K[i];if(!m.tabs[k]||typeof m.tabs[k]!=='object')m.tabs[k]={name:N[i],color:C[i]};
      if(!Array.isArray(m.pages[k]))m.pages[k]=[];
    }
    return m;
  };
  const pageId=c=>activePage?c.tab+':'+activePage:c.tab;
  const pageText=c=>activePage?(meta(c).pages[c.tab][activePage-1]?.text||''):(c.state.notes[c.tab]||'');
  function sound(c){if(!meta(c).sound)return;try{audio=audio||new (window.AudioContext||window.webkitAudioContext)();audio.resume();let b=audio.createBuffer(1,Math.floor(audio.sampleRate*.24),audio.sampleRate),d=b.getChannelData(0),p=0;for(let i=0;i<d.length;i++){p=(p*.68+(Math.random()*2-1)*.32);d[i]=p*Math.sin(Math.PI*i/d.length)**2*.11;}const s=audio.createBufferSource();s.buffer=b;const f=audio.createBiquadFilter();f.type='bandpass';f.frequency.value=1900;f.Q.value=.5;s.connect(f).connect(audio.destination);s.start()}catch{}}
  function flip(c,dir,nextTab,nextPage){turn=dir>0?'forward':'backward';sound(c);if(nextTab&&nextTab!==c.tab){activePage=nextPage||0;c.setTab(nextTab)}else{activePage=nextPage??activePage;c.refresh()}}
  function advance(c,dir){let i=K.indexOf(c.tab),count=meta(c).pages[c.tab].length;if(dir>0&&activePage<count)flip(c,dir,c.tab,activePage+1);else if(dir<0&&activePage>0)flip(c,dir,c.tab,activePage-1);else{const k=K[(i+dir+4)%4];flip(c,dir,k,dir>0?0:meta(c).pages[k].length)}}
  const planLines=c=>pageText(c).split(/\r?\n/).map(v=>v.trim().replace(/^[-*•]\s*/,'')).filter(Boolean).map(v=>v.slice(0,120)).slice(0,25);
  function attachPlans(c){
    if(c.tab!=='plan')return 0;
    const lines=planLines(c),m=meta(c),pid=pageId(c);
    const history=new Set(Array.isArray(m.pinned[pid])?m.pinned[pid]:lines),old=new Set(c.state.tasks.map(t=>t.text));let n=0;
    const savedBefore=m.pinned[pid], tasksBefore=[...c.state.tasks],closedBefore=c.state.closed;
    for(const line of lines){if(history.has(line))continue;history.add(line);if(old.has(line))continue;old.add(line);c.state.tasks.unshift({id:uuid(),day:c.state.day,text:line,done:false});n++;}
    m.pinned[pid]=[...history].slice(-250);
    if(n){c.state.closed=false;if(!c.save()){c.state.tasks=tasksBefore;c.state.closed=closedBefore;m.pinned[pid]=savedBefore||[];return 0;}c.renderPins?.();c.toast('计划已夹到窗边。')}
    return n;
  }
  const flower='<span class="nv-flower" aria-hidden="true"><i></i><b></b><em></em><s></s></span>';
  const tabs=(c,m)=>'<nav class="nv-index" aria-label="笔记分类">'+K.map((k,i)=>'<button type="button" class="nv-tab '+(c.tab===k?'selected':'')+'" data-act="objBookTab" data-tab="'+k+'" style="--tag:'+cleanColor(m.tabs[k].color)+'" aria-current="'+(c.tab===k?'page':'false')+'" title="长按编辑名称与颜色">'+c.esc(String(m.tabs[k].name||N[i]).slice(0,8))+'</button>').join('')+'</nav>';
  const cover=c=>'<div class="nv-cover-text"><span>窗边手记</span><small>W I N D O W S I D E</small><i></i></div><span class="nv-cover-band"></span><span class="nv-cover-stitch"></span>'+flower;
  function decorations(c,m,pid){
    let items=Array.isArray(m.decor[pid])?m.decor[pid]:[];
    return '<div class="nv-decor-zone" aria-label="纸页上的小物">'+items.map(item=>{
      const x=Math.max(0,Math.min(88,Number(item.x)||0)),y=Math.max(0,Math.min(92,Number(item.y)||0)),type=['note','sticker','tape','photo','stamp'].includes(item.type)?item.type:'note';
      const img=typeof item.image==='string'&&/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(item.image)&&item.image.length<1800000?item.image:'';
      return '<div class="nv-decor nv-'+type+'" style="--x:'+x+'%;--y:'+y+'%;--r:'+Math.max(-14,Math.min(14,Number(item.rotate)||0))+'deg" data-decor="'+c.esc(item.id)+'" tabindex="0" role="group" aria-label="'+({note:'便利贴',tape:'胶带',sticker:'贴纸',photo:'照片',stamp:'日期印章'}[type])+'，可拖动">'+(type==='photo'&&img?'<img src="'+img+'" alt="摘抄照片">':type==='note'?'<textarea class="nv-sticky-editor" aria-label="便利贴文字" maxlength="120" data-sticky="'+c.esc(item.id)+'">'+c.esc(item.text||'')+'</textarea>':type==='stamp'?'<span>'+c.esc(item.text||'')+'</span>':type==='sticker'?'<span class="nv-leaf" aria-hidden="true">❦</span>':'')+'<button type="button" class="nv-remove" data-act="nvRemove" data-id="'+c.esc(item.id)+'" aria-label="取下小物">×</button><span class="nv-drag-grip" aria-hidden="true"></span></div>'
    }).join('')+'</div>';
  }
  function render(c){
    const m=meta(c);lastCtx=c;if(c.tab==='plan'&&!Array.isArray(m.pinned[pageId(c)]))m.pinned[pageId(c)]=planLines(c);const i=K.indexOf(c.tab),label=c.esc(m.tabs[c.tab].name||N[i]),pid=pageId(c),items=m.pages[c.tab];
    if(activePage>items.length)activePage=0;
    const fold=m.marks[pid],closed=!opened;
    return '<div class="obj-layout nv-layout"><div class="nv-book '+(closed?'nv-closed':'nv-open open-book')+' '+(turn?'nv-'+turn:'')+'"><div class="nv-wood-shadow"></div>'+
      '<div class="nv-binding">'+
      '<div class="nv-left-sheet"><div class="nv-quiet-date">'+c.esc(c.state.day.replaceAll('-',' / '))+'</div><div class="nv-left-rule"></div><div class="nv-left-journal"><small>一页一页</small><p>把日子慢慢写下来。</p></div>'+flower+'<div class="nv-decor-desktop-anchor"></div></div>'+
      '<article class="nv-paper" data-pen="'+c.esc(c.state.pen||'ink')+'" data-stock="'+c.esc(c.state.paper||'lines')+'"><header><span class="nv-page-label">'+label+'</span><button type="button" id="pen" aria-label="切换墨色">●</button><button type="button" id="stock" aria-label="切换纸张">'+({dots:'点阵',plain:'素纸',lines:'横线'}[c.state.paper]||'横线')+'</button><span class="nv-date">'+c.esc(c.state.day.replaceAll('-',' / '))+'</span></header>'+
      '<div class="nv-subtabs" aria-label="分类内页"><button type="button" data-act="nvPage" data-page="0" class="'+(!activePage?'is-current':'')+'">第一张</button>'+items.map((p,j)=>'<button type="button" data-act="nvPage" data-page="'+(j+1)+'" class="'+(activePage===j+1?'is-current':'')+'" aria-label="第 '+(j+2)+' 张">'+(j+2)+'</button>').join('')+'<button type="button" data-act="nvNewPage" title="添一张纸" aria-label="添一张纸">＋</button></div>'+
      '<textarea '+(!activePage?'id="noteText"':'data-extra-note="1"')+' class="nv-ink-input" spellcheck="false" placeholder="'+({plan:'今天想做些什么？',list:'慢慢列下这一件件小事。',excerpt:'把喜欢的句子抄在这里。',idea:'留住刚浮现的想法。'}[c.tab])+'" aria-label="'+label+'" maxlength="50000">'+c.esc(pageText(c))+'</textarea>'+
      '<div class="nv-writing-tools">'+(c.tab==='plan'?'<button type="button" data-act="nvPin" title="夹到今日挂绳">夹到窗边</button>':'')+(c.tab==='excerpt'?'<button type="button" data-act="nvStamp">盖日期章</button><label class="nv-file">贴照片<input type="file" data-nv-photo accept="image/jpeg,image/png,image/webp"></label>':'')+'</div>'+
      '<button type="button" class="nv-corner '+(fold?'folded':'')+'" data-act="nvFold" aria-label="'+(fold?'展开折角':'折起重要页')+'" aria-pressed="'+!!fold+'"></button>'+
      '<div class="nv-page-foot"><small id="noteSaved">墨迹留在本机</small><small>'+String(activePage+1).padStart(2,'0')+'</small></div>'+
      '</article><div class="nv-ring-row" aria-hidden="true">'+Array.from({length:10},()=>'<i></i>').join('')+'</div>'+
      tabs(c,m)+decorations(c,m,pid)+
      '<div class="nv-turn-sheet" aria-hidden="true"><i></i><b></b><s></s></div>'+
      '<button type="button" class="nv-cover book-cover" data-act="objBookOpen" aria-label="打开笔记本" '+(closed?'':'tabindex="-1" aria-hidden="true"')+'>'+cover(c)+'</button>'+
      '</div></div>'+
      '<div class="nv-controls"><button data-act="objBookPrev" aria-label="上一页">‹</button><button data-act="nvTools" aria-expanded="'+(editTab==='tools')+'">纸上小物</button><button data-act="nvEditTab" aria-expanded="'+(editTab==='tab')+'">索引</button><button data-act="nvSound" aria-label="翻页声" aria-pressed="'+!!m.sound+'">'+(m.sound?'声 · 开':'声 · 关')+'</button><button data-act="objBookClose" aria-label="合上笔记本">合上</button><button data-act="objBookNext" aria-label="下一页">›</button></div>'+
      (editTab==='tab'?'<div class="nv-tool-panel"><label>索引名 <input type="text" maxlength="8" data-nv-tab-name value="'+label+'"></label><label>纸签色 <input type="color" data-nv-tab-color value="'+cleanColor(m.tabs[c.tab].color)+'"></label><button data-act="nvEditTab">好</button></div>':editTab==='tools'?'<div class="nv-tool-panel"><button data-act="nvDecor" data-kind="note">便利贴</button><button data-act="nvDecor" data-kind="tape">胶带</button><button data-act="nvDecor" data-kind="sticker">贴纸</button><span>拖动摆放，轻取 ×。</span></div>':'')+'</div>';
  }
  function addDecor(c,kind,image=''){const m=meta(c),p=pageId(c);if(!Array.isArray(m.decor[p]))m.decor[p]=[];if(m.decor[p].length>=12){c.toast('纸页上已经放了很多小物。');return}const item={id:uuid(),type:kind,x:12+(m.decor[p].length*19)%56,y:12+(m.decor[p].length*17)%54,rotate:(m.decor[p].length%2?3:-4),text:kind==='stamp'?c.state.day:'',image};m.decor[p].push(item);if(!c.save())m.decor[p].pop();c.refresh()}
  // Import sanitization: strict fixed section keys and bounded extra pages/decoration records.
  window.DeskNotebookV3Sanitize=function(input){
    const raw=input&&typeof input==='object'&&!Array.isArray(input)?input:{};
    const safe={tabs:{},pages:{},decor:{},marks:{},pinned:{},sound:raw.sound===true,decorFullPage:true};
    const str=(v,len)=>typeof v==='string'?v.slice(0,len):'';
    for(let i=0;i<K.length;i++){const k=K[i];
      const t=raw.tabs?.[k];safe.tabs[k]={name:str(t?.name,8)||N[i],color:cleanColor(t?.color||C[i])};
      safe.pages[k]=(Array.isArray(raw.pages?.[k])?raw.pages[k].slice(0,18):[]).map(p=>({id:str(p?.id,80)||uuid(),text:str(p?.text,50000)}));
      for(let j=0;j<=safe.pages[k].length;j++){const pid=j?k+':'+j:k;
        if(raw.marks?.[pid]===true)safe.marks[pid]=true;
        if(k==='plan'&&Array.isArray(raw.pinned?.[pid]))safe.pinned[pid]=raw.pinned[pid].filter(x=>typeof x==='string').map(x=>str(x,120)).slice(-250);
        const ds=Array.isArray(raw.decor?.[pid])?raw.decor[pid].slice(0,12):[];
        safe.decor[pid]=ds.filter(x=>x&&['note','tape','sticker','photo','stamp'].includes(x.type)).map(x=>{const item={id:str(x.id,80)||uuid(),type:x.type,x:Math.max(0,Math.min(88,Number(x.x)||0)),y:Math.max(0,Math.min(92,Number(x.y)||0)),rotate:Math.max(-14,Math.min(14,Number(x.rotate)||0)),text:str(x.text,120),image:x.type==='photo'&&typeof x.image==='string'&&x.image.length<1800000&&/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(x.image)?x.image:''};return raw.decorFullPage?item:legacyToFullPage(item)});
      }
    }
    return safe;
  };
  window.DeskObjectViews.notebook=render;
  window.DeskObjectEnter=function(name){old.enter?.(name);if(name==='notebook'){opened=false;turn='';activePage=0;editTab=''}};
  window.DeskObjectAction=function(c){
    if(c.panel!=='notebook')return old.act?.(c);
    const m=meta(c),d=c.dataset,a=c.action;
    switch(a){
      case 'objBookOpen':opened=true;turn='opening';sound(c);c.refresh();return true;
      case 'objBookClose':if(opened){attachPlans(c);opened=false;turn='close';sound(c);editTab='';c.refresh()}return true;
      case 'objBookTab':if(K.includes(d.tab)&&d.tab!==c.tab){attachPlans(c);opened=true;flip(c,K.indexOf(d.tab)>K.indexOf(c.tab)?1:-1,d.tab,0)}return true;
      case 'objBookPrev':case 'objBookNext':if(opened){attachPlans(c);advance(c,a==='objBookNext'?1:-1)}return true;
      case 'nvPage':if(Number(d.page)!==activePage){attachPlans(c);flip(c,Number(d.page)>activePage?1:-1,c.tab,Number(d.page))}return true;
      case 'nvNewPage':if(m.pages[c.tab].length<18){attachPlans(c);m.pages[c.tab].push({id:uuid(),text:''});c.save();flip(c,1,c.tab,m.pages[c.tab].length)}return true;
      case 'nvPin':attachPlans(c);return true;
      case 'nvFold':m.marks[pageId(c)]=!m.marks[pageId(c)];c.save();c.refresh();return true;
      case 'nvEditTab':editTab=editTab==='tab'?'':'tab';c.refresh();return true;
      case 'nvTools':editTab=editTab==='tools'?'':'tools';c.refresh();return true;
      case 'nvSound':m.sound=!m.sound;c.save();if(m.sound)sound(c);c.refresh();return true;
      case 'nvStamp':addDecor(c,'stamp');return true;
      case 'nvDecor':if(['note','tape','sticker'].includes(d.kind))addDecor(c,d.kind);return true;
      case 'nvRemove':{let p=pageId(c);m.decor[p]=(m.decor[p]||[]).filter(x=>x.id!==d.id);c.save();c.refresh();return true;}
      default:return old.act?.(c);
    }
  };
  window.DeskObjectMounted=function(c){
    if(c.panel!=='notebook')return old.mount?.(c);
    const root=c.root,book=root?.querySelector('.nv-book');if(!book)return;
    const m=meta(c),paper=book.querySelector('.nv-paper');
    if(c.tab==='plan'&&!Array.isArray(m.pinned[pageId(c)])){m.pinned[pageId(c)]=planLines(c);c.save();}
    // Don't call the V2 notebook swipe handler: this surface owns its own gesture.
    if(!opened){book.querySelector('.nv-paper').inert=true;book.querySelector('.nv-index').inert=true;root.querySelector('.nv-controls').hidden=true}
    let sequence=null,held=null,suppress=false,drag=null;
    book.addEventListener('contextmenu',e=>{if(e.target.closest('.nv-tab'))e.preventDefault()});
    book.addEventListener('pointerdown',e=>{
      const tab=e.target.closest('.nv-tab');if(tab){held=setTimeout(()=>{editTab='tab';suppress=true;if(tab.dataset.tab!==c.tab){activePage=0;c.setTab(tab.dataset.tab)}else c.refresh()},520);return}
      const decor=e.target.closest('.nv-decor');if(decor&&!e.target.closest('button,textarea')){const zone=decor.parentElement.getBoundingClientRect(),rect=decor.getBoundingClientRect();drag={decor,zone,item:(m.decor[pageId(c)]||[]).find(x=>x.id===decor.dataset.decor),grabX:e.clientX-rect.left,grabY:e.clientY-rect.top};decor.classList.add('dragging');decor.setPointerCapture?.(e.pointerId);e.preventDefault();return}
      if(opened&&!e.target.closest('input,button,label,.nv-decor,.nv-subtabs,.nv-index')){sequence={x:e.clientX,y:e.clientY,id:e.pointerId,active:false}}
    });
    book.addEventListener('pointermove',e=>{if(drag?.item){const maxX=Math.max(0,100-drag.decor.offsetWidth/drag.zone.width*100),maxY=Math.max(0,100-drag.decor.offsetHeight/drag.zone.height*100);const x=Math.max(0,Math.min(maxX,((e.clientX-drag.grabX-drag.zone.left)/drag.zone.width)*100)),y=Math.max(0,Math.min(maxY,((e.clientY-drag.grabY-drag.zone.top)/drag.zone.height)*100));drag.item.x=x;drag.item.y=y;drag.decor.style.setProperty('--x',x+'%');drag.decor.style.setProperty('--y',y+'%');e.preventDefault();return}if(sequence){const dx=e.clientX-sequence.x,dy=e.clientY-sequence.y;if(!sequence.active&&Math.abs(dx)>16&&Math.abs(dx)>Math.abs(dy)*1.4){sequence.active=true;book.setPointerCapture?.(sequence.id)}if(sequence.active){book.style.setProperty('--turn-drag',(dx<0?Math.max(-165,dx*0.55):Math.min(-15,-180+dx*0.55))+'deg');book.classList.add('nv-dragging')}}});
    const end=e=>{clearTimeout(held);if(drag){drag.decor.classList.remove('dragging');c.save();drag=null;return}if(sequence){const dx=e.clientX-sequence.x,wasActive=sequence.active;sequence=null;book.classList.remove('nv-dragging');book.style.removeProperty('--turn-drag');if(e.type==='pointerup'&&wasActive&&Math.abs(dx)>48){suppress=true;attachPlans(c);advance(c,dx<0?1:-1)}}};
    book.addEventListener('pointerup',end);book.addEventListener('pointercancel',end);
    book.addEventListener('click',e=>{if(suppress){e.stopPropagation();e.preventDefault();suppress=false}},true);
    root.querySelector('[data-nv-tab-name]')?.addEventListener('input',e=>{m.tabs[c.tab].name=e.target.value.slice(0,8);const t=book.querySelector('.nv-tab.selected');if(t)t.textContent=e.target.value||N[K.indexOf(c.tab)];c.save()});
    root.querySelector('[data-nv-tab-color]')?.addEventListener('input',e=>{m.tabs[c.tab].color=cleanColor(e.target.value);book.querySelector('.nv-tab.selected')?.style.setProperty('--tag',m.tabs[c.tab].color);c.save()});
    const editor=book.querySelector('.nv-ink-input');
    editor?.addEventListener('input',e=>{if(activePage){m.pages[c.tab][activePage-1].text=e.target.value;const saved=c.save();const el=book.querySelector('#noteSaved');if(el)el.textContent=saved?'已自动保存':'未保存：空间不足'}});
    editor?.addEventListener('blur',()=>attachPlans(c));
    editor?.addEventListener('keydown',e=>{if(e.key==='Enter'&&(e.metaKey||e.ctrlKey)){e.preventDefault();attachPlans(c)}});
    book.querySelectorAll('[data-sticky]').forEach(el=>el.addEventListener('input',e=>{const item=(m.decor[pageId(c)]||[]).find(v=>v.id===e.target.dataset.sticky);if(item){item.text=e.target.value;c.save()}}));
    root.querySelector('[data-nv-photo]')?.addEventListener('change',async e=>{const file=e.target.files?.[0];if(!file)return;if(!/^image\/(png|jpeg|webp)$/.test(file.type)||file.size>1100000){c.toast('请选择 1MB 内的 JPG、PNG 或 WEBP。');return;}const data=await new Promise(resolve=>{let r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=()=>resolve(null);r.readAsDataURL(file)});if(data&&root.contains(book))addDecor(c,'photo',data)});
    turn='';
  };
})();
