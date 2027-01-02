/* Casas de enxaimel em anime pintado (referência: Mondstadt / Porto Ormos).
   Tudo é gerado por código e juntado por material (poucas chamadas de desenho):
   - paredes de reboco pintado com estrutura de madeira grossa (postes, vigas, esquadros curvos, X),
   - telhados íngremes de beirais côncavos, com tábuas de empena e telhas pintadas,
   - torre octogonal com espigão côncavo e lucarnas, janelas em arco com treliça,
   - varanda com balaústres sobre pórtico em arcos, porta em arco, chaminé, barris e vasos,
   - hera folha por folha pendendo dos beirais e das paredes.
   window.arcanoCasas.build({style:'mond'|'porto', floors, w, d, tower, seed}) -> THREE.Group */
(function(){
'use strict';
const T=window.THREE;
if(!T)return;
const PI=Math.PI,TAU=PI*2;
const rng=s=>{s=(s>>>0)||1;return()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;};};
const cv=S=>{const c=document.createElement('canvas');c.width=c.height=S;return c;};
const tex=(c,rep)=>{const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;return t;};
const gm=(()=>{const t=new T.DataTexture(new Uint8Array([108,108,108,255,188,188,188,255,255,255,255,255]),3,1,T.RGBAFormat);t.minFilter=t.magFilter=T.NearestFilter;t.needsUpdate=true;return t;})();

/* ---------- Texturas pintadas ---------- */
function brush(base,pal,n,seed,o){o=o||{};const S=256,c=cv(S),g=c.getContext('2d'),R=rng(seed);g.fillStyle=base;g.fillRect(0,0,S,S);
 for(let i=0;i<n;i++){const x=R()*S,y=R()*S,a=(o.ang||0)+(R()-.5)*(o.spread==null?.8:o.spread),l=(o.l0||26)+R()*((o.l1||80)-(o.l0||26)),w=(o.w0||8)+R()*((o.w1||20)-(o.w0||8));
  g.fillStyle=pal[(R()*pal.length)|0];g.globalAlpha=.4+R()*.5;
  for(const ox of[-S,0,S])for(const oy of[-S,0,S]){g.save();g.translate(x+ox,y+oy);g.rotate(a);g.beginPath();g.ellipse(0,0,l/2,w/2,0,0,7);g.fill();g.restore();}}
 g.globalAlpha=1;return {c,g,S};}
const TEX={};
/* madeira "limpa": cor chapada com faixas largas e suaves e só 3 ou 4 fios de veio. */
function cleanWood(pal,seed,horizontal){const S=256,c=cv(S),g=c.getContext('2d'),R=rng(seed);g.fillStyle=pal[1];g.fillRect(0,0,S,S);
 for(let i=0;i<7;i++){const x=R()*S,w=26+R()*52,col=R()<.5?pal[0]:pal[2];g.fillStyle=col;g.globalAlpha=.22+R()*.2;
  for(const ox of[-S,0,S]){g.beginPath();g.moveTo(x+ox,-10);g.bezierCurveTo(x+ox+(R()-.5)*14,S*.3,x+ox+(R()-.5)*14,S*.7,x+ox+(R()-.5)*8,S+10);g.lineTo(x+ox+w,S+10);g.bezierCurveTo(x+ox+w+(R()-.5)*14,S*.7,x+ox+w+(R()-.5)*14,S*.3,x+ox+w,-10);g.closePath();g.fill();}}
 g.globalAlpha=1;g.lineCap='round';
 for(let i=0;i<4;i++){const x=R()*S,len=S*(.35+R()*.5),y0=R()*S,ph=R()*6;g.strokeStyle=pal[0];g.globalAlpha=.32;g.lineWidth=2.2+R()*1.6;
  for(const oy of[-S,0]){g.beginPath();for(let t=0;t<=len;t+=8){const xx=x+Math.sin(t*.03+ph)*2.4,yy=y0+oy+t;t?g.lineTo(xx,yy):g.moveTo(xx,yy);}g.stroke();}}
 g.globalAlpha=1;
 if(horizontal){const r=cv(S),rg=r.getContext('2d');rg.translate(S/2,S/2);rg.rotate(PI/2);rg.drawImage(c,-S/2,-S/2);return tex(r);}
 return tex(c);}
/* tábuas largas e gastas, de bordas arredondadas e juntas escuras (referência: ponte de madeira) */
function plankWood(pal,seed,horizontal){const S=256,c=cv(S),g=c.getContext('2d'),R=rng(seed),np=4,ph=S/np;
 for(let p=0;p<np;p++){const y0=p*ph,base=pal[1+(R()<.5?1:0)];g.fillStyle=base;g.fillRect(0,y0,S,ph);
  for(let i=0;i<3;i++){const x=R()*S,w=60+R()*110;g.fillStyle=R()<.5?pal[0]:pal[3];g.globalAlpha=.16+R()*.14;
   for(const ox of[-S,0]){g.beginPath();g.ellipse(x+ox,y0+ph*(.3+R()*.4),w,ph*.24,0,0,7);g.fill();}}
  g.globalAlpha=1;g.strokeStyle=pal[0];g.lineCap='round';
  for(let i=0;i<2;i++){const yy=y0+ph*(.25+R()*.5),xs=R()*S,len=60+R()*130;g.globalAlpha=.3;g.lineWidth=2;g.beginPath();g.moveTo(xs,yy);g.bezierCurveTo(xs+len*.3,yy+(R()-.5)*4,xs+len*.7,yy+(R()-.5)*4,xs+len,yy);g.stroke();}
  g.globalAlpha=1;
  // bordas arredondadas: claro em cima, escuro embaixo, junta escura
  let gr=g.createLinearGradient(0,y0,0,y0+ph);gr.addColorStop(0,'rgba(255,240,215,.34)');gr.addColorStop(.16,'rgba(255,240,215,0)');gr.addColorStop(.8,'rgba(30,20,10,0)');gr.addColorStop(1,'rgba(30,20,10,.38)');g.fillStyle=gr;g.fillRect(0,y0,S,ph);
  g.fillStyle='#32281f';g.fillRect(0,y0+ph-4,S,4);
  // emenda de topo escalonada
  const jx=R()*S;g.fillStyle='#32281f';g.fillRect(jx,y0,3,ph);g.fillStyle='rgba(255,240,215,.2)';g.fillRect(jx+3,y0,2,ph);}
 if(horizontal)return tex(c);
 const r=cv(S),rg=r.getContext('2d');rg.translate(S/2,S/2);rg.rotate(PI/2);rg.drawImage(c,-S/2,-S/2);return tex(r);}
function mats(S){
 const P=S.pal,M={};
 const plaster=brush(S.plaster[0],S.plaster,260,11,{l0:30,l1:90,w0:10,w1:26,spread:1.3});
 M.plaster=new T.MeshToonMaterial({map:tex(plaster.c),gradientMap:gm});
 M.timber=new T.MeshToonMaterial({map:cleanWood(S.timber,7,false),gradientMap:gm});
 M.timberH=new T.MeshToonMaterial({map:cleanWood(S.timber,9,true),gradientMap:gm});
 // vigamento (madeira escura): site v65 usa a madeira de peça inteira (arcanoTex.wood peca: sem emendas, pregos e nós que
 // se repetiam e viravam desenhos estranhos nas vigas). Antes: a mesma madeira das tábuas claras (tábuas de larguras
 // diferentes, emendas desencontradas, veio ondulado); antes ficava com o desenho antigo, só riscos. Cor do estilo.
 {const AT=window.arcanoTex;if(AT){const C=mats.timberCache||(mats.timberCache={}),k=S.timber.join();
   if(!C[k]){const n=parseInt(S.timber[1].slice(1),16),r=(n>>16&255)/255,g2=(n>>8&255)/255,b=(n&255)/255,mx=Math.max(r,g2,b),mn=Math.min(r,g2,b),l=(mx+mn)/2,d=mx-mn;
    let h=0,s=0;if(d){s=d/(1-Math.abs(2*l-1));h=mx===r?((g2-b)/d)%6:mx===g2?(b-r)/d+2:(r-g2)/d+4;h*=60;if(h<0)h+=360;}
    const o={hue:h,sat:Math.max(10,s*100),light:l*100,peca:true};C[k]=[AT.wood(Object.assign({seed:461},o)),AT.wood(Object.assign({seed:462,horizontal:true},o))];}
   const [tv,th]=C[k];M.timber.map=tv.map;M.timber.bumpMap=tv.bump;M.timber.bumpScale=.5;M.timberH.map=th.map;M.timberH.bumpMap=th.bump;M.timberH.bumpScale=.5;}}
 // telhas: escamas pintadas
 const sh=brush(S.roof[0],S.roof,240,31,{l0:20,l1:60,w0:8,w1:16,spread:1.6});const g=sh.g;g.strokeStyle=S.roofLine;g.lineWidth=3;g.globalAlpha=.75;
 for(let r=0;r<8;r++)for(let k=-1;k<5;k++){g.beginPath();g.arc((k+(r%2)*.5)*64+32,r*32,32,0,PI);g.stroke();}g.globalAlpha=1;
 M.roof=new T.MeshToonMaterial({map:tex(sh.c),gradientMap:gm,side:T.DoubleSide});
 // pedra
 const st=brush('#d9ccb0',['#e8dcc2','#c9bb9e','#bfb39c','#efe4cc'],220,41,{});const gs=st.g;gs.strokeStyle='#8f8068';gs.lineWidth=3;gs.globalAlpha=.8;
 for(let r=0;r<4;r++){gs.beginPath();gs.moveTo(0,r*64);gs.lineTo(256,r*64);gs.stroke();for(let k=0;k<2;k++){const x=(k+(r%2)*.5)*128;gs.beginPath();gs.moveTo(x,r*64);gs.lineTo(x,r*64+64);gs.stroke();}}gs.globalAlpha=1;
 M.stone=new T.MeshToonMaterial({map:tex(st.c),gradientMap:gm});
 M.glass=new T.MeshToonMaterial({name:'casa vidro',color:S.glass,emissive:S.glassEm,emissiveIntensity:.55,gradientMap:gm});
 M.iron=new T.MeshToonMaterial({color:'#3a3d48',gradientMap:gm});
 const WP=['#6f5f4a','#85735a','#9a876c','#b09b7d'];
 M.plank=new T.MeshToonMaterial({map:plankWood(WP,5,true),gradientMap:gm});
 M.door=new T.MeshToonMaterial({map:plankWood(S.door||WP,21,false),gradientMap:gm});
 {const AT=window.arcanoTex;if(AT){const W=mats.wood||(mats.wood=[AT.wood({hue:30,light:42,horizontal:true,boards:7,seed:401}),AT.wood({hue:26,light:36,boards:6,seed:402,limpa:true})]);const t1=W[0],t2=W[1];M.plank.map=t1.map;M.door.map=t2.map;for(const t of [t1.map,t2.map]){t.wrapS=t.wrapT=T.RepeatWrapping;}}}
 M.sashDoor=new T.MeshToonMaterial({map:M.door.map,gradientMap:gm,side:T.DoubleSide});
 M.sashGlass=new T.MeshToonMaterial({name:'casa vidro',color:S.glass,emissive:S.glassEm,emissiveIntensity:.5,gradientMap:gm,side:T.DoubleSide});
 M.sashWood=new T.MeshToonMaterial({map:M.timber.map,gradientMap:gm,side:T.DoubleSide});
 M.cloth=new T.MeshToonMaterial({color:'#ffffff',vertexColors:true,gradientMap:gm});
 M.lamp=new T.MeshBasicMaterial({color:'#ffd98a'});M.ceil=new T.MeshToonMaterial({map:M.timberH.map,gradientMap:gm});
 M.cap=new T.MeshToonMaterial({color:S.cap||'#7a7570',gradientMap:gm});
 // folha da hera
 const lc=cv(128),lg=lc.getContext('2d');lg.translate(64,64);lg.beginPath();lg.moveTo(0,56);lg.bezierCurveTo(-60,34,-48,-34,0,-58);lg.bezierCurveTo(48,-34,60,34,0,56);lg.closePath();lg.fillStyle='#8c8c8c';lg.fill();
 lg.strokeStyle='#5c5c5c';lg.lineWidth=5;lg.beginPath();lg.moveTo(0,56);lg.lineTo(0,-50);lg.stroke();
 const lt=new T.CanvasTexture(lc);lt.colorSpace=T.SRGBColorSpace;
 M.leaf=new T.MeshStandardMaterial({map:lt,alphaTest:.5,side:T.DoubleSide,vertexColors:true,roughness:1,name:'ivy leaf'});
 if(window.arcanoPaintLeaf)window.arcanoPaintLeaf(M.leaf);
 return M;}

/* ---------- Construtor: junta tudo por material ---------- */
const TILE={ceil:1.5,plank:1.4,cloth:1,lamp:1,plaster:2.4,timber:1.5,timberH:1.5,door:1.2,stone:1.8,roof:0,glass:0,iron:1,cap:1,leaf:0};
function Builder(){
 const buckets={},stack=[new T.Matrix4()],V=new T.Vector3(),Q=new T.Quaternion(),E=new T.Euler(),Sc=new T.Vector3(),N=new T.Vector3(),A=new T.Vector3(),Bv=new T.Vector3(),Cv=new T.Vector3();
 const B={buckets,
  push(x,y,z,ry){const m=new T.Matrix4().compose(V.set(x,y,z),Q.setFromEuler(E.set(0,ry||0,0)),Sc.set(1,1,1));stack.push(stack[stack.length-1].clone().multiply(m));},
  pop(){stack.pop();},
  mat(){return stack[stack.length-1].clone();},
  add(key,geo,x,y,z,ry,o){o=o||{};
   const m=new T.Matrix4().compose(V.set(x||0,y||0,z||0),Q.setFromEuler(E.set(o.rx||0,ry||0,o.rz||0,'YXZ')),Sc.set(o.sx||1,o.sy||1,o.sz||1));m.premultiply(stack[stack.length-1]);
   let g=geo.index?geo.toNonIndexed():geo.clone();if(!g.attributes.normal)g.computeVertexNormals();g.applyMatrix4(m);
   const b=buckets[key]||(buckets[key]={P:[],N:[],U:[],C:[]});const P=g.attributes.position,Nn=g.attributes.normal,U=g.attributes.uv,n=P.count,tile=TILE[key]||TILE[key.replace(/\d+$/,'')]||0,col=o.color;
   for(let i=0;i<n;i+=3){
    A.fromBufferAttribute(P,i);Bv.fromBufferAttribute(P,i+1);Cv.fromBufferAttribute(P,i+2);N.crossVectors(Bv.clone().sub(A),Cv.clone().sub(A)).normalize();
    const ax=Math.abs(N.x),ay=Math.abs(N.y),az=Math.abs(N.z),mode=ax>ay&&ax>az?0:ay>az?1:2;
    for(let k=0;k<3;k++){const j=i+k;const x0=P.getX(j),y0=P.getY(j),z0=P.getZ(j);b.P.push(x0,y0,z0);b.N.push(Nn.getX(j),Nn.getY(j),Nn.getZ(j));
     if(tile&&!o.keepUV){const u=mode===0?z0:x0,v=mode===1?z0:y0;b.U.push(u/tile,v/tile);}
     else if(U)b.U.push(U.getX(j)*(o.us||1),U.getY(j)*(o.vs||1));else b.U.push(0,0);
     if(col)b.C.push(col.r,col.g,col.b);else b.C.push(1,1,1);}
   }
   g.dispose();},
  box(key,w,h,d,x,y,z,ry,o){B.add(key,new T.BoxGeometry(w,h,d),x,y,z,ry,o);},
  xg:new T.Group(),xg1:new T.Group(),
  finish(M,shadow){const grp=new T.Group();
   for(const [XG,nomeX] of [[B.xg,'casa mobília'],[B.xg1,'casa mobília andar de cima']])if(XG.children.length){if(window.arcanoMoveis&&window.arcanoMoveis.viva){(grp.userData.moveis||(grp.userData.moveis=[])).push([XG,nomeX]);continue;}XG.updateMatrixWorld(true);const bk=new Map();
    XG.traverse(o=>{if(!o.isMesh)return;let g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();g.applyMatrix4(o.matrixWorld);if(!g.attributes.normal)g.computeVertexNormals();if(!g.attributes.uv)g.setAttribute('uv',new T.BufferAttribute(new Float32Array(g.attributes.position.count*2),2));if(!bk.has(o.material))bk.set(o.material,[]);bk.get(o.material).push(g);});
    for(const [m,list] of bk){let n=0;for(const g of list)n+=g.attributes.position.count;const P=new Float32Array(n*3),N=new Float32Array(n*3),U=new Float32Array(n*2);let off=0;
     for(const g of list){const k=g.attributes.position.count;P.set(g.attributes.position.array,off*3);N.set(arcanoCru(g.attributes.normal),off*3);U.set(g.attributes.uv.array.subarray(0,k*2),off*2);off+=k;g.dispose();}
     const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('normal',new T.BufferAttribute(N,3));g.setAttribute('uv',new T.BufferAttribute(U,2));g.computeBoundingSphere();
     const me=new T.Mesh(g,m);me.name=nomeX;me.castShadow=!m.emissive||m.emissiveIntensity<.5;me.receiveShadow=true;grp.add(me);}}
   for(const k in buckets){const b=buckets[k],g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(b.P,3));g.setAttribute('normal',new T.Float32BufferAttribute(b.N,3));g.setAttribute('uv',new T.Float32BufferAttribute(b.U,2));g.setAttribute('color',new T.Float32BufferAttribute(b.C,3));
    g.computeBoundingSphere();const me=new T.Mesh(g,M[k]||M[k.replace(/\d+$/,'')]);me.name='casa '+k;me.castShadow=k!=='leaf'&&k!=='glass'||k==='leaf'&&shadow;me.receiveShadow=true;grp.add(me);}
   return grp;}
 };
 return B;}

