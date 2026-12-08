# find the weapon hand in each walk frame of a dressed sheet
import numpy as np,json,sys
from PIL import Image
n=sys.argv[1];S=np.array(Image.open(n+'.png')).astype(int);J=json.load(open('rig_'+n+'.json'))
def skin(c):return (c[...,3]>0)&(c[...,0]>200)&(c[...,1]>140)&(c[...,2]>110)&(c[...,0]-c[...,2]>25)
REG={'f':(18,42,48,72),'s':(34,54,48,66),'b':(44,68,40,62)}  # x0,x1,y0,y1 in cell
out={}
for r,d in enumerate('fsb'):
    out[d]=[]
    for c in range(3):
        cell=S[r*85:(r+1)*85,c*85:(c+1)*85];x0,x1,y0,y1=REG[d];m=skin(cell);m[:y0]=0;m[y1:]=0;m[:,:x0]=0;m[:,x1:]=0
        ys,xs=np.where(m)
        out[d].append([round(float(xs.mean()),1),round(float(ys.mean()),1)] if len(xs) else None)
J['hands']=out;json.dump(J,open('rig_'+n+'.json','w'));print(n,out)
# per-frame shift so every walk frame lines up with the stand frame (head centre x, feet y)
J=json.load(open('rig_'+n+'.json'));sh={}
for r,d in enumerate('fsb'):
    ref=None;sh[d]=[]
    for c in [1,0,2]:
        cell=S[r*85:(r+1)*85,c*85:(c+1)*85];op=cell[...,3]>0;ys,xs=np.where(op);top=ys.min()
        hx=xs[ys<top+12].mean();fb=ys.max()
        if ref is None: ref=(hx,fb)
        sh[d].append((c,[int(round(ref[0]-hx)),int(ref[1]-fb)]))
    sh[d]=[v for c,v in sorted(sh[d])]
J['shift']=sh;json.dump(J,open('rig_'+n+'.json','w'));print('shift',sh)
