import sys,glob
from PIL import Image
d=sys.argv[1];o=sys.argv[2];S=int(sys.argv[3]) if len(sys.argv)>3 else 4
fs=sorted(glob.glob(d+'/d*_f*.png'));rows=sorted(set(f.split('/')[-1][:2] for f in fs));cols=max(int(f[-6:-4]) for f in fs)+1
im0=Image.open(fs[0]);w,h=im0.size
out=Image.new('RGBA',(cols*w*S,len(rows)*h*S),(60,90,60,255))
for f in fs:
  r=rows.index(f.split('/')[-1][:2]);c=int(f[-6:-4]);im=Image.open(f).convert('RGBA').resize((w*S,h*S),Image.NEAREST);out.alpha_composite(im,(c*w*S,r*h*S))
out.save(o)
