"""把逐句录音接成每一场一条连续的朗读，并量出每个字开口的时刻。
用法：assemble.py <对齐模型> <剧本.py> <录音文件夹> <picks.json> <输出文件夹> <timing.js>
picks.json：{"句号": 种子}，没写的用 1。每句修头尾、去低频、按角色定响度，加一点小屋子的空气；停顿来自剧本。"""
import sys,json,os,re,difflib,subprocess,importlib.util,numpy as np,soundfile as sf
from scipy.signal import butter,sosfilt,fftconvolve
mdl,script,takes,picks,out,tjs=sys.argv[1:7]; lang=sys.argv[7] if len(sys.argv)>7 else 'Chinese'; os.makedirs(out,exist_ok=True); SR=24000
sp=importlib.util.spec_from_file_location('script',script);m=importlib.util.module_from_spec(sp);sp.loader.exec_module(m); PK=json.load(open(picks)) if os.path.exists(picks) else {}
if hasattr(m,'attach'): m.attach(next(__import__('glob').iglob(os.path.join(os.path.dirname(os.path.abspath(script)),'../../source/*.txt'))))   # 日文：把注音分到各句
LEVEL=getattr(m,'LEVEL',{}); cache=out+'/align.json'; AL=json.load(open(cache)) if os.path.exists(cache) else {}; A=None
word=lambda c:c.isalnum() or '\u4e00'<=c<='\u9fff' or '\u3040'<=c<='\u30ff' or c in '囘囬'
def rms(y): b=y[:len(y)//480*480].reshape(-1,480); r=(b**2).mean(1); r=r[r>r.max()*.02]; return np.sqrt(r.mean())
r=np.random.default_rng(2); n=int(.22*SR); ir=sosfilt(butter(2,3200,fs=SR,output='sos'),r.standard_normal(n))*np.exp(-np.arange(n)/SR*24); ir/=np.sqrt((ir**2).sum()); ir=np.concatenate([np.zeros(int(.007*SR)),ir])
HP=butter(2,65,'high',fs=SR,output='sos')
def clip(i,role,tempo=1):
    f=f'{takes}/{i}-{PK.get(i,1)}.wav'; y,sr=sf.read(f); assert sr==SR
    if tempo!=1:   # 个别句子放慢一点（不变调）
        g=f'{out}/_{i}.wav'; subprocess.run(['ffmpeg','-v','error','-y','-i',f,'-af',f'atempo={tempo}',g],check=True); y,_=sf.read(g); os.remove(g)
    y=sosfilt(HP,y); e=np.convolve(np.abs(y),np.ones(240)/240,'same'); v=np.where(e>e.max()*.018)[0]; a,b=max(0,v[0]-int(.03*SR)),min(len(y),v[-1]+int(.09*SR)); y=y[a:b].copy(); k=int(.012*SR); y[:k]*=np.linspace(0,1,k); k=int(.05*SR); y[-k:]*=np.linspace(1,0,k)
    y=y/rms(y)*10**((LEVEL.get(role,0)-23)/20); pk=np.abs(y).max(); y=np.where(np.abs(y)>.55,np.sign(y)*(.55+.33*np.tanh((np.abs(y)-.55)/.33)),y); return f,y
def align(f,y,say):
    global A
    key=f'{os.path.basename(f)}|{len(y)}|{say}'
    if key not in AL:
        if A is None:
            import torch; torch.set_num_threads(4); from qwen_asr import Qwen3ForcedAligner; A=Qwen3ForcedAligner.from_pretrained(mdl,dtype=torch.bfloat16,device_map='cpu')
        w=A.align(audio=(y.astype('f4'),SR),text=say,language=lang)[0]; AL[key]=[[x.text,round(x.start_time,3),round(x.end_time,3)] for x in w]; json.dump(AL,open(cache,'w'),ensure_ascii=False)
    return AL[key]
def times(text,say,al,dur):
    """原文每个字开口的时刻。念稿与原文不同的地方（假名、正音字）按夹在中间的比例推算"""
    ch=[];Q=[]
    for w,a,b in al:
        k=[c for c in w if word(c)]; ch+=[a+(b-a)*j/max(1,len(k)) for j in range(len(k))]; Q+=k
    ti=[i for i,c in enumerate(text) if word(c)]; T=[text[i] for i in ti]; o=[None]*len(text); end=al[-1][2] if al else dur; ch.append(end)
    for tag,a,b,c,d in difflib.SequenceMatcher(None,T,Q,autojunk=False).get_opcodes():
        for j in range(a,b):
            q=c+(d-c)*(j-a)/(b-a) if tag!='equal' else c+j-a; f=int(q); o[ti[j]]=ch[f]+(ch[min(f+1,len(ch)-1)]-ch[f])*(q-f)
    last=0.
    for j in range(len(o)):
        if o[j] is None: nx=next((q for q in o[j:] if q is not None),dur); o[j]=min(last+.28,nx)
        o[j]=max(o[j],last); last=o[j]
    return o
strip=lambda s:re.sub(r'[“”「」『』]','',s); scenes=[]; total=0
for sc in m.SCENES:
    t=sc['lead']; parts=[]; items=[]
    for l in sc['lines']:
        i,role,text,pause=l[:4]; o=l[4] if len(l)>4 else {}; f,y=clip(i,role,o.get('tempo',1)); say=strip(o.get('say',text)); t+=o.get('lead',0); d=len(y)/SR; c=times(text,say,align(f,y,say),d)
        items.append(dict(id=i,role=role,text=text,t0=round(t,3),t1=round(t+d,3),c=[round(t+x,3) for x in c],**({'rb':o['rb']} if 'rb' in o else {}),**({'kind':o['kind']} if 'kind' in o else {}))); parts.append((t,y)); t+=d+pause
    dur=t+sc['tail']; b=np.zeros(int(dur*SR)+SR)
    for a,y in parts: k=int(a*SR); b[k:k+len(y)]+=y
    b=b+.13*fftconvolve(b,ir)[:len(b)]; b=b[:int(dur*SR)]; rng=np.random.default_rng(1); b+=rng.standard_normal(len(b))*10**(-74/20)
    sf.write(f"{out}/{sc['id']}.wav",b.astype('f4'),SR); scenes.append(dict(id=sc['id'],num=sc['num'],title=sc['title'],dur=round(len(b)/SR,3),items=items)); total+=dur; print(sc['id'],round(dur,1),flush=True)
open(tjs,'w').write('/* 由 tools/narration/assemble.py 写出：每一句、每一个字开口的时刻（强制对齐量得） */\nLL.work.timing='+json.dumps({'scenes':scenes},ensure_ascii=False,separators=(',',':'))+';\n'); print('全长',int(total//60),'分',round(total%60),'秒')
