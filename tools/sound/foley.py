"""《孔乙己》的环境声与音效：全部由程序合成（模态共鸣、滤波噪声）；哄笑由本地语音模型的笑声叠成。
用法：foley.py <输出文件夹> [笑声 wav 文件夹]"""
import sys,os,glob,numpy as np,soundfile as sf
from scipy.signal import butter,sosfilt,fftconvolve
O=sys.argv[1]; SR=44100; R=np.random.default_rng(21); os.makedirs(O,exist_ok=True)
T=lambda s:np.arange(int(s*SR))/SR
def bp(x,lo,hi,o=2): return sosfilt(butter(o,[lo,hi],'band',fs=SR,output='sos'),x)
def lp(x,f,o=2): return sosfilt(butter(o,f,fs=SR,output='sos'),x,axis=0)
nz=lambda s,q=None:(R if q is None else np.random.default_rng(q)).standard_normal(int(s*SR))
def slow(s,f,q=0): r=np.random.default_rng(q); n=int(s*f)+3; return np.interp(np.arange(int(s*SR))/SR*f,np.arange(n),r.random(n))
def modal(fr,dec,amp,s,click=0.):
    t=T(s); y=sum(a*np.sin(2*np.pi*f*t+R.random()*6)*np.exp(-t*d) for f,d,a in zip(fr,dec,amp)); y=y+(click*bp(nz(s),1500,9000)*np.exp(-t*900) if click else 0); return y*np.minimum(1,t/.0006)
def room(s,dec,br,q): r=np.random.default_rng(q); n=int(s*SR); t=np.arange(n)/SR; h=np.stack([lp(r.standard_normal(n),br)*np.exp(-t*dec) for _ in(0,1)],1); return h/np.sqrt((h**2).sum(0))
SMALL=room(.4,12,3400,6); STREET=room(1.2,4.2,1900,8); HALL=room(1.8,3,2400,5)
def wet(x,k=.25,h=SMALL):
    x=x if x.ndim==2 else np.stack([x,x],1); y=np.zeros((len(x)+len(h)-1,2)); y[:len(x)]+=x
    for c in(0,1): y[:,c]+=k*fftconvolve(x[:,c],h[:,c])
    return y
def put(b,x,at,g=1,pan=0):
    i=int(at*SR); x=x if x.ndim==2 else np.stack([x*np.cos((pan+1)*np.pi/4),x*np.sin((pan+1)*np.pi/4)],1)*1.41; n=min(len(x),len(b)-i)
    if n>0 and i>=0: b[i:i+n]+=x[:n]*g
def save(n,x,peak=.6,fade=.03):
    x=x if x.ndim==2 else np.stack([x,x],1); x=x-x.mean(0); x=x/np.abs(x).max()*peak; f=int(fade*SR); x[-f:]*=np.linspace(1,0,f)[:,None]; sf.write(f'{O}/{n}.wav',x.astype('f4'),SR); print(n,round(len(x)/SR,1),end='  ',flush=True)
