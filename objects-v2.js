'use strict';
/* Tactile scene views. All persistent data and standard actions remain in app.js.
   These renderers model the desk objects themselves, not an application panel. */
(() => {
 const local={name:null,bookOpen:false,turn:'',screen:'home',drawerOpen:false,drawerAdd:false,drawerItem:null,letterCompose:false,letterItem:null,quoteIndex:0,workAdd:false};
 const pageTabs=[['plan','计划'],['list','清单'],['excerpt','摘抄'],['idea','灵感']];
 const number=(n)=>String(n).padStart(2,'0');
 const dayDisplay=day=>String(day||'').replaceAll('-',' / ');
 const attrs=(n,id)=>'data-act="'+n+'" data-id="'+id+'"';
 const physical=(content,extra='')=>'<div class="obj-layout '+extra+'">'+content+'</div>';
 const control=(name,text,extra='',label='')=>'<button type="button" class="obj-control" data-act="'+name+'" '+extra+(label?' aria-label="'+label+'"':'')+'>'+text+'</button>';
 const small=(name,text,extra='')=>'<button type="button" class="obj-small" data-act="'+name+'" '+extra+'>'+text+'</button>';
 const textInput=(n,ph,extra='')=>'<input name="'+n+'" placeholder="'+ph+'" '+extra+'>';
 const coverTexture='<i class="book-weave"></i><i class="cover-band"></i><i class="cover-rule"></i><span class="cover-stamp">WINDOWSIDE<small>一页一页，慢慢写。</small></span><i class="book-ribbon"></i>';
 const flower='<span class="pressed-flower" aria-hidden="true"><i></i><i></i><i></i><b></b><b></b></span>';
 function enter(name){
  local.name=name;local.bookOpen=false;local.turn='';local.screen='home';local.drawerOpen=false;local.drawerAdd=false;local.drawerItem=null;local.letterCompose=false;local.letterItem=null;local.quoteIndex=0;local.workAdd=false;
 }
 function pageTurn(dir,ctx){
  let i=pageTabs.findIndex(([k])=>k===ctx.tab);i=(i+dir+pageTabs.length)%pageTabs.length;
  local.turn=dir>0?'forward':'backward';ctx.setTab(pageTabs[i][0]);
 }
 function notebook(c){
  let n=Math.max(0,pageTabs.findIndex(([k])=>k===c.tab)),name=pageTabs[n][1];
  const title='<span class="cover-sign">我的笔记</span>'+coverTexture;
  if(!local.bookOpen) return physical('<div class="book-stage closed-book"><button type="button" class="book-cover" data-act="objBookOpen" aria-label="打开笔记本">'+title+'</button><span class="object-pencil"></span></div><span class="obj-whisper">轻点封面，翻开一页</span>','notebook-view');
  return physical('<div class="book-stage open-book '+(local.turn?'turn-'+local.turn:'first-open')+'"><div class="book-spread"><div class="book-left"><span class="page-kicker">'+name+'</span><span class="page-date">'+dayDisplay(c.state.day)+'</span><span class="page-margin-rule"></span><span class="page-sentence">把想记的<br>留在纸上。</span><span class="page-index">No. '+number(n+1)+'</span>'+flower+'</div><div class="book-right"><span class="page-date page-date-right">'+dayDisplay(c.state.day)+'</span><textarea id="noteText" class="paper-editor" placeholder="从一行开始……" spellcheck="false" aria-label="'+name+'">'+c.esc(c.state.notes[c.tab])+'</textarea><span class="page-index page-index-right" id="noteSaved">本机自动保存</span></div><div class="book-spine"></div><i class="book-ribbon"></i><div class="page-top-fold"></div></div><div class="book-tabs" aria-label="笔记页签">'+pageTabs.map(([k,txt],i)=>'<button type="button" class="edge-tab t'+i+(k===c.tab?' current':'')+'" data-act="objBookTab" data-tab="'+k+'" aria-label="'+txt+'" aria-current="'+(k===c.tab?'page':'false')+'">'+txt+'</button>').join('')+'</div><div class="page-nav">'+control('objBookPrev','‹','','上一页')+small('objBookClose','合上')+control('objBookNext','›','','下一页')+'</div></div>','notebook-view');
 }
 function excerpts(c){
  const count=c.state.quotes.length;
  local.quoteIndex=Math.max(0,Math.min(local.quoteIndex,count-1));
  const q=c.state.quotes[local.quoteIndex];
  return physical('<div class="book-stage quote-book"><div class="book-spread"><div class="book-left quote-read"><span class="page-kicker">摘抄</span><span class="page-date">'+(q?dayDisplay(q.day):'')+'</span>'+(q?'<blockquote>'+c.esc(q.text)+'</blockquote><cite>'+c.esc(q.from||'')+'</cite>'+small('removeQuote','取下这页','data-id="'+q.id+'"'):'<span class="page-sentence">一片空白，<br>等一句喜欢的话。</span>')+flower+'<span class="page-index">'+(count?number(local.quoteIndex+1)+' / '+number(count):'00')+'</span></div><div class="book-right quote-write"><span class="page-date page-date-right">今日摘抄</span><form data-form="quote"><textarea class="paper-editor" name="text" placeholder="抄下一句喜欢的话……" aria-label="摘抄内容" maxlength="3000" required></textarea><input name="from" placeholder="出处（选填）" maxlength="150" aria-label="出处"><button class="paper-save">留在书页</button></form></div><div class="book-spine"></div></div><div class="page-nav">'+control('objQuotePrev','‹','','上一篇摘抄')+'<span class="obj-whisper ink">夹花书签</span>'+control('objQuoteNext','›','','下一篇摘抄')+'</div></div>','notebook-view excerpts-view');
 }
 function screen(c){
  const computerIcon=(name,title,sub,css)=>'<button type="button" class="screen-app '+css+'" data-act="objScreen" data-app="'+name+'" aria-label="'+title+'"><span class="app-icon"><i></i><b></b></span><strong>'+title+'</strong><small>'+sub+'</small></button>';
  const inside=local.screen==='home'
   ?'<div class="desktop-clock">'+new Date().toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit',hour12:false})+'</div><div class="desktop-apps">'+computerIcon('game','游戏','小小游乐场','game-icon')+computerIcon('chat','聊天','留一个话题','chat-icon')+computerIcon('works','作品','挂绳上的创作','works-icon')+'</div>'
   :'<div class="screen-window"><button class="screen-window-close" data-act="objScreen" data-app="home" aria-label="关闭窗口">×</button><div class="window-symbol '+(local.screen==='game'?'game-icon':'chat-icon')+'"><i></i><b></b></div><strong>'+(local.screen==='game'?'小小游乐场':'安静聊天')+'</strong><p>这扇窗口，留待未来打开。</p></div>';
  return physical('<div class="monitor-stage"><div class="monitor-frame"><div class="monitor-display">'+inside+'<span class="dock-line"></span></div><span class="monitor-led"></span></div><div class="monitor-neck"></div><div class="monitor-foot"></div><div class="keyboard" aria-hidden="true"><div></div></div></div>','computer-view');
 }
 function timer(c){
  const active=!!c.state.timer, action=active?'stopTimer':'startTimer';
  return physical('<div class="focus-stage '+(active?'burning':'')+'"><div class="focus-glow"></div><div class="focus-objects"><button class="candle-click" type="button" data-act="'+action+'" aria-label="'+(active?'吹灭蜡烛':'点燃蜡烛')+'"><div class="timer-candle-box"><div class="timer-candle" id="timerCandle"><div class="flame"></div></div></div><div class="candle-dish"></div></button><button class="glass-click" type="button" data-act="'+action+'" aria-label="'+(active?'结束专注':'翻转沙漏，开始专注')+'"><div class="hourglass" id="hourglass"><i class="glass-pillar left"></i><i class="glass-pillar right"></i><div class="glass-top"><div class="sand" id="sandTop"></div></div><div class="sand-fall"></div><div class="glass-bottom"><div class="sand" id="sandBottom"></div></div></div></button></div><div id="timerRead" class="focus-clock">--:--</div><span class="obj-whisper">'+(active?'火光正安静地燃着。':'点蜡烛，或翻转沙漏')+'</span><div class="obj-duration">'+[5,15,25,45,60].map(n=>'<button type="button" data-act="duration" data-min="'+n+'" '+(active?'disabled':'')+' class="'+(n===c.duration?'selected':'')+'">'+n+'<small> 分</small></button>').join('')+'</div><details class="focus-record"><summary>专注记录</summary>'+(c.state.focus.length?c.state.focus.slice(0,8).map(r=>'<div>'+dayDisplay(r.day)+'　'+Math.round(r.seconds/60)+' 分钟'+(r.complete?'':' · 已结束')+'</div>').join(''):'<div>等一段安静的时间。</div>')+'</details></div>','timer-view');
 }
 function taskCard(c,t,i){
  return '<article class="hung-card paper-tag" style="--tilt:'+(-4+(i*7)%9)+'deg"><i class="wood-clip"><b></b></i><button type="button" class="tag-main" '+attrs('toggleTask',t.id)+' aria-label="取下纸条：'+c.esc(t.text)+'"><span>'+c.esc(t.text)+'</span><small>取下完成</small></button>'+small('removeTask','×','data-id="'+t.id+'" aria-label="移除纸条"')+'</article>';
 }
 function tasks(c){
  const todo=c.state.tasks.filter(t=>!t.done),done=c.state.tasks.filter(t=>t.done);
  return physical('<div class="rope-stage task-rope"><div class="rope-line"></div><div class="hung-cards">'+todo.map((t,i)=>taskCard(c,t,i)).join('')+(todo.length?'':'<article class="hung-card empty-tag"><i class="wood-clip"></i><span>一张空白纸</span></article>')+'</div><div class="task-bottom"><form class="loose-paper task-compose" data-form="task"><input name="text" placeholder="今天想……" aria-label="新增今日纸条" required maxlength="120"><button type="submit" class="ink-action">夹到绳上</button></form>'+(done.length?'<div class="finished-stack"><span>取下的纸条</span>'+done.map(t=>'<div><button class="finished-note" data-act="toggleTask" data-id="'+t.id+'" aria-label="重新夹上纸条：'+c.esc(t.text)+'">'+c.esc(t.text)+'</button>'+small('removeTask','×','data-id="'+t.id+'" aria-label="移除完成纸条"')+'</div>').join('')+'</div>':'')+'</div></div>','rope-view tasks-view');
 }
 function works(c){
  if(c.workOpen){
   let w=c.state.works.find(x=>x.id===c.workOpen);
   if(w)return physical('<div class="polaroid-focus"><figure class="polaroid large">'+(w.image?'<img src="'+c.esc(w.image)+'" alt="'+c.esc(w.title)+'">':'<div class="web-paper"><i></i><span>网页作品</span></div>')+'<figcaption>'+c.esc(w.title)+'</figcaption></figure><div class="object-actions">'+(c.safeUrl(w.url)?'<a class="obj-control" href="'+c.esc(c.safeUrl(w.url))+'" target="_blank" rel="noreferrer noopener">打开作品</a>':'')+control('worksBack','挂回绳上')+'</div></div>','rope-view works-view');
  }
  const cards=c.state.works.map((w,i)=>'<article class="hung-card hung-work" style="--tilt:'+(-5+(i*7)%11)+'deg"><i class="wood-clip"></i><button type="button" class="polaroid" '+attrs('viewWork',w.id)+' aria-label="放大作品：'+c.esc(w.title)+'">'+(w.image?'<img src="'+c.esc(w.image)+'" alt="'+c.esc(w.title)+'">':'<div class="web-paper"><i></i><span>网页作品</span></div>')+'<span>'+c.esc(w.title)+'</span></button>'+small('removeWork','×','data-id="'+w.id+'" aria-label="取下作品"')+'</article>');
  return physical('<div class="rope-stage"><div class="rope-line"></div><div class="hung-cards">'+cards.join('')+'<article class="hung-card"><i class="wood-clip"></i><button class="polaroid add-polaroid" data-act="objWorkAdd" aria-label="新增作品"><span>＋</span><small>挂一张新作品</small></button></article></div>'+(local.workAdd?'<form class="loose-paper work-compose" data-form="work">'+textInput('title','作品名字','required maxlength="80" aria-label="作品名字"')+'<input name="url" type="url" placeholder="网页链接（选填）" aria-label="网页链接"><label class="file-line">选择图片（2 MB 以内）<input name="image" type="file" accept="image/png,image/jpeg,image/webp,image/gif"></label><div class="paper-btns"><button type="submit" class="ink-action">夹到绳上</button>'+small('objWorkAdd','收起')+'</div></form>':'')+'</div>','rope-view works-view');
 }
 function drawerItem(c,item){
  const i=['链接卡','信','贴纸','糖果','收藏小物'].indexOf(item.type);
  return '<article class="drawer-piece dp'+(i<0?0:i)+'"><button type="button" class="piece-physical" '+attrs('objDrawerView',item.id)+' aria-label="'+c.esc(item.type+'：'+item.title)+'"><i class="piece-mark"><b></b></i><span>'+c.esc(item.title)+'</span><small>'+c.esc(item.type)+'</small></button>'+small('removeDrawer','×','data-id="'+item.id+'" aria-label="移除 '+c.esc(item.title)+'"')+'</article>';
 }
 function drawer(c){
  let item=c.state.drawer.find(q=>q.id===local.drawerItem);
  if(!local.drawerOpen)return physical('<div class="drawer-case"><button type="button" class="drawer-front" data-act="objDrawerOpen" aria-label="拉开抽屉"><span class="drawer-handle"></span></button></div><p class="obj-whisper">拉开木抽屉</p>','drawer-view');
  return physical('<div class="drawer-case drawer-open"><div class="drawer-tray"><div class="drawer-pieces">'+c.state.drawer.map(item=>drawerItem(c,item)).join('')+'<article class="drawer-piece add-piece"><button data-act="objDrawerAdd" type="button" aria-label="新增小物" class="piece-physical"><span class="plus-mark">＋</span><small>放入小物</small></button></article></div>'+(item?'<div class="drawer-inspect loose-paper"><strong>'+c.esc(item.title)+'</strong><small>'+c.esc(item.type)+'</small>'+(c.safeUrl(item.detail)?'<a class="ink-action" target="_blank" rel="noopener noreferrer" href="'+c.esc(c.safeUrl(item.detail))+'">打开链接</a>':'<p>'+c.esc(item.detail||'')+'</p>')+small('objDrawerBack','放回去')+'</div>':local.drawerAdd?'<form class="drawer-add loose-paper" data-form="drawer"><select name="type" aria-label="物件类型"><option>链接卡</option><option>信</option><option>贴纸</option><option>糖果</option><option>收藏小物</option></select>'+textInput('title','小物的名字','required maxlength="80" aria-label="小物的名字"')+textInput('detail','链接或备注（选填）','maxlength="1000" aria-label="链接或备注"')+'<div class="paper-btns"><button class="ink-action" type="submit">放进抽屉</button>'+small('objDrawerAdd','收起')+'</div></form>':'')+'</div><button type="button" class="drawer-front" data-act="objDrawerOpen" aria-label="合上抽屉"><span class="drawer-handle"></span></button></div>','drawer-view');
 }
 function letter(c){
  let letters=c.state.letters;
  const selected=letters.find(l=>l.id===local.letterItem);
  if(selected&&selected.open){
   return physical('<div class="mail-stage open-mail"><div class="envelope-back"></div><article class="letter-paper"><span class="page-date">'+dayDisplay(selected.date)+'</span><h2>'+c.esc(selected.title)+'</h2><div class="letter-words">'+c.esc(selected.text)+'</div><span class="page-index">留给未来的自己</span></article><div class="envelope-pocket"></div></div><div class="object-actions">'+control('objLetterBack','收回信封')+small('removeLetter','移除这封信','data-id="'+selected.id+'"')+'</div>','letter-view');
  }
  if(local.letterCompose){
   return physical('<div class="mail-stage composing-mail"><div class="envelope-back"></div><form class="letter-paper" data-form="letter"><input name="title" placeholder="给未来的自己" aria-label="信封标题" maxlength="80" required><label class="date-line">拆信日期<input name="date" type="date" value="'+c.esc(c.state.day)+'" min="'+c.esc(c.state.day)+'" required></label><textarea name="text" class="paper-editor" placeholder="见字如晤……" aria-label="信正文" maxlength="10000" required></textarea><div class="paper-btns"><button class="ink-action" type="submit">封入信封</button>'+small('objLetterCompose','收起')+'</div></form></div>','letter-view');
  }
  return physical('<div class="envelopes-stage">'+letters.map((m,i)=>'<article class="mail-piece" style="--tilt:'+(-4+(i*5)%9)+'deg"><button type="button" class="letter-envelope '+(m.open?'unsealed':'')+'" '+attrs('objLetterRead',m.id)+' aria-label="信封：'+c.esc(m.title)+'"><i class="env-flap"></i><span class="env-address">'+c.esc(m.title)+'<small>'+dayDisplay(m.date)+' 拆封</small></span><span class="wax-seal">'+(m.open?'·':'')+'</span></button>'+small('removeLetter','×','data-id="'+m.id+'" aria-label="移除信封"')+'</article>').join('')+'<article class="mail-piece blank-mail"><button type="button" class="letter-envelope" data-act="objLetterCompose" aria-label="写一封信"><i class="env-flap"></i><span class="env-address">写给未来<small>一封新信</small></span><span class="wax-seal blank-seal">＋</span></button></article></div>','letter-view');
 }
 // The room photography is retained, using a tight crop of the actual tea, flowerpot, and rabbit.
 // Crop coordinates are fractional in the new 3:1 pano; object-level views remain image-based.
 function photoCrop(x,y,w,h,cls=''){
  let left=Math.max(0,Math.min(1-w,x-w/2)),top=Math.max(0,Math.min(1-h,y-h/2));
  return '<div class="obj-real-photo '+cls+'" style="--crop-size:'+(100/w).toFixed(2)+'% '+(100/h).toFixed(2)+'%;--crop-pos:'+(100*left/(1-w)).toFixed(2)+'% '+(100*top/(1-h)).toFixed(2)+'%;--crop-ratio:'+(3*w/h).toFixed(3)+'"></div>';
 }
 function tea(c){
  const hot=!!c.state.teaAt&&Date.now()-c.state.teaAt<180000;
  return physical('<div class="photo-object tea-photo"><button type="button" id="paperCup" class="photo-touch '+(hot?'hot':'')+'" data-act="pourTea" aria-label="倒一杯热茶">'+photoCrop(.740,.637,.145,.57,'cup-crop')+'<div class="tea-steam" aria-hidden="true"><i></i><i></i><i></i></div></button><span id="teaText" class="obj-whisper">'+(hot?'热气慢慢散去。':'轻点茶杯，倒一杯热茶。')+'</span></div>','single-photo-view');
 }
 function plant(c){
  const wet=!!c.state.waterAt&&Date.now()-c.state.waterAt<2400;
  return physical('<div class="photo-object plant-photo"><button type="button" class="photo-touch '+(wet?'watered':'')+'" data-act="water" aria-label="浇水">'+photoCrop(.887,.505,.200,.75,'plant-crop')+'<span class="watering-drops" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span></button><span class="obj-whisper" id="plantReply">'+(wet?'叶子上落了几滴水。':'轻点盆栽，给它一点水。')+'</span>'+(c.state.waterCount?'<small class="obj-data">浇水 '+c.state.waterCount+' 次</small>':'')+'</div>','single-photo-view');
 }
 function rabbit(c){
  return physical('<div class="photo-object rabbit-photo"><button type="button" class="photo-touch rabbit-touch" data-act="patRabbit" aria-label="摸摸小灰灰的耳朵">'+photoCrop(.862,.775,.210,.45,'rabbit-crop')+'</button><span id="rabbitReply" class="obj-whisper">轻点耳朵，陪它一会儿。</span></div>','single-photo-view');
 }
 window.DeskObjectViews={notebook,excerpts,computer:screen,candle:timer,tasks,works,drawer,letter,tea,plant,rabbit};
 window.DeskObjectEnter=enter;
 window.DeskObjectSubmitted=function(kind){switch(kind){case 'quote':local.quoteIndex=0;break;case 'drawer':local.drawerAdd=false;local.drawerItem=null;break;case 'letter':local.letterCompose=false;local.letterItem=null;break;case 'work':local.workAdd=false;break;}};
 window.DeskObjectAction=function(ctx){
  const d=ctx.dataset||ctx.event?.target?.closest('[data-act]')?.dataset||{},a=ctx.action||d.act;
  switch(a){
   case 'objBookOpen':local.bookOpen=true;local.turn='';ctx.refresh();return true;
   case 'objBookClose':local.bookOpen=false;local.turn='';ctx.refresh();return true;
   case 'objBookTab':if(d.tab!==ctx.tab){local.turn=pageTabs.findIndex(([k])=>k===d.tab)>pageTabs.findIndex(([k])=>k===ctx.tab)?'forward':'backward';ctx.setTab(d.tab)}return true;
   case 'objBookPrev':pageTurn(-1,ctx);return true;
   case 'objBookNext':pageTurn(1,ctx);return true;
   case 'objQuotePrev':local.quoteIndex=Math.max(0,local.quoteIndex-1);ctx.refresh();return true;
   case 'objQuoteNext':local.quoteIndex=Math.min(Math.max(0,ctx.state.quotes.length-1),local.quoteIndex+1);ctx.refresh();return true;
   case 'objScreen':if(d.app==='works'){(ctx.open||ctx.setPanel)?.('works');return true}local.screen=d.app;ctx.refresh();return true;
   case 'objDrawerOpen':local.drawerOpen=!local.drawerOpen;local.drawerAdd=false;local.drawerItem=null;ctx.refresh();return true;
   case 'objDrawerAdd':local.drawerAdd=!local.drawerAdd;local.drawerItem=null;ctx.refresh();return true;
   case 'objDrawerView':local.drawerItem=d.id;local.drawerAdd=false;ctx.refresh();return true;
   case 'objDrawerBack':local.drawerItem=null;ctx.refresh();return true;
   case 'objLetterCompose':local.letterCompose=!local.letterCompose;local.letterItem=null;ctx.refresh();return true;
   case 'objLetterRead':{const m=ctx.state.letters.find(x=>x.id===d.id);if(!m)return true;if(m.date>ctx.state.day){ctx.toast(dayDisplay(m.date)+' 再打开这封信。');return true}m.open=true;local.letterItem=m.id;local.letterCompose=false;ctx.save();ctx.refresh();return true}
   case 'objLetterBack':local.letterItem=null;ctx.refresh();return true;
   case 'objWorkAdd':local.workAdd=!local.workAdd;ctx.refresh();return true;
   default:return false;
  }
 };
 window.DeskObjectMounted=function(ctx){
  const root=ctx.root;
  if(!root)return;
  // Native form success refreshes the view; local display mode follows the just-saved data.
  const openBook=root.querySelector('.open-book');
  if(openBook){
   let sx=null,sy=null;
   openBook.addEventListener('touchstart',e=>{if(e.touches.length===1&&!e.target.closest('textarea,input,button')){sx=e.touches[0].clientX;sy=e.touches[0].clientY}},{passive:true});
   openBook.addEventListener('touchend',e=>{if(sx===null||!e.changedTouches.length)return;const dx=e.changedTouches[0].clientX-sx,dy=e.changedTouches[0].clientY-sy;sx=null;if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy)*1.3)pageTurn(dx<0?1:-1,ctx)},{passive:true});
   local.turn='';
  }
  const rabbitTouch=root.querySelector('.rabbit-touch');
  if(rabbitTouch)rabbitTouch.addEventListener('click',()=>{rabbitTouch.classList.remove('petted');void rabbitTouch.offsetWidth;rabbitTouch.classList.add('petted')});
 };
})();
