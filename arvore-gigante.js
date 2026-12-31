/* Árvore gigante da ilha do grande lago.
   - Tronco oco (cerca de 7 m de raio e 34 m de altura) que serpenteia e tem nós e protuberâncias; casca
     de árvore de verdade (cristas verticais, rachaduras fundas, líquen) com relevo; porta em arco para a ponte.
   - Por dentro: madeira viva lisa, rampa em espiral colada na parede até um mirante, lanternas e cogumelos.
     Ao entrar, o casco de fora some para a câmera ver o interior.
   - Copa (v111): domo de ~108 m em camadas de tufos cheios, saia pendente e galhos-mestres abertos em leque.
   - Raízes grossas, ponte em arco até a margem e vaga-lumes. */
(function(){
'use strict';
const T=window.THREE;
if(!T)return;
const PI=Math.PI,TAU=PI*2;
let seed=31337;const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
const TH=34,RIN=4.4,RAMP_IN=2.0,RAMP_OUT=4.25,RISE=7.2,Y0=.3,YTOP=27,DOOR=0,DOORW=1.95;
const angd=(a,b)=>{let d=a-b;while(d>PI)d-=TAU;while(d<-PI)d+=TAU;return d;};
const sstep=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
function hsl2rgb(h,s,l){const a=s*Math.min(l,1-l),f=n=>{const k=(n+h/30)%12;return l-a*Math.max(-1,Math.min(k-3,9-k,1));};return [f(0),f(8),f(4)];}

/* ---------- Casca pintada (casca-pintada.js): cor + altura, sem emenda ---------- */
function barkPair(lite){const C=window.arcanoCasca,k=C.par(C.cores.gigante,lite?512:1024,1024),m=new T.CanvasTexture(k.cor),bp=new T.CanvasTexture(k.altura);for(const t of [m,bp]){t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;}m.colorSpace=T.SRGBColorSpace;return {map:m,bump:bp};}
function Mesher(){return {P:[],N:[],U:[],C:[],I:[],n:0};}
function build(m,mat,name,vc){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(m.P,3));g.setAttribute('normal',new T.Float32BufferAttribute(m.N,3));g.setAttribute('uv',new T.Float32BufferAttribute(m.U,2));if(vc)g.setAttribute('color',new T.Float32BufferAttribute(m.C,3));g.setIndex(m.I);g.computeBoundingSphere();m.P=[];m.N=[];m.U=[];m.C=[];m.I=[];const mesh=new T.Mesh(g,mat);mesh.name=name;mesh.castShadow=true;mesh.receiveShadow=true;return mesh;}
function tube(m,pts,rad,sides,tileLen,tint){
 const up0=Math.abs(pts[1].y-pts[0].y)>Math.abs(pts[1].x-pts[0].x)+Math.abs(pts[1].z-pts[0].z)?new T.Vector3(1,0,0):new T.Vector3(0,1,0);
 let nrm=new T.Vector3().subVectors(pts[1],pts[0]).cross(up0).normalize(),run=0;const base=m.n,voltas=Math.max(1,Math.round(TAU*rad[0]/8));
 for(let i=0;i<pts.length;i++){
  const a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)],tg=new T.Vector3().subVectors(b,a).normalize();
  nrm=nrm.clone().sub(tg.clone().multiplyScalar(nrm.dot(tg))).normalize();const bi=new T.Vector3().crossVectors(tg,nrm).normalize();
  if(i>0)run+=pts[i].distanceTo(pts[i-1]);
  for(let s=0;s<=sides;s++){const t=s/sides*TAU,cx=Math.cos(t),sx=Math.sin(t),nx=nrm.x*cx+bi.x*sx,ny=nrm.y*cx+bi.y*sx,nz=nrm.z*cx+bi.z*sx;
   m.P.push(pts[i].x+nx*rad[i],pts[i].y+ny*rad[i],pts[i].z+nz*rad[i]);m.N.push(nx,ny,nz);m.U.push(s/sides*voltas+run*.035,run/(voltas>1?9:Math.max(2.5,rad[0]*7)));
   const tt=tint||[1,1,1];m.C.push(tt[0],tt[1],tt[2]);}
 }
 const ring=sides+1;
 for(let i=0;i<pts.length-1;i++)for(let s=0;s<sides;s++){const a=base+i*ring+s,b=a+1,c=a+ring,d=c+1;m.I.push(a,c,b,b,c,d);}
 m.n+=pts.length*ring;
}

