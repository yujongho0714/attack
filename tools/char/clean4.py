import sys;sys.path.insert(0,'/tmp/dz')
import dz2 as F
from PIL import Image
import numpy as np
from scipy import ndimage
H=F.H
def clean4(hl,base,eye,r):
    """remove hair only where the chosen eyes sit (+margin), plus skin bits"""
    h=np.array(hl).copy();ba=base[...,3]>128;ys,xs=np.where(ba);t=ys.min();Y=np.arange(H)[:,None]
    if r<2 and eye is not None:
        em=np.array(eye)[...,3]>0
        em=ndimage.binary_dilation(em,iterations=6)
        h[em,3]=0
    R,G,B=h[...,0].astype(int),h[...,1].astype(int),h[...,2].astype(int)
    skin=(R>225)&(G>175)&(B>150)&(R-B>25)&ba&(Y>t+100)&(Y<t+230)&~((R>235)&(G<200)&(B>180))
    h[skin,3]=0
    return Image.fromarray(h)
