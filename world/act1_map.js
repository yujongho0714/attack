'use strict';
/* ===== 1장 오픈월드: 지도 ===== */
const C=32,MW=200,MH=140,WW=C*MW,WH=C*MH,SUB=4,SW=MW*SUB,SH=MH*SUB,SP=C/SUB; // 한 칸 32px, 땅 무늬는 8px 단위
const R0=(s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296})(20261208);
const rnd=(a,b)=>a+R0()*(b-a),pick=a=>a[(R0()*a.length)|0],cl=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t;
function hsh(x,y){let h=(x*374761393+y*668265263)^0x5bd1e995;h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296}
function vn(x,y){const xi=Math.floor(x),yi=Math.floor(y),xf=x-xi,yf=y-yi,u=xf*xf*(3-2*xf),v=yf*yf*(3-2*yf);
 return lerp(lerp(hsh(xi,yi),hsh(xi+1,yi),u),lerp(hsh(xi,yi+1),hsh(xi+1,yi+1),u),v)}
const nz=(x,y)=>vn(x*.13,y*.13)*.65+vn(x*.41+9,y*.41+3)*.35; // 0..1 (칸 단위 좌표)
function segD(px,py,ax,ay,bx,by){const dx=bx-ax,dy=by-ay,t=cl(((px-ax)*dx+(py-ay)*dy)/(dx*dx+dy*dy||1),0,1);return Math.hypot(px-ax-dx*t,py-ay-dy*t)}
function lineD(px,py,P){let d=1e9;for(let i=0;i+1<P.length;i++)d=Math.min(d,segD(px,py,P[i][0],P[i][1],P[i+1][0],P[i+1][1]));return d}

/* --- 큰 그림 (칸 좌표) --- */
const GEO={
 fount:[36,107],lab:[36,96],center:[22,100],houseR:[51,100],houseB:[20,114],houseR2:[52,115],shop:[36,119],start:[36,111],
 lake:[98,36,22,14],island:[100,35,3.6],
 river:[[117,42],[123,52],[121,70],[126,88],[124,104],[127,122],[126,142]],
 bridge:[124.6,106],
 roads:[
  [[12,108],[60,108],[80,111],[104,106],[124,106],[134,106],[150,104],[164,92],[171,74],[172,60],[172,50]],
  [[36,108],[36,100]],
  [[27,104],[27,84],[31,64],[28,44],[34,32],[40,24]],
  [[78,110],[80,92],[88,66],[92,54]],
  [[150,104],[160,118],[172,124]]],
 clearing:[20,23,7],
 cave:[172,32,16,12],gate:[172,46],
 grass:[[64,94],[82,98],[75,123],[96,119],[104,90],[66,78]],
};
const T_GR=0,T_FO=1,T_DI=2,T_SA=3,T_SH=4,T_DE=5,T_CA=6;
function terr(x,y){ // x,y: 칸 단위(소수) → 땅 종류
 const n=nz(x,y),n2=vn(x*.7+40,y*.7+11);
 const L=GEO.lake,dl=Math.hypot((x-L[0])/L[2],(y-L[1])/L[3])-(n-.5)*.28;
 const I=GEO.island,di=Math.hypot(x-I[0],y-I[1])-(n2-.5)*1.4;
 const dr=lineD(x,y,GEO.river)-(n2-.5)*1.1;
 const sea=y-(125+(n-.5)*7)+(x<112?(112-x)*.9:0);
 if(di<I[2])return T_SA;
 if(dl<1||dr<2.5||(sea>3&&x>104))return T_DE;
 if(dl<1.16||dr<3.6||(sea>0&&x>104))return T_SH;
 if(sea>-6&&x>106)return T_SA;
 const K=GEO.cave;if(Math.hypot((x-K[0])/K[2],(y-K[1])/K[3])<1.02-(n-.5)*.08)return T_CA;
 for(const R of GEO.roads){if(lineD(x,y,R)<1.25+(n2-.5)*.9)return T_DI}
 if(Math.hypot(x-GEO.fount[0],y-GEO.fount[1]+1)<7.5+(n-.5)*2)return T_DI;
 const Cl=GEO.clearing;if(Math.hypot(x-Cl[0],y-Cl[1])<Cl[2]+.5)return T_FO;
 if(x<64+(n-.5)*12&&y<74+(n2-.5)*10)return T_FO;
 if(x>134&&n2>.72)return T_DI;
 return T_GR;
}
/* --- 땅 종류 표 (8px 단위) --- */
const TS=new Uint8Array(SW*SH);
function buildTerrain(){for(let j=0;j<SH;j++)for(let i=0;i<SW;i++)TS[j*SW+i]=terr((i+.5)/SUB,(j+.5)/SUB)}
const tAt=(wx,wy)=>{const i=cl((wx/SP)|0,0,SW-1),j=cl((wy/SP)|0,0,SH-1);return TS[j*SW+i]};

