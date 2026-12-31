/* Minas de cristal = dungeons e RUÍNAS antigas.
   FORA: colina de rocha facetada (ressaltos, rachaduras, estratos e musgo), boca escorada por madeira, arco de
   pedras, lamparina num poste, trilhos com vagonete oco cheio de minério, caixotes e trilha até a estrada.
   DENTRO (site v90): cavando atrás de cristal, os mineiros acharam as ruínas do tempo do mago. O túnel da boca, o
   acampamento e as passagens secretas são de rocha; o resto é pedra lavrada — paredes retas com textura de blocos,
   pilastras, cornijas, vigas, colunas — em salões amplos, com espaço para lutar. 3 andares ligados por escadarias:
     Andar 0 · Entrada: túnel escorado, acampamento e o salão antigo (20 × 12 m) com trilhos, vagonete e o veio de cristal.
     Andar 1 · Salões (-9 m): vestíbulo, Salão A (18 × 18 m, altar das nove orbes), Salão B (20 × 16 m, colunata),
               parede rachada que esconde uma sala secreta com baú.
     Andar 2 · Santuário (-18 m): Salão C (18 × 16 m), galeria, antessala com braseiros, PORTÃO GRANDE da sala do chefe
               (24 × 16 m: estátua do mago sobre o estrado, selo das sete ilhas no piso), outra sala secreta com baú.
   MURAIS: seis painéis contam a história na ordem da descida — as terras eram uma só, o mundo se abriu em fendas, a névoa
   roxa corrompeu a terra, o mago despertou as orbes, sete terras subiram aos céus, as sete ilhas acima das nuvens.
   Cada mina pinta num estilo (afresco, mosaico, relevo esculpido, azul e ouro). Perto de um mural: "Ler o mural" [E].
   O teto dos salões fundos respeita o terreno de cima (fica pelo menos 60 cm de rocha). A luz (tochas, lamparinas,
   cristais, braseiros, orbes) é pintada nos vértices.
   Para inimigos futuros: window.arcanoMinas[i].dungeon.arenas / .boss (coordenadas do mundo; rot = giro da mina).
   Ganchos: arcanoClearings, arcanoPits, arcanoTerrainHoles, arcanoNoGrass, arcanoExtraDecks, arcanoObstacles.blocked,
   arcanoCameraLimit. */
(function(){
'use strict';
const T=window.THREE;if(!T)return;
const PI=Math.PI,TAU=PI*2,mobile=/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent)||innerWidth<680;
const SITES=[
 {id:'leste',nome:'Mina do Leste',x:310,z:-140,rot:4.712,g:12.04,seed:11,road:[286,-170]},
 {id:'estrada',nome:'Mina da Estrada',x:180,z:-30,rot:4.887,g:3.9,seed:22,road:[155,-55]},
 {id:'oeste',nome:'Mina do Oeste',x:-150,z:-10,rot:2.269,g:4.51,seed:33,road:[-118,-32]},
 {id:'antiga',nome:'Mina Antiga',x:-260,z:-220,rot:0,g:17.24,seed:44,road:[-216,-195]}];
const PZ=8,TW=3.8,TH=3.4,MC={z:-6,rx:17,rzF:PZ+.7+6,rzB:27},HT=12;
const GN=24,GC=2,GX0=-24,GZ0=PZ-GN*GC,LVF=[0,-9,-18],LNAME=['Entrada','Galerias','Profundezas'];
const sm=(a,b,t)=>{t=Math.min(1,Math.max(0,(t-a)/(b-a)));return t*t*(3-2*t);};
const mkR=seed=>{let s=seed>>>0||1;return()=>(s=(s*1664525+1013904223)>>>0)/4294967296;};
const hash=(a,b,c)=>{const v=Math.sin(a*127.1+b*311.7+c*74.7)*43758.5453;return v-Math.floor(v);};
const N3=(x,y,z,k)=>Math.sin(x+k*1.7+Math.sin(z*.8+k))*Math.cos(z*1.13-k*.9+Math.sin(y*.7))+.5*Math.sin(y*1.31+x*.57+k*2.3);
const segDist=(x,z,ax,az,bx,bz)=>{const dx=bx-ax,dz=bz-az,l2=dx*dx+dz*dz||1;let t=((x-ax)*dx+(z-az)*dz)/l2;t=Math.max(0,Math.min(1,t));return Math.hypot(x-ax-dx*t,z-az-dz*t);};
const footR=(lx,lz)=>{const dz=lz-MC.z;return Math.hypot(lx/MC.rx,dz/(dz>0?MC.rzF:MC.rzB));};
const L22=v=>Math.pow(Math.max(0,v),2.2),lin3=a=>[L22(a[0]),L22(a[1]),L22(a[2])];
const bil=(y,u,v)=>y[0]+(y[1]-y[0])*u+(y[2]-y[0])*v+(y[3]-y[2]-y[1]+y[0])*u*v;
for(const s of SITES){s.c=Math.cos(s.rot);s.s=Math.sin(s.rot);
 s.toW=(lx,lz)=>({x:s.x+lx*s.c+lz*s.s,z:s.z-lx*s.s+lz*s.c});
 s.toL=(x,z)=>{const dx=x-s.x,dz=z-s.z;return {x:dx*s.c-dz*s.s,z:dx*s.s+dz*s.c};};
 const f=s.toW(0,PZ+5);s.front=[f.x,f.z];
 s.domeR=(lx,lz)=>{const r0=footR(lx,lz),th=Math.atan2(lx,lz-MC.z),back=1-sm(PZ-6,PZ-3,lz);
  return r0*(1+back*(.05*Math.sin(3*th+s.seed)+.035*Math.sin(7*th+s.seed*2)));};}
window.arcanoMinas=SITES;

/* ================= Planta da dungeon (grade de 2 m, 3 andares) ================= */
function makeLayout(s,cap){
 const mir=s.seed%2===0,M=i=>mir?GN-1-i:i,MX=x=>mir?-x:x;
 const cells=new Map(),res=new Set(),all=[],key=(i,j)=>i+','+j;
 const cxD=i=>GX0+(i+.5)*GC,czD=j=>GZ0+(j+.5)*GC,ciD=x=>Math.floor((x-GX0)/GC),cjD=z=>Math.floor((z-GZ0)/GC);
 function put(L,iD,j,o){if(iD<0||j<0||iD>=GN||j>=GN)return null;const i=M(iD);
  if(!o.force&&res.has(L+':'+i+','+j))return null;
  let arr=cells.get(key(i,j));if(!arr)cells.set(key(i,j),arr=[]);
  const e=arr.find(q=>q.L===L&&!q.stair&&!q.ramp);
  if(e&&!o.stair&&!o.ramp){e.ceil=Math.max(e.ceil,o.ceil);if(o.room&&!e.room)e.room=o.room;if(o.kind==='room')e.kind='room';if(o.ruin)e.ruin=true;return e;}
  let y=o.y?o.y.slice():[o.f,o.f,o.f,o.f];if(o.y&&mir)y=[y[1],y[0],y[3],y[2]];
  const c={I:i,J:j,L,y,ceil:o.ceil,kind:o.kind||'room',room:o.room||null,stair:!!o.stair,ramp:!!o.ramp,ruin:!!o.ruin,nb:[null,null,null,null],door:[null,null,null,null]};
  arr.push(c);all.push(c);return c;}
 const F=L=>LVF[L],rooms=[];
 const ellipse=(L,cx,cz,rx,rz,ceil,room,dy)=>{rooms.push({L,name:room,x:MX(cx),z:cz,rx,rz,y:F(L)+(dy||0)});
  for(let j=0;j<GN;j++)for(let i=0;i<GN;i++){const dx=(cxD(i)-cx)/rx,dz=(czD(j)-cz)/rz;if(dx*dx+dz*dz<1)put(L,i,j,{f:F(L)+(dy||0),ceil,room,kind:'room'});}};
 const corridor=(L,pts,ceil,room,dy)=>{const P=(i,j)=>put(L,i,j,{f:F(L)+(dy||0),ceil,room,kind:'tunnel'});
  for(let k=0;k<pts.length-1;k++){let i=ciD(pts[k][0]),j=cjD(pts[k][1]);const i1=ciD(pts[k+1][0]),j1=cjD(pts[k+1][1]);
   P(i,j);while(i!==i1){i+=Math.sign(i1-i);P(i,j);}while(j!==j1){j+=Math.sign(j1-j);P(i,j);}}};
 const stair=(L,iD,j0,top,bot)=>{const a=iD,b=iD+1,h=(top-bot)/8,mid=top-4*h;
  for(const L2 of [L,L+1])for(let j=j0-5;j<j0;j++)for(const ii of [a,b])res.add(L2+':'+M(ii)+','+j);
  for(let k=0;k<4;k++){const j=j0-1-k,n=top-k*h,sx=top-(k+1)*h;put(L,a,j,{force:1,stair:1,ruin:1,y:[sx,sx,n,n],ceil:3,kind:'stair',room:'escada'});}
  for(const ii of [a,b])put(L,ii,j0-5,{force:1,stair:1,ruin:1,f:mid,ceil:3,kind:'stair',room:'escada'});
  for(let k=0;k<4;k++){const j=j0-4+k,sx=mid-k*h,n=mid-(k+1)*h;put(L,b,j,{force:1,stair:1,ruin:1,y:[sx,sx,n,n],ceil:3,kind:'stair',room:'escada'});}};
 // salão retangular de ruína (paredes de pedra lavrada, pilastras, murais): células com o centro dentro do retângulo
 const hall=(L,x0,z0,x1,z1,ceil,room,o)=>{o=o||{};const dy=o.dy||0;if(cap)ceil=cap(L,x0,z0,x1,z1,F(L)+dy,ceil);
  rooms.push({L,name:room,x:MX((x0+x1)/2),z:(z0+z1)/2,rx:(x1-x0)/2,rz:(z1-z0)/2,y:F(L)+dy,rect:[Math.min(MX(x0),MX(x1)),z0,Math.max(MX(x0),MX(x1)),z1],ceil,hall:!o.corr});
  for(let j=0;j<GN;j++)for(let i=0;i<GN;i++){const x=cxD(i),z=czD(j);if(x>x0&&x<x1&&z>z0&&z<z1)put(L,i,j,{f:F(L)+dy,ceil,room,kind:o.corr?'tunnel':'room',ruin:true});}};
 // ---- Andar 0: a boca da mina e o salão antigo que os mineiros acharam (20 × 12 m) ----
 stair(0,12,12,0,-9);
 hall(0,-10,-16,10,-4,7,'salao');
 for(let j=16;j<GN;j++)for(const i of [11,12]){const c=put(0,i,j,{f:0,ceil:TH,room:'entrada',kind:'tunnel'});if(c&&j===GN-1)c.portal=true;}
 ellipse(0,-7,0,3,2.4,3.2,'acampamento');corridor(0,[[-5,1],[-2,1]],3.2,'acampamento');
 // ---- Andar 1: salões (-9 m) — vestíbulo, Salão A 18 × 18 m, Salão B 20 × 16 m ----
 stair(1,4,13,-9,-18);
 hall(1,-2,-16,6,-10,5,'vestibulo');
 hall(1,6,-30,24,-12,7,'arenaA');
 hall(1,-22,-14,-2,2,7,'arenaB');
 for(let j=4;j>=2;j--)put(1,21,j,{f:-9,ceil:2.8,kind:'tunnel',room:'secreta1'});
 hall(1,14,-40,24,-36,3.4,'secreta1');
 // ---- Andar 2: santuário (-18 m) — Salão C 18 × 16 m, galeria, antessala e a sala do chefe 24 × 16 m ----
 hall(2,-24,-14,-6,2,7,'arenaC');
 hall(2,-6,-14,8,-10,4,'galeria2',{corr:true});
 hall(2,8,-20,14,-8,5,'antessala');
 hall(2,0,-8,24,8,9,'boss');
 put(2,2,21,{f:-18,ceil:2.8,kind:'tunnel',room:'secreta2'});
 hall(2,-24,4,-14,8,3.4,'secreta2');
 // ---- vizinhança (passa se o piso na borda bate) ----
 const get=(i,j)=>cells.get(key(i,j))||[],DI=[-1,1,0,0],DJ=[0,0,-1,1],OPP=[1,0,3,2];
 const edgeY=(c,sd)=>sd===0?[c.y[0],c.y[2]]:sd===1?[c.y[1],c.y[3]]:sd===2?[c.y[0],c.y[1]]:[c.y[2],c.y[3]];
 for(const c of all)for(let sd=0;sd<4;sd++){const ey=edgeY(c,sd),m=(ey[0]+ey[1])/2;
  for(const b of get(c.I+DI[sd],c.J+DJ[sd])){const ny=edgeY(b,OPP[sd]);if(Math.abs((ny[0]+ny[1])/2-m)<.6){c.nb[sd]=b;break;}}}
 // portas: parede rachada (secreta) e portão do chefe
 const cellAt=(L,iD,j)=>get(M(iD),j).find(q=>q.L===L&&!q.stair);
 const link=(L,iA,jA,iB,jB,obj)=>{const a=cellAt(L,iA,jA),b=cellAt(L,iB,jB);if(!a||!b||a.nb[0]!==b&&a.nb[1]!==b&&a.nb[2]!==b&&a.nb[3]!==b)return;const di=b.I-a.I,dj=b.J-a.J;
  const sd=di===1?1:di===-1?0:dj===1?3:2;a.door[sd]=obj;b.door[OPP[sd]]=obj;(obj.cells=obj.cells||[]).push(a,b);};
 const secrets=[{L:1,a:[21,5],b:[21,4],open:false,t:0},{L:2,a:[2,20],b:[2,21],open:false,t:0}].filter(q=>{link(q.L,q.a[0],q.a[1],q.b[0],q.b[1],q);return !!q.cells;});
 const gate={L:2,open:false,t:0};for(const i of [16,17,18])link(2,i,15,i,16,gate);
 for(const q of secrets){const a=q.cells[0],b=q.cells[1];q.x=GX0+(a.I+b.I+1)*GC/2;q.z=GZ0+(a.J+b.J+1)*GC/2;q.axis=a.I!==b.I?'x':'z';q.ceil=Math.min(a.ceil,b.ceil);q.y=a.y[0];}
 gate.x=MX(11);gate.z=GZ0+16*GC;gate.y=-18;
 return {cells,all,get,mir,M,MX,rooms,secrets,gate};}

/* ---------- Ganchos lidos pela ilha (antes da floresta) ---------- */
const CL=window.arcanoClearings=window.arcanoClearings||[];
for(const s of SITES){const c=s.toW(0,GZ0+GN);CL.push({x:c.x,z:c.z,r:35});const a=s.toW(0,PZ+5);CL.push({x:a.x,z:a.z,r:9});
 const p=s.toW(0,PZ+9);CL.push({x1:p.x,z1:p.z,x2:s.road[0],z2:s.road[1],r:4.2});}
(window.arcanoNoGrass=window.arcanoNoGrass||[]).push((x,z)=>{for(const s of SITES){const dx=x-s.x,dz=z-s.z;if(dx*dx+dz*dz>9000)continue;
 const l=s.toL(x,z);if(footR(l.x,l.z)<1.06)return true;if(l.z>PZ-1&&l.z<PZ+9.5&&Math.abs(l.x)<2.4)return true;
 const p=s.toW(0,PZ+9);if(segDist(x,z,p.x,p.z,s.road[0],s.road[1])<1.2)return true;}return false;});
let bypass=false;const prevPits=window.arcanoPits;
window.arcanoPits=(x,z,y0)=>{let y=prevPits?prevPits(x,z,y0):y0;if(bypass)return y;
 for(const s of SITES){const dx=x-s.x,dz=z-s.z;if(dx*dx+dz*dz>2400)continue;const l=s.toL(x,z),r=footR(l.x,l.z);
  let k=1-sm(.78,.9,r);
  if(Math.abs(l.x)<TW/2+1.2)k=Math.max(k,(1-sm(PZ-1.2,PZ-.2,l.z))*(1-sm(TW/2+.2,TW/2+1.2,Math.abs(l.x))));
  const t=s.g-.45;if(k>0&&y>t)y+=(t-y)*k;
  // (site v90: sem o poço da escadaria; ver arcanoTerrainHoles abaixo)
  // pátio na frente da boca: mesma altura do piso do túnel
  if(l.z>PZ-.3&&l.z<PZ+8&&Math.abs(l.x)<5){const w=(1-sm(3,4.8,Math.abs(l.x)))*(1-sm(4,7.5,l.z-PZ));if(w>0)y+=(s.g-.03-y)*w;}}
 return y;};
// Site v90: a escadaria do andar 0 ao 1 atravessa o nível do terreno (que fica 45 cm abaixo do piso do andar 0, debaixo da
// colina). Antes o terreno afundava num poço ali e a rampa do poço cortava as galerias do andar 1 (uma "parede" de grama no
// meio do caminho). Agora a malha do terreno ganha um BURACO só sobre a escadaria (fica escondido pela colina e pelos pisos).
// ilha-central.js pula as células de 2 m cujo centro cai a menos de 1,7 m do retângulo da escadaria (x 0..4, z -26..-16).
window.arcanoTerrainHoles=(x,z)=>{for(const s of SITES){const dx=x-s.x,dz=z-s.z;if(dx*dx+dz*dz>2500)continue;const l=s.toL(x,z),sx=s.seed%2===0?-l.x:l.x,
  ex=Math.max(-sx,sx-4,0),ez=Math.max(-26-l.z,l.z+16,0);if(Math.hypot(ex,ez)<1.7)return true;}return false;};

/* ---------- Geometria ---------- */
function Mg(){const P=[],N=[],C=[],c=new T.Color();
 return {add(geo,col,m){const g=geo.index?geo.toNonIndexed():geo;if(m)g.applyMatrix4(m);g.computeVertexNormals();
   const p=g.attributes.position,n=g.attributes.normal,fn=typeof col==='function';if(!fn)c.set(col);
   for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),nx=n.getX(i),ny=n.getY(i),nz=n.getZ(i);P.push(x,y,z);N.push(nx,ny,nz);
    if(fn){const r=col(x,y,z,nx,ny,nz);C.push(r[0],r[1],r[2]);}else C.push(c.r,c.g,c.b);}},
  get size(){return P.length;},
  build(bake,dayFn){const ALB=dayFn?C.slice():null;if(bake)for(let i=0;i<P.length;i+=3){const k=bake(P[i],P[i+1],P[i+2],N[i],N[i+1],N[i+2]);C[i]*=k[0];C[i+1]*=k[1];C[i+2]*=k[2];}
   const g=new T.BufferGeometry();if(dayFn){const dy=new Float32Array(P.length/3);for(let i=0;i<P.length;i+=3)dy[i/3]=dayFn(P[i],P[i+1],P[i+2],N[i],N[i+1],N[i+2]);g.setAttribute('aDay',new T.BufferAttribute(dy,1));g.setAttribute('aAlb',new T.Float32BufferAttribute(ALB,3));}g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));
   g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.computeBoundingSphere();P.length=N.length=C.length=0;return g;}};}   // as listas de montagem já foram copiadas: solta (eram ~40 MB por mina)
const mat=(x,y,z,rx,ry,rz,sx,sy,sz)=>new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx||0,ry||0,rz||0)),
 new T.Vector3(sx==null?1:sx,sy==null?(sx==null?1:sx):sy,sz==null?(sx==null?1:sx):sz));
const facet=c=>(x,y,z,nx,ny,nz)=>{const j=.86+hash(nx,ny,nz)*.2;return [c.r*j,c.g*j,c.b*j];};
// lascas: corta a pedra por planos aleatórios — faces retas e quinas vivas, como rocha quebrada
function chip(p,R,n,depth){const pl=[];for(let k=0;k<n;k++){const u=R()*2-1,a=R()*TAU,s=Math.sqrt(1-u*u);pl.push([s*Math.cos(a),u*.8,s*Math.sin(a),depth[0]+R()*(depth[1]-depth[0])]);}
 for(let i=0;i<p.count;i++){let x=p.getX(i),y=p.getY(i),z=p.getZ(i);for(const q of pl){const d=x*q[0]+y*q[1]+z*q[2]-q[3];if(d>0){x-=q[0]*d;y-=q[1]*d;z-=q[2]*d;}}p.setXYZ(i,x,y,z);}}
function rock(B,R,x,y,z,r,sx,sy,sz,base,ry,moss,detail){
 const g=new T.IcosahedronGeometry(1,detail==null?(mobile?1:2):Math.max(1,detail)),p=g.attributes.position,o1=R()*10,o2=R()*10;
 for(let i=0;i<p.count;i++){const vx=p.getX(i),vy=p.getY(i),vz=p.getZ(i),k=1+.17*Math.sin(vx*2.3+o1)*Math.cos(vz*2.1+o2)+.1*Math.sin(vy*3.7+o2)+.05*Math.sin(vx*7.1+vy*5.3+o1);p.setXYZ(i,vx*k,vy*k,vz*k);}
 chip(p,R,6+Math.floor(R()*5),[.55,.9]);
 const hsl={};new T.Color(base).getHSL(hsl);const l=hsl.l*(.82+R()*.34),h=hsl.h+(R()-.5)*.03;
 const top=new T.Color().setHSL(h,hsl.s,Math.min(.92,l*1.28)),mid=new T.Color().setHSL(h,hsl.s,l),bot=new T.Color().setHSL(h,hsl.s*.9,l*.66),ms=new T.Color(R()<.5?'#6f9a46':'#5d8a3c');
 B.add(g,(X,Y,Z,nx,ny,nz)=>{const j=.9+hash(nx,ny,nz)*.16;let c=ny>.3?top:ny<-.25?bot:mid;if(moss&&ny>.55&&hash(nx*3,ny,nz*3)<moss)c=ms;
  if(Math.abs(N3(X*2.2,Y*2.2,Z*2.2,4))<.06)return [c.r*.5,c.g*.5,c.b*.5];return [c.r*j,c.g*j,c.b*j];},
  mat(x,y,z,(R()-.5)*.5,ry==null?R()*TAU:ry,(R()-.5)*.5,r*sx,r*sy,r*sz));}
function log(B,a,b,r,col,sides){const A=new T.Vector3(a[0],a[1],a[2]),d=new T.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]),L=d.length();
 const g=new T.CylinderGeometry(r*.94,r,L,sides||7,1);g.translate(0,L/2,0);
 B.add(g,facet(new T.Color(col)),new T.Matrix4().compose(A,new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.normalize()),new T.Vector3(1,1,1)));}
function box(B,w,h,d,col,m){B.add(new T.BoxGeometry(w,h,d),facet(new T.Color(col)),m);}
const PAL_BLUE=[[.14,.36,.86],[.38,.84,1],[.9,1,1]],PAL_PURP=[[.36,.14,.7],[.78,.46,1],[1,.9,1]];
/* Cristal lapidado (site v114): prisma de seis faces irregulares, ombros em alturas diferentes e ponta fora do centro.
   Cada face tem a quina clara em volta (bisel) e um miolo com reflexo na diagonal; a cor sai funda na raiz e abre na ponta. */
function crystal(B,x,y,z,dx,dy,dz,len,rad,pal,simples){pal=pal||PAL_BLUE;
 const h=k=>hash(x*3.1+k*1.7,y*2.3+k,z*2.9+len*5),n=6,ps=[],cs=[],[A,Bc,Cc]=pal,lo=[],hi=[];
 for(let i=0;i<n;i++){const a=i/n*TAU+(h(i)-.5)*.35,q=rad*(.80+.40*h(i+9));lo.push([Math.cos(a)*q*.80,0,Math.sin(a)*q*.80]);hi.push([Math.cos(a)*q,len*(.60+.17*h(i+17)),Math.sin(a)*q]);}
 const ap=[(h(31)-.5)*rad*.75,len,(h(37)-.5)*rad*.75],mix=(p,q,t)=>[p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t,p[2]+(q[2]-p[2])*t];
 const cor=(yy,f)=>{const t=Math.min(1,Math.max(0,yy/len)),u=t<.55?t/.55:(t-.55)/.45,a=t<.55?A:Bc,b=t<.55?Bc:Cc;return [0,1,2].map(k=>(a[k]+(b[k]-a[k])*u)*f);};
 const v=(p,f,cl)=>{const c=cor(p[1],f);ps.push(...p);cs.push(lin3(cl?c.map((q,k)=>q+(Cc[k]-q)*cl):c));};
 const tri=(a,b,c,fa,fb,fc,cl)=>{v(a,fa,cl);v(b,fb,cl);v(c,fc,cl);};
 for(let i=0;i<n;i++){const j=(i+1)%n,f=.58+.42*h(i+41),P=[lo[i],hi[i],hi[j],lo[j]];   // sentido que deixa a normal para fora
  const face=(Q,fs,cl)=>{for(let k=1;k<Q.length-1;k++)tri(Q[0],Q[k],Q[k+1],fs[0],fs[k],fs[k+1],cl);};
  if(simples){face(P,[f*.7,f*1.05,f*1.2,f*.8],0);tri(hi[i],ap,hi[j],f,f*1.25,f*1.1,.1);continue;}
  const moldura=(Q,k,cl)=>{const m=Q.reduce((s,p)=>[s[0]+p[0]/Q.length,s[1]+p[1]/Q.length,s[2]+p[2]/Q.length],[0,0,0]),I=Q.map(p=>mix(p,m,k));for(let e=0;e<Q.length;e++){const g=(e+1)%Q.length;face([Q[e],Q[g],I[g],I[e]],[1.05,1.05,1.05,1.05],cl);}return I;};
  const I=moldura(P,.17,.34);face(I,[f*.55,f*1.18,f*.86,f*.74],0);
  // veio claro que atravessa o miolo da face
  const t0=.25+.4*h(i+51),a0=mix(I[0],I[1],t0),a1=mix(I[0],I[1],t0+.09),b0=mix(I[3],I[2],t0+.22),b1=mix(I[3],I[2],t0+.27),nx=(I[1][2]-I[0][2])*(I[3][1]-I[0][1]),so=p=>[p[0]*1.012,p[1],p[2]*1.012];face([so(a0),so(a1),so(b1),so(b0)],[1.1,1.1,1.1,1.1],.22);
  const J=moldura([hi[i],ap,hi[j]],.2,.55);tri(J[0],J[1],J[2],f*.95,f*1.3,f*1.1,.12);}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(ps,3));
 const d=new T.Vector3(dx,dy,dz).normalize(),m=new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d),new T.Vector3(1,1,1));let k=0;
 B.add(g,()=>cs[k++],m);}
// drusa: um cristal mestre, três ou quatro companheiros em leque e uma crosta de pontinhas em volta do pé
function cluster(B,R,x,y,z,size,nx,nz,pal){const ix=(nx||0),iz=(nz||0);
 crystal(B,x,y,z,ix*.25+(R()-.5)*.22,1,iz*.25+(R()-.5)*.22,size,size*.165,pal);
 const n=3+Math.floor(R()*2),a0=R()*TAU;for(let i=0;i<n;i++){const a=a0+i/n*TAU+(R()-.5)*.6,t=.28+R()*.42,q=size*(.44+R()*.34);
  crystal(B,x+Math.cos(a)*size*.17,y-size*.03,z+Math.sin(a)*size*.17,Math.cos(a)*t+ix*.3,1,Math.sin(a)*t+iz*.3,q,q*(.13+R()*.06),pal);}
 const c=7+Math.floor(R()*5);for(let i=0;i<c;i++){const a=i/c*TAU+R()*.5,t=.6+R()*.8,q=size*(.13+R()*.17),d=size*(.22+R()*.16);
  crystal(B,x+Math.cos(a)*d,y-size*.03,z+Math.sin(a)*d,Math.cos(a)*t+ix*.4,1,Math.sin(a)*t+iz*.4,q,q*(.19+R()*.1),pal,true);}}
