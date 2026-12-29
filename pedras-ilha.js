/* Rocha da ilha (site v123): pedras que cercam a borda, penhasco, pontas de baixo, pedras flutuantes e braço do píer.
   - uma textura de pedra lascada (facetas, rachaduras e grão) aplicada pela posição no mundo, nos três planos: não estica nem mostra emenda;
   - camadas de cores (creme, cinza-quente, taupe), rachadura escura, quina clara, relevo na luz e musgo no que olha para cima;
   - pedras da borda em lajes empilhadas e quebradas, com pedras menores no pé (antes: cones lisos). */
(function(){
'use strict';
const T=window.THREE;if(!T)return;
const PI=Math.PI,TAU=PI*2;
const rng=s=>{s=(s>>>0)||1;return()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;};};
let tex=null;
function textura(){if(tex)return tex;const N=512,D=new Uint8Array(N*N*4),H=new Float32Array(N*N),R=rng(77);   // R tom, G e B inclinação do relevo, A rachadura
 const grade=n=>{const c=[];for(let i=0;i<n*n;i++)c.push([R(),R(),R(),R()*2-1,R()*2-1]);return {n,c};},A=grade(6),B=grade(17),ru=[8,21,56,120].map(n=>{const a=new Float32Array(n*n);for(let i=0;i<a.length;i++)a[i]=R();return {n,a};});
 const val=(g,u,v)=>{const x=u*g.n,y=v*g.n,i=Math.floor(x),j=Math.floor(y),f=x-i,h=y-j,a=f*f*(3-2*f),b=h*h*(3-2*h),q=(p,r)=>g.a[((r%g.n+g.n)%g.n)*g.n+((p%g.n+g.n)%g.n)];return (q(i,j)*(1-a)+q(i+1,j)*a)*(1-b)+(q(i,j+1)*(1-a)+q(i+1,j+1)*a)*b;};
 const wor=(g,u,v)=>{const x=u*g.n,y=v*g.n,i=Math.floor(x),j=Math.floor(y);let d1=9,d2=9,k=null,kx=0,ky=0;for(let b=-1;b<=1;b++)for(let a=-1;a<=1;a++){const c=g.c[(((j+b)%g.n+g.n)%g.n)*g.n+(((i+a)%g.n+g.n)%g.n)],dx=x-(i+a+c[0]),dy=y-(j+b+c[1]),d=Math.abs(dx)*.55+Math.hypot(dx,dy)*.6;if(d<d1){d2=d1;d1=d;k=c;kx=dx;ky=dy;}else if(d<d2)d2=d;}return [d2-d1,k[2],kx*k[3]+ky*k[4],k[4]];};
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){const u=x/N,v=y/N,n1=val(ru[0],u,v),n2=val(ru[1],u,v),n3=val(ru[2],u,v),n4=val(ru[3],u,v),w=(n2-.5)*.035+(n3-.5)*.012,a=wor(A,u+w,v-w),b=wor(B,u-w*.6,v+w*.6);
  const ra=1-Math.min(1,a[0]/(.05+.05*n1)),rb=(1-Math.min(1,b[0]/.07))*(n1>.45?1:.35),gr=n3*.55+n4*.45,rac=Math.max(ra,rb*.55);
  const h=.5+(a[1]-.5)*.30+a[2]*.34+(b[1]-.5)*.12+b[2]*.10+(gr-.5)*.16-rac*.34,tom=.5+(a[1]-.5)*.34+a[3]*.12+(b[1]-.5)*.20+(gr-.5)*.30+(n2-.5)*.14;
  const o=(y*N+x)*4;H[y*N+x]=h;D[o]=Math.max(0,Math.min(255,tom*255));D[o+3]=Math.max(0,Math.min(255,rac*255));}
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){const o=(y*N+x)*4,q=(a,b)=>H[((b+N)%N)*N+((a+N)%N)],e=v=>Math.max(0,Math.min(255,127.5+v*127.5*5));D[o+1]=e(q(x+1,y)-q(x-1,y));D[o+2]=e(q(x,y+1)-q(x,y-1));}
 tex=new T.DataTexture(D,N,N,T.RGBAFormat);tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;tex.generateMipmaps=true;tex.anisotropy=4;tex.needsUpdate=true;return tex;}