/* --- 칸 성질 --- */
const F_BLK=1,F_WAT=2,F_CLF=4,F_EDG=8,F_BRG=16,F_TG=32,F_DOOR=64,F_SHAL=128;
const FL=new Uint8Array(MW*MH);
const fAt=(wx,wy)=>{const i=(wx/C)|0,j=(wy/C)|0;if(i<0||j<0||i>=MW||j>=MH)return F_EDG;return FL[j*MW+i]};
function markRect(x0,y0,x1,y1,f,clr){for(let j=Math.max(0,Math.floor(y0/C));j<=Math.min(MH-1,Math.floor((y1-1)/C));j++)for(let i=Math.max(0,Math.floor(x0/C));i<=Math.min(MW-1,Math.floor((x1-1)/C));i++){if(clr)FL[j*MW+i]&=~f;else FL[j*MW+i]|=f}}
function buildFlags(){
 for(let j=0;j<MH;j++)for(let i=0;i<MW;i++){let deep=0,sh=0;for(let b=0;b<SUB;b++)for(let a=0;a<SUB;a++){const t=TS[(j*SUB+b)*SW+i*SUB+a];if(t===T_DE)deep++;else if(t===T_SH)sh++}
  let f=0;if(deep>=8)f|=F_WAT;else if(deep+sh>=8)f|=F_SHAL;if(i<2||j<2||i>=MW-2||j>=MH-2)f|=F_EDG;FL[j*MW+i]=f}
 const B=GEO.bridge;markRect((B[0]-4.6)*C,(B[1]-1.6)*C,(B[0]+4.6)*C,(B[1]+1.6)*C,F_BRG);
}

/* --- 물건 --- */
const OBJ=[];// {im, x,y(밑동 가운데, 월드px), s(크기), flat, fp:[w,h,f], alpha}
const SZ={};
function addO(im,cx,cy,o={}){const ob=Object.assign({im,x:cx,y:cy,s:1},o);OBJ.push(ob);
 if(ob.fp){const[w,h,f]=ob.fp;markRect(cx-w/2,cy-h,cx+w/2,cy,f)}return ob}
const free=(cx,cy,r)=>{for(let j=Math.floor((cy-r)/C);j<=Math.floor((cy+r)/C);j++)for(let i=Math.floor((cx-r)/C);i<=Math.floor((cx+r)/C);i++){if(i<0||j<0||i>=MW||j>=MH)return false;if(FL[j*MW+i]&(F_BLK|F_WAT|F_CLF|F_BRG|F_SHAL|F_DOOR))return false}return true};
const onT=(cx,cy,ts)=>{for(const[dx,dy]of[[0,0],[-12,0],[12,0],[0,-8]])if(!ts.includes(tAt(cx+dx,cy+dy)))return false;return true};
const nearRoad=(cx,cy,r)=>{for(const R of GEO.roads)if(lineD(cx/C,cy/C,R)<r)return true;return false};
const W=(x)=>x*C;
const TREE={tree_round:[40,22],tree_pine:[34,20],tree_oak:[64,26],tree_dark:[48,22]};
function tree(k,cx,cy,s=1){const fp=TREE[k];return addO(k,cx,cy,{s,fp:[fp[0]*s,fp[1]*s,F_BLK],tree:1})}
function hill(k,cx,cy,s=1){const[w,h]=SZ[k];return addO(k,cx,cy,{s,fp:[w*s*.86,h*s*.55,F_CLF],cliff:1})}
function ring(cx,cy,rx,ry,gapA,gapW,kinds,step){
 const per=2*Math.PI*Math.sqrt((rx*rx+ry*ry)/2);const n=Math.ceil(per/step);
 for(let i=0;i<n;i++){const a=i/n*Math.PI*2;let d=Math.abs(((a-gapA+Math.PI*3)%(Math.PI*2))-Math.PI);if(gapW&&d<gapW)continue;
  const x=cx+Math.cos(a)*rx,y=cy+Math.sin(a)*ry;hill(pick(kinds),x,y+SZ.cliff_hill[1]*.35)}}
