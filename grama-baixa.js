/* Grama baixa e fina (site v127), tipo grama coreana: cobre o chão pintado de verde onde não nasce a grama alta.
   Como funciona: os MESMOS triângulos do terreno perto do personagem são desenhados de novo em camadas finas, uma acima
   da outra (cascas). Cada camada só mostra os pontos onde a folha é mais alta que ela; juntas, viram milhares de folhinhas.
   A cor, a luz, a sombra e o chão molhado vêm do próprio material do terreno, então a grama nunca destoa do chão.
   Perto do personagem nascem também folhinhas de verdade, finas e curtas, com a cor do ponto do chão em que estão.
   Longe, as camadas somem aos poucos e sobra a pintura do terreno. Desligar: ?gramabaixa=0 */
(function(){
'use strict';
const T=window.THREE;if(!T||/[?&]gramabaixa=0/.test(location.search))return;
const movel=/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent)||innerWidth<680;
const RAIO=movel?15:24,CAMADAS=movel?9:14,ALT=.055,CEL=6,RF=movel?7:11.5,DENS=movel?48:88,LADO=1.15;   // metros; ALT = folha mais alta; LADO = pedaço coberto pela textura
// ---------- textura das folhas: r = altura em cada ponto (some para os lados da folha), g = tom de cada folha ----------
function folhas(){const S=512,h=new Float32Array(S*S),t=new Uint8Array(S*S);let s=90127;const R=()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;};
 for(let k=0;k<21000;k++){const x=R()*S,y=R()*S,a=.42+.58*Math.pow(R(),.8),r=2.6+R()*1.9,tom=R()*255,q=Math.ceil(r);
  for(let j=-q;j<=q;j++)for(let i=-q;i<=q;i++){const d=Math.hypot(i,j)/r;if(d>=1)continue;const p=(((y|0)+j+S)%S)*S+((x|0)+i+S)%S,v=a*(1-d*d*.92);if(v>h[p]){h[p]=v;t[p]=tom;}}}
 const D=new Uint8Array(S*S*4);for(let i=0;i<S*S;i++){D[i*4]=h[i]*255;D[i*4+1]=t[i];D[i*4+2]=0;D[i*4+3]=255;}
 const x=new T.DataTexture(D,S,S,T.RGBAFormat);x.wrapS=x.wrapT=T.RepeatWrapping;x.magFilter=T.LinearFilter;x.minFilter=T.LinearMipmapLinearFilter;x.generateMipmaps=true;x.anisotropy=movel?2:6;x.needsUpdate=true;return x;}

