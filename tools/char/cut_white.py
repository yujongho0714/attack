# cut-in art on white -> transparent (flood from edges through near-white, soft edge)
import numpy as np,sys
from PIL import Image
from scipy import ndimage
src,out=sys.argv[1],sys.argv[2]
im=Image.open(src).convert('RGB');im.thumbnail((900,900),Image.LANCZOS);a=np.array(im).astype(float)
mn=a.min(2);mx=a.max(2);wh=(mn>228)&((mx-mn)<24)
lab,n=ndimage.label(wh);edge=set(np.unique(np.concatenate([lab[0],lab[-1],lab[:,0],lab[:,-1]])));edge.discard(0)
bg=np.isin(lab,list(edge))
d=ndimage.distance_transform_edt(~bg);al=np.clip(d/3,0,1)
Image.fromarray(np.dstack([a,al*255]).astype(np.uint8)).save(out,quality=88,method=6)
