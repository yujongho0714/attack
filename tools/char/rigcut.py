# cut a dressed 3x3 walk sheet (stand column) into rig parts
import numpy as np, json, sys
from PIL import Image
name=sys.argv[1]
S=np.array(Image.open(name+'.png'))
def cellA(r): return S[r*85:(r+1)*85,85:170].copy()
parts={};atlas=[]
from scipy import ndimage
def add(key,arr,mask,pivot):
    a=arr.copy();a[~mask,3]=0
    if 'arm' in key:  # dark outline so the sleeve reads on top of the jacket
        m=a[...,3]>0;d=ndimage.binary_dilation(m)&~m;top=np.where(m.any(1))[0].min()
        d[:top+3]=False;a[d]=(16,18,30,255)
    ys,xs=np.where(a[...,3]>0)
    if len(ys)==0: return
    y0,y1,x0,x1=ys.min(),ys.max()+1,xs.min(),xs.max()+1
    atlas.append((key,a[y0:y1,x0:x1]));parts[key]={'o':[int(x0),int(y0)],'p':pivot}
Y,X=np.mgrid[0:85,0:85]
def feet(a): return int(np.where(a[...,3]>0)[0].max())
# FRONT
a=cellA(0); op=a[...,3]>0
add('f_head',a,op&(Y<=41),[43,41])
add('f_torso',a,op&(Y>=42)&(Y<=64)&(X>=34)&(X<=51),[43,64])
add('f_armR',a,op&(Y>=42)&(Y<=67)&(X<=33),[31,45])   # viewer left
add('f_armL',a,op&(Y>=42)&(Y<=67)&(X>=52),[54,45])
add('f_legR',a,op&(Y>=65)&(X<=42),[39,65])
add('f_legL',a,op&(Y>=65)&(X>=43),[47,65])
parts['f_foot']=feet(a)
# SIDE (faces left)
a=cellA(1); op=a[...,3]>0
add('s_head',a,op&(Y<=39),[44,39])
armm=op&(Y>=42)&(Y<=61)&(X>=42)&(X<=51)
add('s_arm',a,armm,[46,43])
t=a.copy(); tm=op&(Y>=40)&(Y<=59)
# fill hole left by the arm with nearby torso colour, outline on the back edge
for y in range(40,60):
    row=np.where(tm[y])[0]
    if len(row)==0: continue
    xs=np.where(armm[y]&tm[y])[0]
    if len(xs)==0: continue
    src=t[y,max(row.min()+1,xs.min()-1)].copy()
    for x in xs: t[y,x]=src
    t[y,row.max()]=(20,24,40,255)
add('s_torso',t,tm,[44,59])
add('s_legF',a,op&(Y>=60)&(X<=41),[39,60])
add('s_legB',a,op&(Y>=60)&(X>=42),[44,60])
parts['s_foot']=feet(a)
# BACK
a=cellA(2); op=a[...,3]>0
add('b_head',a,op&(Y<=32),[43,32])
add('b_torso',a,op&(Y>=33)&(Y<=54)&(X>=34)&(X<=51),[43,54])
add('b_armL',a,op&(Y>=34)&(Y<=56)&(X<=33),[31,36])
add('b_armR',a,op&(Y>=34)&(Y<=56)&(X>=52),[54,36])
add('b_legL',a,op&(Y>=55)&(X<=42),[39,55])
add('b_legR',a,op&(Y>=55)&(X>=43),[47,55])
parts['b_foot']=feet(a)
# pack atlas
W=sum(p.shape[1]+1 for _,p in atlas);H=max(p.shape[0] for _,p in atlas)
A=np.zeros((H,W,4),np.uint8);x=0
for k,p in atlas:
    A[:p.shape[0],x:x+p.shape[1]]=p;parts[k]['r']=[x,0,int(p.shape[1]),int(p.shape[0])];x+=p.shape[1]+1
Image.fromarray(A).save('rig_'+name+'.png');json.dump(parts,open('rig_'+name+'.json','w'))
print(name,A.shape)
