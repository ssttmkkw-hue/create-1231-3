/* 《孔乙己》分场。时刻全部取自朗读：T.s(句) 句首 · T.e(句) 句尾 · T.w(句,'词') 那个词出口的一瞬。
   每一场交出：planes 画面 · over 画上的东西 · text 字的样式 · beds 环境声 · cues 音乐 · sfx 单声 */
LL.work.scenes=(LL=>{
const {ramp,lerp,pulse,clamp,ease,easeOut,hash,noise,fx,shots}=LL;
/* 画里要紧的位置（0..1），看着原画量出来的 */
const AT={
  street:{door:[.40,.62]}, counter:{steam:[[.30,.53,.42,.40]],lamp:[.40,.30]}, bowl:{steam:[[.475,.485,.34,.38]]}, boy:{steam:[[.385,.59,.62,.50]]},
  coins:{hand:[.50,.335],grid:[[.335,.450],[.495,.455],[.655,.451],[.310,.527],[.480,.533],[.650,.528],[.290,.607],[.470,.613],[.650,.608]],size:.134},
  nail:{chars:[[.265,.440],[.405,.482],[.545,.524],[.685,.566]],size:.125}, warmbowl:{steam:[[.555,.555,.34,.42]]},
  ledger:{board:[.268,.440,.062,-.356,.23]}, wall:{board:[.466,.330,.098,0],lamp:[.16,.56],door:[.805,.297,.195,.52]},
};
const CHALK='236,231,218';
const S=(pic,cam,o)=>Object.assign({pic,cam},o);
/* 粉板上的字：毛笔蘸白粉写的，擦过会留下淡淡的影子 */
function chalk(e,pic,B,cols,{k=1,wipe=0,a=1}={}){ if(a<=.01)return; const c=e.at(pic,B[0],B[1]); if(!c)return; const g=e.ctx,z=B[2]*c[2]; let n=0; const total=cols.join('').length;
  g.save();g.translate(c[0],c[1]);g.rotate(B[3]||0);g.transform(1,B[4]||0,B[5]||0,1,0,0);
  cols.forEach((col,ci)=>{const x=(cols.length/2-ci-.5)*z*1.32,y0=-col.length*z*1.04/2+z*.52; [...col].forEach((ch,i)=>{const q=clamp(k*total-n++); if(q<=0)return; const im=glyph(ch,z),w=im.width/2; const y=y0+i*z*1.04; const gone=wipe>0?ramp(wipe,(y-y0)/(col.length*z*1.1)*.6,(y-y0)/(col.length*z*1.1)*.6+.3):0;
    g.save(); if(q<1){g.beginPath();g.rect(x-w,y-w,w*2,w*2*ease(q)*1.05);g.clip()} g.globalAlpha=a*(1-.90*gone)*.92; if(gone>0)g.translate(z*.12*gone,z*.05*gone); g.drawImage(im,x-w,y-w); if(gone>.05){g.globalAlpha=a*.16*gone*(1-gone*.6);g.drawImage(im,x-w+z*.22,y-w+z*.03,w*2.1,w*2)} g.restore()})}); g.restore() }
const glyph=(ch,z)=>fx.memo('chalk'+ch,Math.max(20,z*1.4),Math.max(20,z*1.4),(g,w,h)=>{g.font=`${w/1.4}px Brush,Kai,serif`;g.textAlign='center';g.textBaseline='middle';g.fillStyle=`rgb(${CHALK})`;g.fillText(ch,w/2,h/2);g.globalCompositeOperation='destination-out';for(let i=0;i<w*14;i++){const s=i*3.7+ch.charCodeAt(0),r=.4+1.1*hash(s+2);g.globalAlpha=.10+.45*hash(s+3)**3;g.beginPath();g.arc(hash(s)*w,hash(s+1)*h,r*w/110,0,7);g.fill()}});
/* 描红纸：红色空心字，念到哪个，墨就填到哪个 */
const RED=['上大人','孔乙己','化三千','七十士'];
function miaohong(e,ink,a=1){ if(a<=.01)return; const g=e.ctx,[X,Y,W,H]=e.art; const z=Math.min(W*.205,H*.118),cx=X+W*.5,cy=Y+H*(e.portrait?.40:.47); g.save();g.globalAlpha=a;g.translate(cx,cy);g.rotate(-.012);
  const gw=z*1.10,x0=gw*2; g.lineWidth=Math.max(1,z*.012);g.strokeStyle='rgba(168,58,44,.42)'; for(let i=0;i<=4;i++){g.beginPath();g.moveTo(x0-i*gw,-gw*1.5);g.lineTo(x0-i*gw,gw*1.5);g.stroke()} for(let j=0;j<=3;j++){g.beginPath();g.moveTo(-x0,-gw*1.5+j*gw);g.lineTo(x0,-gw*1.5+j*gw);g.stroke()} g.lineWidth=Math.max(1.5,z*.022);g.strokeRect(-x0-z*.05,-gw*1.5-z*.05,gw*4+z*.1,gw*3+z*.1);
  RED.forEach((col,ci)=>[...col].forEach((ch,j)=>{const x=x0-gw*(ci+.5),y=(j-1)*gw,im=red(ch,z),w=im.width/2; g.globalAlpha=a*.88;g.drawImage(im,x-w,y-w); const k=ci===1?ink[j]:0; if(k>0){const m=inked(ch,z);g.save();g.beginPath();const yy=y-w+w*2*ease(k)*1.02;g.moveTo(x-w,y-w);g.lineTo(x+w,y-w);g.lineTo(x+w,yy-w*.16);g.lineTo(x-w,yy+w*.16);g.fill&&g.clip();g.globalAlpha=a*.94;g.drawImage(m,x-w,y-w);g.restore()}})); g.restore() }
const red=(ch,z)=>fx.memo('red'+ch,z*1.2,z*1.2,(g,w,h)=>{g.font=`${w/1.3}px Kai,serif`;g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';g.strokeStyle='#ab3a2b';g.lineWidth=w*.030;g.strokeText(ch,w/2,h/2);g.globalCompositeOperation='destination-out';g.lineWidth=.5;g.fillText(ch,w/2,h/2);g.globalAlpha=.25;for(let i=0;i<160;i++){g.beginPath();g.arc(hash(i+w)*w,hash(i+9)*h,w*.008*hash(i+4)+.3,0,7);g.fill()}});
const inked=(ch,z)=>fx.memo('ink'+ch,z*1.2,z*1.2,(g,w,h)=>{g.font=`${w/1.27}px Kai,serif`;g.textAlign='center';g.textBaseline='middle';g.fillStyle='#17120f';g.fillText(ch,w/2,h/2);g.lineWidth=w*.012;g.strokeStyle='rgba(23,18,15,.6)';g.strokeText(ch,w/2,h/2);g.globalCompositeOperation='source-atop';const q=g.createLinearGradient(0,0,w,h);q.addColorStop(0,'rgba(120,105,92,.28)');q.addColorStop(.5,'rgba(0,0,0,0)');q.addColorStop(1,'rgba(90,78,70,.22)');g.fillStyle=q;g.fillRect(0,0,w,h)});
/* 用酒写的字：湿的时候映着灯，一会儿就干了 */
const wine=(i,z)=>fx.memo('wine'+i,z*1.3,z*1.3,(g,w,h)=>{const put=(dx,dy,st)=>{g.fillStyle=g.strokeStyle=st;g.textAlign='center';g.textBaseline='middle';if(i<3){g.font=`${w/1.35}px Kai,serif`;g.fillText('回囘囬'[i],w/2+dx,h/2+dy)}else{g.font=`${w/1.35}px Kai,serif`;g.fillText('囗',w/2+dx,h/2+dy);g.save();g.translate(w/2+dx,h/2+dy);g.scale(.50,.46);g.fillText('目',0,h*.02);g.restore()}};
  put(w*.008,w*.012,'rgba(0,0,0,.75)');g.globalCompositeOperation='source-over';const q=g.createLinearGradient(0,0,w*.8,h);q.addColorStop(0,'#ffe2a6');q.addColorStop(.35,'#c98a3c');q.addColorStop(.7,'#7c4a1c');q.addColorStop(1,'#e0aa5c');put(0,0,q);g.globalCompositeOperation='source-atop';put(w*.010,w*.014,'rgba(60,32,12,.55)');g.globalCompositeOperation='source-over'});
function winewords(e,pic,A,list){ const g=e.ctx; list.forEach(({k,dry},i)=>{ if(k<=0||dry>=1)return; const c=e.at(pic,...A.chars[i]); if(!c)return; const z=A.size*c[2],im=wine(i,z),w=im.width/2; g.save();g.translate(c[0],c[1]);g.transform(1,0,-.10,.86,0,0);g.beginPath();g.rect(-w,-w,w*2,w*2*ease(k));g.clip();g.globalAlpha=(1-dry)*.95;g.globalCompositeOperation='screen';g.drawImage(im,-w,-w);g.globalCompositeOperation='source-over';g.globalAlpha=(1-dry)*.45;g.drawImage(im,-w,-w);g.restore() }) }
/* 画里的热气 */
const steam=(e,pic,list,a=1,col)=>list.map((s,i)=>{const p=e.at(pic,s[0],s[1]);if(!p)return null;const w=s[2]*p[2],h=s[3]*p[2]*1.5;return{steam:true,px:[p[0]-w/2,p[1]-h,w,h],a:a*(s[4]||.55),seed:.21+i*.37,wide:s[5]==null?.8:s[5],col}});
const on=(t,a,b,x=1.6)=>pulse(t,a,b,x,x);

const V={};
V.title=(T,p)=>{ const pp=T.s('t1')-2.1; return{
  pictures:['street','paper'],
  planes:e=>shots(e,[
    S('street',[[0,[.5,.52,1.02]],[9,[.44,.58,1.30]]],{at:0,glow:.5,lamp:[.40,.60,.42,.45],vig:.35,mist:.10,mcol:[.30,.36,.50]}),
    S('paper',[[0,[.5,.46,1.12]],[9,[.5,.47,1.03]]],{at:pp,x:1.7,vig:.3,relief:.08,lamp:[.12,.25,.9,.5]})]),
  over:e=>{ const a=ramp(e.t,pp+.3,pp+1.7),s=1-ramp(e.t,pp,pp+1.4);
    if(s>0){fx.snow(e,{amt:.8,wind:.22,a:s*.95}); const g=e.ctx,[X,Y,W,H]=e.art,z=Math.min(W*.25,H*.125),q=s*(1-ramp(e.t,.2,2.4)*(p.started?1:0)); if(q>0){g.save();g.globalAlpha=q;g.textAlign='center';g.textBaseline='middle';g.shadowColor='rgba(0,0,0,.8)';g.shadowBlur=z*.3;g.fillStyle='#f6ecd8';g.font=`${z}px Brush,Kai,serif`;const x=X+W*.5,y=Y+H*.135;[...'孔乙己'].forEach((c,i)=>g.fillText(c,x,y+i*z*1.02));g.font=`${z*.20}px Kai,serif`;g.fillStyle='#e6cf9f';[...'鲁迅'].forEach((c,i)=>g.fillText(c,x-z*.78,y+z*1.55+i*z*.27));g.restore()} }
    miaohong(e,[0,1,2].map(i=>ramp(e.t,T.w('t1','孔乙己'[i])-.05,T.w('t1','孔乙己'[i])+.55)),a) },
  text:{t1:false,t2:{cls:'date author',tail:1.8}},
  bedList:['snownight'],beds:t=>({snownight:.9*(1-.6*ramp(t,pp,pp+2))}),cues:[{path:'opening',at:pp-.2,len:24,gain:.8}],
  sfx:[{at:T.w('t1','孔')-.1,path:'brush',gain:.5},{at:pp+.1,path:'page',gain:.5}]}};

V.counter=T=>{ const dish=T.w('p1s3','盐煮笋')-.6,inn=T.w('p1s4','长衫')-.7,cash=T.w('p1s2','四文')-.1; return{
  pictures:['counter','bowl','inner'],
  planes:e=>[...shots(e,[
    S('counter',[[0,[.36,.66,1.45]],[11,[.50,.56,1.16]],[24,[.52,.45,1.04]]],{at:0,glow:.4,mist:.10,mcol:[.55,.44,.30],dof:.2}),
    S('counter',[[0,[.62,.34,1.55]],[12,[.52,.38,1.34]]],{at:T.w('p1s2','靠柜')-.8,glow:.4,dof:.35,mist:.08,mcol:[.55,.44,.30]}),
    S('bowl',[[0,[.42,.42,1.34]],[13,[.56,.46,1.12]]],{at:dish,glow:.35,dof:.5}),
    S('inner',[[0,[.5,.52,1.03]],[12,[.52,.44,1.26]]],{at:inn,glow:.4,mist:.06,mcol:[.6,.5,.34]})]),
    ...steam(e,'counter',AT.counter.steam,on(e.t,0,dish,1)),...steam(e,'bowl',AT.bowl.steam,on(e.t,dish+.6,inn+.6))],
  over:e=>fx.dust(e,{a:.30,n:26}),
  bedList:['tavern','simmer'],beds:t=>({tavern:.75*(1-.65*ramp(t,inn,inn+2)),simmer:.35*(1-ramp(t,inn,inn+1))}),cues:[{path:'tavern-tune',at:.4,len:27,gain:.62}],
  sfx:[{at:cash,path:'cash4',gain:.55,pan:.2},{at:T.w('p1s2','喝了')-.1,path:'bowl2',gain:.45,pan:-.3},{at:dish+.7,path:'bowl1',gain:.5},{at:inn+.3,path:'cloth',gain:.4}]}};

V.warm=T=>{ const po=T.w('p2s3','亲眼')-.7,bo=T.w('p2s4','掌柜')-.4,b2=T.s('p3s1')-1.0,c2=T.s('p3s3')-.5,k=T.s('p3s4')-.5; return{
  pictures:['boy','pour','boss','laugh'],
  planes:e=>[...shots(e,[
    S('boy',[[0,[.5,.60,1.30]],[16,[.5,.42,1.06]]],{at:0,mist:.12,mcol:[.80,.68,.48],glow:.2}),
    S('pour',[[0,[.52,.64,1.40]],[9,[.5,.40,1.14]]],{at:po,glow:.35,dof:.3}),
    S('boss',[[0,[.5,.44,1.04]],[10,[.5,.36,1.20]]],{at:bo,glow:.3}),
    S('boy',[[0,[.5,.44,1.12]],[14,[.5,.36,1.42]]],{at:b2,mist:.14,mcol:[.62,.62,.62],grade:l=>[.90,lerp(1,.72,ramp(l,0,6)),0,1]}),
    S('boss',[[0,[.5,.34,1.42]],[7,[.5,.34,1.52]]],{at:c2,glow:.3}),
    S('laugh',[[0,[.5,.40,1.36]],[7,[.5,.42,1.14]]],{at:k,glow:.45,dof:.9,soft:l=>2.4*(1-ramp(l,.2,3.2))})]),
    ...steam(e,'boy',AT.boy.steam,.7*Math.max(on(e.t,-1,po+.4),on(e.t,b2+.6,c2+.4)))],
  over:e=>{fx.dust(e,{a:.42*Math.max(on(e.t,-2,po),on(e.t,b2,c2)),n:46,box:[.2,0,.8,.7]})},
  bedList:['simmer','tavern'],beds:t=>({simmer:.75-.35*ramp(t,b2,b2+3),tavern:.42+.3*ramp(t,k,k+1)}),cues:[{path:'without',at:b2+.2,len:13,gain:.42}],
  sfx:[{at:T.w('p2s3','舀')-.2,path:'pour',gain:.75},{at:T.w('p2s3','放在')-.1,path:'bowl3',gain:.5},{at:T.w('p3s3','凶'),path:'abacus-clear',gain:.32,pan:.3},{at:T.w('p3s4','笑'),path:'laugh-far',gain:.75}]}};

V.gown=T=>{ const face=T.w('p4s2','青白')-.7,dirt=T.s('p4s3')-.5,tk=T.s('p4s4')-.5,pap=T.w('p4s5','描红纸')-1.0,pb=T.s('p4s6')-1.1,ans=T.s('p4s8')-.35,co=T.s('p4s10')-.55,c0=T.w('p4s10','排出')+.25,yel=T.s('p4s11')-.35,fl=T.s('p4s13')-.35,sh=T.s('p4s15')-.2,red2=T.s('p4s16')-.3,last=T.w('p4s18','引得')-.6; const A=AT.coins,step=.36;
  const coin=e=>A.grid.flatMap((g,i)=>{const at=c0+i*step,k=e.t-at; if(k<-.34||e.t>yel+1.2)return[]; const m=easeOut((k+.34)/.34),h=e.at('coins',...A.hand),q=e.at('coins',...g); if(!h||!q)return[]; const z=A.size*q[2]*(1+.10*(1-m)),x=lerp(h[0],q[0],m),y=lerp(h[1],q[1],m)-Math.sin(m*Math.PI)*z*.28,al=Math.min(ramp(k,-.34,-.20),1-ramp(e.t,yel,yel+1.1)),r=hash(i+3)*6.28+(1-m)*1.2; return[{sprite:true,shadow:true,x:x+z*.10,y:y+z*.10+z*.2*(1-m),w:z*1.22,h:z*.98,a:al*.75},{sprite:true,img:'book/art/cash'+(i%3+1)+'.webp',nrm:'book/art/cash'+(i%3+1)+'.n.webp',x,y,w:z,h:z*.84,rot:0*r+(hash(i+5)-.5)*.9,light:[e.W*(.25+.1*Math.sin(e.tim*.4)),e.H*.18],gloss:.75,amb:.38,a:al}]});
  return{
  pictures:['kong','kongface','paper','laugh','crowd','coins','flush'],
  planes:e=>[...shots(e,[
    S('kong',[[0,[.66,.72,1.80]],[1.5,[.65,.58,1.60]],[T.w('p4s1','长衫'),[.62,.42,1.30]],[T.e('p4s1')+.6,[.57,.42,1.06]]],{at:0,glow:.35,mist:.10,mcol:[.50,.52,.55],dof:.25}),
    S('kongface',[[0,[.5,.44,1.04]],[9,[.5,.40,1.22]]],{at:face,glow:.35}),
    S('kong',[[0,[.66,.44,1.62]],[8,[.67,.62,1.80]]],{at:dirt,glow:.3,dof:.3}),
    S('kong',[[0,[.62,.36,1.50]],[8,[.60,.38,1.28]]],{at:tk,glow:.35,dof:.35}),
    S('paper',[[0,[.5,.46,1.16]],[10,[.5,.47,1.05]]],{at:pap,vig:.3,relief:.08,lamp:[.12,.25,.9,.5]}),
    S('laugh',[[0,[.42,.46,1.40]],[7,[.46,.44,1.25]]],{at:pb,glow:.45,x:1.2}),
    S('kong',[[0,[.62,.34,1.60]],[6,[.62,.34,1.70]]],{at:ans,glow:.35,x:.9,dof:.4}),
    S('coins',[[0,[.48,.36,1.30]],[1.6,[.48,.50,1.18]],[6,[.48,.575,1.24]]],{at:co,x:.9,glow:.3,relief:.4}),
    S('crowd',[[0,[.42,.40,1.42]],[5,[.46,.42,1.30]]],{at:yel,x:1.1,glow:.45}),
    S('flush',[[0,[.5,.42,1.08]],[6,[.5,.38,1.22]]],{at:fl,x:.6,glow:.35}),
    S('laugh',[[0,[.30,.46,1.55]],[7,[.34,.44,1.45]]],{at:sh,x:.8,glow:.45}),
    S('flush',[[0,[.5,.36,1.40]],[12,[.5,.36,1.18]]],{at:red2,x:.7,glow:.35,tint:l=>[1+.05*ramp(l,0,3),1,1-.04*ramp(l,0,3)]}),
    S('crowd',[[0,[.5,.42,1.36]],[10,[.5,.48,1.02]]],{at:last,x:1.6,glow:.5,mist:.08,mcol:[.60,.46,.28]})]),...coin(e)],
  over:e=>miaohong(e,[0,1,2].map(i=>ramp(e.t,T.w('p4s5','孔乙己'[i],0,0)-.05,T.w('p4s5','孔乙己'[i],0,0)+.45)),on(e.t,pap+.5,pb+.9,1.2)),
  bedList:['tavern'],beds:t=>({tavern:.5+.4*ramp(t,pb,pb+1)-.5*pulse(t,co,yel,.6,.6)-.3*pulse(t,pap,pb,.8,.8)}),cues:[{path:'board1',at:.3,len:7,gain:.75},{path:'merry',at:T.w('p4s18','哄笑')-.2,len:9,gain:.60,duck:false,fade:1.6}],
  sfx:[{at:T.w('p4s6','笑')-.1,path:'laugh-far',gain:.7},{at:pap+.2,path:'page',gain:.45},{at:T.w('p4s5','孔')-.1,path:'brush',gain:.4},...A.grid.map((g,i)=>({at:c0+i*step,path:'cash'+(i%5+1),gain:.62,pan:-.2+i*.05})),{at:T.w('p4s9','两碗')+.5,path:'bowl1',gain:.35},{at:T.e('p4s7')+.02,path:'laugh2',gain:.35},{at:T.w('p4s18','哄笑')-.15,path:'laugh',gain:1},{at:T.e('p4s18')-.3,path:'laugh2',gain:.62}]}};

V.copying=T=>{ const de=T.w('p5s3','坐不到')-.6,k2=T.s('p5s4')-.5,ko=T.s('p5s5')-.6,wa=T.w('p5s6','暂时')-.7,wr=T.w('p5s6','记在'),wi=T.w('p5s6','拭去')-.1; return{
  pictures:['copy','desk','kong','walla'],
  planes:e=>shots(e,[
    S('copy',[[0,[.5,.50,1.04]],[T.s('p5s2'),[.5,.50,1.14]],[de,[.5,.52,1.42]]],{at:0,glow:.45,mist:.06,mcol:[.40,.48,.62]}),
    S('desk',[[0,[.5,.56,1.24]],[14,[.52,.46,1.06]]],{at:de,mist:.18,mcol:[.62,.66,.70],x:2.2}),
    S('kong',[[0,[.5,.38,1.28]],[10,[.5,.38,1.42]]],{at:ko,glow:.35,dof:.35}),
    S('walla',[[0,[.48,.40,1.24]],[14,[.468,.36,1.56]]],{at:wa,glow:.35})]),
  over:e=>{const t=e.t;fx.dust(e,{a:.25*on(t,-2,de),n:20});chalk(e,'walla',AT.wall.board,['孔乙己','四文'],{k:ramp(t,wr,wr+1.3,x=>clamp(x)),wipe:ramp(t,wi,wi+1.5,x=>clamp(x)),a:ramp(t,wa+.6,wa+1.6)*(1-ramp(t,wi+2.6,wi+4)*.4)})},
  bedList:['cricket','wind','tavern'],beds:t=>({cricket:.55*(1-ramp(t,de,de+2)),wind:.30*pulse(t,de,ko,1.5,1),tavern:.5*ramp(t,ko,ko+1.5)*(1-.5*ramp(t,wa,wa+1))}),cues:[{path:'copying',at:.5,len:30,gain:.72}],
  sfx:[{at:T.w('p5s2','写得'),path:'brush',gain:.8},{at:T.w('p5s3','失踪')-.2,path:'page',gain:.6},{at:wi,path:'wipe',gain:.9}]}};

V.scholar=T=>{ const q=T.s('p6s2')-.4,a=T.s('p6s3')-.4,m=T.s('p6s4')-.4,g=T.s('p6s5')-.7,h=T.w('p6s7','众人')-.6; return{
  pictures:['kong','laugh','crowd','kongface','ash'],
  planes:e=>shots(e,[
    S('kong',[[0,[.5,.44,1.12]],[8,[.5,.38,1.34]]],{at:0,glow:.35,mist:.08,mcol:[.5,.5,.5]}),
    S('laugh',[[0,[.34,.44,1.52]],[5,[.38,.44,1.42]]],{at:q,x:1,glow:.45}),
    S('kongface',[[0,[.5,.42,1.10]],[7,[.5,.40,1.20]]],{at:a,x:1.1,glow:.35}),
    S('laugh',[[0,[.70,.44,1.55]],[4,[.66,.44,1.48]]],{at:m,x:.9,glow:.45}),
    S('ash',[[0,[.5,.42,1.06]],[16,[.5,.36,1.36]]],{at:g,x:1.8,glow:.2,grade:l=>[lerp(1,.93,ramp(l,.5,6)),lerp(1,.30,ramp(l,.5,5)),lerp(0,-.12,ramp(l,.5,5)),1]}),
    S('crowd',[[0,[.5,.44,1.24]],[9,[.5,.48,1.03]]],{at:h,x:1.8,glow:.45,grade:[.86,.55,-.05,1]})]),
  over:e=>fx.dust(e,{a:.2,n:18}),
  bedList:['tavern'],beds:t=>({tavern:.75*(1-.85*ramp(t,g,g+2))+.35*ramp(t,h,h+1)}),cues:[{path:'ash',at:g+.4,len:13,gain:.85}],
  sfx:[{at:.8,path:'bowl2',gain:.45},{at:T.e('p6s4'),path:'laugh-far',gain:.6},{at:T.w('p6s7','哄笑')-.15,path:'laugh2',gain:.75}]}};

V.hui=T=>{ const te=T.s('p7s2')-.6,te2=T.s('p7s4')-.4,tu=T.s('p7s7')-.5,wait=T.s('p7s8')-.5,t3=T.s('p7s9')-.4,mm=T.s('p7s10')-.4,na=T.w('p7s12','指甲')-.7,sp=T.w('p7s13','四样')-.5,go=T.s('p7s14')-.5,wet=T.s('p7s15')-.5,si=T.w('p7s15','见我')-.5; const ws=sp+.5,nl=T.w('p7s12','敲着')-.15;
  return{
  pictures:['counter','teach','turned','nail','sigh'],
  planes:e=>[...shots(e,[
    S('counter',[[0,[.58,.40,1.40]],[9,[.5,.46,1.14]]],{at:0,glow:.4,mist:.08,mcol:[.55,.44,.30]}),
    S('teach',[[0,[.5,.40,1.05]],[8,[.52,.38,1.22]]],{at:te,glow:.4}),
    S('teach',[[0,[.60,.38,1.55]],[11,[.58,.38,1.42]]],{at:te2,x:1.2,glow:.4}),
    S('turned',[[0,[.48,.42,1.06]],[8,[.44,.40,1.22]]],{at:tu,x:1.0,glow:.3}),
    S('teach',[[0,[.5,.44,1.16]],[3,[.5,.44,1.12]]],{at:wait,x:1.4,glow:.4}),
    S('teach',[[0,[.60,.36,1.62]],[12,[.58,.38,1.50]]],{at:t3,x:1.0,glow:.4}),
    S('turned',[[0,[.42,.38,1.34]],[13,[.46,.42,1.14]]],{at:mm,x:1.0,glow:.3}),
    S('nail',[[0,[.5,.42,1.34]],[4,[.5,.50,1.10]],[12,[.5,.56,1.05]]],{at:na,x:1.0,glow:.35,relief:.4}),
    S('turned',[[0,[.46,.42,1.18]],[4,[.36,.42,1.36]]],{at:go,x:1.2,glow:.3,grade:l=>[lerp(1,.86,ramp(l,0,3)),.9,0,1]}),
    S('nail',[[0,[.5,.40,1.42]],[5,[.5,.46,1.30]]],{at:wet,x:1.0,glow:.35,relief:.4}),
    S('sigh',[[0,[.5,.40,1.08]],[14,[.5,.40,1.26]]],{at:si,x:1.6,glow:.3,mist:.08,mcol:[.42,.48,.60]})])],
  over:e=>{const t=e.t; winewords(e,'nail',AT.nail,[0,1,2,3].map(i=>({k:ramp(t,ws+i*.62,ws+i*.62+.6,x=>clamp(x)),dry:Math.max(ramp(t,ws+2.6+i*.35,ws+4.4+i*.35),ramp(t,go-.1,go+.5))})));fx.dust(e,{a:.22,n:18})},
  bedList:['tavern'],beds:t=>({tavern:.62-.38*ramp(t,te,te+2)}),cues:[{path:'hui',at:T.s('p7s8')-1.0,len:24,gain:.66},{path:'without',at:si+.1,len:13,gain:.75}],
  sfx:[{at:.5,path:'laugh-far',gain:.55},{at:nl,path:'nails',gain:.9},{at:T.w('p7s15','蘸了')-.05,path:'drop',gain:.7},{at:T.w('p7s14','走远')-.3,path:'cloth',gain:.5}]}};

V.beans=T=>{ const ey=T.w('p8s2','眼睛')-.6,cv=T.w('p8s3','伸开')-.6,up=T.s('p8s5')-.5,sm=T.s('p8s6')-.3,ru=T.w('p8s7','孩子')-.6,em=T.s('p9s1')-1.5; return{
  pictures:['children','cover','run','walla'],
  planes:e=>shots(e,[
    S('children',[[0,[.5,.50,1.03]],[12,[.5,.52,1.26]]],{at:0,glow:.3,mist:.08,mcol:[.90,.68,.38]}),
    S('cover',[[0,[.5,.66,1.45]],[5,[.5,.60,1.32]]],{at:ey,x:1.2,glow:.3}),
    S('cover',[[0,[.5,.60,1.26]],[7,[.5,.56,1.10]]],{at:cv,x:.9,glow:.3}),
    S('children',[[0,[.52,.34,1.50]],[8,[.5,.38,1.30]]],{at:up,x:1.0,glow:.3,mist:.06,mcol:[.90,.68,.38]}),
    S('run',[[0,[.5,.50,1.16]],[9,[.5,.46,1.03]]],{at:ru,x:1.5,glow:.35,mist:.10,mcol:[.95,.72,.40]}),
    S('walla',[[0,[.60,.50,1.22]],[12,[.52,.48,1.05]]],{at:em,x:2.6,mist:.08,mcol:[.70,.66,.58],grade:l=>[lerp(1,.86,ramp(l,2,8)),lerp(1,.62,ramp(l,2,8)),0,1]})]),
  over:e=>{fx.dust(e,{a:.5,n:44});fx.shaft(e,{x:.85,y:-.05,ang:.45,a:.10*ramp(e.t,em,em+3)})},
  bedList:['tavern','wind'],beds:t=>({tavern:.40*(1-ramp(t,em,em+2)),wind:.22*ramp(t,em,em+3)}),cues:[{path:'beans',at:.4,len:em-.2,gain:.52,fade:1.2},{path:'without',at:em+1.0,len:13,gain:.95}],
  sfx:[{at:.5,path:'kids',gain:.55},{at:T.w('p8s3','罩住')-.1,path:'bowl1',gain:.45},{at:T.w('p8s7','笑声')-.3,path:'kids',gain:.85,pan:.15},{at:T.w('p8s7','走散')-.5,path:'run',gain:.8,pan:.2}]}};

V.owing=T=>{ const bd=T.w('p10s1','取下')-.3,b1=T.s('p10s2')-.3,me=T.s('p10s3')-.4,go=T.w('p10s3','一个喝酒')-.5,bs=T.s('p10s5')-.3,g2=T.s('p10s7')-.35,ga=T.w('p10s7','丁举人')-.7,b3=T.s('p10s8')-.35,g4=T.s('p10s9')-.3,ga2=T.w('p10s9','后来')-.5,b5=T.s('p10s10')-.3,ga3=T.s('p10s11')-.3,b6=T.s('p10s12')-.3,g7=T.s('p10s13')-.3,en=T.s('p10s14')-.8; const night=l=>[lerp(1,.88,ramp(l,0,3)),.9,0,1]; return{
  pictures:['ledger','boy','gossip','boss','gate'],
  planes:e=>shots(e,[
    S('ledger',[[0,[.5,.44,1.06]],[8,[.46,.45,1.18]],[14,[.36,.45,1.46]]],{at:0,glow:.35,mist:.05,mcol:[.36,.42,.55]}),
    S('boy',[[0,[.5,.38,1.30]],[5,[.5,.36,1.40]]],{at:me,x:1.1,mist:.10,mcol:[.40,.44,.52],grade:[.80,.70,0,1]}),
    S('gossip',[[0,[.5,.44,1.06]],[7,[.5,.40,1.20]]],{at:go,x:1.1,glow:.35}),
    S('boss',[[0,[.5,.36,1.40]],[4,[.5,.36,1.45]]],{at:bs,x:.8,glow:.3}),
    S('gossip',[[0,[.5,.38,1.36]],[6,[.5,.38,1.44]]],{at:g2,x:.8,glow:.35}),
    S('gate',[[0,[.5,.56,1.05]],[6,[.5,.50,1.22]]],{at:ga,x:1.4,glow:.5,mist:.14,mcol:[.16,.20,.30]}),
    S('boss',[[0,[.5,.35,1.48]],[4,[.5,.35,1.52]]],{at:b3,x:.8,glow:.3}),
    S('gossip',[[0,[.5,.37,1.50]],[5,[.5,.37,1.58]]],{at:g4,x:.8,glow:.35}),
    S('gate',[[0,[.5,.50,1.30]],[7,[.5,.48,1.62]]],{at:ga2,x:1.2,glow:.5,mist:.16,mcol:[.14,.17,.26],grade:night}),
    S('boss',[[0,[.5,.34,1.54]],[4,[.5,.34,1.60]]],{at:b5,x:.8,glow:.3}),
    S('gate',[[0,[.5,.47,1.75]],[4,[.5,.47,1.95]]],{at:ga3,x:.8,glow:.5,mist:.18,mcol:[.12,.15,.22],grade:[.80,.8,0,1]}),
    S('boss',[[0,[.5,.33,1.62]],[4,[.5,.33,1.68]]],{at:b6,x:.8,glow:.3}),
    S('gossip',[[0,[.5,.36,1.62]],[6,[.5,.38,1.44]]],{at:g7,x:.8,glow:.35}),
    S('ledger',[[0,[.40,.44,1.34]],[9,[.5,.44,1.05]]],{at:en,x:2.0,glow:.35,mist:.06,mcol:[.36,.42,.55],grade:l=>[lerp(1,.82,ramp(l,1,6)),lerp(1,.7,ramp(l,1,6)),0,1]})]),
  over:e=>chalk(e,'ledger',AT.ledger.board,['孔乙己','十九文'],{a:.95*Math.max(1-ramp(e.t,me,me+1.1),ramp(e.t,en,en+2))}),
  bedList:['tavern','wind','cricket'],beds:t=>({tavern:.22*(1-ramp(t,go,go+2)),cricket:.35*(1-.6*ramp(t,go,go+3)),wind:.55*Math.max(pulse(t,ga,b3,.8,.6),pulse(t,ga2,b5,.8,.6),pulse(t,ga3,b6,.5,.5))+.12}),cues:[{path:'owing',at:T.s('p10s4')-.4,len:18,gain:.72},{path:'board2',at:b1-.2,len:5,gain:.4}],
  sfx:[{at:.9,path:'abacus',gain:.75,pan:.15},{at:bd,path:'plank',gain:.8},{at:en+1.0,path:'abacus',gain:.7,pan:.15}]}};

V.threshold=T=>{ const vo=T.s('p11s3'),look=T.s('p11s4')-.3,se=T.w('p11s5','向外')-.4,cl=T.s('p11s6')-.5,bo=T.s('p11s9')-.4,p1=T.s('p11s11')-.4,b2=T.s('p11s13')-.4,p2=T.s('p11s15')-.4,b3=T.s('p11s17')-.35,p3=T.s('p11s18')-.4,all=T.w('p11s21','聚集')-.7,bw=T.s('p11s22')-.7,cn=T.w('p11s23','摸出')-1.0,lv=T.w('p11s24','喝完酒')-.6;
  const cold=[.92,.82,0,1]; return{
  pictures:['autumn','threshold','plead','lean','warmbowl','fourcoins','leaving'],
  planes:e=>[...shots(e,[
    S('autumn',[[0,[.5,.50,1.03]],[T.s('p11s2'),[.5,.50,1.10]],[vo+1,[.5,.42,1.36]]],{at:0,glow:.55,mist:.12,mcol:[.55,.58,.62]}),
    S('autumn',[[0,[.62,.42,1.40]],[4,[.68,.52,1.55]]],{at:look,x:1.4,glow:.35,mist:.14,mcol:[.55,.58,.62]}),
    S('threshold',[[0,[.5,.30,1.55]],[3.4,[.5,.58,1.34]],[9,[.5,.56,1.12]]],{at:se,x:1.3,mist:.10,mcol:[.50,.55,.60]}),
    S('plead',[[0,[.5,.62,1.50]],[9,[.5,.40,1.14]]],{at:cl,x:1.6,mist:.06,mcol:[.50,.55,.60]}),
    S('lean',[[0,[.5,.40,1.10]],[6,[.5,.36,1.22]]],{at:bo,x:.9,glow:.4}),
    S('plead',[[0,[.5,.36,1.28]],[8,[.5,.36,1.40]]],{at:p1,x:1.0}),
    S('lean',[[0,[.5,.34,1.30]],[5,[.5,.34,1.36]]],{at:b2,x:.8,glow:.4}),
    S('plead',[[0,[.5,.35,1.48]],[5,[.5,.35,1.54]]],{at:p2,x:.8}),
    S('lean',[[0,[.5,.33,1.42]],[5,[.5,.33,1.48]]],{at:b3,x:.7,glow:.4}),
    S('plead',[[0,[.5,.34,1.60]],[13,[.5,.35,1.78]]],{at:p3,x:1.0,grade:cold}),
    S('lean',[[0,[.5,.40,1.18]],[8,[.5,.46,1.03]]],{at:all,x:1.4,glow:.45}),
    S('warmbowl',[[0,[.55,.61,1.34]],[8,[.55,.585,1.20]]],{at:bw,x:1.6,glow:.3}),
    S('fourcoins',[[0,[.5,.52,1.06]],[12,[.48,.565,1.36]]],{at:cn,x:1.4}),
    S('leaving',[[0,[.5,.56,1.42]],[10,[.5,.50,1.16]],[24,[.5,.48,1.02]]],{at:lv,x:2.2,mist:l=>.10+.16*ramp(l,6,18),mcol:[.46,.52,.60],grade:l=>[lerp(1,.74,ramp(l,9,20)),lerp(1,.6,ramp(l,6,18)),0,1]})]),
    ...steam(e,'warmbowl',AT.warmbowl.steam,on(e.t,bw+.8,cn+.6),[.86,.88,.90])],
  over:e=>{const t=e.t;fx.leaves(e,{a:.8*Math.max(on(t,-2,se,1),.7*on(t,lv+1,1e4,2)),n:8,wind:.7});fx.dust(e,{a:.12,n:12})},
  text:{p11s3:{cls:'hush'},p11s8:{cls:'hush'}},
  bedList:['autumn-air','fire','wind'],beds:t=>({'autumn-air':.55+.25*ramp(t,lv,lv+4),fire:.55*(1-.85*ramp(t,look,se+1)),wind:.20+.3*ramp(t,lv,lv+5)}),
  cues:[{path:'autumn',at:.5,len:19,gain:.75},{path:'leaving',at:T.s('p11s22')-.6,len:40,gain:.85}],
  sfx:[{at:T.w('p11s5','站起来')-.2,path:'cloth',gain:.5},{at:all+.5,path:'laugh-far',gain:.72},{at:T.w('p11s22','温了')-.1,path:'pour2',gain:.55},{at:T.w('p11s22','放在')-.05,path:'bowl3',gain:.55},{at:T.w('p11s23','放在')-.05,path:'cash4',gain:.45},{at:T.w('p11s24','旁人')-.2,path:'laugh-far',gain:.4},{at:T.w('p11s24','坐着')-.3,path:'drag',gain:.9}]}};

V.board=T=>{ const y1=T.w('p12s2','取下')-.2,du=T.w('p12s4','第二年')-1.0,zq=T.s('p12s6')-1.6,y2=T.s('p12s7')-1.4,la=T.s('p13s1')-2.6,d=T.s('p13s2'); const cam=o=>[[0,[.64,.48,1.0+o]],[14,[.645,.47,1.03+o]]]; const B=AT.wall.board; return{
  pictures:['wall','wallduan','wallqiu','last'],
  planes:e=>shots(e,[
    S('wall',cam(0),{at:0,glow:.45,mist:.06,mcol:[.40,.48,.62]}),
    S('wallduan',cam(.012),{at:du,x:2.2,glow:.1,mist:.07,mcol:[.80,.80,.66]}),
    S('wallqiu',cam(.024),{at:zq,x:2.2,glow:.3,mist:.08,mcol:[.34,.42,.60]}),
    S('wall',cam(.036),{at:y2,x:2.4,glow:.35,mist:.08,mcol:[.40,.48,.62],grade:[.80,.78,0,1]}),
    S('last',[[0,[.5,.50,1.24]],[16,[.5,.48,1.03]]],{at:la,x:3.0,mist:.12,mcol:[.80,.84,.90]})]),
  over:e=>{const t=e.t; const a=1-ramp(t,zq,zq+1.6); chalk(e,t<du+1?'wall':'wallduan',B,['孔乙己','十九文'],{a:a*(1-.22*ramp(t,du,du+2))}); chalk(e,t<y2+1?'wallqiu':'wall',B,['孔乙己','十九文'],{a:.13*ramp(t,zq+.8,zq+2)*(1-ramp(t,y2,y2+2))});
    fx.snow(e,{amt:.7,wind:.12,a:.9*Math.max(1-ramp(t,du,du+1.6),ramp(t,y2,y2+1.6)*(1-ramp(t,la,la+2))),box:door(e,'wall'),near:.4}); fx.dust(e,{a:.5*pulse(t,du,zq,2,1.5),n:36}); fx.snow(e,{amt:.55,wind:.08,a:.85*ramp(t,la+.5,la+3),speed:.7,near:.7}) },
  text:{p13s1:{cls:'last',tail:3.6},p13s2:{cls:'date',tail:5}},
  bedList:['snownight','summer','cricket'],beds:t=>({snownight:.6*Math.max(1-ramp(t,du,du+1.6),.85*ramp(t,y2,y2+2)),summer:.55*pulse(t,du,zq+.6,1.6,1.6),cricket:.5*pulse(t,zq,y2+.6,1.6,1.6)}),
  cues:[{path:'board1',at:.6,len:8,gain:.7},{path:'board2',at:du+.2,len:8,gain:.7},{path:'board3',at:zq+.4,len:9,gain:.75},{path:'board4',at:y2+.3,len:7,gain:.8},{path:'ending',at:la+.5,len:46,gain:.95}],
  sfx:[{at:y1,path:'plank',gain:.8}]}};
/* 门外的一块（雪只在门外落） */
const door=(e,pic)=>{const D=AT.wall.door||[.66,.10,.34,.72],a=e.at(pic,D[0],D[1]),b=e.at(pic,D[0]+D[2],D[1]+D[3]);return a?[a[0],a[1],b[0]-a[0],b[1]-a[1]]:[0,0,1,1]};
return V;
})(LL);
