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

/* ---------- Construtor: geometria fundida por material, cor por vértice ---------- */
const TILE={reboco:2.6,pedra:2.2,madeira:1.6,liso:1,rua:2.6,praca:3,guia:1.5,toldo:1,piso:1.8,areia:3};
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
   const g=geo.index?geo.toNonIndexed():geo;if(!g.attributes.normal)g.computeVertexNormals();
   const Pp=g.attributes.position,Nr=g.attributes.normal,Uv=g.attributes.uv,n=Pp.count;
   N3.getNormalMatrix(M4);const uvM=top().uv;Nuv.getNormalMatrix(uvM);
   let b=buckets.get(key);if(!b){b={P:[],N:[],U:[],C:[]};buckets.set(key,b);}
   const tile=o.tile||TILE[key]||2,cor=o.cor,cr=cor?cor.r:1,cg=cor?cor.g:1,cb=cor?cor.b:1;
   for(let i=0;i<n;i++){A.fromBufferAttribute(Pp,i).applyMatrix4(M4);b.P.push(A.x,A.y,A.z);
    Nn.fromBufferAttribute(Nr,i).applyMatrix3(N3).normalize();b.N.push(Nn.x,Nn.y,Nn.z);
    if(o.keepUV&&Uv)b.U.push(Uv.getX(i)*(o.us||1)+(o.uo||0),Uv.getY(i)*(o.vs||1)+(o.vo||0));
    else{U3.copy(A).applyMatrix4(uvM);Nu.copy(Nn).applyMatrix3(Nuv);const ax=Math.abs(Nu.x),ay=Math.abs(Nu.y),az=Math.abs(Nu.z);let u,v;
     if(ay>=ax&&ay>=az){u=U3.x;v=U3.z;}else if(ax>=az){u=Nu.x>0?-U3.z:U3.z;v=U3.y;}else{u=Nu.z>0?U3.x:-U3.x;v=U3.y;}
     b.U.push(u/tile+(o.uo||0),v/tile+(o.vo||0));}
    b.C.push(cr,cg,cb);}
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
    if(m.vertexColors)geo.setAttribute('color',new T.Float32BufferAttribute(b.C,3));
    geo.computeBoundingSphere();const me=new T.Mesh(geo,m);me.name=nome+' · '+key;me.castShadow=opt.sombra!==false&&!m.transparent&&!(m.emissive&&m.emissiveIntensity>.3);me.receiveShadow=true;grp.add(me);}
   buckets.clear();return grp;}
 };
 return B;
}
// funde um grupo de malhas soltas (móveis do moveis-anime.js) por material
function fundeGrupo(src,nome){src.updateMatrixWorld(true);const inv=new T.Matrix4().copy(src.matrixWorld).invert(),bk=new Map();
 src.traverse(o=>{if(!o.isMesh||o.userData.keep)return;const ms=Array.isArray(o.material)?o.material:[o.material];if(ms.length>1)return;let g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();
  g.applyMatrix4(new T.Matrix4().multiplyMatrices(inv,o.matrixWorld));if(!g.attributes.uv)g.setAttribute('uv',new T.BufferAttribute(new Float32Array(g.attributes.position.count*2),2));if(!g.attributes.normal)g.computeVertexNormals();
  const m=ms[0];if(!bk.has(m))bk.set(m,[]);bk.get(m).push(g);});
 const out=new T.Group();out.name=nome;
 for(const [m,list] of bk){let n=0;for(const g of list)n+=g.attributes.position.count;const Pp=new Float32Array(n*3),N=new Float32Array(n*3),U=new Float32Array(n*2),Cc=m.vertexColors?new Float32Array(n*3).fill(1):null;let off=0;
  for(const g of list){const c=g.attributes.position.count;Pp.set(g.attributes.position.array,off*3);N.set(g.attributes.normal.array,off*3);U.set(g.attributes.uv.array.subarray(0,c*2),off*2);if(Cc&&g.attributes.color)Cc.set(g.attributes.color.array.subarray(0,c*3),off*3);off+=c;g.dispose();}
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(Pp,3));geo.setAttribute('normal',new T.BufferAttribute(N,3));geo.setAttribute('uv',new T.BufferAttribute(U,2));if(Cc)geo.setAttribute('color',new T.BufferAttribute(Cc,3));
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
 const MATS=Object.assign({},CM,{vidro:M.glass,ferro:M.iron,ouro:M.gold,lanterna:M.lantern,agua:M.water,folha:M.leaf,folhaEsc:M.leafDark,rosa:M.pink,feno:M.hay,vermelho:M.red,azul:M.blue,verde:M.green,creme:M.cream,casca:M.bark,tecido:M.cloth,grama:M.turf});
 const cor=h=>new T.Color(h);
 const DADOS={predios:[],ruas:[],pracas:PRACAS.map(p=>({x:P(p.r,p.a*DEG).x,z:P(p.r,p.a*DEG).z,R:p.R,nome:p.nome})),tuneis:[],portais:[],lugares:[]};

 /* ===== chão: ruas, meio-fio, praças ===== */
 const Bc=Builder();
 const anel=(r0,r1,a0,a1,key,y,o)=>{const seg=Math.max(4,Math.ceil((a1-a0)*r1/2.5));const g=new T.RingGeometry(r0,r1,seg,1,-a1,a1-a0);g.rotateX(-PI/2);g.translate(C.x,y,C.z);Bc.add(key,g,0,0,0,0,o);};
 const meioFio=(r,a0,a1)=>{const seg=Math.max(4,Math.ceil((a1-a0)*r/2.5));const g=new T.CylinderGeometry(r,r,.16,seg,1,true,PI/2-a1,a1-a0);g.translate(C.x,FY+.02,C.z);Bc.add('guia',g,0,0,0,0,{cor:cor('#c9c2b4')});
  const t=new T.RingGeometry(r-.12,r+.12,seg,1,-a1,a1-a0);t.rotateX(-PI/2);t.translate(C.x,FY+.1,C.z);Bc.add('guia',t,0,0,0,0,{cor:cor('#d6cfc1')});};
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
   const L=r1-r0,gm=new T.BoxGeometry(.24,.16,L);gm.rotateY(ryDe(d.x,d.z));gm.translate((a0[0]+a1[0])/2,FY+.02,(a0[2]+a1[2])/2);Bc.add('guia',gm,0,0,0,0,{cor:cor('#d0c9bb')});}};
 for(const deg of RADIAIS){const a=deg*DEG;
  if(deg===90){faixaRadial(a,RUA.comercio[1],RUA.muralha[0],AV_HW);faixaRadial(a,RUA.muralha[1],127.6,AV_HW);continue;}
  const cortaPraca=PRACAS.find(p=>p.a===deg);
  for(const [r0,r1] of [[RUA.alameda[1],RUA.comercio[0]],[RUA.comercio[1],RUA.muralha[0]]]){
   let segs=[[r0,r1]];if(cortaPraca){const pr0=cortaPraca.r-cortaPraca.R+.8,pr1=cortaPraca.r+cortaPraca.R-.8;segs=segs.flatMap(([q0,q1])=>[[q0,Math.min(q1,pr0)],[Math.max(q0,pr1),q1]]).filter(([q0,q1])=>q1-q0>.3);}
   for(const [q0,q1] of segs)faixaRadial(a,q0,q1,RAD_HW);}
  DADOS.ruas.push({tipo:'radial',a:deg});}
 // praças: disco de laje em leque, borda de pedra, bancos e luzes (os enfeites vêm depois)
 const praca=(x,z,Rr,key)=>{const g=new T.CircleGeometry(Rr,48);g.rotateX(-PI/2);g.translate(x,FY+.04,z);Bc.add(key||'praca',g,0,0,0,0);
  const b=new T.CylinderGeometry(Rr+.25,Rr+.25,.18,64,1,true);b.translate(x,FY+.03,z);Bc.add('guia',b,0,0,0,0,{cor:cor('#cfc6b4')});
  const t=new T.RingGeometry(Rr,Rr+.25,64,1);t.rotateX(-PI/2);t.translate(x,FY+.12,z);Bc.add('guia',t,0,0,0,0,{cor:cor('#ddd5c6')});};
 for(const p of PRACAS){const w=P(p.r,p.a*DEG);praca(w.x,w.z,p.R);}
 {const w=P(CHAF.r,90*DEG);praca(w.x,w.z,CHAF.R);}
 // feira: lajes dos dois lados da avenida perto do portão
 {const a=90*DEG;for(const s of [-1,1]){const g=new T.PlaneGeometry(FEIRA.hw-AV_HW-.4,FEIRA.r1-FEIRA.r0);g.rotateX(-PI/2);const cx=s*(AV_HW+.2+(FEIRA.hw-AV_HW-.4)/2),cz=(FEIRA.r0+FEIRA.r1)/2;g.translate(C.x+cx,FY+.03,C.z+cz);Bc.add('praca',g,0,0,0,0);}}
 const chao=Bc.finish(MATS,'Cidade Aurora · ruas e praças',{sombra:false});raiz.add(chao);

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
 lotes.forEach((l,i)=>{l.v=i;l.seed=1000+i*37;});
 DADOS.predios=lotes;
 const ICONE={taverna:0,armas:1,ferreiro:2,pocoes:3,livraria:4,hotel:5,pousada:5,treino:6};
 const portasInst=[],caixaClique=new T.BoxGeometry(1,1,1),pickM=new T.MeshBasicMaterial({visible:false});
 const mesh=(g,geo,m,x,y,z,ry,rx,rz)=>{const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.rotation.set(rx||0,ry||0,rz||0);g.add(o);return o;};
 const ext=new Map(),det=new Map();   // estrutura fundida por setor; detalhes (molduras, flores, bancos) por setor + faixa, somem de longe
 const BxDe=(l)=>{const k=''+l.setor;if(!ext.has(k))ext.set(k,Builder());return ext.get(k);};
 const BdDe=(l)=>{const k=l.setor+(l.faixa==='C'?'C':'AB');if(!det.has(k))det.set(k,Builder());return det.get(k);};
 const FLOR=['#ff7aa8','#ffd35a','#e04a3a','#5a8fe0','#c86be0'].map(h=>new T.Color(h));
 const salas=[];

 // ---------- um prédio ----------
 function predio(l,Bx){
  const Rr=mkRng(l.seed),pal=paleta(l,Rr),w=l.w,d=l.d,nA=l.andares||2,hT=l.tipo==='treino'?6.2:3.6,hU=3.0,topo=hT+(nA-1)*hU,WT=.28,F0=.18,Bd=BdDe(l);
  Bx.push(l.x,FY,l.z,l.ry,true);Bd.push(l.x,FY,l.z,l.ry,true);
  // base de pedra
  Bx.box('pedra',w+.36,.32,d+.36,0,F0-.16,0,0,{cor:pal.base});
  // ---- aberturas do térreo
  const loja=['taverna','armas','ferreiro','pocoes','livraria'].includes(l.tipo),largo=w>=9.5;
  const pw=l.tipo==='treino'?2.6:l.tipo==='hotel'?2.0:1.35,ph=l.tipo==='treino'?3.1:2.45;
  const px=l.tipo==='treino'||l.tipo==='hotel'||(largo&&!loja)?0:(loja?-(w/2)+2.0:(Rr()<.5?-1:1)*(w/2-1.6));
  const furos=[];   // {f:face 0 frente 1 fundo 2 direita 3 esquerda, u, w, y0, y1}
  furos.push({f:0,u:px,w:pw,y0:0,y1:ph,porta:true});
  const jan=(f,u,ww,y0,y1,vit)=>furos.push({f,u,w:ww,y0,y1,vit});
  if(loja){const livre=[px+pw/2+.6,w/2-.6];const n=Math.max(1,Math.floor((livre[1]-livre[0])/3.0));const st=(livre[1]-livre[0])/n;for(let k=0;k<n;k++)jan(0,livre[0]+st*(k+.5),Math.min(2.4,st-.6),.6,2.55,true);}
  else if(l.tipo==='treino'){for(const u of [-7,-3.5,3.5,7])jan(0,u,1.4,3.0,5.2);}
  else{const us=[];for(let u=-w/2+1.4;u<=w/2-1.4;u+=2.4)if(Math.abs(u-px)>pw/2+.9)us.push(u);for(const u of us)jan(0,u,1.05,1.0,2.45);}
  {const n=Math.max(1,Math.floor(w/3.2));for(let k=0;k<n;k++)jan(1,-w/2+(k+.5)*w/n,1.0,l.tipo==='treino'?3.2:1.0,l.tipo==='treino'?5.0:2.4);}
  if(d>=7)for(const f of [2,3])jan(f,(Rr()-.5)*(d-4),1.0,l.tipo==='treino'?3.2:1.0,l.tipo==='treino'?5.0:2.4);
  // ---- paredes ocas do térreo
  const FACE_RY=[0,PI,PI/2,-PI/2],paredeKey=pal.terreo;
  for(let fi=0;fi<4;fi++){const L=fi<2?w:d-2*WT,off=fi<2?d/2:w/2,cuts=[],H=hT-F0;
   for(const h of furos){if(h.f!==fi)continue;const v0=Math.max(0,h.y0),v1=Math.min(H,h.y1);cuts.push({u0:Math.max(-L/2+.2,h.u-h.w/2),u1:Math.min(L/2-.2,h.u+h.w/2),v0:v0<.05?0:v0,v1});}
   for(const pc of wallPieces(L,H,cuts)){const g=new T.ExtrudeGeometry(pc.shape,{depth:WT,bevelEnabled:false});g.translate(pc.cx,F0,off-WT);g.rotateY(FACE_RY[fi]);Bx.add(paredeKey,g,0,0,0,0,{cor:pal.parede1});}}
  // faixa entre o térreo e os andares de cima
  if(nA>1){Bx.box('pedra',w+.22,.24,d+.22,0,hT+.02,0,0,{cor:pal.friso});
   // andares de cima maciços (o personagem só entra no térreo); o topo encosta no telhado
   const hb=topo+.12-(hT+.14);Bx.box(pal.cima,w,hb,d,0,hT+.14+hb/2,0,0,{cor:pal.parede});}
  else Bx.box('madeira',w+.2,.16,d+.2,0,hT+.04,0,0,{cor:pal.madeira});
  // cantoneiras de pedra (quinas)
  if(pal.quinas)for(const sx of [-1,1])for(const sz of [-1,1])for(let y=F0+.2;y<hT-.3;y+=.62)Bd.box('pedra',.34,.28,.34,sx*(w/2-.1),y+.14,sz*(d/2-.1),0,{cor:pal.friso});
  // ---- janelas, portas e enfeites
  const janela=(x,y,z,ry,jw,jh,o)=>{o=o||{};Bx.push(x,y,z,ry);Bd.push(x,y,z,ry);
   Bx.box('vidro',jw,jh,.06,0,0,o.furo?-.09:.02,0,{keepUV:true});
   const fm=o.moldura||pal.madeira;Bx.box('madeira',jw+.26,.12,.2,0,-jh/2-.06,.06,0,{cor:fm});Bd.box('madeira',jw+.22,.1,.16,0,jh/2+.05,.05,0,{cor:fm});
   for(const s of [-1,1])Bd.box('madeira',.1,jh,.14,s*(jw/2+.05),0,.04,0,{cor:fm});
   Bd.box('madeira',jw,.05,.08,0,jh*.08,.05,0,{cor:fm});Bd.box('madeira',.05,jh,.08,0,0,.05,0,{cor:fm});
   if(o.venez)for(const s of [-1,1])Bx.box('madeira',jw*.5,jh,.05,s*(jw/2+jw*.27+.06),0,.03,0,{cor:o.venez});
   if(o.flor){Bd.box('madeira',jw+.24,.2,.3,0,-jh/2-.26,.2,0,{cor:pal.madeira});for(let i=0;i<4;i++)Bd.sph('liso',.1,-jw*.36+i*jw*.24,-jh/2-.1,.22,{seg:6,cor:FLOR[(i+Math.floor(Math.abs(x)*3))%FLOR.length]});}
   if(o.sacada){Bx.box('pedra',jw+.7,.12,.7,0,-jh/2-.12,.38,0,{cor:pal.friso});for(let i=0;i<=6;i++)Bd.box('ferro',.035,.85,.035,-jw/2-.25+i*(jw+.5)/6,-jh/2+.36,.7);Bd.box('ferro',jw+.6,.05,.05,0,-jh/2+.8,.7);for(const s of [-1,1])Bd.box('ferro',.05,.05,.65,s*(jw/2+.28),-jh/2+.8,.4);}
   Bx.pop();Bd.pop();};
  // térreo: janelas nos vãos
  for(const h of furos){if(h.porta)continue;const fi=h.f,yc=F0+(h.y0+h.y1)/2;const [x,z,ry]=fi===0?[h.u,d/2-WT/2,0]:fi===1?[-h.u,-d/2+WT/2,PI]:fi===2?[w/2-WT/2,-h.u,PI/2]:[-w/2+WT/2,h.u,-PI/2];
   janela(x+(fi===2?WT/2:fi===3?-WT/2:0),yc,z+(fi===0?WT/2:fi===1?-WT/2:0),ry,h.w,h.y1-h.y0,{furo:true,venez:h.vit?null:pal.venez,flor:!h.vit&&l.tipo==='simples'&&fi===0});}
  // andares de cima: janelas na face do bloco
  for(let a=1;a<nA;a++){const yc=hT+(a-1)*hU+hU*.52+.1,jh=l.tipo==='hotel'?1.6:1.35;
   const nF=Math.max(1,Math.floor(w/2.6)),nL=Math.max(1,Math.floor(d/3.3));
   for(let k=0;k<nF;k++){const u=-w/2+(k+.5)*w/nF;janela(u,yc,d/2,0,.95,jh,{venez:pal.venez,flor:l.tipo==='simples'&&a===1,sacada:pal.sacadas&&(a===1||l.tipo==='hotel')&&k%2===(nF>2?1:0)});janela(-u,yc,-d/2,PI,.95,jh,{venez:pal.venez});}
   for(let k=0;k<nL;k++){const u=-d/2+(k+.5)*d/nL;janela(w/2,yc,-u,PI/2,.9,jh,{venez:pal.venez});janela(-w/2,yc,u,-PI/2,.9,jh,{venez:pal.venez});}}
  // enxaimel nos andares de cima (frechal, montantes, travessas e escoras ligados)
  if(pal.enx&&nA>1)enxaimel(Bx,w,d,hT+.14,topo,pal);
  // porta: batentes, verga, degrau (a folha é separada e abre)
  {const fz=d/2;for(const s of [-1,1])Bx.box('pedra',.22,ph+.1,.34,px+s*(pw/2+.11),F0+(ph+.1)/2,fz-.08,0,{cor:pal.friso});
   Bx.box('pedra',pw+.66,.26,.36,px,F0+ph+.13,fz-.07,0,{cor:pal.friso});
   Bx.box('pedra',pw+.8,.16,.7,px,.08,fz+.36,0,{cor:pal.base});
   for(const s of [-1,1]){Bx.box('ferro',.06,.06,.36,px+s*(pw/2+.55),F0+ph+.05,fz+.18);Bx.box('lanterna',.22,.3,.22,px+s*(pw/2+.55),F0+ph-.18,fz+.36);Bx.box('ferro',.28,.05,.28,px+s*(pw/2+.55),F0+ph-.01,fz+.36);}}
  // telhado
  const tel=new T.Group(),rise=l.tipo==='treino'?3.4:Math.min(4.2,Math.max(2.2,d*.42));
  if(pal.quatro)VM.hipRoof(tel,w+1.0,d+1.0,rise*.85,CM.telha,0,topo+.12,0,2.6);
  else VM.gableRoof(tel,w,d,rise,CM.telha,CM[pal.cima]||CM.reboco,0,topo+.12,0,.6,.45,2.6);
  Bx.absorve(tel,m=>m===CM.telha?'telha':null,{cor:pal.telhado});
  Bx.absorve(tel,m=>m!==CM.telha?pal.cima:null,{cor:pal.parede});   // empenas na cor da parede de cima
  // chaminés
  for(let k=0;k<(pal.chamines||1);k++){const cx=(k?-1:1)*w*.28,cz=-d*.18;Bx.box('pedra',.75,rise+1.2,.75,cx,topo+rise*.6,cz,0,{cor:pal.friso});Bx.box('pedra',.95,.16,.95,cx,topo+rise*1.2+.1,cz,0,{cor:pal.base});}
  // placa pendurada e toldo das lojas
  if(l.nome&&(loja||l.tipo==='hotel'||l.tipo==='pousada'||l.tipo==='treino'))placa(Bx,l,px,pw,ph,F0,d);
  if(loja)for(const h of furos)if(h.vit){const tw=h.w+.6,tz=d/2+.55;Bx.add('toldo',toldoGeo(tw,1.1,.5),h.u,F0+h.y1+.42,tz-.55,0,{keepUV:true,cor:pal.toldo});
   Bd.barra('ferro',[h.u-tw/2,F0+h.y1+.42,d/2],[h.u-tw/2,F0+h.y1-.08,tz+.5],.02);Bd.barra('ferro',[h.u+tw/2,F0+h.y1+.42,d/2],[h.u+tw/2,F0+h.y1-.08,tz+.5],.02);}
  Bx.pop();Bd.pop();
  // ---- interior (fundido à parte, aparece perto), sala registrada, porta e colisão
  {const c=Math.cos(l.ry),sn=Math.sin(l.ry);l.porta={x:l.x+px*c+(d/2+.6)*sn,z:l.z-px*sn+(d/2+.6)*c};}
  interior(l,{w,d,WT,F0,hT,px,pw,ph,furos,pal,Rr});
 }
 function toldoGeo(w,L,qd){const g=new T.PlaneGeometry(w,L,1,1);g.rotateX(-PI/2+.42);const uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*w/.6,uv.getY(i));
  // frente (franja) do toldo
  const f=new T.PlaneGeometry(w,.28);f.translate(0,-Math.sin(.42+PI/2)*0-.14-L/2*Math.sin(.42),L/2*Math.cos(.42));const fu=f.attributes.uv;for(let i=0;i<fu.count;i++)fu.setXY(i,fu.getX(i)*w/.6,fu.getY(i)*.25);
  const mg=mergeGeos([g,f]);return mg;}
 function mergeGeos(list){let n=0;const L2=list.map(g=>g.index?g.toNonIndexed():g);for(const g of L2)n+=g.attributes.position.count;const Pp=new Float32Array(n*3),N=new Float32Array(n*3),U=new Float32Array(n*2);let o=0;
  for(const g of L2){if(!g.attributes.normal)g.computeVertexNormals();const c=g.attributes.position.count;Pp.set(g.attributes.position.array,o*3);N.set(g.attributes.normal.array,o*3);U.set(g.attributes.uv.array.subarray(0,c*2),o*2);o+=c;}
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
  // faces ±x mostram o ícone (atlas 4×2)
  const u0=(ic%4)/4,v0=1-(Math.floor(ic/4)+1)/2;for(let f=0;f<6;f++)for(let v=0;v<4;v++){const i=f*4+v;if(f<2)uv.setXY(i,u0+uv.getX(i)/4,v0+uv.getY(i)/2);else uv.setXY(i,.995,.005);}
  Bx.add('placa',g,sx,y+.18,z+.82,0,{keepUV:true});
  for(const zz of [z+.46,z+1.18])Bx.barra('ferro',[sx,y+.62,zz],[sx,y+.57,zz],.012);}
 // ---------- cores e materiais de cada prédio ----------
 function paleta(l,Rr){const pk=a=>a[Math.floor(Rr()*a.length)];
  const REB=['#f2e6cc','#f7d9b8','#f3e3a2','#dfe8f0','#e3ecd2','#f1d4d4','#ffffff','#ece0f2'],TEL=['#c4552f','#a8432e','#8f4a33','#4f6f8f','#3f7a78','#6a5a7a'],MAD=['#5b3a24','#6b4630','#4a3326','#7a5236'],VEN=['#3f6f9f','#4e8f5a','#9f3f3a','#3f7f7a','#6b4630'];
  const p={terreo:'reboco',cima:'reboco',base:cor('#b8b0a2'),friso:cor('#d8d0c0'),parede1:cor(pk(REB)),parede:null,telhado:cor(pk(TEL)),madeira:cor(pk(MAD)),venez:cor(pk(VEN)),toldo:cor(pk(['#b8452c','#2f6fae','#4e8f45','#8a3f8f','#c99a2e'])),enx:false,quatro:false,quinas:false,sacadas:false,chamines:1};
  p.parede=p.parede1;
  if(l.tipo==='elegante'||l.tipo==='hotel'){p.terreo='pedra';p.parede1=cor(pk(['#e8e0d0','#d9d3c8','#efe6d6']));p.parede=cor(pk(['#f2e6cc','#dfe8f0','#e3ecd2','#f1d4d4','#ece0f2','#f7d9b8']));p.telhado=cor(pk(['#4f6f8f','#3f5a70','#3f7a78','#5a5f6e']));p.quatro=true;p.quinas=true;p.sacadas=true;p.chamines=2;p.madeira=cor('#3a3f48');}
  else if(l.tipo==='taverna'||l.tipo==='pousada'){p.enx=true;p.parede=cor(pk(['#f2e6cc','#f7e8c8','#efe2c0']));p.parede1=cor('#d8cfc0');p.terreo='pedra';}
  else if(l.tipo==='armas'||l.tipo==='ferreiro'||l.tipo==='treino'){p.terreo='pedra';p.cima='pedra';p.parede1=cor(pk(['#b9b2a6','#a9a39a','#c2baa9']));p.parede=p.parede1;p.telhado=cor(pk(['#5a4a44','#6a5a4a','#4a4f5a']));p.quinas=true;}
  else if(l.tipo==='pocoes'){p.parede1=cor(pk(['#d8c8ef','#c8e8e0','#e8c8e0']));p.parede=p.parede1;p.telhado=cor(pk(['#5a3f7a','#2f6f6a','#7a3f6a']));p.venez=cor('#4a3a6a');}
  else if(l.tipo==='livraria'){p.parede1=cor('#d9e4cf');p.parede=cor('#e8efe0');p.telhado=cor('#3f6a4a');p.venez=cor('#2f4f3a');}
  else if(l.tipo==='simples'){p.enx=Rr()<.45;if(p.enx)p.parede=cor(pk(['#f4ecd8','#f7e8c8','#efe6d6']));}
  return p;}

 // ---------- interior: piso, forro, móveis, sala, porta, colisão ----------
 function interior(l,o){const {w,d,WT,F0,hT,px,pw,ph}=o,iw=w-2*WT,id=d-2*WT,top=hT-.12;
  const g=new T.Group();g.position.set(l.x,FY,l.z);g.rotation.y=l.ry;g.updateMatrixWorld(true);
  // piso e forro com vigas
  const piso=l.tipo==='treino'?CM.areia:(['ferreiro','armas'].includes(l.tipo)?AMM.pisoPedra:AM.pisoDe(l.v));
  const pm=new T.Mesh(new T.BoxGeometry(iw,.08,id),piso);pm.position.set(0,F0+.04,0);g.add(pm);
  const ce=new T.Mesh(new T.BoxGeometry(iw,.12,id),M.woodH);ce.position.set(0,top+.06,0);g.add(ce);
  {const nb=Math.max(2,Math.round(iw/1.5));for(let i=1;i<nb;i++){const b=new T.Mesh(new T.BoxGeometry(.18,.18,id),M.woodDark);b.position.set(-iw/2+i*iw/nb,top-.09,0);g.add(b);}}
  const colis=[];const y=F0+.08,s=px<=0?1:-1;
  const ok=mobilia(l,g,{iw,id,y,top,s,px,pw,colis,Rr:o.Rr});
  const merged=fundeGrupo(g,'Cidade Aurora · interior · '+(l.nome||l.tipo));merged.position.copy(g.position);merged.rotation.copy(g.rotation);merged.visible=false;raiz.add(merged);
  // âncora da sala (vilas-mundo.js: chão de dentro, câmera, porta com E)
  const a=new T.Object3D();a.position.set(l.x,FY,l.z);a.rotation.y=l.ry;a.name='Sala da casa';raiz.add(a);a.updateMatrixWorld(true);
  a.userData.rooms=[{x:0,z:0,hw:iw/2-.12,hd:id/2-.12,y:F0+.08,top:top-.08}];
  a.userData.floor={W:w,D:d,y:F0+.08,step:{x0:px-pw/2-.2,x1:px+pw/2+.2,z0:d/2-.35,z1:d/2+.75,y:F0*.55}};
  // folha da porta (abre para dentro com E)
  const pv=new T.Group();pv.position.set(px-pw/2+.04,F0,d/2-WT-.02);a.add(pv);
  {const pick=new T.Mesh(caixaClique,pickM);pick.scale.set(pw-.06,ph-.06,.12);pick.position.set((pw-.06)/2,(ph-.06)/2,0);pick.visible=false;pv.add(pick);
   portasInst.push({pv,w:pw-.06,h:ph-.06,k:l.tipo==='elegante'||l.tipo==='hotel'?1:0,cor:o.pal.madeira.clone().multiplyScalar(1.25),a,l});}
  const its=[{id:1,kind:'door',tgt:0,cur:0,pv}],cen={1:{p:new T.Vector3(px,F0+ph/2,d/2-WT/2)}};
  const c=Math.cos(l.ry),sn=Math.sin(l.ry),Lw=(lx,lz)=>[l.x+lx*c+lz*sn,l.z-lx*sn+lz*c];
  {const [wx,wz]=Lw(px,d/2-WT/2);const bx=O.addBox({x:wx,z:wz,hw:pw/2,hd:WT/2+.05,rot:l.ry});if(bx)bx.enabled=()=>its[0].cur<.35;}
  a.userData.casa={ctx:{centers:cen,list:its},
   update(dt){for(const it of its){const k=Math.min(1,dt*3.2);it.cur+=(it.tgt-it.cur)*k;if(Math.abs(it.tgt-it.cur)<.002)it.cur=it.tgt;it.pv.rotation.y=it.cur*PI*.5;}},
   pick(rc){for(const it of its)if(rc.intersectObject(it.pv,true).length)return it.id;return 0;},
   toggleId(id){const it=its.find(q=>q.id===id);if(it)it.tgt=it.tgt>0?0:1;},set(){},roof(){}};
  (window.arcanoSalasVilas=window.arcanoSalasVilas||[]).push(a);
  // colisão das paredes (com vão na porta) e dos móveis
  const seg=(ax,az,hx,hz)=>{if(hx<=.02||hz<=.02)return;const [wx,wz]=Lw(ax,az);O.addBox({x:wx,z:wz,hw:hx,hd:hz,rot:l.ry});};
  {const u0=px-pw/2,u1=px+pw/2;seg((-w/2+u0)/2,d/2-WT/2,(u0+w/2)/2,WT/2+.05);seg((u1+w/2)/2,d/2-WT/2,(w/2-u1)/2,WT/2+.05);}
  seg(0,-d/2+WT/2,w/2,WT/2+.05);seg(w/2-WT/2,0,WT/2+.05,d/2);seg(-w/2+WT/2,0,WT/2+.05,d/2);
  for(const q of colis)seg(q.x,q.z,q.hw,q.hd);
  salas.push({l,merged,a,x:l.x,z:l.z,R:Math.max(w,d)/2});}

 // ---------- móveis por tipo ----------
 function mobilia(l,g,o){const {iw,id,y,top,s,px,colis}=o,ix=iw/2,iz=id/2,Rm=AM.rng(l.seed+7);
  const sala=(tema,extra)=>{AM.sala(g,Object.assign({iw,id,y,top,s,portas:[{x:px,w:1.6}],v:l.v,tema,colisores:colis},extra||{}));};
  if(l.tipo==='simples'){sala(null,{pequena:iw<4.2});return true;}
  if(l.tipo==='elegante'){sala(['estudo','quarto','alfaiataria'][l.v%3]);return true;}
  if(l.tipo==='taverna'){sala('taverna');const n0=g.children.length;
   for(let k=0;k<Math.floor(iw/2.6);k++){const mx=-ix+1.6+k*2.6,mz=iz-2.0;if(Math.abs(mx-px)<1.6)continue;AM.mesaRedonda(g,y,mx,mz,Rm);for(let q=0;q<3;q++){const an=q/3*TAU+.6;AM.banquinho(g,y,mx+Math.cos(an)*.75,mz+Math.sin(an)*.75);}}
   AM.mesaLonga(g,y,0,-iz+2.4,Math.min(3.2,iw*.4),l.v);AM.banco(g,y,0,-iz+1.75,Math.min(3,iw*.38),0);AM.banco(g,y,0,-iz+3.05,Math.min(3,iw*.38),0);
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
  sala(null);return true;}
 function colisoesDe(g,n0,out,y,ix,iz){g.updateWorldMatrix(true,true);const inv=new T.Matrix4().copy(g.matrixWorld).invert(),b=new T.Box3(),t=new T.Box3(),m4=new T.Matrix4();
  for(let i=n0;i<g.children.length;i++){b.makeEmpty();g.children[i].traverse(q=>{if(!q.isMesh||!q.geometry)return;if(!q.geometry.boundingBox)q.geometry.computeBoundingBox();m4.multiplyMatrices(inv,q.matrixWorld);t.copy(q.geometry.boundingBox).applyMatrix4(m4);b.union(t);});
   if(b.isEmpty())continue;const sy=b.max.y-b.min.y;if(sy<.15||b.min.y>y+.7)continue;const hw=(b.max.x-b.min.x)/2,hd=(b.max.z-b.min.z)/2;if(hw*hd<.02)continue;out.push({x:(b.min.x+b.max.x)/2,z:(b.min.z+b.max.z)/2,hw:hw+.04,hd:hd+.04});}}
 // peças próprias da cidade (caixas simples com os materiais dos móveis)
 function rackArmas(g,x,y,z,ry,v){const p=new T.Group();p.position.set(x,y,z);p.rotation.y=ry;g.add(p);const W=1.5;
  mesh(p,new T.BoxGeometry(W,.08,.32),AMM.movel,0,.35,0);mesh(p,new T.BoxGeometry(W,.08,.14),AMM.movel,0,1.6,-.08);for(const s of [-1,1])mesh(p,new T.BoxGeometry(.08,1.75,.3),AMM.movel,s*W/2,.88,-.01);
  for(let k=0;k<5;k++){const xx=-W/2+.22+k*(W-.44)/4,tipo=(k+v)%3;
   if(tipo===0){mesh(p,new T.BoxGeometry(.06,.95,.02),M.iron,xx,1.0,-.04);mesh(p,new T.BoxGeometry(.24,.05,.06),M.gold,xx,.5,-.04);mesh(p,new T.CylinderGeometry(.025,.025,.22,6),AMM.escuro||M.woodDark,xx,.36,-.04);}
   else if(tipo===1){mesh(p,new T.CylinderGeometry(.02,.02,1.7,6),M.woodDark,xx,.95,-.06);mesh(p,new T.ConeGeometry(.05,.22,4),M.iron,xx,1.9,-.06);}
   else{mesh(p,new T.CylinderGeometry(.025,.025,1.0,6),M.woodDark,xx,.85,-.05);mesh(p,new T.BoxGeometry(.3,.22,.04),M.iron,xx+.1,1.25,-.05);}}
  const sh=mesh(p,new T.CylinderGeometry(.32,.32,.05,16),[M.red,M.blue,M.green][v%3],0,1.25,-.17,0,PI/2);mesh(p,new T.SphereGeometry(.07,8,6),M.gold,0,1.25,-.2);}
 function armadura(g,x,y,z){const p=new T.Group();p.position.set(x,y,z);g.add(p);mesh(p,new T.CylinderGeometry(.25,.3,.06,12),AMM.movel,0,.03,0);mesh(p,new T.CylinderGeometry(.03,.03,1.1,6),M.woodDark,0,.6,0);
  mesh(p,new T.CylinderGeometry(.2,.26,.55,10),M.iron,0,1.25,0);mesh(p,new T.SphereGeometry(.16,10,8),M.iron,0,1.7,0);for(const s of [-1,1])mesh(p,new T.SphereGeometry(.11,8,6),M.iron,s*.28,1.45,0);mesh(p,new T.BoxGeometry(.18,.05,.03),M.gold,0,1.72,.14);}
 function bigorna(g,x,y,z){mesh(g,new T.CylinderGeometry(.28,.34,.5,10),AMM.movel,x,y+.25,z);mesh(g,new T.BoxGeometry(.7,.18,.26),M.iron,x,y+.6,z);mesh(g,new T.ConeGeometry(.12,.3,6),M.iron,x+.48,y+.62,z,0,0,-PI/2);mesh(g,new T.BoxGeometry(.32,.16,.2),M.iron,x,y+.43,z);}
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
 function terraco(l,Bx){const w=l.w,d=l.d,cw=cor('#6b4630');Bx.push(l.x,FY,l.z,l.ry,true);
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
  for(const s of [-1,1]){const q=Wd(s*w*.22,-.4);O.addCircle(q.x,q.z,.95);const b=Wd(s*(w/2-.6),-d/2+.6);O.addCircle(b.x,b.z,.45);}
  (window.arcanoGroundOverrides=window.arcanoGroundOverrides||[]).push((x,z)=>{const dx=x-l.x,dz=z-l.z,lx=dx*c-dz*sn,lz=dx*sn+dz*c;return Math.abs(lx)<w/2&&lz>-d/2&&lz<d/2-.6?FY+.16:null;});
  {const cz=-.3;chaoExtra.push({x:l.x+cz*sn,z:l.z+cz*c,ry:l.ry,hw:w/2,hd:(d-.6)/2,y:FY+.16});}}
 function jardim(l,Bx){const w=l.w,d=l.d;Bx.push(l.x,FY,l.z,l.ry,true);
  {const g=new T.PlaneGeometry(w-.4,d-.4);g.rotateX(-PI/2);Bx.add('grama',g,0,.06,0,0);}
  for(const sz of [-1,1])Bx.box('folhaEsc',w-.2,.55,.45,0,.3,sz*(d/2-.25));for(const sx of [-1,1])Bx.box('folhaEsc',.45,.55,d-1,sx*(w/2-.25),.3,0);
  for(let i=0;i<10;i++){const a=i/10*TAU;Bx.sph('liso',.13,Math.cos(a)*1.0,.25,Math.sin(a)*1.0+d*.15,{seg:6,cor:FLOR[i%FLOR.length]});}
  Bx.pop();arvores.push({x:l.x,z:l.z,tipo:'redonda',s:.8+(l.v%3)*.1});
  const c=Math.cos(l.ry),sn=Math.sin(l.ry);bancos.push({x:l.x+(-w*.25)*c+(d*.22)*sn,z:l.z-(-w*.25)*sn+(d*.22)*c,ry:l.ry});
  O.addBox({x:l.x-(d/2-.25)*sn*0+(d/2-.25)*sn,z:l.z+(d/2-.25)*c,hw:w/2,hd:.25,rot:l.ry});O.addBox({x:l.x-(d/2-.25)*sn,z:l.z-(d/2-.25)*c,hw:w/2,hd:.25,rot:l.ry});}

 /* ===== enfeites das ruas e praças ===== */
 const arvores=[],bancos=[];
 const BxEm=(x,z)=>{const pp=polar(x,z),k=''+(Math.floor(angN(pp.a)/(45*DEG))%8);if(!ext.has(k))ext.set(k,Builder());return ext.get(k);};
 const BdEm=(x,z)=>{const pp=polar(x,z),k=(Math.floor(angN(pp.a)/(45*DEG))%8)+(pp.r>RUA.comercio[1]?'C':'AB');if(!det.has(k))det.set(k,Builder());return det.get(k);};
 const portas=()=>lotes.filter(l=>l.porta).map(l=>l.porta);
 function poste(x,z,braco){const B=BxEm(x,z);B.cyl('pedra',.24,.3,.32,x,FY,z,8,{cor:cor('#8a8478')});B.cyl('ferro',.07,.09,3.2,x,FY+.3,z,8);B.cyl('ferro',.13,.1,.16,x,FY+3.5,z,8);
  B.box('lanterna',.34,.44,.34,x,FY+3.88,z);B.add('ferro',new T.ConeGeometry(.3,.28,4),x,FY+4.24,z,PI/4);B.sph('ferro',.06,x,FY+4.42,z,{seg:6});
  for(const [dx,dz] of [[.17,.17],[-.17,.17],[.17,-.17],[-.17,-.17]])B.box('ferro',.03,.46,.03,x+dx,FY+3.88,z+dz);O.addCircle(x,z,.28);}
 function banco(x,z,ry){const B=BdEm(x,z);B.push(x,FY,z,ry);for(const s of [-1,1])B.box('pedra',.16,.42,.48,s*.75,.21,0,0,{cor:cor('#a9a299')});
  B.box('madeira',1.8,.08,.5,0,.46,0,0,{cor:cor('#7a5236')});B.box('madeira',1.8,.36,.06,0,.78,-.24,0,{cor:cor('#7a5236')});for(const s of [-1,1])B.box('ferro',.05,.4,.05,s*.75,.64,-.24);B.pop();
  O.addBox({x,z,hw:.95,hd:.3,rot:ry});}
 const livreEm=(x,z,folga)=>{const pp=polar(x,z);for(const q of portas())if(Math.hypot(x-q.x,z-q.z)<(folga||1.9))return false;
  for(const p of PRACAS){const w=P(p.r,p.a*DEG);if(Math.hypot(x-w.x,z-w.z)<p.R+.8)return false;}
  {const w=P(CHAF.r,90*DEG);if(Math.hypot(x-w.x,z-w.z)<CHAF.R+.8)return false;}
  for(const deg of RADIAIS){const da=dAng(pp.a,deg*DEG);if(Math.cos(da)>0&&Math.abs(pp.r*Math.sin(da))<(deg===90?AV_HW:RAD_HW)+.9)return false;}
  if(Math.abs(x-C.x)<FEIRA.hw+.5&&z>C.z&&pp.r>FEIRA.r0-1&&pp.r<FEIRA.r1+1)return false;
  for(const rv of reservas){const c=Math.cos(rv.ry),s=Math.sin(rv.ry),dx=x-rv.x,dz=z-rv.z,lx=dx*c-dz*s,lz=dx*s+dz*c;if(Math.abs(lx)<rv.w/2+.6&&Math.abs(lz)<rv.d/2+.6)return false;}
  for(const l of lotes){const c=Math.cos(l.ry),s=Math.sin(l.ry),dx=x-l.x,dz=z-l.z,lx=dx*c-dz*s,lz=dx*s+dz*c;if(Math.abs(lx)<l.w/2+.5&&Math.abs(lz)<l.d/2+.5)return false;}
  return true;};
 // prédios e extensões dos lotes primeiro (os postes e bancos precisam saber onde ficam as portas)
 for(const l of lotes){try{if(l.tipo==='forja')forjaAberta(l,BxDe(l));else if(l.tipo==='terraco')terraco(l,BxDe(l));else if(l.tipo==='jardim')jardim(l,BxDe(l));else predio(l,BxDe(l));}catch(e){console.warn('[Cidade] prédio',l.nome||l.tipo,e);}}
 // postes: alameda (lado das casas), Rua do Comércio (dos dois lados, alternando), Rua da Muralha (lado de dentro), ruas radiais
 const fila=(r,passo,fase)=>{const n=Math.round(TAU*r/passo);for(let i=0;i<n;i++){const a=(i+fase)/n*TAU,q=P(r,a);if(livreEm(q.x,q.z))poste(q.x,q.z);}};
 fila(RUA.alameda[1]+.6,17,.25);fila(RUA.comercio[0]-.55,19,.0);fila(RUA.comercio[1]+.55,19,.5);fila(RUA.muralha[0]-.55,21,.3);
 for(const deg of RADIAIS){const a=deg*DEG,d={x:Math.cos(a),z:Math.sin(a)},n={x:-d.z,z:d.x},hw=deg===90?AV_HW+.6:RAD_HW+.6;
  for(let r=80,k=0;r<117;r+=9,k++){const s=k%2?1:-1,x=C.x+d.x*r+n.x*s*hw,z=C.z+d.z*r+n.z*s*hw;let ok=true;for(const q of portas())if(Math.hypot(x-q.x,z-q.z)<1.9)ok=false;
   for(const p of PRACAS){const w=P(p.r,p.a*DEG);if(Math.hypot(x-w.x,z-w.z)<p.R+.8)ok=false;}{const w=P(CHAF.r,90*DEG);if(Math.hypot(x-w.x,z-w.z)<CHAF.R+.8)ok=false;}
   if(Math.abs(polar(x,z).r-(RUA.comercio[0]+RUA.comercio[1])/2)<4.2)ok=false;if(ok)poste(x,z);}}
 // árvores no pé do morro (lado de dentro da alameda), ciprestes alternados com árvores redondas
 {const n=Math.round(TAU*66.8/13);for(let i=0;i<n;i++){const a=(i+.5)/n*TAU;if(Math.abs(dAng(a,90*DEG))*66.8<9)continue;let perto=false;for(const pt of PORTAIS)if(Math.abs(dAng(a,pt.a*DEG))*66.8<6)perto=true;if(perto)continue;
  const q=P(65.6,a);arvores.push({x:q.x,z:q.z,tipo:i%2?'cipreste':'redonda',s:.9+(i%3)*.08});}}
 // praças: peça do centro, bancos, postes e árvores na borda
 for(const p of PRACAS){const w=P(p.r,p.a*DEG),B=BxEm(w.x,w.z);
  for(let k=0;k<4;k++){const a=k/4*TAU+PI/4,bx=w.x+Math.cos(a)*(p.R-2.2),bz=w.z+Math.sin(a)*(p.R-2.2);if(p.tipo!=='mercado')bancos.push({x:bx,z:bz,ry:ryDe(w.x-bx,w.z-bz)});
   const lx=w.x+Math.cos(a+PI/4)*(p.R-.7),lz=w.z+Math.sin(a+PI/4)*(p.R-.7);let ok=true;for(const deg of RADIAIS){const da=dAng(polar(lx,lz).a,deg*DEG);if(Math.cos(da)>0&&Math.abs(polar(lx,lz).r*Math.sin(da))<RAD_HW+.5)ok=false;}
   if(Math.abs(polar(lx,lz).r-(RUA.comercio[0]+RUA.comercio[1])/2)<3.4)ok=false;if(ok)poste(lx,lz);}
  for(let k=0;k<4;k++){const a=k/4*TAU,tx=w.x+Math.cos(a)*(p.R-1.4),tz=w.z+Math.sin(a)*(p.R-1.4);let ok=true;for(const deg of RADIAIS){const da=dAng(polar(tx,tz).a,deg*DEG);if(Math.cos(da)>0&&Math.abs(polar(tx,tz).r*Math.sin(da))<RAD_HW+.8)ok=false;}
   if(Math.abs(polar(tx,tz).r-(RUA.comercio[0]+RUA.comercio[1])/2)<3.6)ok=false;if(ok)arvores.push({x:tx,z:tz,tipo:p.tipo==='chafariz'?'cerejeira':'redonda',s:.7});}
  if(p.tipo==='poco')poco(B,w.x,w.z);else if(p.tipo==='estatua')estatua(B,w.x,w.z,ryDe(C.x-w.x,C.z-w.z));else if(p.tipo==='chafariz')fonte(B,w.x,w.z);
  else{for(let k=0;k<5;k++){const a=k/5*TAU+.3,bx=w.x+Math.cos(a)*5.2,bz=w.z+Math.sin(a)*5.2;banca(bx,bz,ryDe(w.x-bx,w.z-bz),k);}poco(B,w.x,w.z,true);}
  DADOS.lugares.push({nome:p.nome,x:w.x,z:w.z});}
 // feira na avenida: bancas dos dois lados
 for(const s of [-1,1])for(let k=0;k<4;k++){const r=FEIRA.r0+1.8+k*2.9,x=C.x+s*(AV_HW+2.2),z=C.z+r;banca(x,z,s>0?-PI/2:PI/2,k+(s>0?4:0));
  if(k%2===0){const x2=C.x+s*(FEIRA.hw-1.6),z2=z+1.4;banca(x2,z2,s>0?-PI/2:PI/2,k+2);}}
 DADOS.lugares.push({nome:'Feira do Portão',x:C.x+8,z:C.z+111});
 function banca(x,z,ry,v){const B=BxEm(x,z),ct=[cor('#b8452c'),cor('#2f6fae'),cor('#4e8f45'),cor('#c99a2e'),cor('#8a3f8f')][v%5],cw=cor('#6b4630');B.push(x,FY,z,ry);
  for(const sx of [-1,1])for(const sz of [-1,1])B.box('madeira',.1,sz>0?2.1:2.5,.1,sx*1.05,sz>0?1.05:1.25,sz*.5,0,{cor:cw});
  B.box('madeira',2.2,.08,1.1,0,.86,0,0,{cor:cor('#9a7650')});B.box('madeira',2.2,.7,.06,0,.5,.52,0,{cor:cw});
  B.add('toldo',toldoGeo(2.6,1.5,.5),0,2.55,.05,0,{keepUV:true,cor:ct});
  const bens=[['#d9443a','#e8b84a','#6aa84f'],['#5a8fe0','#f0e2c6','#ff7aa8'],['#e8b84a','#d9443a','#f0a040']][v%3].map(h=>new T.Color(h)),Bg=BdEm(x,z);Bg.push(x,FY,z,ry);
  for(let i=0;i<9;i++)Bg.sph('liso',.12,-.8+(i%5)*.4,1.0,-.25+Math.floor(i/5)*.3,{seg:6,cor:bens[i%3]});Bg.pop();
  B.cyl('madeira',.26,.26,.5,-1.5,0,.2,10,{cor:cw});B.box('madeira',.5,.4,.5,1.5,.2,.3,.3,{cor:cor('#9a7650')});B.pop();
  O.addBox({x,z,hw:1.2,hd:.6,rot:ry});}
 function poco(B,x,z,pequeno){const k=pequeno?.8:1;B.cyl('pedra',1.1*k,1.2*k,.9,x,FY,z,16,{cor:cor('#a49c90')});B.cyl('agua',.95*k,.95*k,.04,x,FY+.6,z,16);
  if(!pequeno){for(const s of [-1,1])B.box('madeira',.14,2.2,.14,x+s*.95,FY+1.1,z,0,{cor:cor('#6b4630')});B.box('madeira',2.1,.1,.1,x,FY+1.9,z,0,{cor:cor('#6b4630')});
   const tel=new T.Group();VM.gableRoof(tel,2.6,1.6,.7,CM.telha,null,0,0,0,.25,.2,2);tel.position.set(x,FY+2.15,z);B.absorve(tel,m=>m===CM.telha?'telha':null,{cor:cor('#b5523e')});
   B.cyl('madeira',.18,.14,.26,x,FY+1.2,z+.1,8,{cor:cor('#5a3a24')});B.barra('ferro',[x,FY+1.9,z],[x,FY+1.46,z+.1],.01);}
  O.addCircle(x,z,1.25*k);}
 function estatua(B,x,z,ry){const bz=cor('#6f9a86'),mr=cor('#e8e2d6');B.push(x,FY,z,ry);
  B.box('pedra',2.6,.4,2.6,0,.2,0,0,{cor:mr});B.box('pedra',1.8,1.6,1.8,0,1.2,0,0,{cor:mr});B.box('pedra',2.1,.2,2.1,0,2.1,0,0,{cor:mr});
  // cavaleiro de bronze: pernas, cota, peito, cabeça com elmo, capa, espada erguida e escudo
  const y=2.2;for(const s of [-1,1])B.box('liso',.22,.95,.26,s*.17,y+.48,0,0,{cor:bz});B.cyl('liso',.36,.42,.5,0,y+.95,0,10,{cor:bz});B.cyl('liso',.34,.3,.62,0,y+1.45,0,10,{cor:bz});
  B.sph('liso',.21,0,y+1.98,0,{cor:bz});B.cyl('liso',.23,.22,.12,0,y+2.12,0,10,{cor:bz});B.box('liso',.72,1.3,.08,0,y+1.35,-.3,0,{rx:.12,cor:bz});
  B.viga('liso',[.3,y+1.65,0],[.55,y+2.25,.15],.13,.13,{cor:bz});B.box('liso',.07,1.3,.03,.58,y+2.95,.2,0,{rz:-.12,cor:bz});B.box('liso',.36,.06,.08,.56,y+2.3,.17,0,{cor:bz});
  B.cyl('liso',.45,.45,.06,-.42,y+1.35,.18,14,{rz:PI/2,rx:PI/2,cor:bz});B.pop();O.addBox({x,z,hw:1.35,hd:1.35,rot:ry});
  DADOS.estatua={x,z};}
 function fonte(B,x,z){const mr=cor('#d9d4ca');B.cyl('pedra',2.9,3.1,.7,x,FY,z,8,{cor:mr});B.cyl('agua',2.65,2.65,.05,x,FY+.55,z,8);
  B.cyl('pedra',.45,.6,1.6,x,FY+.5,z,10,{cor:mr});B.cyl('pedra',1.2,.5,.35,x,FY+2.0,z,14,{cor:mr});B.cyl('agua',1.05,1.05,.04,x,FY+2.32,z,14);
  B.cyl('pedra',.16,.22,.8,x,FY+2.3,z,8,{cor:mr});B.sph('pedra',.24,x,FY+3.2,z,{cor:mr});O.addCircle(x,z,3.1);}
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

 for(const b of bancos)banco(b.x,b.z,b.ry);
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
    lista.forEach((a,i)=>{M4.compose(V3.set(a.x,FY-.05,a.z),Q.setFromEuler(E3.set(0,(a.x*7.3+a.z*3.1)%TAU,0)),S3.setScalar(a.s||1)).multiply(m.matrixWorld);im.setMatrixAt(i,M4);});
    im.instanceMatrix.needsUpdate=true;if(im.computeBoundingSphere)im.computeBoundingSphere();else im.frustumCulled=false;raiz.add(im);});
   for(const a of lista)O.addCircle(a.x,a.z,.42);}}}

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
   for(let k=0;k*2<L1-L0-1;k++)BT.box('muralha',1.3,1.7,.9,L0+.8+k*2,t.wallH+.85,th/2-.45,0);
   BT.box('muralha',L1-L0,1,.6,(L0+L1)/2,t.wallH+.5,-th/2+.3,0);
   for(const zz of [-th/2-.05,th/2+.05])for(let k=0;k<=10;k++){const a=PI*k/10;BT.box('muralha',.9,.75,.3,Math.cos(a)*(AW/2+.35),AH+Math.sin(a)*(AW/2+.35),zz,0,{rz:a-PI/2});}}
  // portal do lado da cidade: pilares, abóbada curta, placa e lanternas
  const zi=-th/2,zo=th/2,LEXT=11;
  for(const s of [-1,1]){BT.box('muralha',1.3,AH+2.6,3.4,s*(AW/2+.65),(AH+2.6)/2-.2,zi-1.7,0);BT.box('lanterna',.3,.4,.3,s*(AW/2+.2),AH-.6,zi-3.2,0);BT.box('ferro',.36,.08,.36,s*(AW/2+.2),AH-.36,zi-3.2,0);}
  {const g=new T.CylinderGeometry(AW/2+1.3,AW/2+1.3,3.4,16,1,true,PI/2,PI);g.rotateX(PI/2);g.translate(0,AH,zi-1.7);BT.add('muralha',g,0,0,0,0);
   const gi=new T.CylinderGeometry(AW/2,AW/2,3.4+th+LEXT,16,1,true,PI/2,PI);gi.rotateX(PI/2);gi.translate(0,AH,(zi-3.4+zo+LEXT)/2);BT.add('abobada',gi,0,0,0,0);}
  placaNome(BT,'Túnel · '+(site?site.nome:t.id),0,AH+AW/2+1.0,zi-3.45,PI,3.6);
  // extensão do lado de fora: galeria abobadada coberta de terra, saída com arco e lanternas
  for(const s of [-1,1])BT.box('muralha',1.0,AH+.4,LEXT,s*(AW/2+.5),(AH+.4)/2-.2,zo+LEXT/2,0);
  {const g=new T.CylinderGeometry(AW/2+1.0,AW/2+1.0,LEXT,16,1,true,PI/2,PI);g.rotateX(PI/2);g.translate(0,AH,zo+LEXT/2);BT.add('muralha',g,0,0,0,0);
   const m=new T.CylinderGeometry(AW/2+2.4,AW/2+2.4,LEXT-1,18,1,true,PI/2,PI);m.rotateX(PI/2);m.scale(1.25,.7,1);m.translate(0,AH-1.1,zo+LEXT/2-.3);BT.add('grama',m,0,0,0,0);}
  for(const s of [-1,1]){BT.box('muralha',1.3,AH+2.4,1.2,s*(AW/2+.65),(AH+2.4)/2-.2,zo+LEXT+.4,0);BT.box('lanterna',.3,.4,.3,s*(AW/2+.65),AH+1.6,zo+LEXT+1.05,0);}
  BT.box('muralha',AW+2.6,1.0,1.2,0,AH+AW/2+.6,zo+LEXT+.4,0);
  placaNome(BT,'Cidade Aurora',0,AH+AW/2+1.45,zo+LEXT+1.05,0,3.2);
  for(let z=zi-2.6;z<zo+LEXT-1;z+=3.6)for(const s of [-1,1])BT.box('lanterna',.18,.26,.18,s*(AW/2-.12),AH-.2,z,0);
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
 const podaFloresta=()=>{const f=window.arcanoIsland&&window.arcanoIsland.forest;if(!f||!f.spots){setTimeout(podaFloresta,2000);return;}let n=0;
  for(let i=f.spots.length-1;i>=0;i--){const s=f.spots[i];for(const q of corredores){const vx=q.x2-q.x1,vz=q.z2-q.z1,l2=vx*vx+vz*vz||1;let k=((s.x-q.x1)*vx+(s.z-q.z1)*vz)/l2;k=clamp(k,0,1);if(Math.hypot(s.x-q.x1-vx*k,s.z-q.z1-vz*k)<q.r+1.5){f.spots.splice(i,1);n++;break;}}}
  DADOS.arvoresPodadas=n;if(n)console.info('[Cidade] '+n+' árvores tiradas das estradas dos túneis');};
 podaFloresta();

 // ---------- túneis mágicos: entrada no pé do morro, véu que leva longe; portal de volta no destino ----------
 const veu=new T.MeshBasicMaterial({map:veuTex(),transparent:true,opacity:.9,depthWrite:false,side:T.DoubleSide,toneMapped:false});
 veu.map.center.set(.5,.5);veu.name='Véu do túnel mágico';
 const portalArco=(B,x,y,z,ry,o)=>{o=o||{};const AW=3.4,AH=2.9,cr=cor('#e6e1d6'),cs=cor('#bfc8d8');B.push(x,y,z,ry,true);
  // corpo de pedra (meio enterrado no morro quando o.morro), arco, runas, cristais
  const W=o.morro?8:5.4,D=o.morro?3.4:1.4,Hh=o.morro?6.4:5.6;
  {const sh=new T.Shape();sh.moveTo(-W/2,-1.4);sh.lineTo(W/2,-1.4);sh.lineTo(W/2,Hh);sh.lineTo(-W/2,Hh);sh.lineTo(-W/2,-1.4);   // a base desce mais que o furo do arco (senão o furo não é recortado)
   const h=new T.Path();h.moveTo(-AW/2,-.7);h.lineTo(AW/2,-.7);h.lineTo(AW/2,AH);h.absarc(0,AH,AW/2,0,PI,false);h.lineTo(-AW/2,-.7);sh.holes.push(h);
   const g=new T.ExtrudeGeometry(sh,{depth:D,bevelEnabled:false,curveSegments:16});g.translate(0,0,-D);B.add('pedra',g,0,0,0,0,{cor:cr});}
  B.box('pedra',W+.5,.4,D+.5,0,Hh+.2,-D/2,0,{cor:cs});B.box('pedra',W*.6,.6,D*.6,0,Hh+.7,-D/2,0,{cor:cs});
  for(let k=0;k<=12;k++){const a=PI*k/12;B.box('runa',.34,.18,.12,Math.cos(a)*(AW/2+.32),AH+Math.sin(a)*(AW/2+.32),.07,0,{rz:a-PI/2});}
  for(const s of [-1,1]){B.box('pedra',.8,AH+.4,.8,s*(AW/2+1.25),(AH+.4)/2-.6,.2,0,{cor:cs});B.add('runa',new T.OctahedronGeometry(.32,0),s*(AW/2+1.25),AH+.5,.2,0,{sy:1.7});}
  // fundo do túnel (abóbada curta) e o véu
  B.box('pedra',AW+.6,AH+AW/2+.9,.3,0,(AH+AW/2+.9)/2-.6,-D-.15,0,{cor:cor('#2a2633')});
  B.box('rua',AW+1.6,.12,D+(o.morro?1.9:2.6),0,.04,-D/2+(o.morro?.95:1.3),0);
  B.pop();
  const m=new T.Mesh((()=>{const s=new T.Shape();s.moveTo(-AW/2,0);s.lineTo(AW/2,0);s.lineTo(AW/2,AH);s.absarc(0,AH,AW/2,0,PI,false);s.lineTo(-AW/2,0);const g=new T.ShapeGeometry(s,16);const uv=g.attributes.uv,p=g.attributes.position;for(let i=0;i<p.count;i++)uv.setXY(i,p.getX(i)/AW+.5,p.getY(i)/(AH+AW/2));return g;})(),veu);
  m.position.set(x,y+.05,z);m.rotation.y=ry;m.translateZ(-(o.morro?D-1.0:D*.5));m.name='Cidade Aurora · véu do túnel mágico';m.renderOrder=4;raiz.add(m);
  const c=Math.cos(ry),sn=Math.sin(ry),Wd=(lx,lz)=>({x:x+lx*c+lz*sn,z:z-lx*sn+lz*c});
  for(const s of [-1,1]){const q=Wd(s*(W+AW)/4+s*.2,-D/2);O.addBox({x:q.x,z:q.z,hw:(W-AW)/4,hd:D/2,rot:ry});const q2=Wd(s*(AW/2+1.25),.2);O.addCircle(q2.x,q2.z,.5);}
  {const q=Wd(0,-D-.3);O.addBox({x:q.x,z:q.z,hw:AW/2,hd:.3,rot:ry});}
  (window.arcanoGroundOverrides=window.arcanoGroundOverrides||[]).push((px,pz)=>{const dx=px-x,dz=pz-z;if(dx*dx+dz*dz>64)return null;const lx=dx*c-dz*sn,lz=dx*sn+dz*c;return Math.abs(lx)<AW/2+.8&&lz>-D&&lz<2.6?y+.1:null;});
  {const cz=(2.6-D)/2;chaoExtra.push({x:x+cz*sn,z:z+cz*c,ry,hw:AW/2+.8,hd:(2.6+D)/2,y:y+.1});}
  return {x,z,y,ry,gat:{x:Wd(0,o.morro?-D+1.0:-D*.5),hw:AW/2-.2,hd:.75},saida:Wd(0,3.2),D};};
 const destinos={};
 // portal de volta: o lugar mais plano e livre perto da referência (entrada da mina, chegada ao porto), de frente para ela,
 // fora da estrada que chega lá (antes um ficou dentro do armazém do porto e outro na encosta da mina)
 const lugarPlano=(fx,fz,estrada,r0,r1)=>{const H=window.arcanoIslandHeight;let best=null;
  for(let r=r0;r<=r1;r+=1.5)for(let k=0;k<24;k++){const an=k/24*TAU,x=fx+Math.cos(an)*r,z=fz+Math.sin(an)*r,ry=ryDe(fx-x,fz-z),c=Math.cos(ry),sn=Math.sin(ry);let lo=1e9,hi=-1e9,ruim=0;
   for(const [lx,lz] of [[-3,-1.8],[3,-1.8],[-3,.8],[3,.8],[0,3.4],[-1.8,3.4],[1.8,3.4],[0,0]]){const px=x+lx*c+lz*sn,pz=z-lx*sn+lz*c,h=H(px,pz);lo=Math.min(lo,h);hi=Math.max(hi,h);
    for(const [ex,ez] of [[1.2,0],[-1.2,0],[0,1.2],[0,-1.2]])if(O.blocked&&O.blocked(px+ex,pz+ez,px,pz))ruim++;
    const w=window.arcanoOuterWater&&window.arcanoOuterWater(px,pz);if(w&&w.depth>.02)ruim+=5;}
   if(estrada){const vx=estrada[2]-estrada[0],vz=estrada[3]-estrada[1],l2=vx*vx+vz*vz||1;let t=((x-estrada[0])*vx+(z-estrada[1])*vz)/l2;t=clamp(t,0,1);if(Math.hypot(x-estrada[0]-vx*t,z-estrada[1]-vz*t)<5)ruim+=4;}
   const nota=(hi-lo)*6+ruim*3+r*.08;if(!best||nota<best.nota)best={x,z,ry,nota,dy:hi-lo};}
  return best;};
 {const I2=window.arcanoIsland,ps=I2&&I2.portSite;if(ps){const ch=ps.at(I2.radius-62,0),ant=ps.at(I2.radius-90,0);const q=lugarPlano(ch.x,ch.z,[ant.x,ant.z,ch.x,ch.z],7,16);if(q)destinos.porto=q;}
  for(const m of (window.arcanoMinas||[])){if(!m.front)continue;const q=lugarPlano(m.front[0],m.front[1],m.road?[m.road[0],m.road[1],m.front[0],m.front[1]]:null,6,15);if(q)destinos[m.id]=q;}}
 for(const pt of PORTAIS){try{const a=pt.a*DEG,q=P(67.9,a),ry=ryDe(Math.cos(a),Math.sin(a));
  const ida=portalArco(BT,q.x,FY-.07,q.z,ry,{morro:true});
  {const c=Math.cos(ry),sn=Math.sin(ry);placaNome(BT,'Túnel mágico · '+pt.nome,q.x+.12*sn,FY+5.35,q.z+.12*c,ry,4.2);}
  const d=destinos[pt.id];let volta=null;
  if(d){const H=window.arcanoIslandHeight,dy=Math.max(H(d.x,d.z),H(d.x+2,d.z),H(d.x-2,d.z),H(d.x,d.z+2),H(d.x,d.z-2));volta=portalArco(BT,d.x,dy,d.z,d.ry,{});placaNome(BT,'Túnel mágico · Cidade Aurora',d.x+.12*Math.sin(d.ry),dy+4.95,d.z+.12*Math.cos(d.ry),d.ry,3.8);
   (window.arcanoNoGrass=window.arcanoNoGrass||[]).push((x,z)=>Math.hypot(x-d.x,z-d.z)<4.5);corredores.push({x1:d.x,z1:d.z,x2:d.x+.01,z2:d.z,r:4});}
  zonasTP.push({p:ida,para:volta?volta.saida:null,olhar:d?d.ry:0,nome:pt.nome,volta:false},...(volta?[{p:volta,para:ida.saida,olhar:ry,nome:'Cidade Aurora',volta:true}]:[]));
  DADOS.portais.push({id:pt.id,nome:pt.nome,x:q.x,z:q.z,destino:d||null});DADOS.lugares.push({nome:'Túnel mágico · '+pt.nome,x:ida.saida.x,z:ida.saida.z});}catch(e){console.warn('[Cidade] portal',pt.id,e);}}
 for(const z of zonasTP)if(!z.para)console.warn('[Cidade] túnel mágico sem destino',z.nome);
 {const g=BT.finish(Object.assign({},MATS,{nomes:nomesMat(NOMES),muralha:muralhaM,abobada:abobadaM,runa:M.rune}),'Cidade Aurora · túneis');raiz.add(g);}
 // teletransporte: entrar no véu leva ao outro lado (com um clarão)
 const clarao=document.createElement('div');clarao.style.cssText='position:fixed;inset:0;pointer-events:none;z-index:60;opacity:0;transition:opacity .25s;background:radial-gradient(circle at 50% 55%,rgba(240,250,255,.95),rgba(120,220,230,.85) 45%,rgba(60,40,120,.9))';document.body.appendChild(clarao);
 let espera=0;const v3=new T.Vector3();
 const chaoEm=(x,z)=>{let y=window.arcanoIslandHeight?window.arcanoIslandHeight(x,z):FY;for(const f of window.arcanoGroundOverrides||[]){const h=f(x,z);if(h!=null&&h>y)y=h;}return y;};
 setInterval(()=>{const pl=api.getGrassPlayer&&api.getGrassPlayer();if(!pl||performance.now()<espera)return;const p=pl.position;
  for(const zt of zonasTP){if(!zt.para)continue;const g=zt.p.gat,c=Math.cos(zt.p.ry),sn=Math.sin(zt.p.ry),dx=p.x-g.x.x,dz=p.z-g.x.z;if(dx*dx+dz*dz>9)continue;
   const lx=dx*c-dz*sn,lz=dx*sn+dz*c;if(Math.abs(lx)>g.hw||Math.abs(lz)>g.hd)continue;if(Math.abs(p.y-zt.p.y)>3)continue;
   espera=performance.now()+2200;clarao.style.opacity='1';const alvo=zt.para,hd=zt.olhar;
   setTimeout(()=>{pl.position.set(alvo.x,chaoEm(alvo.x,alvo.z)+.15,alvo.z);if(pl.velocity&&pl.velocity.set)pl.velocity.set(0,0,0);
    if(pl.heading!==undefined)pl.heading=hd;pl.camHeading=hd;setTimeout(()=>{clarao.style.opacity='0';},180);},260);break;}},100);
 // véu girando e pulsando
 (function anim(now){requestAnimationFrame(anim);veu.map.rotation=now*.00035;veu.opacity=.82+.12*Math.sin(now*.0021);})(performance.now());

 /* ===== culling dos interiores: só perto (ou dentro) ===== */
 const camP=new T.Vector3();
 setInterval(()=>{const cam=api.getMainCamera&&api.getMainCamera();if(!cam)return;camP.copy(cam.position);
  for(const s of salas){const dd=Math.hypot(camP.x-s.x,camP.z-s.z);const v=dd<s.R+16&&camP.y<FY+40;if(s.merged.visible!==v)s.merged.visible=v;}
  const LIM=MOBILE?38:62;for(const q of detalhes){const v=camP.distanceTo(q.c)-q.r<LIM;if(q.g.visible!==v)q.g.visible=v;}},250);

 window.arcanoCidade={raiz,dados:DADOS,salas,lotes,zonasTP,corredores,portasInst,chaoExtra,obst:{c0:obst0.c,b0:obst0.b,c1:OB?OB.C.length:0,b1:OB?OB.B.length:0}};
 if(window.arcanoMinimapaCidade)window.arcanoMinimapaCidade();   // minimapa (se já estava pronto antes da cidade)
}

