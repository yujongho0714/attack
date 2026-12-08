# 한 장에 여러 UI 조각이 그려진 그림을 배경 빼고 조각별 투명 webp 로 나눠요
# 사용: python3 ui_split.py 입력.png 출력폴더 이름 [--hole]
import sys,os,numpy as np
from PIL import Image
from scipy import ndimage as nd
src,out,name=sys.argv[1:4];hole='--hole' in sys.argv
im=np.array(Image.open(src).convert('RGB')).astype(int);H,W,_=im.shape
corner=np.median(np.concatenate([im[:8,:8].reshape(-1,3),im[:8,-8:].reshape(-1,3),im[-8:,:8].reshape(-1,3),im[-8:,-8:].reshape(-1,3)]),0)
d=np.abs(im-corner).sum(2);near=d<60
lab,n=nd.label(near);edge=set(np.unique(np.concatenate([lab[0],lab[-1],lab[:,0],lab[:,-1]])))-{0}
bg=np.isin(lab,list(edge))
fg=~bg
# 조각 나누기: 가까운 부분은 하나로
big=nd.binary_dilation(fg,iterations=(2 if hole else max(4,W//150)))
cl,cn=nd.label(big);os.makedirs(out,exist_ok=True);k=0
objs=nd.find_objects(cl)
objs=sorted([o for o in objs if o],key=lambda o:(o[0].start//(H//6),o[1].start))
for o in objs:
  h=o[0].stop-o[0].start;w=o[1].stop-o[1].start
  if h*w<(W*H)/400:continue
  a=(fg[o]&(cl[o]>0)).astype(np.uint8)*255
  rgb=im[o].copy()
  if hole:
    cy,cx=h//2,w//2;mx=rgb.max(2);sat=mx-rgb.min(2)
    cand=(mx<70)&(sat<16)
    l2,_=nd.label(cand)
    if l2[cy,cx]>0:
      m=l2==l2[cy,cx]
      if m.sum()<h*w*.6:a[m]=0
  # 테두리 부드럽게: 배경색에 가까운 가장자리는 반투명
  ys,xs=np.where(a>0)
  if len(ys)==0:continue
  y0,y1,x0,x1=ys.min(),ys.max()+1,xs.min(),xs.max()+1
  img=Image.fromarray(np.dstack([rgb,a]).astype(np.uint8)[y0:y1,x0:x1],'RGBA')
  k+=1;img.thumbnail((512,512),Image.LANCZOS);img.save(f'{out}/{name}_{k}.webp',lossless=False,quality=88)
print(name,k)