function install(){
 const api=window.arcanoWaterV1226,IG=window.arcanoIslandGrass,base=api&&api.terrain&&api.terrain.material;
 if(!base||!IG||!IG.livre||!base.userData.animeLand||!(window.arcanoCarga&&window.arcanoCarga.pronto)){setTimeout(install,700);return;}
 const U={gbT:{value:folhas()},gbJ:{value:new T.Vector3(0,-999,0)},gbR:{value:RAIO},gbV:{value:0},gbN:{value:CAMADAS}};
 const m=base.clone();m.userData=base.userData;m.name='grama baixa';m.side=T.FrontSide;   // userData do terreno: quem já arrumou o chão não mexe aqui de novo
 const pinta=function(sh,r){base.onBeforeCompile.call(base,sh,r);Object.assign(sh.uniforms,U);
  sh.vertexShader='attribute float gbL;attribute float gbM;uniform vec3 gbJ;uniform float gbR,gbN;varying float vGbH,vGbK;varying vec3 vGbP,vGbN;\n'+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
  {vec3 q=(modelMatrix*vec4(transformed,1.)).xyz;vGbP=q;vGbN=normalize(mat3(modelMatrix)*normal);vGbH=(gbL+.6)/gbN;
   float up=normalize(normal).y,d=distance(q.xz,gbJ.xz);
   vGbK=gbM*smoothstep(.36,.62,animeGreen)*smoothstep(.50,.64,up)*(1.-smoothstep(gbR*.45,gbR*.97,d));
   if(animeShore.x<9.)vGbK*=smoothstep(.5,1.7,animeShore.x);
   transformed+=normal*(vGbH*${ALT.toFixed(3)}+.004);}`);
  sh.fragmentShader='uniform sampler2D gbT;uniform vec3 gbJ;uniform float gbV;varying float vGbH,vGbK;varying vec3 vGbP,vGbN;\n'+sh.fragmentShader.replace('void main() {',`void main() {
  // folha curvada: quanto mais alto, mais a leitura escorrega para o lado (vento + inclinação de cada moita)
  vec3 gbn=abs(vGbN);vec2 gbw=gbn.y>.80?vGbP.xz:gbn.x>gbn.z?vGbP.zy*vec2(1.,1.25):vGbP.xy*vec2(1.,1.25);vec2 gbm=vec2(sin(gbw.x*1.9+gbw.y*.7),cos(gbw.y*1.7-gbw.x*.8));
  float gbh2=vGbH*vGbH;vec2 gbq=gbw+gbm*gbh2*.052+vec2(.7,.4)*sin(gbV*1.7+gbw.x*.55+gbw.y*.38)*gbh2*.016;
  vec4 gbt=texture2D(gbT,gbq/${LADO.toFixed(2)});
  float gbmo=.66+.34*sin(gbw.x*.83+sin(gbw.y*.61)*1.7)*sin(gbw.y*.74+1.3);   // moitas um pouco mais altas e mais baixas
  float gbp=smoothstep(.10,.42,length(vGbP-gbJ));                              // amassa debaixo do pé
  float gba=gbt.r*vGbK*gbmo*mix(.35,1.,gbp);
  if(vGbH>gba)discard;`).replace('#include <normal_fragment_begin>',`{float k=clamp(vGbH/max(gba,.05),0.,1.),v=smoothstep(0.,.35,vGbK);
   vec3 gc=diffuseColor.rgb*mix(.42,1.14,pow(clamp(vGbH/.85,0.,1.),.8))*(.84+.32*gbt.g)*vec3(1.30,1.02,.70);diffuseColor.rgb=mix(diffuseColor.rgb,gc,v);}
  #include <normal_fragment_begin>`);};
 const chave=()=>base.customProgramCacheKey.call(base)+'|grama-baixa4';
 // os outros módulos já entram pelo material do terreno; se embrulhassem este também, o efeito deles entraria duas vezes
 Object.defineProperty(m,'onBeforeCompile',{configurable:true,get:()=>pinta,set(){}});Object.defineProperty(m,'customProgramCacheKey',{configurable:true,get:()=>chave,set(){}});
 // ---------- folhinhas de verdade: cada moita é uma cópia plantada num triângulo do terreno e leva a cor, o verde e a luz daquele ponto ----------
 const mf=base.clone();mf.userData=base.userData;mf.name='grama baixa · folhas';mf.side=T.DoubleSide;mf.depthWrite=false;   // sem profundidade: o contorno e a sombra de canto não sujam as folhinhas de escuro
 const UF={gbJ:U.gbJ,gbV:U.gbV,gbF:{value:RF}};
 const pintaF=function(sh,r){base.onBeforeCompile.call(base,sh,r);Object.assign(sh.uniforms,UF);
  sh.vertexShader='attribute vec4 gbA;attribute vec4 gbB;uniform vec3 gbJ;uniform float gbV,gbF;varying vec3 vGbA;\n'+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
  {vec3 q=(modelMatrix*vec4(transformed,1.)).xyz;float d=distance(q.xz,gbJ.xz),t=gbA.y,e=gbB.y*(1.-smoothstep(gbF*.55,gbF*.98,d));
   float pisa=smoothstep(.10,.45,length(q-gbJ)),s=sin(gbB.x),c=cos(gbB.x);
   vec3 f=vec3(c*gbA.x-s*gbA.z,t*.155*mix(.3,1.,pisa),s*gbA.x+c*gbA.z)*vec3(1.,1.,1.);
   f.xz+=vec2(.8,.45)*(sin(gbV*1.9+q.x*.6+q.z*.42)+.35*sin(gbV*4.3+q.x*2.1+gbB.x))*t*t*.014;
   vGbA=vec3(t,gbB.z,fract(gbA.w+gbB.z));transformed+=f*e-vec3(0.,.012,0.);}`);
  sh.fragmentShader='varying vec3 vGbA;\n'+sh.fragmentShader.replace('#include <normal_fragment_begin>',`diffuseColor.rgb*=mix(.50,1.72,vGbA.x)*(.80+.40*vGbA.z)*mix(vec3(1.),vec3(1.55,1.04,.52),.35+.65*vGbA.x*(.5+.5*vGbA.y));
  #include <normal_fragment_begin>
  normal=normalize(vNormal);`);};
 const chaveF=()=>base.customProgramCacheKey.call(base)+'|grama-folhas2';
 Object.defineProperty(mf,'onBeforeCompile',{configurable:true,get:()=>pintaF,set(){}});Object.defineProperty(mf,'customProgramCacheKey',{configurable:true,get:()=>chaveF,set(){}});
 // moita: 9 folhas de 3 triângulos, finas, cada uma caindo para um lado
 const moita=(()=>{const A=[],I=[];let s=771;const R=()=>{s=(s*16807)%2147483647;return s/2147483647;};
  for(let k=0;k<9;k++){const a=k/9*6.283+R()*.7,ro=.012+R()*.075,x=Math.cos(a)*ro,z=Math.sin(a)*ro,gi=R()*6.283,l=.0062+R()*.0034,h=.55+R()*.5,to=.030+R()*.045,dx=Math.cos(a+R()-.5)*to,dz=Math.sin(a+R()-.5)*to,b=A.length/4,tom=R();
   const v=(t,w)=>{const c=t*t;A.push(x+dx*c+Math.cos(gi)*w,t*h,z+dz*c+Math.sin(gi)*w,tom);};v(0,-l);v(0,l);v(.55,-l*.8);v(.55,l*.8);v(1,0);I.push(b,b+1,b+2,b+2,b+1,b+3,b+2,b+3,b+4);}
  return{A:new T.BufferAttribute(new Float32Array(A),4),I:new T.BufferAttribute(new Uint16Array(I),1)};})();
 const grupo=new T.Group();grupo.name='Grama baixa';api.scene.add(grupo);
 const camada=new T.InstancedBufferAttribute(new Float32Array(Array.from({length:CAMADAS},(_,i)=>CAMADAS-1-i)),1);   // de cima para baixo: as de cima escondem as de baixo antes de pintar
 // ---------- triângulos do terreno separados em quadrados de CEL metros ----------
 const partes=[];
 const pega=o=>{const g=o.geometry,p=g.attributes.position,ix=g.index;if(!ix||!g.attributes.animeGreen||!g.attributes.animeShore)return;
  o.updateMatrixWorld(true);const e=o.matrixWorld.elements,ox=e[12],oz=e[14],verde=g.attributes.animeGreen,cel=new Map();
  for(let t=0;t<ix.count;t+=3){const a=ix.getX(t),b=ix.getX(t+1),c=ix.getX(t+2);if(verde.getX(a)<.3&&verde.getX(b)<.3&&verde.getX(c)<.3)continue;
   const k=Math.floor(((p.getX(a)+p.getX(b)+p.getX(c))/3+ox)/CEL)+','+Math.floor(((p.getZ(a)+p.getZ(b)+p.getZ(c))/3+oz)/CEL);let l=cel.get(k);if(!l)cel.set(k,l=[]);l.push(a,b,c);}
  if(!cel.size)return;let mx=0;for(const l of cel.values())mx=Math.max(mx,l.length);const n=Math.pow(Math.ceil(RAIO/CEL)*2+1,2);
  const q=new T.InstancedBufferGeometry(),I=new T.BufferAttribute(new Uint32Array(Math.min(ix.count,mx*n)),1);I.setUsage(T.DynamicDrawUsage);for(const k in g.attributes)q.setAttribute(k,g.attributes[k]);
  const M=new T.BufferAttribute(new Float32Array(p.count),1);q.setAttribute('gbM',M);q.setAttribute('gbL',camada);q.setIndex(I);q.instanceCount=CAMADAS;q.setDrawRange(0,0);
  const w=new T.Mesh(q,m);w.name='Grama baixa';w.matrixAutoUpdate=false;w.matrix.copy(o.matrixWorld);w.frustumCulled=false;w.castShadow=false;w.receiveShadow=true;w.raycast=()=>{};w.userData.descolaFixo=true;grupo.add(w);
  const P={cel,q,I,M,p,ox,oz,visto:new Uint8Array(p.count),w,g,semeado:new Map()};
  // malha das folhinhas: os dados do terreno viram dados de cada moita
  const nf=Math.min(Math.ceil(cel.size*CEL*CEL*DENS),Math.ceil(Math.PI*Math.pow(RF+CEL*.6,2)*DENS)),f=new T.InstancedBufferGeometry();P.nomes=['position','normal','uv','color','animeGreen','animeShore'].filter(k=>g.attributes[k]);P.f=f;P.max=nf;
  for(const k of P.nomes){const a=new T.InstancedBufferAttribute(new Float32Array(nf*g.attributes[k].itemSize),g.attributes[k].itemSize);a.setUsage(T.DynamicDrawUsage);f.setAttribute(k,a);}
  {const a=new T.InstancedBufferAttribute(new Float32Array(nf*4),4);a.setUsage(T.DynamicDrawUsage);f.setAttribute('gbB',a);}f.setAttribute('gbA',moita.A);f.setIndex(moita.I);f.instanceCount=0;
  const wf=new T.Mesh(f,mf);wf.name='Grama baixa · folhas';wf.matrixAutoUpdate=false;wf.matrix.copy(o.matrixWorld);wf.frustumCulled=false;wf.castShadow=false;wf.receiveShadow=true;wf.raycast=()=>{};wf.visible=false;wf.renderOrder=1;wf.userData.descolaFixo=true;grupo.add(wf);P.wf=wf;
  partes.push(P);};
 // planta as moitas de um quadrado (uma vez só; sempre no mesmo lugar)
 function semeia(P,ci,cj){const l=P.cel.get(ci+','+cj),at=P.nomes.map(k=>P.g.attributes[k]),saida=P.nomes.map(()=>[]),B=[];let s=(Math.abs(ci*73856093^cj*19349663)%2147483646)+1;const R=()=>{s=(s*16807)%2147483647;return s/2147483647;};
  const p=P.p,vd=P.g.attributes.animeGreen,mg=P.g.attributes.animeShore;
  if(l)for(let t=0;t<l.length;t+=3){const a=l[t],b=l[t+1],c=l[t+2],ax=p.getX(a),ay=p.getY(a),az=p.getZ(a),ux=p.getX(b)-ax,uy=p.getY(b)-ay,uz=p.getZ(b)-az,vx=p.getX(c)-ax,vy=p.getY(c)-ay,vz=p.getZ(c)-az,nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx,ar=Math.hypot(nx,ny,nz)/2;
   if(ar<1e-5||Math.abs(ny)/(ar*2)<.60)continue;let n=ar*DENS;n=Math.floor(n)+(R()<n%1?1:0);
   for(;n>0;n--){let u=R(),v=R();const g1=R(),g2=R(),g3=R();if(u+v>1){u=1-u;v=1-v;}const w=1-u-v,gr=vd.getX(a)*w+vd.getX(b)*u+vd.getX(c)*v;if(gr<.5)continue;const mr=mg.getX(a)*w+mg.getX(b)*u+mg.getX(c)*v;if(mr<1.1)continue;
    const x=ax+ux*u+vx*v+P.ox,z=az+uz*u+vz*v+P.oz;if(!podeEm(x,z))continue;
    at.forEach((q,k)=>{const o=saida[k];for(let i=0;i<q.itemSize;i++){const y=i===0?'getX':i===1?'getY':'getZ';o.push(q[y](a)*w+q[y](b)*u+q[y](c)*v);}});
    B.push(g1*6.283,(.62+.55*g2)*(.80+.28*Math.sin(x*.83+Math.sin(z*.61)*1.7)*Math.sin(z*.74+1.3))*Math.min(1,(gr-.42)*4),g3,0);}}
  return{n:B.length/4,d:saida.map(o=>new Float32Array(o)),B:new Float32Array(B)};}
 let fila=null,fk='';
 function folhinhas(x,z){   // poucos quadrados por quadro, para não travar ao andar
  const r=Math.ceil(RF/CEL),ci=Math.floor(x/CEL),cj=Math.floor(z/CEL),k=ci+','+cj;
  if(k!==fk){fk=k;fila=[];for(const P of partes)for(let i=ci-r;i<=ci+r;i++)for(let j=cj-r;j<=cj+r;j++){const dx=Math.max(Math.abs((i+.5)*CEL-x)-CEL,0),dz=Math.max(Math.abs((j+.5)*CEL-z)-CEL,0);if(Math.hypot(dx,dz)<RF&&P.cel.has(i+','+j)&&!P.semeado.has(i+','+j))fila.push([P,i,j,Math.hypot((i+.5)*CEL-x,(j+.5)*CEL-z)]);}
   fila.sort((a,b)=>a[3]-b[3]);if(!fila.length)fila=[null];}
  if(!fila)return;const t=performance.now();while(fila.length&&fila[0]&&performance.now()-t<2.5){const[P,i,j]=fila.shift();P.semeado.set(i+','+j,semeia(P,i,j));}
  if(fila.length&&fila[0])return;fila=null;
  for(const P of partes){let n=0;const L=[];
   for(const[c,D]of P.semeado){const[i,j]=c.split(',').map(Number),d=Math.hypot(Math.max(Math.abs((i+.5)*CEL-x)-CEL/2,0),Math.max(Math.abs((j+.5)*CEL-z)-CEL/2,0));if(d>RF*4)P.semeado.delete(c);else if(d<RF&&D.n)L.push([d,D]);}
   L.sort((a,b)=>a[0]-b[0]);{let q=0,k=0;while(k<L.length&&q<P.max)q+=L[k++][1].n;L.length=k;}L.reverse();const at=P.f.attributes;   // se passar do limite saem os mais longe; os de longe são pintados primeiro
  
   for(const[,D]of L){const q=Math.min(D.n,P.max-n);if(q<=0)break;P.nomes.forEach((k,i)=>{const s=at[k].itemSize;at[k].array.set(q<D.n?D.d[i].subarray(0,q*s):D.d[i],n*s);});at.gbB.array.set(q<D.n?D.B.subarray(0,q*4):D.B,n*4);n+=q;}
   P.f.instanceCount=n;P.wf.visible=n>0;if(n)for(const k of[...P.nomes,'gbB']){at[k].updateRange.offset=0;at[k].updateRange.count=n*at[k].itemSize;at[k].needsUpdate=true;}}}
 api.scene.traverse(o=>{if(o.isMesh&&!o.isInstancedMesh&&o.material===base&&!o.userData.pedaco)pega(o);});
 // ---------- calçadas, praças e casas das vilas: nada de folha saindo pelo piso (quadradinhos de 0,5 m cobertos por eles) ----------
 const PISO=new Set(),G=.5,ck=(i,j)=>i*65536+j;
 {const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3();
  const pinta=(ax,az,bx,bz,cx,cz)=>{const x0=Math.floor(Math.min(ax,bx,cx)/G),x1=Math.floor(Math.max(ax,bx,cx)/G),z0=Math.floor(Math.min(az,bz,cz)/G),z1=Math.floor(Math.max(az,bz,cz)/G),D=(bz-cz)*(ax-cx)+(cx-bx)*(az-cz);if(Math.abs(D)<1e-6||(x1-x0)*(z1-z0)>40000)return;
   for(let i=x0;i<=x1;i++)for(let j=z0;j<=z1;j++){const x=(i+.5)*G,z=(j+.5)*G,u=((bz-cz)*(x-cx)+(cx-bx)*(z-cz))/D,v=((cz-az)*(x-cx)+(ax-cx)*(z-cz))/D;if(u>=-.02&&v>=-.02&&u+v<=1.02)PISO.add(ck(i,j));}};
  api.scene.traverse(o=>{if(!o.isMesh||o.isInstancedMesh||!/^(Estrada|Praça|Pátio|Piso|Calçada|Caminho|Largo)/.test(o.name))return;o.updateMatrixWorld(true);const p=o.geometry.attributes.position,ix=o.geometry.index,n=ix?ix.count:p.count;if(n>300000)return;
   for(let t=0;t<n;t+=3){const q=k=>ix?ix.getX(t+k):t+k;a.fromBufferAttribute(p,q(0)).applyMatrix4(o.matrixWorld);b.fromBufferAttribute(p,q(1)).applyMatrix4(o.matrixWorld);c.fromBufferAttribute(p,q(2)).applyMatrix4(o.matrixWorld);pinta(a.x,a.z,b.x,b.z,c.x,c.z);}});
  for(const s of window.arcanoSalasVilas||[]){s.updateWorldMatrix(true,false);for(const r of s.userData.rooms||[]){const P=(x,z)=>new T.Vector3(r.x+x*(r.hw+.45),0,r.z+z*(r.hd+.45)).applyMatrix4(s.matrixWorld),A=P(-1,-1),B=P(1,-1),C=P(1,1),D=P(-1,1);pinta(A.x,A.z,B.x,B.z,C.x,C.z);pinta(A.x,A.z,C.x,C.z,D.x,D.z);}}}
 const piso=(x,z)=>{const i=Math.floor(x/G),j=Math.floor(z/G);for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)if(PISO.has(ck(i+a,j+b)))return true;return false;};
 let ultimo='',nivel=CAMADAS;
 const podeEm=(x,z)=>IG.livre(x,z)&&!piso(x,z);
 function atualiza(x,z){
  const ci=Math.floor(x/CEL),cj=Math.floor(z/CEL),k=ci+','+cj;if(k===ultimo)return;ultimo=k;const r=Math.ceil(RAIO/CEL);
  for(const P of partes){let n=0,novo=false;const A=P.I.array;
   for(let i=ci-r;i<=ci+r;i++)for(let j=cj-r;j<=cj+r;j++){const l=P.cel.get(i+','+j);if(!l)continue;
    const dx=Math.max(Math.abs((i+.5)*CEL-x)-CEL/2,0),dz=Math.max(Math.abs((j+.5)*CEL-z)-CEL/2,0);if(Math.hypot(dx,dz)>RAIO+CEL)continue;
    for(let t=0;t<l.length&&n<A.length;t++){const v=A[n++]=l[t];if(!P.visto[v]){P.visto[v]=1;novo=true;P.M.array[v]=podeEm(P.p.getX(v)+P.ox,P.p.getZ(v)+P.oz)?1:0;}}}
   P.q.setDrawRange(0,n);P.w.visible=n>0;if(n){P.I.updateRange.offset=0;P.I.updateRange.count=n;P.I.needsUpdate=true;}if(novo)P.M.needsUpdate=true;}}
 (function quadro(){requestAnimationFrame(quadro);const pl=api.getGrassPlayer&&api.getGrassPlayer(),cam=api.getMainCamera&&api.getMainCamera(),livre=window.__foto||!pl,s=pl?pl.position:cam&&cam.position;if(!s)return;void livre;
  U.gbJ.value.copy(s);U.gbV.value=performance.now()/1000;atualiza(s.x,s.z);folhinhas(s.x,s.z);
  const al=window.arcanoLuzNova&&window.arcanoLuzNova.alivio||0,gr=window.arcanoGrama&&window.arcanoGrama.nivel,n=Math.max(5,Math.round(CAMADAS*(al>=1?.6:1)*(gr==='p'?.65:1)));   // celular apertado: menos camadas
  if(n!==nivel){nivel=n;for(const P of partes)P.q.instanceCount=n;U.gbN.value=n;for(let i=0;i<n;i++)camada.setX(i,n-1-i);camada.needsUpdate=true;}})();
 window.arcanoGramaBaixa={grupo,partes,material:m,uniforms:U,get camadas(){return nivel;},refaz(){ultimo='';fk='';}};
}
install();
})();
