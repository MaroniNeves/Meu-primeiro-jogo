/* Píer e escada do lago perto do castelo.
   Da água: uma plataforma de madeira (píer) avança pelo lago até a margem; dali começa uma escada de pedra
   que sobe o barranco até o patamar da cidade, de onde se segue para o castelo. Tem corrimão de pedra, lampiões,
   um pórtico no topo, um barquinho amarrado e o piso é "ponte" para o jogo (andar sobre a água sem nadar). */
(function(){
'use strict';
const T=window.THREE;
if(!T)return;
const PI=Math.PI,TAU=PI*2;
function install(){
 const api=window.arcanoWaterV1226,VM=window.__vm,O=window.arcanoObstacles,H=window.arcanoIslandHeight,I=window.arcanoIsland,AT=window.arcanoTex;
 if(!api||!api.scene||!H||!O||!I||!I.lake||!VM||!VM.makeMats||!AT||!window.arcanoObjetos||!window.arcanoObjetos.lanterna){setTimeout(install,500);return;}
 const scene=api.scene,L=I.lake,M=VM.makeMats(),{box,cyl,sph,rod,cone}=VM;
 /* lamparina de verdade: poste, braço de ferro com mão-francesa, corrente e lanterna sextavada pendurada
    (telhadinho, vidro que acende à noite, armação e base). (ax,az) = para onde o braço aponta. */
 const LAMPS=[],OX=window.arcanoObjetos,glassMat=OX.matLanterna();
 const LQ=[];function lantern(...a){LQ.push(a);}
 // Coloca as lamparinas depois que as passarelas existem: se o poste caiu em cima de um piso, empurra para fora (lado oposto ao braço).
 function flushLanterns(){const decks=window.arcanoExtraDecks||[],on=(x,z)=>{for(const d of decks){const y=d.surfaceAt(x,z);if(y!=null&&y>-50)return true;}return false;};
  for(const a of LQ){let [x,yb,z,ax,az,h,fy,pile]=a;const hadPile=pile!=null;let k=0;
   while(k<9&&(on(x,z)||on(x-ax*.18,z-az*.18)||on(x+az*.18,z-ax*.18)||on(x-az*.18,z+ax*.18))){x-=ax*.1;z-=az*.1;k++;}
   if(k>0&&hadPile)pile=Math.min(yb,H(x,z)-.3);lanternNow(x,yb,z,ax,az,h,fy,hadPile?pile:null);}}
 // site v109: poste torneado com anéis, braço de ferro em voluta, elos de corrente e a lanterna sextavada de feira-lanternas.js
 function lanternNow(x,yb,z,ax,az,h,fy,pile){h=h||2.3;const LL=.62,lk=(d,y)=>[x+ax*d,yb+h+y,z+az*d],m=(geo,mt)=>{const o=new T.Mesh(geo,mt);g.add(o);return o;},em=(geo,mt,y)=>m(geo,mt).position.set(x,y,z);
  if(pile!=null)cyl(g,.11,.13,yb-pile+.05,M.log,x,pile,z,8,1.4);
  em(OX.torno([[.15,0],[.16,.05],[.12,.1],[.105,.2],[.12,.24],[.12,.28],[.085,.33],[.075,h*.62],[.1,h*.62+.03],[.1,h*.62+.09],[.078,h*.62+.12],[.07,h-.12],[.095,h-.08],[.095,h-.03],[.06,h],[0,h]],10),M.woodDark,yb);
  for(const y of [.26,h*.62+.06])em(OX.torno([[.1,-.022],[.127,-.018],[.127,.018],[.1,.022]],10),M.iron,yb+y);
  em(OX.torno([[0,0],[.075,0],[.08,.03],[.035,.05],[.055,.1],[.03,.15],[0,.17]],10),M.gold||M.iron,yb+h);
  // braço, voluta por baixo e gancho
  m(OX.tubo([lk(.06,-.12),lk(.3,-.1),lk(LL-.06,-.1),lk(LL+.03,-.06),lk(LL+.05,-.0),lk(LL+.01,.04),lk(LL-.03,.01)],[.026,.024,.022,.02,.017,.014,.01],6),M.iron);
  {const p=[lk(.07,-.62),lk(.13,-.42),lk(.26,-.25)];for(let i=0;i<=9;i++){const a=-.2+i*.55,q=.1*(1-i*.075);p.push(lk(.37+Math.sin(a)*q,-.225+(1-Math.cos(a))*q*.8));}m(OX.tubo(p,.014,5),M.iron);}
  const tx=x+ax*LL,tz=z+az*LL,ty=yb+h-.12;for(let k=0;k<3;k++){const e=new T.Mesh(new T.TorusGeometry(.021,.006,4,8),M.iron);e.position.set(tx,ty-.02-k*.031,tz);e.rotation.y=k%2*PI/2;g.add(e);}
  const s=.74,cy=ty-.095-.6*s;OX.poeLanterna(g,tx,cy,tz,s,M.iron,M.gold||M.iron,Math.atan2(ax,az));
  LAMPS.push({p:new T.Vector3(tx,cy,tz),fy});}
 const X0=0,ZS=-84.4,ZE=-96.6,N=30,W=4.4,WATER=L.y,DY=WATER+.5;
 const CERCA=[],g=new T.Group(),root=new T.Group();root.name='Píer e escada do lago do castelo';scene.add(root);

 /* ---------- Escada: degraus que acompanham o barranco ---------- */
 const run=(ZS-ZE)/N,tops=[],lows=[];
 const hS=H(X0,ZS)+.1,TOPO=10.08,nariz=[];
 for(let i=0;i<N;i++){
  const zc=ZS-(i+.5)*run;let hmax=-1e9,hmin=1e9;
  for(const dx of [-W/2,0,W/2])for(const dz of [-run/2,0,run/2]){const h=H(X0+dx,zc+dz);hmax=Math.max(hmax,h);hmin=Math.min(hmin,h);}
  tops.push(Math.min(TOPO,Math.max(hS+(i+1)*(TOPO-hS)/N,hmax+.05)));lows.push(hmin-.7);}
 // site v109: a escada termina no nível do piso da cidade (antes o patamar ficava 60 cm no ar, atravessando os portões) e a subida
 // forte do barranco é repartida: nenhum degrau passa de 30 cm (havia degraus de quase 50)
 for(let i=N-2;i>=0;i--)tops[i]=Math.max(tops[i],tops[i+1]-.3);
 for(let i=0;i<N;i++){if(TOPO-tops[i]<.08)tops[i]=TOPO;nariz.push(tops[i]-(i?tops[i-1]:hS)>.03);}
 const zOf=i=>ZS-(i+.5)*run;
 for(let i=0;i<N;i++){const zc=zOf(i);
  box(g,W,tops[i]-lows[i],run+.02,M.stone,X0,lows[i],zc,0,2);
  if(nariz[i])box(g,W+.04,.08,.16,M.stoneDark,X0,tops[i]-.02,zc+run/2-.04,0,1);       // nariz do degrau
  for(const s of [-1,1]){box(g,.62,tops[i]-lows[i]+.95,run+.02,M.stoneDark,X0+s*(W/2+.31),lows[i],zc,0,2);box(g,.82,.12,run+.04,M.stone,X0+s*(W/2+.31),tops[i]+.95,zc,0,2);}
 }
 // lampiões sobre o parapeito
 for(const i of [1,9,19,28])for(const s of [-1,1]){const x=X0+s*(W/2+.31),z=zOf(i),y=tops[i]+1.07;lantern(x,y,z,-s,0,1.9,tops[i]);}
 // patamar no alto (site v77: sem o pórtico — ele formava um segundo arco na frente do portão da cidade)
 {// v109: laje do vão do portão, 1 cm abaixo do piso da cidade, da ponta da escada até onde começa o calçamento (z≈-101,2)
  box(g,7.44,.5,4.7,M.stone,X0,TOPO-.5,ZE-2.35,0,2);
 }
 // piso e colisão da escada
 (window.arcanoGroundOverrides=window.arcanoGroundOverrides||[]).push((x,z)=>{
  if(Math.abs(x-X0)>W/2+.15||z>ZS+.05||z<ZE-4.65)return null;
  if(z<ZE)return TOPO+.005;
  const i=Math.min(N-1,Math.max(0,Math.floor((ZS-z)/run)));return tops[i]+.005;});
 for(const s of [-1,1])O.addBox({x:X0+s*(W/2+.31),z:(ZS+ZE)/2,hw:.34,hd:Math.abs(ZS-ZE)/2+.1,rot:0});

 /* ---------- Píer ---------- */
 const G0=-80.3,G1=-77.72,PZ0=ZS+.2,PZ1=-66.5,TZ1=-62.2,PW=3.6,TW=9.6;       // corpo do píer e cabeça em T
 {const len=PZ1-PZ0;
  box(g,PW,.2,len,M.deck,X0,DY-.2,(PZ0+PZ1)/2,0,2);
  box(g,TW,.2,TZ1-PZ1,M.deck,X0,DY-.2,(PZ1+TZ1)/2,0,2);
  // vigas e postes
  for(let z=PZ0+1.2;z<=TZ1;z+=2.4){const wide=z>PZ1?TW:PW;box(g,wide+.2,.22,.3,M.woodDark,X0,DY-.42,z,0,1.5);
   const xs=z>PZ1?[-TW/2+.2,-TW/4,0,TW/4,TW/2-.2]:[-PW/2+.1,PW/2-.1];
   for(const dx of xs){const x=X0+dx,hh=H(x,z);cyl(g,.15,.18,DY-.21-hh+.4,M.log,x,hh-.4,z,7,1.4);}}
  // corrimãos
  // site v109: guarda-corpo igual às cercas da estrada (postes amarrados com corda e duas varas roliças)
  // vão nos dois lados onde saem as passarelas laterais (antes o corrimão fechava a passagem)
  for(const s of [-1,1]){const x=X0+s*(PW/2-.08);
   for(const [za,zb] of [[PZ0+.6,G0],[G1,PZ1]]){
    CERCA.push([[x,DY,za],[x,DY,zb===PZ1?PZ1+.12:zb]]);
    O.addBox({x:x+s*.05,z:(za+zb)/2,hw:.12,hd:(zb-za)/2,rot:0});}}
  // cabeça em T: bordas (sem corrimão na frente, para a água)
  for(const s of [-1,1]){const x=X0+s*(TW/2-.12);CERCA.push([[X0+s*(PW/2-.08),DY,PZ1+.12],[x,DY,PZ1+.12],[x,DY,TZ1-.12]]);O.addBox({x,z:(PZ1+TZ1)/2,hw:.12,hd:(TZ1-PZ1)/2,rot:0});}
  CERCA.push([[X0-TW/2+.12,DY,TZ1-.12],[X0+TW/2-.12,DY,TZ1-.12]]);O.addBox({x:X0,z:TZ1-.1,hw:TW/2,hd:.12,rot:0});
  for(const s of [-1,1])O.addBox({x:X0+s*(PW/2+(TW-PW)/4),z:PZ1+.05,hw:(TW-PW)/4,hd:.12,rot:0});
  // lampiões do píer
  for(const [x,z,ax,az] of [[X0-PW/2-.16,PZ0+2.2,1,0],[X0+PW/2+.16,PZ0+11,-1,0],[X0-TW/2-.16,TZ1-1.2,1,0],[X0+TW/2+.16,TZ1-1.2,-1,0],[X0,TZ1+.16,0,-1]])lantern(x,DY-.25,z,ax,az,2.3,DY,H(x,z)-.3);
  // v110: caixotes de ripas com travessas, alças de corda e pregos; um aberto com maçãs, balde, barril de iscas e corda enrolada
  {const cxx=X0+TW/2;OX.caixaX(g,cxx-1.05,DY,TZ1-1.0,.82,.62,.72,.12);OX.caixaX(g,cxx-1.1,DY+.665,TZ1-1.0,.55,.42,.5,-.25);OX.caixaX(g,cxx-2.2,DY,TZ1-.95,.86,.46,.66,-.1,{aberta:true});{let sd=5;const R=()=>(sd=(sd*16807)%2147483647)/2147483647;OX.feira.monte((q,x,y,z,ry,rx,rz)=>{const o=new T.Mesh(q,OX.matObjetos());o.position.set(cxx-2.2+x,DY+.22+y,TZ1-.95+z);o.rotation.set(rx,ry,rz,'YXZ');g.add(o);},'maca',.7,.52,R);}
   OX.balde(g,cxx-3.05,DY,TZ1-.9,1.15);OX.corda(g,cxx-.75,DY,TZ1-2.1,.21,4);OX.corda(g,-cxx+.9+2*X0,DY,TZ1-1.0,.24,3);OX.caixaX(g,2*X0-cxx+1.0,DY,TZ1-2.2,.7,.55,.6,.4);
   // vara de pescar encostada no guarda-corpo
   const vm=(L,r2,m)=>g.add(new T.Mesh(OX.tubo(L,r2,6),m));vm([[X0-2.6,DY+.02,TZ1-.75],[X0-2.55,DY+.95,TZ1-.2],[X0-2.45,DY+2.1,TZ1+.75],[X0-2.4,DY+2.45,TZ1+1.35]],[.022,.017,.011,.006],M.wood);vm([[X0-2.4,DY+2.45,TZ1+1.35],[X0-2.4,DY+1.2,TZ1+1.42],[X0-2.4,WATER,TZ1+1.45]],.004,M.cloth);
   for(const [x,z,q] of [[cxx-1.05,TZ1-1.0,.62],[cxx-2.2,TZ1-.95,.55],[2*X0-cxx+1.0,TZ1-2.2,.5]])O.addCircle(x,z,q);}
  (window.arcanoExtraDecks=window.arcanoExtraDecks||[]).push({
   surfaceAt(x,z){if(z>=PZ0&&z<=PZ1&&Math.abs(x-X0)<=PW/2)return DY+.03;if(z>PZ1&&z<=TZ1&&Math.abs(x-X0)<=TW/2)return DY+.03;return null;},blocksSegment(){return false;}});
 }
 /* ---------- Duas passarelas que saem do píer pelos lados do lago ---------- */
 // O último trecho desce ou sobe em degraus até o chão da margem (antes ficava enterrado de um lado e flutuando do outro).
 {const BW=2.6,decks=[];
  for(const s of [-1,1]){
   const pts=[[s*1.8,-79],[s*9,-78],[s*17,-74.6],[s*24.5,-70],[s*29,-64.5]],last=pts.length-2;
   const lx=X0+pts[pts.length-1][0],lz=pts[pts.length-1][1];
   let gE=-1e9;for(const ox of [-1.9,0,1.9])for(const oz of [-1.7,-.6,.5])gE=Math.max(gE,H(lx+ox,lz+oz));
   const yEnd=gE+.12>DY+.06?Math.min(DY+1.6,gE+.12):DY;   // só sobe até a margem; sobre a água fica no nível do píer, apoiado em estacas
   let prevRy=null;
   // v110: cada lado é UMA linha de cerca, com o canto no encontro dos dois trechos (antes sobravam dois postes por canto e o lado do
   // lago ficava aberto perto do píer)
   const LADO={};for(const e of [-1,1]){const o=BW/2-.08,q=[];for(let k=0;k<pts.length;k++){const nd=j=>{const dx=pts[j+1][0]-pts[j][0],dz=pts[j+1][1]-pts[j][1],l=Math.hypot(dx,dz);return [dz/l,-dx/l];},A=nd(Math.max(0,k-1)),B=nd(Math.min(pts.length-2,k));let mx=A[0]+B[0],mz=A[1]+B[1];const l=Math.hypot(mx,mz);mx/=l;mz/=l;const c=mx*B[0]+mz*B[1];q.push([X0+pts[k][0]+mx*e*o/c,k===pts.length-1?yEnd:DY,pts[k][1]+mz*e*o/c]);}
    q[0]=[X0+s*(PW/2-.08),DY,q[0][2]<-79?G0:G1];LADO[e]=q;for(let k=0;k<q.length-1;k++){const a=q[k],b=q[k+1];O.addBox({x:(a[0]+b[0])/2,z:(a[2]+b[2])/2,hw:.12,hd:Math.hypot(b[0]-a[0],b[2]-a[2])/2,rot:Math.atan2(b[0]-a[0],b[2]-a[2])});}CERCA.push(q);}
   for(let k=0;k<pts.length-1;k++){const x0=X0+pts[k][0],z0=pts[k][1],x1=X0+pts[k+1][0],z1=pts[k+1][1],dx=x1-x0,dz=z1-z0,len=Math.hypot(dx,dz),ry=Math.atan2(dx,dz),cx=(x0+x1)/2,cz=(z0+z1)/2,nx=Math.cos(ry),nz=-Math.sin(ry);
    const ya=DY,yb=k===last?yEnd:DY;
    if(Math.abs(yb-ya)<.06){box(g,BW,.2,len,M.deck,cx,DY-.2-.004*(1+k),cz,ry,2);box(g,BW+.2,.22,.3,M.woodDark,cx,DY-.42,cz,ry,1.5);}
    else{const n=Math.max(2,Math.ceil(Math.abs(yb-ya)/.17)),sl=len/n;
     for(let i=0;i<n;i++){const t=(i+.5)/n,y=ya+(yb-ya)*(i+1)/n,px=x0+dx*t,pz=z0+dz*t,hh=Math.max(.2,y-Math.min(ya,yb)+.25);box(g,BW,hh,sl+.04,M.deck,px,y-hh,pz,ry,2);}}
    if(prevRy!==null){const bis=prevRy+Math.atan2(Math.sin(ry-prevRy),Math.cos(ry-prevRy))/2,turn=Math.abs(Math.atan2(Math.sin(ry-prevRy),Math.cos(ry-prevRy)));box(g,BW,.05,.3+BW*Math.tan(turn/2),M.deck,x0,DY-.046,z0,bis,2);}
    prevRy=ry;
    for(const e of [-1,1]){const ex=x1+nx*e*(BW/2-.1),ez=z1+nz*e*(BW/2-.1),h2=H(ex,ez);if(yb-h2>.2)cyl(g,.15,.18,yb-.21-h2+.4,M.log,ex,h2-.4,ez,7,1.4);}
    decks.push({x0,z0,x1,z1,len,y0:ya,y1:yb});
    // lamparina no lado de fora (longe do lago), no meio dos trechos 1 e 3
    if(k===1||k===3){const mx=cx,mz=cz;let e=1;if((mx+nx-L.x)*nx+(mz+nz-L.z)*nz<0)e=-1;const px=mx+nx*e*(BW/2+.16),pz=mz+nz*e*(BW/2+.16),yy=(ya+yb)/2;lantern(px,yy-.25,pz,-nx*e,-nz*e,2.3,yy,H(px,pz)-.3);}
   }
   // Plataforma da ponta GIRADA na direção do último trecho (antes ficava reta no eixo do mundo e atravessava
   // o trecho em diagonal: tábuas, vigas, corrimão e estacas desencontrados). a = ao longo do trecho, b = de lado.
   const pa=pts[pts.length-2],ryL=Math.atan2(pts[pts.length-1][0]-pa[0],pts[pts.length-1][1]-pa[1]),ux=Math.sin(ryL),uz=Math.cos(ryL),bxL=Math.cos(ryL),bzL=-Math.sin(ryL);
   const P=(a,b)=>[lx+ux*a+bxL*b,lz+uz*a+bzL*b],LW=(BW+1.2)/2,[cxL,czL]=P(-.6,0);
   if(yEnd-gE>.35){box(g,BW+1.2,.2,2.2,M.deck,cxL,yEnd-.175,czL,ryL,1.5);for(const a of [-1.5,.3]){const [vx,vz]=P(a,0);box(g,BW+1.4,.22,.3,M.woodDark,vx,yEnd-.42,vz,ryL,1.5);}
    for(const ob of [-1,1])for(const a of [-1.5,.3]){const [px,pz]=P(a,ob*(LW-.15)),h2=H(px,pz);cyl(g,.15,.18,yEnd-.18-h2+.4,M.log,px,h2-.4,pz,7,1.4);}
    for(const e of [-1,1]){const [px,pz]=P(.45,e*(LW-.08)),[qx,qz]=P(-1.65,e*(LW-.08)),[ox,oz]=P(-.6,e*(LW-.08));{const u=LADO[Math.abs(LADO[1][pts.length-1][0]-qx)+Math.abs(LADO[1][pts.length-1][2]-qz)<Math.abs(LADO[-1][pts.length-1][0]-qx)+Math.abs(LADO[-1][pts.length-1][2]-qz)?1:-1];u.push([qx,yEnd,qz],[px,yEnd,pz]);u.splice(pts.length-1,1);}O.addBox({x:ox,z:oz,hw:.12,hd:1.1,rot:ryL});}
    {const [ax,az]=P(.45,-(LW-.08)),[bx,bz]=P(.45,LW-.08),[fx,fz]=P(.45,0);CERCA.push([[ax,yEnd,az],[bx,yEnd,bz]]);O.addBox({x:fx,z:fz,hw:LW,hd:.12,rot:ryL});}}
   else box(g,BW+1.2,Math.max(.2,yEnd-gE+.3),2.2,M.deck,cxL,yEnd+.025-Math.max(.2,yEnd-gE+.3),czL,ryL,1.5);
   decks.push({x0:cxL,z0:czL,len:0,end:true,y0:yEnd+.025,y1:yEnd+.025,ux,uz,bx:bxL,bz:bzL});
   {const lado=(bxL*s>=0)?1:-1,[px,pz]=P(-1.3,lado*(LW+.14));lantern(px,yEnd-.25,pz,-bxL*lado,-bzL*lado,2.3,yEnd,Math.min(yEnd-.25,H(px,pz)-.3));}
  }
  const dist=(x,z,d)=>{if(d.end){const dx=x-d.x0,dz=z-d.z0;return Math.max(Math.abs(dx*d.bx+dz*d.bz)-(BW+1.2)/2,Math.abs(dx*d.ux+dz*d.uz)-1.1);}const ux=(d.x1-d.x0)/d.len,uz=(d.z1-d.z0)/d.len,t=Math.max(-.25,Math.min(d.len+.25,(x-d.x0)*ux+(z-d.z0)*uz));return Math.hypot(x-(d.x0+ux*t),z-(d.z0+uz*t))-BW/2;};
  const yAt=(x,z,d)=>{if(d.end)return d.y0;const ux=(d.x1-d.x0)/d.len,uz=(d.z1-d.z0)/d.len,t=Math.max(0,Math.min(1,((x-d.x0)*ux+(z-d.z0)*uz)/d.len));return d.y0+(d.y1-d.y0)*t;};
  (window.arcanoExtraDecks=window.arcanoExtraDecks||[]).push({surfaceAt(x,z){for(const d of decks)if(dist(x,z,d)<=0)return yAt(x,z,d)+.03;return null;},blocksSegment(){return false;}});
  // sem capim crescendo por cima das passarelas
  (window.arcanoNoGrass=window.arcanoNoGrass||[]).push((x,z)=>{if(z<-82||z>-60||Math.abs(x-X0)>33)return false;for(const d of decks)if(dist(x,z,d)<.5)return true;return false;});
 }
 flushLanterns();root.add(OX.fazCerca(CERCA,'Cerca do píer do lago'));
 VM.mergeInto(g,root,'Píer e escada do lago do castelo');
 {const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),gr=x.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,'rgba(255,236,180,1)');gr.addColorStop(.22,'rgba(255,196,96,.6)');gr.addColorStop(1,'rgba(255,160,60,0)');x.fillStyle=gr;x.fillRect(0,0,64,64);
  const tex=new T.CanvasTexture(c),halo=new T.SpriteMaterial({map:tex,blending:T.AdditiveBlending,depthWrite:false,transparent:true,opacity:0,fog:false}),pool=new T.MeshBasicMaterial({map:tex,blending:T.AdditiveBlending,depthWrite:false,transparent:true,opacity:0});
  const pg=new T.CircleGeometry(2.3,24);pg.rotateX(-PI/2);
  // v87 (efeitos-gpu.js): os halos viram um lote só, que segue a opacidade do material (acende à noite), e os discos de
  // luz no chão viram uma malha só: 2 desenhos em vez de 2 por lampião
  const FX=window.arcanoFxGPU,halos=[];
  if(FX){const n=pg.attributes.position.count,ix=pg.index.array,P=new Float32Array(n*3*LAMPS.length),UV=new Float32Array(n*2*LAMPS.length),I=[];
   LAMPS.forEach((l,k)=>{for(let i=0;i<n;i++){const j=k*n+i;P[j*3]=pg.attributes.position.getX(i)+l.p.x;P[j*3+1]=pg.attributes.position.getY(i)+l.fy+.05;P[j*3+2]=pg.attributes.position.getZ(i)+l.p.z;UV[j*2]=pg.attributes.uv.getX(i);UV[j*2+1]=pg.attributes.uv.getY(i);}for(const a of ix)I.push(a+k*n);});
   const dg=new T.BufferGeometry();dg.setAttribute('position',new T.BufferAttribute(P,3));dg.setAttribute('uv',new T.BufferAttribute(UV,2));dg.setIndex(I);dg.computeBoundingSphere();
   const d=new T.Mesh(dg,pool);d.name='Luz dos lampiões no chão';d.renderOrder=4;root.add(d);}
  for(const l of LAMPS){const sp=new T.Sprite(halo);sp.position.copy(l.p);sp.scale.setScalar(1.5);sp.renderOrder=5;root.add(sp);halos.push(sp);if(!FX){const d=new T.Mesh(pg,pool);d.position.set(l.p.x,l.fy+.05,l.p.z);d.renderOrder=4;root.add(d);}}
  if(FX)FX.lista(halos,s=>({s,tipo:'fixo',segue:true}));
  const mob=/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent),lights=[];for(let i=0;i<(mob?2:4);i++){const pl=new T.PointLight('#ffb25a',0,11,1.3);root.add(pl);lights.push(pl);}
  const tmp=new T.Vector3();
  window.arcanoLampioesCastelo={LAMPS,halo,pool,glassMat,lights};   // para a exportação do Godot
  (function tick(){requestAnimationFrame(tick);const rv=window.arcanoAnimeRiver;let day=1;if(rv){const su=rv.material.uniforms.uSun.value;day=Math.min(1,Math.max(0,(su.y+.1)/.28));}
   const n=Math.min(1,Math.max(0,(.45-day)/.35)),k=n*n*(3-2*n);
   halo.opacity=k*.95;pool.opacity=k*.5;
   const cam=api.getMainCamera&&api.getMainCamera();if(!cam)return;
   const near=LAMPS.map(l=>[l,l.p.distanceToSquared(cam.position)]).sort((a,b)=>a[1]-b[1]);
   lights.forEach((pl,i)=>{const o=near[i];if(!o||k<.02||o[1]>3600){pl.intensity=0;return;}pl.position.copy(o[0].p);pl.position.y-=.05;pl.intensity=k*1.9;});})();}

 /* ---------- Barquinho amarrado ---------- */
 {const boat=new T.Group();boat.position.set(X0+4.1,WATER-.02,-71.4);boat.rotation.y=.1;root.add(boat);
  {const cg=new T.Group();OX.canoa(cg);OX.fundeMats(cg,boat);}
  window.arcanoBarcoCastelo={boat,y0:WATER-.02};   // para a exportação do Godot
  const t0=performance.now();(function bob(now){requestAnimationFrame(bob);const t=(now-t0)/1000;boat.position.y=WATER-.02+Math.sin(t*1.3)*.035;boat.rotation.z=Math.sin(t*1.1)*.025;boat.rotation.x=Math.sin(t*.9+1)*.018;})(t0);
  // corda até o poste do píer
  {const cg=new T.Group();OX.cordaSolta(cg,[X0+4.32,WATER+.62,-69.05],[X0+PW/2-.02,DY+.55,-68.3],.16,.02);OX.fundeMats(cg,root);}
  O.addBox({x:X0+4.1,z:-71.4,hw:.6,hd:2.3,rot:.1,ymin:WATER-1.5,ymax:WATER+1});
 }
 window.arcanoPierCastelo={x:X0,zStart:ZS,zEnd:PZ1,topY:tops[N-1]};
 console.info('[Lago do castelo] píer e escada prontos');
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',install);else install();
})();
