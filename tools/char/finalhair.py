import sys;sys.path.insert(0,'/tmp/dz')
from clean3 import *
def fill_holes(hl,src):
    h=np.array(hl).copy();s=src.astype(int);m=h[...,3]>0;sa=s[...,3]>128
    hole=ndimage.binary_fill_holes(ndimage.binary_closing(m,iterations=3))&~m&sa
    h[hole]=s[hole].astype(np.uint8)
    # green spill check -> neutralize
    g=h[...,1].astype(int);r=h[...,0].astype(int);b=h[...,2].astype(int)
    sp=(h[...,3]>0)&(g>r+25)&(g>b+25)
    h[sp,1]=np.maximum(r[sp],b[sp]).astype(np.uint8)
    return Image.fromarray(h),int(hole.sum()),int(sp.sum())
def hair_layers(f):
    S=F.gkey_any(f'/mnt/user-data/uploads/{f}-image.png',(0,255,0));HL=F.hair_from2(S);out=[];stats=[]
    for r in range(3):
        row=[]
        for c in range(3):
            h,nh,ns=fill_holes(HL[r][c],F.cell(S,r,c));h=clean3(h,F.cell(F.B,r,c),r);row.append(h);stats.append((r,c,nh,ns))
        out.append(row)
    return out,stats