function buildObjects(){
 const g=GEO;
 // 마을 건물 (밑동 = 그림 아래 가운데)
 const bld=(k,c,s)=>{const[w,h]=SZ[k];return addO(k,W(c[0]),W(c[1]),{s,fp:[w*s*.94,h*s*.5,F_BLK],bld:1})};
 bld('b_lab',g.lab,1);bld('b_center',g.center,1);bld('b_house_r',g.houseR,1);bld('b_house_b',g.houseB,1);bld('b_house_r',g.houseR2,1);bld('b_shop',g.shop,1);
 addO('b_fount',W(g.fount[0]),W(g.fount[1])+40,{fp:[170,90,F_BLK]});
 for(const[x,y]of[[30,103],[42,103],[30,112],[42,112],[16,106],[56,106]])addO('lamp',W(x),W(y),{fp:[14,10,F_BLK]});
 for(const[x,y]of[[33,113],[39,113]])addO('bench',W(x),W(y),{fp:[80,20,F_BLK]});
 addO('sign',W(44),W(108.5),{fp:[30,12,F_BLK],sign:'마을 → 초원 · 다리'});addO('sign',W(28.6),W(99),{fp:[30,12,F_BLK],sign:'↑ 숲'});addO('sign',W(80.5),W(104),{fp:[30,12,F_BLK],sign:'↑ 호수'});
 addO('mailbox',W(47),W(101),{fp:[24,12,F_BLK]});addO('mailbox',W(24),W(115),{fp:[24,12,F_BLK]});
 for(let x=12;x<=58;x+=2.7){if(Math.abs(x-36)<3)continue;addO('fence',W(x),W(124),{fp:[86,14,F_BLK]})}
 for(const[x,y]of[[45,118],[58,110],[14,118],[16,98]])addO('bush',W(x),W(y),{fp:[90,30,F_BLK]});
 for(const[x,y]of[[26,110],[46,111],[33,101],[40,101]])addO('flowers',W(x),W(y),{flat:1});
 // 다리
 const B=g.bridge;addO('bridge_h',W(B[0]),W(B[1])+96,{flat:1,s:1.32});
 // 숲속 빈터 (절벽에 둘러싸임)
 const Cl=g.clearing;ring(W(Cl[0]),W(Cl[1]),W(Cl[2])+30,W(Cl[2])-10,0,0,['cliff_hill'],150);
 // 동굴 언덕 (남쪽에 문)
 const K=g.cave;ring(W(K[0]),W(K[1]),W(K[2])+40,W(K[3])+30,Math.PI/2,.3,['cliff_hill','cliff_hill'],160);
 const gx=W(g.gate[0]),gy=W(g.gate[1])+70;
 addO('arch',gx,gy,{s:1.35,fp:[200,60,F_BLK]});markRect(gx-46,gy-120,gx+46,gy,F_BLK,1);markRect(gx-46,gy-130,gx+46,gy,F_DOOR);
 GATE.x=gx;GATE.y=gy;
 addO('arena',W(K[0]),W(K[1])+150,{flat:1,s:1.2});
 const al=addO('altar',W(K[0]),W(K[1]-7.2),{fp:[170,60,F_BLK]});ALTAR.x=al.x;ALTAR.y=al.y;
 addO('cave_in',W(K[0]),W(K[1]-9.6),{s:1.1,fp:[300,120,F_BLK]});
 for(const[dx,dy,k]of[[-9,-4,'crys_b'],[9,-5,'crys_p'],[-12,2,'crys_p'],[12,3,'crys_b'],[-5,-8,'crys_b'],[6,-8,'crys_p']])addO(k,W(K[0]+dx),W(K[1]+dy),{fp:[50,20,F_BLK],glow:k==='crys_b'?'#6cf':'#c8f'});
 for(const[dx,dy,k]of[[-7,5,'pillar'],[7,5,'pillar'],[-9,0,'pillar_b'],[9,0,'pillar']])addO(k,W(K[0]+dx),W(K[1]+dy),{fp:[46,22,F_BLK]});
 // 지도 가장자리 숲
 for(let x=1;x<MW;x+=2.6){for(const y of[1.6,MH-.6])if(onT(W(x),W(y)-10,[T_GR,T_FO,T_DI]))tree(pick(['tree_pine','tree_round','tree_dark']),W(x)+rnd(-12,12),W(y))}
 for(let y=2;y<MH;y+=2.2){for(const x of[1.2,MW-1.2])if(onT(W(x),W(y)-10,[T_GR,T_FO,T_DI,T_CA]))tree(pick(['tree_pine','tree_round']),W(x)+rnd(-10,10),W(y))}
 // 숲 (빽빽하게)
 for(let y=3;y<78;y+=2.4)for(let x=3;x<70;x+=2.5){const cx=W(x+rnd(-.8,.8)),cy=W(y+rnd(-.6,.6));
  if(!onT(cx,cy,[T_FO])||nearRoad(cx,cy,2.6)||Math.hypot(cx/C-Cl[0],cy/C-Cl[1])<Cl[2]+3.4||!free(cx,cy,30))continue;
  if(R0()<.12)continue;tree(pick(['tree_pine','tree_pine','tree_round','tree_dark','tree_oak']),cx,cy,rnd(.9,1.1))}
 // 수풀 (야생 포켓몬)
 for(const[gx2,gy2]of g.grass){for(let a=0;a<3;a++)for(let b=0;b<2;b++){const x=W(gx2)+(a-1)*150+rnd(-10,10),y=W(gy2)+(b-.5)*70+rnd(-6,6);addO('tallgrass',x,y+50,{tg:1,flat:1});markRect(x-80,y-20,x+80,y+48,F_TG)}}
 // 초원 · 동쪽 · 해변 흩뿌리기
 for(let y=4;y<MH-3;y+=3.2)for(let x=4;x<MW-3;x+=3.4){const cx=W(x+rnd(-1.2,1.2)),cy=W(y+rnd(-1,1)),t=tAt(cx,cy);
  if(cx<W(64)&&cy<W(76))continue;
  if(Math.hypot(cx/C-36,cy/C-108)<26&&cx<W(62))continue;
  if(nearRoad(cx,cy,2.2)||!free(cx,cy,34))continue;
  let near=false;for(const[gx2,gy2]of g.grass)if(Math.hypot(cx/C-gx2,cy/C-gy2)<7)near=true;if(near)continue;
  const r=R0();
  if(t===T_GR){if(x>134){if(r<.14)tree(pick(['tree_dark','tree_pine']),cx,cy);else if(r<.2)addO(pick(['rock_big','rock_pile']),cx,cy,{fp:[80,26,F_BLK]});else if(r<.24&&free(cx,cy,140))hill('cliff_hill',cx,cy)}
   else{if(r<.11)tree(pick(['tree_round','tree_round','tree_oak']),cx,cy);else if(r<.15)addO('bush',cx,cy,{fp:[90,30,F_BLK]});else if(r<.17)addO('berrybush',cx,cy,{fp:[90,30,F_BLK],berry:1,bt:0});else if(r<.2)addO('rock_big',cx,cy,{fp:[86,26,F_BLK]});else if(r<.3)addO('flowers',cx,cy,{flat:1});else if(r<.34)addO('rock_s',cx,cy,{fp:[36,12,F_BLK]})}}
  else if(t===T_SA){if(r<.08)addO('rock_pile',cx,cy,{fp:[80,24,F_BLK]});else if(r<.12)addO('rock_s',cx,cy,{fp:[36,12,F_BLK]})}
  else if(t===T_DI&&x>134){if(r<.12)addO('rock_pile',cx,cy,{fp:[80,24,F_BLK]})}
 }
 // 물가 장식
 for(let i=0;i<700;i++){const x=rnd(70,132),y=rnd(16,134),cx=W(x),cy=W(y),t=tAt(cx,cy);
  if(t===T_SH&&R0()<.18&&!(fAt(cx,cy)&F_BRG)&&!nearRoad(cx,cy,3))addO('reeds',cx,cy+30,{});
  else if(t===T_DE&&R0()<.025&&!(fAt(cx,cy)&F_BRG))addO('lily',cx,cy+20,{flat:1})}
}
const GATE={x:0,y:0,open:false},ALTAR={x:0,y:0};

