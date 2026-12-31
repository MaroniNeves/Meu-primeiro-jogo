// Versão leve de uma personagem: um atlas, 3 malhas, morphs do rosto, clipes compactados. uso: node conv.js Nome saida.glb
import {NodeIO,Document} from '@gltf-transform/core';import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {prune,meshopt,dedup,resample} from '@gltf-transform/functions';import {MeshoptEncoder,MeshoptDecoder,MeshoptSimplifier} from 'meshoptimizer';
import sharp from 'sharp';import {MaxRectsPacker} from 'maxrects-packer';
const [,,nome,saida]=process.argv;
const reais=a=>{const v=a.getArray();if(!a.getNormalized()||v instanceof Float32Array)return v;const o=new Float32Array(v.length),d=v instanceof Int16Array?32767:v instanceof Uint16Array?65535:v instanceof Int8Array?127:255;for(let i=0;i<v.length;i++)o[i]=Math.max(-1,v[i]/d);return o;};
await MeshoptEncoder.ready;await MeshoptSimplifier.ready;
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder':MeshoptEncoder,'meshopt.decoder':MeshoptDecoder});
const doc=await io.read(`${process.env.ORIGEM||"."}/Maga_${nome}.glb`),R=doc.getRoot();
const manto=!/Biquini|Colegial/.test(nome);
// quantos triângulos cada parte guarda
const alvo=(n,t)=>/Cabelo/.test(n)?t*(manto?.14:.12):/^Cabeca/.test(n)?t*.36:/Corpo/.test(n)?t*(manto?.1:.2):/^Pe_|Bota_[LR]/.test(n)?t*.16:/Bota_Cano|Sapato|Meia/.test(n)?t*.3:/Capuz$|Corpete|Sobressaia$|Bracadeira|Manga|Blazer/.test(n)?t*.27:/Brinco|Piercing/.test(n)?t*.3:t>1200?t*.4:t;
const peso=m=>/rosto/.test(m)?.75:/^cabelo/.test(m)?.62:/pele_corpo/.test(m)?(/Colegial/.test(nome)?.35:.72):/pele_/.test(m)?.5:/Verso/.test(m)?.35:/Manto/.test(m)?.55:/iris/.test(m)?.5:/Capuz|Corpete/.test(m)?.65:.55;
const FACE=/^(Boca|Cabeca|Cilios|Dentes|DobraPalpebra|Esclera|Iris|Lingua|LinhaBoca|Sobrancelhas)$/;
const partes=[];let skin=null,noMalha=null;
for(const nd of R.listNodes()){const me=nd.getMesh();if(!me)continue;if(nd.getSkin()){skin=nd.getSkin();}else console.log('SEM ESQUELETO',nd.getName());
 for(const p of me.listPrimitives())partes.push({nd,me,p,n:nd.getName(),mat:p.getMaterial()});}
// faixa de UV por material
const mats=new Map();
for(const q of partes){const uv=q.p.getAttribute('TEXCOORD_0').getArray();let M=mats.get(q.mat);if(!M)mats.set(q.mat,M={a:[9,9],b:[-9,-9],m:q.mat});
 for(let i=0;i<uv.length;i+=2)for(let k=0;k<2;k++){M.a[k]=Math.min(M.a[k],uv[i+k]);M.b[k]=Math.max(M.b[k],uv[i+k]);}}
const s=v=>Math.round(255*(v<=.0031308?12.92*v:1.055*v**(1/2.4)-.055));
for(const M of mats.values()){const t=M.m.getBaseColorTexture();if(!t){const f=M.m.getBaseColorFactor();M.cor=f.slice(0,3).map(s);M.w=M.h=8;continue;}
 const im=sharp(Buffer.from(t.getImage())).ensureAlpha(),{width:W,height:H}=await im.metadata();let raw=await im.raw().toBuffer();
 for(let k=0;k<2;k++)if(M.b[k]-M.a[k]<.02){M.a[k]-=.02;M.b[k]+=.02;}
 const x0=Math.floor(M.a[0]*W),x1=Math.ceil(M.b[0]*W),y0=Math.floor(M.a[1]*H),y1=Math.ceil(M.b[1]*H),w=x1-x0,h=y1-y0,o=Buffer.alloc(w*h*4);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const X=((x+x0)%W+W)%W,Y=((y+y0)%H+H)%H;raw.copy(o,(y*w+x)*4,(Y*W+X)*4,(Y*W+X)*4+4);}
 Object.assign(M,{W,H,x0,y0,cw:w,ch:h,img:o});}