function lantern(Bf,Bg,x,y,z,s){
 const ir='#2a2422';Bf.add(new T.TorusGeometry(.05*s,.012*s,4,8),ir,mat(x,y-.02*s,z));
 Bf.add(new T.ConeGeometry(.17*s,.14*s,6),ir,mat(x,y-.12*s,z));Bf.add(new T.CylinderGeometry(.15*s,.15*s,.03*s,6),ir,mat(x,y-.2*s,z));
 for(let k=0;k<6;k++){const a=k/6*TAU;Bf.add(new T.BoxGeometry(.022*s,.3*s,.022*s),ir,mat(x+Math.cos(a)*.135*s,y-.36*s,z+Math.sin(a)*.135*s));}
 Bf.add(new T.CylinderGeometry(.15*s,.12*s,.05*s,6),ir,mat(x,y-.53*s,z));
 Bg.add(new T.CylinderGeometry(.12*s,.11*s,.3*s,6),'#ffffff',mat(x,y-.36*s,z));return [x,y-.36*s,z];}
// Vagonete de verdade: caçamba oca de tábuas com abas abertas, aros e cantoneiras de ferro, chassi, eixos e rodas raiadas.
function hollowCart(B,Bc,R,x,y,z,ry,load,tip){
 const m0=new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(0,ry,tip||0,'YXZ')),new T.Vector3(1,1,1));
 const add=(geo,col,lm)=>B.add(geo,facet(new T.Color(col)),m0.clone().multiply(lm));
 const WC='#80502c',WC2='#5e3820',IR='#3b3c44',fl=.12;
 add(new T.BoxGeometry(.92,.06,1.28),WC2,mat(0,.36,0));
 for(const sx of [-1,1]){add(new T.BoxGeometry(.06,.58,1.36),WC,mat(sx*.5,.64,0,0,0,-sx*fl));
  for(const yy of [.5,.7])add(new T.BoxGeometry(.012,.025,1.34),WC2,mat(sx*(.535+(yy-.64)*fl),yy,0,0,0,-sx*fl));
  add(new T.BoxGeometry(.08,.06,1.5),IR,mat(sx*(.53+.3*fl),.95,0,0,0,-sx*fl));
  for(const sz of [-.3,.3])add(new T.BoxGeometry(.025,.56,.07),IR,mat(sx*.54,.64,sz,0,0,-sx*fl));}
 for(const sz of [-1,1]){add(new T.BoxGeometry(1.0,.58,.06),WC,mat(0,.64,sz*.68,sz*fl,0,0));
  add(new T.BoxGeometry(1.14,.06,.08),IR,mat(0,.95,sz*(.71+.3*fl),sz*fl,0,0));
  add(new T.BoxGeometry(.18,.08,.14),IR,mat(0,.42,sz*.8));}
 for(const sx of [-1,1])for(const sz of [-1,1])add(new T.BoxGeometry(.07,.6,.07),IR,mat(sx*.53,.65,sz*.7));
 for(const sx of [-.28,.28])add(new T.BoxGeometry(.08,.1,1.3),IR,mat(sx,.28,0));
 for(const sz of [-.42,.42]){add(new T.CylinderGeometry(.03,.03,1.12,6),IR,mat(0,.2,sz,0,0,PI/2));
  for(const sx of [-.56,.56]){add(new T.TorusGeometry(.18,.035,5,14),'#2a2a30',mat(sx,.2,sz,0,PI/2,0));add(new T.CylinderGeometry(.05,.05,.09,8),IR,mat(sx,.2,sz,0,0,PI/2));
   for(let k=0;k<4;k++)add(new T.BoxGeometry(.025,.34,.025),IR,mat(sx,.2,sz,k*PI/4,0,0));}}
 if(load){const v=new T.Vector3();for(let k=0;k<6;k++){v.set((R()-.5)*.6,.44,(R()-.5)*.9).applyMatrix4(m0);rock(B,R,v.x,v.y,v.z,.13+R()*.08,1,.7,1,'#6c7480',null,0,0);}
  if(Bc)for(let k=0;k<5;k++){v.set((R()-.5)*.55,.42,(R()-.5)*.85).applyMatrix4(m0);crystal(Bc,v.x,v.y,v.z,(R()-.5)*.6,1,(R()-.5)*.6,.3+R()*.3,.06+R()*.04);}}}
function rails(B,z0,z1,yAt,step,x){x=x||0;const pts=[];for(let z=z0;z<=z1+1e-6;z+=step)pts.push([z,yAt(z)]);
 for(const [z,y] of pts)box(B,1.25,.08,.2,'#4a3322',mat(x,y+.04,z,0,(hash(z,1,2)-.5)*.08));
 for(const sx of [-.36,.36])for(let i=0;i<pts.length-1;i++){const [za,ya]=pts[i],[zb,yb]=pts[i+1];log(B,[x+sx,ya+.1,za-.02],[x+sx,yb+.1,zb+.02],.04,'#6a6e76',4);}}
function crate(B,x,y,z,sz,ry){box(B,sz,sz,sz,'#9a6a3a',mat(x,y+sz/2,z,0,ry));for(const k of [-1,1])box(B,sz*1.02,sz*.12,sz*1.02,'#6a4526',mat(x,y+sz/2+k*sz*.42,z,0,ry));
 box(B,sz*1.03,sz*.1,sz*.1,'#6a4526',mat(x,y+sz/2,z,0,ry,PI/4));}
function barrel(B,x,y,z){const bg=new T.CylinderGeometry(.36,.36,.9,10,4),bp=bg.attributes.position;
 for(let i=0;i<bp.count;i++){const k=1+.12*Math.cos(bp.getY(i)/.45*PI/2);bp.setX(i,bp.getX(i)*k);bp.setZ(i,bp.getZ(i)*k);}
 B.add(bg,facet(new T.Color('#8a5a32')),mat(x,y+.45,z));for(const k of [-.28,.28])B.add(new T.TorusGeometry(.385,.025,4,12),'#3d3d45',mat(x,y+.45+k,z,PI/2));}

/* ---------- Interface: aviso de interação e mensagens ---------- */
let ui=null;
function getUI(){if(ui)return ui;const css=document.createElement('style');
 css.textContent='#minaInteract{position:fixed;left:50%;bottom:160px;transform:translateX(-50%);z-index:46;display:none;font:600 14px system-ui,Segoe UI,sans-serif;color:#fff8e6;background:rgba(24,22,34,.86);border:1px solid #9fd8ff;border-radius:12px;padding:10px 16px;cursor:pointer;pointer-events:auto}'+
 '#minaToast{position:fixed;left:50%;top:84px;transform:translateX(-50%);z-index:47;display:none;font:600 15px system-ui,Segoe UI,sans-serif;color:#fff3cf;background:rgba(30,22,12,.9);border:1px solid #e8c56a;border-radius:12px;padding:12px 18px;text-align:center;pointer-events:none;max-width:80vw}'+
 // site v90: o mural aberto num pergaminho — a pintura grande, o título e o trecho da história (toque/clique fecha)
 '#minaLore{position:fixed;inset:0;z-index:60;display:none;align-items:center;justify-content:center;background:rgba(6,5,4,.62);cursor:pointer;pointer-events:auto;touch-action:none}#minaLore.on{display:flex}'+
 '#minaLore .pg{box-sizing:border-box;width:min(94vw,1000px);max-height:94vh;display:flex;flex-direction:column;gap:10px;padding:14px 16px 12px;background:linear-gradient(#f2e6c8,#dfca98);border:2px solid #8a6a3a;border-radius:10px;box-shadow:0 12px 44px rgba(0,0,0,.65);color:#3a2a14;font:16px Georgia,"Times New Roman",serif;overflow:hidden}'+
 '#minaLore canvas{display:block;width:100%;height:auto;border:2px solid #6a5030;border-radius:3px;box-sizing:border-box}'+
 '#minaLore .col{display:flex;flex-direction:column;gap:6px}#minaLore h3{margin:0;font:700 21px Georgia,"Times New Roman",serif;color:#5a3a12;text-align:center}'+
 '#minaLore .tx{line-height:1.45;text-align:center}#minaLore .ft{font:12px system-ui,Segoe UI,sans-serif;opacity:.72;text-align:center}'+
 '@media (orientation:landscape) and (max-height:560px){#minaLore .pg{flex-direction:row;align-items:center;width:96vw;padding:10px 12px;gap:12px}#minaLore .cv{flex:0 0 60%}#minaLore .col{flex:1;min-width:0}#minaLore h3{font-size:17px}#minaLore .tx{font-size:14px;line-height:1.35}}';
 document.head.appendChild(css);const b=document.createElement('button');b.id='minaInteract';b.type='button';document.body.appendChild(b);
 const t=document.createElement('div');t.id='minaToast';document.body.appendChild(t);let tt=0;
 const lo=document.createElement('div');lo.id='minaLore';lo.innerHTML='<div class="pg"><div class="cv"></div><div class="col"><h3></h3><div class="tx"></div><div class="ft"></div></div></div>';document.body.appendChild(lo);
 for(const ev of ['pointerdown','pointerup','touchstart','touchend','mousedown','mouseup','wheel'])lo.addEventListener(ev,e=>e.stopPropagation());
 ui={b,show(msg){t.innerHTML=msg;t.style.display='block';clearTimeout(tt);tt=setTimeout(()=>t.style.display='none',4200);},loreQ:null,
  lore(q){const cv=q.m.big||(q.m.big=q.m.paintBig()),box=lo.querySelector('.cv');box.textContent='';box.appendChild(cv);
   lo.querySelector('h3').textContent=ROMAN[q.ch]+' · '+HIST[q.ch].t;lo.querySelector('.tx').textContent=HIST[q.ch].x;
   lo.querySelector('.ft').textContent='Mural '+(q.ch+1)+' de 6 · '+(mobile?'toque para fechar':'clique ou [E] para fechar');lo.classList.add('on');ui.loreQ=q;b.style.display='none';},
  closeLore(){lo.classList.remove('on');ui.loreQ=null;}};
 lo.addEventListener('click',e=>{e.stopPropagation();ui.closeLore();});
 addEventListener('keydown',e=>{if(e.key==='Escape'&&ui.loreQ)ui.closeLore();});
 return ui;}

/* ================= Ruínas: pedra lavrada, murais e a história das sete ilhas ================= */
// Cores da pedra de cada ruína (estilo do site): 0 arenito quente (Leste) · 1 calcário claro (Estrada) ·
// 2 pedra verde-acinzentada (Oeste) · 3 ardósia azulada (Antiga). w parede, f piso, c teto (antes do L22).
const RPAL=[{w:[.72,.62,.5],f:[.6,.53,.44],c:[.52,.46,.39]},{w:[.74,.72,.66],f:[.6,.58,.54],c:[.55,.53,.5]},
 {w:[.6,.64,.6],f:[.5,.53,.5],c:[.45,.48,.46]},{w:[.55,.58,.67],f:[.46,.49,.56],c:[.41,.43,.5]}];
const ROMAN=['I','II','III','IV','V','VI'];
// Textos dos murais (legenda pintada c e texto lido no jogo x). Editar aqui muda o site e, na próxima exportação, o Godot.
const HIST=[
 {t:'O mundo inteiro',c:'ANTES, AS TERRAS ERAM UMA SÓ',x:'Antes das fendas, as terras eram uma só. Rios corriam de ponta a ponta e as aldeias viviam sob o mesmo sol.'},
 {t:'As fendas',c:'O MUNDO SE ABRIU EM FENDAS',x:'Num dia sem aviso, o chão se rasgou. Das fendas subiu uma névoa roxa que não pertencia a este mundo.'},
 {t:'A corrupção',c:'A NÉVOA ROXA CORROMPEU A TERRA',x:'Onde a névoa tocava, a terra secava e as árvores morriam. Criaturas de sombra nasceram dela, e o povo fugiu.'},
 {t:'O mago e as orbes',c:'O MAGO DESPERTOU AS ORBES',x:'Um mago reuniu as orbes, pedras que guardavam o poder do mundo, e despertou a luz de cada uma delas.'},
 {t:'A ascensão',c:'SETE TERRAS SUBIRAM AOS CÉUS',x:'Com o poder das orbes, o mago arrancou sete pedaços de terra ainda puros e os ergueu aos céus.'},
 {t:'As sete ilhas',c:'AS SETE ILHAS, ACIMA DAS NUVENS',x:'Acima das nuvens, as sete ilhas flutuam até hoje. Lá embaixo, as fendas ainda pulsam, à espera.'}];
const ORBC=['#ffb056','#7fd6ff','#c8dcff','#9dff5a','#d3a2ff','#8fe07a','#ff7aa8','#b58cff','#f3f0ff'];   // as 9 esferas de poder (esferas-fbx.js)
const hexA=(h,a)=>{const n=parseInt(h.slice(1),16);return 'rgba('+(n>>16&255)+','+(n>>8&255)+','+(n&255)+','+a+')';};
// Paletas dos murais: 0 afresco quente · 1 mosaico · 2 relevo (desenha com a 0 e vira pedra) · 3 azul e ouro
const MPAL=[
 {plaster:'#e6d6b4',sky1:'#f1e4c4',sky2:'#d7c497',sun:'#de9f3a',hill:'#86a062',hill2:'#6f8c55',ground:'#b2a463',ground2:'#9a8f52',river:'#4f8aa2',riverL:'#bcd8d8',tree:'#5f8446',tree2:'#476b37',trunk:'#6b4a2e',house:'#ead7b0',roof:'#b5523b',skin:'#c98a5a',cloth1:'#b5523b',cloth2:'#3f7f9c',cloth3:'#d9a441',ol:'#3a2a1e',crack:'#24142c',purple:'#8f52c4',mist:'#c08ae6',dsky1:'#5e3656',dsky2:'#b66a48',dead:'#9a8862',dead2:'#5e4c38',rock:'#9b8a70',rock2:'#76674f',cloud:'#f6efdc',cloudS:'#cdbf9f',night1:'#2e3b5a',night2:'#5a5878',star:'#f4e6ae',gold:'#d9a441',robe:'#2f5578',robe2:'#213d5a',beam:'#fff1bf',band:'#9c3f2e',bandL:'#efe3c6'},
 {plaster:'#d9d2c4',sky1:'#8fc1df',sky2:'#d9ecf2',sun:'#f2b538',hill:'#5ea463',hill2:'#3e8a50',ground:'#c0a25e',ground2:'#a08648',river:'#2c6cb8',riverL:'#cfe6f6',tree:'#3f9452',tree2:'#2b7040',trunk:'#7a4a2a',house:'#f3e8d0',roof:'#cc4e2c',skin:'#e2a272',cloth1:'#c83e2c',cloth2:'#2c5cb8',cloth3:'#f2b538',ol:'#1e1a18',crack:'#180c22',purple:'#9a3fd4',mist:'#c784f2',dsky1:'#43204e',dsky2:'#c4502e',dead:'#a48a60',dead2:'#6e5a40',rock:'#ab9a80',rock2:'#7a6a56',cloud:'#ffffff',cloudS:'#c4d4e6',night1:'#18254e',night2:'#38386e',star:'#fff0a0',gold:'#f2c040',robe:'#2846b0',robe2:'#1a2a70',beam:'#fff5c8',band:'#1f3f8a',bandL:'#f4efe4'},
 null,
 {plaster:'#1c2a4e',sky1:'#22325c',sky2:'#34497a',sun:'#ecc25e',hill:'#3a5078',hill2:'#2e4268',ground:'#2c3858',ground2:'#243050',river:'#5a8ad0',riverL:'#b8d4f0',tree:'#3d6e80',tree2:'#2e5666',trunk:'#9a7440',house:'#d6be7c',roof:'#b08a40',skin:'#dcb484',cloth1:'#c8a040',cloth2:'#6a92d0',cloth3:'#ecd896',ol:'#e2c16e',crack:'#0c0716',purple:'#a462e6',mist:'#9a78dc',dsky1:'#170f2e',dsky2:'#43204c',dead:'#52526a',dead2:'#3c3c52',rock:'#5c6280',rock2:'#464c66',cloud:'#dde0f2',cloudS:'#8c94bc',night1:'#0e172e',night2:'#1f2a52',star:'#f2da84',gold:'#f2c862',robe:'#e2c16e',robe2:'#b48e3e',beam:'#fff1c4',band:'#b8913e',bandL:'#1a2546'}];
const PEDRA={band:'#8f897a',bandL:'#d8d1be',ol:'#4a453c',plaster:'#b9b3a0'};
// Ferramentas de desenho (coordenadas da cena: u,v de 0 a 1 dentro da caixa b; U = altura da cena em pixels)
function muralKit(g,b,p,R,lw){
 const X=u=>b.x+u*b.w,Y=v=>b.y+v*b.h,U=b.h,ol=p.ol;
 const path=(pts,close)=>{g.beginPath();pts.forEach((q,i)=>i?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1]));if(close)g.closePath();};
 const fillS=(fill,stroke,w)=>{if(fill){g.fillStyle=fill;g.fill();}if(stroke){g.strokeStyle=stroke;g.lineWidth=w||lw;g.stroke();}};
 const K={g,b,p,R,X,Y,U,lw,ol};
 K.poly=(pts,fill,stroke,w)=>{path(pts,true);fillS(fill,stroke,w);};
 K.circ=(x,y,r,fill,stroke,w)=>{g.beginPath();g.arc(x,y,Math.max(.2,r),0,TAU);fillS(fill,stroke,w);};
 K.line=(pts,stroke,w)=>{path(pts,false);g.strokeStyle=stroke;g.lineWidth=w||lw;g.stroke();};
 K.glow=(x,y,r,c,a)=>{const gr=g.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,hexA(c,a));gr.addColorStop(1,hexA(c,0));g.fillStyle=gr;g.fillRect(x-r,y-r,2*r,2*r);};
 K.sky=(c1,c2,v)=>{const yb=Y(v),gr=g.createLinearGradient(0,b.y,0,yb);gr.addColorStop(0,c1);gr.addColorStop(1,c2);g.fillStyle=gr;g.fillRect(b.x,b.y,b.w,yb-b.y+2);
  for(let i=1;i<5;i+=2){g.fillStyle='rgba(255,255,255,.045)';g.fillRect(b.x,b.y+(yb-b.y)*i/5,b.w,(yb-b.y)/5);}};
 K.ground=(v,c)=>{g.fillStyle=c;g.fillRect(b.x,Y(v),b.w,b.y+b.h-Y(v)+2);};
 K.hills=(v,amp,c,sd)=>{const pts=[[X(-.02),Y(1.05)]];for(let u=-.02;u<=1.021;u+=.01)pts.push([X(u),Y(v)-amp*U*(.55*Math.sin(u*6.3+sd)+.3*Math.sin(u*13.7+sd*2.1)+.15*Math.sin(u*29+sd*3.3))]);pts.push([X(1.02),Y(1.05)]);K.poly(pts,c,ol);};
 K.sun=(x,y,r,c)=>{K.glow(x,y,r*3.2,c,.35);for(let i=0;i<16;i++){const a=i/16*TAU,l=r*(i%2?1.45:1.85),w=.11;K.poly([[x+Math.cos(a-w)*r*1.12,y+Math.sin(a-w)*r*1.12],[x+Math.cos(a)*l,y+Math.sin(a)*l],[x+Math.cos(a+w)*r*1.12,y+Math.sin(a+w)*r*1.12]],c,ol,lw*.7);}K.circ(x,y,r,c,ol);};
 K.tree=(x,y,s)=>{K.poly([[x-.05*s,y],[x-.035*s,y-.5*s],[x+.035*s,y-.5*s],[x+.05*s,y]],p.trunk,ol);for(const [dx,dy,r,c] of [[-.2,-.58,.25,p.tree2],[.22,-.6,.27,p.tree2],[0,-.78,.33,p.tree]])K.circ(x+dx*s,y+dy*s,r*s,c,ol);
  g.beginPath();g.arc(x-.06*s,y-.84*s,.16*s,PI*1.1,PI*1.65);g.strokeStyle='rgba(255,255,255,.35)';g.lineWidth=lw;g.stroke();};
 K.dead=(x,y,s)=>{const br=(x0,y0,a,l,d)=>{const x1=x0+Math.cos(a)*l,y1=y0+Math.sin(a)*l;K.line([[x0,y0],[x1,y1]],p.dead2,lw*(.8+d*1.1));if(d>0)for(const k of [-1,1])br(x1,y1,a+k*(.35+R()*.4),l*(.55+R()*.2),d-1);};br(x,y,-PI/2+(R()-.5)*.3,.42*s,3);};
 K.house=(x,y,s,tilt)=>{g.save();g.translate(x,y);g.rotate(tilt||0);K.poly([[-.42*s,0],[-.42*s,-.6*s],[.42*s,-.6*s],[.42*s,0]],p.house,ol);K.poly([[-.56*s,-.58*s],[0,-1.02*s],[.56*s,-.58*s]],p.roof,ol);
  K.poly([[-.1*s,0],[-.1*s,-.3*s],[.1*s,-.3*s],[.1*s,0]],ol);K.poly([[.2*s,-.44*s],[.2*s,-.3*s],[.32*s,-.3*s],[.32*s,-.44*s]],ol);g.restore();};
 K.person=(x,y,s,pose,cl,flip)=>{g.save();g.translate(x,y);if(flip)g.scale(-1,1);const W2=lw*1.3;
  let legs=[[[-.06,-.34],[-.1,0]],[[.06,-.34],[.1,0]]],arms=[[[-.11,-.72],[-.2,-.42]],[[.11,-.72],[.2,-.42]]];
  if(pose==='up')arms=[[[-.11,-.72],[-.22,-1.1]],[[.11,-.72],[.22,-1.1]]];
  else if(pose==='run'){legs=[[[-.04,-.34],[-.26,-.04]],[[.06,-.34],[.2,0]]];arms=[[[-.1,-.72],[-.3,-.55]],[[.1,-.72],[.28,-.9]]];g.rotate(.18);}
  else if(pose==='work')arms=[[[-.11,-.72],[.15,-.5]],[[.11,-.72],[.3,-.62]]];
  else if(pose==='kneel'){g.translate(0,.22*s);legs=[[[-.06,-.34],[.18,-.2]],[[.18,-.2],[.22,-.02]]];arms=[[[-.11,-.72],[-.05,-1.02]],[[.11,-.72],[.13,-1.06]]];}
  else if(pose==='fall')g.rotate(1.15);
  const S2=q=>[q[0]*s,q[1]*s];
  for(const l of legs)K.line(l.map(S2),ol,W2*1.5);
  K.poly([[-.11,-.74],[.11,-.74],[.18,-.32],[-.18,-.32]].map(S2),cl,ol);
  for(const a of arms){K.line(a.map(S2),ol,W2*1.7);K.line(a.map(S2),p.skin,W2*.75);}
  K.circ(0,-.9*s,.11*s,p.skin,ol);g.beginPath();g.arc(0,-.9*s,.11*s,PI*1.05,TAU-.05);g.fillStyle=ol;g.fill();
  g.restore();};
 K.mage=(x,y,s)=>{K.glow(x,y-.7*s,.8*s,p.beam,.45);
  K.poly([[x-.33*s,y],[x+.33*s,y],[x+.15*s,y-.46*s],[x+.18*s,y-.74*s],[x-.18*s,y-.74*s],[x-.15*s,y-.46*s]],p.robe,ol);
  for(let i=0;i<10;i++){const v=.06+R()*.6;K.circ(x+(R()-.5)*(.5-.4*v)*s,y-v*s,.012*s+.3,p.gold,null);}
  K.line([[x,y-.72*s],[x,y]],p.robe2,lw);K.line([[x-.15*s,y-.46*s],[x+.15*s,y-.46*s]],p.gold,lw*1.2);
  for(const k of [-1,1]){K.poly([[x+k*.15*s,y-.72*s],[x+k*.21*s,y-.66*s],[x+k*.31*s,y-1.02*s],[x+k*.19*s,y-1.09*s]],p.robe2,ol);K.circ(x+k*.24*s,y-1.1*s,.035*s,p.skin,ol);}
  K.poly([[x-.14*s,y-.72*s],[x-.13*s,y-.92*s],[x-.03*s,y-1.08*s],[x+.07*s,y-1.03*s],[x+.13*s,y-.9*s],[x+.14*s,y-.72*s]],p.robe2,ol);
  g.beginPath();g.ellipse(x,y-.85*s,.062*s,.078*s,0,0,TAU);g.fillStyle=p.crack;g.fill();
  K.circ(x-.022*s,y-.86*s,.009*s+.3,p.beam,null);K.circ(x+.022*s,y-.86*s,.009*s+.3,p.beam,null);};
 K.orb=(x,y,r,c)=>{K.glow(x,y,r*3.3,c,.55);K.circ(x,y,r,c,ol,lw*.8);K.circ(x-.32*r,y-.32*r,.3*r,'rgba(255,255,255,.75)',null);};
 K.jag=(x0,y0,x1,y1,n,amp)=>{const pts=[];for(let i=0;i<=n;i++){const t=i/n,j=i&&i<n?(R()-.5)*2*amp:0;pts.push([x0+(x1-x0)*t+j,y0+(y1-y0)*t+(R()-.5)*amp*.3]);}return pts;};
 K.crack=(pts,w)=>{const A=[],B2=[];for(let i=0;i<pts.length;i++){const a=pts[Math.max(0,i-1)],c=pts[Math.min(pts.length-1,i+1)],dx=c[0]-a[0],dy=c[1]-a[1],l=Math.hypot(dx,dy)||1,nx=-dy/l,ny=dx/l,ww=w*(1-i/(pts.length-1)*.92)*(.7+R()*.6);
   A.push([pts[i][0]+nx*ww,pts[i][1]+ny*ww]);B2.push([pts[i][0]-nx*ww,pts[i][1]-ny*ww]);}
  const P2=A.concat(B2.reverse());g.save();g.shadowColor=p.purple;g.shadowBlur=lw*9;K.poly(P2,p.crack,p.purple,lw*1.6);g.restore();K.poly(P2,p.crack,null);
  K.line(pts.map(q=>[q[0]+(R()-.5)*w*.2,q[1]]),hexA(p.mist,.85),lw*.9);};
 K.mist=(x,y,r,a)=>K.glow(x,y,r,p.mist,a);
 K.beast=(x,y,s,flip)=>{g.save();g.translate(x,y);if(flip)g.scale(-1,1);const S2=q=>[q[0]*s,q[1]*s],dark='#160c1e';
  const body=[[-.55,-.3],[-.4,-.45],[-.15,-.62],[.12,-.58],[.3,-.66],[.46,-.6],[.56,-.48],[.46,-.42],[.36,-.38],[.32,-.2],[.36,0],[.26,0],[.2,-.18],[-.12,-.2],[-.22,0],[-.32,0],[-.34,-.2],[-.5,-.22],[-.72,-.36]].map(S2);
  g.save();g.shadowColor=p.purple;g.shadowBlur=lw*6;K.poly(body,dark,p.purple,lw*1.2);g.restore();
  for(let i=0;i<5;i++){const u=-.3+i*.12;K.poly([[u,-(.56+.02*i)],[u+.05,-(.79+.03*(i%2))],[u+.1,-(.58+.02*i)]].map(S2),dark,p.purple,lw*.8);}
  g.save();g.shadowColor=p.mist;g.shadowBlur=lw*6;K.circ(.42*s,-.55*s,.035*s,'#f2d0ff',null);K.circ(.5*s,-.53*s,.03*s,'#f2d0ff',null);g.restore();g.restore();};
 K.thorn=(x,y,s)=>{for(const [dx,h,w,a] of [[0,1,.16,0],[-.14,.6,.12,-.35],[.15,.7,.12,.3]]){g.save();g.translate(x+dx*s,y);g.rotate(a);K.poly([[-w*s/2,0],[0,-h*s],[w*s/2,0]],p.purple,ol);K.poly([[0,0],[0,-h*s],[w*s/2,0]],'rgba(255,255,255,.2)',null);g.restore();}};
 K.island=(x,y,w,f)=>{const t=w*.09,d=w*(.55+R()*.25);
  K.poly([[x-w*.5,y],[x-w*.42,y+d*.28],[x-w*.3,y+d*.42],[x-w*.18,y+d*.7],[x-w*.04,y+d],[x+w*.08,y+d*.78],[x+w*.2,y+d*.55],[x+w*.36,y+d*.38],[x+w*.48,y+d*.16],[x+w*.5,y]],p.rock,ol);
  for(let i=1;i<4;i++){const yy=y+d*i*.2;K.line([[x-w*(.45-i*.08),yy],[x+w*(.45-i*.07),yy+d*.03]],p.rock2,lw*.8);}
  for(let i=0;i<4;i++){const u=x+(R()-.5)*w*.6,v=y+d*(.3+R()*.4);K.line([[u,v],[u+(R()-.5)*w*.05,v+d*(.25+R()*.3)]],p.trunk,lw*.8);}
  if(f.wf){const u=x+w*.36;K.poly([[u,y-t],[u+w*.06,y-t],[u+w*.09,y+d*1.25],[u-w*.02,y+d*1.25]],hexA(p.river,.85),null);K.glow(u+w*.03,y+d*1.25,w*.13,p.riverL,.55);}
  K.poly([[x-w*.5,y],[x-w*.46,y-t],[x+w*.46,y-t*1.1],[x+w*.5,y]],p.ground2,ol);
  K.poly([[x-w*.5,y-t*.6],[x-w*.47,y-t*1.6],[x-w*.2,y-t*2.1],[x+w*.15,y-t*2.05],[x+w*.47,y-t*1.7],[x+w*.5,y-t*.6]],p.hill,ol);
  const top=y-t*1.9;
  if(f.tree)K.tree(x-w*.2,top+t*.4,w*.42);
  if(f.house)K.house(x+w*.14,top+t*.35,w*.2,0);
  if(f.tower){K.poly([[x+w*.0,top+t*.4],[x+w*.0,top-w*.42],[x+w*.11,top-w*.42],[x+w*.11,top+t*.4]],p.house,ol);K.poly([[x-.03*w,top-w*.42],[x+w*.055,top-w*.62],[x+w*.14,top-w*.42]],p.roof,ol);}
  if(f.orb)K.orb(x,top-w*(f.tower?.75:.3),w*.045,f.orb);};
 K.clouds=(v,amp)=>{const yb=Y(v);g.fillStyle=p.cloudS;g.fillRect(b.x,yb,b.w,b.y+b.h-yb+2);
  for(let u=-.04;u<1.06;u+=.05){const r=U*(.055+R()*.05),cx=X(u),cy=yb-r*.3+Math.sin(u*17)*U*amp;K.circ(cx,cy,r,p.cloud,ol,lw*.8);}
  g.fillStyle=p.cloud;g.fillRect(b.x,yb-U*.01,b.w,U*.05);
  for(let u=.03;u<1;u+=.1){g.beginPath();g.arc(X(u),yb+U*.07,U*.03,PI*.1,PI*1.6);g.strokeStyle=p.cloudS;g.lineWidth=lw;g.stroke();}};
 K.beam=(x0,y0,x1,y1,w0,w1,c,a)=>{const dx=x1-x0,dy=y1-y0,l=Math.hypot(dx,dy)||1,nx=-dy/l,ny=dx/l,gr=g.createLinearGradient(x0,y0,x1,y1);gr.addColorStop(0,hexA(c,a));gr.addColorStop(1,hexA(c,a*.12));
  g.beginPath();g.moveTo(x0+nx*w0,y0+ny*w0);g.lineTo(x1+nx*w1,y1+ny*w1);g.lineTo(x1-nx*w1,y1-ny*w1);g.lineTo(x0-nx*w0,y0-ny*w0);g.closePath();g.fillStyle=gr;g.fill();};
 K.birds=(x,y,s)=>K.line([[x-s,y-s*.4],[x-s*.4,y],[x,y-s*.35],[x+s*.4,y],[x+s,y-s*.4]],ol,lw*.9);
 K.stars=(n,vmax)=>{for(let i=0;i<n;i++){const x=X(R()),y=Y(R()*vmax),r=lw*(.6+R()*1.2);K.circ(x,y,r,p.star,null);if(R()<.25){K.line([[x-r*3,y],[x+r*3,y]],p.star,lw*.5);K.line([[x,y-r*3],[x,y+r*3]],p.star,lw*.5);}}};
 K.river=(pts,w0,w1)=>{const P=pts.map(q=>[X(q[0]),Y(q[1])]),A=[],B2=[];for(let i=0;i<P.length;i++){const a=P[Math.max(0,i-1)],c=P[Math.min(P.length-1,i+1)],dx=c[0]-a[0],dy=c[1]-a[1],l=Math.hypot(dx,dy)||1,nx=-dy/l,ny=dx/l,w=U*(w0+(w1-w0)*i/(P.length-1));A.push([P[i][0]+nx*w,P[i][1]+ny*w]);B2.push([P[i][0]-nx*w,P[i][1]-ny*w]);}
  K.poly(A.concat(B2.reverse()),p.river,ol);for(let i=1;i<P.length-1;i++){const w=U*(w0+(w1-w0)*i/(P.length-1))*.5;K.line([[P[i][0]-w,P[i][1]],[P[i][0]-w*.3,P[i][1]-w*.25],[P[i][0]+w*.3,P[i][1]],[P[i][0]+w,P[i][1]-w*.25]],p.riverL,lw*.9);}};
 return K;}