/* --- 땅 그림 (512px 조각, 필요할 때 그림) --- */
const CH=512,CK={},TEX={};let PAT={};
const MASK={};
function buildMasks(){
 const groups={[T_FO]:[T_FO],[T_DI]:[T_DI],[T_SA]:[T_SA],[T_CA]:[T_CA],[T_SH]:[T_SH,T_DE],[T_DE]:[T_DE]};
 for(const t in groups){const g=groups[t],c=document.createElement('canvas');c.width=SW;c.height=SH;const x=c.getContext('2d'),d=x.createImageData(SW,SH);
  for(let i=0;i<SW*SH;i++)if(g.includes(TS[i])){d.data[i*4]=d.data[i*4+1]=d.data[i*4+2]=255;d.data[i*4+3]=255}
  x.putImageData(d,0,0);MASK[t]=c}
}
const tmp=document.createElement('canvas');tmp.width=tmp.height=CH;const tx=tmp.getContext('2d');
const TK={[T_FO]:'g_forest',[T_DI]:'g_dirt',[T_SA]:'g_sand',[T_CA]:'g_cave',[T_SH]:'g_shallow',[T_DE]:'g_deep'};
function chunk(ci,cj){const k=ci+','+cj;if(CK[k]){CK[k].t=performance.now();return CK[k].c}
 const c=document.createElement('canvas');c.width=c.height=CH;const x=c.getContext('2d'),ox=ci*CH,oy=cj*CH;
 x.save();x.translate(-ox,-oy);x.fillStyle=PAT.g_grass;x.fillRect(ox,oy,CH,CH);x.restore();
 const s0=ox/SP-1,t0=oy/SP-1,n=CH/SP+2;
 for(const t of[T_FO,T_DI,T_SA,T_CA,T_SH,T_DE]){
  let has=false;for(let j=Math.max(0,t0);j<Math.min(SH,t0+n)&&!has;j++)for(let i=Math.max(0,s0);i<Math.min(SW,s0+n);i++){const v=TS[j*SW+i];if(v===t||(t===T_SH&&v===T_DE)){has=true;break}}
  if(!has)continue;
  tx.globalCompositeOperation='source-over';tx.clearRect(0,0,CH,CH);tx.imageSmoothingEnabled=true;
  tx.drawImage(MASK[t],s0,t0,n,n,-SP,-SP,CH+SP*2,CH+SP*2);
  tx.globalCompositeOperation='source-in';tx.save();tx.translate(-ox,-oy);tx.fillStyle=PAT[TK[t]];tx.fillRect(ox,oy,CH,CH);tx.restore();
  x.drawImage(tmp,0,0);
 }
 tx.globalCompositeOperation='source-over';
 CK[k]={c,t:performance.now()};const ks=Object.keys(CK);if(ks.length>48){ks.sort((a,b)=>CK[a].t-CK[b].t);for(let i=0;i<8;i++)delete CK[ks[i]]}
 return c}