/* ---------- Formas ---------- */
function archShape(w,h,holes){const s=new T.Shape();s.moveTo(-w/2,0);s.lineTo(-w/2,h-w/2);s.absarc(0,h-w/2,w/2,PI,0,true);s.lineTo(w/2,0);s.lineTo(-w/2,0);return s;}
function archGeo(w,h,depth){return new T.ExtrudeGeometry(archShape(w,h),{depth,bevelEnabled:false,curveSegments:10});}
function archFrame(w,h,f,depth){const s=archShape(w+2*f,h+f),hole=new T.Path();const iw=w;hole.moveTo(-iw/2,0);hole.lineTo(-iw/2,h-iw/2);hole.absarc(0,h-iw/2,iw/2,PI,0,true);hole.lineTo(iw/2,0);hole.lineTo(-iw/2,0);s.holes.push(hole);return new T.ExtrudeGeometry(s,{depth,bevelEnabled:false,curveSegments:10});}
// esquadro curvo (mão-francesa): quarto de arco côncavo
function kneeGeo(s,t,depth){const sh=new T.Shape();sh.moveTo(0,0);sh.lineTo(s,0);sh.quadraticCurveTo(t*.9,t*.9,0,s);sh.lineTo(0,0);return new T.ExtrudeGeometry(sh,{depth,bevelEnabled:false,curveSegments:8});}