// As seis cenas (a ordem é a da descida: salão da entrada, vestíbulo, Salão B, Salão A, Salão C, sala do chefe)
const CENAS=[
 K=>{const {X,Y,U,R,p}=K;K.sky(p.sky1,p.sky2,.6);K.sun(X(.5),Y(.17),U*.08,p.sun);for(let i=0;i<6;i++)K.birds(X(.2+R()*.6),Y(.07+R()*.2),U*.022);
  K.hills(.47,.06,p.hill2,1.3);K.hills(.55,.05,p.hill,4.1);K.ground(.6,p.ground);
  for(let i=0;i<5;i++){const v=.64+i*.06;K.line([[X(.02),Y(v)],[X(.36),Y(v+.02)]],p.ground2,K.lw*1.2);K.line([[X(.66),Y(v+.01)],[X(.98),Y(v-.01)]],p.ground2,K.lw*1.2);}
  K.river([[.6,.55],[.54,.64],[.61,.74],[.47,.87],[.4,1.03]],.01,.085);
  for(let u=.03;u<.98;u+=.04+R()*.03){if(Math.abs(u-.57)<.05)continue;K.tree(X(u),Y(.575+R()*.03),U*(.07+R()*.035));}
  for(const [u,v,k] of [[.12,.73,1],[.18,.75,.9],[.24,.72,.85],[.79,.74,1],[.85,.76,.9],[.91,.73,.85]])K.house(X(u),Y(v),U*.1*k);
  K.tree(X(.04),Y(.99),U*.24);K.tree(X(.965),Y(.98),U*.26);
  K.person(X(.25),Y(.97),U*.22,'up',p.cloth1);K.person(X(.3),Y(.97),U*.16,'up',p.cloth3);K.person(X(.34),Y(.97),U*.2,'down',p.cloth2);
  K.person(X(.68),Y(.97),U*.21,'work',p.cloth2);K.person(X(.74),Y(.97),U*.2,'down',p.cloth1,true);},
 K=>{const {X,Y,U,R,p}=K;K.sky(p.dsky1,p.dsky2,.6);K.sun(X(.78),Y(.2),U*.06,'#c8583a');
  K.hills(.47,.06,p.hill2,1.3);K.hills(.55,.05,p.hill,4.1);K.ground(.6,p.ground);
  for(let u=.03;u<.98;u+=.05+R()*.03)K.tree(X(u),Y(.575+R()*.03),U*(.07+R()*.03));
  const cs=[K.jag(X(.5),Y(1.04),X(.43),Y(.6),9,U*.04),K.jag(X(.16),Y(1.04),X(.26),Y(.66),6,U*.03),K.jag(X(.86),Y(1.04),X(.76),Y(.63),6,U*.03)];
  for(const c of cs)for(let i=0;i<5;i++){const q=c[Math.floor(R()*(c.length-1))];K.mist(q[0],q[1]-U*(.05+R()*.25),U*(.08+R()*.1),.35);}
  K.crack(cs[0],U*.07);K.crack(cs[1],U*.045);K.crack(cs[2],U*.045);K.crack(K.jag(cs[0][3][0],cs[0][3][1],X(.6),Y(.7),4,U*.02),U*.025);
  K.house(X(.36),Y(.8),U*.12,-.35);K.house(X(.63),Y(.83),U*.11,.4);K.house(X(.08),Y(.76),U*.09,.1);
  K.person(X(.28),Y(.97),U*.2,'run',p.cloth1,true);K.person(X(.71),Y(.97),U*.2,'run',p.cloth2);K.person(X(.77),Y(.96),U*.15,'run',p.cloth3);K.person(X(.55),Y(.9),U*.17,'fall',p.cloth1);},
 K=>{const {X,Y,U,R,p}=K;K.sky(p.dsky1,p.night2,.62);K.circ(X(.18),Y(.18),U*.07,'#d8c8e0',K.ol);K.circ(X(.205),Y(.17),U*.062,p.dsky1,null);
  K.hills(.5,.05,p.dead2,2.2);K.ground(.58,p.dead);
  for(let i=0;i<9;i++)K.mist(X(R()),Y(.55+R()*.4),U*(.1+R()*.12),.3);
  for(const u of [.06,.14,.44,.52,.9])K.dead(X(u),Y(.62+R()*.05),U*(.26+R()*.1));
  for(const [u,v,s] of [[.22,.8,.16],[.36,.9,.2],[.62,.76,.14],[.05,.95,.18],[.48,1.0,.12]])K.thorn(X(u),Y(v),U*s);
  K.crack(K.jag(X(0),Y(.88),X(.5),Y(.75),7,U*.03),U*.03);
  for(const [u,v,s] of [[.12,.86,.2],[.27,.97,.26],[.4,.84,.18],[.07,.66,.14]])K.beast(X(u),Y(v),U*s);
  K.person(X(.68),Y(.97),U*.22,'run',p.cloth1);K.person(X(.75),Y(.95),U*.18,'run',p.cloth3);K.person(X(.82),Y(.97),U*.22,'run',p.cloth2);K.person(X(.9),Y(.93),U*.16,'run',p.cloth1);K.person(X(.6),Y(.96),U*.2,'fall',p.cloth2);},
 K=>{const {X,Y,U,R,p}=K;K.sky(p.night1,p.night2,.75);K.stars(70,.7);K.hills(.7,.04,p.hill2,2.7);K.ground(.76,p.ground2);
  K.crack(K.jag(X(.05),Y(1.03),X(.3),Y(.8),6,U*.02),U*.025);K.crack(K.jag(X(.97),Y(1.03),X(.72),Y(.82),6,U*.02),U*.025);
  const mx=X(.5),my=Y(.99),ms=U*.62,hy=my-1.12*ms,oP=i=>{const a=PI+(i+.5)/9*PI;return [mx+Math.cos(a)*U*.36,hy+U*.02+Math.sin(a)*U*.3];};
  for(let i=0;i<9;i++){const q=oP(i);K.beam(mx,hy,q[0],q[1],U*.004,U*.012,ORBC[i],.7);}
  K.mage(mx,my,ms);for(let i=0;i<9;i++){const q=oP(i);K.orb(q[0],q[1],U*.035,ORBC[i]);}
  for(const [u,f] of [[.14,0],[.21,0],[.28,0],[.72,1],[.79,1],[.86,1]])K.person(X(u),Y(.99),U*.2,'kneel',[p.cloth1,p.cloth2,p.cloth3][Math.floor(R()*3)],f);},
 K=>{const {X,Y,U,R,p}=K;K.sky(p.sky2,p.sun,.86);for(let i=0;i<7;i++)K.beam(X(.5),Y(.86),X(.08+i*.14),Y(.1),U*.01,U*.05,p.beam,.45);
  K.ground(.86,p.dead);K.crack(K.jag(X(0),Y(.95),X(.38),Y(.88),5,U*.015),U*.02);K.crack(K.jag(X(1),Y(.95),X(.62),Y(.9),5,U*.015),U*.02);
  [[.08,.42,.13],[.22,.22,.12],[.36,.5,.11],[.5,.14,.14],[.64,.46,.11],[.78,.24,.12],[.92,.5,.12]].forEach(([u,v,w],i)=>K.island(X(u),Y(v),U*w*2.1,{tree:i%2===0,house:i%3===1,tower:i===3,wf:i===5}));
  for(let i=0;i<24;i++){const u=R(),v=.55+R()*.3;K.poly([[X(u),Y(v)],[X(u)+U*.012,Y(v)+U*.008],[X(u)+U*.004,Y(v)+U*.02]],p.rock2,null);}
  const mx=X(.5),my=Y(.98),ms=U*.2;K.mage(mx,my,ms);K.orb(mx,my-1.2*ms,U*.03,p.beam);
  for(let i=0;i<9;i++){const a=i/9*TAU;K.orb(mx+Math.cos(a)*U*.09,my-1.2*ms+Math.sin(a)*U*.05,U*.012,ORBC[i]);}},
 K=>{const {X,Y,U,R,p}=K;K.sky(p.sky1,p.sky2,.8);K.sun(X(.9),Y(.14),U*.07,p.sun);for(let i=0;i<7;i++)K.birds(X(.1+R()*.8),Y(.05+R()*.15),U*.02);
  K.ground(.86,'#2a1c30');for(let i=0;i<5;i++)K.crack(K.jag(X(R()),Y(1.03),X(R()),Y(.9),4,U*.01),U*.012);
  K.clouds(.8,.012);
  [[.07,.5,.11],[.2,.3,.12],[.34,.56,.1],[.5,.22,.15],[.66,.55,.1],[.8,.33,.12],[.94,.52,.1]].forEach(([u,v,w],i)=>K.island(X(u),Y(v),U*w*2.2,{tree:i!==3,house:i%2===1,tower:i===3,wf:i===1||i===5,orb:ORBC[(i*4)%9]}));}];
function muralBorda(g,W,H,bw,p,lw){
 g.fillStyle=p.band;g.fillRect(0,0,W,bw);g.fillRect(0,H-bw,W,bw);g.fillRect(0,0,bw,H);g.fillRect(W-bw,0,bw,H);
 g.strokeStyle=p.bandL;g.lineWidth=Math.max(1,bw*.12);g.lineCap='square';const m=bw*.62,step=m*1.7;
 for(const y0 of [bw*.19,H-bw*.81]){for(let x=bw*.9;x<W-bw-step;x+=step){g.beginPath();g.moveTo(x,y0+m);g.lineTo(x,y0);g.lineTo(x+m,y0);g.lineTo(x+m,y0+m*.62);g.lineTo(x+m*.4,y0+m*.62);g.lineTo(x+m*.4,y0+m*.3);g.stroke();g.beginPath();g.moveTo(x,y0+m);g.lineTo(x+step,y0+m);g.stroke();}}
 g.fillStyle=p.bandL;for(const x0 of [bw*.5,W-bw*.5])for(let y=bw*1.5;y<H-bw*1.2;y+=bw*1.2){g.beginPath();g.moveTo(x0,y-bw*.33);g.lineTo(x0+bw*.28,y);g.lineTo(x0,y+bw*.33);g.lineTo(x0-bw*.28,y);g.closePath();g.fill();}
 g.lineCap='round';g.strokeStyle=p.ol;g.lineWidth=lw*1.2;g.strokeRect(bw,bw,W-2*bw,H-2*bw);g.strokeRect(bw*.08,bw*.08,W-bw*.16,H-bw*.16);}
function muralLegenda(g,W,H,bw,capH,p,ch,lw){
 const y0=H-bw-capH;g.fillStyle=p.band;g.fillRect(bw,y0,W-2*bw,capH);g.strokeStyle=p.ol;g.lineWidth=lw*1.2;g.beginPath();g.moveTo(bw,y0);g.lineTo(W-bw,y0);g.stroke();
 const txt=ROMAN[ch]+'  ·  '+HIST[ch].c;let fs=capH*.56;const F=()=>{g.font='700 '+fs.toFixed(1)+'px Georgia,"Times New Roman",serif';try{g.letterSpacing=(fs*.1).toFixed(1)+'px';}catch(e){}};F();
 while(g.measureText(txt).width>W-2*bw-capH&&fs>6){fs*=.93;F();}
 g.textAlign='center';g.textBaseline='middle';g.fillStyle='rgba(0,0,0,.4)';g.fillText(txt,W/2+fs*.05,y0+capH/2+fs*.07);g.fillStyle=p.bandL;g.fillText(txt,W/2,y0+capH/2);
 try{g.letterSpacing='0px';}catch(e){}}
function muralMosaico(g,b,R){const T0=Math.max(4,Math.round(b.w/115)),w=Math.round(b.w),h=Math.round(b.h),d=g.getImageData(b.x,b.y,w,h).data;
 g.fillStyle='#3a3630';g.fillRect(b.x,b.y,w,h);const gap=Math.max(1,T0*.16);
 for(let y=0;y<h;y+=T0){const off=(Math.floor(y/T0)%2)*T0*.5;for(let x=-off;x<w;x+=T0){const cx=Math.min(w-1,Math.max(0,Math.round(x+T0/2))),cy=Math.min(h-1,Math.round(y+T0/2)),k=(cy*w+cx)*4,j=.9+R()*.2;
  g.fillStyle='rgb('+Math.min(255,d[k]*j|0)+','+Math.min(255,d[k+1]*j|0)+','+Math.min(255,d[k+2]*j|0)+')';g.fillRect(b.x+x+gap/2+(R()-.5)*gap*.6,b.y+y+gap/2+(R()-.5)*gap*.6,T0-gap,T0-gap);}}}
function muralRelevo(g,b){const w=Math.round(b.w),h=Math.round(b.h),img=g.getImageData(b.x,b.y,w,h),d=img.data,L=new Float32Array(w*h),Hh=new Float32Array(w*h);
 for(let i=0;i<w*h;i++)L[i]=(d[i*4]*.3+d[i*4+1]*.59+d[i*4+2]*.11)/255;
 for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){const i=y*w+x;Hh[i]=(L[i]*4+L[i-1]+L[i+1]+L[i-w]+L[i+w])/8;}
 const st=[.73,.7,.64],mix=.3,amp=3.2*Math.max(1,w/900);
 for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){const i=y*w+x,k=Math.max(.45,Math.min(1.35,.92+(Hh[i-w-1]-Hh[i+w+1])*amp)),o=i*4;
  d[o]=Math.min(255,(st[0]*255*(1-mix)+d[o]*mix)*k);d[o+1]=Math.min(255,(st[1]*255*(1-mix)+d[o+1]*mix)*k);d[o+2]=Math.min(255,(st[2]*255*(1-mix)+d[o+2]*mix)*k);}
 g.putImageData(img,b.x,b.y);}
function muralVelho(g,W,H,R,st,b){
 let gr=g.createLinearGradient(0,0,0,H*.35);gr.addColorStop(0,'rgba(20,14,10,.3)');gr.addColorStop(1,'rgba(20,14,10,0)');g.fillStyle=gr;g.fillRect(0,0,W,H*.35);
 gr=g.createRadialGradient(W/2,H/2,Math.min(W,H)*.35,W/2,H/2,Math.max(W,H)*.62);gr.addColorStop(0,'rgba(0,0,0,0)');gr.addColorStop(1,'rgba(10,8,6,.36)');g.fillStyle=gr;g.fillRect(0,0,W,H);
 for(let i=0;i<5;i++){const x=R()*W,w=W*(.004+R()*.012),l=H*(.15+R()*.45);gr=g.createLinearGradient(0,0,0,l);gr.addColorStop(0,'rgba(40,32,24,.13)');gr.addColorStop(1,'rgba(40,32,24,0)');g.fillStyle=gr;g.fillRect(x,0,w,l);}
 const pl=st===3?'#39405a':st===2?'#c9c2ae':'#d8cbb0';
 // reboco caído: poucas manchas, só na cena (a legenda fica legível)
 if(st!==1)for(let i=0;i<5;i++){const cx=b.x+R()*b.w,cy=b.y+R()*b.h,r=H*(.01+R()*.028);g.beginPath();for(let k=0;k<10;k++){const a=k/10*TAU,rr=r*(.55+R()*.6);g.lineTo(cx+Math.cos(a)*rr*1.4,cy+Math.sin(a)*rr);}g.closePath();g.globalAlpha=.5;g.fillStyle=pl;g.fill();g.globalAlpha=1;}
 else for(let i=0;i<9;i++){const s=W/115*(1+R()*1.6);g.fillStyle='rgba(128,120,106,.92)';g.fillRect(b.x+R()*b.w,b.y+R()*b.h,s,s*(.6+R()*.8));}
 g.lineCap='round';for(let i=0;i<3;i++){let x=R()*W,y=R()<.5?0:R()*H,a=PI/2+(R()-.5)*1.6;g.beginPath();g.moveTo(x,y);for(let k=0;k<22;k++){a+=(R()-.5)*.7;x+=Math.cos(a)*H*.03;y+=Math.sin(a)*H*.03;g.lineTo(x,y);}g.strokeStyle='rgba(25,18,14,.55)';g.lineWidth=Math.max(1,H/300);g.stroke();}
 const img=g.getImageData(0,0,W,H),d=img.data;for(let i=0;i<d.length;i+=4){const n=(R()-.5)*16;d[i]=d[i]+n;d[i+1]=d[i+1]+n;d[i+2]=d[i+2]+n;}g.putImageData(img,0,0);}
// Mural pronto (canvas): cena, mosaico/relevo conforme o estilo, moldura pintada, legenda e envelhecimento.
function pintaMural(ch,st,W,H,seed){const cv=document.createElement('canvas');cv.width=W;cv.height=H;const g=cv.getContext('2d'),R=mkR(seed*131+ch*17+st*7+1),p=MPAL[st===2?0:st];
 const bw=Math.round(H*.06),capH=Math.round(H*.12),lw=Math.max(1,H/240),b={x:bw,y:bw,w:W-2*bw,h:H-2*bw-capH};
 g.lineJoin='round';g.lineCap='round';g.fillStyle=p.plaster;g.fillRect(0,0,W,H);
 g.save();g.beginPath();g.rect(b.x,b.y,b.w,b.h);g.clip();CENAS[ch](muralKit(g,b,p,R,lw));g.restore();
 if(st===1)muralMosaico(g,b,R);else if(st===2)muralRelevo(g,b);
 const pb=st===2?PEDRA:p;muralBorda(g,W,H,bw,pb,lw);muralLegenda(g,W,H,bw,capH,pb,ch,lw);muralVelho(g,W,H,R,st,b);return cv;}
// Selo das sete ilhas (medalhão do piso e relevos das paredes): orbe no meio, sete ilhas em volta, runas na borda.
function pintaSelo(st,S,seed){const cv=document.createElement('canvas');cv.width=cv.height=S;const g=cv.getContext('2d'),R=mkR(seed*7+3),p=MPAL[st===2?0:st],c=S/2,lw=Math.max(1,S/200);
 g.fillStyle=st===2?PEDRA.band:p.band;g.beginPath();g.arc(c,c,c*.985,0,TAU);g.fill();
 const inner=st===3?'#22325c':st===2?PEDRA.plaster:p.sky2;g.fillStyle=inner;g.beginPath();g.arc(c,c,c*.8,0,TAU);g.fill();
 g.strokeStyle=st===2?PEDRA.bandL:p.bandL;g.lineWidth=lw*1.3;
 for(let i=0;i<32;i++){const a=i/32*TAU,k=c*.05;g.save();g.translate(c+Math.cos(a)*c*.89,c+Math.sin(a)*c*.89);g.rotate(a+PI/2);g.beginPath();const t=i%4;
  if(t===0){g.moveTo(-k,-k);g.lineTo(0,k);g.lineTo(k,-k);}else if(t===1){g.moveTo(0,-k);g.lineTo(0,k);g.moveTo(-k*.7,0);g.lineTo(k*.7,-k*.5);}else if(t===2)g.arc(0,0,k*.7,0,PI*1.5);else{g.moveTo(-k,k);g.lineTo(-k,-k);g.lineTo(k,k);g.lineTo(k,-k);}g.stroke();g.restore();}
 const K=muralKit(g,{x:0,y:0,w:S,h:S},p,R,lw);
 for(let i=0;i<12;i++){const a=i/12*TAU;K.beam(c,c,c+Math.cos(a)*c*.78,c+Math.sin(a)*c*.78,S*.004,S*.02,p.beam,.5);}
 for(let i=0;i<7;i++){const a=-PI/2+i/7*TAU;K.island(c+Math.cos(a)*c*.55,c+Math.sin(a)*c*.55-S*.03,S*.15,{tree:true});}
 K.orb(c,c,S*.07,p.beam);
 g.strokeStyle=st===2?PEDRA.ol:p.ol;g.lineWidth=lw*1.6;for(const r of [.985,.8])g.beginPath(),g.arc(c,c,c*r,0,TAU),g.stroke();
 if(st===1)muralMosaico(g,{x:0,y:0,w:S,h:S},R);else if(st===2)muralRelevo(g,{x:0,y:0,w:S,h:S});
 g.globalCompositeOperation='destination-in';g.beginPath();g.arc(c,c,c*.995,0,TAU);g.fill();g.globalCompositeOperation='source-over';
 return cv;}
// Pedra lavrada (3,6 × 3,6 m sem emenda): fiadas de 45 cm com blocos de 0,55–1,3 m; lajes de 1,2 m no piso.
function ruinTex(){if(ruinTex.c)return ruinTex.c;const S=mobile?256:512,px=S/3.6,R=mkR(4242);
 const mk=()=>{const c=document.createElement('canvas');c.width=c.height=S;return c;};
 const fin=c=>{const d=c.getContext('2d').getImageData(0,0,S,S).data;let a=0;for(let i=0;i<d.length;i+=4)a+=Math.pow(d[i+1]/255,2.2);
  const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;t.userData={avg:a/(S*S)};return t;};
 const face=(g,x,y,w,h,tone,jt)=>{const draw=ox=>{const x0=x+ox+jt/2,y0=y+jt/2,w0=w-jt,h0=h-jt;if(w0<1||h0<1)return;const v=Math.round(tone*205);
   g.fillStyle='rgb('+v+','+Math.round(v*.98)+','+Math.round(v*.95)+')';g.fillRect(x0,y0,w0,h0);const e=Math.max(1,jt*.7);
   g.fillStyle='rgba(255,255,255,.13)';g.fillRect(x0,y0,w0,e);g.fillRect(x0,y0,e,h0);g.fillStyle='rgba(0,0,0,.2)';g.fillRect(x0,y0+h0-e,w0,e);g.fillRect(x0+w0-e,y0,e,h0);
   for(let k=0;k<w0*h0/(px*px)*70;k++){g.fillStyle=R()<.5?'rgba(0,0,0,.12)':'rgba(255,255,255,.08)';const s=1+R()*px*.03;g.fillRect(x0+R()*w0,y0+R()*h0,s,s);}
   if(R()<.35){const cx=R()<.5?x0:x0+w0,cy=R()<.5?y0:y0+h0,r=px*(.05+R()*.08);g.beginPath();g.moveTo(cx,cy);g.lineTo(cx+(cx===x0?r:-r),cy);g.lineTo(cx,cy+(cy===y0?r:-r));g.closePath();g.fillStyle='rgba(30,26,22,.55)';g.fill();}
   if(R()<.2){let a=R()*TAU,cx=x0+R()*w0,cy=y0+R()*h0;g.beginPath();g.moveTo(cx,cy);for(let k=0;k<6;k++){a+=(R()-.5)*1.2;cx+=Math.cos(a)*px*.08;cy+=Math.sin(a)*px*.08;g.lineTo(cx,cy);}g.strokeStyle='rgba(20,18,16,.45)';g.lineWidth=Math.max(1,px*.012);g.stroke();}};
  draw(0);if(x+w>S)draw(-S);};
 const side=mk(),gs=side.getContext('2d');gs.fillStyle='#504a43';gs.fillRect(0,0,S,S);const NC=8,ch=S/NC,jt=Math.max(1.5,px*.03);
 for(let k=0;k<NC;k++){const x=R()*S;let acc=0;while(acc<S-1){let l=(.55+R()*.75)*px;if(S-acc-l<.5*px)l=S-acc;face(gs,(x+acc)%S,k*ch,l,ch,.82+R()*.3,jt);acc+=l;}}
 const top=mk(),gt=top.getContext('2d');gt.fillStyle='#4a4640';gt.fillRect(0,0,S,S);const sl=S/3;
 for(let j=0;j<3;j++)for(let i=0;i<3;i++){const x=i*sl,y=j*sl,q=R();
  if(q<.3){face(gt,x,y,sl,sl/2,.8+R()*.3,jt*1.4);face(gt,x,y+sl/2,sl,sl/2,.8+R()*.3,jt*1.4);}else if(q<.55){face(gt,x,y,sl/2,sl,.8+R()*.3,jt*1.4);face(gt,x+sl/2,y,sl/2,sl,.8+R()*.3,jt*1.4);}else face(gt,x,y,sl,sl,.8+R()*.3,jt*1.4);}
 return ruinTex.c={side:fin(side),top:fin(top)};}
