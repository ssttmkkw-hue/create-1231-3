"""旧铜钱：光绪通宝，一文方孔钱。翻砂铸造，字口浅、有流铜，磨得发亮，凹处积着黑垢。
用法：coins.py <字体.ttf（繁体楷书）> <输出文件夹>   写出 cash1..3.webp（颜色+透明）与 .n.webp（法线）"""
import sys,numpy as np
from PIL import Image,ImageDraw,ImageFont
from scipy.ndimage import gaussian_filter as gf
F,O=sys.argv[1:3]; S=1024; Y,X=np.mgrid[0:S,0:S]; x=(X-S/2+.5)/S*2; y=(Y-S/2+.5)/S*2
def noise(r,s): a=gf(r.standard_normal((S,S)).astype('f4'),s,mode='wrap'); return a/a.std()
def one(k,col,wear):
    r=np.random.default_rng(k); wob=noise(r,60)*.0022+noise(r,18)*.0012; rr=np.hypot(x,y)+wob; sq=np.maximum(abs(x+.006*k-.01),abs(y-.004))+noise(r,14)*.0026
    up=lambda d,w:1/(1+np.exp(-np.clip(d/w,-40,40)))
    rim=up(rr-.80,.012)*up(.955-rr,.008); hole=up(sq-.215,.004); inner=up(.275-sq,.010)
    im=Image.new('L',(S,S),0); d=ImageDraw.Draw(im); f=ImageFont.truetype(F,290)
    for c,(cx,cy) in zip('光緒通寶',((0,-.525),(0,.525),(.535,0),(-.535,0))):   # 上下右左
        t=Image.new('L',(330,330),0); ImageDraw.Draw(t).text((165,165),c,font=f,fill=255,anchor='mm',stroke_width=1 if c=='寶' else 6); t=t.resize((272,272) if c in '光緒' else (258,292)); im.paste(255,(int(S/2+cx*S/2-t.width/2),int(S/2+cy*S/2-t.height/2)),t)
    g=np.asarray(im).astype('f4')/255; g=gf(g,3.2); g=np.clip((g-.30)*2.4,0,1); g=gf(g,2.0)
    worn=np.clip(.80+.20*noise(r,40),.35,1.1); h=np.maximum(np.maximum(rim,inner),g*.86*worn); h=gf(h,2.2); h=h-.16*np.clip(h-.72,0,1)*2
    pit=np.clip(noise(r,2.2)-1.75,0,2)*.05+np.clip(noise(r,6)-1.9,0,2)*.07; h=h-pit*(1.2-wear)+noise(r,1.3)*.006+noise(r,26)*.012
    im=Image.new('L',(S,S),0); d=ImageDraw.Draw(im)
    for _ in range(46): a=r.random()*6.28;L=r.random()*160+20;px,py=r.random(2)*S; d.line((px,py,px+L*np.cos(a),py+L*np.sin(a)),fill=int(r.integers(30,150)))
    h-=np.asarray(im)/255*.020; gy,gx=np.gradient(gf(h,.8)*46); L=np.sqrt(gx**2+gy**2+1); n=np.stack([-gx/L,gy/L,1/L],-1)
    low=1-np.clip(h,0,1); base=np.array(col,'f4')/255; c=np.ones((S,S,3),'f4')*base; dirt=np.clip(low*1.05+.25*noise(r,22)*low,0,1)[...,None]; c=c*(1-dirt*.62)+np.array([.115,.10,.075])*dirt*.62
    ver=np.clip(noise(r,34)-.9,0,1)[...,None]*dirt*.55; c=c*(1-ver)+np.array([.21,.29,.22])*ver; c*=(1+.10*noise(r,48)+.05*noise(r,9))[...,None]; pol=np.clip(h-.72,0,1)[...,None]*wear*1.5; c=c*(1+pol)+np.array([.10,.07,.03])*pol
    A=up(.957-rr,.0035)*hole; q=lambda a,m:Image.fromarray((a.clip(0,1)*255).round().astype('u1'),m).resize((480,480),Image.LANCZOS)
    q(np.dstack([c,A]),'RGBA').save(f'{O}/cash{k}.webp',quality=90,method=6); q(n*.5+.5,'RGB').save(f'{O}/cash{k}.n.webp',quality=86,method=6)
    l=np.array([-.45,.55,.70]);l=l/np.linalg.norm(l); s=(n@l).clip(0,1); hv=l+np.array([0,0,1]);hv/=np.linalg.norm(hv); sp=(n@hv).clip(0,1)**34; return (c*(.25+.95*s)[...,None]+sp[...,None]*np.array([1,.8,.5])*.55)*A[...,None]+np.array([.05,.04,.035])*(1-A[...,None])
v=[one(1,(172,128,66),.75),one(2,(150,104,58),.55),one(3,(184,146,84),.95)]
if len(sys.argv)>3: Image.fromarray((np.concatenate(v,1).clip(0,1)*255).astype('u1')).resize((1536,512)).save(sys.argv[3])
