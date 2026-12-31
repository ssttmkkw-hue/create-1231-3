"""画好的原画 -> 页面用的图。用法：finish.py <原画文件夹> <模型文件夹> <book/art> <book/data/maps.js> [名字…]
approved.json 里每张：src 选中的原画、trim 四边裁切、w 宽、sway 会飘动的区域 [x0,y0,x1,y1,强度]、soft。
mend 要修掉的细白划痕所在区域；clone 用旁边的颜料盖住不该有的东西；label 重写坛子上的字 [中心x,中心y,半宽,转角,字]。
放大（Real-ESRGAN 与 Lanczos 混合，保住笔触），另写一张灯光图 NAME.map.webp：R 远近 · G 飘动 · B 灯火。"""
import sys,os,json,numpy as np,torch,onnxruntime as ort
from PIL import Image,ImageDraw,ImageFilter
torch.set_num_threads(4)
P,M,OUT,MAPS=sys.argv[1:5]; only=set(sys.argv[5:]); HERE=os.path.dirname(os.path.abspath(__file__)); A=json.load(open(HERE+'/approved.json')); os.makedirs(OUT,exist_ok=True)
class Net(torch.nn.Module):
    def __init__(s):
        super().__init__(); C=torch.nn.Conv2d; b=[C(3,64,3,1,1),torch.nn.PReLU(64)]
        for _ in range(32): b+=[C(64,64,3,1,1),torch.nn.PReLU(64)]
        s.body=torch.nn.ModuleList(b+[C(64,48,3,1,1)])
    def forward(s,x):
        o=x
        for l in s.body:o=l(o)
        return torch.nn.functional.pixel_shuffle(o,4)+torch.nn.functional.interpolate(x,scale_factor=4,mode='nearest')
net=Net(); net.load_state_dict(torch.load(M+'/esr.pth',weights_only=True,map_location='cpu')['params']); net.eval(); dep=ort.InferenceSession(M+'/depth.onnx')
def enlarge(im,w,k=.5):
    h=round(im.height*w/im.width); L=im.resize((w,h),Image.LANCZOS)
    if w<=im.width*1.05: return L
    a=torch.tensor(np.asarray(im)).permute(2,0,1)[None].float()/255; out=torch.zeros(1,3,im.height*4,im.width*4); T=384
    with torch.inference_mode():
        for y in range(0,im.height,T):
            for x in range(0,im.width,T):
                y0,x0=max(0,y-12),max(0,x-12); y1,x1=min(im.height,y+T+12),min(im.width,x+T+12); r=net(a[:,:,y0:y1,x0:x1]); ye,xe=min(im.height,y+T),min(im.width,x+T)
                out[:,:,y*4:ye*4,x*4:xe*4]=r[:,:,(y-y0)*4:(ye-y0)*4,(x-x0)*4:(xe-x0)*4]
    e=Image.fromarray((out[0].permute(1,2,0).clamp(0,1).numpy()*255).astype('u1')).resize((w,h),Image.LANCZOS); return Image.blend(L,e,k)
def depth(im):
    x=np.asarray(im.resize((518,518),Image.BICUBIC)).astype('f4')/255; x=((x-[.485,.456,.406])/[.229,.224,.225]).transpose(2,0,1)[None].astype('f4'); d=dep.run(None,{'l_x_':x})[0][0]; lo,hi=np.percentile(d,[1,99]); return ((d-lo)/(hi-lo+1e-6)).clip(0,1)
def mend(im,boxes):   # 种子留下的细白划痕：只挑比周围亮的细线，用四周的颜料补上，再还给它一点笔触颗粒
    import cv2
    a=np.asarray(im).copy(); H,W=a.shape[:2]; g=cv2.cvtColor(a,cv2.COLOR_RGB2GRAY); th=cv2.morphologyEx(g,cv2.MORPH_TOPHAT,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(15,15))); bh=cv2.morphologyEx(g,cv2.MORPH_BLACKHAT,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(35,35))); m=np.zeros((H,W),'u1')   # 阈值写负数＝挑暗的笔画（假字）
    for x0,y0,x1,y1,*k in boxes: q=np.s_[int(y0*H):int(y1*H),int(x0*W):int(x1*W)]; v=k[0] if k else 14; m[q]=np.maximum(m[q],((th[q]>v) if v>0 else (bh[q]>-v))*np.uint8(255))
    m=cv2.dilate(m,np.ones((5,5),'u1')); b=cv2.inpaint(a,m,5,cv2.INPAINT_TELEA); f=np.roll(a.astype('f4')-cv2.GaussianBlur(a,(0,0),2).astype('f4'),(-46,-40),(0,1)); k=cv2.GaussianBlur(m,(0,0),1.5)[...,None]/255.; return Image.fromarray((a*(1-k)+(b+f.clip(-9,9))*k).clip(0,255).astype('u1'))
