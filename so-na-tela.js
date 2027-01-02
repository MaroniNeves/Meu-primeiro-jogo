/* Só desenha o que aparece na tela (site v107).
   O Three.js corta por OBJETO: uma floresta de 5 mil árvores é um objeto só e era desenhada inteira se uma folha aparecesse.
   Aqui o corte é por INSTÂNCIA (cada árvore, tufo, pedra, flor):
   - Cada malha instanciada grande vira "fonte" (os outros módulos continuam mexendo nela normalmente) e ganha uma "vista":
     a mesma geometria e o mesmo material, com só as instâncias dentro do campo de visão, copiadas por blocos do chão.
   - A lista só é refeita quando a câmera gira ~3,5° ou anda ~1 m (a margem cobre o meio do caminho: nada some na borda).
   - No reflexo da água entram só as que o espelho alcança e que estão acima da água.
   - O que daria menos de ~0,7 pixel na tela não é desenhado.
   - Lugares escondidos atrás de paredes (vilas do outro lado da muralha, móveis dentro de casas fechadas): a placa de vídeo
     responde se algum pixel da caixa do lugar aparece; se não aparece, ele não é desenhado (e a pergunta continua a cada quadro).
   - Bichinhos em bando (moscas, vaga-lumes, peixes): o bando só é desenhado se algum deles está na tela com tamanho visível.
   Site v138 — o que está atrás de algo não é desenhado, perto ou longe:
   - quem está escondido some da tela mas continua no mapa de sombras (antes só valia a mais de 100 m, por causa da sombra);
   - árvores, pedras, grama e flores (instâncias) também são perguntadas, por setores de 24 m do chão;
   - sem nenhum pedaço de água aparecendo, não há reflexo, nem peixes, nem pedras do fundo.
   ?semcorte=1 desliga tudo; ?oclusao=0 desliga só a parte da v138. window.arcanoCorte traz os números. */
