/* 界面：封面、播放条、目录、原文、语速。能少就少；故事进行时从不自己跳出来。 */
(LL=>{
const {el,on,store,mmss,esc}=LL; const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
class Interface{
  constructor(p){ this.p=p;this.w=p.work;this.L=p.work.words; this.build(); this.bind(); }
  build(){
    const p=this.p,w=this.w; $('#ticks').innerHTML=p.scenes.slice(1).map(s=>`<i style="left:${s.off/p.total*100}%"></i>`).join('');
    $('#scenelist').innerHTML=p.scenes.map((s,i)=>s.num?`<li><button data-i="${i}"><b>${s.num}</b><span>${esc(s.title)}</span><em>${mmss(s.off)}</em></button></li>`:'').join('');
    let h='',para=null; for(const s of p.scenes){ if(!s.num)continue; h+=`<section class="chap" id="read-${s.id}"><h2><span>${s.num}</span>${esc(s.title)}</h2>`; const ps=[];
      for(const i of s.items){const pr=i.id.match(/^p\d+/)[0];if(!ps.length||ps[ps.length-1].id!==pr||i.kind==='date')ps.push({id:pr,s:[],k:i.kind});ps[ps.length-1].s.push(i)}
      for(const q of ps){h+=(q.k==='date'?`<p class="date">`:`<p>`)+q.s.map(i=>`<span class="s" data-s="${i.id}">${this.marked(i)}</span>`).join('')+'</p>'} h+='</section>'}
    $('#pages').innerHTML=h; this.rs=new Map($$('#pages .s').map(n=>[n.dataset.s,n])); 
    $('#rate').innerHTML=(w.rates||[.8,.9,1,1.15,1.3,1.5]).map(r=>`<button data-r="${r}">${r}</button>`).join('');
  }
  /* 原文里的词可以点开注释 */
  marked(it){ const ns=(this.w.notes||[]).filter(n=>n.at===it.id).map(n=>({n,i:it.text.indexOf(n.word)})).filter(x=>x.i>=0).sort((a,b)=>a.i-b.i); let h='',k=0; const V=LL.Lettering;
    for(const{n,i}of ns){h+=V.html(it,k,i,false)+`<button class="g" data-n="${this.w.notes.indexOf(n)}">${V.html(it,i,i+n.word.length,false)}</button>`;k=i+n.word.length} return h+V.html(it,k,it.text.length,false) }
  bind(){
    const p=this.p,T=this,click=(s,f)=>{const n=$(s);n&&on(n,'click',f)};
    /* 打开书时铺满屏幕，手机固定竖着。两件事都必须在读者自己的点按里请求；系统不许（iPhone、部分内置浏览器）就保持原样 */
    const D=document,R=D.documentElement,can=()=>D.fullscreenEnabled||D.webkitFullscreenEnabled,isFull=()=>D.fullscreenElement||D.webkitFullscreenElement,phone=matchMedia('(pointer:coarse)').matches&&Math.min(screen.width,screen.height)<700;
    const fill=async()=>{if(!can()||isFull())return;try{await(R.requestFullscreen?R.requestFullscreen({navigationUI:'hide'}):R.webkitRequestFullscreen())}catch{return}if(phone)try{await screen.orientation.lock('portrait')}catch{}};
    const leave=()=>D.exitFullscreen?D.exitFullscreen():D.webkitExitFullscreen(),later=()=>{p.resize();setTimeout(()=>p.resize(),350)}; for(const n of['fullscreenchange','webkitfullscreenchange'])on(D,n,later); on(window,'orientationchange',later);
    const tilt=()=>{const O=window.DeviceOrientationEvent;if(!phone||!O||T.tilting)return;T.tilting=true;const go=()=>on(window,'deviceorientation',e=>{if(e.gamma==null)return;T.g0=T.g0==null?[e.gamma,e.beta]:[T.g0[0]*.995+e.gamma*.005,T.g0[1]*.995+e.beta*.005];p.pt=[LL.clamp((e.gamma-T.g0[0])/22,-1,1),LL.clamp((e.beta-T.g0[1])/22,-1,1)]});if(!O.requestPermission)go()};
    click('#open',()=>{p.begin();fill();tilt()}); click('#resume',()=>{const s=store.get(p.key+'pos');p.begin(s);fill();tilt()}); click('#onlyread',()=>{p.started=true;D.body.classList.add('started');p.go(0,0,false);p.setMode('read')});
    click('#goon',()=>{p.sentence(0);p.play();fill();tilt()}); click('#restart',()=>{p.go(0,0,true);p.mixer.unlock();fill();tilt()});
    click('#play',()=>p.toggle()); click('#prev',()=>p.sentence(-1)); click('#next',()=>p.sentence(1));
    $$('[data-panel]').forEach(b=>on(b,'click',()=>T.panel(b.dataset.panel,b))); $$('.panel .x').forEach(b=>on(b,'click',()=>T.panel(null))); on($('#shade'),'click',()=>T.panel(null));
    click('#toread',()=>p.setMode(p.mode==='read'?'story':'read'));
    on($('#scenelist'),'click',e=>{const b=e.target.closest('button');if(!b)return;T.panel(null);p.started=true;D.body.classList.add('started');p.mixer.unlock();const i=+b.dataset.i;if(p.mode==='read'){p.go(i,0,p.clock.playing);$('#read-'+p.scenes[i].id).scrollIntoView({block:'start'})}else p.go(i,0,true)});
    const sk=$('#seek'); on(sk,'input',()=>{T.drag=true;T.wake();const g=sk.value/1000*p.total;$('#now').textContent=mmss(g);let s=p.scenes[0];p.scenes.forEach(q=>{if(q.off<=g)s=q});$('#where').textContent=T.name(s)}); on(sk,'change',()=>{T.drag=false;p.seekGlobal(sk.value/1000*p.total);T.sceneChanged()});
    on($('#rate'),'click',e=>{const b=e.target.closest('button');if(b){p.rate(+b.dataset.r);T.sync()}});
    click('#full',()=>isFull()?leave():fill()); if(!can())$('#full').hidden=true;
    on($('#pages'),'click',e=>{const g=e.target.closest('.g');if(g){e.stopPropagation();T.note(+g.dataset.n);return}const s=e.target.closest('.s');if(s&&!String(getSelection()))p.goSentence(s.dataset.s,true)});
    on($('#note'),'click',()=>$('#note').classList.remove('on'));
    click('#again',()=>{D.body.classList.remove('epilogue');p.go(0,0,true)}); click('#epiread',()=>{D.body.classList.remove('epilogue');p.setMode('read');scrollTo(0,0);$('#read').scrollTop=0});
    const st=$('#stage'); on(window,'pointermove',e=>{if(e.pointerType==='mouse'){p.pt=[(e.clientX/innerWidth-.5)*2,(e.clientY/innerHeight-.5)*2];if(Math.abs(e.movementX)+Math.abs(e.movementY)>3)T.wake()}},{passive:true}); on($('#bar'),'pointerdown',()=>{D.body.classList.remove('back');T.wake()});
    /* 点一下画面：控制条出现或收起。故事自己走的时候从不打扰 */
    on(st,'click',e=>{if(e.target.closest('button')||!p.started)return;D.body.classList.contains('awake')&&e.pointerType!=='mouse'?T.sleep():T.wake()});
    on(D,'keydown',e=>{if(e.ctrlKey||e.metaKey||e.altKey)return;const g=e.target;if(e.key==='Escape'){if($('#note.on'))$('#note').classList.remove('on');else if(T.open)T.panel(null);else if(p.mode==='read')p.setMode('story');return}
      if((e.key===' '&&g.tagName!=='BUTTON')||e.key==='k'){e.preventDefault();if(!p.started){p.begin();fill()}else p.toggle();T.wake()} if(g.type==='range'||!p.started)return; if(e.key==='ArrowRight')p.sentence(1);else if(e.key==='ArrowLeft')p.sentence(-1);else if(e.key==='PageDown'&&p.mode!=='read')p.go(p.idx+1);else if(e.key==='PageUp'&&p.mode!=='read')p.go(p.idx-1);else if(e.key==='f')$('#full').click()});
    if('mediaSession'in navigator){try{navigator.mediaSession.metadata=new MediaMetadata({title:this.w.title,artist:this.w.author});const m=navigator.mediaSession;m.setActionHandler('play',()=>p.play());m.setActionHandler('pause',()=>p.pause());m.setActionHandler('previoustrack',()=>p.sentence(-1));m.setActionHandler('nexttrack',()=>p.sentence(1))}catch{}}
    const pos=store.get(p.key+'pos'),known=x=>x&&x.s&&x.s!==p.scenes[0].id&&p.scenes.some(s=>s.id===x.s); if(known(pos)&&Date.now()-pos.at<18e5)setTimeout(()=>p.back(pos));
    const hot=window.claude&&window.claude.hot; if(hot)try{hot.snapshot&&hot.snapshot(()=>p.started&&!p.finished?{s:p.scene.id,t:p.clock.t,m:p.mode,at:Date.now()}:{});const h=d=>{if(known(d)&&Date.now()-d.at<18e5)p.back(d)};hot.ready?hot.ready(h):h(hot.data)}catch{}
    if(known(pos)){$('#resume').hidden=false;$('#resume em').textContent=p.scenes.find(s=>s.id===pos.s).title}
  }
  name(s){return s.num?s.num+'　'+s.title:s.title}
  wake(){document.body.classList.add('awake');this.idleAt=performance.now()+3600}
  sleep(){if(!this.open&&!this.drag)document.body.classList.remove('awake')}
  panel(id,btn){ $$('.panel').forEach(n=>n.classList.toggle('on',n.id===id&&!n.classList.contains('on'))); this.open=$('.panel.on')?id:null; document.body.classList.toggle('panelled',!!this.open); $$('[data-panel]').forEach(b=>b.setAttribute('aria-expanded',this.open===b.dataset.panel)); if(this.open==='scenes'){const c=$('#scenelist .cur');c&&c.scrollIntoView({block:'nearest'})} }
  sync(){ const p=this.p,pl=p.clock.playing,b=$('#play');b.classList.toggle('is-playing',pl);b.setAttribute('aria-label',pl?this.L.pause:this.L.play); $$('#rate button').forEach(b=>b.classList.toggle('cur',+b.dataset.r===p.prefs.rate)); $('#toread span').textContent=p.mode==='read'?this.L.story:this.L.read }
  sceneChanged(){ const p=this.p; $('#where').textContent=this.name(p.scene); $$('#scenelist button').forEach(b=>b.classList.toggle('cur',+b.dataset.i===p.idx)); this.lastS=null }
  tick(t){ const p=this.p; if(!this.drag){const g=p.global,k=Math.round(g*4);if(k!==this.k){this.k=k;$('#seek').value=g/p.total*1000;$('#seek').style.setProperty('--v',g/p.total*100+'%');$('#now').textContent=mmss(g);$('#left').textContent=mmss(p.total)}}
    if(performance.now()>(this.idleAt||0)&&document.body.classList.contains('awake'))this.sleep();
    if(p.mode==='read'){const it=p.scene.M.at(t);if(it&&it.id!==this.lastS){this.lastS=it.id;$$('#pages .s.cur').forEach(n=>n.classList.remove('cur'));const n=this.rs.get(it.id);if(n&&(p.clock.playing||t>0)){n.classList.add('cur');if(p.clock.playing){const r=n.getBoundingClientRect(),h=innerHeight;if(r.top<h*.14||r.bottom>h*.70)n.scrollIntoView({block:'center',behavior:p.calm?'auto':'smooth'})}}}} }
  modeChanged(m){ this.lastS=null; this.sceneChanged(); if(m==='read')requestAnimationFrame(()=>{const it=this.p.clock.t>.1&&this.p.scene.M.at(this.p.clock.t),n=it&&this.rs.get(it.id);if(n)n.scrollIntoView({block:'center'})}) }
  note(i){const n=this.w.notes[i],d=$('#note');d.innerHTML=`<h4>${esc(n.head||n.word)}</h4><p>${esc(n.text)}</p>`;d.classList.add('on')}
  ended(){ this.sceneChanged(); clearTimeout(this.ep); this.ep=setTimeout(()=>{if(this.p.finished)document.body.classList.add('epilogue')},this.w.epilogueAfter||9000) }
}
LL.Interface=Interface;
})(LL);