def douse(im,L):   # 把一块地方的灯光熄掉：暖黄压回周围的灰
    a=np.asarray(im).astype('f4'); H,W=a.shape[:2]
    for x0,y0,x1,y1 in L:
        m=Image.new('L',(W,H),0); ImageDraw.Draw(m).rectangle((x0*W,y0*H,x1*W,y1*H),fill=255); m=np.asarray(m.filter(ImageFilter.GaussianBlur(W*.02))).astype('f4')/255; warm=np.clip((a[...,0]-a[...,2]-18)/70,0,1)*m; lum=a@np.array([.3,.59,.11],'f4'); t=np.minimum(lum,92+lum*.12)[...,None]*np.array([1.03,1.0,.93],'f4'); a=a*(1-warm[...,None])+t*warm[...,None]
    return Image.fromarray(a.clip(0,255).astype('u1'))
def shade(im,L):   # 压进暗处：[x0,y0,x1,y1,剩下几成亮]
    a=np.asarray(im).astype('f4'); H,W=a.shape[:2]
    for x0,y0,x1,y1,k in L: m=Image.new('L',(W,H),0); ImageDraw.Draw(m).ellipse((x0*W,y0*H,x1*W,y1*H),fill=255); m=np.asarray(m.filter(ImageFilter.GaussianBlur(W*.035))).astype('f4')[...,None]/255; a=a*(1-m*(1-k*np.array([.95,.97,1.08],'f4')))
    return Image.fromarray(a.clip(0,255).astype('u1'))
def mute(im,L):   # 过艳的颜色收一收：[x0,y0,x1,y1,留几成彩度]
    a=np.asarray(im).astype('f4'); H,W=a.shape[:2]
    for x0,y0,x1,y1,k in L: m=Image.new('L',(W,H),0); ImageDraw.Draw(m).rectangle((x0*W,y0*H,x1*W,y1*H),fill=255); m=np.asarray(m.filter(ImageFilter.GaussianBlur(W*.05))).astype('f4')[...,None]/255; g=(a@np.array([.3,.59,.11],'f4'))[...,None]; a=a+(g+(a-g)*k-a)*m
    return Image.fromarray(a.clip(0,255).astype('u1'))
