// Corpo-base das sombras: só a forma humana da maga (corpo, cabeça, pés), sem cabelo, roupa ou textura. uso: node sombra.js saida.glb
import {NodeIO} from '@gltf-transform/core';import {ALL_EXTENSIONS} from '@gltf-transform/extensions';import {prune,meshopt,dedup,resample} from '@gltf-transform/functions';import {MeshoptEncoder,MeshoptDecoder,MeshoptSimplifier} from 'meshoptimizer';
await MeshoptEncoder.ready;await MeshoptSimplifier.ready;
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder':MeshoptEncoder,'meshopt.decoder':MeshoptDecoder});
const doc=await io.read((process.env.ORIGEM||'.')+'/Maga_Biquini.glb'),R=doc.getRoot(),scene=R.listScenes()[0],buf=R.listBuffers()[0];
const nos=R.listNodes().filter(n=>n.getMesh());console.log(nos.map(n=>n.getName()).join(' '));
console.log(R.listNodes().filter(n=>!n.getMesh()&&!/^Mecha/.test(n.getName())).map(n=>n.getName()).join(' '));
const usa=nos.filter(n=>/^(Cabeca|Corpo|Pe_[LR]|.*_Corpo)$/.test(n.getName()));console.log('USA',usa.map(n=>n.getName()));
const skin=usa[0].getSkin(),juntas=skin.listJoints(),P=[],J=[],W=[],I=[];let base=0;
for(const n of usa){const p=n.getMesh().listPrimitives()[0],A=k=>p.getAttribute(k),pos=A('POSITION').getArray(),N=pos.length/3;
 // junta vértices repetidos (costuras de textura) para suavizar e reduzir sem furos
 const m=new Map(),id=new Int32Array(N),un=[];for(let i=0;i<N;i++){const k=[0,1,2].map(c=>Math.round(pos[i*3+c]*2e4)).join();let v=m.get(k);if(v==null){m.set(k,v=un.length);un.push(i);}id[i]=v;}
 let ix=Uint32Array.from(p.getIndices().getArray(),i=>id[i]);const t=[];for(let i=0;i<ix.length;i+=3)if(ix[i]!==ix[i+1]&&ix[i+1]!==ix[i+2]&&ix[i]!==ix[i+2])t.push(ix[i],ix[i+1],ix[i+2]);ix=new Uint32Array(t);
 let q=new Float32Array(un.length*3);un.forEach((i,k)=>{for(let c=0;c<3;c++)q[k*3+c]=pos[i*3+c];});
 const viz=Array.from({length:un.length},()=>new Set());for(let i=0;i<ix.length;i+=3)for(let a=0;a<3;a++){viz[ix[i+a]].add(ix[i+(a+1)%3]);viz[ix[i+a]].add(ix[i+(a+2)%3]);}
 // suaviza: rosto vira uma cabeça lisa, tronco perde o relevo; mãos ficam
 const it=/Cabeca/.test(n.getName())?70:/Corpo/.test(n.getName())?90:6;for(let k=0;k<it;k++){const r=q.slice();for(let v=0;v<un.length;v++){const y=q[v*3+1],x=Math.abs(q[v*3]);let f=/Corpo/.test(n.getName())?(x<.19&&y>.72&&y<1.36?.85:(k<4?.3:0)):.7;if(!f||!viz[v].size)continue;const s=[0,0,0];for(const u of viz[v])for(let c=0;c<3;c++)s[c]+=q[u*3+c];for(let c=0;c<3;c++)r[v*3+c]+=(s[c]/viz[v].size-q[v*3+c])*f;}q=r;}
 const [r]=MeshoptSimplifier.simplify(ix,q,3,Math.round(ix.length/3*(/Cabeca/.test(n.getName())?.055:/Pe_/.test(n.getName())?.025:.065))*3,.05,[]);console.log(n.getName(),ix.length/3,'->',r.length/3);
 const mp=new Map(),el=[],jt=A('JOINTS_0'),wt=A('WEIGHTS_0');for(const v of r){let k=mp.get(v);if(k==null){mp.set(v,k=base++);P.push(q[v*3],q[v*3+1],q[v*3+2]);jt.getElement(un[v],el);J.push(...el.slice(0,4));wt.getElement(un[v],el);W.push(...el.slice(0,4));}I.push(k);}}
const Nn=new Float32Array(P.length);for(let i=0;i<I.length;i+=3){const [a,b,c]=[I[i]*3,I[i+1]*3,I[i+2]*3],u=[0,1,2].map(k=>P[b+k]-P[a+k]),v=[0,1,2].map(k=>P[c+k]-P[a+k]),n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];for(const o of [a,b,c])for(let k=0;k<3;k++)Nn[o+k]+=n[k];}for(let i=0;i<Nn.length;i+=3){const l=Math.hypot(Nn[i],Nn[i+1],Nn[i+2])||1;for(let k=0;k<3;k++)Nn[i+k]/=l;}
// só os ossos do corpo
const fica=new Map(),jn=[],novo=juntas.map((j,i)=>{if(/^Mecha|^Eye|Cabelo/.test(j.getName()))return -1;jn.push(j);return jn.length-1;}),ib=skin.getInverseBindMatrices(),IB=[],e16=[];juntas.forEach((j,i)=>{if(novo[i]>=0){ib.getElement(i,e16);IB.push(...e16.slice(0,16));}});
const cabeca=novo[juntas.findIndex(j=>j.getName()==='Head')];for(let i=0;i<J.length;i++)J[i]=novo[J[i]]>=0?novo[J[i]]:cabeca;
const ac=(t,a)=>doc.createAccessor().setType(t).setArray(a).setBuffer(buf),sk=doc.createSkin('sombra').setInverseBindMatrices(ac('MAT4',new Float32Array(IB)));if(skin.getSkeleton())sk.setSkeleton(skin.getSkeleton());jn.forEach(j=>sk.addJoint(j));
const pr=doc.createPrimitive().setIndices(ac('SCALAR',new Uint32Array(I))).setAttribute('POSITION',ac('VEC3',new Float32Array(P))).setAttribute('NORMAL',ac('VEC3',Nn)).setAttribute('JOINTS_0',ac('VEC4',new Uint16Array(J))).setAttribute('WEIGHTS_0',ac('VEC4',new Float32Array(W)));
const nd=doc.createNode('sombra').setMesh(doc.createMesh('sombra').addPrimitive(pr)).setSkin(sk);(usa[0].getParentNode()||scene).addChild(nd);
const CL={'Parada':'idle','Andar':'walk','Correr rápido':'run','Flutuar':'float','Voar para frente':'fly'};
for(const a of R.listAnimations()){const k=CL[a.getName()];for(const c of a.listChannels()){if(k&&c.getTargetPath()!=='weights'&&jn.includes(c.getTargetNode()))continue;c.getSampler().dispose();c.dispose();}if(k)a.setName(k);else a.dispose();}
for(const n of nos)n.dispose();for(const j of juntas)if(!jn.includes(j))j.dispose();for(const m of R.listMaterials())m.dispose();
await doc.transform(resample({tolerance:1e-3}),prune(),dedup(),meshopt({encoder:MeshoptEncoder,level:'high',quantizePosition:14}));await io.write(process.argv[2],doc);
const fs=await import('fs');console.log('TRI',I.length/3,'ossos',jn.length,(fs.statSync(process.argv[2]).size/1024).toFixed(0),'KB',R.listAnimations().map(a=>a.getName()));
