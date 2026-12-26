/* Casca de árvore pintada (site v112): madeira clara com veios longos que escorrem pelo tronco, sulcos fundos entre
   eles, nós com a fibra desviando em volta e luz pintada de um lado de cada veio.
   O desenho (altura, sulco, fibra) é calculado uma vez por tamanho; cada espécie só troca as cores.
   window.arcanoCasca.par(cores,W,H) -> {cor, altura} (canvas, sem emenda nos dois sentidos).
   window.arcanoCasca.musgo(material) -> pinta musgo no pé do tronco (altura local da árvore, em metros). */
(function(){
'use strict';
const TAU=Math.PI*2,campos={},pares={};
const ss=(a,b,x)=>{x=(x-a)/(b-a);x=x<0?0:x>1?1:x;return x*x*(3-2*x);};
function ruido(px,py,sd){let s=sd>>>0;const R=()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;},g=new Float32Array(px*py);for(let i=0;i<20;i++)R();for(let i=0;i<g.length;i++)g[i]=R();
 return (x,y)=>{x*=px;y*=py;let i=Math.floor(x),j=Math.floor(y),f=x-i,h=y-j;f=f*f*(3-2*f);h=h*h*(3-2*h);i=((i%px)+px)%px;j=((j%py)+py)%py;const i1=(i+1)%px,j1=(j+1)%py*px;j*=px;
  const a=g[j+i],b=g[j+i1],c=g[j1+i],d=g[j1+i1];return a+(b-a)*f+(c-a)*h+(a-b-c+d)*f*h;};}
// nós: x, y, raio (fração da largura)
const NOS=[[.23,.30,.055],[.71,.77,.045]];
function campo(W,H){const k=W+'x'+H;if(campos[k])return campos[k];
 const n1=ruido(7,3,11),n2=ruido(15,5,23),n3=ruido(70,9,37),n4=ruido(4,3,51),n5=ruido(30,7,67),n6=ruido(7,4,83),n7=ruido(19,6,97),asp=H/W,N=W*H,alt=new Float32Array(N),som=new Float32Array(N),fib=new Float32Array(N),man=new Float32Array(N);
 for(let y=0;y<H;y++){const v=y/H,o1=.045*Math.sin(TAU*v+.6)+.016*Math.sin(TAU*3*v+2.1);
  for(let x=0;x<W;x++){const u=x/W,i=y*W+x;let U=u+o1+.012*Math.sin(TAU*(2*v+u)),no=0,anel=0;
   for(const [nx,ny,r] of NOS){let dx=u-nx,dy=v-ny;dx-=Math.round(dx);dy-=Math.round(dy);dy*=asp*.5;const d=Math.sqrt(dx*dx+dy*dy)/r;if(d<4){const w=Math.exp(-d*d*.55);U+=-dx*w*.85;no=Math.max(no,1-ss(.3,.75,d));anel=Math.max(anel,ss(.55,.95,d)*(1-ss(.95,1.7,d)));}}
   // sulcos: linhas que correm ao longo do tronco, serpenteiam, engrossam e somem (é onde dois veios se juntam)
   const f=n3(U,v),g=n5(U,v),fio=(n,ph,nl,lo,hi)=>{const q=ph-Math.floor(ph),li=((Math.round(ph)%n)+n)%n,d=Math.min(q,1-q),w=ss(lo,hi,nl((li+.5)/n,v));return [d*2,w];};
   const [s1,w1]=fio(7,U*7+1.9*(n4(u,v)-.5)+.8*(n1(u,v)-.5),n6,.22,.62),[s2,w2]=fio(19,U*19+2.6*(n4(u,v)-.5)+1.3*(n2(u,v)-.5),n7,.40,.72);
   const c1=1-(1-ss(0,.10+.26*w1,s1))*(.25+.75*w1)*Math.min(1,w1*3),c2=1-(1-ss(0,.10+.34*w2,s2))*w2;
   alt[i]=(.30+.55*(1-(1-Math.pow(Math.min(1,s1*1.25),.6))*(.35+.65*w1))+.17*c2+.07*(f-.5)+.10*(g-.5))*(1-no*.7)+anel*.16;
   som[i]=Math.min(1,(1-c1)+.42*(1-c2)*(.4+.6*n4(v,u))+no*.95);fib[i]=f*.55+g*.45;man[i]=n4(u+.37,v+.21);}}
 return campos[k]={W,H,alt,som,fib,man};}
const hex=h=>[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)];
/* cores: [sulco, meio-tom, luz, mancha] */
function par(cores,W,H,semAltura){W=W||256;H=H||512;const key=cores.join()+W+'x'+H+(semAltura?'':'b');if(pares[key])return pares[key];
 const F=campo(W,H),[S,M,L,Q]=cores.map(hex),c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d'),im=g.createImageData(W,H),d=im.data;
 const p=Math.max(1,Math.round(W/170));
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=y*W+x,o=i*4,e=F.alt[y*W+(x+p)%W],w=F.alt[y*W+(x-p+W)%W],n=F.alt[((y+p)%H)*W+x];
  // luz pintada: o lado virado para a luz de cada veio clareia, o outro cai para o meio-tom
  let l=.50+(e-w)*1.55+(F.alt[i]-n)*.5+(F.alt[i]-.66)*.55+(F.fib[i]-.5)*.42;l=l<0?0:l>1?1:l;const s=Math.min(1,F.som[i]*.92),m=ss(.52,.85,F.man[i])*.55;
  for(let k=0;k<3;k++){const md=M[k]+(Q[k]-M[k])*m;let v=l<.5?S[k]*.45+md*.55+(md-(S[k]*.45+md*.55))*(l*2):md+(L[k]-md)*(l*2-1);d[o+k]=v+(S[k]-v)*s;}d[o+3]=255;}
 g.putImageData(im,0,0);let b=null;
 if(!semAltura){b=document.createElement('canvas');b.width=W;b.height=H;const q=b.getContext('2d'),ib=q.createImageData(W,H),e=ib.data;for(let i=0;i<F.alt.length;i++){const v=Math.max(0,Math.min(255,(F.alt[i]*.95-F.som[i]*.28+.08)*255));e[i*4]=e[i*4+1]=e[i*4+2]=v;e[i*4+3]=255;}q.putImageData(ib,0,0);}
 return pares[key]={cor:c,altura:b};}
