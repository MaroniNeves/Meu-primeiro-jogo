/* Cidade Aurora (site v71): a cidade dentro da muralha, em volta do morro do castelo.
   - Ruas de pedra: Alameda do Castelo (anel no pé do morro, com árvores), Rua do Comércio (anel do meio), Rua da
     Muralha (junto à muralha) e oito ruas que saem do castelo (a de 90° é a avenida do portão sul). Meio-fio, calçadas
     e postes de luz que acendem à noite.
   - Prédios com interior (porta que abre com E, móveis, colisão, chão de dentro, câmera no cômodo): três tavernas,
     loja de armas, ferreiro com forja acesa, duas lojas de poções, dois hotéis, livraria, sala de treinamento com
     pátio, casas elegantes (bairro norte) e casas simples.
   - Praças pequenas (poço, estátua, chafariz, mercado), praça do chafariz do castelo, feira na avenida do portão.
   - Túneis: seis passagens pela muralha no fim das estradas das vilas (ilha-central.js abre a muralha) e cinco
     túneis mágicos no pé do morro que levam ao porto e às quatro minas (e de lá de volta).
   - Cidade Alta (site v73): o morro do castelo inteiro vira dois terraços de pedra (plataformas por cima do morro; o
     terreno não muda). Terraço das Artes (N1, 5 m acima da alameda): muralha de frente com os túneis mágicos, escadarias
     duplas que sobem da alameda, lojas e casas de costas para o paredão do N2, passeio com vista, árvores e largos com
     chafariz de parede. Terraço Real (N2, no nível do pátio do castelo): templo, academia, guilda, banco, observatório,
     termas, quartel, estábulos, mansões e jardins de frente para o castelo; escadas em trincheira sobem do N1.
   Desempenho: fachadas fundidas por material em pedaços do anel; o interior de cada prédio é fundido à parte e só
   aparece perto dele; cores das paredes/telhados vêm da cor de vértice (um material para todas). */
(function(){
'use strict';
const T=window.THREE;if(!T)return;
const PI=Math.PI,TAU=2*PI,DEG=PI/180;
const C={x:0,z:-230},FY=10.09;                     // centro da cidade e topo do piso de pedra (ilha-central.js)
const MOBILE=/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent)||innerWidth<680;
const mkRng=s=>{s=(s>>>0)||1;return()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;};};
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
// site v101: fachadas de pedra clara, janelas em arco, telhados coloridos com aba, torrinhas e bandeirinhas (some com ?estilo=antigo)
const NOVO=!!(window.arcanoEstilo&&window.arcanoEstilo.ligado);
const angN=a=>{a%=TAU;return a<0?a+TAU:a;};
const dAng=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
const P=(r,a)=>({x:C.x+r*Math.cos(a),z:C.z+r*Math.sin(a)});               // polar (raio, ângulo) → mundo
const polar=(x,z)=>({r:Math.hypot(x-C.x,z-C.z),a:angN(Math.atan2(z-C.z,x-C.x))});
const ryDe=(fx,fz)=>Math.atan2(fx,fz);                                       // giro que leva o +z local para (fx,fz)

/* ---------- Planta ---------- */
const RUA={alameda:[70,75.5],comercio:[98.5,104.5],muralha:[118.5,123.5]};
// faixas de prédios: A (de frente para a alameda), B (costas com A, frente para a Rua do Comércio), C (frente para a Rua do Comércio)
const FAIXA={A:{f:78.5,max:9,dentro:true},B:{f:96.5,max:8,dentro:false},C:{f:106.5,max:10.5,dentro:true}};
const RADIAIS=[0,45,90,135,180,225,270,315];
const RAD_HW=3,AV_HW=5;                              // meia largura das ruas radiais e da avenida do portão
const PRACAS=[{a:45,tipo:'mercado',nome:'Praça do Mercado'},{a:135,tipo:'poco',nome:'Praça do Poço'},{a:225,tipo:'estatua',nome:'Praça do Herói'},{a:315,tipo:'chafariz',nome:'Praça das Fontes'}].map(p=>Object.assign(p,{r:101.5,R:11}));
const CHAF={r:88,R:14};                              // praça em volta do chafariz do castelo (castelo-anime.js)
// nicho dos teleportes: meia largura do vão, nascença do arco, fundo e altura do altar
const NICHO={hw:2.15,nasc:1.95,fundo:3.9,alto:.6,cz:-1.75,disco:.16};
// altura do piso no quadro do nicho (s: para o lado, q: para fora da parede, 0 na boca); null = fora dele
const nichoAltura=(s,q)=>{const N=NICHO;if(q<=.02){if(q<-N.fundo||Math.abs(s)>N.hw)return null;return Math.hypot(s,q-N.cz)<2.0?N.alto+N.disco:N.alto;}
 const d=Math.hypot(s,q);return d<2.2?N.alto:d<2.6?N.alto*2/3:d<3.0?N.alto/3:null;};
const FEIRA={hw:18,r0:105,r1:117.5};                 // feira dos dois lados da avenida, perto do portão
const PORTAIS=[{id:'porto',nome:'Porto dos Ventos',a:0},{id:'leste',nome:'Mina do Leste',a:22.5},{id:'estrada',nome:'Mina da Estrada',a:45},{id:'oeste',nome:'Mina do Oeste',a:135},{id:'antiga',nome:'Mina Antiga',a:180}];
// especiais por setor (setor s vai de RADIAIS[s] a RADIAIS[s+1]) e faixa
const ESPECIAIS={
 '1C':[{tipo:'hotel',nome:'Hotel Aurora'},{tipo:'taverna',nome:'Taverna do Javali Dourado'}],
 '1B':[{tipo:'pocoes',nome:'Elixires da Aurora'}],
 '2C':[{tipo:'taverna',nome:'Taverna da Lua Cheia'},{tipo:'livraria',nome:'Livraria Arcana'}],
 '2B':[{tipo:'pousada',nome:'Pousada do Viajante'}],
 '3C':[{tipo:'ferreiro',nome:'Forja do Martelo'},{tipo:'armas',nome:'Armaria Aurora'}],
 '7C':[{tipo:'taverna',nome:'Caneca do Dragão'}],
 '0C':[{tipo:'pocoes',nome:'Caldeirão Roxo'}]
};
const ELEGANTE=new Set([5,6]);                       // setores do bairro elegante (norte)
// Cidade Alta: raios (m do centro) e alturas dos terraços; faixa da escadaria do castelo (|x|<5,12 ao sul); ângulos (graus)
// das escadarias duplas da frente, das trincheiras N1→N2, dos largos do N1 e dos mirantes do N2
const ALTA={r1:[53.6,67.9],y1:15.14,r2:[36.3,53.6],faixa:5.12,frente:[67.5,112.5,157.5,225,270,315,337.5],trinch:[22.5,112.5,180,247.5,315],largos:[45,292.5],mirantes:[67.5,157.5,292.5]};
const GRANDE=new Set(['templo','academia','guilda','banco','observatorio','termas','quartel','estabulos','mansao']);
const LOJA=new Set(['taverna','armas','ferreiro','pocoes','livraria','alfaiataria','joalheria','padaria','encantamentos','cartografo','cha']);

/* ---------- Construtor: geometria fundida por material, cor por vértice ---------- */
const TILE={muralha:4.8,abobada:4.8,reboco:2.6,pedra:3.0,madeira:1.6,liso:1,rua:2.6,praca:3,guia:1.5,toldo:1,piso:1.8,areia:3,marmore:3.2,rustica:2.2,tijolo:1.4,folhas:1};
// v108: veneziana pintada em tons de cinza (a cor vem do prédio): moldura, travessas e réguas com luz e sombra, e o relevo
let M_VENEZ=null;function matVenez(){if(M_VENEZ)return M_VENEZ;const W=128,H=320,c=document.createElement('canvas'),b=document.createElement('canvas');c.width=b.width=W;c.height=b.height=H;const g=c.getContext('2d'),q=b.getContext('2d');
 let sd=77;const R=()=>{sd=(sd*1664525+1013904223)>>>0;return sd/4294967296;};g.fillStyle='#d6d6d6';g.fillRect(0,0,W,H);q.fillStyle='#a0a0a0';q.fillRect(0,0,W,H);
 const veio=(x,y,w,h,v)=>{for(let i=0;i<w*h/90;i++){g.fillStyle=R()<.5?'rgba(255,255,255,.10)':'rgba(0,0,0,.10)';const a=x+R()*w,o=y+R()*h;v?g.fillRect(a,o,1,8+R()*26):g.fillRect(a,o,8+R()*26,1);}};veio(0,0,W,H,true);
 const topo=.19*H;   // acima disto fica o arco (tábua lisa com moldura)
 const painel=(y0,y1)=>{const x0=17,x1=W-17,n=Math.round((y1-y0)/13),p=(y1-y0)/n;g.fillStyle='#4e4e4e';g.fillRect(x0-2,y0-2,x1-x0+4,y1-y0+4);q.fillStyle='#202020';q.fillRect(x0-2,y0-2,x1-x0+4,y1-y0+4);for(let i=0;i<n;i++){const y=y0+i*p,k=g.createLinearGradient(0,y,0,y+p);k.addColorStop(0,'#8a8a8a');k.addColorStop(.3,'#f4f4f4');k.addColorStop(.72,'#c4c4c4');k.addColorStop(.86,'#5c5c5c');k.addColorStop(1,'#3c3c3c');g.fillStyle=k;g.fillRect(x0,y,x1-x0,p);const z=q.createLinearGradient(0,y,0,y+p);z.addColorStop(0,'#707070');z.addColorStop(.75,'#f0f0f0');z.addColorStop(.8,'#303030');z.addColorStop(1,'#303030');q.fillStyle=z;q.fillRect(x0,y,x1-x0,p);}veio(x0,y0,x1-x0,y1-y0,false);
  g.strokeStyle='rgba(255,255,255,.55)';g.lineWidth=2;g.beginPath();g.moveTo(x0-3,y1+3);g.lineTo(x1+3,y1+3);g.lineTo(x1+3,y0-3);g.stroke();g.strokeStyle='rgba(0,0,0,.45)';g.beginPath();g.moveTo(x0-3,y1+3);g.lineTo(x0-3,y0-3);g.lineTo(x1+3,y0-3);g.stroke();};
 painel(topo+12,topo+(H-topo)*.5-9);painel(topo+(H-topo)*.5+9,H-16);g.fillStyle='rgba(0,0,0,.35)';g.fillRect(0,0,3,H);g.fillRect(W-3,0,3,H);g.fillRect(0,topo+(H-topo)*.5-1,W,1.5);g.fillStyle='rgba(255,255,255,.3)';g.fillRect(3,0,2,H);
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return M_VENEZ=new T.MeshStandardMaterial({color:'#ffffff',map:t,bumpMap:new T.CanvasTexture(b),bumpScale:.5,vertexColors:true,roughness:.85,name:'Veneziana pintada'});}
function Builder(){
 const buckets=new Map(),stack=[{m:new T.Matrix4(),uv:new T.Matrix4()}];
 const V=new T.Vector3(),Q=new T.Quaternion(),E=new T.Euler(),S=new T.Vector3(),A=new T.Vector3(),Nn=new T.Vector3(),Nu=new T.Vector3(),U3=new T.Vector3(),N3=new T.Matrix3(),Nuv=new T.Matrix3(),M4=new T.Matrix4();
 const top=()=>stack[stack.length-1];
 const B={
  // raiz: as coordenadas de textura passam a ser medidas neste sistema (o prédio), e não no mundo
  push(x,y,z,ry,raiz){M4.compose(V.set(x,y,z),Q.setFromEuler(E.set(0,ry||0,0)),S.set(1,1,1));const m=top().m.clone().multiply(M4);stack.push({m,uv:raiz?m.clone().invert():top().uv});},
  pop(){stack.pop();},
  add(key,geo,x,y,z,ry,o){o=o||{};
   M4.compose(V.set(x||0,y||0,z||0),Q.setFromEuler(E.set(o.rx||0,ry||0,o.rz||0,'YXZ')),S.set(o.sx||1,o.sy||1,o.sz||1)).premultiply(top().m);
   // v109: guarda os vértices com índice (os repetidos não são gravados de novo): mesma malha com bem menos memória
   const g=geo.index&&o.cores?geo.toNonIndexed():geo;if(!g.attributes.normal)g.computeVertexNormals();
   const Pp=g.attributes.position,Nr=g.attributes.normal,Uv=g.attributes.uv,n=Pp.count;
   N3.getNormalMatrix(M4);const uvM=top().uv;Nuv.getNormalMatrix(uvM);
   let b=buckets.get(key);if(!b){b={P:[],N:[],U:[],C:[],I:[]};buckets.set(key,b);}
   {const b0=b.P.length/3;if(g.index){const ix=g.index.array;for(let i=0;i<ix.length;i++)b.I.push(b0+ix[i]);}else for(let i=0;i<n;i++)b.I.push(b0+i);}
   if(NOVO&&key==='madeira'&&o.cor){const c=o.cor,mx=Math.max(c.r,c.g,c.b);if(mx<.27)o=Object.assign({},o,{cor:new T.Color(.36,.36*(.45+.35*c.g/mx),.36*(.22+.4*c.b/mx))});}   // site v101: nada de madeira quase preta
   const tile=o.tile||TILE[key]||2,cor=o.cor,cr=cor?cor.r:1,cg=cor?cor.g:1,cb=cor?cor.b:1,cores=o.cores,sj=o.sujo;   // sujo: [y0, y1, k] no mundo — abaixo de y0 a cor vale k
   for(let i=0;i<n;i++){A.fromBufferAttribute(Pp,i).applyMatrix4(M4);b.P.push(A.x,A.y,A.z);
    Nn.fromBufferAttribute(Nr,i).applyMatrix3(N3).normalize();b.N.push(Nn.x,Nn.y,Nn.z);
    if(o.keepUV&&Uv)b.U.push(Uv.getX(i)*(o.us||1)+(o.uo||0),Uv.getY(i)*(o.vs||1)+(o.vo||0));
    else{U3.copy(A).applyMatrix4(uvM);Nu.copy(Nn).applyMatrix3(Nuv);const ax=Math.abs(Nu.x),ay=Math.abs(Nu.y),az=Math.abs(Nu.z);let u,v;
     if(ay>=ax&&ay>=az){u=U3.x;v=U3.z;}else if(ax>=az){u=Nu.x>0?-U3.z:U3.z;v=U3.y;}else{u=Nu.z>0?U3.x:-U3.x;v=U3.y;}
     b.U.push(u/tile+(o.uo||0),v/tile+(o.vo||0));}
    if(cores)b.C.push(cores[i*3],cores[i*3+1],cores[i*3+2]);
    else{let f=1;if(sj){const t=Math.min(1,Math.max(0,(A.y-sj[0])/(sj[1]-sj[0])));f=sj[2]+(1-sj[2])*t;}b.C.push(cr*f,cg*f,cb*f);}}
   if(g!==geo)g.dispose();if(!o.manter)geo.dispose();},
  box(key,w,h,d,x,y,z,ry,o){B.add(key,new T.BoxGeometry(w,h,d),x,y,z,ry,o);},
  bloco(key,w,h,d,x,y,z,ry,o){B.add(key,new T.BoxGeometry(w,h,d),x,y+h/2,z,ry,o);},          // y = base
  cyl(key,r1,r2,h,x,y,z,seg,o){B.add(key,new T.CylinderGeometry(r1,r2,h,seg||10),x,y+h/2,z,0,o);},
  sph(key,r,x,y,z,o){B.add(key,new T.SphereGeometry(r,(o&&o.seg)||10,Math.max(5,((o&&o.seg)||10)>>1)),x,y,z,0,o);},
  // barra entre dois pontos (vigas, escoras, braços de ferro)
  barra(key,a,b,r,o){const d=new T.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]),L=d.length();const g=new T.CylinderGeometry(r,r,L,(o&&o.seg)||6);
   const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());g.applyQuaternion(q);g.translate((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2);B.add(key,g,0,0,0,0,o);},
  // caixa entre dois pontos (tábua de seção w × t)
  viga(key,a,b,w,t,o){const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],L=Math.hypot(dx,dy,dz);const g=new T.BoxGeometry(w,L,t);
   const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(dx/L,dy/L,dz/L));g.applyQuaternion(q);g.translate((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2);B.add(key,g,0,0,0,0,o);},
  // absorve as malhas de um grupo pronto (telhados das vilas, móveis): material → chave
  absorve(grp,chaveDe,o){grp.updateMatrixWorld(true);const inv=new T.Matrix4().copy(grp.matrixWorld).invert();
   grp.traverse(m=>{if(!m.isMesh)return;const k=chaveDe(m.material);if(!k)return;const g=m.geometry.clone();g.applyMatrix4(new T.Matrix4().multiplyMatrices(inv,m.matrixWorld));B.add(k,g,0,0,0,0,Object.assign({keepUV:true},o||{}));});},
  vazio(){return buckets.size===0;},
  finish(MATS,nome,opt){opt=opt||{};const grp=new T.Group();grp.name=nome;
   for(const [key,b] of buckets){if(!b.P.length)continue;const m=MATS[key]||(opt.mat&&opt.mat(key));if(!m){console.warn('[Cidade] sem material',key);continue;}
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(b.P,3));geo.setAttribute('normal',new T.Float32BufferAttribute(b.N,3));geo.setAttribute('uv',new T.Float32BufferAttribute(b.U,2));
    if(m.vertexColors)geo.setAttribute('color',new T.Float32BufferAttribute(b.C,3));geo.setIndex(b.P.length/3>65535?new T.Uint32BufferAttribute(b.I,1):new T.Uint16BufferAttribute(b.I,1));
    geo.computeBoundingSphere();const me=new T.Mesh(geo,m);me.name=nome+' · '+(key==='pedra'?'cantaria':key);/* 'pedra' no nome vira rocha (terreno-anime.js) */me.castShadow=opt.sombra!==false&&!m.transparent&&!(m.emissive&&(!NOVO||m.emissive.getHex())&&m.emissiveIntensity>.3);me.receiveShadow=true;grp.add(me);}
   buckets.clear();return grp;}
 };
 return B;
}
// funde um grupo de malhas soltas (móveis do moveis-anime.js) por material
function fundeGrupo(src,nome){src.updateMatrixWorld(true);const inv=new T.Matrix4().copy(src.matrixWorld).invert(),bk=new Map(),M4=new T.Matrix4();
 // v108: com índice (os vértices repetidos das peças curvas não são gravados de novo): mesma malha em menos da metade da memória
 src.traverse(o=>{if(!o.isMesh||o.userData.keep)return;const ms=Array.isArray(o.material)?o.material:[o.material];if(ms.length>1)return;const g=o.geometry.clone();
  g.applyMatrix4(M4.multiplyMatrices(inv,o.matrixWorld));const c=g.attributes.position.count;if(!g.attributes.uv)g.setAttribute('uv',new T.BufferAttribute(new Float32Array(c*2),2));if(!g.attributes.normal)g.computeVertexNormals();
  const m=ms[0];if(!bk.has(m))bk.set(m,[]);bk.get(m).push(g);});
 const out=new T.Group();out.name=nome;
 for(const [m,list] of bk){let n=0,ni=0;for(const g of list){n+=g.attributes.position.count;ni+=g.index?g.index.count:g.attributes.position.count;}const Pp=new Float32Array(n*3),N=new Float32Array(n*3),U=new Float32Array(n*2),Cc=m.vertexColors?new Float32Array(n*3).fill(1):null,I=n>65535?new Uint32Array(ni):new Uint16Array(ni);let off=0,oi=0;
  for(const g of list){const c=g.attributes.position.count;Pp.set(g.attributes.position.array,off*3);N.set(arcanoCru(g.attributes.normal),off*3);U.set(g.attributes.uv.array.subarray(0,c*2),off*2);if(Cc&&g.attributes.color)Cc.set(arcanoCru(g.attributes.color).subarray(0,c*3),off*3);
   if(g.index){const ix=g.index.array;for(let i=0;i<ix.length;i++)I[oi+i]=ix[i]+off;oi+=ix.length;}else{for(let i=0;i<c;i++)I[oi+i]=off+i;oi+=c;}off+=c;g.dispose();}
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(Pp,3));geo.setAttribute('normal',new T.BufferAttribute(N,3));geo.setAttribute('uv',new T.BufferAttribute(U,2));if(Cc)geo.setAttribute('color',new T.BufferAttribute(Cc,3));geo.setIndex(new T.BufferAttribute(I,1));
  geo.computeBoundingSphere();const me=new T.Mesh(geo,m);me.name=nome;me.castShadow=false;me.receiveShadow=true;out.add(me);}
 return out;}

/* ---------- Paredes com vãos de verdade (como vilas-estilos.js) ---------- */
function wallShape(L,H,cuts){const sh=new T.Shape(),notch=cuts.filter(c=>c.v0<=.02).sort((a,b)=>a.u0-b.u0);sh.moveTo(-L/2,0);
 for(const c of notch){sh.lineTo(c.u0,0);sh.lineTo(c.u0,c.v1);sh.lineTo(c.u1,c.v1);sh.lineTo(c.u1,0);}
 sh.lineTo(L/2,0);sh.lineTo(L/2,H);sh.lineTo(-L/2,H);sh.lineTo(-L/2,0);
 for(const c of cuts)if(c.v0>.02){const p=new T.Path();p.moveTo(c.u0,c.v0);p.lineTo(c.u1,c.v0);p.lineTo(c.u1,c.v1);p.lineTo(c.u0,c.v1);p.lineTo(c.u0,c.v0);sh.holes.push(p);}
 return sh;}
function wallPieces(L,H,cuts){const full=cuts.filter(c=>c.v0<=.02&&c.v1>=H-.001).sort((a,b)=>a.u0-b.u0),rest=cuts.filter(c=>!full.includes(c)),out=[];let a=-L/2;
 const seg=(x0,x1)=>{const len=x1-x0;if(len<.02)return;const cx=(x0+x1)/2,sub=rest.filter(c=>c.u1>x0&&c.u0<x1).map(c=>({u0:Math.max(c.u0,x0+.02)-cx,u1:Math.min(c.u1,x1-.02)-cx,v0:c.v0,v1:c.v1}));out.push({shape:wallShape(len,H,sub),cx});};
 for(const f of full){seg(a,f.u0);a=f.u1;}seg(a,L/2);return out;}

/* ---------- Instalação ---------- */
function instalar(){
 const api=window.arcanoWaterV1226,VM=window.__vm,AM=window.arcanoMoveis,AT=window.arcanoTex,O=window.arcanoObstacles,I=window.arcanoIsland;
 if(!api||!api.scene||!VM||!VM.mats||!VM.KIT||!AM||!O||!I||!window.arcanoVilasProntas||!window.arcanoCastleSite){setTimeout(instalar,500);return;}
 if(window.arcanoCidade)return;
 const t0=performance.now();
 try{constroi(api,VM,AM,AT,O,I);}catch(e){console.error('[Cidade] falhou',e);}
 window.arcanoCidadePronta=true;
 console.info('[Cidade] Cidade Aurora montada em '+Math.round(performance.now()-t0)+' ms');
}

function constroi(api,VM,AM,AT,O,I){
 const scene=api.scene,M=VM.mats,AMM=AM.M,R=mkRng(20261203);
 const OB=window.__obst,obst0={c:OB?OB.C.length:0,b:OB?OB.B.length:0},chaoExtra=[];   // exportação para o Godot (?raf=1 grava os obstáculos)
 const raiz=new T.Group();raiz.name='Cidade Aurora';scene.add(raiz);
 const CM=materiais(M,AT);
 const MATS=Object.assign({},CM,{vidro:M.glass,ferro:M.iron,ouro:M.gold,lanterna:M.lantern,agua:M.water,folha:M.leaf,folhaEsc:M.leafDark,rosa:M.pink,feno:M.hay,vermelho:M.red,azul:M.blue,verde:M.green,creme:M.cream,casca:M.bark,tecido:M.cloth,grama:M.turf,degrau:CM.pedra,runa:M.rune,venez:matVenez()});
 const BANCAS=[{f:['maca','laranja','pera','limao'],t:['uva','melancia','uvaV']},{f:['tomate','cenoura','berinjela','repolho'],t:['abobora','repolho','abobora']},{f:['pao','croissant','baguete','pao'],t:['queijo','baguete','queijo']},
  {f:['pessego','banana','macaV','maca'],t:['melancia','fatia','melancia']},{f:['limao','tomate','uva','laranja'],t:['abobora','cenoura','melancia']}];
 let nBanca=0;
 // site v109: lanterna sextavada, comida pintada e telescópio (feira-lanternas.js)
 const OX=window.arcanoObjetos,LAN=OX.lanterna();MATS.lanternaV=OX.matLanterna();MATS.comida=OX.matObjetos();
 const lant=(B,x,y,z,s,ry)=>{for(const [k,c] of [['ferro','ferro'],['ouro','ouro'],['lanternaV','vidro']])B.add(k,LAN[c],x,y,z,ry||0,{sx:s,sy:s,sz:s,keepUV:true,manter:true});};
 const poeFruta=(B,n,x,y,z,ry,s,rx,rz)=>B.add('comida',typeof n==='string'?OX.feira.fruta(n):n,x,y,z,ry||0,{sx:s||1,sy:s||1,sz:s||1,rx:rx||0,rz:rz||0,keepUV:true,manter:true});
 const pano=(B,L,x,y,z,ry,c)=>{const cs=new Float32Array(L.k.length*3);L.k.forEach((k,i)=>{cs[i*3]=c.r*k;cs[i*3+1]=c.g*k;cs[i*3+2]=c.b*k;});B.add('toldo',L.geo,x,y,z,ry||0,{keepUV:true,cores:cs});};
 const assa=(B,g)=>B.absorve(g,m=>{const k='oj:'+m.name;MATS[k]=m;return k;});
 const cor=h=>new T.Color(h);
 const DADOS={predios:[],ruas:[],pracas:PRACAS.map(p=>({x:P(p.r,p.a*DEG).x,z:P(p.r,p.a*DEG).z,R:p.R,nome:p.nome})),tuneis:[],portais:[],lugares:[]};

 /* ===== chão: ruas, meio-fio, praças ===== */
 const Bc=Builder();
 const anel=(r0,r1,a0,a1,key,y,o)=>{const seg=Math.max(4,Math.ceil((a1-a0)*r1/2.5));const g=new T.RingGeometry(r0,r1,seg,1,-a1,a1-a0);g.rotateX(-PI/2);g.translate(C.x,y,C.z);Bc.add(key,g,0,0,0,0,o);};
 // site v83: cada trecho de meio-fio entra em MEIOFIO e vira chão (antes era só desenho: o personagem pisava na rua, 8–12 cm
 // abaixo, e afundava ao cruzar a divisória entre a calçada/praça e a rua)
 const MEIOFIO=[];
 const meioFio=(r,a0,a1)=>{MEIOFIO.push({t:'a',r,a0,a1,y:FY+.10});const seg=Math.max(4,Math.ceil((a1-a0)*r/2.5));const g=new T.CylinderGeometry(r,r,.16,seg,1,true,PI/2-a1,a1-a0);g.translate(C.x,FY+.02,C.z);Bc.add('guia',g,0,0,0,0,{cor:cor('#c2b49e')});
  const t=new T.RingGeometry(r-.12,r+.12,seg,1,-a1,a1-a0);t.rotateX(-PI/2);t.translate(C.x,FY+.1,C.z);Bc.add('guia',t,0,0,0,0,{cor:cor('#cfc1a8')});};
 // cortes dos anéis: praças pequenas (Rua do Comércio), praça do chafariz (alameda/comércio na avenida)
 const cortes=(rm,extra)=>{const L=[];for(const p of PRACAS){if(Math.abs(rm-p.r)<p.R){const h=Math.sqrt(p.R*p.R-(rm-p.r)**2)-.6;L.push([p.a*DEG-h/rm,p.a*DEG+h/rm]);}}for(const e of (extra||[]))L.push(e);return L;};
 // trechos do anel fora dos cortes (nenhum corte passa pelo ângulo 0)
 const arcos=(rm,extra)=>{const L=cortes(rm,extra).map(([a,b])=>[angN(a),angN(a)+(b-a)]).sort((p,q)=>p[0]-q[0]),out=[];let a=0;
  for(const [c0,c1] of L){if(c0>a)out.push([a,c0]);a=Math.max(a,c1);}if(a<TAU)out.push([a,TAU]);return out;};
 for(const [nome,[r0,r1]] of Object.entries(RUA)){
  const rm=(r0+r1)/2,ext=nome==='comercio'?[[90*DEG-(CHAF.R+2)/rm,90*DEG+(CHAF.R+2)/rm]]:nome==='alameda'?[[90*DEG-5.1/rm,90*DEG+5.1/rm]]:[];
  for(const [a0,a1] of arcos(rm,ext)){anel(r0,r1,a0,a1,'rua',FY+.02);meioFio(r0,a0,a1);meioFio(r1,a0,a1);}
  DADOS.ruas.push({tipo:'anel',r0,r1});}
 // ruas radiais (avenida do portão: mais larga, só do lado de fora da praça do chafariz)
 const faixaRadial=(a,r0,r1,hw)=>{const d={x:Math.cos(a),z:Math.sin(a)},n={x:-d.z,z:d.x},Pp=[],U=[];
  const pts=[[r0,-hw],[r1,-hw],[r1,hw],[r0,hw]].map(([r,s])=>[C.x+d.x*r+n.x*s,FY+.025,C.z+d.z*r+n.z*s]);
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([...pts[0],...pts[2],...pts[1],...pts[0],...pts[3],...pts[2]],3));g.computeVertexNormals();
  if(g.attributes.normal.getY(0)<0){const p=g.attributes.position;for(let i=0;i<p.count;i+=3){const x=p.getX(i+1),y=p.getY(i+1),z=p.getZ(i+1);p.setXYZ(i+1,p.getX(i+2),p.getY(i+2),p.getZ(i+2));p.setXYZ(i+2,x,y,z);}g.computeVertexNormals();}
  Bc.add('rua',g,0,0,0,0);
  for(const s of [-1,1]){const a0=[C.x+d.x*r0+n.x*s*hw,FY,C.z+d.z*r0+n.z*s*hw],a1=[C.x+d.x*r1+n.x*s*hw,FY,C.z+d.z*r1+n.z*s*hw];
   const L=r1-r0,gm=new T.BoxGeometry(.24,.16,L);gm.rotateY(ryDe(d.x,d.z));gm.translate((a0[0]+a1[0])/2,FY+.02,(a0[2]+a1[2])/2);Bc.add('guia',gm,0,0,0,0,{cor:cor('#c6b8a2')});
   MEIOFIO.push({t:'s',x0:a0[0],z0:a0[2],x1:a1[0],z1:a1[2],y:FY+.10});}};
 for(const deg of RADIAIS){const a=deg*DEG;
  if(deg===90){faixaRadial(a,RUA.comercio[1],RUA.muralha[0],AV_HW);faixaRadial(a,RUA.muralha[1],127.6,AV_HW);continue;}
  const cortaPraca=PRACAS.find(p=>p.a===deg);
  for(const [r0,r1] of [[RUA.alameda[1],RUA.comercio[0]],[RUA.comercio[1],RUA.muralha[0]]]){
   let segs=[[r0,r1]];if(cortaPraca){const pr0=cortaPraca.r-cortaPraca.R+.8,pr1=cortaPraca.r+cortaPraca.R-.8;segs=segs.flatMap(([q0,q1])=>[[q0,Math.min(q1,pr0)],[Math.max(q0,pr1),q1]]).filter(([q0,q1])=>q1-q0>.3);}
   for(const [q0,q1] of segs)faixaRadial(a,q0,q1,RAD_HW);}
  DADOS.ruas.push({tipo:'radial',a:deg});}
 // praças: disco de laje em leque, borda de pedra, bancos e luzes (os enfeites vêm depois)
 const praca=(x,z,Rr,key)=>{MEIOFIO.push({t:'c',x,z,r0:Rr,r1:Rr+.25,y:FY+.12});const g=new T.CircleGeometry(Rr,48);g.rotateX(-PI/2);g.translate(x,FY+.04,z);Bc.add(key||'praca',g,0,0,0,0);
  const b=new T.CylinderGeometry(Rr+.25,Rr+.25,.18,64,1,true);b.translate(x,FY+.03,z);Bc.add('guia',b,0,0,0,0,{cor:cor('#c4b6a0')});
  const t=new T.RingGeometry(Rr,Rr+.25,64,1);t.rotateX(-PI/2);t.translate(x,FY+.12,z);Bc.add('guia',t,0,0,0,0,{cor:cor('#d4c6ae')});};
 for(const p of PRACAS){const w=P(p.r,p.a*DEG);praca(w.x,w.z,p.R);}
 {const w=P(CHAF.r,90*DEG);praca(w.x,w.z,CHAF.R);}
 // feira: lajes dos dois lados da avenida perto do portão
 {const a=90*DEG;for(const s of [-1,1]){const g=new T.PlaneGeometry(FEIRA.hw-AV_HW-.4,FEIRA.r1-FEIRA.r0);g.rotateX(-PI/2);const cx=s*(AV_HW+.2+(FEIRA.hw-AV_HW-.4)/2),cz=(FEIRA.r0+FEIRA.r1)/2;g.translate(C.x+cx,FY+.03,C.z+cz);Bc.add('praca',g,0,0,0,0);}}
 const chao=Bc.finish(MATS,'Cidade Aurora · ruas e praças',{sombra:false});raiz.add(chao);
 // site v83: chão do meio-fio — grade de 4 m com os trechos que passam por cada célula (consulta barata a cada passo)
 {const CEL=4,G=new Map(),pos=(x,z,e)=>{for(let i=Math.floor((x-.4)/CEL);i<=Math.floor((x+.4)/CEL);i++)for(let j=Math.floor((z-.4)/CEL);j<=Math.floor((z+.4)/CEL);j++){const k=i+','+j;let L=G.get(k);if(!L)G.set(k,L=[]);if(L[L.length-1]!==e)L.push(e);}};
  for(const e of MEIOFIO){
   if(e.t==='a'){const n=Math.max(2,Math.ceil((e.a1-e.a0)*e.r));for(let i=0;i<=n;i++){const a=e.a0+(e.a1-e.a0)*i/n;pos(C.x+Math.cos(a)*e.r,C.z+Math.sin(a)*e.r,e);}}
   else if(e.t==='s'){const n=Math.max(2,Math.ceil(Math.hypot(e.x1-e.x0,e.z1-e.z0)));for(let i=0;i<=n;i++)pos(e.x0+(e.x1-e.x0)*i/n,e.z0+(e.z1-e.z0)*i/n,e);}
   else{const rm=(e.r0+e.r1)/2;for(let a=0;a<TAU;a+=.5/rm)pos(e.x+Math.cos(a)*rm,e.z+Math.sin(a)*rm,e);}}
  (window.arcanoGroundOverrides=window.arcanoGroundOverrides||[]).push((x,z)=>{const L=G.get(Math.floor(x/CEL)+','+Math.floor(z/CEL));if(!L)return null;let y=null;
   for(const e of L){
    if(e.t==='a'){const dx=x-C.x,dz=z-C.z;if(Math.abs(Math.hypot(dx,dz)-e.r)>.12)continue;const a=angN(Math.atan2(dz,dx));if(!((a>=e.a0&&a<=e.a1)||(a+TAU>=e.a0&&a+TAU<=e.a1)))continue;}
    else if(e.t==='s'){const ux=e.x1-e.x0,uz=e.z1-e.z0,t=((x-e.x0)*ux+(z-e.z0)*uz)/(ux*ux+uz*uz);if(t<0||t>1)continue;const px=e.x0+ux*t-x,pz=e.z0+uz*t-z;if(px*px+pz*pz>.0144)continue;}
    else{const r=Math.hypot(x-e.x,z-e.z);if(r<e.r0||r>e.r1)continue;}
    if(y===null||e.y>y)y=e.y;}
   return y;});
  DADOS.meioFio=MEIOFIO.length;}

 /* ===== lotes ===== */
 const rect=(cx,cz,w,d,ry)=>{const c=Math.cos(ry),s=Math.sin(ry),pts=[];for(const [i,j] of [[-1,-1],[1,-1],[1,1],[-1,1],[0,-1],[1,0],[0,1],[-1,0],[0,0]])pts.push({x:cx+i*w/2*c+j*d/2*s,z:cz-i*w/2*s+j*d/2*c});return pts;};
 const reservas=[];   // retângulos já ocupados (pátio de treino etc.)
 const ocupado=(pts)=>{for(const q of pts){const pp=polar(q.x,q.z);
   if(Math.hypot(q.x-P(CHAF.r,90*DEG).x,q.z-P(CHAF.r,90*DEG).z)<CHAF.R+1.5)return true;
   if(Math.abs(q.x-C.x)<FEIRA.hw+1&&q.z>C.z&&pp.r>FEIRA.r0-1.5&&pp.r<FEIRA.r1+1)return true;
   if(Math.abs(q.x-C.x)<AV_HW+2.5&&q.z>C.z+60)return true;
   for(const p of PRACAS){const w=P(p.r,p.a*DEG);if(Math.hypot(q.x-w.x,q.z-w.z)<p.R+1.6)return true;}
   for(const deg of RADIAIS){const da=dAng(pp.a,deg*DEG);if(Math.cos(da)>0&&Math.abs(pp.r*Math.sin(da))<RAD_HW+1.6)return true;}
   for(const rv of reservas){const c=Math.cos(rv.ry),s=Math.sin(rv.ry),dx=q.x-rv.x,dz=q.z-rv.z,lx=dx*c-dz*s,lz=dx*s+dz*c;if(Math.abs(lx)<rv.w/2+.8&&Math.abs(lz)<rv.d/2+.8)return true;}}
  return false;};
 const lotes=[];
 const coloca=(setor,faixa,specs)=>{const F=FAIXA[faixa],a0=RADIAIS[setor]*DEG,a1=(setor===7?360:RADIAIS[setor+1])*DEG;
  let i=0,s=0;const rG=faixa==='B'?F.f-F.max:F.f;           // raio que governa o espaço (o mais apertado)
  const arc0=a0*rG+4.8,arc1=a1*rG-4.8;let cur=arc0;
  while(i<specs.length&&cur<arc1){const sp=specs[i],w=sp.w,d=Math.min(sp.d,F.max);if(cur+w>arc1)break;
   const ac=(cur+w/2)/rG,rc=F.dentro?F.f+d/2:F.f-d/2,c=P(rc,ac),fd=F.dentro?-1:1,ry=ryDe(fd*Math.cos(ac),fd*Math.sin(ac));
   if(ocupado(rect(c.x,c.z,w,d,ry))){cur+=1.2;continue;}
   lotes.push(Object.assign({},sp,{x:c.x,z:c.z,ry,w,d,a:ac,r:rc,setor,faixa}));cur+=w+(sp.folga||1.6);i++;}
  return i;};
 // pátio de treino e sala de treinamento ocupam as faixas A+B do setor 7
 const TREINO={setor:7,a:337*DEG};
 {const a=TREINO.a,rc=(FAIXA.A.f+FAIXA.B.f)/2,c=P(rc,a),ry=ryDe(Math.cos(a),Math.sin(a));
  lotes.push({tipo:'treino',nome:'Sala de Treinamento',w:21,d:15.5,x:c.x,z:c.z,ry,a,r:rc,setor:7,faixa:'AB'});reservas.push({x:c.x,z:c.z,w:21,d:15.5,ry});
  const a2=a+19.5/rc,c2=P(rc,a2);DADOS.patio={x:c2.x,z:c2.z,ry:ryDe(Math.cos(a2),Math.sin(a2)),w:15,d:15.5};reservas.push(DADOS.patio);}
 const casa=(tipo,Rr)=>{if(tipo==='elegante')return {tipo,w:11.5+Rr()*2.5,d:9,andares:3,folga:2.6+Rr()*1.4};return {tipo:'simples',w:7.2+Rr()*2.4,d:7+Rr()*1.5,andares:Rr()<.55?2:1+(Rr()<.5?0:2),folga:1.2+Rr()*1.6};};
 const DIM={hotel:{w:17,d:10.5,andares:4},pousada:{w:14,d:8,andares:3},taverna:{w:13,d:10,andares:2},pocoes:{w:8.6,d:8,andares:3},livraria:{w:10,d:9.5,andares:2},ferreiro:{w:15,d:10,andares:2},armas:{w:11,d:9.5,andares:2}};
 for(let s=0;s<8;s++)for(const f of ['A','B','C']){
  // o ferreiro ganha uma forja aberta ao lado; a taverna, um terraço com mesas
  const esp=[];for(const e of (ESPECIAIS[s+f]||[])){const b=Object.assign({},DIM[e.tipo],e,{folga:2.2});
   if(e.tipo==='ferreiro'){b.folga=.35;esp.push(b,{tipo:'forja',w:5.2,d:8,folga:2.2,nome:e.nome});}
   else if(e.tipo==='taverna'){b.folga=.35;esp.push(b,{tipo:'terraco',w:6.4,d:8,folga:2.2,nome:e.nome});}
   else esp.push(b);}
  const lista=[...esp];for(let k=0;k<14;k++){lista.push(casa(ELEGANTE.has(s)?'elegante':'simples',R));if(R()<.2)lista.push({tipo:'jardim',w:6+R()*3,d:8,folga:1.6});}
  coloca(s,f,lista);}
 /* ===== Cidade Alta: lotes nos dois terraços ===== */
 const Y1=ALTA.y1,Y2=window.arcanoCastleSite.y+.06;   // Terraço Real no nível do pátio do castelo (castelo-anime.js)
 {const R2=mkRng(73),meia=(hw,r)=>Math.asin(Math.min(1,hw/r));
  // percorre o anel a partir da escadaria do castelo (sentido crescente), pulando as reservas [ângulo em graus, meia largura em m]
  const anelLotes=(nv,lista,res)=>{const rG=nv.rG,aIni=90*DEG+meia(ALTA.faixa+1.4,rG),aFim=90*DEG+TAU-meia(ALTA.faixa+1.4,rG);
   const RS=res.map(([g,hw])=>{let c=g*DEG;while(c<aIni)c+=TAU;const h=meia(hw,rG);return [c-h,c+h];}).sort((p,q)=>p[0]-q[0]);
   let a=aIni,n=0;const L=lista.slice();
   // em cada trecho livre (até a próxima reserva) entra o primeiro da lista que couber: os especiais vêm antes, as casas tapam os vãos
   while(L.length){let lim=aFim,pula=null;for(const [r0,r1] of RS){if(a>=r0&&a<r1){pula=r1;break;}if(r0>=a){lim=r0;break;}}
    if(pula!=null){a=pula+.4/rG;continue;}
    const larg=sp=>sp.w+(sp.par?sp.folga+sp.par.w:0),k=L.findIndex(sp=>a+larg(sp)/rG<=lim);if(k<0){if(lim>=aFim)break;a=lim;continue;}
    const sp=L.splice(k,1)[0],poe=(o,a0)=>{const ac=a0+o.w/rG/2,rc=nv.rc(o),q=P(rc,ac);const{par,...r}=o;lotes.push(Object.assign(r,{x:q.x,z:q.z,ry:nv.ry(ac),a:angN(ac),r:rc,setor:Math.floor(angN(ac)/(45*DEG))%8,faixa:nv.faixa,yb:nv.yb}));n++;};
    poe(sp,a);if(sp.par)poe(sp.par,a+(sp.w+sp.folga)/rG);a+=(larg(sp)+((sp.par||sp).folga||1.6))/rG;}
   return n;};
  // N1: lojas e casas de costas para o paredão do N2 (fundo a 53,75 m), de frente para o passeio
  const N1=[],esp1=[{tipo:'alfaiataria',nome:'Alfaiataria Real',w:9,andares:2},{tipo:'cha',nome:'Casa de Chá Jasmim',w:10,andares:2},
   {tipo:'joalheria',nome:'Joalheria Estrela',w:8.2,andares:2},{tipo:'pousada',nome:'Hospedaria do Mirante',w:13,andares:3},
   {tipo:'padaria',nome:'Padaria do Morro',w:9,andares:2},{tipo:'encantamentos',nome:'Ateliê de Encantamentos',w:9.6,andares:3},
   {tipo:'taverna',nome:'Taverna do Mirante',w:12,andares:2},{tipo:'cartografo',nome:'Mapas e Rotas',w:8.6,andares:2},{tipo:'pocoes',nome:'Elixires do Alto',w:8.6,andares:3}];
  esp1.forEach((e,k)=>{const b=Object.assign({d:7.2+R2()*.4,folga:1.5},e);N1.push(b);if(e.tipo==='taverna'){b.folga=.35;b.par={tipo:'terraco',w:6.4,d:7.4,folga:1.6,nome:e.nome};}   // o terraço da taverna vai colado nela
   for(let q=0;q<(k%2?2:1);q++)N1.push(R2()<.42?{tipo:'elegante',w:11+R2()*2,d:7.6,andares:3,folga:1.4+R2()}:{tipo:'simples',w:7.2+R2()*2.2,d:7+R2()*.6,andares:2+(R2()<.3?1:0),folga:1.2+R2()*1.2});});
  for(let q=0;q<6;q++)N1.push(R2()<.4?{tipo:'elegante',w:11+R2()*2,d:7.6,andares:3,folga:1.4+R2()}:{tipo:'simples',w:7.2+R2()*2.2,d:7+R2()*.6,andares:2,folga:1.2+R2()*1.2});
  const r1f=ALTA.r1[0]+.15;
  anelLotes({rG:r1f,rc:sp=>r1f+sp.d/2,ry:a=>ryDe(Math.cos(a),Math.sin(a)),yb:Y1,faixa:'N1'},N1,[...ALTA.trinch.map(t=>[t,2.5]),...ALTA.largos.map(t=>[t,5.6])]);
  // N2: prédios grandes de frente para o castelo (frente a 41,6 m), fundos a ~51 m (passeio da borda atrás)
  const N2=[{tipo:'templo',nome:'Templo da Aurora',w:13,d:9.4,andares:1},{tipo:'academia',nome:'Academia Arcana',w:15.5,d:9.4,andares:3},
   {tipo:'guilda',nome:'Guilda dos Aventureiros',w:14,d:9.2,andares:3},{tipo:'banco',nome:'Banco Real',w:12,d:9,andares:2},
   {tipo:'observatorio',nome:'Observatório Real',w:10.5,d:9.4,andares:2},{tipo:'termas',nome:'Termas Reais',w:14,d:9.4,andares:1},
   {tipo:'quartel',nome:'Quartel da Guarda Real',w:14.5,d:9.2,andares:2},{tipo:'estabulos',nome:'Estábulos Reais',w:13,d:9,andares:1},
   {tipo:'mansao',w:12.5,d:9,andares:3},{tipo:'jardim',w:8.5,d:9,nome:'Jardim Real'},{tipo:'mansao',w:12,d:9,andares:3},{tipo:'jardim',w:8.5,d:9,nome:'Jardim das Rosas'},{tipo:'mansao',w:12,d:9,andares:3}].map(o=>Object.assign({folga:2.0},o));
  anelLotes({rG:41.6,rc:sp=>41.6+sp.d/2,ry:a=>ryDe(-Math.cos(a),-Math.sin(a)),yb:Y2,faixa:'N2'},N2,[...ALTA.trinch.map(t=>[t,2.7]),...ALTA.mirantes.map(t=>[t,3.0])]);}
 lotes.forEach((l,i)=>{l.v=i;l.seed=1000+i*37;});
 {let k=0;for(const l of lotes)if(l.tipo==='jardim'&&l.yb==null&&(k++%2===0))l.tipo='patio';}   // site v76: pátios residenciais
 DADOS.predios=lotes;
 const ICONE={taverna:0,armas:1,ferreiro:2,pocoes:3,livraria:4,hotel:5,pousada:5,treino:6,templo:8,academia:9,guilda:10,banco:11,observatorio:12,termas:13,quartel:14,estabulos:15,
  alfaiataria:16,joalheria:17,padaria:18,encantamentos:19,cartografo:20,cha:21};
 const portasInst=[],caixaClique=new T.BoxGeometry(1,1,1),pickM=new T.MeshBasicMaterial({visible:false});
 const mesh=(g,geo,m,x,y,z,ry,rx,rz)=>{const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.rotation.set(rx||0,ry||0,rz||0);g.add(o);return o;};
 const ext=new Map(),det=new Map();   // estrutura fundida por setor; detalhes (molduras, flores, bancos) por setor + faixa, somem de longe
 const BxDe=(l)=>{const k=''+l.setor;if(!ext.has(k))ext.set(k,Builder());return ext.get(k);};
 const BdDe=(l)=>{const k=l.setor+(l.faixa==='C'?'C':'AB');if(!det.has(k))det.set(k,Builder());return det.get(k);};
 const FLOR=['#ff7aa8','#ffd35a','#e04a3a','#5a8fe0','#c86be0'].map(h=>new T.Color(h));
 const salas=[];
 const ESTATUAS=[];let kPat=0;   // site v77: lugares das estátuas de heróis (praças e pátios)

 // ---------- um prédio ----------
 function predio(l,Bx){
  const tp=l.tipo,Rr=mkRng(l.seed),pal=paleta(l,Rr),w=l.w,d=l.d,nA=l.andares||2,yb=l.yb??FY,
   hT=tp==='treino'?6.2:tp==='templo'?7.4:tp==='termas'?5.0:tp==='estabulos'?4.6:GRANDE.has(tp)?4.0:3.6,hU=GRANDE.has(tp)?3.2:2.85+(l.seed%7)*.07,topo=hT+(nA-1)*hU,WT=.28,F0=.18,Bd=BdDe(l);
  Bx.push(l.x,yb,l.z,l.ry,true);Bd.push(l.x,yb,l.z,l.ry,true);
  const jet=nA>1&&pal.jet?pal.jet:0,Wu=w+2*jet,Du=d+2*jet;   // site v77: andares de cima avançados sobre a rua (jet) em parte das casas
  // base de pedra
  Bx.box('pedra',w+.36,.32,d+.36,0,F0-.16,0,0,{cor:pal.base});
  // ---- aberturas do térreo
  const loja=LOJA.has(tp),grande=GRANDE.has(tp),largo=w>=9.5;
  const pw=tp==='treino'?2.6:tp==='templo'?2.4:tp==='estabulos'?3.0:(tp==='hotel'||grande)?2.0:1.35,ph=tp==='treino'||tp==='templo'||tp==='estabulos'?3.1:grande?2.8:2.45;
  const px=tp==='treino'||tp==='hotel'||grande||(largo&&!loja)?0:(loja?-(w/2)+2.0:(Rr()<.5?-1:1)*(w/2-1.6));
  const furos=[];   // {f:face 0 frente 1 fundo 2 direita 3 esquerda, u, w, y0, y1}
  furos.push({f:0,u:px,w:pw,y0:0,y1:ph,porta:true});
  const jan=(f,u,ww,y0,y1,vit)=>furos.push({f,u,w:ww,y0,y1,vit});
  const alto=tp==='treino'?[3.2,5.0]:tp==='templo'?[2.2,6.2]:tp==='termas'?[1.4,3.8]:tp==='estabulos'?[2.0,3.2]:[1.0,2.4];   // janelas dos fundos e dos lados
  if(loja){const livre=[px+pw/2+.6,w/2-.6];const n=Math.max(1,Math.floor((livre[1]-livre[0])/3.0));const st=(livre[1]-livre[0])/n;for(let k=0;k<n;k++)jan(0,livre[0]+st*(k+.5),Math.min(2.4,st-.6),.6,2.55,true);}
  else if(tp==='treino'){for(const u of [-7,-3.5,3.5,7])jan(0,u,1.4,3.0,5.2);}
  else if(tp==='templo'){for(const s of [-1,1])jan(0,s*(w/2-2.3),1.2,2.2,6.2);}
  else if(tp==='termas'){for(let u=-w/2+1.8;u<=w/2-1.8;u+=2.6)if(Math.abs(u-px)>pw/2+1.0)jan(0,u,1.2,1.4,3.8);}
  else if(tp==='estabulos'){for(const s of [-1,1])jan(0,s*(w/2-2.4),1.4,2.0,3.2);}
  else{const us=[];for(let u=-w/2+1.4;u<=w/2-1.4;u+=2.4)if(Math.abs(u-px)>pw/2+.9)us.push(u);for(const u of us)jan(0,u,1.05,1.0,2.45);}
  {const n=Math.max(1,Math.floor(w/3.2));for(let k=0;k<n;k++)jan(1,-w/2+(k+.5)*w/n,1.0,alto[0],alto[1]);}
  if(d>=7)for(const f of [2,3]){if(tp==='templo'){for(const u of [-d/4,d/4])jan(f,u,1.1,alto[0],alto[1]);}else jan(f,(Rr()-.5)*(d-4),1.0,alto[0],alto[1]);}
  // ---- paredes ocas do térreo
  const FACE_RY=[0,PI,PI/2,-PI/2],paredeKey=pal.terreo;
  for(let fi=0;fi<4;fi++){const L=fi<2?w:d-2*WT,off=fi<2?d/2:w/2,cuts=[],H=hT-F0;
   for(const h of furos){if(h.f!==fi)continue;const v0=Math.max(0,h.y0),v1=Math.min(H,h.y1);cuts.push({u0:Math.max(-L/2+.2,h.u-h.w/2),u1:Math.min(L/2-.2,h.u+h.w/2),v0:v0<.05?0:v0,v1});}
   for(const pc of wallPieces(L,H,cuts)){const g=new T.ExtrudeGeometry(pc.shape,{depth:WT,bevelEnabled:false});g.translate(pc.cx,F0,off-WT);g.rotateY(FACE_RY[fi]);Bx.add(paredeKey,g,0,0,0,0,{cor:pal.parede1,sujo:[yb+F0,yb+F0+1.8,.62]});}}
  // faixa entre o térreo e os andares de cima
  if(nA>1){Bx.box(jet?'madeira':'pedra',Wu+.22,.24,Du+.22,0,hT+.02,0,0,{cor:jet?pal.madeira:pal.friso});
   if(jet){for(let x=-w/2+.35;x<=w/2-.3;x+=1.1)Bx.box('madeira',.13,.28,jet+.06,x,hT-.13,d/2+jet/2,0,{cor:pal.madeira});for(let z=-d/2+.5;z<=d/2-.4;z+=1.2)for(const sx of [-1,1])Bx.box('madeira',jet+.06,.28,.13,sx*(w/2+jet/2),hT-.13,z,0,{cor:pal.madeira});}
   // andares de cima maciços (o personagem só entra no térreo); o topo encosta no telhado
   const hb=topo+.12-(hT+.14);Bx.box(pal.cima,Wu,hb,Du,0,hT+.14+hb/2,0,0,{cor:pal.parede});}
  else Bx.box(pal.cornija||'madeira',w+.2,.16,d+.2,0,hT+.04,0,0,{cor:pal.cornija==='pedra'?pal.friso:pal.madeira});
  // cantoneiras de pedra (quinas)
  if(pal.quinas)for(const sx of [-1,1])for(const sz of [-1,1])for(let y=F0+.2;y<hT-.3;y+=.62){const g=NOVO&&Math.round((y-F0)/.62)%2;Bd.box('pedra',g?.62:.42,NOVO?.5:.28,g?.42:.62,sx*(w/2-(g?.22:.12)),y+.14,sz*(d/2-(g?.12:.22)),0,{cor:pal.friso});}
  if(NOVO)pedraria(l,Bx,Bd,{w,d,Wu,Du,hT,hU,topo,F0,pal,furos,nA,jet});
  // ---- janelas, portas e enfeites
  const janela=(x,y,z,ry,jw,jh,o)=>{o=o||{};Bx.push(x,y,z,ry);Bd.push(x,y,z,ry);
   Bx.box('vidro',jw,jh,.06,0,0,o.furo?-.09:.02,0,{keepUV:true});
   const fm=o.moldura||pal.madeira;Bx.box('madeira',jw+.26,.12,.2,0,-jh/2-.06,.06,0,{cor:fm});Bd.box('madeira',jw+.22,.1,.16,0,jh/2+.05,.05,0,{cor:fm});
   for(const s of [-1,1])Bd.box('madeira',.1,jh,.14,s*(jw/2+.05),0,.04,0,{cor:fm});
   Bd.box('madeira',jw,.05,.08,0,jh*.08,.05,0,{cor:fm});Bd.box('madeira',.05,jh,.08,0,0,.05,0,{cor:fm});
   if(o.hood&&!pal.arcos){Bd.box('pedra',jw+.5,.1,.26,0,jh/2+.26,.11,0,{cor:pal.friso});Bd.box('pedra',jw+.34,.07,.2,0,jh/2+.17,.09,0,{cor:pal.friso});}   // site v77: cornija sobre as janelas das casas nobres
   if(pal.arcos){const pe=pal.enx,mk=pe?'madeira':'pedra',cP=pe?cor('#b98a58'):pal.friso,e=pe?.1:.15,H=jh/2+.06;   // moldura de pedra: ombreiras, arco com chave e peitoril sobre mísulas
    for(const s of [-1,1])Bd.box(mk,e,jh+.12,.2,s*(jw/2+.1+e/2),0,.08,0,{cor:cP});
    Bd.add(mk,arcoGeo(jw/2+.1,e+.05),0,H,.0,0,{cor:cP,manter:true});Bx.add('vidro',luneta(jw/2+.1),0,H,.035,0,{manter:true});Bd.box('madeira',.05,(jw/2+.1)*.6,.06,0,H+(jw/2+.1)*.3,.05,0,{cor:fm});
    Bd.box(mk,.2,.34,.28,0,H+(jw/2+.1)*.62+e*.7,.1,0,{cor:cP});Bd.box(mk,jw+.66,.13,.34,0,-jh/2-.12,.12,0,{cor:cP});
    for(const s of [-1,1])Bd.box(mk,.14,.2,.2,s*jw*.36,-jh/2-.27,.08,0,{cor:cP});}
   // v108: veneziana do tamanho exato de meia janela (com o mesmo arco), presa por dobradiças na moldura; abre até onde houver
   // espaço (antes era uma tábua reta solta na parede, que passava por cima da porta e da janela vizinha)
   if(o.venez&&!(pal.arcos&&(jw>1.3||o.sacada))){const e=pal.arcos?(pal.enx?.1:.15):0,r=jw/2+.1,vw=(pal.arcos?r:jw/2)-.012,dob=jw/2+.1+e+.012,zf=pal.enx?.15:.1,H=jh/2+.06;
    for(const s of [-1,1]){const esp=o.esp?o.esp[s<0?0:1]:9,k=(esp-dob)/vw,th=k>=1.02?.13:Math.min(1.5,Math.acos(Math.max(.02,Math.min(.99,k)))),c2=o.venez;
     Bx.push(s*dob,0,zf,-s*th);Bd.push(s*dob,0,zf,-s*th);Bx.add('venez',venezGeo(vw,jh,pal.arcos?r:0,H,s),0,0,0,0,{cor:o.venez,manter:true,keepUV:true});
     for(const yy of [-jh*.36,jh*.36])Bd.box('ferro',vw*.62,.035,.075,s*vw*.31,yy,0,0);
     Bx.pop();Bd.pop();}}
   if(o.flor){Bd.box('madeira',jw+.24,.2,.3,0,-jh/2-.26,.2,0,{cor:pal.madeira});for(let i=0;i<4;i++){const xf=-jw*.36+i*jw*.24;Bd.add('folhas',FOLHA,xf+.06,-jh/2-.13,.25,0,{sx:.07,sy:.09,sz:.07,rx:.9,rz:i%2?.7:-.7,cor:VERDES[i%VERDES.length],manter:true});flor(Bd,xf,-jh/2-.04,.22,.095,FLOR[(i+Math.floor(Math.abs(x)*3))%FLOR.length],RFL);}}
   if(o.sacada){const L=o.sacadaL||jw+.6,xc=o.sacadaX||0;Bx.box('pedra',L+.12,.12,.72,xc,-jh/2-.12,.38,0,{cor:pal.friso});gradeFerro(Bd,xc-L/2,xc+L/2,.72,-jh/2-.06,.86,.66);maosFrancesas(Bd,[xc-L/2+.22,xc+L/2-.22],-jh/2-.18);}   // site v76: ferro trabalhado
   Bx.pop();Bd.pop();};
  // espaço livre de cada lado da janela (até a porta, a janela vizinha ou a quina), para a veneziana não invadir
  const espaco=(fi,h)=>[-1,1].map(g=>{const L=(fi<2?w:d)/2;let m=L-.16-g*h.u;for(const q of furos){if(q===h||q.f!==fi||Math.sign(q.u-h.u)!==g)continue;m=Math.min(m,Math.abs(q.u-h.u)-(q.porta?q.w/2+.26:0)*1-(q.porta?0:Math.abs(q.u-h.u)/2+.02));}return m;});
  // térreo: janelas nos vãos
  for(const h of furos){if(h.porta)continue;const fi=h.f,yc=F0+(h.y0+h.y1)/2;const [x,z,ry]=fi===0?[h.u,d/2-WT/2,0]:fi===1?[-h.u,-d/2+WT/2,PI]:fi===2?[w/2-WT/2,-h.u,PI/2]:[-w/2+WT/2,h.u,-PI/2];
   janela(x+(fi===2?WT/2:fi===3?-WT/2:0),yc,z+(fi===0?WT/2:fi===1?-WT/2:0),ry,h.w,h.y1-h.y0,{furo:true,venez:h.vit?null:pal.venez,flor:!h.vit&&l.tipo==='simples'&&fi===0,esp:espaco(fi,h)});}
  // andares de cima: janelas na face do bloco
  const Rf=mkRng(l.seed+777),florido=['simples','elegante','mansao','pousada','taverna','padaria','cha','hotel','guilda'].includes(l.tipo);
  // site v76: varanda corrida (mansão, hotel, hospedaria) e sacadas também em tavernas, guilda, padaria, casa de chá... e algumas casas
  const Rs=mkRng(l.seed+909),corrida=['hotel','pousada'].includes(l.tipo)&&Rs()<.6,extra=['taverna','guilda','padaria','cha','elegante','alfaiataria','joalheria'].includes(l.tipo)||(l.tipo==='simples'&&Rs()<.25);
  for(let a=1;a<nA;a++){const yc=hT+(a-1)*hU+hU*.52+.1,jh=l.tipo==='hotel'?1.6:1.35;
   const nF=Math.max(1,Math.floor(Wu/2.6)),nL=Math.max(1,Math.floor(Du/3.3));
   const kS=Math.floor(Rs()*nF);
   for(let k=0;k<nF;k++){const u=-Wu/2+(k+.5)*Wu/nF,sac=corrida&&a===1?(k===0?{sacadaL:Wu-.9,sacadaX:-u}:null):(((pal.sacadas&&(a===1||l.tipo==='hotel')&&k%2===(nF>2?1:0))||(extra&&a===1&&k===kS))&&!(l.tipo==='mansao'&&a===1&&Math.abs(u)<2.7))?{}:null;
    janela(u,yc,Du/2,0,.95,jh,Object.assign({hood:pal.molduras,venez:pal.venez,esp:[Wu/nF/2-.02,Wu/nF/2-.02],flor:florido&&(a===1||Rf()<.3)&&Rf()<(l.tipo==='simples'?1:.7),sacada:!!sac},sac||{}));janela(-u,yc,-Du/2,PI,.95,jh,{venez:pal.venez,esp:[Wu/nF/2-.02,Wu/nF/2-.02]});}
   for(let k=0;k<nL;k++){const u=-Du/2+(k+.5)*Du/nL;const el=[Du/nL/2-.02,Du/nL/2-.02];janela(Wu/2,yc,-u,PI/2,.9,jh,{venez:pal.venez,esp:el});janela(-Wu/2,yc,u,-PI/2,.9,jh,{venez:pal.venez,esp:el});}}
  // enxaimel nos andares de cima (frechal, montantes, travessas e escoras ligados)
  if(pal.enx&&nA>1)enxaimel(Bx,Wu,Du,hT+.14,topo,pal);
  if(pal.enx)for(const sx of [-1,1])for(const sz of [-1,1])Bx.box('madeira',.2,hT-F0-.02,.2,sx*(w/2+.01),F0+(hT-F0)/2,sz*(d/2+.01),0,{cor:pal.madeira});   // site v77: esteios nas quinas do térreo (mesma estrutura do enxaimel de cima)
  // porta: batentes, verga, degrau (a folha é separada e abre)
  {const fz=d/2;for(const s of [-1,1])Bx.box('pedra',.22,ph+.1,.34,px+s*(pw/2+.11),F0+(ph+.1)/2,fz-.08,0,{cor:pal.friso});
   Bx.box('pedra',pw+.66,.26,.36,px,F0+ph+.13,fz-.07,0,{cor:pal.friso});
   // v108: caixonete de madeira no vão (a folha da porta encosta nele por dentro: some a fresta), com friso, soleira e guarnição interna
   {const cm=pal.madeira,cf=cm.clone().multiplyScalar(1.22),zc=fz-WT/2+.012,dz=WT-.075;for(const s of [-1,1]){Bx.box('madeira',.1,ph,dz,px+s*(pw/2-.05),F0+ph/2,zc,0,{cor:cm});Bd.box('madeira',.03,ph-.05,.03,px+s*(pw/2-.072),F0+ph/2,fz-.012,0,{cor:cf});Bx.box('madeira',.15,ph+.12,.05,px+s*(pw/2+.072),F0+(ph+.12)/2,fz-WT-.05,0,{cor:cm});}
    Bx.box('madeira',pw,.11,dz,px,F0+ph-.055,zc,0,{cor:cm});Bd.box('madeira',pw-.16,.03,.03,px,F0+ph-.105,fz-.012,0,{cor:cf});Bx.box('madeira',pw+.3,.15,.05,px,F0+ph+.075,fz-WT-.05,0,{cor:cm});Bx.box('madeira',pw-.02,.035,WT+.04,px,F0+.01,fz-WT/2,0,{cor:cm});}
   Bx.box('pedra',pw+.8,.16,.7,px,.08,fz+.36,0,{cor:pal.base});
   for(const s of [-1,1]){Bx.box('ferro',.05,.05,.44,px+s*(pw/2+.55),F0+ph+.17,fz+.22);Bx.box('ferro',.12,.34,.03,px+s*(pw/2+.55),F0+ph+.08,fz+.015);Bx.barra('ferro',[px+s*(pw/2+.55),F0+ph-.06,fz+.02],[px+s*(pw/2+.55),F0+ph+.16,fz+.28],.015);lant(Bx,px+s*(pw/2+.55),F0+ph-.2,fz+.37,.58);}}
  // telhado
  const telhaK=pal.telhado.r>pal.telhado.b*1.15?'telhaC':'telha';   // site v79: barro capa-canal nos telhados vermelhos; escama de ardósia nos azulados
  const tel=new T.Group();let rise=l.tipo==='treino'?3.4:Math.min(4.2,Math.max(2.2,Du*.42));
  // água-furtada (site v77): caixinha com janela e telhado próprio na água da frente
  const agua=(g,xd)=>{const hw=Du/2+.6,yS=z=>topo+.12+rise*(1-z/hw),zf=Du/2-.3,y0=yS(zf)-.05,hD=1.0,y1=y0+hD,zb=hw*(1-(y1-topo-.12)/rise)-.1;if(zb>=zf-.6)return;
   const dw=1.0,dd=zf-zb;Bx.box(pal.cima,dw,hD+.1,dd,xd,y0-.05+(hD+.1)/2,(zf+zb)/2,0,{cor:pal.parede});
   Bx.box('vidro',.62,.62,.05,xd,y0+.5,zf+.02,0,{keepUV:true});for(const s of [-1,1])Bd.box('madeira',.08,.72,.1,xd+s*.35,y0+.5,zf+.03,0,{cor:pal.madeira});
   Bd.box('madeira',.8,.08,.12,xd,y0+.14,zf+.04,0,{cor:pal.madeira});Bd.box('madeira',.8,.08,.1,xd,y0+.86,zf+.03,0,{cor:pal.madeira});
   const sub=new T.Group();sub.rotation.y=PI/2;sub.position.set(xd,0,(zf+zb)/2);g.add(sub);VM.gableRoof(sub,dd+.1,dw+.12,.5,CM.telha,CM[pal.cima]||CM.reboco,0,y1,0,.12,.2,2.6);};
  if(pal.plano)telhadoPlano(Bx,w,d,topo,pal);
  else{
   // templo: cumeeira de frente (frontão na fachada) e o telhado avança sobre o pórtico
   if(pal.frontao){const ext=tp==='templo'?2.2:0,sub=new T.Group();sub.rotation.y=PI/2;sub.position.z=ext/2;tel.add(sub);VM.gableRoof(sub,d+ext,w,w*.26,CM.telha,CM[pal.cima]||CM.reboco,0,topo+.12,0,.5,.45,2.6);}
   else if(pal.frontaoCasa){rise=Math.min(4.6,Wu*.46);const sub=new T.Group();sub.rotation.y=PI/2;tel.add(sub);VM.gableRoof(sub,Du,Wu,rise,CM.telha,CM[pal.cima]||CM.reboco,0,topo+.12,0,.55,.45,2.6);}   // empena virada para a rua
   else if(pal.quatro)VM.hipRoof(tel,Wu+1.0,Du+1.0,rise*.85,CM.telha,0,topo+.12,0,2.6);
   else{VM.gableRoof(tel,Wu,Du,rise,CM.telha,CM[pal.cima]||CM.reboco,0,topo+.12,0,.6,.45,2.6);if(pal.dormers&&rise>=2.6&&Du>=6.8)for(const xd of (Wu>=9?[-Wu/4,Wu/4]:[0]))agua(tel,xd);}
   Bx.absorve(tel,m=>m===CM.telha?telhaK:null,{cor:pal.telhado});
   Bx.absorve(tel,m=>m!==CM.telha?pal.cima:null,{cor:pal.parede});
   // site v79: detalhes do telhado — cumeeira e capas de telha, tábuas de beiral e de empena, caibros sob o beiral, óculo e
   // pináculo na empena da frente, potes nas chaminés e cata-vento em algumas casas
   {const y0=topo+.12,cT=pal.telhado.clone().multiplyScalar(.72),cM=pal.madeira,capa=(a,b,r)=>Bx.barra(telhaK,a,b,r||.09,{cor:cT,seg:7}),Rt=mkRng(l.seed+3131);
    if(pal.frontao){/* templo: frontão próprio */}
    else if(pal.frontaoCasa){const hl=Du/2+.45,hw=Wu/2+.55;capa([0,y0+rise+.03,-hl],[0,y0+rise+.03,hl]);
     for(const s of [-1,1]){Bx.box('madeira',.07,.17,2*hl,s*hw,y0-.06,0,0,{cor:cM});
      for(const zz of [-hl,hl])Bx.viga('madeira',[s*hw,y0-.03,zz],[0,y0+rise+.02,zz],.22,.07,{cor:cM});
      for(let z=-Du/2+.35;z<=Du/2-.3;z+=.6)Bd.viga('madeira',[s*hw,y0-.07,z],[s*(Wu/2),y0+rise*(1-(Wu/2)/hw)-.08,z],.07,.08,{cor:cM});}
     {const r=Math.min(.36,Wu*.045+.12),yo=y0+rise*.4;Bx.add('vidro',new T.CircleGeometry(r,16),0,yo,Du/2+.02,0,{keepUV:true});Bd.add('madeira',new T.TorusGeometry(r+.04,.045,6,18),0,yo,Du/2+.05,0,{cor:cM});
      Bd.box('madeira',r*2+.05,.04,.03,0,yo,Du/2+.05,0,{cor:cM});Bd.box('madeira',.04,r*2+.05,.03,0,yo,Du/2+.05,0,{cor:cM});}
     Bd.barra('ferro',[0,y0+rise+.08,hl-.1],[0,y0+rise+.55,hl-.1],.018);Bd.sph('ouro',.07,0,y0+rise+.6,hl-.1,{seg:8});}
    else if(pal.quatro){const hw=(Wu+1)/2,hd=(Du+1)/2,rl=Math.max(0,hw-hd),h=rise*.85;
     capa([-rl,y0+h+.03,0],[rl,y0+h+.03,0]);for(const sx of [-1,1])for(const sz of [-1,1])capa([sx*hw,y0+.02,sz*hd],[sx*rl,y0+h+.03,0],.075);
     for(const s of [-1,1]){Bx.box('madeira',2*hw+.1,.15,.07,0,y0-.06,s*hd,0,{cor:cM});Bx.box('madeira',.07,.15,2*hd,s*hw,y0-.06,0,0,{cor:cM});}
     for(const s of [-1,1])for(let x=-Wu/2+.3;x<=Wu/2-.25;x+=.6)Bd.viga('madeira',[x,y0-.07,s*(hd-.05)],[x,y0+h*((hd-Du/2)/hd)-.08,s*(Du/2)],.07,.08,{cor:cM});}
    else{const hl=Wu/2+.45,hw=Du/2+.6;capa([-hl,y0+rise+.03,0],[hl,y0+rise+.03,0]);
     for(const s of [-1,1]){Bx.box('madeira',2*hl,.17,.07,0,y0-.06,s*hw,0,{cor:cM});
      for(const zs of [-1,1])Bx.viga('madeira',[s*hl,y0-.03,zs*hw],[s*hl,y0+rise+.02,0],.07,.22,{cor:cM});
      for(let x=-Wu/2+.3;x<=Wu/2-.25;x+=.6)Bd.viga('madeira',[x,y0-.07,s*hw],[x,y0+rise*(1-(Du/2)/hw)-.08,s*(Du/2)],.07,.08,{cor:cM});}
     for(const s of [-1,1])Bd.sph(telhaK,.11,s*hl,y0+rise+.05,0,{seg:7,cor:cT});}
    if(!pal.frontao&&Rt()<.14){const yv=y0+(pal.quatro?rise*.85:rise)+.05,xv=pal.frontaoCasa?0:(Rt()-.5)*(pal.quatro?Math.max(0,Wu-Du)*.7:Wu*.3),zv=pal.frontaoCasa?(Rt()-.5)*Du*.3:0;
     Bd.barra('ferro',[xv,yv,zv],[xv,yv+1.0,zv],.016);Bd.barra('ferro',[xv-.22,yv+.62,zv],[xv+.22,yv+.62,zv],.008);Bd.barra('ferro',[xv,yv+.62,zv-.22],[xv,yv+.62,zv+.22],.008);
     Bd.box('ferro',.5,.025,.07,xv,yv+.86,zv,Rt()*6.3);Bd.sph('ouro',.045,xv,yv+1.0,zv,{seg:8});}}
  }   // empenas na cor da parede de cima
  if(NOVO&&!pal.plano&&!pal.frontao)beiral(Bx,Bd,{topo,rise,Wu,Du,pal,telhaK});
  if(NOVO&&!pal.plano&&!pal.frontao&&!pal.quatro&&rise>1.9){   // empenas com janela de sótão e madeiras à vista (antes eram triângulos lisos)
   const lat=!pal.frontaoCasa,meia=(lat?Du/2+.6:Wu/2+.55),faces=lat?[[Wu/2,0,PI/2],[-Wu/2,0,-PI/2]]:[[0,-Du/2,PI]],y0=topo+.12,vao=lat?Du:Wu;
   for(const [fx,fz,fr] of faces){const jy=y0+rise*.34;if(rise>2.1)janela(fx,jy,fz,fr,.78,.86,{venez:null});
    Bd.push(fx,0,fz,fr);const cM=pal.madeira;Bd.box('madeira',vao-.1,.17,.12,0,y0+.02,.05,0,{cor:cM});
    for(const u of [-.8,.8,-1.75,1.75,-2.7,2.7]){const hh=rise*(1-Math.abs(u)/meia)-.12;if(hh<.35||Math.abs(u)>vao/2-.25)continue;Bd.box('madeira',.13,hh,.1,u,y0+hh/2,.05,0,{cor:cM});}
    {const yy=y0+rise*.66,L=2*meia*(1-.66)-.15;if(L>.5)Bd.box('madeira',L,.13,.1,0,yy,.05,0,{cor:cM});}
    for(const q of [-1,1]){const a=[q*1.75,y0+.12,.05],b=[q*.86,y0+Math.min(rise*.5,1.15),.05];if(vao/2>2.1)Bd.viga('madeira',a,b,.11,.09,{cor:cM});}
    Bd.pop();}}
  if(NOVO&&pal.torre)torrinha(l,Bx,Bd,{Wu,Du,hT,topo,rise,pal,telhaK});
  // chaminés
  for(let k=0;k<(pal.chamines??1);k++){const cx=(k?-1:1)*w*.28,cz=-d*.18;Bx.box(pal.chamTij?'tijolo':'pedra',.75,rise+1.2,.75,cx,topo+rise*.6,cz,0,{cor:pal.chamTij?cor('#f2e8e0'):pal.friso});Bx.box('pedra',.95,.16,.95,cx,topo+rise*1.2+.1,cz,0,{cor:pal.base});for(const ox of (k?[0]:[-.17,.17]))Bx.cyl('liso',.085,.1,.34,cx+ox,topo+rise*1.2+.18,cz,8,{cor:cor('#a85a3a')});}   // site v79: potes de barro nas chaminés
  l.telhado={tipo:pal.plano?'plano':pal.frontao?'templo':pal.frontaoCasa?'frontao':pal.quatro?'quatro':'duas',y:yb+topo+.12,rise,Wu,Du,k:telhaK};   // site v79: dados do telhado (fotos e exportação)
  l.cam={hw:Wu/2+.08,hd:Du/2+.08,y0:yb-.2,y1:yb+topo+(pal.plano?.7:rise*.55)};   // site v77: câmera não fica atrás do prédio
  // placa pendurada e toldo das lojas
  if(l.nome&&(loja||tp==='hotel'||tp==='pousada'||tp==='treino'||(grande&&tp!=='mansao')))placa(Bx,l,px,pw,ph,F0,d);
  // pórticos, torre, cúpulas, estandartes... dos prédios grandes da Cidade Alta
  if(grande)enfeitesGrandes(l,Bx,Bd,{w,d,hT,topo,F0,pal,px,pw,ph,yb});
  vida(l,Bx,Bd,{w,d,hT,topo,F0,pal,px,pw,ph,furos,yb,nA,jet});   // hera, glicínia, vasos, mercadorias
  if(loja)for(const h of furos)if(h.vit){const tw=h.w+.6,yT=F0+h.y1+.5;pano(Bx,OX.toldo(tw,.98,.5),h.u,yT,d/2+.03,0,pal.toldo);   // site v109: lona com espessura e laterais, presa na parede
   Bd.box('madeira',tw+.06,.09,.07,h.u,yT+.02,d/2+.035,0,{cor:pal.madeira});for(const q of [-1,1]){const xx=h.u+q*(tw/2-.06);Bd.barra('ferro',[xx,yT-.06,d/2+.03],[xx,yT-.55,d/2+.97],.016);Bd.barra('ferro',[xx,yT-.95,d/2+.02],[xx,yT-.55,d/2+.95],.016);Bd.sph('ferro',.03,xx,yT-.95,d/2+.02,{seg:6});}
   Bd.barra('ferro',[h.u-tw/2+.06,yT-.55,d/2+.96],[h.u+tw/2-.06,yT-.55,d/2+.96],.016);}
  Bx.pop();Bd.pop();
  // ---- interior (fundido à parte, aparece perto), sala registrada, porta e colisão
  {const c=Math.cos(l.ry),sn=Math.sin(l.ry);l.porta={x:l.x+px*c+(d/2+.6)*sn,z:l.z-px*sn+(d/2+.6)*c};}
  interior(l,{w,d,WT,F0,hT,px,pw,ph,furos,pal,Rr});
 }
 // ---------- site v101: pedraria, aba do telhado, torrinha ----------
 const ARC=new Map(),LUN=new Map();
 function arcoGeo(r,e){const k=r.toFixed(2);let g=ARC.get(k);if(!g){const f=.62,s=new T.Shape(),N=10;for(let i=0;i<=N;i++){const a=PI*i/N;s[i?'lineTo':'moveTo'](Math.cos(a)*(r+e),Math.sin(a)*(r*f+e));}for(let i=N;i>=0;i--){const a=PI*i/N;s.lineTo(Math.cos(a)*r,Math.sin(a)*r*f);}
  g=new T.ExtrudeGeometry(s,{depth:.2,bevelEnabled:false});g.translate(0,0,-.02);ARC.set(k,g);}return g;}
 // meia veneziana: dobradiça em x=0, estende para o lado s; topo acompanha o arco da janela (r=0: topo reto)
 const VEN=new Map();function venezGeo(w,h,r,H,s){const k=[w,h,r,s].map(v=>v.toFixed(3)).join();let g=VEN.get(k);if(!g){const sh=new T.Shape();sh.moveTo(0,-h/2);if(r){const N=6;sh.lineTo(0,H-.05);for(let i=1;i<=N;i++){const x=w*i/N;sh.lineTo(s*x,H-.02+.62*Math.sqrt(Math.max(0,r*r-(r-x)*(r-x))));}}else{sh.lineTo(0,h/2);sh.lineTo(s*w,h/2);}sh.lineTo(s*w,-h/2);sh.closePath();g=new T.ExtrudeGeometry(sh,{depth:.045,bevelEnabled:false});g.translate(0,0,-.0225);{const p=g.attributes.position,uv=g.attributes.uv;for(let i=0;i<p.count;i++)uv.setXY(i,.02+.96*Math.abs(p.getX(i))/w,.01+.8*(p.getY(i)+h/2)/h);}VEN.set(k,g);}return g;}
 function luneta(r){const k=r.toFixed(2);let g=LUN.get(k);if(!g){const s=new T.Shape(),N=10;for(let i=0;i<=N;i++){const a=PI*i/N;s[i?'lineTo':'moveTo'](Math.cos(a)*r,Math.sin(a)*r*.62);}g=new T.ShapeGeometry(s);LUN.set(k,g);}return g;}
 // embasamento de blocos irregulares e cimalha com mísulas
 function pedraria(l,Bx,Bd,o){const {w,d,Wu,Du,topo,F0,pal,furos}=o,Rq=mkRng(l.seed+8080),FR=[0,PI,PI/2,-PI/2];
  const hB=.92,cb=(pal.pedraBase||pal.base).clone().multiplyScalar(pal.pedraBase?1.75:1),tinta=o.pal.enx?pal.madeira:pal.friso;
  if(l.tipo!=='estabulos')for(let f=0;f<4;f++){const L=(f<2?w:d)+.2,off=f<2?d/2:w/2,cuts=furos.filter(q=>q.f===f&&q.y0<hB+.12).map(q=>({u0:Math.max(-L/2+.05,q.u-q.w/2-(q.porta?.24:.14)),u1:Math.min(L/2-.05,q.u+q.w/2+(q.porta?.24:.14)),v0:q.y0<.05?0:q.y0-.1,v1:hB+.2}));
   // embasamento contínuo (antes eram blocos soltos da cor da parede) e o peitoril que o arremata
   for(const c of cuts)if(c.v0>.02&&c.v1>=hB)c.baixo=c.v0;
   const cheios=cuts.map(c=>({u0:c.u0,u1:c.u1,v0:0,v1:hB}));Bx.push(0,0,0,FR[f]);
   for(const pc of wallPieces(L,hB,cheios)){const g=new T.ExtrudeGeometry(pc.shape,{depth:.13,bevelEnabled:false});g.translate(pc.cx,F0-.02,off-.03);Bx.add('rustica',g,0,0,0,0,{cor:cb});}
   for(const c of cuts)if(c.baixo)Bx.box('rustica',c.u1-c.u0,c.baixo,.13,(c.u0+c.u1)/2,F0-.02+c.baixo/2,off+.035,0,{cor:cb});
   let a=-L/2;for(const c of [...cheios].sort((m,n)=>m.u0-n.u0).concat([{u0:L/2,u1:L/2}])){if(c.u0-a>.1)Bx.box(pal.enx?'madeira':'pedra',c.u0-a+.02,.13,.2,(a+c.u0)/2,F0+hB+.03,off+.05,0,{cor:tinta});a=c.u1;}
   // vigas do térreo: montantes ao lado dos vãos, no meio dos panos lisos e escoras curvas nos cantos
   if(pal.enx){const y0=F0+hB+.08,y1=o.hT-.02,xs=[],vz=furos.filter(q=>q.f===f),livre=u=>!vz.some(q=>Math.abs(u-q.u)<q.w/2+(q.porta?.3:.16)),W2=(f<2?w:d)/2;
    for(const q of vz)for(const g of [-1,1]){const u=q.u+g*(q.w/2+(q.porta?.36:.26));if(Math.abs(u)<W2-.25&&livre(u)&&!xs.some(k=>Math.abs(k-u)<.42))xs.push(u);}
    const pt=[-W2+.1,...xs.sort((m,n)=>m-n),W2-.1];for(let k=0;k<pt.length-1;k++){const m=(pt[k]+pt[k+1])/2,g=pt[k+1]-pt[k];if(g>2.1&&livre(m)&&!vz.some(q=>q.u>pt[k]&&q.u<pt[k+1]))xs.push(m);}
    for(const u of xs)Bx.box('madeira',.15,y1-y0,.13,u,(y0+y1)/2,off+.03,0,{cor:pal.madeira});
    Bx.box('madeira',2*W2,.17,.14,0,y1-.07,off+.03,0,{cor:pal.madeira});
    const od=[-W2+.1,...xs.sort((m,n)=>m-n),W2-.1];for(const g of [0,1]){const a1=g?od[od.length-1]:od[0],b1=g?od[od.length-2]:od[1],v=b1-a1;if(Math.abs(v)<.6||Math.abs(v)>2.4||vz.some(q=>q.u>Math.min(a1,b1)&&q.u<Math.max(a1,b1)))continue;
     let an=null;for(let i=0;i<=5;i++){const k=i/5*PI/2,pp=[a1+v*Math.sin(k)*.94,y0+(y1-y0-.16)*(1-Math.cos(k)),off+.03];if(an)Bx.viga('madeira',an,pp,.13,.11,{cor:pal.madeira});an=pp;}}}
   Bx.pop();}
  if(!pal.enx)for(let f=0;f<4;f++){const L=f<2?Wu:Du,off=f<2?Du/2:Wu/2;Bd.push(0,0,0,FR[f]);Bd.box('pedra',L+.24,.16,.24,0,topo-.02,off+.06,0,{cor:pal.friso});
   const n=Math.max(2,Math.round(L/.62));for(let i=0;i<n;i++)Bd.box('pedra',.15,.2,.2,-L/2+(i+.5)*L/n,topo-.2,off+.08,0,{cor:pal.friso});Bd.pop();}
  // quinas dos andares de cima
  if(pal.quinas&&o.nA>1&&!pal.enx)for(const sx of [-1,1])for(const sz of [-1,1])for(let y=o.hT+.5,i=0;y<topo-.4;y+=.6,i++){const g=i%2;Bd.box('pedra',g?.56:.38,.48,g?.38:.56,sx*(Wu/2-(g?.2:.11)),y,sz*(Du/2-(g?.11:.2)),0,{cor:pal.friso});}}
 // aba: o fim do telhado abre mais raso, como chapéu
 function beiral(Bx,Bd,o){const {topo,rise,Wu,Du,pal,telhaK}=o,y=topo+.1,c=pal.telhado,A=.62,inc=.30;
  const aba=(L,off,ry)=>{Bx.push(0,0,0,ry);Bx.box(telhaK,L,.09,A,0,y-.04,off+A*.36,0,{rx:inc,cor:c});Bx.box('madeira',L+.02,.1,.07,0,y-.04-Math.sin(inc)*A*.52,off+A*.36+Math.cos(inc)*A*.5,0,{cor:pal.madeira});Bx.pop();};
  if(pal.quatro){const hw=(Wu+1)/2,hd=(Du+1)/2;for(const r of [0,PI])aba(2*hw+.7,hd,r);for(const r of [PI/2,-PI/2])aba(2*hd+.7,hw,r);}
  else if(pal.frontaoCasa){const hw=Wu/2+.55;for(const r of [PI/2,-PI/2])aba(Du+.95,hw,r);
   // empena da rua: tábuas recortadas e mão-francesa
   for(const s of [-1,1])for(let i=1;i<5;i++){const t=i/5,x=s*(Wu/2+.55)*(1-t),yy=topo+.12+rise*t;Bd.box('madeira',.26,.26,.07,x,yy-.22,Du/2+.42,0,{rz:PI/4,cor:pal.madeira});}
   Bd.viga('madeira',[-Wu*.2,topo+rise*.62,Du/2+.4],[Wu*.2,topo+rise*.62,Du/2+.4],.13,.1,{cor:pal.madeira});Bd.viga('madeira',[0,topo+rise*.62,Du/2+.4],[0,topo+rise+.05,Du/2+.4],.13,.1,{cor:pal.madeira});}
  else{const hw=Du/2+.6;for(const r of [0,PI])aba(Wu+.9,hw,r);}}
 // torrinha redonda numa quina da frente, com telhado de funil
 function torrinha(l,Bx,Bd,o){const {Wu,Du,hT,topo,rise,pal,telhaK}=o,s=pal.torre,r=1.02,x=s*(Wu/2-.12),z=Du/2-.12,y1=topo+1.25,cP=pal.friso;
  Bx.cyl(pal.cima,r,r,y1-hT-.1,x,hT+.1,z,14,{cor:pal.parede});Bx.cyl('pedra',r+.03,.18,.95,x,hT-.85,z,14,{cor:cP});Bx.cyl('pedra',r+.12,r+.12,.16,x,hT+.06,z,14,{cor:cP});Bx.cyl('pedra',r+.12,r+.05,.18,x,y1-.12,z,14,{cor:cP});
  const P5=[[r+.52,-.12],[r+.2,.12],[r*.72,.75],[r*.36,1.75],[.05,3.0]].map(q=>new T.Vector2(q[0],q[1]));Bx.add(telhaK,new T.LatheGeometry(P5,16),x,y1,z,0,{cor:pal.telhado,keepUV:true,us:4,vs:2});
  Bd.barra('ferro',[x,y1+2.95,z],[x,y1+3.7,z],.02);Bd.sph('ouro',.09,x,y1+3.72,z,{seg:8});Bd.box('liso',.46,.24,.02,x+.24,y1+3.42,z,0,{cor:pal.venez||cor('#d07a5a')});
  for(let a=hT+1.35;a<y1-.5;a+=1.5)for(const g of [s*.35,s*1.35,-s*.55]){Bx.push(x,a,z,g);Bx.box('vidro',.42,.86,.05,0,0,r+.0,0,{keepUV:true});for(const q of [-1,1])Bd.box('pedra',.1,.96,.12,q*.26,0,r+.02,0,{cor:cP});Bd.box('pedra',.66,.1,.18,0,-.5,r+.03,0,{cor:cP});Bd.box('pedra',.62,.14,.14,0,.52,r+.02,0,{cor:cP});Bx.pop();}}
 // bandeirinhas atravessando as ruas, presas nas casas (ruas radiais) ou em mastros (avenida do portão)
 function bandeirinhas(){const Bb=Builder(),CB=['#e2705a','#f0c25a','#6fb0c8','#8cbf7c','#c88ac0','#f6ead0'].map(cor),tri=(()=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([-.17,0,0,.17,0,0,0,-.42,0],3));g.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,.5,1],2));g.computeVertexNormals();return g;})();
  const fio=(a,b,cai)=>{const N=Math.round(Math.hypot(b[0]-a[0],b[2]-a[2])/.46),p=t=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t-cai*4*t*(1-t),a[2]+(b[2]-a[2])*t],ry=Math.atan2(-(b[2]-a[2]),b[0]-a[0]);for(let i=0;i<N;i++){Bb.barra('ferro',p(i/N),p((i+1)/N),.012,{seg:4});const q=p((i+.5)/N);Bb.add('folhas',tri,q[0],q[1],q[2],ry,{cor:CB[(i*5+Math.round(a[0]))%6<0?0:Math.abs((i*5+Math.round(a[0]))%6)],manter:true});}};
  for(const deg of RADIAIS)if(deg!==90)for(const r of [80.5,86,92.5,110,115.5]){const a=deg*DEG,n={x:-Math.sin(a),z:Math.cos(a)},q=P(r,a),L=5.1;fio([q.x-n.x*L,FY+5.1,q.z-n.z*L],[q.x+n.x*L,FY+4.7,q.z+n.z*L],.85);}
  for(const r of [104.6,111,117.8]){const z=C.z+r;for(const s of [-1,1]){const x=C.x+s*5.45;Bb.cyl('madeira',.07,.1,6.4,x,FY,z,8,{cor:cor('#a8743f')});Bb.sph('ouro',.13,x,FY+6.5,z,{seg:8});O.addCircle(x,z,.14);}fio([C.x-5.45,FY+6.2,z],[C.x+5.45,FY+6.2,z],1.1);}
  const g=Bb.finish(MATS,'Cidade Aurora · detalhes · bandeirinhas',{sombra:false});raiz.add(g);}
 if(NOVO){bandeirinhas();
  const pv=scene.getObjectByName('Piso da cidade Aurora (área a construir)');if(pv&&CM.praca.map){const u=(t,rp)=>{const k=t.clone();k.needsUpdate=true;k.repeat.copy(rp);return k;},rp=pv.material.map.repeat;pv.material.map=u(CM.rua.map,rp);pv.material.bumpMap=u(CM.rua.bumpMap,rp);pv.material.color.set('#efe2c8');pv.material.needsUpdate=true;}}
 // ---------- telhado plano com platibanda (observatório, termas; quartel com ameias) ----------
 function telhadoPlano(Bx,w,d,topo,pal){const y=topo+.12;
  Bx.box('pedra',w+.3,.3,d+.3,0,y+.15,0,0,{cor:pal.friso});
  for(const s of [-1,1]){Bx.box('pedra',w+.3,.75,.3,0,y+.675,s*(d/2),0,{cor:pal.parede});Bx.box('pedra',.3,.75,d-.3,s*(w/2),y+.675,0,0,{cor:pal.parede});
   Bx.box('pedra',w+.5,.12,.44,0,y+1.11,s*(d/2),0,{cor:pal.friso});Bx.box('pedra',.44,.12,d-.44,s*(w/2),y+1.11,0,0,{cor:pal.friso});}
  if(pal.ameias){const fila=(L,f)=>{const n=Math.max(2,Math.floor(L/1.25));for(let i=0;i<n;i++)f(-L/2+(i+.5)*L/n);};
   fila(w,u=>{for(const s of [-1,1])Bx.box('pedra',.62,.6,.4,u,y+1.47,s*(d/2),0,{cor:pal.parede});});
   fila(d-1.2,u=>{for(const s of [-1,1])Bx.box('pedra',.4,.6,.62,s*(w/2),y+1.47,u,0,{cor:pal.parede});});}}
 // ---------- pórticos, torre, cúpulas e enfeites dos prédios grandes (Terraço Real) ----------
 function enfeitesGrandes(l,Bx,Bd,o){const {w,d,hT,topo,F0,pal,px,pw,ph,yb}=o,tp=l.tipo,fz=d/2,cP=pal.friso,cB=pal.base;
  const c=Math.cos(l.ry),sn=Math.sin(l.ry),Wd=(lx,lz)=>({x:l.x+lx*c+lz*sn,z:l.z-lx*sn+lz*c}),yr={ymin:yb-1,ymax:yb+7};
  const coluna=(u,z,h,r,y0)=>{Bx.cyl('pedra',r+.1,r+.12,.26,u,y0,z,12,{cor:cB});Bx.cyl('pedra',r,r*1.12,h-.5,u,y0+.26,z,12,{cor:cP});Bx.cyl('pedra',r*1.35,r,.24,u,y0+h-.24,z,12,{cor:cB});const q=Wd(u,z);O.addCircle(q.x,q.z,r+.1,yr);};
  // piso elevado do pórtico (chão do personagem; no Godot vira chão extra)
  const piso=(z0,z1,hw)=>{Bx.box('pedra',2*hw,F0+.1,z1-z0,0,(F0-.1)/2,(z0+z1)/2,0,{cor:cB});
   const q=Wd(0,(z0+z1)/2),hd=(z1-z0)/2;(window.arcanoGroundOverrides=window.arcanoGroundOverrides||[]).push((x,z)=>{const dx=x-q.x,dz=z-q.z;if(dx*dx+dz*dz>hw*hw+hd*hd)return null;const lx=dx*c-dz*sn,lz=dx*sn+dz*c;return Math.abs(lx)<hw&&Math.abs(lz)<hd?yb+F0:null;});
   chaoExtra.push({x:q.x,z:q.z,ry:l.ry,hw,hd,y:yb+F0});};
  const cupula=(u,y,z,r,cr)=>{Bx.add('telha',new T.SphereGeometry(r,20,8,0,TAU,0,PI/2),u,y,z,0,{cor:cr,keepUV:true,us:2*PI*r/2.6,vs:PI*r/2.6});};
  if(tp==='templo'){const zc=fz+1.3;piso(fz,fz+2.6,w/2+.2);
   for(const u of [-w*.37,-w*.13,w*.13,w*.37])coluna(u,zc,hT-F0+.02,.3,F0);
   Bx.box('pedra',w+.5,.5,.62,0,hT-.13,zc,0,{cor:cP});for(const s of [-1,1])Bx.box('pedra',.5,.5,2.2,s*w/2,hT-.13,fz+1.1,0,{cor:cP});
   // rosácea no frontão e o sol da Aurora na ponta da cumeeira
   const yr0=topo+.12+1.35,zf=fz+2.24;Bx.add('vidro',new T.CylinderGeometry(.75,.75,.06,20),0,yr0,zf,0,{rx:PI/2,keepUV:true});Bx.add('pedra',new T.TorusGeometry(.84,.12,6,24),0,yr0,zf,0,{cor:cP});
   for(let k=0;k<4;k++)Bx.box('pedra',.08,1.5,.05,0,yr0,zf+.03,0,{rz:k*PI/4,cor:cP});
   const ys=topo+.12+w*.26+.75;Bx.box('pedra',.34,.6,.34,0,ys-.62,fz+2.1,0,{cor:cP});Bx.add('ouro',new T.CylinderGeometry(.4,.4,.08,20),0,ys,fz+2.1,0,{rx:PI/2});
   for(let k=0;k<8;k++){const a=k/8*TAU;Bx.box('ouro',.07,.42,.06,Math.cos(a)*.62,ys+Math.sin(a)*.62,fz+2.1,0,{rz:a-PI/2});}}
  if(tp==='academia'){const y=topo+.12,r=1.9,th=y+4.6;   // torre do sino de estudos no meio do telhado, orbe brilhante no alto
   Bx.cyl('pedra',r,r+.1,th-y+1.2,0,y-1.2,-.3,18,{cor:pal.parede1});Bx.cyl('pedra',r+.28,r+.28,.3,0,th-.3,-.3,18,{cor:cP});
   const t=new T.Group();VM.coneRoof(t,r+.55,4.2,CM.telha,0,th,-.3,18,2.4);Bx.absorve(t,m=>m===CM.telha?'telha':null,{cor:pal.telhado});
   Bx.cyl('ouro',.05,.05,1.1,0,th+4.1,-.3,6);Bx.sph('runa',.34,0,th+5.5,-.3,{seg:12});
   for(const an of [0,PI/2,PI,-PI/2]){Bx.push(0,th-1.9,-.3,an);Bx.box('vidro',.7,1.2,.08,0,0,r+.03,0,{keepUV:true});Bx.box('pedra',.9,.12,.18,0,-.66,r+.06,0,{cor:cP});Bx.box('pedra',.9,.14,.14,0,.67,r+.05,0,{cor:cP});Bx.pop();}}
  if(tp==='guilda'){const cs=[cor('#a8322d'),cor('#2f5a9a')];
   for(const s of [-1,1]){const nF=Math.max(1,Math.floor(w/2.6)),u=s*(w/2-w/nF),cc=cs[s<0?0:1];   // entre duas janelas do andar de cimaBd.barra('ferro',[u-.65,topo-.25,fz+.12],[u+.65,topo-.25,fz+.12],.03);
    Bx.box('liso',1.15,2.5,.04,u,topo-1.55,fz+.12,0,{cor:cc});Bx.box('ouro',.42,.42,.05,u,topo-1.3,fz+.15,0,{rz:PI/4});
    for(let k=0;k<3;k++)Bx.box('liso',.4,.4,.04,u-.38+k*.38,topo-2.82,fz+.12,0,{rz:PI/4,cor:cc});}
   Bx.add('vermelho',new T.CylinderGeometry(.6,.6,.1,20),0,F0+ph+.95,fz+.1,0,{rx:PI/2});Bx.add('ouro',new T.TorusGeometry(.6,.06,6,24),0,F0+ph+.95,fz+.13,0);
   for(const s of [-1,1]){Bx.box('liso',.09,1.75,.04,0,F0+ph+.95,fz+.05,0,{rz:s*.7,cor:cor('#d6dde6')});Bx.box('ouro',.34,.07,.06,s*.38,F0+ph+.95-.42,fz+.06,0,{rz:s*.7});}   // espadas atrás do escudo
   Bx.add('ouro',new T.OctahedronGeometry(.2,0),0,F0+ph+.95,fz+.18,0,{sy:1.3});}
  if(tp==='banco'){const zc=fz+1.05;piso(fz,fz+2.1,3.4);
   for(const u of [-2.55,-.85,.85,2.55])coluna(u,zc,hT-F0-.2,.24,F0);
   Bx.box('pedra',6.4,.42,1.5,0,hT+.01,fz+.75,0,{cor:cP});
   {const sh=new T.Shape();sh.moveTo(-3.3,0);sh.lineTo(3.3,0);sh.lineTo(0,1.25);sh.lineTo(-3.3,0);const g=new T.ExtrudeGeometry(sh,{depth:1.4,bevelEnabled:false});g.translate(0,0,-.7);Bx.add('pedra',g,0,hT+.22,fz+.75,0,{cor:cP});}
   Bx.add('ouro',new T.CylinderGeometry(.34,.34,.06,18),0,hT+.72,fz+1.47,0,{rx:PI/2});}
  if(tp==='observatorio'){const y=topo+.42,zc=-.3,r=2.9;Bx.cyl('pedra',r,r,2.6,0,y,zc,20,{cor:pal.parede});Bx.cyl('pedra',r+.25,r+.25,.25,0,y+2.6,zc,20,{cor:cP});
   cupula(0,y+2.85,zc,r+.1,pal.telhado);Bx.box('ferro',.9,2.4,.5,0,y+3.9,zc+2.35,0,{rx:-.62});
   Bx.barra('ouro',[0,y+2.6,zc+.8],[0,y+5.0,zc+3.3],.22,{seg:12});Bx.barra('ferro',[0,y+4.9,zc+3.2],[0,y+5.15,zc+3.45],.27,{seg:12});Bx.sph('ouro',.16,0,y+2.95+r+.1,zc,{seg:8});}
  if(tp==='termas'){const y=topo+.42;for(const [u,r] of [[-w*.3,1.6],[0,2.2],[w*.3,1.6]]){Bx.cyl('pedra',r+.12,r+.12,.45,u,y,-.2,18,{cor:cP});cupula(u,y+.45,-.2,r,pal.telhado);Bx.sph('ouro',.13,u,y+.45+r+.08,-.2,{seg:8});}
   const n=Math.max(3,Math.round(w/2.5));for(let k=0;k<=n;k++){const u=-w/2+.4+k*(w-.8)/n;if(Math.abs(u-px)<pw/2+.35)continue;coluna(u,fz+1.15,hT-.3,.22,0);}
   Bx.box('pedra',w+.3,.4,1.7,0,hT-.1,fz+.8,0,{cor:cP});}
  if(tp==='quartel'){const fx2=w/2-1.2,fz2=-d/2+1.2;Bx.cyl('ferro',.06,.07,5.2,fx2,topo+.42,fz2,6);Bx.box('liso',1.7,1.05,.04,fx2+.88,topo+5.0,fz2,0,{cor:cor('#a8322d')});Bx.box('ouro',.4,.4,.05,fx2+.88,topo+5.0,fz2+.03,0,{rz:PI/4});
   for(const s of [-1,1]){Bx.add('azul',new T.CylinderGeometry(.42,.42,.08,16),s*(w/2-1.7),hT-.55,fz+.06,0,{rx:PI/2});Bx.add('ouro',new T.TorusGeometry(.42,.05,6,20),s*(w/2-1.7),hT-.55,fz+.1,0);}}
  if(tp==='estabulos'){for(const s of [-1,1]){const u=s*(w/2-1.1);Bx.box('feno',1.15,.62,.72,u,.31,fz+.75,0);Bx.box('feno',1.15,.62,.72,u+s*.08,.93,fz+.75,.2);const q=Wd(u,fz+.75);O.addBox(Object.assign({x:q.x,z:q.z,hw:.64,hd:.42,rot:l.ry},yr));}
   const tx=-(w/2-3.3);Bx.box('madeira',1.8,.5,.6,tx,.25,fz+.65,0,{cor:pal.madeira});Bx.box('agua',1.6,.04,.44,tx,.47,fz+.65,0);{const q=Wd(tx,fz+.65);O.addBox(Object.assign({x:q.x,z:q.z,hw:.92,hd:.32,rot:l.ry},yr));}}
  if(tp==='mansao'){piso(fz,fz+1.9,2.1);for(const s of [-1,1])coluna(s*1.6,fz+1.45,hT-F0+.02,.2,F0);Bx.box('pedra',4.0,.26,1.9,0,hT+.13,fz+.95,0,{cor:cP});
   gradeFerro(Bd,-1.92,1.92,fz+1.82,hT+.26,.82,1.62);}}   // site v76: ferro trabalhado no balcão do pórtico
 // ---------- vida nas fachadas (site v75): hera nas quinas, glicínia sobre a porta, vasos, floreiras e mercadorias das lojas ----------
 const VERDES=['#4f8f3e','#3c7234','#6aa84a','#58964a','#2f6430','#7cb84e','#457f38'].map(h=>new T.Color(h)),HERA_E=['#1d4a2a','#255a2e','#1b4030'].map(h=>new T.Color(h)),HERA_C=['#7cc24a','#98d556','#69b043','#b2de66'].map(h=>new T.Color(h)),ROXOS=['#9b7fd6','#b59be8','#8566c4','#c9b2f0'].map(h=>new T.Color(h));
 const ICO=new T.IcosahedronGeometry(1,0),FOLHA=folhaGeo(),CACHO=cachoGeo(),FLOR5=florGeo(),MIOLO=new T.OctahedronGeometry(1,0),VASO=vasoGeo(),TUFO=tufoGeo(),AMARELO=new T.Color('#ffd84a'),TERRA_D=new T.Color('#4a3324'),RFL=mkRng(5151),
  CERAMICAS=['#b8623e','#c4734a','#3f6f9f','#e8dcc4','#4e8f6a','#a84a3a','#d9a441'].map(h=>new T.Color(h)),TERRA=new T.Color('#b5603c'),PAO=new T.Color('#c8893e'),CAIXA=new T.Color('#9a7650'),CINTA=new T.Color('#3a3530');
 // folhas soltas (icosaedros achatados contra a parede): o painel vai de x0 a x1 na face z=zf (quadro do prédio girado por ry0)
 function hera(B,x0,x1,zf,yTop,ry0,R){B.push(0,0,0,ry0||0);
  const folhaH=(x,y,z,k)=>{const r=.065+R()*.06;B.add('folhas',FOLHA,x,y,z,(R()-.5)*1.5,{sx:r,sy:r,sz:r,rx:-.35+(R()-.5)*.8,rz:(R()-.5)*1.8,cor:k?HERA_C[Math.floor(R()*HERA_C.length)]:HERA_E[Math.floor(R()*HERA_E.length)],manter:true});};
  if(!NOVO){for(let x=x0;x<=x1+.01;x+=.22){const top=Math.max(.8,yTop*(.5+R()*.5));for(let y=.1;y<top;y+=.19)folhaH(x+(R()-.5)*.16,y,zf+.05+R()*.06,R()<.5);}}
  else if(R()<.42){   // sobe do chão, mais cheia embaixo
   for(let x=x0;x<=x1+.01;x+=.2){const top=Math.max(.8,yTop*(.45+R()*.55));for(let y=.08;y<top;y+=.17){const c=1-y/top;folhaH(x+(R()-.5)*.2,y,zf+.05+R()*.05,false);if(R()<.35+.6*c)folhaH(x+(R()-.5)*.24,y+.05,zf+.12+R()*(.06+.14*c),true);}
    B.viga('casca',[x,.05,zf+.04],[x+(R()-.5)*.4,top*.9,zf+.04],.03,.03);}}
  else{const y1=yTop,cx=(x0+x1)/2,h=(x1-x0)/2+.12;   // cascata: nasce no alto e cai em fios de comprimentos diferentes
   for(let x=x0-.1;x<=x1+.11;x+=.15){const q=Math.abs(x-cx)/h,comp=Math.max(.5,(y1-.4)*(.30+.55*R())*(1-q*q*.55));
    for(let y=0;y<comp;y+=.15){const c=1-y/comp;folhaH(x+(R()-.5)*.16,y1-y,zf+.06+R()*.05,false);if(R()<.3+.7*c)folhaH(x+(R()-.5)*.2,y1-y-.04,zf+.13+R()*(.05+.2*c),true);}}
   for(let k=0;k<9;k++)flor(B,x0+R()*(x1-x0),y1-R()*.8,zf+.3+R()*.06,.055,FLOR[1],R);}
  B.pop();}
 const flor=(B,x,y,z,r,c,R)=>{B.add('folhas',FLOR5,x,y,z,R()*6.3,{sx:r,sy:r,sz:r,rx:(R()-.5)*.5,cor:c,manter:true});B.add('liso',MIOLO,x,y+r*.2,z,0,{sx:r*.28,sy:r*.2,sz:r*.28,cor:AMARELO,manter:true});};
 const canteiroArv=(B,x,z,y0,yr)=>{B.cyl('pedra',.9,.96,.4,x,y0,z,14,{cor:cor('#ddd2bd')});{const g=new T.CircleGeometry(.78,14);g.rotateX(-PI/2);B.add('liso',g,x,y0+.405,z,0,{cor:TERRA_D});}
  for(let i=0;i<5;i++){const a=i/5*TAU+.4;flor(B,x+Math.cos(a)*.56,y0+.47,z+Math.sin(a)*.56,.09,FLOR[i%FLOR.length],RFL);}O.addCircle(x,z,.98,yr);};   // site v77: árvore sempre num canteiro
 function vaso(B,x,z,R,y0){const yb0=y0||0,cc=CERAMICAS[Math.floor(R()*CERAMICAS.length)];B.add('liso',VASO,x,yb0,z,R()*6.3,{cor:cc,manter:true});   // site v77: vaso torneado, folhas e flores de pétalas
  {const g=new T.CircleGeometry(.18,8);g.rotateX(-PI/2);B.add('liso',g,x,yb0+.455,z,0,{cor:TERRA_D});}
  for(let i=0;i<5;i++){const a=i/5*TAU+R()*.6;B.add('folhas',FOLHA,x+Math.cos(a)*.12,yb0+.55,z+Math.sin(a)*.12,PI/2-a,{sx:.11,sy:.15,sz:.11,rx:1.0,cor:VERDES[Math.floor(R()*VERDES.length)],manter:true});}
  const fc=FLOR[Math.floor(R()*FLOR.length)];for(let i=0;i<5;i++){const a=i/5*TAU+R(),rr=i?.1+R()*.05:0;flor(B,x+Math.cos(a)*rr,yb0+.66+R()*.1,z+Math.sin(a)*rr,.095+R()*.025,R()<.7?fc:FLOR[Math.floor(R()*FLOR.length)],R);}}
 function barril(B,x,z,y0,deitado){const yb0=y0||0;if(deitado){B.add('madeira',new T.CylinderGeometry(.3,.3,.74,12),x,yb0+.3,z,0,{rz:PI/2,cor:CAIXA});for(const s of [-.25,.25])B.add('ferro',new T.CylinderGeometry(.31,.31,.05,12),x+s,yb0+.3,z,0,{rz:PI/2});return;}
  B.cyl('madeira',.28,.3,.76,x,yb0,z,12,{cor:CAIXA});for(const yy of [.12,.6])B.cyl('ferro',.305,.305,.05,x,yb0+yy,z,12);B.cyl('madeira',.27,.27,.02,x,yb0+.76,z,12,{cor:new T.Color('#7a5a3a')});}
 // site v109: caixote de ripas (aberto, com mercadoria de verdade) ou fechado com tampa
 function mercadoria(B,k,w,d,y,R,s){s=s||1;const L={padaria:['pao','croissant','baguete'],cha:['limao','pera','pessego'],feira:['maca','laranja','tomate']}[k];
  if(L){OX.feira.monte((g,x,yy,z,ry,rx,rz)=>poeFruta(B,g,x,y+yy,z,ry,1,rx,rz),L[Math.floor(R()*L.length)],w,d,R);return;}
  const nx=Math.max(2,Math.round(w/.17)),nz=Math.max(1,Math.round(d/.2)),CC={pocoes:['#c8486a','#4a8ad0','#5ab070','#e0b040','#9a62c8'],encantamentos:['#5be0c8','#9b7fd6','#e8c25a'],livraria:['#8e2f2a','#2f557a','#3f6f3a','#a87a30'],cartografo:['#efe4c8','#d9c79a'],alfaiataria:['#b8452c','#2f6fae','#e8dcc2','#4f8a58'],joalheria:['#7fd8ff','#ff7aa8','#e8c25a']}[k]||['#c9a36a'];
  for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const x=(i+.5)/nx*w-w/2,z=(j+.5)/nz*d-d/2,c=new T.Color(CC[Math.floor(R()*CC.length)]),a=(R()-.5)*.5;
   if(k==='livraria')B.box('liso',.045+R()*.03,.2+R()*.05,.15,x,y+.09,z,a*.3,{cor:c});
   else if(k==='cartografo')B.add('liso',new T.CylinderGeometry(.022,.022,.34,7),x,y+.13,z,0,{rx:a*.5,rz:a*.6,cor:c});
   else if(k==='alfaiataria')B.add('liso',new T.CylinderGeometry(.06,.06,d/nz*1.0,9),x,y+.05,z,0,{rx:PI/2,cor:c});
   else if(k==='encantamentos'||k==='joalheria'){const r=k==='joalheria'?.045:.055;B.add('liso',new T.CylinderGeometry(r*.8,r,r*3,5),x,y+r*1.4,z,a,{rx:a*.6,rz:a*.8,cor:c});B.add('liso',new T.ConeGeometry(r*.8,r*1.3,5),x-a*.8*r*2.0,y+r*3.45,z+a*.6*r*2.0,a,{rx:a*.6,rz:a*.8,cor:c});}
   else{B.add('liso',OX.torno([[0,0],[.05,.005],[.062,.04],[.05,.09],[.018,.115],[.018,.15],[.024,.155],[.024,.165],[0,.165]],8),x,y,z,0,{cor:c});B.cyl('madeira',.014,.016,.03,x,y+.16,z,6);}}}
 function caixote(B,x,z,y0,ry,cheio,R){const yb0=y0||0,cr=new T.Color('#7a5a3a');B.push(x,yb0,z,ry||0);
  for(const sx of [-1,1])for(const sz of [-1,1])B.box('madeira',.05,.44,.05,sx*.275,.22,sz*.215,0,{cor:cr});
  for(let k=0;k<3;k++){const yy=.08+k*.14;for(const s of [-1,1]){B.box('madeira',.62,.12,.022,0,yy,s*.25,0,{cor:CAIXA});B.box('madeira',.022,.12,.48,s*.31,yy,0,0,{cor:CAIXA});}}
  B.box('madeira',.58,.3,.46,0,.17,0,0,{cor:cr});
  if(cheio)mercadoria(B,cheio.tipo||'feira',.52,.4,.32,R);else for(let k=0;k<3;k++)B.box('madeira',.64,.022,.155,0,.45,(k-1)*.17,0,{cor:CAIXA});B.pop();}
 function saco(B,x,z,y0,R){const yb0=y0||0;B.add('liso',new T.SphereGeometry(.26,8,6),x,yb0+.26,z,R()*6.3,{sy:1.25,cor:new T.Color('#c4ad80')});B.add('liso',new T.CylinderGeometry(.08,.12,.12,8),x,yb0+.6,z,0,{cor:new T.Color('#a8915e')});}
 function carrinho(B,x,z,ry,y0,bens,R){const yb0=y0||0;B.push(x,yb0,z,ry);B.box('madeira',1.5,.26,.9,0,.62,0,0,{cor:CAIXA});for(const s of [-1,1])B.box('madeira',1.5,.24,.06,0,.86,s*.45,0,{cor:CAIXA});
  for(const s of [-1,1]){B.add('madeira',new T.CylinderGeometry(.4,.4,.08,12),.1,.4,s*.52,0,{rx:PI/2,cor:new T.Color('#6b4630')});B.add('ferro',new T.CylinderGeometry(.07,.07,.12,6),.1,.4,s*.52,0,{rx:PI/2});}
  for(const s of [-1,1])B.viga('madeira',[.75,.6,s*.35],[1.55,.45,s*.35],.06,.06,{cor:new T.Color('#6b4630')});B.box('madeira',.08,.5,.08,-.7,.25,0,0,{cor:new T.Color('#6b4630')});
  for(const q of [-1,1]){B.push(q*.35,0,0,0);mercadoria(B,bens.tipo||'feira',.62,.74,.78,R);B.pop();B.box('madeira',.05,.24,.9,q*.725,.86,0,0,{cor:CAIXA});}B.pop();}
 function jardineira(B,x,z,L,y0,R){const yb0=y0||0,cw=cor('#6f4c33');B.box('madeira',L,.42,.5,x,yb0+.25,z,0,{cor:cw});for(const yy of [.09,.45])B.box('madeira',L+.06,.07,.56,x,yb0+yy,z,0,{cor:cor('#5a3c28')});for(const q of [-1,1])B.box('madeira',.08,.5,.56,x+q*(L/2-.02),yb0+.25,z,0,{cor:cor('#5a3c28')});
  const n=Math.max(3,Math.round(L/.3)),fc=FLOR[Math.floor(R()*FLOR.length)],br=cor('#fff6e2');for(let i=0;i<n;i++){const xx=x-L/2+(i+.5)*L/n;B.add('folhas',TUFO,xx,yb0+.44,z+(R()-.5)*.12,R()*6.3,{sx:.24,sy:.26+R()*.1,sz:.22,cor:(i%2?HERA_C:VERDES)[i%4],manter:true});
   for(let k=0;k<3;k++)flor(B,xx+(R()-.5)*.26,yb0+.72+R()*.12,z+(R()-.5)*.3,.075+R()*.02,R()<.6?fc:br,R);}}
 function vida(l,Bx,Bd,o){const {w,d,hT,topo,F0,pal,px,pw,ph,furos,yb,nA,jet}=o,tp=l.tipo,Rv=mkRng(l.seed+4242),fz=d/2,grande=GRANDE.has(tp);
  const c=Math.cos(l.ry),sn=Math.sin(l.ry),Wd=(lx,lz)=>({x:l.x+lx*c+lz*sn,z:l.z-lx*sn+lz*c}),yr=l.yb!=null?{ymin:yb-1,ymax:yb+5}:null;
  const livre=(f,u0,u1)=>!furos.some(h=>h.f===f&&h.u+h.w/2>u0-.15&&h.u-h.w/2<u1+.15);
  const nF=Math.max(1,Math.floor(w/2.6)),nL=Math.max(1,Math.floor(d/3.3));
  const livreCima=(f,u0,u1)=>{if(nA<2)return true;if(f===0){for(let k=0;k<nF;k++){const u=-w/2+(k+.5)*w/nF;if(u+.6>u0&&u-.6<u1)return false;}return true;}
   for(let k=0;k<nL;k++){const u=-d/2+(k+.5)*d/nL,uu=f===2?u:-u;if(uu+.6>u0&&uu-.6<u1)return false;}return true;};
  // hera numa quina: na frente (longe da porta e das janelas) ou na lateral junto da frente
  const pHera=['simples','elegante','taverna','pousada','mansao','guilda','padaria','cha','livraria','encantamentos','cartografo'].includes(tp)?(NOVO?.92:.6):.32;
  if(Rv()<pHera){const lado=Rv()<.5?-1:1,larg=1.0+Rv()*1.1,alt0=hT+.6+Rv()*(nA>1?2.6:0);
   const u0=lado>0?w/2-larg-.12:-w/2+.12,u1=u0+larg;
   if(livre(0,u0,u1)&&Math.abs((u0+u1)/2-px)>pw/2+larg/2+.4){const alt=jet?Math.min(alt0,hT-.15):livreCima(0,u0,u1)?Math.min(alt0,topo):Math.min(alt0,hT+.25);hera(Bd,u0,u1,fz,alt,0,Rv);}
   else{const f=lado>0?2:3,x0=-fz+.15,x1=-fz+.15+larg;if(livre(f,x0,x1)){const alt=jet?Math.min(alt0,hT-.15):livreCima(f,x0,x1)?Math.min(alt0,topo):Math.min(alt0,hT+.25);hera(Bd,x0,x1,w/2,alt,lado>0?PI/2:-PI/2,Rv);}}}
  // glicínia sobre a porta (pérgola curta com cachos roxos)
  if(!grande&&tp!=='treino'&&Rv()<.3){const yP=F0+ph+.44,x0=px-pw/2-.42,x1=px+pw/2+.42;
   for(const xx of [x0,x1])Bd.box('madeira',.08,.08,.8,xx,yP,fz+.4,0,{cor:pal.madeira});Bd.box('madeira',x1-x0+.12,.08,.08,(x0+x1)/2,yP+.02,fz+.78,0,{cor:pal.madeira});
   for(let i=0;i<30;i++){const xx=x0+Rv()*(x1-x0),zz=fz+.1+Rv()*.7;Bd.add('folhas',FOLHA,xx,yP+.06+Rv()*.08,zz,Rv()*6.3,{sx:.12,sy:.12,sz:.12,rx:-PI/2+(Rv()-.5)*.8,cor:VERDES[i%VERDES.length],manter:true});
    if(i%2===0){const comp=.22+Rv()*.26;Bd.add('liso',CACHO,xx,yP-.03,zz,Rv()*6.3,{sx:.09,sy:comp,sz:.09,cor:ROXOS[i%ROXOS.length],manter:true});}}}
  // vasos de flor dos dois lados da porta
  if(tp!=='treino'&&tp!=='estabulos'&&Rv()<(grande?.7:.55)){for(const s of [-1,1]){const xx=px+s*(pw/2+.55);if(Math.abs(xx)>w/2-.3)continue;vaso(Bd,xx,fz+.38,Rv);const q=Wd(xx,fz+.38);O.addCircle(q.x,q.z,.3,yr);}}
  // mercadorias na frente das vitrines das lojas (sem tapar a porta)
  if(LOJA.has(tp)){const a0=px+pw/2+.9,a1=w/2-.45;if(a1-a0>.7){const bens={padaria:[PAO,new T.Color('#e0b060'),new T.Color('#a86a2e')],cha:[new T.Color('#6aa84a'),new T.Color('#c9b2f0'),new T.Color('#e8b84a')],pocoes:FLOR,encantamentos:[new T.Color('#5be0c8'),new T.Color('#9b7fd6'),new T.Color('#e8c25a')],
     taverna:null,armas:null,ferreiro:null,livraria:[new T.Color('#8e2f2a'),new T.Color('#2f557a'),new T.Color('#3f6f3a')],cartografo:[new T.Color('#efe4c8'),new T.Color('#d9c79a')],alfaiataria:[new T.Color('#b8452c'),new T.Color('#2f6fae'),new T.Color('#e8dcc2')],joalheria:[new T.Color('#7fd8ff'),new T.Color('#ff7aa8'),new T.Color('#e8c25a')]}[tp];if(bens)bens.tipo=tp;
    const zz=fz+.42,xa=a0+.35;
    if(tp==='taverna'||tp==='armas'||tp==='ferreiro'){barril(Bd,xa,zz);if(a1-a0>1.4)barril(Bd,xa+.68,zz+.05);if(a1-a0>2.2)barril(Bd,xa+1.3,zz-.02,0,true);const q=Wd(xa+.5,zz);O.addBox(Object.assign({x:q.x,z:q.z,hw:Math.min(1.1,(a1-a0)/2),hd:.36,rot:l.ry},yr||{}));}
    else{caixote(Bd,xa,zz,0,(Rv()-.5)*.3,bens,Rv);if(a1-a0>1.4){caixote(Bd,xa+.72,zz+.04,0,(Rv()-.5)*.3,bens,Rv);if(Rv()<.6)caixote(Bd,xa+.36,zz+.02,.44,(Rv()-.5)*.4,bens,Rv);}if(a1-a0>2.3)saco(Bd,xa+1.35,zz,0,Rv);
     const q=Wd(xa+.5,zz);O.addBox(Object.assign({x:q.x,z:q.z,hw:Math.min(1.1,(a1-a0)/2),hd:.32,rot:l.ry},yr||{}));}
    // carrinho de feira na frente da padaria e da casa de chá
    if((tp==='padaria'||tp==='cha')&&w>8){const cx=w/2-1.2,cz=fz+1.7;carrinho(Bd,cx,cz,PI/2+(Rv()-.5)*.3,0,bens,Rv);const q=Wd(cx,cz);O.addBox(Object.assign({x:q.x,z:q.z,hw:.6,hd:.85,rot:l.ry},yr||{}));}}}
  // casas: barril ou caixotes encostados (cara de lugar habitado)
  else if((tp==='simples'||tp==='elegante')&&Rv()<(NOVO?.8:.35)){const s=px>0?-1:1,xx=s*(w/2-(NOVO?.95:.55));if(Math.abs(xx-px)>pw/2+.9){if(NOVO&&Rv()<.62)jardineira(Bd,xx-s*.1,fz+.42,1.5,0,Rv);else if(Rv()<.5)barril(Bd,xx,fz+.4);else{caixote(Bd,xx,fz+.36,0,(Rv()-.5)*.4,null,Rv);saco(Bd,xx-s*.55,fz+.4,0,Rv);}const q=Wd(xx-s*.2,fz+.4);O.addBox(Object.assign({x:q.x,z:q.z,hw:NOVO?.8:.55,hd:.34,rot:l.ry},yr||{}));}}}

 // ---------- ferro trabalhado, arcos dos becos, varais e pátios (site v76) ----------
 const ANEL=new T.TorusGeometry(.1,.013,3,12),MEIO=new T.TorusGeometry(.085,.013,3,8,PI);
 const PANOS=['#f4efe6','#cfe0ee','#f2c9d4','#f3e2a6','#cfe3c4','#e8d2ee','#ffffff','#f0b9a0'].map(h=>new T.Color(h));
 // grade de sacada: corrimão, travessa de baixo, pilares com pinha nas pontas, argolas e "S" alternados, retorno até a parede
 function gradeFerro(B,x0,x1,z,y0,h,fundo){const L=x1-x0;B.box('ferro',L+.06,.05,.05,(x0+x1)/2,y0+h,z);B.box('ferro',L,.035,.035,(x0+x1)/2,y0+.06,z);
  for(const x of [x0,x1]){B.box('ferro',.05,h,.05,x,y0+h/2,z);B.sph('ferro',.045,x,y0+h+.06,z,{seg:6});
   B.box('ferro',.04,.04,fundo,x,y0+h,z-fundo/2);B.box('ferro',.03,.03,fundo,x,y0+.06,z-fundo/2);B.add('ferro',ANEL,x,y0+h*.5,z-fundo/2,PI/2,{manter:true});}
  const n=Math.max(2,Math.round(L/.3));for(let i=0;i<n;i++){const xc=x0+(i+.5)*L/n,ym=y0+h*.52;
   if(i%2===0){B.add('ferro',ANEL,xc,ym,z,0,{manter:true});B.box('ferro',.022,h*.5-.12,.022,xc,y0+.06+(h*.5-.12)/2,z);B.box('ferro',.022,h*.5-.16,.022,xc,ym+.1+(h*.5-.16)/2,z);}
   else{B.add('ferro',MEIO,xc,ym+.085,z,0,{rz:-PI/2,manter:true});B.add('ferro',MEIO,xc,ym-.085,z,0,{rz:PI/2,manter:true});B.box('ferro',.022,h-.12,.022,xc+L/n/2,y0+.06+(h-.12)/2,z);}}}
 // mãos-francesas (suportes curvos) sob a laje da sacada
 function maosFrancesas(B,xs,ySlab){for(const x of xs){B.barra('ferro',[x,ySlab-.5,.03],[x,ySlab-.03,.52],.022);B.box('ferro',.03,.03,.5,x,ySlab-.03,.27);B.add('ferro',ANEL,x,ySlab-.24,.2,PI/2,{manter:true});}}
 // arco de pedra sobre um beco (W = vão + o que entra nas paredes), com fecho, lanterna e às vezes hera/glicínia
 function arcoBeco(B,Bd2,x,y,z,ry,W,R){const yS=2.55,raio=W/2,yT=yS+raio+.5,c1=cor('#d9c9ad'),c2=cor('#e8dbc0');B.push(x,y,z,ry);Bd2.push(x,y,z,ry);
  {const sh=new T.Shape();sh.moveTo(-W/2,yS);sh.lineTo(-W/2,yT);sh.lineTo(W/2,yT);sh.lineTo(W/2,yS);sh.absarc(0,yS,raio,0,PI,false);
   const g=new T.ExtrudeGeometry(sh,{depth:.5,bevelEnabled:false,curveSegments:10});g.translate(0,0,-.25);B.add('pedra',g,0,0,0,0,{cor:c1});}
  B.box('pedra',W+.12,.14,.6,0,yT+.07,0,0,{cor:c2});B.box('pedra',.36,.52,.6,0,yS+raio+.08,0,0,{cor:c2});
  for(const s of [-1,1])B.box('pedra',.3,.16,.58,s*(W/2-.15),yS-.08,0,0,{cor:c2});   // impostas
  Bd2.barra('ferro',[0,yS+raio-.18,0],[0,yS+raio-.42,0],.012);lant(Bd2,0,yS+raio-.76,0,.58);
  if(R()<.45){const roxo=R()<.4;for(let x=-W/2;x<=W/2;x+=.18){const r=.09+R()*.07;Bd2.add('folhas',FOLHA,x,yT+.18+R()*.1,(R()-.5)*.5,R()*6.3,{sx:r,sy:r,sz:r,rx:-PI/2+(R()-.5)*1.2,cor:VERDES[Math.floor(R()*VERDES.length)],manter:true});
    if(Math.abs(x)>W/2-.6||R()<.25){const comp=.3+R()*.9;for(let yy=yT;yy>yT-comp;yy-=.17){const rr=.08+R()*.06,lado=R()<.5?-.3:.3;Bd2.add('folhas',FOLHA,x+(R()-.5)*.1,yy,lado,(lado>0?0:PI)+(R()-.5)*1.0,{sx:rr,sy:rr,sz:rr,rz:(R()-.5)*1.4,cor:roxo&&R()<.5?ROXOS[Math.floor(R()*ROXOS.length)]:VERDES[Math.floor(R()*VERDES.length)],manter:true});}}}}
  B.pop();Bd2.pop();}
 // varal atravessando o beco (corda levemente caída e roupas penduradas)
 function varal(B,x,y,z,ry,L,R){B.push(x,y,z,ry);B.barra('liso',[-L/2,0,0],[L/2,-.12,0],.012,{cor:cor('#d8c8a8')});
  const n=Math.max(2,Math.floor(L/.5));for(let i=0;i<n;i++){const t=(i+.6)/(n+.2),xx=-L/2+t*L,hh=.4+R()*.35,ww=.3+R()*.28,yc=-.12*t;
   B.box('liso',ww,hh,.02,xx,yc-hh/2-.04,0,(R()-.5)*.25,{cor:PANOS[Math.floor(R()*PANOS.length)]});B.box('madeira',.03,.07,.03,xx-ww*.3,yc-.02,0,0,{cor:cor('#8a6a4a')});B.box('madeira',.03,.07,.03,xx+ww*.3,yc-.02,0,0,{cor:cor('#8a6a4a')});}
  B.pop();}
 // pátio residencial: piso de lajes, muros com capeamento, portão em arco na frente, chafariz com a moça do jarro, vasos, banco e varal
 function patio(l,Bx){const w=l.w,d=l.d,yb=l.yb??FY,Bd=BdDe(l),R=mkRng(l.seed+55),cP=cor('#ecd8b8'),cF=cor('#e6d8be'),H=2.7,E=.3,sj=[yb,yb+1.5,.62];
  l.camParedes=[[-(w/2-E/2),0,E/2+.05,d/2,yb,yb+H+.1],[w/2-E/2,0,E/2+.05,d/2,yb,yb+H+.1],[0,-d/2+E/2,w/2,E/2+.05,yb,yb+H+.1],[-(w/4+.55),d/2-E/2,w/4-.55,E/2+.05,yb,yb+H+.6],[w/4+.55,d/2-E/2,w/4-.55,E/2+.05,yb,yb+H+.6],[0,d/2-E/2,1.15,E/2+.05,yb+3.3,yb+H+.6]];
  const c=Math.cos(l.ry),sn=Math.sin(l.ry),Wd=(lx,lz)=>({x:l.x+lx*c+lz*sn,z:l.z-lx*sn+lz*c});
  Bx.push(l.x,yb,l.z,l.ry,true);Bd.push(l.x,yb,l.z,l.ry,true);
  {const g=new T.PlaneGeometry(w-.3,d-.3);g.rotateX(-PI/2);Bx.add('praca',g,0,.05,0,0);}
  for(const s of [-1,1]){Bx.box(NOVO?'pedra':'reboco',E,H,d,s*(w/2-E/2),H/2,0,0,{cor:cP,sujo:sj});Bx.box('guia',E+.12,.1,d+.06,s*(w/2-E/2),H+.05,0,0,{cor:cF});}
  Bx.box(NOVO?'pedra':'reboco',w-2*E,H,E,0,H/2,-d/2+E/2,0,{cor:cP,sujo:sj});Bx.box('guia',w-2*E+.1,.1,E+.12,0,H+.05,-d/2+E/2,0,{cor:cF});
  const GW=2.2,yS=2.25;
  {const sh=new T.Shape();sh.moveTo(-w/2,0);sh.lineTo(-GW/2,0);sh.lineTo(-GW/2,yS);sh.absarc(0,yS,GW/2,PI,0,true);sh.lineTo(GW/2,0);sh.lineTo(w/2,0);sh.lineTo(w/2,H+.5);sh.lineTo(-w/2,H+.5);sh.lineTo(-w/2,0);
   const g=new T.ExtrudeGeometry(sh,{depth:E+.06,bevelEnabled:false,curveSegments:12});g.translate(0,0,d/2-E-.03);Bx.add(NOVO?'pedra':'reboco',g,0,0,0,0,{cor:cP,sujo:sj});
   Bx.box('guia',w+.1,.12,E+.2,0,H+.56,d/2-E/2,0,{cor:cF});Bx.box('pedra',.42,.5,E+.16,0,yS+GW/2+.08,d/2-E/2,0,{cor:cF});
   Bd.barra('ferro',[0,yS+GW/2-.15,d/2-E/2],[0,yS+GW/2-.34,d/2-E/2],.012);lant(Bd,0,yS+GW/2-.68,d/2-E/2,.58);}
  // chafariz com estátua: bacia octogonal, coluna e a moça com o jarro (o fio d'água cai na bacia)
  {const mr=cor('#ece6da'),y0=1.05;Bx.cyl('pedra',1.15,1.2,.55,0,0,0,8,{cor:mr});Bx.cyl('agua',1.0,1.0,.04,0,.45,0,8);Bx.cyl('pedra',.28,.36,.75,0,.3,0,10,{cor:mr});
   Bx.cyl('pedra',.4,.4,.12,0,y0,0,12,{cor:mr});ESTATUAS.push({tipo:['paladino','arqueiro','guerreiro'][kPat++%3],x:l.x,y:yb+y0+.12,z:l.z,ry:l.ry,esc:.8});   // site v77: estátua de herói no lugar da moça do jarro
   for(let k=0;k<4;k++){const a=k/4*TAU+PI/4;Bx.barra('agua',[Math.cos(a)*.3,y0-.25,Math.sin(a)*.3],[Math.cos(a)*.78,.5,Math.sin(a)*.78],.014);}
   const q=Wd(0,0);O.addCircle(q.x,q.z,1.25);}
  for(const [vx,vz] of [[-w/2+.65,-d/2+.65],[w/2-.65,-d/2+.65],[-w/2+.65,d/2-1.0],[w/2-.65,d/2-1.0]]){vaso(Bd,vx,vz,R);const q=Wd(vx,vz);O.addCircle(q.x,q.z,.3);}
  varal(Bd,0,2.35,-d/4,0,w-2*E-.06,R);
  Bx.pop();Bd.pop();
  {const q=Wd(0,-d/2+.75);bancos.push({x:q.x,z:q.z,ry:l.ry});}
  for(const s of [-1,1]){const q=Wd(s*(w/2-E/2),0);O.addBox({x:q.x,z:q.z,hw:E/2+.02,hd:d/2,rot:l.ry});const q2=Wd(s*(w/2+GW/2)/2,d/2-E/2);O.addBox({x:q2.x,z:q2.z,hw:(w/2-GW/2)/2,hd:E/2+.03,rot:l.ry});}
  {const q=Wd(0,-d/2+E/2);O.addBox({x:q.x,z:q.z,hw:w/2,hd:E/2+.02,rot:l.ry});}
}
 // depois dos prédios: arco ou varal nos becos entre vizinhos da mesma fileira (frentes alinhadas)
 function becos(){const FR={A:FAIXA.A.f,B:FAIXA.B.f,C:FAIXA.C.f,N2:41.6},PRED=l=>!['jardim','terraco','forja','patio','treino'].includes(l.tipo);let nA=0,nV=0;const lista=[];
  for(let i=0;i+1<lotes.length;i++){const a=lotes[i],b=lotes[i+1];if(a.setor!==b.setor||a.faixa!==b.faixa||!(a.faixa in FR)||!PRED(a)||!PRED(b))continue;
   const Rf=FR[a.faixa],e0=a.a+(a.w/2)/Rf,e1=b.a-(b.w/2)/Rf,gap=dAng(e1,e0)*Rf;if(gap<1.05||gap>4.6)continue;
   const R=mkRng(a.seed*7+3),ag=e0+dAng(e1,e0)/2,dentro=a.faixa!=='B',fd=dentro?1:-1,ry=dentro?ryDe(-Math.cos(ag),-Math.sin(ag)):ryDe(Math.cos(ag),Math.sin(ag)),yb=a.yb??FY;
   if(gap<=3.6&&R()<.6){const q=P(Rf+fd*.25,ag);arcoBeco(BxEm(q.x,q.z),BdEm(q.x,q.z),q.x,yb,q.z,ry,gap+.5,R);nA++;lista.push({x:+q.x.toFixed(2),z:+q.z.toFixed(2),ry:+ry.toFixed(3),y:yb});}
   else if((a.andares||2)>1&&(b.andares||2)>1&&R()<.6){const q=P(Rf+fd*1.1,ag);varal(BdEm(q.x,q.z),q.x,yb+4.9+R()*.6,q.z,ry,gap+.3,R);nV++;}}
  DADOS.becos={arcos:nA,varais:nV,lista};}

 function mergeGeos(list){let n=0;const L2=list.map(g=>g.index?g.toNonIndexed():g);for(const g of L2)n+=g.attributes.position.count;const Pp=new Float32Array(n*3),N=new Float32Array(n*3),U=new Float32Array(n*2);let o=0;
  for(const g of L2){if(!g.attributes.normal)g.computeVertexNormals();const c=g.attributes.position.count;Pp.set(g.attributes.position.array,o*3);N.set(arcanoCru(g.attributes.normal),o*3);U.set(g.attributes.uv.array.subarray(0,c*2),o*2);o+=c;}
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(Pp,3));geo.setAttribute('normal',new T.BufferAttribute(N,3));geo.setAttribute('uv',new T.BufferAttribute(U,2));return geo;}

 // ---------- enxaimel dos andares de cima: cada peça encosta em outra ----------
 function enxaimel(Bx,w,d,y0,y1,pal){const PW=.16,c=pal.madeira,fz=d/2+.04,fx=w/2+.04;
  const lado=(L,ry,off,nJan)=>{Bx.push(0,0,0,ry);
   Bx.box('madeira',L,.18,PW,0,y1-.09,off,0,{cor:c});Bx.box('madeira',L,.18,PW,0,y0+.09,off,0,{cor:c});
   const xs=[-L/2+PW/2,L/2-PW/2];for(let k=0;k<nJan;k++){const u=-L/2+(k+.5)*L/nJan;xs.push(u-.6,u+.6);}
   xs.sort((a,b)=>a-b);for(const x of xs)Bx.box('madeira',PW,y1-y0-.36,PW,x,(y0+y1)/2,off,0,{cor:c});
   // escoras nos painéis dos cantos (do pé do poste do canto ao topo do montante vizinho)
   for(const s of [-1,1]){const xa=s*(L/2-PW),xb=s*(Math.abs(xs[s<0?1:xs.length-2])-PW/2);if(Math.abs(xa-xb)<.5)continue;Bx.viga('madeira',[xa,y0+.18,off],[xb,y1-.18,off],.14,PW-.02,{cor:c});}
   Bx.pop();};
  lado(w,0,fz,Math.max(1,Math.floor(w/2.6)));lado(w,PI,fz,Math.max(1,Math.floor(w/2.6)));lado(d,PI/2,fx,Math.max(1,Math.floor(d/3.3)));lado(d,-PI/2,fx,Math.max(1,Math.floor(d/3.3)));}

 // ---------- placa pendurada com ícone e nome ----------
 function placa(Bx,l,px,pw,ph,F0,d){const ic=ICONE[l.tipo]||0,sx=px+(px<0?pw/2+1.1:-(pw/2+1.1)),y=F0+ph+.55,z=d/2;
  Bx.barra('ferro',[sx,y+.62,z],[sx,y+.62,z+1.25],.035);Bx.barra('ferro',[sx,y+.25,z],[sx,y+.62,z+.7],.025);
  const g=new T.BoxGeometry(.08,.78,1.0);const uv=g.attributes.uv;
  // faces ±x mostram o ícone (atlas 6×4)
  const u0=(ic%6)/6,v0=1-(Math.floor(ic/6)+1)/4;for(let f=0;f<6;f++)for(let v=0;v<4;v++){const i=f*4+v;if(f<2)uv.setXY(i,u0+uv.getX(i)/6,v0+uv.getY(i)/4);else uv.setXY(i,.998,.002);}
  Bx.add('placa',g,sx,y+.18,z+.82,0,{keepUV:true});
  for(const zz of [z+.46,z+1.18])Bx.barra('ferro',[sx,y+.62,zz],[sx,y+.57,zz],.012);}
 // ---------- cores e materiais de cada prédio ----------
 function paleta(l,Rr){const pk=a=>a[Math.floor(Rr()*a.length)];
  // site v77: mais cores, telhados e acabamentos diferentes; o térreo usa a mesma estrutura e a mesma cor do andar de cima
  const REB=['#ecd3a6','#e8bf98','#e4cc8c','#c9d6d9','#cfdab4','#e6b9a8','#f0e2c4','#d9c6e0','#d9b48a','#c7d1b0','#f2c9a0','#e3d08f','#b9cfa5','#a9c4d6','#d9a7a0','#cdb6d9','#e7b37a','#9fc1b5','#f0d7c0'],
   TEL=['#c4552f','#a8432e','#8f4a33','#4f6f8f','#3f7a78','#6a5a7a','#b5523e','#7a3f3a','#3f5a70','#5a4a44'],MAD=['#5b3a24','#6b4630','#4a3326','#7a5236','#3a3f48'],
   VEN=['#3f6f9f','#4e8f5a','#9f3f3a','#3f7f7a','#6b4630','#c08a2e','#5a4a8a','#2f4f6f'];
  const p={terreo:'reboco',cima:'reboco',base:cor('#9e917e'),friso:cor('#d2c2a6'),parede1:cor(pk(REB)),parede:null,telhado:cor(pk(TEL)),madeira:cor(pk(MAD)),venez:cor(pk(VEN)),toldo:cor(pk(['#b8452c','#2f6fae','#4e8f45','#8a3f8f','#c99a2e'])),
   enx:false,quatro:false,quinas:false,sacadas:false,chamines:1,jet:0,dormers:false,frontaoCasa:false,molduras:false,chamTij:Rr()<.55};
  p.parede=p.parede1;
  const nobre=()=>{p.parede=cor(pk(['#ecd3a6','#c9d6d9','#cfdab4','#e6b9a8','#d9c6e0','#e8bf98','#f0e2c4','#b9cfa5','#a9c4d6']));p.telhado=cor(pk(['#4f6f8f','#3f5a70','#3f7a78','#5a5f6e','#6a5a7a']));p.quinas=true;p.sacadas=true;p.chamines=2;p.madeira=cor('#3a3f48');p.molduras=true;};
  if(l.tipo==='elegante'){nobre();const r=Rr();p.frontaoCasa=r<.25;p.quatro=!p.frontaoCasa;}
  else if(l.tipo==='hotel'){nobre();p.quatro=true;}
  else if(l.tipo==='taverna'||l.tipo==='pousada'){p.enx=true;p.parede=cor(pk(['#efdcb4','#f0d6a8','#e8d2a6','#f2e0c8']));p.jet=Rr()<.6?.35:0;}
  else if(l.tipo==='armas'||l.tipo==='ferreiro'||l.tipo==='treino'){p.terreo='rustica';p.cima='rustica';p.parede=cor(pk(['#ffffff','#f2ebe0','#ece4d8']));p.telhado=cor(pk(['#5a4a44','#6a5a4a','#4a4f5a']));p.chamTij=false;}
  else if(l.tipo==='pocoes'){p.parede=cor(pk(['#c9b4e6','#b4dcd2','#e0b4d4']));p.telhado=cor(pk(['#5a3f7a','#2f6f6a','#7a3f6a']));p.venez=cor('#4a3a6a');}
  else if(l.tipo==='livraria'){p.parede=cor('#d6e4c8');p.telhado=cor('#3f6a4a');p.venez=cor('#2f4f3a');p.frontaoCasa=true;}
  else if(l.tipo==='simples'){const f=Rr();
   if(f<.2){p.terreo=p.cima='tijolo';p.parede=cor(pk(['#ffffff','#f3e6dc','#efe0d0','#f6ece2']));p.chamines=Rr()<.5?2:1;p.chamTij=true;}
   else if(f<.28){p.terreo=p.cima='madeira';p.parede=cor(pk(['#c8955e','#b07a4e','#d6a873','#a8744a']));p.chamTij=false;}
   else{p.enx=f<.62;if(p.enx)p.parede=cor(pk(['#efdfbd','#f0d9b0','#e9dcc0','#f2e0c8','#f4e4cc']));}
   const r2=Rr();p.frontaoCasa=r2<.32;p.quatro=!p.frontaoCasa&&r2<.47;p.dormers=!p.frontaoCasa&&!p.quatro&&Rr()<.6;
   p.jet=p.cima!=='tijolo'&&(p.enx||Rr()<.3)?.3+Rr()*.15:0;}
  // Cidade Alta
  else if(l.tipo==='mansao'){nobre();p.quatro=true;}
  else if(l.tipo==='templo'){p.terreo='pedra';p.cima='pedra';p.parede=cor('#f2e8d4');p.friso=cor('#f4ead6');p.base=cor('#c2b49c');p.telhado=cor('#3f6f8f');p.frontao=true;p.chamines=0;p.quinas=true;p.cornija='pedra';p.venez=null;}
  else if(l.tipo==='academia'){p.parede=cor('#dfe2ee');p.telhado=cor('#4a4f7a');p.quatro=true;p.quinas=true;p.venez=cor('#3a3f6a');p.chamines=1;p.madeira=cor('#3a3f48');p.molduras=true;}
  else if(l.tipo==='guilda'){p.enx=true;p.parede=cor('#f2e6cc');p.telhado=cor('#8f4a33');p.madeira=cor('#4a3326');p.chamines=2;p.jet=.35;}
  else if(l.tipo==='banco'){p.terreo='pedra';p.cima='pedra';p.parede=cor('#efe4d0');p.friso=cor('#f2e6d0');p.telhado=cor('#3f5a70');p.quatro=true;p.quinas=true;p.madeira=cor('#3a3f48');p.venez=null;p.chamines=1;p.molduras=true;}
  else if(l.tipo==='observatorio'){p.terreo='pedra';p.cima='pedra';p.parede=cor('#dcd8d2');p.plano=true;p.chamines=0;p.quinas=true;p.telhado=cor('#3f5f8f');p.venez=cor('#2f3f5a');}
  else if(l.tipo==='termas'){p.terreo='pedra';p.cima='pedra';p.parede=cor('#eadfcc');p.friso=cor('#f4ecdc');p.plano=true;p.chamines=0;p.telhado=cor('#3f7a78');p.cornija='pedra';p.venez=null;}
  else if(l.tipo==='quartel'){p.terreo='rustica';p.cima='rustica';p.parede=cor('#f0e8dc');p.plano=true;p.ameias=true;p.chamines=1;p.telhado=cor('#5a4a44');p.venez=cor('#5a3a2a');p.chamTij=false;}
  else if(l.tipo==='estabulos'){p.terreo='madeira';p.cima='madeira';p.parede=cor('#b07a4e');p.telhado=cor('#7a4a33');p.chamines=0;p.cornija='madeira';p.madeira=cor('#4a3326');p.venez=cor('#6b4630');}
  else if(l.tipo==='padaria'||l.tipo==='cha'){p.enx=true;p.parede=cor(pk(['#f0dbb0','#efdcbc','#ecd2b0']));p.telhado=cor(pk(['#c4552f','#a8432e','#8f4a33']));p.jet=Rr()<.5?.32:0;}
  else if(l.tipo==='joalheria'||l.tipo==='alfaiataria'){p.parede=cor(pk(['#d8c8e8','#ecc8d8','#c8dcea']));p.telhado=cor(pk(['#4f6f8f','#6a5a7a','#3f7a78']));p.quinas=true;p.venez=cor('#4a3a6a');p.molduras=true;}
  else if(l.tipo==='encantamentos'||l.tipo==='cartografo'){p.parede=cor(pk(['#c4dcea','#d0e0b8','#ecd6ac']));p.telhado=cor(pk(['#3f5a70','#2f6f6a','#5a3f7a']));p.venez=cor('#2f4f5a');p.frontaoCasa=Rr()<.5;}
  p.terreo=p.cima;p.parede1=p.parede;
  if(NOVO)repinta(l,p);
  return p;}
 // site v101: a mesma casa, com outra pintura — térreo de pedra, andares de reboco creme, madeira cor de mel, telhado vivo
 function repinta(l,p){const R3=mkRng(l.seed+60601),pk=a=>cor(a[Math.floor(R3()*a.length)]),h={};p.telhado.getHSL(h);
  const quente=h.h<.12||h.h>.92;
  p.telhado=pk(quente?['#e58a5e','#dc7650','#d98f63','#e39a6c','#cf6f52']:h.h>.7?['#a58ac8','#8f86cc','#b48fc0']:h.h<.42?['#79b59a','#6aa88c']:['#6fa8d0','#5f98c4','#74b0c4','#7f9fd4','#66a3b0']);
  if(l.tipo==='simples'&&R3()<.3)p.telhado=pk(['#6fa8d0','#74b0c4','#79b59a']);
  p.madeira=pk(['#8f6040','#7e5438','#9a6a45','#745034']);p.pedraBase=pk(['#bfcbe0','#c8cfdc','#b4c2da','#cfd2d8']);p.friso=pk(['#f3e6c8','#efdfbd','#f6ead0']);p.base=pk(['#d3c09a','#cbb890','#d9c7a4']);
  if(p.venez)p.venez=pk(['#5fa0b8','#6aa87c','#d07a5a','#4f8ab0','#8a86c0','#c79a4a']);
  if(p.cima==='tijolo'||p.cima==='madeira'&&l.tipo!=='estabulos')p.cima='reboco';
  const claro=['#fbf1da','#f8e9c9','#f9eedb','#f5e4c4','#f7ead2','#fbf3e2','#f3e3cc'];
  if(p.cima==='reboco')p.parede=R3()<.78?pk(claro):pk(['#f3d9c4','#dfe8dc','#d9e4ec','#ecdcec','#f6dfae']);
  else if(p.cima==='rustica'||p.cima==='pedra')p.parede=pk(['#fbf2de','#f6e9cf']);
  // site v106: térreo e andares no mesmo reboco, com as vigas descendo até um embasamento de pedra cinza-azulada
  p.parede1=p.parede;p.terreo=p.cima;
  if(p.cima==='reboco'&&['simples','taverna','pousada','padaria','cha','guilda','livraria','encantamentos','cartografo','alfaiataria','joalheria','pocoes'].includes(l.tipo))p.enx=true;
  p.quinas=l.tipo!=='estabulos'&&!p.enx;p.molduras=true;p.chamTij=false;p.arcos=l.tipo!=='estabulos';p.torre=['elegante','hotel','pousada','simples','taverna','livraria','cartografo','encantamentos'].includes(l.tipo)&&(l.andares||2)>1&&l.w>=7.6&&R3()<.34?(R3()<.5?-1:1):0;}

const AGUA_TERMAS=new T.MeshStandardMaterial({name:'agua das termas',color:'#5fc8d8',transparent:true,opacity:.5,roughness:.12,metalness:.05,depthWrite:false});
  // ---------- interior: piso, forro, móveis, sala, porta, colisão ----------
 function interior(l,o){const {w,d,WT,F0,hT,px,pw,ph}=o,iw=w-2*WT,id=d-2*WT,ix2=iw/2,iz2=id/2,top=hT-.12,yb=l.yb??FY,yr=l.yb!=null?{ymin:yb-1.2,ymax:yb+hT+1}:null;matsDentro();
  const g=new T.Group();g.position.set(l.x,yb,l.z);g.rotation.y=l.ry;g.updateMatrixWorld(true);
  // piso e forro com vigas
  const piso=l.tipo==='treino'?CM.areia:(['ferreiro','armas','templo','banco','termas','quartel'].includes(l.tipo)?AMM.pisoPedra:l.tipo==='estabulos'?OX.mat('pisoHex'):AM.pisoDe(l.v));
  const pg=new T.BoxGeometry(iw,.08,id);{const uv=pg.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*iw/2.4,uv.getY(i)*id/2.4);}   // antes o desenho do piso esticava com a sala
  const pm=new T.Mesh(pg,piso);pm.position.set(0,F0+.04,0);g.add(pm);
  const cg=new T.BoxGeometry(iw,.12,id);{const uv=cg.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*iw/3,uv.getY(i)*id/3);}
  const ce=new T.Mesh(cg,REB_DENTRO);ce.position.set(0,top+.06,0);g.add(ce);
  {const nb=Math.max(2,Math.round(iw/1.5));for(let i=1;i<nb;i++){const b=new T.Mesh(new T.CylinderGeometry(.105,.105,id,8).rotateX(PI/2),OX.mat('nogueira'));b.position.set(-iw/2+i*iw/nb,top-.09,0);g.add(b);}}
  // site v75: paredes de dentro quentes — reboco claro com madeira aparente (montantes e frechal) e archotes acesos
  if(!['templo','banco','termas','ferreiro','armas','treino','observatorio'].includes(l.tipo)){const H=top-F0,FR=[0,PI,PI/2,-PI/2];
   for(let fi=0;fi<4;fi++){const L=fi<2?w:d-2*WT,off=fi<2?d/2:w/2,cuts=[];
    for(const h of o.furos){if(h.f!==fi)continue;const v0=Math.max(0,h.y0),v1=Math.min(H,h.y1);cuts.push({u0:Math.max(-L/2+.2,h.u-h.w/2),u1:Math.min(L/2-.2,h.u+h.w/2),v0:v0<.05?0:v0,v1});}
    for(const pc of wallPieces(L,H,cuts)){const gg=new T.ExtrudeGeometry(pc.shape,{depth:.02,bevelEnabled:false}),uv=gg.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*.45,uv.getY(i)*.45);
     gg.translate(pc.cx,F0,off-WT-.024);gg.rotateY(FR[fi]);g.add(new T.Mesh(gg,REB_DENTRO));}
    const ocup=u=>cuts.some(c=>u>c.u0-.14&&u<c.u1+.14),viga=(bw,bh,u,yy)=>{const b=new T.Mesh(new T.BoxGeometry(bw,bh,.07),AMM.escuro);b.position.set(u,yy,off-WT-.06);b.position.applyAxisAngle(EIXO_Y,FR[fi]);b.rotation.y=FR[fi];g.add(b);};
    for(let u=-L/2+.1;u<=L/2-.09;u+=1.75)if(!ocup(u))viga(.16,H,u,F0+H/2);
    viga(L,.16,0,top-.22);}
   {const n=Math.max(1,Math.floor(w/3.2)),us=[];for(let k=1;k<n;k++)us.push(-w/2+k*w/n);if(n===1)us.push(-iw/2+.55,iw/2-.55);
    for(const u of us)if(Math.abs(u)>.9&&Math.abs(u)<iw/2-.25)archote(g,-u,F0+.08+1.8,-id/2+.03);}}
  const y=F0+.08,s=px<=0?1:-1;
  const merged=fundeGrupo(g,'Cidade Aurora · interior · '+(l.nome||l.tipo));merged.position.copy(g.position);merged.rotation.copy(g.rotation);merged.visible=false;raiz.add(merged);
  // âncora da sala (vilas-mundo.js: chão de dentro, câmera, porta com E)
  const a=new T.Object3D();a.position.set(l.x,yb,l.z);a.rotation.y=l.ry;a.name='Sala da casa';raiz.add(a);a.updateMatrixWorld(true);
  a.userData.rooms=[{x:0,z:0,hw:iw/2-.12,hd:id/2-.12,y:F0+.08,top:top-.08}];
  a.userData.floor={W:w,D:d,y:F0+.08,step:{x0:px-pw/2-.2,x1:px+pw/2+.2,z0:d/2-.35,z1:d/2+.75,y:F0*.55}};
  // folha da porta (abre para dentro com E)
  const pv=new T.Group();pv.position.set(px-pw/2+.04,F0,d/2-WT-.02);a.add(pv);
  {const pick=new T.Mesh(caixaClique,pickM);pick.scale.set(pw-.06,ph-.06,.12);pick.position.set((pw-.06)/2,(ph-.06)/2,0);pick.visible=false;pv.add(pick);
   portasInst.push({pv,w:pw-.06,h:ph-.06,k:l.tipo==='elegante'||l.tipo==='hotel'?1:0,cor:o.pal.madeira.clone().multiplyScalar(1.25),a,l});}
  const its=[{id:1,kind:'door',tgt:0,cur:0,pv}],cen={1:{p:new T.Vector3(px,F0+ph/2,d/2-WT/2)}};
  const c=Math.cos(l.ry),sn=Math.sin(l.ry),Lw=(lx,lz)=>[l.x+lx*c+lz*sn,l.z-lx*sn+lz*c];
  {const [wx,wz]=Lw(px,d/2-WT/2);const bx=O.addBox(Object.assign({x:wx,z:wz,hw:pw/2,hd:WT/2+.05,rot:l.ry},yr||{}));if(bx)bx.enabled=()=>its[0].cur<.35;}
  a.userData.casa={ctx:{centers:cen,list:its},
   update(dt){for(const it of its){const k=Math.min(1,dt*3.2);it.cur+=(it.tgt-it.cur)*k;if(Math.abs(it.tgt-it.cur)<.002)it.cur=it.tgt;it.pv.rotation.y=it.cur*PI*.5;}},
   pick(rc){for(const it of its)if(rc.intersectObject(it.pv,true).length)return it.id;return 0;},
   toggleId(id){const it=its.find(q=>q.id===id);if(it)it.tgt=it.tgt>0?0:1;},set(){},roof(){}};
  (window.arcanoSalasVilas=window.arcanoSalasVilas||[]).push(a);
  // colisão das paredes (com vão na porta) e dos móveis
  const seg=(ax,az,hx,hz)=>{if(hx<=.02||hz<=.02)return;const [wx,wz]=Lw(ax,az);O.addBox(Object.assign({x:wx,z:wz,hw:hx,hd:hz,rot:l.ry},yr||{}));};
  {const u0=px-pw/2,u1=px+pw/2;seg((-w/2+u0)/2,d/2-WT/2,(u0+w/2)/2,WT/2+.05);seg((u1+w/2)/2,d/2-WT/2,(w/2-u1)/2,WT/2+.05);}
  seg(0,-d/2+WT/2,w/2,WT/2+.05);seg(w/2-WT/2,0,WT/2+.05,d/2);seg(-w/2+WT/2,0,WT/2+.05,d/2);
  // site v116: os móveis são montados quando o jogador chega perto (moveis-anime.js)
  const semCompletar=['simples','elegante','mansao','alfaiataria','templo','termas','treino','estabulos','ferreiro','armas','quartel'].includes(l.tipo);
  AM.viva({a,R:Math.max(w,d)/2,nome:'Cidade Aurora · interior · '+(l.nome||l.tipo),poe:q=>seg(q.x,q.z,q.hw,q.hd),monta:(h,colis)=>{AM.linha(l.v);const fundo=h.children.length;mobilia(l,h,{iw,id,y,top,s,px,pw,colis,Rr:o.Rr});
   if(!semCompletar){const n1=h.children.length;AM.linha(l.v);AM.completa(h,{iw,id,y,top,v:l.v,portas:[{x:px,w:1.6}]},fundo);colisoesDe(h,n1,colis,y,ix2,iz2);}}});
  salas.push({l,merged,a,x:l.x,z:l.z,R:Math.max(w,d)/2});}

 // ---------- coisas de taverna (site v75): archote, mesa posta (caneca, prato com comida, garrafa, vela), carnes e ervas penduradas ----------
 const EIXO_Y=new T.Vector3(0,1,0);
 let REB_DENTRO=null,MV=null;
 const matsDentro=()=>{if(MV)return MV;const AT2=window.arcanoTex;
  REB_DENTRO=new T.MeshStandardMaterial({color:'#f3e3c6',roughness:1,map:AT2?AT2.plaster({hue:36,sat:30,l:84,seed:331,size:MOBILE?256:512,cracks:4}).map:null});REB_DENTRO.name='Reboco de dentro da cidade';
  MV={garrafas:['#2f6b3a','#7a4a1e','#6a2a3a'].map(c=>new T.MeshStandardMaterial({color:c,roughness:.25,metalness:.05})),queijo:new T.MeshStandardMaterial({color:'#f0c95a',roughness:.7}),
   carne:new T.MeshStandardMaterial({color:'#8a4232',roughness:.8}),corda:new T.MeshStandardMaterial({color:'#c4ad80',roughness:1})};return MV;};
 function archote(g,x,yy,z){mesh(g,new T.BoxGeometry(.07,.07,.3),AMM.ferro,x,yy,z+.15);const t=mesh(g,new T.CylinderGeometry(.035,.028,.42,8),AMM.escuro,x,yy+.12,z+.3,0,.32);
  mesh(g,new T.CylinderGeometry(.06,.045,.08,8),AMM.ferro,x,yy+.32,z+.37,0,.32);mesh(g,new T.SphereGeometry(.07,8,6),AMM.chama,x,yy+.4,z+.4);mesh(g,new T.ConeGeometry(.05,.18,6),AMM.chama,x,yy+.5,z+.42);}
 function caneca(g,x,yT,z,R){const m=AMM.ceramica[Math.floor(R()*AMM.ceramica.length)];mesh(g,new T.CylinderGeometry(.05,.045,.11,10),m,x,yT+.055,z);mesh(g,new T.TorusGeometry(.03,.009,4,8),m,x+.055,yT+.06,z);}
 function prato(g,x,yT,z,R){const OJ=window.arcanoObjetos;if(OJ){OJ.comida.servido(g,x,yT,z,Math.floor(R()*8),.92);return;}mesh(g,new T.CylinderGeometry(.12,.1,.02,14),AMM.estanho,x,yT+.01,z);const t=R();
  if(t<.4){const p=mesh(g,new T.SphereGeometry(.06,8,6),AMM.pao,x,yT+.05,z);p.scale.set(1.5,.7,1);}
  else if(t<.7)mesh(g,new T.CylinderGeometry(.07,.07,.06,10,1,false,0,PI*1.4),MV.queijo,x,yT+.05,z);
  else for(let i=0;i<3;i++)mesh(g,new T.SphereGeometry(.035,8,6),AMM.maca,x+(i-1)*.05,yT+.045,z+(i%2)*.04);}
 function garrafa(g,x,yT,z,R){const OJ=window.arcanoObjetos;if(OJ){OJ.comida.vinho(g,x,yT,z,1);R();return;}const m=MV.garrafas[Math.floor(R()*MV.garrafas.length)];mesh(g,new T.CylinderGeometry(.04,.045,.2,10),m,x,yT+.1,z);mesh(g,new T.CylinderGeometry(.013,.022,.08,8),m,x,yT+.24,z);}
 function velaMesa(g,x,yT,z){mesh(g,new T.CylinderGeometry(.035,.035,.14,8),AMM.vela,x,yT+.07,z);mesh(g,new T.SphereGeometry(.03,6,5),AMM.chama,x,yT+.17,z);}
 function mesaPosta(g,x,yT,z,R,n,raio){const rr=raio||.28;for(let i=0;i<n;i++){const a=R()*TAU,d2=R()*rr,ox=x+Math.cos(a)*d2,oz=z+Math.sin(a)*d2,k=R();
   if(k<.36)caneca(g,ox,yT,oz,R);else if(k<.66)prato(g,ox,yT,oz,R);else if(k<.88)garrafa(g,ox,yT,oz,R);else velaMesa(g,ox,yT,oz);}}
 function penduradas(g,x,yTop,z0,z1,R){mesh(g,new T.CylinderGeometry(.03,.03,Math.abs(z1-z0),6),AMM.escuro,x,yTop,(z0+z1)/2,0,PI/2);
  for(let zz=Math.min(z0,z1)+.15;zz<Math.max(z0,z1)-.1;zz+=.22){const comp=.22+R()*.16;mesh(g,new T.CylinderGeometry(.008,.008,.12,4),MV.corda,x,yTop-.07,zz);
   if(R()<.65)mesh(g,new T.CylinderGeometry(.045,.04,comp,8),MV.carne,x,yTop-.13-comp/2,zz);else{const e=mesh(g,new T.ConeGeometry(.08,comp,6),AMM.erva,x,yTop-.13-comp/2,zz,0,PI);}}}

 // ---------- móveis por tipo ----------
 function mobilia(l,g,o){const {iw,id,y,top,s,px,colis}=o,ix=iw/2,iz=id/2,Rm=AM.rng(l.seed+7);
  const sala=(tema,extra)=>{AM.sala(g,Object.assign({iw,id,y,top,s,portas:[{x:px,w:1.6}],v:l.v,tema,colisores:colis,completa:['simples','elegante','mansao','alfaiataria'].includes(l.tipo)},extra||{}));};
  if(l.tipo==='simples'){sala(null,{pequena:iw<4.2});return true;}
  if(l.tipo==='elegante'){sala(['estudo','quarto','alfaiataria'][l.v%3]);return true;}
  if(l.tipo==='taverna'){sala('taverna');const n0=g.children.length,Rt=AM.rng(l.seed+31);
   for(let k=0;k<Math.floor(iw/2.6);k++){const mx=-ix+1.6+k*2.6+(Rt()-.5)*.3,mz=iz-2.0+(Rt()-.5)*.4;if(Math.abs(mx-px)<1.6)continue;AM.mesaRedonda(g,y,mx,mz,Rm);
    for(let q=0;q<3;q++){const an=q/3*TAU+.6+(Rt()-.5)*.8,rr=.7+Rt()*.16;AM.banquinho(g,y,mx+Math.cos(an)*rr,mz+Math.sin(an)*rr);}mesaPosta(g,mx,y+.775,mz,Rt,4);}
   {const L=Math.min(3.2,iw*.4);AM.mesaLonga(g,y,0,-iz+2.4,L,l.v);AM.banco(g,y,(Rt()-.5)*.2,-iz+1.75,Math.min(3,iw*.38),(Rt()-.5)*.08);AM.banco(g,y,(Rt()-.5)*.2,-iz+3.05,Math.min(3,iw*.38),(Rt()-.5)*.08);
    for(let i=0;i<Math.round(L/.45);i++)mesaPosta(g,-L/2+.25+i*.45,y+.76,-iz+2.4,Rt,1,.12);}
   penduradas(g,-s*(ix-.55),top-.3,-1.3,1.3,Rt);
   for(const sd of [-1,1]){const cx=sd*(ix-.45);if(Math.abs(cx-px)<1.4)continue;AM.saco(g,y,cx,iz-.5,Rt);AM.saco(g,y,cx-sd*.45,iz-.42,Rt);}
   colisoesDe(g,n0,colis,y,ix,iz);return true;}
  if(l.tipo==='pocoes'){sala('boticario');const n0=g.children.length;caldeirao(g,s*(ix-1.1),y,iz-1.6);AM.balcao(g,y,-s*.2,-iz+1.7,Math.min(2.4,iw*.45),0,Rm);colisoesDe(g,n0,colis,y,ix,iz);return true;}
  if(l.tipo==='livraria'){const n0=g.children.length;
   for(let k=0;k<Math.floor(iw/1.6);k++)AM.estante(g,y,-ix+.85+k*1.6,-iz+.26,0,l.v+k);
   for(let k=0;k<Math.floor((id-2.4)/1.6);k++){AM.estante(g,y,-ix+.26,-iz+1.8+k*1.6,PI/2,l.v+k+3);AM.estante(g,y,ix-.26,-iz+1.8+k*1.6,-PI/2,l.v+k+5);}
   AM.mesa(g,y,0,.2,l.v);for(const a of [-1,1])AM.cadeira(g,y,a*.92,.2,-a*PI/2);AM.poltrona(g,y,s*(ix-1.2),iz-1.3,-s*PI/2,AMM.tecidos[l.v%AMM.tecidos.length]);
   AM.balcao(g,y,-s*(ix-1.6),iz-1.3,1.8,PI,Rm);AM.lampiao(g,-iw/4,top-.12,0);AM.lampiao(g,iw/4,top-.12,0);colisoesDe(g,n0,colis,y,ix,iz);return true;}
  if(l.tipo==='armas'){const n0=g.children.length;AM.balcao(g,y,0,-iz+1.5,Math.min(3,iw*.4),0,Rm);
   for(let k=0;k<Math.floor(iw/1.8);k++)rackArmas(g,-ix+1+k*1.8,y,-iz+.3,0,k);
   for(const sd of [-1,1])for(let k=0;k<Math.floor((id-1)/1.8);k++)rackArmas(g,sd*(ix-.3),y,-iz+1.4+k*1.8,-sd*PI/2,k+3);
   armadura(g,s*(ix-1.2),y,iz-1.4);armadura(g,-s*(ix-1.2),y,iz-1.4);AM.lampiao(g,0,top-.12,0);colisoesDe(g,n0,colis,y,ix,iz);return true;}
  if(l.tipo==='ferreiro'){const n0=g.children.length;AM.bancada(g,y,-s*(ix-1.4),-iz+.4,2.2,0,Rm);AM.painelFerramentas(g,y+1.2,-s*(ix-1.4),-iz,0);
   {   // site v116: a forja estava vazia — bancada de armas, tina de têmpera, carvão, mostruário e tapete de couro
    AM.balcao(g,y,s*(ix*.3),iz-2.3,Math.min(3,iw*.3),0,Rm);for(let k=0;k<Math.max(1,Math.floor((iw-6.2)/1.7));k++)rackArmas(g,-s*(ix-3.6-k*1.7),y,-iz+.3,0,k+2);for(let k=0;k<Math.max(1,Math.floor((id-3)/1.8));k++)rackArmas(g,-s*(ix-.3),y,-iz+1.9+k*1.8,s*PI/2,k+4);armadura(g,s*(ix-1.9),y,iz-.8);armadura(g,s*(ix-3.1),y,iz-.8);AM.loja('bigorna',g,-s*2.2,y,-iz*.35,.5,1);
    const tn=(P,m,x,z)=>mesh(g,new T.LatheGeometry(P.map(a=>new T.Vector2(a[0],a[1])),22),m,x,y,z);tn([[0,0],[.42,0],[.5,.3],[.52,.62],[.47,.64],[.44,.5],[0,.48]],OX.mat('cobre'),s*1.7,.55);mesh(g,new T.CircleGeometry(.46,22).rotateX(-PI/2),AGUA_TERMAS,s*1.7,y+.54,.55);tn([[.72,0],[.6,.14],[.4,.3],[.18,.42],[0,.45]],OX.mat('ardosia'),s*(ix-.9),1.0);AM.tapete(g,y,0,.2,3.4,2.6,1);}
   bigorna(g,0,y,0);forja(g,s*(ix-1.0),y,-iz+1.2,o.top);for(let k=0;k<2;k++)rackArmas(g,s*(ix-.3),y,iz-1.2-k*1.7,-s*PI/2,k);AM.barril(g,y,-s*.9,.9);AM.lampiao(g,0,top-.12,1);colisoesDe(g,n0,colis,y,ix,iz);return true;}
  if(l.tipo==='hotel'||l.tipo==='pousada'){const n0=g.children.length;AM.balcao(g,y,s*(ix-2),-iz+1.6,2.6,0,Rm);quadroChaves(g,s*(ix-2),y+1.3,-iz+.05);
   for(const k of [-1,1])AM.poltrona(g,y,-s*(ix-1.6),k*1.1,s*PI/2,AMM.tecidos[(l.v+k+2)%AMM.tecidos.length]);AM.mesa(g,y,-s*(ix-2.8),0,l.v);
   AM.vaso(g,y,-s*(ix-.5),-iz+.5);AM.vaso(g,y,s*(ix-.5),iz-.6);
   // quartos de hóspedes no fundo (paredes de divisa com porta aberta)
   AM.cama(g,y,s*(ix-1.12),iz-0.7,s,l.v+1);
   AM.lampiao(g,-iw/4,top-.12,0);AM.lampiao(g,iw/4,top-.12,0);colisoesDe(g,n0,colis,y,ix,iz);return true;}
  if(l.tipo==='treino'){const n0=g.children.length;
   for(let k=0;k<4;k++)boneco(g,-ix+2.5+k*((iw-5)/3),y,-iz+2.2);
   for(let k=0;k<3;k++)rackArmas(g,-ix+2+k*2.2,y,iz-.35,PI,k);
   for(const sd of [-1,1])alvo(g,sd*(ix-.5),y,-.5,-sd*PI/2);
   for(const sd of [-1,1])AM.banco(g,y,sd*(ix-1.2),iz-2.4,2.2,PI/2);
   tapete(g,0,y,.6,iw*.45,id*.32);
   for(let k=0;k<3;k++)AM.lampiao(g,-iw/3+k*iw/3,top-.12,0);colisoesDe(g,n0,colis,y,ix,iz);return true;}
  // ---- Cidade Alta
  const vela=(x,z,yy)=>{mesh(g,new T.CylinderGeometry(.035,.035,.22,8),AMM.vela,x,yy+.11,z);mesh(g,new T.SphereGeometry(.035,6,5),AMM.chama,x,yy+.25,z);};
  const fim=(n0)=>{colisoesDe(g,n0,colis,y,ix,iz);return true;};
  if(l.tipo==='mansao'){sala(['estudo','quarto','alfaiataria'][l.v%3]);return true;}
  if(l.tipo==='alfaiataria'){sala('alfaiataria');return true;}
  if(l.tipo==='templo'){const n0=g.children.length;
   // nave: bancos dos dois lados do corredor, tapete até o altar, velas, candelabros e o sol dourado na parede do fundo
   const nb=Math.max(2,Math.floor((id-4.6)/1.2));for(let k=0;k<nb;k++)for(const sd of [-1,1])AM.banco(g,y,sd*(ix*.5+.45),iz-2.3-k*1.2,ix-1.6,0);
   tapete(g,0,y,.6,1.3,id-3.4);
   mesh(g,new T.BoxGeometry(2.6,.25,1.3),AMM.pedra,0,y+.12,-iz+1.3);mesh(g,new T.BoxGeometry(2.2,.85,.9),AMM.pedra,0,y+.67,-iz+1.3);mesh(g,new T.BoxGeometry(2.3,.04,1.0),M.cloth,0,y+1.11,-iz+1.3);mesh(g,new T.BoxGeometry(.5,.5,1.02),M.red,0,y+.9,-iz+1.3);
   for(let k=0;k<5;k++)vela(-.8+k*.4,-iz+1.15,y+1.13);
   for(const sd of [-1,1]){mesh(g,new T.CylinderGeometry(.05,.08,1.5,8),M.gold,sd*1.9,y+.75,-iz+1.2);mesh(g,new T.CylinderGeometry(.22,.06,.12,10),M.gold,sd*1.9,y+1.56,-iz+1.2);vela(sd*1.9,-iz+1.2,y+1.58);}
   mesh(g,new T.CylinderGeometry(1.1,1.1,.06,28),M.gold,0,y+4.3,-iz+.06,0,PI/2);
   for(let k=0;k<12;k++){const a=k/12*TAU;const r=mesh(g,new T.BoxGeometry(.1,.8,.04),M.gold,Math.cos(a)*1.65,y+4.3+Math.sin(a)*1.65,-iz+.06);r.rotation.z=a-PI/2;}
   for(const sd of [-1,1])for(let k=0;k<2;k++)AM.lampiao(g,sd*ix*.5,top-.12,-iz*.4+k*iz*.9);return fim(n0);}
  if(l.tipo==='academia'){const n0=g.children.length;
   // carteiras em fileiras de frente para a lousa, estantes nas paredes e a grande orbe num pedestal
   const nx=Math.max(2,Math.floor((iw-3)/2.2)),nz=Math.max(1,Math.floor((id-4.4)/1.7));for(let a=0;a<nx;a++)for(let b=0;b<nz;b++){const xx=-((nx-1)*2.2)/2+a*2.2,zz=-iz+3.2+b*1.7;AM.escrivaninha(g,y,xx,zz,PI,l.v+a);AM.cadeira(g,y,xx,zz+.75,PI);}
   AM.loja('lousa',g,0,y+1.75,-iz+.04,0,0);
   for(let k=0;k<Math.floor((id-2.2)/1.6);k++){AM.estante(g,y,-ix+.26,-iz+1.4+k*1.6,PI/2,l.v+k);AM.estante(g,y,ix-.26,-iz+1.4+k*1.6,-PI/2,l.v+k+4);}
   mesh(g,new T.CylinderGeometry(.35,.45,.9,12),AMM.pedra,s*(ix-1.6),y+.45,iz-1.5);mesh(g,new T.SphereGeometry(.42,18,12),M.rune,s*(ix-1.6),y+1.36,iz-1.5);
   const an=mesh(g,new T.TorusGeometry(.62,.025,6,32),M.gold,s*(ix-1.6),y+1.36,iz-1.5);an.rotation.x=1.1;
   AM.lampiao(g,-iw/4,top-.12,0);AM.lampiao(g,iw/4,top-.12,0);return fim(n0);}
  if(l.tipo==='guilda'){const n0=g.children.length;
   // quadro de missões, balcão, mesa longa com bancos, escudos-troféu e barris
   AM.loja('missoes',g,-s*(ix-2.2),y+1.75,-iz+.04,0,0);
   AM.balcao(g,y,s*(ix-2.2),-iz+1.6,2.4,0,Rm);
   AM.mesaLonga(g,y,0,iz*.15,Math.min(4,iw*.4),l.v);AM.banco(g,y,0,iz*.15-.65,Math.min(3.8,iw*.38),0);AM.banco(g,y,0,iz*.15+.65,Math.min(3.8,iw*.38),0);
   for(const sd of [-1,1])for(let k=0;k<2;k++){const sh=mesh(g,new T.CylinderGeometry(.36,.36,.05,16),[M.red,M.blue][k],sd*(ix-.05),y+2.1,-iz*.3+k*iz*.6,0,0,PI/2);sh.rotation.set(0,0,PI/2);mesh(g,new T.SphereGeometry(.07,8,6),M.gold,sd*(ix-.1),y+2.1,-iz*.3+k*iz*.6);}
   AM.barril(g,y,s*(ix-.6),iz-.8);AM.barril(g,y,s*(ix-1.2),iz-.8);AM.lampiao(g,-iw/4,top-.12,0);AM.lampiao(g,iw/4,top-.12,0);return fim(n0);}
  if(l.tipo==='banco'){const n0=g.children.length;
   // balcão com grade, porta do cofre, baús e pilhas de moedas
   AM.balcao(g,y,0,-iz+2.2,Math.min(4.2,iw*.5),0,Rm);for(let k=0;k<9;k++)mesh(g,new T.BoxGeometry(.03,.6,.03),AMM.ferro,-1.6+k*.4,y+1.35,-iz+2.0);
   mesh(g,new T.CylinderGeometry(1.0,1.0,.22,24),AMM.ferro,s*(ix-1.4),y+1.2,-iz+.12,0,PI/2);mesh(g,new T.CylinderGeometry(.75,.75,.04,24),AMM.estanho,s*(ix-1.4),y+1.2,-iz+.24,0,PI/2);
   for(let k=0;k<6;k++){const r=mesh(g,new T.BoxGeometry(.06,.6,.04),M.gold,s*(ix-1.4),y+1.2,-iz+.27);r.rotation.z=k/6*PI;}
   AM.bau(g,y,-s*(ix-.7),-iz+.7,0);AM.bau(g,y,-s*(ix-1.6),-iz+.7,0);
   for(let k=0;k<4;k++)mesh(g,new T.CylinderGeometry(.12,.12,.08+k*.05,12),M.gold,-.9+k*.5,y+1.09+(.08+k*.05)/2,-iz+2.2);
   for(const k of [-1,1])AM.poltrona(g,y,k*(ix-1.4),iz-1.4,PI,AMM.tecidos[(l.v+k+3)%AMM.tecidos.length]);AM.vaso(g,y,-s*(ix-.5),-.4);
   AM.lampiao(g,-iw/4,top-.12,0);AM.lampiao(g,iw/4,top-.12,0);return fim(n0);}
  if(l.tipo==='observatorio'){const n0=g.children.length;
   // luneta no tripé apontada para a janela, globo celeste, mesa de cálculos e mapas das estrelas
   const tx=s*(ix-1.6),tz=-iz+1.6;{const tg=new T.Group();tg.position.set(tx,y,tz);tg.rotation.y=PI;OX.telescopio(tg,{tripe:true,alt:.7});g.add(tg);}
   mesh(g,new T.SphereGeometry(.48,20,14),M.blue,-s*(ix-1.4),y+1.2,-iz+1.4);const ag=mesh(g,new T.TorusGeometry(.56,.025,6,32),M.gold,-s*(ix-1.4),y+1.2,-iz+1.4);ag.rotation.x=1.2;mesh(g,new T.CylinderGeometry(.05,.18,.72,10),AMM.escuro,-s*(ix-1.4),y+.36,-iz+1.4);
   AM.escrivaninha(g,y,0,.4,0,l.v);AM.cadeira(g,y,0,1.05,0);AM.estante(g,y,s*(ix-.26),iz-1.4,-s*PI/2,l.v);
   for(const k of [-1,1])AM.quadro(g,y+1.5,k*iw/4,-iz+.05,0);AM.lampiao(g,0,top-.12,0);return fim(n0);}
  if(l.tipo==='termas'){const n0=g.children.length;
   // site v116: piscina de cantos arredondados com borda de mármore, fundo de azulejo, água transparente, bica de cobre em
   // arco, colunas com vasos e cestos de toalhas enroladas (era uma placa azul chapada)
   const pw2=iw-4.7,pd=id-4.2,zc=-.2,arr=(w,d,r)=>{const q=new T.Shape(),a=w/2,b=d/2;q.moveTo(-a+r,-b);q.lineTo(a-r,-b);q.quadraticCurveTo(a,-b,a,-b+r);q.lineTo(a,b-r);q.quadraticCurveTo(a,b,a-r,b);q.lineTo(-a+r,b);q.quadraticCurveTo(-a,b,-a,b-r);q.lineTo(-a,-b+r);q.quadraticCurveTo(-a,-b,-a+r,-b);return q;};
   const deita=(sh,h,yy,m,k)=>{const q=h?new T.ExtrudeGeometry(sh,{depth:h,bevelEnabled:h>.1,bevelSize:.05,bevelThickness:.04,bevelSegments:3,curveSegments:10}):new T.ShapeGeometry(sh,10),u=q.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)/k,u.getY(i)/k);q.rotateX(-PI/2);return mesh(g,q,m,0,yy,zc);};
   {const fora=arr(pw2+.8,pd+.8,1.5),furo=arr(pw2,pd,1.25);fora.holes.push(new T.Path(furo.getPoints(10)));deita(fora,.34,y,OX.mat('marmore'),1.6);deita(furo,0,y+.05,OX.mat('azulejo'),1.1);deita(furo,0,y+.3,AGUA_TERMAS,2);
    for(const e of [.33,.66]){const P=arr(pw2*e,pd*e,1.1*e).getPoints(12).map(a=>new T.Vector3(a.x,y+.31,a.y+zc));mesh(g,new T.TubeGeometry(new T.CatmullRomCurve3(P,true),70,.012,4,true),OX.mat('claro'),0,0,0);}}
   {const zz=-iz+.45,P=[[0,0,0],[0,1.25,0],[0,1.6,.12],[0,1.68,.4],[0,1.5,.62],[0,1.38,.66]].map(a=>new T.Vector3(a[0],y+a[1],zz+a[2]));mesh(g,new T.TubeGeometry(new T.CatmullRomCurve3(P),24,.07,10),OX.mat('cobre'),0,0,0);mesh(g,new T.CylinderGeometry(.045,.09,1.1,10),AGUA_TERMAS,0,y+.83,zz+.67);mesh(g,new T.CylinderGeometry(.2,.26,.16,18),OX.mat('marmore'),0,y+.08,zz);}
   for(const sx of [-1,1])for(const sz of [-1,1]){const X=sx*(ix-.5),Z=sz>0?iz*.38:-iz*.62;mesh(g,new T.LatheGeometry([[0,0],[.26,0],[.26,.1],[.19,.16],[.15,.3],[.14,1.15],[.18,1.24],[.24,1.3],[.24,1.38],[0,1.38]].map(a=>new T.Vector2(a[0],a[1])),20),OX.mat('marmore'),X,y,Z);OX.planta.qualquer(OX.sub(g,X,y+1.38,Z,0),l.v+sx+sz*2+5);}
   for(const sd of [-1,1])AM.banco(g,y,sd*(ix-.5),-.45,1.5,PI/2);
   for(const sd of [-1,1]){const X=sd*1.9;mesh(g,new T.LatheGeometry([[0,0],[.3,0],[.36,.18],[.38,.4],[.35,.42],[.33,.36],[0,.34]].map(a=>new T.Vector2(a[0],a[1])),18),OX.mat('vime'),X,y,iz-.55);for(let k=0;k<4;k++)mesh(g,new T.CylinderGeometry(.075,.075,.42,12).rotateX(PI/2),OX.mat(['linho','azul','linhoAz','verde'][k]),X-.15+(k%2)*.17+(k===3?.05:0),y+.42+(k>1?.13:0),iz-.55);}
   for(const sd of [-1,1]){AM.vaso(g,y,sd*(ix-.5),iz-.5);AM.vaso(g,y,sd*(ix-.5),-iz+.5);}
   AM.lampiao(g,-iw/4,top-.12,0);AM.lampiao(g,iw/4,top-.12,0);
   colisoesDe(g,n0,colis,y,ix,iz);return true;}
  if(l.tipo==='quartel'){const n0=g.children.length;
   // beliches nos fundos, suportes de armas, armaduras, mesa com bancos e baú
   const nb=Math.max(1,Math.floor((iz-.4)/1.5));for(const sd of [-1,1])for(let k=0;k<nb;k++){const xx=sd*(ix-1.12),zz=-iz+.8+k*1.5;AM.beliche(g,y,xx,zz,sd,l.v+k);AM.beliche(g,y+1.25,xx,zz,sd,l.v+k+1);
    for(const q of [[-.98,-.55],[.98,-.55],[-.98,.55],[.98,.55]])mesh(g,new T.BoxGeometry(.07,2.05,.07),AMM.escuro,xx+q[0],y+1.02,zz+q[1]);}
   for(let k=0;k<2;k++)rackArmas(g,(k?1:-1)*1.2,y,-iz+.3,0,k);armadura(g,s*(ix-1.0),y,iz-1.2);
   AM.mesa(g,y,0,.9,l.v);AM.banco(g,y,0,1.55,1.4,0);AM.bau(g,y,-s*(ix-.7),iz-.8,0);AM.lampiao(g,-iw/4,top-.12,0);AM.lampiao(g,iw/4,top-.12,0);return fim(n0);}
  if(l.tipo==='estabulos'){const n0=g.children.length;
   // site v116: baias com divisória em curva e corrimão de latão, cochos de pedra redondos, rolos e montes de feno, sela curva
   // no cavalete, escovas e arreios na parede (era tudo caixa e tábua)
   const nb=Math.max(2,Math.floor(iw/2.8)),lb=iw/nb,FL=OX.mat('ocre'),tubo=(P,r,m,n)=>mesh(g,new T.TubeGeometry(new T.CatmullRomCurve3(P.map(a=>new T.Vector3(a[0],a[1],a[2]))),n||20,r,8),m,0,0,0);
   const torno=(P,m,x,yy,z,n)=>mesh(g,new T.LatheGeometry(P.map(a=>new T.Vector2(a[0],a[1])),n||20),m,x,yy,z);
   for(let k=1;k<nb;k++){const xx=-ix+k*lb,sh=new T.Shape();sh.moveTo(0,.12);sh.lineTo(0,1.75);sh.bezierCurveTo(.7,1.75,.9,1.05,1.5,1.05);sh.bezierCurveTo(1.95,1.05,2.1,1.2,2.4,1.2);sh.lineTo(2.4,.12);sh.closePath();const q=new T.ExtrudeGeometry(sh,{depth:.07,bevelEnabled:true,bevelSize:.015,bevelThickness:.015,bevelSegments:2,curveSegments:10}),u=q.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)/1.2,u.getY(i)/1.2);q.rotateY(-PI/2);mesh(g,q,OX.mat(['lacaVerde','lacaVermelha','lacaAzul'][k%3]),xx+.035,y,-iz);
    const C=[];for(let t=0;t<=8;t++){const a=t/8,z=2.4*a,h=a<.62?1.75-.7*(1-Math.cos(Math.min(1,a/.62)*PI))/2:1.05+.15*(1-Math.cos((a-.62)/.38*PI))/2;C.push([xx,y+h+.03,-iz+z]);}tubo(C,.032,OX.mat('latao'));
    torno([[0,0],[.1,0],[.1,.06],[.06,.1],[.06,1.28],[.1,1.33],[.07,1.42],[0,1.5]],OX.mat('nogueira'),xx,y,-iz+2.45,14);}
   for(let k=0;k<nb;k++){const xx=-ix+(k+.5)*lb;torno([[0,0],[.3,0],[.36,.1],[.44,.42],[.47,.46],[.42,.48],[.37,.42],[.3,.3],[0,.28]],OX.mat('ardosia'),xx-.55,y,-iz+.55,22);mesh(g,new T.CircleGeometry(.39,20).rotateX(-PI/2),k%2?M.hay:AGUA_TERMAS,xx-.55,y+.42,-iz+.55);
    torno([[0,.5],[.12,.48],[.3,.36],[.46,.2],[.58,.06],[.6,0]].reverse(),M.hay,xx+.5,y,-iz+.65,14);for(let t=0;t<9;t++){const a=t*2.4,r=.2+.045*t;tubo([[xx+.5+Math.cos(a)*r,y+.42-r*.55,-iz+.65+Math.sin(a)*r],[xx+.5+Math.cos(a)*(r+.14),y+.5-r*.6,-iz+.65+Math.sin(a)*(r+.14)],[xx+.5+Math.cos(a)*(r+.26),y+.3-r*.4,-iz+.65+Math.sin(a+.3)*(r+.26)]],.012,FL,6);}
    if(k!==(nb>>1)){tubo([[xx-lb/2+.12,y+1.0,-iz+2.45],[xx,y+.86,-iz+2.5],[xx+lb/2-.12,y+1.0,-iz+2.45]],.028,OX.mat('corda'in OX._.RECEITA?'corda':'vime'),16);}
    const F=[];for(let t=0;t<=12;t++){const a=-.6+t/12*(PI+1.2);F.push([xx+Math.cos(a)*.13,y+1.5+Math.sin(a)*.16,-iz+.06]);}tubo(F,.026,OX.mat('ferro'));}
   {const X=s*(ix-1.15),Z=iz-1.1;for(const e of [-.32,.32]){tubo([[X+e,y,Z-.32],[X+e,y+.5,Z-.12],[X+e,y+.86,Z]],.035,OX.mat('nogueira'));tubo([[X+e,y,Z+.32],[X+e,y+.5,Z+.12],[X+e,y+.86,Z]],.035,OX.mat('nogueira'));}mesh(g,new T.CylinderGeometry(.09,.09,.95,12).rotateZ(PI/2),OX.mat('nogueira'),X,y+.9,Z);
    const q=new T.CylinderGeometry(.27,.27,.78,20,10,true,-PI*.58,PI*1.16);q.rotateZ(PI/2);{const p=q.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i);p.setY(i,p.getY(i)+.32*x*x*(1)+(x>.3?.05:0));}q.computeVertexNormals();}const sela=mesh(g,q,OX.mat('couro'),X,y+.86,Z);sela.material=OX.mat('couro');
    for(const e of [-1,1]){tubo([[X,y+.9,Z+e*.27],[X,y+.62,Z+e*.32],[X,y+.45,Z+e*.32]],.014,OX.mat('nogueira'),8);mesh(g,new T.TorusGeometry(.07,.014,6,14),OX.mat('latao'),X,y+.38,Z+e*.32);}}
   for(let k=0;k<3;k++){const r=.36,X=-s*(ix-.65-(k%2)*.02),Z=iz-.6-(k===2?.37:k*.75),q=new T.CylinderGeometry(r,r,.75,20).rotateZ(PI/2);mesh(g,q,M.hay,X,y+r+(k===2?.62:0),Z);for(const e of [-.2,.2])mesh(g,new T.TorusGeometry(r+.005,.014,5,20).rotateY(PI/2),OX.mat('vime'),X+e,y+r+(k===2?.62:0),Z);}
   AM.barril(g,y,s*(ix-.5),.3);AM.lampiao(g,0,top-.12,.5);return fim(n0);}
  if(l.tipo==='joalheria'){const n0=g.children.length;
   // vitrines com tampo de vidro e pedras brilhantes, cofre e espelho
   for(const sd of [-1,1])AM.loja('vitrine',g,sd*(ix*.45),y,-iz+1.4,0,l.v+sd+1);
   AM.balcao(g,y,s*(ix-1.6),iz-1.2,1.8,PI,Rm);AM.bau(g,y,-s*(ix-.6),-iz+.6,0);mesh(g,new T.BoxGeometry(.9,1.6,.05),M.glass,-s*(ix-.05),y+1.4,0,-s*PI/2);
   AM.lampiao(g,0,top-.12,0);return fim(n0);}
  if(l.tipo==='padaria'){sala('cozinha');const n0=g.children.length;
   // forno de pedra com brasa e pães no balcão
   const fx=-s*(ix-1.0),fz=-iz+1.0;mesh(g,new T.BoxGeometry(1.6,.9,1.4),AMM.pedra,fx,y+.45,fz);mesh(g,new T.SphereGeometry(.75,14,8,0,TAU,0,PI/2),AMM.pedra,fx,y+.9,fz);mesh(g,new T.BoxGeometry(.5,.32,.05),AMM.brasa,fx,y+1.05,fz+.71);
   {const OJ=window.arcanoObjetos;if(OJ){OJ.comida.cestoPaes(g,s*.6-.5,y+1.05,iz-1.25,1.3);OJ.comida.torta(g,s*.6,y+1.05,iz-1.25,1.2);OJ.comida.bolo(g,s*.6+.45,y+1.05,iz-1.25,1.2);}else for(let k=0;k<6;k++){const p=mesh(g,new T.SphereGeometry(.13,10,6),AMM.pao,s*.6-.5+k*.2,y+1.12,iz-1.25);p.scale.set(1.5,.7,1);}}
   return fim(n0);}
  if(l.tipo==='encantamentos'){sala('estudo');const n0=g.children.length;
   // mesa de encantar com livro aceso, cristais e uma orbe flutuando
   const cx2=-s*(ix-1.3);AM.mesa(g,y,cx2,iz-1.4,l.v);mesh(g,new T.BoxGeometry(.5,.06,.36),M.rune,cx2,y+.8,iz-1.4);
   for(let k=0;k<5;k++){const cr=mesh(g,new T.OctahedronGeometry(.16+k%2*.06,0),M.rune,-s*(ix-.5),y+.2+k*.04,-iz+.6+k*.28);cr.scale.y=1.8;}
   mesh(g,new T.SphereGeometry(.24,16,10),M.rune,0,y+1.9,.4);const an=mesh(g,new T.TorusGeometry(.38,.02,6,28),M.gold,0,y+1.9,.4);an.rotation.x=.9;
   return fim(n0);}
  if(l.tipo==='cartografo'){sala('estudo');const n0=g.children.length;
   // mesa de mapas, globo e cartas nas paredes
   const mx=-s*(ix-1.4);AM.mesa(g,y,mx,iz-1.4,l.v);mesh(g,new T.BoxGeometry(1.1,.02,.7),AMM.papel,mx,y+.78,iz-1.4);
   mesh(g,new T.SphereGeometry(.34,18,12),M.green,s*(ix-1.0),y+1.1,iz-1.0);const ag=mesh(g,new T.TorusGeometry(.4,.02,6,28),M.gold,s*(ix-1.0),y+1.1,iz-1.0);ag.rotation.y=.4;mesh(g,new T.CylinderGeometry(.04,.16,.75,8),AMM.escuro,s*(ix-1.0),y+.37,iz-1.0);
   return fim(n0);}
  if(l.tipo==='cha'){const n0=g.children.length;
   // mesinhas redondas com bules, balcão com potes de chá e plantas
   for(let k=0;k<Math.max(2,Math.floor(iw/2.8));k++){const mx=-ix+1.6+k*2.8,mz=iz-1.9;if(Math.abs(mx-px)<1.6)continue;AM.mesaRedonda(g,y,mx,mz,Rm);{const OJ=window.arcanoObjetos;if(OJ){OJ.comida.bule(g,mx,y+.77,mz,1.1,[OJ.C.vasoAz,OJ.C.vasoVd,OJ.C.vasoCr][k%3]);OJ.comida.fatiaTorta(g,mx+.2,y+.77,mz+.18,.9);for(const e of [-1,1])OJ.comida.xicara(g,mx+e*.24,y+.77,mz-.1*e,1);}else mesh(g,new T.SphereGeometry(.11,12,8),AMM.ceramica[k%AMM.ceramica.length],mx,y+.86,mz);}for(let q=0;q<2;q++){const an=q*PI+.4;AM.cadeira(g,y,mx+Math.cos(an)*.78,mz+Math.sin(an)*.78,-an+PI/2,'ferro');}}
   AM.balcao(g,y,0,-iz+1.4,Math.min(3,iw*.4),0,Rm);for(let k=0;k<5;k++)mesh(g,new T.CylinderGeometry(.08,.08,.18,10),AMM.ceramica[k%AMM.ceramica.length],-.8+k*.4,y+1.14,-iz+1.4);
   AM.estanteFrascos(g,y,s*(ix-.3),-iz+1.6,-s*PI/2,Rm);for(const sd of [-1,1])AM.vaso(g,y,sd*(ix-.5),iz-.5);AM.lampiao(g,0,top-.12,0);return fim(n0);}
  sala(null);return true;}
 function colisoesDe(g,n0,out,y,ix,iz){g.updateWorldMatrix(true,true);const inv=new T.Matrix4().copy(g.matrixWorld).invert(),b=new T.Box3(),t=new T.Box3(),m4=new T.Matrix4();
  for(let i=n0;i<g.children.length;i++){b.makeEmpty();g.children[i].traverse(q=>{if(!q.isMesh||!q.geometry)return;if(!q.geometry.boundingBox)q.geometry.computeBoundingBox();m4.multiplyMatrices(inv,q.matrixWorld);t.copy(q.geometry.boundingBox).applyMatrix4(m4);b.union(t);});
   if(b.isEmpty())continue;const sy=b.max.y-b.min.y;if(sy<.15||b.min.y>y+.7)continue;const hw=(b.max.x-b.min.x)/2,hd=(b.max.z-b.min.z)/2;if(hw*hd<.02)continue;out.push({x:(b.min.x+b.max.x)/2,z:(b.min.z+b.max.z)/2,hw:hw+.04,hd:hd+.04});}}
 // peças próprias da cidade (caixas simples com os materiais dos móveis)
 function rackArmas(g,x,y,z,ry,v){AM.loja('rack',g,x,y,z,ry,v);}
 function armadura(g,x,y,z){AM.loja('armadura',g,x,y,z,0,0);}
 function bigorna(g,x,y,z){AM.loja('bigorna',g,x,y,z,0,0);}
 function forja(g,x,y,z,top){mesh(g,new T.BoxGeometry(1.4,.8,1.2),M.stone,x,y+.4,z);mesh(g,new T.BoxGeometry(1.0,.08,.8),M.lantern,x,y+.82,z);mesh(g,new T.BoxGeometry(1.5,.5,1.3),M.stoneDark||M.stone,x,top-.6,z);mesh(g,new T.CylinderGeometry(.35,.6,.6,8),M.stone,x,top-1.1,z);}
 function caldeirao(g,x,y,z){mesh(g,new T.SphereGeometry(.5,14,10,0,TAU,PI*.35,PI*.65),M.iron,x,y+.5,z);mesh(g,new T.CylinderGeometry(.42,.42,.04,16),M.rune,x,y+.62,z);for(let k=0;k<3;k++){const a=k/3*TAU;mesh(g,new T.CylinderGeometry(.04,.04,.3,6),M.iron,x+Math.cos(a)*.35,y+.12,z+Math.sin(a)*.35);}}
 function quadroChaves(g,x,y,z){mesh(g,new T.BoxGeometry(1.2,.7,.05),AMM.movel,x,y+.35,z);for(let i=0;i<10;i++)mesh(g,new T.BoxGeometry(.05,.12,.02),M.gold,x-.5+(i%5)*.25,y+.5-Math.floor(i/5)*.25,z+.04);}
 function boneco(g,x,y,z){mesh(g,new T.CylinderGeometry(.05,.06,1.6,6),M.woodDark,x,y+.8,z);mesh(g,new T.CylinderGeometry(.24,.2,.7,10),M.hay,x,y+1.25,z);mesh(g,new T.SphereGeometry(.18,10,8),M.cloth,x,y+1.78,z);mesh(g,new T.CylinderGeometry(.04,.04,1.0,6),M.woodDark,x,y+1.35,z,0,0,PI/2);mesh(g,new T.CylinderGeometry(.3,.32,.06,12),AMM.movel,x,y+.03,z);}
 function alvo(g,x,y,z,ry){const p=new T.Group();p.position.set(x,y,z);p.rotation.y=ry;g.add(p);for(const s of [-1,1])mesh(p,new T.CylinderGeometry(.04,.04,1.6,6),M.woodDark,s*.4,.8,-.1);
  const cores=[M.cloth,M.red,M.cloth,M.blue,M.gold];for(let k=0;k<5;k++)mesh(p,new T.CylinderGeometry(.5-k*.1,.5-k*.1,.05+k*.01,18),cores[k],0,1.2,k*.01,0,PI/2);}
 function tapete(g,x,y,z,w,d){mesh(g,new T.BoxGeometry(w,.03,d),AMM.tapetes[1]||M.red,x,y+.015,z);}

 /* ===== extensões dos lotes: forja aberta, terraço da taverna, jardim ===== */
 function forjaAberta(l,Bx){const w=l.w,d=l.d,cw=cor('#5a3a24'),ct=cor('#6a5a4a');Bx.push(l.x,FY,l.z,l.ry,true);
  for(const sx of [-1,1])for(const sz of [-1,1])Bx.box('madeira',.24,3.2,.24,sx*(w/2-.2),1.6,sz*(d/2-.2),0,{cor:cw});
  Bx.box('pedra',w,1.2,.3,0,.6,-d/2+.15,0,{cor:cor('#a9a39a')});                         // mureta do fundo
  for(const sz of [-1,1])Bx.box('madeira',w+.2,.2,.22,0,3.2,sz*(d/2-.2),0,{cor:cw});
  {const g=new T.BoxGeometry(w+.8,.14,d+.8);Bx.add('telha',g,0,3.55,0,0,{rx:-.16,cor:ct});}
  // forja de pedra com brasa, coifa e chaminé que atravessa o telhado
  Bx.box('pedra',2.0,.9,1.4,-w/2+1.3,.45,-d/2+1.2,0,{cor:cor('#8a847a')});Bx.box('lanterna',1.4,.06,.9,-w/2+1.3,.92,-d/2+1.2,0);
  Bx.box('pedra',2.1,.7,1.5,-w/2+1.3,2.45,-d/2+1.2,0,{cor:cor('#8a847a')});Bx.box('pedra',.9,3.2,.9,-w/2+1.3,4.2,-d/2+1.2,0,{cor:cor('#8a847a')});
  Bx.cyl('ferro',.3,.38,.5,.2,0,0);Bx.box('ferro',.8,.18,.3,.2,.6,0);Bx.add('ferro',new T.ConeGeometry(.12,.34,6),.72,.62,0,0,{rz:-PI/2});   // bigorna
  Bx.cyl('madeira',.38,.38,.7,w/2-1.0,0,-d/2+1.0,12,{cor:cw});Bx.cyl('agua',.34,.34,.02,w/2-1.0,.66,-d/2+1.0,12);                         // barril de têmpera
  Bx.add('pedra',new T.CylinderGeometry(.5,.5,.16,16),w/2-1.0,.95,d/2-1.6,0,{rz:PI/2,cor:cor('#c9c2b4')});Bx.box('madeira',.5,.8,.12,w/2-1.0,.4,d/2-1.6,0,{cor:cw});   // rebolo
  for(let i=0;i<7;i++)Bx.sph('ferro',.18+i%3*.04,-w/2+.6+(i%4)*.3,.15+Math.floor(i/4)*.2,d/2-1.0+(i%3)*.2,{seg:6});                       // carvão
  Bx.pop();
  const c=Math.cos(l.ry),sn=Math.sin(l.ry),Wd=(lx,lz)=>({x:l.x+lx*c+lz*sn,z:l.z-lx*sn+lz*c});
  for(const [lx,lz,r] of [[-w/2+1.3,-d/2+1.2,1.0],[.2,0,.5],[w/2-1.0,-d/2+1.0,.45],[w/2-1.0,d/2-1.6,.5]]){const q=Wd(lx,lz);O.addCircle(q.x,q.z,r);}
  {const q=Wd(0,-d/2+.15);O.addBox({x:q.x,z:q.z,hw:w/2,hd:.2,rot:l.ry});}
  // fogo e fumaça (animados pelo vilas-extras.js)
  const A=VM.anim,ft=VM.TEX;if(A&&ft){const fp=Wd(-w/2+1.3,-d/2+1.2);
   const fl=new T.Sprite(new T.SpriteMaterial({map:ft.flame(),transparent:true,blending:T.AdditiveBlending,depthWrite:false,fog:false,toneMapped:false}));fl.position.set(fp.x,FY+1.15,fp.z);raiz.add(fl);A.flames.push({s:fl,k:.9,sp:9,ph:l.v});
   const sm=new T.SpriteMaterial({map:ft.smoke(),transparent:true,depthWrite:false,opacity:.3});const cp=Wd(-w/2+1.3,-d/2+1.2);
   for(let i=0;i<4;i++){const s=new T.Sprite(sm.clone());s.scale.set(.6,.6,1);raiz.add(s);A.smoke.push({s,x:cp.x,y:FY+5.6,z:cp.z,t:i,ox:(i-1.5)*.08});}}}
 function terraco(l,Bx){const w=l.w,d=l.d,cw=cor('#6b4630'),yb=l.yb??FY,yr=l.yb!=null?{ymin:yb-1,ymax:yb+4}:null;Bx.push(l.x,yb,l.z,l.ry,true);
  Bx.box('madeira',w,.16,d-.6,0,.08,-.3,0,{cor:cor('#9a7650')});
  for(const sx of [-1,1])for(const sz of [-1,1])Bx.box('madeira',.18,2.8,.18,sx*(w/2-.25),1.4,sz*(d/2-.6)-.3,0,{cor:cw});
  for(const sz of [-1,1])Bx.box('madeira',w,.16,.16,0,2.85,sz*(d/2-.6)-.3,0,{cor:cw});
  for(let i=0;i<7;i++)Bx.box('madeira',.1,.1,d-.6,-w/2+.4+i*(w-.8)/6,2.98,-.3,0,{cor:cw});
  for(let i=0;i<5;i++)Bx.sph('folha',.55,-w/2+.6+i*(w-1.2)/4,3.1,-.3+(i%2?1.2:-1.2),{seg:7});               // trepadeira na pérgola
  for(const s of [-1,1]){const tx=s*w*.22,tz=-.4;Bx.cyl('madeira',.5,.5,.06,tx,.86,tz,14,{cor:cw});Bx.cyl('madeira',.06,.08,.7,tx,.16,tz,8,{cor:cw});
   for(let q=0;q<3;q++){const an=q/3*TAU+.5;Bx.cyl('madeira',.2,.2,.05,tx+Math.cos(an)*.78,.6,tz+Math.sin(an)*.78,10,{cor:cw});Bx.cyl('madeira',.04,.04,.44,tx+Math.cos(an)*.78,.16,tz+Math.sin(an)*.78,6,{cor:cw});}}
  for(const s of [-1,1]){Bx.cyl('madeira',.38,.38,.8,s*(w/2-.6),.16,-d/2+.6,10,{cor:cor('#5a3a24')});Bx.cyl('ferro',.4,.4,.05,s*(w/2-.6),.3,-d/2+.6,10);Bx.cyl('ferro',.4,.4,.05,s*(w/2-.6),.8,-d/2+.6,10);}
  for(let i=0;i<=6;i++){Bx.box('madeira',.1,.7,.1,-w/2+.1+i*(w-.2)/6,.5,d/2-.62,0,{cor:cw});}Bx.box('madeira',w,.08,.08,0,.82,d/2-.62,0,{cor:cw});
  Bx.pop();const c=Math.cos(l.ry),sn=Math.sin(l.ry),Wd=(lx,lz)=>({x:l.x+lx*c+lz*sn,z:l.z-lx*sn+lz*c});
  for(const s of [-1,1]){const q=Wd(s*w*.22,-.4);O.addCircle(q.x,q.z,.95,yr);const b=Wd(s*(w/2-.6),-d/2+.6);O.addCircle(b.x,b.z,.45,yr);}
  (window.arcanoGroundOverrides=window.arcanoGroundOverrides||[]).push((x,z)=>{const dx=x-l.x,dz=z-l.z,lx=dx*c-dz*sn,lz=dx*sn+dz*c;return Math.abs(lx)<w/2&&lz>-d/2&&lz<d/2-.6?yb+.16:null;});
  {const cz=-.3;chaoExtra.push({x:l.x+cz*sn,z:l.z+cz*c,ry:l.ry,hw:w/2,hd:(d-.6)/2,y:yb+.16});}}
 function jardim(l,Bx){const w=l.w,d=l.d,yb=l.yb??FY,yr=l.yb!=null?{ymin:yb-1,ymax:yb+4}:null;Bx.push(l.x,yb,l.z,l.ry,true);
  {const g=new T.PlaneGeometry(w-.4,d-.4);g.rotateX(-PI/2);Bx.add('grama',g,0,.06,0,0);}
  for(const sz of [-1,1])Bx.box('folhaEsc',w-.2,.55,.45,0,.3,sz*(d/2-.25));for(const sx of [-1,1])Bx.box('folhaEsc',.45,.55,d-1,sx*(w/2-.25),.3,0);
  for(let i=0;i<10;i++){const a=i/10*TAU;flor(Bx,Math.cos(a)*1.0,.22,Math.sin(a)*1.0+d*.15,.1,FLOR[i%FLOR.length],RFL);}
  Bx.pop();arvores.push({x:l.x,z:l.z,tipo:l.yb!=null?'cerejeira':'redonda',s:.8+(l.v%3)*.1,y:yb,yr});
  const c=Math.cos(l.ry),sn=Math.sin(l.ry);bancos.push({x:l.x+(-w*.25)*c+(d*.22)*sn,z:l.z-(-w*.25)*sn+(d*.22)*c,ry:l.ry,y:yb,yr});
  O.addBox(Object.assign({x:l.x+(d/2-.25)*sn,z:l.z+(d/2-.25)*c,hw:w/2,hd:.25,rot:l.ry},yr||{}));O.addBox(Object.assign({x:l.x-(d/2-.25)*sn,z:l.z-(d/2-.25)*c,hw:w/2,hd:.25,rot:l.ry},yr||{}));}

 /* ===== enfeites das ruas e praças ===== */
 const arvores=[],bancos=[];
 const BxEm=(x,z)=>{const pp=polar(x,z),k=''+(Math.floor(angN(pp.a)/(45*DEG))%8);if(!ext.has(k))ext.set(k,Builder());return ext.get(k);};
 const BdEm=(x,z)=>{const pp=polar(x,z),k=(Math.floor(angN(pp.a)/(45*DEG))%8)+(pp.r>RUA.comercio[1]?'C':'AB');if(!det.has(k))det.set(k,Builder());return det.get(k);};
 const portas=()=>lotes.filter(l=>l.porta).map(l=>l.porta);
 const POSTE_G=OX.torno([[.15,.0],[.17,.05],[.12,.12],[.1,.3],[.13,.34],[.13,.38],[.075,.44],[.06,.9],[.085,.94],[.085,.99],[.055,1.03],[.045,2.62],[.075,2.66],[.09,2.72],[.075,2.78],[.05,2.8],[.05,2.92],[.12,3.0],[.13,3.04],[0,3.04]],10),
  VOLUTA=(()=>{const p=[];for(let i=0;i<=11;i++){const t=i/11,a=-PI/2+t*4.4,r=.13*(1-.62*t);p.push([.05+.13+Math.cos(a)*r*1.0-.0,2.74+.13+Math.sin(a)*r-.0,0]);}return OX.junta([OX.tubo([[.045,2.5,0],[.1,2.66,0],...p],.013,4)]);})();
 function poste(x,z,braco,y,yr){const Y=y??FY,B=BxEm(x,z);B.cyl('pedra',.25,.31,.26,x,Y,z,8,{cor:cor('#8a8478')});B.cyl('pedra',.2,.24,.08,x,Y+.26,z,8,{cor:cor('#a29a8c')});B.add('ferro',POSTE_G,x,Y+.33,z,0,{manter:true});
  B.cyl('ouro',.092,.092,.025,x,Y+3.04,z,10);for(let k=0;k<4;k++)B.add('ferro',VOLUTA,x,Y+.33,z,k*PI/2,{manter:true});lant(B,x,Y+3.37+.335*1.12,z,1.12);O.addCircle(x,z,.28,yr);
  if(NOVO&&(nPoste++)%2===0){const a=Math.atan2(z-C.z,x-C.x),D=BdEm(x,z),cp=ESTAND[(nPoste>>1)%ESTAND.length],cl=cor('#f4ead2');D.push(x,Y,z,ryDe(Math.cos(a+PI/2),Math.sin(a+PI/2)));   // de frente para quem anda na rua
   D.barra('ferro',[0,3.12,0],[.86,3.12,0],.028);D.barra('ferro',[0,2.78,0],[.36,3.1,0],.018);D.sph('ouro',.055,.88,3.12,0,{seg:6});
   D.add('folhas',PANO_E,.5,3.06,0,0,{cor:cp,manter:true});for(const q of [-1,1]){D.add('folhas',PANO_F,.5,3.06,q*.012,0,{cor:cl,manter:true});D.add('folhas',ESTRELA4,.5,2.42,q*.014,0,{sx:.17,sy:.25,sz:1,cor:cl,manter:true});}
   D.pop();}}
 let nPoste=0;const ESTAND=['#2f7f8c','#3a6aa8','#a8433a','#4f8a58'].map(h=>new T.Color(h));
 const forma=(L,furo)=>{const f=new T.Shape();L.forEach((q,i)=>f[i?'lineTo':'moveTo'](q[0],q[1]));if(furo){const h=new T.Path();furo.forEach((q,i)=>h[i?'lineTo':'moveTo'](q[0],q[1]));f.holes.push(h);}return new T.ShapeGeometry(f);};
 const PANO_E=forma([[-.28,0],[.28,0],[.28,-1.25],[0,-1.55],[-.28,-1.25]]),PANO_F=forma([[-.28,0],[.28,0],[.28,-1.25],[0,-1.55],[-.28,-1.25]],[[-.24,-.05],[-.24,-1.23],[0,-1.49],[.24,-1.23],[.24,-.05]]),
  ESTRELA4=forma([0,1,2,3,4,5,6,7].map(i=>{const a=i*PI/4,r=i%2?.26:1;return [Math.sin(a)*r,Math.cos(a)*r];}));
 function banco(x,z,ry,y,yr){const B=BdEm(x,z);B.push(x,y??FY,z,ry);
  if(window.arcanoFormas&&window.arcanoFormas.bancoPraca){const g=new T.Group();window.arcanoFormas.bancoPraca(g,1.9);assa(B,g);B.pop();O.addBox(Object.assign({x,z,hw:.95,hd:.38,rot:ry},yr||{}));return;}
  for(const s of [-1,1])B.box('pedra',.16,.42,.48,s*.75,.21,0,0,{cor:cor('#a9a299')});
  B.box('madeira',1.8,.08,.5,0,.46,0,0,{cor:cor('#7a5236')});B.box('madeira',1.8,.36,.06,0,.78,-.24,0,{cor:cor('#7a5236')});for(const s of [-1,1])B.box('ferro',.05,.4,.05,s*.75,.64,-.24);B.pop();
  O.addBox(Object.assign({x,z,hw:.95,hd:.3,rot:ry},yr||{}));}
 const livreEm=(x,z,folga)=>{const pp=polar(x,z);for(const q of portas())if(Math.hypot(x-q.x,z-q.z)<(folga||1.9))return false;
  for(const p of PRACAS){const w=P(p.r,p.a*DEG);if(Math.hypot(x-w.x,z-w.z)<p.R+.8)return false;}
  {const w=P(CHAF.r,90*DEG);if(Math.hypot(x-w.x,z-w.z)<CHAF.R+.8)return false;}
  for(const deg of RADIAIS){const da=dAng(pp.a,deg*DEG);if(Math.cos(da)>0&&Math.abs(pp.r*Math.sin(da))<(deg===90?AV_HW:RAD_HW)+.9)return false;}
  if(Math.abs(x-C.x)<FEIRA.hw+.5&&z>C.z&&pp.r>FEIRA.r0-1&&pp.r<FEIRA.r1+1)return false;
  for(const rv of reservas){const c=Math.cos(rv.ry),s=Math.sin(rv.ry),dx=x-rv.x,dz=z-rv.z,lx=dx*c-dz*s,lz=dx*s+dz*c;if(Math.abs(lx)<rv.w/2+.6&&Math.abs(lz)<rv.d/2+.6)return false;}
  for(const l of lotes){const c=Math.cos(l.ry),s=Math.sin(l.ry),dx=x-l.x,dz=z-l.z,lx=dx*c-dz*s,lz=dx*s+dz*c;if(Math.abs(lx)<l.w/2+.5&&Math.abs(lz)<l.d/2+.5)return false;}
  return true;};
 // prédios e extensões dos lotes primeiro (os postes e bancos precisam saber onde ficam as portas)
 for(const l of lotes){try{if(l.tipo==='forja')forjaAberta(l,BxDe(l));else if(l.tipo==='terraco')terraco(l,BxDe(l));else if(l.tipo==='jardim')jardim(l,BxDe(l));else if(l.tipo==='patio')patio(l,BxDe(l));else predio(l,BxDe(l));}catch(e){console.warn('[Cidade] prédio',l.nome||l.tipo,e);}}
 try{becos();}catch(e){console.warn('[Cidade] becos',e);}
 // postes: alameda (lado das casas), Rua do Comércio (dos dois lados, alternando), Rua da Muralha (lado de dentro), ruas radiais
 const fila=(r,passo,fase)=>{const n=Math.round(TAU*r/passo);for(let i=0;i<n;i++){const a=(i+fase)/n*TAU,q=P(r,a);if(livreEm(q.x,q.z))poste(q.x,q.z);}};
 fila(RUA.alameda[1]+.6,17,.25);fila(RUA.comercio[0]-.55,19,.0);fila(RUA.comercio[1]+.55,19,.5);fila(RUA.muralha[0]-.55,21,.3);
 for(const deg of RADIAIS){const a=deg*DEG,d={x:Math.cos(a),z:Math.sin(a)},n={x:-d.z,z:d.x},hw=deg===90?AV_HW+.6:RAD_HW+.6;
  for(let r=80,k=0;r<117;r+=9,k++){const s=k%2?1:-1,x=C.x+d.x*r+n.x*s*hw,z=C.z+d.z*r+n.z*s*hw;let ok=true;for(const q of portas())if(Math.hypot(x-q.x,z-q.z)<1.9)ok=false;
   for(const p of PRACAS){const w=P(p.r,p.a*DEG);if(Math.hypot(x-w.x,z-w.z)<p.R+.8)ok=false;}{const w=P(CHAF.r,90*DEG);if(Math.hypot(x-w.x,z-w.z)<CHAF.R+.8)ok=false;}
   if(Math.abs(polar(x,z).r-(RUA.comercio[0]+RUA.comercio[1])/2)<4.2)ok=false;if(ok)poste(x,z);}}
 // (site v73: as árvores do pé do morro saíram; o morro virou a Cidade Alta, com árvores no passeio do N1)
 // praças: peça do centro, bancos, postes e árvores na borda
 for(const p of PRACAS){const w=P(p.r,p.a*DEG),B=BxEm(w.x,w.z);
  for(let k=0;k<4;k++){const a=k/4*TAU+PI/4,bx=w.x+Math.cos(a)*(p.R-2.2),bz=w.z+Math.sin(a)*(p.R-2.2);if(p.tipo!=='mercado')bancos.push({x:bx,z:bz,ry:ryDe(w.x-bx,w.z-bz)});
   const lx=w.x+Math.cos(a+PI/4)*(p.R-.7),lz=w.z+Math.sin(a+PI/4)*(p.R-.7);let ok=true;for(const deg of RADIAIS){const da=dAng(polar(lx,lz).a,deg*DEG);if(Math.cos(da)>0&&Math.abs(polar(lx,lz).r*Math.sin(da))<RAD_HW+.5)ok=false;}
   if(Math.abs(polar(lx,lz).r-(RUA.comercio[0]+RUA.comercio[1])/2)<3.4)ok=false;if(ok)poste(lx,lz);}
  for(let k=0;k<4;k++){const a=k/4*TAU,tx=w.x+Math.cos(a)*(p.R-1.4),tz=w.z+Math.sin(a)*(p.R-1.4);let ok=true;for(const deg of RADIAIS){const da=dAng(polar(tx,tz).a,deg*DEG);if(Math.cos(da)>0&&Math.abs(polar(tx,tz).r*Math.sin(da))<RAD_HW+.8)ok=false;}
   if(Math.abs(polar(tx,tz).r-(RUA.comercio[0]+RUA.comercio[1])/2)<3.6)ok=false;if(ok){canteiroArv(B,tx,tz,FY);arvores.push({x:tx,z:tz,tipo:p.tipo==='chafariz'?'cerejeira':'redonda',s:.7,y:FY+.42});}}
  if(p.tipo==='poco')poco(B,w.x,w.z);else if(p.tipo==='estatua')estatua(B,w.x,w.z,ryDe(C.x-w.x,C.z-w.z));else if(p.tipo==='chafariz')fonte(B,w.x,w.z);
  else{for(let k=0;k<5;k++){const a=k/5*TAU+.3,bx=w.x+Math.cos(a)*5.2,bz=w.z+Math.sin(a)*5.2;banca(bx,bz,ryDe(w.x-bx,w.z-bz),k);}poco(B,w.x,w.z,true);}
  DADOS.lugares.push({nome:p.nome,x:w.x,z:w.z});}
 // feira na avenida: bancas dos dois lados
 for(const s of [-1,1])for(let k=0;k<4;k++){const r=FEIRA.r0+1.8+k*2.9,x=C.x+s*(AV_HW+2.2),z=C.z+r;banca(x,z,s>0?-PI/2:PI/2,k+(s>0?4:0));
  if(k%2===0){const x2=C.x+s*(FEIRA.hw-1.6),z2=z+1.4;banca(x2,z2,s>0?-PI/2:PI/2,k+2);}}
 DADOS.lugares.push({nome:'Feira do Portão',x:C.x+8,z:C.z+111});
 // site v109: barraca com tenda de duas águas apoiada na armação, balcão em dois degraus, bandejas de ripas, plaquinhas e lanterna
 function banca(x,z,ry,v){const B=BxEm(x,z),Bg=BdEm(x,z),ct=[cor('#b8452c'),cor('#2f6fae'),cor('#4e8f45'),cor('#c99a2e'),cor('#8a3f8f')][v%5],cw=cor('#6b4630'),cl=cor('#9a7650'),S=BANCAS[v%5],R=mkRng(9100+(nBanca++)*37);B.push(x,FY,z,ry);Bg.push(x,FY,z,ry);
  // armação: 4 esteios, quadro de cima, tesouras e cumeeira (a lona encosta nela)
  for(const sx of [-1,1]){for(const sz of [-1,1]){B.box('madeira',.1,2.3,.1,sx*1.08,1.15,sz*.6,0,{cor:cw});B.box('madeira',.15,.1,.15,sx*1.08,.05,sz*.6,0,{cor:cw});B.viga('madeira',[sx*1.08,1.94,sz*.6],[sx*.8,2.24,sz*.6],.05,.05,{cor:cw});
    B.viga('madeira',[sx*1.08,2.22,sz*.62],[sx*1.08,2.71,0],.07,.06,{cor:cw});}B.box('madeira',.08,.08,1.2,sx*1.08,2.26,0,0,{cor:cw});}
  for(const sz of [-1,1])B.box('madeira',2.36,.08,.08,0,2.26,sz*.6,0,{cor:cw});B.box('madeira',2.46,.08,.08,0,2.74,0,0,{cor:cw});
  pano(B,OX.tenda(2.56,.86,2.9,2.215,1.12),0,0,0,0,ct);
  // balcão: tábuas na frente e nos lados, tampo e degrau de trás
  for(let k=0;k<4;k++){B.box('madeira',2.06,.165,.03,0,.12+k*.18,.5,0,{cor:cl});for(const s of [-1,1])B.box('madeira',.03,.165,1.02,s*1.02,.12+k*.18,0,0,{cor:cl});}
  B.box('madeira',2.2,.05,1.12,0,.8,0,0,{cor:cl});B.box('madeira',2.06,.2,.42,0,.925,-.3,0,{cor:cw});
  {const L=OX.toldo(2.12,.05,.02);pano(B,L,0,.84,.53,0,ct);}
  // bandejas da frente, inclinadas para o freguês
  S.f.forEach((n,i)=>{const cx=-.795+i*.53,C1=Math.cos(.2),S1=Math.sin(.2);
   const q=(X,Y,Z)=>[cx+X,.88+Y*C1-Z*S1,.24+Y*S1+Z*C1];for(const s of [-1,1]){const a=q(s*.245,.03,0);B.box('madeira',.02,.12,.46,...a,0,{rx:.2,cor:cw});const b=q(0,.03,s*.23);B.box('madeira',.5,.12,.02,...b,0,{rx:.2,cor:cw});}{const a=q(0,-.02,0);B.box('madeira',.48,.02,.44,...a,0,{rx:.2,cor:cl});}
   OX.feira.monte((g,X,Y,Z,gy,rx,rz)=>{const a=q(X,Y-.01,Z);poeFruta(Bg,g,a[0],a[1],a[2],gy,1,rx,rz);},n,.45,.42,R);
   poeFruta(Bg,'placa',cx+.14,.9,.44,0,.9);});
  // degrau de trás: cestos e peças grandes
  S.t.forEach((n,i)=>{const cx=(i-1)*.66,y=1.025;if(n==='uva'||n==='uvaV'||n==='baguete'||n==='cenoura'){Bg.add('madeira',OX.torno([[0,.01],[.17,.01],[.22,.13],[.235,.13],[.18,0],[0,0]].reverse(),12),cx,y,-.3,0,{cor:cor('#b98a4e')});for(let k=0;k<(n==='uva'||n==='uvaV'?4:3);k++)poeFruta(Bg,n,cx+(k%2-.5)*.14,y+.05+(k>1?.05:0),-.3+(k>1?.06:-.06),n==='baguete'?.3+k*.35:k*1.7,1);}
   else{for(const q of [-1,1])poeFruta(Bg,n,cx+q*.155,y,-.3+q*.03,R()*6,n==='repolho'||n==='queijo'?1:.92);if(n==='queijo')poeFruta(Bg,n,cx,y+.1,-.3,R()*6,.95);}});
  // penduradas: cacho de bananas e lanterna
  Bg.barra('ferro',[-.62,2.3,.6],[-.62,2.1,.6],.008);poeFruta(Bg,v%5===2?'uva':'cachoB',-.62,v%5===2?1.93:1.88,.6,v,v%5===2?1.2:.8);
  Bg.barra('ferro',[.72,2.3,.6],[.72,2.22,.6],.01);lant(Bg,.72,1.94,.6,.46);
  if(v%2)barril(B,-1.46,.1);else caixote(B,-1.46,.1,0,.12,Object.assign([],{tipo:v%5===2?'padaria':'feira'}),R);
  B.pop();Bg.pop();
  O.addBox({x,z,hw:1.2,hd:.6,rot:ry});}
 // site v80: o telhado do poço vai no lugar dele (antes o tel.position era ignorado pelo absorve, que mede em relação ao
 // próprio grupo, e todos os telhados de poço caíam na origem — embaixo da ponte do início)
 function poco(B,x,z,pequeno){const k=pequeno?.8:1;B.cyl('pedra',1.1*k,1.2*k,.9,x,FY,z,16,{cor:cor('#a49c90')});B.cyl('agua',.95*k,.95*k,.04,x,FY+.6,z,16);
  if(!pequeno){for(const s of [-1,1])B.box('madeira',.14,2.2,.14,x+s*.95,FY+1.1,z,0,{cor:cor('#6b4630')});B.box('madeira',2.1,.1,.1,x,FY+1.9,z,0,{cor:cor('#6b4630')});
   const tel=new T.Group();VM.gableRoof(tel,2.6,1.6,.7,CM.telha,null,x,FY+2.15,z,.25,.2,2);B.absorve(tel,m=>m===CM.telha?'telha':null,{cor:cor('#b5523e')});
   B.cyl('madeira',.18,.14,.26,x,FY+1.2,z+.1,8,{cor:cor('#5a3a24')});B.barra('ferro',[x,FY+1.9,z],[x,FY+1.46,z+.1],.01);}
  O.addCircle(x,z,1.25*k);}
 function estatua(B,x,z,ry){const bz=cor('#6f9a86'),mr=cor('#e8e2d6');B.push(x,FY,z,ry);
  B.box('pedra',2.6,.4,2.6,0,.2,0,0,{cor:mr});B.box('pedra',1.8,1.6,1.8,0,1.2,0,0,{cor:mr});B.box('pedra',2.1,.2,2.1,0,2.1,0,0,{cor:mr});
  B.pop();ESTATUAS.push({tipo:'guerreiro',x,y:FY+2.2,z,ry,esc:1.3});   // site v77: guerreiro de mármore (estatua-heroi.js) no lugar do cavaleiro de bronze
  O.addBox({x,z,hw:1.35,hd:1.35,rot:ry});
  DADOS.estatua={x,z};}
 function fonte(B,x,z){const mr=cor('#d9d4ca');B.cyl('pedra',2.9,3.1,.7,x,FY,z,8,{cor:mr});B.cyl('agua',2.65,2.65,.05,x,FY+.55,z,8);
  B.cyl('pedra',.45,.6,1.6,x,FY+.5,z,10,{cor:mr});B.cyl('pedra',1.2,.5,.35,x,FY+2.0,z,14,{cor:mr});B.cyl('agua',1.05,1.05,.04,x,FY+2.32,z,14);
  B.cyl('pedra',.36,.44,.5,x,FY+2.3,z,12,{cor:mr});ESTATUAS.push({tipo:'arqueiro',x,y:FY+2.8,z,ry:ryDe(C.x-x,C.z-z),esc:.85});O.addCircle(x,z,3.1);}   // site v77: arqueiro de mármore no alto do chafariz
 // pátio de treino (ao lado da sala de treinamento)
 {const p=DADOS.patio,B=BxEm(p.x,p.z),cw=cor('#6b4630');B.push(p.x,FY,p.z,p.ry,true);
  {const g=new T.PlaneGeometry(p.w-.4,p.d-.4);g.rotateX(-PI/2);B.add('areia',g,0,.05,0,0);}
  for(let i=0;i<=10;i++)for(const s of [-1,1]){const u=-p.w/2+i*p.w/10;if(s>0&&Math.abs(u)<2.2)continue;B.box('madeira',.14,1.1,.14,u,.55,s*(p.d/2-.1),0,{cor:cw});}
  for(let i=0;i<=10;i++)for(const s of [-1,1])B.box('madeira',.14,1.1,.14,s*(p.w/2-.1),.55,-p.d/2+i*p.d/10,0,{cor:cw});
  for(const s of [-1,1])for(const yy of [.45,.95]){B.box('madeira',p.w/2-2.3,.08,.08,s*(p.w/4+1.15),yy,p.d/2-.1,0,{cor:cw});B.box('madeira',p.w,.08,.08,0,yy,-p.d/2+.1,0,{cor:cw});B.box('madeira',.08,.08,p.d,s*(p.w/2-.1),yy,0,0,{cor:cw});}
  B.pop();const c=Math.cos(p.ry),sn=Math.sin(p.ry),Wd=(lx,lz)=>({x:p.x+lx*c+lz*sn,z:p.z-lx*sn+lz*c});
  for(const s of [-1,1]){const q=Wd(s*(p.w/4+1.15),p.d/2-.1);O.addBox({x:q.x,z:q.z,hw:p.w/4-1.15,hd:.12,rot:p.ry});const q2=Wd(s*(p.w/2-.1),0);O.addBox({x:q2.x,z:q2.z,hw:.12,hd:p.d/2,rot:p.ry});}
  {const q=Wd(0,-p.d/2+.1);O.addBox({x:q.x,z:q.z,hw:p.w/2,hd:.12,rot:p.ry});}
  const g=new T.Group();for(let k=0;k<3;k++)boneco(g,-4+k*4,.05,-2.5);for(let k=0;k<2;k++)alvo(g,-3+k*6,.05,-p.d/2+1.2,0);rackArmas(g,p.w/2-1.2,.05,1.5,-PI/2,1);
  for(let k=0;k<3;k++){const q=Wd(-4+k*4,-2.5);O.addCircle(q.x,q.z,.4);}for(let k=0;k<2;k++){const q=Wd(-3+k*6,-p.d/2+1.2);O.addBox({x:q.x,z:q.z,hw:.6,hd:.25,rot:p.ry});}
  g.position.set(p.x,FY,p.z);g.rotation.y=p.ry;const fg=fundeGrupo(g,'Cidade Aurora · pátio de treino');fg.position.copy(g.position);fg.rotation.copy(g.rotation);raiz.add(fg);
  bancos.push({x:Wd(-p.w/2+1.4,2.5).x,z:Wd(-p.w/2+1.4,2.5).z,ry:p.ry+PI/2});
  DADOS.lugares.push({nome:'Pátio de Treino',x:p.x,z:p.z});}

 /* ===== Cidade Alta: terraços, muralhas, escadarias e trincheiras (plataformas por cima do morro) ===== */
 {const HW=ALTA.faixa,[R1a,R1b]=ALTA.r1,[R2a,R2b]=ALTA.r2,H=window.arcanoIslandHeight,GO=(window.arcanoGroundOverrides=window.arcanoGroundOverrides||[]);
  const BA=Builder(),cP=cor('#ded2bc'),cE=cor('#d4c6ae'),cF=cor('#e8dcc4'),cG=cor('#cbbca2'),cM=cor('#eceef0'),cMp=cor('#ffffff'),cMb=cor('#d0d4d8');   // site v77: cM* = mármore escuro dos paredões
  const yr1={ymin:Y1-.8,ymax:Y1+4.5},yr2={ymin:Y2-.8,ymax:Y2+4.5},escadas=ALTA.frente,trs=ALTA.trinch,TL=3.0;
  // ---- faces próprias (curvas e planas, UV em metros) que entram no Builder por chave + cor
  // cor por vértice: a cor da face vezes a sujeira (SJ = [y0, y1, k]: abaixo de y0 a cor vale k; null = sem sujeira)
  const GA=new Map(),acc=k=>{let b=GA.get(k);if(!b){b={k,P:[],N:[],U:[],C:[]};GA.set(k,b);}return b;};let SJ=null;
  const quad=(k,co,P4,U4,n)=>{const [a,b,c]=P4,e1=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],e2=[c[0]-a[0],c[1]-a[1],c[2]-a[2]];
   const ok=(e1[1]*e2[2]-e1[2]*e2[1])*n[0]+(e1[2]*e2[0]-e1[0]*e2[2])*n[1]+(e1[0]*e2[1]-e1[1]*e2[0])*n[2]>=0,B=acc(k);
   for(const i of ok?[0,1,2,0,2,3]:[0,2,1,0,3,2]){const p=P4[i];B.P.push(p[0],p[1],p[2]);B.N.push(n[0],n[1],n[2]);B.U.push(U4[i][0],U4[i][1]);
    let f=1;if(SJ){const t=clamp((p[1]-SJ[0])/(SJ[1]-SJ[0]),0,1);f=SJ[2]+(1-SJ[2])*t;}B.C.push(co.r*f,co.g*f,co.b*f);}};
  const W=(r,a,y)=>[C.x+r*Math.cos(a),y,C.z+r*Math.sin(a)],passos=(a0,a1,r)=>Math.max(1,Math.ceil((a1-a0)*r/1.6));
  const faceCil=(k,co,r,Y0,Y1,a0,a1,fora)=>{const n=passos(a0,a1,r),s=fora?1:-1,ys=Y1-Y0>3?[Y0,Y0+2.2,Y1]:[Y0,Y1];for(let q=0;q+1<ys.length;q++){const y0=ys[q],y1=ys[q+1];for(let i=0;i<n;i++){const aa=a0+(a1-a0)*i/n,ab=a0+(a1-a0)*(i+1)/n,am=(aa+ab)/2;
   quad(k,co,[W(r,aa,y0),W(r,ab,y0),W(r,ab,y1),W(r,aa,y1)],[[aa*r/TL,y0/TL],[ab*r/TL,y0/TL],[ab*r/TL,y1/TL],[aa*r/TL,y1/TL]],[s*Math.cos(am),0,s*Math.sin(am)]);}}};
  const faceAnel=(k,co,r0,r1,y,a0,a1,cima)=>{const n=passos(a0,a1,r1);for(let i=0;i<n;i++){const aa=a0+(a1-a0)*i/n,ab=a0+(a1-a0)*(i+1)/n,P4=[W(r0,aa,y),W(r1,aa,y),W(r1,ab,y),W(r0,ab,y)];
   quad(k,co,P4,P4.map(p=>[p[0]/TL,p[2]/TL]),[0,cima?1:-1,0]);}};
  const ponta=(k,co,r0,r1,y0,y1,a,para)=>quad(k,co,[W(r0,a,y0),W(r1,a,y0),W(r1,a,y1),W(r0,a,y1)],[[r0/TL,y0/TL],[r1/TL,y0/TL],[r1/TL,y1/TL],[r0/TL,y1/TL]],[-Math.sin(a)*para,0,Math.cos(a)*para]);
  const anelSolido=(k,co,r0,r1,y0,y1,arcos,f)=>{f=Object.assign({fora:true,dentro:true,cima:true,baixo:false,pontas:true},f||{});
   for(const [a0,a1] of arcos){if(f.fora)faceCil(k,co,r1,y0,y1,a0,a1,true);if(f.dentro)faceCil(k,co,r0,y0,y1,a0,a1,false);if(f.cima)faceAnel(k,co,r0,r1,y1,a0,a1,true);if(f.baixo)faceAnel(k,co,r0,r1,y0,a0,a1,false);
    if(f.pontas){ponta(k,co,r0,r1,y0,y1,a0,-1);ponta(k,co,r0,r1,y0,y1,a1,1);}}};
  // trechos do anel no raio r sem a faixa da escadaria do castelo e sem as aberturas [ângulo em graus, meia largura em m]
  const trechos=(r,ab)=>{const d0=Math.asin(Math.min(1,HW/r));let L=[[90*DEG+d0,90*DEG+TAU-d0]];
   for(const [g,hw] of ab){let c=g*DEG;while(c<90*DEG+d0)c+=TAU;const h=Math.asin(Math.min(1,hw/r)),g0=c-h,g1=c+h;
    L=L.flatMap(([a,b])=>g1<=a||g0>=b?[[a,b]]:[[a,g0],[g1,b]]).filter(([a,b])=>b-a>1e-4);}
   return L;};
  // obstáculos em pedaços retos ao longo de um arco
  const obstArco=(r,hd,arcos,ex)=>{for(const [a0,a1] of arcos){const L=(a1-a0)*r,n=Math.max(1,Math.ceil(L/3));for(let i=0;i<n;i++){const aa=a0+(a1-a0)*(i+.5)/n,q=P(r,aa);
   O.addBox(Object.assign({x:q.x,z:q.z,hw:L/n/2+.03,hd,rot:ryDe(Math.cos(aa),Math.sin(aa))},ex||{}));}}};
  // laje de cima: anel sem a faixa da escadaria (retas x=±HW), com entalhes (trincheiras) na borda de fora
  const forma=(rIn,rOut,ent)=>{const pts=[],arco=(r,a0,a1)=>{const n=Math.max(2,Math.ceil(Math.abs(a1-a0)*r/2));for(let i=0;i<=n;i++){const a=a0+(a1-a0)*i/n;pts.push([C.x+r*Math.cos(a),C.z+r*Math.sin(a)]);}};
   const dO=Math.asin(HW/rOut),dI=Math.asin(HW/rIn),a1=90*DEG+TAU-dO;let a=90*DEG+dO;
   for(const e of (ent||[]).map(e=>{let c=e.a*DEG;while(c<a)c+=TAU;return {c,hw:e.hw,r0:e.r0};}).sort((p,q)=>p.c-q.c)){
    const h=Math.asin(e.hw/rOut),u=[Math.cos(e.c),Math.sin(e.c)],n=[-Math.sin(e.c),Math.cos(e.c)];arco(rOut,a,e.c-h);
    for(const s of [-e.hw,e.hw])pts.push([C.x+u[0]*e.r0+n[0]*s,C.z+u[1]*e.r0+n[1]*s]);a=e.c+h;}
   arco(rOut,a,a1);arco(rIn,90*DEG+TAU-dI,90*DEG+dI);
   const sh=new T.Shape();sh.moveTo(pts[0][0],-pts[0][1]);for(let i=1;i<pts.length;i++)sh.lineTo(pts[i][0],-pts[i][1]);
   const g=new T.ShapeGeometry(sh);g.rotateX(-PI/2);return g;};

  /* --- N1: muralha da frente (alinhada com os túneis mágicos), cornija, parapeito, rodapé, pilastras --- */
  const vaosPortais=PORTAIS.map(p=>[p.a,NICHO.hw+.5]);   // site v106: cada círculo fica dentro de um nicho em arco, aberto na muralha
  //   // site v77: a muralha do N1 é inteira (os túneis mágicos viraram círculos de teleporte no chão, na frente dela)
  SJ=[FY-.1,FY+1.6,.8];for(const [a0,a1] of trechos(R1b,vaosPortais))faceCil('marmore',cM,R1b,FY-.4,Y1-.3,a0,a1,true);SJ=null;
  anelSolido('pedra',cF,R1b,R1b+.22,Y1-.3,Y1-.04,trechos(R1b,[]),{dentro:false,baixo:true});
  const abertas1=trechos(R1b,escadas.map(e=>[e,1.2]));
  anelSolido('pedra',cP,R1b-.42,R1b,Y1-.05,Y1+.85,abertas1);
  anelSolido('guia',cF,R1b-.5,R1b+.06,Y1+.85,Y1+.97,abertas1,{baixo:true});
  SJ=[FY-.1,FY+.8,.75];anelSolido('marmore',cMb,R1b,R1b+.14,FY-.4,FY+.42,trechos(R1b,[]),{dentro:false});SJ=null;
  {const n=Math.round(TAU*R1b/9.5);for(let i=0;i<n;i++){const a=(i+.5)/n*TAU,q=P(R1b+.13,a);if(q.z>C.z&&Math.abs(q.x-C.x)<HW+2)continue;
    if(PORTAIS.some(p=>Math.abs(dAng(a,p.a*DEG))*R1b<3.4)||escadas.some(e=>Math.abs(dAng(a,e*DEG))*R1b<8.6))continue;
    BA.box('marmore',.8,Y1-.3-(FY-.4),.26,q.x,(Y1-.3+FY-.4)/2,q.z,ryDe(Math.cos(a),Math.sin(a)),{cor:cMp});}}
  // canteiros ao pé da muralha (fora dos portais e das escadarias)
  {const arcos=trechos(R1b+.6,[...PORTAIS.map(p=>[p.a,3.6]),...escadas.map(e=>[e,11.4])]);   // site v77: ~4 m livres no pé de cada lance (o canteiro barrava a saída da escada)
   anelSolido('pedra',cG,R1b+1.0,R1b+1.14,FY-.05,FY+.4,arcos,{});
   for(const [a0,a1] of arcos){faceAnel('grama',cor('#ffffff'),R1b+.14,R1b+1.0,FY+.32,a0,a1,true);
    const n=Math.floor((a1-a0)*(R1b+.57)/.7);for(let i=0;i<n;i++){const a=a0+(i+.5)/n*(a1-a0),q=P(R1b+.57,a),B=BdEm(q.x,q.z);
     if(i%4===0)B.add('folhas',TUFO,q.x,FY+.3,q.z,i,{sx:.36,sy:.36,sz:.36,cor:VERDES[i%VERDES.length],manter:true});else flor(B,q.x,FY+.42,q.z,.09,FLOR[i%FLOR.length],RFL);}}
   obstArco(R1b+.62,.55,arcos);}
  // obstáculos: muralha (para quem está na rua) e parapeito (para quem está no terraço)
  obstArco(R1b-.3,.35,trechos(R1b,vaosPortais),{ymin:FY-1.5,ymax:Y1-.6});
  obstArco(R1b-.22,.26,abertas1,{ymin:Y1-.6,ymax:Y1+4});

  /* --- escadarias duplas da alameda ao N1: dois lances encostados na muralha até um patamar --- */
  const rs=R1b+.96,LP=1.2,NS=19,riseS=(Y1-FY)/20,trS=.33;
  for(const e of escadas){const a=e*DEG;
   {const q=P(rs,a),ry=ryDe(Math.cos(a),Math.sin(a)),qb=P(R1b+1.85,a);BA.box('degrau',2*LP+.04,Y1-FY+.45,1.92,q.x,(Y1+FY-.45)/2,q.z,ry,{cor:cF});
    BA.box('pedra',2*LP+.1,.9,.22,qb.x,Y1+.45,qb.z,ry,{cor:cP});BA.box('guia',2*LP+.2,.12,.34,qb.x,Y1+.96,qb.z,ry,{cor:cF});O.addBox({x:qb.x,z:qb.z,hw:LP+.05,hd:.14,rot:ry});}
   for(const sg of [-1,1]){
    for(let j=0;j<NS;j++){const aa=a+sg*(LP+(j+.5)*trS)/rs,yt=Y1-(j+1)*riseS,q=P(rs,aa),qb=P(R1b+1.86,aa),ry=ryDe(Math.cos(aa),Math.sin(aa));
     BA.box('degrau',trS+.03,yt-FY+.45,1.92,q.x,(yt+FY-.45)/2,q.z,ry,{cor:cF});}
    {const mA=LP,mB=LP+NS*trS,ro=R1b+1.96,ri=R1b+1.74,nseg=8,yN=m=>Y1-(m-mA)/(mB-mA)*(Y1-FY);   // mureta: do chão até 0,9 m acima da linha dos degraus
     for(let k=0;k<nseg;k++){const m0=mA+(mB-mA)*k/nseg,m1=mA+(mB-mA)*(k+1)/nseg,a0=a+sg*m0/rs,a1=a+sg*m1/rs,t0=yN(m0)+.9,t1=yN(m1)+.9,am=(a0+a1)/2,nr=[Math.cos(am),0,Math.sin(am)];
      SJ=[FY-.1,FY+1.8,.62];quad('pedra',cP,[W(ro,a0,FY-.4),W(ro,a1,FY-.4),W(ro,a1,t1),W(ro,a0,t0)],[[a0*ro/TL,(FY-.4)/TL],[a1*ro/TL,(FY-.4)/TL],[a1*ro/TL,t1/TL],[a0*ro/TL,t0/TL]],nr);SJ=null;
      quad('pedra',cP,[W(ri,a0,yN(m0)-.15),W(ri,a1,yN(m1)-.15),W(ri,a1,t1),W(ri,a0,t0)],[[a0*ri/TL,(yN(m0)-.15)/TL],[a1*ri/TL,(yN(m1)-.15)/TL],[a1*ri/TL,t1/TL],[a0*ri/TL,t0/TL]],[-nr[0],0,-nr[2]]);
      const P4=[W(ri-.06,a0,t0+.1),W(ro+.06,a0,t0+.1),W(ro+.06,a1,t1+.1),W(ri-.06,a1,t1+.1)];quad('guia',cF,P4,P4.map(p=>[p[0]/TL,p[2]/TL]),[0,1,0]);
      for(const rr of [ri-.06,ro+.06]){const fo=rr>ri?1:-1;quad('guia',cF,[W(rr,a0,t0-.02),W(rr,a1,t1-.02),W(rr,a1,t1+.1),W(rr,a0,t0+.1)],[[a0*rr/TL,t0/TL],[a1*rr/TL,t1/TL],[a1*rr/TL,(t1+.12)/TL],[a0*rr/TL,(t0+.12)/TL]],[fo*nr[0],0,fo*nr[2]]);}}
     {const aB=a+sg*mB/rs,tg=[-Math.sin(aB)*sg,0,Math.cos(aB)*sg];quad('pedra',cP,[W(ri,aB,FY-.4),W(ro,aB,FY-.4),W(ro,aB,FY+1.0),W(ri,aB,FY+1.0)],[[0,0],[.1,0],[.1,.6],[0,.6]],tg);}}
    {const aa=a+sg*(LP+NS*trS-.14)/rs,q=P(R1b+1.85,aa),ry=ryDe(Math.cos(aa),Math.sin(aa));BA.box('pedra',.36,.5,.36,q.x,FY+1.25,q.z,ry,{cor:cG});lant(BA,q.x,FY+1.5+.335*.8,q.z,.8,ry);}   // site v77: lampião na ponta da mureta (antes um pilar no meio da saída da escada)
    {const aa=a+sg*(LP+(NS-1)*trS/2)/rs,q=P(R1b+1.86,aa);O.addBox({x:q.x,z:q.z,hw:(NS-1)*trS/2,hd:.14,rot:ryDe(Math.cos(aa),Math.sin(aa))});}}
   GO.push((x,z)=>{const dx=x-C.x,dz=z-C.z,r=Math.hypot(dx,dz);if(r<R1b-.02||r>R1b+1.96)return null;let da=Math.atan2(dz,dx)-a;da=Math.atan2(Math.sin(da),Math.cos(da));const m=Math.abs(da)*rs;
    if(m<=LP)return Y1;const j=Math.floor((m-LP)/trS);return j<NS?Y1-(j+1)*riseS:null;});
   chaoExtra.push((()=>{const q=P(rs,a);return {x:q.x,z:q.z,ry:ryDe(Math.cos(a),Math.sin(a)),hw:LP,hd:.96,y:Y1};})());}

  /* --- paredão do N2 (de frente para o N1), cornija, parapeito, rodapé --- */
  const ab2=trechos(R2b,trs.map(t=>[t,1.6]));
  SJ=[Y1,Y1+1.6,.8];for(const [a0,a1] of ab2)faceCil('marmore',cM,R2b,Y1-.15,Y2-.3,a0,a1,true);SJ=null;
  anelSolido('pedra',cF,R2b,R2b+.22,Y2-.3,Y2-.04,ab2,{dentro:false,baixo:true});
  anelSolido('pedra',cP,R2b-.42,R2b,Y2-.05,Y2+.85,ab2);
  anelSolido('guia',cF,R2b-.5,R2b+.06,Y2+.85,Y2+.97,ab2,{baixo:true});
  anelSolido('marmore',cMb,R2b,R2b+.12,Y1-.15,Y1+.36,ab2,{dentro:false});
  anelSolido('guia',cF,40.88,41.12,Y2-.02,Y2+.1,trechos(41,[]),{});   // meio-fio entre a rua do pátio e as lajes
  obstArco(R2b+.15,.3,ab2,{ymin:Y1-1.5,ymax:Y2-.6});
  obstArco(R2b-.22,.26,ab2,{ymin:Y2-.6,ymax:Y2+4});

  /* --- faixa da escadaria do castelo: o N1 e o N2 terminam em paredes de pedra com parapeito --- */
  for(const [ra,rb,yt] of [[R2a,R2b,Y2],[R2b,R1b,Y1]])for(const s of [-1,1]){const x=C.x+s*HW,za=C.z+Math.sqrt(ra*ra-HW*HW),zb=C.z+Math.sqrt(rb*rb-HW*HW),n=Math.max(2,Math.ceil((zb-za)/1.2));
   for(let i=0;i<n;i++){const z0=za+(zb-za)*i/n,z1=za+(zb-za)*(i+1)/n,b0=Math.min(H(x,z0),H(C.x,z0))-.45,b1=Math.min(H(x,z1),H(C.x,z1))-.45;
    SJ=[Math.min(b0,b1)+.45,Math.min(b0,b1)+2.0,.8];quad('marmore',cM,[[x,b0,z0],[x,b1,z1],[x,yt,z1],[x,yt,z0]],[[z0/TL,b0/TL],[z1/TL,b1/TL],[z1/TL,yt/TL],[z0/TL,yt/TL]],[-s,0,0]);SJ=null;}
   const L=zb-za,zc=(za+zb)/2;BA.box('pedra',.42,.86,L,x+s*.21,yt+.43,zc,0,{cor:cP});BA.box('guia',.56,.12,L+.1,x+s*.21,yt+.92,zc,0,{cor:cF});
   O.addBox({x:x+s*.3,z:zc,hw:.35,hd:L/2,rot:0});}
  for(const s of [-1,1])for(const [r,y0,y1] of [[R1b,FY-.4,Y1+.97],[R2b,Y1-.15,Y2+.97]]){const x=C.x+s*(HW+.32),z=C.z+Math.sqrt(r*r-(HW+.32)**2);BA.box('marmore',.86,y1-y0,.86,x,(y0+y1)/2,z-.05,0,{cor:cMp});}

  /* --- trincheiras: escadas retas do N1 ao N2, entre paredes de pedra --- */
  const trinchs=[];
  for(const g of trs){const a=g*DEG,u=[Math.cos(a),Math.sin(a)],n=[-Math.sin(a),Math.cos(a)],Wt=(s,t)=>[C.x+u[0]*t+n[0]*s,C.z+u[1]*t+n[1]*s];
   const ry=ryDe(-u[0],-u[1]),NT=29,rise=(Y2-Y1)/NT,tr=.34,t0=R2b,tTop=t0-NT*tr;trinchs.push({a:g,u,n,tTop,t0});
   for(let i=0;i<NT;i++){const ta=t0-(i+1)*tr,tb=t0-i*tr,yt=Y1+(i+1)*rise,[x,z]=Wt(0,(ta+tb)/2),y0=Math.min(H(x,z),yt)-.45;BA.box('degrau',3.24,yt-y0,tr+.03,x,(yt+y0)/2,z,ry,{cor:cF});}
   for(const s of [-1,1]){const nseg=6;
    for(let k=0;k<nseg;k++){const ta=tTop+(t0-tTop)*k/nseg,tb=tTop+(t0-tTop)*(k+1)/nseg,[xa,za]=Wt(s*1.6,ta),[xb,zb]=Wt(s*1.6,tb),ba=H(xa,za)-.5,bb=H(xb,zb)-.5;
     SJ=[Math.min(ba,bb)+.5,Math.min(ba,bb)+2.0,.8];quad('marmore',cM,[[xa,ba,za],[xb,bb,zb],[xb,Y2,zb],[xa,Y2,za]],[[ta/TL,ba/TL],[tb/TL,bb/TL],[tb/TL,Y2/TL],[ta/TL,Y2/TL]],[-s*n[0],0,-s*n[1]]);SJ=null;}
    const tm=(tTop+t0)/2,[px2,pz2]=Wt(s*1.85,tm),L=t0-tTop;BA.box('pedra',.5,.86,L,px2,Y2+.43,pz2,ry,{cor:cP});BA.box('guia',.62,.12,L+.08,px2,Y2+.92,pz2,ry,{cor:cF});
    O.addBox({x:px2,z:pz2,hw:.3,hd:L/2+.05,rot:ry});
    const [jx,jz]=Wt(s*2.0,t0+.12);BA.box('marmore',.8,Y2+.97-Y1+.15,.5,jx,(Y2+.97+Y1-.15)/2,jz,ry,{cor:cMp});
    for(const tt of [tTop+2.4,tTop+6.6]){const [lx,lz]=Wt(s*1.5,tt),ys=Y1+(Math.floor((t0-tt)/tr)+1)*rise;lant(BA,lx,ys+2.2,lz,.62,ry);}}
   {const [vx,vz]=Wt(0,t0+.12);BA.box('pedra',4.8,.7,.5,vx,Y2+.62,vz,ry,{cor:cG});}
   GO.push((x,z)=>{const dx=x-C.x,dz=z-C.z,t=dx*u[0]+dz*u[1],s=dx*n[0]+dz*n[1];if(Math.abs(s)>1.62||t<tTop-.03||t>t0+.03)return null;return Y1+(clamp(Math.floor((t0-t)/tr),0,NT-1)+1)*rise;});}

  /* --- chão dos terraços (o personagem e a câmera) e sem grama no morro --- */
  const portaisL=PORTAIS.map(p=>{const a=p.a*DEG,q=P(67.9,a),ry=ryDe(Math.cos(a),Math.sin(a));return {x:q.x,z:q.z,c:Math.cos(ry),s:Math.sin(ry)};});
  // dentro do nicho o chão é o do altar; o terraço continua valendo para quem está em cima (a altura do personagem decide)
  const bocas=PORTAIS.map(p=>{const a=p.a*DEG;return {x:C.x+R1b*Math.cos(a),z:C.z+R1b*Math.sin(a),ux:Math.cos(a),uz:Math.sin(a)};});
  const noNicho=(x,z)=>{for(const b of bocas){const dx=x-b.x,dz=z-b.z;if(dx*dx+dz*dz>40)continue;const h=nichoAltura(-dx*b.uz+dz*b.ux,dx*b.ux+dz*b.uz);if(h!=null)return FY+h;}return null;};
  GO.push((x,z)=>{const r2=(x-C.x)**2+(z-C.z)**2;return r2>=R1b*R1b&&r2<(R1b+3.2)**2?noNicho(x,z):null;});
  GO.push((x,z)=>{const dx=x-C.x,dz=z-C.z,r2=dx*dx+dz*dz;if(r2<R1a*R1a||r2>=R1b*R1b)return null;if(dz>0&&Math.abs(dx)<HW)return null;
   if(r2>(R1b-4.2)**2){const pl=api.getGrassPlayer&&api.getGrassPlayer();if(pl&&pl.position.y<Y1-1.4){const h=noNicho(x,z);if(h!=null&&Math.hypot(pl.position.x-x,pl.position.z-z)<8)return h;}}
   return Y1;});
  GO.push((x,z)=>{const dx=x-C.x,dz=z-C.z,r2=dx*dx+dz*dz;if(r2<R2a*R2a||r2>=R2b*R2b)return null;if(dz>0&&Math.abs(dx)<HW)return null;
   for(const t of trinchs){const tt=dx*t.u[0]+dz*t.u[1],s=dx*t.n[0]+dz*t.n[1];if(Math.abs(s)<2.12&&tt>t.tTop-.06&&tt<t.t0+.2)return null;}
   return Y2+.04;});
  (window.arcanoNoGrass=window.arcanoNoGrass||[]).push((x,z)=>{const r2=(x-C.x)**2+(z-C.z)**2;return r2>35.5*35.5&&r2<70*70;});

  /* --- passeio do N1: postes, árvores em canteiros redondos, bancos virados para a vista, floreiras no parapeito --- */
  const longeDe=(a,lista,m)=>!lista.some(e=>Math.abs(dAng(a,e*DEG))*R1b<m);
  {const n=Math.round(TAU*66.9/15);for(let i=0;i<n;i++){const a=(i+.25)/n*TAU,q=P(66.9,a);if(q.z>C.z&&Math.abs(q.x-C.x)<HW+1.5)continue;if(longeDe(a,escadas,2.4))poste(q.x,q.z,false,Y1,yr1);}}
  {const n=Math.round(TAU*65.4/15);for(let i=0;i<n;i++){const a=(i+.75)/n*TAU,q=P(65.4,a);if(q.z>C.z&&Math.abs(q.x-C.x)<HW+2.6)continue;if(!longeDe(a,escadas,3.4))continue;
    BA.cyl('pedra',.95,1.02,.5,q.x,Y1,q.z,14,{cor:cG});{const g=new T.CircleGeometry(.86,14);g.rotateX(-PI/2);BA.add('grama',g,q.x,Y1+.46,q.z,0);}
    arvores.push({x:q.x,z:q.z,tipo:i%2?'cerejeira':'redonda',s:.75,y:Y1+.45,yr:yr1});O.addCircle(q.x,q.z,1.05,yr1);
    for(const sg of [-1,1]){const ab=a+sg*3.6/65.4,qb=P(66.55,ab);if(qb.z>C.z&&Math.abs(qb.x-C.x)<HW+1.6)continue;bancos.push({x:qb.x,z:qb.z,ry:ryDe(Math.cos(ab),Math.sin(ab)),y:Y1,yr:yr1});}}}
  {const n=Math.round(TAU*R1b/6.5);for(let i=0;i<n;i++){const a=(i+.5)/n*TAU,q=P(R1b-.22,a);if(q.z>C.z&&Math.abs(q.x-C.x)<HW+1)continue;if(!longeDe(a,escadas,2.1))continue;
    const B=BdEm(q.x,q.z);B.push(q.x,Y1+.97,q.z,ryDe(Math.cos(a),Math.sin(a)));B.box('madeira',.9,.24,.3,0,.12,0,0,{cor:cor('#6b4630')});for(let k=0;k<4;k++)flor(B,-.33+k*.22,.3,0,.08,FLOR[(i+k)%FLOR.length],RFL);B.pop();}}
  // largos do N1: chafariz de parede no paredão do N2, bancos e árvores
  for(const g of ALTA.largos){const a=g*DEG,ry=ryDe(Math.cos(a),Math.sin(a)),q=P(R2b,a),c=Math.cos(ry),sn=Math.sin(ry),Wd=(lx,lz)=>({x:q.x+lx*c+lz*sn,z:q.z-lx*sn+lz*c});
   BA.push(q.x,Y1,q.z,ry,true);
   BA.box('pedra',3.2,3.6,.4,0,1.8,.2,0,{cor:cF});BA.add('pedra',new T.CylinderGeometry(1.6,1.6,.4,16,1,false,PI/2,PI),0,3.6,.2,0,{rx:PI/2,cor:cF});
   for(const s of [-1,1])BA.box('guia',.3,3.7,.5,s*1.6,1.85,.25,0,{cor:cG});BA.add('guia',new T.TorusGeometry(1.6,.16,6,16,PI),0,3.6,.42,0,{cor:cG});BA.box('liso',1.6,1.9,.05,0,1.75,.43,0,{cor:cor('#7fb3c9')});
   BA.sph('pedra',.3,0,2.3,.46,{cor:cF});BA.barra('ferro',[0,2.22,.55],[0,2.14,.92],.045);BA.box('agua',.08,1.5,.06,0,1.4,.95);
   BA.add('pedra',new T.CylinderGeometry(1.3,1.15,.65,18,1,false,-PI/2,PI),0,.33,.4,0,{cor:cF});
   {const w2=new T.CircleGeometry(1.16,18,-PI,PI);w2.rotateX(-PI/2);BA.add('agua',w2,0,.56,.4,0);}
   BA.pop();{const b=Wd(0,.9);O.addCircle(b.x,b.z,1.35,yr1);}
   for(const s of [-1,1]){const b=Wd(s*2.7,3.1);bancos.push({x:b.x,z:b.z,ry:ry+PI,y:Y1,yr:yr1});const t=Wd(s*4.1,1.3);BA.cyl('pedra',.8,.86,.45,t.x,Y1,t.z,12,{cor:cG});arvores.push({x:t.x,z:t.z,tipo:'cipreste',s:.7,y:Y1+.42,yr:yr1});O.addCircle(t.x,t.z,.9,yr1);}
   {const b=Wd(0,4);DADOS.lugares.push({nome:'Largo da Fonte'+(g===ALTA.largos[0]?'':' Norte'),x:b.x,z:b.z});}}

  /* --- N2: postes do lado do pátio do castelo, mirantes na borda (bancos, luneta, ciprestes) --- */
  {const n=Math.round(TAU*37.3/15);for(let i=0;i<n;i++){const a=(i+.5)/n*TAU,q=P(37.3,a);if(q.z>C.z&&Math.abs(q.x-C.x)<HW+1.2)continue;poste(q.x,q.z,false,Y2,yr2);}}
  ALTA.mirantes.forEach((g,k)=>{const a=g*DEG,ry=ryDe(Math.cos(a),Math.sin(a)),q=P(51.6,a),c=Math.cos(ry),sn=Math.sin(ry),Wd=(lx,lz)=>({x:q.x+lx*c+lz*sn,z:q.z-lx*sn+lz*c});
   for(const s of [-1,1]){const b=Wd(s*1.3,.55);bancos.push({x:b.x,z:b.z,ry,y:Y2,yr:yr2});const t=Wd(s*2.4,-.2);canteiroArv(BA,t.x,t.z,Y2,yr2);arvores.push({x:t.x,z:t.z,tipo:'cipreste',s:.75,y:Y2+.42,yr:yr2});}
   {const t=Wd(0,1.15);BA.push(t.x,Y2,t.z,ry);{const tg=new T.Group();OX.telescopio(tg,{alt:.2});assa(BA,tg);}BA.pop();O.addCircle(t.x,t.z,.35,yr2);}
   const pl=Wd(0,-1.7);poste(pl.x,pl.z,false,Y2,yr2);
   DADOS.lugares.push({nome:'Mirante '+['do Sul','do Oeste','do Norte'][k],x:Wd(0,-.6).x,z:Wd(0,-.6).z});});

  /* --- hera pendurada nos paredões (site v75): cortinas de folhas descendo do parapeito, às vezes com glicínia --- */
  {const Rh=mkRng(7575),cortina=(r,yTop,a,larg,alt,roxo)=>{const n=Math.max(2,Math.round(larg/.2));for(let i=0;i<n;i++){const aa=a+((i/(n-1))-.5)*larg/r,comp=alt*(.3+Rh()*.7),ry=ryDe(Math.cos(aa),Math.sin(aa));
     for(let yy=yTop-.02;yy>yTop-comp;yy-=.18){const q=P(r+.08+Rh()*.08,aa+(Rh()-.5)*.01),rr=.1+Rh()*.08,c2=roxo&&yy<yTop-.4&&Rh()<.45?ROXOS[Math.floor(Rh()*ROXOS.length)]:VERDES[Math.floor(Rh()*VERDES.length)];
      BA.add('folhas',FOLHA,q.x,yy,q.z,ry+(Rh()-.5)*.6,{sx:rr,sy:rr,sz:rr,rx:(Rh()-.5)*.6,rz:(Rh()-.5)*1.4,cor:c2,manter:true});}}};
   const n1=Math.round(TAU*R1b/11);for(let i=0;i<n1;i++){const a=(i+.37)/n1*TAU,q=P(R1b,a);if(q.z>C.z&&Math.abs(q.x-C.x)<HW+2.5)continue;
    if(PORTAIS.some(p=>Math.abs(dAng(a,p.a*DEG))*R1b<6)||escadas.some(e=>Math.abs(dAng(a,e*DEG))*R1b<9))continue;cortina(R1b,Y1+.97,a+(Rh()-.5)*.03,1.4+Rh()*1.4,2.2+Rh()*1.8,Rh()<.3);}
   for(const g of ALTA.largos)for(const sd of [-1,1])cortina(R2b,Y2+.97,g*DEG+sd*2.2/R2b,1.1,3+Rh()*2,true);
   for(const t of trs)cortina(R2b+.2,Y2+1.35,t*DEG,3.6,1.1+Rh()*.6,Rh()<.5);}
  /* --- verde nos terraços (site v75): arbustos floridos junto dos parapeitos e árvores na rua em volta do castelo --- */
  {const Rb=mkRng(7676),moita=(x,y,z,r)=>{BA.add('folhas',TUFO,x,y,z,Rb()*6.3,{sx:r,sy:r,sz:r,cor:VERDES[Math.floor(Rb()*VERDES.length)],manter:true});
    if(Rb()<.55)for(let i=0;i<4;i++){const a=Rb()*TAU,rr=r*.7;flor(BA,x+Math.cos(a)*rr,y+r*.95+Rb()*.1,z+Math.sin(a)*rr,.065,FLOR[Math.floor(Rb()*FLOR.length)],Rb);}};
   const fila=(r,y,passo,fora)=>{const n=Math.round(TAU*r/passo);for(let i=0;i<n;i++){const a=(i+.5)/n*TAU,q=P(r,a);if(q.z>C.z&&Math.abs(q.x-C.x)<HW+1.2)continue;if(fora(a,q))continue;moita(q.x,y,q.z,.3+Rb()*.14);}};
   // N1: ao longo do parapeito, fora das escadarias, dos bancos e dos postes
   fila(R1b-.62,Y1,1.25,(a,q)=>escadas.some(e=>Math.abs(dAng(a,e*DEG))*R1b<1.8)||bancos.some(b=>(b.x-q.x)**2+(b.z-q.z)**2<1.6)||Math.abs(((a/TAU*Math.round(TAU*66.9/15))%1)-.25)*TAU*66.9/Math.round(TAU*66.9/15)<.7);
   // N2: ao longo do parapeito da borda (entre os fundos dos prédios e a borda), fora das trincheiras e dos mirantes
   fila(R2b-.68,Y2,1.25,(a)=>trs.some(t=>Math.abs(dAng(a,t*DEG))*R2b<2.4)||ALTA.mirantes.some(m=>Math.abs(dAng(a,m*DEG))*R2b<3.2));
   // árvores na rua do pátio (entre o pátio do castelo e as fachadas do N2)
   const nA=Math.round(TAU*39.3/12.5);for(let i=0;i<nA;i++){const a=(i+.25)/nA*TAU,q=P(39.3,a);if(q.z>C.z&&Math.abs(q.x-C.x)<HW+2.5)continue;
    BA.cyl('pedra',.72,.78,.4,q.x,Y2,q.z,12,{cor:cG});{const g=new T.CircleGeometry(.66,12);g.rotateX(-PI/2);BA.add('grama',g,q.x,Y2+.37,q.z,0);}
    arvores.push({x:q.x,z:q.z,tipo:i%3===0?'cipreste':i%3===1?'cerejeira':'redonda',s:.62,y:Y2+.35,yr:yr2});O.addCircle(q.x,q.z,.82,yr2);}}
  /* --- lajes de cima e as faces próprias no Builder --- */
  for(const b of GA.values()){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(b.P,3));g.setAttribute('normal',new T.Float32BufferAttribute(b.N,3));g.setAttribute('uv',new T.Float32BufferAttribute(b.U,2));BA.add(b.k,g,0,0,0,0,{keepUV:true,cores:b.C});}
  BA.add('praca',forma(R1a,R1b),0,Y1,0,0,{keepUV:true,us:1/3,vs:1/3});
  BA.add('rua',forma(R2a,41),0,Y2+.004,0,0,{keepUV:true,us:1/2.6,vs:1/2.6});
  BA.add('praca',forma(41,R2b,trinchs.map(t=>({a:t.a,hw:1.6,r0:t.tTop}))),0,Y2,0,0,{keepUV:true,us:1/3,vs:1/3});
  raiz.add(BA.finish(MATS,'Cidade Aurora · cidade alta'));
  // lugares (minimapa) e dados para o Godot
  {const q=P(64.6,270*DEG);DADOS.lugares.push({nome:'Terraço das Artes',x:q.x,z:q.z});const q2=P(39,250*DEG);DADOS.lugares.push({nome:'Terraço Real',x:q2.x,z:q2.z});}
  for(const l of lotes)if(l.faixa==='N2'&&l.nome&&l.porta&&['templo','academia','guilda'].includes(l.tipo))DADOS.lugares.push({nome:l.nome,x:l.porta.x,z:l.porta.z});
  DADOS.alta={y1:Y1,y2:Y2,r1:[R1a,R1b],r2:[R2a,R2b],faixa:HW,rua2:41,frente:escadas,trinch:trinchs.map(t=>({a:t.a,tTop:t.tTop,t0:t.t0})),largos:ALTA.largos,mirantes:ALTA.mirantes,semGrama:[C.x,C.z,35.5,70]};}

 for(const b of bancos)banco(b.x,b.z,b.ry,b.y,b.yr);
 for(const [k,B] of ext){const g=B.finish(MATS,'Cidade Aurora · fachadas '+k);raiz.add(g);}
 const detalhes=[];for(const [k,B] of det){const g=B.finish(MATS,'Cidade Aurora · detalhes '+k,{sombra:false});raiz.add(g);const bs=new T.Sphere(),b=new T.Box3();g.traverse(m=>{if(m.isMesh){m.geometry.computeBoundingBox();b.union(m.geometry.boundingBox);}});b.getBoundingSphere(bs);detalhes.push({g,c:bs.center,r:bs.radius});}
 // portas: duas malhas instanciadas (folha simples e almofadada), cada uma acompanha a dobradiça da casa
 const portaInstM=CM.porta.clone();portaInstM.vertexColors=false;portaInstM.name='Porta da cidade (instâncias)';
 const portaMeshes=[0,1].map(k=>{const lista=portasInst.filter(p=>p.k===k);if(!lista.length)return null;const g=new T.BoxGeometry(1,1,1),uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,(k+uv.getX(i))/2,uv.getY(i));
  const im=new T.InstancedMesh(g,portaInstM,lista.length);im.name='Cidade Aurora · portas '+(k?'almofadadas':'de tábuas');im.castShadow=true;im.receiveShadow=true;im.frustumCulled=false;
  lista.forEach((p,i)=>{p.im=im;p.i=i;p.ult=NaN;im.setColorAt(i,p.cor);});raiz.add(im);return im;});
 const mP=new T.Matrix4(),mL=new T.Matrix4();
 const atualizaPortas=(todas)=>{const mud=new Set();for(const p of portasInst){if(!p.im)continue;const r=p.pv.rotation.y;if(!todas&&r===p.ult)continue;p.ult=r;p.a.updateMatrixWorld(true);
  mL.makeScale(p.w,p.h,.07).setPosition(p.w/2,p.h/2,0);mP.multiplyMatrices(p.pv.matrixWorld,mL);p.im.setMatrixAt(p.i,mP);mud.add(p.im);}for(const im of mud)im.instanceMatrix.needsUpdate=true;};
 atualizaPortas(true);for(const im of portaMeshes)if(im&&im.instanceColor)im.instanceColor.needsUpdate=true;
 (function portasAnim(){requestAnimationFrame(portasAnim);atualizaPortas(false);})();
 // árvores: uma malha instanciada por peça de cada modelo (como a floresta da ilha: poucas chamadas de desenho)
 {const AT2=window.arcanoTrees;if(AT2){const porTipo={};for(const a of arvores)(porTipo[a.tipo]=porTipo[a.tipo]||[]).push(a);
  const M4=new T.Matrix4(),Q=new T.Quaternion(),S3=new T.Vector3(),V3=new T.Vector3(),E3=new T.Euler();
  for(const k in porTipo){let tpl;try{tpl=AT2.make(k,{h:k==='cipreste'?8.5:5.5,seed:900+k.length*17,density:MOBILE?.12:.22,lod:1,shadows:false});}catch(e){continue;}
   tpl.updateMatrixWorld(true);const lista=porTipo[k];
   tpl.traverse(m=>{if(!m.isMesh||m.isInstancedMesh)return;const im=new T.InstancedMesh(m.geometry,m.material,lista.length);im.name='Cidade Aurora · árvores · '+k;im.castShadow=true;im.receiveShadow=false;
    lista.forEach((a,i)=>{M4.compose(V3.set(a.x,(a.y??FY)-.05,a.z),Q.setFromEuler(E3.set(0,(a.x*7.3+a.z*3.1)%TAU,0)),S3.setScalar(a.s||1)).multiply(m.matrixWorld);im.setMatrixAt(i,M4);});
    im.instanceMatrix.needsUpdate=true;if(im.computeBoundingSphere)im.computeBoundingSphere();else im.frustumCulled=false;raiz.add(im);});
   for(const a of lista)O.addCircle(a.x,a.z,.42,a.yr);}}}

 /* ===== túneis pela muralha (fim das estradas das vilas) e túneis mágicos (porto e minas) ===== */
 const BT=Builder(),NOMES=[],muralhaM=(window.arcanoMuralhaTuneis||[])[0]?window.arcanoMuralhaTuneis[0].mat:CM.pedra,abobadaM=muralhaM.clone();abobadaM.side=T.DoubleSide;abobadaM.name='Abóbada dos túneis';
 const nomeIdx=n=>{let i=NOMES.indexOf(n);if(i<0){i=NOMES.length;NOMES.push(n);}return i;};
 // placa com nome (atlas de nomes: 16 linhas), face +z
 const placaNome=(B,nome,x,y,z,ry,larg)=>{const i=nomeIdx(nome),g=new T.BoxGeometry(larg||3.2,.62,.1),uv=g.attributes.uv;
  for(let f=0;f<6;f++)for(let v=0;v<4;v++){const k=f*4+v;if(f===4||f===5)uv.setXY(k,uv.getX(k),1-(i+1-uv.getY(k))/16);else uv.setXY(k,.5,1-(i+.5)/16);}
  B.add('nomes',g,x,y,z,ry,{keepUV:true});};
 const vilasSites=window.arcanoVilas||[];
 const corredores=[];   // faixas sem árvores da floresta da ilha (estradas novas fora da muralha)
 const zonasTP=[];      // gatilhos de teletransporte
 for(const t of (window.arcanoMuralhaTuneis||[])){try{tunel(t);}catch(e){console.warn('[Cidade] túnel',t.id,e);}}
 function tunel(t){const T0=t.a,o=P(t.r,T0),ry=ryDe(Math.cos(T0),Math.sin(T0)),site=vilasSites.find(s=>s.id===t.id),H=window.arcanoIslandHeight;
  const xl=t.r*Math.sin(t.a0-T0),xr=t.r*Math.sin(t.a1-T0),AW=4.4,AH=3.9,th=t.thk,Y0=-(FY-10)+0;   // y local 0 = CITY_Y (10)
  const cy=FY-.09;   // altura do CITY_Y no mundo
  BT.push(o.x,cy,o.z,ry,true);
  // parede do túnel: fecha a fresta da muralha, com arco de passagem
  {const sh=new T.Shape(),L0=xl-.25,L1=xr+.25;sh.moveTo(L0,-t.base);sh.lineTo(L1,-t.base);sh.lineTo(L1,t.wallH);sh.lineTo(L0,t.wallH);sh.lineTo(L0,-t.base);
   const h=new T.Path();h.moveTo(-AW/2,-1);h.lineTo(AW/2,-1);h.lineTo(AW/2,AH);h.absarc(0,AH,AW/2,0,PI,false);h.lineTo(-AW/2,-1);sh.holes.push(h);
   const g=new T.ExtrudeGeometry(sh,{depth:th+.04,bevelEnabled:false,curveSegments:14});g.translate(0,0,-th/2-.02);BT.add('muralha',g,0,0,0,0);
   if(!t.semAmeias)for(let k=0;k*2<L1-L0-1;k++)BT.box('muralha',1.3,1.7,.9,L0+.8+k*2,t.wallH+.85,th/2-.45,0);
   if(!t.semAmeias)BT.box('muralha',L1-L0,1,.6,(L0+L1)/2,t.wallH+.5,-th/2+.3,0);
   for(const zz of [-th/2-.05,th/2+.05])for(let k=0;k<=10;k++){const a=PI*k/10;BT.box('muralha',.9,.75,.3,Math.cos(a)*(AW/2+.35),AH+Math.sin(a)*(AW/2+.35),zz,0,{rz:a-PI/2});}}
  // portal do lado da cidade: pilares, abóbada curta, placa e lanternas
  const zi=-th/2,zo=th/2,LEXT=11;
  for(const s of [-1,1]){BT.box('muralha',1.3,AH+2.6,3.4,s*(AW/2+.65),(AH+2.6)/2-.2,zi-1.7,0);lant(BT,s*(AW/2-.12),AH-.6,zi-3.55,.8);BT.box('ferro',.04,.04,.5,s*(AW/2-.12)+s*.0,AH-.12,zi-3.45,0);}
  {const g=new T.CylinderGeometry(AW/2+1.3,AW/2+1.3,3.4,16,1,true,PI/2,PI);g.rotateX(PI/2);g.translate(0,AH,zi-1.7);BT.add('muralha',g,0,0,0,0);
   const gi=new T.CylinderGeometry(AW/2,AW/2,3.4+th+LEXT,16,1,true,PI/2,PI);gi.rotateX(PI/2);gi.translate(0,AH,(zi-3.4+zo+LEXT)/2);BT.add('abobada',gi,0,0,0,0);}
  placaNome(BT,'Túnel · '+(site?site.nome:t.id),0,AH+AW/2+1.0,zi-3.45,PI,3.6);
  // extensão do lado de fora: galeria abobadada coberta de terra, saída com arco e lanternas
  for(const s of [-1,1])BT.box('muralha',1.0,AH+.4,LEXT,s*(AW/2+.5),(AH+.4)/2-.2,zo+LEXT/2,0);
  {const g=new T.CylinderGeometry(AW/2+1.0,AW/2+1.0,LEXT,16,1,true,PI/2,PI);g.rotateX(PI/2);g.translate(0,AH,zo+LEXT/2);BT.add('muralha',g,0,0,0,0);
   const m=new T.CylinderGeometry(AW/2+2.4,AW/2+2.4,LEXT-1,18,1,true,PI/2,PI);m.rotateX(PI/2);m.scale(1.25,.7,1);m.translate(0,AH-1.1,zo+LEXT/2-.3);BT.add('grama',m,0,0,0,0);}
  for(const s of [-1,1]){BT.box('muralha',1.3,AH+2.4,1.2,s*(AW/2+.65),(AH+2.4)/2-.2,zo+LEXT+.4,0);lant(BT,s*(AW/2+.65),AH+1.5,zo+LEXT+1.3,.8);BT.box('ferro',.04,.04,.34,s*(AW/2+.65),AH+1.98,zo+LEXT+1.16,0);}
  BT.box('muralha',AW+2.6,1.0,1.2,0,AH+AW/2+.6,zo+LEXT+.4,0);
  placaNome(BT,'Cidade Aurora',0,AH+AW/2+1.45,zo+LEXT+1.05,0,3.2);
  for(let z=zi-2.6;z<zo+LEXT-1;z+=3.6)for(const s of [-1,1]){lant(BT,s*(AW/2-.2),AH-.3,z,.5);BT.box('ferro',.24,.035,.035,s*(AW/2-.1),AH+.0,z,0);}
  // piso do túnel (rampa até o chão de fora)
  const fim=P(t.r+zo+LEXT+1.2,T0),yFim=Math.max(FY,H(fim.x,fim.z)+.06);
  {const g=new T.BoxGeometry(AW,.12,3.4+th+LEXT+1.2);g.translate(0,0,(zi-3.4+zo+LEXT+1.2)/2);const p=g.attributes.position;const z0=zi-3.4,z1=zo+LEXT+1.2;
   for(let i=0;i<p.count;i++){const k=clamp((p.getZ(i)-zo)/(z1-zo),0,1);p.setY(i,p.getY(i)+.04+k*(yFim-FY));}g.computeVertexNormals();BT.add('rua',g,0,FY-cy,0,0);}
  BT.pop();
  // chão do túnel para o personagem e colisão das paredes
  const c=Math.cos(ry),sn=Math.sin(ry),Wd=(lx,lz)=>({x:o.x+lx*c+lz*sn,z:o.z-lx*sn+lz*c});
  (window.arcanoGroundOverrides=window.arcanoGroundOverrides||[]).push((x,z)=>{const dx=x-o.x,dz=z-o.z;if(dx*dx+dz*dz>(LEXT+12)**2)return null;const lx=dx*c-dz*sn,lz=dx*sn+dz*c;
   if(Math.abs(lx)>AW/2+.1||lz<zi-3.5||lz>zo+LEXT+1.3)return null;const k=clamp((lz-zo)/(LEXT+1.2),0,1);return FY+.1+k*(yFim-FY);});
  for(const s of [-1,1]){const q=Wd(s*(AW/2+.65),zi-1.7);O.addBox({x:q.x,z:q.z,hw:.65,hd:1.7,rot:ry});
   const q2=Wd(s*(AW/2+.5),zo+LEXT/2);O.addBox({x:q2.x,z:q2.z,hw:.5,hd:LEXT/2,rot:ry});
   const w0=s<0?xl-.25:AW/2,w1=s<0?-AW/2:xr+.25,q3=Wd((w0+w1)/2,0);O.addBox({x:q3.x,z:q3.z,hw:Math.abs(w1-w0)/2,hd:th/2,rot:ry});
   const q4=Wd(s*(AW/2+.65),zo+LEXT+.4);O.addBox({x:q4.x,z:q4.z,hw:.65,hd:.6,rot:ry});}
  // estrada de fora até o fim da estrada da vila
  if(site&&site.fim){const a=fim,b=site.fim,pts=[];const L=Math.hypot(b.x-a.x,b.z-a.z),n=Math.max(2,Math.ceil(L/2));
   const dx=(b.x-a.x)/L,dz=(b.z-a.z)/L,nx=-dz,nz=dx,Pp=[],idx=[];
   for(let i=0;i<=n;i++){const tt=i/n,x=a.x+(b.x-a.x)*tt,z=a.z+(b.z-a.z)*tt;pts.push({x,z});for(const e of [-1,1]){const px=x+nx*e*2.3,pz=z+nz*e*2.3;Pp.push(px,Math.max(H(px,pz),i===0?yFim-.04:-1e9)+.08,pz);}if(i)idx.push((i-1)*2,i*2,(i-1)*2+1,(i-1)*2+1,i*2,i*2+1);}
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(Pp,3));g.setIndex(idx);g.computeVertexNormals();if(g.attributes.normal.getY(0)<0){idx.reverse();g.setIndex(idx);g.computeVertexNormals();}
   BT.add('rua',g,0,0,0,0);corredores.push({x1:a.x,z1:a.z,x2:b.x,z2:b.z,r:4.2});
   (window.arcanoNoGrass=window.arcanoNoGrass||[]).push((x,z)=>{const vx=b.x-a.x,vz=b.z-a.z,l2=vx*vx+vz*vz;let k=((x-a.x)*vx+(z-a.z)*vz)/l2;k=clamp(k,0,1);return Math.hypot(x-a.x-vx*k,z-a.z-vz*k)<3.6;});
   (window.arcanoGroundOverrides=window.arcanoGroundOverrides||[]).push((x,z)=>{const vx=b.x-a.x,vz=b.z-a.z,l2=vx*vx+vz*vz;let k=((x-a.x)*vx+(z-a.z)*vz)/l2;if(k<-.05||k>1.05)return null;k=clamp(k,0,1);if(Math.hypot(x-a.x-vx*k,z-a.z-vz*k)>2.3)return null;return H(x,z)+.08;});}
  {const e0=P(t.r-2,T0),e1=P(t.r+zo+LEXT+1,T0);corredores.push({x1:e0.x,z1:e0.z,x2:e1.x,z2:e1.z,r:5.5});
   (window.arcanoNoGrass=window.arcanoNoGrass||[]).push((x,z)=>{const vx=e1.x-e0.x,vz=e1.z-e0.z,l2=vx*vx+vz*vz;let k=((x-e0.x)*vx+(z-e0.z)*vz)/l2;k=clamp(k,0,1);return Math.hypot(x-e0.x-vx*k,z-e0.z-vz*k)<5;});}
  DADOS.tuneis.push({id:t.id,nome:site?site.nome:t.id,a:T0,a0:t.a0,a1:t.a1,dentro:Wd(0,zi-5),fora:fim});
  DADOS.lugares.push({nome:'Túnel · '+(site?site.nome:t.id),x:Wd(0,zi-5).x,z:Wd(0,zi-5).z});}
 // as árvores da floresta da ilha que ficaram nas estradas novas somem (a lista de pontos é a mesma que a floresta usa)
 // site v89: o tronco também sai das barreiras (ilha-central.js registra addCircle(x,z,.42·s+.05) ao plantar); antes a
 // árvore sumia e o tronco invisível continuava na estrada, travando a saída de 4 dos 6 túneis.
 const podaFloresta=()=>{const f=window.arcanoIsland&&window.arcanoIsland.forest;if(!f||!f.spots){setTimeout(podaFloresta,2000);return;}let n=0;
  for(let i=f.spots.length-1;i>=0;i--){const s=f.spots[i];for(const q of corredores){const vx=q.x2-q.x1,vz=q.z2-q.z1,l2=vx*vx+vz*vz||1;let k=((s.x-q.x1)*vx+(s.z-q.z1)*vz)/l2;k=clamp(k,0,1);if(Math.hypot(s.x-q.x1-vx*k,s.z-q.z1-vz*k)<q.r+1.5){f.spots.splice(i,1);if(O&&O.removeCircle)O.removeCircle(s.x,s.z,.42*s.s+.05);n++;break;}}}
  DADOS.arvoresPodadas=n;if(n)console.info('[Cidade] '+n+' árvores tiradas das estradas dos túneis');};
 podaFloresta();

 // ---------- círculos de teleporte (site v77): no chão, na frente da muralha do N1, e num lugar livre de cada destino ----------
 // (antes: túneis mágicos com véu dentro da muralha e um portal de pedra na entrada do porto e das minas)
 // O círculo acende quando o personagem chega perto; parado em cima dele por 1 s, leva ao outro lado com um clarão.
 const CIRC_R=1.8,circulos=[],destinos={};
 const circuloMat=(c0)=>new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,toneMapped:false,fog:false,
  uniforms:{uT:{value:0},uK:{value:.35},uCor:{value:new T.Color(c0)}},
  vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec2 vUv;uniform float uT,uK;uniform vec3 uCor;
   float anel(float r,float c,float w){return 1.-smoothstep(0.,w,abs(r-c));}   /* smoothstep com limites invertidos é indefinido em GPU de celular */
   void main(){vec2 p=vUv*2.-1.;float r=length(p);if(r>1.)discard;float a=atan(p.y,p.x);
    float g=anel(r,.95,.03)+anel(r,.8,.02)+anel(r,.52,.018)*.9;
    float ar=a+uT*.3,banda=step(.83,r)*step(r,.92),runa=banda*step(.42,fract(ar*7.6394))*(.6+.4*step(.5,fract(ar*22.9183+.3*sin(ar*5.))));
    float a2=a-uT*.18,hx=0.;for(int i=0;i<6;i++){float an=a2+float(i)*1.0472+.5236;hx=max(hx,anel(r*cos(an),.26,.014)*step(r,.52));}
    float pulso=.8+.2*sin(uT*3.),v=(g+runa*.9+hx)*(.3+.7*uK)*pulso+(1.-smoothstep(0.,.55,r))*.45*uK*uK;
    gl_FragColor=vec4(uCor*v*1.7,clamp(v,0.,1.));}`});
 const colunaMat=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,toneMapped:false,fog:false,
  uniforms:{uT:{value:0},uA:{value:0},uCor:{value:new T.Color('#8fe8ff')}},
  vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec2 vUv;uniform float uT,uA;uniform vec3 uCor;void main(){float f=(1.-vUv.y)*(1.-vUv.y);float s=.6+.4*sin(vUv.x*37.7+uT*4.)*sin(vUv.y*9.-uT*6.);gl_FragColor=vec4(uCor*f*s*uA*1.4,f*uA);}'});
 // nicho em arco com altar (site v106). Origem na boca, no nível da rua; +z para fora. solto: construção própria (nos destinos, sem muralha atrás)
 const nicho=(B,x,y,z,ry,solto,yr)=>{const N=NICHO,W=N.hw,F=N.fundo,A=N.alto,S0=N.nasc,cC=cor('#f1e6cc'),cE=cor('#d8c7a4'),cP2=cor('#c9b78f'),cz=cor('#c6cfdc').multiplyScalar(1.6),HP=solto?S0+W+.75:ALTA.y1-.3-FY+.02,LP=W+.52;
  B.push(x,y,z,ry);
  // fachada: painel com o vão em arco
  {const f=new T.Shape();f.moveTo(-LP,-.4);f.lineTo(LP,-.4);f.lineTo(LP,solto?S0+.6:HP);if(solto){for(let i=1;i<16;i++){const k=i/16*PI;f.lineTo(Math.cos(k)*LP,S0+.6+Math.sin(k)*(HP-S0-.6));}}f.lineTo(-LP,solto?S0+.6:HP);f.lineTo(-LP,-.4);
   const Wf=W+.045,h=new T.Path();h.moveTo(-Wf,-.3);h.lineTo(-Wf,S0);for(let i=15;i>=0;i--){const k=i/16*PI;h.lineTo(Math.cos(k)*Wf,S0+Math.sin(k)*Wf);}h.lineTo(Wf,-.3);h.lineTo(-Wf,-.3);f.holes.push(h);   // v108: o vão da fachada recua 4,5 cm atrás da parede do túnel (as duas ocupavam o mesmo plano e piscavam)
   B.add(solto?'pedra':'marmore',new T.ExtrudeGeometry(f,{depth:.5,bevelEnabled:false}),0,0,-.44,0,{cor:solto?cE:cor('#ffffff')});}
  // aduelas do arco, ombreiras e chave
  for(let i=0;i<13;i++){const k=(i+.5)/13*PI,r=W+.2;B.push(Math.cos(k)*r,S0+Math.sin(k)*r,.1,0);B.box('pedra',.44,PI*r/13-.035,i===6?.5:.34,0,0,0,0,{rz:k,cor:i===6?cC:i%2?cC:cE});B.pop();}
  for(const q of [-1,1]){for(let i=0;i<4;i++)B.box('pedra',i%2?.42:.54,S0/4-.035,.36,q*(W+.22),(i+.5)*S0/4,.1,0,{cor:i%2?cE:cC});B.box('pedra',.66,.16,.46,q*(W+.22),S0-.04,.13,0,{cor:cC});}
  B.add('runa',new T.OctahedronGeometry(.17,0),0,S0+W+.2,.42,0,{sy:1.5});
  // túnel: paredes, abóbada com nervuras, fundo e piso
  for(const q of [-1,1])B.box('rustica',.3,S0+.4,F,q*(W+.15),(S0+.4)/2-.2,-F/2,0,{cor:cz});
  {const g=new T.CylinderGeometry(W,W,F,20,1,true,-PI/2,PI);g.rotateX(-PI/2);g.scale(1,1,1);B.add('guia',g,0,S0,-F/2,0,{cor:cor('#c3cbd8')});}
  for(const zz of [-.7,-F+.9])for(let i=0;i<12;i++){const k=(i+.5)/12*PI,r=W-.07;B.push(Math.cos(k)*r,S0+Math.sin(k)*r,zz,0);B.box('pedra',.16,PI*r/12+.01,.26,0,0,0,0,{rz:k,cor:cE});B.pop();}
  for(const zz of [-.7,-F+.9])for(const q of [-1,1])B.box('pedra',.16,S0,.26,q*(W-.07),S0/2,zz,0,{cor:cE});
  {const f=new T.Shape();f.moveTo(-W-.1,-.3);f.lineTo(W+.1,-.3);f.lineTo(W+.1,S0);for(let i=1;i<16;i++){const k=i/16*PI;f.lineTo(Math.cos(k)*(W+.1),S0+Math.sin(k)*(W+.1));}f.lineTo(-W-.1,S0);f.lineTo(-W-.1,-.3);B.add('rustica',new T.ExtrudeGeometry(f,{depth:.3,bevelEnabled:false}),0,0,-F-.3,0,{cor:cz});}
  // estrela de luz no fundo
  B.add('pedra',new T.TorusGeometry(.98,.09,6,28),0,2.35,-F+.06,0,{cor:cC});B.add('runa',ESTRELA4,0,2.35,-F+.05,0,{sx:.62,sy:.78,sz:1,manter:true});
  // altar: patamar, três degraus em meia-lua e disco do círculo
  B.box('pedra',2*W,A+.4,F,0,A/2-.2,-F/2,0,{cor:cE});
  [[3.0,A/3],[2.6,A*2/3],[2.2,A]].forEach(([r,h],i)=>{B.add('pedra',new T.CylinderGeometry(r,r+.03,h+.35,28,1,false,-PI/2,PI),0,(h-.35)/2,0,0,{cor:i===1?cP2:cE});const g=new T.CylinderGeometry(r+.03,r+.03,.05,28,1,false,-PI/2,PI);B.add('pedra',g,0,h-.02,0,0,{cor:cC});});
  B.cyl('pedra',2.0,2.05,N.disco,0,A,N.cz,32,{cor:cC});B.add('ouro',new T.TorusGeometry(1.96,.035,5,40),0,A+N.disco,N.cz,0,{rx:PI/2});
  // lampiões na parede e balizas de pedra no pé da escada
  for(const q of [-1,1]){B.box('ferro',.05,.05,.3,q*(W-.16),1.95+A*.5,-1.8,PI/2);lant(B,q*(W-.34),1.6+A*.5,-1.8,.55);
   B.box('pedra',.5,1.0,.5,q*(W+.62),.5,.62,0,{cor:cE});B.box('pedra',.62,.14,.62,q*(W+.62),1.05,.62,0,{cor:cC});B.add('runa',new T.OctahedronGeometry(.2,0),q*(W+.62),1.46,.62,0,{sy:1.5});}
  if(solto){   // casca de fora: laterais e telhado de pedra em arco
   for(const q of [-1,1])B.box('pedra',.4,S0+1.0,F+.2,q*(LP-.24),(S0+1.0)/2-.41,-F/2-.16,0,{cor:cE});
   const g=new T.CylinderGeometry(1,1,F+.3,20,1,true,-PI/2,PI);g.rotateX(-PI/2);g.scale(LP-.02,HP-S0-.62,1);B.add('guia',g,0,S0+.58,-F/2-.15,0,{cor:cP2});
   const f=new T.Shape();f.moveTo(-LP,-.4);f.lineTo(LP,-.4);f.lineTo(LP,S0+.6);for(let i=1;i<16;i++){const k=i/16*PI;f.lineTo(Math.cos(k)*LP,S0+.6+Math.sin(k)*(HP-S0-.6));}f.lineTo(-LP,S0+.6);f.lineTo(-LP,-.4);B.add('pedra',new T.ExtrudeGeometry(f,{depth:.18,bevelEnabled:false}),0,0,-F-.42,0,{cor:cE});}
  B.pop();
  const c=Math.cos(ry),sn=Math.sin(ry),Wd=(lx,lz)=>({x:x+lx*c+lz*sn,z:z-lx*sn+lz*c}),cx=(lx,lz,hw,hd)=>{const q=Wd(lx,lz);O.addBox(Object.assign({x:q.x,z:q.z,hw,hd,rot:ry},yr||{}));};
  for(const q of [-1,1]){cx(q*(W+.3),-F/2+.1,.3,F/2+.1);const b=Wd(q*(W+.62),.62);O.addCircle(b.x,b.z,.36,yr);}cx(0,-F-.1,W,.25);
  return Wd;};
 const criaCirculo=(x,y,z,ry,nome,c0,fundo,B,altar)=>{
  // laje de pedra clara quase rente ao chão (no destino ela é mais alta para cobrir o desnível) e um aro de runa
  if(!altar){const th=fundo?.62:.06;B.cyl('pedra',CIRC_R+.3,CIRC_R+.36,th,x,y+.01-th,z,32,{cor:cor('#ece6da')});B.add('runa',new T.TorusGeometry(CIRC_R+.12,.05,4,40),x,y+.02,z,0,{rx:PI/2});}
  const mat=circuloMat(c0),m=new T.Mesh(new T.CircleGeometry(CIRC_R,48),mat);m.rotation.x=-PI/2;m.position.set(x,y+.035,z);m.name='Cidade Aurora · círculo de teleporte · '+nome;m.renderOrder=5;raiz.add(m);
  const cm=colunaMat.clone();cm.uniforms.uCor.value=new T.Color(c0);const col=new T.Mesh(new T.CylinderGeometry(CIRC_R*.85,CIRC_R*.85,3.6,32,1,true),cm);col.position.set(x,y+1.8,z);col.userData.semCongelar=true;col.visible=false;col.name='Cidade Aurora · luz do círculo · '+nome;col.renderOrder=6;raiz.add(col);
  // dois pilares com cristal atrás do círculo
  const c=Math.cos(ry),sn=Math.sin(ry),Wd=(lx,lz)=>({x:x+lx*c+lz*sn,z:z-lx*sn+lz*c});
  if(!altar)for(const s of [-1,1]){const q=Wd(s*(CIRC_R+.8),-.9);B.box('pedra',.46,1.5,.46,q.x,y+.75,q.z,ry,{cor:cor('#d8d0c0')});B.box('pedra',.6,.14,.6,q.x,y+1.55,q.z,ry,{cor:cor('#ece6da')});B.add('runa',new T.OctahedronGeometry(.24,0),q.x,y+2.05,q.z,0,{sy:1.6});O.addCircle(q.x,q.z,.34);}
  return {x,y:y+.03,z,ry,r:CIRC_R,mat,col,carga:0,perto:0,nome,saida:Wd(0,CIRC_R+1.0),para:null,olhar:0};};
 // destino: o lugar mais plano e livre perto da referência, longe dos caminhos de chegada (evita = [x1,z1,x2,z2,folga]) e dos pontos de "longe" ([x,z,raio])
 const lugarPlano=(fx,fz,evita,r0,r1,longe)=>{const H=window.arcanoIslandHeight;let best=null;
  for(let r=r0;r<=r1;r+=1.0)for(let k=0;k<32;k++){const an=k/32*TAU,x=fx+Math.cos(an)*r,z=fz+Math.sin(an)*r,ry=ryDe(fx-x,fz-z);let lo=1e9,hi=-1e9,ruim=0;
   for(const [lx,lz] of [[0,0],[1.9,0],[-1.9,0],[0,1.9],[0,-1.9],[1.4,1.4],[-1.4,1.4],[1.4,-1.4],[-1.4,-1.4],[0,3]]){const px=x+lx,pz=z+lz,h=H(px,pz);lo=Math.min(lo,h);hi=Math.max(hi,h);
    for(const [ex,ez] of [[1.2,0],[-1.2,0],[0,1.2],[0,-1.2]])if(O.blocked&&O.blocked(px+ex,pz+ez,px,pz))ruim++;
    const w=window.arcanoOuterWater&&window.arcanoOuterWater(px,pz);if(w&&w.depth>.02)ruim+=5;}
   for(const e of evita||[]){const vx=e[2]-e[0],vz=e[3]-e[1],l2=vx*vx+vz*vz||1;let t=((x-e[0])*vx+(z-e[1])*vz)/l2;t=clamp(t,0,1);if(Math.hypot(x-e[0]-vx*t,z-e[1]-vz*t)<e[4])ruim+=4;}
   for(const q of longe||[])if(Math.hypot(x-q[0],z-q[1])<q[2])ruim+=4;
   const nota=(hi-lo)*6+ruim*3+r*.05;if(!best||nota<best.nota)best={x,z,ry,nota,dy:hi-lo};}
  return best;};
 // porto: na praça, ao lado da estátua (fora do caminho que vem da entrada); minas: longe da boca e da estrada.
 // Posições fixas: a escolha automática mudava a cada abertura (os cervos andando entram no O.blocked); o Godot usa as mesmas.
 const DEST_FIXO={"porto":{"x":407.454,"z":-209.098,"ry":-1.5708},"leste":{"x":294.153,"z":-129.38,"ry":2.8798},"estrada":{"x":167.198,"z":-18.742,"ry":3.1416},"oeste":{"x":-132.559,"z":-13.357,"ry":-2.1598},"antiga":{"x":-264.975,"z":-219.01,"ry":0.3927}};
 {const I2=window.arcanoIsland,ps=I2&&I2.portSite;if(ps&&!DEST_FIXO.porto){const est=ps.at(I2.radius-30,0),ant=ps.at(I2.radius-90,0);const q=lugarPlano(est.x,est.z,[[ant.x,ant.z,est.x,est.z,4.5]],8,15,[[est.x,est.z,6.5]]);if(q)destinos.porto=q;}
  for(const m of (window.arcanoMinas||[])){if(!m.front||DEST_FIXO[m.id])continue;const q=lugarPlano(m.front[0],m.front[1],m.road?[[m.road[0],m.road[1],m.front[0],m.front[1],5]]:[],9,17,[[m.front[0],m.front[1],8]]);if(q)destinos[m.id]=q;}}
 for(const k in DEST_FIXO)destinos[k]=Object.assign({},DEST_FIXO[k]);
 const yMur={ymin:FY-1.5,ymax:ALTA.y1-.6},yDisco=NICHO.alto+NICHO.disco;
 for(const pt of PORTAIS){try{const a=pt.a*DEG,R1b=ALTA.r1[1],m0=P(R1b,a),ry=ryDe(Math.cos(a),Math.sin(a)),q=P(R1b+NICHO.cz,a);
  nicho(BT,m0.x,FY,m0.z,ry,false,yMur);
  const ida=criaCirculo(q.x,FY+yDisco,q.z,ry,pt.nome,'#8fe8ff',false,BT,true);
  {const w=P(R1b+.1,a);placaNome(BT,pt.nome,w.x,ALTA.y1+.44,w.z,ry,3.4);}
  const d=destinos[pt.id];let volta=null;
  if(d){const H=window.arcanoIslandHeight,c=Math.cos(d.ry),sn=Math.sin(d.ry),dW=(lx,lz)=>({x:d.x+lx*c+lz*sn,z:d.z-lx*sn+lz*c});let dy=-1e9;for(const [lx,lz] of [[0,0],[1.8,0],[-1.8,0],[0,1.8],[0,-1.8],[2,2],[-2,2],[2,-2],[-2,-2]]){const k=dW(lx,lz);dy=Math.max(dy,H(k.x,k.z));}
   dy-=.12;const mb=dW(0,-NICHO.cz);nicho(BT,mb.x,dy,mb.z,d.ry,true,null);volta=criaCirculo(d.x,dy+yDisco,d.z,d.ry,'Cidade Aurora','#c9a8ff',true,BT,true);
   {const k=dW(0,-NICHO.cz+.14);placaNome(BT,'Cidade Aurora',k.x,dy+NICHO.nasc+NICHO.hw+.95,k.z,d.ry,3.2);}
   (window.arcanoGroundOverrides=window.arcanoGroundOverrides||[]).push((x,z)=>{const dx=x-mb.x,dz=z-mb.z;if(dx*dx+dz*dz>40)return null;const h=nichoAltura(dx*c-dz*sn,dx*sn+dz*c);return h==null?null:dy+h;});chaoExtra.push({x:d.x,z:d.z,ry:d.ry,hw:CIRC_R*.75,hd:CIRC_R*.75,y:dy+yDisco});
   (window.arcanoNoGrass=window.arcanoNoGrass||[]).push((x,z)=>Math.hypot(x-d.x,z-d.z)<5.4);corredores.push({x1:d.x,z1:d.z,x2:mb.x,z2:mb.z,r:5});}
  ida.para=volta?volta.saida:null;ida.olhar=d?d.ry:0;circulos.push(ida);if(volta){volta.para=ida.saida;volta.olhar=ry;circulos.push(volta);}
  DADOS.portais.push({id:pt.id,nome:pt.nome,x:q.x,z:q.z,destino:d||null});DADOS.lugares.push({nome:'Portal · '+pt.nome,x:ida.saida.x,z:ida.saida.z});}catch(e){console.warn('[Cidade] portal',pt.id,e);}}
 for(const c of circulos)if(!c.para)console.warn('[Cidade] círculo de teleporte sem destino',c.nome);
 DADOS.circulos=circulos.map(c=>({x:+c.x.toFixed(3),y:+c.y.toFixed(3),z:+c.z.toFixed(3),r:c.r,ry:+c.ry.toFixed(4),nome:c.nome,para:c.para?[+c.para.x.toFixed(3),+c.para.z.toFixed(3)]:null,olhar:+(c.olhar||0).toFixed(4)}));
 {const g=BT.finish(Object.assign({},MATS,{nomes:nomesMat(NOMES),muralha:muralhaM,abobada:abobadaM,runa:M.rune}),'Cidade Aurora · túneis');raiz.add(g);}
 // teletransporte: parado no círculo por 1 s (ele acende aos poucos), clarão e chegada na frente do círculo do outro lado
 const clarao=document.createElement('div');clarao.style.cssText='position:fixed;inset:0;pointer-events:none;z-index:60;opacity:0;transition:opacity .25s;background:radial-gradient(circle at 50% 55%,rgba(240,250,255,.95),rgba(120,220,230,.85) 45%,rgba(60,40,120,.9))';document.body.appendChild(clarao);
 let espera=0,ultTP=performance.now();
 const chaoEm=(x,z)=>{let y=window.arcanoIslandHeight?window.arcanoIslandHeight(x,z):FY;for(const f of window.arcanoGroundOverrides||[]){const h=f(x,z);if(h!=null&&h>y)y=h;}return y;};
 setInterval(()=>{const pl=api.getGrassPlayer&&api.getGrassPlayer(),agora=performance.now(),dt=Math.min(.25,(agora-ultTP)/1000);ultTP=agora;if(!pl)return;const p=pl.position;
  for(const c of circulos){const d=Math.hypot(p.x-c.x,p.z-c.z),dentro=c.para&&d<c.r*.62&&Math.abs(p.y-c.y)<2.2&&agora>=espera;
   c.perto=clamp(1-(d-c.r)/6,0,1);c.carga=dentro?Math.min(1,c.carga+dt):Math.max(0,c.carga-dt*2);
   if(c.carga>=1){c.carga=0;espera=agora+2200;clarao.style.opacity='1';const alvo=c.para,hd=c.olhar;
    setTimeout(()=>{pl.position.set(alvo.x,chaoEm(alvo.x,alvo.z)+.15,alvo.z);if(pl.velocity&&pl.velocity.set)pl.velocity.set(0,0,0);
     if(pl.heading!==undefined)pl.heading=hd;pl.camHeading=hd;setTimeout(()=>{clarao.style.opacity='0';},180);},260);break;}}},50);
 // brilho: base fraca, acende perto e mais ainda carregando (coluna de luz)
 (function anim(now){requestAnimationFrame(anim);const t=now/1000;for(const c of circulos){const k=Math.max(c.perto*.65,c.carga>0?.65+.35*c.carga:0),u=c.mat.uniforms;u.uT.value=t*(1+1.5*c.carga);u.uK.value+=(k-u.uK.value)*.12;
   c.col.visible=c.carga>.01;if(c.col.visible){c.col.material.uniforms.uA.value=c.carga;c.col.material.uniforms.uT.value=t;c.col.scale.y=.35+.65*c.carga;c.col.position.y=c.y+1.8*c.col.scale.y;}}})(performance.now());
 window.arcanoCirculos=circulos;   // teste e exportação do Godot


 /* ===== câmera sempre vendo o personagem (site v77): ela se aproxima quando um prédio, o muro de um pátio ou um paredão
    fica entre ela e o personagem, e volta devagar quando o caminho abre (agua-v1226.js chama window.arcanoCameraColisao) ===== */
 {const CAMB=[],GR=new Map(),CEL=8,kc=(i,j)=>i*100003+j;
  const addCam=(x,z,ry,hw,hd,y0,y1)=>{const b={x,z,c:Math.cos(ry),s:Math.sin(ry),hw,hd,y0,y1};CAMB.push(b);const R=Math.hypot(hw,hd);
   for(let i=Math.floor((x-R)/CEL);i<=Math.floor((x+R)/CEL);i++)for(let j=Math.floor((z-R)/CEL);j<=Math.floor((z+R)/CEL);j++){const k=kc(i,j);let L=GR.get(k);if(!L){L=[];GR.set(k,L);}L.push(b);}};
  for(const l of lotes){if(l.cam)addCam(l.x,l.z,l.ry,l.cam.hw,l.cam.hd,l.cam.y0,l.cam.y1);
   if(l.camParedes){const c=Math.cos(l.ry),sn=Math.sin(l.ry);for(const [lx,lz,hw,hd,y0,y1] of l.camParedes)addCam(l.x+lx*c+lz*sn,l.z-lx*sn+lz*c,l.ry,hw,hd,y0,y1);}}
  // paredões do N1 e do N2 em pedaços retos (até o parapeito)
  {const R1b=ALTA.r1[1],R2b=ALTA.r2[1],Y1=ALTA.y1,Y2=window.arcanoCastleSite.y+.06,HW=ALTA.faixa;
   for(const [r,y0,y1] of [[R1b-.25,FY-1,Y1+.95],[R2b-.25,Y1-.5,Y2+.95]]){const n=Math.ceil(TAU*r/3);for(let i=0;i<n;i++){const a=(i+.5)/n*TAU,q=P(r,a);if(q.z>C.z&&Math.abs(q.x-C.x)<HW)continue;if(r>60&&PORTAIS.some(p=>Math.abs(dAng(a,p.a*DEG))*r<NICHO.hw+1.4))continue;addCam(q.x,q.z,ryDe(Math.cos(a),Math.sin(a)),TAU*r/n/2+.05,.3,y0,y1);}}}
  DADOS.camera=CAMB.map(b=>[+b.x.toFixed(3),+b.z.toFixed(3),+Math.atan2(b.s,b.c).toFixed(4),+b.hw.toFixed(3),+b.hd.toFixed(3),+b.y0.toFixed(3),+b.y1.toFixed(3)]);
  let limCam=1e9,tCam=performance.now();const vis=new Set();
  const corta=(F,Cp)=>{const dx=Cp.x-F.x,dy=Cp.y-F.y,dz=Cp.z-F.z;let tMin=1;vis.clear();
   const x0=Math.floor(Math.min(F.x,Cp.x)/CEL),x1=Math.floor(Math.max(F.x,Cp.x)/CEL),z0=Math.floor(Math.min(F.z,Cp.z)/CEL),z1=Math.floor(Math.max(F.z,Cp.z)/CEL);
   for(let i=x0;i<=x1;i++)for(let j=z0;j<=z1;j++){const L=GR.get(kc(i,j));if(!L)continue;for(const b of L){if(vis.has(b))continue;vis.add(b);
     const fx=F.x-b.x,fz=F.z-b.z,lx=fx*b.c-fz*b.s,lz=fx*b.s+fz*b.c,ddx=dx*b.c-dz*b.s,ddz=dx*b.s+dz*b.c;
     if(Math.abs(lx)<b.hw&&Math.abs(lz)<b.hd&&F.y>b.y0&&F.y<b.y1)continue;   // personagem dentro (cômodo): quem cuida é o arcanoCameraLimit
     let t0=0,t1=tMin;const sl=(p,d,lo,hi)=>{if(Math.abs(d)<1e-9)return p>=lo&&p<=hi;let a=(lo-p)/d,e=(hi-p)/d;if(a>e){const q=a;a=e;e=q;}if(a>t0)t0=a;if(e<t1)t1=e;return t0<=t1;};
     if(sl(lx,ddx,-b.hw,b.hw)&&sl(lz,ddz,-b.hd,b.hd)&&sl(F.y,dy,b.y0,b.y1)&&t0<tMin)tMin=t0;}}
   return tMin;};
  window.arcanoCameraColisao=(F,Cp)=>{const agora=performance.now(),dt=Math.min(.1,(agora-tCam)/1000);tCam=agora;
   const L=Math.hypot(Cp.x-F.x,Cp.y-F.y,Cp.z-F.z);if(L<.01)return false;const t=corta(F,Cp),alvo=t<1?Math.max(.7,t*L-.3):L;
   if(alvo<limCam)limCam=alvo;else limCam=Math.min(L,limCam+(alvo-limCam)*Math.min(1,dt*3.5)+dt*.5);
   if(limCam>=L-1e-3){limCam=Math.min(limCam,L);return false;}
   const k=limCam/L;Cp.set(F.x+(Cp.x-F.x)*k,F.y+(Cp.y-F.y)*k,F.z+(Cp.z-F.z)*k);return true;};
  window.arcanoCameraCaixas=CAMB;}

 /* ===== estátuas de heróis (site v77): guerreiro, paladino e arqueiro de mármore (estatua-heroi.js, o mesmo boneco do personagem,
    como a maga do chafariz); cada tipo é gerado uma vez e copiado em cada lugar (praças e pátios) ===== */
 {let mE=null;const matsE=()=>{if(mE)return mE;const t=marmoreTex({S:MOBILE?512:1024,fundo:[40,24,90],veio:[30,14,58],veios:5,finos:12,dir:1.1,seed:91});
   mE={marmore:new T.MeshStandardMaterial({map:t.map,roughness:.36,metalness:0,emissive:new T.Color('#1c1a17'),side:T.DoubleSide}),ouro:M.gold};mE.marmore.name='Mármore das estátuas da cidade';return mE;};
  const feitas={};let pronta=null;
  const gera=()=>pronta||(pronta=(async()=>{try{
    const [mod,{GLTFLoader},BGU]=await Promise.all([import('./estatua-heroi.js?v=1'),import('https://cdn.jsdelivr.net/npm/three@0.152.2/examples/jsm/loaders/GLTFLoader.js'),import('https://cdn.jsdelivr.net/npm/three@0.152.2/examples/jsm/utils/BufferGeometryUtils.js')]);
    for(const e of ESTATUAS){if(!feitas[e.tipo])feitas[e.tipo]=(await mod.gerar(T,GLTFLoader,BGU,{tipo:e.tipo,mats:matsE()})).grupo;
     const g=feitas[e.tipo].clone();g.name='Cidade Aurora · estátua · '+e.tipo;g.position.set(e.x,e.y,e.z);g.rotation.y=e.ry;g.scale.setScalar(e.esc);
     g.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;o.name='Cidade Aurora · estátua · '+e.tipo+' · '+(o.name.endsWith('ouro')?'ouro':'marmore');}});raiz.add(g);
     detalhes.push({g,c:g.position.clone().add(new T.Vector3(0,1.4*e.esc,0)),r:12*e.esc});}   // somem de longe, como os detalhes
    if(window.arcanoCidade)window.arcanoCidade.estatuas=ESTATUAS.length;return true;
   }catch(err){console.warn('[Cidade] estátuas',err);pronta=null;return false;}})());
  window.arcanoEstatuasCidade=gera;   // a exportação do Godot espera por elas
  (function vigia(){const pl=api.getGrassPlayer&&api.getGrassPlayer(),cam=api.getMainCamera&&api.getMainCamera(),pp=pl||cam;
   if(pp&&Math.hypot(pp.position.x-C.x,pp.position.z-C.z)<320)setTimeout(gera,1500);else setTimeout(vigia,2000);})();}

 /* ===== culling dos interiores: só perto (ou dentro) ===== */
 const camP=new T.Vector3();
 setInterval(()=>{const cam=api.getMainCamera&&api.getMainCamera();if(!cam)return;camP.copy(cam.position);
  for(const s of salas){const dd=Math.hypot(camP.x-s.x,camP.z-s.z);const v=dd<s.R+16&&camP.y<FY+40;if(s.merged.visible!==v)s.merged.visible=v;}
  // site v134: iam só até 38 m no celular e surgiam de repente na frente do jogador; agora só trocam quando já têm ~1 pixel, e com folga
  const LIM=MOBILE?115:170;for(const q of detalhes){const v=camP.distanceTo(q.c)-q.r<LIM*(q.g.visible?1.12:1);if(q.g.visible!==v)q.g.visible=v;}},250);

 window.arcanoCidade={raiz,dados:DADOS,salas,lotes,zonasTP,corredores,portasInst,chaoExtra,obst:{c0:obst0.c,b0:obst0.b,c1:OB?OB.C.length:0,b1:OB?OB.B.length:0}};
 if(window.arcanoMinimapaCidade)window.arcanoMinimapaCidade();   // minimapa (se já estava pronto antes da cidade)
}

/* ---------- Materiais da cidade (cor por vértice: uma textura clara tingida por prédio) ---------- */
function materiais(M,AT){
 const mat=o=>new T.MeshStandardMaterial(Object.assign({roughness:1,metalness:0},o));
 const tex=(t,sc,extra)=>mat(Object.assign({map:t.map,bumpMap:t.bump,bumpScale:sc==null?.7:sc},extra||{}));
 const S=MOBILE?256:512,C={};
 if(AT){
  // site v75: a cidade estava esbranquiçada — reboco quente, pedra com blocos de tons variados e junta escura pintada
  C.reboco=tex(AT.plaster({hue:36,sat:24,l:84,seed:301,size:S,cracks:6}),.5,{vertexColors:true});
  // site v77: pedra lavrada calma (blocos grandes de calcário, junta fina) no lugar dos bloquinhos coloridos; mármore escuro nos paredões;
  // pedra rústica (quartel, armaria, ferreiro, treino) e tijolo (casas e chaminés) para variar
  {const t=marmoreTex({S:MOBILE?256:512,fundo:[38,16,79],veio:[34,12,60],veios:2,finos:7,nuvens:55,varTom:8,seed:302,blocos:[4,2],jw:1.5,varBloco:7,junta:'rgba(112,100,88,.45)',alfaVeio:.3});
   C.pedra=mat({map:t.map,bumpMap:t.bump,bumpScale:.55,roughness:.85,vertexColors:true});C.guia=mat({map:t.map,bumpMap:t.bump,bumpScale:.45,roughness:.85,vertexColors:true,side:T.DoubleSide});}
  {const t=marmoreTex({S:MOBILE?512:1024,fundo:[208,8,34],veio:[205,8,82],veios:8,finos:22,nuvens:80,varTom:11,dir:.6,seed:771,claros:4,claro:[42,30,62],alfaVeio:.5,blocos:[2,1],jw:1.1,varBloco:4,junta:'rgba(22,24,28,.5)'});
   C.marmore=mat({map:t.map,bumpMap:t.bump,bumpScale:.25,roughness:.3,vertexColors:true});C.marmore.name='Mármore escuro da cidade';}
  C.rustica=tex(AT.cobble({style:'rubble',hue:30,sat:10,l0:42,l1:64,n:6,seed:773,size:S,moss:.15}),.7,{vertexColors:true});
  C.tijolo=tex(tijoloTex(S,774),.6,{vertexColors:true});
  C.madeira=tex(AT.wood({hue:30,light:62,sat:18,seed:303,limpa:true,size:S}),.6,{vertexColors:true});
  const sh=AT.shingles({hue:20,sat:8,l0:50,l1:74,seed:304,size:S});C.telha=tex(sh,.9,{vertexColors:true,side:T.DoubleSide});C.telhaC=tex(telhaCanalTex(S,306),.9,{vertexColors:true,side:T.DoubleSide});C.telhaC.name='Telha capa-canal da cidade';C.telha.name='Telha de escama da cidade';
  C.rua=tex(AT.cobble({hue:32,sat:11,l0:40,l1:60,seed:305,n:9,style:'setts',moss:.35,size:S}),.8,{polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3});
  C.praca=tex(AT.cobble({hue:36,sat:9,l0:50,l1:68,seed:306,n:5,style:'flag',moss:.25,size:S}),.6,{polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4});
 if(NOVO){const px=MOBILE?512:1024;   // seixos arredondados e paredão de pedra clara no lugar do mármore quase preto
   {const t=seixoTex(px/2,811,9,[38,30,66]);C.rua.map=t.map;C.rua.bumpMap=t.bump;C.rua.bumpScale=.8;}{const t=seixoTex(px/2,812,6,[40,30,74]);C.praca.map=t.map;C.praca.bumpMap=t.bump;C.praca.bumpScale=.7;}
   {const t=marmoreTex({S:px/2,fundo:[36,13,71],veio:[30,10,57],veios:2,finos:8,nuvens:60,varTom:10,seed:771,blocos:[4,3],jw:2,varBloco:11,junta:'rgba(104,96,88,.6)',alfaVeio:.3});C.marmore.map=t.map;C.marmore.bumpMap=t.bump;C.marmore.bumpScale=.7;C.marmore.roughness=.95;}
   {const t=AT.shingles({hue:24,sat:9,l0:66,l1:92,seed:304,size:S});C.telha.map=t.map;C.telha.bumpMap=t.bump;C.telhaC.color.set('#fff').multiplyScalar(1.25);}}
 }else{for(const k of ['reboco','pedra','madeira','telha','telhaC'])C[k]=mat({color:'#ffffff',vertexColors:true});C.rua=mat({color:'#7a7064'});C.praca=mat({color:'#b8ad9c'});C.guia=mat({color:'#ffffff',vertexColors:true,side:T.DoubleSide});C.marmore=mat({color:'#565c62',vertexColors:true});C.rustica=mat({color:'#a89a88',vertexColors:true});C.tijolo=mat({color:'#a8563e',vertexColors:true});}
 C.folhas=mat({vertexColors:true,side:T.DoubleSide});C.folhas.name='Folhas da cidade';
 C.telha.userData.roofT=.16;C.telhaC.userData.roofT=.16;
 C.liso=mat({vertexColors:true});
 // areia do pátio/sala de treino
 C.areia=mat({color:'#d9c49a',map:canvasTex(256,256,(g,w,h)=>{g.fillStyle='#d9c49a';g.fillRect(0,0,w,h);const R=mkRng(31);for(let i=0;i<2600;i++){g.fillStyle=`hsla(${36+R()*10},${30+R()*20}%,${58+R()*24}%,.55)`;g.fillRect(R()*w,R()*h,1+R()*2,1+R()*2);}})});
 // toldo listrado (as listas claras ficam brancas; a cor vem do prédio)
 C.toldo=mat({vertexColors:true,side:T.DoubleSide,map:canvasTex(128,64,(g,w,h)=>{for(let i=0;i<8;i++){g.fillStyle=i%2?'#f4efe6':'#c8c8c8';g.fillRect(i*w/8,0,w/8,h);}g.fillStyle='rgba(0,0,0,.18)';g.fillRect(0,h-6,w,6);})});
 // porta: tábuas com dobradiças e argola (esquerda simples, direita almofadada), tingida pela madeira do prédio
 C.porta=mat({vertexColors:true,map:canvasTex(256,256,(g,w,h)=>{const R=mkRng(77);
  for(const [x0,el] of [[0,false],[128,true]]){g.fillStyle='#b89a7c';g.fillRect(x0,0,128,h);
   if(!el){for(let i=0;i<5;i++){g.fillStyle=`hsl(28,${20+R()*10}%,${60+R()*12}%)`;g.fillRect(x0+i*25.6+1,0,24,h);}g.fillStyle='#3a3530';for(const y of [36,h-40]){g.fillRect(x0+6,y,70,9);g.beginPath();g.arc(x0+76,y+4,6,0,TAU);g.fill();}}
   else{g.fillStyle='#a88a6c';for(const [px,py,pw2,ph2] of [[14,14,44,96],[70,14,44,96],[14,130,44,110],[70,130,44,110]]){g.fillRect(x0+px,py,pw2,ph2);g.strokeStyle='rgba(60,40,20,.5)';g.lineWidth=3;g.strokeRect(x0+px+3,py+3,pw2-6,ph2-6);}}
   g.fillStyle='#d9b35a';g.beginPath();g.arc(x0+104,h*.52,7,0,TAU);g.fill();g.strokeStyle='#2a2520';g.lineWidth=3;g.beginPath();g.arc(x0+104,h*.57,9,0,PI);g.stroke();}})});
 // placas: ícones num atlas 6×4 (taverna, armas, ferreiro, poções, livraria, hotel, treino, túnel; Cidade Alta: templo, academia, guilda, banco,
 // observatório, termas, quartel, estábulos, alfaiate, joias, padaria, encantos, mapas, chá); no celular, metade da resolução
 C.placa=mat({map:canvasTex(MOBILE?768:1536,MOBILE?512:1024,(g,w,h)=>{const cw=w/6,chh=h/4,k0=cw/256;
  const nomes=['TAVERNA','ARMAS','FERREIRO','POÇÕES','LIVRARIA','HOTEL','TREINO','TÚNEL','TEMPLO','ACADEMIA','GUILDA','BANCO','OBSERVATÓRIO','TERMAS','QUARTEL','ESTÁBULOS','ALFAIATE','JOIAS','PADARIA','ENCANTOS','MAPAS','CHÁ','',''];
  for(let k=0;k<24;k++){const x=(k%6)*cw,y=Math.floor(k/6)*chh;g.save();g.translate(x,y);g.scale(k0,k0);g.fillStyle='#6b4a2e';g.fillRect(0,0,256,256);g.strokeStyle='#d9b35a';g.lineWidth=10;g.strokeRect(10,10,236,236);
   g.fillStyle='#2e1f14';g.fillRect(22,22,212,212);icone(g,k,128,110);
   let fs=30;g.font='bold '+fs+'px Georgia,serif';while(g.measureText(nomes[k]).width>204&&fs>16){fs-=2;g.font='bold '+fs+'px Georgia,serif';}g.fillStyle='#f3e2b8';g.textAlign='center';g.fillText(nomes[k],128,216);g.restore();}},true,true)});
 return C;
}
function veuTex(){return canvasTex(256,256,(g,w,h)=>{const gr=g.createRadialGradient(w/2,h/2,4,w/2,h/2,w/2);gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(.3,'rgba(150,240,255,.9)');gr.addColorStop(.7,'rgba(120,80,255,.6)');gr.addColorStop(1,'rgba(40,20,90,.15)');g.fillStyle=gr;g.fillRect(0,0,w,h);
 g.globalCompositeOperation='lighter';for(let k=0;k<6;k++){g.strokeStyle='rgba('+(170+k*12)+',230,255,.28)';g.lineWidth=6;g.beginPath();for(let a=0;a<TAU*2.2;a+=.08){const r=6+a*13+k*3,x=w/2+Math.cos(a+k)*r,y=h/2+Math.sin(a+k)*r;a?g.lineTo(x,y):g.moveTo(x,y);}g.stroke();}},true,true);}
// placas com nome: 16 linhas de 64 px (túneis, portais)
function nomesMat(L){const tx=canvasTex(1024,1024,(g,w,h)=>{const rh=h/16;for(let i=0;i<16;i++){const y=i*rh;g.fillStyle='#3a2a1c';g.fillRect(0,y,w,rh);g.strokeStyle='#d9b35a';g.lineWidth=5;g.strokeRect(4,y+4,w-8,rh-8);
  if(L[i]){let fs=40;g.textAlign='center';g.textBaseline='middle';while(fs>18){g.font='bold '+fs+'px Georgia,serif';if(g.measureText(L[i]).width<w-48)break;fs-=2;}g.fillStyle='#f3e2b8';g.fillText(L[i],w/2,y+rh/2+2);}}},true,true);
 return new T.MeshStandardMaterial({map:tx,roughness:.9,name:'Placas de nome da cidade'});}
// ---------- plantas (site v77): folha recortada, cacho de glicínia, flor de 5 pétalas, vaso torneado e tufo de folhas ----------
function folhaGeo(){const s=new T.Shape(),P=[[0,-.8],[-.45,-1],[-.95,-.45],[-.7,.05],[-.8,.45],[0,1],[.8,.45],[.7,.05],[.95,-.45],[.45,-1]];s.moveTo(P[0][0],P[0][1]);for(let i=1;i<P.length;i++)s.lineTo(P[i][0],P[i][1]);
 const g=new T.ShapeGeometry(s,1),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i);p.setZ(i,.24*Math.abs(x)+.1*y*Math.abs(y));}g.deleteAttribute('uv');g.computeVertexNormals();return g;}
function cachoGeo(){return new T.LatheGeometry([[0,0],[.55,-.08],[.34,-.26],[.6,-.42],[.3,-.62],[.42,-.78],[0,-1]].map(q=>new T.Vector2(q[0],q[1])),5);}
function florGeo(){const s=new T.Shape(),n=10;for(let i=0;i<n;i++){const a=i/n*TAU+PI/2,r=i%2?.4:1;const x=Math.cos(a)*r,y=Math.sin(a)*r;i?s.lineTo(x,y):s.moveTo(x,y);}
 const g=new T.ShapeGeometry(s,1);g.rotateX(-PI/2);const p=g.attributes.position;for(let i=0;i<p.count;i++)p.setY(i,.2*Math.hypot(p.getX(i),p.getZ(i)));g.deleteAttribute('uv');g.computeVertexNormals();return g;}
function vasoGeo(){return new T.LatheGeometry([[0,0],[.17,0],[.25,.22],[.2,.4],[.24,.44],[.18,.46],[0,.45]].map(q=>new T.Vector2(q[0],q[1])),8);}
function tufoGeo(){const R=mkRng(808),F=folhaGeo(),P=[],N=[],add=(g)=>{const q=g.index?g.toNonIndexed():g;q.computeVertexNormals();const a=q.attributes.position,b=q.attributes.normal;for(let i=0;i<a.count;i++){P.push(a.getX(i),a.getY(i),a.getZ(i));N.push(b.getX(i),b.getY(i),b.getZ(i));}};
 {const c=new T.IcosahedronGeometry(.62,0);c.scale(1,.8,1);c.translate(0,.5,0);add(c);}
 for(let i=0;i<9;i++){const a=i/9*TAU+R()*.4,up=i%3===0,g=F.clone();g.scale(.34,.34,.34);g.rotateZ((R()-.5)*.8);g.rotateX(up?-.25:.6+R()*.5);g.rotateY(PI/2-a);g.translate(Math.cos(a)*(up?.25:.55),up?1.0:.45+R()*.3,Math.sin(a)*(up?.25:.55));add(g);}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));return g;}
// telha de barro capa-canal (site v79): colunas alternando capa (convexa, por cima) e canal (côncava), fiadas com a sombra da
// telha de cima, cada telha num tom e um pouco de musgo; o relevo sobe na capa e desce no canal (repete sem emenda)
// calçamento de seixos: cada pedra é a região mais perto do seu centro, com borda redonda, luz no topo e junta clara de areia
function seixoTex(S,seed,n,[H,Sa,L]){const R=mkRng(seed),pt=[];for(let j=0;j<n;j++)for(let i=0;i<n;i++)pt.push([(i+.5+(R()-.5)*.72+(j%2)*.3)/n,(j+.5+(R()-.5)*.62)/n,R(),R()]);
 const c=document.createElement('canvas'),b=document.createElement('canvas');c.width=c.height=b.width=b.height=S;const g=c.getContext('2d'),h=b.getContext('2d'),I=g.createImageData(S,S),J=h.createImageData(S,S),cs=pt.map(p=>{const s=new T.Color();s.setHSL(((H+(p[2]-.5)*26+(p[3]<.18?170:0))%360)/360,Sa/100*(.5+p[3]*.7)*(p[3]<.18?.35:1),Math.min(.94,L/100*(.86+p[2]*.26)),T.SRGBColorSpace);const o={};s.getRGB(o,T.SRGBColorSpace);return [o.r*255,o.g*255,o.b*255];});
 const areia=[214,196,158];for(let y=0;y<S;y++)for(let x=0;x<S;x++){const u=x/S,v=y/S;let d1=9,d2=9,k=0,vx=0,vy=0;const ci=Math.floor(u*n),cj=Math.floor(v*n);for(let jj=cj-2;jj<=cj+2;jj++)for(let ii=ci-2;ii<=ci+2;ii++){const id=((jj%n+n)%n)*n+((ii%n+n)%n),p=pt[id],dx=u-p[0]-Math.floor(ii/n),dy=v-p[1]-Math.floor(jj/n),d=Math.hypot(dx,dy)*n;if(d<d1){d2=d1;d1=d;k=id;vx=dx*n;vy=dy*n;}else if(d<d2)d2=d;}
  const e=d2-d1+.05*Math.sin(u*S*.11+v*S*.07),t=Math.max(0,Math.min(1,(e-.10)/.09)),dome=Math.max(0,1-d1*d1*1.5),luz=.80+.26*dome-.16*(vx+vy)*(1-dome),m=cs[k],o=(y*S+x)*4,ru=(R()-.5)*7,bo=e<.2&&e>.09?.84:1;
  for(let z=0;z<3;z++)I.data[o+z]=areia[z]*(.86)*(1-t)+(m[z]*luz*bo+ru)*t;I.data[o+3]=255;const al=t*(120+110*dome);J.data[o]=J.data[o+1]=J.data[o+2]=al;J.data[o+3]=255;}
 g.putImageData(I,0,0);h.putImageData(J,0,0);const map=new T.CanvasTexture(c),bump=new T.CanvasTexture(b);map.wrapS=map.wrapT=bump.wrapS=bump.wrapT=T.RepeatWrapping;map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;return {map,bump};}
function telhaCanalTex(S,seed){const R=mkRng(seed),c=document.createElement('canvas'),b=document.createElement('canvas');c.width=c.height=b.width=b.height=S;
 const g=c.getContext('2d'),h=b.getContext('2d'),k=S/512,NC=10,NR=8,cw=S/NC,rh=S/NR;
 g.fillStyle='#8a7a6c';g.fillRect(0,0,S,S);h.fillStyle='#404040';h.fillRect(0,0,S,S);
 for(let col=0;col<NC;col++){const capa=col%2===0,x0=col*cw;
  for(let r=0;r<NR;r++){const y0=r*rh+(capa?0:rh*.5),L=(capa?76:62)+(R()-.5)*12,H=20+(R()-.5)*14,Sa=10+R()*8,musgo=R()<.12,mx=R(),ma=.22+R()*.2;
   for(const yy of [y0,y0-S]){
    const gr=g.createLinearGradient(x0,0,x0+cw,0);
    if(capa){gr.addColorStop(0,'hsl('+H+','+Sa+'%,'+(L-26)+'%)');gr.addColorStop(.35,'hsl('+H+','+Sa+'%,'+(L+6)+'%)');gr.addColorStop(.6,'hsl('+H+','+Sa+'%,'+L+'%)');gr.addColorStop(1,'hsl('+H+','+Sa+'%,'+(L-30)+'%)');}
    else{gr.addColorStop(0,'hsl('+H+','+Sa+'%,'+(L-6)+'%)');gr.addColorStop(.5,'hsl('+H+','+Sa+'%,'+(L-20)+'%)');gr.addColorStop(.62,'hsl('+H+','+Sa+'%,'+(L-8)+'%)');gr.addColorStop(1,'hsl('+H+','+Sa+'%,'+(L-4)+'%)');}
    g.fillStyle=gr;g.fillRect(x0,yy,cw,rh+2);
    const gs=g.createLinearGradient(0,yy+rh-7*k,0,yy+rh+5*k);gs.addColorStop(0,'rgba(30,18,12,0)');gs.addColorStop(.55,'rgba(30,18,12,.55)');gs.addColorStop(1,'rgba(30,18,12,0)');g.fillStyle=gs;g.fillRect(x0,yy+rh-7*k,cw,12*k);
    g.fillStyle='rgba(255,236,214,.18)';g.fillRect(x0+cw*.2,yy+2*k,cw*.5,2*k);
    if(musgo){g.fillStyle='rgba(90,120,60,'+ma+')';g.beginPath();g.ellipse(x0+cw*(.3+mx*.4),yy+rh*.85,cw*.25,rh*.12,0,0,6.3);g.fill();}
    const hb=h.createLinearGradient(x0,0,x0+cw,0);if(capa){hb.addColorStop(0,'#303030');hb.addColorStop(.45,'#e0e0e0');hb.addColorStop(1,'#303030');}else{hb.addColorStop(0,'#808080');hb.addColorStop(.5,'#202020');hb.addColorStop(1,'#808080');}
    h.fillStyle=hb;h.fillRect(x0,yy,cw,rh);h.fillStyle='#101010';h.fillRect(x0,yy+rh-3*k,cw,3*k);}}}
 g.fillStyle='rgba(30,20,16,.5)';for(let col=0;col<=NC;col++)g.fillRect(col*cw-k,0,2*k,S);
 for(let i=0;i<S*2;i++){g.fillStyle=R()<.5?'rgba(40,25,20,'+(.1*R())+')':'rgba(255,240,220,'+(.08*R())+')';g.fillRect(R()*S,R()*S,1.5*k,1.5*k);}
 const map=new T.CanvasTexture(c),bump=new T.CanvasTexture(b);map.wrapS=map.wrapT=bump.wrapS=bump.wrapT=T.RepeatWrapping;map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;return {map,bump};}
// mármore (o mesmo gerador do castelo-anime.js): fundo em nuvens, veios com halo, blocos opcionais com junta e relevo
function marmoreTex(o){
 const S=o.S||512,c=document.createElement('canvas');c.width=c.height=S;const g=c.getContext('2d');
 let sd=o.seed||7;const R=()=>{sd=(sd*1664525+1013904223)>>>0;return sd/4294967296;};
 const F=o.fundo,cor=(a,dl=0,al=1)=>`hsla(${a[0]},${a[1]}%,${Math.max(0,Math.min(100,a[2]+dl))}%,${al})`,k5=S/512;
 const wrap=(ctx,f,m=0)=>{for(const ox of [0,-S,S])for(const oy of [0,-S,S]){ctx.save();ctx.translate(ox+m,oy+m);f(ctx);ctx.restore();}};
 g.fillStyle=cor(F);g.fillRect(0,0,S,S);
 for(let i=0;i<(o.nuvens||60);i++){const x=R()*S,y=R()*S,r=S*(.08+R()*.3),d=(R()-.5)*(o.varTom||9),a=.3+R()*.35;
  wrap(g,ctx=>{const gr=ctx.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,cor(F,d,a));gr.addColorStop(1,cor(F,d,0));ctx.fillStyle=gr;ctx.fillRect(x-r,y-r,2*r,2*r);});}
 // veios numa camada à parte (com margem), depois borrados de leve: halo largo e núcleo nítido
 const M_=Math.ceil(24*k5),V=document.createElement('canvas');V.width=V.height=S+2*M_;const v=V.getContext('2d');v.lineCap=v.lineJoin='round';
 const dir=o.dir!=null?o.dir:R()*3.14;
 const veio=(cs,w0,len,passo,curva,ramos)=>{let x=R()*S,y=R()*S,ang=dir+(R()-.5)*.9;const p0=R()*6.28,pts=[[x,y]];
  for(let k=0;k<len;k++){ang+=(R()-.5)*curva+Math.sin(dir-ang)*.05;x+=Math.cos(ang)*passo;y+=Math.sin(ang)*passo;pts.push([x,y]);}
  const larg=k=>w0*(.2+.8*Math.sin(Math.PI*k/len))*(.65+.35*Math.abs(Math.sin(k*.29+p0)));
  wrap(v,ctx=>{ctx.strokeStyle=cs;for(let k=1;k<pts.length;k++){ctx.lineWidth=larg(k);ctx.beginPath();ctx.moveTo(pts[k-1][0],pts[k-1][1]);ctx.lineTo(pts[k][0],pts[k][1]);ctx.stroke();}},M_);
  for(let b=0;b<ramos;b++){const i0=1+Math.floor(R()*(pts.length-2));let bx=pts[i0][0],by=pts[i0][1],ba=ang+(R()<.5?-1:1)*(.4+R()*.6);const q=[[bx,by]],n=Math.floor(len*(.15+R()*.25));
   for(let k=0;k<n;k++){ba+=(R()-.5)*curva*1.6;bx+=Math.cos(ba)*passo*.8;by+=Math.sin(ba)*passo*.8;q.push([bx,by]);}
   wrap(v,ctx=>{ctx.strokeStyle=cs;for(let k=1;k<q.length;k++){ctx.lineWidth=larg(i0)*.45*(1-k/q.length);ctx.beginPath();ctx.moveTo(q[k-1][0],q[k-1][1]);ctx.lineTo(q[k][0],q[k][1]);ctx.stroke();}},M_);}};
 // cada camada é desenhada opaca (sem contas onde os trechos se sobrepõem) e entra com a transparência dela
 const camada=(f,alfa,halo)=>{v.clearRect(0,0,V.width,V.height);f();
  g.save();if(halo){g.filter=`blur(${(7*k5).toFixed(1)}px)`;g.globalAlpha=alfa*halo;g.drawImage(V,-M_,-M_);}g.filter=`blur(${(.7*k5).toFixed(2)}px)`;g.globalAlpha=alfa;g.drawImage(V,-M_,-M_);g.restore();};
 camada(()=>{for(let i=0;i<(o.veios||6);i++)veio(cor(o.veio,(R()-.5)*12),(2.2+R()*3)*k5,Math.floor(55+R()*45),S/55,.22,3);},o.alfaVeio||.62,.6);
 camada(()=>{for(let i=0;i<(o.finos||16);i++)veio(cor(o.veio,6+(R()-.5)*10),(.7+R()*1.1)*k5,Math.floor(18+R()*30),S/70,.4,1);},(o.alfaVeio||.62)*.6,0);
 if(o.claros)camada(()=>{for(let i=0;i<o.claros;i++)veio(cor(o.claro||[40,20,94],(R()-.5)*6),(1.2+R()*2.4)*k5,Math.floor(35+R()*45),S/60,.3,2);},.72,.45);
 let bump=null;
 if(o.blocos){const [lin,col]=o.blocos,bh=S/lin,bw=S/col,jw=(o.jw||2)*S/512,bc=document.createElement('canvas');bc.width=bc.height=S;const bg=bc.getContext('2d');
  bg.fillStyle='#8a8a8a';bg.fillRect(0,0,S,S);
  for(let r=0;r<lin;r++){const off=(r%2)*bw/2,y=r*bh;for(let k=-1;k<=col;k++){const x=k*bw+off,d=(R()-.5)*(o.varBloco||6);
    g.fillStyle=d>0?`rgba(255,255,255,${d/45})`:`rgba(0,0,0,${-d/45})`;g.fillRect(x,y,bw,bh);}}
  const juntas=(ctx,cs,w)=>{ctx.strokeStyle=cs;ctx.lineWidth=w;ctx.beginPath();
   for(let r=0;r<=lin;r++){ctx.moveTo(0,r*bh);ctx.lineTo(S,r*bh);}
   for(let r=0;r<lin;r++){const off=(r%2)*bw/2;for(let k=0;k<=col;k++){const x=k*bw+off;ctx.moveTo(x,r*bh);ctx.lineTo(x,(r+1)*bh);}}ctx.stroke();};
  juntas(g,o.junta||'rgba(105,98,92,.45)',jw);g.translate(0,jw);juntas(g,'rgba(255,255,255,.18)',jw*.6);g.setTransform(1,0,0,1,0,0);
  juntas(bg,'#2a2a2a',jw*1.6);
  bump=new T.CanvasTexture(bc);bump.wrapS=bump.wrapT=T.RepeatWrapping;}
 const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return {map:t,bump};
}
// tijolo (site v77): fiadas em amarração, cada tijolo num tom de barro, junta clara; repete sem emenda
function tijoloTex(S,seed,o){o=o||{};const R=mkRng(seed),c=document.createElement('canvas'),b=document.createElement('canvas');c.width=c.height=b.width=b.height=S;
 const g=c.getContext('2d'),h=b.getContext('2d'),k=S/512,lin=o.lin||22,col=o.col||5,bh=S/lin,bw=S/col,jw=Math.max(2,2.6*k);
 g.fillStyle=o.junta||'#cdbfa6';g.fillRect(0,0,S,S);h.fillStyle='#303030';h.fillRect(0,0,S,S);
 const PAL=o.pal||[[12,50,40],[16,46,44],[8,44,36],[20,38,48],[14,30,33],[24,34,54],[10,52,46]];
 for(let r=0;r<lin;r++){const off=(r%2)*bw/2,y=r*bh;for(let q=0;q<col;q++){const p=PAL[Math.floor(R()*PAL.length)],H=p[0]+(R()-.5)*6,L=p[2]+(R()-.5)*10,qm=R(),x0=q*bw+off;
   for(const x of x0+bw>S?[x0,x0-S]:[x0]){g.fillStyle='hsl('+H+','+p[1]+'%,'+L+'%)';g.fillRect(x+jw/2,y+jw/2,bw-jw,bh-jw);
    const gr=g.createLinearGradient(x,0,x+bw,0);gr.addColorStop(0,'rgba(50,22,12,'+(.1+qm*.12)+')');gr.addColorStop(.25,'rgba(50,22,12,0)');gr.addColorStop(.75,'rgba(50,22,12,0)');gr.addColorStop(1,'rgba(50,22,12,'+(.08+qm*.1)+')');g.fillStyle=gr;g.fillRect(x+jw/2,y+jw/2,bw-jw,bh-jw);
    g.fillStyle='rgba(255,236,212,.14)';g.fillRect(x+jw/2,y+jw/2,bw-jw,Math.max(1,1.3*k));
    h.fillStyle='#bcbcbc';h.fillRect(x+jw/2,y+jw/2,bw-jw,bh-jw);}}}
 for(let i=0;i<S*3;i++){g.fillStyle=R()<.5?'rgba(30,15,10,'+(.12*R())+')':'rgba(255,240,220,'+(.1*R())+')';g.fillRect(R()*S,R()*S,1.4*k,1.4*k);}
 const map=new T.CanvasTexture(c),bump=new T.CanvasTexture(b);map.wrapS=map.wrapT=bump.wrapS=bump.wrapT=T.RepeatWrapping;map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;return {map,bump};}
/* Pedra lavrada da cidade (site v75): fiadas de alturas variadas, blocos de tamanhos variados e cada um num tom (areia, cinza,
   azulado, rosado, ocre, musgo), mancha e pinceladas dentro, junta escura com sombra pintada (AO), luz no topo, musgo e rachaduras.
   Cada bloco tem a sua semente (o pedaço que passa da borda é desenhado igual do outro lado: repete sem emenda). */
function pedraCidade(S,seed,o){o=o||{};const R=mkRng(seed),k=S/512,cm=document.createElement('canvas'),ch=document.createElement('canvas');cm.width=cm.height=ch.width=ch.height=S;
 const g=cm.getContext('2d'),h=ch.getContext('2d');g.fillStyle=o.junta||'#4a3d35';g.fillRect(0,0,S,S);h.fillStyle='#3c3c3c';h.fillRect(0,0,S,S);
 const PAL=o.pal||[[34,20,64],[30,9,60],[212,7,60],[20,13,62],[40,22,60],[78,11,55],[28,13,68],[205,6,64],[36,12,56]];
 const rr=(c,x,y,w,hh,r)=>{r=Math.max(0,Math.min(r,w/2,hh/2));c.beginPath();c.moveTo(x+r,y);c.lineTo(x+w-r,y);c.quadraticCurveTo(x+w,y,x+w,y+r);c.lineTo(x+w,y+hh-r);c.quadraticCurveTo(x+w,y+hh,x+w-r,y+hh);c.lineTo(x+r,y+hh);c.quadraticCurveTo(x,y+hh,x,y+hh-r);c.lineTo(x,y+r);c.quadraticCurveTo(x,y,x+r,y);c.closePath();};
 const bloco=(x,y,w,hh,sb)=>{const Rb=mkRng(sb),m=2.4*k,bx=x+m+(Rb()-.5)*2*k,by=y+m+(Rb()-.5)*2*k,bw=w-2*m-(Rb()*1.5*k),bh=hh-2*m-(Rb()*1.5*k),rad=Math.min(bw,bh)*(.1+Rb()*.12);
  const p=PAL[Math.floor(Rb()*PAL.length)],H=p[0]+(Rb()-.5)*8,Sa=Math.max(0,p[1]+(Rb()-.5)*8),L=p[2]+(Rb()-.5)*12;
  const gr=g.createLinearGradient(0,by,0,by+bh);gr.addColorStop(0,'hsl('+H+','+Sa+'%,'+(L+8)+'%)');gr.addColorStop(.5,'hsl('+H+','+Sa+'%,'+L+'%)');gr.addColorStop(1,'hsl('+(H+4)+','+(Sa+5)+'%,'+(L-11)+'%)');
  g.fillStyle=gr;rr(g,bx,by,bw,bh,rad);g.fill();g.save();rr(g,bx,by,bw,bh,rad);g.clip();
  for(let i=0;i<3;i++){const mx=bx+Rb()*bw,my=by+Rb()*bh,mr=Math.max(bw,bh)*(.2+Rb()*.3),c=Rb()<.5?'255,240,214':'70,52,44',a=.06+Rb()*.09,g2=g.createRadialGradient(mx,my,0,mx,my,mr);g2.addColorStop(0,'rgba('+c+','+a+')');g2.addColorStop(1,'rgba('+c+',0)');g.fillStyle=g2;g.fillRect(mx-mr,my-mr,mr*2,mr*2);}
  for(let i=0,n=bw*bh/(230*k*k);i<n;i++){const px=bx+Rb()*bw,py=by+Rb()*bh,len=(4+Rb()*14)*k,ang=-.3+Rb()*.6;g.strokeStyle=Rb()<.5?'rgba(255,246,226,'+(.04+Rb()*.08)+')':'rgba(64,46,44,'+(.05+Rb()*.09)+')';g.lineWidth=(1+Rb()*2.2)*k;g.beginPath();g.moveTo(px,py);g.lineTo(px+Math.cos(ang)*len,py+Math.sin(ang)*len);g.stroke();}
  if(Rb()<(o.musgo!=null?o.musgo:.24)){for(let q=0;q<3;q++){const mx=bx+Rb()*bw,my=by+bh*(.7+Rb()*.35),mr=bw*(.12+Rb()*.18),g3=g.createRadialGradient(mx,my,0,mx,my,mr);g3.addColorStop(0,'rgba(86,122,58,.6)');g3.addColorStop(1,'rgba(86,122,58,0)');g.fillStyle=g3;g.fillRect(mx-mr,my-mr,mr*2,mr*2);}}
  if(Rb()<.3){const sx=bx+Rb()*bw,sw=(2+Rb()*5)*k,gl=g.createLinearGradient(0,by,0,by+bh);gl.addColorStop(0,'rgba(40,34,40,.28)');gl.addColorStop(1,'rgba(40,34,40,0)');g.fillStyle=gl;g.fillRect(sx,by,sw,bh);}
  if(Rb()<(o.rachas!=null?o.rachas:.14)){let cx=bx+Rb()*bw,cy=by+Rb()*bh*.4;g.strokeStyle='rgba(40,30,34,.65)';g.lineWidth=1.3*k;g.beginPath();g.moveTo(cx,cy);for(let q=0;q<4;q++){cx+=(Rb()-.5)*bw*.22;cy+=bh*.16+Rb()*bh*.1;g.lineTo(cx,cy);}g.stroke();}
  g.restore();
  g.strokeStyle='rgba(36,26,30,.62)';g.lineWidth=2.8*k;rr(g,bx,by,bw,bh,rad);g.stroke();
  g.strokeStyle='rgba(255,246,222,.46)';g.lineWidth=1.7*k;g.beginPath();g.moveTo(bx+rad,by+1.6*k);g.lineTo(bx+bw-rad,by+1.6*k);g.stroke();
  g.strokeStyle='rgba(255,246,222,.2)';g.beginPath();g.moveTo(bx+1.6*k,by+rad);g.lineTo(bx+1.6*k,by+bh-rad);g.stroke();
  const base=118+(Rb()-.5)*44;for(let i=0;i<4;i++){const v=Math.min(255,base+i*18);h.fillStyle='rgb('+v+','+v+','+v+')';rr(h,bx+i*1.8*k,by+i*1.8*k,Math.max(2,bw-i*3.6*k),Math.max(2,bh-i*3.6*k),Math.max(1,rad-i));h.fill();}};
 const alturas=[];let tot=0;while(tot<S){const hh=(o.alt||72)*k*(.72+R()*.56);alturas.push(hh);tot+=hh;}const fy=S/tot;let y=0,nb=0;
 for(const h0 of alturas){const hh=h0*fy,ws=[];let sum=0;while(sum<S-hh*.6){const w=hh*(1.05+R()*1.5);ws.push(w);sum+=w;}const fx=S/sum,off=R()*S;let x=0;
  for(const w0 of ws){const w=w0*fx,px=(x+off)%S,sb=seed*977+(nb++)*131;bloco(px,y,w,hh,sb);if(px+w>S)bloco(px-S,y,w,hh,sb);x+=w;}y+=hh;}
 for(let i=0;i<S*2;i++){const x=R()*S,y2=R()*S,r=(.5+R()*1.4)*k;g.fillStyle=R()<.5?'rgba(40,30,34,'+(.1*R())+')':'rgba(255,244,224,'+(.1*R())+')';g.beginPath();g.arc(x,y2,r,0,6.3);g.fill();}
 const map=new T.CanvasTexture(cm),bump=new T.CanvasTexture(ch);map.wrapS=map.wrapT=bump.wrapS=bump.wrapT=T.RepeatWrapping;map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;return {map,bump};}
function canvasTex(w,h,draw,srgb,norep){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);if(!norep)t.wrapS=t.wrapT=T.RepeatWrapping;t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;}
function icone(g,k,cx,cy){g.save();g.translate(cx,cy);g.lineCap='round';g.lineJoin='round';
 const estrela=(x,y,r)=>{g.beginPath();for(let i=0;i<10;i++){const a=-PI/2+i*PI/5,rr=i%2?r*.45:r;g.lineTo(x+Math.cos(a)*rr,y+Math.sin(a)*rr);}g.closePath();g.fill();};
 if(k===0){g.fillStyle='#e8b04a';g.fillRect(-38,-40,62,84);g.fillStyle='#fff8e6';g.beginPath();g.ellipse(-7,-44,40,16,0,0,TAU);g.fill();g.strokeStyle='#e8b04a';g.lineWidth=12;g.beginPath();g.arc(30,0,24,-1.2,1.2);g.stroke();g.strokeStyle='#8a5a20';g.lineWidth=4;for(const y of [-20,20]){g.beginPath();g.moveTo(-38,y);g.lineTo(24,y);g.stroke();}}
 else if(k===1){g.strokeStyle='#cfd6e0';g.lineWidth=10;for(const s of [-1,1]){g.beginPath();g.moveTo(-50*s,-50);g.lineTo(40*s,40);g.stroke();}g.strokeStyle='#d9b35a';g.lineWidth=8;for(const s of [-1,1]){g.beginPath();g.moveTo(-34*s+(s>0?-14:14),-20);g.lineTo(-34*s+(s>0?14:-14),-46);g.stroke();}g.fillStyle='#a8322d';g.beginPath();g.moveTo(0,-20);g.lineTo(30,-10);g.lineTo(26,30);g.lineTo(0,50);g.lineTo(-26,30);g.lineTo(-30,-10);g.closePath();g.fill();g.strokeStyle='#d9b35a';g.lineWidth=5;g.stroke();}
 else if(k===2){g.fillStyle='#9aa4b2';g.beginPath();g.moveTo(-60,-6);g.lineTo(60,-6);g.lineTo(40,14);g.lineTo(20,14);g.lineTo(26,44);g.lineTo(-26,44);g.lineTo(-20,14);g.lineTo(-40,14);g.closePath();g.fill();g.strokeStyle='#8a5a20';g.lineWidth=10;g.beginPath();g.moveTo(-10,-60);g.lineTo(30,-22);g.stroke();g.fillStyle='#cfd6e0';g.fillRect(-30,-70,40,22);g.fillStyle='#ff9a3c';g.beginPath();g.arc(-44,-36,8,0,TAU);g.fill();}
 else if(k===3){g.fillStyle='#8f5fbf';g.beginPath();g.arc(0,14,36,0,TAU);g.fill();g.fillRect(-12,-40,24,28);g.fillStyle='#c9a0ff';g.beginPath();g.arc(-10,6,10,0,TAU);g.fill();g.fillStyle='#8a5a20';g.fillRect(-15,-52,30,12);g.fillStyle='#5be0c8';g.beginPath();g.arc(0,20,18,0,PI);g.fill();}
 else if(k===4){g.fillStyle='#f3ead2';g.beginPath();g.moveTo(-60,-36);g.quadraticCurveTo(-30,-48,0,-36);g.lineTo(0,40);g.quadraticCurveTo(-30,28,-60,40);g.closePath();g.fill();g.beginPath();g.moveTo(60,-36);g.quadraticCurveTo(30,-48,0,-36);g.lineTo(0,40);g.quadraticCurveTo(30,28,60,40);g.closePath();g.fill();g.strokeStyle='#8a6a4a';g.lineWidth=3;for(let i=0;i<4;i++){g.beginPath();g.moveTo(-50,-20+i*14);g.lineTo(-10,-22+i*14);g.moveTo(10,-22+i*14);g.lineTo(50,-20+i*14);g.stroke();}g.fillStyle='#a8322d';g.fillRect(-4,-40,8,84);}
 else if(k===5){g.fillStyle='#d9b35a';g.beginPath();g.arc(-24,-6,22,0,TAU);g.fill();g.fillStyle='#2e1f14';g.beginPath();g.arc(-24,-6,9,0,TAU);g.fill();g.fillStyle='#d9b35a';g.fillRect(-4,-12,64,12);g.fillRect(36,0,10,20);g.fillRect(52,0,8,14);g.font='bold 26px Georgia';g.fillStyle='#f3e2b8';g.textAlign='center';g.fillText('★ ★ ★',0,46);}
 else if(k===6){g.strokeStyle='#cfd6e0';g.lineWidth=9;for(const s of [-1,1]){g.beginPath();g.moveTo(-46*s,-46);g.lineTo(46*s,46);g.stroke();}g.fillStyle='#e8c56a';for(let r=40;r>0;r-=13){g.beginPath();g.arc(0,0,r,0,TAU);g.fillStyle=r%2?'#d9443a':'#f3ead2';g.fill();}}
 else if(k===8){g.fillStyle='#efe6d2';g.beginPath();g.moveTo(-62,-18);g.lineTo(0,-58);g.lineTo(62,-18);g.closePath();g.fill();g.fillRect(-60,-14,120,10);for(const x of [-46,-18,18,46])g.fillRect(x-7,-2,14,44);g.fillRect(-64,44,128,10);g.fillStyle='#d9b35a';g.beginPath();g.arc(0,-30,8,0,TAU);g.fill();}
 else if(k===9){g.fillStyle='#5a4fb0';g.beginPath();g.moveTo(-14,-62);g.quadraticCurveTo(24,-30,40,30);g.lineTo(-44,30);g.quadraticCurveTo(-30,-10,-14,-62);g.fill();g.fillStyle='#3a3080';g.beginPath();g.ellipse(0,32,62,14,0,0,TAU);g.fill();g.fillStyle='#ffe58a';estrela(-6,-14,9);estrela(14,8,7);estrela(-20,12,6);}
 else if(k===10){g.strokeStyle='#8a5a20';g.lineWidth=8;g.beginPath();g.moveTo(-40,60);g.lineTo(-40,-60);g.stroke();g.fillStyle='#a8322d';g.beginPath();g.moveTo(-36,-56);g.lineTo(52,-56);g.lineTo(36,-26);g.lineTo(52,4);g.lineTo(-36,4);g.closePath();g.fill();g.fillStyle='#ffe58a';estrela(6,-26,17);}
 else if(k===11){for(let i=0;i<4;i++){g.fillStyle='#b8902e';g.beginPath();g.ellipse(-18,44-i*16,34,11,0,0,TAU);g.fill();g.fillStyle='#e8c25a';g.beginPath();g.ellipse(-18,40-i*16,34,11,0,0,TAU);g.fill();}g.fillStyle='#e8c25a';g.beginPath();g.arc(34,6,26,0,TAU);g.fill();g.strokeStyle='#8a6a20';g.lineWidth=4;g.beginPath();g.arc(34,6,18,0,TAU);g.stroke();}
 else if(k===12){g.fillStyle='#f3e2b8';g.beginPath();g.arc(30,-30,26,0,TAU);g.fill();g.fillStyle='#2e1f14';g.beginPath();g.arc(42,-38,22,0,TAU);g.fill();g.save();g.rotate(-.6);g.fillStyle='#c9a24e';g.fillRect(-50,-10,80,20);g.fillRect(28,-14,16,28);g.restore();g.strokeStyle='#8a6a4a';g.lineWidth=6;g.beginPath();g.moveTo(-10,10);g.lineTo(-30,56);g.moveTo(-10,10);g.lineTo(10,56);g.stroke();g.fillStyle='#ffe58a';estrela(-40,-40,10);estrela(52,32,8);}
 else if(k===13){g.strokeStyle='#5be0c8';g.lineWidth=8;for(let i=0;i<3;i++){g.beginPath();for(let x=-56;x<=56;x+=4){const y=20+i*16+Math.sin(x*.12)*5;x===-56?g.moveTo(x,y):g.lineTo(x,y);}g.stroke();}g.strokeStyle='#f3e2b8';g.lineWidth=6;for(const x0 of [-26,0,26]){g.beginPath();for(let y=0;y>=-56;y-=4){const x=x0+Math.sin(y*.15)*7;y===0?g.moveTo(x,y):g.lineTo(x,y);}g.stroke();}}
 else if(k===14){g.fillStyle='#cfd6e0';g.beginPath();g.arc(0,0,44,PI,0);g.lineTo(44,40);g.lineTo(14,40);g.lineTo(14,4);g.lineTo(-14,4);g.lineTo(-14,40);g.lineTo(-44,40);g.closePath();g.fill();g.fillStyle='#a8322d';g.fillRect(-6,-70,12,30);g.beginPath();g.ellipse(0,-62,26,10,0,0,TAU);g.fill();g.fillStyle='#2e1f14';g.fillRect(-36,-6,72,8);}
 else if(k===15){g.strokeStyle='#cfd6e0';g.lineWidth=20;g.beginPath();g.arc(0,-4,40,PI*.15,PI*.85,true);g.stroke();g.fillStyle='#2e1f14';for(let i=0;i<6;i++){const a=-PI*.08-i*PI*.168;g.beginPath();g.arc(Math.cos(a)*40,-4+Math.sin(a)*40,3.5,0,TAU);g.fill();}}
 else if(k===16){g.strokeStyle='#cfd6e0';g.lineWidth=9;g.beginPath();g.moveTo(-40,-46);g.lineTo(28,28);g.moveTo(40,-46);g.lineTo(-28,28);g.stroke();g.lineWidth=7;for(const x of [-34,34]){g.beginPath();g.arc(x,40,13,0,TAU);g.stroke();}g.fillStyle='#c86be0';g.fillRect(-12,-66,24,20);g.fillStyle='#8a5a20';g.fillRect(-16,-70,32,6);g.fillRect(-16,-46,32,6);}
 else if(k===17){g.fillStyle='#7fd8ff';g.beginPath();g.moveTo(-50,-20);g.lineTo(-26,-48);g.lineTo(26,-48);g.lineTo(50,-20);g.lineTo(0,50);g.closePath();g.fill();g.strokeStyle='#e8fbff';g.lineWidth=3;g.beginPath();g.moveTo(-50,-20);g.lineTo(50,-20);g.moveTo(-26,-48);g.lineTo(-14,-20);g.lineTo(0,50);g.lineTo(14,-20);g.lineTo(26,-48);g.moveTo(-14,-20);g.lineTo(0,-48);g.lineTo(14,-20);g.stroke();}
 else if(k===18){g.fillStyle='#c8893e';g.beginPath();g.ellipse(0,6,58,32,0,0,TAU);g.fill();g.fillStyle='#a8692e';g.beginPath();g.ellipse(0,18,58,22,0,0,PI);g.fill();g.strokeStyle='#f3d9a0';g.lineWidth=5;for(const x of [-24,0,24]){g.beginPath();g.moveTo(x-10,-12);g.lineTo(x+10,10);g.stroke();}}
 else if(k===19){g.save();g.rotate(-.7);g.fillStyle='#5a3a24';g.fillRect(-6,-10,12,80);g.fillStyle='#d9b35a';g.fillRect(-7,-14,14,8);g.restore();g.fillStyle='#9ff3e6';estrela(26,-34,22);g.fillStyle='#ffe58a';estrela(-30,-40,9);estrela(48,10,8);estrela(-8,-62,7);}
 else if(k===20){g.fillStyle='#f3ead2';g.fillRect(-52,-40,104,80);g.fillStyle='#d9c79a';for(const x of [-56,48])g.fillRect(x-4,-46,12,92);g.strokeStyle='#8a6a4a';g.lineWidth=4;g.setLineDash([8,7]);g.beginPath();g.moveTo(-40,26);g.quadraticCurveTo(-10,-30,20,0);g.stroke();g.setLineDash([]);g.strokeStyle='#a8322d';g.lineWidth=7;g.beginPath();g.moveTo(14,-8);g.lineTo(34,12);g.moveTo(34,-8);g.lineTo(14,12);g.stroke();}
 else if(k===21){g.fillStyle='#f3ead2';g.beginPath();g.moveTo(-44,-14);g.lineTo(32,-14);g.quadraticCurveTo(30,40,-6,44);g.quadraticCurveTo(-42,40,-44,-14);g.fill();g.strokeStyle='#f3ead2';g.lineWidth=8;g.beginPath();g.arc(36,8,14,-PI/2,PI/2);g.stroke();g.fillStyle='#d9c79a';g.beginPath();g.ellipse(-6,50,50,8,0,0,TAU);g.fill();g.strokeStyle='#cfd6e0';g.lineWidth=4;for(const x of [-24,-6,12]){g.beginPath();g.moveTo(x,-24);g.quadraticCurveTo(x+8,-36,x,-48);g.stroke();}}
 else if(k>=22){}
 else{g.fillStyle='#5be0c8';g.beginPath();g.arc(0,0,44,PI,0);g.lineTo(44,44);g.lineTo(-44,44);g.closePath();g.fill();g.fillStyle='#1a1410';g.beginPath();g.arc(0,8,28,PI,0);g.lineTo(28,44);g.lineTo(-28,44);g.closePath();g.fill();}
 g.restore();}

if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',instalar);else instalar();
})();
