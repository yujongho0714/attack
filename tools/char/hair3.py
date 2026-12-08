import sys;sys.path.insert(0,'/tmp/dz')
import dz2 as F
from PIL import Image
import numpy as np
from scipy import ndimage
H=F.H
def pal_of(S):
    cs=F.cell(S,0,1).astype(int);cb=F.cell(F.B,0,1);ys,_=np.where(cb[...,3]>128);t=ys.min()
    samp=cs[max(0,t-30):t+60][cs[max(0,t-30):t+60,:,3]>230][:,:3]
    return np.unique((samp//12)*12,axis=0)
def inpal(px,pal):
    q=(px[...,:3].astype(int)//12)*12;k=q[...,0]*1000000+q[...,1]*1000+q[...,2];pk=pal[:,0]*1000000+pal[:,1]*1000+pal[:,2]
    m=np.isin(k,pk)
    return ndimage.binary_closing(m,iterations=1)|m
def hair_v3(S):
    pal=pal_of(S);out=[]
    for r in range(3):
        row=[]
        for c in range(3):
            ss=F.cell(S,r,c).astype(int);cc=F.cell(F.C,r,c).astype(int);bb=F.cell(F.B,r,c)
            sa=ss[...,3]>40;ca=cc[...,3]>128;ab=bb[...,3]>128
            ys,_=np.where(ab);t=ys.min();Y=np.arange(H)[:,None];X=np.arange(H)[None,:]
            hx=np.where(ab[t+110])[0];l,rr=hx.min(),hx.max()
            ip=inpal(ss,pal)&sa
            diff=sa&((np.abs(ss[...,:3]-cc[...,:3]).sum(2)>60)|~ca)
            m=diff.copy()
            # face/eye zone: only hair-palette pixels
            if r<2:
                fz=ab&(Y>t+100)&(Y<t+215)
                m&=~fz|ip
            # below neck: only hair palette or enclosed accessories, never clothes
            neck=t+205
            cl=(Y>neck)&~ip
            m&=~cl
            # also keep all hair-palette pixels that were hair in the reference (where old hair was, new hair may match colour by chance)
            same=np.abs(ss[...,:3]-cc[...,:3]).sum(2)<=60
            m|=ip&sa&(Y<neck+260)&~((Y>neck)&same&ca)
            m&=~((Y>neck)&same&ca)
            m=ndimage.binary_opening(m,iterations=1)|(m&ip)
            lab,n=ndimage.label(m)
            if n:
                sz=ndimage.sum(m,lab,range(1,n+1));m=np.isin(lab,[i+1 for i in range(n) if sz[i]>80])
            thin=(Y>neck)&m&~ndimage.binary_opening(m,iterations=2)
            m&=~thin
            lab2,n2=ndimage.label(m)
            for i,sl in enumerate(ndimage.find_objects(lab2)):
                if sl[0].start>neck-10: m[lab2==i+1]=False
            # enclosed accessories (ribbons/clips) inside hair
            enc=ndimage.binary_fill_holes(ndimage.binary_closing(m,iterations=5))&sa&~m
            if r<2: enc&=~(ab&(Y>t+100)&(Y<t+215))
            enc&=~((Y>neck)&ab)
            m|=enc
            o=ss.copy()
            # solid alpha; recolour semi-transparent edge pixels from nearest solid hair pixel
            solid=m&(ss[...,3]>200)
            if solid.any():
                idx=ndimage.distance_transform_edt(~solid,return_distances=False,return_indices=True)
                edge=m&~solid
                o[edge,:3]=ss[idx[0][edge],idx[1][edge],:3]
            o[...,3]=np.where(m,255,0)
            row.append(Image.fromarray(o.astype(np.uint8)))
        out.append(row)
    return out
def put_eye_hole(h,eye,it=1):
    h=np.array(h).copy()
    if eye is not None:
        em=ndimage.binary_dilation(np.array(eye)[...,3]>0,iterations=it);h[em,3]=0
    return Image.fromarray(h)
