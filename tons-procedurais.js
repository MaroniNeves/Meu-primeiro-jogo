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
const uGeral={value:1};let gl2=false;
const VERT=`#include <project_vertex>
 {vec4 aw=vec4(transformed,1.),ao=vec4(0.,0.,0.,1.);
 #ifdef USE_INSTANCING
  aw=instanceMatrix*aw;ao=instanceMatrix[3];
 #endif
  vArcW=(modelMatrix*aw).xyz;vec2 oo=floor((modelMatrix*ao).xz*3.);vArcO=vec2(fract(sin(dot(oo,vec2(12.9898,78.233)))*43758.5453),fract(sin(dot(oo,vec2(39.346,11.135)))*24634.6345));}`;
const FRAG=`//RELEVO
#include <map_fragment>
 vec2 pp0=vec2(dot(vArcW,vec3(.80,.31,.60)),dot(vArcW,vec3(-.45,.85,.62)));float arcPc=.5,arcChuva=0.;
 {float arcG=uArcGeral;
  #ifdef USE_MAP
  if(uArcT.x>0.){
   vec2 pu=ARCPU,dw=fwidth(vMapUv)*uArcN;float perto=1.-smoothstep(3.5,11.,max(dw.x,dw.y));
   if(perto>0.){vec4 e=texture2D(uArcPeca,fract(pu));float cod=floor(e.g*255.+.5),cy=floor(cod/4.),cx=cod-cy*4.;
    vec2 cel=floor(pu);cel.x=cx>2.5?0.:cel.x-(cx-1.);cel.y=cy>2.5?0.:cel.y-(cy-1.);
    vec3 k=vec3(floor(e.r*255.+.5)+floor(e.b*255.+.5)*251.,mod(cel,vec2(289.)));
    vec3 h=fract(sin(vec3(dot(k,vec3(12.9898,78.233,37.719)),dot(k,vec3(39.346,11.135,83.155)),dot(k,vec3(73.156,52.235,9.151))))*vec3(43758.5453,24634.6345,31415.927));
    arcPc=mix(.5,h.y*.6+h.x*.4,perto);
    float l=(h.x-.5)*2.;l=l*(.55+.45*abs(l));                    // a maioria perto do meio, algumas bem claras ou escuras
    float raro=step(.91,h.z);l-=raro*.55;                        // uma em cada onze é velha, mais escura
    float q=(h.y-.5)*2.;vec3 tom=vec3(1.+l*uArcT.x)*vec3(1.+q*uArcT.y,1.,1.-q*uArcT.y*1.1);
    diffuseColor.rgb*=mix(vec3(1.),max(tom,vec3(.35)),perto*arcG);}
  }
  #endif
  vec2 pp=pp0;
  if(uArcT.z>0.){vec2 r1=texture2D(uArcRuido,pp*uArcE).rg-.5,r2=texture2D(uArcRuido,pp*uArcE*4.7+.37).rg-.5;float n=r1.x*1.35+r2.y*.65,m=r1.y*1.3+r2.x*.5;
   diffuseColor.rgb*=mix(vec3(1.),max(vec3(1.+n*uArcT.z*2.)*(uArcVerde>.5?vec3(1.+m*uArcT.z*.9,1.+m*uArcT.z*.25,1.-m*uArcT.z*1.3):vec3(1.+m*uArcT.z*.5,1.,1.-m*uArcT.z*.6)),vec3(.3)),arcG);}
  if(uArcT.w>0.){float a=(vArcO.x-.5)*2.,b=(vArcO.y-.5)*2.;diffuseColor.rgb*=mix(vec3(1.),vec3(1.+a*uArcT.w)*(uArcVerde>.5?vec3(1.+b*uArcT.w*1.1,1.,1.-b*uArcT.w*.9):vec3(1.+b*uArcT.w*.45,1.,1.-b*uArcT.w*.45)),arcG);}
 }`;
