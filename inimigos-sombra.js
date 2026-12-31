/* Sombras (site v137) — os primeiros inimigos.
   Uma fenda se rasga no chão, sem aviso, quando o jogador chega perto. De dentro sobem figuras de fumaça preta em que só se veem os olhos.
   - golpe: chegam perto, erguem o braço (o aviso) e descem a garra;
   - bola de fumaça: de longe, juntam a fumaça entre as mãos (o aviso) e atiram; dá para sair da frente.
   As magias do jogador acertam. Sem sombras vivas, a fenda se fecha e não sobra nada.
   Também mora aqui a vida do jogador (window.arcanoVida), que se recupera sozinha fora da luta.
   Nada de luz nova na cena. ?sombras=0 desliga; ?sombras=perto abre uma fenda na frente do jogador (teste). */
(function(){
'use strict';
const T=window.THREE,Q=/[?&]sombras=([a-z0-9]+)/.exec(location.search),MODO=Q?Q[1]:'';if(!T||MODO==='0')return;
const PI=Math.PI,TAU=PI*2,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),rr=(a,b)=>a+Math.random()*(b-a),suave=k=>k*k*(3-2*k),passo=(a,b,v)=>suave(clamp((v-a)/(b-a),0,1));
// x, z, giro da fenda, quantas sombras
const LUGARES=[[-55,-22,0.0,2],[11,33,1.37,2],[33,-55,2.74,3],[-66,66,0.97,2],[88,66,2.34,3],[22,121,0.57,3],[-99,-99,1.94,2],[-143,-33,0.17,3],[99,-110,1.54,3],[165,0,2.91,2],[-88,143,1.14,3],[-176,44,2.51,3]];
const REGRA={abre:11,foge:27,volta:150,golpe:10,bola:14,vida:100,sombra:130};
(window.arcanoNoGrass=window.arcanoNoGrass||[]).push((x,z)=>{for(const l of LUGARES)if((x-l[0])**2+(z-l[1])**2<8.4)return true;return false;});

/* ---------- ruído em textura (mais barato que calcular no celular) ---------- */
const RUIDO=(()=>{const n=128,d=new Uint8Array(n*n*4);let s=9;const R=()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;};
 for(let c=0;c<4;c++){const a=new Float32Array(n*n);let tot=0;for(let o=0;o<5;o++){const f=4<<o,g=new Float32Array(f*f),w=Math.pow(.52,o);tot+=w;for(let i=0;i<g.length;i++)g[i]=R();
   for(let y=0;y<n;y++)for(let x=0;x<n;x++){const u=x/n*f,v=y/n*f,i=u|0,j=v|0,p=suave(u-i),q=suave(v-j),i1=(i+1)%f,j1=(j+1)%f;a[y*n+x]+=w*((g[j*f+i]*(1-p)+g[j*f+i1]*p)*(1-q)+(g[j1*f+i]*(1-p)+g[j1*f+i1]*p)*q);}}
  let mn=9,mx=-9;for(const v of a){mn=Math.min(mn,v);mx=Math.max(mx,v);}for(let i=0;i<a.length;i++)d[i*4+c]=255*(a[i]-mn)/(mx-mn);}
 const t=new T.DataTexture(d,n,n,T.RGBAFormat);t.wrapS=t.wrapT=T.RepeatWrapping;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t;})();
const FIM='\n#include <tonemapping_fragment>\n#include <encodings_fragment>\n';
const marca=o=>{o.traverse(q=>{q.userData.semCongelar=q.userData.semLonge=q.userData.semContorno=q.userData.semCompactar=q.userData.semCorte=true;q.castShadow=q.receiveShadow=false;q.raycast=()=>{};});return o;};

/* ---------- corpo: forma humana com esqueleto (assets/inimigos/sombra.glb), vestida de fumaça ----------
   O modelo é o miolo preto e dá a forma e os movimentos. A fumaça é um plano virado para a câmera, desenhado em volta dos ossos
   dele (cada osso vira um traço grosso que o ruído desmancha). */
const CAM=1,VS_PLANO='varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
function camadas(g0){const nv=g0.attributes.position.count,ix=g0.index,G=new T.BufferGeometry();
 for(const [k,n] of [['position',3],['normal',3],['skinIndex',4],['skinWeight',4]]){const q=g0.attributes[k],v=k==='skinIndex'?new Uint16Array(nv*n*CAM):new Float32Array(nv*n*CAM),f=['getX','getY','getZ','getW'];
  for(let i=0;i<nv;i++)for(let c=0;c<n;c++){const x=q[f[c]](i);for(let l=0;l<CAM;l++)v[(l*nv+i)*n+c]=x;}G.setAttribute(k,new T.BufferAttribute(v,n));}
 const L=new Float32Array(nv*CAM),I=[];for(let l=0;l<CAM;l++){L.fill(l/Math.max(1,CAM-1),l*nv,(l+1)*nv);for(let i=0;i<ix.count;i++)I.push(ix.getX(i)+l*nv);}
 G.setAttribute('aL',new T.BufferAttribute(L,1));G.setIndex(I);return G;}
const VS_CORPO=`attribute float aL;uniform sampler2D uN;uniform float uT,uSeed,uM;uniform vec3 uVel;varying vec3 vW,vN;varying float vL;
#include <common>
#include <skinning_pars_vertex>
void main(){
 #include <skinbase_vertex>
 vec3 objectNormal=normal;vec3 transformed=position;
 #include <skinnormal_vertex>
 #include <skinning_vertex>
 vec3 w=(modelMatrix*vec4(transformed,1.)).xyz,n=normalize(mat3(modelMatrix)*objectNormal);
 vec3 r=texture2D(uN,vec2(w.x+w.z,w.y)*.42+vec2(uSeed,-uT*.16)).xyz-.5,r2=texture2D(uN,vec2(w.x-w.z,w.y)*.95+vec2(-uSeed,-uT*.30)).xyz-.5;
 float l=aL;w+=n*(.012+l*.125+(r.x*.05+r2.x*.03)*(.5+l*1.4));w.y+=l*l*(.13+.34*max(0.,r.y+.18));w+=vec3(r.z,0.,r2.y)*(.03+.16*l);
 w-=uVel*l*l*(.13+.12*r2.z);w+=(n*.35+vec3(r.x,.9+r2.y,r.z)*.8)*uM*(.35+.65*l);
 vW=w;vN=n;vL=l;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`;
const FS_CORPO=`precision highp float;uniform sampler2D uN;uniform float uT,uM,uSeed,uNoite,uChao,uFer;varying vec3 vW,vN;varying float vL;
void main(){vec3 v=normalize(cameraPosition-vW);float nv=abs(dot(normalize(vN),v)),h=vW.y-uChao;
 vec2 lado=normalize(vec2(v.z,-v.x)+1e-4),q=vec2(dot(vW.xz,lado),vW.y);
 float a1=texture2D(uN,q*vec2(.55,.36)+vec2(uSeed,-uT*.15)).x,a2=texture2D(uN,q*vec2(1.5,.9)+vec2(-uSeed,-uT*.33)).y,a3=texture2D(uN,q*vec2(1.0,.24)+vec2(uSeed*2.,uT*.09)).z,n=a1*.6+a2*.4;
 float a=vL<.5?smoothstep(.10,.62,nv+(n-.5)*1.1):smoothstep(.40,.62,n)*smoothstep(.1,.7,nv)*.55;
 a*=smoothstep(-.02,.12,h+(a2-.5)*.10)*mix(smoothstep(.34,.66,a3+h*.62),1.,smoothstep(.25,.95,h));a*=1.-smoothstep(-.1,.15,uM*1.6-n*.8);
 vec3 c=mix(vec3(.0035,.003,.006),vec3(.017,.013,.029),smoothstep(.50,.58,a1*.7+a2*.3));c+=vec3(.34,.13,.92)*uFer*(.05+.4*pow(1.-nv,2.));
 if(a<CORTE)discard;gl_FragColor=vec4(c*a,a);${FIM}}`;
