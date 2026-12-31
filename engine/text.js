/* 画上的字：竖排，一句一块，念到哪个字哪个字亮起。
   block: {id, cls, lead, tail, from, to}  from/to 是一句里的字序，长句会在标点处自动分成两三块 */
(LL=>{
const esc=s=>s.replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
/* 竖排时引号的写法 */
const VERT={'“':'﹃','”':'﹄','‘':'﹁','’':'﹂'};
const STOP='，。；：！？、”』」）—…';
class Lettering{
  constructor(host){this.host=host;this.live=new Map()}
  clear(){this.live.forEach(b=>b.el.remove());this.live.clear()}
  /* 默认每句一块；opts[id] 可以改样式、停留时间，或给 false 不显示 */
  static compile(M,opts={},max=44){
    const out=[],vert=LL.vertical!==false;
    for(const it of M.sc.items){ const o=opts[it.id]; if(o===false)continue; const cuts=(o&&o.cut?o.cut.map(w=>it.text.indexOf(w)):split(it.text,(o&&o.max)||max)),P=[0,...cuts,it.text.length];
      for(let k=0;k<P.length-1;k++){const a=P[k],b=P[k+1],first=k===0,last=k===P.length-2;
        out.push(Object.assign({lead:.35,tail:1.0},o||{},{it,from:a,to:b,key:it.id+':'+a,role:it.role,
          a:(first?it.t0:it.c[a])-(first?(o&&o.lead!=null?o.lead:.35):.12),b:last?it.t1+(o&&o.tail!=null?o.tail:1.0):it.c[b]-.12}))} }
    out.sort((x,y)=>x.a-y.a); for(let i=0;i<out.length-1;i++)if(!out[i].overlap&&out[i].b>out[i+1].a-.12)out[i].b=out[i+1].a-.12; return out;
  }
  static html(it,from=0,to=it.text.length,vert=true){
    const T=it.text; let h='',i=from; const rb=(it.rb||[]).filter(r=>r[0]>=from&&r[0]<to);
    const one=(a,b)=>`<span class="w${T[a]==='—'?' dash':''}" data-i="${a}">${T[a]==='—'?`<i style="--n:${b-a}">${T.slice(a,b)}</i>`:esc([...T.slice(a,b)].map(c=>vert&&VERT[c]||c).join(''))}</span>`;
    while(i<to){ const r=rb.find(r=>r[0]===i); if(r){h+=`<ruby>${Array.from({length:r[1]},(_,k)=>one(i+k,i+k+1)).join('')}<rt>${esc(r[2])}</rt></ruby>`;i+=r[1];continue}
      let n=1; if('—…'.includes(T[i]))while(i+n<to&&T[i+n]===T[i])n++; else if(T.codePointAt(i)>65535)n=2; h+=one(i,i+n); i+=n }
    return h }
  draw(blocks,t){
    for(const b of blocks){ const on=t>=b.a&&t<b.b; let L=this.live.get(b.key);
      if(on&&!L){const e=LL.el('div','block '+(b.cls||'')+(b.role&&b.role!==LL.teller?' speech r-'+b.role:''),b.html?b.html(b):Lettering.html(b.it,b.from,b.to)); if(b.to-b.from>66)e.classList.add('long'); this.host.append(e);
        L={el:e,w:[...e.querySelectorAll('.w')].map(n=>({n,i:+n.dataset.i}))};this.live.set(b.key,L);e.offsetWidth;e.classList.add('in')}
      if(L&&on){ if(L.out){L.out=false;L.el.classList.remove('out');L.el.classList.add('in')} for(const w of L.w){const lit=t>=b.it.c[w.i]-.05;if(w.l!==lit){w.l=lit;w.n.classList.toggle('lit',lit)}} if(b.update)b.update(L.el,t,b) }
      if(!on&&L&&!L.out){L.out=true;L.el.classList.add('out');L.el.classList.remove('in');const el=L.el;setTimeout(()=>{if(L.out){el.remove();if(this.live.get(b.key)===L)this.live.delete(b.key)}},750)}
    } }
}
/* 在标点后面断开，每块不超过 max 个字，各块长短尽量相近 */
function split(s,max){ const n=Math.ceil(s.length/max); if(n<2)return[]; const cuts=[]; let from=0;
  for(let k=1;k<n;k++){const want=from+(s.length-from)/(n-k+1);let best=-1,score=1e9;for(let i=from+6;i<s.length-5;i++)if(STOP.includes(s[i-1])&&!STOP.includes(s[i])&&!'—…'.includes(s[i])){const d=Math.abs(i-want)+('，、'.includes(s[i-1])?2.5:0);if(d<score){score=d;best=i}}if(best<0)break;cuts.push(best);from=best} return cuts }
LL.Lettering=Lettering;LL.esc=esc;
})(LL);