// ---------- relevo de verdade nas pedras (site v124): o olhar entra na junta ----------
// caminha pelo mapa de altura na direção do olhar (paralaxe com oclusão), desloca o desenho e faz a pedra alta sombrear a vizinha.
const uSolW=window.arcanoEstilo&&window.arcanoEstilo.uniforms?window.arcanoEstilo.uniforms.epSol:{value:new T.Vector3(.4,.8,.4)};
const PASSOS=/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent)?7:11;
const RELEVO=`{arcDx=dFdx(vMapUv);arcDy=dFdy(vMapUv);arcPU=vMapUv;float dd=length(vViewPosition),kf=1.-smoothstep(8.,19.,dd);
 if(kf>.01){vec3 P=-vViewPosition,p1=dFdx(P),p2=dFdy(P),N=normalize(cross(p1,p2));if(dot(N,vViewPosition)<0.)N=-N;
  vec3 a=cross(p2,N),b=cross(N,p1);float dt=dot(p1,a);
  if(abs(dt)>1e-14){vec3 gu=(a*arcDx.x+b*arcDy.x)/dt,gv=(a*arcDx.y+b*arcDy.y)/dt,V=normalize(vViewPosition);float vn=max(dot(V,N),.24),fu=uArcRel*kf;vec3 s=-(V-N*dot(V,N))/vn;
   vec2 pd=vec2(dot(gu,s),dot(gv,s))*fu/float(PASSOS_R),u=vMapUv;float st=1./float(PASSOS_R),h=1.,t=textureGrad(bumpMap,u,arcDx,arcDy).r,t0=t,h0=h;
   for(int i=0;i<PASSOS_R;i++){if(t>=h)break;t0=t;h0=h;h-=st;u+=pd;t=textureGrad(bumpMap,u,arcDx,arcDy).r;}
   float q=clamp((h0-t0)/max(h0-t0+t-h,1e-4),0.,1.);arcPU=h<1.?u-pd*(1.-q):u;t=mix(t0,t,h<1.?q:1.);
   arcFundo=mix(1.,.66+.40*smoothstep(.08,.62,t),kf);
   vec3 L=normalize((viewMatrix*vec4(uArcSol,0.)).xyz);float ln=dot(L,N);if(ln>.04){vec3 sl=(L-N*ln)/max(ln,.3);vec2 dl=vec2(dot(gu,sl),dot(gv,sl))*fu;float m=0.;for(int i=1;i<=3;i++){float e=float(i)*.24;m=max(m,textureGrad(bumpMap,arcPU+dl*e,arcDx,arcDy).r-t-e);}arcSomb=1.-smoothstep(.02,.26,m)*.68*kf;}}}}
diffuseColor.rgb*=arcFundo;`;
const CMAPA=()=>T.ShaderChunk.map_fragment.replace('texture2D( map, vMapUv )','textureGrad( map, arcPU, arcDx, arcDy )');
// site v134: de longe o relevo some aos poucos (uma telha menor que um pixel cintilava quando a câmera andava)
{let c=T.ShaderChunk.bumpmap_pars_fragment;const m=/return vec2\( dBx, dBy \);/;if(m.test(c)&&!c.includes('arcRel'))T.ShaderChunk.bumpmap_pars_fragment=c.replace(m,'vec2 arcTs=vec2(textureSize(bumpMap,0));float arcRel=max(length(dSTdx*arcTs),length(dSTdy*arcTs));return vec2( dBx, dBy )*(1.-.92*smoothstep(1.8,7.,arcRel));');}
const CBUMP=()=>T.ShaderChunk.bumpmap_pars_fragment.replace(/texture2D\( bumpMap, vBumpMapUv/g,'texture2D( bumpMap, arcPU');
// quanto a pedra é funda, em metros (0 = sem relevo)
const FUNDO=(o,m,raiz)=>{if(!m.isMeshStandardMaterial||!m.map||!m.bumpMap||!m.map.repeat.equals(m.bumpMap.repeat)||m.flatShading)return 0;const k=m.name||'',t=m.bumpMap.userData.tipo;
 if(/lavrada|estátua|gravada/i.test(k)||/m[óo]vel (?!seixo|tijol)/i.test(k))return 0;
 if(t==='cobble')return .045;if(t==='stone')return .05;if(t==='shingles')return .035;
 return /seixo/i.test(k)?.03:/pedra|cantaria|tijol|fundação|ruína|muralha/i.test(k)?.045:0;};
// verniz (site v124): camada transparente por cima da cor, com brilho próprio, fino e nítido
const VERNIZ=(o,m,raiz)=>{const k=m.name||'';if(/portão|portoes|folha do port/i.test((o.name||'')+'|'+raiz)&&!/móvel (?!nogueira)/i.test(k))return .06;if(/laca|marchetaria/i.test(k))return 1;if(/piso(Parquet|Espinha)/i.test(k))return .75;if(/nogueira|claro|bambu/i.test(k))return .62;
 if(/marmore|mármore|granilite|azulejo|pastilha|piso(Xadrez|Hex|Ladrilho)|cerami/i.test(k))return .9;if(/couro/i.test(k))return .35;
 if(/^porto (casco|borda|mastro|viga|hélice|cabine)/.test(k))return .55;if(/porta|portão|portoes|door/i.test(k+'|'+(o.name||'')))return .22;return 0;};
const CHAO=(o,m,raiz)=>!/m[óo]vel|telha|reboco/i.test(m.name||'')&&/Piso da cidade|Estrada|Praça|praca|meio-fio|Jardim do castelo|funda[cç]|laje|tábua|convés|Porto dos Ventos|deck/i.test((m.name||'')+'|'+(o.name||'')+'|'+raiz);
const uPla={value:VAZIO},uPlaM={value:new T.Matrix4()},uPlaY={value:0},uPlaF={value:0},uPlaT={value:0},uPlaC={value:0};
const PLANO=`{float al=uPlaF*(1.-smoothstep(.12,.55,abs(vArcW.y-uPlaY)));if(al>.01){float nw=abs(normalize(cross(dFdx(vArcW),dFdy(vArcW))+vec3(1e-9)).y);al*=smoothstep(.90,.985,nw);
 if(al>.01){float pm=smoothstep(.47,.60,texture2D(uArcRuido,vArcW.xz*.047).r*.72+texture2D(uArcRuido,vArcW.xz*.19).g*.28);
  // gotas: anéis que nascem e crescem na lâmina d'água
  vec2 on=vec2(0.);if(uPlaC>.02)for(int k=0;k<2;k++){vec2 g=vArcW.xz/(.42+.27*float(k))+float(k)*7.3,id=floor(g),fr=fract(g)-.5;float s=fract(sin(dot(id,vec2(127.1,311.7)))*43758.5453),t=fract(uPlaT*(.9+s*.6)+s*7.);vec2 c=(vec2(fract(s*17.3),fract(s*41.7))-.5)*.5,d=fr-c;float r=length(d);on+=d/max(r,.02)*sin((r-t*.45)*42.)*smoothstep(.09,0.,abs(r-t*.45))*(1.-t);}
  vec4 q=uPlaM*vec4(vArcW,1.);vec2 uv=q.xy/q.w+on*.012*uPlaC+(normal.xy-geometryNormal.xy)*mix(.035,.006,pm);
  vec3 rf=vec3(0.);float bl=mix(.0075,.0012,pm);for(int i=0;i<4;i++){vec2 e=vec2(i<2?-1.:1.,(i==0||i==2)?-1.:1.);rf+=texture2D(uPla,uv+e*bl).rgb;}rf*=.25;rf=rf*rf*(.7*rf+.3);
  float bd=smoothstep(0.,.05,uv.x)*smoothstep(0.,.05,uv.y)*smoothstep(0.,.05,1.-uv.x)*smoothstep(0.,.05,1.-uv.y),fr=pow(1.-clamp(dot(geometryNormal,normalize(vViewPosition)),0.,1.),3.);
  float M=al*bd*mix(.12+.40*fr,.62+.36*fr,pm),mo=1.-al*mix(.20,.52,pm);reflectedLight.directDiffuse*=mo;reflectedLight.indirectDiffuse*=mo;reflectedLight.directDiffuse*=1.-M*.8;reflectedLight.indirectDiffuse*=1.-M*.8;reflectedLight.indirectSpecular=mix(reflectedLight.indirectSpecular,rf,M);}}}`;
// ---------- rugosidade (site v120): oleoso onde a mão e o uso passam, fosco onde é poroso, tudo mais liso na chuva ----------
// [rugosidade de base (0 = a do material), manchas de uso, diferença entre peças, quanto molha]
const QUENTE=new T.Color('#ffe9c8'),uMolha={value:0},uCeu={value:new T.Color(.5,.62,.78)};
const RUGA=(o,m,raiz)=>{const k=m.name||'',n=k+'|'+(o.name||'')+'|'+raiz;
 if(GRAMA.test(n)||FOLHA.test(k)||FOLHA.test(o.name||''))return [0,0,0,.35];
 if(/m[óo]vel (dam|azul|verde|vinho|ocre|creme|linho|la$|la |musgo|botan|listrado|gesso|papel|tatame)|reboco|plaster|toldo|pano/i.test(n))return [.96,.03,0,/m[óo]vel/.test(k)?0:.35];   // tecido e cal: fosco de verdade
 if(/castelo/i.test(raiz+(o.name||''))&&!k&&m.roughness>.9&&m.metalness<.2)return [.95,.05,.04,.6];      // tapetes, estandartes e pedra crua do castelo
 if(/latao|cobre|ferro|aco|ouro|dourad|bronze|metal/i.test(n)||m.metalness>.25)return [0,.30,0,.2];     // metal: marca de dedo e oxidação
 if(/couro/i.test(k))return [.40,.26,0,0];
 if(/nogueira|laca|marchetaria|piso(Parquet|Espinha)|claro/i.test(k))return [0,.24,.10,0];             // madeira encerada
 if(/marmore|mármore|granilite|azulejo|pastilha|piso|estátua/i.test(k))return [0,.20,.08,.3];
 if(/casca|bark|tronco/i.test(n)||MATA.test(raiz))return [.93,.08,0,.5];
 if(/roof|telha|ard[oó]sia/i.test(n))return [.60,.20,.24,.42];                                            // barro queimado: umas vidradas, outras opacas
 if(/rua|praca|praça|calçad|cobble|degrau|escad/i.test(n))return [.68,.24,.22,1];                        // pedra pisada, polida pelo uso
 if(/plank|deck|madeira|door|timber|casco|píer|ponte/i.test(n))return [.70,.24,.16,.9];
 if(/rock|pedra|stone|cantaria|tijol|muralha|castelo|ruína|seixo/i.test(n))return [.84,.18,.18,1];
 return m.roughness<.8?[0,.16,.06,.4]:[.86,.14,.10,.7];};
// quanto a peça espelha o céu: metal muito, laca e mármore bem, madeira e pedra quase nada (site v121: a madeira dos portões ficava esbranquiçada)
const ESPELHO=(o,m,raiz)=>{if(/^porto (?!janela)|^rocha da ilha/.test(m.name||''))return .04;const n=(m.name||'')+'|'+(o.name||'')+'|'+raiz;
 if(/nogueira|claro|marchetaria|bambu|portão|portoes|porta|door|plank|deck|madeira|timber/i.test(m.name+'|'+(o.name||''))&&!/ferro|latao|cobre|ouro/i.test(m.name||''))return .06;
 if(/latao|cobre|aco|ouro|dourad|bronze|metal|espelho/i.test(n)||m.metalness>.35)return 1;
 if(/laca|marmore|mármore|azulejo|pastilha|granilite|piso|cerami/i.test(m.name||''))return .8;
 if(/ferro/i.test(m.name||''))return .45;return .35;};
const FRUG=`#include <roughnessmap_fragment>
 {float base=uArcR.x>0.?min(uArcR.x,max(roughnessFactor,uArcR.x)):roughnessFactor;
  vec2 q=pp0*.85;float a=texture2D(uArcRuido,q).r,b=texture2D(uArcRuido,q*3.7+.21).g;
  float uso=smoothstep(.46,.72,a*.7+b*.3)-.35;                      // poças de uso, com borda
  float r=base-uso*uArcR.y+(arcPc-.5)*2.*uArcR.z;
  float chuva=uArcMolha*uArcR.w*smoothstep(-.1,.55,abs(normalize(cross(dFdx(vArcW),dFdy(vArcW))+vec3(1e-9)).y)+.12);
  r=mix(r,.16+.22*b,chuva*(.35+.65*smoothstep(.35,.6,a)));
  arcChuva=chuva;roughnessFactor=clamp(r,.07,1.);}`;
const FCEU=`reflectedLight.directDiffuse*=arcSomb;reflectedLight.directSpecular*=arcSomb;
{vec3 vv=normalize(vViewPosition);float nv=clamp(dot(normal,vv),0.,1.),li=1.-roughnessFactor,li2=li*sqrt(li);
 // reflexo pintado: céu em cima, chão embaixo e manchas claras (nuvens lá fora, janelas e velas dentro). Quanto mais áspero, mais
 // borrado e fraco; liso ou molhado mostra desenho, e ele desliza quando a câmera anda
 if(li>.12){vec3 R=inverseTransformDirection(reflect(-vv,normal),viewMatrix);float ceu=smoothstep(-.25,.35,R.y);
  vec2 rr=R.xz/(abs(R.y)*1.2+.45);float m=texture2D(uArcRuido,rr*.23+.1).r*.7+texture2D(uArcRuido,rr*.61).g*.3,b=.10+.22*roughnessFactor;
  float claro=smoothstep(.54-b,.54+b,m)*ceu;
  vec3 amb=uArcCeu*(.22+.55*ceu)+(uArcCeu*.55+vec3(.42,.40,.36)*dot(uArcCeu,vec3(.45)))*claro*1.5;
  float F=(.15+.85*pow(1.-nv,4.))*li2*mix(uArcEsp,1.,min(1.,arcChuva*1.5));reflectedLight.indirectSpecular+=amb*F*1.15;
  reflectedLight.directDiffuse*=1.-.30*F;}
 reflectedLight.directSpecular*=1.+3.2*li*li;reflectedLight.directDiffuse*=1.-.40*arcChuva;reflectedLight.indirectDiffuse*=1.-.34*arcChuva;}
 //VERNIZ
 //PLANO
#include <aomap_fragment>`;
const FVERN=`if(uArcVer>0.){vec3 vv=normalize(vViewPosition),n=geometryNormal;float nv=clamp(dot(n,vv),0.,1.),Fc=uArcVer*(.045+.955*pow(1.-nv,5.));
 vec3 R=inverseTransformDirection(reflect(-vv,n),viewMatrix);float ceu=smoothstep(-.12,.2,R.y);vec2 rr=R.xz/(abs(R.y)*1.2+.45);
 float m=texture2D(uArcRuido,rr*.23+.1).r*.7+texture2D(uArcRuido,rr*.61).g*.3,cl=smoothstep(.48,.58,m)*ceu;
 vec3 amb=uArcCeu*(.16+.60*ceu)+uArcCeu*cl*.9;reflectedLight.indirectSpecular+=amb*min(Fc,.6);reflectedLight.directDiffuse*=1.-.35*Fc;reflectedLight.indirectDiffuse*=1.-.35*Fc;
 // brilho do sol: ponto pequeno e forte, só onde o sol bate de verdade
 vec3 L=normalize((viewMatrix*vec4(uArcSol,0.)).xyz),H=normalize(L+vv);float bate=smoothstep(.10,.45,dot(reflectedLight.directDiffuse,vec3(.333))/max(dot(diffuseColor.rgb,vec3(.333))*.32,.004)*.32);
 reflectedLight.directSpecular+=vec3(1.,.95,.86)*pow(clamp(dot(n,H),0.,1.),420.)*uArcVer*bate*2.6*step(0.,dot(n,L));
 diffuseColor.rgb*=1.;}`;
// personagem: a cor diz o que é pele, cabelo ou roupa
const FPELE=`#include <roughnessmap_fragment>
 {vec3 k=diffuseColor.rgb;float mx=max(k.r,max(k.g,k.b)),mn=min(k.r,min(k.g,k.b)),sa=(mx-mn)/max(mx,.02),lu=dot(k,vec3(.3,.59,.11));
  float pele=step(k.g,k.r)*step(k.b,k.g)*smoothstep(.12,.24,lu)*smoothstep(.12,.28,sa),cab=(1.-smoothstep(.05,.13,lu))*smoothstep(.2,.45,sa);
  float n=texture2D(uArcRuido,vArcL*1.9).r;roughnessFactor=mix(mix(.82,.50-.14*smoothstep(.45,.7,n),pele),.40,cab);}`;
const NAO=/magia|orbe|esfera|água|agua|vidro|vidra|lanterna|céu|nuvem|fogo|chama|part[ií]cula|personagem|cristal|gema|espelho|quadro|livro|retrato/i;
const GRAMA=/Tapete de grama|Grama da Ilha|Tufos reais|terreno|Terra absorvente|Costura|Gramado|Barranco/i,FOLHA=/leaf|leaves|folha|foliage|bush|arbusto|copa/i,MATA=/Floresta Quaternius|Árvores orgânicas|Folhas de outono|Arbusto|Bambu/i;
// força por tipo: [peça claro/escuro, peça quente/frio, região, objeto], tamanho da mancha, verde
const FORCA=(o,m,raiz)=>{const n=(m.name||'')+'|'+(o.name||'')+'|'+raiz;
 if(GRAMA.test(n))return [[0,0,.27,0],1/62,1];
 if(FOLHA.test(m.name||'')||FOLHA.test(o.name||''))return [[0,0,.05,.13],1/24,1];
 if(MATA.test(raiz))return [[0,0,.05,.12],1/20,0];
 if(/roof|telha|ard[oó]sia/i.test(m.name+o.name))return [[.60,.11,.07,0],1/20,0];
 if((m.userData.arcTom==='castelo'||/castelo/i.test(n))&&!/telha|telhado/i.test(n))return [[.11,.012,.035,0],1/18,0];
 if(/m[óo]vel (piso|azulejo|pastilha)/.test(m.name||''))return [[.16,.05,.03,0],1/14,0];
 if(/m[óo]vel/.test(m.name||''))return [[.17,.06,0,.05],1/14,0];
 if(/rock|pedra|seixo|stone/i.test(n))return [[.38,.045,.055,.12],1/18,0];
 return [[.40,.055,.055,0],1/18,0];};
const SEMPECA=/casca|bark|leaf|folha|móvel (dam|azul|verde|vinho|ocre|creme|musgo|botan|marmore|linho|la$|cobre|latao|laca|listrado|aco|resina|terracota|cogumelo|bambu|palhinha)|estátua|Mármore/i;
const feitos=new WeakSet(),IDS=new Map(),fila=[];let rodando=false;
function trabalha(){if(!fila.length){rodando=false;return;}rodando=true;const t0=performance.now();do{const [img,us]=fila.shift();let r=null;try{r=acha(img);}catch(e){}
  if(r&&r.dados&&r.nota>=.68){const t=new T.DataTexture(r.dados,r.N,r.N,T.RGBAFormat);t.magFilter=t.minFilter=T.NearestFilter;t.wrapS=t.wrapT=T.RepeatWrapping;t.needsUpdate=true;r={t,N:r.N,n:r.n};}else r=null;
  IDS.set(img,r);for(const u of us)poe(u,r);}while(fila.length&&performance.now()-t0<(document.body.classList.contains('play-active')?9:90));setTimeout(trabalha,document.body.classList.contains('play-active')?30:4);}
function poe(u,r){if(!r)return;u.uArcPeca.value=r.t;u.uArcN.value=r.N;u.uArcT.value.x=u.f[0];u.uArcT.value.y=u.f[1];api.pecas++;}
function pede(img,u){if(IDS.has(img)){const r=IDS.get(img);if(r&&r.espera)r.espera.push(u);else poe(u,r);return;}const us=[u];IDS.set(img,{espera:us});fila.push([img,us]);if(!rodando){rodando=true;setTimeout(trabalha,60);}}
function pele(o){for(const m of Array.isArray(o.material)?o.material:[o.material]){if(!m||feitos.has(m)||!m.isMeshStandardMaterial||m.transparent&&!m.alphaTest)continue;feitos.add(m);const ant=m.onBeforeCompile,chave=m.customProgramCacheKey;
 m.onBeforeCompile=function(sh,r){if(ant)ant.call(this,sh,r);if(!sh.vertexShader.includes('#include <begin_vertex>'))return;sh.uniforms.uArcRuido={value:RUIDO};sh.uniforms.uArcCeu=uCeu;
  sh.vertexShader='varying vec2 vArcL;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvArcL=vec2(position.x+position.z*.7,position.y);');
  sh.fragmentShader='varying vec2 vArcL;uniform sampler2D uArcRuido;uniform vec3 uArcCeu;\n'+sh.fragmentShader.replace('#include <roughnessmap_fragment>',FPELE).replace('#include <aomap_fragment>',FCEU.replace('reflectedLight.directDiffuse*=arcSomb;reflectedLight.directSpecular*=arcSomb;','').replace(/arcChuva/g,'0.').replace('uArcEsp','.6'));};
 m.customProgramCacheKey=function(){return (chave?chave.call(this):'')+'|'+(ant?String(ant).length:0)+'pele3';};m.needsUpdate=true;}}