// Material das ruínas: triplanar no espaço da mina (alinhado com a grade, que gira com a mina): alvenaria nas
// paredes, lajes no piso e no teto; o.day = luz do dia vinda da boca (andar 0).
function ruinize(m,o){const prev=m.onBeforeCompile;m.onBeforeCompile=(sh,r)=>{if(prev)prev(sh,r);let vs=sh.vertexShader,fs=sh.fragmentShader;
  sh.uniforms.uSide={value:o.side};sh.uniforms.uTop={value:o.top};sh.uniforms.uSK={value:1/o.side.userData.avg};sh.uniforms.uTK={value:1/o.top.userData.avg};
  vs=vs.replace('#include <common>','#include <common>\nvarying vec3 vRP;varying vec3 vRN;').replace('#include <project_vertex>','#include <project_vertex>\nvRP=position;vRN=normal;');
  fs=fs.replace('#include <common>','#include <common>\nuniform sampler2D uSide;uniform sampler2D uTop;uniform float uSK;uniform float uTK;varying vec3 vRP;varying vec3 vRN;')
   .replace('#include <map_fragment>','#include <map_fragment>\n{vec3 n=normalize(vRN);vec3 bw=pow(abs(n),vec3(8.));bw/=bw.x+bw.y+bw.z+1e-4;const float S=.2777778;'+
    'vec3 tt=texture2D(uSide,vec2(vRP.z,vRP.y)*S).rgb*uSK*bw.x+texture2D(uTop,vRP.xz*S).rgb*uTK*bw.y+texture2D(uSide,vec2(vRP.x,vRP.y)*S).rgb*uSK*bw.z;diffuseColor.rgb*=tt;}');
  if(o.day){sh.uniforms.uDay=o.day;vs=vs.replace('#include <common>','#include <common>\nattribute float aDay;attribute vec3 aAlb;uniform vec3 uDay;').replace('#include <color_vertex>','#include <color_vertex>\nvColor.rgb+=aAlb*aDay*uDay;');}
  sh.vertexShader=vs;sh.fragmentShader=fs;};
 m.customProgramCacheKey=()=>'minaR'+(o.day?'D':'');m.needsUpdate=true;return m;}


/* ================= Construção ================= */
const dayK=(x,y,z,nx,ny,nz)=>{if(z<-17||y<-1.5)return 0;const dz=Math.max(0,PZ+.4-z);return (Math.exp(-dz/4.8)*.85+.15*Math.exp(-dz/14))*(Math.abs(x)<3?1:Math.max(.35,1-(Math.abs(x)-3)*.12))*(.4+.5*Math.max(0,nz)+.45*Math.max(0,ny));};
// Textura de rocha natural pintada: facetas (Voronoi), fendas entre elas, poros e manchas. Sem emenda.
function rockTexture(){const S=256,c=document.createElement('canvas');c.width=c.height=S;const g=c.getContext('2d'),img=g.createImageData(S,S),d=img.data,R=mkR(777);
 const vn=(G,seed)=>{const r=mkR(seed),grid=new Float32Array(G*G);for(let i=0;i<G*G;i++)grid[i]=r();const s1=t=>t*t*(3-2*t);
  return (x,y)=>{const fx=x/S*G,fy=y/S*G,ix=Math.floor(fx),iy=Math.floor(fy),u=s1(fx-ix),v=s1(fy-iy),i0=ix%G,i1=(ix+1)%G,j0=iy%G,j1=(iy+1)%G;
   const A=grid[j0*G+i0],B=grid[j0*G+i1],C=grid[j1*G+i0],D=grid[j1*G+i1];return A+(B-A)*u+(C-A)*v+(A-B-C+D)*u*v;};};
 const n1=vn(4,11),n2=vn(8,12),n3=vn(16,13),n4=vn(32,14),n5=vn(64,15);
 const N=46,pts=[];for(let i=0;i<N;i++)pts.push([R()*S,R()*S,R(),R()*TAU]);
 for(let y=0;y<S;y++)for(let x=0;x<S;x++){let f1=1e9,f2=1e9,id=0,id2=0,bx=0,by=0;
  for(let i=0;i<N;i++){const p=pts[i];for(let ox=-S;ox<=S;ox+=S)for(let oy=-S;oy<=S;oy+=S){const dx=x-p[0]-ox,dy=y-p[1]-oy,dd=dx*dx+dy*dy;
   if(dd<f1){f2=f1;id2=id;f1=dd;id=i;bx=dx;by=dy;}else if(dd<f2){f2=dd;id2=i;}}}
  const p=pts[id],e=Math.sqrt(f2)-Math.sqrt(f1),strong=((id*7+id2*13)%3)===0;
  const A=n1(x,y),B=n2(x,y);let v=.6+.24*A+.14*B+.09*n3(x,y)+.06*n4(x,y)+.05*n5(x,y);
  v*=.9+.14*p[2]+.08*Math.max(-1,Math.min(1,(bx*Math.cos(p[3])+by*Math.sin(p[3]))/26));
  if(e<1.3)v*=strong?.42:.84;else if(e<2.6)v*=strong?.72:.95;else if(e<3.8)v*=1.05;
  const q=R();if(q<.025)v*=.72;else if(q<.035)v*=1.18;
  let r=v*(146+22*(A-.5)),gg=v*144,bb=v*(142-18*(A-.5));
  if(B>.7&&n3(x,y)>.55){const m=Math.min(1,(B-.7)*4);r+=(-30)*m;gg+=10*m;bb+=(-30)*m;}
  const k=(y*S+x)*4;d[k]=Math.min(255,r);d[k+1]=Math.min(255,gg);d[k+2]=Math.min(255,bb);d[k+3]=255;}
 g.putImageData(img,0,0);
 g.lineCap='round';for(let k=0;k<7;k++){let x=R()*S,y=R()*S,ang=R()*TAU;g.strokeStyle='rgba(28,26,30,'+(.35+R()*.25)+')';g.lineWidth=.8+R()*.9;
  for(const ox of [0,-S,S])for(const oy of [0,-S,S]){}let px=x,py=y;g.beginPath();g.moveTo(px,py);for(let i=0;i<14;i++){ang+=(R()-.5)*.9;px+=Math.cos(ang)*5;py+=Math.sin(ang)*5;g.lineTo(px,py);}g.stroke();}
 const dd=g.getImageData(0,0,S,S).data;let acc=0;for(let i=0;i<dd.length;i+=4)acc+=Math.pow(dd[i+1]/255,2.2);
 const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;t.userData={avg:acc/(S*S)};return t;}
// Injeta textura triplanar (posição no mundo) e/ou luz do dia vinda da boca da mina.
function shaderize(m,o){const prev=m.onBeforeCompile;m.onBeforeCompile=(sh,r)=>{if(prev)prev(sh,r);
  let vs=sh.vertexShader,fs=sh.fragmentShader;
  if(o.tex){sh.uniforms.uRock={value:o.tex};sh.uniforms.uRockK={value:1/o.tex.userData.avg};
   vs=vs.replace('#include <common>','#include <common>\nvarying vec3 vTW;varying vec3 vTN;').replace('#include <project_vertex>','#include <project_vertex>\nvTW=(modelMatrix*vec4(position,1.)).xyz;vTN=normalize(mat3(modelMatrix)*normal);');
   fs=fs.replace('#include <common>','#include <common>\nuniform sampler2D uRock;uniform float uRockK;varying vec3 vTW;varying vec3 vTN;')
    .replace('#include <map_fragment>','#include <map_fragment>\n{vec3 bw=pow(abs(normalize(vTN)),vec3(4.));bw/=bw.x+bw.y+bw.z+1e-4;float S='+o.scale.toFixed(3)+';vec3 tt=texture2D(uRock,vTW.zy*S).rgb*bw.x+texture2D(uRock,vTW.xz*S).rgb*bw.y+texture2D(uRock,vTW.xy*S).rgb*bw.z;diffuseColor.rgb*=mix(vec3(1.),tt*uRockK,'+o.str.toFixed(2)+'*mix(1.,.38,smoothstep(.55,.92,normalize(vTN).y)));}');}
  if(o.day){sh.uniforms.uDay=o.day;vs=vs.replace('#include <common>','#include <common>\nattribute float aDay;attribute vec3 aAlb;uniform vec3 uDay;').replace('#include <color_vertex>','#include <color_vertex>\nvColor.rgb+=aAlb*aDay*uDay;');}
  sh.vertexShader=vs;sh.fragmentShader=fs;};
 m.customProgramCacheKey=()=>'mina'+(o.tex?'T'+o.scale:'')+(o.day?'D':'');m.needsUpdate=true;return m;}
function boot(){const api=window.arcanoWaterV1226,H=window.arcanoIslandHeight;
 if(!api||!api.scene||!H||!window.arcanoIsland){setTimeout(boot,400);return;}
 try{build(api,H);}catch(e){console.error('minas-cristal',e);}}
setTimeout(boot,800);

