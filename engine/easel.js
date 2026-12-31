/* 画架：用一个小小的二维着色器画一层层油画。没有三维模型，只有画。
   每张画可以带一张灯光图（R 远近 · G 衣发飘动 · B 灯火），画面因此能呼吸；
   relief 让颜料的凸起跟着灯光微微反光，像站在真的画布前；mist 按远近加一层流动的空气。 */
(LL=>{
const VS=`#version 300 es
in vec2 p; out vec2 v; uniform vec4 R; uniform float rot; uniform vec2 S;
void main(){ v=p; vec2 c=(p-.5)*R.zw; float s=sin(rot),k=cos(rot); c=vec2(c.x*k-c.y*s,c.x*s+c.y*k)+R.xy+R.zw*.5; gl_Position=vec4(c.x/S.x*2.-1.,1.-c.y/S.y*2.,0.,1.); }`;
const FS=`#version 300 es
precision highp float; in vec2 v; out vec4 o;
uniform sampler2D T,M,P,Z; uniform vec4 R,U,br,pr,gr,lamp; uniform vec2 par; uniform vec3 tint,paper,amb;
uniform float foc,dof,tim,sway,glow,al,pk,ink,rag,tear,fade,hasM,grain,vig,soft,wipe,relief,mist; uniform vec2 lit; uniform vec3 mcol;
float n1(vec2 q){return texture(Z,q).r;}
void main(){
  vec2 w=v;
  vec2 u=U.xy+(w-.5)*U.zw; vec3 m=vec3(foc,0.,0.);
  if(hasM>0.){ m=texture(M,u).rgb; vec2 u1=u-par*(m.r-foc); m=mix(m,texture(M,u1).rgb,.6); u-=par*(m.r-foc);
    u+=sway*m.g*vec2(sin(tim*1.15+u.y*11.)+.55*sin(tim*1.9+u.y*23.+u.x*7.),.35*cos(tim*.9+u.x*9.))*.0042; }
  if(br.w>0.){ vec2 q=(u-br.xy)*vec2(1.,.8); float k=exp(-dot(q,q)/(br.z*br.z)); u.y+=k*br.w*sin(tim*1.35); u.x+=(u.x-br.x)*k*-br.w*.8*sin(tim*1.35); }
  u=clamp(u,vec2(.002),vec2(.998));
  float lod=dof*abs(m.r-foc)*5.+soft; vec4 t4=texture(T,u,lod);
  if(soft>3.){ vec2 tx=exp2(soft)/vec2(textureSize(T,0)); float r0=fract(sin(dot(gl_FragCoord.xy,vec2(12.99,78.23)))*43758.5)*6.28; t4*=.12; for(int i=0;i<11;i++){float a=r0+float(i)*2.4,r=sqrt(float(i)+.8)*.42; t4+=.08*texture(T,u+vec2(cos(a),sin(a))*r*tx,soft-1.5);} }
  vec3 c=t4.rgb/max(t4.a,.004);
  if(pk>0.){ vec2 q=(u-pr.xy)/pr.zw; if(all(greaterThan(q,vec2(0.)))&&all(lessThan(q,vec2(1.)))){ vec4 z=texture(P,q,lod); float e=smoothstep(0.,.14,min(min(q.x,1.-q.x),min(q.y,1.-q.y))); c=mix(c,z.rgb,e*pk); } }
  float fl=.72+.28*sin(tim*2.1)*sin(tim*3.7+1.)+.22*(n1(vec2(tim*.05,.3))-.5);
  c+=c*m.b*glow*fl;
  float asp=R.z/R.w, l=1.;
  if(lamp.w>0.){ vec2 q=(v-lamp.xy)*vec2(asp,1.); l=exp(-dot(q,q)/(lamp.z*lamp.z))*(.94+.06*fl); c*=mix(vec3(1.),mix(amb,vec3(1.08,1.,.9),l),lamp.w); }
  float g=dot(c,vec3(.3,.59,.11)); c=mix(vec3(g),c,gr.x); c=(c-.5)*gr.w+.5; c*=gr.y; c*=mix(vec3(1.),gr.z>0.?vec3(1.12,1.,.82):vec3(.84,.96,1.14),abs(gr.z)); c*=tint;
  /* 颜料的厚薄：亮度的细微起伏当作凹凸，被一盏慢慢移动的灯照着 */
  if(relief>0.){ vec2 e=1.4/vec2(textureSize(T,0)); vec3 lw=vec3(.3,.59,.11); float x0=dot(texture(T,u-vec2(e.x,0.)).rgb,lw),x1=dot(texture(T,u+vec2(e.x,0.)).rgb,lw),y0=dot(texture(T,u-vec2(0.,e.y)).rgb,lw),y1=dot(texture(T,u+vec2(0.,e.y)).rgb,lw);
    float cv=(n1(gl_FragCoord.xy/151.)-.5)*.10; vec3 n=normalize(vec3((x0-x1)*3.2+cv,(y0-y1)*3.2+cv,1.)); vec3 L=normalize(vec3((lit-v)*vec2(asp,1.),.42)); float near=exp(-dot((lit-v)*vec2(asp,1.),(lit-v)*vec2(asp,1.))*2.2);
    float df=dot(n,L)-L.z; float sp=pow(max(dot(n,normalize(L+vec3(0.,0.,1.))),0.),26.); c*=1.+relief*df*(.45+.75*near); c+=relief*sp*near*(c*.35+.012); }
  if(mist>0.){ float far=1.-m.r; float mm=n1(vec2(v.x*asp*.55+tim*.008,v.y*.5-tim*.005))*.6+n1(vec2(v.x*asp*1.4-tim*.012,v.y*1.1+tim*.007))*.4; c=mix(c,mcol,clamp(mist*far*(.35+.9*mm),0.,.8)); }
  float a=al*t4.a; vec2 px=R.zw/900.;
  if(ink<1.){
    vec2 e=vec2(.0016,.0016*asp); float L=1.2; vec3 lw=vec3(.3,.59,.11);
    float x0=dot(texture(T,u-vec2(e.x,0.),L).rgb,lw),x1=dot(texture(T,u+vec2(e.x,0.),L).rgb,lw),y0=dot(texture(T,u-vec2(0.,e.y),L).rgb,lw),y1=dot(texture(T,u+vec2(0.,e.y),L).rgb,lw);
    float ed=length(vec2(x1-x0,y1-y0)); float line=smoothstep(.035,.15,ed)*.85; float gl=dot(texture(T,u,2.).rgb,lw);
    float hatch=smoothstep(.55,.0,gl)*smoothstep(.15,.6,sin((u.x*asp+u.y)*520.)*.5+.5)*.55; float dr=max(line,hatch*step(gl,.36));
    float nn=n1(v*vec2(asp,1.)*.55)*.65+n1(v*vec2(asp,1.)*2.3+.37)*.35;
    float k1=smoothstep(nn-.12,nn+.12,ink*2.3-.12), k2=smoothstep(nn-.07,nn+.07,(ink-.42)*1.95-.08);
    float rim=k2*(1.-k2)*4.; vec3 pg=paper*(.965+.05*n1(v*vec2(asp,1.)*6.)); vec3 dw=mix(pg,vec3(.17,.12,.10),dr*k1);
    c=mix(dw,c,k2)*(1.-rim*.16);
  }
  if(tear>=0.){ vec2 q=v*vec2(asp,1.); float nn=n1(q*.5)*.6+n1(q*1.9)*.3+n1(q*7.)*.1; float d=distance(v,vec2(.5,.5))*.9+nn*.7; float k=tear*1.55-.1; float cut=smoothstep(k,k+.006,d); float edge=smoothstep(k+.055,k+.006,d)*cut; c=mix(c,vec3(.93,.87,.76)*(.85+.3*n1(q*9.)),edge*.95); a*=cut; }
  if(vig>0.){ vec2 q=v-.5; c*=1.-vig*smoothstep(.18,.62,dot(q,q)*1.6); }
  if(grain>0.){ float w1=n1(gl_FragCoord.xy/256.)-.5, w2=n1(gl_FragCoord.yx/97.)-.5; c*=1.+grain*(w1*.16+w2*.07); }
  if(rag>0.){ vec2 q=min(v,1.-v)*R.zw; float d=min(q.x,q.y); float nn=n1(v*R.zw/420.)*.7+n1(v*R.zw/110.)*.3; a*=smoothstep(rag*nn*1.1,rag*nn*1.1+rag*.22+1.,d); }
  if(wipe>=0.){ float nn=n1(vec2(v.x*2.3,v.y*.4))*.16+n1(vec2(v.x*9.,.2))*.05; a*=1.-smoothstep(wipe-.10,wipe,v.y+nn); }
  if(fade>0.) a*=1.-smoothstep(1.-fade,1.,v.y);
  o=vec4(clamp(c,0.,1.)*a,a);
}`;
/* struck-metal and carved objects: an albedo picture lit through its own normal map */
const FO=`#version 300 es
precision highp float; in vec2 v; out vec4 o; uniform sampler2D T,N; uniform vec4 R; uniform float rot,al,gloss,mode,amb0,span; uniform vec2 L; uniform vec3 lc;
void main(){ if(mode>1.5){ vec2 q=(v-.5)*2.; float d=1.-smoothstep(.25,1.,length(q)); o=vec4(0.,0.,0.,d*al); return; }
  vec4 c=texture(T,v); if(mode>.5){ o=c*al; return; }
  vec3 n=texture(N,v).rgb*2.-1.; float s=sin(rot),k=cos(rot); n=normalize(vec3(n.x*k+n.y*s,-n.x*s*-1.*-1.+n.y*k,max(n.z,.05)));
  vec2 p=(v-.5)*R.zw; p=vec2(p.x*k-p.y*s,p.x*s+p.y*k)+R.xy+R.zw*.5; vec3 l=normalize(vec3((L-p)/span,.62)); l.y=-l.y;
  float d=max(dot(n,l),0.); vec3 h=normalize(l+vec3(0.,0.,1.)); float sp=pow(max(dot(n,h),0.),mix(10.,70.,gloss)); float en=.5+.5*n.y; 
  vec3 b=c.rgb/max(c.a,.001); vec3 r=b*(amb0+.95*d*lc)+b*gloss*en*.28+(b*.55+.45)*sp*lc*gloss*1.1; o=vec4(min(r,1.),1.)*c.a*al; }`;
/* 热气：两层流动的噪声，下窄上宽，像从热水里升起来 */
const FM=`#version 300 es
precision highp float; in vec2 v; out vec4 o; uniform sampler2D Z; uniform float tim,al,seed,wide; uniform vec3 col;
float n(vec2 q){return texture(Z,q).r;}
void main(){ float h=1.-v.y; float sway=(n(vec2(seed*.37+.13,h*.32-tim*.035))-.5)*.55*h+(n(vec2(seed*.71,h*.9-tim*.075))-.5)*.16*h;
  float x=(v.x-.5-sway)/(.10+wide*.40*pow(h,.75)); float body=exp(-x*x*2.6);
  float a=n(vec2(v.x*.42+seed+sway*.6,h*.36-tim*.055)),b=n(vec2(v.x*.95-seed*1.7+sway,h*.80-tim*.105)),c=n(vec2(v.x*2.1+seed*.3,h*1.7-tim*.17));
  float d=smoothstep(.42,.95,a*.55+b*.40+c*.18)*body; d*=smoothstep(0.,.10,h)*pow(1.-h,1.25)*smoothstep(0.,.06,v.x)*smoothstep(1.,.94,v.x);
  o=vec4(col*d*al,d*al*.35); }`;
class Easel{
  constructor(cv,opt={}){
    this.cv=cv; this.tex=new Map(); this.max=opt.max||1920; this.tick=0; this.want=new Map();
    const g=this.gl=opt.force2d?null:cv.getContext('webgl2',{alpha:true,premultipliedAlpha:true,antialias:false,powerPreference:'low-power'});
    if(!g){ this.c2=cv.getContext('2d'); return; }
    this.init(); this.offs=[LL.on(cv,'webglcontextlost',e=>{e.preventDefault();this.lost=true}),LL.on(cv,'webglcontextrestored',()=>{this.lost=false;this.tex.clear();this.init()})];
  }
  init(){
    const g=this.gl; this.A=this.prog(VS,FS); this.B=this.prog(VS,FO); this.C=this.prog(VS,FM);
    const b=g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER,b); g.bufferData(g.ARRAY_BUFFER,new Float32Array([0,0,1,0,0,1,1,1]),g.STATIC_DRAW); g.enableVertexAttribArray(0); g.vertexAttribPointer(0,2,g.FLOAT,false,0,0);
    g.enable(g.BLEND); g.blendFunc(g.ONE,g.ONE_MINUS_SRC_ALPHA);
    /* tiling value-noise, made here so there is nothing to download */
    const n=256,d=new Uint8Array(n*n),oct=[[8,.5],[16,.25],[32,.14],[64,.11]];
    for(let y=0;y<n;y++)for(let x=0;x<n;x++){let s=0;for(const[f,a]of oct){const q=n/f,i=Math.floor(x/q),j=Math.floor(y/q),u=LL.ease(x/q-i),w=LL.ease(y/q-j),h=(a,b)=>LL.hash((a%f)*7.3+(b%f)*131.7+f);s+=a*LL.lerp(LL.lerp(h(i,j),h(i+1,j),u),LL.lerp(h(i,j+1),h(i+1,j+1),u),w)}d[y*n+x]=LL.clamp((s-.22)*1.75)*255}
    this.Z=g.createTexture(); g.bindTexture(g.TEXTURE_2D,this.Z); g.pixelStorei(g.UNPACK_ALIGNMENT,1); g.texImage2D(g.TEXTURE_2D,0,g.R8,n,n,0,g.RED,g.UNSIGNED_BYTE,d); g.generateMipmap(g.TEXTURE_2D);
    this.one=g.createTexture(); g.bindTexture(g.TEXTURE_2D,this.one); g.texImage2D(g.TEXTURE_2D,0,g.RGBA,1,1,0,g.RGBA,g.UNSIGNED_BYTE,new Uint8Array([128,0,0,255]));
  }
  prog(vs,fs){
    const g=this.gl,p=g.createProgram(); for(const[t,s]of[[g.VERTEX_SHADER,vs],[g.FRAGMENT_SHADER,fs]]){const h=g.createShader(t);g.shaderSource(h,s);g.compileShader(h);if(!g.getShaderParameter(h,g.COMPILE_STATUS)&&!g.isContextLost())throw Error(g.getShaderInfoLog(h));g.attachShader(p,h)}
    g.bindAttribLocation(p,0,'p'); g.linkProgram(p); const u={}; const n=g.getProgramParameter(p,g.ACTIVE_UNIFORMS)||0; for(let i=0;i<n;i++){const a=g.getActiveUniform(p,i);u[a.name]=g.getUniformLocation(p,a.name)} return{p,u};
  }
  /* load a picture; resolves when it is ready to paint */
  load(src,max){
    let e=this.tex.get(src); if(e){e.used=this.tick;return e.ready}
    e={used:this.tick,ok:false}; this.tex.set(src,e);
    e.ready=LL.blob(src).then(async b=>{
      let bm=await createImageBitmap(b,{premultiplyAlpha:'premultiply'}); const lim=max||this.max; e.w=bm.width;e.h=bm.height;
      if(bm.width>lim*1.15){const s=await createImageBitmap(b,{premultiplyAlpha:'premultiply',resizeWidth:lim,resizeHeight:Math.round(lim*bm.height/bm.width),resizeQuality:'high'});bm.close();bm=s}
      if(this.gl){const g=this.gl;e.t=g.createTexture();g.bindTexture(g.TEXTURE_2D,e.t);g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,bm);g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);
        g.generateMipmap(g.TEXTURE_2D);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE);bm.close()}
      else e.bm=bm;
      e.ok=true; LL.forget(src);
    }).catch(err=>{e.err=err;e.failed=performance.now();console.warn('画加载失败',src,err.message)});
    return e.ready;
  }
  has(src){const e=this.tex.get(src);return !!(e&&e.ok)}
  get(src){const e=this.tex.get(src);if(!e){this.load(src);return null}e.used=this.tick;if(e.failed&&performance.now()-e.failed>8000)this.tex.delete(src);return e.ok?e:null}
  evict(keep=26){ if(this.tex.size<=keep)return; const old=[...this.tex].filter(([,e])=>e.ok&&this.tick-e.used>240).sort((a,b)=>a[1].used-b[1].used).slice(0,this.tex.size-keep); for(const[k,e]of old){if(e.t)this.gl.deleteTexture(e.t);if(e.bm)e.bm.close();this.tex.delete(k)} }
  begin(w,h,bg){
    this.W=w;this.H=h;this.tick++; if(this.cv.width!==w||this.cv.height!==h){this.cv.width=w;this.cv.height=h}
    if(this.c2){this.c2.setTransform(1,0,0,1,0,0);this.c2.globalAlpha=1;this.c2.clearRect(0,0,w,h);if(bg){this.c2.fillStyle=`rgb(${bg.map(x=>x*255|0)})`;this.c2.fillRect(0,0,w,h)}return}
    const g=this.gl;g.viewport(0,0,w,h);if(bg)g.clearColor(bg[0],bg[1],bg[2],1);else g.clearColor(0,0,0,0);g.clear(g.COLOR_BUFFER_BIT);
  }
  bind(i,t,loc){const g=this.gl;g.activeTexture(g.TEXTURE0+i);g.bindTexture(g.TEXTURE_2D,t);g.uniform1i(loc,i)}
  /* which part of the picture is visible for a camera [cx,cy,zoom] in a frame of w×h */
  static view(iw,ih,w,h,cam){
    const ai=iw/ih,ar=w/h,z=cam[2]||1; let uw=ar>ai?1:ar/ai, uh=ar>ai?ai/ar:1; uw/=z;uh/=z; const mg=.004;
    return[LL.clamp(cam[0],uw/2+mg,1-uw/2-mg)||.5,LL.clamp(cam[1],uh/2+mg,1-uh/2-mg)||.5,uw,uh];
  }
  plane(q,t){
    const e=this.get(q.img); if(!e||q.a===0)return false; const[x,y,w,h]=q.px; const a=q.a==null?1:q.a; if(w<1||h<1)return true;
    const U=q.uv||Easel.view(e.w,e.h,w,h,q.cam||[.5,.5,1]);
    if(this.c2){const c=this.c2;c.globalAlpha=LL.clamp(a);c.drawImage(e.bm,(U[0]-U[2]/2)*e.bm.width,(U[1]-U[3]/2)*e.bm.height,U[2]*e.bm.width,U[3]*e.bm.height,x,y,w,h);c.globalAlpha=1;return true}
    const g=this.gl,{p,u}=this.A; if(this.cur!==p){g.useProgram(p);this.cur=p}
    const m=q.map?this.get(q.map):null, pt=q.patch&&q.patch.k>0?this.get(q.patch.img):null;
    this.bind(0,e.t,u.T);this.bind(1,m?m.t:this.one,u.M);this.bind(2,pt?pt.t:this.one,u.P);this.bind(3,this.Z,u.Z);
    g.uniform4f(u.R,x,y,w,h);g.uniform2f(u.S,this.W,this.H);g.uniform1f(u.rot,q.rot||0);g.uniform4f(u.U,U[0],U[1],U[2],U[3]);
    const F=(n,v)=>u[n]&&g.uniform1f(u[n],v), par=q.par||[0,0],br=q.breathe||[0,0,1,0],gd=q.grade||[1,1,0,1],gr=[gd[1],gd[0],gd[2],gd[3]] /* grade: [亮度, 饱和度, 冷暖, 反差] */,lp=q.lamp||[0,0,1,0],pr=pt?q.patch.rect||[0,0,1,1]:[0,0,1,1],am=q.amb||[.2,.2,.3],ti=q.tint||[1,1,1],pa=q.paper||[.93,.88,.78];
    g.uniform2f(u.par,par[0],par[1]);g.uniform4f(u.br,...br);g.uniform4f(u.gr,...gr);g.uniform4f(u.lamp,...lp);g.uniform4f(u.pr,...pr);g.uniform3f(u.amb,...am);g.uniform3f(u.tint,...ti);g.uniform3f(u.paper,...pa);
    F('foc',q.focus==null?.5:q.focus);F('dof',q.dof||0);F('tim',t);F('sway',q.sway||0);F('glow',q.glow||0);F('al',a);F('pk',pt?q.patch.k:0);F('ink',q.ink==null?1:q.ink);F('rag',q.ragged||0);F('tear',q.tear==null?-1:q.tear);
    F('relief',q.relief==null?.55:q.relief);F('mist',q.mist||0);g.uniform2f(u.lit,...(q.lit||[.3,.25]));g.uniform3f(u.mcol,...(q.mcol||[.42,.47,.55]));F('fade',q.fade||0);F('hasM',m?1:0);F('grain',q.grain==null?1:q.grain);F('vig',q.vig||0);F('soft',q.soft||0);F('wipe',q.wipe==null?-1:q.wipe);
    g.drawArrays(g.TRIANGLE_STRIP,0,4); return true;
  }
  /* 一缕热气 {steam:true, px:[x,y,w,h], a, seed, wide, col} */
  steam(q,t){ if(this.c2||!(q.a>0.004))return; const g=this.gl,{p,u}=this.C,[x,y,w,h]=q.px; if(this.cur!==p){g.useProgram(p);this.cur=p} this.bind(0,this.Z,u.Z); g.uniform4f(u.R,x,y,w,h);g.uniform2f(u.S,this.W,this.H);g.uniform1f(u.rot,0);g.uniform1f(u.tim,t);g.uniform1f(u.al,q.a);g.uniform1f(u.seed,q.seed||.2);g.uniform1f(u.wide,q.wide==null?1:q.wide);g.uniform3f(u.col,...(q.col||[.95,.86,.70]));g.drawArrays(g.TRIANGLE_STRIP,0,4) }
  /* an object sprite {img, nrm, x,y (centre px), w,h, rot, light:[x,y], gloss, a}; shadow:true draws a soft blot instead */
  sprite(q){
    const w=q.w,h=q.h||q.w,x=q.x-w/2,y=q.y-h/2;
    if(this.c2){const c=this.c2;if(q.shadow){c.globalAlpha=q.a*.5;c.fillStyle='#000';c.beginPath();c.ellipse(q.x,q.y,w*.36,h*.36,0,0,7);c.fill();c.globalAlpha=1;return}const e=this.get(q.img);if(!e)return;c.save();c.translate(q.x,q.y);c.rotate(q.rot||0);c.globalAlpha=q.a==null?1:q.a;c.drawImage(e.bm,-w/2,-h/2,w,h);c.restore();return}
    const g=this.gl,{p,u}=this.B;let e=null,n=null;if(!q.shadow){e=this.get(q.img);n=q.nrm&&this.get(q.nrm);if(!e||(q.nrm&&!n))return}
    if(this.cur!==p){g.useProgram(p);this.cur=p}
    this.bind(0,e?e.t:this.one,u.T);this.bind(1,n?n.t:this.one,u.N);g.uniform4f(u.R,x,y,w,h);g.uniform2f(u.S,this.W,this.H);g.uniform1f(u.span,Math.sqrt(this.W*this.H)*.94);g.uniform1f(u.rot,q.rot||0);g.uniform1f(u.al,q.a==null?1:q.a);g.uniform1f(u.gloss,q.gloss==null?.6:q.gloss);g.uniform1f(u.mode,q.shadow?2:n?0:1);g.uniform1f(u.amb0,q.amb==null?.34:q.amb);
    const L=q.light||[this.W*.25,this.H*.1];g.uniform2f(u.L,L[0],L[1]);g.uniform3f(u.lc,...(q.lc||[1.05,.98,.86]));g.drawArrays(g.TRIANGLE_STRIP,0,4);
  }
}
LL.Easel=Easel;
})(LL);