function musgo(m){const ant=m.onBeforeCompile;m.onBeforeCompile=function(sh,r){if(ant)ant.call(this,sh,r);
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 cmP;varying float cmN;').replace('#include <begin_vertex>','#include <begin_vertex>\ncmP=position;cmN=normal.y;');
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 cmP;varying float cmN;').replace('#include <map_fragment>',`#include <map_fragment>
 {float q=sin(cmP.x*5.1+cmP.y*2.3)*sin(cmP.z*4.7-cmP.y*1.9)+.5*sin(cmP.x*13.+cmP.z*11.+cmP.y*6.);
  float k=smoothstep(-.35,.45,q+.55-cmP.y*.75+max(cmN,0.)*.8)*(1.-smoothstep(1.1,2.1,cmP.y))*step(-1.5,cmP.y);
  float l=dot(diffuseColor.rgb,vec3(.3,.6,.1));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.62,.13)*(.25+l*1.7),k*.72);}`);};
 const c=m.customProgramCacheKey;m.customProgramCacheKey=function(){return (c?c.call(this):'')+'musgo1';};return m;}
window.arcanoCasca={par,musgo,cores:{
 gigante:['#4c382a','#a58d6e','#d9c6a2','#8d8062'],
 oak:['#452e1c','#a5835a','#dcbd88','#8c7848'],cherry:['#3c2a28','#86695e','#bd9f8c','#76645c'],pine:['#38241a','#80604a','#b48e6a','#6c5640'],
 willow:['#3a3226','#8b7f63','#c4b790','#747350'],maple:['#4a301e','#ab865c','#e0c08c','#8f784a'],acacia:['#40301f','#988058','#d0b785','#7d7348'],outono:['#5a3c24','#b8956a','#ecd2a0','#a08458'],
 birch:['#8a8478','#dcd7ca','#f8f5ec','#cfcabb'],chao:['#33231a','#7c614a','#b3936c','#6a6844']}};
})();