function build(api,H){
 const scene=api.scene,O=window.arcanoObstacles;
 const H0=(x,z)=>{bypass=true;const y=H(x,z);bypass=false;return y;};
 const exMat=new T.MeshStandardMaterial({vertexColors:true,roughness:.93,metalness:0});
 const domeMat=new T.MeshStandardMaterial({vertexColors:true,roughness:.96,metalness:0,flatShading:true});
 const inMat=new T.MeshBasicMaterial({vertexColors:true,fog:false});
 const RT=rockTexture(),dayU={value:new T.Color(0,0,0)};
 const rockMat=shaderize(new T.MeshBasicMaterial({vertexColors:true,fog:false,side:T.DoubleSide}),{tex:RT,scale:.22,str:.6}),rockDayMat=shaderize(new T.MeshBasicMaterial({vertexColors:true,fog:false,side:T.DoubleSide}),{tex:RT,scale:.22,str:.6,day:dayU});
 const propDayMat=shaderize(new T.MeshBasicMaterial({vertexColors:true,fog:false}),{day:dayU});
 const plantMat=new T.MeshBasicMaterial({vertexColors:true,fog:false,side:T.DoubleSide}),plantDayMat=shaderize(new T.MeshBasicMaterial({vertexColors:true,fog:false,side:T.DoubleSide}),{day:dayU});
 shaderize(domeMat,{tex:RT,scale:.16,str:1});
 // cristais: borda acesa, brilho que muda com o ângulo e uma névoa clara por dentro
 const crMat=new T.MeshBasicMaterial({name:'Cristal das minas',vertexColors:true,fog:false});
 crMat.onBeforeCompile=sh=>{sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 crN;varying vec3 crV;varying vec3 crP;').replace('#include <project_vertex>','#include <project_vertex>\ncrN=normalize(normalMatrix*normal);crV=-mvPosition.xyz;crP=position;');
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 crN;varying vec3 crV;varying vec3 crP;').replace('#include <color_fragment>',`#include <color_fragment>
 {vec3 n=normalize(crN),v=normalize(crV);float d=abs(dot(n,v)),rim=pow(1.-d,2.4);
  vec3 q=crP*2.6+v*1.7;float w=sin(q.x*2.1+sin(q.y*1.7))*sin(q.z*2.3+q.y)*.5+.5;
  float gl=pow(max(0.,dot(reflect(-v,n),normalize(vec3(.35,.8,.45)))),18.);
  diffuseColor.rgb=diffuseColor.rgb*(.80+.42*w)+diffuseColor.rgb*rim*.75+(diffuseColor.rgb*.6+.4)*gl*.55;}`);};crMat.customProgramCacheKey=()=>'cristal114';
 // site v90: pedra lavrada (textura de blocos no espaço da mina); paredes/pisos dos dois lados, peças só de frente
 const RTX=ruinTex(),RO={side:RTX.side,top:RTX.top},RD=Object.assign({day:dayU},RO);
 const ruinMat=ruinize(new T.MeshBasicMaterial({vertexColors:true,fog:false,side:T.DoubleSide}),RO),ruinDayMat=ruinize(new T.MeshBasicMaterial({vertexColors:true,fog:false,side:T.DoubleSide}),RD);
 const ruinPropMat=ruinize(new T.MeshBasicMaterial({vertexColors:true,fog:false}),RO),ruinPropDayMat=ruinize(new T.MeshBasicMaterial({vertexColors:true,fog:false}),RD);
 const glassIn=new T.MeshBasicMaterial({color:'#ffd690',fog:false}),flameMat=new T.MeshBasicMaterial({color:'#ffb347',fog:false});
 const glassEx=new T.MeshBasicMaterial({color:'#b89a64'});
 const haloTex=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),gr=g.createRadialGradient(32,32,0,32,32,32);
  gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(.25,'rgba(255,255,255,.5)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(0,0,64,64);return new T.CanvasTexture(c);})();
 const halo=(color,size,op)=>{const s=new T.Sprite(new T.SpriteMaterial({map:haloTex,color,transparent:true,opacity:op,blending:T.AdditiveBlending,depthWrite:false}));s.scale.setScalar(size);s.userData.base=size;s.userData.op=op;return s;};
 const FIRE=(()=>{const c=document.createElement('canvas');c.width=64;c.height=128;const g=c.getContext('2d');
  const drop=(w,h,y0,c0,c1)=>{const gr=g.createRadialGradient(32,y0-w*.2,1,32,y0-h*.25,Math.max(w,h*.55));gr.addColorStop(0,c0);gr.addColorStop(1,c1);g.fillStyle=gr;g.beginPath();g.moveTo(32,y0-h);
   g.bezierCurveTo(32+w*.25,y0-h*.7,32+w,y0-h*.45,32+w*.95,y0-w*.25);g.bezierCurveTo(32+w*.9,y0+w*.45,32-w*.9,y0+w*.45,32-w*.95,y0-w*.25);g.bezierCurveTo(32-w,y0-h*.45,32-w*.25,y0-h*.7,32,y0-h);g.fill();};
  drop(27,118,118,'rgba(255,110,25,.95)','rgba(190,30,8,0)');drop(19,88,120,'rgba(255,190,70,1)','rgba(255,110,25,0)');drop(10,52,122,'rgba(255,255,225,1)','rgba(255,215,120,0)');
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t;})();
 const objs=[],inter=[];

 for(const s of SITES){
  const R=mkR(s.seed*977+13),root=new T.Group();root.name='Mina · '+s.nome;root.position.set(s.x,s.g,s.z);root.rotation.y=s.rot;scene.add(root);
  const ext=new T.Group();root.add(ext);
  const yL=(lx,lz)=>{const w=s.toW(lx,lz);return H(w.x,w.z)-s.g;};
  const n2=(x,z)=>Math.sin(x*.31+s.seed)*Math.cos(z*.27-s.seed*.7)+.5*Math.sin(x*.73-z*.61+s.seed*1.3);
  const rid=(x,z)=>{let a=0,w=1,f=1;for(let o=0;o<3;o++){a+=w*(1-Math.abs(Math.sin(x*.21*f+s.seed+o*1.3)*Math.cos(z*.19*f-s.seed*.6+o)));w*=.5;f*=2.1;}return a/1.75;};

  /* ===== Colina de rocha facetada ===== */
  {const st=mobile?.9:.6,x0=-MC.rx*1.1,x1=MC.rx*1.1,z0=MC.z-MC.rzB*1.1,z1=MC.z+MC.rzF*1.1,nx=Math.ceil((x1-x0)/st),nz=Math.ceil((z1-z0)/st);
   const pos=new Float32Array((nx+1)*(nz+1)*3),org=new Float32Array((nx+1)*(nz+1)*3),inside=new Uint8Array((nx+1)*(nz+1)),rv=new Float32Array((nx+1)*(nz+1));
   for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){const lx=x0+i*st,lz=z0+j*st,r=s.domeR(lx,lz),w=s.toW(lx,lz),base=H0(w.x,w.z)-s.g;let y;const rr=rid(lx,lz);
    if(r>=1)y=base-.8*sm(1,1.08,r);else{const p=Math.pow(1-Math.pow(r,5),.55),top=HT*(1+.12*n2(lx,lz));
     y=base+(top-base)*p+(rr-.5)*2.6*p*(1-p)*4*(lz>PZ-3?.3:1);
     const q=y/1.6,fq=q-Math.floor(q),stp=(Math.floor(q)+sm(.55,1,fq))*1.6;y+=(stp-y)*.5*Math.min(1,p*3)*(r<.97?1:0);}
    const k=j*(nx+1)+i,front=lz>PZ-3&&Math.abs(lx)<4.5;
    org[k*3]=lx;org[k*3+1]=y;org[k*3+2]=lz;
    pos[k*3]=lx+(front?0:N3(lx*.7,y*.5,lz*.7,3)*.17);pos[k*3+1]=y;pos[k*3+2]=lz+(front?0:N3(lx*.7,y*.5,lz*.7,6)*.17);inside[k]=r<1.09?1:0;rv[k]=rr;}
   const idx=[],cut=(a,b,c)=>{const cx=(org[a*3]+org[b*3]+org[c*3])/3,cy=(org[a*3+1]+org[b*3+1]+org[c*3+1])/3,cz=(org[a*3+2]+org[b*3+2]+org[c*3+2])/3;
    return Math.abs(cx)<TW/2+.35&&cy<TH+.45&&cz>PZ-5;};
   for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const a=j*(nx+1)+i,b=a+1,c=a+nx+1,d=c+1;if(!(inside[a]||inside[b]||inside[c]||inside[d]))continue;
    if(!cut(a,c,b))idx.push(a,c,b);if(!cut(b,c,d))idx.push(b,c,d);}
   const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();
   const nrm=g.attributes.normal,col=new Float32Array(pos.length),tc=new T.Color();
   const P1=new T.Color('#8f959d'),P2=new T.Color('#7a828e'),P3=new T.Color('#9d978a'),DK=new T.Color('#4f5560'),CR=new T.Color('#353a42'),cM=new T.Color('#6e9a48'),cM2=new T.Color('#5a8538'),cE=new T.Color('#86796a');
   for(let k=0;k<pos.length/3;k++){const x=pos[k*3],y=pos[k*3+1],z=pos[k*3+2],ny=nrm.getY(k),nn=n2(x*1.7,z*1.7);
    const sel=.5+.5*Math.sin(x*.23+z*.17+y*.3+s.seed);tc.copy(P1).lerp(sel>.6?P3:P2,Math.abs(sel-.6)*1.6);
    const band=.5+.5*Math.sin(y*1.9+nn*1.4);tc.multiplyScalar(.86+.2*band);
    if(rv[k]<.42)tc.lerp(DK,(.42-rv[k])*2.2);
    if(Math.abs(N3(x*.55,y*.6,z*.55,7))<.09)tc.lerp(CR,.75);
    if(y<.9)tc.lerp(cE,.5*(1-y/.9));
    const moss=ny+.22*nn;if(moss>.7)tc.lerp(moss>.84?cM:cM2,.85);
    tc.multiplyScalar(.92+.16*hash(Math.round(x*2),Math.round(y*2),Math.round(z*2)));
    col[k*3]=tc.r;col[k*3+1]=tc.g;col[k*3+2]=tc.b;}
   g.setAttribute('color',new T.BufferAttribute(col,3));
   const m=new T.Mesh(g,domeMat);m.castShadow=true;m.receiveShadow=true;m.name='Colina da mina';ext.add(m);
   s.domeY=(lx,lz)=>{const i=Math.max(0,Math.min(nx,Math.round((lx-x0)/st))),j=Math.max(0,Math.min(nz,Math.round((lz-z0)/st)));return org[(j*(nx+1)+i)*3+1];};}

  /* ===== Fora: pedras, boca, arco, lamparina, trilhos, vagonete, caixotes ===== */
  const E=Mg(),EC=Mg(),EG=Mg();
  for(let i=0;i<(mobile?12:30);i++){let lx,lz,r;do{lx=(R()-.5)*2*MC.rx*.85;lz=MC.z+(R()-.5)*2*MC.rzB*.85;r=s.domeR(lx,lz);}while(r>.92||(Math.abs(lx)<4.5&&lz>PZ-6));
   const sz=1.1+R()*1.8;rock(E,R,lx,s.domeY(lx,lz)-sz*.55,lz,sz,1.25,.75,1,R()<.5?'#8d96a0':'#958f84',null,.7);}
  for(let i=0;i<(mobile?10:22);i++){const a=R()*TAU,lx=Math.sin(a)*MC.rx*1.0,lz=MC.z+Math.cos(a)*(Math.cos(a)>0?MC.rzF:MC.rzB)*1.0;
   if(Math.abs(lx)<5.5&&lz>PZ-4)continue;const sz=.6+R()*1.1,ty=yL(lx,lz);rock(E,R,lx,ty+sz*.2,lz,sz,1.15,.75,1,'#8a929b',null,.5);if(O){const w=s.toW(lx,lz);O.addCircle(w.x,w.z,sz,{ymin:s.g+ty-3,ymax:s.g+ty+8});}}   // v90: só na superfície (embaixo passa a escadaria)
  // v110: a boca virou a entrada das ruínas antigas: colunas de capitel dourado, vergas, muros caídos e piso de lajes (ruinas.js)
  window.arcanoObjetos.ruinas.portico(ext,s,{PZ,TW,TH,O,yL});
  {const C=new T.Group();ext.add(C);const blk=(x0,x1,y0,y1,z0,z1)=>{const gg=new T.BoxGeometry(x1-x0,y1-y0,z1-z0,4,6,2),p=gg.attributes.position;
    for(let i=0;i<p.count;i++){const X=p.getX(i)+(x0+x1)/2,Y=p.getY(i)+(y0+y1)/2,Z=p.getZ(i)+(z0+z1)/2,inner=Math.abs(Math.abs(X)-TW/2-.05)<.12||Math.abs(Y-TH-.05)<.12;
     p.setXYZ(i,X+(inner?0:.18*N3(X,Y,Z,3)),Y+(inner?0:.12*N3(Y,Z,X,5)),Z+(Z>PZ?.2*N3(X*1.3,Y*1.3,1,7):0));}
    gg.computeVertexNormals();const cl=new Float32Array(p.count*3);for(let i=0;i<p.count;i++){const v=.3+.06*N3(p.getX(i)*2,p.getY(i)*2,p.getZ(i)*2,9);cl[i*3]=v;cl[i*3+1]=v*.99;cl[i*3+2]=v*1.02;}
    gg.setAttribute('color',new T.BufferAttribute(cl,3));const m=new T.Mesh(gg,domeMat);m.castShadow=true;m.receiveShadow=true;C.add(m);};
   blk(-5,-TW/2-.05,-.4,TH+.05,PZ-1.4,PZ+.5);blk(TW/2+.05,5,-.4,TH+.05,PZ-1.4,PZ+.5);blk(-5,5,TH+.05,6,PZ-1.4,PZ+.5);}
  const WD='#7b4a2a',WD2='#6a3f23';
  const LX=TW/2+3.9,LZ=PZ+6.6,ly=yL(LX,LZ);
  log(E,[LX,ly-.2,LZ],[LX,ly+2.75,LZ],.1,WD);log(E,[LX,ly+2.6,LZ],[LX-.62,ly+2.62,LZ],.05,'#2a2422',5);log(E,[LX,ly+2.15,LZ],[LX-.38,ly+2.6,LZ],.03,'#2a2422',4);
  const exLamp=lantern(E,EG,LX-.58,ly+2.55,LZ,1.15);
  rails(E,PZ+.4,PZ+9,z=>yL(0,z),.6);
  const cz=PZ+6.6,cy=yL(0,cz);hollowCart(E,EC,R,0,cy+.08,cz,(R()-.5)*.06,true);
  box(E,1.1,.5,.4,'#5a3a22',mat(0,yL(0,PZ+9.1)+.25,PZ+9.1));
  {const x=TW/2+2.6,z=PZ+3.2,y=yL(x,z);crate(E,x,y,z,.8,.3);crate(E,x+.15,y+.8,z+.05,.62,.7);crate(E,x+.9,y,z+.6,.7,-.2);
   const bx=-(TW/2+2.2),bz=PZ+2.6,by=yL(bx,bz);barrel(E,bx,by,bz);
   log(E,[x-.55,y,z-.6],[x-.42,y+1.05,z-.48],.035,'#8a6a42',5);log(E,[x-.62,y+1.0,z-.5],[x-.2,y+1.12,z-.45],.05,'#5a5d63',5);
   const ox=-(TW/2+1.6),oz=PZ+5,oy=yL(ox,oz);for(let k=0;k<6;k++)rock(E,R,ox+(R()-.5)*1.2,oy+.1,oz+(R()-.5)*1.2,.25+R()*.2,1,.7,1,'#7d8692',null,0,0);
   cluster(EC,R,ox,oy,oz,.9,0,0);
   if(O){const w1=s.toW(x+.3,z+.2);O.addCircle(w1.x,w1.z,.85);const w2=s.toW(bx,bz);O.addCircle(w2.x,w2.z,.45);const w3=s.toW(LX,LZ);O.addCircle(w3.x,w3.z,.18);
    const w4=s.toW(0,cz);O.addBox({x:w4.x,z:w4.z,hw:.65,hd:.85,rot:s.rot});const w5=s.toW(ox,oz);O.addCircle(w5.x,w5.z,.7);}}
  {const m=new T.Mesh(E.build(),exMat);m.castShadow=true;m.receiveShadow=true;ext.add(m);ext.add(new T.Mesh(EC.build(),crMat));ext.add(new T.Mesh(EG.build(),glassEx));}
  const exHalo=halo('#ffc070',2.2,0);exHalo.position.set(exLamp[0],exLamp[1],exLamp[2]);ext.add(exHalo);

  /* ===== Trilha de terra até a estrada ===== */
  {const a=s.toW(0,PZ+.2),b=s.toW(0,PZ+9.4),e={x:s.road[0],z:s.road[1]},pts=[];
   const L1=Math.hypot(b.x-a.x,b.z-a.z),L2=Math.hypot(e.x-b.x,e.z-b.z);
   for(let d=0;d<=L1;d+=.8)pts.push({x:a.x+(b.x-a.x)*d/L1,z:a.z+(b.z-a.z)*d/L1,w:5.2-d/L1*2.4});
   for(let d=.8;d<=L2;d+=1){const t=d/L2,wob=Math.sin(t*PI*2+s.seed)*1.2*Math.sin(t*PI);pts.push({x:b.x+(e.x-b.x)*t+(-(e.z-b.z)/L2)*wob,z:b.z+(e.z-b.z)*t+((e.x-b.x)/L2)*wob,w:2.3});}
   const P=[],C=[],ix=[],c0=new T.Color('#b59b74'),c1=new T.Color('#9a8460'),tc=new T.Color();
   const UV=[];let ac=0;
   for(let i=0;i<pts.length;i++){const p=pts[i],q=pts[Math.min(pts.length-1,i+1)],o=pts[Math.max(0,i-1)];let dx=q.x-o.x,dz=q.z-o.z;const l=Math.hypot(dx,dz)||1;dx/=l;dz/=l;if(i)ac+=Math.hypot(p.x-pts[i-1].x,p.z-pts[i-1].z);for(const u of [0,.275,.725,1])UV.push(u,ac/8);
    for(const k of [-1,-.45,.45,1]){const jw=k*p.w/2*(1+(Math.abs(k)===1?.12*Math.sin(i*1.7+k):0)),x=p.x-dz*jw,z=p.z+dx*jw;P.push(x,H(x,z)+.07,z);
     tc.copy(c0).lerp(c1,Math.abs(k)===1?.6:.15*(.5+.5*Math.sin(i*.9)));C.push(tc.r,tc.g,tc.b);}}
   for(let i=0;i<pts.length-1;i++)for(let k=0;k<3;k++){const a0=i*4+k,b0=a0+1,c=a0+4,d=c+1;ix.push(a0,c,b0,b0,c,d);}
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.setAttribute('uv',new T.Float32BufferAttribute(UV,2));g.setIndex(ix);g.computeVertexNormals();
   const m=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:1,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));m.receiveShadow=true;m.name='Trilha da mina';scene.add(m);
   const terra=()=>{const tb=window.arcanoTerraBatida;if(!tb){setTimeout(terra,600);return;}const mm=m.material;mm.map=tb.map;mm.bumpMap=tb.bump;mm.bumpScale=.9;mm.vertexColors=false;mm.transparent=true;mm.depthWrite=false;mm.needsUpdate=true;};terra();}

  /* ===== Planta da dungeon (já vale para colisão e câmera; a malha é feita ao se aproximar) ===== */
  // teto de cada salão fundo limitado pelo terreno de cima (fica ao menos 60 cm de rocha; no Oeste o morro é baixo)
  const capTeto=(L,x0,z0,x1,z1,fl,want)=>{if(L===0)return want;let mn=1e9;const mir=s.seed%2===0;
   for(let x=x0;x<=x1+1e-6;x+=1)for(let z=z0;z<=z1+1e-6;z+=1){const w=s.toW(mir?-x:x,z);mn=Math.min(mn,H(w.x,w.z)-s.g);}
   return Math.max(3.4,Math.min(want,Math.floor((mn-fl-.6)*2)/2));};
  const LY=makeLayout(s,capTeto);s.L=LY;s.plat=[];
  const fades=[{x:0,z:PZ,y:0,r:3.2,portal:true}];
  for(const q of LY.secrets)fades.push({x:q.x,z:q.z,y:q.y,r:1.8});fades.push({x:LY.gate.x,z:LY.gate.z,y:-18,r:4.2});
  // peso de ruína nos vértices da grade (1 = todas as células do andar que tocam o vértice são de ruína): parede reta
  const RW=[0,1,2].map(L=>{const W=GN+1,A=new Float32Array(W*W);for(let J=0;J<=GN;J++)for(let I=0;I<=GN;I++){let n=0,r=0;
   for(const [di,dj] of [[-1,-1],[0,-1],[-1,0],[0,0]])for(const c of LY.get(I+di,J+dj))if(c.L===L){n++;if(c.ruin)r++;}A[J*W+I]=r?1:0;}return A;});
  s.ruinW=(L,x,z)=>{const W=GN+1,u=Math.min(GN-1e-6,Math.max(0,(x-GX0)/GC)),v=Math.min(GN-1e-6,Math.max(0,(z-GZ0)/GC)),I=Math.floor(u),J=Math.floor(v),fu=u-I,fv=v-J,A=RW[L];
   return A[J*W+I]*(1-fu)*(1-fv)+A[J*W+I+1]*fu*(1-fv)+A[(J+1)*W+I]*(1-fu)*fv+A[(J+1)*W+I+1]*fu*fv;};
  s.D=(x,y,z,L)=>{let f=1;if(L==null)L=y>-.5?0:y>-9.05?1:2;f*=1-s.ruinW(L,x,z);if(f<=0)return [0,0,0];for(const q of fades){if(Math.abs(y-q.y)>6)continue;
    if(q.portal){if(z>PZ-q.r)f*=Math.max(0,(PZ-.2-z)/(q.r-.2));}else{const d=Math.hypot(x-q.x,z-q.z);if(d<q.r)f*=sm(q.r*.45,q.r,d);}}
   if(f<=0)return [0,0,0];const a=.3*f,b=.15*f,c=.1*f,e=.05*f;
   // estratos: faixas de rocha que saem/entram da parede em degraus, com espessura variando
   const sy=y*1.15+.6*N3(x*.2,0,z*.2,3),fr=sy-Math.floor(sy),st=.17*f*(sm(.05,.2,fr)-sm(.72,.9,fr))*(.6+.4*N3(x*.4,Math.floor(sy),z*.4,6));
   // blocos: degraus verticais (fraturas)
   const bk=.1*f*Math.sign(N3(x*.55,y*.15,z*.55,14));
   return [a*N3(x*.32,y*.35,z*.32,1)+b*N3(x*1.05,y*1.1,z*1.05,4)+c*N3(x*2.6,y*2.4,z*2.6,8)+e*N3(x*4.3,y*4.1,z*4.3,10)+st+bk,
    .07*f*N3(x*.5,y*.4,z*.5,7)+e*N3(y*4.2,z*4.4,x*4.1,12),
    a*N3(x*.32,y*.35,z*.32,2)+b*N3(x*1.05,y*1.1,z*1.05,5)+c*N3(x*2.6,y*2.4,z*2.6,9)+e*N3(z*4.3,x*4.2,y*4.1,13)+st-bk];};
  objs.push({s,root,ext,exHalo,exLamp,levels:[],flick:[],sparks:[],built:false});
  const W3=(lx,ly,lz)=>{const w=s.toW(lx,lz);return {x:w.x,y:s.g+ly,z:w.z};};
  const bR=LY.rooms.find(r=>r.name==='boss');
  s.dungeon={levels:LVF.map((y,i)=>({nome:LNAME[i],y:s.g+y})),
   arenas:LY.rooms.filter(r=>/^arena/.test(r.name)).map(r=>Object.assign({nome:r.name,rx:r.rx,rz:r.rz,teto:r.ceil},W3(r.x,r.y,r.z))),
   boss:Object.assign({r:6,rx:bR.rx,rz:bR.rz,teto:bR.ceil},W3(bR.x,bR.y,bR.z-1.5)),entrada:W3(0,0,PZ-2),rot:s.rot};
 }

 /* ================= Malha da dungeon ================= */
 const PALS=[{w:[.47,.5,.6],f:[.56,.48,.36],c:[.33,.36,.45],moss:true},{w:[.44,.48,.6],f:[.46,.44,.42],c:[.3,.33,.43],moss:true},{w:[.45,.42,.56],f:[.37,.35,.41],c:[.27,.25,.32],moss:false}];
 function buildDungeon(o){
  const s=o.s,LY=s.L,R=mkR(s.seed*53+5),MX=LY.MX,D=s.D,K=mobile?3:6,sub=GC/K;
  const lvGroups=[0,1,2].map(L=>{const g=new T.Group();g.name='Mina · '+LNAME[L];o.root.add(g);return g;});o.levels=lvGroups;
  const lights=[[],[],[]],PR=[Mg(),Mg(),Mg()],PC=[Mg(),Mg(),Mg()],PG=[Mg(),Mg(),Mg()],FL=[Mg(),Mg(),Mg()],pendingBakes=[];
  // ruínas: PRu = pedra lavrada com a textura de blocos (pilastras, cornijas, vigas, colunas, molduras, arcos das escadas)
  const PRu=[Mg(),Mg(),Mg()],st=SITES.indexOf(s),rp=RPAL[st];
  const hx=a=>'#'+a.map(v=>Math.round(Math.min(1,Math.max(0,v))*255).toString(16).padStart(2,'0')).join(''),stone=k=>hx(rp.w.map(v=>v*k));
  const WD='#7b4a2a',WD2='#6a3f23';
  const cellsL=L=>LY.all.filter(c=>c.L===L);
  const x0c=c=>GX0+c.I*GC,z0c=c=>GZ0+c.J*GC;
  const wallPt=(c,sd,t,h,out)=>{const x0=x0c(c),z0=z0c(c);let x,z,fl,nx=0,nz=0;
   if(sd===0){x=x0;z=z0+t*GC;fl=c.y[0]+(c.y[2]-c.y[0])*t;nx=1;}else if(sd===1){x=x0+GC;z=z0+t*GC;fl=c.y[1]+(c.y[3]-c.y[1])*t;nx=-1;}
   else if(sd===2){x=x0+t*GC;z=z0;fl=c.y[0]+(c.y[1]-c.y[0])*t;nz=1;}else{x=x0+t*GC;z=z0+GC;fl=c.y[2]+(c.y[3]-c.y[2])*t;nz=-1;}
   const y=fl+h,d=D(x,y,z,c.L);return {x:x+d[0]+nx*(out||0),y:y+d[1],z:z+d[2]+nz*(out||0),nx,nz,fl,top:fl+c.ceil+D(x,fl+c.ceil,z,c.L)[1]};};
  const walls=(L,room)=>{const r=[];for(const c of cellsL(L)){if(room&&c.room!==room)continue;for(let sd=0;sd<4;sd++)if(!c.nb[sd]&&!(c.portal&&sd===3))r.push({c,sd});}return r;};
  const busySide=new Set(),sideKey=(c,sd)=>c.L+':'+c.I+','+c.J+':'+sd;   // lados de parede ocupados por murais
  const pick=(arr,n)=>{const a=arr.slice(),out=[];while(a.length&&out.length<n){const i=Math.floor(R()*a.length);out.push(a.splice(i,1)[0]);}return out;};
  const spaced=(arr,n,minD)=>{const out=[];for(const w of pick(arr,arr.length)){const p=wallPt(w.c,w.sd,.5,0);if(out.every(q=>{const pq=wallPt(q.c,q.sd,.5,0);return Math.hypot(p.x-pq.x,p.z-pq.z)>minD;}))out.push(w);if(out.length>=n)break;}return out;};
  const addLight=(L,x,y,z,c,k,f)=>lights[L].push({x,y,z,c,k,f,r2:(k/.015-1)/f});
  const obst=(L,lx,lz,r)=>{if(!O)return;const w=s.toW(lx,lz),y=s.g+LVF[L];O.addCircle(w.x,w.z,r,{ymin:y-4,ymax:y+4.5});};
  const cellAtL=(L,lx,lz)=>{const I=Math.floor((lx-GX0)/GC),J=Math.floor((lz-GZ0)/GC);return LY.get(I,J).find(c=>c.L===L&&!c.stair);};
  const fl0=(L,x,z)=>{const c=cellAtL(L,x,z);return c?bil(c.y,(x-x0c(c))/GC,(z-z0c(c))/GC)-LVF[L]:0;};
  /* tocha de parede (site v114): espelho de ferro batido com rebites, braço em voluta, anel duplo que segura o cabo de
     madeira enrolado em couro e cesto de ferro aberto com carvão em brasa */
  const torchP=(L,p)=>{const B=PR[L],ry=Math.atan2(p.nx,p.nz),c=Math.cos(ry),sn=Math.sin(ry),FE='#34333b',FC='#5a5963',LT='#b98a3a',MD='#7a4f2c';
   const pt=(a,u,o)=>[p.x+a*c+o*sn,p.y+u,p.z-a*sn+o*c],M4=(a,u,o,rx,rz,sx,sy,sz)=>mat(...pt(a,u,o),0,ry,0).multiply(mat(0,0,0,rx||0,0,rz||0,sx,sy,sz));
   // espelho: losango comprido, borda e rebites
   {const sh=new T.Shape();[[0,.40],[.075,.24],[.055,.02],[.095,-.10],[.055,-.22],[.07,-.36],[0,-.52],[-.07,-.36],[-.055,-.22],[-.095,-.10],[-.055,.02],[-.075,.24]].forEach((q,i)=>i?sh.lineTo(...q):sh.moveTo(...q));
    B.add(new T.ExtrudeGeometry(sh,{depth:.022,bevelEnabled:true,bevelSize:.012,bevelThickness:.012,bevelSegments:1}),facet(new T.Color(FE)),M4(0,-.12,.0));}
   for(const u of [.14,-.02,-.22,-.44])B.add(new T.SphereGeometry(.017,6,4),facet(new T.Color(u===-.22?LT:FC)),M4(0,u,.045));
   // braço em S com voluta e o anel duplo
   {const cam=[[0,-.36,.03],[0,-.40,.12],[0,-.33,.21],[0,-.22,.235],[0,-.14,.20],[0,-.16,.155],[0,-.205,.165]];for(let i=0;i<cam.length-1;i++)log(B,pt(...cam[i]),pt(...cam[i+1]),.017-.0014*i,FC,5);
    log(B,pt(0,-.10,.02),pt(0,-.10,.23),.016,FC,5);log(B,pt(0,-.30,.02),pt(0,-.30,.21),.014,FC,5);}
   const eu=[0,-.50,.215],et=[0,.02,.30],lerpE=t=>pt(0,eu[1]+(et[1]-eu[1])*t,eu[2]+(et[2]-eu[2])*t),inc=Math.atan2(et[2]-eu[2],et[1]-eu[1]);
   const no=(g,t,col)=>{const q=lerpE(t);B.add(g,facet(new T.Color(col)),mat(q[0],q[1],q[2],0,ry,0).multiply(mat(0,0,0,inc,0,0)));};
   no(new T.TorusGeometry(.052,.011,5,12).rotateX(PI/2),.38,FC);no(new T.TorusGeometry(.056,.011,5,12).rotateX(PI/2),.76,FC);
   no(new T.CylinderGeometry(.040,.030,Math.hypot(et[1]-eu[1],et[2]-eu[2]),8),.5,MD);
   no(new T.CylinderGeometry(.014,.004,.09,6),-.07,LT);no(new T.SphereGeometry(.034,8,6),-.005,LT);
   for(let k=0;k<5;k++)no(new T.TorusGeometry(.0385,.0085,4,10).rotateX(PI/2-.22),.47+k*.045,k%2?'#4b2e1c':'#5d3a24');
   // cesto: prato, seis hastes que abrem e fecham, dois aros e a coroa de pontas
   const o0=.31,py=.05;B.add(new T.CylinderGeometry(.075,.045,.05,10),facet(new T.Color(FE)),M4(0,py,o0));
   for(let k=0;k<6;k++){const a=k/6*TAU,w=(rr,u)=>pt(Math.cos(a)*rr,py+u,o0+Math.sin(a)*rr);log(B,w(.07,.0),w(.118,.085),.0095,FC,4);log(B,w(.118,.085),w(.112,.17),.009,FC,4);log(B,w(.112,.17),w(.150,.235),.0085,FC,4);B.add(new T.ConeGeometry(.014,.05,5),facet(new T.Color(LT)),mat(...w(.157,.255)));}
   for(const [rr,u] of [[.119,.085],[.114,.165]])B.add(new T.TorusGeometry(rr,.0095,5,16).rotateX(PI/2),facet(new T.Color(FE)),M4(0,py+u,o0));
   for(let k=0;k<7;k++){const a=k*2.4,rr=k?.055:0;PC[L].add(new T.IcosahedronGeometry(.036+.012*(k%3)/2,0),(X,Y,Z,nx,ny,nz)=>{const q=hash(nx*3,ny*3,nz*3);return q>.45?[1,.36+.3*q,.06]:[.16,.05,.03];},M4(Math.cos(a)*rr,py+.075+.012*(k%2),o0+Math.sin(a)*rr));}
   const [fx,fy,fz]=pt(0,.22,o0);fire(L,fx,fy-.10,fz,.62);
   const h1=halo('#ff9a40',1.5,.55);h1.position.set(fx,fy+.06,fz);lvGroups[L].add(h1);o.flick.push(h1);
   addLight(L,fx,fy,fz,[1,.58,.26],1.25,.26);};
  const torch=(L,w,h)=>torchP(L,wallPt(w.c,w.sd,.5,h||2.05,.06));
  const fires=o.fires=[];
  const fire=(L,x,y,z,sz)=>{const OB=window.arcanoObjetos;
   if(OB&&OB.fogo){const w=s.toW(x,z);OB.fogo(scene,w.x,s.g+y,w.z,.62*sz);fires.push({g:lvGroups[L],sp:[],x,y,z,sz,L});return;}   // v114: a mesma chama desenhada das fogueiras
   const g=new T.Group();g.position.set(x,y,z);lvGroups[L].add(g);const sp=[];
   for(const [w,h,op,dx] of [[.62,1.25,.85,0],[.42,.95,.95,.06],[.3,.7,1,-.05]]){const m=new T.Sprite(new T.SpriteMaterial({map:FIRE,transparent:true,opacity:op,blending:T.AdditiveBlending,depthWrite:false,fog:false}));
    m.center.set(.5,.06);m.position.x=dx*sz;g.add(m);sp.push({m,w:w*sz,h:h*sz,ph:R()*TAU,dx:dx*sz});}
   fires.push({g,sp,x,y,z,sz,L});};
  const brazier=(L,x,z)=>{const y=LVF[L],B=PR[L];
   for(let k=0;k<3;k++){const a=k/3*TAU;log(B,[x+Math.cos(a)*.35,y,z+Math.sin(a)*.35],[x+Math.cos(a)*.12,y+.85,z+Math.sin(a)*.12],.04,'#2c2a2e',5);}
   B.add(new T.CylinderGeometry(.5,.28,.32,10,1,true),'#3a3436',mat(x,y+1.0,z));B.add(new T.CylinderGeometry(.42,.42,.06,10),'#2a1a10',mat(x,y+1.02,z));
   fire(L,x,y+1.04,z,1.15);for(let k=0;k<5;k++)rock(B,R,x+(R()-.5)*.45,y+1.06,z+(R()-.5)*.45,.1+R()*.06,1,.6,1,'#2a2224',null,0,0);
   const h1=halo('#ff8a30',3,.85);h1.position.set(x,y+1.45,z);lvGroups[L].add(h1);o.flick.push(h1);addLight(L,x,y+1.5,z,[1,.55,.22],2,.16);obst(L,x,z,.55);};
  const wallCrystals=(L,room,n,pal)=>{for(const w of pick(walls(L,room).filter(w=>!busySide.has(sideKey(w.c,w.sd))),n)){const h=.2+R()*1.8,p=wallPt(w.c,w.sd,.5,h,-.05);
   cluster(PC[L],R,p.x,p.y,p.z,.6+R()*.6,p.nx*1.6,p.nz*1.6,pal);addLight(L,p.x+p.nx*.4,p.y+.5,p.z+p.nz*.4,pal===PAL_PURP?[.7,.3,1]:[.3,.7,1.1],.9,.18);}};
  const floorCrystal=(L,x,z,size,pal)=>{const y=LVF[L]+fl0(L,x,z);cluster(PC[L],R,x,y,z,size,0,0,pal);addLight(L,x,y+size*.7,z,pal===PAL_PURP?[.7,.3,1]:[.3,.7,1.1],1.3*size,.14);obst(L,x,z,size*.35);};
  const frame=(L,pa,pb)=>{const B=PR[L];obst(L,pa.x,pa.z,.22);obst(L,pb.x,pb.z,.22);log(B,[pa.x,pa.fl-.1,pa.z],[pa.x,pa.top,pa.z],.15,WD);log(B,[pb.x,pb.fl-.1,pb.z],[pb.x,pb.top,pb.z],.15,WD);
   log(B,[pa.x,pa.top-.12,pa.z],[pb.x,pb.top-.12,pb.z],.16,WD);
   const dx=pb.x-pa.x,dz=pb.z-pa.z,l=Math.hypot(dx,dz)||1,ux=dx/l,uz=dz/l;
   log(B,[pa.x,pa.top-.75,pa.z],[pa.x+ux*.6,pa.top-.1,pa.z+uz*.6],.06,WD2);log(B,[pb.x,pb.top-.75,pb.z],[pb.x-ux*.6,pb.top-.1,pb.z-uz*.6],.06,WD2);};
  const hangLamp=(L,x,y,z)=>{log(PR[L],[x,y,z],[x,y-.35,z],.012,'#2a2422',4);const g=lantern(PR[L],PG[L],x,y-.33,z,1.05);addLight(L,g[0],g[1],g[2],[1,.62,.3],.95,.3);
   const h1=halo('#ffb860',1.3,.5);h1.position.set(g[0],g[1],g[2]);lvGroups[L].add(h1);o.flick.push(h1);};
  // escoras nos túneis estreitos, rampas e escadas
  // nas ruínas (escadarias de pedra) o arco é de pedra: duas ombreiras e a verga
  const stoneFrame=(L,pa,pb)=>{const B=PRu[L],dx=pb.x-pa.x,dz=pb.z-pa.z,l=Math.hypot(dx,dz)||1,ry=Math.atan2(dx,dz);
   for(const p of [pa,pb]){const h=p.top-p.fl+.45;box(B,.42,h,.46,stone(.86),mat(p.x,p.fl-.45+h/2,p.z,0,ry));obst(L,p.x,p.z,.2);}
   box(B,.48,.4,l+.42,stone(.8),mat((pa.x+pb.x)/2,(pa.top+pb.top)/2-.2,(pa.z+pb.z)/2,0,ry));};
  for(const c of LY.all){if(c.kind!=='tunnel'&&c.kind!=='stair'&&c.kind!=='ramp')continue;if(c.room==='entrada')continue;const L=c.L,fr=c.ruin?stoneFrame:frame,lamp=c.kind==='tunnel'&&!c.ruin;
   if(!c.nb[0]&&!c.nb[1]&&(c.nb[2]||c.nb[3])&&c.J%2===0){fr(L,wallPt(c,0,.5,0,.1),wallPt(c,1,.5,0,.1));if(lamp&&R()<.3)hangLamp(L,x0c(c)+1,c.y[0]+c.ceil-.15,z0c(c)+1);}
   else if(!c.nb[2]&&!c.nb[3]&&(c.nb[0]||c.nb[1])&&c.I%2===0){fr(L,wallPt(c,2,.5,0,.1),wallPt(c,3,.5,0,.1));if(lamp&&R()<.3)hangLamp(L,x0c(c)+1,c.y[0]+c.ceil-.15,z0c(c)+1);}}
  // uma tocha no patamar de cada escadaria
  {const done=new Set();for(const c of LY.all)if(c.stair&&Math.abs(c.y[0]-c.y[2])<.01&&!c.nb[2]&&!done.has(c.L)){done.add(c.L);torch(c.L,{c,sd:2},2.0);}}
  /* espinha entre os dois lances (site v114): antes a divisória era só um plano sem espessura, desenhado duas vezes no mesmo
     lugar (piscava em listras), com as beiradas dos degraus e dos arcos aparecendo na esquina. Agora é uma parede grossa que
     acompanha a descida e termina num pilar no patamar; e cada lance ganha uma tocha. */
  for(const c of LY.all){if(!c.stair||Math.abs(c.y[0]-c.y[2])>.01||c.nb[2])continue;const d=LY.get(c.I+1,c.J).find(q=>q.stair&&q.L===c.L&&Math.abs(q.y[0]-c.y[0])<.01);if(!d)continue;
   const L=c.L,X=x0c(d),z0=z0c(c)+GC,lan=[c,d].map(q=>[1,2,3,4].map(k=>LY.get(q.I,c.J+k).find(w=>w.stair&&w.L===L&&Math.abs(w.y[0]-w.y[2])>.01)).filter(Boolean));if(lan[0].length<4||lan[1].length<4)continue;
   const sobe=lan[0][3].y[2]>lan[1][3].y[2]?0:1,U=lan[sobe],W=lan[1-sobe],yU=k=>k?U[k-1].y[2]:U[0].y[0],yW=k=>k?W[k-1].y[2]:W[0].y[0],e=.23,cor=facet(new T.Color(stone(.82))),z1=z0+4*GC-.02;
   for(let k=0;k<4;k++){const za=z0+k*GC,zb=k===3?z1:za+GC,A0=yW(k)-.6,A1=yU(k)+3.05,B0=yW(k+1)-.6,B1=yU(k+1)+3.05,q=[],P=(x,y,z)=>q.push(x,y,z);
    for(const s2 of [-1,1]){const x=X+s2*e,f=[[x,A0,za],[x,A1,za],[x,B1,zb],[x,B0,zb]];for(const i of s2>0?[0,1,2,0,2,3]:[0,2,1,0,3,2])P(...f[i]);}
    if(k===3)for(const i of [0,1,2,0,2,3])P(...[[X-e,B0,zb],[X+e,B0,zb],[X+e,B1,zb],[X-e,B1,zb]][i]);
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(q,3));PRu[L].add(g,cor);}
   const yp=c.y[0],zp=z0+.02;box(PRu[L],.80,3.1,.74,stone(.86),mat(X,yp+1.55,zp));box(PRu[L],.98,.34,.92,stone(.74),mat(X,yp+.17,zp));box(PRu[L],.90,.10,.84,stone(.94),mat(X,yp+.39,zp));box(PRu[L],.96,.24,.90,stone(.76),mat(X,yp+2.86,zp));box(PRu[L],.88,.08,.82,stone(.95),mat(X,yp+2.70,zp));
   {const p=s.toW(X,zp);if(O)O.addCircle(p.x,p.z,.42,{ymin:s.g+yp-1,ymax:s.g+yp+2.6});}
   for(const [fl,i] of [[lan[0],0],[lan[1],1]])for(const k of [1,3])torch(L,{c:fl[k],sd:i},1.95);}
  // túnel de entrada (2 células de largura)
  for(const c of cellsL(0)){if(c.room!=='entrada'||c.J%2!==1||c.nb[0]||!c.nb[1])continue;const d=c.nb[1];
   frame(0,wallPt(c,0,.5,0,.1),wallPt(d,1,.5,0,.1));if(c.J%4===1)hangLamp(0,x0c(c)+GC+.9,TH-.1,z0c(c)+1);}
  // degraus de pedra nas escadas
  for(const c of LY.all){if(c.kind!=='stair')continue;const x0=x0c(c),z0=z0c(c),B=PR[c.L];if(Math.abs(c.y[0]-c.y[2])<.01)continue;
   const eL=LY.get(c.I-1,c.J).some(q=>q.stair)?.02:.45,eR=LY.get(c.I+1,c.J).some(q=>q.stair)?.02:.45;
   for(let k=0;k<4;k++){const v0=k/4,v1=(k+1)/4,ya=bil(c.y,.5,v0),yb=bil(c.y,.5,v1),top=Math.max(ya,yb),bot=Math.min(ya,yb)-.4;
const zc=z0+(v0+v1)/2*GC,xc=x0+GC/2+(eR-eL)/2,desce=yb<ya?1:-1;R();
    box(PRu[c.L],GC+eL+eR,top-bot-.07,.5,stone(k%2?.80:.86),mat(xc,(top-.07+bot)/2,zc));box(PRu[c.L],GC+eL+eR,.07,.56,stone(1.02),mat(xc,top-.035,zc+desce*.03));}}
  // escoramento de madeira nas paredes
  const crib=(L,w)=>{const a=wallPt(w.c,w.sd,0,0,.18),b=wallPt(w.c,w.sd,1,0,.18),B=PR[L],ht=Math.min(3.4,w.c.ceil-.2);obst(L,a.x,a.z,.2);obst(L,b.x,b.z,.2);
   log(B,[a.x,a.fl-.1,a.z],[a.x,a.fl+ht,a.z],.14,WD);log(B,[b.x,b.fl-.1,b.z],[b.x,b.fl+ht,b.z],.14,WD);
   for(const h of [.7,1.5,2.3])box(B,Math.hypot(b.x-a.x,b.z-a.z)+.3,.22,.08,R()<.5?WD:WD2,mat((a.x+b.x)/2+a.nx*.08,a.fl+h,(a.z+b.z)/2+a.nz*.08,0,Math.atan2(b.x-a.x,b.z-a.z)+PI/2));
   log(B,[a.x,a.fl+ht,a.z],[b.x,b.fl+ht,b.z],.13,WD2);};
  const innerCells=(L,room)=>cellsL(L).filter(c=>c.room===room&&c.nb.every(Boolean));
  // espinho de rocha irregular: anéis de gotejamento, calombos e ponta torta (no lugar do cone liso)
  const spike=(r,h,seed)=>{const g=new T.CylinderGeometry(0,1,1,mobile?8:12,mobile?6:10),p=g.attributes.position;
   for(let i=0;i<p.count;i++){let x=p.getX(i),y=p.getY(i)+.5,z=p.getZ(i);const a=Math.atan2(z,x),ring=1+.13*Math.sin(y*19+seed)+.07*Math.sin(y*41+seed*2),lump=1+.18*Math.sin(a*3+seed+y*4)+.09*Math.sin(a*7-seed*1.7+y*9);
    const k=ring*lump*(1-.25*y*y);x*=k*r;z*=k*r;x+=Math.sin(seed)*.18*r*y*y*3;z+=Math.cos(seed*1.3)*.18*r*y*y*3;p.setXYZ(i,x,(y-.5)*h,z);}
   return g;};
  const stalag=(L,room,n)=>{for(const c of pick(innerCells(L,room),n)){const x=x0c(c)+.4+R()*1.2,z=z0c(c)+.4+R()*1.2,y=bil(c.y,(x-x0c(c))/GC,(z-z0c(c))/GC),h=.7+R()*1.4,r=.25+R()*.3;
    PR[L].add(spike(r,h,R()*20),facet(new T.Color(R()<.5?'#7d7a80':'#6f6c75')),mat(x,y+h/2-.05,z,0,R()*TAU));if(R()<.6){const r2=r*.5,h2=h*.45,a=R()*TAU;PR[L].add(spike(r2,h2,R()*20),facet(new T.Color('#75727a')),mat(x+Math.cos(a)*r*1.1,y+h2/2-.05,z+Math.sin(a)*r*1.1,0,R()*TAU));}obst(L,x,z,r+.1);}};
  const stalac=(L,room,n)=>{for(const c of pick(innerCells(L,room),n)){const x=x0c(c)+.3+R()*1.4,z=z0c(c)+.3+R()*1.4,y=bil(c.y,.5,.5)+c.ceil+.25,h=.5+R()*1.3;
    PR[L].add(spike(.12+R()*.2,h,R()*20),facet(new T.Color('#6a6870')),mat(x,y-h/2,z,PI,R()*TAU));}};
  const column=(L,x,z,ceil)=>{const y=LVF[L]+fl0(L,x,z),g=new T.CylinderGeometry(.7,.95,ceil+1,9,7),p=g.attributes.position;
   for(let i=0;i<p.count;i++){const vx=p.getX(i),vy=p.getY(i),vz=p.getZ(i),k=1+.18*N3(vx*2,vy*1.3,vz*2,s.seed);p.setXYZ(i,vx*k,vy,vz*k);}
   PR[L].add(g,(X,Y,Z,nx,ny,nz)=>{const j=.8+.25*hash(nx,ny,nz),c=PALS[L].w;if(Math.abs(N3(X*1.5,Y*1.2,Z*1.5,9))<.08)return lin3([c[0]*.45,c[1]*.45,c[2]*.45]);return lin3([c[0]*j,c[1]*j,c[2]*j]);},mat(x,y+ceil/2-.1,z));obst(L,x,z,1.0);};
  const rubble=(L,x,z,n,sp)=>{const y=LVF[L]+fl0(L,x,z);for(let k=0;k<n;k++)rock(PR[L],R,x+(R()-.5)*sp,y+.05,z+(R()-.5)*sp,.12+R()*.3,1,.7,1,R()<.5?'#77767c':'#6b6a70',null,0,0);};
  const PL=[Mg(),Mg(),Mg()],PB=[Mg(),Mg(),Mg()];
  const boulder=(B,x,y,z,r,sx,sy,sz,L)=>{const g=new T.IcosahedronGeometry(1,mobile?2:3),p=g.attributes.position,o1=R()*10,o2=R()*10;
   for(let i=0;i<p.count;i++){const vx=p.getX(i),vy=p.getY(i),vz=p.getZ(i),k=1+.13*Math.sin(vx*2.1+o1)*Math.cos(vz*1.9+o2)+.07*Math.sin(vy*3.3+o2)+.04*Math.sin(vx*6+vz*5)+.025*Math.sin(vx*11+vy*9+vz*7+o1);p.setXYZ(i,vx*k,vy*k*(vy<0?.8:1),vz*k);}
   chip(p,R,7+Math.floor(R()*6),[.5,.88]);
   // camadas: degraus horizontais finos na pedra (rocha sedimentar)
   {const lay=.18+R()*.12;for(let i=0;i<p.count;i++){const vy=p.getY(i),q=vy/lay,fq=q-Math.floor(q),k=1-.06*sm(.75,.95,fq);p.setX(i,p.getX(i)*k);p.setZ(i,p.getZ(i)*k);}}
   const w=PALS[L].w,j=.66+R()*.16;
   B.add(g,(X,Y,Z,nx,ny,nz)=>{const hh=(Y-y)/(r*sy);let c=[w[0]*j*(1.05+.2*hh),w[1]*j*(1.05+.2*hh),w[2]*j*(1.05+.2*hh)];
    if(ny>.45&&N3(X*1.4,Y,Z*1.4,7)>-.35){const m=Math.min(1,(ny-.45)*2.5);c=[c[0]+(.36-c[0])*m,c[1]+(.56-c[1])*m,c[2]+(.28-c[2])*m];}
    if(Math.abs(N3(X*2.3,Y*2.3,Z*2.3,4))<.05)c=[c[0]*.55,c[1]*.55,c[2]*.55];return lin3(c);},mat(x,y,z,(R()-.5)*.3,R()*TAU,(R()-.5)*.3,r*sx,r*sy,r*sz));};
  const leafGeo=(len,wd)=>{const g=new T.PlaneGeometry(wd,len,1,6),p=g.attributes.position;for(let i=0;i<p.count;i++){const y=p.getY(i)+len/2,t=y/len;p.setXYZ(i,p.getX(i)*Math.sin(Math.min(1,t*1.15)*PI)*(1-.3*t),y,t*t*len*.55);}return g;};
  const leafCol=(base,tip)=>(X,Y,Z)=>lin3([base[0],base[1],base[2]].map((v,i)=>v+(tip[i]-v)*Math.min(1,Math.max(0,(Y%1+1)%1))));
  const fern=(L,x,y,z,sz)=>{const n=6+Math.floor(R()*4);for(let i=0;i<n;i++){const a=i/n*TAU+R()*.4,len=(.5+R()*.4)*sz,g=leafGeo(len,.2*sz);
    PL[L].add(g,(X,Y,Z)=>{const t=Math.min(1,Math.max(0,(Y-y)/len));return lin3([.16+.2*t,.34+.28*t,.12+.1*t]);},mat(x,y,z,-.25-R()*.3,a,0));}};
  const tuft=(L,x,y,z)=>{for(let i=0;i<5;i++){const a=R()*TAU,h=.25+R()*.3;PL[L].add(leafGeo(h,.05),(X,Y,Z)=>lin3([.2,.42,.16]),mat(x+(R()-.5)*.15,y,z+(R()-.5)*.15,-.15-R()*.3,a,0));}};
  const flower=(L,x,y,z)=>{const h=.18+R()*.15;log(PL[L],[x,y,z],[x,y+h,z],.008,'#3c6a2a',3);PL[L].add(new T.CircleGeometry(.045,5),(X,Y,Z)=>lin3([.62,.78,1]),mat(x,y+h,z,-PI/2+.3,R()*TAU,0));
   PL[L].add(new T.CircleGeometry(.015,5),(X,Y,Z)=>lin3([1,.95,.6]),mat(x,y+h+.003,z,-PI/2+.3,0,0));};
  const vine=(L,p,len)=>{let x=p.x,y=p.y,z=p.z;const n=Math.floor(len/.16);for(let i=0;i<n;i++){y-=.16;x+=p.nx*.01+Math.sin(i*.7)*.012;z+=p.nz*.01+Math.cos(i*.6)*.012;
    log(PL[L],[x,y+.16,z],[x,y,z],.01,'#3a5a2a',3);if(i%2===0){const a=Math.atan2(p.nx,p.nz)+(i%4?1:-1)*.9;PL[L].add(leafGeo(.13,.08),(X,Y,Z)=>lin3([.24+.06*(i%3),.48,.2]),mat(x,y,z,.5,a,PI*.9));}}};
  const bigStalac=(L,x,y,z,len,rad)=>{const g=spike(rad,len,x*3.1+z*1.7);
   const w=PALS[L].w;PR[L].add(g,(X,Y,Z)=>{const t=Math.min(1,Math.max(0,(y-Y)/len));return lin3([w[0]*(.7+.25*t),w[1]*(.7+.25*t),w[2]*(.72+.27*t)]);},mat(x,y-len/2,z,PI,R()*TAU,0));};
  const decorate=(L)=>{
   for(const c of cellsL(L)){if(c.stair||c.ramp||c.ruin)continue;const big=c.kind==='room';
    // estalactites (cachos), sempre acima da cabeça
    const nSt=big?(R()<.75?1+Math.floor(R()*3):0):(R()<.35?1:0);for(let k=0;k<nSt;k++){const x=x0c(c)+.25+R()*1.5,z=z0c(c)+.25+R()*1.5,top=bil(c.y,(x-x0c(c))/GC,(z-z0c(c))/GC)+c.ceil+.62,mx=Math.max(.3,c.ceil-2.3)+.27;
     bigStalac(L,x,top,z,Math.min(mx,.4+R()*(big?2.2:.9)),.1+R()*.22);}}
   for(const w of walls(L)){const c=w.c;if(c.stair||c.ramp)continue;if(c.ruin){ruinWallDeco(L,w);continue;}
    if(c.kind==='room'&&R()<.6){if(R()<.45){const t2=R(),p2=wallPt(c,w.sd,t2,0,.18),r2=.22+R()*.25;boulder(PB[L],p2.x,p2.fl+r2*.2,p2.z,r2,1.2,.7,1,L);}const r=(c.ceil>4.5?.7:.5)+R()*(c.ceil>4.5?.6:.35),t=.2+R()*.6,p=wallPt(c,w.sd,t,0,r*.3);boulder(PB[L],p.x,p.fl+r*.3,p.z,r,1.1,.8,1,L);if(r>.75)obst(L,p.x,p.z,r*.55);
     if(L===0||R()<.25){const q=wallPt(c,w.sd,t,0,r*.95+.25);if(R()<.6)fern(L,q.x,q.fl,q.z,.8+R()*.5);else tuft(L,q.x,q.fl,q.z);}}
    else if(c.kind==='tunnel'&&R()<.38){const r=.35+R()*.25,p=wallPt(c,w.sd,.2+R()*.6,0,r*.2);boulder(PB[L],p.x,p.fl+r*.25,p.z,r,1,.75,1,L);}
    if(L===0&&R()<.3){const p=wallPt(c,w.sd,.2+R()*.6,c.ceil-.05,.12);vine(L,p,.8+R()*1.8);}}};
  const LOOT=[()=>'Moedas de ouro ×'+(20+Math.floor(R()*60)),()=>'Poção de vida',()=>'Cristal azul raro',()=>'Pergaminho de magia',()=>'Amuleto de cristal',()=>'Chave antiga'];
  const loot=n=>{const a=[];for(let i=0;i<n;i++)a.push(LOOT[Math.floor(R()*LOOT.length)]);return a;};
  const chest=(L,x,z,ry,lt)=>{const y=LVF[L]+fl0(L,x,z),g=new T.Group();g.position.set(x,y,z);g.rotation.y=ry;lvGroups[L].add(g);
   const B=Mg(),Lid=Mg();box(B,1.0,.5,.62,'#7a4a24',mat(0,.25,0));for(const sx of [-.42,0,.42])box(B,.07,.52,.66,'#3c3c44',mat(sx,.25,0));box(B,1.04,.06,.66,'#c9a24a',mat(0,.5,0));
   Lid.add(new T.CylinderGeometry(.31,.31,1.0,10,1,false,0,PI),facet(new T.Color('#8a5428')),mat(0,0,.31,0,0,PI/2));for(const sx of [-.42,.42])Lid.add(new T.CylinderGeometry(.325,.325,.07,10,1,false,0,PI),'#3c3c44',mat(sx,0,.31,0,0,PI/2));
   box(Lid,.14,.16,.06,'#d8b04a',mat(0,-.02,.64));
   const q={type:'chest',site:s,L,x,y:y+.4,z,label:'Abrir o baú',open:false,t:0,loot:lt,act(){if(q.open)return;q.open=true;q.t=0;
     const items=q.loot.map(f=>f());(window.arcanoInventario=window.arcanoInventario||[]).push(...items);
     getUI().show('✨ <b>Baú aberto!</b><br>'+items.map(i=>'+ '+i).join('<br>'));}};
   const md=window.arcanoBauModelo&&window.arcanoBauModelo(L>1?2:1);
   const bk=(X,Y,Z,nx,ny,nz)=>bakeFn(L)(X*Math.cos(ry)+Z*Math.sin(ry)+x,Y+y,-X*Math.sin(ry)+Z*Math.cos(ry)+z,nx,ny,nz);
   if(md)pendingBakes.push(()=>{   // v114: os mesmos baús novos do resto do mundo, com a luz da sala gravada na cor
     const assa=(g0,px,py,pz)=>{const p=g0.attributes.position,n=g0.attributes.normal,c=g0.attributes.color;for(let i=0;i<p.count;i++){const q=bk(p.getX(i)+px,p.getY(i)+py,p.getZ(i)+pz,n.getX(i),n.getY(i),n.getZ(i));c.setXYZ(i,Math.min(1.2,c.getX(i)*(q[0]*1.15+.05)),Math.min(1.2,c.getY(i)*(q[1]*1.15+.05)),Math.min(1.2,c.getZ(i)*(q[2]*1.15+.05)));}return new T.Mesh(g0,inMat);};
     const cx=new T.Group();cx.scale.setScalar(1.12);g.add(cx);cx.add(assa(md.corpo,0,0,0));const piv=new T.Group();piv.position.set(...md.eixo);piv.add(assa(md.tampa,...md.eixo));cx.add(piv);cx.traverse(o=>{o.name='Baú da mina';o.userData.semCongelar=true;});q.lid=piv;});
   else pendingBakes.push(()=>{g.add(new T.Mesh(B.build(bk),inMat));const piv=new T.Group();piv.position.set(0,.5,-.31);piv.add(new T.Mesh(Lid.build(bk),inMat));g.add(piv);q.lid=piv;});
   q.glow=halo('#ffd060',2.4,0);q.glow.position.set(0,.8,0);q.glow.visible=false;g.add(q.glow);   // v88: só aparece ao abrir (opacidade 0 também gastava um desenho)
   inter.push(q);obst(L,x,z,.62);return q;};
  const gold=(L,x,z,n)=>{const y=LVF[L]+fl0(L,x,z);for(let k=0;k<n;k++){const a=R()*TAU,r=R()*.6;PC[L].add(new T.CylinderGeometry(.07,.07,.02,8),(X,Y,Z)=>lin3([1,.78+.1*hash(X,Y,Z),.25]),mat(x+Math.cos(a)*r,y+.02+R()*.12*(1-r),z+Math.sin(a)*r,(R()-.5)*.6,0,(R()-.5)*.6));}addLight(L,x,y+.4,z,[1,.8,.3],.5,.4);};

  /* ================= Ruínas (site v90): pedra lavrada, murais, colunas, altar das orbes, estátua do mago ================= */
  const SD={N:2,S:3,W:LY.mir?1:0,E:LY.mir?0:1};  // lado da sala no desenho → lado da célula (as minas pares são espelhadas)
  const roomR=nm=>LY.rooms.find(r=>r.name===nm);
  // trechos contínuos de parede (sem aberturas) de uma sala: base de murais, pilastras e tochas
  const RUNS={};
  const runsOf=(L,room)=>{const k=L+':'+room;if(RUNS[k])return RUNS[k];const g=new Map();
   for(const w of walls(L,room)){if(w.c.stair||w.c.ramp)continue;const k2=w.sd+':'+(w.sd<2?w.c.I:w.c.J);if(!g.has(k2))g.set(k2,[]);g.get(k2).push(w);}
   const out=[];for(const arr of g.values()){arr.sort((a,b)=>a.sd<2?a.c.J-b.c.J:a.c.I-b.c.I);let r=null;
    for(const w of arr){const i=w.sd<2?w.c.J:w.c.I;if(r&&i===r.last+1&&Math.abs(w.c.y[0]-r.fl)<.01){r.ws.push(w);r.last=i;}else{r={ws:[w],last:i,sd:w.sd,fl:w.c.y[0],L,room};out.push(r);}}}
   for(const r of out){r.a=wallPt(r.ws[0].c,r.sd,0,0);r.b=wallPt(r.ws[r.ws.length-1].c,r.sd,1,0);r.len=r.ws.length*GC;r.nx=r.a.nx;r.nz=r.a.nz;
    r.ux=(r.b.x-r.a.x)/r.len;r.uz=(r.b.z-r.a.z)/r.len;r.ceil=Math.min(...r.ws.map(w=>w.c.ceil));r.busy=[];r.pil=[];}
   return RUNS[k]=out;};
  const at=(r,d,h,out)=>({x:r.a.x+r.ux*d+r.nx*(out||0),y:r.fl+h,z:r.a.z+r.uz*d+r.nz*(out||0),nx:r.nx,nz:r.nz});
  const freeAt=(r,d,half)=>r.busy.every(q=>Math.abs(q[0]-d)>q[1]+half);
  const ryOf=r=>Math.atan2(r.nx,r.nz);
  const pilaster=(L,r,d)=>{const p=at(r,d,0),ry=ryOf(r),B=PRu[L],H2=r.ceil,X=k=>p.x+r.nx*k,Z=k=>p.z+r.nz*k;
   box(B,.66,.36,.38,stone(.8),mat(X(.19),r.fl+.18,Z(.19),0,ry));
   box(B,.5,H2-.98,.24,stone(.96),mat(X(.12),r.fl+.36+(H2-.98)/2,Z(.12),0,ry));
   box(B,.7,.3,.36,stone(.86),mat(X(.18),r.fl+H2-.47,Z(.18),0,ry));r.pil.push(d);};
  const cornice=(L,r)=>{const B=PRu[L],ry=ryOf(r),m=at(r,r.len/2,0);
   box(B,r.len,.32,.32,stone(.84),mat(m.x+r.nx*.16,r.fl+r.ceil-.16,m.z+r.nz*.16,0,ry));
   box(B,r.len,.15,.12,stone(.74),mat(m.x+r.nx*.06,r.fl+.62,m.z+r.nz*.06,0,ry));};
  const beams=(L,room)=>{const R0=roomR(room);if(!R0||!R0.rect)return;const q=R0.rect,c0=cellAtL(L,(q[0]+q[2])/2,(q[1]+q[3])/2);if(!c0)return;
   const fl=c0.y[0],ce=c0.ceil,B=PRu[L],W=q[2]-q[0],Dd=q[3]-q[1];
   if(W<=Dd){for(let z=Math.ceil((q[1]+1.9)/4)*4;z<q[3]-1.9;z+=4)box(B,W,.42,.5,stone(.78),mat((q[0]+q[2])/2,fl+ce-.21,z));}
   else for(let x=Math.ceil((q[0]+1.9)/4)*4;x<q[2]-1.9;x+=4)box(B,.5,.42,Dd,stone(.78),mat(x,fl+ce-.21,(q[1]+q[3])/2));};
  const mod4=v=>{const q=((v%4)+4)%4;return Math.min(q,4-q);};
  // pilastras a cada 4 m (alinhadas com as vigas), nas pontas de cada trecho, cornija no alto e friso baixo
  const dress=(L,room,o2)=>{o2=o2||{};for(const r of runsOf(L,room)){cornice(L,r);const ds=[.34,r.len-.34];
    for(let d=GC;d<r.len-.5;d+=GC){const p=at(r,d,0);if(mod4(r.sd<2?p.z:p.x)<.05)ds.push(d);}
    for(const d of ds)if(freeAt(r,d,.4)&&r.pil.every(q=>Math.abs(q-d)>.8))pilaster(L,r,d);}
   if(!o2.noBeams)beams(L,room);};
  const torchesOn=(L,room,n,minD)=>{const cand=[];for(const r of runsOf(L,room))for(const d of r.pil)if(freeAt(r,d,.2))cand.push({r,d,p:at(r,d,0)});
   const out=[];for(const c of pick(cand,cand.length)){if(out.every(q=>Math.hypot(q.p.x-c.p.x,q.p.z-c.p.z)>minD))out.push(c);if(out.length>=n)break;}
   for(const c of out)torchP(L,at(c.r,c.d,Math.min(2.4,c.r.ceil-1),.25));};
  // aberturas entre salas: verga de pedra na altura do vão (cobre o degrau de parede acima) e ombreiras nos vãos largos
  const portals=(L,room)=>{const g=new Map();
   for(const c of cellsL(L)){if(c.room!==room)continue;for(let sd=0;sd<4;sd++){const nb=c.nb[sd];if(!nb||nb.room===room||c.door[sd])continue;
     const k=sd+':'+(sd<2?c.I:c.J)+':'+nb.room+':'+(nb.stair?1:0);if(!g.has(k))g.set(k,[]);g.get(k).push({c,sd,nb});}}
   const idx=e=>e.sd<2?e.c.J:e.c.I;
   for(const arr of g.values()){arr.sort((a,b)=>idx(a)-idx(b));let grp=[];const flush=()=>{if(grp.length)portal(L,grp);grp=[];};
    for(const e of arr){if(grp.length&&idx(e)!==idx(grp[grp.length-1])+1)flush();grp.push(e);}flush();}};
  const portal=(L,grp)=>{const e0=grp[0],e1=grp[grp.length-1],a=wallPt(e0.c,e0.sd,0,0),b=wallPt(e1.c,e1.sd,1,0),len=grp.length*GC,fl=e0.c.y[0];
   const nbTop=Math.min(...grp.map(e=>{const y=e.nb.y,ey=e.sd===0?[y[1],y[3]]:e.sd===1?[y[0],y[2]]:e.sd===2?[y[2],y[3]]:[y[0],y[1]];return Math.min(ey[0],ey[1])+e.nb.ceil;}));
   const top=Math.min(nbTop,fl+e0.c.ceil)-fl;if(top>=e0.c.ceil-.3)return;
   const ux=(b.x-a.x)/len,uz=(b.z-a.z)/len,nx=a.nx,nz=a.nz,ry=Math.atan2(nx,nz),mx=(a.x+b.x)/2,mz=(a.z+b.z)/2,B=PRu[L];
   box(B,len+.7,.55,.5,stone(.82),mat(mx+nx*.15,fl+top+.075,mz+nz*.15,0,ry));const ce=e0.c.ceil;if(top<ce-.95)box(B,len,.32,.32,stone(.84),mat(mx+nx*.16,fl+ce-.16,mz+nz*.16,0,ry));
   if(len>=4&&!e0.nb.stair&&e0.nb.ruin)for(const k of [-1,1]){const px=mx+ux*k*(len/2-.22)+nx*.06,pz=mz+uz*k*(len/2-.22)+nz*.06;box(B,.5,top-.2,.52,stone(.88),mat(px,fl+(top-.2)/2,pz,0,ry));obst(L,px,pz,.3);}};
  // murais: moldura de pedra, duas tochas, ponto de leitura; a pintura (canvas) é feita quando o andar é montado
  const MUR=[];
  const mural=(L,room,side,ch,o2)=>{o2=o2||{};const r=runsOf(L,room).filter(q=>q.sd===SD[side]).sort((p,q)=>q.len-p.len)[0];if(!r)return null;
   const y0=o2.y0!=null?o2.y0:r.ceil>=6?1.2:1.05,w=Math.min(o2.w||5.6,r.len-2.4,(r.ceil-y0-.75)*2.4),h=w/2.4,d=o2.d!=null?o2.d:r.len/2,ry=ryOf(r),B=PRu[L],e=.24,fc=stone(.7);
   const m={L,ch,r,d,w,h,y0,ry,p:at(r,d,y0+h/2,.07)};MUR.push(m);r.busy.push([d,w/2+1.25]);
   for(const ws of r.ws){const t=(r.sd<2?(GZ0+ws.c.J*GC+1-r.a.z)*r.uz:(GX0+ws.c.I*GC+1-r.a.x)*r.ux);if(Math.abs(t-d)<w/2+2.2)busySide.add(sideKey(ws.c,r.sd));}
   const f=(dd,hh)=>at(r,dd,hh,.02);
   {const q=f(d,y0-e/2);box(B,w+2*e,e,.17,fc,mat(q.x,q.y,q.z,0,ry));}{const q=f(d,y0+h+e/2);box(B,w+2*e,e,.17,fc,mat(q.x,q.y,q.z,0,ry));}
   for(const k of [-1,1]){const q=f(d+k*(w/2+e/2),y0+h/2);box(B,e,h,.17,fc,mat(q.x,q.y,q.z,0,ry));}
   if(!o2.noTorch)for(const k of [-1,1])torchP(L,at(r,d+k*(w/2+.8),y0+h*.75,.06));
   const W=mobile?640:1024,Hh=Math.round(W/2.4);m.paint=()=>m.cv||(m.cv=pintaMural(ch,st,W,Hh,s.seed));m.paintBig=()=>(!mobile&&m.cv)||pintaMural(ch,st,1024,427,s.seed);
   const ip=o2.ip||at(r,d,0,1.5);
   const q={type:'mural',site:s,L,x:ip.x,y:r.fl+1.2,z:ip.z,open:false,t:0,ch,m,get label(){return getUI().loreQ===q?'Fechar o mural':'Ler o mural';},act(){const U=getUI();if(U.loreQ===q)U.closeLore();else U.lore(q);}};
   inter.push(q);m.q=q;return m;};
  const muralMesh=m=>{const cv=m.paint(),tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
   const g=new T.PlaneGeometry(m.w,m.h,10,4);g.applyMatrix4(mat(m.p.x,m.p.y,m.p.z,0,m.ry));
   const pa=g.attributes.position,cl=new Float32Array(pa.count*3),bk=bakeFn(m.L);
   for(let i=0;i<pa.count;i++){const c=bk(pa.getX(i),pa.getY(i),pa.getZ(i),m.r.nx,0,m.r.nz);cl[i*3]=Math.min(1.3,c[0]*1.45+.025);cl[i*3+1]=Math.min(1.3,c[1]*1.45+.025);cl[i*3+2]=Math.min(1.3,c[2]*1.45+.03);}
   g.setAttribute('color',new T.BufferAttribute(cl,3));
   const me=new T.Mesh(g,new T.MeshBasicMaterial({map:tex,vertexColors:true,fog:false}));me.name='Mural '+ROMAN[m.ch]+' · '+HIST[m.ch].t;lvGroups[m.L].add(me);m.mesh=me;m.tex=tex;};
  // selo das sete ilhas no piso (salão da entrada e arena do chefe)
  const SEL=[];let selTex=null;const seal=(L,x,z,rad)=>SEL.push({L,x,z,rad});
  const sealMesh=q=>{if(!selTex){selTex=new T.CanvasTexture(pintaSelo(st,mobile?256:512,s.seed));selTex.colorSpace=T.SRGBColorSpace;selTex.anisotropy=4;}
   const g=new T.CircleGeometry(q.rad,40);g.rotateX(-PI/2);g.translate(q.x,LVF[q.L]+fl0(q.L,q.x,q.z)+.012,q.z);
   const pa=g.attributes.position,cl=new Float32Array(pa.count*3),bk=bakeFn(q.L);for(let i=0;i<pa.count;i++){const c=bk(pa.getX(i),pa.getY(i),pa.getZ(i),0,1,0);cl[i*3]=c[0]*1.25;cl[i*3+1]=c[1]*1.25;cl[i*3+2]=c[2]*1.25;}
   g.setAttribute('color',new T.BufferAttribute(cl,3));
   const me=new T.Mesh(g,new T.MeshBasicMaterial({map:selTex,vertexColors:true,fog:false,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));
   me.name='Selo das sete ilhas';me.renderOrder=1;lvGroups[q.L].add(me);};
  // coluna lavrada (inteira ou quebrada, com tambores caídos em direções do desenho)
  const pillar=(L,x,z,broken,drums)=>{const c=cellAtL(L,x,z);if(!c)return;const y=LVF[L]+fl0(L,x,z),ce=c.ceil,B=PRu[L],cyl=(r1,r2,h,col,m)=>B.add(new T.CylinderGeometry(r1,r2,h,16,1),facet(new T.Color(col)),m);
   box(B,1.12,.36,1.12,stone(.78),mat(x,y+.18,z));cyl(.56,.6,.28,stone(.86),mat(x,y+.5,z));
   if(!broken){const h=ce-1.28;cyl(.45,.49,h,stone(.96),mat(x,y+.64+h/2,z));cyl(.62,.47,.32,stone(.86),mat(x,y+ce-.48,z));box(B,1.3,.32,1.3,stone(.8),mat(x,y+ce-.16,z));}
   else{const h=1.1+R()*1.4,g=new T.CylinderGeometry(.45,.49,h,16,3),p=g.attributes.position,sp=R()*TAU;
    for(let i=0;i<p.count;i++)if(p.getY(i)>h/2-1e-3){const X=p.getX(i),Z=p.getZ(i),a=Math.atan2(Z,X),q=X*X+Z*Z<1e-6?.5:.5+.5*Math.sin(a*5+sp);p.setY(i,h/2-.15-.3*q-.12*(1+Math.sin(a*3+sp)));}
    B.add(g,facet(new T.Color(stone(.96))),mat(x,y+.64+h/2,z));
    for(const dd of (drums||[[1.6,0],[-1.2,1.1]])){const lx=x+MX(dd[0]),lz=z+dd[1],ln=.7+R()*.5;cyl(.45,.45,ln,stone(.92),mat(lx,y+.45,lz,0,R()*TAU,PI/2));obst(L,lx,lz,.5);}}
   obst(L,x,z,.62);};
  const blocks=(L,x,z,n,sp)=>{const y=LVF[L]+fl0(L,x,z),B=PRu[L];for(let k=0;k<n;k++){const w=.35+R()*.45,h2=.22+R()*.25,dd=.3+R()*.4;
    box(B,w,h2,dd,stone(.7+R()*.22),mat(x+(R()-.5)*sp,y+h2/2-.03,z+(R()-.5)*sp,(R()-.5)*.25,R()*TAU,(R()-.5)*.25));}};
  // paredes de ruína: blocos caídos no pé da parede e raízes/trepadeiras descendo da cornija (fora dos murais)
  const ruinWallDeco=(L,w)=>{const c=w.c;if(busySide.has(sideKey(c,w.sd)))return;
   if(R()<.12){const p=wallPt(c,w.sd,.2+R()*.6,0,.45);blocks(L,p.x,p.z,2+Math.floor(R()*3),.8);}
   if(R()<(L<2?.2:.08)){const p=wallPt(c,w.sd,.15+R()*.7,c.ceil-.34,.34);vine(L,p,Math.min(c.ceil-1.2,(L<2?.9:.6)+R()*2.2));}};
  // altar das orbes (Salão A): nove orbes nas cores das Esferas de Poder em volta de uma orbe de luz
  const orbAltar=(L,x,z)=>{const y=LVF[L]+fl0(L,x,z),B=PRu[L],cyl=(r1,r2,h,col,m,sg)=>B.add(new T.CylinderGeometry(r1,r2,h,sg||28),facet(new T.Color(col)),m);
   cyl(1.75,1.9,.3,stone(.78),mat(x,y+.15,z));cyl(1.45,1.5,.16,stone(.86),mat(x,y+.38,z));cyl(.42,.55,.95,stone(.9),mat(x,y+.935,z),14);
   for(let i=0;i<9;i++){const a=i/9*TAU,px=x+Math.cos(a)*1.3,pz=z+Math.sin(a)*1.3,c=new T.Color(ORBC[i]);
    cyl(.13,.17,.75,stone(.92),mat(px,y+.835,pz),8);cyl(.2,.14,.1,stone(.8),mat(px,y+1.26,pz),8);
    PC[L].add(new T.SphereGeometry(.15,12,9),(X,Y,Z,nx,ny,nz)=>{const k=.7+.4*Math.max(0,ny);return [c.r*k,c.g*k,c.b*k];},mat(px,y+1.45,pz));
    const h=halo(ORBC[i],1.1,.6);h.position.set(px,y+1.45,pz);lvGroups[L].add(h);o.flick.push(h);addLight(L,px,y+1.5,pz,[c.r*1.3,c.g*1.3,c.b*1.3],.6,.3);}
   PC[L].add(new T.SphereGeometry(.24,16,12),(X,Y,Z,nx,ny,nz)=>lin3([.98,.94,.8].map(v=>v*(.8+.2*Math.max(0,ny)))),mat(x,y+1.65,z));
   {const h=halo('#fff1c4',2.2,.55);h.position.set(x,y+1.65,z);lvGroups[L].add(h);o.flick.push(h);}addLight(L,x,y+1.8,z,[1,.92,.7],1.2,.18);
   obst(L,x,z,1.95);};
  // estátua do mago (encapuzado, manto até o chão): cajado na mão direita e a orbe erguida na esquerda
  const statue=(L,x,z,ry,sc,yb)=>{const y0=LVF[L]+fl0(L,x,z)+(yb||0),S2=sc||1,B=PR[L],M0=new T.Matrix4().compose(new T.Vector3(x,y0,z),new T.Quaternion().setFromEuler(new T.Euler(0,ry,0)),new T.Vector3(S2,S2,S2));
   const add=(geo,c,lm)=>B.add(geo,facet(new T.Color(c)),M0.clone().multiply(lm)),P3=(a,b2,c)=>{const v=new T.Vector3(a,b2,c).applyMatrix4(M0);return [v.x,v.y,v.z];};
   const C1='#cdc6b4',C2='#bcb4a0',C3='#a39a85';
   add(new T.BoxGeometry(1.7,.85,1.7),C3,mat(0,.425,0));add(new T.BoxGeometry(1.92,.18,1.92),C2,mat(0,.09,0));add(new T.BoxGeometry(1.84,.14,1.84),C2,mat(0,.79,0));
   const robe=new T.CylinderGeometry(.34,.8,1.9,20,6);{const p=robe.attributes.position;for(let i=0;i<p.count;i++){const X=p.getX(i),Y=p.getY(i),Z=p.getZ(i),a=Math.atan2(Z,X),t=(.95-Y)/1.9,k=1+.08*t*Math.sin(a*7)+.03*Math.sin(a*13);p.setXYZ(i,X*k,Y,Z*k);}}
   add(robe,C1,mat(0,.85+.95,0));
   add(new T.CylinderGeometry(.3,.35,.42,14),C1,mat(0,2.96,0));
   add(new T.SphereGeometry(.46,14,8,0,TAU,0,PI/2),C2,mat(0,2.88,-.02,0,0,0,1,.55,.9));
   add(new T.SphereGeometry(.27,14,12),C2,mat(0,3.36,-.03,0,0,0,1,1.18,1.1));
   add(new T.ConeGeometry(.15,.36,10),C2,mat(0,3.55,-.25,-1.05,0,0));
   add(new T.SphereGeometry(.17,12,10),'#3a3630',mat(0,3.32,.21,0,0,0,1,1.2,.5));
   const sh=[.36,2.98,0],hr=[.52,3.22,.3],sl=[-.36,2.98,0],hl=[-.4,3.55,.38];
   log(B,P3(...sh),P3(...hr),.1*S2,C1,8);log(B,P3(...sl),P3(...hl),.1*S2,C1,8);
   add(new T.SphereGeometry(.09,8,6),C1,mat(...hr));add(new T.SphereGeometry(.09,8,6),C1,mat(...hl));
   log(B,P3(.55,.9,.3),P3(.55,4.1,.3),.045*S2,'#8a7a62',7);add(new T.TorusGeometry(.16,.03,6,14),C3,mat(.55,4.2,.3,0,PI/2,0));
   const orbW=P3(-.4,3.78,.42),stW=P3(.55,4.12,.3);
   PC[L].add(new T.SphereGeometry(.22*S2,16,12),(X,Y,Z,nx,ny,nz)=>lin3([.98,.93,.72].map(v=>v*(.8+.25*Math.max(0,ny)))),mat(...orbW));
   crystal(PC[L],stW[0],stW[1],stW[2],0,1,0,.5*S2,.1*S2,PAL_PURP);
   {const h=halo('#fff1c4',2.6,.6);h.position.set(...orbW);lvGroups[L].add(h);o.flick.push(h);addLight(L,orbW[0],orbW[1],orbW[2],[1,.92,.7],1.7,.11);}
   {const h=halo('#b070ff',1.4,.5);h.position.set(stW[0],stW[1]+.3,stW[2]);lvGroups[L].add(h);o.flick.push(h);}
   obst(L,x,z,1.15*S2);};

  /* ---- os murais contam a história na ordem da descida ---- */
  mural(0,'salao','N',0,{w:6.4});mural(1,'vestibulo','S',1);mural(1,'arenaB','W',2,{w:7.2});mural(1,'arenaA','E',3,{w:7.2});mural(2,'arenaC','S',4,{w:7.2});
  mural(2,'boss','S',5,{w:7.2,y0:5.3,ip:{x:MX(12),z:.6}});
  for(const [L,rm] of [[0,'salao'],[1,'vestibulo'],[1,'arenaA'],[1,'arenaB'],[1,'secreta1'],[2,'arenaC'],[2,'galeria2'],[2,'antessala'],[2,'boss'],[2,'secreta2']])portals(L,rm);
  dress(0,'salao');dress(1,'vestibulo');dress(1,'arenaA');dress(1,'arenaB');dress(1,'secreta1',{noBeams:true});
  dress(2,'arenaC');dress(2,'galeria2',{noBeams:true});dress(2,'antessala');dress(2,'boss');dress(2,'secreta2',{noBeams:true});
  torchesOn(0,'salao',4,6);torchesOn(1,'vestibulo',2,5);torchesOn(1,'arenaA',4,7);torchesOn(1,'arenaB',4,7);
  torchesOn(2,'arenaC',4,7);torchesOn(2,'galeria2',3,5);torchesOn(2,'antessala',2,5);torchesOn(2,'boss',4,8);
  /* ---- Andar 0: a boca da mina e o salão antigo ---- */
  {const B=PR[0];
   rails(B,-6.5,PZ+.4,()=>0,.6,MX(0));box(B,1.1,.5,.35,'#5a3a22',mat(MX(0),.25,-6.8));hollowCart(B,PC[0],R,MX(0),.08,-5,.04,true);
   if(O){const w=s.toW(MX(0),-5);O.addBox({x:w.x,z:w.z,hw:.65,hd:.85,rot:s.rot,ymin:s.g-3,ymax:s.g+4});}
   // veio de cristal que trouxe os mineiros até o salão
   {const cx=MX(7),cz=-7.2;for(let k=0;k<9;k++){const a=k/9*TAU+R()*.2;boulder(PB[0],cx+Math.cos(a)*1.25,.15,cz+Math.sin(a)*1.25,.38+R()*.15,1.2,.7,1,0);}
    boulder(PB[0],cx,.05,cz,1.05,1,.45,1,0);for(let k=0;k<6;k++){const a=R()*TAU;flower(0,cx+Math.cos(a)*1.9,0,cz+Math.sin(a)*1.9);}cluster(PC[0],R,cx,.5,cz,2.4,0,0);addLight(0,cx,1.6,cz,[.3,.7,1.1],3.2,.1);obst(0,cx,cz,1.45);
    o.crys={x:cx,z:cz};}
   // acampamento dos mineiros
   {const ax=MX(-7),az=.1;for(let k=0;k<8;k++){const a=k/8*TAU;rock(B,R,ax+Math.cos(a)*.45,.08,az+Math.sin(a)*.45,.14,1,.7,1,'#6a6a70',null,0,0);}
    for(let k=0;k<3;k++){const a=k/3*TAU;log(B,[ax+Math.cos(a)*.4,.08,az+Math.sin(a)*.4],[ax-Math.cos(a)*.1,.3,az-Math.sin(a)*.1],.05,'#4a3020',5);}
    fire(0,ax,.12,az,1);{const h=halo('#ff8a30',2.4,.8);h.position.set(ax,.6,az);lvGroups[0].add(h);o.flick.push(h);}addLight(0,ax,.7,az,[1,.55,.22],1.8,.18);obst(0,ax,az,.6);
    crate(B,MX(-9.2),0,1.2,.75,.3);crate(B,MX(-9.4),0,.15,.6,-.2);barrel(B,MX(-9.2),0,-1.3);
    box(B,1.6,.12,.7,'#8a3a32',mat(MX(-5.4),.06,-1.25,0,.2));box(B,.5,.16,.6,'#c9b48a',mat(MX(-6),.12,-1.15,0,.2));
    obst(0,MX(-9.3),.7,.75);obst(0,MX(-9.2),-1.3,.42);}
   // quem achou o salão deixou ferramentas e caixotes perto do mural
   log(B,[MX(-9.3),0,-15.1],[MX(-9.45),1.1,-15.4],.035,'#8a6a42',5);log(B,[MX(-9.55),1.05,-15.45],[MX(-9.05),1.15,-15.3],.05,'#5a5d63',5);
   crate(B,MX(-8.9),0,-5.3,.7,.25);crate(B,MX(-8.8),.7,-5.25,.5,.6);obst(0,MX(-8.9),-5.3,.6);
   seal(0,MX(0),-11,1.7);pillar(0,MX(5.6),-13.2,true,[[-1.7,.9],[1.3,1.4]]);
   blocks(0,MX(8.8),-14.9,5,1.1);blocks(0,MX(-9),-9.5,3,.9);}
  /* ---- Andar 1: vestíbulo, Salão B (oeste) e Salão A (leste) ---- */
  {pillar(1,MX(-18.5),-10.5);pillar(1,MX(-18.5),-1.5);pillar(1,MX(-5.5),-1.5);pillar(1,MX(-12),.1,true,[[-1.7,-.9],[1.5,-1.3]]);
   wallCrystals(1,'arenaB',2);blocks(1,MX(-20.8),.8,5,1.2);blocks(1,MX(-3.4),1,3,.8);
   orbAltar(1,MX(18.2),-21);
   pillar(1,MX(10.5),-26.5);pillar(1,MX(10.5),-15.5);pillar(1,MX(21.2),-26.8);pillar(1,MX(21.2),-15.2);
   wallCrystals(1,'arenaA',2);blocks(1,MX(7.2),-28.8,4,1);
   chest(1,MX(19),-39.1,0,loot(2));gold(1,MX(16),-38.4,26);gold(1,MX(22.4),-38.6,14);wallCrystals(1,'secreta1',3);
   {const g=lantern(PR[1],PG[1],MX(21.6),-9+.62,-39.2,1.05);addLight(1,g[0],g[1],g[2],[1,.62,.3],1.2,.3);}}
  /* ---- Andar 2: Salão C, galeria, antessala, sala do chefe ---- */
  {pillar(2,MX(-20.5),-10.5);pillar(2,MX(-20.5),-1.5);pillar(2,MX(-9.5),-1.2,true,[[1.5,-1.1],[-1.3,-1.4]]);
   wallCrystals(2,'arenaC',3,PAL_PURP);blocks(2,MX(-22.6),-12.6,4,1);
   blocks(2,MX(2),-13.3,4,1.4);
   brazier(2,MX(9.3),-18.6);brazier(2,MX(12.7),-18.6);
   {const dx=MX(12),dz=4.6,B=PRu[2];[[3.2,.25],[2.6,.5],[2.0,.75]].forEach(([r,h],i)=>{B.add(new T.CylinderGeometry(r,r+.08,.25,32),facet(new T.Color(stone(i%2?.8:.88))),mat(dx,-18+h-.125,dz));s.plat.push({L:2,x:dx,z:dz,r:r-.1,h});});
    statue(2,dx,dz,PI,1.05,.75);}
   pillar(2,MX(3.5),-4.5);pillar(2,MX(3.5),3);pillar(2,MX(20.5),-4.5);pillar(2,MX(20.5),3);
   brazier(2,MX(6.6),-5.8);brazier(2,MX(17.4),-5.8);
   wallCrystals(2,'boss',4,PAL_PURP);seal(2,MX(12),-2,2.5);
   chest(2,MX(19.6),6.7,PI,loot(3));gold(2,MX(21.2),5.6,30);
   chest(2,MX(-19),7.1,PI,loot(2));gold(2,MX(-22.2),6.1,22);gold(2,MX(-15.8),6.3,12);wallCrystals(2,'secreta2',3,PAL_PURP);
   {const g=lantern(PR[2],PG[2],MX(-16.2),-18+.62,5,1.05);addLight(2,g[0],g[1],g[2],[1,.62,.3],1.2,.3);}}
  decorate(0);decorate(1);decorate(2);
  /* ---- Portão do chefe ---- */
  {const G=LY.gate,y=-18,B=PRu[2],gx=G.x,gz=G.z,hw=2.3,hh=4.6;
   for(const sx of [-1,1]){const px=gx+sx*(hw+.35);box(B,.75,5.2,1.0,stone(.84),mat(px,y+2.6,gz));for(let k=0;k<5;k++)box(B,.85,.12,1.08,stone(.7),mat(px,y+.5+k*1.05,gz));
    box(B,.95,.5,1.2,stone(.72),mat(px,y+.25,gz));}
   box(B,hw*2+1.6,.7,1.1,stone(.84),mat(gx,y+hh+.35,gz));box(B,hw*2+1.9,.18,1.2,stone(.7),mat(gx,y+hh+.75,gz));
   for(let k=-2;k<=2;k++)box(B,.5,.5,.12,stone(.98),mat(gx+k*1.0,y+hh+.35,gz-.56,0,0,PI/4));
   const leaves=[];for(const sx of [-1,1]){const piv=new T.Group();piv.position.set(gx+sx*hw,y,gz);lvGroups[2].add(piv);
    const D2=Mg();for(let k=0;k<5;k++)box(D2,hw/5-.03,hh,.16,k%2?'#6a3f22':'#5a341c',mat(-sx*(hw/10+k*hw/5),hh/2,0));
    for(const yy of [.6,2.3,4.0])box(D2,hw-.05,.16,.2,'#2f2f36',mat(-sx*hw/2,yy,0));
    for(const yy of [.6,2.3,4.0])for(let k=0;k<5;k++)D2.add(new T.SphereGeometry(.045,6,4),'#8a8a96',mat(-sx*(.25+k*hw/5.2),yy,-.11));
    D2.add(new T.TorusGeometry(.14,.03,5,10),'#9a8a5a',mat(-sx*(hw-.35),2.0,-.13));
    pendingBakes.push(()=>{piv.add(new T.Mesh(D2.build((X,Y,Z,nx,ny,nz)=>bakeFn(2)(X+gx+sx*hw,Y+y,Z+gz,nx,ny,nz)),inMat));});leaves.push({piv,sx});}
   G.leaves=leaves;inter.push({type:'gate',site:s,L:2,x:gx,y:y+1.5,z:gz-1.2,label:'Abrir o portão do chefe',open:false,t:0,G,act(){if(this.open)return;this.open=true;this.t=0;getUI().show('O portão range e se abre…<br><b>Sala do Chefe</b>');}});}
  /* ---- Paredes rachadas (salas secretas) ---- */
  for(const q of LY.secrets){const q0=q,L=q.L,y=q.y,h=q.ceil+.3,wid=GC+.7,g=new T.Group();g.position.set(q.x,y,q.z);g.rotation.y=q.axis==='x'?PI/2:0;lvGroups[L].add(g);
   const Bw=Mg(),gg=new T.BoxGeometry(wid,h,.7,10,9,2),p=gg.attributes.position;
   for(let i=0;i<p.count;i++){const X=p.getX(i),Y=p.getY(i),Z=p.getZ(i),k=hash(Math.round(X*8),Math.round(Y*8),Math.round(Z*8));
    p.setXYZ(i,X+(k-.5)*.12,Y+(hash(Math.round(Y*8),Math.round(Z*8),Math.round(X*8))-.5)*.12,Z+.16*N3(X*1.3,Y*1.3,Z,s.seed)+(k-.5)*.1);}
   const pal=q.cells.some(c=>c.ruin)?rp.w.map(v=>v*.9):PALS[L].w;
   Bw.add(gg,(X,Y,Z,nx,ny,nz)=>{const cr=Math.abs(N3(X*1.5+.3,Y*1.3,Z*.5,9)+.5*N3(Y*2.1,X*1.9,1,4));if(cr<.09)return lin3([.35,.75,1]);
    const j=.78+.3*hash(nx,ny,nz);return lin3([pal[0]*j,pal[1]*j,pal[2]*j]);},mat(0,h/2-.05,0));
   const ry=g.rotation.y;
   pendingBakes.push(()=>{const m=new T.Mesh(Bw.build((X,Y,Z,nx,ny,nz)=>{const q=bakeFn(L)(X*Math.cos(ry)+Z*Math.sin(ry)+q0.x,Y+y,-X*Math.sin(ry)+Z*Math.cos(ry)+q0.z,nx,ny,nz);return [q[0]+.05,q[1]+.05,q[2]+.07];}),q0.cells.some(c=>c.ruin)?ruinPropMat:inMat);g.add(m);});
   const gl=halo('#6fd0ff',.9,.25);gl.position.set(0,1.1,.45);g.add(gl);o.flick.push(gl);addLight(L,q.x,y+1.2,q.z,[.3,.7,1.1],.45,.5);
   inter.push({type:'secret',site:s,L,x:q.x,y:y+1.2,z:q.z,label:'Parede rachada — empurrar',open:false,t:0,q,g,act(){if(this.open)return;this.open=true;this.t=0;getUI().show('A parede rachada desmorona…<br><b>Passagem secreta!</b>');}});}

  /* ---- Malha das paredes, pisos e tetos ---- */
  const bakeCache=[];
  function bakeFn(L){if(bakeCache[L])return bakeCache[L];const Ls=lights[L],amb=L===0?[.24,.23,.27]:[.18,.19,.25];
   return bakeCache[L]=(x,y,z,nx,ny,nz)=>{let r=amb[0],g=amb[1],b=amb[2];
    for(const q of Ls){const dx=q.x-x,dy=q.y-y,dz=q.z-z,d2=dx*dx+dy*dy+dz*dz;if(d2>q.r2)continue;const d=Math.sqrt(d2)+1e-3,lam=Math.max(.22,(dx*nx+dy*ny+dz*nz)/d*.62+.48),k=q.k/(1+d2*q.f)*lam;r+=k*q.c[0];g+=k*q.c[1];b+=k*q.c[2];}
    const kf=.66+.48*Math.max(0,nx*.33+ny*.72+nz*.6),qz=v=>{v=Math.min(1.12,v*kf);return v*.6+Math.floor(v*6)/6*.4;};return [L22(qz(r)),L22(qz(g)),L22(qz(b))];};}
  const kk=(x,y,z)=>Math.round(x*20)+','+Math.round(y*20)+','+Math.round(z*20);
  // site v90: duas malhas por andar — rocha (túnel da boca, acampamento, passagens secretas) e ruína (pedra lavrada)
  function levelMesh(L){const PA=[],CA=[],PB2=[],CB2=[],seam=new Set(),pal=PALS[L],list=cellsL(L);let P=PA,C=CA;
   const use=c=>{if(c.ruin){P=PB2;C=CB2;}else{P=PA;C=CA;}};
   const SPEC=[];for(const c of list)if(!c.stair&&!c.ramp){SPEC.push(c.y[0],c.y[0]+c.ceil);}
   const ylist=(lo,hi)=>{const a=[lo,hi];for(let y=Math.ceil(lo*2+1e-6)/2;y<hi-1e-6;y+=.5)a.push(y);for(const h of SPEC)if(h>lo+1e-6&&h<hi-1e-6)a.push(h);a.sort((p,q)=>p-q);return a.filter((v,i)=>i===0||v-a[i-1]>.015);};
   const tri=(a,b,c,want)=>{const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];
    const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx,o2=(nx*want[0]+ny*want[1]+nz*want[2])<0?[a,c,b]:[a,b,c];for(const p of o2){P.push(p[0],p[1],p[2]);C.push(p[3],p[4],p[5]);}};
   const grid=(G,nu,nv,want)=>{for(let v=0;v<nv;v++)for(let u=0;u<nu;u++){const a=G[v*(nu+1)+u],b=G[v*(nu+1)+u+1],c=G[(v+1)*(nu+1)+u],d=G[(v+1)*(nu+1)+u+1];tri(a,b,d,want);tri(a,d,c,want);}};
   const vtx=(x,y,z,col,ey)=>{const d=D(x,y,z,L),X=x+d[0],Y=y+d[1]+(ey||0),Z=z+d[2],c=col(X,Y,Z);return [X,Y,Z,L22(c[0]),L22(c[1]),L22(c[2])];};
   const wallCol=fl=>(X,Y,Z)=>{const h=Y-fl;let [r,g,b]=pal.w;const band=.5+.5*Math.sin(Y*2.4+N3(X*.25,0,Z*.25,2)*2.2);
    const sh=.84+.24*band+.12*(hash(Math.round(X*3),Math.round(Y*3),Math.round(Z*3))-.5);r*=sh;g*=sh;b*=sh;
    const cr=Math.abs(N3(X*.9+3,Y*.8,Z*.9,9)+.6*N3(Z*1.7,X*1.6,Y*1.9,11));if(cr<.1&&N3(X*.4,Y*.45,Z*.4,2)>-.2){const k=.28+cr*5;r*=k;g*=k;b*=k;}
    if(Math.abs(N3(X*.33,Y*.42,Z*.33,12)+.5*N3(Z*.6,Y*.7,X*.6,3))<.04){r*=.3;g*=.3;b*=.34;}
    if(pal.moss&&h<.6&&N3(X*.6,0,Z*.6,13)>.25){const m=(1-h/.6)*.55;r+=(.3-r)*m;g+=(.42-g)*m;b+=(.25-b)*m;}
    if(h<.22){r*=.78;g*=.78;b*=.78;}return [r,g,b];};
   const floorCol=c=>(X,Y,Z)=>{let [r,g,b]=pal.f;const v=.84+.16*N3(X*1.7,0,Z*1.7,14)+.08*(hash(Math.round(X*4),1,Math.round(Z*4))-.5);r*=v;g*=v;b*=v;
    if(pal.moss&&c.room!=='boss'&&c.room!=='antessala'){const m=N3(X*.45,0,Z*.45,21)+.4*N3(X*1.3,0,Z*1.3,22);if(m>.35){const k=Math.min(.75,(m-.35)*2);r+=(.33-r)*k;g+=(.5-g)*k;b+=(.27-b)*k;}}
    if(c.room==='boss'||c.room==='antessala'){const fx=Math.abs(((X/1.6)%1+1)%1-.5),fz=Math.abs(((Z/1.6)%1+1)%1-.5);if(fx>.45||fz>.45){r*=.55;g*=.55;b*=.55;}else{r=r*.8+.08;g=g*.8+.07;b=b*.8+.1;}}
    return [r,g,b];};
   const ceilCol=(X,Y,Z)=>{let [r,g,b]=pal.c;const v=.8+.25*(.5+.5*N3(X*.7,Y*.5,Z*.7,15));if(Math.abs(N3(X*.9,Y,Z*.9,16))<.06)return [r*.45,g*.45,b*.45];return [r*v,g*v,b*v];};
   // cores da ruína (antes do L22): pedra de cada mina, sujeira no pé da parede, musgo nos andares de cima (a textura dá os blocos)
   const rWall=fl=>(X,Y,Z)=>{const h=Y-fl;let [r,g,b]=rp.w,k=.94+.09*N3(X*.21,Y*.17,Z*.21,5);if(h<.6)k*=.7+.5*h;
    if(pal.moss&&h<.5&&N3(X*.6,0,Z*.6,13)>.3){const m=(1-h/.5)*.45;r+=(.3-r)*m;g+=(.42-g)*m;b+=(.25-b)*m;}return [r*k,g*k,b*k];};
   const rFloor=(X,Y,Z)=>{let [r,g,b]=rp.f;const k=.92+.1*N3(X*.37,0,Z*.37,14);
    if(pal.moss){const m=N3(X*.45,0,Z*.45,21)+.4*N3(X*1.3,0,Z*1.3,22);if(m>.6){const q=Math.min(.45,(m-.6)*1.5);r+=(.33-r)*q;g+=(.5-g)*q;b+=(.27-b)*q;}}return [r*k,g*k,b*k];};
   const rCeil=(X,Y,Z)=>{const [r,g,b]=rp.c,k=.9+.1*N3(X*.3,Y,Z*.3,15);return [r*k,g*k,b*k];};
   for(const c of list){use(c);const WC=c.ruin?rWall:wallCol,x0=x0c(c),z0=z0c(c),x1=x0+GC,z1=z0+GC,yb=c.y,low=c.kind==='stair'?.4:0;
    for(let sd=0;sd<4;sd++){if(c.portal&&sd===3)continue;const nb=c.nb[sd];let ax,az,bx,bz,fa,fb,want,na,nbb;
     if(sd===0){ax=x0;az=z0;bx=x0;bz=z1;fa=yb[0];fb=yb[2];want=[1,0,0];if(nb){na=nb.y[1];nbb=nb.y[3];}}
     else if(sd===1){ax=x1;az=z0;bx=x1;bz=z1;fa=yb[1];fb=yb[3];want=[-1,0,0];if(nb){na=nb.y[0];nbb=nb.y[2];}}
     else if(sd===2){ax=x0;az=z0;bx=x1;bz=z0;fa=yb[0];fb=yb[1];want=[0,0,1];if(nb){na=nb.y[2];nbb=nb.y[3];}}
     else{ax=x0;az=z1;bx=x1;bz=z1;fa=yb[2];fb=yb[3];want=[0,0,-1];if(nb){na=nb.y[0];nbb=nb.y[1];}}
     if(!nb){const flat=Math.abs(fa-fb)<1e-6&&!low,YL=flat?ylist(fa,fa+c.ceil):null,nv=flat?YL.length-1:Math.max(2,Math.round((c.ceil+low)/.5)),G=[];
      for(let v=0;v<=nv;v++)for(let u=0;u<=K;u++){const t=u/K,fl=fa+(fb-fa)*t-low,y=flat?YL[v]:fl+(c.ceil+low)*v/nv,x=ax+(bx-ax)*t,z=az+(bz-az)*t;if(v===nv)seam.add(kk(x,y,z));G.push(vtx(x,y,z,WC(fl+low)));}
      grid(G,K,nv,want);}
     else{const tA=fa+c.ceil,tB=fb+c.ceil,nA=na+nb.ceil,nB=nbb+nb.ceil;
      if(nA<tA-.05||nB<tB-.05){const flat=Math.abs(nA-nB)<1e-6&&Math.abs(tA-tB)<1e-6,YL=flat?ylist(nA,tA):null,nv=flat?YL.length-1:Math.max(1,Math.round(Math.max(tA-nA,tB-nB)/.5)),G=[];
       for(let v=0;v<=nv;v++)for(let u=0;u<=K;u++){const t=u/K,lo=nA+(nB-nA)*t,hi=Math.max(lo,tA+(tB-tA)*t),y=flat?YL[v]:lo+(hi-lo)*v/nv,x=ax+(bx-ax)*t,z=az+(bz-az)*t;
        if(v===0||v===nv)seam.add(kk(x,y,z));G.push(vtx(x,y,z,WC(fa+(fb-fa)*t)));}
       grid(G,K,nv,want);}}}}
   for(const c of list){use(c);const x0=x0c(c),z0=z0c(c),low=c.kind==='stair'?.4:0,G=[],FC=c.ruin?rFloor:floorCol(c);
    for(let v=0;v<=K;v++)for(let u=0;u<=K;u++){const x=x0+u*sub,z=z0+v*sub,y=bil(c.y,u/K,v/K)-low,inner=u>0&&u<K&&v>0&&v<K&&!c.ruin;G.push(vtx(x,y,z,FC,inner?.07*N3(x*.8,0,z*.8,6):0));}
    grid(G,K,K,[0,1,0]);}
   for(const c of list){use(c);const x0=x0c(c),z0=z0c(c),G=[];
    for(let v=0;v<=K;v++)for(let u=0;u<=K;u++){const x=x0+u*sub,z=z0+v*sub,y=bil(c.y,u/K,v/K)+c.ceil;let up=0;
     if(!c.ruin&&!seam.has(kk(x,y,z)))up=.55*(.5+.5*N3(x*.5,0,z*.5,8))*(L===0&&z>PZ-3?Math.max(0,(PZ-.3-z)/2.7):1);G.push(vtx(x,y,z,c.ruin?rCeil:ceilCol,up));}
    grid(G,K,K,[0,-1,0]);}
   const bk=bakeFn(L),out=[];
   for(const [P,C,ruin] of [[PA,CA,false],[PB2,CB2,true]]){if(!P.length)continue;
   const NR=new Float32Array(P.length),DY=L===0?new Float32Array(P.length/3):null,ALB=L===0?new Float32Array(C):null;
   for(let i=0;i<P.length;i+=9){const ux=P[i+3]-P[i],uy=P[i+4]-P[i+1],uz=P[i+5]-P[i+2],vx=P[i+6]-P[i],vy=P[i+7]-P[i+1],vz=P[i+8]-P[i+2];
    let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;const l=Math.hypot(nx,ny,nz)||1;nx/=l;ny/=l;nz/=l;
    for(let k=0;k<3;k++){const j=i+k*3,q=bk(P[j],P[j+1],P[j+2],nx,ny,nz);C[j]*=q[0];C[j+1]*=q[1];C[j+2]*=q[2];NR[j]=nx;NR[j+1]=ny;NR[j+2]=nz;if(DY)DY[j/3]=dayK(P[j],P[j+1],P[j+2],nx,ny,nz);}}
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.setAttribute('normal',new T.BufferAttribute(NR,3));if(DY){g.setAttribute('aDay',new T.BufferAttribute(DY,1));g.setAttribute('aAlb',new T.BufferAttribute(ALB,3));}g.computeBoundingSphere();
   const m=new T.Mesh(g,ruin?(L===0?ruinDayMat:ruinMat):(L===0?rockDayMat:rockMat));m.name=(ruin?'Ruína · ':'Rocha · ')+LNAME[L];out.push(m);}
   return out;}
  // brilhos subindo do cristal do salão
  {const NS=mobile?20:40,sp=new Float32Array(NS*3),seeds=[];for(let i=0;i<NS;i++)seeds.push([R()*TAU,.4+R()*2,R()*4,.15+R()*.3]);
   const sg=new T.BufferGeometry();sg.setAttribute('position',new T.BufferAttribute(sp,3));
   const pts=new T.Points(sg,new T.PointsMaterial({map:haloTex,color:'#aef0ff',size:.12,transparent:true,opacity:.9,blending:T.AdditiveBlending,depthWrite:false}));pts.frustumCulled=false;lvGroups[0].add(pts);
   o.sparks.push({pts,sp,seeds,NS,x:o.crys.x,z:o.crys.z,y:.6});}
  // feixes de sol entrando pela boca (intensidade vem da luz de fora)
  {const c=document.createElement('canvas');c.width=32;c.height=128;const g=c.getContext('2d'),gr=g.createLinearGradient(0,128,0,0);
   gr.addColorStop(0,'rgba(255,255,255,0)');gr.addColorStop(.5,'rgba(255,255,255,.45)');gr.addColorStop(.86,'rgba(255,255,255,.85)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(0,0,32,128);
   g.globalCompositeOperation='destination-in';const gx=g.createLinearGradient(0,0,32,0);gx.addColorStop(0,'rgba(0,0,0,0)');gx.addColorStop(.5,'rgba(0,0,0,1)');gx.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gx;g.fillRect(0,0,32,128);
   const mt=new T.MeshBasicMaterial({map:new T.CanvasTexture(c),color:'#fff0c4',transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,fog:false});
   const dir=new T.Vector3(0,3.6,4.6).normalize();
   for(let k=0;k<11;k++){const len=8+R()*5,pl=new T.Mesh(new T.PlaneGeometry(.9+R()*1.8,len),mt);pl.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),dir);pl.rotateY(R()*PI);
    const zc=PZ-1.5-R()*5.5;pl.position.set((R()-.5)*3.2,1.3+(zc-(PZ-2.4))*-.05,zc);lvGroups[0].add(pl);}
   // mancha de luz do sol no chão da entrada (some à noite)
   const pm=new T.MeshBasicMaterial({map:haloTex,color:'#fff0c4',transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false,fog:false,polygonOffset:true,polygonOffsetFactor:-2});
   for(const [z,sx,sz] of [[PZ-2.5,4.2,6],[PZ-7.5,5.5,7],[-11,9,7]]){const m=new T.Mesh(new T.PlaneGeometry(1,1),pm);m.rotation.x=-PI/2;m.scale.set(sx,sz,1);m.position.set(0,.04,z);lvGroups[0].add(m);}
   o.rayMat=mt;o.poolMat=pm;}
  // monta um andar por vez (evita travar o jogo)
  // pronto: o descola.js afasta as superfícies que ficaram brigando (z-fighting) nos andares recém-montados
  let L=0;const step=()=>{if(L>2){for(const f of pendingBakes)f();o.ready=true;if(window.arcanoDescola)window.arcanoDescola.run({raiz:o.root});return;}
   const g=lvGroups[L];for(const m of levelMesh(L))g.add(m);const bk=bakeFn(L);g.add(new T.Mesh(PR[L].build(bk,L===0?dayK:null),L===0?propDayMat:inMat));g.add(new T.Mesh(PC[L].build(),crMat));g.add(new T.Mesh(PG[L].build(),glassIn));g.add(new T.Mesh(PL[L].build(bk,L===0?dayK:null),L===0?plantDayMat:plantMat));g.add(new T.Mesh(PB[L].build(bk,L===0?dayK:null),L===0?rockDayMat:rockMat));
   if(PRu[L].size)g.add(new T.Mesh(PRu[L].build(bk,L===0?dayK:null),L===0?ruinPropDayMat:ruinPropMat));
   for(const m of MUR)if(m.L===L)muralMesh(m);for(const q of SEL)if(q.L===L)sealMesh(q);
   L++;setTimeout(step,30);};step();
 }

 /* ================= Piso, paredes, câmera ================= */
 const pY=()=>{const p=api.getGrassPlayer&&api.getGrassPlayer();return p?p.position.y:0;};
 const findCell=(s,lx,lz,yr,tol)=>{const I=Math.floor((lx-GX0)/GC),J=Math.floor((lz-GZ0)/GC);if(I<0||J<0||I>=GN||J>=GN)return null;
  let best=null,bd=tol||1.7;for(const c of s.L.get(I,J)){const f=bil(c.y,(lx-GX0)/GC-I,(lz-GZ0)/GC-J),d=Math.abs(f-yr);if(d<bd){bd=d;best=c;}}return best;};
 // piso sob o jogador: o mais alto que fica abaixo dos pés (até 7 m) — pular ou cair não solta das paredes
 const cellUnder=(s,lx,lz,yr)=>{const I=Math.floor((lx-GX0)/GC),J=Math.floor((lz-GZ0)/GC);if(I<0||J<0||I>=GN||J>=GN)return null;
  let best=null,bf=-1e9;for(const c of s.L.get(I,J)){const f=bil(c.y,(lx-GX0)/GC-I,(lz-GZ0)/GC-J);if(f<=yr+.75&&yr-f<7&&f>bf){bf=f;best=c;}}return best||findCell(s,lx,lz,yr);};
 // só usa o piso de baixo quando o personagem está DENTRO da mina (abaixo da superfície da colina);
 // em cima da colina ou fora dela vale a busca normal (antes travava/“pisava” na masmorra estando lá em cima).
 // Site v89: na frente do plano da boca, dentro da abertura, é pátio a céu aberto. Ali o domeY (vértice mais próximo
 // da colina) é a rocha ACIMA do arco, e quem estava no chão do pátio virava "perdido no subsolo": travava a 0,4–0,7 m
 // da boca e nenhuma das 4 minas deixava entrar (nem sair).
 const underHill=(s,lx,lz,yr)=>{if(lz>PZ-.05&&Math.abs(lx)<TW/2+.6)return false;if(s.domeY&&s.domeR(lx,lz)<1)return yr<s.domeY(lx,lz)-1.2;const w=s.toW(lx,lz);return yr<H(w.x,w.z)-s.g-1.2;};
 const cellFor=(s,lx,lz,yr)=>underHill(s,lx,lz,yr)?cellUnder(s,lx,lz,yr):findCell(s,lx,lz,yr);
 const platH=(s,c,lx,lz)=>{let h=0;for(const p of s.plat)if(p.L===c.L&&Math.hypot(lx-p.x,lz-p.z)<p.r)h=Math.max(h,p.h);return h;};
 const floorAt=(s,c,lx,lz)=>bil(c.y,(lx-GX0)/GC-c.I,(lz-GZ0)/GC-c.J)+(c.kind==='stair'?.1:0)+platH(s,c,lx,lz);
 const passable=(c,sd)=>{if(c.nb[sd]){const d=c.door[sd];if(!d)return true;return d.open&&d.t>(d.leaves?.5:.4);}return sd===3&&!!c.portal;};
 (window.arcanoExtraDecks=window.arcanoExtraDecks||[]).push({surfaceAt(x,z){const py=pY();for(const s of SITES){if(!s.L)continue;const dx=x-s.x,dz=z-s.z;if(dx*dx+dz*dz>2600)continue;
   const t=s.toL(x,z),c=cellFor(s,t.x,t.z,py-s.g);if(c)return s.g+floorAt(s,c,t.x,t.z)+.02;}return null;},blocksSegment(){return false;}});
 const cellBlocked=(s,f,t,yr)=>{const cf=cellFor(s,f.x,f.z,yr);
  if(!cf){if(underHill(s,f.x,f.z,yr)&&f.x>GX0-2&&f.x<GX0+GN*GC+2&&f.z>GZ0-2&&f.z<GZ0+GN*GC+2)return !cellUnder(s,t.x,t.z,yr); // perdido no subsolo: só volta para uma célula
   if(s.domeR(t.x,t.z)<1){if(Math.abs(t.x)<TW/2-.3&&t.z>PZ-1.6&&Math.abs(yr)<1.6)return false;const ct=findCell(s,t.x,t.z,yr,1.2);return !(ct&&ct.L===0&&ct.room==='entrada');}return false;}
  const ct=cellFor(s,t.x,t.z,yr);
  if(!ct)return !(cf.portal&&t.z>=PZ-.05);
  if(ct!==cf){const di=ct.I-cf.I,dj=ct.J-cf.J;
   if(Math.abs(di)+Math.abs(dj)===1){const sd=di===1?1:di===-1?0:dj===1?3:2;if(cf.nb[sd]!==ct||!passable(cf,sd))return true;}
   else return true;}
  const m=.42,u=t.x-(GX0+ct.I*GC),v=t.z-(GZ0+ct.J*GC),uf=f.x-(GX0+ct.I*GC),vf=f.z-(GZ0+ct.J*GC);
  const dT=[u,GC-u,v,GC-v],dF=[uf,GC-uf,vf,GC-vf];
  for(let sd=0;sd<4;sd++)if(!passable(ct,sd)&&dT[sd]<m&&dT[sd]<dF[sd]-1e-6)return true;
  return false;};
 if(O){const ob=O.blocked;O.blocked=function(fx,fz,tx,tz){for(const s of SITES){if(!s.L)continue;const dx=tx-s.x,dz=tz-s.z;if(dx*dx+dz*dz>2600)continue;
   if(cellBlocked(s,s.toL(fx,fz),s.toL(tx,tz),pY()-s.g))return true;}return ob.call(this,fx,fz,tx,tz);};}
 const tmpF=new T.Vector3(),q3=new T.Vector3();
 const mineCam=(focus,cam)=>{for(const s of SITES){if(!s.L)continue;const dx=focus.x-s.x,dz=focus.z-s.z;if(dx*dx+dz*dz>2600)continue;
   const f=s.toL(focus.x,focus.z),fy=focus.y-s.g,cf=cellFor(s,f.x,f.z,pY()-s.g),inside=!!cf&&!(cf.portal&&f.z>PZ-.4);
   const okIn=(x,y,z)=>{const c=findCell(s,x,z,y-1.2,2.6);if(!c)return false;const fl=floorAt(s,c,x,z);if(y<fl+.3||y>fl+c.ceil-.3)return false;
    const u=x-(GX0+c.I*GC),v=z-(GZ0+c.J*GC),d=[u,GC-u,v,GC-v];for(let sd=0;sd<4;sd++)if(!passable(c,sd)&&d[sd]<.3)return false;return Math.abs(fl-fy)<6;};
   const ok=(x,y,z)=>{if(inside)return okIn(x,y,z)||(z>PZ+.2&&cf.L===0&&y>-.5);if(s.domeR(x,z)>=1)return true;if(okIn(x,y,z))return true;return y>s.domeY(x,z)+.4;};
   // site v90: lá embaixo o motor erguia a câmera até o terreno da superfície (worldGround não conhece os andares da mina)
   // e a vista dos salões virava "de cima", só chão. Dentro da mina ela volta para o rumo, a inclinação e o zoom do jogador.
   if(inside){const g=api.getGrassPlayer&&api.getGrassPlayer();if(g){const rc=Math.cos(g.camPitch)*g.camDistance,iy=focus.y+Math.sin(g.camPitch)*g.camDistance;
    if(cam.y>iy+.05)cam.set(focus.x-Math.sin(g.camHeading)*rc,iy,focus.z-Math.cos(g.camHeading)*rc);}}
   const c=s.toL(cam.x,cam.z);if(!inside&&s.domeR(f.x,f.z)>=1.15&&s.domeR(c.x,c.z)>=1)continue;
   // site v90: caminha do personagem até a câmera e para na PRIMEIRA parede (antes só olhava a ponta: com salões vizinhos
   // a câmera ia parar na sala do outro lado da parede ou atrás do portão fechado, e a busca binária pulava a parede)
   tmpF.copy(focus);const N=Math.max(4,Math.ceil(tmpF.distanceTo(cam)/.2));let lo=0,hi=-1;
   for(let k=1;k<=N;k++){const m=k/N;q3.copy(tmpF).lerp(cam,m);const l=s.toL(q3.x,q3.z);if(!ok(l.x,q3.y-s.g,l.z)){lo=(k-1)/N;hi=m;break;}}
   if(hi<0)return false;
   for(let k=0;k<8;k++){const m=(lo+hi)/2;q3.copy(tmpF).lerp(cam,m);const l=s.toL(q3.x,q3.z);ok(l.x,q3.y-s.g,l.z)?lo=m:hi=m;}
   cam.copy(tmpF.lerp(cam,lo*.96));return true;}return false;};
 let other=window.arcanoCameraLimit||null;const combined=(focus,cam)=>(!window.__mineCamOff&&mineCam(focus,cam))||(other?other(focus,cam):false);
 try{Object.defineProperty(window,'arcanoCameraLimit',{configurable:true,get(){return combined;},set(f){if(f!==combined)other=f;}});}catch(e){window.arcanoCameraLimit=combined;}

 /* ================= Escurecer o sol dentro da dungeon ================= */
 const dimLights=[];scene.traverse(q=>{if(q.isHemisphereLight||q.isDirectionalLight||q.isAmbientLight)dimLights.push(q);});
 // site v90: nos andares de baixo (sem abertura para fora) o plano distante da câmera encolhe só durante o desenho da cena:
 // o mundo lá de cima (vilas, florestas, morros), escondido atrás das paredes, deixa de ser desenhado.
 let dimK=1,deepFar=0;{const Rd=api.renderer,orig=Rd.render;
  const dimR=function(sc,cam){if(sc===scene&&dimK<.995){const sv=dimLights.map(l=>l.intensity);dimLights.forEach(l=>l.intensity*=dimK);
   try{return orig.call(this,sc,cam);}finally{dimLights.forEach((l,i)=>l.intensity=sv[i]);}}return orig.call(this,sc,cam);};
  Rd.render=function(sc,cam){if(sc===scene&&deepFar&&cam&&cam.isPerspectiveCamera&&cam.far>deepFar){const f0=cam.far;cam.far=deepFar;cam.updateProjectionMatrix();
    try{return dimR.call(this,sc,cam);}finally{cam.far=f0;cam.updateProjectionMatrix();}}return dimR.call(this,sc,cam);};}

 /* ================= Luzes, animação e interação ================= */
 const warm=new T.PointLight('#ffb060',0,16,1.6);scene.add(warm);
 const dayF=()=>{const R=window.arcanoAnimeRiver,u=R&&R.material&&R.material.uniforms&&R.material.uniforms.uSun;const y=u?u.value.y:.5;return Math.min(1,Math.max(0,(y+.1)/.28));};
 const cG=new T.Color('#b89a64'),cN=new T.Color('#ffd27a'),cRay=new T.Color('#fff0c4');let last=performance.now(),t=0,near=null;
 addEventListener('keydown',e=>{if(e.key&&e.key.toLowerCase()==='e'&&near&&!e.repeat)near.act();});
 window.arcanoMinasObj={mats:{glassEx,crMat,flameMat,glassIn,cG,cN},objs,SITES,inter,findCell,
  prewarm(){const o=objs[0];if(!o.built){o.built=true;try{buildDungeon(o);}catch(e){console.error(e);}}return new Promise(res=>{const t0=performance.now(),w=()=>(o.ready||performance.now()-t0>15000)?res(o):setTimeout(w,50);w();});},
  showAll(v){for(const o of objs){o.root.visible=true;for(const g of o.levels)g.visible=v;}}};
 const tmpC=new T.Color();
 function tick(){requestAnimationFrame(tick);const now=performance.now(),dt=Math.min(.1,(now-last)/1000);last=now;t+=dt;
  const pl=api.getGrassPlayer&&api.getGrassPlayer(),pp=pl?pl.position:null,night=1-dayF();
  {const du=dayU.value;du.setRGB(0,0,0);for(const l of dimLights){const w=l.isHemisphereLight?.45:l.isDirectionalLight?.55:.4;du.r+=l.color.r*l.intensity*w;du.g+=l.color.g*l.intensity*w;du.b+=l.color.b*l.intensity*w;}}
  const sunK=Math.min(1,dayF()*1.2);let sunC=null;for(const l of dimLights)if(l.isDirectionalLight){sunC=l.color;break;}
  for(const o of objs){if(o.rayMat){o.rayMat.opacity=.62*sunK;if(sunC)o.rayMat.color.copy(sunC).lerp(cRay,.5);}if(o.poolMat){o.poolMat.opacity=.3*sunK;if(sunC)o.poolMat.color.copy(sunC).lerp(cRay,.4);}}
  glassEx.color.copy(cG).lerp(cN,night);crMat.color.setScalar(.92+.1*Math.sin(t*1.6));flameMat.color.setRGB(1,.62+.12*Math.sin(t*13),.25);
  let best=null,bd=1e9,inside=null;
  for(const o of objs){const s=o.s,d=pp?Math.hypot(pp.x-s.x,pp.z-s.z):1e9;o.root.visible=d<600;
   if(!o.built&&d<150){o.built=true;try{buildDungeon(o);}catch(e){console.error('dungeon',e);}}
   for(const g of o.levels)g.visible=d<85;
   o.exHalo.material.opacity=night*.85;o.exHalo.visible=night>.003;if(o.exHalo.visible)o.exHalo.scale.setScalar(2.2*(1+.05*Math.sin(t*11+s.seed)));   // v88: de dia (opacidade 0) não desenha
   if(d<bd){bd=d;best=o;}
   if(pp&&d<55&&s.L){const l=s.toL(pp.x,pp.z),c=findCell(s,l.x,l.z,pp.y-s.g);if(c&&!(c.L===0&&l.z>PZ-3.5))inside={o,c,deep:c.L===0?sm(PZ-3.5,-14,l.z):1};}
   if(d>85)continue;
   // v87: chamas e auras que piscam viram lotes animados na placa de vídeo (efeitos-gpu.js), um por andar; brasas e
   // faíscas passam a ter a posição calculada no vertex shader. Os laços abaixo só cuidam do que sobrar.
   const FX=window.arcanoFxGPU;
   if(FX&&o.fires){FX.lista(o.fires,f=>f.sp.map(q=>({s:q.m,tipo:'chamaMina',pai:f.g.parent,pos:[f.x+q.dx,f.y,f.z],esc:[q.w,q.h],p:[q.ph,f.sz]})));
    FX.lista(o.flick,(h,i)=>({s:h,tipo:'flick',esc:[h.userData.base,h.userData.base],op:h.userData.op,p:[i]}));}
   if(o.fires){for(let k=o.fires.gpuN||0;k<o.fires.length;k++){const f=o.fires[k];for(const q of f.sp){const a=Math.sin(t*11+q.ph),b=Math.sin(t*23+q.ph*1.7),c=Math.sin(t*7+q.ph*.5);
      q.m.scale.set(q.w*(1+.1*b),q.h*(1+.18*a+.1*b),1);q.m.position.x=q.dx+.04*c*f.sz;q.m.material.rotation=.08*c;}}
    if(!o.embers&&o.fires.length){const n=o.fires.length*6,P=new Float32Array(n*3),g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(P,3));
     const pts=new T.Points(g,new T.PointsMaterial({map:haloTex,color:'#ffb347',size:.085,transparent:true,opacity:.95,blending:T.AdditiveBlending,depthWrite:false,fog:false}));pts.frustumCulled=false;o.root.add(pts);
     o.embers={pts,P,seeds:Array.from({length:n},(_,i)=>[i%o.fires.length,Math.random(),Math.random()*TAU,.5+Math.random()*.6])};}
    if(o.embers&&!o.embers.gpu&&FX)o.embers.gpu=FX.brasasMina(o.embers.pts,o.embers.seeds,o.fires);
    if(o.embers&&!o.embers.gpu){const E=o.embers;for(let i=0;i<E.seeds.length;i++){const q=E.seeds[i],f=o.fires[q[0]],u=(t*q[3]*.6+q[1])%1;
      E.P[i*3]=f.x+Math.sin(q[2]+t*2+u*5)*.12*f.sz;E.P[i*3+1]=f.y+u*1.8*f.sz+.15*f.sz;E.P[i*3+2]=f.z+Math.cos(q[2]+t*1.7+u*4)*.12*f.sz;}E.pts.geometry.attributes.position.needsUpdate=true;}}
   for(let i=o.flick.gpuN||0;i<o.flick.length;i++){const h=o.flick[i];h.scale.setScalar(h.userData.base*(1+.08*Math.sin(t*12+i*1.7)+.05*Math.sin(t*7.3+i)));}
   for(const S of o.sparks){if(!S.gpu&&FX)S.gpu=FX.faiscasMina(S.pts,S.seeds,S.x,S.y,S.z);if(S.gpu)continue;for(let i=0;i<S.NS;i++){const q=S.seeds[i],y=(q[2]+t*q[3])%3.6,r=q[1]*(1-y/5);S.sp[i*3]=S.x+Math.cos(q[0]+t*.3)*r;S.sp[i*3+1]=S.y+y;S.sp[i*3+2]=S.z+Math.sin(q[0]+t*.3)*r;}S.pts.geometry.attributes.position.needsUpdate=true;}}
  dimK+=((inside?1-.82*inside.deep:1)-dimK)*Math.min(1,dt*3);deepFar=inside&&inside.c.L>0&&!window.__mineFarOff?80:0;
  if(inside){warm.position.set(pp.x,pp.y+2.2,pp.z);warm.intensity+=(1.5-warm.intensity)*.1;}
  else if(best&&bd<60&&night>.05){const s=best.s,w=s.toW(best.exLamp[0],best.exLamp[2]);warm.position.set(w.x,s.g+best.exLamp[1],w.z);warm.intensity=1.6*night;}else warm.intensity*=.9;
  near=null;let nd=2.8;
  for(const q of inter){const s=q.site;
   if(q.open&&q.t<1){q.t=Math.min(1,q.t+dt/(q.type==='gate'?2.2:q.type==='secret'?1.4:.7));const e=1-Math.pow(1-q.t,3);
    if(q.type==='chest'){if(q.lid)q.lid.rotation.x=-1.9*e;q.glow.material.opacity=.9*Math.sin(Math.min(1,q.t*1.3)*PI*.5);q.glow.visible=q.glow.material.opacity>.003;}
    else if(q.type==='gate'){q.G.open=true;q.G.t=q.t;for(const lf of q.G.leaves)lf.piv.rotation.y=lf.sx*1.45*e;}
    else if(q.type==='secret'){q.q.open=true;q.q.t=q.t;q.g.position.y=q.q.y-(q.q.ceil+.6)*e;}}
   if(q.type==='chest'&&q.open&&q.t>=1){q.glow.material.opacity=.45+.15*Math.sin(t*3);q.glow.visible=true;}
   if(!pp||q.open)continue;const w=s.toW(q.x,q.z),dd=Math.hypot(pp.x-w.x,pp.z-w.z);if(dd<nd&&Math.abs(pp.y-(s.g+q.y))<2.5){nd=dd;near=q;}}
  const U=getUI();if(near&&!U.loreQ){U.b.textContent=near.label+'  [E]';U.b.style.display='block';U.b.onclick=()=>near&&near.act();}else U.b.style.display='none';
  if(U.loreQ){const q=U.loreQ,s=q.site,w=s.toW(q.x,q.z);if(!pp||Math.hypot(pp.x-w.x,pp.z-w.z)>4.2||Math.abs(pp.y-(s.g+q.y))>3)U.closeLore();}}
 tick();
}
})();
