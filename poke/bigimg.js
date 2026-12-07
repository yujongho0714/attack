/* 큰 그림 나눠 그리기: 가로나 세로가 4096px보다 긴 이펙트 그림은 성능이 낮은 폰의 그래픽 칩이 한 번에 못 그려서 안 보여요.
   처음 그릴 때 4096px 조각으로 잘라 두고, 그다음부터는 조각을 이어서 그려요. 작은 그림은 그대로예요. */
(function(){if(window.__bigImg)return;window.__bigImg=1;
const T=4096,M=new WeakMap(),P=CanvasRenderingContext2D.prototype,D=P.drawImage;
function prep(img){const W=img.naturalWidth,H=img.naturalHeight,ent={ready:0,tiles:[]};M.set(img,ent);if(typeof createImageBitmap!=='function'){ent.fail=1;return}
  const jobs=[];for(let y=0;y<H;y+=T)for(let x=0;x<W;x+=T){const w=Math.min(T,W-x),h=Math.min(T,H-y);jobs.push(createImageBitmap(img,x,y,w,h).then(b=>({x,y,w,h,b})))}
  Promise.all(jobs).then(t=>{ent.tiles=t;ent.ready=1}).catch(()=>{ent.fail=1})}
P.drawImage=function(img){try{if(img&&img instanceof HTMLImageElement&&img.complete&&(img.naturalWidth>T||img.naturalHeight>T)){let e=M.get(img);if(!e){prep(img);e=M.get(img)}
   if(e.ready){let sx,sy,sw,sh,dx,dy,dw,dh;const a=arguments;if(a.length>=9){[,sx,sy,sw,sh,dx,dy,dw,dh]=a}else{sx=0;sy=0;sw=img.naturalWidth;sh=img.naturalHeight;dx=a[1];dy=a[2];dw=a.length>=5?a[3]:sw;dh=a.length>=5?a[4]:sh}
    if(sw<=0||sh<=0)return;const kx=dw/sw,ky=dh/sh;
    for(const t of e.tiles){const x0=Math.max(sx,t.x),y0=Math.max(sy,t.y),x1=Math.min(sx+sw,t.x+t.w),y1=Math.min(sy+sh,t.y+t.h);if(x1<=x0||y1<=y0)continue;
     D.call(this,t.b,x0-t.x,y0-t.y,x1-x0,y1-y0,dx+(x0-sx)*kx,dy+(y0-sy)*ky,(x1-x0)*kx,(y1-y0)*ky)}return}}}catch(er){}
  return D.apply(this,arguments)};
})();
