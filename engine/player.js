/* 播放器：指挥画面、文字、声音。
   竖屏：画铺满整屏，字竖排在画的下部。横屏：左边一幅画，右边直行的字，四周是这幅画自己的余光。 */
(LL=>{
const {el,on,clamp,ramp,lerp,store,mmss}=LL; const $=s=>document.querySelector(s);
class Player{
  constructor(work){
    this.work=work; this.key=work.id+'.'; LL.teller=work.teller||'N'; const old=store.get(this.key+'prefs',{})||{}; this.prefs={rate:old.rate||1};
    this.mixer=new LL.Mixer({}); this.clock=new LL.Clock(this.mixer); this.clock.setRate(this.prefs.rate); this.clock.onblocked=()=>this.sync();
    this.scenes=work.timing.scenes; let o=0; this.scenes.forEach((s,i)=>{s.i=i;s.off=o;o+=s.dur;s.M=new LL.Moments(s)}); this.total=o; this.idx=0; this.mode='story'; this.tim=0; this.ptr=[0,0];this.pt=[0,0]; this.fired=0; this.compiled=new Map();
    this.over=$('#over').getContext('2d'); this.letters=new LL.Lettering($('#letters'));
    const small=Math.min(screen.width,screen.height)<700; this.dprMax=small?2:1.75; this.q=1; this.easel=new LL.Easel($('#paint'),{max:small?1500:1700,force2d:/[?&]canvas2d/.test(location.search)});
    this.calm=LL.reducedOS.matches; on(LL.reducedOS,'change',()=>{this.calm=LL.reducedOS.matches;document.body.classList.toggle('calm',this.calm)}); document.body.classList.toggle('calm',this.calm);
    this.resize(); on(window,'resize',()=>this.resize()); new ResizeObserver(()=>this.resize()).observe($('#stage'));
    this.ui=new LL.Interface(this); if(document.fonts)Promise.all([...document.fonts].map(f=>f.load().catch(()=>{}))).then(()=>{LL.fx.forget();this.fontsReady=true}); this.frame=this.frame.bind(this); requestAnimationFrame(this.frame);
    on(document,'visibilitychange',()=>{ if(document.hidden){ this.save(); if(this.clock.playing) this.hiddenTimer=setInterval(()=>this.step(performance.now(),true),400) } else{ clearInterval(this.hiddenTimer);
      /* 接完电话或亮屏回来：系统可能把声音停了 */
      if(this.clock.playing){this.mixer.unlock();const a=this.mixer.voice;if(a.paused&&!a.ended)this.clock.go()} } }); on(window,'pagehide',()=>this.save());
  }
  rate(v){this.prefs.rate=v;store.set(this.key+'prefs',this.prefs);this.clock.setRate(v)}
  resize(){const r=$('#stage').getBoundingClientRect(); if(!r.width)return; this.cw=r.width;this.ch=r.height; const d=Math.min(devicePixelRatio||1,this.dprMax,2400/Math.max(r.width,r.height,1))*this.q; this.d=d; this.W=Math.round(r.width*d);this.H=Math.round(r.height*d); this.portrait=r.height>r.width*1.05; const c=this.over.canvas;c.width=this.W;c.height=this.H;
    if(this.portrait)this.art=[0,0,this.W,this.H]; else{const h=Math.round(this.H*.90),w=Math.round(Math.min(h*.76,this.W*.46));this.art=[Math.round(Math.max(this.W*.05,this.W*.40-w*.5)-w*.12),Math.round((this.H-h)/2),w,h]}
    document.body.classList.toggle('portrait',this.portrait); const st=document.documentElement.style;st.setProperty('--artr',(this.art[0]+this.art[2])/d+'px') }
  get scene(){return this.scenes[this.idx]}
  comp(i){ const s=this.scenes[i]; if(!s)return null; let c=this.compiled.get(i); if(!c){c=this.work.scenes[s.id](s.M,this);c.blocks=LL.Lettering.compile(s.M,c.text||{},this.work.maxchars||44);const A=q=>this.work.base+'audio/'+q+'.mp3';c.cues=(c.cues||[]).map((q,k)=>Object.assign({key:s.id+k},q,{path:A(q.path)}));c.sfx=(c.sfx||[]).map(q=>Object.assign({},q,{path:A(q.path)})).sort((a,b)=>a.at-b.at);this.compiled.set(i,c)} return c}
  img(n){return this.work.base+'art/'+n+'.webp'}
  aud(n){return this.work.base+'audio/'+n+'.mp3'}
  pic(n){const a=[this.img(n)];if(this.work.maps[n])a.push(this.img(n+'.map'));return a}
  preload(i){ const c=this.comp(i); if(!c)return Promise.resolve(); const p=(c.pictures||[]).flatMap(n=>this.pic(n)).map(x=>this.easel.load(x)); if(this.mixer.ctx){[...c.cues,...c.sfx].forEach(q=>this.mixer.load(q.path));(c.bedList||[]).forEach(b=>this.mixer.load(this.aud(b)))} return Promise.all(p) }
  async go(i,t=0,play=this.clock.playing){
    i=clamp(i,0,this.scenes.length-1); this.idx=i; this.letters.clear(); this.fired=t; this.finished=false; this.after=0; this.clock.playing=play; const s=this.scene; this.comp(i);
    const voice=this.clock.open(this.aud('voice-'+s.id),s.dur,clamp(t,0,s.dur-.05)); this.preload(i); this.sync(); this.ui.sceneChanged(); this.save();
    await voice; if(this.idx!==i)return; clearTimeout(this.ahead); this.ahead=setTimeout(()=>{this.preload(i+1);if(this.scenes[i+1])LL.blob(this.aud('voice-'+this.scenes[i+1].id)).catch(()=>{});this.trim()},1500);
  }
  trim(){const keep=new Set();for(const j of[this.idx,this.idx+1]){const c=this.compiled.get(j);if(c){[...c.cues,...c.sfx].forEach(q=>keep.add(q.path));(c.bedList||[]).forEach(b=>keep.add(this.aud(b)))}}this.mixer.drop(keep)}
  play(){this.mixer.unlock(); if(this.finished){this.go(0,0,true);return} this.clock.go(); this.preload(this.idx); this.sync()}
  pause(){this.clock.stop();this.save();this.sync()}
  toggle(){this.clock.playing?this.pause():this.play()}
  seek(t){t=clamp(t,0,this.scene.dur-.02);this.clock.seek(t);this.fired=t;this.letters.clear();this.finished=false;document.body.classList.remove('epilogue');this.save();this.sync()}
  seekGlobal(g){g=clamp(g,0,this.total-.1);let i=0;this.scenes.forEach((s,k)=>{if(s.off<=g)i=k});const t=g-this.scenes[i].off;i===this.idx?this.seek(t):this.go(i,t)}
  get global(){return this.scene.off+this.clock.t}
  /* 前一句 / 后一句 */
  sentence(d){ const its=this.scene.items,t=this.clock.t; let k=-1;its.forEach((x,i)=>{if(t>=x.t0-.12)k=i});
    if(d<0){ if(k>=0&&t-its[k].t0>1.6)return this.seek(its[k].t0-.1); if(k>0)return this.seek(its[k-1].t0-.1); if(this.idx>0){const p=this.scenes[this.idx-1].items;return this.go(this.idx-1,p[p.length-1].t0-.1)} return this.seek(0)}
    if(d===0)return this.seek(k>=0?its[k].t0-.1:0); if(k+1<its.length)return this.seek(its[k+1].t0-.1); if(this.idx<this.scenes.length-1)this.go(this.idx+1) }
  goSentence(id,play){const i=this.scenes.findIndex(s=>s.M.by[id]);if(i<0)return;const t=Math.max(0,this.scenes[i].M.s(id)-.1);if(play)this.mixer.unlock();i===this.idx?this.seek(t):this.go(i,t,play||this.clock.playing);if(play&&!this.clock.playing)this.play()}
  save(){if(this.started&&!this.finished)store.set(this.key+'pos',{s:this.scene.id,t:+this.clock.t.toFixed(2),m:this.mode,at:Date.now()})}
  sync(){document.body.classList.toggle('playing',this.clock.playing);if(this.clock.playing)document.body.classList.remove('back','epilogue');this.ui&&this.ui.sync()}
  frame(now){ requestAnimationFrame(this.frame); if(document.hidden)return; this.step(now) }
  step(now,hidden){
    const dt=Math.min(.1,(now-(this.prev||now))/1000);this.prev=now; const t=this.clock.tick(now),s=this.scene,c=this.comp(this.idx),M=s.M; if(!this.calm)this.tim+=dt;
    if(this.clock.playing){
      for(const q of c.sfx)if(q.at>this.fired&&q.at<=t&&t-q.at<.6)this.mixer.hit(q.path,q); if(t>this.fired)this.fired=t;
      if(t>=s.dur-.04&&!this.finished){ if(this.idx<this.scenes.length-1){this.go(this.idx+1,0,true)} else {this.finished=true;this.clock.stop();this.after=now;store.set(this.key+'pos',null);this.ui.ended();this.sync()} }
    }
    const playing=this.clock.playing||this.finished, beds={}; if(this.started){const b=c.beds?c.beds(t):{};for(const k in b)beds[this.aud(k)]=b[k]}
    this.mixer.setBeds(beds,playing); this.mixer.setCues(c.cues,t,this.clock.playing,this.clock.rate); this.mixer.setDuck(this.clock.playing&&M.speaking(t));
    if(now-(this.saved||0)>4000&&this.clock.playing){this.saved=now;this.save()}
    if(hidden)return;
    if(this.mode==='story'){
      for(let i=0;i<2;i++)this.ptr[i]+=(this.pt[i]-this.ptr[i])*Math.min(1,dt*3);
      this.last=this.views; const e=this.env(t); this.views={}; this.over.setTransform(1,0,0,1,0,0);this.over.clearRect(0,0,this.W,this.H);
      this.easel.begin(this.W,this.H,[.045,.036,.03]); let missing=false; const list=(c.planes(e)||[]).filter(Boolean), lit=e.lit;
      const put=q=>{q.img=this.img(q.pic);if(this.work.maps[q.pic])q.map=this.img(q.pic+'.map');if(this.calm){q.par=[0,0];q.sway=0;q.breathe=null} if(!q.lit)q.lit=lit; if(!this.easel.plane(q,this.tim))missing=true};
      /* 横屏：画的余光铺满四周 */
      if(!this.portrait)for(const q of list)if(q.pic&&!q.px)put(Object.assign({},q,{px:[0,0,this.W,this.H],soft:6.2,relief:0,mist:0,grain:.15,vig:.75,grade:[(q.grade?q.grade[0]:1)*.46,1.2,.05,1],lamp:null,par:[0,0],cam:[q.cam?q.cam[0]:.5,q.cam?q.cam[1]:.5,1.02]}));
      for(const q of list){ if(q.sprite){this.easel.sprite(q);continue} if(q.steam){this.easel.steam(q,this.tim);continue} q.px=q.px||this.art; if(!this.portrait&&q.ragged==null)q.ragged=9*this.d; put(q);
        const ent=this.easel.tex.get(q.img); if(ent&&ent.ok)this.views[q.pic]={U:LL.Easel.view(ent.w,ent.h,q.px[2],q.px[3],q.cam||[.5,.5,1]),px:q.px} }
      $('#wait').classList.toggle('on',missing&&this.started&&(this.missFor=(this.missFor||0)+dt)>.7); if(!missing)this.missFor=0;
      if(c.over){this.over.save();if(!this.portrait){this.over.beginPath();this.over.rect(...this.art);this.over.clip()}c.over(e);this.over.restore()}
      /* 每一场在暗里结束，在暗里开始 */
      if(this.clock.playing){const i=this.idx,d=s.dur;LL.fx.wash(e,'#0b0908',Math.max(i>0?1-ramp(t,0,1.3):0,i<this.scenes.length-1?ramp(t,d-1.2,d-.04):0))}
      if(this.started)this.letters.draw(c.blocks,t);
      this.easel.evict(this.dprMax>1.8?14:22); this.pace(dt);
    }
    this.ui.tick(t);
  }
  /* 手机吃力时，把画布略缩小，而不是变慢 */
  pace(dt){ if(dt>0){this.avg=lerp(this.avg||.016,dt,.03); this.n=(this.n||0)+1; if(this.n>140&&this.avg>.034&&this.q>.55){this.q*=.82;this.n=0;this.resize()} } }
  env(t){ const p=this,A=this.art,tm=this.tim; const par=(k=1)=>[this.ptr[0]*.012*k+Math.sin(tm*.21)*.0042*k,this.ptr[1]*.007*k+Math.cos(tm*.17)*.0026*k];
    return{t,tim:tm,W:this.W,H:this.H,art:A,u:A[3]/900,d:this.d,portrait:this.portrait,calm:this.calm,ctx:this.over,par,player:p,finished:this.finished,after:this.finished?(performance.now()-this.after)/1000:0,
      /* 照着颜料的那盏灯：自己慢慢游移，也跟着手指或手机的倾斜 */
      lit:[.34+.22*Math.sin(tm*.13)+this.ptr[0]*.35,.26+.10*Math.cos(tm*.11)+this.ptr[1]*.25],
      px:(x,y)=>[A[0]+x*A[2],A[1]+y*A[3]],
      /* 画里的一点（0..1）现在在屏幕哪里；第三个数是画宽的一单位 */
      at:(pic,u,v)=>{const q=this.views[pic]||this.last?.[pic];return q?[q.px[0]+((u-q.U[0])/q.U[2]+.5)*q.px[2],q.px[1]+((v-q.U[1])/q.U[3]+.5)*q.px[3],q.px[2]/q.U[2]]:null} } }
  setMode(m){ if(m===this.mode)return; this.mode=m; document.body.dataset.mode=m; this.letters.clear(); this.resize(); this.ui.modeChanged(m); this.sync() }
  /* 页面被重新载入（出了新版，或手机内存不够）：回到刚才那一刻，等一次点按 */
  back(at){ const i=this.scenes.findIndex(s=>s.id===at.s); if(this.started||i<0)return; this.started=true; document.body.classList.add('started'); this.go(i,at.t,false); if(at.m==='read')this.setMode('read'); else{$('#back h2').textContent=this.scene.title;document.body.classList.add('back')} }
  begin(at){ this.mixer.unlock(); this.started=true; document.body.classList.add('started'); if(at){const i=this.scenes.findIndex(s=>s.id===at.s);this.go(Math.max(0,i),at.t,true)}else this.go(0,0,true) }
}
LL.Player=Player;
/* 镜头：一张张画之间慢慢叠化。list: [{at, pic, cam:[[秒,[x,y,放大]],…], x:叠化秒数, …}] */
LL.shots=(e,list)=>{ const t=e.t,out=[]; let k=-1; list.forEach((s,i)=>{if(t>=s.at)k=i}); if(k<0)k=0;
  const mk=(s,a)=>{ const loc=t-s.at,kc=s.cam||[[0,[.5,.5,1.03]],[16,[.5,.5,1.12]]]; const cam=e.calm?kc[kc.length-1][1].slice():LL.keys(loc,kc); const q=Object.assign({cam,par:e.par(s.depth==null?1:s.depth),focus:.55,a},s.fx?s.fx(loc,t,e):{},{pic:s.pic}); for(const n of['sway','glow','breathe','dof','vig','grade','lamp','amb','focus','tint','mist','mcol','relief','soft','lit'])if(s[n]!=null&&q[n]==null)q[n]=typeof s[n]==='function'?s[n](loc,t,e):s[n]; return q };
  const s=list[k],x=s.x==null?1.8:s.x,p=x?ramp(t,s.at,s.at+x):1; if(k>0&&p<1)out.push(mk(list[k-1],1)); const q=mk(s,1); if(k>0)q.a=p; if(s.ink&&p<1){q.a=1;q.ink=p} out.push(q); return out };
})(LL);
