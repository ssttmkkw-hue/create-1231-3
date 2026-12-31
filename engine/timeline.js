/* 故事时间。每一场有一条朗读录音，录音本身就是时钟。
   画面、音乐、灯光只说“某句开头”“某个词出口的时刻”，从不写死秒数；重录之后一切自动对齐。
   item: {id, role, text, t0, t1, c:[每个字开口的时刻]} */
(LL=>{
class Moments{
  constructor(sc){this.sc=sc;this.by={};sc.items.forEach(i=>this.by[i.id]=i);this.dur=sc.dur}
  i(id){const x=this.by[id];if(!x)throw Error('没有这一句 '+id+' @'+this.sc.id);return x}
  s(id,o=0){return this.i(id).t0+o} e(id,o=0){return this.i(id).t1+o}
  /* 某个词开口的时刻（第 n 次出现） */
  w(id,word,o=0,n=0){const it=this.i(id);let k=-1;for(let j=0;j<=n;j++){k=it.text.indexOf(word,k+1);if(k<0)throw Error(`${id} 里没有「${word}」`)}return it.c[k]+o}
  speaking(t){for(const i of this.sc.items)if(t>i.t0-.25&&t<i.t1+.2)return true;return false}
  at(t){let r=null;for(const i of this.sc.items)if(t>=i.t0-.05)r=i;return r}
}
/* 时钟跟着录音走。录音加载不了时，故事仍按钟表时间无声地讲下去。 */
class Clock{
  constructor(mixer){this.m=mixer;this.a=mixer.voice;this.t=0;this.rate=1;this.playing=false;this.mute=true;this.dur=0;this.last=0}
  async open(url,dur,at){
    const tok=this.tok=(this.tok||0)+1; this.dur=dur;this.t=at;this.mute=true;this.a.pause(); this.waiting=true;
    try{const b=await LL.blob(url);if(tok!==this.tok)return;LL.forget(url);const u=URL.createObjectURL(b),old=this.url;this.url=u;
      await new Promise((y,n)=>{const ok=()=>{off();y()},no=()=>{off();n(Error('voice'))},off=()=>{this.a.removeEventListener('loadedmetadata',ok);this.a.removeEventListener('error',no)};this.a.addEventListener('loadedmetadata',ok);this.a.addEventListener('error',no);this.a.src=u;this.a.load()});
      if(old)URL.revokeObjectURL(old); if(tok!==this.tok)return; this.a.playbackRate=this.rate;this.a.preservesPitch=true;this.a.currentTime=this.t;this.mute=false}
    catch(e){if(tok!==this.tok)return;console.warn('录音加载失败，无声继续',e.message)}
    this.waiting=false; if(this.playing)this.go();
  }
  go(){this.playing=true;this.last=performance.now();if(!this.mute&&!this.waiting){const p=this.a.play();if(p)p.catch(e=>{if(e.name==='NotAllowedError'){this.playing=false;this.onblocked&&this.onblocked()}})}}
  stop(){this.playing=false;this.a.pause()}
  seek(t){this.t=LL.clamp(t,0,this.dur);if(!this.mute&&!this.waiting)this.a.currentTime=Math.min(this.t,(this.a.duration||this.dur)-.02);this.last=performance.now()}
  setRate(r){this.rate=r;this.a.playbackRate=r}
  tick(now){
    const dt=Math.min(.5,(now-this.last)/1000);this.last=now; if(!this.playing||this.waiting)return this.t;
    if(this.mute)this.t+=dt*this.rate;
    else{const c=this.a.currentTime; if(this.a.ended)this.t=this.dur; else if(this.a.paused||this.a.readyState<3)this.t=c; else{this.t+=dt*this.rate;const d=c-this.t;this.t=Math.abs(d)>.12?c:this.t+d*.12}}
    this.t=Math.min(this.t,this.dur); return this.t;
  }
}
LL.Moments=Moments;LL.Clock=Clock;
})(LL);