/* ---------- Materiais da cidade (cor por vértice: uma textura clara tingida por prédio) ---------- */
function materiais(M,AT){
 const mat=o=>new T.MeshStandardMaterial(Object.assign({roughness:1,metalness:0},o));
 const tex=(t,sc,extra)=>mat(Object.assign({map:t.map,bumpMap:t.bump,bumpScale:sc==null?.7:sc},extra||{}));
 const S=MOBILE?256:512,C={};
 if(AT){
  C.reboco=tex(AT.plaster({hue:40,sat:6,l:94,seed:301,size:S}),.5,{vertexColors:true});
  C.pedra=tex(AT.stone({hue:36,sat:4,l0:66,l1:86,seed:302,rows:6,cracks:.08,size:S}),.7,{vertexColors:true});
  C.madeira=tex(AT.wood({hue:30,light:62,sat:18,seed:303,limpa:true,size:S}),.6,{vertexColors:true});
  const sh=AT.shingles({hue:20,sat:6,l0:56,l1:78,seed:304,size:S});C.telha=tex(sh,.9,{vertexColors:true,side:T.DoubleSide});
  C.rua=tex(AT.cobble({hue:30,sat:8,l0:40,l1:58,seed:305,n:9,style:'setts',size:S}),.8,{polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3});
  C.praca=tex(AT.stone({hue:34,sat:10,l0:60,l1:78,seed:306,rows:4,cracks:.05,size:S}),.6,{polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4});
  C.guia=tex(AT.stone({hue:36,sat:4,l0:68,l1:84,seed:307,rows:2,size:256}),.6,{vertexColors:true,side:T.DoubleSide});
 }else{for(const k of ['reboco','pedra','madeira','telha'])C[k]=mat({color:'#ffffff',vertexColors:true});C.rua=mat({color:'#7a7064'});C.praca=mat({color:'#b8ad9c'});C.guia=mat({color:'#ffffff',vertexColors:true,side:T.DoubleSide});}
 C.telha.userData.roofT=.16;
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
 // placas: ícones das lojas num atlas 4×2 (taverna, armas, ferreiro, poções, livraria, hotel, treino, túnel)
 C.placa=mat({map:canvasTex(1024,512,(g,w,h)=>{const cw=256,chh=256;
  const nomes=['TAVERNA','ARMAS','FERREIRO','POÇÕES','LIVRARIA','HOTEL','TREINO','TÚNEL'];
  for(let k=0;k<8;k++){const x=(k%4)*cw,y=Math.floor(k/4)*chh;g.fillStyle='#6b4a2e';g.fillRect(x,y,cw,chh);g.strokeStyle='#d9b35a';g.lineWidth=10;g.strokeRect(x+10,y+10,cw-20,chh-20);
   g.fillStyle='#2e1f14';g.fillRect(x+22,y+22,cw-44,chh-44);icone(g,k,x+cw/2,y+chh*.43);
   g.fillStyle='#f3e2b8';g.font='bold 30px Georgia,serif';g.textAlign='center';g.fillText(nomes[k],x+cw/2,y+chh-40);}},true,true)});
 return C;
}
function veuTex(){return canvasTex(256,256,(g,w,h)=>{const gr=g.createRadialGradient(w/2,h/2,4,w/2,h/2,w/2);gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(.3,'rgba(150,240,255,.9)');gr.addColorStop(.7,'rgba(120,80,255,.6)');gr.addColorStop(1,'rgba(40,20,90,.15)');g.fillStyle=gr;g.fillRect(0,0,w,h);
 g.globalCompositeOperation='lighter';for(let k=0;k<6;k++){g.strokeStyle='rgba('+(170+k*12)+',230,255,.28)';g.lineWidth=6;g.beginPath();for(let a=0;a<TAU*2.2;a+=.08){const r=6+a*13+k*3,x=w/2+Math.cos(a+k)*r,y=h/2+Math.sin(a+k)*r;a?g.lineTo(x,y):g.moveTo(x,y);}g.stroke();}},true,true);}