// o: {cor:true} usa a cor dos vértices como sombra de contato; musgo 0..1; escala em metros por repetição
function material(o){o=o||{};const m=new T.MeshStandardMaterial({color:'#ffffff',roughness:.94,metalness:0,vertexColors:!!o.cor,side:o.dois?T.DoubleSide:T.FrontSide,flatShading:!!o.plano});m.name='rocha da ilha';
 m.userData.animeRock=true;m.userData.arcTom='castelo';   // terreno-anime.js não repinta; tons-procedurais.js só varia de leve
 const U={rTex:{value:textura()},rEsc:{value:1/(o.escala||5)},rMus:{value:o.musgo==null?.8:o.musgo},rFun:{value:o.fundo||0}};
 m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,U);
  sh.vertexShader='varying vec3 vRP;varying vec3 vRN;\n'+sh.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
  {vec4 q=vec4(transformed,1.);vec3 rn=normal;
  #ifdef USE_INSTANCING
   q=instanceMatrix*q;mat3 ri=mat3(instanceMatrix);rn/=vec3(dot(ri[0],ri[0]),dot(ri[1],ri[1]),dot(ri[2],ri[2]));rn=ri*rn;
  #endif
  vRP=(modelMatrix*q).xyz;vRN=mat3(modelMatrix)*rn;}`);
  sh.fragmentShader=`varying vec3 vRP;varying vec3 vRN;uniform sampler2D rTex;uniform float rEsc,rMus,rFun;vec3 rGr=vec3(0.);
vec2 rTri(vec3 p,vec3 w,out vec3 g){vec4 x=texture2D(rTex,p.zy),y=texture2D(rTex,p.xz),z=texture2D(rTex,p.xy);vec2 a=x.gb*2.-1.,b=y.gb*2.-1.,c=z.gb*2.-1.;
 g=vec3(0.,a.y,a.x)*w.x+vec3(b.x,0.,b.y)*w.y+vec3(c.x,c.y,0.)*w.z;return vec2(x.r,x.a)*w.x+vec2(y.r,y.a)*w.y+vec2(z.r,z.a)*w.z;}
