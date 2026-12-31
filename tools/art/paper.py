"""描红纸的底：一张旧竹纸，纤维、帘纹、折痕、水渍都是算出来的，压在画好的黑漆台面上。用法：paper.py <台面原画> <输出>"""
import sys,numpy as np
from PIL import Image,ImageDraw,ImageFilter
R=np.random.default_rng(12); W,H=1200,1944; B=ImageFilter.GaussianBlur
def cloud(w,h,c): return np.asarray(Image.fromarray((R.random((max(2,h//c),max(2,w//c)))*255).astype('u1')).resize((w,h),Image.BICUBIC)).astype('f4')/255-.5
s=Image.open(sys.argv[1]).convert('RGB').resize((W,H),Image.LANCZOS); T=np.asarray(s).astype('f4'); yy,xx=np.mgrid[0:H,0:W].astype('f4'); u,v=xx/W,yy/H
lamp=np.exp(-np.hypot((u-.02)*.9,(v-.16)*1.0)/.75); T=T*(.55+1.6*lamp[...,None])*np.array([1.10,.96,.78],'f4')
pw,ph=1060,1700; n=sum(cloud(pw,ph,c)*a for c,a in((400,1),(130,.7),(40,.5),(12,.35),(4,.35),(2,.4)))
fib=Image.new('L',(pw,ph),128); d=ImageDraw.Draw(fib)
for i in range(5200):
    x,y=R.random()*pw,R.random()*ph; a=R.normal(0,.55); l=R.gamma(2.2,9); c=128+int(R.normal(0,26)); m=(x+np.cos(a)*l/2,y+np.sin(a)*l/2+R.normal(0,2)); d.line([(x,y),m,(x+np.cos(a)*l,y+np.sin(a)*l+R.normal(0,3))],fill=c,width=1 if R.random()<.8 else 2)
f=(np.asarray(fib.filter(B(.6))).astype('f4')-128)/128; Y,X=np.mgrid[0:ph,0:pw].astype('f4'); lines=.5*np.sin(X*2*np.pi/7.5+cloud(pw,ph,200)*3)*(.5+cloud(pw,ph,60))
P=np.array([224,205,168],'f4')*(1+.022*n+.12*f+.034*lines)[...,None]
edge=np.minimum(np.minimum(X,pw-X),np.minimum(Y,ph-Y)); br=np.exp(-edge/(70+90*(cloud(pw,ph,90)+.5)))*(.6+1.1*(cloud(pw,ph,50)+.5)); P*=1-br[...,None]*np.array([.07,.11,.17],'f4')
for cx,cy,r in():   # 水渍（试过，不好看，留空）
    q=np.hypot(X-cx*pw,Y-cy*ph)+cloud(pw,ph,60)*90+cloud(pw,ph,20)*24; P*=1-(np.exp(-((q-r)/9)**2)*.07+(q<r)*.02)[...,None]*np.array([.8,1,1.25],'f4')
h=np.zeros((ph,pw),'f4')
for p,ax in((.5,0),(.335,1),(.668,1)): t=(X/pw-p)*pw if ax==0 else (Y/ph-p)*ph; t=t+cloud(pw,ph,300)*8; h+=np.sign(t)*np.exp(-np.abs(t)/26)*.05-np.exp(-(t/1.6)**2)*.07*(.6+cloud(pw,ph,18)); 
w=np.asarray(Image.fromarray(((n-n.min())/(n.max()-n.min())*255).astype('u1')).filter(B(16))).astype('f4')/255; gy,gx=np.gradient(w); h+=(-gx*.9-gy*.5)*9
P*=(1+h)[...,None]; P=Image.fromarray(P.clip(0,255).astype('u1')); m=Image.new('L',(pw,ph),0); ImageDraw.Draw(m).polygon([(x,y) for x,y in [*((i,4+R.normal(0,.5)) for i in range(4,pw-4,14)),*((pw-4+R.normal(0,.5),j) for j in range(4,ph-4,14)),*((i,ph-4+R.normal(0,.5)) for i in range(pw-4,4,-14)),*((4+R.normal(0,.5),j) for j in range(ph-4,4,-14))]],fill=255); m=m.filter(B(.8))
P=P.rotate(-.7,Image.BICUBIC,expand=True); m=m.rotate(-.7,Image.BICUBIC,expand=True); at=((W-P.width)//2,(H-P.height)//2-10)
sh=Image.new('L',(W,H),0); sh.paste(m,(at[0]+16,at[1]+20)); sh=np.asarray(sh.filter(B(15))).astype('f4')/255; T*=1-.72*sh[...,None]
L=(.36+.86*lamp)[...,None]*np.array([1.05,.97,.84],'f4'); q=np.zeros((H,W,3),'f4'); a=Image.new('RGB',(W,H)); a.paste(P,at); k=Image.new('L',(W,H)); k.paste(m,at); k=np.asarray(k).astype('f4')[...,None]/255; O=T*(1-k)+np.asarray(a).astype('f4')*L*1.12*k
Image.fromarray(O.clip(0,255).astype('u1')).save(sys.argv[2])
