# big cut-in art on black -> transparent webp (keeps dark parts of objects)
import numpy as np,sys
from PIL import Image
src,out=sys.argv[1],sys.argv[2]
a=np.array(Image.open(src).convert('RGB')).astype(float)
mx=a.max(2);al=np.clip((mx-8)/55,0,1)
rgb=np.clip(a/np.maximum(al[...,None],0.25),0,255)
im=Image.fromarray(np.dstack([rgb,al*255]).astype(np.uint8))
im.thumbnail((900,900),Image.LANCZOS);im.save(out,quality=88,method=6)