bed=lambda s:np.zeros((int(s*SR),2)); lr=lambda f,s,q:np.stack([f(s,q),f(s,q+50)],1)
wood=lambda f=150,g=1,d=34:modal([f,f*1.9,f*3.2,f*5.1],[d,d*1.4,d*2,d*3],[1,.6,.35,.2],.3,.3)*g
# 铜钱：比银币低、闷，落在厚木台上
def cash(f,s=.7): return modal([f,f*1.47,f*2.21,f*2.87,f*3.9],[13,16,21,27,36],[1,.75,.5,.3,.2],s,.45)+modal([165,290],[55,75],[1.1,.6],s)*1.1
for i,f in enumerate((2050,2240,1930,2380,2120)): save(f'cash{i+1}',wet(cash(f),.18),.5)
b=bed(1.0)
for i,t in enumerate((.02,.11,.17,.26)): put(b,cash(2000+R.normal(0,120),.4),t,.7-.1*i,(i-1.5)*.1)
save('cash4',wet(b,.16),.42)
# 粗瓷碗搁在木台上
for i,f in enumerate((1240,1420,1120)): save(f'bowl{i+1}',wet(modal([f,f*2.31,f*3.9,f*5.7],[16,22,31,44],[1,.55,.3,.15],.6,.35)+np.pad(wood(170,.9),(0,int(.3*SR))),.2),.42)
# 倒酒：细流落进锡壶，越满音越高
def pour(s,q,f0=420,f1=1150):
    t=T(s); y=bp(nz(s,q),700,5200)*.10*(.6+.4*slow(s,18,q)); r=np.random.default_rng(q); n=int(s*55)
    for _ in range(n): a=r.random()*(s-.08); f=(f0+(f1-f0)*a/s)*r.uniform(.8,1.5); L=int(.05*SR); u=np.arange(L)/SR; i=int(a*SR); y[i:i+L]+=np.sin(2*np.pi*f*(1+u*5)*u)*np.exp(-u*85)*r.uniform(.1,.6)
    return y*np.minimum(1,t/.15)*np.minimum(1,(s-t)/.35)
save('pour',wet(pour(3.4,5),.2),.38); save('pour2',wet(pour(1.9,9,620,1300),.2),.32)
# 算盘
def bead(g=1): return modal([R.uniform(1500,1900),R.uniform(2700,3300),4900],[95,120,170],[1,.6,.3],.09,.8)*g
b=bed(5.6); t=.05
while t<5.2:
    for _ in range(int(R.integers(2,6))): put(b,bead(R.uniform(.35,1)),t,1,R.uniform(-.2,.2)); t+=R.uniform(.06,.17)
    t+=R.uniform(.22,.62)
save('abacus',wet(b,.2),.34)
b=bed(1.0)
for i in range(7): put(b,bead(.8-.08*i),.03+i*.035,1)
save('abacus-clear',wet(b,.2),.36)
# 摘牌、挂牌、抹牌
b=bed(1.6); put(b,wood(210,.6,50),.05); put(b,bp(nz(.7),300,1500)*np.hanning(int(.7*SR))*.12,.15); put(b,wood(135,1,30),.85); save('plank',wet(b,.28),.45)
def rub(s,q,lo=900,hi=4200): return bp(nz(s,q),lo,hi)*(np.abs(np.sin(np.pi*T(s)*2.6))**1.5)*slow(s,8,q+1)
save('wipe',wet(rub(1.9,31),.15),.20)
# 指甲敲柜台：两下，再一下
b=bed(1.3)
for t,g in((.03,1),(.20,.8),(.62,1),(.79,.85)): put(b,modal([820,1650,2900],[90,120,160],[1,.7,.5],.12,.9)+modal([240],[60],[.5],.12),t,g)
save('nails',wet(b,.2),.42)
def drop(f0=720): t=T(.5); f=f0+1000*np.exp(-t*34); return np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t*26)*np.minimum(1,t/.002)
save('drop',wet(drop(),.5,HALL)[:int(1.5*SR)],.34)
# 毛笔走在纸上；翻纸
def brush(s,q): r=np.random.default_rng(q); y=np.zeros(int(s*SR)); t=.1
b=np.zeros(int(6.5*SR)); r=np.random.default_rng(3); t=.1
while t<6.1: L=r.uniform(.14,.5); n=int(L*SR); i=int(t*SR); x=bp(r.standard_normal(n),1300,6500)*np.hanning(n)**.7*r.uniform(.4,1); b[i:i+len(x)]+=x[:len(b)-i]; t+=L+r.uniform(.05,.30)
save('brush',wet(b,.12),.13)
def paper(s,q,dens=60):
    y=np.zeros(int(s*SR)); r=np.random.default_rng(q)
    for _ in range(int(dens*s)): n=int(r.uniform(.002,.02)*SR); i=int(r.integers(0,len(y)-n)); y[i:i+n]+=r.standard_normal(n)*np.hanning(n)*r.uniform(.2,1)**2
    return bp(y,900,8500)
