"""查每一条录音：听写回来逐字比对读音（按拼音，含声调错读提示），并量音质、语速。
用法：check.py <听写模型> <剧本.py> <录音文件夹> <报告.json> [--mos <评分脚本文件夹>]"""
import sys,json,glob,os,re,importlib.util,torch,soundfile as sf,numpy as np,difflib
from pypinyin import lazy_pinyin,Style
torch.set_num_threads(4); from qwen_asr import Qwen3ASRModel
sp=importlib.util.spec_from_file_location('script',sys.argv[2]);m=importlib.util.module_from_spec(sp);sp.loader.exec_module(m); L={l[0]:l for s in m.SCENES for l in s['lines']}
R=json.load(open(sys.argv[4])) if os.path.exists(sys.argv[4]) else {}
A=Qwen3ASRModel.from_pretrained(sys.argv[1],dtype=torch.bfloat16,device_map='cpu',max_new_tokens=256); M=None
if '--mos' in sys.argv: sys.path.insert(0,sys.argv[sys.argv.index('--mos')+1]); import mos; M=mos.load()
D=dict(zip('0123456789','零一二三四五六七八九')); han=lambda s:re.sub(r'[^\u4e00-\u9fff]','',re.sub(r'\d',lambda k:D[k[0]],s))
for f in sorted(glob.glob(sys.argv[3]+'/*.wav')):
    k=os.path.basename(f)[:-4]; i=k.rsplit('-',1)[0]
    if k in R or i not in L: continue
    y,sr=sf.read(f); o=L[i][4] if len(L[i])>4 else {}; want=han(o.get('say',L[i][2])); got=A.transcribe(audio=(y.astype('f4'),sr),language='Chinese')[0].text; g=han(got)
    p,q=[lazy_pinyin(x) for x in(want,g)]; s=difflib.SequenceMatcher(None,p,q,autojunk=False); bad=[(''.join(want[a:b]),g[c:d]) for t,a,b,c,d in s.get_opcodes() if t!='equal']
    e=np.abs(y)>np.abs(y).max()*.04; v=np.where(e)[0]; act=(v[-1]-v[0])/sr if len(v) else .01
    R[k]=dict(role=L[i][1],dur=round(len(y)/sr,2),rate=round(len(want)/act,2),bad=bad,mos=round(mos.score(M,y,sr),2) if M else None,heard=got); print(k,R[k]['dur'],R[k]['rate'],R[k]['mos'],bad or '',flush=True); json.dump(R,open(sys.argv[4],'w'),ensure_ascii=False,indent=0)
