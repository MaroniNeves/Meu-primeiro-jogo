// Pele dos cervos com menos triângulos (erro de até 1,2 mm). uso: node tools/cervo-leve.mjs <pasta do meshoptimizer> <three.min.js copiado como .cjs>
import fs from 'fs';import vm from 'vm';import {createRequire} from 'module';
const {MeshoptSimplifier:S}=await import(process.argv[2]+'/index.js').catch(()=>import(process.argv[2]+'/meshopt_simplifier.module.js'));await S.ready;
const R=new URL('..',import.meta.url).pathname;const THREE=createRequire(import.meta.url)(process.argv[3]);
const ctx2=new Proxy({},{get:(t,k)=>k==='createRadialGradient'||k==='createLinearGradient'?()=>({addColorStop(){}}):k==='getImageData'||k==='createImageData'?(a,b,c,d)=>({data:new Uint8ClampedArray(((c||a)*(d||b))*4)}):(t[k]??(()=>{})),set:(t,k,v)=>(t[k]=v,true)});
const w={THREE,location:{search:''},navigator:{userAgent:'x',maxTouchPoints:0},matchMedia:()=>({matches:false}),performance,console,setTimeout:()=>0,setInterval:()=>0,addEventListener(){},document:{createElement:()=>({getContext:()=>ctx2,width:1,height:1}),addEventListener(){}},innerWidth:1600,innerHeight:900};w.window=w;
vm.createContext(w);vm.runInContext(fs.readFileSync(R+'animais-floresta.js','utf8'),w);
const cab=[],partes=[];for(const k of ['buck','doe','fawn']){const d=w.arcanoKitCervo.makeDeer(k);let o=0;const pc=[];d.root.traverse(m=>{if(m.isMesh){const n=m.geometry.index?m.geometry.index.count/3:m.geometry.attributes.position.count/3;if(!m.isSkinnedMesh){o+=n;pc.push((m.parent.type+':'+n));}}});
 const g=d.skin.geometry,P=new Float32Array(g.attributes.position.array),N=g.attributes.normal.array,C=g.attributes.color.array,I=new Uint32Array(g.index.array),nv=P.length/3;console.log(k,'pele',I.length/3,'x2, resto',o,pc.join(' '));
 const A=new Float32Array(nv*6);for(let i=0;i<nv;i++)for(let e=0;e<3;e++){A[i*6+e]=N[i*3+e];A[i*6+3+e]=C[i*3+e];}
const mm=1.2,[q]=S.simplifyWithAttributes(I,P,3,A,6,[.25,.25,.25,.6,.6,.6],null,300,mm/1000/S.getScale(P,3),[]);
 // só os vértices usados, na ordem em que aparecem
 const M=new Map(),L=[];const ix=new Uint16Array(q.length);q.forEach((v,i)=>{let j=M.get(v);if(j===undefined){M.set(v,j=L.length);L.push(v);}ix[i]=j;});
 const n=L.length,a=[1e9,1e9,1e9],b=[-1e9,-1e9,-1e9];for(const v of L)for(let e=0;e<3;e++){a[e]=Math.min(a[e],P[v*3+e]);b[e]=Math.max(b[e],P[v*3+e]);}const s=b.map((x,e)=>x-a[e]);
 const SI=g.attributes.skinIndex.array,SW=g.attributes.skinWeight.array,p=new Uint16Array(n*3),c=new Uint16Array(n*3),nn=new Int8Array(n*3),si=new Uint8Array(n*4),sw=new Uint8Array(n*4);
 L.forEach((v,i)=>{for(let e=0;e<3;e++){p[i*3+e]=Math.round((P[v*3+e]-a[e])/s[e]*65535);c[i*3+e]=Math.round(Math.max(0,Math.min(1,C[v*3+e]))*65535);nn[i*3+e]=Math.round(N[v*3+e]*127);}for(let e=0;e<4;e++){si[i*4+e]=SI[v*4+e];sw[i*4+e]=Math.round(SW[v*4+e]*255);}});
 console.log('  ->',q.length/3,'triangulos',n,'vertices cor max',Math.max(...C));let len=n*6+n*6+ix.length*2+n*3+n*8;const pad=(4-len%4)%4;
 cab.push({k,nv:n,ni:ix.length,a,s});partes.push(...[p,c,ix,nn,si,sw].map(x=>Buffer.from(x.buffer)),Buffer.alloc(pad));}
let h=JSON.stringify(cab);while((8+Buffer.byteLength(h))%4)h+=' ';const H=new Uint32Array([Buffer.byteLength(h),8+Buffer.byteLength(h)]);
fs.writeFileSync(R+'assets/cervo-pele.bin',Buffer.concat([Buffer.from(H.buffer),Buffer.from(h),...partes]));