save('page',paper(1.1,150,45)*np.hanning(int(1.1*SR))**.5,.30)
cloth=lambda s,q:bp(nz(s,q),600,4200)*slow(s,10,q+1)**2*np.hanning(int(s*SR)); save('cloth',cloth(1.1,120),.24)
# 孩子跑远：木屐布鞋一阵碎步
b=bed(4.2)
for k in range(5):
    t=.05+R.random()*.4; 
    while t<3.9: put(b,lp(wood(R.uniform(150,230),1,60)+np.pad(bp(nz(.05),500,2600)*.3,(0,int(.25*SR))),2600-450*t),t,(.7*np.exp(-t*.7)+.03)*R.uniform(.6,1),-.3+t*.18); t+=R.uniform(.15,.23)
save('run',wet(b,.5,STREET)[:int(4.2*SR)],.34,.6)
# 用手挪着走：衣料拖过石板，一下，停，又一下
b=bed(13)
for i in range(6):
    t=.3+i*2.05+R.normal(0,.08); g=np.exp(-i*.30); L=.85; x=lp(bp(nz(L,60+i),180,2100)*np.hanning(int(L*SR))**1.3*(.5+.5*slow(L,22,i)),2600-260*i); put(b,x,t,g); put(b,lp(wood(92,.5,40),700),t-.12,g*.8,-.1); put(b,lp(wood(88,.45,40),700),t+.03,g*.8,.1)
save('drag',wet(b,.42,STREET)[:13*SR],.34,1.2)
# ── 环境 ──
def wind(s,q,lo=140,hi=650,depth=.8): x=nz(s,q); a=slow(s,.35,q+1); return bp(x,lo,hi)*(1-depth+depth*a**1.6)+bp(x,520,760,3)*np.clip(slow(s,.22,q+2)-.55,0,1)*1.1
def voices(s,q):
    x=nz(s,q); y=0
    for i in range(12): r=np.random.default_rng(q+i*7); f=r.uniform(170,620); sy=slow(s,r.uniform(3,5.2),q+i*3)**3; ph=slow(s,.45,q+90+i)>.42; y=y+bp(x if i%2 else nz(s,q+200+i),f,f*1.33)*lp(sy*ph,7)
    return lp(y,1500)
W=28; tv=np.stack([voices(W,300),voices(W,340)],1)*1.5+lr(lambda s,q:lp(nz(s,q),170),W,20)*.10
for i in range(26): put(tv,lp(modal([R.uniform(900,1500),R.uniform(2200,3300)],[20,30],[1,.5],.4,.2),3000),R.random()*(W-1),R.uniform(.01,.045),R.uniform(-.7,.7))
save('tavern',wet(tv,.35)[:W*SR],.42)
# 热水：咕嘟声与汽
sm=lr(lambda s,q:bp(nz(s,q),2200,7000)*(.5+.5*slow(s,2,q+1))*.05+lp(nz(s,q+2),220)*.25,22,90)
for i in range(520): f=R.uniform(170,460); n=int(.06*SR); u=np.arange(n)/SR; put(sm,np.sin(2*np.pi*f*(1+u*4)*u)*np.exp(-u*60),R.random()*21.8,R.uniform(.02,.16),R.uniform(-.3,.3))
save('simmer',wet(sm,.2)[:22*SR],.26)
fr=lr(lambda s,q:lp(nz(s,q),260)*(.5+.5*slow(s,3,q))*.4,22,140)
for i in range(130): n=int(R.uniform(.004,.03)*SR); put(fr,bp(R.standard_normal(n+400),900,6500)[:n]*np.hanning(n),R.random()*21.8,R.uniform(.1,1)**2*2.2,R.uniform(-.3,.3))
save('fire',wet(fr,.2)[:22*SR],.34)
save('wind',lr(wind,30,40),.42)
# 雪夜小镇：静，水拍船板，远处更梆
sn=lr(wind,34,70)*.22+lr(lambda s,q:bp(nz(s,q),240,900)*slow(s,.8,q+3)**3*.22,34,75)
for t0 in(5.5,22.5):
    for k,d in enumerate((0,.55,1.55)): put(sn,lp(modal([610,930,1500],[26,36,50],[1,.6,.3],.5),1400),t0+d,.10,.5)
