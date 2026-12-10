/* Ateliê Arcano — efeitos na placa de vídeo (site v87).
   Chamas, brilhos, brasas, fumaça e vaga-lumes eram um Sprite cada: um desenho por quadro cada um, e a animação
   (escala, posição e opacidade) era calculada no processador, um por um, a cada quadro — até nos andares do castelo
   que estão escondidos. Aqui eles viram LOTES: uma malha com instâncias por grupo pai e textura, e a animação, com
   as mesmas fórmulas de antes, roda na placa de vídeo.
   Cada módulo chama window.arcanoFxGPU.lista(arr, mapa) no próprio laço: converte as entradas novas de arr (a partir de
   arr.gpuN) e o laço da CPU passa a cuidar só das que sobraram.
   Partículas (Points) que eram recalculadas ponto a ponto no processador (brasas e faíscas das minas, poeira do
   castelo) passam a ter a posição calculada no vertex shader: pontos(...).
   ?fxcpu=1 volta ao jeito antigo (para comparar e para exportar ao Godot, que lê os Sprites). */
(function(){
'use strict';
const T=window.THREE;if(!T)return;
if(/[?&]fxcpu=1/.test(location.search)){window.arcanoFxGPU=null;return;}

const TIPOS={fixo:0,chama:1,brilhoC:2,brilhoV:3,brasa:4,fumaca:5,vagalume:6,chamaMina:7,flick:8};
const U={uT:{value:0},uNoite:{value:0}};
const seguidores=[];   // lotes que seguem a opacidade do material original (ex.: lampiões do píer, que acendem à noite)
const t0=performance.now();
(function relogio(now){
 requestAnimationFrame(relogio);
 U.uT.value=((now-t0)/1000)%3600;
 // noite como nas vilas e no castelo: pelo sol do céu anime
 const a=window.arcanoAnimeSky,u=a&&a.material&&a.material.uniforms,s=u&&u.uSunDir&&u.uSunDir.value;
 U.uNoite.value=s?Math.min(1,Math.max(0,(-s.y+.02)/.2)):0;
 for(const f of seguidores){const op=f.src.opacity;f.mat.uniforms.uOp.value=op;f.mesh.visible=op>.002;}
})(t0);

// Mesmas contas do SpriteMaterial do three (cartão virado para a câmera, âncora "center", rotação), com a animação antes.
const VS=`
attribute vec3 aPos;attribute vec2 aEsc;attribute vec4 aCor;attribute vec4 aP;attribute vec4 aQ;attribute float aTipo;
uniform float uT,uNoite,uOp;uniform vec2 center;
varying vec2 vUv;varying vec4 vCor;
#include <common>
#include <fog_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main(){
 vec3 p=aPos;vec2 e=aEsc;float op=aCor.a;float rot=aQ.w;float tp=aTipo;
 if(tp<.5){
 }else if(tp<1.5){            // chama (castelo e fogueiras): aP=(velocidade, fase)
  float fl=.85+.15*sin(uT*aP.x+aP.y)+.08*sin(uT*aP.x*2.3+aP.y*2.);
  e=vec2(e.x*(.9+.1*sin(uT*aP.x*1.7+aP.y)),e.y*fl);
 }else if(tp<2.5){            // brilho das chamas do castelo: aP=(velocidade, fase)
  e*=.92+.08*sin(uT*aP.x*.7+aP.y);
 }else if(tp<3.5){            // brilho das fogueiras: aP=(fase, acende à noite)
  e*=.94+.06*sin(uT*7.+aP.x);
  if(aP.y>.5)op=.45+.5*uNoite;
 }else if(tp<4.5){            // brasa subindo: aP=(desvio, velocidade, tempo inicial)
  float tt=mod(aP.z+uT*aP.y,3.),u=tt/3.;
  p+=vec3(aP.x+sin(tt*3.+aP.x*9.)*.15*u,u*2.2,cos(tt*2.+aP.x*7.)*.12*u);
  op=1.-u;
 }else if(tp<5.5){            // fumaça: aP=(desvio, tempo inicial)
  float tt=mod(aP.y+uT,4.),u=tt/4.;
  p+=vec3(aP.x+u*.6,u*3.2,sin(tt)*.1);
  e=vec2(.5+u*1.5);
  op=sin(u*PI)*.34;
 }else if(tp<6.5){            // vaga-lume: aP=(amplitude lateral, amplitude vertical, velocidade, fase), aQ.x=tempo inicial
  float tt=aQ.x+uT*.96;       // antes: t += 0,016 por quadro
  p+=vec3(sin(tt*aP.z+aP.w)*aP.x,sin(tt*aP.z*1.3+aP.w*2.)*aP.y,cos(tt*aP.z*.8+aP.w)*aP.x);
  op=.45+.4*sin(tt*2.2+aP.w);
 }else if(tp<7.5){            // chama das minas: aP=(fase, tamanho do fogo)
  float a=sin(uT*11.+aP.x),b=sin(uT*23.+aP.x*1.7),c=sin(uT*7.+aP.x*.5);
  e=vec2(e.x*(1.+.1*b),e.y*(1.+.18*a+.1*b));
  p.x+=.04*c*aP.y;
  rot=.08*c;
 }else{                       // aura que pisca (minas): aP.x=posição na lista
  e*=1.+.08*sin(uT*12.+aP.x*1.7)+.05*sin(uT*7.3+aP.x);
 }
 vec4 mvPosition=modelViewMatrix*vec4(p,1.);
 vec2 scale=e*vec2(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz));
 vec2 al=(position.xy-(center-vec2(.5)))*scale;
 mvPosition.xy+=vec2(cos(rot)*al.x-sin(rot)*al.y,sin(rot)*al.x+cos(rot)*al.y);
 gl_Position=projectionMatrix*mvPosition;
 vUv=position.xy+.5;vCor=vec4(aCor.rgb,op*uOp);
 #include <logdepthbuf_vertex>
 #include <clipping_planes_vertex>
 #include <fog_vertex>
}`;
const FS=`
uniform sampler2D map;
varying vec2 vUv;varying vec4 vCor;
#include <common>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main(){
 #include <clipping_planes_fragment>
 vec4 diffuseColor=vCor*texture2D(map,vUv);
 #include <logdepthbuf_fragment>
 gl_FragColor=diffuseColor;
 #include <tonemapping_fragment>
 #include <encodings_fragment>
 #include <fog_fragment>
}`;

// o mesmo cartão do Sprite: (-0,5…0,5) e UV = posição + 0,5
const QUAD=new T.BufferGeometry();
QUAD.setAttribute('position',new T.Float32BufferAttribute([-.5,-.5,0,.5,-.5,0,.5,.5,0,-.5,.5,0],3));
QUAD.setIndex([0,1,2,0,2,3]);
const BRANCA=new T.DataTexture(new Uint8Array([255,255,255,255]),1,1);BRANCA.needsUpdate=true;

// o lote não reproduz: textura deslocada/repetida/girada, corte alfa, mapa alfa, mistura personalizada e tamanho fixo na tela
function servePara(sm){const m=sm.map;
 if(sm.alphaTest>0||sm.alphaMap||sm.blending===T.CustomBlending||sm.sizeAttenuation===false)return false;
 if(m&&(m.offset.x||m.offset.y||m.repeat.x!==1||m.repeat.y!==1||m.rotation))return false;
 return true;}

const mats=new Map();
function material(sm,cx,cy,segue){
 const k=[sm.map?sm.map.uuid:'-',sm.blending,sm.depthTest,sm.depthWrite,!!sm.fog,sm.toneMapped,cx.toFixed(3),cy.toFixed(3),segue?sm.uuid:''].join('|');
 let m=mats.get(k);if(m)return m;
 const uniforms=Object.assign(T.UniformsUtils.clone(T.UniformsLib.fog),
  {uT:U.uT,uNoite:U.uNoite,uOp:{value:segue?sm.opacity:1},map:{value:sm.map||BRANCA},center:{value:new T.Vector2(cx,cy)}});
 m=new T.ShaderMaterial({uniforms,vertexShader:VS,fragmentShader:FS,transparent:true,blending:sm.blending,
  depthTest:sm.depthTest,depthWrite:sm.depthWrite,fog:!!sm.fog,toneMapped:sm.toneMapped,clipping:true});
 m.name='Efeitos na GPU';m.userData.segue=segue?sm:null;mats.set(k,m);return m;
}

const stats={lotes:0,sprites:0,pontos:0};
const naoAcerta=()=>{};
function monta(L){
 const n=L.itens.length,c=new T.Vector3();
 for(const it of L.itens){c.x+=it.pos[0]/n;c.y+=it.pos[1]/n;c.z+=it.pos[2]/n;}
 const aPos=new Float32Array(n*3),aEsc=new Float32Array(n*2),aCor=new Float32Array(n*4),
  aP=new Float32Array(n*4),aQ=new Float32Array(n*4),aTipo=new Float32Array(n);
 let r=0;
 L.itens.forEach((it,i)=>{
  const x=it.pos[0]-c.x,y=it.pos[1]-c.y,z=it.pos[2]-c.z;aPos[i*3]=x;aPos[i*3+1]=y;aPos[i*3+2]=z;
  aEsc[i*2]=it.esc[0];aEsc[i*2+1]=it.esc[1];
  const cor=it.sm.color;aCor[i*4]=cor.r;aCor[i*4+1]=cor.g;aCor[i*4+2]=cor.b;aCor[i*4+3]=it.op;
  for(let j=0;j<4;j++){aP[i*4+j]=it.p[j]||0;aQ[i*4+j]=it.q[j]||0;}
  aQ[i*4+3]=it.sm.rotation||0;
  aTipo[i]=it.tipo;
  r=Math.max(r,Math.hypot(x,y,z)+Math.max(it.esc[0],it.esc[1])*2);
 });
 const g=new T.InstancedBufferGeometry();
 g.setIndex(QUAD.index);g.setAttribute('position',QUAD.getAttribute('position'));
 g.setAttribute('aPos',new T.InstancedBufferAttribute(aPos,3));g.setAttribute('aEsc',new T.InstancedBufferAttribute(aEsc,2));
 g.setAttribute('aCor',new T.InstancedBufferAttribute(aCor,4));g.setAttribute('aP',new T.InstancedBufferAttribute(aP,4));
 g.setAttribute('aQ',new T.InstancedBufferAttribute(aQ,4));g.setAttribute('aTipo',new T.InstancedBufferAttribute(aTipo,1));
 g.instanceCount=n;
 // margem: brasas e fumaça sobem até 3,2 m (fumaça com 2 m de largura), vaga-lumes andam até 3 m para os lados
 g.boundingSphere=new T.Sphere(new T.Vector3(0,1.6,0),r+4.5);
 const m=new T.Mesh(g,L.mat);
 m.name='Efeitos na GPU · '+n+' de '+(L.pai.name||L.pai.type);
 m.position.copy(c);m.renderOrder=L.ordem;m.userData.fxGPU=true;m.raycast=naoAcerta;
 L.pai.add(m);
 for(const it of L.itens)if(it.s.parent)it.s.parent.remove(it.s);
 const src=L.mat.userData.segue;
 if(src){seguidores.push({mesh:m,mat:L.mat,src});m.visible=src.opacity>.002;}
 stats.lotes++;stats.sprites+=n;
 return m;
}

// arr: lista do módulo; mapa(entrada, índice) → {s: Sprite, tipo, pos?, esc?, op?, p?, q?, pai?, segue?} ou uma lista
// delas (ou null). pos/esc: valores de BASE no espaço do pai (os do próprio Sprite já podem ter sido animados).
// pai: junta Sprites de grupos diferentes num lote só (pos tem de estar no espaço dele). segue: a opacidade vem do
// material do Sprite a cada quadro (ele é animado por fora).
function lista(arr,mapa){
 const n0=arr.gpuN||0;if(arr.length<=n0)return;
 const lotes=new Map();
 for(let i=n0;i<arr.length;i++){
  let its=mapa(arr[i],i);if(!its)continue;if(!Array.isArray(its))its=[its];
  for(const it of its){
   const s=it&&it.s;if(!s||!s.isSprite||!s.parent||!servePara(s.material))continue;
   const sm=s.material,pai=it.pai||s.parent,mat=material(sm,s.center.x,s.center.y,!!it.segue),k=pai.uuid+'|'+mat.uuid+'|'+s.renderOrder;
   let L=lotes.get(k);if(!L){L={pai,mat,ordem:s.renderOrder,itens:[]};lotes.set(k,L);}
   L.itens.push({s,sm,tipo:TIPOS[it.tipo]||0,pos:it.pos||[s.position.x,s.position.y,s.position.z],
    esc:it.esc||[s.scale.x,s.scale.y],op:it.segue?1:(it.op!=null?it.op:sm.opacity),p:it.p||[],q:it.q||[]});
  }
 }
 for(const L of lotes.values())monta(L);
 arr.gpuN=arr.length;
}

// Partículas: a posição de cada ponto passa a ser calculada no vertex shader do próprio PointsMaterial (tamanho,
// cor, névoa e textura continuam os do three). attrs: [[nome, Float32Array, componentes]...]; corpo: GLSL que
// declara 'vec3 transformed' a partir dos atributos e de uT (segundos). O corpo de cada chave é sempre o mesmo
// (os dados vão nos atributos): o three reaproveita o programa pela chave.
function pontos(pts,attrs,corpo,chave){
 const g=pts.geometry,m=pts.material;
 for(const [nome,arr,k] of attrs)g.setAttribute(nome,new T.BufferAttribute(arr,k));
 const decl=attrs.map(([nome,,k])=>'attribute '+(k===1?'float':'vec'+k)+' '+nome+';').join('');
 m.onBeforeCompile=sh=>{sh.uniforms.uT=U.uT;sh.vertexShader='uniform float uT;'+decl+'\n'+sh.vertexShader.replace('#include <begin_vertex>',corpo);};
 m.customProgramCacheKey=()=>'fxgpu-'+chave;m.needsUpdate=true;
 stats.pontos+=g.attributes.position.count;
 return true;
}
// brasas das fogueiras das minas: seeds[i]=[fogo, início, fase, velocidade]
function brasasMina(pts,seeds,fires){
 const n=seeds.length,aF=new Float32Array(n*4),aS=new Float32Array(n*4);
 seeds.forEach((q,i)=>{const f=fires[q[0]];aF.set([f.x,f.y,f.z,f.sz],i*4);aS.set([q[1],q[2],q[3],0],i*4);});
 return pontos(pts,[['aF',aF,4],['aS',aS,4]],
  'float u=fract(uT*aS.z*.6+aS.x);vec3 transformed=vec3(aF.x+sin(aS.y+uT*2.+u*5.)*.12*aF.w,aF.y+u*1.8*aF.w+.15*aF.w,aF.z+cos(aS.y+uT*1.7+u*4.)*.12*aF.w);','brasaMina');}
// faíscas subindo do cristal: seeds[i]=[ângulo, raio, início, velocidade], em volta de (x, y, z)
function faiscasMina(pts,seeds,x,y,z){
 const n=seeds.length,aS=new Float32Array(n*4),aC=new Float32Array(n*3);
 seeds.forEach((q,i)=>{aS.set(q,i*4);aC.set([x,y,z],i*3);});
 return pontos(pts,[['aS',aS,4],['aC',aC,3]],
  'float yy=mod(aS.z+uT*aS.w,3.6),rr=aS.y*(1.-yy/5.);vec3 transformed=vec3(aC.x+cos(aS.x+uT*.3)*rr,aC.y+yy,aC.z+sin(aS.x+uT*.3)*rr);','faiscaMina');}
// poeira nos raios de luz do castelo: antes andava um pouquinho a cada quadro (0,0016 m × seno); aqui a mesma deriva
// como função do tempo (a 60 quadros/s), subindo devagar e voltando ao pé do salão (y0+0,6) ao passar de y0+4,9
function poeira(pts,y0){
 const P=pts.geometry.attributes.position,n=P.count,aF=new Float32Array(n*4),aB=new Float32Array(n).fill(y0+.6);
 for(let i=0;i<n;i++)aF.set([P.getX(i),P.getY(i),P.getZ(i),i],i*4);
 return pontos(pts,[['aF',aF,4],['aB',aB,1]],
  'float i0=aF.w;vec3 transformed=vec3(aF.x-.32*cos(uT*.3+i0),aB+mod(aF.y-aB+uT*.03-.144*cos(uT*.5+i0*1.7),4.3),aF.z+.356*sin(uT*.27+i0*.6));','poeira');}

window.arcanoFxGPU={lista,pontos,brasasMina,faiscasMina,poeira,stats,uniforms:U};
})();
