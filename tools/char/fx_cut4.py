# cut an N-row x 6 VFX sheet (pairs of rows = projectile + impact) into strips
import numpy as np, sys
from PIL import Image
from scipy import ndimage
def cut(src,names,out,white=False):
    im0=Image.open(src);a=np.array(im0.convert('RGB')).astype(float);H,W=a.shape[:2];R=len(names)*2
    if im0.mode=='RGBA':
        al=np.array(im0)[...,3].astype(float)/255;rgb=a.copy()
    elif white or (a[:20,:20].mean()>200 and a[-20:,-20:].mean()>200):
        mx=a.max(2);mn=a.min(2);grey=((mx-mn)<28)&(mx>70);lab,n=ndimage.label(grey)
        edge=set(np.unique(np.concatenate([lab[0],lab[-1],lab[:,0],lab[:,-1]])))
        for r in range(R):
            for c in range(6):
                y0,y1,x0,x1=int(r*H/R),int((r+1)*H/R),int(c*W/6),int((c+1)*W/6);sub=lab[y0:y1,x0:x1]
                edge|=set(np.unique(np.concatenate([sub[0],sub[-1],sub[:,0],sub[:,-1]])))
        edge.discard(0);bg=np.isin(lab,list(edge))|(mx<14);al=(~bg).astype(float);rgb=a.copy()
    else:
        mx=a.max(2);al=np.clip((mx-18)/(255-18),0,1);al[mx<18]=0
        rgb=np.where(al[...,None]>0,np.clip(a/np.maximum(al[...,None],1e-3),0,255),0)
    for e,nm in enumerate(names):
        for kind,r in (('proj',2*e),('hit',2*e+1)):
            y0,y1=int(r*H/R),int((r+1)*H/R);cells=[];cent=[];S=0
            for c in range(6):
                x0,x1=int(c*W/6),int((c+1)*W/6);m=ndimage.binary_opening(al[y0:y1,x0:x1]>0.06,iterations=1);ys,xs=np.where(m)
                if len(xs):cent.append(((xs.min()+xs.max())/2,(ys.min()+ys.max())/2));S=max(S,xs.max()-xs.min()+8,ys.max()-ys.min()+8)
                else:cent.append(((x1-x0)/2,(y1-y0)/2))
                cells.append((x0,x1))
            S=max(S,16);T=160 if kind=='hit' else 112;strip=Image.new('RGBA',(T*6,T))
            for i,((x0,x1),(cx,cy)) in enumerate(zip(cells,cent)):
                A=np.zeros((S,S,4),np.uint8);sx,sy=int(x0+cx-S/2),int(y0+cy-S/2)
                ty0,ty1=max(sy,y0),min(sy+S,y1);tx0,tx1=max(sx,x0),min(sx+S,x1)
                if ty1>ty0 and tx1>tx0:
                    A[ty0-sy:ty1-sy,tx0-sx:tx1-sx,:3]=rgb[ty0:ty1,tx0:tx1].astype(np.uint8);A[ty0-sy:ty1-sy,tx0-sx:tx1-sx,3]=(al[ty0:ty1,tx0:tx1]*255).astype(np.uint8)
                strip.alpha_composite(Image.fromarray(A).resize((T,T),Image.LANCZOS),(i*T,0))
            strip.save(f'{out}/sk_{nm}_{kind}.webp',quality=90,method=6)
if __name__=='__main__':
    cut(sys.argv[1],sys.argv[2].split(','),sys.argv[3],'--white' in sys.argv)