const AW=4096,AH=manto?4096:2048,G=6;let k=1.3,pac=null;
for(;;k*=.97){for(const M of mats.values())if(M.img){const e=Math.min(1,k*peso(M.m.getName()));M.w=Math.max(16,Math.round(M.cw*e));M.h=Math.max(16,Math.round(M.ch*e));}
 pac=new MaxRectsPacker(AW,AH,0,{smart:false,pot:false,square:false,allowRotation:false});pac.addArray([...mats.values()].map(M=>({width:M.w+2*G,height:M.h+2*G,data:M})));if(pac.bins.length===1&&!pac.bins[0].rects.some(r=>r.oversized))break;}
console.log('escala do atlas',k.toFixed(2));
const at=Buffer.alloc(AW*AH*4);
for(const r of pac.bins[0].rects){const M=r.data;M.px=r.x+G;M.py=r.y+G;let c;
 if(M.img){const e=await sharp(M.img,{raw:{width:M.cw,height:M.ch,channels:4}}).removeAlpha().resize(M.w,M.h,{fit:'fill',kernel:'lanczos3'}).raw().toBuffer(),a=await sharp(M.img,{raw:{width:M.cw,height:M.ch,channels:4}}).extractChannel(3).resize(M.w,M.h,{fit:'fill'}).raw().toBuffer();const ac=a.length/(M.w*M.h);
  c=(x,y,o)=>{const i=y*M.w+x;at[o]=e[i*3];at[o+1]=e[i*3+1];at[o+2]=e[i*3+2];at[o+3]=M.m.getAlphaMode()==='OPAQUE'?255:a[i*ac];};}
 else c=(x,y,o)=>{at[o]=M.cor[0];at[o+1]=M.cor[1];at[o+2]=M.cor[2];at[o+3]=255;};
 for(let y=-G;y<M.h+G;y++)for(let x=-G;x<M.w+G;x++)c(Math.max(0,Math.min(M.w-1,x)),Math.max(0,Math.min(M.h-1,y)),((M.py+y)*AW+M.px+x)*4);}
