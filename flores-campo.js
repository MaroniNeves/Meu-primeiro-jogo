/* Flores do campo (site v105): grupos de plantas grandes e coloridas no gramado da ilha.
   - Folha-dourada: ramo com folhas largas de borda ondulada, do verde ao amarelo e ao laranja.
   - Taça-turquesa: flor aberta de pétalas largas, verde-água claro.
   Desenho próprio, feito em código (sem textura). Cada tipo é UM desenho para o mapa todo: só entram as plantas
   perto do jogador. Balançam com o vento e abrem caminho quando o personagem passa. */
(function(){
'use strict';
const T=window.THREE;if(!T)return;
const TAU=Math.PI*2,CEL=15,ALCANCE=62,CAP=620;
function hash(i,j,k){let h=(i*73856093)^(j*19349663)^(k*83492791);h=(h^(h>>>13))*1274126177;h^=h>>>16;h=Math.imul(h,2246822519);return ((h^(h>>>13))>>>0)/4294967296;}
const mistura=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const lin=h=>{const c=new T.Color(h);return [c.r,c.g,c.b];};

// Folha ou pétala: tira dobrada na nervura. larg(t) = meia largura; sai do ponto base, para o lado "ang", subindo "sobe" e caindo na ponta.
function folha(G,{x=0,y=0,z=0,ang,comp,larg,sobe,cai,dobra,cor,seg=9}){
 const c=Math.cos(ang),s=Math.sin(ang),V=[];
 for(let i=0;i<=seg;i++){
  const t=i/seg,w=larg(t)*comp,al=sobe-cai*t,r=comp*t*Math.cos(sobe-cai*t*.5),h=comp*t*Math.sin(sobe-cai*t*.5);
  const nx=-Math.sin(al)*c,ny=Math.cos(al),nz=-Math.sin(al)*s;
  for(const l of [-1,0,1]){
   const d=Math.abs(l)*w*dobra;
   V.push({p:[x+c*r-s*w*l+nx*d,y+h+ny*d,z+s*r+c*w*l+nz*d],n:[nx*.5-s*l*-.35,ny*.5+.7,nz*.5+c*l*-.35],c:cor(t,Math.abs(l))});}
 }
 const b=G.p.length/3;
 for(const v of V){G.p.push(...v.p);const m=Math.hypot(...v.n);G.n.push(...v.n.map(q=>q/m));G.c.push(...v.c);}
 for(let i=0;i<seg;i++){const a=b+i*3;G.i.push(a,a+1,a+3,a+1,a+4,a+3,a+1,a+2,a+4,a+2,a+5,a+4);}
}
function haste(G,pts,r,c0,c1){
 const b=G.p.length/3;
 pts.forEach(([x,y,z],i)=>{for(let k=0;k<3;k++){const a=k/3*TAU;G.p.push(x+Math.cos(a)*r,y,z+Math.sin(a)*r);G.n.push(Math.cos(a)*.6,.8,Math.sin(a)*.6);G.c.push(...mistura(c0,c1,i/(pts.length-1)));}});
 for(let i=0;i<pts.length-1;i++)for(let k=0;k<3;k++){const a=b+i*3+k,d=b+i*3+(k+1)%3;G.i.push(a,a+3,d,d,a+3,d+3);}
}
function fecha(G){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(G.p,3));g.setAttribute('normal',new T.Float32BufferAttribute(G.n,3));g.setAttribute('color',new T.Float32BufferAttribute(G.c,3));g.setIndex(G.i);return g;}
const novo=()=>({p:[],n:[],c:[],i:[]});

function dourada(){
 const G=novo(),pe=lin('#4f7a1f'),meio=lin('#f0b200'),ponta=lin('#ffe233'),veia=lin('#9a5a00');
 haste(G,[[0,-.05,0],[.02,.28,.01],[.0,.62,.03]],.013,pe,lin('#a8901c'));
 // borda em ondas largas; mais cheia perto da ponta
 const larg=t=>t<=0?.012:Math.max(.0,.27*Math.pow(Math.sin(Math.PI*Math.min(1,.05+.95*Math.pow(t,1.2))),.7)*(1+.22*Math.cos((t-.80)*TAU*2.5)));
 const cor=(t,l)=>{const a=t<.28?mistura(pe,meio,t/.28):mistura(meio,ponta,(t-.28)/.72);return l?a:mistura(a,veia,.75*(1-t*.8));};
 const anel=(n,y,comp,sobe,cai,g)=>{for(let i=0;i<n;i++){const v=hash(n,i,g);folha(G,{y,ang:g+i/n*TAU+v*.5,comp:comp*(.88+v*.24),larg,sobe:sobe+v*.14,cai,dobra:.42,cor,seg:14});}};
 anel(5,.10,.34,.80,.70,.3);anel(5,.30,.36,1.0,.75,1.0);anel(4,.52,.33,1.28,.60,.6);
 return fecha(G);
}
function turquesa(){
 const G=novo(),pe=lin('#3f7d3a'),cl=lin('#b4f0ea'),md=lin('#35b9c0'),fu=lin('#f4dc7a');
 haste(G,[[0,-.05,0],[.03,.24,0],[.0,.50,.02]],.012,pe,lin('#6fb06a'));
 const verde=(t,l)=>mistura(pe,lin('#8fc63d'),t*.9+(l?.1:0));
 for(let i=0;i<3;i++)folha(G,{y:.04,ang:.7+i*TAU/3,comp:.30,larg:t=>.15*Math.sin(Math.PI*Math.min(1,.05+.95*t)),sobe:.85,cai:.9,dobra:.3,cor:verde,seg:5});
 const pet=t=>.36*Math.pow(Math.sin(Math.PI*Math.min(1,.10+.90*Math.pow(t,.9))),.8),cor=(t,l)=>t<.18?mistura(fu,md,t/.18):mistura(md,cl,(t-.18)/.82*(l?1:.75));
 for(let i=0;i<5;i++)folha(G,{y:.50,z:.02,ang:i/5*TAU,comp:.24,larg:pet,sobe:.62,cai:.25,dobra:.32,cor,seg:6});
 for(let i=0;i<4;i++)folha(G,{y:.505,z:.02,ang:.6+i/4*TAU,comp:.17,larg:pet,sobe:1.12,cai:.2,dobra:.32,cor,seg:5});
 return fecha(G);
}

function instala(){
 const api=window.arcanoWaterV1226,G=window.arcanoIslandGrass;
 if(!api||!G||!G.lugar||!window.arcanoVilasProntas){setTimeout(instala,700);return;}
 const w=api.leafWindUniforms,U={fcT:{value:0},fcJ:{value:new T.Vector4(0,0,0,0)},fcV:{value:new T.Vector3(1,0,.03)}};
 const mat=new T.MeshStandardMaterial({name:'Flores do campo',vertexColors:true,side:T.DoubleSide,roughness:1,metalness:0});
 mat.userData.semContorno=true;mat.defines={ANIME_NO_RIM:''};
 mat.onBeforeCompile=sh=>{
  Object.assign(sh.uniforms,U);
  sh.vertexShader='uniform float fcT;uniform vec4 fcJ;uniform vec3 fcV;\n'+sh.vertexShader.replace('#include <project_vertex>',`
  vec4 mvPosition=vec4(transformed,1.0);
  #ifdef USE_INSTANCING
   vec2 fcR=instanceMatrix[3].xz;float fcH=clamp(transformed.y/.85,0.,1.2);fcH*=fcH;
   mvPosition.xyz*=1.-smoothstep(${(ALCANCE-14).toFixed(1)},${(ALCANCE-2).toFixed(1)},length(fcR-fcJ.xy));   // longe: encolhe em vez de sumir de repente
   mvPosition=instanceMatrix*mvPosition;
   float fcO=sin(fcT*1.7+fcR.x*.31+fcR.y*.27),fcF=sin(fcT*3.9+fcR.x*1.7-fcR.y*1.3+transformed.x*6.);
   mvPosition.xz+=fcV.xy*fcH*(fcV.z*(1.3+fcO)+.012*fcF);
   vec2 fcD=fcR-fcJ.xy;float fcL=max(0.,1.-length(fcD)/.95);fcL=fcL*fcL*(3.-2.*fcL)*fcJ.w;
   mvPosition.xz+=normalize(fcD+vec2(.01,.013))*fcL*fcH*.45;mvPosition.y-=fcL*fcH*.22;
  #endif
  mvPosition=modelViewMatrix*mvPosition;
  gl_Position=projectionMatrix*mvPosition;`);
  sh.fragmentShader=sh.fragmentShader.replace('#include <normal_fragment_begin>',`#include <normal_fragment_begin>
  normal=normalize(mix(normal,normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz),.38));`).replace('#include <dithering_fragment>',`#include <dithering_fragment>
  { // a luz muda só o claro e o escuro: o tom pintado da pétala fica (sem isto o amarelo virava salmão ao sol)
   vec3 fcC=pow(max(vColor.rgb,0.),vec3(1./2.2));fcC/=max(max(fcC.r,max(fcC.g,fcC.b)),.05);
   gl_FragColor.rgb=mix(gl_FragColor.rgb,fcC*max(gl_FragColor.r,max(gl_FragColor.g,gl_FragColor.b))*1.08,.68);}`);
 };
 mat.customProgramCacheKey=()=>'flores-campo-2';
 const malhas=[dourada(),turquesa()].map((g,i)=>{const m=new T.InstancedMesh(g,mat,CAP);m.name='Flores do campo · '+(i?'taça-turquesa':'folha-dourada');m.count=0;m.frustumCulled=false;m.receiveShadow=true;m.castShadow=false;m.userData.semContorno=true;
  m.instanceMatrix.setUsage(T.DynamicDrawUsage);m.setColorAt(0,new T.Color(1,1,1));api.scene.add(m);return m;});
 // cada célula de 15 m decide sozinha (sempre igual) se tem um grupo de flores e onde fica cada pé
 const celulas=new Map(),M=new T.Matrix4(),Q=new T.Quaternion(),E=new T.Euler(),P=new T.Vector3(),S=new T.Vector3(),C=new T.Color();
 function celula(i,j){
  const L=[];if(hash(i,j,1)>.80)return L;
  const cx=(i+.2+hash(i,j,2)*.6)*CEL,cz=(j+.2+hash(i,j,3)*.6)*CEL,tipo=hash(i,j,4)<.68?0:1,n=12+Math.floor(hash(i,j,5)*14),raio=1.3+hash(i,j,6)*2;
  if(G.lugar(cx,cz)==null)return L;
  for(let k=0;k<n;k++){
   const a=hash(i,j,10+k*5)*TAU,r=raio*Math.sqrt(hash(i,j,11+k*5)),x=cx+Math.cos(a)*r,z=cz+Math.sin(a)*r*.8,y=G.lugar(x,z);if(y==null)continue;
   if(L.some(f=>(f.x-x)**2+(f.z-z)**2<.10))continue;
   const v=hash(i,j,12+k*5),t=hash(i,j,13+k*5)<.16?1-tipo:tipo;
   L.push({x,y,z,t,v,g:hash(i,j,14+k*5)*TAU,e:(t?1.05:.95)+v*.5});
  }
  return L;
 }
 let ux=1e9,uz=1e9,faltam=true;
 function atualiza(){
  const p=api.getGrassPlayer&&api.getGrassPlayer()||null,o=p?p.position:api.getMainCamera().position;if(!o)return;
  if(!faltam&&Math.hypot(o.x-ux,o.z-uz)<5)return;
  const i0=Math.floor(o.x/CEL),j0=Math.floor(o.z/CEL),R=Math.ceil(ALCANCE/CEL),t0=performance.now(),lista=[];faltam=false;
  const ordem=[];for(let i=i0-R;i<=i0+R;i++)for(let j=j0-R;j<=j0+R;j++){const d=Math.hypot((i+.5)*CEL-o.x,(j+.5)*CEL-o.z);if(d<ALCANCE+8)ordem.push([d,i,j]);}
  ordem.sort((a,b)=>a[0]-b[0]);
  for(const [,i,j] of ordem){const k=i+','+j;let c=celulas.get(k);if(!c){if(performance.now()-t0>3){faltam=true;break;}c=celula(i,j);celulas.set(k,c);}lista.push(c);}
  const n=[0,0];
  for(const c of lista)for(const f of c){const m=malhas[f.t];if(n[f.t]>=CAP)continue;
   m.setMatrixAt(n[f.t],M.compose(P.set(f.x,f.y,f.z),Q.setFromEuler(E.set((f.v-.5)*.16,f.g,(f.v*7%1-.5)*.16)),S.setScalar(f.e)));
   if(f.t)C.setRGB(.86+f.v*.2,.92+f.v*.1,1.04);else C.setRGB(1,1-f.v*f.v*f.v*.36,1);   // dourada: do amarelo ao laranja
   m.setColorAt(n[f.t]++,C);}
  malhas.forEach((m,i)=>{m.count=n[i];m.visible=n[i]>0;m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true;});
  if(!faltam){ux=o.x;uz=o.z;}
  if(celulas.size>900)for(const k of celulas.keys()){const [a,b]=k.split(',');if(Math.abs(a-i0)>R+4||Math.abs(b-j0)>R+4)celulas.delete(k);}
 }
 let prox=0;
 (function anda(t){requestAnimationFrame(anda);if(document.hidden)return;U.fcT.value=t/1000;
  if(w){const d=w.direction.value;U.fcV.value.set(d.x,d.z||0,Math.min(.16,.02+w.power.value*.5));}
  const p=api.getGrassPlayer&&api.getGrassPlayer(),o=p?p.position:api.getMainCamera().position;if(o)U.fcJ.value.set(o.x,o.z,0,p?1:0);
  if(t>prox){prox=t+(faltam?60:400);atualiza();}})(performance.now());
 window.arcanoFlores={malhas,celulas,atualiza(){celulas.clear();faltam=true;}};
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',instala);else instala();
})();
