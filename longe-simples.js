/* Longe = mais simples (site v132).
   As malhas fixas e pesadas (cidade, vilas, castelo, muralha, porto, estátuas, armaduras) e os bichos ganham versões com menos
   triângulos. Uma versão só entra quando o que ela muda fica menor que ~0,75 pixel na tela: de perto nada muda.
   - Cada versão usa os MESMOS vértices da malha original e só outra lista de triângulos (agrupamento de vértices em cubinhos):
     quase não gasta memória e a cor, a textura e a animação do esqueleto continuam certas.
   - Malhas grandes (um setor da cidade, uma vila) são divididas em blocos de chão: o bloco perto fica inteiro, o de longe simplifica.
   - As contas são feitas fora da linha principal (Worker), uma malha por vez, só do que está visível e longe.
   ?longe=0 desliga (para comparar). window.arcanoSimples.numeros mostra quanto foi poupado. */
(function(){
'use strict';
const T=window.THREE;if(!T)return;
// ---- conta (roda no Worker e também aqui, para peças pequenas) ----
// devolve, para cada nível, a lista de triângulos por pedaço. seg: null = blocos de chão; senão [[início,quantos],...] (um por material)
function agrupa(P,N,U,I,n,eps,bloco,seg){
 const nt=(n/3)|0,quem=new Int32Array(nt),v=k=>I?I[k]:k;let np=1,caixas=[];
 if(seg){np=seg.length;quem.fill(-1);seg.forEach((s,j)=>{for(let t=(s[0]/3)|0,e=((s[0]+s[1])/3)|0;t<e&&t<nt;t++)quem[t]=j;});}
 else if(bloco){const M=new Map();for(let t=0;t<nt;t++){const a=v(t*3)*3,b=v(t*3+1)*3,c=v(t*3+2)*3,k=Math.floor((P[a]+P[b]+P[c])/3/bloco)*4096+Math.floor((P[a+2]+P[b+2]+P[c+2])/3/bloco);let j=M.get(k);if(j===undefined)M.set(k,j=M.size);quem[t]=j;}np=M.size||1;}
 for(let j=0;j<np;j++)caixas.push([1e9,1e9,1e9,-1e9,-1e9,-1e9]);
 for(let t=0;t<nt;t++){if(quem[t]<0)continue;const B=caixas[quem[t]];for(let q=0;q<3;q++){const a=v(t*3+q)*3;for(let e=0;e<3;e++){const x=P[a+e];if(x<B[e])B[e]=x;if(x>B[e+3])B[e+3]=x;}}}
 const nv=P.length/3,gr=nv>65535,ordena=(L,q,m)=>{const ini=new Int32Array(np+1);for(let t=0;t<m;t++)ini[q[t]+1]++;for(let j=0;j<np;j++)ini[j+1]+=ini[j];const pos=ini.slice(),out=gr?new Uint32Array(m*3):new Uint16Array(m*3);for(let t=0;t<m;t++){const o=pos[q[t]]++*3;out[o]=L[t*3];out[o+1]=L[t*3+1];out[o+2]=L[t*3+2];}return {i:out,ini};};
 const saida=[];
 {const L=new Uint32Array(nt*3),q=new Int32Array(nt);let m=0;for(let t=0;t<nt;t++){if(quem[t]<0)continue;L[m*3]=v(t*3);L[m*3+1]=v(t*3+1);L[m*3+2]=v(t*3+2);q[m++]=quem[t];}saida.push(np>1&&!seg?ordena(L,q,m):null);}
 let H=1;while(H<nv*2)H<<=1;const cel=new Int32Array(nv),rep=new Int32Array(nv),tab=new Int32Array(H),h2=new Int32Array(nv),ka=new Int32Array(nv),kb=new Int32Array(nv),kc=new Int32Array(nv);
 let ant=nt;
 for(const e of eps){const f=1/e;tab.fill(-1);
  for(let i=0;i<nv;i++){const x=Math.floor(P[i*3]*f),y=Math.floor(P[i*3+1]*f),z=Math.floor(P[i*3+2]*f);ka[i]=x;kb[i]=y;kc[i]=z;let h=(Math.imul(x,73856093)^Math.imul(y,19349663)^Math.imul(z,83492791))&(H-1);for(;;){const j=tab[h];if(j<0){tab[h]=i;cel[i]=i;break;}if(ka[j]===x&&kb[j]===y&&kc[j]===z){cel[i]=j;break;}h=(h+1)&(H-1);}}
  // o vértice que representa o grupo: mesmo cubinho, mesmo lado (normal) e mesmo pedaço da textura
  tab.fill(-1);const cod=i=>{let c=0;if(N)c=(Math.round(N[i*3]*1.6)+2)*25+(Math.round(N[i*3+1]*1.6)+2)*5+Math.round(N[i*3+2]*1.6)+2;if(U)c+=((Math.floor(U[i*2]*3)&255)*256+(Math.floor(U[i*2+1]*3)&255))*128;return c;};
  for(let i=0;i<nv;i++)h2[i]=cod(i);
  for(let i=0;i<nv;i++){let h=(Math.imul(cel[i],2654435761|0)^Math.imul(h2[i],40503))>>>0&(H-1);for(;;){const j=tab[h];if(j<0){tab[h]=i;rep[i]=i;break;}if(cel[j]===cel[i]&&h2[j]===h2[i]){rep[i]=j;break;}h=(h+1)&(H-1);}}
  const L=new Uint32Array(ant*3),q=new Int32Array(ant);let m=0;
  for(let t=0;t<nt;t++){if(quem[t]<0)continue;const a=v(t*3),b=v(t*3+1),c=v(t*3+2);if(cel[a]===cel[b]||cel[b]===cel[c]||cel[a]===cel[c])continue;if(m>=ant)break;L[m*3]=rep[a];L[m*3+1]=rep[b];L[m*3+2]=rep[c];q[m++]=quem[t];}
  if(m>ant*.82){saida.push(null);continue;}ant=Math.max(m,1);saida.push(Object.assign(ordena(L,q,m),{e}));}
 return {caixas,niveis:saida};}
const plano=a=>a.isInterleavedBufferAttribute?null:a.array;
const api={agrupa,ativo:true,ligado:!/[?&]longe=0/.test(location.search),
 // versão leve de uma pedrinha/peça pequena, feita na hora (usada por so-na-tela.js nas instâncias pequenas na tela)
 leve(g,k){const P=g.attributes.position;if(!P||!plano(P)||!(P.array instanceof Float32Array)||g.groups.length||g.drawRange.count!==Infinity)return null;if(!g.boundingSphere)g.computeBoundingSphere();
  const N=g.attributes.normal,r=agrupa(P.array,N&&!N.normalized&&plano(N),null,g.index&&g.index.array,g.index?g.index.count:P.count,[g.boundingSphere.radius*k],0,null).niveis[1];if(!r||r.i.length<12)return null;return irma(g,r.i);}};
window.arcanoSimples=api;
function irma(g,i){const q=new T.BufferGeometry();q.attributes=g.attributes;q.morphAttributes=g.morphAttributes;q.boundingBox=g.boundingBox;q.boundingSphere=g.boundingSphere;q.userData={longeDe:g};q.setIndex(i?new T.BufferAttribute(i,1):null);q.name=g.name;return q;}
// solta só a lista de triângulos: os vértices são da malha original
function solta(q){q.attributes={};q.dispose();}
if(!api.ligado)return;

const FORA=/terreno|água|agua|\brio\b|lago\b|cachoeira|queda|grama|céu|ceu\b|nuve|n[eé]voa|neblina|esfera|personagem|jogável|orbe|espelho|elevador|portal|teleporte|chuva|poça|caixa de pergunta|estrada|na tela/i,FOLHA=/folha|leaf|flor|hera\b|petal|pétala|capim|grass/i;
const PXMAX=.75,PXSOBE=.6,MINTRI=1400;
let A=null,W=null,nJob=0;const ocup=new Map(),MAXJ=3;const info=new WeakMap(),regs=new Map(),vetor=new T.Vector3(),cp=new T.Vector3(),esc=new T.Vector3(),inv=new T.Matrix4(),m4=new T.Matrix4();
const dados=new WeakMap();   // geometria original -> versões prontas (malhas iguais dividem as mesmas)
const visivel=o=>{for(let q=o;q;q=q.parent)if(!q.visible)return false;return true;};
function serve(o){if(!o.isMesh||o.userData.semLonge||!o.geometry)return false;const g=o.geometry,p=g.attributes&&g.attributes.position;if(!p||p.isInterleavedBufferAttribute||!(p.array instanceof Float32Array)||p.itemSize!==3)return false;
 if(g.isInstancedBufferGeometry||g.drawRange.count!==Infinity||Object.keys(g.morphAttributes||{}).length)return false;const n=(g.index?g.index.count:p.count)/3;if(n<MINTRI)return false;
 if(o.isInstancedMesh&&!(o.userData.semCorte&&o.count<60))return false;
 const ms=Array.isArray(o.material)?o.material:[o.material];for(const m of ms)if(!m||m.transparent||m.isShaderMaterial||m.wireframe)return false;
 let nm=o.name||'';for(let q=o.parent;q&&q.parent;q=q.parent)nm+='|'+(q.name||'');if(FORA.test(nm)&&!/castelo|cidade|vila|porto|peixe|fundo/i.test(nm))return false;if(/terreno|água|agua ·|grama|elevador|maquete/i.test(o.name||''))return false;
 return true;}
function escala(o){o.matrixWorld.decompose(vetor,new T.Quaternion(),esc);return Math.max(Math.abs(esc.x),Math.abs(esc.y),Math.abs(esc.z))||1;}
function varre(){if(document.hidden)return;const vivos=new Set();
 A.scene.traverse(o=>{if(!o.isMesh)return;let r=regs.get(o);if(r){if(o.geometry===r.g||o.geometry===r.posta){vivos.add(o);return;}regs.delete(o);}   // outro módulo trocou a geometria: começa de novo
  const u=info.get(o);if(u===o.geometry)return;info.set(o,o.geometry);if(!serve(o))return;const g=o.geometry;if(!g.boundingSphere)g.computeBoundingSphere();if(!g.boundingBox)g.computeBoundingBox();
  const ms=Array.isArray(o.material)?o.material:[o.material];regs.set(o,{o,g,posta:null,k:'',s:escala(o),n:(g.index?g.index.count:g.attributes.position.count)/3,folha:ms.some(m=>m.alphaTest>0||FOLHA.test(m.name||''))||FOLHA.test(o.name||''),pede:false});vivos.add(o);});
 for(const o of regs.keys())if(!vivos.has(o))regs.delete(o);}
// distância da câmera (já no espaço da malha) até uma caixa
const ate=(p,b)=>Math.hypot(Math.max(b[0]-p.x,0,p.x-b[3]),Math.max(b[1]-p.y,0,p.y-b[4]),Math.max(b[2]-p.z,0,p.z-b[5]));
function dist(r,cam){const o=r.o,c=r.g.boundingSphere;if(o.isInstancedMesh){let d=1e9;for(let i=0;i<o.count;i++){o.getMatrixAt(i,m4);const e=m4.elements,s=Math.hypot(e[0],e[1],e[2]);if(s<1e-4)continue;d=Math.min(d,vetor.set(e[12],e[13],e[14]).applyMatrix4(o.matrixWorld).distanceTo(cam)-c.radius*s);}return Math.max(0,d);}
 const s=o.isSkinnedMesh?1.35:1;return Math.max(0,vetor.copy(c.center).applyMatrix4(o.matrixWorld).distanceTo(cam)-c.radius*r.s*s);}
function pede(r){const g=r.g;if(dados.has(g)||ocup.size>=MAXJ)return false;const P=g.attributes.position.array,N=g.attributes.normal,U=g.attributes.uv,s=r.s,raio=g.boundingSphere.radius*s,fl=r.folha,multi=Array.isArray(r.o.material)||g.groups.length>0;
 const eps=(fl?[.012,.022]:raio<4?[.007,.018,.045,.11]:[.018,.045,.11,.24]).map(e=>e/s),bloco=!multi&&!r.o.isSkinnedMesh&&!r.o.isInstancedMesh&&raio>13&&r.n>4000?15/s:0;
 const seg=multi?(g.groups.length?g.groups.map(q=>[q.start,Math.min(q.count,1e9)]):[[0,g.index?g.index.count:g.attributes.position.count]]):null;
 const n=!N?null:N.isInterleavedBufferAttribute||N.normalized?window.arcanoCru(N):N.array instanceof Float32Array?N.array.slice():null,u=U&&!U.isInterleavedBufferAttribute&&!U.normalized&&U.array instanceof Float32Array?U.array.slice():null,p=P.slice(),i=g.index?g.index.array.slice():null;
 dados.set(g,{pronto:false});ocup.set(++nJob,g);W.postMessage({id:nJob,P:p,N:n,U:u,I:i,n:g.index?g.index.count:g.attributes.position.count,eps,bloco,seg},[p.buffer,n&&n.buffer,u&&u.buffer,i&&i.buffer].filter(Boolean));return true;}
function chegou(e){const m=e.data;const g=ocup.get(m.id);if(!g)return;ocup.delete(m.id);if(m.erro){console.warn('[Longe]',m.erro);dados.set(g,{pronto:true,nada:true});return;}
 // nível 0 = original; os níveis que não compensam foram descartados
 const D={pronto:true,caixas:m.caixas,niveis:[{e:0,i:m.niveis[0]&&m.niveis[0].i,ini:m.niveis[0]&&m.niveis[0].ini}],geo:[g]};for(const q of m.niveis.slice(1))if(q)D.niveis.push(q);D.nada=D.niveis.length<2;dados.set(g,D);}
function geoNivel(D,g,k){if(!D.geo[k]){const L=D.niveis[k],q=D.geo[k]=irma(g,L.i);if(g.groups.length)g.groups.forEach((s,j)=>q.addGroup(L.ini[j]*3,(L.ini[j+1]-L.ini[j])*3,s.materialIndex));else if(D.multi)q.addGroup(0,L.i.length,0);}return D.geo[k];}
let vez=0;
function passo(){if(document.hidden||!A||!api.ativo)return;const cam=A.getMainCamera&&A.getMainCamera();if(!cam)return;cp.setFromMatrixPosition(cam.matrixWorld);const H=A.renderer.domElement.height||720,mrt=window.arcanoMainRT,h=Math.min(H,mrt&&mrt.height||H),px=2*Math.tan(cam.fov*Math.PI/360)/Math.max(h,360);
 let feitos=0;const quer=[];vez++;
 for(const r of regs.values()){const o=r.o,D=dados.get(r.g);
  if(!D){if(ocup.size<MAXJ&&(o.layers.mask&cam.layers.mask)&&visivel(o)){const d=dist(r,cp);const q=(r.g.boundingSphere.radius*r.s>13?d+18:d)*px;if(q*PXMAX>.007){r.w=r.n*Math.min(1,q*60);quer.push(r);}}continue;}
  if(!D.pronto||D.nada)continue;
  if(D.niveis[0].i&&D.caixas.length>1){   // malha grande: cada bloco com o seu nível
   if((vez+o.id)%3)continue;cp2.copy(cp).applyMatrix4(inv.copy(o.matrixWorld).invert());const L=r.L||(r.L=new Uint8Array(D.caixas.length));let mudou=!r.k,igual=true;
   for(let j=0;j<L.length;j++){const e=ate(cp2,D.caixas[j])*px,a=L[j];let k=a;while(k>0&&D.niveis[k].e>e*PXMAX)k--;while(k+1<D.niveis.length&&D.niveis[k+1].e<=e*PXSOBE)k++;if(k!==a){L[j]=k;mudou=true;}if(L[j]!==L[0])igual=false;}
   if(!mudou)continue;if(!igual&&feitos>=2){r.k='';continue;}r.k='x';let q;
   if(igual)q=geoNivel(D,r.g,L[0]);else{feitos++;let n=0;for(let j=0;j<L.length;j++){const s=D.niveis[L[j]].ini;n+=(s[j+1]-s[j])*3;}const B=new D.niveis[0].i.constructor(n);let p=0;for(let j=0;j<L.length;j++){const N=D.niveis[L[j]],a=N.ini[j]*3,b=N.ini[j+1]*3;B.set(N.i.subarray(a,b),p);p+=b-a;}q=irma(r.g,B);q.userData.mista=true;}
   poe(r,q);continue;}
  const e=dist(r,cp)*px/r.s,a=r.niv||0;let k=a;while(k>0&&D.niveis[k].e>e*PXMAX)k--;while(k+1<D.niveis.length&&D.niveis[k+1].e<=e*PXSOBE)k++;if(k!==a||!r.posta){r.niv=k;poe(r,geoNivel(D,r.g,k));}}
 if(quer.length){quer.sort((a,b)=>b.w-a.w);for(const r of quer)if(ocup.size>=MAXJ)break;else pede(r);}}
const cp2=new T.Vector3();
function poe(r,q){const v=r.posta;if(v===q)return;if(r.o.geometry!==r.g&&r.o.geometry!==v)return;r.o.geometry=q;r.posta=q;if(v&&v.userData.mista)solta(v);}
function inicia(){A=window.arcanoWaterV1226;if(!A||!A.scene||!A.renderer||!(window.arcanoCarga&&window.arcanoCarga.pronto)){setTimeout(inicia,700);return;}
 try{W=new Worker(URL.createObjectURL(new Blob(['const agrupa='+agrupa.toString()+';onmessage=e=>{const m=e.data;try{const r=agrupa(m.P,m.N,m.U,m.I,m.n,m.eps,m.bloco,m.seg);postMessage({id:m.id,caixas:r.caixas,niveis:r.niveis},r.niveis.flatMap(q=>q?[q.i.buffer,q.ini.buffer]:[]));}catch(x){postMessage({id:m.id,erro:String(x)});}};'],{type:'text/javascript'})));}catch(e){console.warn('[Longe] sem Worker',e);return;}
 W.onmessage=chegou;W.onerror=e=>{console.warn('[Longe]',e.message);ocup.clear();};
 varre();setInterval(varre,3000);setInterval(passo,120);
 Object.defineProperty(api,'numeros',{get(){let cheio=0,agora=0,p=0,n=0;for(const r of regs.values()){n++;const D=dados.get(r.g);if(D&&D.pronto)p++;cheio+=r.n;const q=r.o.geometry;agora+=(q.index?q.index.count:q.attributes.position?q.attributes.position.count:0)/3;}return {malhas:n,prontas:p,cheio:Math.round(cheio),agora:Math.round(agora),trabalhando:ocup.size};}});
 api.regs=regs;api.dados=dados;api.passo=passo;
 // liga(false) volta tudo ao original na hora (para comparar as duas imagens)
 api.liga=v=>{api.ativo=!!v;if(!v)for(const r of regs.values()){if(r.posta)poe(r,r.g);r.k='';r.niv=0;r.L=null;}const C=window.arcanoCorte;if(C)for(const q of C.recs.values())q.suja=true;};}
setTimeout(inicia,1500);
})();
