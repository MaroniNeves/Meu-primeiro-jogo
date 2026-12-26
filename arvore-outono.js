/* Árvores de outono (site v97): copa em guarda-sol (tipo "outono" de arvores-organicas.js) em pontos escolhidos do mapa,
   com folhas caindo devagar, tapete de folhas e tufos de capim alaranjado em volta do tronco.
   - Dois modelos, repetidos com giro e tamanho diferentes: cada árvore custa 2 desenhos (tronco e folhas).
   - As folhas que caem são UM desenho só para o mapa todo e só se mexem perto da câmera. */
(function(){
'use strict';
const T=window.THREE;if(!T)return;
const TAU=Math.PI*2,PERTO=55,FOLHAS=26;
// x, z, altura (m), modelo
const PONTOS=[[8,-7,6.4,1],[21,-91,6.6,0],[-19.3,-92.3,7,1],   // ponte vermelha do início, estrada do portão sul, pé da muralha
 [-74.8,-304,6.2,1],[73,-307,6.4,0],[76,-153.3,6.2,1],[-74,-155.5,6.5,0],   // Praça do Herói, das Fontes, do Mercado e do Poço
 [9.3,-406.5,7,0],
 [-14,-8,8,2],[23.3,-46.8,8.6,2],[-30.5,-20.5,7.6,2],[14,-17.8,8.4,3],[-18.3,-42.5,8.8,3]];   // bambuzais e bétulas perto do rio e da estrada
let sd=9127;const R=()=>{sd=(sd*1664525+1013904223)>>>0;return sd/4294967296;};
function monta(api,pontos){
 const AT=window.arcanoTrees,cena=api.scene,O=window.arcanoObstacles,H=window.arcanoChaoPes||window.arcanoIslandHeight;
 const movel=matchMedia('(pointer:coarse)').matches,mod=[['outono',7,6],['outono',21,6],['bambuzal',8,8],['betulas',9,8]].map(([t,s,h])=>AT.make(t,{h,seed:s,density:movel?.6:1}));   // modelos 0 e 1: outono; 2: bambuzal; 3: bétulas
 let matF=null;mod[0].traverse(m=>{if(m.isMesh&&/leaf/.test(m.material.name))matF=new T.MeshStandardMaterial({map:m.material.map,alphaTest:.22,side:T.DoubleSide,vertexColors:true,roughness:1,name:'folha solta de outono'});});   // recorte mais baixo: de longe a folha pequena não some
 const P=[],N=[],U=[],C=[],I=[],gp=[],gc=[],gn=[],arv=[];
 for(const [x,z,h,k] of pontos){
  const LG=window.arcanoIsland&&window.arcanoIsland.lake;if(LG&&Math.hypot(x-LG.x,z-LG.z)<LG.rx+4&&H(x,z)<LG.y+.25){console.warn('[Outono] ponto dentro do lago',x,z);continue;}   // v109: nenhuma nasce na água
  const y=H(x,z),g=mod[k].clone(),e=h/(k>1?8:6);g.name='Folhas de outono · árvore';g.position.set(x,y-.03,z);g.rotation.y=R()*TAU;g.scale.setScalar(e);cena.add(g);
  g.traverse((m)=>{if(m.isMesh){const o=[];mod[k].traverse(q=>{if(q.isMesh)o.push(q);});const q=o.find(q=>q.geometry===m.geometry);if(q&&q.customDepthMaterial)m.customDepthMaterial=q.customDepthMaterial;}});
  if(O)O.addCircle(x,z,(k>1?.75:.34)*e);
  (window.arcanoNoGrass=window.arcanoNoGrass||[]).push((a,b)=>(a-x)*(a-x)+(b-z)*(b-z)<1.4*e*e);
  if(k>1)continue;   // folhas soltas e tapete: só nas de outono
  arv.push({x,y,z,e});
  // tapete de folhas: mais denso embaixo da copa
  for(let i=0;i<(movel?70:130);i++){const a=R()*TAU,r=(.45+Math.pow(R(),.7)*3)*e,px=x+Math.cos(a)*r,pz=z+Math.sin(a)*r,py=H(px,pz);if(Math.abs(py-y)>.8)continue;
   const s=(.13+R()*.09),b=R()*TAU,c=Math.cos(b)*s,n=Math.sin(b)*s,t=.02+R()*.03,q=P.length/3,v=.75+R()*.45,vm=[v*1.05,v*(.6+R()*.4),v*.3];
   for(const [u,w,dy] of [[-1,-1,0],[1,-1,t],[1,1,0],[-1,1,t]]){P.push(px+u*c-w*n,py+.055+dy,pz+u*n+w*c);N.push(0,1,0);U.push((u+1)/2,(w+1)/2);C.push(...vm);}
   I.push(q,q+2,q+1,q,q+3,q+2);}
  // tufos de capim de outono: lâminas curvas que saem do mesmo pé
  // (só na natureza: no calçamento da cidade não nasce capim)
  if(Math.hypot(x,z+230)>132)for(let i=0;i<9;i++){const a=R()*TAU,r=(.6+R()*2.5)*e,tx=x+Math.cos(a)*r,tz=z+Math.sin(a)*r,ty=H(tx,tz);if(Math.abs(ty-y)>.8)continue;
   for(let l=0;l<(movel?14:26);l++){const f=R()*TAU,d=.04+R()*.13,bx=tx+Math.cos(f)*d,bz=tz+Math.sin(f)*d,al=.2+R()*.26,ab=.06+R()*.16,w=.012,sx=-Math.sin(f)*w,sz=Math.cos(f)*w,mx=bx+Math.cos(f)*ab*.35,mz=bz+Math.sin(f)*ab*.35,ox=bx+Math.cos(f)*ab,oz=bz+Math.sin(f)*ab;
    const V=[[bx-sx,ty-.03,bz-sz],[bx+sx,ty-.03,bz+sz],[mx-sx*.8,ty+al*.6,mz-sz*.8],[mx+sx*.8,ty+al*.6,mz+sz*.8],[ox,ty+al,oz]],k0=.75+R()*.4,cor=[[.32,.12,.03],[.32,.12,.03],[.78*k0,.36*k0,.09],[.78*k0,.36*k0,.09],[1*k0,.58*k0,.2]];
    for(const j of [0,1,2,1,3,2,2,3,4]){gp.push(...V[j]);gc.push(...cor[j]);gn.push(0,1,0);}}}
 }
 const at=(g,n,a,k)=>g.setAttribute(n,new T.Float32BufferAttribute(a,k));
 const tg=new T.BufferGeometry();at(tg,'position',P,3);at(tg,'normal',N,3);at(tg,'uv',U,2);at(tg,'color',C,3);tg.setIndex(I);
 const tap=new T.Mesh(tg,matF);tap.name='Folhas de outono · chão';tap.receiveShadow=true;cena.add(tap);
 const cg=new T.BufferGeometry();at(cg,'position',gp,3);at(cg,'normal',gn,3);at(cg,'color',gc,3);
 const cap=new T.Mesh(cg,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:1}));cap.name='Folhas de outono · capim';cap.receiveShadow=true;cena.add(cap);

 /* folhas caindo: descem em zigue-zague, giram e somem ao tocar o chão, voltando à copa */
 const qg=new T.PlaneGeometry(.27,.27);{const c=new Float32Array(12);for(let i=0;i<4;i++)c.set([1.15,.85,.32],i*3);qg.setAttribute('color',new T.BufferAttribute(c,3));}
 const NM=FOLHAS*Math.min(4,arv.length),im=new T.InstancedMesh(qg,matF,NM);im.name='Folhas de outono · caindo';im.frustumCulled=false;im.count=0;im.instanceMatrix.setUsage(T.DynamicDrawUsage);cena.add(im);
 const fs=[];for(let i=0;i<NM;i++)fs.push({t:R(),v:.055+R()*.05,a:R()*TAU,r:.5+R()*2.1,f:R()*TAU,g:1+R()*2,s:.7+R()*.6});
 const M=new T.Matrix4(),Q=new T.Quaternion(),E=new T.Euler(),p=new T.Vector3(),S=new T.Vector3();let ant=performance.now(),perto=[],prox=0;
 (function anda(t){requestAnimationFrame(anda);const dt=Math.min(.1,Math.max(0,(t-ant)/1000));ant=t;if(document.hidden||window.arcanoPausa)return;
  const cam=api.getMainCamera();if(!cam)return;
  if(t>prox){prox=t+500;perto=arv.map(a=>[a,Math.hypot(a.x-cam.position.x,a.z-cam.position.z)]).filter(a=>a[1]<PERTO).sort((a,b)=>a[1]-b[1]).slice(0,4).map(a=>a[0]);im.visible=perto.length>0;}
  if(!perto.length){im.count=0;return;}
  const w=api.leafWindUniforms,forca=w?Math.min(1,w.power.value*4):.2,dir=w?w.direction.value:{x:1,z:0};
  let n=0;for(const a of perto)for(let i=0;i<FOLHAS;i++){const f=fs[n];f.t+=f.v*dt*(1+forca);if(f.t>1){f.t-=1;f.a=Math.random()*TAU;f.r=.5+Math.random()*2.1;}
   const T0=4.1*a.e,z=f.t*7+f.f,des=f.t*(.5+2.2*forca),bal=.28*Math.sin(z*1.7);
   p.set(a.x+Math.cos(f.a)*f.r*a.e+dir.x*des+Math.cos(f.f)*bal,a.y+.04+T0*(1-f.t)+.07*Math.cos(z*3.4),a.z+Math.sin(f.a)*f.r*a.e+dir.z*des+Math.sin(f.f)*bal);
   E.set(z*f.g*.8,z*.9,.6*Math.sin(z*1.7));Q.setFromEuler(E);const k=f.s*Math.min(1,f.t*14,(1-f.t)*14);S.set(k,k,k);im.setMatrixAt(n++,M.compose(p,Q,S));}
  im.count=n;im.instanceMatrix.needsUpdate=true;})(performance.now());
 window.arcanoOutono={arvores:arv,chao:tap,caindo:im,folha:matF};
 console.info('[Outono] '+arv.length+' árvores');
}
window.arcanoOutonoMonta=monta;
(function espera(){const api=window.arcanoWaterV1226;
 if(!api||!window.arcanoTrees||!window.arcanoCidade||!window.arcanoVilasProntas){setTimeout(espera,600);return;}
 if(PONTOS.length)monta(api,PONTOS);})();
})();