/* faixa curva de madeira: quarto de círculo centrado em (cx,cy), de a0 a a1 (rad) */
function arcBrace(B,cx,cy,r,a0,a1,z,th){const n=7;let p=null;for(let i=0;i<=n;i++){const a=a0+(a1-a0)*i/n,x=cx+Math.cos(a)*r,y=cy+Math.sin(a)*r;if(p){const dx=x-p[0],dy=y-p[1],L=Math.hypot(dx,dy);B.add('timber',new T.BoxGeometry(L+.05,th||.17,.2),(x+p[0])/2,(y+p[1])/2,z==null?.08:z,0,{rz:Math.atan2(dy,dx)});}p=[x,y];}}
/* janela em arco com moldura, treliça em losango e peitoril. Frente em +z, base em y=0. */
function windowArch(B,S,x,y,z,w,h,opt){opt=opt||{};B.push(x,y,z,0);
 B.add('timber',archFrame(w,h,.13,.2),0,0,-.04);
 if(opt.ctx){addLeaves(B,opt.ctx,opt.M,'window',0,0,-.1,w,h,-1,1.55);}
 else{B.add('glass',archGeo(w,h,.04),0,0,.02);
 for(const d of[-1,1])B.box('timber',.03,h*.95,.03,0,h*.45,.1,0,{rz:d*.42});
 B.box('timber',.04,h-w*.4,.04,0,(h-w*.4)/2,.11);
 B.box('timber',w+.3,.07,.1,0,h*.55,.1);}
 B.box('timberH',w+.4,.1,.3,0,-.04,.1); // peitoril
 if(opt.shutters){for(const sx of[-1,1]){B.box('door',w*.52,h*.95,.06,sx*(w/2+w*.3),h*.48,.06);}}
 if(opt.flowers){B.box('door',w+.2,.2,.24,0,-.2,.22);}
 B.pop();}

/* junta várias geometrias (não indexadas) numa só, com escala de UV */
function mergeGeos(list,uvs){const P=[],N=[],U=[];for(const g0 of list){const g=g0.index?g0.toNonIndexed():g0;if(!g.attributes.normal)g.computeVertexNormals();const p=g.attributes.position,n=g.attributes.normal,u=g.attributes.uv;
  for(let i=0;i<p.count;i++){P.push(p.getX(i),p.getY(i),p.getZ(i));N.push(n.getX(i),n.getY(i),n.getZ(i));U.push(u?u.getX(i)*uvs:0,u?u.getY(i)*uvs:0);}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));return g;}
/* folha de porta/janela com dobradiça em x=0; side<0: estende para +x (folha esquerda), side>0: para -x */
function leafShape(w,h,side){const hw=w/2,sh=new T.Shape();
 if(side<0){sh.moveTo(0,0);sh.lineTo(hw,0);sh.lineTo(hw,h);sh.absarc(hw,h-hw,hw,PI/2,PI,false);sh.lineTo(0,0);}
 else{sh.moveTo(0,0);sh.lineTo(0,h-hw);sh.absarc(-hw,h-hw,hw,0,PI/2,false);sh.lineTo(-hw,0);sh.lineTo(0,0);}
 return sh;}
function leafGeos(ctx,kind,w,h,side){const key=kind+w.toFixed(2)+h.toFixed(2)+side;if(ctx.cache[key])return ctx.cache[key];
 const hw=w/2,sx=-side,fl=[],glass=[];
 if(kind==='door'){const g=new T.ExtrudeGeometry(leafShape(w,h,side),{depth:.1,bevelEnabled:false,curveSegments:10});g.translate(0,0,-.05);fl.push(g);
  for(const yy of[.5,h*.55]){const b=new T.BoxGeometry(hw,.09,.04);b.translate(sx*hw/2,yy,.07);fl.push(b);}
  const hd=new T.BoxGeometry(.05,.22,.06);hd.translate(sx*(hw-.14),h*.42,.09);fl.push(hd);
  const r={wood:mergeGeos(fl,1/1.4),glass:null};ctx.cache[key]=r;return r;}
 const g=new T.ExtrudeGeometry(leafShape(w,h,side),{depth:.03,bevelEnabled:false,curveSegments:10});g.translate(0,0,-.015);glass.push(g);
 const bx=(x,y,ww,hh)=>{const b=new T.BoxGeometry(ww,hh,.06);b.translate(sx*x,y,0);fl.push(b);};
 bx(.03,(h-hw)/2,.06,h-hw);bx(hw-.03,(h-.1)/2,.06,h-.1);bx(hw/2,.03,hw-.12,.06);bx(hw/2,h*.5,hw-.12,.05);bx(hw/2,h*.8,hw-.12,.04);   // travessas entre os montantes (sem faces sobrepostas)
 const r={wood:mergeGeos(fl,1/1.4),glass:mergeGeos(glass,1)};ctx.cache[key]=r;return r;}
/* cria as duas folhas articuladas na posição atual (x,y,z na moldura corrente) */
function addLeaves(B,ctx,M,kind,x,y,z,w,h,dir,maxA){
 const m=B.mat().multiply(new T.Matrix4().makeTranslation(x,y,z));const base=new T.Group();m.decompose(base.position,base.quaternion,base.scale);ctx.root.add(base);const id=ctx.n=(ctx.n||0)+1;(ctx.centers||(ctx.centers={}))[id]={p:new T.Vector3(0,h*.5,0).applyMatrix4(m),n:new T.Vector3(0,0,1).transformDirection(m),r:Math.max(w,h)*.62+.25};
 for(const side of[-1,1]){const hinge=new T.Group();hinge.position.set(side*w/2,0,0);base.add(hinge);const pivot=new T.Group();hinge.add(pivot);
  const gs=leafGeos(ctx,kind,w,h,side);
  const wm=new T.Mesh(gs.wood,kind==='door'?M.sashDoor:M.sashWood);wm.castShadow=true;wm.receiveShadow=true;wm.userData.openId=id;pivot.add(wm);
  if(gs.glass){const gl=new T.Mesh(gs.glass,M.sashGlass);gl.receiveShadow=true;gl.userData.openId=id;pivot.add(gl);}
  ctx.list.push({kind,id,pivot,side,dir,max:maxA,open:0,tgt:0});}}
let HOLEBOX=null;
function regHole(B,cx,y0,w,h){if(!HOLEBOX)return;const m=B.mat(),bx=new T.Box3();for(const x of[cx-w/2,cx+w/2])for(const y of[y0,y0+h])for(const z of[-.7,.5])bx.expandByPoint(new T.Vector3(x,y,z).applyMatrix4(m));bx.expandByScalar(.22);HOLEBOX.push(bx);}
function wallPanel(B,w,H,holes,t){for(const hl of holes)regHole(B,hl.cx,hl.y0,hl.w,hl.h);const sh=new T.Shape();sh.moveTo(-w/2,0);sh.lineTo(w/2,0);sh.lineTo(w/2,H);sh.lineTo(-w/2,H);sh.lineTo(-w/2,0);
 for(const hl of holes){const p=new T.Path(),x0=hl.cx-hl.w/2,x1=hl.cx+hl.w/2;
  if(hl.rect){p.moveTo(x0,hl.y0);p.lineTo(x1,hl.y0);p.lineTo(x1,hl.y0+hl.h);p.lineTo(x0,hl.y0+hl.h);p.lineTo(x0,hl.y0);}
  else{p.moveTo(x0,hl.y0);p.lineTo(x1,hl.y0);p.lineTo(x1,hl.y0+hl.h-hl.w/2);p.absarc(hl.cx,hl.y0+hl.h-hl.w/2,hl.w/2,0,PI,false);p.lineTo(x0,hl.y0);}
  sh.holes.push(p);}
 B.add('plaster',new T.ExtrudeGeometry(sh,{depth:t,bevelEnabled:false,curveSegments:10}),0,0,-t,0);}
/* laje horizontal (planta x,z) com abertura opcional; topo em y+t */
function slab(B,key,w,d,y,t,hole){const sh=new T.Shape();sh.moveTo(-w/2,-d/2);sh.lineTo(w/2,-d/2);sh.lineTo(w/2,d/2);sh.lineTo(-w/2,d/2);sh.lineTo(-w/2,-d/2);
 if(hole){const p=new T.Path();p.moveTo(hole.x0,-hole.z1);p.lineTo(hole.x1,-hole.z1);p.lineTo(hole.x1,-hole.z0);p.lineTo(hole.x0,-hole.z0);p.lineTo(hole.x0,-hole.z1);sh.holes.push(p);}
 const g=new T.ExtrudeGeometry(sh,{depth:t,bevelEnabled:false});g.rotateX(-PI/2);B.add(key,g,0,y,0,0);}
function framePos(w,step,odd){let nx=Math.max(1,Math.round(w/step));if(odd&&nx%2===0)nx=nx>1?nx-1:nx+1;const xs=[];for(let i=0;i<=nx;i++)xs.push(-w/2+w*i/nx);return xs;}
const col=h=>new T.Color(h);
/* site v116: piso da linha da sala (mosaico, ladrilho, espinha…) e forro de reboco claro com vigas roliças, no lugar das
   tábuas em cima e embaixo; os dois respeitam o vão da escada */
