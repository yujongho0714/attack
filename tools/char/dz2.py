import numpy as np, json
from PIL import Image
from scipy import ndimage
def gkey(p):
    a=np.array(Image.open(p).convert('RGBA')).astype(int)
    d=np.sqrt((a[...,0]-255)**2+(a[...,1]-0)**2+(a[...,2]-255)**2)
    al=np.clip((d-60)*255/80,0,255)
    a[...,3]=al;return a.astype(np.uint8)
B=np.array(Image.open('/tmp/dz/fbase_clean.png'));C=gkey('/mnt/user-data/uploads/1f0d314b-image.png')
E=gkey('/mnt/user-data/uploads/27ea9373-image.png');R=json.load(open('/tmp/dz/eyes2.json'))
H=2048//3
def cell(A,r,c):return A[r*H:(r+1)*H,c*H:(c+1)*H]
def head(cl):
    a=cl[...,3]>128;ys,xs=np.where(a);top=ys.min();y=top+110;x=np.where(a[y])[0];return top,x.min(),x.max()
def despill(c):
    c=c.copy().astype(int);r,g,b=c[...,0],c[...,1],c[...,2]
    m=(r>150)&(b>120)&(g<130)&(np.abs(r-b)<80)&(c[...,3]>0)
    m[int(c.shape[0]*0.35):]=False
    c[m,3]=0
    a=c[...,3]>60;lab,n=ndimage.label(ndimage.binary_dilation(a,iterations=1))
    if n>1:
        sz=ndimage.sum(a,lab,range(1,n+1));keep=np.isin(lab,[i+1 for i in range(n) if sz[i]>=0.15*sz.max()]);c[~keep,3]=0
    return c.astype(np.uint8)
def crop(b):
    c=despill(E[b[1]:b[3],b[0]:b[2]]);ys,xs=np.where(c[...,3]>60);return Image.fromarray(c[ys.min():ys.max()+1,xs.min():xs.max()+1])
def put(im,e,cx,bot,w):
    h=int(e.height*w/e.width);e=e.resize((w,h),Image.NEAREST);im.alpha_composite(e,(int(cx-w/2),int(bot-h)))
def eyes(cl,r,style,frame=1,W=50,SW=47):
    im=Image.fromarray(cl.copy());top,l,rr=head(cl);cx=(l+rr)/2
    if r==0:
        a,b=R[style*2][frame*2],R[style*2][frame*2+1]
        put(im,crop(a),cx-48,top+172,W);put(im,crop(b),cx+47,top+172,W)
    elif r==1:
        put(im,crop(R[style*2+1][frame]),l+55,top+166,SW)
    return im
def hair_layer(r,c):
    cb=cell(B,r,c).astype(int);cc=cell(C,r,c).astype(int)
    ab=cb[...,3]>128;ac=cc[...,3]>128
    R_,G_,B_=cc[...,0],cc[...,1],cc[...,2];lum=(R_+G_+B_)/3
    ys,xs=np.where(ab);top=ys.min()
    neck=top+200 if r!=1 else top+195
    diff=np.abs(cc[...,:3]-cb[...,:3]).sum(2)>60
    lav=(B_>G_+12)&(R_>G_)          # lavender / purple
    dark=(lum<90)
    yy=np.arange(H)[:,None]+np.zeros((1,H),int);xs_=np.arange(H)
    if r==2:
        m=ac&(yy<neck)&(lav|dark|diff)
        m|=ac&~ab&lav
    else:
        inside=ab&(yy<neck)
        face_ok=(yy<top+(125 if r==0 else 118))
        m=ac&~ab&(yy<neck)&(lav|dark)
        m|=inside&diff&face_ok
        if r==1:
            hx=np.where(ab[top+110])[0];m|=inside&diff&lav&(xs_[None,:]>hx.min()+0.5*(hx.max()-hx.min()))
        m|=ac&~ab&lav                         # tails beside body
    m=ndimage.binary_opening(m,iterations=1)|(m&ndimage.binary_dilation(m,iterations=1))
    out=cc.copy();out[...,3]=np.where(m,cc[...,3],0);return Image.fromarray(out.astype(np.uint8))