def cash(im,L):   # 掌心里的铜钱换成雕好的光绪通宝：[中心x,中心y,宽,高（占画宽）,转角,第几枚]，先放的在下面
    W,H=im.size; a=im.convert('RGB')
    for x,y,w,h,rot,i in L:
        c=Image.open(f'{CASH}/cash{i}.webp').convert('RGBA'); q=np.asarray(c).astype('f4'); q[...,:3]*=np.array([.80,.80,.86],'f4'); q[...,:3]=q[...,:3]*.86+q[...,:3].mean(2,keepdims=True)*.14; c=Image.fromarray(q.clip(0,255).astype('u1')).rotate(37*i,Image.BICUBIC).resize((round(w*W*2),round(h*W*2)),Image.LANCZOS).rotate(rot,Image.BICUBIC,expand=True); c=c.resize((c.width//2,c.height//2),Image.LANCZOS).filter(ImageFilter.GaussianBlur(.5))
        o=(round(x*W-c.width/2),round(y*H-c.height/2)); m=Image.new('L',(W,H),0); m.paste(c.getchannel('A'),(o[0]+3,o[1]+6)); m=m.filter(ImageFilter.GaussianBlur(3.2)).point(lambda v:int(v*.62)); a=Image.composite(Image.new('RGB',(W,H),(30,14,10)),a,m)
        t=Image.new('L',(W,H),0); t.paste(c.getchannel('A'),(o[0]+1,o[1]+3)); a=Image.composite(Image.new('RGB',(W,H),(62,46,24)),a,t); a.paste(c,o,c)   # 钱的厚度
    return a
def clone(im,L):   # 仿制图章：[目标中心x,y, 半径rx,ry, 取样偏移dx,dy]
    W,H=im.size
    for x,y,rx,ry,dx,dy in L:
        src=Image.new('RGB',(W,H)); src.paste(im,(-round(dx*W),-round(dy*H))); m=Image.new('L',(W,H),0); ImageDraw.Draw(m).ellipse(((x-rx)*W,(y-ry)*H,(x+rx)*W,(y+ry)*H),fill=255); im=Image.composite(src,im,m.filter(ImageFilter.GaussianBlur(W*.012)))
    return im
def label(im,L,font):   # 模型写不对字：把坛子红纸上的假字盖掉，换成真的字
    from PIL import ImageFont
    W,H=im.size
    for x,y,r,rot,ch in L:
        c=(x*W,y*H); R=r*W; box=[round(c[0]-R*1.6),round(c[1]-R*1.6),round(c[0]+R*1.6),round(c[1]+R*1.6)]; p=im.crop(box); a=np.asarray(p).astype(float); w,h=p.size
        red=(a[...,0]>a[...,1]*1.5)&(a[...,0]>45); base=np.median(a[red],0) if red.any() else np.array([110,38,24]); m=Image.new('L',(w,h),0); ImageDraw.Draw(m).polygon([(w/2,h/2-R),(w/2+R,h/2),(w/2,h/2+R),(w/2-R,h/2)],fill=255); m=m.rotate(rot,Image.BICUBIC).filter(ImageFilter.GaussianBlur(2))
        rng=np.random.default_rng(7); t=np.asarray(Image.fromarray((rng.random((max(2,h//5),max(2,w//3)))*255).astype('u1')).resize((w,h),Image.BICUBIC)).astype(float)/255-.5; sh=np.linspace(1.12,.84,w)[None,:]; fill=(base*(1+t*.22)[...,None]*sh[...,None]).clip(0,255); p=Image.composite(Image.fromarray(fill.astype('u1')),p,m)
        k=Image.new('L',(w,h),0); ImageDraw.Draw(k).text((w/2,h/2),ch,font=ImageFont.truetype(font,round(R*1.28)),fill=225,anchor='mm'); k=k.rotate(rot,Image.BICUBIC).filter(ImageFilter.GaussianBlur(.7)); im.paste(Image.composite(Image.new('RGB',(w,h),(26,14,10)),p,k),box[:2])
    return im
CASH=OUT
for n,j in A.items():
    if only and n not in only: continue
    src=f"{P}/{j.get('src',n)}.png"; dst=f'{OUT}/{n}.webp'
    if not os.path.exists(src) or (not only and os.path.exists(dst) and os.path.getmtime(dst)>os.path.getmtime(src)): continue
    im=Image.open(src).convert('RGB'); im=mend(im,j['mend']) if j.get('mend') else im; im=douse(im,j['douse']) if j.get('douse') else im; im=mute(im,j['mute']) if j.get('mute') else im; im=shade(im,j['shade']) if j.get('shade') else im; im=cash(im,j['cash']) if j.get('cash') else im; im=clone(im,j['clone']) if j.get('clone') else im; im=label(im,j['label'],os.environ['FONT']) if j.get('label') else im; t=j.get('trim',[.008,.008,.008,.026]); W,H=im.size; im=im.crop((round(t[0]*W),round(t[1]*H),round((1-t[2])*W),round((1-t[3])*H)))
    if j.get('flip'): im=im.transpose(Image.FLIP_LEFT_RIGHT)
    big=enlarge(im,j.get('w',1240)); big.save(dst,quality=j.get('q',83),method=5)
    mw=512; mh=round(512*im.height/im.width); d=Image.fromarray((depth(im)*255).astype('u1')).resize((mw,mh),Image.BICUBIC).filter(ImageFilter.GaussianBlur(j.get('soft',3)))
    a=np.asarray(im.resize((mw,mh),Image.LANCZOS)).astype(float)/255; lum=a@[.3,.59,.11]; g=np.clip((lum-.42)*2.6,0,1)*np.clip((a[...,0]-a[...,2]-.10)*4,0,1); g=Image.fromarray((g*255).astype('u1')).filter(ImageFilter.GaussianBlur(5)); s=Image.new('L',(mw,mh),0)
    for b in j.get('sway',[]):
        q=Image.new('L',(mw,mh),0); ImageDraw.Draw(q).rectangle((b[0]*mw,b[1]*mh,b[2]*mw,b[3]*mh),fill=int(255*b[4])); s=Image.fromarray(np.maximum(np.asarray(s),np.asarray(q.filter(ImageFilter.GaussianBlur(9)))))
    Image.merge('RGB',(d,s,g)).save(f'{OUT}/{n}.map.webp',quality=88,method=5); print(n,big.size,os.path.getsize(dst)//1024,'KB',flush=True)
F=sorted(f[:-5] for f in os.listdir(OUT) if f.endswith('.webp') and not f.endswith('.map.webp') and not f.endswith('.n.webp'))
open(MAPS,'w').write('/* 由 tools/art/finish.py 写出：哪些画带灯光图 */\nLL.work.maps='+json.dumps({n:1 for n in F if os.path.exists(f'{OUT}/{n}.map.webp')},separators=(',',':'))+';\n')