function trata(o,raiz){for(const m of Array.isArray(o.material)?o.material:[o.material]){
 if(!m||feitos.has(m)||!(m.isMeshStandardMaterial||m.isMeshToonMaterial))continue;feitos.add(m);
 if(o.isSkinnedMesh||m.skinning||NAO.test((m.name||'')+'|'+(o.name||''))||(m.transparent&&!m.alphaTest)||(m.emissive&&!m.emissiveMap&&m.emissiveIntensity*Math.max(m.emissive.r,m.emissive.g,m.emissive.b)>.5))continue;
 const [f,esc,verde]=FORCA(o,m,raiz),u={uArcPeca:{value:VAZIO},uArcRuido:{value:RUIDO},uArcN:{value:1},uArcT:{value:new T.Vector4(0,0,f[2],f[3])},uArcE:{value:esc},uArcVerde:{value:verde},uArcGeral:uGeral,uArcMolha:uMolha,uArcCeu:uCeu,uArcEsp:{value:ESPELHO(o,m,raiz)},uArcVer:{value:VERNIZ(o,m,raiz)},uArcRel:{value:gl2?FUNDO(o,m,raiz):0},uArcSol:uSolW,uPla,uPlaM,uPlaY,uPlaF,uPlaT,uPlaC,uArcR:{value:new T.Vector4(...RUGA(o,m,raiz))},f};const padrao=m.isMeshStandardMaterial,rel=padrao&&u.uArcRel.value>0,plano=padrao&&CHAO(o,m,raiz),vern=padrao&&u.uArcVer.value>0;if(rel)api.relevo++;if(vern)api.verniz++;if(plano)api.chao.add(o);
 const casa=/^casa (roof|stone|plank|ceil|door)/.test(o.name||''),im=m.bumpMap&&m.bumpMap.image||(casa&&m.map&&m.map.image);
 if(f[0]>0&&m.map&&im&&im.width&&m.map.wrapS===T.RepeatWrapping&&!SEMPECA.test(m.name||''))pede(im,u);
 const ant=m.onBeforeCompile,chave=m.customProgramCacheKey;
 m.onBeforeCompile=function(sh,r){if(ant)ant.call(this,sh,r);if(sh.vertexShader.includes('vArcW')||!sh.vertexShader.includes('#include <project_vertex>')||!sh.fragmentShader.includes('#include <map_fragment>'))return;
  for(const k in u)if(k!=='f')sh.uniforms[k]=u[k];
  sh.vertexShader='varying vec3 vArcW;varying vec2 vArcO;\n'+sh.vertexShader.replace('#include <project_vertex>',VERT);
  if(rel)sh.fragmentShader=sh.fragmentShader.replace('#include <bumpmap_pars_fragment>',CBUMP());
  sh.fragmentShader='varying vec3 vArcW;varying vec2 vArcO;vec2 arcPU=vec2(0.),arcDx=vec2(0.),arcDy=vec2(0.);float arcSomb=1.,arcFundo=1.;uniform vec3 uArcSol;uniform float uArcRel,uArcVer,uPlaY,uPlaF,uPlaT,uPlaC;uniform mat4 uPlaM;\n'+(plano?'uniform sampler2D uPla;\n':'')+'uniform sampler2D uArcPeca,uArcRuido;uniform float uArcN,uArcE,uArcVerde,uArcGeral;uniform vec4 uArcT,uArcR;uniform float uArcMolha,uArcEsp;uniform vec3 uArcCeu;\n'+sh.fragmentShader.replace('#include <map_fragment>',(rel?FRAG.replace('//RELEVO',()=>RELEVO.replace(/PASSOS_R/g,PASSOS)).replace('#include <map_fragment>',CMAPA):FRAG).replace('ARCPU',rel?'arcPU':'vMapUv'));
  if(padrao)sh.fragmentShader=sh.fragmentShader.replace('#include <roughnessmap_fragment>',FRUG).replace('#include <aomap_fragment>',()=>FCEU.replace('//VERNIZ',vern?FVERN:'').replace('//PLANO',plano?PLANO:''));};
 m.customProgramCacheKey=function(){return (chave?chave.call(this):'')+'|'+(ant?String(ant).length:0)+'tons5'+(rel?'r':'')+(vern?'v':'')+(plano?'p':'');};
 m.needsUpdate=true;api.materiais++;}}
