"""排钱、写字两张的台面要空出一大片。模型总爱画出柜子正面，所以把画好的手和灯接到一块满幅的黑漆台面上。
用法：tabletop.py <手的原画> <台面原画> <输出> <接缝 y0> <y1> [灯 x y [右端接缝下移多少像素]]"""
import sys,numpy as np
from PIL import Image,ImageFilter
hand,slab,out,y0,y1=*sys.argv[1:4],int(sys.argv[4]),int(sys.argv[5]); lx,ly=(float(sys.argv[6]),float(sys.argv[7])) if len(sys.argv)>7 else (.10,.27); slope=float(sys.argv[8]) if len(sys.argv)>8 else 0
a=Image.open(hand).convert('RGB'); W,H=a.size; A=np.asarray(a).astype(float); s=Image.open(slab).convert('RGB')
if slope: ang=np.degrees(np.arctan(slope/W)); s=s.crop((20,20,780,1276)).rotate(90,expand=True); s=Image.fromarray(np.concatenate([np.asarray(s),np.asarray(s)[::-1]])).rotate(-ang,Image.BICUBIC,expand=False); s=s.crop((230,300,1020,1190)).resize((W,H-y0+30),Image.LANCZOS)
else: s=s.rotate(90,expand=True).crop((250,20,250+780,780)).resize((W,H-y0+30),Image.LANCZOS)
B=np.asarray(s).astype(float); h=B.shape[0]
yy,xx=np.mgrid[y0:y0+h,0:W]; g=B.mean(2)/B.mean(); g=1+(g-1)*.8                                   # 台面的纹理（均值为 1）
hue=B/np.maximum(B.mean(2,keepdims=True),6); hue=hue*.45+.55
edge=np.median(A[y0:y1,:W//3 if slope else W].reshape(-1,3),0); d=np.hypot((xx/W-lx)*1.0,(yy/H-ly)*1.25)      # 离灯越远越暗
fall=np.clip(1.25*np.exp(-(d/.62)**1.5)+.34,0,2); warm=np.array([1.16,1.0,.80]); cool=np.array([.92,.98,1.04]); k=np.clip(1-d/.75,0,1)[...,None]
base=edge*(warm*k+cool*(1-k))*fall[...,None]*1.12; T=base*g[...,None]*hue
rx=np.exp(-(((xx/W-lx-.10-(yy/H-ly)*.22)/(.055+.22*(yy/H-ly)))**2)); ry=np.exp(-((yy/H-.44)/.17)**2); T+=(rx*ry*np.clip(g-.55,0,1.6)**1.3)[...,None]*np.array([120,78,30])*.62   # 灯在漆面上的倒影
hx=np.exp(-((xx/W-.52)/.10)**2)*np.exp(-np.clip(yy/H-.335,0,1)/.05); T+=(hx*g)[...,None]*np.array([26,15,9])
full=np.concatenate([A[:y0],T[:H-y0]]); Y,X=np.mgrid[0:H,0:W]; m=np.clip((Y-y0-X/W*slope)/(y1-y0),0,1); m=(m*m*(3-2*m))[...,None]; O=A*(1-m)+full*m
Image.fromarray(O.clip(0,255).astype('u1')).save(out)
