"""《孔乙己》配乐：原创，五声羽调。七弦琴是物理模型（拨弦、走手音、琴身共鸣都由程序算出），
洞箫、弦乐、梆子用 CC0 的 VSCO 2 Community Edition 采样。  用法：score.py <vsco 文件夹> <输出文件夹> [曲名…]"""
import sys,os,re,glob,numpy as np,soundfile as sf
from numba import njit
from scipy.signal import fftconvolve,butter,sosfilt
V,OUT=sys.argv[1:3]; only=sys.argv[3:]; SR=44100; rng=np.random.default_rng(7)
N={'C':0,'D':2,'E':4,'F':5,'G':7,'A':9,'B':11}
def midi(s): m=re.match(r'([A-G])([#b]?)(-?\d)$',s); return N[m[1]]+{'#':1,'b':-1,'':0}[m[2]]+12*(int(m[3])+1)
# ── 七弦琴 ──
@njit(cache=True)
def string(ex,period,loss,damp,disp):
    n=len(period); L=4096; b=np.zeros(L); y=np.zeros(n); lp=0.; ap=0.; px=0.
    for i in range(n):
        d=period[i]; j=i-d; k=int(np.floor(j)); f=j-k
        x=(b[k%L]*(1-f)+b[(k+1)%L]*f) if k>=0 else 0.
        lp=lp+(x-lp)*damp[i]; v=lp*loss[i]
        a=disp*v+px-disp*ap; px=v; ap=a
        o=a+(ex[i] if i<len(ex) else 0.); b[i%L]=o; y[i]=o
    return y
def body():
    n=int(.55*SR); t=np.arange(n)/SR; r=np.random.default_rng(3); y=np.zeros(n)
    for f,d,a in((98,16,1),(147,20,.8),(196,24,.9),(262,30,.6),(342,34,.55),(431,40,.4),(560,52,.35),(710,60,.25),(980,80,.16),(1420,110,.10)): y+=a*np.sin(2*np.pi*f*t+r.random()*6)*np.exp(-t*d)
    y+=sosfilt(butter(2,[180,2600],'band',fs=SR,output='sos'),r.standard_normal(n))*np.exp(-t*60)*.35; y/=np.sqrt((y**2).sum()); y*=.55; y[0]+=1.0; return y
BODY=body()
def qin(m,dur,vel,slide=None,harm=False,vib=0,seed=0):
    """m 音高；slide=[(秒,半音)…] 左手在弦上走；harm 泛音；vib 吟猱"""
    r=np.random.default_rng(int(m*10)+seed); f0=440*2**((m-69)/12); n=int((dur+1.2)*SR); t=np.arange(n)/SR; p=np.zeros(n)
    if slide: p=np.interp(t,[s[0] for s in slide],[s[1] for s in slide]); k=int(.05*SR); p=np.convolve(np.pad(p,(k,k),'edge'),np.hanning(2*k+1)/np.hanning(2*k+1).sum(),'valid')
    if vib: p=p+vib*np.sin(2*np.pi*4.6*t+1)*np.clip((t-.35)/.6,0,1)*np.exp(-t*.55)
    fr=f0*2**(p/12); bright=.40+.32*vel; out=0
    for det,amp in((1.,.62),(1.0011,.38)):
        e=r.standard_normal(int(.012*SR)); e=sosfilt(butter(1,900+5200*vel**1.5,fs=SR,output='sos'),e)*np.hanning(len(e)*2)[len(e):]; pl=int(SR/f0*.17); x=np.zeros(len(e)+pl); x[:len(e)]+=e; x[pl:]-=e*.9
        damp=np.full(n,bright if not harm else .75); T60=(6.5 if m<50 else 4.6 if m<62 else 3.2)*(1.2 if harm else 1); loss=10**(-3/(fr*T60)); rel=t>dur; loss=np.where(rel,loss*.985,loss)
        lag=(1-bright)/bright if not harm else .33; out=out+amp*string(x,SR/(fr*det)-1-lag*.92-.08,loss,damp,.12)
    if harm: out=out*np.where(t<.004,t/.004,1); out=sosfilt(butter(2,f0*.8,'high',fs=SR,output='sos'),out)
    th=sosfilt(butter(2,[90,420],'band',fs=SR,output='sos'),r.standard_normal(int(.06*SR)))*np.exp(-np.arange(int(.06*SR))/SR*70); out[:len(th)]+=th*.10*np.abs(out).max()*8*(0 if harm else 1)*.12
    if slide:   # 指甲在丝弦上滑动的轻擦声
        v=np.abs(np.gradient(p)*SR); s=sosfilt(butter(2,[1500,5200],'band',fs=SR,output='sos'),r.standard_normal(n))*np.clip(v/18,0,1)*np.exp(-t*.8); out+=s*.010*np.abs(out).max()*3
    y=fftconvolve(out,BODY)[:n]; y=y/np.abs(y).max()*vel; e=int(.25*SR); y[-e:]*=np.linspace(1,0,e); return np.stack([y*.98,y*1.02],1)*.62
