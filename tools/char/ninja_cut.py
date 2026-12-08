import numpy as np, json
from PIL import Image
from scipy import ndimage
D='/mnt/user-data/uploads/Downloads/2d/'
OUT='/home/claude/attack/world/char/ninja/'
TH=92; CW,CH=150,130; FOOT=(75,118)
def key(p):
    a=np.array(Image.open(p).convert('RGBA')).astype(int)
    g=(a[...,1]>150)&(a[...,1]>a[...,0]+70)&(a[...,1]>a[...,2]+70)
    m=~g
    # despill
    sp=(a[...,1]>a[...,0]+20)&(a[...,1]>a[...,2]+20)&m; a[sp,1]=np.maximum(a[sp,0],a[sp,2])
    m=ndimage.binary_opening(m,iterations=1); a[...,3]=m*255
    return a
meta={}
for k,dname in [('s','r'),('f','f'),('b','b')]:
    a=key(D+'charpart_nj2_'+k+'.png'); m=a[...,3]>0
    lab,n=ndimage.label(ndimage.binary_dilation(m,iterations=6))
    objs=ndimage.find_objects(lab); sz=ndimage.sum(m,lab,range(1,n+1))
    boxes=[o for o,s in zip(objs,sz) if s>20000]; boxes.sort(key=lambda o:o[1].start)
    assert len(boxes)==6,(k,len(boxes))
    hs=[];frames=[]
    for o in boxes:
        sub=a[o].copy(); sm=sub[...,3]>0; ys,xs=np.where(sm)
        top=ys.min(); hx=xs[ys<top+(ys.max()-top)*0.15].mean(); frames.append((sub,hx,ys.max())); hs.append(ys.max()-top)
    s=TH/hs[0]
    sheet=Image.new('RGBA',(CW*6,CH))
    for i,(sub,hx,fb) in enumerate(frames):
        im=Image.fromarray(sub.astype(np.uint8)); nw,nh=round(im.width*s),round(im.height*s)
        al=np.array(im.split()[3].resize((nw,nh),Image.BOX))>128
        col=np.array(im.convert('RGB').resize((nw,nh),Image.BOX))
        r=np.dstack([col,al*255]).astype(np.uint8)
        cell=Image.new('RGBA',(CW,CH)); cell.alpha_composite(Image.fromarray(r),(round(FOOT[0]-hx*s),round(FOOT[1]-fb*s)))
        c=np.array(cell);m=c[...,3]>0;lab,n=ndimage.label(m)
        if n>1:
            sz=ndimage.sum(m,lab,range(1,n+1));big=lab==(np.argmax(sz)+1);near=ndimage.binary_dilation(big,iterations=2)
            keep=np.isin(lab,[j+1 for j in range(n) if (near&(lab==j+1)).any() and sz[j]>=6])|big;c[~keep,3]=0
        sheet.alpha_composite(Image.fromarray(c),(i*CW,0))
    sheet.save(OUT+'nj_'+dname+'.png'); meta[dname]=round(s,4)
# shuriken parts
a=key(D+'charpart_nj_shuriken.png'); m=a[...,3]>0
lab,n=ndimage.label(ndimage.binary_dilation(m,iterations=4)); objs=ndimage.find_objects(lab); sz=ndimage.sum(m,lab,range(1,n+1))
items=[o for o,s in zip(objs,sz) if s>1500]
items.sort(key=lambda o:((o[0].start+o[0].stop)//2//300,o[1].start))
rows={}
for o in items: rows.setdefault((o[0].start+o[0].stop)//2//300,[]).append(o)
print('rows',{r:len(v) for r,v in rows.items()})
parts=[]
for r in sorted(rows):
    for o in rows[r]:
        sub=Image.fromarray(a[o].astype(np.uint8)); parts.append(sub)
# scale shuriken art: icon ~ 28px
sc=None;out=[]
for i,p in enumerate(parts):
    if sc is None: sc=30/max(p.size)
    w,h=max(1,round(p.width*sc)),max(1,round(p.height*sc))
    al=np.array(p.split()[3].resize((w,h),Image.BOX))>110; col=np.array(p.convert('RGB').resize((w,h),Image.BOX))
    Image.fromarray(np.dstack([col,al*255]).astype(np.uint8)).save(OUT+f'sh_{i}.png'); out.append((w,h))
meta['shuriken']=out; json.dump(meta,open(OUT+'meta.json','w')); print(meta)
