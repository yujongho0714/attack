import sys,glob,os,numpy as np
from PIL import Image
src,dst,F=sys.argv[1],sys.argv[2],int(sys.argv[3]);os.makedirs(dst,exist_ok=True)
fs=sorted(glob.glob(src+'/d*_f*.png'));out={}
for f in fs:
  a=np.asarray(Image.open(f).convert('RGBA')).astype(np.float32);H,W=a.shape[:2];h,w=H//F,W//F
  b=a[:h*F,:w*F].reshape(h,F,w,F,4).transpose(0,2,1,3,4).reshape(h,w,F*F,4)
  op=b[...,3]>128;cnt=op.sum(-1);res=np.zeros((h,w,4),np.float32)
  for y in range(h):
    for x in range(w):
      if cnt[y,x]>=F*F*0.4:
        px=b[y,x][op[y,x]][:,:3];res[y,x,:3]=np.median(px,0);res[y,x,3]=255
  out[f]=res
# shared palette across all frames
allp=np.concatenate([r[r[...,3]>0][:,:3] for r in out.values()]).astype(np.uint8)
pal=Image.fromarray(allp.reshape(1,-1,3)).quantize(colors=int(sys.argv[4]) if len(sys.argv)>4 else 20,method=Image.Quantize.MEDIANCUT)
for f,r in out.items():
  rgb=Image.fromarray(r[...,:3].astype(np.uint8)).quantize(palette=pal,dither=Image.Dither.NONE).convert('RGB')
  q=np.asarray(rgb).astype(np.float32);al=r[...,3]>0;o=np.zeros((*al.shape,4),np.uint8);o[al,:3]=q[al];o[al,3]=255
  # outline: transparent px next to opaque -> dark tinted from neighbor
  pad=np.pad(al,1);qq=np.pad(q,((1,1),(1,1),(0,0)))
  for dy,dx in [(-1,0),(1,0),(0,-1),(0,1)]:
    nb=pad[1+dy:1+dy+al.shape[0],1+dx:1+dx+al.shape[1]]
    m=(~al)&nb&(o[...,3]==0)
    c=qq[1+dy:1+dy+al.shape[0],1+dx:1+dx+al.shape[1]]
    o[m,:3]=(c[m]*0.28+np.array([18,10,22])).clip(0,255).astype(np.uint8);o[m,3]=255
  Image.fromarray(o).save(os.path.join(dst,os.path.basename(f)))