(function(){
'use strict';
const T=window.THREE;if(!T||/[?&]semcorte=1/.test(location.search))return;
const GIRO=.075,ANDA=1.1,SOMBRA=100,SETOR=24,SET=!/[?&]oclusao=0/.test(location.search);let naSombra=false,OCL=!/[?&]oclusao=0/.test(location.search);const some=()=>naSombra;   // some da tela, não da sombra
const recs=new Map(),olho=new WeakMap();let nT=0,nV=0,refeitas=0,ligado=true;
const m4=new T.Matrix4(),cSph=new T.Sphere(),fr=new T.Frustum(),pv=new T.Matrix4(),ult={p:new T.Vector3(1e9,0,0),d:new T.Vector3(),fov:0,asp:0,y:0,esp:false,far:0,h:0},dir=new T.Vector3();
const tri=g=>(g.index?g.index.count:g.attributes.position?g.attributes.position.count:0)/3;
const temAtr=g=>{for(const k in g.attributes)if(g.attributes[k].isInstancedBufferAttribute)return true;return false;};
const visivel=o=>{for(let q=o;q;q=q.parent)if(!q.visible)return false;return true;};

function monta(rec){   // ordena as instâncias por bloco de chão e guarda a esfera de cada bloco
 const s=rec.s,n=s.count,A=s.instanceMatrix.array,g=s.geometry;rec.v=s.instanceMatrix.version;rec.n=n;rec.cv=s.instanceColor?s.instanceColor.version:-1;rec.geo=g;rec.suja=true;
 if(!g.boundingSphere)g.computeBoundingSphere();const bc=g.boundingSphere.center,br=g.boundingSphere.radius;s.updateWorldMatrix(true,false);const W=s.matrixWorld.elements,id=s.matrixWorld.equals(m4.identity());rec.id=id;
 const cx=new Float32Array(n),cy=new Float32Array(n),cz=new Float32Array(n),cr=new Float32Array(n),K=new Map();let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;
 for(let i=0;i<n;i++){const o=i*16,a=A[o],b=A[o+1],c=A[o+2],d=A[o+4],e=A[o+5],f=A[o+6],h=A[o+8],j=A[o+9],k=A[o+10];
  let x=a*bc.x+d*bc.y+h*bc.z+A[o+12],y=b*bc.x+e*bc.y+j*bc.z+A[o+13],z=c*bc.x+f*bc.y+k*bc.z+A[o+14],r=br*Math.sqrt(Math.max(a*a+b*b+c*c,d*d+e*e+f*f,h*h+j*j+k*k));
  if(!id){const X=x,Y=y,Z=z;x=W[0]*X+W[4]*Y+W[8]*Z+W[12];y=W[1]*X+W[5]*Y+W[9]*Z+W[13];z=W[2]*X+W[6]*Y+W[10]*Z+W[14];r*=Math.sqrt(Math.max(W[0]*W[0]+W[1]*W[1]+W[2]*W[2],W[4]*W[4]+W[5]*W[5]+W[6]*W[6],W[8]*W[8]+W[9]*W[9]+W[10]*W[10]));}
  cx[i]=x;cy[i]=y;cz[i]=z;cr[i]=r;if(r>1e-5){if(x<x0)x0=x;if(x>x1)x1=x;if(z<z0)z0=z;if(z>z1)z1=z;}}
 const lado=Math.max(x1-x0,z1-z0,1),G=Math.min(22,Math.max(5.5,lado/8));
 for(let i=0;i<n;i++){if(cr[i]<=1e-5)continue;const k=Math.floor(cx[i]/G)*100003+Math.floor(cz[i]/G);let l=K.get(k);if(!l)K.set(k,l=[]);l.push(i);}   // escala zero: some de vez
 const M=rec.M=new Float32Array(n*16),C=rec.C=s.instanceColor?new Float32Array(n*3):null,CA=C&&s.instanceColor.array;rec.cel=new Float32Array(K.size*7);if(rec.set)for(const S of rec.set)if(S)S.recs.delete(rec);rec.set=[];let p=0,q=0,rm=0;
 for(const l of K.values()){let ax=1e9,bx=-1e9,ay=1e9,by=-1e9,az=1e9,bz=-1e9,mr=0;const a=p;for(const i of l){const r=cr[i];if(cx[i]<ax)ax=cx[i];if(cx[i]>bx)bx=cx[i];if(cy[i]<ay)ay=cy[i];if(cy[i]>by)by=cy[i];if(cz[i]<az)az=cz[i];if(cz[i]>bz)bz=cz[i];if(r>mr)mr=r;
   M.set(A.subarray(i*16,i*16+16),p*16);if(C)C.set(CA.subarray(i*3,i*3+3),p*3);p++;}
  const E=rec.cel;E[q++]=(ax+bx)/2;E[q++]=(ay+by)/2;E[q++]=(az+bz)/2;E[q++]=Math.hypot(bx-ax,by-ay,bz-az)/2+mr+.35;E[q++]=mr;E[q++]=a;E[q++]=p;if(mr>rm)rm=mr;rec.set.push(SET?setor(rec,(ax+bx)/2,(az+bz)/2,mr,ax-mr,ay-mr,az-mr,bx+mr,by+mr,bz+mr):null);}
 rec.tot=p;
 if(!rec.vista||rec.cap<p||rec.vista.geometry!==g||!!rec.vista.instanceColor!==!!C){if(rec.vista){grupo.remove(rec.vista);rec.vista.dispose();}
  rec.cap=Math.max(16,Math.ceil(p*1.15));const v=rec.vista=new T.InstancedMesh(g,s.material,rec.cap);v.name='Na tela · '+(s.name||'instâncias');v.instanceMatrix.setUsage(T.DynamicDrawUsage);if(C){v.instanceColor=new T.InstancedBufferAttribute(new Float32Array(rec.cap*3),3);v.instanceColor.setUsage(T.DynamicDrawUsage);}
  v.frustumCulled=false;v.matrixAutoUpdate=false;v.matrixWorldAutoUpdate=false;v.userData.vistaDe=s;v.userData.semCorte=true;v.userData.semContorno=true;v.raycast=()=>{};grupo.add(v);}
 // site v132: instâncias que ocupam poucos pixels usam uma versão com menos triângulos da mesma pedra/peça (longe-simples.js)
 if(rec.leveDe!==g){rec.leveDe=g;rec.gl=LEVE&&tri(g)>=60&&!s.castShadow&&window.arcanoSimples&&window.arcanoSimples.ligado?window.arcanoSimples.leve(g,.5):null;if(rec.gl&&tri(rec.gl)>tri(g)*.6)rec.gl=null;rec.pxl=/fundo|Musgo/.test(s.name)?17:9;}
 if(rec.v2&&(!rec.gl||rec.v2.geometry!==rec.gl||rec.cap2<rec.cap||!!rec.v2.instanceColor!==!!C)){grupo.remove(rec.v2);rec.v2.dispose();rec.v2=null;}
 if(rec.gl&&!rec.v2){rec.cap2=rec.cap;const v=rec.v2=new T.InstancedMesh(rec.gl,s.material,rec.cap);v.name='Na tela · leve · '+(s.name||'instâncias');v.instanceMatrix.setUsage(T.DynamicDrawUsage);if(C){v.instanceColor=new T.InstancedBufferAttribute(new Float32Array(rec.cap*3),3);v.instanceColor.setUsage(T.DynamicDrawUsage);}
  v.frustumCulled=false;v.matrixAutoUpdate=false;v.matrixWorldAutoUpdate=false;v.userData.vistaDe=s;v.userData.semCorte=true;v.userData.semContorno=true;v.userData.semLonge=true;v.raycast=()=>{};grupo.add(v);}
 rec.nE2=rec.nA2=0;if(rec.v2){rec.v2.matrix.copy(s.matrixWorld);rec.v2.matrixWorld.copy(s.matrixWorld);}
 rec.vista.matrix.copy(s.matrixWorld);rec.vista.matrixWorld.copy(s.matrixWorld);}
const LEVE=!/[?&]longe=0/.test(location.search); // rec.pxl: diâmetro na tela, em pixels, abaixo do qual entra a versão leve (debaixo d'água pode ser maior)
function larga(rec,vai){recs.delete(rec.s);if(rec.set)for(const S of rec.set)if(S)S.recs.delete(rec);if(rec.vista){grupo.remove(rec.vista);rec.vista.dispose();}if(rec.v2){grupo.remove(rec.v2);rec.v2.dispose();}delete rec.s.layers.test;if(vai)rec.s.userData.semCorte=true;}

/* ---------- setores de chão: uma pergunta de oclusão por bloco de 24 m (baixo: pedras, plantas; alto: árvores) ---------- */
const setores=new Map();
function setor(rec,x,z,mr,x0,y0,z0,x1,y1,z1){const n=rec.s.name||'',k=Math.floor(x/SETOR)+','+Math.floor(z/SETOR)+(mr<2.2?'b':'a')+(/fundo|Pedras do leito/i.test(n)?'f':/Paredão/.test(n)?'p':'');let S=setores.get(k);
 if(!S){setores.set(k,S={b:new T.Box3(),recs:new Set(),ve:true,q:null,voa:false,zeros:0,novo:true,muda(){for(const r of this.recs)r.suja=true;}});}
 v0.set(x0-.4,y0-.3,z0-.4);if(!S.b.containsPoint(v0)){S.b.expandByPoint(v0);S.novo=true;}v0.set(x1+.4,y1+.3,z1+.4);if(!S.b.containsPoint(v0)){S.b.expandByPoint(v0);S.novo=true;}S.recs.add(rec);return S;}
const v0=new T.Vector3();
function escolhe(rec,cam,esp,yE,pxm){   // [0,nE) = espelho (e também tela) · [0,nA) = tudo da tela
 const E=rec.cel,P=fr.planes,cp=cam.position,far=cam.far,sm=rec.s.castShadow,M=rec.M,C=rec.C,D=rec.vista.instanceMatrix.array,DC=C&&rec.vista.instanceColor.array;let n=0;
 const passa=(x,y,z,r,d)=>{const f=r+ANDA+d*GIRO;for(let k=0;k<4;k++){const p=P[k];if(p.normal.x*x+p.normal.y*y+p.normal.z*z+p.constant<-f)return false;}return true;};
 const copia=(a,b)=>{D.set(M.subarray(a*16,b*16),n*16);if(C)DC.set(C.subarray(a*3,b*3),n*3);n+=b-a;};const resto=[],perto2=[],longe2=[];const v2=rec.v2;
 for(let q=0;q<E.length;q+=7){const x=E[q],y=E[q+1],z=E[q+2],r=E[q+3],a=E[q+5],b=E[q+6],d=Math.hypot(x-cp.x,y-cp.y,z-cp.z),dn=Math.max(0,d-r);
  if(dn>far+2||2*E[q+4]*pxm<.7*dn){if(!(sm&&d<SOMBRA+r))continue;}
  const S=OCL&&rec.set[q/7],tela=!(S&&!S.ve&&!(sm&&d<SOMBRA+r))&&(passa(x,y,z,r,d)||(sm&&d<SOMBRA+r)),e=esp&&dn<50&&y+r>yE-.35&&passa(x,2*yE-y,z,r,d);
  if(v2&&2*E[q+4]*pxm<(window.arcanoSimples.ativo?rec.pxl:0)*dn){if(e)perto2.push(a,b);else if(tela)longe2.push(a,b);continue;}
  if(e)copia(a,b);else if(tela)resto.push(a,b);}
 rec.nE=n;for(let i=0;i<resto.length;i+=2)copia(resto[i],resto[i+1]);rec.nA=n;
 const im=rec.vista.instanceMatrix;im.updateRange.offset=0;im.updateRange.count=n*16;if(n)im.needsUpdate=true;if(C){const ic=rec.vista.instanceColor;ic.updateRange.offset=0;ic.updateRange.count=n*3;if(n)ic.needsUpdate=true;}
 if(v2){const D2=v2.instanceMatrix.array,C2=C&&v2.instanceColor.array;let k=0;const poe=L=>{for(let i=0;i<L.length;i+=2){D2.set(M.subarray(L[i]*16,L[i+1]*16),k*16);if(C)C2.set(C.subarray(L[i]*3,L[i+1]*3),k*3);k+=L[i+1]-L[i];}};poe(perto2);rec.nE2=k;poe(longe2);rec.nA2=k;
  v2.instanceMatrix.updateRange.count=k*16;if(k)v2.instanceMatrix.needsUpdate=true;if(C){v2.instanceColor.updateRange.count=k*3;if(k)v2.instanceColor.needsUpdate=true;}}}

/* ---------- chão da ilha em pedaços (site v139): os mesmos vértices, com a lista de triângulos separada por quadrados de 72 m.
   Só vai para a tela (e para o reflexo) o pedaço que aparece; a malha inteira continua existindo para quem consulta o terreno ---------- */
let chao=null,t0Chao=0;
function divideChao(){if(chao||!SET||/[?&]chao=0/.test(location.search))return;const L=cena.children.filter(o=>o.isMesh&&/^Ilha Central · terreno/.test(o.name)&&o.geometry.index);if(!L.length)return;
 if(!t0Chao)t0Chao=performance.now();if(!window.arcanoGramaBaixa&&performance.now()-t0Chao<45000)return;   // a grama baixa lê a malha inteira antes
 chao=new T.Group();chao.name='Pedaços do terreno da ilha';const G=72;
 for(const o of L){o.updateMatrixWorld(true);const g=o.geometry,P=g.attributes.position,I=g.index.array,K=new Map();
  for(let t=0;t<I.length;t+=3){const a=I[t],b=I[t+1],c=I[t+2],k=Math.floor((P.getX(a)+P.getX(b)+P.getX(c))/3/G)+','+Math.floor((P.getZ(a)+P.getZ(b)+P.getZ(c))/3/G);let l=K.get(k);if(!l)K.set(k,l=[]);l.push(a,b,c);}
  for(const l of K.values()){const q=new T.BufferGeometry();q.attributes=g.attributes;q.setIndex(new T.BufferAttribute(new Uint32Array(l),1));const x=new T.Box3();for(const i of l){v0.fromBufferAttribute(P,i);x.expandByPoint(v0);}x.min.y-=.6;x.max.y+=.3;q.boundingBox=x;q.boundingSphere=x.getBoundingSphere(new T.Sphere());
   const m=new T.Mesh(q,o.material);m.name='pedaço do terreno';m.receiveShadow=o.receiveShadow;m.castShadow=o.castShadow;m.renderOrder=o.renderOrder;m.matrixAutoUpdate=false;m.matrix.copy(o.matrixWorld);m.userData.pedaco=o;m.userData.semContorno=true;m.raycast=()=>{};chao.add(m);}
  o.layers.test=()=>false;}
 cena.add(chao);chao.updateMatrixWorld(true);}

/* ---------- grama do vale (site v138): setores de 10 m, fixos. Longe, cada tufo usa menos triângulos (erro de ~1,3 pixel);
   setor atrás de casa ou morro não é desenhado ---------- */
const tapetes=new Map(),NIVEL=[.16,.25,.5],ERRO=1.3;
function tapete(o){const g=o.geometry,A=window.arcanoSimples;if(!A||!A.ligado)return;if(!g.boundingSphere)g.computeBoundingSphere();let gl=g.userData.niveis138;if(!gl){gl=g.userData.niveis138=NIVEL.map(e=>A.leve(g,e));}
 o.updateWorldMatrix(true,false);const b=new T.Box3();let mr=0;for(let i=0;i<o.count;i++){o.getMatrixAt(i,m4);cSph.copy(g.boundingSphere).applyMatrix4(m4).applyMatrix4(o.matrixWorld);if(cSph.radius<1e-5)continue;if(cSph.radius>mr)mr=cSph.radius;b.expandByPoint(cSph.center);}if(b.isEmpty())return;
 const c=b.getCenter(new T.Vector3()),q={s:o,g,gl,mr,b,k:-1,v:o.instanceMatrix.version,ve:true};b.expandByScalar(mr);Object.defineProperty(q,'suja',{set(){const v=!OCL||q.S.ve;if(v===q.ve)return;q.ve=v;if(v)delete o.layers.test;else o.layers.test=some;}});
 q.S=setor(q,c.x,c.z,mr,b.min.x,b.min.y,b.min.z,b.max.x,b.max.y,b.max.z);tapetes.set(o,q);}
function vetapetes(cam,pxm){const cp=cam.position;for(const [o,q] of tapetes){if(!o.parent){tapetes.delete(o);q.S.recs.delete(q);continue;}const d=q.b.distanceToPoint(cp);let k=-1;if(OCL&&window.arcanoSimples.ativo)for(let i=0;i<NIVEL.length;i++)if(q.gl[i]&&q.mr*NIVEL[i]*pxm<ERRO*(i<=q.k?1.08:1)*d)k=i;if(k!==q.k){q.k=k;o.geometry=k<0?q.g:q.gl[k];}}}

/* ---------- bandos (mudam a cada quadro: não vale copiar, só decidir se desenha) ---------- */
const bandos=new Map();
function vebandos(cam,pxm){const P=fr.planes,cp=cam.position,sph=cSph;for(const [o,b] of bandos){if(!o.parent){bandos.delete(o);continue;}let ve=false;const g=o.geometry;if(!g.boundingSphere)g.computeBoundingSphere();
  for(let i=0;i<o.count&&!ve;i++){o.getMatrixAt(i,m4);sph.copy(g.boundingSphere).applyMatrix4(m4).applyMatrix4(o.matrixWorld);const r=sph.radius;if(r<1e-5)continue;const c=sph.center,d=c.distanceTo(cp);if(d-r*3>cam.far||2*r*pxm<.7*Math.max(0,d-r))continue;let k=0;for(;k<4;k++)if(P[k].distanceToPoint(c)<-r*1.6-.3)break;ve=k===4;}
  if(ve!==b.ve){b.ve=ve;if(ve)delete o.layers.test;else o.layers.test=()=>false;}}}

/* ---------- lugares escondidos (pergunta de oclusão) ----------
   A caixa é testada logo depois dos objetos opacos e antes dos transparentes: vidro e água não escondem nada. */
const FORA=/Esfera|Sombra|Fenda|C[ée]u|Nuve|Chuva|Névoa|Foto das|Perguntas|Na tela|Pássaro|Aves|Bando|Personagem|Elevador|· terreno|Peixes|^Vida aquática$|Animais/i,jogador=()=>{const g=api.getGrassPlayer&&api.getGrassPlayer();return g&&g.root;};
const LUGAR=/castelo|Vilas e acampamentos|Torre da muralha|Árvore gigante|Grande portão|Porto dos Ventos|Casa anime|Vila da Montanha|Muralha|Mina|Cidade Aurora|Armadura/i,DENTRO=/· interior|^Interior do castelo|\|Interior do castelo/;
let zonas=[],gl=null,caixas=null,nFilhos=-1,quadro=0;const cxGeo=T?new T.BoxGeometry(1,1,1):null,cxMat=T?new T.MeshBasicMaterial({colorWrite:false,depthWrite:false,transparent:true,side:T.DoubleSide,fog:false}):null;
function mostraZona(z,v){if(z.ve===v)return;z.ve=v;for(const o of z.m){if(v)delete o.layers.test;else o.layers.test=some;}}
function montaZonas(){for(const z of zonas){mostraZona(z,true);if(z.q)gl.deleteQuery(z.q);}for(const z of zonas)caixas.remove(z.cx);zonas=[];nFilhos=cena.children.length;
 const K=new Map(),b=new T.Box3(),casa=window.arcanoAnimeHouse;let cb=null;if(casa){casa.updateWorldMatrix(true,true);}
 for(const top of cena.children){if(top===grupo||top===caixas)continue;let nm=top.name||'';if(!nm)top.traverse(o=>{if(!nm&&/castelo/i.test(o.name||''))nm='castelo';});if(!LUGAR.test(nm)){if(!SET||FORA.test(nm)||top===jogador()||top.isLight||top.isCamera)continue;nm='·'+nm;}top.updateMatrixWorld(true);
  (function v(o,cam){const n=o.name?cam+'|'+o.name:cam;if(o.isMesh&&!o.isInstancedMesh&&!o.isSkinnedMesh&&o.frustumCulled&&o.geometry&&!o.layers.hasOwnProperty('test')&&!o.userData.semOcl){const g=o.geometry;if(!g.boundingBox)g.computeBoundingBox();const ia=temAtr(g);   // várias cópias num desenho só: a caixa da geometria mede uma; vale a esfera que o módulo informou
     if(!g.boundingBox.isEmpty()&&(!ia||(SET&&g.boundingSphere&&!/Bichos/.test(n)))){if(ia)g.boundingSphere.getBoundingBox(b);else b.copy(g.boundingBox);b.applyMatrix4(o.matrixWorld);const w=b.max.x-b.min.x,d=b.max.z-b.min.z;
     const den=DENTRO.test(n),gr=Math.max(w,d)>=70;if(!gr||(SET&&Math.max(w,d)<260)){const cx=(b.min.x+b.max.x)/2,cz=(b.min.z+b.max.z)/2,cy=(b.min.y+b.max.y)/2,G=den?14:34,k=(den?'d':'f')+nm+(den?n.split('|').slice(0,3).join():'')+(gr?'g'+o.id:'')+Math.floor(cx/G)+','+Math.floor(cz/G)+(den?','+Math.floor(cy/7):'');let z=K.get(k);if(!z)K.set(k,z={m:[],b:new T.Box3(),den,nova:gr||nm[0]==='·',ve:true,q:null,voa:false,zeros:0,n:nm});z.m.push(o);z.b.union(b);z.n3=(z.n3||0)+tri(g);o.userData.oclP=[o.matrixWorld.elements[12],o.matrixWorld.elements[13],o.matrixWorld.elements[14]];}}}
   for(const c of o.children)v(c,n);})(top,'');}
 for(const z of K.values()){if(z.m.length<(z.den?4:3)&&!(SET&&z.n3>250))continue;if(z.m.length<(z.den?4:3))z.nova=true;z.id=zonas.length;z.b.expandByScalar(z.den?.25:gr_(z)?1.2:3);caixa(z);zonas.push(z);}}
const gr_=z=>{z.b.getSize(v0);return Math.max(v0.x,v0.z)>=70;};
function caixa(z){const c=z.cx=new T.Mesh(cxGeo,cxMat);   // site v134: caixa maior: o lugar volta a ser desenhado antes de aparecer atrás da parede
  z.b.getCenter(c.position);z.b.getSize(c.scale);z.r=c.scale.length()/2;c.updateMatrix();c.matrixAutoUpdate=false;c.matrixWorld.copy(c.matrix);c.matrixWorldAutoUpdate=false;c.frustumCulled=false;c.renderOrder=-1000;c.visible=false;c.name='Caixa de pergunta';c.userData.semContorno=true;c.raycast=()=>{};
  c.onBeforeRender=()=>{if(z.pede&&!z.voa){if(!z.q)z.q=gl.createQuery();gl.beginQuery(gl.ANY_SAMPLES_PASSED_CONSERVATIVE,z.q);z.abriu=true;}};c.onAfterRender=()=>{if(z.abriu){gl.endQuery(gl.ANY_SAMPLES_PASSED_CONSERVATIVE);z.abriu=false;z.pede=false;z.voa=true;z.t=quadro;}};caixas.add(c);}
function vezonas(cam){quadro++;const cp=cam.position;for(const z of zonas){const c=z.cx;c.visible=false;
  if((quadro+z.id)%8===0||z.tem===undefined){z.tem=0;for(const o of z.m){if((o.layers.mask&cam.layers.mask)&&visivel(o))z.tem++;const e=o.matrixWorld.elements,p=o.userData.oclP;if(OCL&&p&&Math.abs(e[12]-p[0])+Math.abs(e[13]-p[1])+Math.abs(e[14]-p[2])>.4){o.userData.semOcl=true;delete o.layers.test;z.sai=true;}}if(z.sai){z.m=z.m.filter(o=>!o.userData.semOcl);z.sai=false;}}   // o que anda sai da lista
   // tudo já apagado pela distância: nada a perguntar
  const d=z.b.distanceToPoint(cp);
  if(z.voa&&gl.getQueryParameter(z.q,gl.QUERY_RESULT_AVAILABLE)){z.voa=false;if(gl.getQueryParameter(z.q,gl.QUERY_RESULT)){z.zeros=0;if(!z.ve&&quadro-z.some<5&&z.p&&z.p.distanceToSquared(cp)<.0004)z.furada=true;mostraZona(z,true);}else if(++z.zeros>=2&&z.ve){z.some=quadro;(z.p||(z.p=new T.Vector3())).copy(cp);mostraZona(z,false);}(z.p0||(z.p0=new T.Vector3())).copy(cp);}
  // perto demais (ou na faixa em que faz sombra no que se vê) ou fora da tela: sem pergunta, vale o corte comum
  if(OCL&&!z.furada&&z.tem&&d>=(z.den?1.2:4)&&!fr.intersectsBox(z.b)&&z.p0&&z.p0.distanceToSquared(cp)<2.2){z.pede=false;continue;}   // fora da tela, sem ter andado: a resposta ainda vale
  if((z.nova&&!OCL)||z.furada||z.tem<(OCL?1:3)||d<(z.den?1.2:OCL?4:100)||!fr.intersectsBox(z.b)){z.zeros=0;z.pede=false;mostraZona(z,true);continue;}
  if(!z.voa&&(!z.ve||z.zeros||(quadro+z.id)%5===0)){z.pede=true;c.visible=true;}}
 if(OCL)vesetores(cam);else if(!aqua.ve||!vistaAgua){vistaAgua=true;aqua.ve=true;for(const o of aqua.l)delete o.layers.test;}}
const ultC=new T.Vector3(1e9,0,0);let pular=0,vistaAgua=true,azul=[],aguaQ=0;
function vesetores(cam){const cp=cam.position,salto=ultC.distanceToSquared(cp)>12;ultC.copy(cp);if(salto){pular=6;for(const z of zonas){z.zeros=0;mostraZona(z,true);}}
 const julga=(S,dmin)=>{if(S.novo){S.novo=false;if(!S.cx){S.id=setores.size+azul.length;caixa(S);}S.b.getCenter(S.cx.position);S.b.getSize(S.cx.scale);S.cx.updateMatrix();S.cx.matrixWorld.copy(S.cx.matrix);}
  const c=S.cx;c.visible=false;if(S.voa&&gl.getQueryParameter(S.q,gl.QUERY_RESULT_AVAILABLE)){S.voa=false;const r=gl.getQueryParameter(S.q,gl.QUERY_RESULT);(S.p0||(S.p0=new T.Vector3())).copy(cp);if(r||pular){S.zeros=0;if(!S.ve){S.ve=true;S.muda&&S.muda();}}else if(++S.zeros>=3&&S.ve&&quadro%4===0){S.ve=false;S.muda&&S.muda();}}
  const d=S.b.distanceToPoint(cp),tela=fr.intersectsBox(S.b);
  if(d<dmin||salto||(!tela&&!(S.p0&&S.p0.distanceToSquared(cp)<2.2))){S.zeros=0;if(!S.ve){S.ve=true;S.muda&&S.muda();}return;}
  if(!tela||d>cam.far)return;if(!S.voa&&(S.zeros||(quadro+S.id)%(S.ve?7:d<70?2:4)===0)){S.pede=true;c.visible=true;}};
 for(const S of setores.values()){if(!S.recs.size)continue;let u=false;for(const r of S.recs)if(visivel(r.s)){u=true;break;}if(u)julga(S,3);}
 if(pular)pular--;
 // água: pedaços de 16 m de toda superfície que reflete
 if(--aguaQ<=0){aguaQ=900;try{montaAgua();}catch(e){console.warn('[Corte] água',e);}}
 let ve=!azul.length,rio=ve;for(const S of azul){julga(S,2);if(S.ve&&fr.intersectsBox(S.b)){ve=true;if(S.rio)rio=true;}}vistaAgua=ve;
 const mostra=rio||cp.y<(window.arcanoAnimeRiver?window.arcanoAnimeRiver.material.uniforms.uMirrorY.value:-99)+.3;
 if(mostra!==aqua.ve){aqua.ve=mostra;for(const o of aqua.l){if(mostra)delete o.layers.test;else o.layers.test=some;}}}
const aqua={l:[],ve:true};
function montaAgua(){const R=window.arcanoAnimeRiver;if(!R)return;const u=R.material.uniforms.uRefl,K=new Map(),v=new T.Vector3(),NV=window.arcanoWaterLevelAt,PF=window.arcanoRiverProfile;if(!u)return;
 cena.traverse(o=>{if(!o.isMesh||o.userData.vistaDe||![].concat(o.material).some(m=>m&&m.uniforms&&m.uniforms.uRefl===u))return;o.updateWorldMatrix(true,false);const P=o.geometry.attributes.position,rio=o===R;if(!P)return;if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();v.copy(o.geometry.boundingBox.max).sub(o.geometry.boundingBox.min);const gr=rio||Math.max(v.x,v.z)>11;
  for(let i=0;i<P.count;i++){v.fromBufferAttribute(P,i).applyMatrix4(o.matrixWorld);let y=v.y;if(rio&&NV&&PF&&PF.depthAt){if(PF.depthAt(v.x,v.z)<.02)continue;const l=NV(v.x,v.z);if(l>-90&&isFinite(l))y=l;}const k=Math.floor(v.x/16)+','+Math.floor(v.z/16)+','+Math.floor(y/3);let b=K.get(k);if(!b)K.set(k,b=new T.Box3());if(gr)b.rio=true;v.y=y;b.expandByPoint(v);}});
 const vel=new Map(azul.map(S=>[S.k,S]));const novo=[];for(const [k,b] of K){b.min.x-=1.5;b.max.x+=1.5;b.min.z-=1.5;b.max.z+=1.5;b.min.y-=.6;b.max.y+=1.6;const S=vel.get(k)||{k,ve:true,zeros:0,voa:false,q:null};vel.delete(k);S.b=b;S.rio=!!b.rio;S.novo=true;novo.push(S);}
 for(const S of vel.values()){if(S.cx)caixas.remove(S.cx);if(S.q)gl.deleteQuery(S.q);}azul=novo;
 // só se veem através da água
 if(!aqua.ve)for(const o of aqua.l)delete o.layers.test;aqua.ve=true;aqua.l=[];for(const top of cena.children)if(/^(Vida aquática|Peixes e bichos da água)$/.test(top.name))top.traverse(o=>{if((o.isMesh||o.isPoints)&&!recs.has(o)&&!bandos.has(o)&&!o.layers.hasOwnProperty('test'))aqua.l.push(o);});}

/* ---------- casa do vale: as peças fixas de cada parede, do andar de cima e do interior viram uma malha por material ----------
   (portas, venezianas e o que é transparente ficam como estão; a imagem é a mesma) */
function juntaCasa(){const casa=window.arcanoAnimeHouse;if(!casa||casa.userData.juntada)return;casa.userData.juntada=true;casa.updateMatrixWorld(true);let antes=0,depois=0;
 const nada=T.Object3D.prototype.onBeforeRender,junta=g=>{const K=new Map(),inv=new T.Matrix4().copy(g.matrixWorld).invert();
  (function v(o){for(const c of o.children){if(!c.isMesh||c.isInstancedMesh||c.isSkinnedMesh)continue;const m=c.material,a=c.geometry&&c.geometry.attributes;
    if(!Array.isArray(m)&&!m.transparent&&c.visible&&c.onBeforeRender===nada&&!c.customDepthMaterial&&a&&a.position&&!Object.values(a).some(q=>q.isInterleavedBufferAttribute)&&c.geometry.drawRange.count===Infinity&&c.matrixWorld.determinant()>0){
     const k=[m.uuid,c.castShadow,c.receiveShadow,c.layers.mask,c.renderOrder,c.frustumCulled,!!c.userData.animeOutline,Object.keys(a).sort().map(n=>n+a[n].itemSize+a[n].normalized+a[n].array.constructor.name).join()].join('|');let l=K.get(k);if(!l)K.set(k,l=[]);l.push(c);antes++;}
    v(c);}})(g);
  for(const l of K.values()){depois++;if(l.length<2)continue;const G=l.map(c=>{const q=c.geometry.index?c.geometry.toNonIndexed():c.geometry.clone();return q.applyMatrix4(new T.Matrix4().multiplyMatrices(inv,c.matrixWorld));}),out=new T.BufferGeometry();
   for(const n in G[0].attributes){const A=G.map(q=>q.attributes[n]),B=new A[0].array.constructor(A.reduce((x,q)=>x+q.array.length,0));let p=0;for(const q of A){B.set(q.array,p);p+=q.array.length;}out.setAttribute(n,new T.BufferAttribute(B,A[0].itemSize,A[0].normalized));}
   const c=l[0],me=new T.Mesh(out,c.material);me.name=(c.name||g.name||'Casa')+' · juntas';me.castShadow=c.castShadow;me.receiveShadow=c.receiveShadow;me.layers.mask=c.layers.mask;me.renderOrder=c.renderOrder;me.frustumCulled=c.frustumCulled;Object.assign(me.userData,c.userData,{semContorno:true});l.fim=me;for(const q of G)q.dispose();}
  // só depois de tudo lido: tira as antigas (os filhos que ficaram sobem para o grupo, no mesmo lugar) e põe as novas
  for(const l of K.values()){if(!l.fim)continue;for(const c of l){const p=c.parent;for(const f of [...c.children])g.attach(f);if(p)p.remove(c);if(c.parent)c.parent.remove(c);}}
  for(const l of K.values())if(l.fim)g.add(l.fim);};
 for(const c of [...casa.children])if(!c.isMesh&&c.children.filter(q=>q.isMesh).length>8)junta(c);
 console.info('[Casa] '+antes+' peças fixas em '+depois);nFilhos=-1;}

let grupo=null,cena=null,api=null;
function procura(){try{divideChao();}catch(e){console.warn('[Corte] chão',e);}   // malhas novas; as que mudam o tempo todo (bichos) ficam de fora
 cena.traverse(o=>{if(!o.isInstancedMesh||o.userData.semCorte||recs.has(o))return;const w=olho.get(o),v=o.instanceMatrix.version;if(!w){olho.set(o,{v,q:0});if(!/Tapete de grama/.test(o.name))return;}
  else{const dv=v-w.v;w.v=v;if(dv>12){if(++w.q>1){o.userData.semCorte=true;if(o.count*tri(o.geometry)>4000&&o.geometry.attributes.position.count>300)bandos.set(o,{ve:true});}return;}}
  if(o.count<8||temAtr(o.geometry)||o.count*tri(o.geometry)<5000||o.morphTexture)return;
  const rec={s:o,vista:null,muda:0,t:performance.now()};
  // blocos pequenos (a grama do vale, em setores de 10 m) já são cortados inteiros pelo Three.js
  if(o.frustumCulled){let bs=o.boundingSphere||o.geometry.boundingSphere;if(bs&&bs.radius<9.5){if(SET&&LEVE&&!o.castShadow&&!tapetes.has(o))tapete(o);return;}}
  recs.set(o,rec);monta(rec);o.layers.test=()=>false;});}
function prepara(cam,h){
 const R=window.arcanoAnimeRiver,esp=!!(window.arcanoAguaNaTela&&window.arcanoAguaNaTela(cam)&&vistaAgua),yE=R?R.material.uniforms.uMirrorY.value:0;cam.updateMatrixWorld();cam.getWorldDirection(dir);
 const andou=ult.p.distanceToSquared(cam.position)>ANDA*ANDA*.8||dir.dot(ult.d)<Math.cos(GIRO*.8)||cam.fov!==ult.fov||cam.aspect!==ult.asp||cam.far!==ult.far||h!==ult.h||esp!==ult.esp||Math.abs(yE-ult.y)>.3;
 if(andou){ult.p.copy(cam.position);ult.d.copy(dir);ult.fov=cam.fov;ult.asp=cam.aspect;ult.far=cam.far;ult.h=h;ult.esp=esp;ult.y=yE;refeitas++;}
 fr.setFromProjectionMatrix(pv.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));const pxm=h/(2*Math.tan(cam.fov*Math.PI/360));
 for(const rec of [...recs.values()]){const s=rec.s;if(!s.parent){larga(rec);continue;}
  if(s.instanceMatrix.version!==rec.v||s.count!==rec.n||s.geometry!==rec.geo||(s.instanceColor?s.instanceColor.version:-1)!==rec.cv||(rec.vista&&!rec.vista.matrixWorld.equals(s.matrixWorld))){monta(rec);const a=performance.now();rec.muda=a-rec.t<260?rec.muda+1:0;rec.t=a;if(rec.muda>25){larga(rec,true);continue;}}
  const v=rec.vista;if(v.material!==s.material)v.material=s.material;v.castShadow=s.castShadow;v.receiveShadow=s.receiveShadow;v.renderOrder=s.renderOrder;v.layers.mask=s.layers.mask;v.onBeforeRender=s.onBeforeRender;v.onAfterRender=s.onAfterRender;v.customDepthMaterial=s.customDepthMaterial;if(rec.v2){const q=rec.v2;if(q.material!==s.material)q.material=s.material;q.receiveShadow=s.receiveShadow;q.renderOrder=s.renderOrder;q.layers.mask=s.layers.mask;q.onBeforeRender=s.onBeforeRender;q.onAfterRender=s.onAfterRender;}
  if(andou||rec.suja){rec.suja=false;escolhe(rec,cam,esp,yE,pxm);}}
 if(andou)vetapetes(cam,pxm);vebandos(cam,pxm);if(cena.children.length!==nFilhos&&(quadro%600===0||nFilhos<0))montaZonas();vezonas(cam);}
function conta(qual){nT=nV=0;for(const rec of recs.values()){const v=rec.vista,n=qual==='espelho'?rec.nE:rec.nA;v.count=n;v.visible=n>0&&visivel(rec.s);nT+=rec.tot;nV+=n;if(rec.v2){const k=qual==='espelho'?rec.nE2:rec.nA2;rec.v2.count=k;rec.v2.visible=k>0&&visivel(rec.s);nV+=k;}}}
function instala(){api=window.arcanoWaterV1226;if(!api||!api.renderer||!api.scene||!window.arcanoVilasProntas||!window.arcanoRenderCache){setTimeout(instala,600);return;}
 cena=api.scene;grupo=new T.Group();grupo.name='Na tela (corte por instância)';cena.add(grupo);caixas=new T.Group();caixas.name='Perguntas de oclusão';cena.add(caixas);gl=api.renderer.getContext();
 const r=api.renderer,ant=r.render;const sm=r.shadowMap,sr=sm.render;sm.render=function(){naSombra=true;try{return sr.apply(this,arguments);}finally{naSombra=false;}};window.arcanoAguaVista=()=>!ligado||vistaAgua;
 let fundo=0;const tam=new T.Vector2();
 r.render=function(s,c){if(s!==cena||!ligado||window.arcanoAssando)return ant.apply(this,arguments);
  const main=api.getMainCamera();
  if(c===main){if(!fundo){r.getDrawingBufferSize(tam);prepara(c,tam.y);}conta('tela');fundo++;try{return ant.apply(this,arguments);}finally{fundo--;}}
  if(window.arcanoEspelhando){conta('espelho');caixas.visible=false;try{return ant.apply(this,arguments);}finally{conta('tela');caixas.visible=true;}}
  if(window.arcanoEspelhoChao){caixas.visible=false;try{return ant.apply(this,arguments);}finally{caixas.visible=true;}}   // espelho do chão molhado (reflexos.js): o que está na tela basta
  // outra câmera qualquer (fotos, luz pré-calculada): desenha as fontes inteiras, como sempre foi
  for(const q of recs.values()){delete q.s.layers.test;q.vista.visible=false;if(q.v2)q.v2.visible=false;}const esc=zonas.filter(z=>!z.ve);esc.forEach(z=>mostraZona(z,true));const aq=!aqua.ve;if(aq)for(const o of aqua.l)delete o.layers.test;caixas.visible=false;for(const o of bandos.keys())delete o.layers.test;try{return ant.apply(this,arguments);}finally{caixas.visible=true;esc.forEach(z=>mostraZona(z,false));if(aq)for(const o of aqua.l)o.layers.test=some;for(const [o,b] of bandos)if(!b.ve)o.layers.test=()=>false;for(const q of recs.values())q.s.layers.test=()=>false;conta('tela');}};
 setTimeout(function casa(){if(window.arcanoCasaSolta)return;if(window.arcanoAnimeHouse&&!window.arcanoIntroAtiva)try{juntaCasa();}catch(e){console.warn('[Casa]',e);}else setTimeout(casa,1500);},6000);
 procura();setInterval(()=>{if(!document.hidden&&ligado)procura();},1500);
 window.arcanoCorte={oclusao(v){OCL=!!v&&SET;for(const S of setores.values()){S.ve=true;S.zeros=0;S.p0=null;}for(const S of azul){S.ve=true;S.zeros=0;S.p0=null;}for(const z of zonas){z.zeros=0;z.p0=null;mostraZona(z,true);}for(const q of recs.values())q.suja=true;for(const q of tapetes.values())q.suja=true;ult.h=0;},tapetes,get chao(){return chao;},get quadro(){return quadro;},setores,aqua,get azul(){return azul;},juntaCasa,recs,bandos,get zonas(){return zonas;},get numeros(){return {malhas:recs.size,instancias:nT,naTela:nV,refeitas,lugares:zonas.length,escondidos:zonas.filter(z=>!z.ve).length,pecasEscondidas:zonas.reduce((s,z)=>s+(z.ve?0:z.m.length),0),setores:setores.size,setoresEscondidos:[...setores.values()].filter(S=>!S.ve).length,agua:azul.length,aguaVista:vistaAgua};},liga(v){ligado=!!v;caixas.visible=ligado;if(!ligado){for(const [o,q] of tapetes){delete o.layers.test;q.ve=true;o.geometry=q.g;q.k=-1;}for(const z of zonas)mostraZona(z,true);for(const S of setores.values())S.ve=true;for(const S of azul)S.ve=true;vistaAgua=true;for(const o of aqua.l)delete o.layers.test;aqua.ve=true;for(const [o,b] of bandos){b.ve=true;delete o.layers.test;}}for(const q of recs.values()){if(ligado)q.s.layers.test=()=>false;else{delete q.s.layers.test;q.vista.visible=false;if(q.v2)q.v2.visible=false;}q.suja=true;}}};}
instala();
})();