# ── 采样乐器 ──
class Inst:
    def __init__(s,files,rx,octave=0,gain=1,att=.004,rel=.25,pan=0,loop=False,mapper=None,lpf=None):
        s.z=[];s.g=gain;s.att=att;s.rel=rel;s.pan=pan;s.loop=loop;s.cache={};s.lpf=lpf
        for f in files:
            m=re.search(rx,os.path.basename(f))
            if m: s.z.append(((mapper or (lambda q:midi(q)+12*octave))(m[1]),f))
        assert s.z,rx
    def note(s,m,dur,vel):
        k=min(s.z,key=lambda z:(abs(z[0]-m),rng.random()))
        if k[1] not in s.cache:
            a,sr=sf.read(k[1],dtype='float32',always_2d=True); a=np.repeat(a,2,1) if a.shape[1]==1 else a; e=np.abs(a).max(1); i=max(0,int(np.argmax(e>e.max()*.02))-60); a=a[i:i+int(14*sr)]; s.cache[k[1]]=(a/np.abs(a).max(),sr)
        a,sr=s.cache[k[1]]; r=2**((m-k[0])/12)*sr/SR; n=int(min(len(a)/r-2,(dur+s.rel*3)*SR)); x=np.arange(max(n,1))*r; i=x.astype(int); fr=(x-i)[:,None]; y=a[i]*(1-fr)+a[i+1]*fr
        if s.loop and n<(dur+s.rel)*SR:
            need=int((dur+s.rel)*SR); mid=y[int(len(y)*.3):int(len(y)*.8)]; xf=int(.35*SR); y=y[:int(len(y)*.8)]
            while len(y)<need and len(mid)>2*xf: w=np.linspace(0,1,xf)[:,None]; y=np.concatenate([y[:-xf],y[-xf:]*np.sqrt(1-w)+mid[:xf]*np.sqrt(w),mid[xf:]])
            y=y[:need]
        if s.lpf: y=sosfilt(butter(1,s.lpf,fs=SR,output='sos'),y,axis=0)
        t=np.arange(len(y))/SR; env=np.minimum(1,t/s.att)*np.where(t<dur,1,np.exp(-(t-dur)/s.rel*3)); y=y*env[:,None]*vel*s.g; p=(s.pan+1)*np.pi/4; return y*np.array([np.cos(p),np.sin(p)])*1.41
g=lambda p:sorted(glob.glob(V+'/'+p))
I=dict(
 xiao=Inst(g('Woodwinds/Flute/susvib/*.wav')+g('Woodwinds/Flute/susNV/*.wav'),r'_([A-G]#?\d)_',octave=1,gain=.34,att=.10,rel=.45,pan=.22,loop=True,lpf=2300),
 harp=Inst(g('Strings/Harp/*.wav'),r'_([A-G]#?\d)_',gain=.36,rel=1.4,pan=.3),
 vln=Inst(g('Strings/Violin Section/susVib/*_v1.wav'),r'_([A-G]#?\d)_',octave=1,gain=.28,att=.35,rel=.8,pan=-.35,loop=True,lpf=5200),
 vla=Inst(g('Strings/Viola Section/susvib/*_v1_1.wav'),r'_([A-G]#?\d)_',octave=1,gain=.28,att=.35,rel=.8,pan=.1,loop=True),
 vc=Inst(g('Strings/Cello Section/susvib/*_v1_1.wav'),r'_([A-G]#?\d)_',octave=1,gain=.36,att=.28,rel=.8,pan=.3,loop=True),
 solo=Inst(g('Strings/Solo Violin/Arco Vib/*_p.wav'),r'_([A-G]#?\d)_',gain=.30,att=.16,rel=.5,pan=-.15,loop=True,lpf=3200),
 pizz=Inst(g('Strings/Violin Section/Pizz/*_v1_*.wav'),r'_([A-G]#?\d)_',octave=1,gain=.42,rel=.4,pan=-.25),
 pizc=Inst(g('Strings/Cello Section/pizzT/*_v1_*.wav'),r'_([A-G]#?\d)_',octave=1,gain=.5,rel=.4,pan=.3))