// placas com nome: 16 linhas de 64 px (túneis, portais)
function nomesMat(L){const tx=canvasTex(1024,1024,(g,w,h)=>{const rh=h/16;for(let i=0;i<16;i++){const y=i*rh;g.fillStyle='#3a2a1c';g.fillRect(0,y,w,rh);g.strokeStyle='#d9b35a';g.lineWidth=5;g.strokeRect(4,y+4,w-8,rh-8);
  if(L[i]){let fs=40;g.textAlign='center';g.textBaseline='middle';while(fs>18){g.font='bold '+fs+'px Georgia,serif';if(g.measureText(L[i]).width<w-48)break;fs-=2;}g.fillStyle='#f3e2b8';g.fillText(L[i],w/2,y+rh/2+2);}}},true,true);
 return new T.MeshStandardMaterial({map:tx,roughness:.9,name:'Placas de nome da cidade'});}
function canvasTex(w,h,draw,srgb,norep){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);if(!norep)t.wrapS=t.wrapT=T.RepeatWrapping;t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;}
function icone(g,k,cx,cy){g.save();g.translate(cx,cy);g.lineCap='round';g.lineJoin='round';
 if(k===0){g.fillStyle='#e8b04a';g.fillRect(-38,-40,62,84);g.fillStyle='#fff8e6';g.beginPath();g.ellipse(-7,-44,40,16,0,0,TAU);g.fill();g.strokeStyle='#e8b04a';g.lineWidth=12;g.beginPath();g.arc(30,0,24,-1.2,1.2);g.stroke();g.strokeStyle='#8a5a20';g.lineWidth=4;for(const y of [-20,20]){g.beginPath();g.moveTo(-38,y);g.lineTo(24,y);g.stroke();}}
 else if(k===1){g.strokeStyle='#cfd6e0';g.lineWidth=10;for(const s of [-1,1]){g.beginPath();g.moveTo(-50*s,-50);g.lineTo(40*s,40);g.stroke();}g.strokeStyle='#d9b35a';g.lineWidth=8;for(const s of [-1,1]){g.beginPath();g.moveTo(-34*s+(s>0?-14:14),-20);g.lineTo(-34*s+(s>0?14:-14),-46);g.stroke();}g.fillStyle='#a8322d';g.beginPath();g.moveTo(0,-20);g.lineTo(30,-10);g.lineTo(26,30);g.lineTo(0,50);g.lineTo(-26,30);g.lineTo(-30,-10);g.closePath();g.fill();g.strokeStyle='#d9b35a';g.lineWidth=5;g.stroke();}
 else if(k===2){g.fillStyle='#9aa4b2';g.beginPath();g.moveTo(-60,-6);g.lineTo(60,-6);g.lineTo(40,14);g.lineTo(20,14);g.lineTo(26,44);g.lineTo(-26,44);g.lineTo(-20,14);g.lineTo(-40,14);g.closePath();g.fill();g.strokeStyle='#8a5a20';g.lineWidth=10;g.beginPath();g.moveTo(-10,-60);g.lineTo(30,-22);g.stroke();g.fillStyle='#cfd6e0';g.fillRect(-30,-70,40,22);g.fillStyle='#ff9a3c';g.beginPath();g.arc(-44,-36,8,0,TAU);g.fill();}
 else if(k===3){g.fillStyle='#8f5fbf';g.beginPath();g.arc(0,14,36,0,TAU);g.fill();g.fillRect(-12,-40,24,28);g.fillStyle='#c9a0ff';g.beginPath();g.arc(-10,6,10,0,TAU);g.fill();g.fillStyle='#8a5a20';g.fillRect(-15,-52,30,12);g.fillStyle='#5be0c8';g.beginPath();g.arc(0,20,18,0,PI);g.fill();}
 else if(k===4){g.fillStyle='#f3ead2';g.beginPath();g.moveTo(-60,-36);g.quadraticCurveTo(-30,-48,0,-36);g.lineTo(0,40);g.quadraticCurveTo(-30,28,-60,40);g.closePath();g.fill();g.beginPath();g.moveTo(60,-36);g.quadraticCurveTo(30,-48,0,-36);g.lineTo(0,40);g.quadraticCurveTo(30,28,60,40);g.closePath();g.fill();g.strokeStyle='#8a6a4a';g.lineWidth=3;for(let i=0;i<4;i++){g.beginPath();g.moveTo(-50,-20+i*14);g.lineTo(-10,-22+i*14);g.moveTo(10,-22+i*14);g.lineTo(50,-20+i*14);g.stroke();}g.fillStyle='#a8322d';g.fillRect(-4,-40,8,84);}
 else if(k===5){g.fillStyle='#d9b35a';g.beginPath();g.arc(-24,-6,22,0,TAU);g.fill();g.fillStyle='#2e1f14';g.beginPath();g.arc(-24,-6,9,0,TAU);g.fill();g.fillStyle='#d9b35a';g.fillRect(-4,-12,64,12);g.fillRect(36,0,10,20);g.fillRect(52,0,8,14);g.font='bold 26px Georgia';g.fillStyle='#f3e2b8';g.textAlign='center';g.fillText('★ ★ ★',0,46);}
 else if(k===6){g.strokeStyle='#cfd6e0';g.lineWidth=9;for(const s of [-1,1]){g.beginPath();g.moveTo(-46*s,-46);g.lineTo(46*s,46);g.stroke();}g.fillStyle='#e8c56a';for(let r=40;r>0;r-=13){g.beginPath();g.arc(0,0,r,0,TAU);g.fillStyle=r%2?'#d9443a':'#f3ead2';g.fill();}}
 else{g.fillStyle='#5be0c8';g.beginPath();g.arc(0,0,44,PI,0);g.lineTo(44,44);g.lineTo(-44,44);g.closePath();g.fill();g.fillStyle='#1a1410';g.beginPath();g.arc(0,8,28,PI,0);g.lineTo(28,44);g.lineTo(-28,44);g.closePath();g.fill();}
 g.restore();}

if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',instalar);else instalar();
})();