// fumaça em volta dos ossos. uJ: ponto (x,y no plano) e grossura de cada junta
const NJ=18,LX=1.7,Y0=-.3,Y1=2.95;
const FS_FUMO=`precision highp float;uniform sampler2D uN;uniform float uT,uM,uSeed,uNoite,uFer;uniform vec2 uVento;uniform vec3 uJ[${NJ}];varying vec2 p;
float cap(vec2 q,vec3 a,vec3 b){vec2 d=b.xy-a.xy,e=q-a.xy;float h=clamp(dot(e,d)/max(dot(d,d),1e-4),0.,1.);return length(e-d*h)-mix(a.z,b.z,h);}
float sm(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
void main(){
 vec4 n1=texture2D(uN,p*vec2(.21,.16)+vec2(uSeed,-uT*.085)),n2=texture2D(uN,p*vec2(.62,.42)+vec2(-uSeed*1.7+uT*.02,-uT*.21));
 float cab=1.-smoothstep(.12,.42,length(p-uJ[0].xy));vec2 w=((n1.xy-.5)*.13+(n2.zw-.5)*.09)*(1.+uM*4.)*(1.-.6*cab),q=p+w;q.y-=uM*.4;
 float s=cap(q,uJ[1],uJ[0]);
 float t=sm(cap(q,uJ[4],uJ[8]),cap(q,uJ[2],uJ[3]),.12);t=sm(t,cap(q,uJ[12],uJ[15]),.10);s=sm(s,t,.08);
 float br=min(min(cap(q,uJ[4],uJ[5]),cap(q,uJ[5],uJ[6])),cap(q,uJ[6],uJ[7]));br=min(br,min(min(cap(q,uJ[8],uJ[9]),cap(q,uJ[9],uJ[10])),cap(q,uJ[10],uJ[11])));
 float pe=min(cap(q,uJ[12],uJ[13]),cap(q,uJ[13],uJ[14]));pe=min(pe,min(cap(q,uJ[15],uJ[16]),cap(q,uJ[16],uJ[17])));
 s=sm(s,br,.07);s=sm(s,pe,.09);
 // fiapos que sobem dele e são levados para trás quando ele anda
 vec2 f=vec2(p.x*.62+w.x*.9,p.y*.24)+uVento*(.10*p.y);float fio=texture2D(uN,f+vec2(uSeed,-uT*.24)).y,fio2=texture2D(uN,f*2.1+vec2(-uSeed,-uT*.42)).x;
 float so=smoothstep(.35,1.5,q.y);s-=(max(0.,fio-.46)*.30+max(0.,fio2-.5)*.12)*(.22+.78*so)*(1.-.55*cab);s+=(n2.x-.5)*.09*(1.-.5*cab);
 // dos joelhos para baixo, tiras
 float tira=texture2D(uN,vec2(p.x*1.15+uSeed*2.+w.x,p.y*.36+uT*.10)).z,baixo=1.-smoothstep(.05,.75,p.y);s+=baixo*(.01+.46*(tira-.47));s+=uM*(.15+.9*n1.z);
 float a=1.-smoothstep(-.055,.075,s),leve=(1.-smoothstep(0.,.25,s+(n1.w-.5)*.30+cab*.06))*.34;a=max(a*.97,leve)*(1.-smoothstep(.65,1.,uM));
 a*=smoothstep(-.05,.26,p.y+(n2.y-.5)*.26)*smoothstep(1.68,1.35,abs(p.x))*smoothstep(2.92,2.5,p.y);
 float dobra=smoothstep(.52,.60,n1.x*.55+n2.y*.45),borda=smoothstep(-.07,-.01,s)*(1.-smoothstep(.02,.09,s));
 vec3 c=mix(vec3(.0035,.003,.006),vec3(.019,.0145,.033),dobra*.85);c=mix(c,vec3(.034,.027,.060)*(1.+uNoite*.35),borda*.7);c+=vec3(.34,.13,.92)*uFer*borda*.35;
 if(a<.004)discard;gl_FragColor=vec4(c*a,a);${FIM}}`;
const JUNTAS=[['Head',.118,.13],['Neck',.055,.02],['Chest',.125,.06],['Spine',.095,-.02],['UpperArm_L',.082],['Forearm_L',.056],['Hand_L',.040],['Middle3_L',.016],['UpperArm_R',.082],['Forearm_R',.056],['Hand_R',.040],['Middle3_R',.016],['Thigh_L',.098],['Shin_L',.066],['Foot_L',.042],['Thigh_R',.098],['Shin_R',.066],['Foot_R',.042]];
const planoFumo=(()=>{const g=new T.PlaneGeometry(LX*2,Y1-Y0);g.translate(0,(Y0+Y1)/2,0);return g;})();
// olhos: só eles se veem. Rasgos claros, inclinados para o meio; somem quando ela está de costas
const FS_OLHOS=`precision highp float;uniform float uAbre,uFuria,uOlho;uniform vec2 uCara;varying vec2 p;
void main(){float vis=smoothstep(-.05,.35,uCara.y),luz=0.,halo=0.,larg=.064*(.42+.58*max(uCara.y,0.));vec2 e=p-vec2(uCara.x*.10,0.);
 for(int i=0;i<2;i++){float L=i==0?-1.:1.;vec2 u=e-vec2(L*larg,0.);u=vec2(u.x*L,u.y);float g=-.42-.14*uFuria;u=mat2(cos(g),sin(g),-sin(g),cos(g))*u;
  float ab=uAbre*(.019+.011*uFuria)+.0005,l=.047+.009*uFuria,k=clamp(abs(u.x)/l,0.,1.),alt=ab*sqrt(max(0.,1.-k*k))*(u.y>0.?.62:1.25);
  luz+=(1.-smoothstep(alt-.003,alt+.004,abs(u.y)))*(1.-smoothstep(l*.92,l,abs(u.x)));halo+=exp(-dot(u*vec2(1.,1.6),u*vec2(1.,1.6))*330.);}
 luz=min(luz,1.)*vis*step(.03,uAbre);halo*=vis*uAbre*smoothstep(.30,.18,length(p));vec3 cor=mix(vec3(1.05,.92,1.50),vec3(1.5,1.2,2.1),uFuria)*uOlho;
 gl_FragColor=vec4(cor*luz+vec3(.30,.13,.72)*halo*(.36+.55*uFuria)*uOlho,luz);${FIM}}`;
const V=()=>new T.Vector3(),v1=V(),v2=V(),v3=V(),v4=V(),v5=V(),q1=new T.Quaternion(),q2=new T.Quaternion(),q3=new T.Quaternion();
let MOLDE=null;
async function carrega(url){if(MOLDE)return MOLDE;const [{GLTFLoader},{MeshoptDecoder},{clone}]=await Promise.all([import('https://cdn.jsdelivr.net/npm/three@0.152.2/examples/jsm/loaders/GLTFLoader.js'),import('https://cdn.jsdelivr.net/npm/three@0.152.2/examples/jsm/libs/meshopt_decoder.module.js'),import('https://cdn.jsdelivr.net/npm/three@0.152.2/examples/jsm/utils/SkeletonUtils.js')]);
 const g=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(url);let m=null;g.scene.traverse(o=>{if(o.isSkinnedMesh)m=o;});m.geometry=camadas(m.geometry);return MOLDE={cena:g.scene,clipes:g.animations,clone};}
