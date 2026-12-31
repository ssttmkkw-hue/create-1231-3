/* 上层画布上的小东西：雪、尘、落叶、压暗。全部是时间的函数，拖动进度也不会乱。 */
(LL=>{
const {hash,noise,clamp,lerp,ramp,ease}=LL; const TAU=Math.PI*2;
const cache=new Map(); const memo=(k,w,h,f)=>{w=Math.max(1,Math.ceil(w));h=Math.max(1,Math.ceil(h));let c=cache.get(k);if(!c||c.width!==w||c.height!==h){c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);cache.set(k,c);if(cache.size>40)cache.delete(cache.keys().next().value)}return c};
const flake=()=>memo('flake',64,64,g=>{const r=g.createRadialGradient(32,32,0,32,32,31);r.addColorStop(0,'rgba(255,253,248,1)');r.addColorStop(.35,'rgba(250,250,252,.75)');r.addColorStop(1,'rgba(240,244,255,0)');g.fillStyle=r;g.fillRect(0,0,64,64)});
const leaf=()=>memo('leaf',64,64,g=>{g.translate(32,32);const l=g.createLinearGradient(-20,-10,20,10);l.addColorStop(0,'#6d4a22');l.addColorStop(.5,'#a8742f');l.addColorStop(1,'#5a3a1b');g.fillStyle=l;g.beginPath();g.moveTo(-26,2);g.bezierCurveTo(-12,-15,12,-14,27,-1);g.bezierCurveTo(12,11,-10,14,-26,2);g.fill();g.strokeStyle='rgba(40,24,10,.6)';g.lineWidth=1.4;g.beginPath();g.moveTo(-30,3);g.lineTo(25,-1);g.stroke()});
const fx={
  /* 三层远近的雪；amt 多少 0..1，wind 风 −1..1；lit(x,y) 可给雪花一点灯色 */
  snow(e,{amt=.6,wind=.2,seed=0,near=1,far=1,box,a=1,speed=1,keep}={}){ if(a<=.01)return;const g=e.ctx,[X,Y,W,H]=box||e.art,f=flake(),t=e.tim*speed; g.save(); g.beginPath();g.rect(X,Y,W,H);g.clip(); if(keep)keep(g);
    for(const[k,n,sz,sp,al]of [[0,105*far,2.4,.045,.55],[1,52*far,4.8,.075,.7],[2,11*near,15,.14,.26]]){ const N=n*amt*(W/H>1?1:.62); for(let i=0;i<N;i++){const s=i*7.13+k*401+seed*97,v=sp*(.7+.6*hash(s)),y=((hash(s+1)+t*v)%1.1)-.05,x=((hash(s+2)+wind*t*v*.8+.018*Math.sin(t*(.5+hash(s+3))+s)+y*wind*.25)%1.1+1.1)%1.1-.05,z=sz*(.6+.8*hash(s+4))*e.u;g.globalAlpha=a*al*(.5+.5*hash(s+5));g.drawImage(f,X+x*W-z,Y+y*H-z,z*2,z*2)}} g.restore() },
  /* 光里的浮尘，box 是画上的位置（0..1） */
  dust(e,{n=30,a=.35,box=[0,0,1,1],col}={}){ if(a<=.01)return;const g=e.ctx,f=flake(),[X,Y,W,H]=e.art;g.save();g.globalCompositeOperation='screen';for(let i=0;i<n;i++){const x=box[0]+box[2]*((hash(i)+.02*e.tim*(hash(i+9)-.4)+.03*Math.sin(e.tim*.3+i))%1+1)%1,y=box[1]+box[3]*(((hash(i+3)-.008*e.tim*(.5+hash(i+4)))%1+1)%1),z=(1.0+2.3*hash(i+5)*hash(i+6))*e.u;g.globalAlpha=a*(.3+.7*noise(e.tim*.5+i*3,i));g.drawImage(f,X+x*W-z,Y+y*H-z,z*2,z*2)}g.restore() },
  leaves(e,{n=9,a=1,wind=.6,box}={}){ if(a<=.01)return;const g=e.ctx,f=leaf(),[X,Y,W,H]=box||e.art;g.save();for(let i=0;i<n;i++){const v=.05+.05*hash(i+3),k=((hash(i)+e.tim*v)%1.25)-.1,x=((hash(i+1)+wind*k*.9+.05*Math.sin(e.tim*(.7+hash(i))+i*2))%1.2+1.2)%1.2-.1,z=(7+13*hash(i+7)**2)*e.u;g.save();g.globalAlpha=a*(.45+.5*hash(i+2));g.translate(X+x*W,Y+k*H);g.rotate(e.tim*(.6+hash(i+5))*(i%2?1:-1)+i);g.scale(1,.35+.65*Math.abs(Math.sin(e.tim*(1+hash(i+8))+i)));g.drawImage(f,-z,-z,z*2,z*2);g.restore()}g.restore() },
  /* 从高处斜照进来的光柱 */
  shaft(e,{x=.7,y=-.05,ang=.5,len=1.1,w0=.05,w1=.30,a=.2,col='255,226,170'}={}){ if(a<=.01)return;const g=e.ctx,[X,Y,W,H]=e.art;g.save();g.beginPath();g.rect(X,Y,W,H);g.clip();g.globalCompositeOperation='screen';g.translate(X+x*W,Y+y*H);g.rotate(ang);const L=len*H;for(let i=0;i<5;i++){const o=(i-2)*.17,k=a*(.55+.45*noise(e.tim*.16+i*7,i))*(i===2?1:.7),q=g.createLinearGradient(0,0,0,L);q.addColorStop(0,`rgba(${col},${k*.55})`);q.addColorStop(.5,`rgba(${col},${k*.28})`);q.addColorStop(1,`rgba(${col},0)`);g.fillStyle=q;g.filter='none';g.beginPath();g.moveTo((o-w0)*W*.6,0);g.lineTo((o+w0)*W*.6,0);g.lineTo((o*2+w1)*W*.6,L);g.lineTo((o*2-w1)*W*.6,L);g.fill()}g.restore() },
  /* 一团柔光（灯、火） */
  glow(e,x,y,r,a,col='255,190,96'){ if(a<=.01)return;const g=e.ctx;g.save();g.globalCompositeOperation='screen';const fl=.86+.14*Math.sin(e.tim*2.3)*Math.sin(e.tim*3.9+1),q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,`rgba(${col},${a*fl})`);q.addColorStop(.35,`rgba(${col},${a*.38*fl})`);q.addColorStop(1,`rgba(${col},0)`);g.fillStyle=q;g.fillRect(x-r,y-r,r*2,r*2);g.restore() },
  wash(e,col,a,box){ if(a<=0)return;const g=e.ctx;g.save();g.globalAlpha=clamp(a);g.fillStyle=col;g.fillRect(...(box||[0,0,e.W,e.H]));g.restore() },
};
fx.memo=memo;fx.forget=()=>cache.clear();LL.fx=fx;
})(LL);