def gkey_any(p,bg):
    a=np.array(Image.open(p).convert('RGBA')).astype(int)
    d=np.sqrt(((a[...,:3]-np.array(bg))**2).sum(2));a[...,3]=np.clip((d-60)*255/80,0,255)
    # green spill
    if bg==(0,255,0):
        g=a[...,1];m=g>np.maximum(a[...,0],a[...,2])+20;a[m,1]=np.maximum(a[m,0],a[m,2])
    return a.astype(np.uint8)
def hair_from(S):
    """S: keyed full sheet. returns list[r][c] hair layers"""
    # palette from top of head, front middle cell
    out=[]
    cs=cell(S,0,1).astype(int);cb=cell(B,0,1);ys,xs=np.where(cb[...,3]>128);top=ys.min()
    samp=cs[max(0,top-10):top+50,:,:][cs[max(0,top-10):top+50,:,3]>200][:,:3]
    q=np.unique((samp//12)*12,axis=0)
    # clothes palette from reference girl below neck (inside body)
    cl=[]
    for rr_ in range(3):
        cc0=cell(C,rr_,1).astype(int);cb0=cell(B,rr_,1);yy0,_=np.where(cb0[...,3]>128);t0=yy0.min()
        reg=cc0[t0+215:][cc0[t0+215:,:,3]>200][:,:3];cl.append(np.unique((reg//12)*12,axis=0))
    cl=np.unique(np.concatenate(cl),axis=0);ck=cl[:,0]*1000000+cl[:,1]*1000+cl[:,2]
    qk=q[:,0]*1000000+q[:,1]*1000+q[:,2]
    pal=q[~np.isin(qk,ck)]
    for r in range(3):
        row=[]
        for c in range(3):
            cc=cell(S,r,c).astype(int);cbb=cell(B,r,c);ab=cbb[...,3]>128
            yy,xx=np.where(ab);t=yy.min()
            px=(cc[...,:3]//12)*12
            # membership in palette
            key=px[...,0]*1000000+px[...,1]*1000+px[...,2];pk=pal[:,0]*1000000+pal[:,1]*1000+pal[:,2]
            m=np.isin(key,pk)&(cc[...,3]>128)
            # grow into neighbor-palette colors (outline/near shades)
            m=ndimage.binary_closing(m,iterations=2)&(cc[...,3]>128)
            if r<2:
                # protect face: within base skin, below bangs line, keep only where colour differs strongly from base
                diff=np.abs(cc[...,:3]-cbb[...,:3].astype(int)).sum(2)>70
                face=ab&(np.arange(H)[:,None]>t+(118 if r==0 else 112))&(np.arange(H)[:,None]<t+215)
                m&=~face|diff
                # remove eyes area (front: central strip)
                hx=np.where(ab[t+110])[0];l,rr=hx.min(),hx.max()
                if r==0:
                    eyes=(np.arange(H)[:,None]>t+115)&(np.arange(H)[:,None]<t+200)&(np.arange(H)[None,:]>l+18)&(np.arange(H)[None,:]<rr-18)
                else:
                    eyes=(np.arange(H)[:,None]>t+125)&(np.arange(H)[:,None]<t+195)&(np.arange(H)[None,:]<l+0.42*(rr-l))&ab
                m&=~eyes
            Y=np.arange(H)[:,None]
            if r<2: m&=(Y<t+212)|~ab
            m&=(Y<t+430)
            lab,n=ndimage.label(m)
            if n:
                sz=ndimage.sum(m,lab,range(1,n+1));m=np.isin(lab,[i+1 for i in range(n) if sz[i]>150])
            # ribbons/accessories enclosed by hair (not on body)
            hole=ndimage.binary_fill_holes(ndimage.binary_closing(m,iterations=6))&~m&(cc[...,3]>128)&(~ab if r<2 else np.ones_like(ab))
            m|=hole
            o=cc.copy();o[...,3]=np.where(m,cc[...,3],0);row.append(Image.fromarray(o.astype(np.uint8)))
        out.append(row)
    return out
def eyes_from(S,HL):
    out=[]
    for r in range(2):
        row=[]
        for c in range(3):
            cc=cell(S,r,c).astype(int);cbb=cell(B,r,c).astype(int);ab=cbb[...,3]>128
            yy,xx=np.where(ab);t=yy.min();hx=np.where(ab[t+110])[0];l,rr=hx.min(),hx.max()
            Y=np.arange(H)[:,None];X=np.arange(H)[None,:]
            box=(Y>t+105)&(Y<t+205)&ab
            box&=(X>l+10)&(X<rr-10) if r==0 else (X<l+0.55*(rr-l))
            diff=np.abs(cc[...,:3]-cbb[...,:3]).sum(2)>70
            hm=np.array(HL[r][c])[...,3]>0
            m=box&diff&~hm&(cc[...,3]>128)
            # drop blush-like pink
            R_,G_,B_=cc[...,0],cc[...,1],cc[...,2];m&=~((R_>200)&(G_>140)&(B_>130))
            lab,n=ndimage.label(ndimage.binary_dilation(m,iterations=2))
            if n:
                sz=ndimage.sum(m,lab,range(1,n+1));keep=[i+1 for i in range(n) if sz[i]>60];m&=np.isin(lab,keep)
            o=cc.copy();o[...,3]=np.where(m,255,0);row.append(Image.fromarray(o.astype(np.uint8)))
        out.append(row)
    return out
LHC=None
def hair_from2(S):
    global LHC
    if LHC is None: LHC=[[np.array(hair_layer(r,c))[...,3]>0 for c in range(3)] for r in range(3)]
    cs=cell(S,0,1).astype(int);cb=cell(B,0,1);ys,xs=np.where(cb[...,3]>128);top=ys.min()
    samp=cs[max(0,top-30):top+50][cs[max(0,top-30):top+50,:,3]>200][:,:3]
    pal=np.unique((samp//12)*12,axis=0);pk=pal[:,0]*1000000+pal[:,1]*1000+pal[:,2]
    out=[]
    for r in range(3):
        row=[]
        for c in range(3):
            ss=cell(S,r,c).astype(int);cc=cell(C,r,c).astype(int);cbb=cell(B,r,c);ab=cbb[...,3]>128
            yy,xx=np.where(ab);t=yy.min();hx=np.where(ab[t+110])[0];l,rr=hx.min(),hx.max()
            Y=np.arange(H)[:,None];X=np.arange(H)[None,:]
            sa=ss[...,3]>128;ca=cc[...,3]>128
            diff=(np.abs(ss[...,:3]-cc[...,:3]).sum(2)>60)|(sa&~ca)
            m=sa&diff
            px=(ss[...,:3]//12)*12;key=px[...,0]*1000000+px[...,1]*1000+px[...,2];inpal=np.isin(key,pk)
            m&=~LHC[r][c]|inpal
            m|=LHC[r][c]&sa&inpal
            if r==0: m&=~((Y>t+115)&(Y<t+200)&(X>l+18)&(X<rr-18))
            if r==1: m&=~((Y>t+125)&(Y<t+195)&(X<l+0.42*(rr-l))&ab)
            m=ndimage.binary_opening(m,iterations=1)|(m&ndimage.binary_dilation(ndimage.binary_opening(m,iterations=1),iterations=2))
            lab,n=ndimage.label(m)
            if n:
                up=set(np.unique(lab[:t+212]))-{0}
                sz=ndimage.sum(m,lab,range(1,n+1));m=np.isin(lab,[i+1 for i in range(n) if sz[i]>120 and ((i+1) in up or sz[i]>3000)])
            fill=ndimage.binary_fill_holes(ndimage.binary_closing(m,iterations=4))&sa&(Y<t+212)
            if r==0: fill&=~((Y>t+115)&(Y<t+200)&(X>l+18)&(X<rr-18))
            if r==1: fill&=~((Y>t+125)&(Y<t+195)&(X<l+0.42*(rr-l))&ab)
            m|=fill
            o=ss.copy();o[...,3]=np.where(m,ss[...,3],0);row.append(Image.fromarray(o.astype(np.uint8)))
        out.append(row)
    return out
