// 9A 초월 등급 모습: 유일·불멸·태초·만제 — 몸 색 다시 칠하기 + 기운(오라) 불꽃
// 몸 색: 등급별로 스프라이트 시트를 한 번만 다시 칠해 둠(캐시) · 기운: 몸 뒤 불꽃 혀 + 바닥 충격파 + 앞쪽 상승 기류·번개
(function(){
const KC={flameHeight:1.3,flowSpeed:1.0,boltLevel:1,showGroundRing:1,lite:0};
class KiAura {
  constructor() {
    this.presets = {
      
      unique: {
        outerColor: "rgba(148, 163, 184, 0.25)",
        midColor: "rgba(226, 232, 240, 0.45)",
        coreColor: "#ffffff",
        boltColor: null,
        hasSecondLayer: false,
        particleColor: "#e2e8f0"
      },
      
      immortal: {
        outerColor: "rgba(245, 158, 11, 0.38)",
        midColor: "rgba(255, 215, 0, 0.72)",
        coreColor: "#fffbeb",
        boltColor: "#ffd700",
        hasSecondLayer: false,
        particleColor: "#ffd700"
      },
      
      primordial: {
        outerColor: "rgba(0, 102, 255, 0.48)",
        midColor: "rgba(0, 240, 255, 0.78)",
        coreColor: "#ffffff",
        boltColor: "#00f0ff",
        hasSecondLayer: true,
        secondColor: "rgba(56, 189, 248, 0.5)",
        particleColor: "#00f0ff"
      },
      
      emperor: {
        outerColor: "rgba(225, 29, 72, 0.58)",
        midColor: "rgba(255, 30, 66, 0.85)",
        coreColor: "#ffffff",
        boltColor: "#ff1744",
        hasSecondLayer: true,
        secondColor: "rgba(224, 242, 254, 0.65)", 
        particleColor: "#ff1e42"
      }
    };

    
    this.flameSeeds = Array.from({ length: 18 }, (_, i) => ({
      offsetX: ((i / 17) - 0.5) * 1.45,
      widthRatio: 0.16 + (i % 3) * 0.06,
      heightRatio: 0.85 + Math.sin(i * 1.7) * 0.35,
      freq: 2.2 + (i % 4) * 0.6,
      phase: i * 0.9
    }));

    
    this.motes = Array.from({ length: 28 }, (_, i) => ({
      rx: (Math.random() - 0.5) * 1.5,
      ry: Math.random() * 1.4 - 0.7,
      speed: 0.6 + Math.random() * 1.1,
      len: 8 + Math.random() * 18,
      isStreak: i % 2 === 0,
      phase: Math.random() * Math.PI * 2
    }));
  }

  
  drawBackKi(ctx, cx, cy, sw, sh, tier, time) {
    const p = this.presets[tier] || this.presets.unique;
    const t = time * 0.006 * KC.flowSpeed;
    const baseW = sw * 0.62;
    const baseH = sh * 0.72 * KC.flameHeight;
    const footY = cy + sh * 0.46;

    ctx.save();

    
    if (KC.showGroundRing && tier !== 'unique') {
      ctx.save();
      ctx.translate(cx, footY);
      ctx.scale(1, 0.32);

      
      for (let w = 0; w < 2; w++) {
        const waveP = ((t * 0.25 + w * 0.5) % 1);
        const r = baseW * (0.65 + waveP * 0.85);
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.strokeStyle = p.midColor;
        ctx.globalAlpha = (1 - waveP) * 0.75;
        ctx.lineWidth = 3 * (1 - waveP);
        ctx.stroke();
      }
      ctx.restore();
    }

    
    ctx.globalCompositeOperation = 'lighter';

    
    const auraGrad = ctx.createRadialGradient(cx, cy - baseH * 0.1, baseW * 0.1, cx, cy - baseH * 0.1, baseW * 1.45);
    auraGrad.addColorStop(0, p.midColor);
    auraGrad.addColorStop(0.55, p.outerColor);
    auraGrad.addColorStop(1, 'transparent');
    ctx.fillStyle = auraGrad;
    ctx.beginPath();
    ctx.ellipse(cx, cy - baseH * 0.12, baseW * 1.4, baseH * 1.25, 0, 0, Math.PI * 2);
    ctx.fill();

    
    this._renderFlameLayer(ctx, cx, footY, baseW * 1.12, baseH * 1.15, p.outerColor, t, 1.0);
    this._renderFlameLayer(ctx, cx, footY, baseW * 0.86, baseH * 0.92, p.midColor, t * 1.25, 0.85);

    
    if (p.hasSecondLayer) {
      this._renderFlameLayer(ctx, cx, footY, baseW * 0.72, baseH * 0.82, p.secondColor, t * 1.45, 0.7);
    }

    
    this._renderFlameLayer(ctx, cx, footY, baseW * 0.54, baseH * 0.65, p.coreColor, t * 1.6, 0.55);

    ctx.restore();
  }

  _renderFlameLayer(ctx, cx, footY, maxW, maxH, color, t, intensity) {
    ctx.save();
    ctx.fillStyle = color;
    const seeds = this.flameSeeds, N = seeds.length, paths = [];
    const glow = !KC.lite;   // 렉 줄이기: 번짐(shadowBlur)은 불꽃마다가 아니라 층마다 딱 한 번

    seeds.forEach(s => {
      const wave = Math.sin(t * s.freq + s.phase);
      const flutter = Math.cos(t * (s.freq * 1.3) + s.phase);

      const bx = cx + s.offsetX * maxW;
      const bw = maxW * s.widthRatio * (0.85 + wave * 0.18);
      const fh = maxH * s.heightRatio * (0.82 + flutter * 0.22);
      const tipX = bx + wave * (maxW * 0.22) - s.offsetX * (maxW * 0.15); 

      const p = new Path2D();
      p.moveTo(bx - bw, footY);
      p.bezierCurveTo(
        bx - bw * 1.15, footY - fh * 0.35,
        tipX - bw * 0.35, footY - fh * 0.75,
        tipX, footY - fh
      );
      p.bezierCurveTo(
        tipX + bw * 0.35, footY - fh * 0.75,
        bx + bw * 1.15, footY - fh * 0.35,
        bx + bw, footY
      );
      p.closePath();
      paths.push(p);
      ctx.fill(p);
    });

    if (glow) {
      // 번짐 한 번: 모양은 화면 밖으로 멀리 그리고 그림자만 제자리에 남김
      const OFF = 6000, k = (ctx.getTransform ? ctx.getTransform().a : 1) || 1;
      ctx.shadowColor = color;
      ctx.shadowBlur = 18 * intensity;
      ctx.shadowOffsetX = OFF;
      ctx.translate(-OFF / k, 0);
      const all = new Path2D();
      paths.forEach(p => all.addPath(p));
      ctx.fill(all);
    }

    ctx.restore();
  }

  
  drawFrontKi(ctx, cx, cy, sw, sh, tier, time) {
    const p = this.presets[tier] || this.presets.unique;
    const t = time * 0.006 * KC.flowSpeed;
    const baseW = sw * 0.65;
    const baseH = sh * 0.75 * KC.flameHeight;

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    
    this.motes.forEach((m, mi) => {
      m.ry -= 0.025 * m.speed * KC.flowSpeed;
      if (m.ry < -0.95) {
        m.ry = 0.65;
        m.rx = (Math.random() - 0.5) * 1.45;
      }

      const px = cx + m.rx * baseW;
      const py = cy + m.ry * baseH;
      const alpha = Math.sin(((0.65 - m.ry) / 1.6) * Math.PI) * 0.85;
      if (alpha <= 0.05) return;

      if (KC.lite && (mi & 1)) return;   // 느릴 땐 알갱이 절반만
      ctx.save();
      ctx.globalAlpha = alpha;
      if (m.isStreak) {
        
        const grad = ctx.createLinearGradient(px, py + m.len, px, py - m.len);
        grad.addColorStop(0, 'transparent');
        grad.addColorStop(0.5, p.particleColor);
        grad.addColorStop(1, '#ffffff');
        ctx.strokeStyle = grad;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(px, py + m.len);
        ctx.lineTo(px, py - m.len);
        ctx.stroke();
      } else {
        
        if (!KC.lite) {   // 번짐 대신 흐린 원 (훨씬 가벼워요)
          ctx.globalAlpha = alpha * 0.35;
          ctx.fillStyle = p.particleColor;
          ctx.beginPath();
          ctx.arc(px, py, 5.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = alpha;
        }
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(px, py, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    });

    
    if (p.boltColor && KC.boltLevel > 0) {
      const boltChance = KC.boltLevel === 2 ? 0.55 : 0.25;
      if (Math.random() < boltChance) {
        const boltCount = (tier === 'emperor' && KC.boltLevel === 2) ? 2 : 1;
        for (let b = 0; b < boltCount; b++) {
          const startAng = Math.random() * Math.PI * 2;
          const rStart = baseW * 0.45;
          let bx = cx + Math.cos(startAng) * rStart;
          let by = cy + Math.sin(startAng) * (baseH * 0.55);

          ctx.save();
          ctx.beginPath();
          ctx.moveTo(bx, by);
          const segs = 5;
          for (let s = 1; s <= segs; s++) {
            bx += (Math.random() - 0.5) * (baseW * 0.65);
            by += (Math.random() - 0.65) * (baseH * 0.45);
            ctx.lineTo(bx, by);
          }

          
          ctx.strokeStyle = p.boltColor;
          ctx.lineWidth = 3.5;
          ctx.shadowColor = p.boltColor;
          ctx.shadowBlur = KC.lite?0:16;
          ctx.stroke();

          
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 1.2;
          ctx.stroke();
          ctx.restore();
        }
      }
    }

    ctx.restore();
  }
}


const KEY={6:'unique',7:'immortal',8:'primordial',9:'emperor'};
const hx=h=>[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)];
const lerp=(a,b,f)=>[0,1,2].map(k=>Math.round(a[k]+(b[k]-a[k])*f));
const grad=(R,t)=>{t=Math.max(0,Math.min(1,t));const n=R.length-1,i=Math.min(n-1,Math.floor(t*n));return lerp(hx(R[i]),hx(R[i+1]),t*n-i)};
const hsv=(h,s,v)=>{h=((h%1)+1)%1;const i=Math.floor(h*6),f=h*6-i,p=v*(1-s),q=v*(1-f*s),u=v*(1-(1-f)*s);const m=[[v,u,p],[q,v,p],[p,v,u],[p,q,v],[u,p,v],[v,p,q]][i%6];return m.map(x=>Math.round(x*255))};
const EDGE={immortal:'#fff2a8',primordial:'#b8fbff',emperor:'#ffd0d6'},EDGE2={immortal:'#ffb400',primordial:'#00c8ff',emperor:'#ff1030'};   // 기운 색과 맞춤: 불멸 금 · 태초 하늘 · 만제 붉음
function recolor(src,tier){const w=src.naturalWidth||src.width,h=src.naturalHeight||src.height;const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');g.drawImage(src,0,0);
  if(tier==='unique')return c;
  // 12/6: 몸 색을 통째로 바꾸던 것을 없앴어요 (원래 그림체가 망가진다는 의견) → 원래 색 그대로 + 등급 색 테두리 두 겹(안쪽 밝게 · 바깥 은은하게)
  const d=g.getImageData(0,0,w,h),p=d.data,out=new Uint8ClampedArray(p);const A=(x,y)=>x>=0&&y>=0&&x<w&&y<h&&p[(y*w+x)*4+3]>10;const e=hx(EDGE[tier]),e2=hx(EDGE2[tier]);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const o=(y*w+x)*4;if(p[o+3]>=10)continue;
    if(A(x+1,y)||A(x-1,y)||A(x,y+1)||A(x,y-1)){out[o]=e[0];out[o+1]=e[1];out[o+2]=e[2];out[o+3]=255}
    else if(A(x+2,y)||A(x-2,y)||A(x,y+2)||A(x,y-2)||A(x+1,y+1)||A(x-1,y-1)||A(x+1,y-1)||A(x-1,y+1)){out[o]=e2[0];out[o+1]=e2[1];out[o+2]=e2[2];out[o+3]=150}}
  g.putImageData(new ImageData(out,w,h),0,0);return c}
// 등급 모습의 스프라이트(같은 meta · 다시 칠한 그림) — 그림이 아직 안 불러졌으면 원래 것
function spr(S,r){const k=KEY[r];if(!S||!k||k==='unique')return S;S._t=S._t||{};if(S._t[k])return S._t[k];
  try{const img={};for(const a in S.img){const im=S.img[a];if(!im||!(im.naturalWidth||im.width))return S;img[a]=recolor(im,k)}const T={meta:S.meta,img};S._t[k]=T;return T}catch(e){return S}}
function bbox(S){if(S._bb)return S._bb;const A=S.meta.anims.idle,im=S.img.idle;let bb={x:0,y:0,w:A.w,h:A.h};
  try{const c=document.createElement('canvas');c.width=A.w;c.height=A.h;const g=c.getContext('2d');g.drawImage(im,0,0,A.w,A.h,0,0,A.w,A.h);const d=g.getImageData(0,0,A.w,A.h).data;let x0=A.w,y0=A.h,x1=0,y1=0;for(let y=0;y<A.h;y++)for(let x=0;x<A.w;x++)if(d[(y*A.w+x)*4+3]>10){if(x<x0)x0=x;if(y<y0)y0=y;if(x>x1)x1=x;if(y>y1)y1=y}if(x1>=x0)bb={x:x0,y:y0,w:x1-x0+1,h:y1-y0+1}}catch(e){}
  return S._bb=bb}
// 그리기: 그림 중심 (x,y)·배율 sc 기준으로 몸 상자에 맞춰 기운을 둘러요
function box(S,x,y,sc){const A=S.meta.anims.idle,b=bbox(S);return[x+(b.x+b.w/2-A.w/2)*sc,y+(b.y+b.h/2-A.h/2)*sc,b.w*sc,b.h*sc]}
let _fb=-1,_fn=0;
function budget(ms){const b=Math.floor(ms/12);if(b!==_fb){_fb=b;_fn=0}_fn++;KC.lite=_fn>3?1:0;return _fn<=10}   // 한 프레임 안에서 4번째부터 번짐 끔 · 11번째부터 생략
function back(eng,c,S,x,y,sc,r,ms){const k=KEY[r];if(!k||!S||!S.meta)return;if(!budget(ms))return;const q=box(S,x,y,sc);if(k==='unique')eng.drawBackKi(c,q[0],q[1],q[2],q[3],k,ms);else{/* 12/6 등급 불꽃을 없앴어요 → 불꽃은 각성만 */const C=XC[k],fy=q[1]+q[3]*.46;c.save();c.globalCompositeOperation='lighter';const g=c.createRadialGradient(q[0],fy,2,q[0],fy,q[2]*.9);g.addColorStop(0,C[0]);g.addColorStop(1,'rgba(0,0,0,0)');c.globalAlpha=.45;c.fillStyle=g;c.beginPath();c.ellipse(q[0],fy,q[2]*.9,q[2]*.3,0,0,7);c.fill();c.restore()}try{ringBack(c,q[0],q[1],q[2],q[3],k,ms)}catch(e){}}
const XC={immortal:['#ffd700','#fff6c0'],primordial:['#00f0ff','#e8fdff'],emperor:['#ff1e42','#ffd0d8']};
function star(c,x,y,r){c.beginPath();c.moveTo(x,y-r);c.lineTo(x+r*.28,y-r*.28);c.lineTo(x+r,y);c.lineTo(x+r*.28,y+r*.28);c.lineTo(x,y+r);c.lineTo(x-r*.28,y+r*.28);c.lineTo(x-r,y);c.lineTo(x-r*.28,y-r*.28);c.closePath();c.fill()}
// 발밑 문양 고리 (몸 뒤): 불멸 1겹 · 태초 2겹 · 만제 2겹 + 룬 눈금
function ringBack(c,cx,cy,sw,sh,k,ms){const C=XC[k];if(!C)return;const t=ms/1000,fy=cy+sh*.46,R=sw*.62;c.save();c.globalCompositeOperation='lighter';c.translate(cx,fy);c.scale(1,.34);
  const n=k==='immortal'?1:2;for(let i=0;i<n;i++){const r=R*(1+i*.28),dir=i?-1:1;c.save();c.rotate(t*(.7+i*.3)*dir);c.strokeStyle=C[i?1:0];c.globalAlpha=.75-i*.25;c.lineWidth=Math.max(2,sw*.035);c.setLineDash([r*.5,r*.16]);c.beginPath();c.arc(0,0,r,0,6.283);c.stroke();c.setLineDash([]);
    if(k==='emperor'||i===0){const m=k==='emperor'?8:6;c.fillStyle=C[1];c.globalAlpha=.9;for(let j=0;j<m;j++){const a=j/m*6.283;c.save();c.translate(Math.cos(a)*r,Math.sin(a)*r);c.rotate(a);c.fillRect(-sw*.02,-sw*.06,sw*.04,sw*.12);c.restore()}}c.restore()}
  c.restore()}
// 몸 앞: 도는 별빛 + 머리 위 (태초 = 빛 고리 · 만제 = 왕관 불꽃)
function extraFront(c,cx,cy,sw,sh,k,ms){const C=XC[k];if(!C)return;const t=ms/1000,n=k==='immortal'?3:k==='primordial'?4:5;c.save();c.globalCompositeOperation='lighter';
  for(let i=0;i<n;i++){const a=t*1.6+i/n*6.283,s=Math.sin(a);if(s<-.15)continue;const x=cx+Math.cos(a)*sw*.62,y=cy+sh*.08+s*sh*.16+Math.sin(t*2+i)*sh*.05;c.globalAlpha=.55+.45*s;c.fillStyle=i%2?C[1]:C[0];star(c,x,y,Math.max(3,sw*.07)*(0.7+.3*Math.sin(t*5+i)))}
  const hy=cy-sh*.56;
  if(k==='primordial'){c.globalAlpha=.85;c.strokeStyle=C[1];c.lineWidth=Math.max(2,sw*.035);c.beginPath();c.ellipse(cx,hy+Math.sin(t*2)*2,sw*.26,sw*.075,0,0,6.283);c.stroke();c.globalAlpha=.4;c.strokeStyle=C[0];c.lineWidth=Math.max(4,sw*.08);c.stroke()}
  else if(k==='emperor'){const pu=.8+.2*Math.sin(t*4);for(let i=-2;i<=2;i++){const x=cx+i*sw*.11,hh=sw*(i===0?.3:Math.abs(i)===1?.22:.15)*pu;const g=c.createLinearGradient(0,hy,0,hy-hh);g.addColorStop(0,C[0]);g.addColorStop(1,'rgba(255,255,255,0)');c.globalAlpha=.9;c.fillStyle=g;c.beginPath();c.moveTo(x-sw*.05,hy);c.lineTo(x,hy-hh);c.lineTo(x+sw*.05,hy);c.closePath();c.fill()}c.globalAlpha=.9;c.fillStyle=C[1];c.fillRect(cx-sw*.27,hy-1,sw*.54,Math.max(2,sw*.03))}
  else{c.globalAlpha=.6+.3*Math.sin(t*3);c.fillStyle=C[1];star(c,cx,hy-sh*.02,Math.max(4,sw*.1))}
  c.restore()}
function front(eng,c,S,x,y,sc,r,ms){const k=KEY[r];if(!k||!S||!S.meta)return;if(_fn>10)return;const q=box(S,x,y,sc);eng.drawFrontKi(c,q[0],q[1],q[2],q[3],k,ms);if(!KC.lite)try{extraFront(c,q[0],q[1],q[2],q[3],k,ms)}catch(e){}}
// ===== 각성 픽셀 불꽃 (12/6): 뾰족한 불꽃 혀가 색 띠 3겹(짙은 테두리 · 본색 · 밝은 속)으로 타올라요 · 작게 그려서 크게 늘려 픽셀이 또렷해요 =====
const _pfC=document.createElement('canvas');_pfC.width=44;_pfC.height=56;const _pfG=_pfC.getContext('2d');
const _h=(a,b)=>{const x=Math.sin(a*127.1+b*311.7)*43758.5453;return x-Math.floor(x)};
const _rgb=c=>typeof c==='string'?hx(c):hsv(c,.85,1);const _mix=(a,b,f)=>[0,1,2].map(k=>Math.round(a[k]+(b[k]-a[k])*f));const _css=a=>'rgb('+a[0]+','+a[1]+','+a[2]+')';
// col: '#rrggbb' 또는 0~1 색상값(무지개용) · o.edge: 바깥 띠 색(등급 색) · o.k: 크기 배율
function pixFlameCode(c,cx,footY,bw,bh,col,t,o){o=o||{};const W=44,H=56,g=_pfG,st=Math.floor(t*11),base=_rgb(col);
  const L=[[o.edge?_rgb(o.edge):_mix(base,[0,0,20],.5),1],[base,.84],[_mix(base,[255,255,255],.45),.62],[_mix(base,[255,255,255],.85),.4]];
  g.clearRect(0,0,W,H);const N=7,hs=new Float32Array(W);
  for(let li=0;li<L.length;li++){const sc=L[li][1];hs.fill(0);
    for(let i=0;i<N;i++){const u=(i+.5)/N*2-1,env=Math.pow(Math.max(0,1-Math.pow(Math.abs(u),1.5)),.75),px=(u*.5+.5)*W+(_h(i,st)-.5)*3,ph=H*env*(.7+.3*_h(i+9,st+(i%3)))*(li?sc*(.9+.1*_h(i,li)):1),pw=W*(.13+.07*_h(i,7))*(.55+.45*sc);
      for(let x=Math.max(0,Math.floor(px-pw));x<Math.min(W,Math.ceil(px+pw));x++){const hh=ph*(1-Math.abs(x+.5-px)/pw);if(hh>hs[x])hs[x]=hh}}
    g.fillStyle=_css(L[li][0]);for(let x=0;x<W;x++){const u=Math.abs((x+.5)/W*2-1);const floor=H*.1*sc*Math.sqrt(Math.max(0,1-u*u/(sc*sc+.01)));const hh=Math.max(hs[x],u<sc?floor:0)|0;if(hh>0){const lift=Math.round((1-Math.sqrt(Math.max(0,1-u*u)))*H*.1);g.fillRect(x,H-hh-lift,1,hh)}}}
  const k=o.k||1,dw=Math.max(bw,bh*.7)*1.75*k,dh=Math.max(bh,bw*.8)*2.2*k;c.save();c.imageSmoothingEnabled=false;c.drawImage(_pfC,cx-dw/2,footY+dh*.06-dh,dw,dh);c.restore()}
// 12/6 그린 불꽃(제미나이 · fx/aw_flame.webp 7칸, 번개 있는 큰 불꽃 fx/aw_flame_x.webp 7칸)을 써요. 파란 원본의 색조만 각성 색으로 갈아 끼워요 (흰 번개는 그대로)
const FLM={n:{src:'fx/aw_flame.webp',w:55,h:84,f:7},x:{src:'fx/aw_flame_x.webp',w:51,h:84,f:7}};for(const k in FLM){const im=new Image();im.src=FLM[k].src;FLM[k].im=im;FLM[k].c={}}
function flmTint(F,hue,sat){const key=Math.round(hue*24)+'_'+(sat<.3?0:1);if(F.c[key])return F.c[key];const im=F.im;if(!im.complete||!im.naturalWidth)return null;try{const c=document.createElement('canvas');c.width=im.naturalWidth;c.height=im.naturalHeight;const g=c.getContext('2d');g.drawImage(im,0,0);const d=g.getImageData(0,0,c.width,c.height),p=d.data;
  for(let i=0;i<p.length;i+=4){if(!p[i+3])continue;const r=p[i]/255,gg=p[i+1]/255,b=p[i+2]/255,mx=Math.max(r,gg,b),mn=Math.min(r,gg,b);let S=mx?(mx-mn)/mx:0;if(S<.12)continue;if(sat<.3)S*=.25;const o=hsv(hue,Math.min(1,S),mx);p[i]=o[0];p[i+1]=o[1];p[i+2]=o[2]}
  g.putImageData(d,0,0);F.c[key]=c;return c}catch(e){return null}}
// col: '#rrggbb' 또는 0~1 색상값(무지개) · o.x: 번개 있는 큰 불꽃(등급 포켓몬) · o.k: 크기 배율
function pixFlame(c,cx,footY,bw,bh,col,t,o){o=o||{};const F=o.x?FLM.x:FLM.n;let hue,sat=1;if(typeof col==='string'){const q=hx(col),mx=Math.max(q[0],q[1],q[2]),mn=Math.min(q[0],q[1],q[2]),d=mx-mn;sat=mx?d/mx:0;hue=!d?0:mx===q[0]?((q[1]-q[2])/d+6)%6/6:mx===q[1]?((q[2]-q[0])/d+2)/6:((q[0]-q[1])/d+4)/6}else hue=col;
  const im=flmTint(F,hue,sat);if(!im)return pixFlameCode(c,cx,footY,bw,bh,col,t,o);const k=o.k||1,dw=Math.max(bw,bh*.7)*1.5*k,dh=dw*F.h/F.w,fr=Math.floor(t*10)%F.f;c.save();c.imageSmoothingEnabled=false;c.drawImage(im,fr*F.w,0,F.w,F.h,cx-dw/2,footY+dh*.05-dh,dw,dh);c.restore()}
window.TFX={pixFlame,KC,KEY,KiAura,spr,back,front,recolor,box,eng:()=>new KiAura()};
})();