function revestePisoTeto(g,w,d,y,yt,piso,furoP,furoT,sx,W){const OJ=window.arcanoObjetos,h={x0:sx*(W/2-1.1)-.6,x1:sx*(W/2-1.1)+.6,z0:-2.75,z1:.3};
 const folha=(yy,cima,mat,furo)=>{const s=cima?-1:1,sh=new T.Shape();sh.moveTo(-w/2,-d/2);sh.lineTo(w/2,-d/2);sh.lineTo(w/2,d/2);sh.lineTo(-w/2,d/2);sh.closePath();
  if(furo){const a=Math.min(s*h.z0,s*h.z1),b=Math.max(s*h.z0,s*h.z1),p=new T.Path();p.moveTo(h.x0,a);p.lineTo(h.x0,b);p.lineTo(h.x1,b);p.lineTo(h.x1,a);p.closePath();sh.holes.push(p);}
  const q=new T.ShapeGeometry(sh),u=q.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)/2.4,u.getY(i)/2.4);q.rotateX(cima?-PI/2:PI/2);const m=new T.Mesh(q,mat);m.position.y=yy;g.add(m);};
 folha(y+.012,true,OJ.mat(piso),furoP);folha(yt-.012,false,OJ.mat('gesso'),furoT);
 for(const k of[-.4,-.14,.12]){const c=new T.CylinderGeometry(.085,.085,d,9);c.rotateX(PI/2);const u=c.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)*.5,u.getY(i)*d/1.6);const m=new T.Mesh(c,OJ.mat('nogueira'));m.position.set(sx*k*w,yt-.05,0);g.add(m);}}
/* mobília do interior */
let NCASA=0;
function furnish(B,R,W,D,floors,fh,Y0,sx,X){
 const AM=window.arcanoMoveis;
 if(AM){X=X||{};const iw=W-.62,id=D-.62,g=B.xg;R();const v=NCASA++;   // site v116: cada casa com a sua linha de decoração
  for(let f=0;f<floors;f++){const y=f?Y0+f*fh+.12:Y0+.1,top=(f<floors-1?Y0+(f+1)*fh-.12:Y0+floors*fh-.2)+.12;
   revestePisoTeto(f?B.xg1:g,W-.55,D-.55,y,(f<floors-1?Y0+(f+1)*fh-.12:Y0+floors*fh-.2),AM.linha(v+f).piso,f>0,f<floors-1,sx,W);
   const portas=f===0?[{x:0,w:1.7}]:(X.bay?[{x:0,w:(X.Wc||4.6)-.4}]:[]);
   const lados=[];if(f===0&&X.innerDoor)lados.push({lado:X.annexSide,z:X.innerDoor.hz,w:1.2});
   // escada do lado sx: sem estante e prateleira desse lado; térreo é sala de estar (armário no lugar da cama)
   const cm=[];AM.sala(f?B.xg1:g,{iw,id,y,top,s:-sx,portas,lados,v:v+f,sem:{cama:f===0&&!X.cama,estante:true,prateleira:true,lareira:f>0},colisores:f===0?cm:null,evita:[sx>0?[iw*.12,iw/2,-id/2,id/2]:[-iw/2,-iw*.12,-id/2,id/2]]});
   if(X.colls)for(const c of cm)X.colls.push({b:[c.x,c.z,c.hw,c.hd]});}
  return;}
 const top=f=>Y0+f*fh+.12;
 // térreo: mesa, cadeiras, estante, tapete, barril
 {const fx=-sx*W*.26,y=Y0+.1;
  B.box('cloth',2.8,.04,1.9,fx,y+.02,-.6,0,{color:col('#b44a3e')});B.box('cloth',2.3,.045,1.4,fx,y+.025,-.6,0,{color:col('#e2b45a')});
  B.box('plank',1.7,.1,.95,fx,y+.78,-.6);for(const a of[-1,1])for(const b of[-1,1])B.box('plank',.1,.74,.1,fx+a*.75,y+.37,-.6+b*.38);
  for(const a of[-1,1]){B.box('plank',.5,.08,.5,fx+a*.35,y+.48,.55);for(const p of[-1,1])for(const q of[-1,1])B.box('plank',.06,.46,.06,fx+a*.35+p*.2,y+.23,.55+q*.2);B.box('plank',.5,.55,.07,fx+a*.35,y+.78,.8);}
  for(const a of[-1,1]){B.box('plank',.5,.08,.5,fx+a*.35,y+.48,-1.75);B.box('plank',.5,.55,.07,fx+a*.35,y+.78,-1.98);}
  B.add('cloth',new T.CylinderGeometry(.12,.1,.2,10),fx,y+.93,-.6,0,{color:col('#4c8fb0')});
  // estante no fundo
  const ex=-sx*W*.3,ez=-D/2+.45;B.box('plank',2.2,2.3,.4,ex,y+1.15,ez);
  for(let i=0;i<4;i++){B.box('plank',2.1,.06,.46,ex,y+.35+i*.6,ez+.02);for(let k=0;k<7;k++){const hh=.28+R()*.18;B.box('cloth',.18,hh,.3,ex-.9+k*.3+R()*.05,y+.38+i*.6+hh/2,ez+.06,0,{color:new T.Color().setHSL(R(),.5,.45)});}}
  B.add('lamp',new T.SphereGeometry(.16,10,8),fx,Y0+fh-.9,-.6,0);B.box('iron',.03,.7,.03,fx,Y0+fh-.5,-.6);
  barrelLike(B,sx*(W/2-.5),D/2-.7,y);}
 // andares de cima: cama, baú, estante
 for(let f=1;f<floors;f++){const y=top(f),fx=-sx*W*.28;
  B.box('plank',2.1,.35,1.2,fx,y+.18,-D/2+.9);B.box('cloth',2.0,.2,1.1,fx,y+.45,-D/2+.9,0,{color:col('#e8e0d0')});B.box('cloth',2.0,.1,.8,fx+.25,y+.58,-D/2+.9,0,{color:col('#4b7fb8')});B.box('cloth',.5,.12,.9,fx-.8,y+.6,-D/2+.9,0,{color:col('#f4efe4')});
  B.box('plank',.08,.9,1.2,fx-1.08,y+.45,-D/2+.9);
  B.box('plank',1.0,.55,.6,fx+.2,y+.28,-D/2+2.1);B.box('timber',1.04,.1,.64,fx+.2,y+.58,-D/2+2.1);
  B.box('cloth',2.4,.04,1.6,fx+.1,y+.02,.3,0,{color:col('#6aa088')});
  B.box('plank',1.6,2.1,.38,sx*W*.1,y+1.05,-D/2+.42);for(let i=0;i<3;i++)B.box('plank',1.5,.06,.42,sx*W*.1,y+.4+i*.65,-D/2+.44);
  B.add('lamp',new T.SphereGeometry(.15,10,8),fx,y+fh-1.0,.3,0);}}
function barrelLike(B,x,z,y){B.add('plank',new T.CylinderGeometry(.34,.34,.8,10),x,y+.4,z,0);B.add('plank',new T.CylinderGeometry(.42,.34,.5,10),x,y+.4,z,0);}

/* parede com estrutura de madeira. Em coordenadas locais: x∈[-w/2,w/2], y de 0 a h, normal +z. */
function wallFrame(B,S,w,h,floors,fh,o){o=o||{};
 const post=S.postW||.24,xs=o.xs||framePos(w,o.step||3,false),nx=xs.length-1;
 for(const x of xs)B.box('timber',post,h,.22,x,h/2,.1);
 for(let f=0;f<=floors;f++){if(Math.abs(f*fh+.02-(h-.05))<.24)continue;B.box('timberH',w+post,S.beamH||.24,.24,0,f*fh+.02,.1);}   // sem viga dupla no topo
 B.box('timberH',w+post,.2,.24,0,h-.05,.1);
 for(let f=0;f<floors;f++)for(let i=0;i<nx;i++){
  const cx=(xs[i]+xs[i+1])/2,pw=xs[i+1]-xs[i],yb=f*fh+.14,yt=(f+1)*fh-.12;
  if(o.skip&&o.skip(cx,f))continue;
  if(S.braces==='x'){const win=o.hasWin&&o.hasWin(cx,f);if(win)continue;const hh=fh-.3,ww=pw-post,L=Math.hypot(ww,hh),an=Math.atan2(hh,ww);for(const sg of[-1,1])B.box('timber',L*.98,.13,.14,cx,yb+hh/2,.08,0,{rz:sg*an});}
  else{const k=Math.min(.6,(pw-post)*.2,(fh-.3)*.2),xl=xs[i]+post/2,xr=xs[i+1]-post/2;
   arcBrace(B,xl+k,yt-k,k,PI/2,PI,.08);arcBrace(B,xr-k,yt-k,k,0,PI/2,.08);arcBrace(B,xl+k,yb+k,k,PI,PI*1.5,.08);arcBrace(B,xr-k,yb+k,k,PI*1.5,PI*2,.08);}
 }
 return xs;}

