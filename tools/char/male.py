import sys;sys.path.insert(0,'/tmp/dz')
from dz2 import gkey_any,ndimage,np,Image
H=2048//3
MB=gkey_any('/mnt/user-data/uploads/88e53cf0-image.png',(0,255,0))
def cell(A,r,c):return A[r*H:(r+1)*H,c*H:(c+1)*H]
def layers(S):
    """split S into hair, eyes, clothes layers per cell by diff with male base"""
    out={'hair':[], 'eyes':[], 'cloth':[]}
    for r in range(3):
        rows={k:[] for k in out}
        for c in range(3):
            ss=cell(S,r,c).astype(int);bb=cell(MB,r,c).astype(int)
            sa=ss[...,3]>128;ba=bb[...,3]>128
            ys,xs=np.where(ba);t=ys.min();hx=np.where(ba[t+100])[0];l,rr=hx.min(),hx.max()
            Y=np.arange(H)[:,None];X=np.arange(H)[None,:]
            diff=sa&((np.abs(ss[...,:3]-bb[...,:3]).sum(2)>55)|~ba)
            diff=ndimage.binary_opening(diff,iterations=1)|(diff&ndimage.binary_dilation(ndimage.binary_opening(diff,iterations=1),iterations=2))
            neck=t+205
            if r==0: eb=(Y>t+105)&(Y<t+185)&(X>l+15)&(X<rr-15)&ba
            elif r==1: eb=(Y>t+105)&(Y<t+185)&(X<l+0.45*(rr-l))&ba
            else: eb=np.zeros_like(ba)
            # eyes: dark/colored pixels inside eye box not hair-colored -> take diff inside eb but below bangs: use row where diff fraction small
            head=diff&(Y<neck)
            eyes=np.zeros_like(ba)
            if r<2:
                samp=ss[t-30:t+50][sa[t-30:t+50]][:,:3];pal=np.unique((samp//16)*16,axis=0);pk=pal[:,0]*1000000+pal[:,1]*1000+pal[:,2]
                px=(ss[...,:3]//16)*16;inpal=np.isin(px[...,0]*1000000+px[...,1]*1000+px[...,2],pk)
                e2=head&eb&~inpal
                e2=ndimage.binary_closing(e2,iterations=2)&head&eb
                lab2,n2=ndimage.label(e2);sz=ndimage.sum(e2,lab2,range(1,n2+1));eyes|=np.isin(lab2,[i+1 for i in range(n2) if sz[i]>40])
                # bangs = head diff connected to top region; eyes = components in eb not touching top
                lab,n=ndimage.label(head)
                topl=set(np.unique(lab[:t+60]))-{0}
                for i in range(1,n+1):
                    comp=lab==i
                    if i not in topl and (comp&eb).sum()>0.6*comp.sum(): eyes|=comp
            eyes&=(Y>t+(122 if r==0 else 116))
            hair=head&~eyes
            cloth=diff&(Y>=neck-10)&~hair
            # hair below neck outside body (long hair)  - keep with hair if connected
            for k,m in (('hair',hair),('eyes',eyes),('cloth',cloth)):
                o=ss.copy();o[...,3]=np.where(m,ss[...,3],0);rows[k].append(Image.fromarray(o.astype(np.uint8)))
        for k in out: out[k].append(rows[k])
    return out
def compose(parts,r,c):
    im=Image.fromarray(cell(MB,r,c).copy())
    for p in parts: im.alpha_composite(p[r][c])
    return im