function install(){
 const api=window.arcanoWaterV1226,LG=window.arcanoLagoGrande,H=window.arcanoIslandHeight,O=window.arcanoObstacles,AT=window.arcanoTex,AB=window.arcanoBush;
 if(!api||!api.scene||!LG||!H||!O||!AT||!AB){setTimeout(install,500);return;}
 const scene=api.scene,base=LG.islandY;
 const LITE=/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent)||innerWidth<700;
 const root=new T.Group();root.name='Árvore gigante';root.position.set(LG.x,base,LG.z);scene.add(root);
 const W=(lx,lz)=>({x:LG.x+lx,z:LG.z+lz});
 const barkP=barkPair(LITE),heartP=barkP,deckT=AT.wood({hue:32,light:50,horizontal:true,seed:63,boards:6});
 const TG=(()=>{const t=new T.DataTexture(new Uint8Array([70,150,215,255]),4,1,T.RedFormat);t.minFilter=t.magFilter=T.NearestFilter;t.needsUpdate=true;return t;})();
 const TC=(()=>{const t=new T.DataTexture(new Uint8Array([84,100,120,142,160,172,180,185]),8,1,T.RedFormat);t.minFilter=t.magFilter=T.LinearFilter;t.needsUpdate=true;return t;})();   // casca: passagem macia, sem degraus
 const mk=(t,sc,o)=>new T.MeshToonMaterial(Object.assign({map:t.map,bumpMap:t.bump,bumpScale:sc,gradientMap:TG},o||{}));
 const inkMat=(w,sd)=>{const m=new T.MeshBasicMaterial({color:'#2a160c',side:sd==null?T.BackSide:sd});m.onBeforeCompile=sh=>{sh.vertexShader=sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed+=normalize(normal)*'+w.toFixed(3)+';');};m.customProgramCacheKey=()=>'ink'+w+'_'+sd;return m;};
 const ink=(mesh,w,sd)=>{const o=new T.Mesh(mesh.geometry,inkMat(w,sd));o.name=mesh.name+' (contorno)';o.position.copy(mesh.position);o.rotation.copy(mesh.rotation);o.scale.copy(mesh.scale);(mesh.parent||root).add(o);return o;};
 // musgo: manchas verdes nas faces viradas para cima (galhos, raízes)
 const mossy=(m,amt)=>{for(let i=0;i<m.P.length;i+=3){const ny=m.N[i+1],x=m.P[i],y=m.P[i+1],z=m.P[i+2],n=Math.sin(x*.9+z*.7)*Math.sin(y*.8-x*.5)+.5*Math.sin(x*2.3+y*1.7+z*1.9);
   const k=Math.max(0,Math.min(1,(ny-.25)*2.2))*Math.max(0,Math.min(1,(n+.1)*1.6))*amt;m.C[i]*=1-k*.5;m.C[i+1]*=1-k*.02;m.C[i+2]*=1-k*.62;}};
 const barkM=mk(barkP,2.2,{gradientMap:TC,color:new T.Color(1.42,1.30,1.20),vertexColors:true,side:T.DoubleSide}),innerM=mk(heartP,1.4,{gradientMap:TC,color:'#c9a47c',vertexColors:true,side:T.DoubleSide}),deckM=mk(deckT,.8,{side:T.DoubleSide}),plainBark=mk(barkP,1.2,{gradientMap:TC,color:'#b79c84',side:T.DoubleSide});
 const glowM=new T.MeshStandardMaterial({color:'#ffe9b0',emissive:new T.Color('#ffb040'),emissiveIntensity:1.4,roughness:.6});
 const mushM=[new T.MeshStandardMaterial({color:'#bff8ff',emissive:new T.Color('#4fe0ff'),emissiveIntensity:1.6}),new T.MeshStandardMaterial({color:'#ffd0e6',emissive:new T.Color('#ff6fb0'),emissiveIntensity:1.5})];
 const stemM=new T.MeshStandardMaterial({color:'#f3e6cc',roughness:1});

 /* ---------- Tronco: casca de fora (serpenteia) + parede de dentro (reta), com a porta cortada ---------- */
 const ROOTA=[];for(let i=0;i<11;i++){const a=i/11*TAU+rnd()*.25+.15;if(Math.abs(angd(a,DOOR))<.5)continue;ROOTA.push(a);}
 const lean=y=>{const s=sstep((y-3)/12);return {x:s*(1.15*Math.sin(y*.085+.8)+.5*Math.sin(y*.19)),z:s*(1.0*Math.sin(y*.063+2.4)+.4*Math.sin(y*.17+1))};};
 const BURLS=[[.8,9,.2],[3.9,16,.17],[-2.2,22,.2],[2.4,5.5,.14],[-.6,28,.16],[-1.4,13,.12]];
 const TOR=.085;   // quanto o tronco torce por metro
 const rOut=(y,a)=>{const yy=Math.max(0,y),k=yy/TH,tw=a-yy*TOR;let r=6.7-1.5*k+3.6*Math.exp(-yy/3)+2.3*sstep((yy-23)/11);
  const cord=.5+.5*Math.sin(tw*7+1.3);r*=1+.30*cord*cord-.12+.05*Math.pow(.5+.5*Math.sin(tw*11+2.2+Math.sin(yy*.21)),3)+.035*Math.sin(tw*15+yy*.25)+.02*Math.sin(a*31+yy*1.7);
  let lobe=0;for(const ra of ROOTA){const da=angd(a,ra);lobe+=Math.exp(-da*da/.045);}r*=1+.45*Math.min(1.3,lobe)*Math.exp(-yy/2.6);
  for(const [ba,by,bm] of BURLS){const da=angd(a,ba);r*=1+bm*Math.exp(-(da*da/.12+(y-by)*(y-by)/7));}
  const l=lean(y);return Math.max(r,RIN+Math.hypot(l.x,l.z)+1.1);};
 const rIn=(y,a)=>RIN*(1+.03*Math.sin(a*7+y*.5));
 const FOLGA=.30,inDoor=(a,y,r)=>{const w=DOORW+FOLGA,dx=r*Math.sin(angd(a,DOOR));return Math.abs(angd(a,DOOR))<1.2&&Math.abs(dx)<w&&y<2.7+Math.sqrt(Math.max(0,w*w-dx*dx))*1.25;};   // o corte serrilhado da malha fica escondido dentro da espessura do túnel da porta
 const NA=LITE?120:150,rows=[];for(let y=-1.5;y<=TH+.01;y+=.5)rows.push(y);
 const outer=Mesher(),inner=Mesher();
 for(const [mesh,isInner] of [[outer,false],[inner,true]]){
  const rad=isInner?rIn:rOut,yStart=isInner?0:-1.5;
  const ys=rows.filter(y=>y>=yStart);
  for(let j=0;j<ys.length;j++)for(let i=0;i<=NA;i++){
   const a=i/NA*TAU+ys[j]*.02,r=rad(ys[j],a),lo=isInner?{x:0,z:0}:lean(ys[j]),x=Math.sin(a)*r+lo.x,z=Math.cos(a)*r+lo.z;
   mesh.P.push(x,ys[j],z);if(isInner)mesh.N.push(-Math.sin(a),0,-Math.cos(a));else{   // normal da forma de verdade: cada corda do tronco pega luz e sombra
    const e=.03,pt=(yy,aa)=>{const q=rad(yy,aa),k=lean(yy);return new T.Vector3(Math.sin(aa)*q+k.x,yy,Math.cos(aa)*q+k.z);},nr=pt(ys[j]+.2,a).sub(pt(ys[j]-.2,a)).cross(pt(ys[j],a+e).sub(pt(ys[j],a-e))).normalize();if(nr.x*Math.sin(a)+nr.z*Math.cos(a)<0)nr.negate();mesh.N.push(nr.x,nr.y,nr.z);}
   mesh.U.push(i/NA*(isInner?3:5)-(isInner?0:Math.max(0,ys[j])*TOR*5/TAU-ys[j]*.02*5/TAU),ys[j]/(isInner?12:16));
   const tw=a-Math.max(0,ys[j])*TOR,cv=.5+.5*Math.sin(tw*7+1.3);
   const mo=isInner?0:Math.max(0,Math.min(1,(.5-ys[j]/26)+.45*(1-cv)*(ys[j]<20?1:.4)+.25*Math.sin(a*5+ys[j]*.2)));
   const dk=(.82+.2*cv)*(.9+.1*Math.sin(a*13+ys[j]*.7));
   const pat=Math.sin(a*4.3+ys[j]*.37)*Math.sin(a*9.1-ys[j]*.21)+.4*Math.sin(a*17+ys[j]*.9),pe=1-sstep((ys[j]-3)/9),m2=Math.min(1,mo*(.10+.45*pe)+(pat>.22&&ys[j]<26?(pat-.22)*(.7+1.9*pe)*(1-ys[j]/30):0));mesh.C.push((.95+.05*dk)*(1-m2*.45),(.95+.05*dk)*(1-m2*.05),(.95+.05*dk)*(1-m2*.55));
  }
  const ring=NA+1;
  for(let j=0;j<ys.length-1;j++)for(let i=0;i<NA;i++){
   const a0=(i+.5)/NA*TAU+(ys[j]+.5)*.02,yc=(ys[j]+ys[j+1])/2;
   if(inDoor(a0,yc,rad(yc,a0)))continue;
   const a=j*ring+i,b=a+1,c=a+ring,d=c+1;
   if(isInner)mesh.I.push(a,c,b,b,c,d);else mesh.I.push(a,b,c,b,d,c);
  }
  mesh.n=ys.length*ring;
 }
 const outerMesh=build(outer,barkM,'Tronco da árvore gigante (fora)',true);root.add(outerMesh);outerMesh.userData.ink=ink(outerMesh,.09);
 root.add(build(inner,innerM,'Tronco da árvore gigante (dentro)',true));
 {const m=Mesher(),y=TH,lo=lean(y);for(let i=0;i<=NA;i++){const a=i/NA*TAU+y*.02;const ro=rOut(y,a),ri=rIn(y,a);m.P.push(Math.sin(a)*ro+lo.x,y,Math.cos(a)*ro+lo.z,Math.sin(a)*ri,y,Math.cos(a)*ri);m.N.push(0,1,0,0,1,0);m.U.push(i/NA*6,0,i/NA*6,1);m.C.push(1,1,1,1,1,1);}
  for(let i=0;i<NA;i++){const a=i*2;m.I.push(a,a+2,a+1,a+1,a+2,a+3);}root.add(build(m,barkM,'Borda do tronco',true));}
 {const fl=new T.Mesh(new T.CircleGeometry(RIN+.2,32),deckM);fl.rotation.x=-PI/2;fl.position.y=Y0-.04;fl.receiveShadow=true;root.add(fl);}
 {const tg=new T.Group();root.add(tg);const z0=RIN-.3,z1=10.9,len=z1-z0,zc=(z0+z1)/2;
  const bx=(w,h,d,m,x,y,z,ry)=>{const b=new T.Mesh(new T.BoxGeometry(w,h,d),m);b.position.set(x,y+h/2,z);b.rotation.y=ry||0;b.castShadow=true;tg.add(b);return b;};
  /* túnel da entrada (site v114): casca grossa em arco, do salão de dentro até a frente das raízes. Antes eram duas tábuas dos
     lados e nada em cima: pelo vão se via o corte serrilhado do tronco. */
  {const m=Mesher(),NP=30,za=3.72,zb=z1+.05,NZ=14,perf=(k,fora,z)=>{const t=k/NP,w=DOORW,al=2.7*2/(2.7*2+PI*w*1.12);let x,y,nx,ny;   // sobe reto, vira arco, desce reto
     if(t<al/2){x=w;y=2.7*t/(al/2);nx=1;ny=0;}else if(t>1-al/2){x=-w;y=2.7*(1-t)/(al/2);nx=-1;ny=0;}else{const a=(t-al/2)/(1-al)*PI;x=Math.cos(a)*w;y=2.7+Math.sin(a)*w*1.25;nx=Math.cos(a)*1.25;ny=Math.sin(a);const l=Math.hypot(nx,ny);nx/=l;ny/=l;}
     const e=fora?.62+.10*Math.sin(k*1.1+z*.9)+.07*Math.sin(k*2.3-z*1.7):-.05*Math.max(0,Math.sin(k*.9+z*.7));return [x+nx*e,(y<.05?-.1:y)+ny*e,nx,ny];};
   for(const fora of [0,1]){const b=m.n;for(let j=0;j<=NZ;j++)for(let k=0;k<=NP;k++){const z=za+(zb-za)*j/NZ,[x,y,nx,ny]=perf(k,fora,z),q=fora?1:-1;m.P.push(x,y,z);m.N.push(nx*q,ny*q,0);m.U.push(z*.10+k*.004,k/NP*1.1);
      const mu=fora?Math.max(0,Math.min(1,ny*1.2+.3*Math.sin(k*1.7+z*2))):0,c=fora?1:.62+.30*j/NZ;m.C.push(c*(1-mu*.45),c*(1-mu*.03),c*(1-mu*.55));}
     m.n+=(NZ+1)*(NP+1);for(let j=0;j<NZ;j++)for(let k=0;k<NP;k++){const a=b+j*(NP+1)+k,c=a+1,d=a+NP+1,e=d+1;if(fora)m.I.push(a,c,d,c,e,d);else m.I.push(a,d,c,c,d,e);}}
   for(const [z,q] of [[za,-1],[zb,1]]){const b=m.n;for(let k=0;k<=NP;k++)for(const fo of [0,1]){const [x,y]=perf(k,fo,z);m.P.push(x,y,z);m.N.push(0,0,q);m.U.push(fo*.09,k/NP*1.1);const c=q>0?1:.8;m.C.push(c,c,c);}
     m.n+=(NP+1)*2;for(let k=0;k<NP;k++){const a=b+k*2;if(q>0)m.I.push(a,a+1,a+2,a+1,a+3,a+2);else m.I.push(a,a+2,a+1,a+1,a+2,a+3);}}
   tg.add(build(m,barkM,'Túnel da entrada',true));}
  {const m=Mesher();for(const q of [0,1]){const pts=[],rad=[];for(let k=-7;k<=31;k++){const t=k/24,tr=k*.55+q*PI,off=.34+.17*Math.sin(tr),zz=z1+.08+.15*Math.cos(tr),R0=DOORW+off;let x,y;if(k<0){x=R0;y=2.7*(1+k/7)-.15;}else if(k>24){x=-R0;y=2.7*(1-(k-24)/7)-.15;}else{x=Math.cos(PI*t)*R0;y=2.7+Math.sin(PI*t)*(DOORW*1.25+off);}
     pts.push(new T.Vector3(x,y,zz));rad.push(.20+.03*Math.sin(k*1.3+q*2));}tube(m,pts,rad,8,2.2,[1,.96,.88]);}
   const am=build(m,barkM,'Arco da porta',true);tg.add(am);ink(am,.03,T.FrontSide);}
  bx(DOORW*2+.5,.24,len,deckM,0,.04,zc);
  for(const s of [-1,1]){const m=Mesher(),pts=[],rad=[];for(let i=0;i<=8;i++){const t=i/8;pts.push(new T.Vector3(s*(DOORW+.6+1.8*t),5.8*Math.pow(1-t,.7)+.2,10.7+.3*Math.sin(t*5)));rad.push(.55*(1-t*.6));}tube(m,pts,rad,6,3);tg.add(build(m,barkM,'Raiz da porta',true));}
 }
 (window.arcanoNoGrass=window.arcanoNoGrass||[]).push((x,z)=>{const dx=x-LG.x,dz=z-LG.z;return dx*dx+dz*dz<30||(Math.abs(dx)<DOORW+.5&&dz>0&&dz<13);});   // nada de capim no salão, no túnel e na soleira
 for(const [a,y] of [[PI/2,11],[PI,17],[-PI/2,23],[.9,29],[-2.4,14.5],[2.3,25.5]]){
  for(const side of ['i']){const r=side==='o'?rOut(y,a)+.04:rIn(y,a)-.03,lo=side==='o'?lean(y):{x:0,z:0},e=new T.Mesh(new T.SphereGeometry(1,14,10),glowM);e.scale.set(.9,1.4,.2);e.position.set(Math.sin(a)*r+lo.x,y,Math.cos(a)*r+lo.z);e.rotation.y=a+(side==='o'?0:PI);root.add(e);if(side==='o')outerMesh.userData.glows=(outerMesh.userData.glows||[]).concat(e);}
 }

 /* ---------- Rampa em espiral e mirante por dentro ---------- */
 const THS=.55,TURNS=(YTOP-Y0)/RISE;
 {const m=Mesher(),steps=Math.round(TURNS*72),dth=TURNS*TAU/steps;
  for(let i=0;i<=steps;i++){const th=THS+i*dth,y=Y0+i*dth/TAU*RISE;
   for(const r of [RAMP_IN,RAMP_OUT+.1]){m.P.push(Math.sin(th)*r,y,Math.cos(th)*r);m.N.push(0,1,0);m.U.push(r<3?0:1,i*dth*3.4/4);m.C.push(1,1,1);}
   for(const r of [RAMP_IN,RAMP_OUT+.1]){m.P.push(Math.sin(th)*r,y-.28,Math.cos(th)*r);m.N.push(0,-1,0);m.U.push(r<3?0:1,i*dth*3.4/4);m.C.push(1,1,1);}}
  for(let i=0;i<steps;i++){const a=i*4;m.I.push(a,a+4,a+1,a+1,a+4,a+5, a+2,a+3,a+6,a+3,a+7,a+6, a,a+2,a+4,a+2,a+6,a+4, a+1,a+5,a+3,a+3,a+5,a+7);}
  root.add(build(m,deckM,'Rampa em espiral',false));
  // testeira da rampa (v114): a beirada de dentro ficava sem luz e virava uma faixa preta
  {const e=Mesher();for(let i=0;i<=steps;i++){const th=THS+i*dth,y=Y0+i*dth/TAU*RISE,x=Math.sin(th),z=Math.cos(th),r=RAMP_IN-.015;for(const [q,rr] of [[.03,r],[-.31,r],[.03,r+.09]]){e.P.push(x*rr,y+q,z*rr);e.N.push(-x*.9,.45,-z*.9);e.U.push(q*.5+.3,i*dth*2/9);e.C.push(1.1,1.05,1);}}
   for(let i=0;i<steps;i++){const a=i*3;e.I.push(a,a+1,a+3,a+1,a+4,a+3,a,a+3,a+2,a+2,a+3,a+5);}root.add(build(e,barkM,'Testeira da rampa',true));}
  const rail=Mesher();let prev=null;
  for(let i=0;i<=steps;i+=3){const th=THS+i*dth,y=Y0+i*dth/TAU*RISE,x=Math.sin(th)*(RAMP_IN+.1),z=Math.cos(th)*(RAMP_IN+.1);
   tube(rail,[new T.Vector3(x,y,z),new T.Vector3(x,y+1.0,z)],[.06,.05],5,2);
   const top=new T.Vector3(x,y+.95,z);if(prev){const mid=top.clone().add(prev).multiplyScalar(.5);mid.y-=.06;tube(rail,[prev.clone(),mid,top],[.035,.035,.035],4,2);}prev=top;}
  root.add(build(rail,plainBark,'Guarda-corpo',false));
  for(let k=1;k<TURNS*2;k++){const th=THS+k*PI,y=Y0+k*PI/TAU*RISE,r=RAMP_OUT-.15;const lamp=new T.Mesh(new T.SphereGeometry(.28,10,8),glowM);lamp.position.set(Math.sin(th)*r,y+1.6,Math.cos(th)*r);root.add(lamp);
   const hang=new T.Mesh(new T.CylinderGeometry(.02,.02,.9,4),plainBark);hang.position.set(Math.sin(th)*r,y+2.2,Math.cos(th)*r);root.add(hang);}
 }
 const THE=THS+TURNS*TAU,HOLE=.34*TAU;
 {const m=Mesher(),NS=40;for(let i=0;i<=NS;i++){const th=i/NS*TAU,r=RAMP_OUT+.2;m.P.push(0,YTOP,0,Math.sin(th)*r,YTOP,Math.cos(th)*r);m.N.push(0,1,0,0,1,0);m.U.push(.5,.5,.5+Math.sin(th)*.5,.5+Math.cos(th)*.5);m.C.push(1,1,1,1,1,1);}
  const inHoleF=th=>{const d=(((th-(THE-HOLE))%TAU)+TAU)%TAU;return d<HOLE;};
  for(let i=0;i<NS;i++){const th=((i+.5)/NS)*TAU;if(inHoleF(th))continue;const a=i*2;m.I.push(a,a+1,a+3);}
  const core=new T.Mesh(new T.CircleGeometry(RAMP_IN+.02,24),deckM);core.rotation.x=-PI/2;core.position.y=YTOP;root.add(core);
  root.add(build(m,deckM,'Mirante da árvore',false));}
 for(let i=0;i<14;i++){const a=rnd()*TAU,r=.8+rnd()*(RAMP_IN-.5),h=.3+rnd()*.4;const s=new T.Mesh(new T.CylinderGeometry(.04,.06,h,5),stemM);s.position.set(Math.sin(a)*r,Y0+h/2,Math.cos(a)*r);root.add(s);const c=new T.Mesh(new T.SphereGeometry(.2+rnd()*.15,9,5,0,TAU,0,PI/2),mushM[i%2]);c.position.set(s.position.x,Y0+h,s.position.z);root.add(c);}

 /* ---------- Raízes sobre a ilha ---------- */
 {const m=Mesher();
  for(const a of ROOTA){const L=9+rnd()*7;
   const mkRoot=(a0,r0,len,rad0,depth)=>{const pts=[],rad=[],wob=rnd()*6;
    for(let k=0;k<=14;k++){const t=k/14,r=r0+len*t,aa=a0+.14*Math.sin(t*5+wob)*(1-t*.3),y=depth?(.9*(1-t)-1.6*Math.pow(t,2)):(4.2*Math.pow(1-t,2.2)+.5*(1-t)-1.4*Math.pow(t,2.4));pts.push(new T.Vector3(Math.sin(aa)*r,y,Math.cos(aa)*r));rad.push(Math.max(.12,rad0*(1-t*.86)));}
    tube(m,pts,rad,8,3,[.82,.92,.74]);};
   mkRoot(a,6.4,L,2.5,0);
   for(let s=0;s<2;s++)mkRoot(a+(s?1:-1)*(.2+rnd()*.12),6.4+L*.45,L*.5,.75,1);
   const w=W(Math.sin(a)*11,Math.cos(a)*11);O.addCircle(w.x,w.z,1.9);
  }
  mossy(m,1.3);const rm=build(m,barkM,'Raízes da árvore gigante',true);root.add(rm);ink(rm,.06,T.FrontSide);}

 /* ---------- Copa (site v111): domo largo em camadas ----------
    - Galhos: mestres que saem em leque do alto do tronco, abrem em curva e se dividem até o miolo da folhagem; quatro galhos
      baixos quase nus, tortos, saem dos lados.
    - Folhagem: ~300 tufos (cúpulas achatadas) empilhados no domo, na saia que pende da beira e no forro de baixo. Cada tufo tem um
      miolo escuro fechado (não se vê o céu através) e, por cima, ramos com dezenas de folhas desenhadas uma a uma.
    - De longe o recorte das folhas não afina (a transparência é compensada pela distância); o vento move os ramos. */
 const branchM=Mesher(),V3=(x,y,z)=>new T.Vector3(x,y,z),loTop=lean(TH),CX=loTop.x,CZ=loTop.z,RC=57;
 const raioC=a=>RC*(1+.07*Math.sin(a*3+.6)+.05*Math.sin(a*5+2.1)+.03*Math.sin(a*8+4));
 const topoC=(r,a)=>{const u=Math.min(1,r/raioC(a));return 36+30*Math.pow(1-Math.pow(u,2.0),.8)+2.6*Math.sin(a*4+r*.16)*u*(1-u)*2;};
 const forroC=(r,a)=>{const u=Math.min(1,r/raioC(a));return 45-3*u-9*Math.pow(u,4)+1.5*Math.sin(a*6+r*.2);};
 // galho de p até alvo: sai na direção d0 e chega por cima, com nós e curvas; devolve os pontos
 function galho(p,d0,alvo,r0,r1,lados,torto){const L=p.distanceTo(alvo),n=Math.max(6,Math.round(L/2.6)),c1=p.clone().addScaledVector(d0,L*.42),c2=alvo.clone().lerp(p,.3);c2.y-=L*.06;const pts=[],rad=[],f1=rnd()*6,f2=rnd()*6,k=torto*L*.03;
  for(let i=0;i<=n;i++){const t=i/n,q=1-t,v=p.clone().multiplyScalar(q*q*q).addScaledVector(c1,3*q*q*t).addScaledVector(c2,3*q*t*t).addScaledVector(alvo,t*t*t),w=Math.sin(PI*t);
   v.x+=w*k*(Math.sin(t*9+f1)+.6*Math.sin(t*19+f2));v.z+=w*k*(Math.cos(t*8+f2)+.6*Math.sin(t*17+f1));v.y+=w*k*.8*Math.sin(t*11+f1+f2);pts.push(v);rad.push((r0+(r1-r0)*Math.pow(t,.8))*(1+.07*Math.sin(i*2.3+f1)));}
  const tn=.86+rnd()*.16;tube(branchM,pts,rad,lados,3.4,[tn,tn*.97,tn*.94]);return {pts,rad,n};}
 const dirEm=(g,i)=>V3().subVectors(g.pts[Math.min(g.n,i+1)],g.pts[Math.max(0,i-1)]).normalize();
 const noDomo=(r,a,k)=>V3(CX+Math.sin(a)*r,forroC(r,a)+(topoC(r,a)-forroC(r,a))*k,CZ+Math.cos(a)*r);
 function divide(g,a,r,nivel){const nf=nivel===1?5:3;for(let k=0;k<nf;k++){const t=.3+.62*(k+rnd()*.5)/nf,i=Math.min(g.n-1,Math.max(1,Math.round(t*g.n))),q=g.pts[i],lado=(k%2?1:-1),da=lado*(nivel===1?.2+rnd()*.26:.09+rnd()*.13),rr=Math.min(raioC(a+da)*.93,r*(nivel===1?.62+.5*t+rnd()*.12:.86+rnd()*.3)),alvo=noDomo(rr,a+da,.12+rnd()*.36);
   if(alvo.distanceTo(q)<4)continue;const d=dirEm(g,i).add(V3((rnd()-.5)*.8,.25+rnd()*.35,(rnd()-.5)*.8)).normalize(),r0=g.rad[i]*(nivel===1?.6:.55);const h=galho(q,d,alvo,r0,nivel===1?.2:.07,nivel===1?7:5,1.1);if(nivel===1)divide(h,a+da,rr,2);}}
 {const NM=15;for(let i=0;i<NM;i++){const a=(i+rnd()*.5)/NM*TAU,alto=i%3,y0=[26,30,33][alto]+rnd()*1.5,e=[.42,.75,1.02][alto],lo=lean(y0),rr=Math.max(rOut(y0,a)*.7,RIN+2.0+Math.hypot(lo.x,lo.z)*.5),p=V3(Math.sin(a)*rr+lo.x,y0,Math.cos(a)*rr+lo.z),r=raioC(a)*[.84,.66,.42][alto]*(.92+rnd()*.14);
   const g=galho(p,V3(Math.sin(a)*Math.cos(e),Math.sin(e),Math.cos(a)*Math.cos(e)),noDomo(r,a+(rnd()-.5)*.2,[.2,.36,.5][alto]),[2.7,2.3,2.0][alto],.42,11,1.25);divide(g,a,r,1);}
  for(let i=0;i<5;i++){const a=i/5*TAU+.5,g=galho(V3(CX+Math.sin(a)*5.4,TH-.8,CZ+Math.cos(a)*5.4),V3(-Math.sin(a)*.12,1,-Math.cos(a)*.12).normalize(),noDomo(7+rnd()*10,a,.6),1.9,.4,9,1.3);divide(g,a,14,1);}
  // galhos baixos e nus, com pontas quebradas
  for(const [a,y0,L] of [[PI/2+.15,21,34],[-PI/2-.1,22.5,36],[PI*.8,18.5,25],[-PI*.72,24,29]]){const lo=lean(y0),rr=rOut(y0,a)*.72,p=V3(Math.sin(a)*rr+lo.x,y0,Math.cos(a)*rr+lo.z),al=V3(p.x+Math.sin(a)*L,y0+3.5+rnd()*3,p.z+Math.cos(a)*L),g=galho(p,V3(Math.sin(a),.02,Math.cos(a)).normalize(),al,1.55,.13,8,2.1);
   for(let k=0;k<6;k++){const i=Math.round(g.n*(.38+k*.1)),q=g.pts[i],l=3+rnd()*5,da=(k%2?1:-1)*(.5+rnd()*.5);galho(q,dirEm(g,i),V3(q.x+Math.sin(a+da)*l,q.y+(rnd()-.35)*4,q.z+Math.cos(a+da)*l),g.rad[i]*.62,.05,5,2.2);}}}

 /* folhas: atlas 2×2 de ramos, cada folha desenhada (recorte, nervura, luz de um lado) */
 const FT=(()=>{const S=1024,H2=S/2,c=document.createElement('canvas');c.width=c.height=S;const g=c.getContext('2d',{willReadFrequently:true});
  const fol=(x,y,an,l,tom)=>{g.save();g.translate(x,y);g.rotate(an);const w=l*.34,cam=()=>{g.beginPath();g.moveTo(0,0);g.bezierCurveTo(w*.9,-l*.12,w*1.15,-l*.38,w*.62,-l*.5);g.quadraticCurveTo(w*.95,-l*.62,w*.42,-l*.76);g.quadraticCurveTo(w*.3,-l*.9,0,-l);g.quadraticCurveTo(-w*.3,-l*.9,-w*.42,-l*.76);g.quadraticCurveTo(-w*.95,-l*.62,-w*.62,-l*.5);g.bezierCurveTo(-w*1.15,-l*.38,-w*.9,-l*.12,0,0);};
   const q=g.createLinearGradient(-w,0,w,-l);q.addColorStop(0,`hsl(${108-tom*24},56%,${17+tom*30}%)`);q.addColorStop(1,`hsl(${94-tom*24},64%,${32+tom*40}%)`);cam();g.fillStyle=q;g.fill();g.save();g.clip();g.fillStyle='rgba(14,50,30,.3)';g.fillRect(-w*1.3,-l,w*1.3,l);g.strokeStyle='rgba(236,250,176,.5)';g.lineWidth=Math.max(1,l*.03);g.beginPath();g.moveTo(0,0);g.lineTo(0,-l);for(const k of [.3,.5,.7]){g.moveTo(0,-l*(k-.12));g.lineTo(w*.8,-l*k);g.moveTo(0,-l*(k-.12));g.lineTo(-w*.8,-l*k);}g.stroke();g.restore();g.restore();};
  for(let k=0;k<4;k++){g.save();g.translate((k%2)*H2,(k>>1)*H2);g.beginPath();g.rect(3,3,H2-6,H2-6);g.clip();const cx=H2/2,cy=H2*.55,L=[];for(let i=0;i<88;i++){const u=Math.sqrt((i+.5)/88),a=i*2.39996+k,r=u*H2*(.36+.05*Math.sin(a*3+k));L.push([cx+Math.cos(a)*r,cy+Math.sin(a)*r*.92,a,u]);}L.reverse();
   g.strokeStyle='#5a4a2c';g.lineWidth=4;for(let i=0;i<9;i++){const a=i/9*TAU+k;g.beginPath();g.moveTo(cx,cy);g.quadraticCurveTo(cx+Math.cos(a+.3)*60,cy+Math.sin(a+.3)*60,cx+Math.cos(a)*H2*.34,cy+Math.sin(a)*H2*.32);g.stroke();}
   for(const [x,y,a,u] of L)fol(x,y,a+PI/2+(rnd()-.5)*1.0,54+rnd()*26-(1-u)*8,.25+.6*rnd()*(.6+.4*(1-u))+(y<cy?.14:0));g.restore();}
  const d=g.getImageData(0,0,S,S).data,o=new Uint8Array(S*S*4);for(let y=0;y<S;y++)for(let x=0;x<S;x++){const i=(y*S+x)*4,j=((S-1-y)*S+x)*4,A=d[i+3];if(A>10){o[j]=d[i];o[j+1]=d[i+1];o[j+2]=d[i+2];}else{o[j]=86;o[j+1]=138;o[j+2]=52;}o[j+3]=A;}
  const t=new T.DataTexture(o,S,S,T.RGBAFormat);t.colorSpace=T.SRGBColorSpace;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.wrapS=t.wrapT=T.RepeatWrapping;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;return t;})();
 const uT={value:0},leafM=new T.MeshStandardMaterial({name:'leaf árvore gigante',map:FT,alphaTest:.5,side:T.DoubleSide,vertexColors:true,roughness:1});
 leafM.onBeforeCompile=sh=>{sh.uniforms.uTG=uT;sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nuniform float uTG;').replace('#include <begin_vertex>',`#include <begin_vertex>
  {float gw=sin(uTG*.9+position.x*.09+position.z*.07)+.5*sin(uTG*2.1+position.x*.31-position.y*.23);float gk=sin(uTG*3.4+position.x*1.7+position.y*1.3+position.z*1.1);transformed+=vec3(.22*gw+.07*gk,.10*gk,.16*gw-.06*gk);}`);
  sh.fragmentShader=sh.fragmentShader.replace('#include <alphatest_fragment>',`{vec2 gx=dFdx(vMapUv*1024.),gy=dFdy(vMapUv*1024.);diffuseColor.a*=1.+.17*max(0.,.5*log2(max(max(dot(gx,gx),dot(gy,gy)),1e-6)));}
#include <alphatest_fragment>`).replace('#include <normal_fragment_begin>',T.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0','1.0'));};
 leafM.customProgramCacheKey=()=>'folha-gigante-1';if(window.arcanoPaintLeaf)window.arcanoPaintLeaf(leafM);
 const L={P:[],N:[],U:[],C:[],I:[]},corM=Mesher();let nRamos=0;
 const cor=(y,sh,h0)=>{const t=Math.max(0,Math.min(1,(y-28)/46));return hsl2rgb(h0-t*14-sh*12+(1-sh)*26,.44+.2*sh,.15+.34*sh+.15*t*sh);};
 // ramo: cartão de s metros em c, deitado sobre a superfície de normal n (ax = para onde as pontas apontam)
 function ramo(c,n,ax,s,co,nb){const w=V3().crossVectors(ax,n).normalize(),v=L.P.length/3,q=nRamos++%4,u0=(q%2)*.5,v0=(q>>1)*.5;for(const [x,y] of [[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5]]){L.P.push(c.x+(w.x*x+ax.x*y)*s,c.y+(w.y*x+ax.y*y)*s,c.z+(w.z*x+ax.z*y)*s);L.N.push(nb.x,nb.y,nb.z);L.C.push(co[0],co[1],co[2]);L.U.push(u0+.004+(x+.5)*.492,v0+.004+(y+.5)*.492);}L.I.push(v,v+1,v+2,v,v+2,v+3);}
 function tufo(c,rx,ry,h0,saia,claro,baixo){const n=Math.round(rx*rx*(baixo?2.1:1.65)+14),ce=V3(CX,34,CZ),nd=V3().subVectors(c,ce).normalize();
  // miolo fechado, um pouco menor que o tufo
  {const g=new T.IcosahedronGeometry(1,2),p=g.attributes.position,b=corM.n,f=rnd()*9;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=.8*(1+.13*Math.sin(x*4+f)*Math.cos(z*4+f)+.08*Math.sin(y*7+f)),Y=y<0?y*.62:y;corM.P.push(c.x+x*rx*k,c.y+Y*ry*k,c.z+z*rx*k);const m=V3(x*.7+nd.x*.5,y*.8+nd.y*.5,z*.7+nd.z*.5).normalize();corM.N.push(m.x,m.y,m.z);corM.U.push((c.x+x*rx*k)/9+y*.2,(c.z+z*rx*k)/9+y*ry*.09);const q=cor(c.y+Y*ry,.12+.34*Math.max(0,y)*claro,h0+8);corM.C.push(q[0]*.9,q[1]*.9,q[2]*.9);corM.I.push(b+i);}corM.n+=p.count;}
  for(let i=0;i<n;i++){const u=baixo?.25-1.23*(i+.5)/n:1-1.62*(i+.5)/n,a=i*2.39996+h0,r=Math.sqrt(Math.max(0,1-u*u)),d=V3(Math.cos(a)*r,u,Math.sin(a)*r),k=.86+rnd()*.24,p=V3(c.x+d.x*rx*k,c.y+(d.y<0?d.y*.66:d.y)*ry*k,c.z+d.z*rx*k),nn=V3(d.x/rx,d.y/ry,d.z/rx).normalize();
   const ax=V3(nn.x*.6+(rnd()-.5)*.5,-1+(rnd()-.5)*.5,nn.z*.6+(rnd()-.5)*.5).normalize(),q=ax.clone().addScaledVector(nn,-ax.dot(nn)*.62).normalize(),nq=nn.clone().add(V3((rnd()-.5)*.7,(rnd()-.5)*.5,(rnd()-.5)*.7)).normalize();
   const nb=V3(d.x*.8+nd.x*.45+nq.x*.45,d.y*.95+nd.y*.3+nq.y*.4,d.z*.8+nd.z*.45+nq.z*.45).normalize(),sh=Math.max(.05,Math.min(1,(baixo?.26+.3*rnd()*rnd():(.34+.7*d.y)*claro)+.16*(k-.95)*4+(rnd()-.5)*(baixo?.1:.3)));ramo(p,nq,q,2.7+rnd()*1.5,cor(p.y,sh,h0+(rnd()-.5)*10),nb);}
  // saia: ramos compridos pendurados na borda de baixo
  for(let i=0;i<saia;i++){const a=rnd()*TAU,r=rx*(.55+rnd()*.42),l=1+Math.floor(rnd()*3);for(let k=0;k<l;k++){const p=V3(c.x+Math.cos(a)*r,c.y-ry*.5-k*1.35,c.z+Math.sin(a)*r);ramo(p,V3(Math.cos(a+k),.1,Math.sin(a+k)).normalize(),V3((rnd()-.5)*.25,-1,(rnd()-.5)*.25).normalize(),2.5-k*.5,cor(p.y,.34*claro+.1-k*.05,h0+6),V3(Math.cos(a)*.7+nd.x*.4,.15,Math.sin(a)*.7+nd.z*.4).normalize());}}}
 {// cobertura do domo: espiral dourada; tufos menores perto da beira, desencontrados na altura
  const NT=168;for(let i=0;i<NT;i++){const u=Math.sqrt((i+.5)/NT)*.97,a=i*2.39996,r=raioC(a)*u,rx=(8.2-2.4*u)*(.86+rnd()*.34),y=topoC(r,a)-rx*.42+(rnd()-.5)*3.4;tufo(V3(CX+Math.sin(a)*r,y,CZ+Math.cos(a)*r),rx,rx*(.62+rnd()*.14),94+rnd()*20,3,1);}
  // beira: saia que desce em volta
  for(let i=0;i<58;i++){const a=(i+rnd()*.6)/58*TAU,r=raioC(a)*(.86+rnd()*.15),rx=4.8+rnd()*2.4;tufo(V3(CX+Math.sin(a)*r,forroC(r,a)-.5+(rnd()-.5)*5,CZ+Math.cos(a)*r),rx,rx*.72,98+rnd()*20,9,.86);}
  // forro: fecha por baixo, deixando os galhos à mostra
  for(let i=0;i<78;i++){const u=.2+.74*Math.sqrt((i+.5)/78),a=i*2.39996+1.3,r=raioC(a)*u,rx=5.4+rnd()*2.6;tufo(V3(CX+Math.sin(a)*r,forroC(r,a)+4+rnd()*4,CZ+Math.cos(a)*r),rx,rx*.55,108+rnd()*16,3,.5,true);}
  // tufos soltos nos galhos altos do centro
  for(let i=0;i<9;i++){const a=i*2.4,r=3+i*1.7;tufo(V3(CX+Math.sin(a)*r,topoC(r,a)+1+rnd()*2.4,CZ+Math.cos(a)*r),3.6+rnd()*1.6,3.2+rnd(),92+rnd()*12,0,1.05);}}
 const lg=new T.BufferGeometry();for(const [n,k] of [['position',3],['normal',3],['uv',2],['color',3]])lg.setAttribute(n,new T.Float32BufferAttribute({position:L.P,normal:L.N,uv:L.U,color:L.C}[n],k));lg.setIndex(L.I);lg.computeBoundingSphere();L.P=L.N=L.U=L.C=L.I=null;
 const leaves=new T.Mesh(lg,leafM);leaves.name='Folhas da árvore gigante';leaves.castShadow=false;leaves.receiveShadow=false;root.add(leaves);
 const corMat=new T.MeshStandardMaterial({name:'leaf miolo da árvore gigante',vertexColors:true,roughness:1,map:FT});if(window.arcanoPaintLeaf)window.arcanoPaintLeaf(corMat);
 const cores=build(corM,corMat,'Miolo da copa da árvore gigante',true);cores.castShadow=true;cores.receiveShadow=false;root.add(cores);
 mossy(branchM,1.25);root.add(build(branchM,barkM,'Galhos da árvore gigante',true));
 {const t0=performance.now();(function vento(t){requestAnimationFrame(vento);uT.value=((t-t0)/1000)%5000;})(t0);}
 // clarão azul na forquilha, entre os galhos
 {const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d'),q=g.createRadialGradient(64,64,0,64,64,64);q.addColorStop(0,'rgba(120,205,255,.8)');q.addColorStop(.4,'rgba(70,160,255,.28)');q.addColorStop(1,'rgba(40,110,255,0)');g.fillStyle=q;g.fillRect(0,0,128,128);const mt=new T.SpriteMaterial({map:new T.CanvasTexture(c),transparent:true,blending:T.AdditiveBlending,depthWrite:false,opacity:.42,fog:false});
  for(const [x,y,z,s] of [[0,37,0,15],[4,36,3,9],[-4,36,-2,10],[1,42,-1,11]]){const p=new T.Sprite(mt);p.position.set(CX+x,y,CZ+z);p.scale.set(s,s*1.25,1);root.add(p);}}

 /* ---------- Pedras com musgo e arbustos na base (como na referência) ---------- */
 {const rockM=new T.MeshStandardMaterial({vertexColors:true,roughness:.95,flatShading:true});if(AT.apply&&AT.stone)AT.apply(rockM,AT.stone({seed:71}),1.2);
  const rg=[];for(let i=0;i<16;i++){let a=rnd()*TAU;if(Math.abs(angd(a,DOOR))<.45)a+=.9;const rr=11.5+rnd()*6.5,x=Math.sin(a)*rr,z=Math.cos(a)*rr,sz=.7+rnd()*1.3,g=new T.IcosahedronGeometry(1,2),p=g.attributes.position,o1=rnd()*9;
   for(let k=0;k<p.count;k++){const vx=p.getX(k),vy=p.getY(k),vz=p.getZ(k),f=1+.15*Math.sin(vx*2.3+o1)*Math.cos(vz*2.1)+.08*Math.sin(vy*4+o1);p.setXYZ(k,vx*f*1.25,vy*f*(vy<0?.5:.85),vz*f);}
   g.computeVertexNormals();const nn=g.attributes.normal,cl=new Float32Array(p.count*3);for(let k=0;k<p.count;k++){const ny=nn.getY(k),m=ny>.55?Math.min(1,(ny-.55)*3):0,v=.55+.1*Math.sin(k);cl[k*3]=v*(1-m)+.24*m;cl[k*3+1]=v*(1-m)+.4*m;cl[k*3+2]=v*1.04*(1-m)+.14*m;}
   g.setAttribute('color',new T.BufferAttribute(cl,3));const m=new T.Mesh(g,rockM);m.scale.setScalar(sz);m.rotation.y=rnd()*TAU;m.position.set(x,H(LG.x+x,LG.z+z)-base-.15*sz,z);m.castShadow=true;m.receiveShadow=true;root.add(m);
   if(sz>1){const w=W(x,z);O.addCircle(w.x,w.z,sz*1.1);}}
  for(let i=0;i<12;i++){let a=rnd()*TAU;if(Math.abs(angd(a,DOOR))<.45)a+=1;const rr=10.5+rnd()*7,x=Math.sin(a)*rr,z=Math.cos(a)*rr;
   const b=AB.make({w:1.6+rnd()*1.4,h:1+rnd()*.8,d:1.4+rnd()*1.2,leaf:.2,hue:100+rnd()*20,seed:900+i});b.position.set(x,H(LG.x+x,LG.z+z)-base-.1,z);b.rotation.y=rnd()*TAU;root.add(b);}}

 /* ---------- Ponte em arco até a margem ---------- */
 const BR={z0:LG.ri+1,z1:LG.r+9,w:3.4},bridgeY=t=>{const a=H(LG.x,LG.z+BR.z0),b=H(LG.x,LG.z+BR.z1);return a+(b-a)*t+1.5*Math.pow(Math.sin(PI*t),.9);};
 const bridgeT=z=>(z-(LG.z+BR.z0))/(BR.z1-BR.z0);
 {const g=new T.Group();g.name='Ponte da ilha do lago';scene.add(g);
  /* site v114: tábuas soltas uma a uma sobre duas vigas arqueadas, pilares cruzados em pés de pedra, mourões de tronco com
     amarras de corda, corrimão grosso que acompanha o arco, travessas em X e lanternas de ferro penduradas em braços. */
  const len=BR.z1-BR.z0,N=Math.round(len/1.2),OB=window.arcanoObjetos,V=(x,y,z)=>new T.Vector3(x,y,z),zt=t=>LG.z+BR.z0+len*t,incl=t=>Math.atan2(bridgeY(Math.min(1,t+.01))-bridgeY(Math.max(0,t-.01)),len*(Math.min(1,t+.01)-Math.max(0,t-.01)));
  const junta=(m,geo,M4,uv,cor)=>{const q=geo.index?geo.toNonIndexed():geo;q.applyMatrix4(M4);const p=q.attributes.position,n=q.attributes.normal,u=q.attributes.uv,b=m.n;for(let i=0;i<p.count;i++){m.P.push(p.getX(i),p.getY(i),p.getZ(i));m.N.push(n.getX(i),n.getY(i),n.getZ(i));const w=uv?uv(u.getX(i),u.getY(i)):[u.getX(i),u.getY(i)];m.U.push(w[0],w[1]);m.C.push(cor[0],cor[1],cor[2]);m.I.push(b+i);}m.n+=p.count;};
  const M4=(x,y,z,rx,ry,rz)=>new T.Matrix4().compose(V(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx||0,ry||0,rz||0)),V(1,1,1));
  const tabuaM=mk(deckT,.8,{gradientMap:TC,vertexColors:true}),madM=mk(barkP,1.2,{gradientMap:TC,vertexColors:true,color:new T.Color(1.12,.98,.84)}),cordaM=new T.MeshStandardMaterial({name:'corda da ponte',color:'#cdb384',roughness:1}),pedraM=new T.MeshStandardMaterial({name:'pedra da ponte',color:'#a39a8a',roughness:1,flatShading:true});
  // tábuas
  {const m=Mesher(),PL=.34,n=Math.floor(len/PL);for(let i=0;i<n;i++){const t=(i+.5)/n,w=BR.w+.34+(rnd()-.5)*.2,fx=Math.floor(rnd()*6)/6,u0=rnd(),c=.80+rnd()*.32,q=(rnd()-.5)*.05;
    junta(m,new T.BoxGeometry(w,.09,PL*.93),M4(LG.x+(rnd()-.5)*.08,bridgeY(t)-.045+(rnd()-.5)*.018,zt(t),-incl(t),(rnd()-.5)*.022,q*.12),(u,v)=>[u0+u*1.35,fx+.012+v*.142],[c,c*.985,c*.95]);}
   const o=build(m,tabuaM,'Tabuleiro da ponte',true);o.castShadow=false;g.add(o);}
  const mad=Mesher(),cor=Mesher(),ped=Mesher(),MD=[1,1,1],ES=[.78,.76,.74];
  // vigas por baixo e guia lateral
  for(const s of [-1,1]){const p1=[],p2=[],p3=[];for(let i=0;i<=22;i++){const t=i/22,y=bridgeY(t),z=zt(t);p1.push(V(LG.x+s*(BR.w/2-.28),y-.26,z));p2.push(V(LG.x+s*(BR.w/2+.02),y+1.12+.05*Math.sin(i*1.9+s),z));p3.push(V(LG.x+s*(BR.w/2-.02),y+.05,z));}
   tube(mad,p1,p1.map(()=>.17),7,2,ES);tube(mad,p2,p2.map((q,i)=>.088+.012*Math.sin(i*2.3+s)),7,2,MD);tube(mad,p3,p3.map(()=>.07),6,2,ES);}
  // mourões, amarras, travessas em X
  const NM=Math.round(len/2.55),mour=[];for(let i=0;i<=NM;i++)mour.push(i/NM);
  mour.forEach((t,i)=>{const y=bridgeY(t),z=zt(t),alto=i%3===0?1.62:1.24;
   junta(mad,new T.CylinderGeometry(.09,.09,BR.w+.75,7),M4(LG.x,y-.40,z,0,0,PI/2),(u,v)=>[u,v*1.6],ES);
   for(const s of [-1,1]){const x=LG.x+s*(BR.w/2+.14);tube(mad,[V(x+s*.02,y-.55,z),V(x,y+.3,z),V(x+s*.015*Math.sin(i),y+alto,z)],[.135,.12,.105],8,2,MD);
    junta(mad,new T.SphereGeometry(.112,8,5,0,TAU,0,PI/2),M4(x+s*.015*Math.sin(i),y+alto-.005,z),null,[1.25,1.18,1.05]);
    for(const h of [1.02,1.09,1.16,.0,-.07])junta(cor,new T.TorusGeometry(.137,.028,5,12),M4(x,y+h,z,PI/2,0,(i%2?1:-1)*.05),null,MD);
    if(i<NM){const t2=mour[i+1],y2=bridgeY(t2),z2=zt(t2),x2=x-s*.05;
     tube(mad,[V(x2,y+.20,z+.08),V(x2+s*.02,(y+y2)/2+.56,(z+z2)/2),V(x2,y2+.98,z2-.08)],[.046,.04,.046],5,2,MD);tube(mad,[V(x2+s*.05,y+.98,z+.08),V(x2+s*.055,(y+y2)/2+.56,(z+z2)/2),V(x2+s*.05,y2+.20,z2-.08)],[.046,.04,.046],5,2,ES);
     for(let k=0;k<3;k++)junta(cor,new T.TorusGeometry(.075,.017,4,9),M4(x2+s*.025,(y+y2)/2+.56,(z+z2)/2,.5*(k-1),PI/2,0),null,MD);}}});
  // pilares na água: pernas abertas, X entre elas e pé de pedra
  for(let i=2;i<NM-1;i+=4){const t=mour[i],y=bridgeY(t)-.5,z=zt(t),pe=[];for(const s of [-1,1]){const x0=LG.x+s*(BR.w/2-.1),x1=LG.x+s*(BR.w/2+.5),yc=H(x1,z)-.35;pe.push([x0,x1,yc]);tube(mad,[V(x1,yc,z),V((x0+x1)/2,(yc+y)/2,z),V(x0,y+.1,z)],[.24,.2,.18],8,2,ES);
     for(let k=0;k<6;k++){const a=k/6*TAU,rr=.42+rnd()*.12,q=.2+rnd()*.14;junta(ped,new T.DodecahedronGeometry(q,0),M4(x1+Math.cos(a)*rr,yc+.38,z+Math.sin(a)*rr,rnd()*3,rnd()*3,0),null,MD);}}
    const [A,B]=pe,hh=(q,u)=>V(q[0]+(q[1]-q[0])*(1-u),q[2]+(y-q[2])*u,z);if(y-A[2]>1.6){tube(mad,[hh(A,.3),hh(B,.88)],[.075,.075],6,2,ES);tube(mad,[hh(B,.3),hh(A,.88)],[.075,.075],6,2,ES);}}
  g.add(build(mad,madM,'Madeirame da ponte',true));{const c=build(cor,cordaM,'Amarras da ponte',false);g.add(c);if(ped.n)g.add(build(ped,pedraM,'Pés de pedra da ponte',false));}
  // lanternas: braço curvo que sai do mourão alto
  {const br=Mesher(),pos=[];mour.forEach((t,i)=>{if(i%6!==0&&i!==NM)return;const y=bridgeY(t),z=zt(t);for(const s of [-1,1]){const x=LG.x+s*(BR.w/2+.14);tube(br,[V(x,y+1.42,z),V(x+s*.12,y+1.72,z),V(x+s*.34,y+1.80,z),V(x+s*.46,y+1.70,z)],[.036,.032,.026,.018],6,1,ES);pos.push([x+s*.45,y+1.36,z]);}});
   g.add(build(br,madM,'Braços das lanternas',true));
   if(OB&&OB.lanterna){const L=OB.lanterna(),q=new T.Matrix4();for(const [k,mt] of [['ferro',OB.mat('ferro')],['ouro',OB.mat('latao')],['vidro',OB.matLanterna()]]){const im=new T.InstancedMesh(L[k],mt,pos.length);im.name='Lanternas da ponte da árvore';pos.forEach((p,i)=>im.setMatrixAt(i,q.makeTranslation(p[0],p[1],p[2])));im.instanceMatrix.needsUpdate=true;im.computeBoundingSphere&&im.computeBoundingSphere();g.add(im);}}}
  for(let i=0;i<N;i++){const zc=LG.z+BR.z0+len*(i+.5)/N;for(const s of [-1,1])O.addBox({x:LG.x+s*(BR.w/2+.1),z:zc,hw:.12,hd:len/N/2+.05,rot:0});}
  (window.arcanoExtraDecks=window.arcanoExtraDecks||[]).push({
   surfaceAt(x,z){const dx=Math.abs(x-LG.x);if(dx>BR.w/2+.02)return null;const t=bridgeT(z);if(t<0||t>1)return null;return bridgeY(t)+.02;},
   blocksSegment(){return false;}});
 }

 /* ---------- Piso interno, colisão e câmera ---------- */
 const frac=th=>{let t=((th-THS)/TAU)%1;if(t<0)t+=1;return t;};
 const inHole=th=>{const d=(((th-(THE-HOLE))%TAU)+TAU)%TAU;return d<HOLE;};
 const floorFn=(x,z)=>{
  const dx=x-LG.x,dz=z-LG.z,r=Math.hypot(dx,dz);if(r>10.2)return null;
  const th=Math.atan2(dx,dz),p=api.getGrassPlayer&&api.getGrassPlayer(),py=p?p.position.y-base:0;
  if(r>=RIN-.2&&r<=10.9){const lat=Math.abs(dz>0?dx:99);if(lat<DOORW+.3&&dz>0)return base+Y0;return null;}
  if(r>RIN+.1)return null;
  const cand=[Y0];
  if(r>=RAMP_IN-.05&&r<=RIN+.1){const t=frac(th);for(let k=0;k<5;k++){const y=Y0+(t+k)*RISE;if(y<=YTOP+.05)cand.push(y);}}
  if(r<=RAMP_OUT+.2&&!(r>=RAMP_IN&&inHole(th)))cand.push(YTOP);
  let best=Y0;for(const c of cand)if(c<=py+.9&&c>best)best=c;
  return base+best+.02;
 };
 (window.arcanoGroundOverrides=window.arcanoGroundOverrides||[]).push(floorFn);
 {const NS=26;for(let k=0;k<NS;k++){const th=(k+.5)/NS*TAU;if(Math.abs(angd(th,DOOR))<.5)continue;for(const [r,hd] of [[5.9,1.75],[9.1,1.75]]){const w=W(Math.sin(th)*r,Math.cos(th)*r);O.addBox({x:w.x,z:w.z,hw:r*Math.tan(PI/NS)+.25,hd,rot:th});}}
  for(const s of [-1,1])for(const [z0,z1] of [[RIN+.4,10.9]]){const w=W(s*(DOORW+.3),(z0+z1)/2);O.addBox({x:w.x,z:w.z,hw:.22,hd:(z1-z0)/2,rot:0});}}
 let inside=false;const fireflies=[];
 (function frame(){requestAnimationFrame(frame);
  const p=api.getGrassPlayer&&api.getGrassPlayer();if(!p){return;}
  const dx=p.position.x-LG.x,dz=p.position.z-LG.z,r=Math.hypot(dx,dz),now=r<RIN+.6||(dz>0&&Math.abs(dx)<DOORW&&r<7.6);
  if(now!==inside){inside=now;outerMesh.visible=!inside;if(outerMesh.userData.ink)outerMesh.userData.ink.visible=!inside;for(const e of outerMesh.userData.glows||[])e.visible=!inside;}
  // v87: vaga-lumes viram um lote animado na placa de vídeo (efeitos-gpu.js); aqui só os que sobrarem
  const FX=window.arcanoFxGPU;if(FX)FX.lista(fireflies,f=>({s:f.s,tipo:'vagalume',pos:[f.x,f.y,f.z],esc:[.5,.5],p:[f.ax,f.ay,f.sp,f.ph],q:[f.t]}));
  for(let i=fireflies.gpuN||0;i<fireflies.length;i++){const f=fireflies[i];f.t+=.016;f.s.position.set(f.x+Math.sin(f.t*f.sp+f.ph)*f.ax,f.y+Math.sin(f.t*f.sp*1.3+f.ph*2)*f.ay,f.z+Math.cos(f.t*f.sp*.8+f.ph)*f.ax);f.s.material.opacity=.45+.4*Math.sin(f.t*2.2+f.ph);}
 })();
 {const glow=(()=>{const c=document.createElement('canvas');c.width=c.height=32;const g=c.getContext('2d'),gr=g.createRadialGradient(16,16,0,16,16,16);gr.addColorStop(0,'rgba(255,245,170,1)');gr.addColorStop(1,'rgba(255,230,120,0)');g.fillStyle=gr;g.fillRect(0,0,32,32);return new T.CanvasTexture(c);})();
  for(let i=0;i<70;i++){const a=rnd()*TAU,r=6+rnd()*42,y=3+rnd()*40,s=new T.Sprite(new T.SpriteMaterial({map:glow,transparent:true,blending:T.AdditiveBlending,depthWrite:false,fog:false,toneMapped:false}));s.scale.set(.5,.5,1);root.add(s);
   fireflies.push({s,x:Math.sin(a)*r,y,z:Math.cos(a)*r,ax:1+rnd()*2,ay:.6+rnd()*1.2,sp:.5+rnd()*.8,ph:rnd()*6,t:rnd()*9});}}
 window.arcanoArvoreGigante={root,base,tronco:outerMesh,fireflies,interior:{x:LG.x,z:LG.z,RIN,DOORW}};   // vaga-lumes/interior: exportação do Godot
 console.info('[Árvore gigante] pronta: '+(nRamos)+' ramos de folhas');
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',install);else install();
})();
