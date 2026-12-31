"""逐句录音。同一个角色始终用同一段参考音（声音由文字描述“设计”出来，不模仿任何真人）。
用法：record.py <模型文件夹> <剧本模块.py> <声音表 voices.json> <输出文件夹> [--ids a,b] [--seeds 1,2] [--roles N,K]
声音表：{"N": {"wav": "...", "text": "参考音里念的字"}, …}"""
import sys,json,time,os,argparse,importlib.util,re,torch,soundfile as sf
a=argparse.ArgumentParser(); a.add_argument('model');a.add_argument('script');a.add_argument('voices');a.add_argument('out');a.add_argument('--ids');a.add_argument('--roles');a.add_argument('--seeds',default='1');a.add_argument('--lang',default='Chinese');a.add_argument('--temp',type=float,default=.8);a=a.parse_args()
torch.set_num_threads(int(os.environ.get('THREADS','4'))); from qwen_tts import Qwen3TTSModel
sp=importlib.util.spec_from_file_location('script',a.script);m=importlib.util.module_from_spec(sp);sp.loader.exec_module(m); os.makedirs(a.out,exist_ok=True)
T=Qwen3TTSModel.from_pretrained(a.model,device_map='cpu',dtype=torch.bfloat16); V=json.load(open(a.voices)); P={}
strip=lambda s:re.sub(r'[“”「」『』]','',s)
for seed in map(int,a.seeds.split(',')):
    for sc in m.SCENES:
        for l in sc['lines']:
            i,r,text=l[:3]; o=l[4] if len(l)>4 else {}
            if (a.ids and i not in a.ids.split(',')) or (a.roles and r not in a.roles.split(',')): continue
            f=f'{a.out}/{i}-{seed}.wav'
            if os.path.exists(f): continue
            say=strip(o.get('say',text)); 
            if r not in P: P[r]=T.create_voice_clone_prompt(ref_audio=V[r]['wav'],ref_text=V[r]['text'])
            t=time.time(); torch.manual_seed(seed*1000+sum(map(ord,i))); w,sr=T.generate_voice_clone(text=say,language=a.lang,voice_clone_prompt=P[r],max_new_tokens=max(60,int(len(say)*7)+40),temperature=a.temp,**V[r].get('gen',{}))
            sf.write(f,w[0],sr); print(i,r,seed,round(len(w[0])/sr,1),round(time.time()-t),flush=True)