/* ---------- Telhado de beirais côncavos (cumeeira em x) ---------- */
function yprof(d,D,Hr,q){return Hr*Math.pow(Math.max(0,1-d/D),q);}
function roofGable(B,S,len,s,ov,Hr,q,wallTop,thick,o){o=o||{};
 const D=s+ov,ys=yprof(s,D,Hr,q),base=wallTop+.1-ys,seg=18,th=thick||.16;
 // pontos do perfil
 const prof=[];for(let i=0;i<=seg;i++){const d=D*i/seg;prof.push([d,yprof(d,D,Hr,q)]);}
 const xl=len/2+.35;
 const mk=(offY,flip)=>{const P=[],U=[],I=[];let arc=0;
  for(const sg of[1,-1]){const off=P.length/3;arc=0;
   for(let i=0;i<=seg;i++){if(i){const dd=prof[i][0]-prof[i-1][0],dy=prof[i][1]-prof[i-1][1];arc+=Math.hypot(dd,dy);}
    for(const x of[-xl,xl]){P.push(x,prof[i][1]+offY,sg*prof[i][0]);U.push(x/2.2,arc/1.6);}}
   for(let i=0;i<seg;i++){const a=off+i*2;I.push(a,a+1,a+2,a+1,a+3,a+2);}
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setIndex(I);g.computeVertexNormals();return g;};
 // face superior (normais arrumadas: sempre para cima) e inferior
 const top=mk(0),bot=mk(-th);
 const fixUp=(g,up)=>{const N=g.attributes.normal;for(let i=0;i<N.count;i++){if((N.getY(i)<0)===up)N.setXYZ(i,-N.getX(i),-N.getY(i),-N.getZ(i));}};
 fixUp(top,true);fixUp(bot,false);
 B.push(0,base,0,0);
 B.add('roof',top,0,0,0,0,{keepUV:true});B.add('roof',bot,0,0,0,0,{keepUV:true});
 // fileiras de telhas em degrau (volume de verdade, não só a pintura) e borda grossa nas pontas
 for(const sg of[1,-1])for(let i=1;i<seg;i++){const [d0,y0]=prof[i-1],[d1,y1]=prof[i],dd=d1-d0,dy=y1-y0,a=Math.atan2(-sg*dy,dd);
  B.box('roof',xl*2+.02,.06,.2,0,y1+.035,sg*d1,0,{rx:a});}
 for(const ex of[-1,1])for(const sg of[1,-1])for(let i=0;i<seg;i++){const [d0,y0]=prof[i],[d1,y1]=prof[i+1],L=Math.hypot(d1-d0,y1-y0)+.02,a=Math.atan2(-sg*(y1-y0),d1-d0);
  B.box('roof',.06,th+.02,L,ex*xl,(y0+y1)/2-th/2,sg*(d0+d1)/2,0,{rx:a});}
 // beiral: fascia
 for(const sg of[1,-1]){const d=D,y=prof[seg][1];B.box('timberH',len+.7,th+.06,.1,0,y-th/2,sg*d,0);}
 // tábuas de empena: caixas seguindo o perfil nas duas pontas
 for(const ex of[-1,1])for(const sg of[1,-1])for(let i=0;i<seg;i++){const [d0,y0]=prof[i],[d1,y1]=prof[i+1],cz=sg*(d0+d1)/2,cy=(y0+y1)/2-.05,L=Math.hypot(d1-d0,y1-y0)+.02,an=Math.atan2(y1-y0,(d1-d0)*sg);
  B.add('timber',new T.BoxGeometry(.16,.34,L),ex*(xl-.02),cy,cz,0,{rx:-Math.atan2((y1-y0),(d1-d0))*sg*-1});}
 // cumeeira
 B.box('timberH',len+.7,.2,.4,0,Hr+.06,0,0);
 // empena: preenchimento de reboco com estrutura
 if(!o.noGable){
  const sh=new T.Shape(),y0=ys-th-.45;sh.moveTo(-s,y0);sh.lineTo(s,y0);for(let i=seg;i>=0;i--){const [d,y]=prof[i];if(d<=s+1e-6)sh.lineTo(d,y-th-.01);}for(let i=0;i<=seg;i++){const [d,y]=prof[i];if(d<=s+1e-6&&d>0)sh.lineTo(-d,y-th-.01);}sh.lineTo(-s,y0);
  const eg=new T.ExtrudeGeometry(sh,{depth:.14,bevelEnabled:false});
  for(const ex of[-1,1]){B.push(ex*(len/2-.07),0,0,ex>0?PI/2:-PI/2);B.add('plaster',eg,0,0,0,0);
   // estrutura da empena: poste central, viga e escoras
   B.box('timber',.22,Hr*.95,.2,0,Hr*.5+.05,.1);B.box('timberH',s*2,.22,.2,0,ys-th-.3,.1);
   for(const sg of[-1,1]){const L=Math.hypot(s*.55,Hr*.5);B.box('timber',.16,L,.16,sg*s*.28,ys*.1+Hr*.3,.1,0,{rz:-sg*Math.atan2(s*.55,Hr*.5)*-1});}
   B.pop();}
 }
 B.pop();
 return {base,prof,D,ys,yAt:d=>base+yprof(d,D,Hr,q)};}

/* telhado cônico de torre: espigão côncavo com beiral aberto */
function spire(B,S,R,Hh,p,y0,sides){
 const pts=[];for(let i=0;i<=22;i++){const t=i/22;pts.push(new T.Vector2(R*Math.pow(1-t,p),Hh*t));}
 const g=new T.LatheGeometry(pts,sides||8);B.add('roof',g,0,y0,0,0,{us:3,vs:2.5,keepUV:true});
 for(let i=1;i<=7;i++){const t=i/9,rr=R*Math.pow(1-t,p);if(rr<.15)break;B.add('roof',new T.TorusGeometry(rr+.02,.045,4,sides||8),0,y0+Hh*t,0,PI/(sides||8),{rx:PI/2});}
 const gb=new T.LatheGeometry([new T.Vector2(R,0),new T.Vector2(R-.03,-.16),new T.Vector2(R*.7,-.16),new T.Vector2(R*.7,-.02)],sides||8);B.add('timberH',gb,0,y0,0,0,{});
 // nervuras de madeira nos cantos do espigão
 const n=sides||8;for(let k=0;k<n;k++){const a=k*TAU/n;let prev=null;for(let i=0;i<=14;i++){const t=i/14,r=R*Math.pow(1-t,p),y=Hh*t;if(prev){const dx=r-prev.r,dy=y-prev.y,L=Math.hypot(dx,dy);B.add('timber',new T.BoxGeometry(.11,L+.03,.13),Math.sin(a)*(r+prev.r)/2,y0+(y+prev.y)/2,Math.cos(a)*(r+prev.r)/2,a,{rx:Math.atan2(dx,dy)});}prev={r,y};}}
 B.add('cap',new T.ConeGeometry(.16,.7,8),0,y0+Hh+.3,0,0);B.add('cap',new T.SphereGeometry(.14,8,6),0,y0+Hh+.72,0,0);}

/* lucarna (mini-empena) com janela que abre */
function dormer(B,S,x,yRoof,z,ry,w,ctx,M){B.push(x,yRoof,z,ry);
 const ww=w*.56,hh=w*.72;
 B.push(0,0,.15,0);wallPanel(B,w,w*.95,[{cx:0,y0:.12,w:ww,h:hh}],.3);
 if(ctx)windowArch(B,S,0,.12,0,ww,hh,{ctx,M});else B.add('glass',archGeo(ww,hh,.04),0,.12,-.1,0);
 B.pop();
 B.box('timber',.18,w*.95,.2,-w/2,w*.47,.1);B.box('timber',.18,w*.95,.2,w/2,w*.47,.1);
 B.box('timberH',w+.15,.16,.22,0,.02,.1);
 const sh=new T.Shape();sh.moveTo(-w*.68,0);sh.lineTo(w*.68,0);sh.lineTo(0,w*.62);sh.lineTo(-w*.68,0);
 const g=new T.ExtrudeGeometry(sh,{depth:w*1.0,bevelEnabled:false});B.add('roof',g,0,w*.92,-w*.8,0,{us:.5,vs:.5,keepUV:true});
 B.pop();}

/* hera: cartões de folha pendendo */
function ivy(B,R,x0,y0,z0,w,hang,n,nrm,ry){
 const pg=new T.PlaneGeometry(.24,.29),pv=new T.Vector3();
 for(let i=0;i<n;i++){
  const fx=(R()-.5)*w,len=hang*(.2+.8*Math.pow(R(),.8)),fy=-R()*len,sway=Math.sin(fx*2.1+i)*.15;
  const c=new T.Color().setHSL(.23+R()*.08,.6,.26+R()*.22);
  B.push(x0,y0,z0,ry);const zz=.14+R()*.14;
  if(HOLEBOX){pv.set(fx+sway,fy,zz).applyMatrix4(B.mat());if(HOLEBOX.some(b=>b.containsPoint(pv))){B.pop();continue;}}
  B.add('leaf',pg,fx+sway,fy,zz,0,{rx:(R()-.5)*1.2-.2,rz:(R()-.5)*2.4,sx:.7+R()*.6,sy:.7+R()*.6,color:c,keepUV:true});
  B.pop();}}

/* barril com arcos de ferro */
function barrel(B,x,z,s){B.add('door',new T.CylinderGeometry(.34*s,.34*s,.8*s,12),x,.4*s+.02,z,0,{});B.add('door',new T.CylinderGeometry(.42*s,.34*s,.5*s,12),x,.4*s+.02,z,0,{});
 for(const h of[.16,.44,.66])B.add('iron',new T.CylinderGeometry(.4*s,.4*s,.05,12),x,h*s+.02,z,0);}

const STYLES={
 rosa:{plaster:['#f3cfc9','#f8ddd7','#eab9b3','#e8b0aa','#fbe9e4'],timber:['#4f3b3a','#65504c','#7c6560','#95807a'],door:['#4a3a3a','#625050','#7a6a66','#94847e'],
  roof:['#3f9a92','#55b0a6','#2f847d','#6dc4b8','#276e68'],roofLine:'#1c514d',glass:'#9cc0d8',glassEm:'#2a4768',postW:.26,beamH:.26,braces:'knee',cap:'#8a7d78'},
 verde:{plaster:['#dfe7c4','#e9efd2','#cfd9ae','#c5d0a2','#f1f5e0'],timber:['#5a3b22','#74502d','#8d6a41','#a68458'],door:['#4f3420','#6a4a2c','#85613a','#a07c50'],
  roof:['#8d4c36','#a45e42','#783c2b','#b87654','#65301f'],roofLine:'#4a2216',glass:'#8fb2d8',glassEm:'#2a4768',postW:.28,beamH:.28,braces:'knee',cap:'#85796a'},
 branca:{plaster:['#f4f1ea','#faf8f3','#e8e3d8','#dcd6c8','#ffffff'],timber:['#2e3a4e','#3e4e68','#51647f','#67799a'],door:['#2e3a4e','#3e4e68','#51647f','#67799a'],
  roof:['#3d62b0','#4f78c6','#2f4f94','#6892d8','#243e78'],roofLine:'#1a2c5c',glass:'#88b4dc',glassEm:'#1f4a70',postW:.26,beamH:.26,braces:'x',cap:'#7a7c84'},
 amarela:{plaster:['#f8dc8a','#fbe8a8','#efc86a','#e8bd58','#fdf1c6'],timber:['#6b3e22','#865230','#a06a40','#ba8458'],door:['#5e3620','#7a4c2c','#966440','#b07e58'],
  roof:['#d85a30','#ea7244','#bf4624','#f58d5c','#a23618'],roofLine:'#7a2810',glass:'#8fb2d8',glassEm:'#2a4768',postW:.28,beamH:.28,braces:'knee',cap:'#8a7a62'},
 mond:{plaster:['#f4dda8','#f9e8c0','#ecce92','#e6c487','#fbf0d2'],timber:['#68402a','#835331','#9c6a42','#b58259'],door:['#6a4026','#8a5733','#a76f3f','#c28a4e'],
  roof:['#e4602c','#f07a40','#d24d22','#f5935a','#c9441c'],roofLine:'#9a3516',glass:'#8fb2d8',glassEm:'#2a4768',postW:.3,beamH:.3,braces:'knee',cap:'#8a7d6b'},
 porto:{plaster:['#aebfcf','#bccbd8','#9fb2c4','#c8d6e2','#94a8bb'],timber:['#24283a','#323850','#444c68','#5a6384'],door:['#2f3a4a','#3f4c5f','#566478','#6e7e92'],
  roof:['#b95a42','#c96c4e','#a24a34','#d7805e','#8f3f2c'],roofLine:'#6e2e22',glass:'#7aa8cc',glassEm:'#1d4262',postW:.26,beamH:.26,braces:'x',cap:'#6f7279'}
};

/* ---------- Casa completa ---------- */
function build(o){o=o||{};
 const S=o.estilo||STYLES[o.style||'mond'],M=mats(S),R=rng(o.seed||5),B=Builder();
 const ctx={root:new T.Group(),list:[],cache:{}};ctx.root.name='partes móveis';HOLEBOX=[];
 const floors=o.floors||2,fh=2.9,W=o.w||9.5,D=o.d||6.4,Y0=.55,H=floors*fh,wallTop=Y0+H,TH=.3;
 const towerSide=o.tower===false||o.tower==='none'?0:(o.tower==='right'?1:-1),tower=!!towerSide,bay=o.bay!==false;
 const sxS=towerSide===1?-1:1; // lado da escada
 const colls=[],rooms=[];
 // base de pedra
 B.box('stone',W+.5,Y0,D+.5,0,Y0/2,0);
 const Wc=bay?(o.bayW||4.6):0;
 const win=(B2,fx,f,w,h,opt)=>windowArch(B2,S,fx,f*fh+.85,.22,w,h,Object.assign({ctx,M},opt));
 const annexOn=!!(o.annex&&floors>=2),annexSide=towerSide?-towerSide:(o.annex==='left'?-1:1),annexD=D*.78,annexZ=-(D-annexD)/2-.1;let innerDoor=null;
 const faces=[{ry:0,w:W,dz:D/2,front:true},{ry:PI,w:W,dz:D/2},{ry:PI/2,w:D,dz:W/2},{ry:-PI/2,w:D,dz:W/2}];
 for(const F of faces){
  const xs=framePos(F.w,F.front?(bay?3.2:2.5):3.0,!!F.front),wins=[],holes=[];
  for(let i=0;i<xs.length-1;i++){const cx=(xs[i]+xs[i+1])/2,pw=xs[i+1]-xs[i];
   for(let f=0;f<floors;f++){
    if(F.front&&bay&&Math.abs(cx)<Wc/2+.1)continue;
    if(F.front&&f===0&&Math.abs(cx)<.01)continue;
    if(!F.front&&f===0&&floors>1&&R()<.35)continue;
    const w=Math.min(.9,pw*.27);wins.push({cx,f,w,opt:{shutters:R()<(o.shut==null?.4:o.shut),flowers:f===0&&R()<.5}});holes.push({cx,y0:f*fh+.85,w,h:1.6});}}
  if(annexOn&&Math.abs(F.ry-annexSide*PI/2)<1e-6){ // parede lateral do lado do anexo: porta interna
   const want=annexSide>0?-annexZ:annexZ;let bc=0,bd=1e9;for(let i=0;i<xs.length-1;i++){const c=(xs[i]+xs[i+1])/2;if(Math.abs(c-want)<bd&&Math.abs(c-want)<annexD/2-.7){bd=Math.abs(c-want);bc=c;}}
   for(let i=wins.length-1;i>=0;i--)if(wins[i].f===0&&Math.abs(wins[i].cx-bc)<1.3){wins.splice(i,1);holes.splice(i,1);}
   holes.push({cx:bc,y0:.04,w:1.0,h:2.2});innerDoor={fx:bc,hz:annexSide>0?-bc:bc};}
  if(F.front){holes.push({cx:0,y0:.04,w:1.5,h:2.46});if(bay)for(let f=1;f<floors;f++)holes.push({cx:0,y0:f*fh+.25,w:Wc-.7,h:fh-.8,rect:true});}
  B.push(0,Y0,0,F.ry);B.push(0,0,F.dz,0);
  wallPanel(B,F.front||F.ry===PI?F.w:F.w-.6,H,holes,TH);
  const skip=F.front?((cx,f)=>f===0&&(bay?Math.abs(cx)<Wc/2+.1:Math.abs(cx)<.01)):null;
  const ws=new Set(wins.map(w=>w.cx.toFixed(2)+'_'+w.f));
  wallFrame(B,S,F.w,H,floors,fh,{skip,xs,hasWin:(cx,f)=>ws.has(cx.toFixed(2)+'_'+f)||(F.front&&f===0&&Math.abs(cx)<.01)});
  for(const w of wins)win(B,w.cx,w.f,w.w,1.6,w.opt);
  if(innerDoor&&Math.abs(F.ry-annexSide*PI/2)<1e-6)B.add('timber',archFrame(1.0,2.2,.14,.36),innerDoor.fx,.04,.04);
  if(F.front){ // porta de duas folhas
   B.add('timber',archFrame(1.5,2.5,.2,.3),0,.04,.04);
   addLeaves(B,ctx,M,'door',0,.04,-.15,1.5,2.46,1,1.75);
   B.box('stone',1.9,.1,.9,0,.05,.55);}
  B.pop();B.pop();}
 // ---- interior: pisos, lajes, escadas, móveis
 slab(B,'plank',W-.55,D-.55,Y0-.02,.12,null);
 for(let f=1;f<floors;f++){const hole={x0:sxS*(W/2-1.1)-.6,x1:sxS*(W/2-1.1)+.6,z0:-2.75,z1:.3};slab(B,'plank1',W-.55,D-.55,Y0+f*fh-.12,.24,hole);
  const y0=Y0+(f-1)*fh+.1,n=12,rise=(fh+.02)/n,run=.32;
  for(let i=0;i<n;i++)B.box('plank',1.1,(i+1)*rise,run,sxS*(W/2-1.1),y0+(i+1)*rise/2,1.3-(i+.5)*run);
  // corrimão de verdade (v114): mourões, balaústres em cada degrau e corrimão inclinado, no lugar da tábua que flutuava
  const xr=sxS*(W/2-1.1)-sxS*.52,an=Math.atan2(rise,run),yd=z=>y0+(1.3-z)/run*rise,zb=1.3-n*run;
  for(let i=0;i<n;i++){const z=1.3-(i+.5)*run,yb=y0+(i+1)*rise;B.box('timber',.045,.5+rise*.5,.045,xr,yb+(.5+rise*.5)/2+.06,z);}
  for(const [z,yb] of [[1.3-.1,y0+rise],[zb+.1,y0+n*rise]])B.box('timber',.13,1.12,.13,xr,yb+.5,z);
  B.box('timberH',.1,.1,Math.hypot(n*run,n*rise)-.1,xr,yd((1.3+zb)/2)+.86,(1.3+zb)/2,0,{rx:an});}
 // escada do térreo: só o térreo é andável — antes o personagem atravessava os degraus
 if(floors>1)colls.push({b:[sxS*(W/2-1.1),1.3-12*.32/2,.6,12*.32/2+.06]});
 slab(B,'ceil',W-.55,D-.55,wallTop-.2,.2,null);
 furnish(B,R,W,D,floors,fh,Y0,sxS,{bay,Wc,innerDoor,annexSide:annexOn?annexSide:0,colls,cama:o.camaTerreo});
 // ---- telhado principal
 const Hr=o.roofH||3.9,qq=o.roofQ||1.55,sMain=D/2,roof=roofGable(B,S,W,sMain,o.ov||.95,Hr,qq,Y0+H,.32);
 // ---- baía frontal com pórtico e varanda
 if(bay){
  const pb=1.5,zf=D/2+pb,yb=Y0+fh;
  // paredes da baía: frente com 3 janelas e duas laterais; piso
  {const holes=[];for(let f=1;f<floors;f++)for(const wx of[-1.45,0,1.45])holes.push({cx:wx,y0:(f-1)*fh+.9,w:1.0,h:1.75});
   B.push(0,Y0+fh,zf,0);wallPanel(B,Wc,H-fh,holes,TH);B.pop();}
  for(const sg of[-1,1])B.box('plaster',TH,H-fh,pb,sg*(Wc/2-TH/2),yb+(H-fh)/2,D/2+pb/2);
  B.box('plank1',Wc-.55,.24,pb,0,yb,D/2+pb/2);
  // pórtico: postes + vigas + arcos
  for(const px of[-Wc/2+.1,-Wc/4,Wc/4,Wc/2-.1])B.box('timber',.26,fh-.1,.26,px,Y0+(fh-.1)/2,zf-.2);
  B.box('timberH',Wc+.4,.34,.4,0,yb-.15,zf-.2);B.box('timberH',Wc+.4,.2,.3,0,Y0+.1,zf-.2);
  {const xp=[-Wc/2+.1,-Wc/4,Wc/4,Wc/2-.1],k=.5,yt=Y0+fh-.3;for(let i=0;i<3;i++){B.push(0,0,zf-.2,0);arcBrace(B,xp[i]+.15+k,yt-k,k,PI/2,PI,0,.2);arcBrace(B,xp[i+1]-.15-k,yt-k,k,0,PI/2,0,.2);B.pop();}}
  B.box('stone',2.6,.1,.5,0,.0,D/2+1.5);
  // varanda
  B.push(0,yb,zf,0);
  B.box('timberH',Wc+.6,.2,.3,0,.12,.35);
  const nb=Math.round(Wc/.22);for(let i=0;i<=nb;i++){const x=-Wc/2-.1+i*(Wc+.2)/nb;B.add('timber',new T.CylinderGeometry(.045,.055,.78,6),x,.55,.32,0);}
  B.box('timberH',Wc+.6,.12,.18,0,.97,.32);for(const px of[-Wc/2-.2,Wc/2+.2])B.box('timber',.16,1.05,.16,px,.5,.32);
  B.pop();
  // fachada da baía: janelas abríveis + estrutura
  B.push(0,Y0,zf,0);
  for(let f=1;f<floors;f++){for(const wx of[-1.45,0,1.45])windowArch(B,S,wx,f*fh+.9,.0,1.0,1.75,{ctx,M});
   for(const px of[-Wc/2,Wc/2])B.box('timber',S.postW,fh,.24,px,f*fh+fh/2,.05);
   B.box('timberH',Wc+.3,.26,.26,0,f*fh+.02,.06);}
  B.box('timberH',Wc+.3,.22,.26,0,H-.05,.06);
  {const k=.7;arcBrace(B,-Wc/2+.15+k,H-.2-k,k,PI/2,PI,.06);arcBrace(B,Wc/2-.15-k,H-.2-k,k,0,PI/2,.06);}
  B.pop();
  // telhado cruzado
  const sc=Wc/2+.1,Hrc=Hr*.62,Dc=sc+.8,ysc=yprof(sc,Dc,Hrc,1.55),baseC=wallTop+.1-ysc,ridgeY=baseC+Hrc;
  let d=0;{const f=dd=>roof.yAt(dd)-ridgeY;let lo=0,hi=sMain+.95;for(let i=0;i<30;i++){const mid=(lo+hi)/2;f(mid)>0?lo=mid:hi=mid;}d=(lo+hi)/2;}
  const frontEdge=zf+.7,lenC=frontEdge-d+.1;
  B.push(0,0,(frontEdge+d)/2-.35,PI/2);
  const ini={};for(const k in B.buckets)ini[k]=B.buckets[k].P.length;
  roofGable(B,S,lenC,sc,.8,Hrc,1.55,wallTop,.3,{noGable:true});
  B.pop();
  // site v116: as abas do fundo deste telhado desciam para dentro da sala e furavam o forro
  for(const k in B.buckets){const P=B.buckets[k].P;for(let i=ini[k]||0;i<P.length;i+=3)if(P[i+1]<wallTop+.04&&Math.abs(P[i])<W/2-.1&&Math.abs(P[i+2])<D/2-.1)P[i+1]=wallTop+.04;}
  B.push(0,0,zf-.05,0);
  {const sh=new T.Shape(),y0=wallTop-.4,prof=[];for(let i=0;i<=18;i++){const dd=Dc*i/18;prof.push([dd,yprof(dd,Dc,Hrc,1.55)]);}
   sh.moveTo(-sc,y0);sh.lineTo(sc,y0);for(let i=18;i>=0;i--){const [dd,y]=prof[i];if(dd<=sc+1e-6)sh.lineTo(dd,baseC+y-.2);}for(let i=1;i<=18;i++){const [dd,y]=prof[i];if(dd<=sc+1e-6)sh.lineTo(-dd,baseC+y-.2);}
   {const hp=new T.Path(),gx=.4,gy=wallTop+.15,gh=1.0;regHole(B,0,gy,.8,gh);hp.moveTo(-gx,gy);hp.lineTo(gx,gy);hp.lineTo(gx,gy+gh-gx);hp.absarc(0,gy+gh-gx,gx,0,PI,false);hp.lineTo(-gx,gy);sh.holes.push(hp);}
   B.add('plaster',new T.ExtrudeGeometry(sh,{depth:.16,bevelEnabled:false}),0,0,-.06,0);
   B.box('timber',.22,Hrc*.8,.2,0,wallTop+Hrc*.35,.14);B.box('timberH',sc*2,.22,.2,0,wallTop-.1,.14);
   for(const sg of[-1,1])B.box('timber',.16,Hrc*.55,.16,sg*sc*.5,wallTop+Hrc*.25,.14,0,{rz:-sg*.7});
   windowArch(B,S,0,wallTop+.15,.12,.8,1.0,{ctx,M});
   ivy(B,R,0,wallTop+Hrc*.85,.3,3.2,2.2,119,1,0);}
  B.pop();
 }
 // ---- torre octogonal no canto (oca, com janelas e porta que abrem)
 if(tower){const r=o.towerR||1.9,tx=towerSide*(W/2+.2),tz=D/2-.5,th=H+1.1,sides=8,ap=r*Math.cos(PI/sides),fw=2*r*Math.sin(PI/sides);
  B.push(tx,0,tz,0);
  B.add('stone',new T.CylinderGeometry(r+.3,r+.35,Y0,sides),0,Y0/2,0,0);
  for(let k=0;k<sides;k++){const a=(k+.5)*TAU/sides,nx=Math.sin(a),nz=Math.cos(a),toHouse=nx*towerSide<-.5,front=k===(towerSide>0?7:0);
   const holes=[],wins=[];
   if(!toHouse&&!front&&nz>-.5)for(let f=0;f<floors;f++){holes.push({cx:0,y0:f*fh+.9,w:.9,h:1.6});wins.push(f);}
   if(front)holes.push({cx:0,y0:.04,w:.95,h:2.1});
   B.push(nx*ap,Y0,nz*ap,a);wallPanel(B,fw,th,holes,.3);
   for(const f of wins)windowArch(B,S,0,f*fh+.9,.14,.9,1.6,{ctx,M});
   if(front){B.add('timber',archFrame(.95,2.1,.16,.26),0,.04,.04);addLeaves(B,ctx,M,'door',0,.04,-.15,.95,2.1,1,1.75);}
   if(!front&&!toHouse)colls.push({b:[tx+nx*(ap-.15),tz+nz*(ap-.15),fw/2+.05,.2,a]});
   B.pop();}
  for(let k=0;k<sides;k++){const a=k*TAU/sides;B.box('timber',.3,th,.3,Math.sin(a)*(r+.02),Y0+th/2,Math.cos(a)*(r+.02),a);}
  for(let f=0;f<=floors;f++)B.add('timberH',new T.CylinderGeometry(r+.16,r+.16,.28,sides),0,Y0+f*fh+.1,0,0);
  B.add('timberH',new T.CylinderGeometry(r+.34,r+.2,.34,sides),0,Y0+th,0,0);
  for(let f=0;f<floors;f++)B.add('plank',new T.CylinderGeometry(r-.25,r-.25,.2,sides),0,Y0+f*fh-.05,0,0);
  B.add('ceil',new T.CylinderGeometry(r-.25,r-.25,.2,sides),0,Y0+th-.25,0,0);
  B.add('cloth',new T.CylinderGeometry(.9,.9,.04,16),0,Y0+.14,0,0,{color:col('#b44a3e')});
  B.add('lamp',new T.SphereGeometry(.15,10,8),0,Y0+fh-.8,0,0);
  rooms.push({x:tx,z:tz,hw:r*.72,hd:r*.72,y:Y0+.05,top:Y0+fh-.3});
  spire(B,S,r*1.62,4.9,1.6,Y0+th+.2,sides);
  for(const a of[0,PI/2,-PI/2]){const rr=r*1.62*Math.pow(1-.3,1.6),yy=Y0+th+.2+4.9*.3;dormer(B,S,Math.sin(a)*rr*.98,yy,Math.cos(a)*rr*.98,a,.8,ctx,M);}
  ivy(B,R,0,Y0+th-.2,r+.2,2.6,3.4,102,1,0.0);ivy(B,R,0,Y0+th-.2,r+.2,2.6,3.4,102,1,PI/4);
  B.pop();}
 // ---- anexo lateral baixo (oco, com porta e janelas que abrem)
 if(o.annex&&floors>=2){const side=towerSide?-towerSide:(o.annex==='left'?-1:1),aw=3.8,ad=D*.78,ah=fh+.2,ax=side*(W/2+aw/2-.15),az=-(D-ad)/2-.1;{const fz=az+ad/2-.15,dl=1.0-.6,dr=1.0+.6;colls.push({b:[ax+(-aw/2+dl)/2,fz,(dl+aw/2)/2,.2]},{b:[ax+(dr+aw/2)/2,fz,(aw/2-dr)/2,.2]},{b:[ax,az-ad/2+.15,aw/2,.2]},{b:[ax+side*(aw/2-.15),az,.2,ad/2]});
  const ix=ax-side*(aw/2-.15);if(innerDoor){const z0=innerDoor.hz;colls.push({b:[ix,(az-ad/2+z0-.55)/2,.2,(z0-.55-(az-ad/2))/2]},{b:[ix,(az+ad/2+z0+.55)/2,.2,(az+ad/2-z0-.55)/2]});}else colls.push({b:[ix,az,.2,ad/2]});}rooms.push({x:ax,z:az,hw:aw/2-.3,hd:ad/2-.3,y:Y0+.1,top:Y0+ah-.3});
  B.push(ax,0,az,0);
  B.box('stone',aw+.4,Y0,ad+.4,0,Y0/2,0);
  const AF=[{ry:0,w:aw,dz:ad/2,holes:[{cx:-.6,y0:.9,w:.9,h:1.5},{cx:1.0,y0:.04,w:1.1,h:2.1}],front:true},{ry:PI,w:aw,dz:ad/2,holes:[]},{ry:side*PI/2,w:ad-.6,dz:aw/2,holes:[{cx:0,y0:.9,w:.9,h:1.5}],outer:true},{ry:-side*PI/2,w:ad-.6,dz:aw/2,holes:innerDoor?[{cx:side>0?(innerDoor.hz-az):-(innerDoor.hz-az),y0:.04,w:1.0,h:2.2}]:[]}];
  for(const F of AF){B.push(0,Y0,0,F.ry);B.push(0,0,F.dz,0);wallPanel(B,F.w,ah,F.holes,TH);
   for(const hl of F.holes)if(hl.y0>.5)windowArch(B,S,hl.cx,hl.y0,.14,hl.w,hl.h,{ctx,M,shutters:F.front});
   if(F.front){B.add('timber',archFrame(1.1,2.1,.16,.26),1.0,.04,.04);addLeaves(B,ctx,M,'door',1.0,.04,-.15,1.1,2.1,1,1.75);}
   B.pop();B.pop();}
  for(const sx of[-1,1])for(const sz of[-1,1])B.box('timber',.28,ah,.28,sx*aw/2,Y0+ah/2,sz*ad/2);
  B.box('timberH',aw+.3,.24,ad+.3,0,Y0+.02,0);B.box('timberH',aw+.3,.24,ad+.3,0,Y0+ah-.05,0);
  slab(B,'plank',aw-.55,ad-.55,Y0-.02,.12,null);slab(B,'ceil',aw-.55,ad-.55,Y0+ah-.2,.2,null);
  B.box('plank',1.2,.75,.5,side*.2,Y0+.45,-ad/2+.5);B.add('lamp',new T.SphereGeometry(.14,10,8),0,Y0+ah-.7,0,0);
  B.pop();
  B.push(ax,0,az,PI/2);roofGable(B,S,ad,aw/2,.75,2.1,qq,Y0+ah,.28);B.pop();
  barrelLike(B,ax+side*.2,az+ad/2+.7,0);
 }
 if(o.dormers!==0)for(const sx of(o.dormers===1?[W*.28]:[-W*.28,W*.28])){const dd=sMain*.55,y=roof.yAt(dd);dormer(B,S,sx,y-.2,dd-.1,0,1.0,ctx,M);}
 {const cx=W*.32,dd=sMain*.2,y=roof.yAt(dd);B.box('stone',.9,2.2,.9,cx,y+.7,-dd);B.box('cap',1.1,.18,1.1,cx,y+1.85,-dd);B.box('stone',.7,.3,.7,cx,y+2.05,-dd);}
 ivy(B,R,W*.22,wallTop-.1,D/2+.05,3.4,3.2,153,1,0);
 ivy(B,R,-W*.1,wallTop-.1,D/2+.05,2.4,2.0,85,1,0);
 ivy(B,R,W/2+.02,wallTop-.1,.5,3.2,3.0,119,1,PI/2);
 barrelLike(B,-Wc/2-.4,D/2+1.9,0);barrelLike(B,Wc/2+.5,D/2+1.8,0);
 const g=B.finish(M,o.leafShadow);g.name='Casa '+(o.style||'mond');g.add(ctx.root);
 // site v139: os móveis só viram malha quando o jogador chega perto, como nas outras vilas (moveis-anime.js)
 for(const [XG,nome] of g.userData.moveis||[])window.arcanoMoveis.viva({a:g,R:Math.max(W,D)/2,nome,sombra:true,monta:h=>h.add(XG),poe(){}});delete g.userData.moveis;
 // luz de dentro
 if(o.light){const pl=new T.PointLight('#ffcf8a',1.6,9,1.6);pl.position.set(-sxS*W*.26,Y0+fh-.9,-.6);g.add(pl);}
 // API: abrir/fechar portas e janelas
 g.userData.casa={ctx,
  set(kind,open){for(const it of ctx.list)if(!kind||it.kind===kind)it.tgt=open?1:0;},
  toggleId(id){const it=ctx.list.filter(i=>i.id===id);const any=it.some(i=>i.tgt>0);it.forEach(i=>i.tgt=any?0:1);},
  pick(ray){const others=g.children.filter(c=>c!==ctx.root&&c.isMesh&&c.visible&&c.name!=='casa leaf'),wall=ray.intersectObjects(others,false)[0];
   // escolhe a abertura cujo centro o raio passa mais perto (relativo ao tamanho), sem parede na frente
   let best=0,bs=1e9;const wp=new T.Vector3();
   for(const id in ctx.centers){const c=ctx.centers[id];wp.copy(c.p);g.localToWorld(wp);const t=wp.clone().sub(ray.ray.origin).dot(ray.ray.direction);if(t<0)continue;
    const sc=ray.ray.distanceToPoint(wp)/c.r;if(sc<.62&&(!wall||t<wall.distance+.45)&&sc<bs){bs=sc;best=+id;}}
   if(best)return best;
   const hit=ray.intersectObjects(ctx.root.children,true)[0];if(hit&&hit.object.userData.openId&&(!wall||wall.distance>=hit.distance-.05))return hit.object.userData.openId;
   return best;},
  toggle(kind){const any=ctx.list.some(it=>it.kind===kind&&it.tgt>0);this.set(kind,!any);},
  update(dt){for(const it of ctx.list){if(it.open===it.tgt)continue;it.open+=(it.tgt-it.open)*Math.min(1,dt*6);if(Math.abs(it.tgt-it.open)<.002)it.open=it.tgt;it.pivot.rotation.y=it.open*it.max*it.dir*(it.side<0?-1:1);}},
  roof(v){g.traverse(m=>{if(m.name==='casa roof'||m.name==='casa ceil')m.visible=v;});}};
 // colisão das paredes (com vão da porta) e chão interno, em coordenadas da casa
  for(const sg of[-1,1]){const x=sg*(W/2-.15);if(innerDoor&&sg===annexSide){const z0=innerDoor.hz;colls.push({b:[x,(-D/2+z0-.55)/2,.22,(z0-.55+D/2)/2]},{b:[x,(D/2+z0+.55)/2,.22,(D/2-z0-.55)/2]});}else colls.push({b:[x,0,.22,D/2]});}
 colls.push({b:[0,-D/2+.15,W/2,.22]},{b:[-(W/2+.85)/2,D/2-.15,(W/2-.85)/2,.22]},{b:[(W/2+.85)/2,D/2-.15,(W/2-.85)/2,.22]});
 if(bay)for(const px of[-Wc/2+.1,-Wc/4,Wc/4,Wc/2-.1])colls.push({c:[px,D/2+1.3,.2]});
 g.userData.colliders=colls.filter(c=>!c.b||c.b[2]>0);
 rooms.unshift({x:0,z:0,hw:W/2-.3,hd:D/2-.3,y:Y0+.1,top:Y0+fh-.25});g.userData.rooms=rooms;HOLEBOX=null;
 g.userData.floor={W,D,y:Y0+.1,step:{x0:-1.1,x1:1.1,z0:D/2-.3,z1:D/2+1.2,y:.12}};
 const bb=new T.Box3().setFromObject(g);g.userData.size=bb.getSize(new T.Vector3());
 return g;}

/* sorteia uma configuração de casa a partir de um número */
function random(seed){const R=rng(seed*7919+13),names=Object.keys(STYLES),f=R();
 return {style:names[(R()*names.length)|0],floors:f<.2?1:f<.72?2:3,w:7.6+R()*3.6,d:5.8+R()*1.8,tower:R()<.55?(R()<.5?'left':'right'):'none',bay:R()<.82,bayW:3.8+R()*1.4,
  roofH:3.0+R()*1.9,roofQ:1.35+R()*.6,ov:.8+R()*.5,annex:R()<.5,dormers:R()<.3?0:R()<.4?1:2,shut:R()*.7,towerR:1.7+R()*.5,seed:(R()*99999)|0};}
window.arcanoCasas={build,STYLES,random};
})();