`+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 {
  vec3 rn=normalize(vRN);if(!gl_FrontFacing)rn=-rn;
  vec3 w=pow(abs(rn),vec3(5.));w/=w.x+w.y+w.z;
  vec3 ga,gb;vec2 a=rTri(vRP*rEsc*vec3(1.,.82,1.),w,ga),g=rTri(vRP*rEsc*.23+.37,w,gb);
  // camadas da rocha, onduladas, com tom próprio
  float y=vRP.y*.21+(g.r-.5)*2.2+sin(vRP.x*.021+vRP.z*.017)*1.1,k=floor(y),f=y-k,h1=fract(sin(k*12.9898)*43758.5),h2=fract(sin((k+1.)*12.9898)*43758.5),h=mix(h1,h2,smoothstep(.86,1.,f));
  vec3 cr=vec3(.58,.525,.375),ci=vec3(.375,.375,.345),ta=vec3(.45,.39,.275);
  vec3 c=mix(ta,ci,smoothstep(.2,.45,h));c=mix(c,cr,smoothstep(.55,.85,h));
  c=mix(c,vec3(.33,.35,.40),rFun*smoothstep(-10.,-120.,vRP.y)*.75);
  c*=.62+.78*a.r;c*=.80+.40*g.r;
  c*=1.-.24*smoothstep(.80,.985,f)*(1.-w.y);                                     // sombra da junta entre camadas
  float r1=smoothstep(.35,.95,a.y),r2=smoothstep(.45,.95,g.y);
  c=mix(c,c*vec3(.40,.37,.42),r1*.62);c=mix(c,c*vec3(.52,.48,.52),r2*.5);
  c+=vec3(.09,.08,.055)*smoothstep(.12,.55,ga.y*-1.+a.r*.35-.1)*(1.-r1);                         // quina clara
  // musgo e capim no que olha para cima, com borda irregular; líquen solto
  float up=rn.y+(a.r-.5)*.5+(g.r-.5)*.55,mg=smoothstep(.56,.74,up-(1.-rMus)*.34);
  float lq=smoothstep(.60,.76,g.r+(a.r-.5)*.35)*smoothstep(-.15,.4,rn.y)*rMus*.38;
  vec3 vd=mix(vec3(.105,.20,.045),vec3(.235,.40,.075),clamp(a.r*1.2+.02,0.,1.));
  c=mix(c,vec3(.36,.37,.17)*(.7+.6*a.r),lq);c=mix(c,vd,mg);rGr=ga*(1.-mg*.5)+gb*.9;
  diffuseColor.rgb*=c;
 }`).replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
 {vec3 rn=normalize(vRN);if(!gl_FrontFacing)rn=-rn;normal=normalize(normal-mat3(viewMatrix)*(rGr-rn*dot(rGr,rn))*${(o.relevo||.8).toFixed(3)});}`);};
 m.customProgramCacheKey=()=>'rocha-ilha2'+(o.relevo||'');return m;}

// ---------- formas ----------
// laje: polígono irregular com quina chanfrada e tampo inclinado; tudo em triângulos soltos (faces planas)
function laje(S,R,cx,cz,r,y0,y1,pe,ao,pico){const n=5+Math.floor(R()*3),A=[],g0=R()*TAU,tx=(R()-.5)*.42,tz=(R()-.5)*.42,ch=Math.min(.16*r,(y1-y0)*.3);for(let i=0;i<n;i++){const a=g0+(i+(R()-.5)*.62)/n*TAU,q=r*(.80+R()*.38);A.push([Math.cos(a)*q,Math.sin(a)*q,(R()-.5)*(y1-y0)*.42,.80+R()*.18]);}
 const an=(k,y,inc)=>A.map(p=>{const f=inc?p[3]*k:k;return [cx+p[0]*f,y+(inc?(p[0]*tx+p[1]*tz)+p[2]:0),cz+p[1]*f];}),L=[an(1+pe,y0),an(1,y1-ch,1),an(1-ch/r*.9,y1,1)],tom=.90+R()*.16,so=[ao,Math.min(1,ao+.35),1].map(v=>v*tom);
 const T3=(a,b,c,sa,sb,sc)=>{S.p.push(...a,...b,...c);for(const s of [sa,sb,sc])S.c.push(s,s,s);};
 for(let k=0;k<2;k++)for(let i=0;i<n;i++){const j=(i+1)%n,a=L[k][i],b=L[k][j],c=L[k+1][j],d=L[k+1][i];T3(a,d,b,so[k],so[k+1],so[k]);T3(b,d,c,so[k],so[k+1],so[k+1]);}
 if(pico){const a=R()*TAU,P=[cx+Math.cos(a)*r*.25,y1+pico,cz+Math.sin(a)*r*.25];for(let i=0;i<n;i++)T3(P,L[2][(i+1)%n],L[2][i],so[2],so[2],so[2]);}
 else for(let i=1;i<n-1;i++)T3(L[2][0],L[2][i+1],L[2][i],so[2],so[2],so[2]);}
function pilha(S,R,cx,cz,r,H,n,lx,lz,fino){let y=-.35;const pes=[];for(let i=0;i<n;i++)pes.push(.75+R()*.6);const s=pes.reduce((a,b)=>a+b,0);for(let i=0;i<n;i++){const h=(H+.35)*pes[i]/s,t=i/n,q=r*(1-(1-fino)*Math.pow(t,1.15));laje(S,R,cx+lx*t+(R()-.5)*.24*r,cz+lz*t+(R()-.5)*.24*r,q,y-(i?.06:0),y+h,0.05+R()*.1,i?.62:.42,i===n-1?h*(.25+R()*.45):0);y+=h;}}
const fecha=S=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(S.p,3));g.setAttribute('color',new T.Float32BufferAttribute(S.c,3));g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(S.p.length/3*2),2));g.computeVertexNormals();return g;};
// raio ~1, altura 1 (o jogo dá a escala de cada uma)
function penedo(i){const R=rng(501+i*977),S={p:[],c:[]};pilha(S,R,0,0,.92,.92,4,(R()-.5)*.4,(R()-.5)*.4,.34);const a=R()*TAU;pilha(S,R,Math.cos(a)*.78,Math.sin(a)*.78,.55,.50+R()*.18,3,0,0,.55);const b=a+1.7+R()*1.6;pilha(S,R,Math.cos(b)*.86,Math.sin(b)*.86,.46,.26+R()*.12,2,0,0,.7);
 const c=b+1.2+R();laje(S,R,Math.cos(c)*1.12,Math.sin(c)*1.12,.27,-.2,.10,.1,.5);return fecha(S);}
function ilhota(){const R=rng(91),S={p:[],c:[]};[[1.0,-.25,.34],[1.02,-.75,-.02],[.86,-1.25,-.45],[.62,-1.8,-.9],[.36,-2.4,-1.4]].forEach((q,i)=>{laje(S,R,(R()-.5)*.08*i,(R()-.5)*.08*i,q[0],q[1],q[2],-.24,.75);});return fecha(S);}
window.arcanoPedrasIlha={material,textura,penedo,ilhota};
})();