def ban(hi=1):   # 梆子
    n=int(.22*SR); t=np.arange(n)/SR; f=1180 if hi else 860; y=sum(a*np.sin(2*np.pi*f*q*t)*np.exp(-t*d) for q,d,a in((1,52,1),(1.52,70,.5),(2.7,95,.35)))+.3*rng.standard_normal(n)*np.exp(-t*420); y=y/np.abs(y).max()*.4; return np.stack([y*.8,y],1)
def hall(sec,seed,lo=1900,d=2.7):
    r=np.random.default_rng(seed); n=int(sec*SR); t=np.arange(n)/SR; o=[]
    for ch in(0,1): x=r.standard_normal(n); l=sosfilt(butter(2,lo,output='sos',fs=SR),x); y=x*.22*np.exp(-t*7)+l*np.exp(-t*d); y=sosfilt(butter(2,150,'high',output='sos',fs=SR),y); y=np.concatenate([np.zeros(int(.026*SR)),y]); o.append(y/np.sqrt((y**2).sum()))
    return o
IR=hall(2.6,4)
def render(name,ev,length,wet=.34,gain=1.0):
    if only and name not in only: return
    n=int((length+4)*SR); mix=np.zeros((n,2))
    for e in ev:
        ins,t,d,m,v=e[:5]; t=max(0,t+rng.normal(0,.012)); v=v*(1+rng.normal(0,.05)); m=midi(m) if isinstance(m,str) else m
        if ins=='qin': y=qin(m,d,min(1,v),**(e[5] if len(e)>5 else {}),seed=int(t*10))
        elif ins=='ban': y=ban(m>60)*v
        else: y=I[ins].note(m,d,v)
        i=int(t*SR); y=y[:max(0,n-i)]; mix[i:i+len(y)]+=y
    w=np.stack([fftconvolve(mix[:,c],IR[c])[:n] for c in(0,1)],1); y=mix*(1-wet*.4)+w*wet*1.6; f=int(2.2*SR); e=int(length*SR); y=y[:e+f]; y[-f:]*=np.linspace(1,0,f)[:,None]**1.5
    b=y[:len(y)//4410*4410].reshape(-1,4410,2); r=(b**2).mean((1,2)); r=r[r>r.max()*.01].mean(); y=y*(10**(-25/20)/np.sqrt(r))*gain; pk=np.abs(y).max(); y=y*min(1,.7/pk); sf.write(f'{OUT}/{name}.wav',y.astype('f4'),SR); print(name,round(len(y)/SR,1),flush=True)
def mel(ins,t0,b,notes,vel=.7,tr=0,leg=1.,ring=0):
    ev=[];t=0
    for q in notes:
        p,d=q[:2]; o=dict(q[2]) if len(q)>2 else {}
        if p: ev.append((ins,t0+t*b,max(d*b*leg,ring),midi(p)+tr,vel*o.pop('v',1))+((o,) if ins=='qin' else ()))
        t+=d
    return ev
def chord(ins,t,d,ps,vel=.5,roll=0): return [(ins,t+i*roll,d-i*roll,midi(p),vel) for i,p in enumerate(ps)]
UP=lambda s=-2,at=.0,to=.22: dict(slide=[(0,s),(at+.05,s),(to,0)])      # 从下面滑上来
DN=lambda s=-2,at=.55,to=.85: dict(slide=[(0,0),(at,0),(to,s)])          # 余音往下走
YIN=dict(vib=.16)
# ── 主题 ── 孔乙己：四句，站得很直，一句比一句低
P1=[('A3',1.5,UP()),('C4',.5),('D4',2,YIN),('C4',1),('A3',1),('G3',2,DN(-2,.8,1.2))]
P2=[('F3',1),('G3',1,UP(-2)),('A3',1.5),('C4',.5),('A3',4,YIN)]
P3=[('D4',1.5,UP()),('F4',.5),('D4',1),('C4',1),('A3',1,DN(-2,.4,.7)),('G3',1),('F3',2,YIN)]
P4=[('G3',1),('A3',.5),('G3',.5),('F3',1),('D3',1,UP(-2)),('D3',4,YIN)]
H=lambda s,t,v=.42:('qin',t,3.4,midi(s),v,dict(harm=True))
def cues():
    b=.86
    render('opening',[H('D5',.2),H('A4',1.3,.36),H('D5',2.3,.36),H('G5',3.2,.3)]+[('qin',4.4,5,'D2',.5)]+mel('qin',5.0,b,P1+P2,.62,ring=2.2)+[('qin',5+8*b,5,'D2',.42),('qin',5+12*b,4,'A2',.36)]+chord('vc',5+7*b,9*b,['D3'],.20)+mel('xiao',5+12*b,b,[('E5',1),('D5',3)],.30),5+16*b+1.5)
    b=.80   # 酒店：不紧不慢的日子
    osti=[]; seq=[('D2','A2','D3','F3'),('C2','G2','C3','E3'),('A1','A2','C3','E3'),('D2','A2','D3','A3')]
    for k in range(8):
        for i,p in enumerate(seq[k%4]): osti.append(('qin',.2+(k*4+i)*b,2.6,midi(p) if midi(p)>35 else midi(p)+12,(.40 if i==0 else .27)))
    render('tavern-tune',osti+mel('xiao',.2+8*b,b,[('A4',3),('C5',1),('D5',4),('C5',2),('A4',2),('G4',4),('A4',2),('F4',1),('G4',1),('D4',4)],.42)+chord('vc',.2+16*b,15*b,['D3'],.16),32*b+1)
    b=.27   # 快活的空气：越热闹越没有他
    J=[('F4',1),('A4',1),('C5',1),('D5',2),('C5',1),('A4',1),('C5',1),('A4',1),('G4',2),(None,1),('A4',1),('C5',1),('D5',1),('F5',2),('D5',1),('C5',1),('A4',1),('G4',1),('F4',2),(None,1)]
    B=[('F2',3),('C3',3),('F2',3),('C3',3),('D3',3),('A2',3),('C3',3),('F2',3)]
    ev=mel('pizz',.05,b,J,.62)+mel('pizc',.05,b,B,.6)+[('ban',.05+i*b*1.5,.2,72 if i%2==0 else 50,.5 if i%2==0 else .34) for i in range(16)]+mel('xiao',.05,b,J,.26,tr=0,leg=.6)
    render('merry',ev,24*b+.4,wet=.24)
    b=.92   # 抄书：一灯如豆，他最像他自己的时候
    ev=mel('xiao',.4,b,[('A4',3),('C5',1),('D5',3),('E5',1),('D5',2),('C5',1),('A4',1),('G4',4),('F4',2),('G4',1),('A4',1),('C5',2),('A4',2),('D4',6)],.52)
    for i,(p,q) in enumerate([('D2','A2'),('C3','G3'),('G2','D3'),('C3','G3'),('F2','C3'),('A2','E3'),('D2','A2')]): ev+=[('qin',.4+i*4*b,3.6,p,.42),('qin',.4+(i*4+1)*b,3,q,.26),('qin',.4+(i*4+2)*b,3,midi(q)+5 if i%2 else midi(q)+3 if i in(0,4,6) else midi(q)+5,.24)]
    render('copying',ev+chord('vla',.4+8*b,20*b,['A3'],.13)+[H('D5',.4+28*b,.34)],30*b+1)
    b=1.0   # 灰色
    render('ash',mel('vc',.3,b,[('D4',1.5),('F4',.5),('D4',1),('C4',1),('A3',2),('G3',1),('F3',3)],.50)+[('qin',.3,5,'D2',.45),('qin',4.3,5,'A2',.36),('qin',8.3,6,'D2',.36)],12)
    b=.74   # 茴字：他高兴起来，像个先生
    T=[('C4',1,UP()),('D4',1),('F4',1.5),('G4',.5),('A4',2,YIN),('G4',1),('F4',1),('D4',1),('F4',1),('G4',3,YIN),(None,1),('A4',1,UP()),('C5',1),('A4',1),('G4',1),('F4',1.5),('G4',.5),('D4',2)]
    ev=mel('qin',.3,b,T,.52,ring=1.8)
    for i,c in enumerate([('F2','C3','A3'),('D3','A3','F3'),('C3','G3','E3'),('G2','D3','G3'),('F2','C3','A3'),('C3','G3','D3')]): ev+=[('harp',.3+i*4*b+j*b,2,p,.34 if j==0 else .24) for j,p in enumerate(c)]
    render('hui',ev+chord('vla',.3+8*b,15*b,['C4'],.14),24*b+.8)
    b=.36   # 孩子
    K=[('C5',1),('D5',1),('F5',1),('D5',1),('C5',2),('A4',2),('C5',1),('A4',1),('G4',1),('A4',1),('F4',3),(None,1),('A4',1),('C5',1),('D5',2),('F5',1),('D5',1),('C5',2),('G4',1),('A4',1),('C5',1),('A4',1),('F4',3),(None,1)]
    ev=mel('xiao',.1,b,K+K,.40,leg=.8)+mel('pizz',.1,b,K+K,.40)+[e for i in range(16) for e in [('pizc',.1+i*4*b,b,['F2','C3','D3','C3','F2','A2','C3','F2'][i%8],.42),('harp',.1+(i*4+2)*b,1.2,['A3','G3','F3','E3','A3','C4','G3','A3'][i%8],.26)]]
    render('beans',ev,64*b+.5,wet=.28)
    render('without',[H('A4',.2,.42),H('D5',2.0,.36),('qin',4.0,6,'D2',.44),H('G4',5.4,.30),H('D5',7.4,.26)],11,wet=.46)   # 没有他，也便这么过
    b=.95   # 欠账：不祥
    ev=[('qin',.2+i*2*b,3,p,.40-.02*i) for i,p in enumerate(['D2','D2','Eb2','D2','C2','D2','Eb2','D2'])]+chord('vc',.2,16*b,['D3'],.16)+chord('vla',.2+6*b,9*b,['Eb4'],.10)
    render('owing',ev,17*b)
    b=1.05  # 初冬
    render('autumn',mel('qin',.2,b,[(q[0],)+tuple(q[1:]) for q in P1],.50,tr=-5,ring=3)+[('qin',.2,6,'A2',.30)]+mel('xiao',.2+9*b,b,[('E5',2),('D5',1),('A4',4)],.26),17,wet=.44)
    b=1.12  # 用手走去
    Q=P1+P2+P3+P4
    ev=mel('vc',.3,b,[q[:2] for q in Q],.46,tr=0)+[('qin',.3+i*4*b,5,p,.42) for i,p in enumerate(['D2','G2','F2','A2','D2','F2','G2','D2'])]+chord('vla',.3+16*b,8*b,['F3'],.16)+chord('vla',.3+24*b,8*b,['D3'],.16)
    render('leaving',ev,33*b,wet=.40)
    # 粉板四次：同样三个音，季节不同
    render('board1',mel('qin',.1,.7,[('D3',1),('A3',1),('G3',3,YIN)],.5,ring=2.5)+[H('D5',1.2,.26)],5)
    render('board2',mel('qin',.1,.62,[('D3',1),('A3',1),('G3',2)],.42,ring=2)+mel('xiao',1.4,.62,[('A4',1),('C5',1),('D5',3)],.34),5)
    render('board3',[H('D4',.1,.42),H('A4',.9,.36),H('G4',1.7,.34),H('D5',3.0,.26)],6.5,wet=.46)
    render('board4',[('qin',.1,6,'D2',.5)]+chord('vc',.6,6,['D3'],.18),7,wet=.44)
    b=1.0   # 终
    ev=mel('xiao',.4,b,[q[:2] for q in P1+P2],.50,tr=12)+[('qin',.4+i*4*b,5,p,.38) for i,p in enumerate(['D2','G2','F2','A2'])]
    t=.4+16*b; ev+=mel('qin',t,b,P3+P4,.58,ring=3)+chord('vla',t,8*b,['F3','A3'],.15)+chord('vc',t,8*b,['D3'],.20)+chord('vla',t+8*b,9*b,['F3'],.14)+chord('vc',t+8*b,10*b,['D3'],.20)+chord('vln',t+8*b,9*b,['A4'],.12)
    t+=17*b; ev+=[H('D5',t,.36),H('A4',t+1.4,.30),H('D5',t+3.2,.24)]; render('ending',ev,t+7,wet=.44)
if __name__=='__main__': os.makedirs(OUT,exist_ok=True); cues()