const web=await sharp(at,{raw:{width:AW,height:AH,channels:4}}).resize(manto?3072:AW,manto?3072:AH).webp({quality:86,alphaQuality:90,effort:5,exact:true}).toBuffer();
await sharp(web).resize(1024).png().toFile(saida.replace('.glb','-atlas.png'));
// morphs usados em algum clipe guardado
const FORA=/^Pose T/,NOVO={'Parada':'idle','Andar':'walk','Correr':'run'};
const cab=partes.find(q=>q.n==='Cabeca'),tn=cab.me.getExtras().targetNames,usa=new Set();
for(const a of R.listAnimations())if(!FORA.test(a.getName()))for(const c of a.listChannels())if(c.getTargetPath()==='weights'&&c.getTargetNode()===cab.nd){const o=reais(c.getSampler().getOutput());for(let i=0;i<o.length;i++)if(Math.abs(o[i])>.02)usa.add(tn[i%tn.length]);}
const morphs=[...usa];console.log('expressões usadas',morphs.join(' '));
const buf=R.listBuffers()[0],tex=doc.createTexture('atlas').setImage(new Uint8Array(web)).setMimeType('image/webp');
doc.createExtension(ALL_EXTENSIONS.find(e=>e.EXTENSION_NAME==='EXT_texture_webp')).setRequired(true);
const mk=(n,mask,rg)=>{const m=doc.createMaterial(n).setBaseColorTexture(tex).setRoughnessFactor(rg).setMetallicFactor(0).setDoubleSided(true);if(mask)m.setAlphaMode('MASK').setAlphaCutoff(.5);return m;};
const grupos={rosto:{q:[],m:mk('rosto',0,.72)},corpo:{q:[],m:mk('corpo',0,.74)},recorte:{q:[],m:mk('recorte',1,.74)}};
for(const q of partes)grupos[FACE.test(q.n)?'rosto':q.mat.getAlphaMode()==='MASK'?'recorte':'corpo'].q.push(q);
// corpo recua 6 mm onde há roupa logo por fora (a malha leve não pode deixar a pele furar o tecido)
{const cel=.025,H=new Map(),ch=(x,y,z)=>x+','+y+','+z;for(const q of partes)if(/Blazer|Manga|Meia|Sapato|Saia|Corpete|Bota|Saiote|Bracadeira|Cinto|Colarinho/.test(q.n)&&!/Corpo/.test(q.n)){const a=q.p.getAttribute('POSITION').getArray();for(let i=0;i<a.length;i+=3){const k=ch(Math.floor(a[i]/cel),Math.floor(a[i+1]/cel),Math.floor(a[i+2]/cel));let l=H.get(k);if(!l)H.set(k,l=[]);l.push(a[i],a[i+1],a[i+2]);}}
 for(const q of partes)if(/Corpo$/.test(q.n)&&H.size){const A=q.p.getAttribute('POSITION'),a=new Float32Array(A.getArray()),n=q.p.getAttribute('NORMAL').getArray();let c=0;for(let i=0;i<a.length;i+=3){let ok=false;const X=Math.floor(a[i]/cel),Y=Math.floor(a[i+1]/cel),Z=Math.floor(a[i+2]/cel);
  for(let x=-1;x<2&&!ok;x++)for(let y=-1;y<2&&!ok;y++)for(let z=-1;z<2&&!ok;z++){const l=H.get(ch(X+x,Y+y,Z+z));if(l)for(let k=0;k<l.length;k+=3){const dx=l[k]-a[i],dy=l[k+1]-a[i+1],dz=l[k+2]-a[i+2],D=Math.hypot(dx,dy,dz);if(D<cel&&dx*n[i]+dy*n[i+1]+dz*n[i+2]>-.003){ok=true;break;}}}
  if(ok){c++;for(let k=0;k<3;k++)a[i+k]-=n[i+k]*.006;}}
  A.setArray(a);console.log('recuo',q.n,c,'de',a.length/3);}}
const scene=R.listScenes()[0],pai=cab.nd.getParentNode();let tot=0,antes=0;
let U0=9,U1=-9;for(const g in grupos){const {q,m}=grupos[g],P=[],N=[],U=[],J=[],WW=[],I=[],MT=g==='rosto'?morphs.map(()=>[]):[];let base=0;
 for(const e of q){const A=n=>e.p.getAttribute(n),pos=A('POSITION').getArray(),nor=A('NORMAL').getArray(),uv=A('TEXCOORD_0').getArray(),n=pos.length/3,M=mats.get(e.mat);
  let idx=new Uint32Array(e.p.getIndices().getArray());const t0=idx.length/3,t1=Math.round(alvo(e.n,t0));antes+=t0;
  if(t1<t0){const at2=new Float32Array(n*5);for(let i=0;i<n;i++){at2.set(nor.subarray(i*3,i*3+3),i*5);at2.set(uv.subarray(i*2,i*2+2),i*5+3);}
   const [r,er]=MeshoptSimplifier.simplifyWithAttributes(idx,new Float32Array(pos),3,at2,5,/Cabelo/.test(e.n)?[.04,.04,.04,.15,.15]:[.35,.35,.35,.6,.6],null,t1*3,.05,[]);idx=r;console.log(' ',e.n,t0,'->',r.length/3,'erro',er.toFixed(4));}
  const mapa=new Int32Array(n).fill(-1),us=[];for(const i of idx)if(mapa[i]<0){mapa[i]=base+us.length;us.push(i);}for(const i of idx)I.push(mapa[i]);base+=us.length;
  const jt=A('JOINTS_0'),wt=A('WEIGHTS_0'),el=[];const pt=e.p.listTargets(),nm=e.me.getExtras().targetNames||[];
  for(const i of us){P.push(pos[i*3],pos[i*3+1],pos[i*3+2]);N.push(nor[i*3],nor[i*3+1],nor[i*3+2]);
   if(M.img)U.push((M.px+(uv[i*2]*M.W-M.x0)/M.cw*M.w)/AW,(M.py+(uv[i*2+1]*M.H-M.y0)/M.ch*M.h)/AH);else U.push((M.px+4)/AW,(M.py+4)/AH);
   jt.getElement(i,el);J.push(...el.slice(0,4));wt.getElement(i,el);WW.push(...el.slice(0,4));
   if(MT.length)morphs.forEach((mn,k)=>{const ti=nm.indexOf(mn),d=ti<0?null:pt[ti].getAttribute('POSITION');if(d){d.getElement(i,el);MT[k].push(...el.slice(0,3));}else MT[k].push(0,0,0);});}}
 for(const u of U){if(!(u<=U1))U1=u;if(!(u>=U0))U0=u;}console.log('uv',U0,U1);const ac=(t,a)=>doc.createAccessor().setType(t).setArray(a).setBuffer(buf);
 const pr=doc.createPrimitive().setMaterial(m).setIndices(ac('SCALAR',new Uint32Array(I))).setAttribute('POSITION',ac('VEC3',new Float32Array(P))).setAttribute('NORMAL',ac('VEC3',new Float32Array(N))).setAttribute('TEXCOORD_0',ac('VEC2',new Float32Array(U))).setAttribute('JOINTS_0',ac('VEC4',new Uint16Array(J))).setAttribute('WEIGHTS_0',ac('VEC4',new Float32Array(WW)));
 for(const t of MT)pr.addTarget(doc.createPrimitiveTarget().setAttribute('POSITION',ac('VEC3',new Float32Array(t))));
 const me=doc.createMesh(g).addPrimitive(pr);if(MT.length){me.setExtras({targetNames:morphs});me.setWeights(morphs.map(()=>0));}
 const nd=doc.createNode('maga_'+g).setMesh(me).setSkin(skin);grupos[g].nd=nd;(pai||scene).addChild(nd);tot+=I.length/3;console.log(g,I.length/3,'tri',P.length/3,'vert');}
