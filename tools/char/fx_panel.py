# for sheets where each cell sits on a flat panel: remove the panel colour per cell
import numpy as np,sys
from PIL import Image
from scipy import ndimage
sys.path.insert(0,'/home/claude/attack/tools/char')
import fx_cut4
src,names,out=sys.argv[1],sys.argv[2].split(','),sys.argv[3]
a=np.array(Image.open(src).convert('RGB')).astype(int);H,W=a.shape[:2];R=len(names)*2
for r in range(R):
    for c in range(6):
        y0,y1,x0,x1=int(r*H/R),int((r+1)*H/R),int(c*W/6),int((c+1)*W/6);cell=a[y0:y1,x0:x1]
        h,w=cell.shape[:2];pts=[(int(h*.1),int(w*.1)),(int(h*.1),int(w*.9)),(int(h*.9),int(w*.1)),(int(h*.9),int(w*.9))]
        bgc=np.median(np.array([cell[y,x] for y,x in pts]),0)
        m=np.abs(cell-bgc).max(2)<30;lab,n=ndimage.label(m)
        keep=set(lab[y,x] for y,x in pts)|set(np.unique(np.concatenate([lab[0],lab[-1],lab[:,0],lab[:,-1]])));keep.discard(0)
        bg=np.isin(lab,list(keep));cell[bg]=255 if '--towhite' in sys.argv else 0
        # also drop thin bright panel borders
        e=np.abs(cell).max(2);
A=np.full((H,W),255,np.uint8)
for r in range(R):
    for c in range(6):
        y0,y1,x0,x1=int(r*H/R),int((r+1)*H/R),int(c*W/6),int((c+1)*W/6);cell=a[y0:y1,x0:x1]
        bgm=(cell==(255 if '--towhite' in sys.argv else 0)).all(2);h,w=bgm.shape;bd=max(3,int(min(h,w)*.04))
        bgm[:bd]=True;bgm[-bd:]=True;bgm[:,:bd]=True;bgm[:,-bd:]=True
        # thin panel border lines: low-saturation pixels touching the removed panel
        A[y0:y1,x0:x1][bgm]=0
a=np.clip(a,0,255).astype(np.uint8);tmp='/tmp/tg/_panel.png';Image.fromarray(np.dstack([a,A])).save(tmp)
fx_cut4.cut(tmp,names,out)
