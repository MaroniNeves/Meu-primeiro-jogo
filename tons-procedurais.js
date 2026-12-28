/* Tons procedurais (site v119): nada se repete igual. Três ruídos calculados na placa de vídeo, por cima das texturas:
   1. Peça: cada telha, pedra, tijolo, tábua e ladrilho sorteia o seu tom. O jogo acha as peças sozinho, pelas juntas do mapa de
      relevo, e o sorteio leva em conta em qual repetição da textura a peça está — a mesma telha desenhada sai diferente em cada lugar.
   2. Objeto: cada árvore, arbusto e pedra solta tem um verde (ou cinza) levemente seu.
   3. Região: manchas largas e suaves na grama, na terra e no reboco, do claro ao fundo.
   Desligar: ?tons=0 */
(function(){
'use strict';
const T=window.THREE;if(!T||/[?&]tons=0/.test(location.search))return;
function acha(img,usaCor){
 const N=Math.min(192,img.width),NN=N*N,cv=document.createElement('canvas');cv.width=cv.height=N;const g=cv.getContext('2d',{willReadFrequently:true});g.drawImage(img,0,0,N,N);const D=g.getImageData(0,0,N,N).data,L=new Float32Array(NN);
 for(let i=0;i<NN;i++)L[i]=(D[i*4]*.3+D[i*4+1]*.59+D[i*4+2]*.11);
 // média local (caixa com volta), para achar a junta mesmo com a peça clara ou escura
 const R=Math.max(3,N>>4),B=new Float32Array(NN),H=new Float32Array(NN),w=2*R+1;
 for(let y=0;y<N;y++){let s=0;for(let k=-R;k<=R;k++)s+=L[y*N+((k+N)%N)];for(let x=0;x<N;x++){H[y*N+x]=s/w;s+=L[y*N+(x+R+1)%N]-L[y*N+(x-R+N)%N];}}
 for(let x=0;x<N;x++){let s=0;for(let k=-R;k<=R;k++)s+=H[((k+N)%N)*N+x];for(let y=0;y<N;y++){B[y*N+x]=s/w;s+=H[((y+R+1)%N)*N+x]-H[((y-R+N)%N)*N+x];}}
 let va=0;for(let i=0;i<NN;i++)va+=Math.abs(L[i]-B[i]);va/=NN;if(va<1.2)return null;
 const lab=new Int32Array(NN),fila=new Int32Array(NN);let melhor=null;
 const rotula=t=>{lab.fill(0);let n=0,ok=0,cob=0,mai=0;const as=[];for(let i=0;i<NN;i++){if(lab[i]||L[i]<B[i]-t)continue;n++;let a=0,b=1,ar=0;fila[0]=i;lab[i]=n;while(a<b){const p=fila[a++],x=p%N,y=p/N|0;ar++;const v=[y*N+(x+1)%N,y*N+(x+N-1)%N,((y+1)%N)*N+x,((y+N-1)%N)*N+x];for(const q of v)if(!lab[q]&&L[q]>=B[q]-t){lab[q]=n;fila[b++]=q;}}as.push(ar);mai=Math.max(mai,ar);if(ar>NN*.0009&&ar<NN*.34){ok++;cob+=ar;}}return {t,n,ok,cob:cob/NN,mai:mai/NN,as};};
 for(const t of [va*2.4,va*1.7,va*1.2,va*.85,va*.5,va*.2]){const r=rotula(t);r.nota=r.ok>=3?r.cob*Math.min(1,r.ok/6)-Math.max(0,r.ok-420)/420:0;if(!melhor||r.nota>melhor.nota+.02)melhor=r;}
 if(!melhor||melhor.nota<.42)return {falha:melhor&&[melhor.ok,+melhor.cob.toFixed(2),+melhor.mai.toFixed(2)]};
 rotula(melhor.t);const min=NN*.0009,vale=melhor.as.map(a=>a>min);
 // cresce as peças até cobrir as juntas, guardando a volta (peça que atravessa a borda continua a mesma do outro lado)
 const ID=new Int32Array(NN).fill(-1),CX=new Int8Array(NN),CY=new Int8Array(NN),lx=[],ly=[];let k=0;const novo=new Int32Array(melhor.n+1).fill(-1);
 const vis=(p,x,y,f)=>{f(y*N+(x+1)%N,x+1>=N?1:0,0);f(y*N+(x+N-1)%N,x?0:-1,0);f(((y+1)%N)*N+x,0,y+1>=N?1:0);f(((y+N-1)%N)*N+x,0,y?0:-1);};
 for(let i=0;i<NN;i++){const l=lab[i];if(!l||!vale[l-1]||novo[l]>=0)continue;novo[l]=k;lx[k]=ly[k]=0;let a=0,b=1;fila[0]=i;ID[i]=k;while(a<b){const p=fila[a++];vis(p,p%N,p/N|0,(q,dx,dy)=>{if(lab[q]!==l)return;const cx=CX[p]+dx,cy=CY[p]+dy;if(ID[q]<0){ID[q]=k;CX[q]=cx;CY[q]=cy;fila[b++]=q;}else{if(CX[q]!==cx)lx[k]=1;if(CY[q]!==cy)ly[k]=1;}});}k++;}
 let a=0,b=0;for(let i=0;i<NN;i++)if(ID[i]>=0)fila[b++]=i;while(a<b){const p=fila[a++];vis(p,p%N,p/N|0,(q,dx,dy)=>{if(ID[q]<0){ID[q]=ID[p];CX[q]=CX[p]+dx;CY[q]=CY[p]+dy;fila[b++]=q;}});}
 const o=new Uint8Array(NN*4);for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=y*N+x,j=((N-1-y)*N+x)*4,d=ID[i],ox=Math.max(-1,Math.min(1,CX[i]))+1,oy=Math.max(-1,Math.min(1,-CY[i]))+1;o[j]=d%251;o[j+1]=(lx[d]?3:ox)+(ly[d]?3:oy)*4;o[j+2]=(d/251|0);o[j+3]=255;}
 return {N,dados:o,n:k,ID,nota:melhor.nota,cob:melhor.cob};
}

// ruído suave que se repete sem emenda: R e G são dois desenhos diferentes
const RUIDO=(()=>{const S=128,d=new Uint8Array(S*S*4);let s=9137;const R=()=>(s=(s*1664525+1013904223)>>>0)/4294967296,cam=[4,8,16,32].map(P=>[P,Float32Array.from({length:P*P*2},R)]);
 for(let y=0;y<S;y++)for(let x=0;x<S;x++)for(let c=0;c<2;c++){let v=0,a=.5;for(const [P,g] of cam){const u=x/S*P,w=y/S*P,i=u|0,j=w|0,f=u-i,h=w-j,q=f*f*(3-2*f),r=h*h*(3-2*h),k=(a,b)=>g[((b%P)*P+a%P)*2+c];v+=a*((k(i,j)*(1-q)+k(i+1,j)*q)*(1-r)+(k(i,j+1)*(1-q)+k(i+1,j+1)*q)*r);a*=.5;}
  d[(y*S+x)*4+c]=Math.max(0,Math.min(255,((v/.9375-.5)*1.9+.5)*255));d[(y*S+x)*4+3]=255;}
 const t=new T.DataTexture(d,S,S,T.RGBAFormat);t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t;})();
const VAZIO=new T.DataTexture(new Uint8Array([0,0,0,0]),1,1,T.RGBAFormat);VAZIO.needsUpdate=true;
const uGeral={value:1};
const VERT=`#include <project_vertex>
 {vec4 aw=vec4(transformed,1.),ao=vec4(0.,0.,0.,1.);
 #ifdef USE_INSTANCING
  aw=instanceMatrix*aw;ao=instanceMatrix[3];
 #endif
  vArcW=(modelMatrix*aw).xyz;vec2 oo=floor((modelMatrix*ao).xz*3.);vArcO=vec2(fract(sin(dot(oo,vec2(12.9898,78.233)))*43758.5453),fract(sin(dot(oo,vec2(39.346,11.135)))*24634.6345));}`;
const FRAG=`#include <map_fragment>
 {float arcG=uArcGeral;
  #ifdef USE_MAP
  if(uArcT.x>0.){
   vec2 pu=vMapUv,dw=fwidth(pu)*uArcN;float perto=1.-smoothstep(7.,20.,max(dw.x,dw.y));
   if(perto>0.){vec4 e=texture2D(uArcPeca,fract(pu));float cod=floor(e.g*255.+.5),cy=floor(cod/4.),cx=cod-cy*4.;
    vec2 cel=floor(pu);cel.x=cx>2.5?0.:cel.x-(cx-1.);cel.y=cy>2.5?0.:cel.y-(cy-1.);
    vec3 k=vec3(floor(e.r*255.+.5)+floor(e.b*255.+.5)*251.,mod(cel,vec2(289.)));
    vec3 h=fract(sin(vec3(dot(k,vec3(12.9898,78.233,37.719)),dot(k,vec3(39.346,11.135,83.155)),dot(k,vec3(73.156,52.235,9.151))))*vec3(43758.5453,24634.6345,31415.927));
    float l=(h.x-.5)*2.;l=l*(.55+.45*abs(l));                    // a maioria perto do meio, algumas bem claras ou escuras
    float raro=step(.91,h.z);l-=raro*.55;                        // uma em cada onze é velha, mais escura
    float q=(h.y-.5)*2.;vec3 tom=vec3(1.+l*uArcT.x)*vec3(1.+q*uArcT.y,1.,1.-q*uArcT.y*1.1);
    diffuseColor.rgb*=mix(vec3(1.),max(tom,vec3(.35)),perto*arcG);}
  }
  #endif
  vec2 pp=vec2(dot(vArcW,vec3(.80,.31,.60)),dot(vArcW,vec3(-.45,.85,.62)));
  if(uArcT.z>0.){vec2 r1=texture2D(uArcRuido,pp*uArcE).rg-.5,r2=texture2D(uArcRuido,pp*uArcE*4.7+.37).rg-.5;float n=r1.x*1.35+r2.y*.65,m=r1.y*1.3+r2.x*.5;
   diffuseColor.rgb*=mix(vec3(1.),max(vec3(1.+n*uArcT.z*2.)*(uArcVerde>.5?vec3(1.+m*uArcT.z*.9,1.+m*uArcT.z*.25,1.-m*uArcT.z*1.3):vec3(1.+m*uArcT.z*.5,1.,1.-m*uArcT.z*.6)),vec3(.3)),arcG);}
  if(uArcT.w>0.){float a=(vArcO.x-.5)*2.,b=(vArcO.y-.5)*2.;diffuseColor.rgb*=mix(vec3(1.),vec3(1.+a*uArcT.w)*(uArcVerde>.5?vec3(1.+b*uArcT.w*1.1,1.,1.-b*uArcT.w*.9):vec3(1.+b*uArcT.w*.45,1.,1.-b*uArcT.w*.45)),arcG);}
 }`;
const NAO=/magia|orbe|esfera|água|agua|vidro|vidra|lanterna|céu|nuvem|fogo|chama|part[ií]cula|personagem|cristal|gema|espelho|quadro|livro|retrato/i;
const GRAMA=/Tapete de grama|Grama da Ilha|Tufos reais|terreno|Terra absorvente|Costura|Gramado|Barranco/i,FOLHA=/leaf|leaves|folha|foliage|bush|arbusto|copa/i,MATA=/Floresta Quaternius|Árvores orgânicas|Folhas de outono|Arbusto|Bambu/i;
// força por tipo: [peça claro/escuro, peça quente/frio, região, objeto], tamanho da mancha, verde
const FORCA=(o,m,raiz)=>{const n=(m.name||'')+'|'+(o.name||'')+'|'+raiz;
 if(GRAMA.test(n))return [[0,0,.27,0],1/62,1];
 if(FOLHA.test(m.name||'')||FOLHA.test(o.name||''))return [[0,0,.05,.13],1/24,1];
 if(MATA.test(raiz))return [[0,0,.05,.12],1/20,0];
 if(/roof|telha|ard[oó]sia/i.test(m.name+o.name))return [[.62,.20,.08,0],1/20,0];
 if(/m[óo]vel (piso|azulejo|pastilha)/.test(m.name||''))return [[.16,.05,.03,0],1/14,0];
 if(/m[óo]vel/.test(m.name||''))return [[.17,.06,0,.05],1/14,0];
 if(/rock|pedra|seixo|stone/i.test(n))return [[.44,.14,.07,.12],1/18,0];
 return [[.44,.15,.065,0],1/18,0];};
const SEMPECA=/casca|bark|leaf|folha|móvel (dam|azul|verde|vinho|ocre|creme|musgo|botan|marmore|linho|la$|cobre|latao|laca|listrado|aco|resina|terracota|cogumelo|bambu|palhinha)|estátua|Mármore/i;
const feitos=new WeakSet(),IDS=new Map(),fila=[];let rodando=false;
function trabalha(){if(!fila.length){rodando=false;return;}rodando=true;const t0=performance.now();do{const [img,us]=fila.shift();let r=null;try{r=acha(img);}catch(e){}
  if(r&&r.dados&&r.nota>=.68){const t=new T.DataTexture(r.dados,r.N,r.N,T.RGBAFormat);t.magFilter=t.minFilter=T.NearestFilter;t.wrapS=t.wrapT=T.RepeatWrapping;t.needsUpdate=true;r={t,N:r.N,n:r.n};}else r=null;
  IDS.set(img,r);for(const u of us)poe(u,r);}while(fila.length&&performance.now()-t0<(document.body.classList.contains('play-active')?9:90));setTimeout(trabalha,document.body.classList.contains('play-active')?30:4);}
function poe(u,r){if(!r)return;u.uArcPeca.value=r.t;u.uArcN.value=r.N;u.uArcT.value.x=u.f[0];u.uArcT.value.y=u.f[1];api.pecas++;}
function pede(img,u){if(IDS.has(img)){const r=IDS.get(img);if(r&&r.espera)r.espera.push(u);else poe(u,r);return;}const us=[u];IDS.set(img,{espera:us});fila.push([img,us]);if(!rodando){rodando=true;setTimeout(trabalha,60);}}
function trata(o,raiz){for(const m of Array.isArray(o.material)?o.material:[o.material]){
 if(!m||feitos.has(m)||!(m.isMeshStandardMaterial||m.isMeshToonMaterial))continue;feitos.add(m);
 if(o.isSkinnedMesh||m.skinning||NAO.test((m.name||'')+'|'+(o.name||''))||(m.transparent&&!m.alphaTest)||(m.emissive&&!m.emissiveMap&&m.emissiveIntensity*Math.max(m.emissive.r,m.emissive.g,m.emissive.b)>.5))continue;
 const [f,esc,verde]=FORCA(o,m,raiz),u={uArcPeca:{value:VAZIO},uArcRuido:{value:RUIDO},uArcN:{value:1},uArcT:{value:new T.Vector4(0,0,f[2],f[3])},uArcE:{value:esc},uArcVerde:{value:verde},uArcGeral:uGeral,f};
 const casa=/^casa (roof|stone|plank|ceil|door)/.test(o.name||''),im=m.bumpMap&&m.bumpMap.image||(casa&&m.map&&m.map.image);
 if(f[0]>0&&m.map&&im&&im.width&&m.map.wrapS===T.RepeatWrapping&&!SEMPECA.test(m.name||''))pede(im,u);
 const ant=m.onBeforeCompile,chave=m.customProgramCacheKey;
 m.onBeforeCompile=function(sh,r){if(ant)ant.call(this,sh,r);if(!sh.vertexShader.includes('#include <project_vertex>')||!sh.fragmentShader.includes('#include <map_fragment>'))return;
  for(const k in u)if(k!=='f')sh.uniforms[k]=u[k];
  sh.vertexShader='varying vec3 vArcW;varying vec2 vArcO;\n'+sh.vertexShader.replace('#include <project_vertex>',VERT);
  sh.fragmentShader='varying vec3 vArcW;varying vec2 vArcO;uniform sampler2D uArcPeca,uArcRuido;uniform float uArcN,uArcE,uArcVerde,uArcGeral;uniform vec4 uArcT;\n'+sh.fragmentShader.replace('#include <map_fragment>',FRAG);};
 m.customProgramCacheKey=function(){return (chave?chave.call(this):'')+'|'+(ant?String(ant).length:0)+'tons1';};
 m.needsUpdate=true;api.materiais++;}}
const raizDe=(o,S)=>{let r=o;while(r.parent&&r.parent!==S)r=r.parent;return r.name||'';};
const api=window.arcanoTons={geral:uGeral,materiais:0,pecas:0,get fila(){return fila.length;}};
(function espera(){const a=window.arcanoWaterV1226;if(!a||!a.scene){setTimeout(espera,200);return;}const S=a.scene;
 const passa=o=>{if(o&&o.traverse)o.traverse(q=>{if(q.isMesh&&!q.userData.animeOutline)trata(q,raizDe(q,S));});};
 passa(S);(window.__animeAddHooks=window.__animeAddHooks||[]).push(passa);setInterval(()=>{if(!document.hidden)passa(S);},6000);})();
})();