function corpo(M){const f=v=>({value:v}),U={uN:f(RUIDO),uT:f(0),uM:f(0),uSeed:f(Math.random()*7),uNoite:f(0),uChao:f(0),uFuria:f(0),uFer:f(0),uVel:f(V())},O={uAbre:f(0),uFuria:U.uFuria,uOlho:f(1),uCara:f(new T.Vector2(0,1))};
 const g=M.clone(M.cena),B={};let malha=null;g.traverse(o=>{if(o.isSkinnedMesh)malha=o;if(o.isBone)B[o.name]=o;});
 malha.material=new T.ShaderMaterial({name:'sombra corpo',uniforms:U,vertexShader:VS_CORPO,fragmentShader:FS_CORPO,defines:{CORTE:'.004'},transparent:true,premultipliedAlpha:true,depthWrite:false,toneMapped:false,side:T.DoubleSide});malha.name='Sombra';malha.renderOrder=6;malha.frustumCulled=false;
 // passada invisível depois de toda a fumaça: só marca a distância, para a névoa do jogo não cobrir a sombra
 const fundo=new T.SkinnedMesh(malha.geometry,malha.material.clone());Object.assign(fundo.material,{uniforms:U,defines:{CORTE:'.32'},colorWrite:false,depthWrite:true});fundo.bind(malha.skeleton,malha.bindMatrix);fundo.name='Sombra · distância';fundo.renderOrder=7.5;fundo.frustumCulled=false;fundo.position.copy(malha.position);fundo.quaternion.copy(malha.quaternion);fundo.scale.copy(malha.scale);malha.parent.add(fundo);
 // proporção de sombra: ombros largos, quadril fino, braços e dedos compridos
 for(const [n,e] of [['Hips',.94],['Chest',1.20],['Neck',.80],['UpperArm_L',1.05],['UpperArm_R',1.05],['Forearm_L',1.10],['Forearm_R',1.10],['Hand_L',1.22],['Hand_R',1.22]])if(B[n])B[n].scale.multiplyScalar(e);
 const raiz=new T.Group();raiz.name='Sombra';g.scale.multiplyScalar(1.17);raiz.add(g);
 const olhos=new T.Mesh(new T.PlaneGeometry(.7,.6),new T.ShaderMaterial({name:'sombra olhos',uniforms:O,vertexShader:VS_PLANO,fragmentShader:FS_OLHOS,transparent:true,premultipliedAlpha:true,depthWrite:false,toneMapped:false}));olhos.name='Sombra · olhos';olhos.renderOrder=8;olhos.frustumCulled=false;
 const UF={uN:U.uN,uT:U.uT,uM:U.uM,uSeed:U.uSeed,uNoite:U.uNoite,uFer:U.uFer,uVento:f(new T.Vector2()),uJ:f(JUNTAS.map(()=>V()))},fumo=new T.Mesh(planoFumo,new T.ShaderMaterial({name:'sombra fumaça',uniforms:UF,vertexShader:VS_PLANO,fragmentShader:FS_FUMO,transparent:true,premultipliedAlpha:true,depthWrite:false,toneMapped:false,side:T.DoubleSide}));fumo.name='Sombra · fumaça';fumo.renderOrder=6;fumo.frustumCulled=false;marca(fumo);
 marca(raiz);marca(olhos);const mx=new T.AnimationMixer(g),A={};for(const c of M.clipes)A[c.name]=mx.clipAction(c);let atual=null;
 const mundo=(o,dq,k)=>{o.getWorldQuaternion(q2);q3.copy(dq).multiply(q2);o.parent.getWorldQuaternion(q2).invert();q2.multiply(q3);o.quaternion.slerp(q2,k==null?1:k);o.updateMatrixWorld(true);};
 return {raiz,olhos,fumo,U,O,B,A,mx,
  toca(n,ts,fade){const a=A[n];if(!a)return;a.timeScale=ts||1;if(atual===a)return;a.reset().fadeIn(fade||.25).play();if(atual)atual.fadeOut(fade||.25);atual=a;},
  gira(n,eixo,ang){if(B[n]&&Math.abs(ang)>1e-3)mundo(B[n],q1.setFromAxisAngle(eixo,ang));},
  // leva a mão até um ponto do mundo, dobrando o cotovelo para fora
  mao(L,alvo,fora,k){if(k<.01)return;const a=B['UpperArm_'+L],b=B['Forearm_'+L],c=B['Hand_'+L];a.getWorldPosition(v1);b.getWorldPosition(v2);c.getWorldPosition(v3);const l1=v1.distanceTo(v2),l2=v2.distanceTo(v3);v4.subVectors(alvo,v1);const d=clamp(v4.length(),.12,(l1+l2)*.985);v4.normalize();
   const co=clamp((l1*l1+d*d-l2*l2)/(2*l1*d),-1,1),se=Math.sqrt(1-co*co);v5.copy(fora).addScaledVector(v4,-fora.dot(v4)).normalize();const cot=v5.multiplyScalar(se*l1).addScaledVector(v4,co*l1);   // cotovelo, a partir do ombro
   mundo(a,q1.setFromUnitVectors(v2.sub(v1).normalize(),v3.copy(cot).normalize()),k);b.getWorldPosition(v2);c.getWorldPosition(v3);v3.sub(v2).normalize();v5.copy(v1).addScaledVector(v4,d).sub(v2).normalize();mundo(b,q1.setFromUnitVectors(v3,v5),k);},
  dedos(L,ang,eixo){for(const n of ['Index','Middle','Ring','Pinky'])for(const i of [1,2,3]){const o=B[n+i+'_'+L];if(o)mundo(o,q1.setFromAxisAngle(eixo,ang*(i===1?.8:.5)));}},
  pos(n,o){return B[n].getWorldPosition(o);},
  // põe o plano de fumaça no corpo e projeta cada junta nele, do ponto de vista da câmera
  veFumo(cam,chao){const c=cam.position,ce=raiz.position,ry=Math.atan2(c.x-ce.x,c.z-ce.z),nx=Math.sin(ry),nz=Math.cos(ry);fumo.position.set(ce.x,chao,ce.z);fumo.rotation.y=ry;
   JUNTAS.forEach(([n,r,dy],i)=>{B[n].getWorldPosition(v1);if(dy)v1.y+=dy;const dc=(c.x-ce.x)*nx+(c.z-ce.z)*nz,dj=(v1.x-ce.x)*nx+(v1.z-ce.z)*nz,k=dc/Math.max(.3,dc-dj);v1.sub(c).multiplyScalar(k).add(c);UF.uJ.value[i].set((v1.x-ce.x)*nz-(v1.z-ce.z)*nx,v1.y-chao,r*1.05*Math.min(1.5,k));});
   const w=U.uVel.value;UF.uVento.value.set(w.x*nz-w.z*nx,0);},
  veOlhos(cam,frente){B.Head.getWorldPosition(v1);v1.y+=.115;v2.subVectors(cam.position,v1);const ry=Math.atan2(v2.x,v2.z),dif=frente-ry;O.uCara.value.set(Math.sin(dif),Math.cos(dif));v2.normalize();olhos.position.copy(v1).addScaledVector(v2,.20);olhos.quaternion.copy(cam.quaternion);},
  solta(){olhos.geometry.dispose();olhos.material.dispose();fumo.material.dispose();malha.material.dispose();fundo.material.dispose();if(malha.skeleton)malha.skeleton.dispose();mx.stopAllAction();}};}

/* ---------- bola de fumaça ---------- */
const planoBola=new T.PlaneGeometry(2,2);
const FS_BOLA=`precision highp float;uniform sampler2D uN;uniform float uT,uSeed,uF;varying vec2 p;
void main(){float r=length(p),a=atan(p.y,p.x);vec2 g=vec2(cos(a+r*2.4-uT*2.6),sin(a+r*2.4-uT*2.6))*r;
 float n=texture2D(uN,g*.33+uSeed).x,m=texture2D(uN,g*.75-uT*.13+uSeed).y,s=r-.52-(n-.5)*.42-(m-.5)*.16;
 float al=1.-smoothstep(-.05,.07,s);al=max(al*.99,(1.-smoothstep(0.,.36,s))*.34)*smoothstep(1.,.86,r);
 float z=sqrt(max(0.,1.-r*r*2.6)),veia=pow(max(0.,1.-abs(n-.5)*7.),3.)*z,bor=smoothstep(-.14,-.02,s);
 vec3 c=mix(vec3(.003,.0025,.006),vec3(.024,.017,.042),smoothstep(.5,.6,m));c=mix(c,vec3(.060,.040,.125),bor*.8);c+=vec3(.34,.13,.92)*veia*.62*uF;
 gl_FragColor=vec4(c*al,al)*1.;${FIM}}`;
const NUCLEO=new T.SphereGeometry(.42,10,8),NUCLEOM=new T.MeshBasicMaterial({name:'sombra bola distância',colorWrite:false,transparent:true});
function bolaMesh(){const U={uN:{value:RUIDO},uT:{value:0},uSeed:{value:Math.random()*5},uF:{value:1}};const m=new T.Mesh(planoBola,new T.ShaderMaterial({name:'sombra bola',uniforms:U,vertexShader:VS_PLANO,fragmentShader:FS_BOLA,transparent:true,premultipliedAlpha:true,depthWrite:false,toneMapped:false}));m.name='Sombra · bola';m.renderOrder=7;const nu=new T.Mesh(NUCLEO,NUCLEOM);nu.renderOrder=7.6;m.add(nu);m.frustumCulled=false;marca(m);return {m,U};}

/* ---------- baforadas: rastro, impacto, fumaça que sai da fenda (um desenho só) ---------- */
function baforadas(N){
 const g=new T.InstancedBufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);
 const A=new T.InstancedBufferAttribute(new Float32Array(N*3),3),B=new T.InstancedBufferAttribute(new Float32Array(N*4),4);A.setUsage(T.DynamicDrawUsage);B.setUsage(T.DynamicDrawUsage);g.setAttribute('aP',A);g.setAttribute('aD',B);g.instanceCount=0;
 const U={uN:{value:RUIDO},uT:{value:0}},m=new T.Mesh(g,new T.ShaderMaterial({name:'sombra baforada',uniforms:U,transparent:true,premultipliedAlpha:true,depthWrite:false,toneMapped:false,
  vertexShader:'attribute vec3 aP;attribute vec4 aD;varying vec2 p;varying vec4 d;void main(){p=position.xy;d=aD;vec4 v=viewMatrix*vec4(aP,1.);v.xy+=position.xy*aD.x;gl_Position=projectionMatrix*v;}',
  fragmentShader:`precision highp float;uniform sampler2D uN;uniform float uT;varying vec2 p;varying vec4 d;void main(){float r=length(p),n=texture2D(uN,p*.24+vec2(d.z,d.z*1.7-uT*.05)).x,m=texture2D(uN,p*.5+d.z*3.1).z;float s=r-.50-(n-.5)*.95-(m-.5)*.3+d.w*.55;
   float a=(1.-smoothstep(-.22,.24,s))*smoothstep(1.,.7,r)*d.y;vec3 c=mix(vec3(.004,.003,.007),vec3(.026,.019,.045),smoothstep(.48,.6,m));c=mix(c,vec3(.024,.019,.042),smoothstep(-.14,.1,s)*.5);if(a<.004)discard;gl_FragColor=vec4(c*a,a);${FIM}}`}));
 m.name='Sombra · baforadas';m.renderOrder=5;m.frustumCulled=false;m.visible=false;marca(m);const L=[];
 return {m,solta(x,y,z,o){if(L.length>=N)L.shift();o=o||{};L.push({x,y,z,vx:o.vx||0,vy:o.vy!=null?o.vy:.4,vz:o.vz||0,r:o.r||.25,cr:o.cr!=null?o.cr:.35,a:o.a||.9,t:0,v:o.v||.9,s:Math.random()*9});},
  estoura(x,y,z,n,f){for(let i=0;i<n;i++){const a=Math.random()*TAU,u=rr(-.5,1),k=rr(.5,1.5)*f;this.solta(x+Math.cos(a)*.1,y+u*.15,z+Math.sin(a)*.1,{vx:Math.cos(a)*k,vz:Math.sin(a)*k,vy:u*k*.8+.3,r:rr(.14,.32)*Math.sqrt(f),cr:.5*f,v:rr(.45,1)});}},
  anda(dt,t){U.uT.value=t%1000;let k=0;for(let i=L.length-1;i>=0;i--){const q=L[i];q.t+=dt;if(q.t>=q.v){L.splice(i,1);continue;}const f=Math.exp(-dt*2.2);q.vx*=f;q.vz*=f;q.vy=q.vy*f+.35*dt;q.x+=q.vx*dt;q.y+=q.vy*dt;q.z+=q.vz*dt;}
   for(const q of L){const u=q.t/q.v;A.setXYZ(k,q.x,q.y,q.z);B.setXYZW(k,q.r+q.cr*u,q.a*Math.min(1,u*8),q.s,u*u);k++;}g.instanceCount=k;m.visible=k>0;A.needsUpdate=B.needsUpdate=k>0;},limpa(){L.length=0;}};}