const raizDe=(o,S)=>{let r=o;while(r.parent&&r.parent!==S)r=r.parent;return r.name||'';};
const api=window.arcanoTons={geral:uGeral,molha:uMolha,ceu:uCeu,materiais:0,pecas:0,relevo:0,verniz:0,chao:new Set(),plano:{uPla,uPlaM,uPlaY,uPlaF,uPlaT,uPlaC,VAZIO},get fila(){return fila.length;}};
(function espera(){const a=window.arcanoWaterV1226;if(!a||!a.scene){setTimeout(espera,200);return;}const S=a.scene;gl2=!!(a.renderer&&a.renderer.capabilities.isWebGL2);
 const passa=o=>{if(o&&o.traverse)o.traverse(q=>{if(q.isMesh&&!q.userData.animeOutline)trata(q,raizDe(q,S));});};
 // chuva e cor do céu para os reflexos; personagem com brilho natural de pele e com sombra própria
 let corpo=null;(function luz(){setTimeout(luz,250);const C=window.arcanoClima,LN=window.arcanoLuzNova,dia=window.arcanoEstilo&&window.arcanoEstilo.uniforms?window.arcanoEstilo.uniforms.epDia.value:1,den=LN&&LN.dentro||0;
  let w=0;try{const e=C&&C.estado;w=e?Math.min(1,Math.max(0,+e.molhado||0)):0;}catch(e){}uMolha.value+=(w*(1-den)-uMolha.value)*.15;
  let h=null;for(const q of S.children)if(q.isHemisphereLight){h=q;break;}if(h)uCeu.value.copy(h.color).lerp(QUENTE,den*.6).multiplyScalar((.10+.80*dia)*(1-.40*den)+.10*den);
  const g=a.getGrassPlayer&&a.getGrassPlayer(),c=g&&g.character;if(c&&c!==corpo){corpo=c;c.traverse(q=>{if(q.isMesh&&!q.userData.animeOutline){if(window.arcanoLuzNova)q.castShadow=true;pele(q);}});}})();
 passa(S);(window.__animeAddHooks=window.__animeAddHooks||[]).push(passa);setInterval(()=>{if(!document.hidden)passa(S);},6000);})();
})();