console.log('TRIÂNGULOS',antes,'->',tot);
// clipes
const ossoAntes=0;
for(const a of R.listAnimations()){if(FORA.test(a.getName())){for(const c of a.listChannels())c.dispose();for(const c of a.listSamplers())c.dispose();a.dispose();continue;}
 const nm=a.getName();a.setName(NOVO[nm]||nm);
 for(const c of a.listChannels()){const sp=c.getSampler();
  if(c.getTargetPath()==='weights'){if(c.getTargetNode()!==cab.nd){c.dispose();sp.dispose();continue;}
   const o=reais(sp.getOutput()),n=o.length/tn.length,v=new Float32Array(n*morphs.length);for(let i=0;i<n;i++)morphs.forEach((m,k)=>v[i*morphs.length+k]=o[i*tn.length+tn.indexOf(m)]);
   sp.setOutput(doc.createAccessor().setType('SCALAR').setArray(v).setBuffer(buf));c.setTargetNode(grupos.rosto.nd);}}}
for(const a of R.listAnimations()){const feito=new Map();let ult=0;for(const x of a.listSamplers()){const t=x.getInput().getArray();ult=Math.max(ult,t[t.length-1]);}
 if(ult<1.45)continue;for(const x of a.listSamplers()){const t=x.getInput().getArray();if(t.length<20)continue;const ks=[];for(let i=0;i<t.length;i+=2)ks.push(i);if(ks.at(-1)!==t.length-1)ks.push(t.length-1);
  const o=reais(x.getOutput()),w=o.length/t.length,v=new Float32Array(ks.length*w);ks.forEach((i,k)=>v.set(o.subarray(i*w,i*w+w),k*w));let ti=feito.get(t.length);if(!ti)feito.set(t.length,ti=doc.createAccessor().setType('SCALAR').setArray(new Float32Array(ks.map(i=>t[i]))).setBuffer(buf));
  x.setInput(ti);x.setOutput(doc.createAccessor().setType(x.getOutput().getType()).setArray(v).setBuffer(buf));}}
for(const q of partes)q.nd.dispose();for(const m of mats.keys())m.dispose();
await doc.transform(resample({tolerance:1e-3}),prune({keepLeaves:true,keepExtras:true}),dedup(),meshopt({encoder:MeshoptEncoder,level:'high',quantizePosition:14,quantizeNormal:10,quantizeTexcoord:14}));
await io.write(saida,doc);
const fs=await import('fs');console.log('ARQUIVO',(fs.statSync(saida).size/1e6).toFixed(2),'MB  textura',(web.length/1e6).toFixed(2),'MB');
