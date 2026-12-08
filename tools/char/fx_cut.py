# cut a 2x6 VFX sheet on black into two 6-frame strips with alpha (glow-friendly)
import numpy as np, sys, json
from PIL import Image
from scipy import ndimage
src,name,out=sys.argv[1],sys.argv[2],sys.argv[3]
a=np.array(Image.open(src).convert('RGB')).astype(float)
H,W=a.shape[:2]
white=('--white' in sys.argv) or (a[:20,:20].mean()>200 and a[-20:,-20:].mean()>200)
if white:   # white/grey panels -> transparent (flood from the edges through grey pixels)
    mx=a.max(2);mn=a.min(2);grey=((mx-mn)<28)&(mx>70)
    lab,n=ndimage.label(grey);edge=set(np.unique(np.concatenate([lab[0],lab[-1],lab[:,0],lab[:,-1]])))
    for r in range(2):
        for c in range(6):
            y0,y1,x0,x1=int(r*a.shape[0]/2),int((r+1)*a.shape[0]/2),int(c*a.shape[1]/6),int((c+1)*a.shape[1]/6)
            sub=lab[y0:y1,x0:x1];edge|=set(np.unique(np.concatenate([sub[0],sub[-1],sub[:,0],sub[:,-1]])))
    edge.discard(0);bg=np.isin(lab,list(edge))|(mx<14)
    al=(~bg).astype(float);rgb=a.copy()
else:
    mx=a.max(2); al=np.clip((mx-18)/(255-18),0,1)          # black -> transparent
    al[mx<18]=0
    rgb=np.where(al[...,None]>0, np.clip(a/np.maximum(al[...,None],1e-3),0,255), 0)  # un-premultiply
res={}
for r,kind in enumerate(['proj','hit']):
    y0,y1=int(r*H/2),int((r+1)*H/2)
    cells=[]
    for c in range(6):
        x0,x1=int(c*W/6),int((c+1)*W/6)
        m=al[y0:y1,x0:x1]>0.06
        m=ndimage.binary_opening(m,iterations=1)
        cells.append((x0,y0,x1,y1,m))
    # common box size centred on each cell's content centre
    bw=bh=0;cent=[]
    for x0,y0,x1,y1,m in cells:
        ys,xs=np.where(m)
        if len(xs)==0: cent.append(((x1-x0)/2,(y1-y0)/2));continue
        cent.append(((xs.min()+xs.max())/2,(ys.min()+ys.max())/2));bw=max(bw,xs.max()-xs.min()+8);bh=max(bh,ys.max()-ys.min()+8)
    S=max(bw,bh);fr=[]
    for (x0,y0,x1,y1,m),(cx,cy) in zip(cells,cent):
        A=np.zeros((S,S,4),np.uint8)
        sx,sy=int(x0+cx-S/2),int(y0+cy-S/2)
        for yy in range(S):
            ty=sy+yy
            if ty<y0 or ty>=y1: continue
            lo,hi=max(sx,x0),min(sx+S,x1)
            if lo>=hi: continue
            A[yy,lo-sx:hi-sx,:3]=rgb[ty,lo:hi].astype(np.uint8);A[yy,lo-sx:hi-sx,3]=(al[ty,lo:hi]*255).astype(np.uint8)
        fr.append(Image.fromarray(A))
    T=160 if kind=='hit' else 112
    fr=[f.resize((T,T),Image.LANCZOS) for f in fr]
    strip=Image.new('RGBA',(T*6,T))
    for i,f in enumerate(fr): strip.alpha_composite(f,(i*T,0))
    strip.save(f'{out}/sk_{name}_{kind}.webp',quality=90,method=6);res[kind]=[T,6]
print(name,res)