for t in(2.2,10.4,17,28.3): put(sn,lp(modal([95,150,235],[14,20,28],[1,.6,.3],.6),500),t,.16,-.4)
save('snownight',wet(sn,.5,HALL)[:34*SR],.34)
# 秋：风里有枯叶
au=lr(wind,30,170)*.6
for i in range(70): t=R.random()*28; L=R.uniform(.1,.7); put(au,bp(nz(L),1400,6500)*np.hanning(int(L*SR))*slow(L,20,i),t,R.uniform(.05,.35),R.uniform(-.8,.8))
save('autumn-air',wet(au,.25,STREET)[:30*SR],.34)
# 夏：蝉与一点水声
su=lr(lambda s,q:bp(nz(s,q),240,900)*slow(s,.8,q+3)**3*.20,24,210); t=T(24)
for f,p,q in((4300,-.5,1),(4750,.6,2)): put(su,np.sin(2*np.pi*f*t)*(.5+.5*np.sign(np.sin(2*np.pi*41*t)))*slow(24,.5,q)**2*.10,0,1,p)
save('summer',su,.18)
# 秋夜：蟋蟀
cr=lr(wind,24,230)*.18
for q in range(4):
    f=R.uniform(3600,4700); t=R.random()
    while t<23.4:
        for k in range(3): n=int(.018*SR); put(cr,np.sin(2*np.pi*f*np.arange(n)/SR)*np.hanning(n),t+k*.034,.10,(-.7,.7,-.2,.3)[q])
        t+=R.uniform(.45,.9)
save('cricket',cr,.20)
# ── 笑声：几个人先后笑起来 ──
if len(sys.argv)>2:
    def load(p):
        y,sr=sf.read(p); y=y if y.ndim==1 else y.mean(1); n=int(len(y)*SR/sr); y=np.interp(np.arange(n)*sr/SR,np.arange(len(y)),y); e=np.abs(y)>np.abs(y).max()*.03; i=np.argmax(e); j=len(y)-np.argmax(e[::-1]); return y[i:j]/np.sqrt((y[i:j]**2).mean())*.1
    M=[load(p) for p in sorted(glob.glob(sys.argv[2]+'/LM*.wav'))]; C=[load(p) for p in sorted(glob.glob(sys.argv[2]+'/LC*.wav'))]
    def crowd(S,s,n,q,near=.3,late=.8):
        r=np.random.default_rng(q); b=bed(s)
        for i in range(n):
            x=S[r.integers(len(S))]; k=r.uniform(.88,1.14); x=np.interp(np.arange(int(len(x)/k))*k,np.arange(len(x)),x); d=r.random(); put(b,lp(x,5200-3000*d),.02+r.random()**1.3*late,(1-.65*d)*r.uniform(.6,1),r.uniform(-.9,.9))
        return b
    if M: save('laugh',wet(crowd(M,5.0,9,1),.38)[:int(5*SR)],.50,1.4); save('laugh2',wet(crowd(M,5.4,11,5),.38)[:int(5.4*SR)],.50,1.6); save('laugh-far',lp(wet(crowd(M,5.0,7,9),.8,STREET)[:5*SR],1700),.36,1.6)
    if C: save('kids',wet(crowd(C,5.0,8,3,late=1.4),.5,STREET)[:5*SR],.40,1.6)
print()
