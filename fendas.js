/* Fendas (site v134) — a primeira: Mina do Leste, Galerias, parede norte da arena.
   Um rasgo torto na pedra: por dentro, um vazio com profundidade (o fundo anda diferente da borda quando a câmera se mexe);
   em volta, blocos lascados e empurrados para fora, rachaduras que atravessam a parede e rasgos menores, como arranhões.
   Abre sozinha, sem aviso, na primeira vez que o jogador chega perto; depois fica aberta.
   Nada de luz nova na cena (cada luz recompila todos os materiais): o clarão é pintado por cima da parede e do chão.
   window.arcanoFendas.lista[0].abre(v) força a abertura (0 fechada, 1 aberta). ?fendas=0 desliga. */
(function(){
'use strict';
const T=window.THREE;if(!T||/[?&]fendas=0/.test(location.search))return;
const LUGARES=[{id:'primeira',mina:0,andar:1,x:332,y:3.04,z:-133.99,ry:0,alt:4.5,larg:.74,seed:7}];
const rng=s=>()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;};
const RUIDO=`float h1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;a*=.5;}return v;}`;
const FIM='\n#include <tonemapping_fragment>\n#include <encodings_fragment>\n';
const geo=(o)=>{const g=new T.BufferGeometry();for(const k in o)if(k!=='i')g.setAttribute(k,new T.Float32BufferAttribute(o[k][0],o[k][1]));if(o.i)g.setIndex(o.i);return g;};

function cria(L){
 const R=rng(L.seed),U={uT:{value:0},uA:{value:0}},g=new T.Group();g.name='Fenda · '+L.id;g.position.set(L.x,L.y,L.z);g.rotation.y=L.ry;
 const H=L.alt,Y0=.74,N=30;
 // ---- contorno: linha do meio em zigue-zague; largura que afina nas pontas ----
 const meio=v=>.30*Math.sin(v*5.1+.6)+.17*Math.sin(v*13.7+1.9)+(v-.5)*.55,C=[];
 for(let i=0;i<=N;i++){const v=i/N,b=Math.pow(Math.sin(Math.PI*Math.min(1,Math.max(0,v))),.85),q=.72+.28*Math.sin(v*9+1);const j=()=>.62+R()*.62;
  C.push({v,y:Y0+(H-Y0)*v+(i&&i<N?(R()-.5)*.09:0),c:meio(v)+(i%2?.045:-.045),e:L.larg*b*q*j(),d:L.larg*b*q*j()});}
 const vazio=(P,ordem,fundo)=>{const p=[],m=[],e=[],a=[],ix=[];P.forEach((q,i)=>{for(const [x,k] of [[q.c-q.e,1],[q.c,0],[q.c+q.d,1]]){p.push(x,q.y,.02);m.push(q.c);e.push(k);a.push(q.v);}if(i){const b=(i-1)*3,c=i*3;ix.push(b,b+1,c,b+1,c+1,c,b+1,b+2,c+1,b+2,c+2,c+1);}});
  const G=geo({position:[p,3],aC:[m,1],aE:[e,1],aV:[a,1],i:ix});const M=new T.Mesh(G,vazioMat);M.renderOrder=ordem;M.name='Fenda · vazio';return M;};
 const vazioMat=new T.ShaderMaterial({name:'fenda vazio',uniforms:U,toneMapped:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,
  vertexShader:`attribute float aC,aE,aV;uniform float uA;varying float vE,vV;varying vec3 vP,vC;
   void main(){float k=smoothstep(abs(aV-.46)*1.15,abs(aV-.46)*1.15+.42,uA*1.12);vec3 p=position;p.x=aC+(p.x-aC)*k;vE=aE;vV=aV;vP=p;vC=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
  fragmentShader:`uniform float uT,uA;varying float vE,vV;varying vec3 vP,vC;${RUIDO}
   void main(){vec3 d=normalize(vP-vC);vec2 k=d.xy/max(.12,-d.z);vec3 c=vec3(.0025,.0012,.006);
    for(int i=0;i<6;i++){float z=.25+float(i)*float(i)*.16+float(i)*.22;vec2 p=vP.xy+k*z;float t=uT*(.10+.02*float(i));vec2 q=p*(1.25-.1*float(i))+vec2(float(i)*7.3,-t);q+=.55*vec2(fb(q*1.3+t),fb(q*1.3-t+4.));float f=fb(q*1.7);
     float fio=pow(max(0.,1.-abs(f-.5)*9.),3.);float at=exp(-z*.42);c+=mix(vec3(.10,.012,.30),vec3(.30,.10,.85),fio)*(fio*.50+.05*smoothstep(.45,.8,f))*at*.17;}
    float n=vn(vP.xy*9.+uT*.5),b=smoothstep(.55+.12*n,1.,vE);c=mix(c,vec3(.075,.012,.26),b*b*.8);c+=vec3(.50,.26,1.05)*smoothstep(.93+.04*n,1.,vE)*(.75+.25*sin(uT*3.+vP.y*4.));
    c*=1.-.45*smoothstep(.0,.45,1.-vE)*.6;gl_FragColor=vec4(c,1.);${FIM}}`});
 g.add(vazio(C,0));
 // ---- rasgos menores em volta, como arranhões na pedra ----
 for(const [x,y,l,a,w] of [[-1.28,2.75,1.7,-.30,.075],[-1.62,2.2,1.15,-.24,.05],[-.98,1.35,.95,-.42,.055],[1.32,3.25,1.55,-.36,.07],[1.63,2.45,1.05,-.28,.05],[1.18,1.35,.8,-.5,.045],[.62,5.05,1.0,-.2,.05]]){
  const n=12,P=[];for(let i=0;i<=n;i++){const v=i/n,b=Math.pow(Math.sin(Math.PI*v),.8)*(.65+R()*.7);P.push({v,y:(v-.5)*l,c:.05*Math.sin(v*9+x*5)+(R()-.5)*.03,e:w*b,d:w*b});}
  const M=vazio(P,0);M.position.set(x,y,0);M.rotation.z=a;g.add(M);}
 // ---- pedra: borda lascada, blocos empurrados e lascas no chão (cor pintada, luz violeta vinda de dentro) ----
 // aM: de quem é a peça (0 borda, 1 bloco da parede, 2 pedra que cai) e o ponto de onde ela parte
 const p=[],co=[],gl=[],br=[],mo=[];let peca=[0,0,0];const tri=(a,b,c,cor,ga,gb,gc,s)=>{p.push(...a,...b,...c);for(let i=0;i<3;i++){co.push(...cor);br.push(s);mo.push(...(peca[i]&&peca[i].length?peca[i]:peca));}gl.push(ga,gb,gc);};
 const pedra=()=>{const l=.75+R()*.5;return [.150*l,.118*l,.098*l];};
 for(const lado of [-1,1]){let ant=null;C.forEach((q,i)=>{const x=q.c+(lado<0?-q.e:q.d),f=Math.sin(Math.PI*q.v),o={a:[x,q.y,.03],r:[x+lado*(.035+R()*.07),q.y+(R()-.5)*.05,(.09+R()*.17)*(.35+.65*f)],o:[x+lado*(.17+R()*.30)*(.4+.6*f),q.y+(R()-.5)*.12,.006],c:q.c,b:x-q.c};
   if(ant){const c1=pedra(),c2=pedra(),s=q.v,A=[0,ant.c,ant.b],B=[0,q.c,x-q.c];peca=[A,B,A];tri(ant.a,o.a,ant.r,c1,1,1,.62,s);peca=[B,B,A];tri(o.a,o.r,ant.r,c1,1,.62,.62,s);peca=[A,B,A];tri(ant.r,o.r,ant.o,c2,.35,.35,.03,s);peca=[B,B,A];tri(o.r,o.o,ant.o,c2.map(v=>v*.9),.35,.03,.03,s);}ant=o;});}
 const lasca=(x,y,z,t,s)=>{const k=[];for(const [a,b,c] of [[-1,-.6,-.8],[1,-.7,-.7],[.8,-.6,.9],[-.9,-.7,.8],[-.6,.6,-.5],[.7,.7,-.6],[.5,.5,.6],[-.7,.75,.5]])k.push([x+t*(a+(R()-.5)*.7),y+t*(b+(R()-.5)*.5)*.8,z+t*(c+(R()-.5)*.6)*.8]);
  const cor=pedra();for(const f of [[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7],[4,5,6,7]]){const c=cor.map(v=>v*(f[0]===4?1.25:.85+R()*.25)),h=k[f[0]];const gg=Math.max(0,.55-Math.hypot(x,z)*.2);tri(k[f[0]],k[f[1]],k[f[2]],c,gg,gg,gg,s);tri(k[f[0]],k[f[2]],k[f[3]],c,gg,gg,gg,s);}};
 for(let i=0;i<22;i++){const a=R()*Math.PI,r=.25+R()*1.7,t=.05+R()*R()*.2;peca=[2,Math.cos(a)*r*1.1,.18+Math.sin(a)*r];lasca(peca[1],t*.45,peca[2],t,.05);}
 // blocos meio arrancados da parede, em volta do rasgo
 for(let i=0;i<13;i++){const q=C[3+Math.floor(R()*(N-6))],l=R()<.5?-1:1,x=q.c+l*((l<0?q.e:q.d)+.25+R()*.55),t=.10+R()*.13;peca=[1,x,q.y];lasca(x,q.y,.03+R()*.05,t,q.v);}
 const PG=geo({position:[p,3],aCor:[co,3],aG:[gl,1],aV:[br,1],aM:[mo,3]});PG.computeVertexNormals();
 const pm=new T.Mesh(PG,new T.ShaderMaterial({name:'fenda pedra',uniforms:U,toneMapped:false,side:T.DoubleSide,
  // a borda abre junto com o rasgo, os blocos saem da parede quando ela cede e as pedras caem de verdade
  vertexShader:`attribute vec3 aCor,aM;attribute float aG,aV;uniform float uA;varying vec3 vC,vN,vP;varying float vG;
   void main(){vec3 p=position;float k,d=abs(aV-.46)*1.15;
    if(aM.x<.5){k=smoothstep(d,d+.42,uA*1.12);p.x=aM.y+aM.z*k+(p.x-aM.y-aM.z)*mix(.2,1.,k);p.z*=k;}
    else if(aM.x<1.5){k=smoothstep(d*.5+.42,d*.5+.60,uA*1.12);p.z=p.z*k-(1.-k)*.30;}
    else{float a=.50+.07*fract(aM.y*7.3),t=clamp((uA-a)/.19,0.,1.);k=step(.001,t);p.x-=aM.y*(1.-t)*.75;p.z-=(aM.z-.15)*(1.-t);p.y+=(1.-t*t)*(1.5+1.5*fract(aM.z*9.1));}
    vC=aCor;vG=aG*k;vN=normal;vP=p;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);if(k<.004)gl_Position=vec4(2.,2.,2.,1.);}`,
  fragmentShader:`uniform float uT,uA;varying vec3 vC,vN,vP;varying float vG;${RUIDO}
   void main(){vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n;float l=.42+.40*max(0.,dot(n,normalize(vec3(.35,.75,.6))))+.12*n.y;vec3 c=vC*l*(.82+.36*fb(vP.xy*7.+vP.z*5.));
    float dx=length(vP.xy-vec2(0.,2.2));c+=vec3(.20,.065,.62)*(vG*vG*.42+.018*exp(-dx*.6))*uA*(.88+.12*sin(uT*2.3+vP.y*3.));gl_FragColor=vec4(c,1.);${FIM}}`}));pm.name='Fenda · pedra';g.add(pm);
 {const E=new T.LineSegments(new T.EdgesGeometry(PG,24),new T.LineBasicMaterial({color:'#0d0a12',transparent:true,opacity:0}));E.name='Fenda · traço';g.add(E);g.userData.traco=E;}
 // ---- rachaduras: galhos que saem da borda e atravessam os blocos ----
 {const P=[],X=[],S=[],W=[],I=[];let nv=0;
  const ramo=(x,y,a,len,w,s0,prof)=>{const seg=[];let s=s0,ax=a;const n=Math.max(3,Math.round(len/.15));for(let i=0;i<=n;i++){const t=i/n;seg.push([x,y,w*Math.pow(1-t,.75)+.0035,s]);if(prof<3&&i>1&&i<n-1&&R()<(prof?.17:.27))ramo(x,y,ax+(R()<.5?-1:1)*(.45+R()*.7),len*(1-t)*(.35+R()*.4),w*(1-t)*.62,s,prof+1);
    const d=len/n*(.7+R()*.6);ax+=(R()-.5)*.95;ax+=(a-ax)*.28;x+=Math.cos(ax)*d;y+=Math.sin(ax)*d;s+=d;if(y<.66||y>6.35||Math.abs(x)>5.4)break;}
   for(let i=0;i<seg.length;i++){const A=seg[Math.max(0,i-1)],B=seg[Math.min(seg.length-1,i+1)],dx=B[0]-A[0],dy=B[1]-A[1],l=Math.hypot(dx,dy)||1,w2=seg[i][2]*2.1+.008;for(const k of [-1,1]){P.push(seg[i][0]-dy/l*w2*k,seg[i][1]+dx/l*w2*k,.012);X.push(k);S.push(seg[i][3]);W.push(seg[i][2]/w2);nv++;}if(i)I.push(nv-4,nv-3,nv-2,nv-3,nv-1,nv-2);}};
  for(let i=1;i<N;i++){if(R()<.18)continue;const q=C[i],l=i%2?1:-1,x=q.c+(l<0?-q.e:q.d),v=q.v;ramo(x,q.y,(l<0?Math.PI:0)+l*(v-.5)*1.7+(R()-.5)*.7,1.0+R()*2.3,.014+R()*.020,0,0);}
  // a primeira linha: um risco fino pelo meio, que cresce para cima e para baixo antes de a pedra ceder
  C.forEach((q,i)=>{const w=.012+.03*Math.sin(Math.PI*q.v),w2=w*2.1+.008;for(const k of [-1,1]){P.push(q.c+w2*k,q.y,.013);X.push(k);S.push(Math.abs(q.v-.46)*2.2-2.6);W.push(w/w2);nv++;}if(i)I.push(nv-4,nv-3,nv-2,nv-3,nv-1,nv-2);});
  ramo(C[N].c,C[N].y,Math.PI/2+.15,1.9,.034,0,0);ramo(C[N].c,C[N].y,Math.PI/2-.55,1.6,.026,0,0);ramo(C[0].c,C[0].y,-Math.PI/2-.2,.4,.05,0,1);
  const m=new T.Mesh(geo({position:[P,3],aX:[X,1],aS:[S,1],aW:[W,1],i:I}),new T.ShaderMaterial({name:'fenda rachaduras',uniforms:U,transparent:true,depthWrite:false,toneMapped:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,
   vertexShader:`attribute float aX,aS,aW;varying float vX,vS,vW;varying vec2 vP;void main(){vX=aX;vS=aS;vW=aW;vP=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`uniform float uT,uA;varying float vX,vS,vW;varying vec2 vP;${RUIDO}
    void main(){float r=uA*6.6-2.7;if(vS>=0.)r=min(r,(uA-.55)*8.67);if(vS>r)discard;float n=vn(vP*26.)*.35,x=abs(vX)+n*.35-.05,k=1.-smoothstep(vW*.8,vW*1.1,x),b=1.-smoothstep(vW*1.1,1.,x);
     float calor=exp(-max(vS,0.)*2.7)*(.42+.2*sin(uT*2.1+vS*5.))+smoothstep(r-.5,r,vS)*1.2*step(uA,.999);
     vec3 c=mix(mix(vec3(.17,.135,.115),vec3(.10,.065,.20),exp(-vS*.9))*(vX>0.?1.25:.2),mix(vec3(.004,.003,.007),vec3(.30,.11,.95),clamp(calor*(1.-x/max(vW,.02)*.7),0.,1.)),k);gl_FragColor=vec4(c,max(k*.96,b*.6));${FIM}}`}));m.name='Fenda · rachaduras';m.renderOrder=-1;g.add(m);}
 // ---- sombra que ela joga na sala e clarão violeta na parede e no chão ----
 const mancha=(w,h,nome,frag,bl)=>{const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.ShaderMaterial({name:nome,uniforms:U,transparent:true,depthWrite:false,toneMapped:false,blending:bl||T.CustomBlending,blendSrc:T.DstColorFactor,blendDst:T.OneFactor,blendEquation:T.AddEquation,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,vertexShader:'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`uniform float uT,uA;varying vec2 u;${RUIDO}void main(){${frag}}`}));m.name='Fenda · '+nome;m.renderOrder=bl?-3:-2;return m;};
 const esc='float d=length(u*vec2(1.,1.));float a=(1.-smoothstep(.25,1.,d))*.74*uA;gl_FragColor=vec4(.004,.002,.010,a);'+FIM,
  luz='float d=length(u*vec2(1.9,1.05)),f=exp(-d*d*2.6)*(1.-smoothstep(.7,1.,length(u)));f*=.8+.2*sin(uT*2.3)+.15*(vn(u*5.+uT*.4)-.5);gl_FragColor=vec4(vec3(1.9,.62,4.6)*f*uA,1.);';
 {const a=mancha(13,8.6,'sombra na parede',esc,T.NormalBlending);a.position.set(0,2.6,.006);g.add(a);const b=mancha(13,11,'sombra no chão',esc,T.NormalBlending);b.rotation.x=-Math.PI/2;b.position.set(0,.012,3.2);g.add(b);
  const c=mancha(6.4,7.4,'clarão na parede',luz);c.position.set(0,2.5,.01);g.add(c);const e=mancha(5.6,6.4,'clarão no chão',luz.replace('vec2(1.9,1.05)','vec2(1.5,1.2)'));e.rotation.x=-Math.PI/2;e.position.set(0,.02,1.0);g.add(e);}
 // ---- cinza e fagulhas que saem do rasgo ----
 {const n=46,a=[],b=[];for(let i=0;i<n;i++){const q=C[2+Math.floor(R()*(N-4))];a.push(q.c+(R()-.5)*q.e,q.y,.05);b.push(R(),R(),R());}
  const pt=new T.Points(geo({position:[a,3],aR:[b,3]}),new T.ShaderMaterial({name:'fenda fagulhas',uniforms:U,transparent:true,depthWrite:false,toneMapped:false,blending:T.AdditiveBlending,
   vertexShader:`attribute vec3 aR;uniform float uT,uA;varying float vA;void main(){float t=fract(uT*(.05+.07*aR.x)+aR.y);vec3 p=position+vec3((aR.x-.5)*3.2*t+.18*sin(t*9.+aR.z*20.),(aR.z-.25)*1.7*t,(.5+2.2*aR.y)*t);vA=sin(3.1416*t)*step(.6,uA)*(.4+.6*aR.z);vec4 m=modelViewMatrix*vec4(p,1.);gl_PointSize=min(14.,(2.2+4.5*aR.z)*3./-m.z)*(projectionMatrix[1][1]);gl_Position=projectionMatrix*m;}`,
   fragmentShader:`varying float vA;void main(){float d=length(gl_PointCoord*2.-1.);float f=pow(max(0.,1.-d),2.2);gl_FragColor=vec4(vec3(.34,.17,.85)*f*vA,1.);${FIM}}`}));pt.frustumCulled=false;pt.name='Fenda · fagulhas';g.add(pt);}
 g.traverse(o=>{o.userData.semCongelar=o.userData.semLonge=o.userData.semContorno=o.userData.semCompactar=true;o.castShadow=o.receiveShadow=false;});
 const F={L,g,U,contorno:C,alvo:0,aberta:false,preso:null,abre(v){F.preso=v;if(v!=null){F.U.uA.value=v;}},reinicia(){F.preso=null;F.aberta=false;U.uA.value=0;}};return F;
}
const lista=[];
function instala(){const A=window.arcanoWaterV1226,M=window.arcanoMinasObj;if(!A||!A.scene||!M){setTimeout(instala,900);return;}
 for(const L of LUGARES){const o=M.objs[L.mina];if(!o||!o.ready){setTimeout(instala,1500);return;}
  const F=cria(L),pai=(o.levels&&o.levels[L.andar]&&(o.levels[L.andar].isObject3D?o.levels[L.andar]:o.levels[L.andar].g))||o.root;F.pai=pai;A.scene.add(F.g);F.g.updateMatrixWorld(true);pai.updateWorldMatrix(true,false);pai.attach(F.g);lista.push(F);}
 let ant=performance.now();(function laco(){requestAnimationFrame(laco);const a=performance.now(),dt=Math.min(.1,(a-ant)/1000);ant=a;const p=A.getGrassPlayer&&A.getGrassPlayer();
  for(const F of lista){const L=F.L,d=p?Math.hypot(p.position.x-L.x,p.position.z-L.z,(p.position.y-L.y)*2):1e9;F.perto=d<34;if(!F.perto&&F.preso==null)continue;F.U.uT.value=(F.U.uT.value+dt)%3000;
   if(F.preso==null){if(!F.aberta&&d<8.5)F.aberta=true;const v=F.U.uA;if(F.aberta&&v.value<1)v.value=Math.min(1,v.value+dt/2.1);}
   F.g.userData.traco.material.opacity=.75*Math.max(0,F.U.uA.value*6-5);}})();}
window.arcanoFendas={lista,cria};
if(T)instala();
})();