/* ---------- fenda no chão: acompanha o relevo ---------- */
function fenda(x0,z0,ry,chao,seed){
 let s=seed||5;const R=()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;};const c=Math.cos(ry),sn=Math.sin(ry),y0=chao(x0,z0),U={uN:{value:RUIDO},uT:{value:0},uA:{value:0}},g=new T.Group();g.name='Fenda do chão';g.position.set(x0,y0,z0);
 const h=(x,z)=>chao(x0+x,z0+z)-y0,gira=(l,k)=>[l*c+k*sn,-l*sn+k*c];   // l: ao longo do rasgo; k: através
 const geo=o=>{const G=new T.BufferGeometry();for(const k in o)if(k!=='i')G.setAttribute(k,new T.Float32BufferAttribute(o[k][0],o[k][1]));if(o.i)G.setIndex(o.i);return G;};
 const N=26,CL=3.5,C=[];for(let i=0;i<=N;i++){const v=i/N,b=Math.pow(Math.sin(PI*v),.8),j=()=>.6+R()*.7;C.push({v,l:(v-.5)*CL,m:.17*Math.sin(v*7.3+seed)+(i%2?.06:-.06),e:.30*b*j()+.004,d:.30*b*j()+.004});}
 // vazio com fundo: camadas que andam diferente da borda quando a câmera se mexe
 {const P=[],E=[],V=[],I=[],M=[];C.forEach((q,i)=>{for(const [k,e] of [[q.m-q.e,1],[q.m,0],[q.m+q.d,1]]){const [x,z]=gira(q.l,k),[mx,mz]=gira(q.l,q.m);P.push(x,h(x,z)+.035,z);M.push(mx,h(mx,mz)+.035,mz);E.push(e);V.push(q.v);}if(i){const b=(i-1)*3,d=i*3;I.push(b,d,b+1,b+1,d,d+1,b+1,d+1,b+2,b+2,d+1,d+2);}});
  const m=new T.Mesh(geo({position:[P,3],aM:[M,3],aE:[E,1],aV:[V,1],i:I}),new T.ShaderMaterial({name:'fenda chão vazio',uniforms:U,toneMapped:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3,
   vertexShader:'attribute vec3 aM;attribute float aE,aV;uniform float uA;varying float vE,vV;varying vec3 vP,vC;void main(){float d=abs(aV-.5)*1.1,k=smoothstep(d,d+.42,uA*1.0);vec3 p=mix(aM,position,k);vE=aE;vV=aV;vP=p;vC=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);if(uA<.002)gl_Position=vec4(2.,2.,2.,1.);}',
   fragmentShader:`precision highp float;uniform sampler2D uN;uniform float uT,uA;varying float vE,vV;varying vec3 vP,vC;void main(){vec3 d=normalize(vP-vC);vec2 k=d.xz/max(.22,-d.y);vec3 c=vec3(.002,.001,.005);
    for(int i=0;i<4;i++){float f=float(i),z=.2+f*.38+f*f*.12;vec2 q=(vP.xz+k*z)*(.30-.03*f)+vec2(f*.37,uT*(.013+.004*f));float n=texture2D(uN,q+.05*texture2D(uN,q*1.7+uT*.01).yz).x,fio=pow(max(0.,1.-abs(n-.5)*8.),3.);c+=mix(vec3(.10,.012,.30),vec3(.30,.10,.85),fio)*(fio*.55+.04)*exp(-z*.6)*.20;}
    float n=texture2D(uN,vP.xz*.9).y;c=mix(c,vec3(.075,.012,.26),smoothstep(.5+.2*n,1.,vE)*.8);c+=vec3(.50,.26,1.05)*smoothstep(.88+.08*n,1.,vE)*(.8+.2*sin(uT*3.+vV*12.));gl_FragColor=vec4(c,1.);${FIM}}`}));m.name='Fenda do chão · vazio';m.renderOrder=1;g.add(m);}
 // torrões erguidos na borda
 {const P=[],K=[],B=[],V=[];const tri=(a,b,d,cor,br,v)=>{P.push(...a,...b,...d);for(let i=0;i<3;i++){K.push(...cor);B.push(br[i]);V.push(v);}};
  const cor=()=>{const l=.7+R()*.55;return R()<.6?[.085*l,.055*l,.036*l]:[.115*l,.092*l,.078*l];};
  for(const L of [-1,1])for(let i=1;i<N;i++){if(R()<.22)continue;const q=C[i],f=Math.sin(PI*q.v),w=.045+R()*R()*.15,ki=q.m+L*(L<0?q.e:q.d),fo=.10+R()*.30*f,al=(.03+R()*R()*.36)*(.35+.65*f),li=q.l;
   const pt=(l,k,y)=>{const [x,z]=gira(l,k);return [x,h(x,z)+y,z];},t=R()*.05,a=pt(li-w,ki-L*.02,-.12),b=pt(li+w,ki-L*.02,-.12),pd=R()*.7,pe=R()*.7,d=pt(li-w*(1-pd)+(R()-.5)*.05,ki+L*(.01+R()*.06),al),e=pt(li+w*(1-pe)+(R()-.5)*.05,ki+L*(.02+R()*.07),al*(.25+R()*.85)),u=pt(li-w*(1+R()*.5),ki+L*fo,-.03),v=pt(li+w*(.7+R()*.6),ki+L*(fo+t),-.03),k=cor(),k2=k.map(v=>v*1.35);
   tri(a,b,d,k,[1,1,.5],q.v);tri(b,e,d,k,[1,.5,.5],q.v);tri(d,e,u,k2,[.25,.25,0],q.v);tri(e,v,u,k2,[.25,0,0],q.v);tri(a,d,u,k,[.8,.4,0],q.v);tri(b,v,e,k,[.8,0,.4],q.v);}
  for(let i=0;i<16;i++){const l=(R()-.5)*CL*1.0,k=(R()<.5?-1:1)*(.42+R()*.75),r=.03+R()*R()*.09,[x,z]=gira(l,k),y=h(x,z)+r*.5,q=[];for(let j=0;j<5;j++){const a=j/5*TAU+R();q.push([x+Math.cos(a)*r*(.8+R()*.5),y-r*.5,z+Math.sin(a)*r*(.8+R()*.5)]);}const topo=[x+(R()-.5)*r,y+r*(.6+R()*.6),z+(R()-.5)*r],k0=cor();for(let j=0;j<5;j++)tri(q[j],topo,q[(j+1)%5],k0.map(v=>v*(.8+R()*.5)),[.1,.1,.1],.5);}
  const G=geo({position:[P,3],aCor:[K,3],aB:[B,1],aV:[V,1]});G.computeVertexNormals();
  const m=new T.Mesh(G,new T.ShaderMaterial({name:'fenda chão torrões',uniforms:Object.assign({uDia:{value:1}},U),toneMapped:false,side:T.DoubleSide,vertexShader:'attribute vec3 aCor;attribute float aB,aV;uniform float uA;varying vec3 vC,vN;varying float vB;void main(){float d=abs(aV-.5)*1.1,k=smoothstep(d+.05,d+.45,uA);vec3 p=position;p.y-=(1.-k)*.45;vC=aCor;vN=normal;vB=aB*k;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);if(k<.01)gl_Position=vec4(2.,2.,2.,1.);}',
   fragmentShader:`uniform float uDia,uT;varying vec3 vC,vN;varying float vB;void main(){vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n;float l=.35+.95*max(0.,dot(n,normalize(vec3(.4,.8,.35))))*uDia;vec3 c=vC*l*mix(.35,1.,uDia);c+=vec3(.20,.065,.62)*vB*vB*(.55+.08*sin(uT*2.6));gl_FragColor=vec4(c,1.);${FIM}}`}));m.name='Fenda do chão · torrões';g.add(m);g.userData.torroes=m.material.uniforms;}
 // rachaduras finas que correm pela terra, e a terra queimada em volta
 {const P=[],X=[],S=[],I=[];let nv=0;const ramo=(l,k,a,len,w,s0,pr)=>{const n=Math.max(4,Math.round(len/.14)),G=[];let ax=a,q=s0;for(let i=0;i<=n;i++){const t=i/n;G.push([l,k,w*Math.pow(1-t,.7)+.003,q]);if(pr<2&&i>1&&i<n-1&&R()<.24)ramo(l,k,ax+(R()<.5?-1:1)*(.5+R()*.6),len*(1-t)*.55,w*(1-t)*.6,q,pr+1);const d=len/n;ax+=(R()-.5)*1.1;ax+=(a-ax)*.3;l+=Math.cos(ax)*d;k+=Math.sin(ax)*d;q+=d;}
   G.forEach((o,i)=>{const A=G[Math.max(0,i-1)],B=G[Math.min(n,i+1)],dx=B[0]-A[0],dy=B[1]-A[1],L=Math.hypot(dx,dy)||1;for(const e of [-1,1]){const [x,z]=gira(o[0]-dy/L*o[2]*e,o[1]+dx/L*o[2]*e);P.push(x,h(x,z)+.028,z);X.push(e);S.push(o[3]);nv++;}if(i)I.push(nv-4,nv-3,nv-2,nv-3,nv-1,nv-2);});};
  for(let i=2;i<N-1;i+=2){const q=C[i],L=i%4?1:-1;ramo(q.l,q.m+L*(L<0?q.e:q.d),L*PI/2+(R()-.5)*1.1,.5+R()*.9,.018+R()*.014,0,0);}ramo(C[0].l,C[0].m,PI,.9,.03,0,0);ramo(C[N].l,C[N].m,0,.9,.03,0,0);
  const m=new T.Mesh(geo({position:[P,3],aX:[X,1],aS:[S,1],i:I}),new T.ShaderMaterial({name:'fenda chão rachaduras',uniforms:U,transparent:true,depthWrite:false,toneMapped:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,vertexShader:'attribute float aX,aS;varying float vX,vS;void main(){vX=aX;vS=aS;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:`uniform float uT,uA;varying float vX,vS;void main(){if(vS>uA*1.7-.15)discard;float k=1.-smoothstep(.55,1.,abs(vX));vec3 c=mix(vec3(.006,.004,.009),vec3(.28,.10,.85),exp(-vS*3.2)*(.45+.2*sin(uT*2.1+vS*6.))*(1.-abs(vX)));gl_FragColor=vec4(c,k*.95*smoothstep(0.,.12,uA));${FIM}}`}));m.name='Fenda do chão · rachaduras';m.renderOrder=0;g.add(m);
  const r=2.5,n=14,PQ=[],UV=[],IQ=[];for(let i=0;i<=n;i++)for(let j=0;j<=n;j++){const u=i/n*2-1,v=j/n*2-1,[x,z]=gira(u*r,v*r*.8);PQ.push(x,h(x,z)+.02,z);UV.push(u,v);if(i<n&&j<n){const a=i*(n+1)+j;IQ.push(a,a+1,a+n+1,a+1,a+n+2,a+n+1);}}
  const q=new T.Mesh(geo({position:[PQ,3],aU:[UV,2],i:IQ}),new T.ShaderMaterial({name:'fenda chão queimado',uniforms:U,transparent:true,premultipliedAlpha:true,depthWrite:false,toneMapped:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,vertexShader:'attribute vec2 aU;varying vec2 u;void main(){u=aU;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:`precision highp float;uniform sampler2D uN;uniform float uT,uA;varying vec2 u;void main(){float n=texture2D(uN,u*.35).x,d=length(u*vec2(.85,1.25))+(n-.5)*.45,b=smoothstep(1.,.72,max(abs(u.x),abs(u.y))),a=(1.-smoothstep(.15,.85,d))*.62*uA*b,g=b*exp(-dot(u*vec2(1.3,3.2),u*vec2(1.3,3.2))*2.2)*(.8+.2*sin(uT*2.3));gl_FragColor=vec4(vec3(.004,.002,.008)*a+vec3(.115,.034,.33)*g*uA,a);${FIM}}`}));q.name='Fenda do chão · queimado';q.renderOrder=-1;g.add(q);}
 marca(g);g.visible=false;
 return {g,U,x:x0,z:z0,y:y0,ponto(k){const i=clamp(Math.round(k*N),2,N-2),q=C[i],[x,z]=gira(q.l,q.m);return [x0+x,z0+z];},solta(){g.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose();}});}};}

/* ---------- vida do jogador ---------- */
const css=document.createElement('style');css.textContent=`#arcVida{position:fixed;left:50%;top:calc(14px + env(safe-area-inset-top));transform:translateX(-50%);z-index:57;width:min(230px,38vw);opacity:0;transition:opacity .5s;pointer-events:none}
#arcVida.on{opacity:1}body.arc-menu-on #arcVida,body:not(.play-active) #arcVida,body.arc-menu-on #arcDor,body:not(.play-active) #arcDor{display:none}
#arcVida>i{display:block;position:relative;height:9px;border-radius:5px;background:rgba(26,31,44,.72);box-shadow:0 0 0 1.5px rgba(239,231,214,.75),0 1px 6px rgba(10,14,24,.5);overflow:hidden}
#arcVida>i>b,#arcVida>i>u{position:absolute;inset:0;transform-origin:0 50%;border-radius:5px}#arcVida>i>u{background:#fff3d8;transition:transform .55s .25s}#arcVida>i>b{background:linear-gradient(#a8ecb4,#5fc487);transition:transform .15s}#arcVida.baixa>i>b{background:linear-gradient(#ffb08c,#e2604c)}
#arcDor{position:fixed;inset:0;z-index:56;pointer-events:none;opacity:0;background:radial-gradient(ellipse at center,rgba(8,5,16,0) 46%,rgba(8,5,16,.62) 78%,rgba(5,3,10,.94) 100%)}
#arcQueda{position:fixed;inset:0;z-index:70;pointer-events:none;background:#05040a;opacity:0;transition:opacity .7s}#arcQueda.on{opacity:1}`;document.head.appendChild(css);
const barra=document.createElement('div');barra.id='arcVida';barra.innerHTML='<i><u></u><b></b></i>';const dor=document.createElement('div');dor.id='arcDor';const queda=document.createElement('div');queda.id='arcQueda';
(function p(){document.body?document.body.append(dor,barra,queda):requestAnimationFrame(p);})();
const VIDA=window.arcanoVida={max:REGRA.vida,hp:REGRA.vida,calmo:99,imune:0,caindo:false,
 fere(d,dx,dz){if(this.imune>0||this.caindo)return false;this.hp=Math.max(0,this.hp-d);this.imune=.75;this.calmo=0;dorK=1;empurra.x=dx*3.4;empurra.z=dz*3.4;pinta();if(this.hp<=0)cai();return true;},cura(n){this.hp=Math.min(this.max,this.hp+n);pinta();}};
let dorK=0,seguro=null;const empurra={x:0,z:0};
function pinta(){const k=VIDA.hp/VIDA.max,t='scaleX('+k+')',i=barra.firstChild;i.children[0].style.transform=i.children[1].style.transform=t;barra.classList.toggle('baixa',k<.35);barra.classList.toggle('on',k<1||VIDA.calmo<3);}
function cai(){VIDA.caindo=true;queda.classList.add('on');setTimeout(()=>{const p=A&&A.getGrassPlayer();if(p&&seguro){p.position.x=seguro.x;p.position.z=seguro.z;}for(const f of ativas)recolhe(f,true);VIDA.hp=VIDA.max;VIDA.calmo=99;VIDA.caindo=false;VIDA.imune=3;dorK=0;pinta();queda.classList.remove('on');if(window.arcanoUI&&window.arcanoUI.avisa)window.arcanoUI.avisa('Você acordou longe da fenda','As sombras voltaram para ela');},1100);}

/* ---------- sons (gerados na hora) ---------- */
const som=(()=>{let NB=null,ref=null,sai=null;const pronto=()=>{const q=window.arcanoAudio,ac=q&&q.ctx;if(!ac||!q.master||ac.state!=='running')return null;if(ref!==ac){ref=ac;NB=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate);const d=NB.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;sai=ac.createGain();sai.gain.value=.9;sai.connect(q.master);}return ac;};
 const ruido=(ac,t,dur,f0,f1,Qf,g,at,tipo)=>{const s=ac.createBufferSource(),b=ac.createBiquadFilter(),v=ac.createGain();s.buffer=NB;s.loop=true;b.type=tipo||'bandpass';b.Q.value=Qf;b.frequency.setValueAtTime(f0,t);b.frequency.exponentialRampToValueAtTime(f1,t+dur);v.gain.setValueAtTime(0,t);v.gain.linearRampToValueAtTime(g,t+at);v.gain.exponentialRampToValueAtTime(.0001,t+dur);s.connect(b);b.connect(v);v.connect(sai);s.start(t,Math.random());s.stop(t+dur+.05);};
 const tom=(ac,t,dur,f0,f1,g,at,tipo)=>{const o=ac.createOscillator(),v=ac.createGain();o.type=tipo||'sine';o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(f1,t+dur);v.gain.setValueAtTime(0,t);v.gain.linearRampToValueAtTime(g,t+at);v.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(v);v.connect(sai);o.start(t);o.stop(t+dur+.05);};
 const S={fenda(a,t,g){tom(a,t,1.9,46,31,.34*g,.1);ruido(a,t,1.7,140,70,.8,.55*g,.05,'lowpass');for(let i=0;i<7;i++)ruido(a,t+.06+i*.17+Math.random()*.08,.09,900+Math.random()*900,300,1.4,.20*g,.004);},
  surge(a,t,g){ruido(a,t,1.5,260,900,3.5,.16*g,.8);tom(a,t,1.5,88,132,.05*g,.6,'triangle');tom(a,t,1.5,93,141,.05*g,.6,'triangle');},arma(a,t,g){ruido(a,t,.55,500,1500,4,.13*g,.42);},garra(a,t,g){ruido(a,t,.24,2600,500,1.1,.30*g,.03);},
  junta(a,t,g){ruido(a,t,.85,180,620,5,.20*g,.7);tom(a,t,.85,60,120,.10*g,.7);},atira(a,t,g){ruido(a,t,.5,900,180,1,.30*g,.02);tom(a,t,.35,150,60,.16*g,.01);},bate(a,t,g){tom(a,t,.22,130,48,.42*g,.004);ruido(a,t,.3,700,160,.7,.30*g,.005,'lowpass');},
  fere(a,t,g){ruido(a,t,.45,1800,420,2.2,.22*g,.01);tom(a,t,.4,230,120,.05*g,.01,'triangle');},some(a,t,g){ruido(a,t,1.5,1100,190,2.6,.22*g,.12);tom(a,t,1.4,190,62,.07*g,.1,'triangle');}};
 return (n,d)=>{try{const ac=pronto();if(ac&&!window.arcanoPausa)S[n](ac,ac.currentTime+.01,1/(1+(d||0)*.10));}catch(e){}};})();

/* ---------- fendas ativas e sombras ---------- */
let A=null,FU=null,M3=null,tempo=0,vezGolpe=0,vezBola=0,pedindo=false;const ativas=[],bolas=[],locais=LUGARES.map(l=>({x:l[0],z:l[1],ry:l[2],n:l[3],espera:0,armado:true}));
const chao=(x,z)=>window.arcanoChaoPes?window.arcanoChaoPes(x,z):0,livre=(x0,z0,x,z)=>{const O=window.arcanoObstacles,R=window.arcanoRiverProfile;if(O&&O.blocked&&O.blocked(x0,z0,x,z))return false;if(Math.abs(chao(x,z)-chao(x0,z0))>.6)return false;return !(R&&R.depthAt&&R.depthAt(x,z)>.25);};
const todas=()=>{const r=[];for(const f of ativas)for(const e of f.vivas)if(e.st!=='some')r.push(e);return r;};
async function abre(L){if(pedindo||L.ativa)return;pedindo=true;try{const b=new URL('./',document.baseURI).href;M3=M3||await carrega(b+'assets/inimigos/sombra.glb?v=1');}catch(e){console.warn('[Sombras] modelo:',e);L.espera=30;return;}finally{pedindo=false;}
 const F=fenda(L.x,L.z,L.ry,chao,1+Math.floor(Math.random()*999));F.L=L;F.t=0;F.vivas=[];F.falta=L.n;F.prox=1.25;F.fim=false;F.g.visible=true;L.ativa=F;ativas.push(F);A.scene.add(F.g);const p=A.getGrassPlayer();if(p)seguro=refugio(L,p.position);som('fenda',p?Math.hypot(p.position.x-L.x,p.position.z-L.z):9);}
function refugio(L,p){let a=Math.atan2(p.x-L.x,p.z-L.z);for(const r of [24,20,16])for(const d of [0,.4,-.4,.8,-.8]){const x=L.x+Math.sin(a+d)*r,z=L.z+Math.cos(a+d)*r;if(livre(x,z,x+.1,z)&&Math.abs(chao(x,z)-chao(p.x,p.z))<4)return {x,z};}return {x:p.x,z:p.z};}
function nasce(F){const i=F.L.n-F.falta,[x,z]=F.ponto(.5+(i-(F.L.n-1)/2)*.24);const c=corpo(M3),p=A.getGrassPlayer(),h=p?Math.atan2(p.position.x-x,p.position.z-z):0;
 const e={F,c,x,z,y:chao(x,z),h,st:'sobe',t:0,hp:REGRA.sombra,vx:0,vz:0,pisca:rr(2,5),bolaEm:rr(1.5,4),lado:Math.random()<.5?-1:1,alvoL:V(),alvoR:V(),maoL:V(),maoR:V(),k:0,mao:Math.random()<.5?'L':'R',fu:0,abre:0,fer:0,torce:0,incl:0,px:0,pz:0};
 F.falta--;F.vivas.push(e);A.scene.add(c.raiz,c.fumo,c.olhos);c.toca('float',1,.01);for(let k=0;k<10;k++)FU.solta(x+rr(-.4,.4),e.y+.05,z+rr(-.4,.4),{vy:rr(.4,1.1),r:.2,cr:.5,v:rr(.6,1.2)});som('surge',p?Math.hypot(p.position.x-x,p.position.z-z):9);}
function recolhe(F,ja){F.fim=true;F.falta=0;F.L.espera=ja?25:12;F.L.armado=false;for(const e of F.vivas)if(e.st!=='some')muda(e,'volta');}
const muda=(e,st)=>{e.st=st;e.t=0;e.fez=false;if(e.bola&&st!=='bola'){A.scene.remove(e.bola.m);e.bola.m.material.dispose();e.bola=null;}};
function acerta(e,d,ox,oz){if(e.st==='some'||e.st==='sobe'&&e.t<.5)return;e.hp-=d;e.fer=1;const a=Math.atan2(e.x-ox,e.z-oz);e.px=Math.sin(a)*4.2;e.pz=Math.cos(a)*4.2;const D=dist(e);FU.estoura(e.x,e.y+1.15,e.z,9,1);if(e.hp<=0){muda(e,'some');som('some',D);FU.estoura(e.x,e.y+1,e.z,14,1.5);}else{muda(e,'tonta');som('fere',D);}}
const dist=e=>{const p=A.getGrassPlayer();return p?Math.hypot(p.position.x-e.x,p.position.z-e.z):99;};
function some(e){A.scene.remove(e.c.raiz,e.c.fumo,e.c.olhos);if(e.bola){A.scene.remove(e.bola.m);e.bola.m.material.dispose();}e.c.solta();const k=e.F.vivas.indexOf(e);if(k>=0)e.F.vivas.splice(k,1);}

const FR=V(),LA=V(),CIMA=new T.Vector3(0,1,0),FORA=V(),TM=V();
function anda(e,vx,vz,dt){const nx=e.x+vx*dt,nz=e.z+vz*dt;if(livre(e.x,e.z,nx,nz)){e.x=nx;e.z=nz;}else if(livre(e.x,e.z,nx,e.z))e.x=nx;else if(livre(e.x,e.z,e.x,nz))e.z=nz;else e.lado*=-1;}
function pensa(e,p,dt,noite){
 e.t+=dt;const dx=p.position.x-e.x,dz=p.position.z-e.z,d=Math.hypot(dx,dz)||.01,ax=dx/d,az=dz/d;let vx=0,vz=0,quer=Math.atan2(dx,dz),giro=5,fu=0,ab=1,k=0,vel=9,tor=0,inc=0,anim='idle',ts=1,desce=0;const G=e.mao==='L'?1:-1;
 const poe=(q,l,u,f)=>q.set(l,u,f),L=e.alvoL,R=e.alvoR;e.bolaEm-=dt;
 switch(e.st){
 case 'sobe':{const s=clamp(e.t/1.9,0,1);desce=1.95*(1-suave(s));k=1-passo(.55,1,s);const bx=.44;poe(L,bx,.10+desce*0+.12*passo(.0,.25,s),.10);poe(R,-bx,.10+.12*passo(.1,.35,s),.10);ab=passo(.12,.3,s);anim='float';inc=.25*(1-s);if(Math.random()<dt*16)FU.solta(e.x+rr(-.3,.3),e.y,e.z+rr(-.3,.3),{vy:rr(.3,.9),r:.14,cr:.35,v:.9});if(s>=1)muda(e,'caca');vel=30;break;}
 case 'caca':{ // chega, cerca, escolhe o ataque
  const outra=todas().filter(o=>o!==e);let sx=0,sz=0;for(const o of outra){const q=Math.hypot(e.x-o.x,e.z-o.z)||.01;if(q<1.7){sx+=(e.x-o.x)/q*(1.7-q);sz+=(e.z-o.z)/q*(1.7-q);}}
  const podeG=vezGolpe<=0,longe=podeG?1.45:3.4;let v=0;if(d>longe+.2)v=d>5?2.75:1.75;else if(d<longe-.6)v=-1.1;
  const roda=(d<6&&!(podeG&&d<3))?.75*e.lado:0;vx=ax*v+az*roda+sx*1.6;vz=az*v-ax*roda+sz*1.6;const m=Math.hypot(vx,vz);if(m>2.2){anim='run';ts=m/3.9;inc=.16;}else if(m>.25){anim='walk';ts=clamp(m/.95,.7,2.1)*(v<0?-1:1);}
  if(Math.random()<dt*.25)e.lado*=-1;
  if(podeG&&d<1.75&&e.t>.35){vezGolpe=1.7;e.mao=Math.random()<.5?'L':'R';muda(e,'golpe');som('arma',d);}
  else if(vezBola<=0&&e.bolaEm<=0&&d>3.6&&d<13&&e.t>.5){vezBola=2.3;e.bolaEm=rr(4,7);muda(e,'bola');som('junta',d);}
  break;}
 case 'golpe':{const t=e.t,arma=.62,bate=.80;fu=passo(.05,.4,t)*(1-passo(1.0,1.5,t));giro=t<arma?6:.5;
  if(t<arma){k=passo(0,.3,t);const u=passo(0,.5,t);poe(G>0?L:R,G*(.62-.05*u),1.35+.70*u,.15-.42*u);poe(G>0?R:L,-G*.30,1.12,.48);tor=-.55*G*u;inc=-.12*u;}
  else{const u=clamp((t-arma)/(bate-arma),0,1),r=passo(1.0,1.45,t);k=1-r;vel=34;poe(G>0?L:R,G*(.55-.75*u),2.0-1.25*u,-.15+1.15*Math.sin(u*1.7));poe(G>0?R:L,-G*.5,.95,-.15);tor=(-.55+1.15*u)*G*(1-r);inc=.42*u*(1-r);if(u<1){vx=ax*4.2*(d>.9?1:0);vz=az*4.2*(d>.9?1:0);}
   if(!e.fez&&t>bate-.06){e.fez=true;som('garra',d);const c=Math.cos(Math.atan2(dx,dz)-e.h),dy=Math.abs(p.position.y-e.y);if(d<1.65&&c>.35&&dy<1.4){if(VIDA.fere(REGRA.golpe,ax,az)){som('bate',0);FU.estoura(p.position.x,p.position.y+1.05,p.position.z,8,.9);}}}
   if(u<1||t<bate+.1){e.c.pos('Hand_'+e.mao,TM);FU.solta(TM.x,TM.y,TM.z,{r:.12,cr:.22,v:.42,vy:.1});}}
  if(t>1.5){muda(e,'caca');e.t=-.3;}break;}
 case 'bola':{const t=e.t,arma=.95;fu=.75*passo(.1,.7,t)*(1-passo(1.1,1.5,t));giro=t<arma?7:1;
  if(t<arma){k=passo(0,.35,t);const u=passo(0,.8,t);poe(L,.27-.04*u,1.28+.12*u,.46-.12*passo(.7,.95,t));poe(R,-.27+.04*u,1.28+.12*u,.46-.12*passo(.7,.95,t));inc=-.14*passo(.6,.95,t);
   if(!e.bola){e.bola=bolaMesh();A.scene.add(e.bola.m);}const b=e.bola.m;e.c.pos('Hand_L',b.position);e.c.pos('Hand_R',TM);b.position.add(TM).multiplyScalar(.5).addScaledVector(FR,.14);b.scale.setScalar(.04+.34*u);b.quaternion.copy(A.getMainCamera().quaternion);e.bola.U.uT.value=tempo;
   if(Math.random()<dt*26){const a=Math.random()*TAU,r=.75;FU.solta(b.position.x+Math.cos(a)*r,b.position.y+rr(-.5,.5),b.position.z+Math.sin(a)*r,{vx:-Math.cos(a)*2,vz:-Math.sin(a)*2,vy:0,r:.08,cr:.02,v:.38});}}
  else{const u=clamp((t-arma)/.16,0,1),r=passo(1.25,1.6,t);k=1-r;vel=30;poe(L,.20,1.34,.42+.50*u);poe(R,-.20,1.34,.42+.50*u);inc=.28*u*(1-r);
   if(!e.fez&&e.bola){e.fez=true;const b=e.bola;e.bola=null;const o=b.m.position,ty=p.position.y+1.0,qx=p.position.x+(e.jvx||0)*.25-o.x,qy=ty-o.y,qz=p.position.z+(e.jvz||0)*.25-o.z,l=Math.hypot(qx,qy,qz)||1,v=7.2;bolas.push({b,vx:qx/l*v,vy:qy/l*v,vz:qz/l*v,t:0});som('atira',d);}}
  if(t>1.65)muda(e,'caca');break;}
 case 'tonta':{k=.85*(1-passo(.35,.6,e.t));poe(L,.62,1.15,-.35);poe(R,-.62,1.15,-.35);inc=-.45*(1-passo(.2,.6,e.t));ab=.35+.65*passo(.3,.55,e.t);vel=20;giro=0;if(e.t>.6)muda(e,'caca');break;}
 case 'volta':case 'some':ab=e.st==='some'?1-passo(.35,.8,e.t):1-passo(.6,1.1,e.t);giro=0;k=e.st==='some'?.6:0;poe(L,.55,1.5,-.1);poe(R,-.55,1.5,-.1);inc=e.st==='some'?-.3:0;break;
 }
 vx+=e.px;vz+=e.pz;const am=Math.exp(-dt*6);e.px*=am;e.pz*=am;const f=Math.min(1,dt*(e.st==='golpe'||e.fer>.8?16:5));e.vx+=(vx-e.vx)*f;e.vz+=(vz-e.vz)*f;if(e.st!=='sobe')anda(e,e.vx,e.vz,dt);
 const dh=Math.atan2(Math.sin(quer-e.h),Math.cos(quer-e.h));e.h+=dh*Math.min(1,dt*giro);const cy=chao(e.x,e.z);e.y+=(cy-e.y)*Math.min(1,dt*10);
 const m=1-Math.exp(-dt*vel);e.maoL.lerp(L,m);e.maoR.lerp(R,m);e.k+=(k-e.k)*(1-Math.exp(-dt*14));e.torce+=(tor-e.torce)*m;e.incl+=(inc-e.incl)*(1-Math.exp(-dt*Math.max(vel,12)));e.fu+=(fu-e.fu)*Math.min(1,dt*12);e.fer=Math.max(0,e.fer-dt*2.6);
 e.pisca-=dt;const pis=e.pisca<.16?Math.abs(e.pisca-.08)/.08:1;if(e.pisca<0)e.pisca=rr(2.5,6);e.abre+=(ab-e.abre)*Math.min(1,dt*14);
 // ---- veste a pose ----
 const c=e.c;c.toca(anim,ts,.22);c.raiz.position.set(e.x,e.y-desce,e.z);c.raiz.rotation.y=e.h;c.mx.update(dt);c.raiz.updateMatrixWorld(true);FR.set(Math.sin(e.h),0,Math.cos(e.h));LA.set(Math.cos(e.h),0,-Math.sin(e.h));
 if(Math.abs(e.torce)>.01)c.gira('Spine',CIMA,e.torce);if(Math.abs(e.incl)>.01)c.gira('Spine',LA,e.incl);
 for(const q of ['L','R']){const o=q==='L'?e.maoL:e.maoR,s=q==='L'?1:-1;TM.set(e.x,e.y+(e.st==='sobe'?0:-desce),e.z).addScaledVector(LA,o.x).addScaledVector(FR,o.z);TM.y+=o.y;FORA.copy(LA).multiplyScalar(s).addScaledVector(FR,-.4);FORA.y=e.st==='sobe'?.6:-.35;c.mao(q,TM,FORA.normalize(),e.k);}
 const U=c.U;U.uT.value=tempo;U.uChao.value=e.y;U.uNoite.value=noite;U.uFuria.value=e.fu;U.uFer.value=e.fer;U.uVel.value.set(e.vx,0,e.vz);U.uM.value=e.st==='some'?clamp(e.t/1.25,0,1):e.st==='volta'?clamp((e.t-.2)/1.3,0,1):0;c.O.uAbre.value=e.abre*pis;c.O.uOlho.value=1+e.fu*.35;
 const cam=A.getMainCamera();c.veFumo(cam,e.y);c.veOlhos(cam,e.h);
 // a fumaça larga pedaços pelo caminho
 if(Math.random()<dt*(5+Math.hypot(e.vx,e.vz)*4)){const n=['Head','Chest','Hand_L','Hand_R','Shin_L','Shin_R','Hips'][Math.random()*7|0];c.pos(n,TM);if(TM.y>e.y)FU.solta(TM.x+rr(-.08,.08),TM.y,TM.z+rr(-.08,.08),{vx:-e.vx*.12,vz:-e.vz*.12,vy:rr(.2,.5),r:.09,cr:.24,a:.62,v:rr(.6,1.1)});}
 if((e.st==='some'&&e.t>1.3)||(e.st==='volta'&&e.t>1.6)||d>60)some(e);}

function andaBolas(p,dt){for(let i=bolas.length-1;i>=0;i--){const q=bolas[i],o=q.b.m.position,ox=o.x,oz=o.z;q.t+=dt;o.x+=q.vx*dt;o.y+=q.vy*dt;o.z+=q.vz*dt;q.b.m.quaternion.copy(A.getMainCamera().quaternion);q.b.U.uT.value=tempo;q.b.m.scale.setScalar(.38+.03*Math.sin(tempo*17));
  q.s=(q.s||0)+dt;while(q.s>.028){q.s-=.028;FU.solta(o.x+rr(-.07,.07),o.y+rr(-.07,.07),o.z+rr(-.07,.07),{vx:q.vx*.08,vz:q.vz*.08,vy:.15,r:.20,cr:.12,a:.85,v:.55});}
  let fim=q.t>2.6||o.y<chao(o.x,o.z)+.10;const O=window.arcanoObstacles;if(!fim&&q.t>.12&&O&&O.blocked&&O.blocked(ox,oz,o.x,o.z)&&Math.hypot(o.x-p.position.x,o.z-p.position.z)>.6)fim=true;
  const dx=p.position.x-o.x,dz=p.position.z-o.z,dy=o.y-p.position.y;if(!fim&&Math.hypot(dx,dz)<.52&&dy>-.1&&dy<1.95){const l=Math.hypot(q.vx,q.vz)||1;if(VIDA.fere(REGRA.bola,q.vx/l,q.vz/l))som('bate',0);fim=true;}
  if(fim){FU.estoura(o.x,o.y,o.z,16,1.35);som('bate',Math.hypot(dx,dz)+3);A.scene.remove(q.b.m);q.b.m.material.dispose();bolas.splice(i,1);}}}

// as magias do jogador acertam (mesmas medidas usadas nos cervos), e a mira ajuda quem está quase na direção certa
const DANO=[45,65,50],RAIO=[1.25,1.9,1.5],PASSO=[18,11,15];
addEventListener('arcano-magia',ev=>{const m=ev.detail;if(!m)return;const o=m.origin,v=m.direction,len=(m.len||10)+(m.slot===1?1.5:0);for(const e of todas()){const wx=e.x-o.x,wy=e.y+1.05-o.y,wz=e.z-o.z,t=clamp(wx*v.x+wy*v.y+wz*v.z,0,len),falta=Math.hypot(wx-v.x*t,(wy-v.y*t)*.6,wz-v.z*t),r=RAIO[m.slot]*(m.slot===1?.5+t/len:1)+.3;if(falta<r)setTimeout(()=>acerta(e,DANO[m.slot],o.x,o.z),t/PASSO[m.slot]*1000);}});
window.arcanoMira=(x,z,h)=>{let b=null,mv=1.15;for(const e of todas()){const d=Math.hypot(e.x-x,e.z-z);if(d>12)continue;const a=Math.atan2(e.x-x,e.z-z),q=Math.abs(Math.atan2(Math.sin(a-h),Math.cos(a-h)))+d*.03;if(q<mv){mv=q;b=a;}}return b;};

let antX=null,antZ=null;
function quadro(dt){const p=A.getGrassPlayer&&A.getGrassPlayer();if(!p)return;tempo=(tempo+dt)%3000;vezGolpe-=dt;vezBola-=dt;const X=p.position.x,Z=p.position.z,hora=window.arcanoGetHour?window.arcanoGetHour():12,noite=1-passo(5,7.5,hora)*(1-passo(17.5,19.5,hora));
 const jvx=antX==null?0:clamp((X-antX)/dt,-5,5),jvz=antX==null?0:clamp((Z-antZ)/dt,-5,5);antX=X;antZ=Z;
 // vida: volta sozinha depois de 6 s sem apanhar
 VIDA.imune=Math.max(0,VIDA.imune-dt);VIDA.calmo+=dt;if(VIDA.hp<VIDA.max&&VIDA.calmo>6&&!VIDA.caindo){VIDA.hp=Math.min(VIDA.max,VIDA.hp+14*dt);pinta();}else if(VIDA.hp>=VIDA.max&&barra.classList.contains('on')&&VIDA.calmo>3)pinta();
 dorK=Math.max(0,dorK-dt*1.5);dor.style.opacity=Math.max(dorK*.95,VIDA.hp<VIDA.max*.35?.42:0).toFixed(3);
 if(Math.abs(empurra.x)+Math.abs(empurra.z)>.05){const nx=X+empurra.x*dt,nz=Z+empurra.z*dt;if(livre(X,Z,nx,nz)){p.position.x=nx;p.position.z=nz;}const a=Math.exp(-dt*7);empurra.x*=a;empurra.z*=a;}
 if(MODO==='perto'&&!locais.teste&&tempo>1){for(const g of [0,.5,-.5,1,-1,2,3]){const a=p.heading+g,x=X+Math.sin(a)*8,z=Z+Math.cos(a)*8;if(livre(X+Math.sin(a)*7,Z+Math.cos(a)*7,x,z)&&Math.abs(chao(x,z)-p.position.y)<1.5){locais.teste=true;locais.push({x,z,ry:a+PI/2,n:3,espera:0,armado:true});break;}}}
 for(const L of locais){L.espera=Math.max(0,L.espera-dt);if(L.ativa)continue;const d=Math.hypot(X-L.x,Z-L.z);if(d>REGRA.abre+6)L.armado=true;if(L.armado&&!L.espera&&d<REGRA.abre&&!p.swimming&&!VIDA.caindo&&!ativas.length&&Math.abs(chao(L.x,L.z)-p.position.y)<4)abre(L);}
 for(let i=ativas.length-1;i>=0;i--){const F=ativas[i];F.t+=dt;F.U.uT.value=tempo;F.g.userData.torroes.uDia.value=1-.72*noite;const d=Math.hypot(X-F.x,Z-F.z);
  if(!F.fim){F.U.uA.value=Math.min(1,F.t/1.3);F.prox-=dt;if(F.falta>0&&F.prox<=0){nasce(F);F.prox=1.15;}if(F.falta<=0&&!F.vivas.length){F.fim=true;F.L.espera=REGRA.volta;F.L.armado=false;F.tf=.6;}else if(d>REGRA.foge)recolhe(F);}
  else if(!F.vivas.length){F.tf=(F.tf==null?.3:F.tf)-dt;if(F.tf<0)F.U.uA.value=Math.max(0,F.U.uA.value-dt/1.5);if(F.U.uA.value<=0){A.scene.remove(F.g);F.solta();F.L.ativa=null;ativas.splice(i,1);continue;}}
  if(F.U.uA.value>.5&&Math.random()<dt*9){const [x,z]=F.ponto(Math.random());FU.solta(x,F.y+chao(x,z)-F.y+.02,z,{vy:rr(.25,.7),vx:rr(-.15,.15),vz:rr(-.15,.15),r:rr(.10,.2),cr:.42,a:.6,v:rr(.9,1.7)});}
  for(const e of F.vivas.slice()){e.jvx=jvx;e.jvz=jvz;pensa(e,p,dt,noite);}}
 andaBolas(p,dt);FU.anda(dt,tempo);}
function instala(){A=window.arcanoWaterV1226;if(!A||!A.scene||!window.arcanoChaoPes||!A.getMainCamera){setTimeout(instala,900);return;}FU=baforadas(170);A.scene.add(FU.m);let ant=performance.now();
 (function laco(t){requestAnimationFrame(laco);const dt=Math.min(.05,((t||performance.now())-ant)/1000);ant=t||performance.now();if(dt<=0||document.hidden||window.arcanoPausa)return;quadro(dt);})();}
instala();
window.arcanoSombras={ativas,bolas,locais,todas,abre,acerta,quadro,carrega,corpo,bolaMesh,baforadas,fenda,REGRA,LUGARES};
})();
