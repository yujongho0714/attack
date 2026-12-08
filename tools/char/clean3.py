import sys;sys.path.insert(0,'/tmp/dz')
import dz2 as F
from PIL import Image
import numpy as np
from scipy import ndimage
H=F.H
def clean3(hl,base,r):
    h=np.array(hl).copy();ba=base[...,3]>128;ys,xs=np.where(ba);t=ys.min()
    Y=np.arange(H)[:,None];X=np.arange(H)[None,:];hx=np.where(ba[t+100])[0];l,rr=hx.min(),hx.max();w=rr-l
    inner=ndimage.binary_erosion(ba,iterations=2)
    if r==0:
        face=inner&(Y>t+118)&(Y<t+215);face|=face[:,::-1]&ba
    elif r==1:
        face=(Y>t+122)&(Y<t+190)&(X>l+0.02*w)&(X<l+0.40*w)&ba   # only where the eye sits
    else: return hl
    h[face,3]=0
    R,G,B=h[...,0].astype(int),h[...,1].astype(int),h[...,2].astype(int)
    skin=(R>225)&(G>175)&(B>150)&(R-B>25)&ba&(Y>t+100)&(Y<t+230)&~((R>235)&(G<200)&(B>180))
    h[skin,3]=0
    return Image.fromarray(h)
