/* Vila da Montanha da Nascente — casas no estilo anime sobre os terraços que a
   ilha (ilha-central.js) já escavou na encosta, ligadas pela rua em espiral.
   - 5 estilos: enxaimel (madeira e reboco), sobrado (pedra + varanda),
     pagode (colunas vermelhas, telhado de duas abas curvas), torre redonda e
     chalé de toras. Cores de telhado variam de casa para casa.
   - Cada casa tem alicerce de pedra que desce até o chão mais baixo embaixo
     dela (nunca flutua), porta virada para a rua, janelas que acendem à noite.
   - Escadas de pedra da rua até as casas do lado de cima, postes de luz ao
     longo da rua e um mirante (pavilhão) no alto da montanha.
   - Tudo fundido por material: poucas chamadas de desenho. Casas bloqueiam. */
(function(){
'use strict';
const T=window.THREE;
if(!T)return;
let seed=9081;const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};

function canvasTex(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);
 const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;}
const plaster=canvasTex(128,128,(g,w,h)=>{g.fillStyle='#f3ead8';g.fillRect(0,0,w,h);for(let i=0;i<400;i++){g.fillStyle=`rgba(${180+rnd()*40},${160+rnd()*40},${130+rnd()*30},.12)`;g.fillRect(rnd()*w,rnd()*h,3+rnd()*6,2+rnd()*4);}});
const stoneT=canvasTex(256,256,(g,w,h)=>{g.fillStyle='#8c8780';g.fillRect(0,0,w,h);for(let r=0;r<8;r++){let x=-rnd()*30;const y=r*32;while(x<w){const bw=30+rnd()*40;g.fillStyle=`hsl(${30+rnd()*15},${8+rnd()*8}%,${56+rnd()*16}%)`;g.beginPath();g.roundRect?g.roundRect(x+2,y+2,bw-4,28,6):g.rect(x+2,y+2,bw-4,28);g.fill();x+=bw;}}});
function woodTex(hue,l){return canvasTex(128,128,(g,w,h)=>{for(let b=0;b<4;b++){const x0=b*32;g.fillStyle=`hsl(${hue+rnd()*6-3},42%,${l+rnd()*8-4}%)`;g.fillRect(x0,0,32,h);
 for(let k=0;k<7;k++){const gx=x0+3+rnd()*26;g.strokeStyle='rgba(50,25,10,.25)';g.lineWidth=1;g.beginPath();for(let y=0;y<=h;y+=4){const xx=gx+Math.sin(y*.05+k)*2;y?g.lineTo(xx,y):g.moveTo(xx,y);}g.stroke();}
 g.fillStyle='rgba(20,10,5,.6)';g.fillRect(x0,0,2,h);}});}
function tiles(hue,s,l){return canvasTex(128,128,(g,w,h)=>{g.fillStyle=`hsl(${hue},${s}%,${l-8}%)`;g.fillRect(0,0,w,h);for(let r=0;r<8;r++)for(let c=0;c<8;c++){const x=c*16+(r%2?8:0),y=r*16;g.fillStyle=`hsl(${hue+rnd()*8-4},${s}%,${l+rnd()*8-4}%)`;g.beginPath();g.moveTo(x,y);g.lineTo(x+16,y);g.lineTo(x+16,y+11);g.quadraticCurveTo(x+8,y+17,x,y+11);g.closePath();g.fill();}});}
const logT=canvasTex(128,128,(g,w,h)=>{for(let r=0;r<8;r++){const y=r*16;const gr=g.createLinearGradient(0,y,0,y+16);gr.addColorStop(0,'#5e3d24');gr.addColorStop(.5,`hsl(28,${40+rnd()*8}%,${40+rnd()*6}%)`);gr.addColorStop(1,'#4a2f1b');g.fillStyle=gr;g.fillRect(0,y,w,16);}});
const mat=o=>new T.MeshStandardMaterial(Object.assign({roughness:1,metalness:0},o));
const M={
 plaster:mat({color:'#ffffff',map:plaster}),stone:mat({color:'#ffffff',map:stoneT}),
 timber:mat({color:'#ffffff',map:woodTex(24,26)}),wood:mat({color:'#ffffff',map:woodTex(30,44)}),log:mat({color:'#ffffff',map:logT}),
 redWood:mat({color:'#b8402f'}),gold:mat({color:'#d9b35a',roughness:.45,metalness:.3}),
 roofs:[mat({color:'#ffffff',map:tiles(8,55,46)}),mat({color:'#ffffff',map:tiles(212,35,42)}),mat({color:'#ffffff',map:tiles(160,30,40)}),mat({color:'#ffffff',map:tiles(30,45,38)}),mat({color:'#ffffff',map:tiles(350,40,36)})],
 glass:mat({color:'#ffe6b0',emissive:new T.Color('#ffb85a'),emissiveIntensity:.4}),
 lamp:mat({color:'#fff1c8',emissive:new T.Color('#ffc566'),emissiveIntensity:.5}),
 lantern:mat({color:'#e04a3a',emissive:new T.Color('#ff5a3a'),emissiveIntensity:.5}),
 flower:[mat({color:'#ff7aa8'}),mat({color:'#ffd35a'}),mat({color:'#a98bff'}),mat({color:'#ff8c5a'})],
 leaf:mat({color:'#4e9a45'}),iron:mat({color:'#33343a'}),
 clothW:mat({color:'#efe6d2'}),clothB:mat({color:'#3f74b0'}),clothR:mat({color:'#b8463a'}),clothG:mat({color:'#5b8f58'}),clothY:mat({color:'#e0b85a'})
};
// Texturas pintadas à mão com relevo (texturas-anime.js).
{const AT=window.arcanoTex;if(AT){
 const set=(m,t,sc)=>{m.map=t.map;m.bumpMap=t.bump;m.bumpScale=sc;m.needsUpdate=true;};
 {const wt=AT.windowTile();M.glass.map=wt.map;M.glass.emissiveMap=wt.emit;M.glass.color.set('#ffffff');M.glass.emissive.set('#ffffff');M.glass.needsUpdate=true;}
 set(M.plaster,AT.plaster({hue:38,sat:38,l:84}),.6);set(M.stone,AT.stone({hue:32,sat:9,l0:50,l1:66,seed:51}),.8);
 set(M.timber,AT.wood({hue:24,light:28,seed:52,peca:true}),.8);set(M.wood,AT.wood({hue:30,light:46,seed:53}),.8);
 [[8,55,38,54],[212,35,34,50],[160,30,32,48],[30,45,30,46],[350,40,28,44]].forEach(([h,s,a,b],i)=>set(M.roofs[i],AT.shingles({hue:h,sat:s,l0:a,l1:b,seed:60+i}),.9));
}}

// ---------- Peças ----------
function boxUV(geo,w,h,d,tile){const uv=geo.attributes.uv,F=[[d,h],[d,h],[w,d],[w,d],[w,h],[w,h]];for(let f=0;f<6;f++)for(let v=0;v<4;v++){const i=f*4+v;uv.setXY(i,uv.getX(i)*F[f][0]/tile,uv.getY(i)*F[f][1]/tile);}return geo;}
function box(g,w,h,d,m,x,y,z,ry=0,tile=2.5){const mm=new T.Mesh(boxUV(new T.BoxGeometry(w,h,d),w,h,d,tile),m);mm.position.set(x,y,z);mm.rotation.y=ry;g.add(mm);return mm;}
function cyl(g,r1,r2,h,m,x,y,z,seg=14,tile=2.5){const geo=new T.CylinderGeometry(r1,r2,h,seg),uv=geo.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*2*Math.PI*Math.max(r1,r2)/tile,uv.getY(i)*h/tile);const mm=new T.Mesh(geo,m);mm.position.set(x,y+h/2,z);g.add(mm);return mm;}
// Telhado de duas águas (cumeeira ao longo de x), com beiral.
function gable(g,w,d,y,rh,m,oh=.6,wallM=null){
 const hd=d/2+oh,slope=Math.atan2(rh,d/2),len=Math.hypot(hd,rh*hd/(d/2));
 for(const s of [-1,1]){const b=box(g,w+oh*2,.22,len,m,0,y+rh*(1-(hd/2)/(d/2))*.0+rh/2-.02,s*hd/2,0,2);b.rotation.x=s*slope;b.position.y=y+rh-Math.sin(slope)*len/2+.1;b.position.z=s*Math.cos(slope)*len/2;}
 box(g,w+oh*2+.1,.22,.3,M.timber,0,y+rh+.12,0);
 if(wallM){const s=new T.Shape();s.moveTo(-d/2,0);s.lineTo(d/2,0);s.lineTo(0,rh);s.lineTo(-d/2,0);
  for(const sx of [-1,1]){const geo=new T.ExtrudeGeometry(s,{depth:.3,bevelEnabled:false});const uv=geo.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)/2.5,uv.getY(i)/2.5);const t=new T.Mesh(geo,wallM);t.rotation.y=Math.PI/2;t.position.set(sx*(w/2)-(sx>0?.3:0),y,0);g.add(t);
   if(wallM===M.plaster){const ex=sx*(w/2+.03);box(g,.2,rh*.92,.2,M.timber,ex,y+rh*.46,0);box(g,.2,.18,d*.96,M.timber,ex,y+.1,0);
    for(const sz of [-1,1]){const z0=sz*d*.42,y0=y+.2,z1=sz*.12,y1=y+rh*.62,L=Math.hypot(z1-z0,y1-y0),b=box(g,.16,L,.16,M.timber,ex,(y0+y1)/2,(z0+z1)/2);b.rotation.x=Math.atan2(z1-z0,y1-y0);}}}}
}
// Telhado de quatro águas com pontas curvadas (pagode).
// UV em metros: telha do tamanho certo em cones e pirâmides (antes a textura esticava).
function shingleUV(geo,perim,slant,tile){const uv=geo.attributes.uv;tile=tile||2.6;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*perim/tile,uv.getY(i)*slant/tile);}
function hip(g,w,d,y,rh,m,oh=.9){
 const c=new T.Mesh(new T.ConeGeometry(Math.SQRT1_2,1,4,1,true),m);c.geometry.rotateY(Math.PI/4);shingleUV(c.geometry,2*(w+d+4*oh),Math.hypot(rh,(Math.min(w,d)+2*oh)/2));c.scale.set(w+oh*2,rh,d+oh*2);c.position.set(0,y+rh/2,0);g.add(c);
 const under=new T.Mesh(new T.PlaneGeometry(w+oh*2,d+oh*2),M.timber);under.rotation.x=Math.PI/2;under.position.y=y+.01;g.add(under);
 for(const sx of [-1,1])for(const sz of [-1,1]){const t=new T.Mesh(new T.ConeGeometry(.16,.9,5),M.gold);t.position.set(sx*(w/2+oh),y+.25,sz*(d/2+oh));t.rotation.z=-sx*.9;t.rotation.x=sz*.9;g.add(t);}
 box(g,.25,.5,.25,M.gold,0,y+rh+.15,0);
}
function windowAt(g,x,y,z,ry,shutter=true){const c=Math.cos(ry),s=Math.sin(ry);
 box(g,.9,1.1,.12,M.glass,x,y,z,ry,1);box(g,1.18,.14,.22,M.timber,x,y+.62,z,ry);box(g,1.3,.12,.3,M.timber,x,y-.62,z,ry); // verga e peitoril
 for(const sd of [-1,1])box(g,.14,1.38,.22,M.timber,x+c*sd*.52,y,z-s*sd*.52,ry);                                       // batentes
 box(g,.9,.05,.08,M.timber,x,y,z,ry);box(g,.05,1.1,.08,M.timber,x,y,z,ry);                                              // cruzeta
 if(shutter)for(const sd of [-1,1])box(g,.36,1.15,.06,M.timber,x+c*sd*.79,y,z-s*sd*.79,ry);}
const OX=()=>window.arcanoObjetos;let nFl=0;
function flowerBox(g,x,y,z,ry){OX().floreira(OX().sub(g,x,y,z,ry),1.05,++nFl);}   // v110: folhas e flores de pétalas
function door(g,w,z,frame=M.timber,leaf=M.wood,y0=0,open=false){
 if(open){const pv=new T.Group();pv.position.set(-.62,y0,z-WT-.05);g.add(pv);
  // folha solta (abre com E): tábuas, travessas e mão-francesa por dentro, dobradiças e argola por fora
  const ps=[box(pv,1.24,2.18,.07,leaf,.62,1.09,0),box(pv,.1,.1,.08,M.gold,1.05,1.05,.08)];
  for(const yy of [.32,1.86])ps.push(box(pv,1.1,.12,.03,M.timber,.62,yy,-.05));
  {const b=box(pv,.1,1.7,.03,M.timber,.62,1.09,-.05);b.rotation.z=-.6;ps.push(b);}
  for(const yy of [.32,1.86])ps.push(box(pv,.55,.05,.02,M.iron,.3,yy,.045));
  {const r=new T.Mesh(new T.TorusGeometry(.06,.012,5,12),M.iron);r.position.set(1.05,.95,.09);pv.add(r);ps.push(r);}
  for(const m of ps)m.userData.keep=true;PEND.push({pv,y0,z});}
 else{box(g,1.3,2.2,.14,leaf,0,y0+1.1,z+.02);box(g,.12,.12,.1,M.gold,.4,y0+1.1,z+.12);}
 box(g,1.6,.2,.24,frame,0,y0+2.3,z+.02);for(const s of [-1,1])box(g,.15,2.3,.24,frame,s*.72,y0+1.15,z+.02);}
// ---------- Casas ocas: paredes com vãos, piso, forro e móveis ----------
const WT=.22,PEND=[];
function wallShape(L,H,cuts){const sh=new T.Shape(),notch=cuts.filter(c=>c.v0<=.02).sort((a,b)=>a.u0-b.u0);sh.moveTo(-L/2,0);
 for(const c of notch){sh.lineTo(c.u0,0);sh.lineTo(c.u0,c.v1);sh.lineTo(c.u1,c.v1);sh.lineTo(c.u1,0);}
 sh.lineTo(L/2,0);sh.lineTo(L/2,H);sh.lineTo(-L/2,H);sh.lineTo(-L/2,0);
 for(const c of cuts)if(c.v0>.02){const p=new T.Path();p.moveTo(c.u0,c.v0);p.lineTo(c.u1,c.v0);p.lineTo(c.u1,c.v1);p.lineTo(c.u0,c.v1);p.lineTo(c.u0,c.v0);sh.holes.push(p);}return sh;}
// vão de porta que passa da altura da parede: a parede vira pedaços separados (antes sobrava uma faixa de 6 cm atravessando a porta)
function wallPieces(L,H,cuts){const full=cuts.filter(c=>c.v0<=.02&&c.v1>=H-.001).sort((a,b)=>a.u0-b.u0),rest=cuts.filter(c=>!full.includes(c)),out=[];let a=-L/2;
 const seg=(x0,x1)=>{const len=x1-x0;if(len<.02)return;const cx=(x0+x1)/2,sub=rest.filter(c=>c.u1>x0&&c.u0<x1).map(c=>({u0:Math.max(c.u0,x0+.02)-cx,u1:Math.min(c.u1,x1-.02)-cx,v0:c.v0,v1:c.v1}));out.push({shape:wallShape(len,H,sub),cx});};
 for(const f of full){seg(a,f.u0);a=f.u1;}seg(a,L/2);return out;}
// faces: 0 frente(+z) 1 fundo 2 direita(+x) 3 esquerda; furo: {f,u,w,y0,y1}
function shell(g,W,D,y0,h,m,holes,tile){const RY=[0,Math.PI,Math.PI/2,-Math.PI/2];
 for(let fi=0;fi<4;fi++){const L=fi<2?W:D-2*WT,off=fi<2?D/2:W/2,cuts=[];
  for(const hl of holes){if(hl.f!==fi)continue;const v0=Math.max(0,hl.y0-y0),v1=Math.min(h,hl.y1-y0);if(v1-v0<.05)continue;cuts.push({u0:Math.max(-L/2+.15,hl.u-hl.w/2),u1:Math.min(L/2-.15,hl.u+hl.w/2),v0:v0<.05?0:v0,v1:v1>h-.05?(v0<.05?h:h-.06):v1});}
  const fg=new T.Group();fg.rotation.y=RY[fi];g.add(fg);
  for(const pc of wallPieces(L,h,cuts)){const geo=new T.ExtrudeGeometry(pc.shape,{depth:WT,bevelEnabled:false});geo.translate(pc.cx,0,0);const uv=geo.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,(uv.getX(i)+pc.cx)/(tile||2.5),uv.getY(i)/(tile||2.5));
   const mm=new T.Mesh(geo,m);mm.position.set(0,y0,off-WT);fg.add(mm);
   // site v116: parede de tábua ou tora ganha reboco claro do lado de dentro
   if(m!==M.stone&&m!==M.plaster&&window.arcanoMoveis){const q=new T.ExtrudeGeometry(pc.shape,{depth:.014,bevelEnabled:false});q.translate(pc.cx,0,0);const u2=q.attributes.uv;for(let i=0;i<u2.count;i++)u2.setXY(i,(u2.getX(i)+pc.cx)/2.4,u2.getY(i)/2.4);const r=new T.Mesh(q,M.plaster);r.position.set(0,y0,off-WT-.016);fg.add(r);}}}}
// interior: piso, forro com vigas e móveis (porta na frente, em x=0)
function interior(g,W,D,y,top){const iw=W-2*WT,id=D-2*WT,ix=iw/2,iz=id/2;
 const AM=window.arcanoMoveis,vv=AM?(interior.n=(interior.n||0)+1):0;box(g,iw,.08,id,AM?AM.pisoDe(vv):M.wood,0,y+.04,0,0,AM?2.4:1.6);box(g,iw,.12,id,AM?M.plaster:M.wood,0,top-.06,0,0,2.4);
 {const nb=Math.max(2,Math.round(iw/1.4));for(let i=1;i<nb;i++)box(g,.16,.16,id,AM?OX().mat('nogueira'):M.timber,-ix+i*iw/nb,top-.2,0,0,.8);}
 const yf=y+.08;
 if(AM){g.userData.mobilia=(h,cm)=>AM.sala(h,{iw,id,y:yf,top,s:-1,portas:[{x:0,w:1.5}],v:vv,colisores:cm});return;}   // montada sob demanda (site v116)
 box(g,Math.min(2.6,iw*.42),.02,Math.min(1.7,id*.36),M.clothR,0,yf+.01,.2);box(g,Math.min(2.2,iw*.35),.025,Math.min(1.3,id*.27),M.clothY,0,yf+.015,.2);
 // cama no canto do fundo à esquerda, baú ao pé
 const bx=-ix+1.05,bz=-iz+.62;box(g,2.0,.32,1.15,M.wood,bx,yf+.16,bz);box(g,1.9,.16,1.05,M.clothW,bx,yf+.4,bz);box(g,1.25,.07,1.08,M.clothB,bx+.3,yf+.5,bz);box(g,.45,.12,.75,M.clothW,bx-.7,yf+.54,bz);box(g,.1,.9,1.15,M.wood,bx-1.0,yf+.45,bz);
 box(g,.9,.5,.5,M.wood,bx,yf+.25,bz+.95);box(g,.94,.06,.54,M.iron,bx,yf+.38,bz+.95);
 // estante no fundo à direita, com livros
 const ex=ix-.85,cl=[M.clothR,M.clothB,M.clothG,M.clothY,M.clothW];box(g,1.5,1.9,.34,M.timber,ex,yf+.95,-iz+.18);
 for(let i=0;i<3;i++){box(g,1.42,.05,.36,M.wood,ex,yf+.45+i*.55,-iz+.2);for(let k=0;k<6;k++){const hh=.3+((k*7+i*3)%4)*.04;box(g,.14,hh,.24,cl[(k+i)%5],ex-.55+k*.2,yf+.5+i*.55+hh/2,-iz+.2);}}
 // mesa com bancos
 const tx=Math.min(iw*.16,1.2),tz=.3;box(g,1.3,.08,.8,M.wood,tx,yf+.76,tz);for(const a of [-1,1])for(const b of [-1,1])box(g,.08,.72,.08,M.timber,tx+a*.55,yf+.36,tz+b*.3);
 for(const a of [-1,1]){box(g,.42,.06,.42,M.wood,tx+a*.95,yf+.47,tz);for(const b of [-1,1])box(g,.05,.44,.05,M.timber,tx+a*.95+b*.15,yf+.22,tz+b*.15);}
 cyl(g,.12,.1,.2,M.clothB,tx,yf+.8,tz,8);
 // lareira de pedra na parede direita
 const fx=ix-.4,fz=.5;box(g,.8,1.0,1.2,M.stone,fx,yf+.5,fz);box(g,.1,.5,.7,M.iron,fx-.36,yf+.4,fz);box(g,.2,.22,.5,M.lamp,fx-.3,yf+.2,fz);box(g,.5,top-yf-1.0,.6,M.stone,fx+.1,yf+1.0+(top-yf-1.0)/2,fz);
 // lampião pendurado
 box(g,.03,.5,.03,M.iron,0,top-.37,0);const l=new T.Mesh(new T.SphereGeometry(.17,10,8),M.lamp);l.scale.y=1.2;l.position.set(0,top-.75,0);g.add(l);}

// ---------- Estilos de casa (local: frente = +z, chão = 0) ----------
// Cada estilo devolve a sala de dentro {W,D,y,top} (ou nada, se não tiver interior).
const winH=(f,u,yc)=>({f,u,w:.92,y0:yc-.56,y1:yc+.56});
function houseEnxaimel(g,w,d,roof){
 const wy=3.4,wx=w*.3,holes=[{f:0,u:0,w:1.3,y0:0,y1:2.2},winH(0,-wx,wy),winH(0,wx,wy),winH(2,0,wy),winH(3,0,wy)];
 shell(g,w,d,0,1,M.stone,holes,2.5);shell(g,w,d,1,3.4,M.plaster,holes,2.5);
 // estrutura de madeira: postes nos cantos, ao lado da porta e entre as janelas (nada atravessa porta ou janela)
 const px=[-w/2,-.95,.95,w/2,-(wx+1.05),wx+1.05].filter((x,i)=>i<4||Math.abs(x)<w/2-.35);
 for(const x of px)box(g,.22,3.4,.24,M.timber,x,2.7,d/2+.02);
 for(const x of [-w/2,w/2])box(g,.22,3.4,.24,M.timber,x,2.7,-d/2-.02);
 for(const z of [-d/2,d/2,-1.15,1.15])for(const x of [-w/2,w/2])if(Math.abs(z)===d/2||d/2-1.15>.4)box(g,.24,3.4,.22,M.timber,x+Math.sign(x)*.02,2.7,z);
 for(const y of [1.05,2.7,4.35]){for(const z of [-d/2-.02])box(g,w+.04,.2,.24,M.timber,0,y,z);box(g,.24,.2,d+.04,M.timber,w/2+.02,y,0);box(g,.24,.2,d+.04,M.timber,-w/2-.02,y,0);
  if(y<2.3){for(const sd of [-1,1])box(g,w/2-.95+.11,.2,.24,M.timber,sd*(w/4+.47),y,d/2+.02);}else box(g,w+.04,.2,.24,M.timber,0,y,d/2+.02);}
 // escoras diagonais nos painéis de baixo, entre a porta e os cantos
 for(const sd of [-1,1]){const x0=sd*1.06,x1=sd*(w/2-.11),y0=1.15,y1=2.6,L=Math.hypot(x1-x0,y1-y0),b=box(g,.15,L,.14,M.timber,(x0+x1)/2,(y0+y1)/2,d/2+.05);b.rotation.z=Math.atan2(x1-x0,y1-y0)*-1;}
 gable(g,w,d,4.4,2.8,roof,.6,M.plaster);
 door(g,w,d/2,M.timber,M.wood,0,true);windowAt(g,-wx,wy,d/2+.08,0);windowAt(g,wx,wy,d/2+.08,0);flowerBox(g,-wx,2.72,d/2+.27,0);flowerBox(g,wx,2.72,d/2+.27,0);
 for(const sx of [-1,1])windowAt(g,sx*(w/2+.08),wy,0,Math.PI/2);
 box(g,.9,2.4,.9,M.stone,w*.28,6.2,-d*.2);box(g,1.05,.2,1.05,M.stone,w*.28,7.45,-d*.2);
 interior(g,w,d,0,4.4);return {W:w,D:d,y:.08,top:4.2};
}
function houseSobrado(g,w,d,roof){
 const holes=[{f:0,u:0,w:1.3,y0:0,y1:2.2},winH(0,-w*.3,1.9),winH(0,w*.3,1.9)];
 shell(g,w,d,0,3.2,M.stone,holes,2.5);box(g,w+.5,3,d+.5,M.plaster,0,4.7,0);box(g,w+.7,.3,d+.7,M.timber,0,3.25,0);
 for(const sx of [-1,1])for(const sz of [-1,1])box(g,.26,3,.26,M.timber,sx*(w/2+.25),4.7,sz*(d/2+.25));
 gable(g,w+.5,d+.5,6.2,3,roof,.7,M.plaster);
 door(g,w,d/2,M.stone,M.wood,0,true);windowAt(g,-w*.3,1.9,d/2+.08,0,false);windowAt(g,w*.3,1.9,d/2+.08,0,false);
 // Varanda de madeira no andar de cima.
 box(g,w*.7,.18,1.3,M.wood,0,3.3,d/2+.9);box(g,w*.7,.1,.1,M.timber,0,4.25,d/2+1.5);
 for(let x=-w*.35;x<=w*.35+.01;x+=.45)box(g,.07,.9,.07,M.timber,x,3.8,d/2+1.5);
 for(const sx of [-1,1])box(g,.1,.95,1.3,M.timber,sx*w*.35,3.8,d/2+.9);
 for(const sx of [-.3,0,.3])windowAt(g,sx*w,4.9,d/2+.3,0);flowerBox(g,-w*.15,4.25,d/2+1.65,0);flowerBox(g,w*.15,4.25,d/2+1.65,0);
 for(const sx of [-1,1])windowAt(g,sx*(w/2+.3),4.9,0,Math.PI/2);
 interior(g,w,d,0,3.2);return {W:w,D:d,y:.08,top:3.0};
}
function housePagode(g,w,d,roof){
 const fy=.8,holes=[{f:0,u:0,w:1.3,y0:fy,y1:fy+2.2},{f:0,u:-w*.32,w:1.3,y0:2.8-.6,y1:2.8+.6},{f:0,u:w*.32,w:1.3,y0:2.8-.6,y1:2.8+.6},{f:2,u:0,w:1.3,y0:2.2,y1:3.4},{f:3,u:0,w:1.3,y0:2.2,y1:3.4}];
 box(g,w+1.2,.8,d+1.2,M.stone,0,.4,0);shell(g,w,d,fy,3.6,M.wood,holes,2.5);
 for(const sx of [-1,1])for(const sz of [-1,1])cyl(g,.22,.22,3.8,M.redWood,sx*w/2,.8,sz*d/2,10);
 for(const x of [-1.25,1.25]){cyl(g,.2,.2,3.8,M.redWood,x,.8,d/2+.02,10);}
 box(g,w+.3,.4,d+.3,M.redWood,0,4.6,0);
 hip(g,w,d,4.8,1.2,roof,1.0);box(g,w*.72,1.5,d*.72,M.wood,0,6.4,0);for(const sx of [-1,1])windowAt(g,sx*w*.2,6.4,d*.36+.07,0,false);
 hip(g,w*.72,d*.72,7.15,2.2,roof,.8);
 door(g,w,d/2,M.redWood,M.redWood,fy,true);
 // degraus de pedra até a plataforma
 // site v65: 4 degraus de 20 cm × 46 cm (antes 3 de 27 × 42), blocos que descem abaixo do chão (sem fresta em terreno baixo)
 for(let i=0;i<4;i++){const tp=.2*(i+1);box(g,1.9,tp+.6,.46,M.stone,0,(tp-.6)/2,d/2+.6+1.84-(i+.5)*.46);}
 // janelas de treliça na frente e nos lados
 const lattice=(x,z,ry)=>{const lat=new T.Group();for(let i=0;i<4;i++)box(lat,1.4,.06,.08,M.redWood,0,-.6+i*.4,0);for(let i=0;i<4;i++)box(lat,.06,1.3,.08,M.redWood,-.6+i*.4,0,0);box(lat,1.3,1.2,.04,M.glass,0,0,-.03);
  box(lat,1.52,.12,.16,M.redWood,0,.66,0);box(lat,1.6,.12,.24,M.redWood,0,-.66,.02);for(const s2 of [-1,1])box(lat,.12,1.44,.16,M.redWood,s2*.71,0,0);lat.position.set(x,2.8,z);lat.rotation.y=ry;g.add(lat);};
 for(const sx of [-1,1])lattice(sx*w*.32,d/2+.1,0);lattice(w/2+.1,0,Math.PI/2);lattice(-w/2-.1,0,-Math.PI/2);
 for(const sx of [-1,1]){const l=new T.Mesh(new T.SphereGeometry(.32,10,8),M.lantern);l.scale.y=1.3;l.position.set(sx*(w/2+.6),4.1,d/2+.9);g.add(l);box(g,.04,.5,.04,M.iron,sx*(w/2+.6),4.75,d/2+.9);}
 interior(g,w,d,fy,4.4);return {W:w,D:d,y:fy+.08,top:4.2};
}
function houseTorre(g,w,d,roof){
 const r=Math.min(w,d)*.42;
 cyl(g,r+.2,r+.35,1,M.stone,0,0,0,16);cyl(g,r,r,6.4,M.stone,0,1,0,16);cyl(g,r+.3,r+.3,.3,M.timber,0,7.4,0,16);
 const cg=new T.ConeGeometry(r+.8,3.8,16);shingleUV(cg,2*Math.PI*(r+.8),Math.hypot(3.8,r+.8));const c=new T.Mesh(cg,roof);c.position.set(0,9.6,0);g.add(c);box(g,.2,1,.2,M.gold,0,12,0);
 // Anexo baixo ao lado, com telhado próprio, cantos de madeira e janela.
 const ax=w*.42,aw=w*.55,ad=d*.7,az=d*.05;
 box(g,aw,2.8,ad,M.plaster,ax,1.4,az);{const n0=g.children.length;gable(g,aw,ad,2.8,1.4,roof,.4,M.plaster);g.children.slice(n0).forEach(o=>o.position.x+=ax);}
 for(const sx of [-1,1])for(const sz of [-1,1])box(g,.2,2.8,.2,M.timber,ax+sx*aw/2,1.4,az+sz*ad/2);
 box(g,aw+.06,.18,.22,M.timber,ax,2.75,az+ad/2);box(g,aw+.06,.18,.22,M.timber,ax,.1,az+ad/2);
 windowAt(g,ax+aw/2+.08,1.7,az,Math.PI/2);
 // Portal de pedra reto para a porta (antes a porta era reta colada no cilindro e a base de pedra, mais larga,
 // passava na frente dela): o portal sai mais que a base, com degrau e cornija; a porta fica na face dele.
 box(g,2.1,2.9,1.1,M.stone,0,1.45,r+.02);box(g,2.35,.2,1.25,M.timber,0,3.0,r+.05);box(g,1.9,.14,.6,M.stone,0,.07,r+.85);
 door(g,w,r+.57,M.timber,M.wood);
 // Nichos retos para as janelas (antes a moldura reta ficava solta nas pontas sobre a parede curva).
 for(const [y,a] of [[3.6,0],[5.6,.9],[5.6,-.9],[3.6,Math.PI]]){box(g,1.5,1.75,.5,M.stone,Math.sin(a)*(r-.06),y,Math.cos(a)*(r-.06),a);windowAt(g,Math.sin(a)*(r+.25),y,Math.cos(a)*(r+.25),a,false);}
 windowAt(g,ax,1.75,az+ad/2+.08,0);flowerBox(g,ax,1.02,az+ad/2+.27,0);
}
function houseChale(g,w,d,roof){
 const fy=.7,holes=[{f:0,u:0,w:1.3,y0:fy,y1:fy+2.2},winH(0,-w*.3,2.5),winH(0,w*.3,2.5),winH(2,0,2.5),winH(3,0,2.5)];
 box(g,w,.7,d,M.stone,0,.35,0);shell(g,w,d,fy,3.4,M.log,holes,1.6);
 gable(g,w,d+2.4,4.1,1.8,roof,.9,M.log);
 // Varanda coberta na frente.
 // Pilares do piso da varanda até a face de baixo do beiral (antes começavam 45 cm acima do piso, furavam o telhado
 // e ficavam 6 cm para fora da beira dele); viga do beiral apoiada no topo deles.
 box(g,w,.2,2.2,M.wood,0,.25,d/2+1.1);
 {const D2=d/2+1.2,hd=D2+.9,sl=Math.atan2(1.8,D2),len=hd/Math.cos(sl),yc=4.1+1.8-Math.sin(sl)*len/2+.1,zc=Math.cos(sl)*len/2,zp=d/2+1.95,top=yc-(zp-zc)*Math.tan(sl)-.05;
  for(const sx of [-1,-.33,.33,1])box(g,.22,top-.35,.22,M.timber,sx*(w/2-.15),(top+.35)/2,zp);
  box(g,w,.14,.14,M.timber,0,top-.12,zp);}
 box(g,1.6,.2,.4,M.wood,0,.55,d/2+.25);
 door(g,w,d/2,M.timber,M.wood,fy,true);windowAt(g,-w*.3,2.5,d/2+.08,0);windowAt(g,w*.3,2.5,d/2+.08,0);
 for(const sx of [-1,1])windowAt(g,sx*(w/2+.08),2.5,0,Math.PI/2);
 box(g,1.1,6,1.1,M.stone,-w/2-.3,3,-d*.15);box(g,1.3,.25,1.3,M.stone,-w/2-.3,6.1,-d*.15);
 const pile=new T.Group();for(let i=0;i<6;i++){const l=new T.Mesh(new T.CylinderGeometry(.16,.16,1.2,8),M.log);l.rotation.z=Math.PI/2;l.position.set(0,.2+Math.floor(i/3)*.3,(i%3)*.32);pile.add(l);}pile.position.set(w/2+.7,0,d/2-1);g.add(pile);
 interior(g,w,d,fy,4.1);return {W:w,D:d,y:fy+.08,top:3.9};
}
const BUILD={enxaimel:houseEnxaimel,sobrado:houseSobrado,pagode:housePagode,torre:houseTorre,chale:houseChale};

function mergeInto(group,parent,name){
 group.updateMatrixWorld(true);const buckets=new Map();
 group.traverse(o=>{if(!o.isMesh||o.userData.keep)return;let g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();g.applyMatrix4(o.matrixWorld);if(!g.attributes.uv)g.setAttribute('uv',new T.BufferAttribute(new Float32Array(g.attributes.position.count*2),2));if(!buckets.has(o.material))buckets.set(o.material,[]);buckets.get(o.material).push(g);});
 for(const [m,list] of buckets){let n=0;for(const g of list)n+=g.attributes.position.count;const P=new Float32Array(n*3),N=new Float32Array(n*3),U=new Float32Array(n*2);let off=0;
  for(const g of list){P.set(g.attributes.position.array,off*3);if(g.attributes.normal)N.set(arcanoCru(g.attributes.normal),off*3);U.set(g.attributes.uv.array.subarray(0,g.attributes.position.count*2),off*2);off+=g.attributes.position.count;g.dispose();}
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(P,3));geo.setAttribute('normal',new T.BufferAttribute(N,3));geo.setAttribute('uv',new T.BufferAttribute(U,2));geo.computeBoundingSphere();
  const mesh=new T.Mesh(geo,m);mesh.name=name;mesh.castShadow=m!==M.glass&&m!==M.lamp&&m!==M.lantern&&!/vidro|chama/.test(m.name||'');mesh.receiveShadow=true;parent.add(mesh);}
}

function build(api,V){
 const H=window.arcanoIslandHeight,O=window.arcanoObstacles,scene=api.scene;
 const all=new T.Group(),anchors=[];
 // ----- Casas -----
 V.pads.forEach((p,i)=>{
  const g=new T.Group();
  // Alicerce: desce até o ponto mais baixo do chão sob a casa (nunca flutua).
  let lo=p.y;const c=Math.cos(p.rot),s=Math.sin(p.rot);
  for(const fx of [-.6,0,.6])for(const fz of [-.6,0,.6]){const lx=fx*(p.w+1),lz=fz*(p.d+1);lo=Math.min(lo,H(p.x+lx*c+lz*s,p.z-lx*s+lz*c));}
  const depth=p.y-lo+.6;
  box(g,p.w+1.2,depth,p.d+1.2,M.stone,0,.12-depth/2,0);
  box(g,p.w+1.4,.14,p.d+1.4,M.stone,0,.12,0);
  const house=new T.Group();house.position.y=.18;g.add(house);
  const sala=BUILD[p.style](house,p.w,p.d,M.roofs[(i*3+1)%M.roofs.length]);p.sala=sala;const portas=PEND.splice(0);
  // Degraus da porta até o terraço e um vaso de flores.
  // No chalé a porta dá na varanda: base de pedra embaixo dela (antes o piso de madeira ficava 33 cm acima do chão,
  // solto) e o degrau vai para a frente da varanda (antes ficava escondido embaixo dela).
  if(p.style==='chale'){
   let lo2=p.y;for(const fx of [-.5,0,.5])for(const lz of [p.d/2+.7,p.d/2+1.4,p.d/2+2.1,p.d/2+2.75]){const lx=fx*p.w;lo2=Math.min(lo2,H(p.x+lx*c+lz*s,p.z-lx*s+lz*c));}
   const bot=lo2-p.y-.35;
   box(g,p.w-.24,.33-bot,1.52,M.stone,0,(.33+bot)/2,p.d/2+1.36);
   box(g,1.8,.27-bot,.55,M.stone,0,(.27+bot)/2,p.d/2+2.48);
  }else box(g,1.8,.2,.6,M.stone,0,.1,p.d/2+.9);
  OX().vasoPorta(OX().sub(g,p.w/2+.2,.19,p.d/2+.7,0,1.05),i%3,i+1);
  g.position.set(p.x,p.y,p.z);g.rotation.y=p.rot;all.add(g);
  if(sala){const a=new T.Object3D();a.position.set(p.x,p.y+.18,p.z);a.rotation.y=p.rot;a.name='Sala da casa';anchors.push(a);
   a.userData.rooms=[{x:0,z:0,hw:sala.W/2-WT-.15,hd:sala.D/2-WT-.15,y:sala.y,top:sala.top}];a.userData.floor={W:sala.W,D:sala.D,y:sala.y,step:{x0:-.8,x1:.8,z0:sala.D/2-.35,z1:sala.D/2+(p.style==='chale'?.15:1.2),y:sala.y*.55}};
   if(p.style==='chale')a.userData.pisosExtra=[{x:0,z:p.d/2+1.1,hw:p.w/2,hd:1.1,y:.35},{x:0,z:p.d/2+2.48,hw:.9,hd:.28,y:.09}];
   const its=[],cen={};portas.forEach((d,k)=>{const id=k+1;d.pv.parent&&d.pv.parent.remove(d.pv);a.add(d.pv);its.push({id,kind:'door',tgt:0,cur:0,pv:d.pv});cen[id]={p:new T.Vector3(0,d.y0+1.1,d.z-WT/2)};});
   a.userData.casa={ctx:{centers:cen,list:its},
    update(dt){for(const it of its){it.cur+=(it.tgt-it.cur)*Math.min(1,dt*3.2);if(Math.abs(it.tgt-it.cur)<.002)it.cur=it.tgt;it.pv.rotation.y=it.cur*Math.PI*.5;}},
    pick(rc){for(const it of its)if(rc.intersectObject(it.pv,true).length)return it.id;return 0;},
    toggleId(id){const it=its.find(q=>q.id===id);if(it)it.tgt=it.tgt>0?0:1;},set(){},roof(){}};p.portas=its;
   (window.arcanoSalasVilas=window.arcanoSalasVilas||[]).push(a);}
  if(O){const r=p.style==='torre'?Math.max(p.w,p.d)/2+.3:0;
   if(sala){const L2=(lx,lz)=>({x:p.x+lx*c+lz*s,z:p.z-lx*s+lz*c}),yr={ymin:lo-2,ymax:p.y+12},W2=p.w/2,D2=p.d/2,t=WT/2+.06;
    const wb=(lx,lz,hw,hd)=>{const q=L2(lx,lz);O.addBox({x:q.x,z:q.z,hw,hd,rot:p.rot,...yr});};
    wb(0,-D2+t,W2,t);wb(W2-t,0,t,D2);wb(-W2+t,0,t,D2);wb(-(W2+.68)/2,D2-t,(W2-.68)/2,t);wb((W2+.68)/2,D2-t,(W2-.68)/2,t);
    if(p.portas&&p.portas[0]){const it=p.portas[0],q=L2(0,D2-t);O.addBox({x:q.x,z:q.z,hw:.7,hd:t,rot:p.rot,...yr,enabled:()=>it.cur<.35});}
    if(house.userData.mobilia&&window.arcanoMoveis)window.arcanoMoveis.viva({a:anchors[anchors.length-1],R:Math.max(p.w,p.d)/2,nome:'Vila da Montanha · móveis',monta:house.userData.mobilia,poe:cm=>wb(cm.x,cm.z,cm.hw,cm.hd)});
   }
   else O.addBox({x:p.x,z:p.z,hw:p.w/2+.25+(r?.3:0),hd:p.d/2+.32,rot:p.rot,ymin:lo-2,ymax:p.y+12});
   // Vaso de flores ao lado da porta.
   const L2W=(lx,lz)=>[p.x+lx*c+lz*s,p.z-lx*s+lz*c],yr={ymin:p.y-2,ymax:p.y+8};
   if(p.style==='chale'){
    for(const sx of [-1,-.33,.33,1]){const [x,z]=L2W(sx*(p.w/2-.15),p.d/2+1.95);O.addCircle(x,z,.16,yr);}
    {const [x,z]=L2W(-p.w/2-.3,-p.d*.15);O.addBox({x,z,hw:.6,hd:.6,rot:p.rot,...yr});}
    {const [x,z]=L2W(p.w/2+.7,p.d/2-.68);O.addBox({x,z,hw:.62,hd:.55,rot:p.rot,...yr});}
    // Piso da varanda (degrau de 35 cm) onde se pisa.
    if(window.arcanoGroundOverrides)window.arcanoGroundOverrides.push((x,z)=>{const dx=x-p.x,dz=z-p.z,lx=dx*c-dz*s,lz=dx*s+dz*c;return Math.abs(lx)<p.w/2&&lz>p.d/2&&lz<p.d/2+2.2?p.y+.53:(Math.abs(lx)<.9&&lz>=p.d/2+2.2&&lz<p.d/2+2.76?p.y+.27:null);});
   }
   if(p.style==='torre'){const [x,z]=L2W(p.w*.42,p.d*.05);O.addBox({x,z,hw:p.w*.275+.05,hd:p.d*.35+.05,rot:p.rot,...yr});}
   // Borda do alicerce de pedra: onde o terreno desce, o pé sobe nela (não afunda).
   if(window.arcanoGroundOverrides)window.arcanoGroundOverrides.push((x,z)=>{const dx=x-p.x,dz=z-p.z,lx=dx*c-dz*s,lz=dx*s+dz*c;return Math.abs(lx)<p.w/2+.7&&Math.abs(lz)<p.d/2+.7?p.y+.19:null;});
   const vx=p.w/2+.2,vz=p.d/2+.7;O.addCircle(p.x+vx*c+vz*s,p.z-vx*s+vz*c,.34,{ymin:p.y-2,ymax:p.y+3});}
 });
 // ----- Escadas de pedra -----
 for(const st of V.stairs){
  const dx=st.b.x-st.a.x,dz=st.b.z-st.a.z,L=Math.hypot(dx,dz),rise=st.b.y-st.a.y,n=Math.max(2,Math.ceil(Math.abs(rise)/.26)),ry=Math.atan2(dx,dz);
  const g=new T.Group();
  for(let k=0;k<n;k++){
   const t=(k+.5)/n,top=st.a.y+rise*(k+1)/n,x=st.a.x+dx*t,z=st.a.z+dz*t,ground=Math.min(H(x,z),top-.3)-.4;
   box(g,st.w,top-ground,L/n+.03,M.stone,x,(top+ground)/2,z,ry,2);
   box(g,st.w+.1,.06,L/n*.35,M.timber,x+dx/L*L/n*.32,top-.02,z+dz/L*L/n*.32,ry);
  }
  for(const sd of [-1,1]){const c=Math.cos(ry),s=Math.sin(ry);
   for(let k=0;k<n;k+=2){const t=(k+.5)/n,top=st.a.y+rise*(k+1)/n,x=st.a.x+dx*t+c*sd*(st.w/2+.15),z=st.a.z+dz*t-s*sd*(st.w/2+.15);box(g,.3,.7,L/n*2+.05,M.stone,x,top+.2,z,ry);}}
  // Lanternas no pé da escada.
  for(const sd of [-1,1]){const c=Math.cos(ry),s=Math.sin(ry),x=st.a.x+c*sd*(st.w/2+.4),z=st.a.z-s*sd*(st.w/2+.4),y=H(x,z);box(g,.3,1.2,.3,M.stone,x,y+.6,z);box(g,.42,.08,.42,M.stone,x,y+1.24,z);OX().poeLanterna(g,x,y+1.28+.335*.95,z,.95,M.iron,M.gold);if(O)O.addCircle(x,z,.25,{ymin:y-2,ymax:y+3});}
  // Mureta dos dois lados: quem está na escada não cai e quem está fora não atravessa.
  if(O){const lo=Math.min(st.a.y,st.b.y),hi=Math.max(st.a.y,st.b.y),c=Math.cos(ry),s=Math.sin(ry),mx=(st.a.x+st.b.x)/2,mz=(st.a.z+st.b.z)/2;
   for(const sd of [-1,1])O.addBox({x:mx+c*sd*(st.w/2+.15),z:mz-s*sd*(st.w/2+.15),hw:.15,hd:L/2,rot:ry,ymin:lo-3,ymax:hi+2});}
  all.add(g);
 }
 // ----- Postes de luz ao longo da rua -----
 const S=V.spiral;let run=0;
 for(let i=1;i<S.length;i++){
  run+=Math.hypot(S[i].x-S[i-1].x,S[i].z-S[i-1].z);if(run<14)continue;run=0;
  const a=S[i],b=S[Math.min(S.length-1,i+1)],o=S[i-1],tx=b.x-o.x,tz=b.z-o.z,tl=Math.hypot(tx,tz)||1;
  const sd=(i%2)?1:-1,x=a.x+tz/tl*sd*3.1,z=a.z-tx/tl*sd*3.1;
  if(V.pads.some(p=>Math.hypot(p.x-x,p.z-z)<p.r+.8))continue;
  const y=H(x,z),g=new T.Group();
  {const X=OX(),ux=tz/tl*-sd,uz=-tx/tl*-sd,k=(d,h)=>[x+ux*d,y+h,z+uz*d],P=(q,m)=>{const o=new T.Mesh(q,m);g.add(o);return o;};P(X.torno([[.2,-.4],[.2,.06],[.14,.12],[.1,.3],[.14,.34],[.14,.42],[.075,.5],[.062,1.7],[.09,1.74],[.09,1.84],[.06,1.88],[.052,3.1],[.09,3.16],[.06,3.24],[.1,3.32],[.03,3.44],[0,3.5]],10),M.iron).position.set(x,y,z);
   P(X.tubo([k(.05,3.05),k(.5,3.1),k(.86,3.08),k(.93,3.16),k(.86,3.22),k(.8,3.17)],[.03,.028,.024,.02,.016,.012],6),M.iron);P(X.tubo([k(.05,2.45),k(.2,2.62),k(.36,2.92),k(.52,2.95),k(.56,2.82),k(.46,2.76),k(.42,2.84)],.017,5),M.iron);}
  const lx=x+tz/tl*-sd*.8,lz=z-tx/tl*-sd*.8;OX().poeLanterna(g,lx,y+3.06-.6*.86,lz,.86,M.iron,M.gold,Math.atan2(tz,-tx));
  all.add(g);if(O)O.addCircle(x,z,.2);
 }
 // ----- Mirante no alto -----
 {const p=V.peakPad,g=new T.Group();
  // v110: base em degraus com piso de lajes, pavilhão de telhado curvo, terraço de pedras, penedos e flores em volta (ruinas.js)
  const RU=OX().ruinas,OB2=RU.Obra(),Rm=(()=>{let q=77;return()=>(q=(q*16807)%2147483647)/2147483647;})();
  cyl(g,5.35,5.8,.72,M.stone,0,-.62,0,8);{const pv=new T.Group();pv.position.y=.1;g.add(pv);OX().pavilhao(pv,{pedra:RU.matPedra(),vermelho:M.redWood,madeira:M.wood,telha:M.roofs[2]});}
  if(O)for(let i=0;i<8;i++){const a=(i+.5)/8*Math.PI*2;O.addCircle(p.x+Math.cos(a)*3.5,p.z+Math.sin(a)*3.5,.32);}if(O)O.addCircle(p.x,p.z,.75);
  // Parapeito com abertura do lado da escada.
  const st=V.stairs[V.stairs.length-1],open=Math.atan2(st.a.z-p.z,st.a.x-p.x);
  // balaustrada baixa: pilaretes, corrimão e balaústres torneados
  {const n=20,Z=i=>i/n*Math.PI*2,fora=a=>Math.abs(Math.atan2(Math.sin(a-open),Math.cos(a-open)))<.3,st2=RU.matPedra();for(let i=0;i<n;i++){const a=Z(i),b=Z(i+1);if(!fora(a)){box(g,.34,.98,.34,M.stone,Math.cos(a)*5.05,.5,Math.sin(a)*5.05,-a);box(g,.46,.12,.46,M.stone,Math.cos(a)*5.05,1.03,Math.sin(a)*5.05,-a);}
    if(fora(a)||fora(b))continue;const m=(a+b)/2,L=5.05*(b-a);box(g,L,.13,.3,M.stone,Math.cos(m)*5.02,.9,Math.sin(m)*5.02,-m+Math.PI/2);box(g,L,.16,.3,M.stone,Math.cos(m)*5.02,.17,Math.sin(m)*5.02,-m+Math.PI/2);for(let k=1;k<5;k++){const q=a+(b-a)*k/5,o=new T.Mesh(OX().torno([[.05,0],[.075,.06],[.095,.18],[.06,.34],[.045,.42],[.07,.5],[.05,.58]],8),st2);o.position.set(Math.cos(q)*5.02,.25,Math.sin(q)*5.02);g.add(o);}}}
  {const alt=(x,z)=>H(x,z),ab=a=>Math.abs(Math.atan2(Math.sin(a-open),Math.cos(a-open)));
   RU.lajes(OB2,p.x,p.z,5.2,1.25,11,(x,z)=>Math.hypot(x-p.x,z-p.z)<5.0?1:0,()=>p.y+.02,{h:.08});
   RU.lajes(OB2,p.x,p.z,10,1.55,12,(x,z)=>{const d=Math.hypot(x-p.x,z-p.z);return d<5.7||Math.abs(H(x,z)-p.y)>.55?0:d<8?.95:d<10?.5:0;},alt);
   // penedos e moitas descendo a encosta: quebram a cúpula lisa de grama
   const NATU=OX().NAT;for(let i=0;i<46;i++){const a=i*2.39996+Rm()*.3,d=8.2+Math.pow(i/46,.8)*20,x=p.x+Math.cos(a)*d,z=p.z+Math.sin(a)*d;if(ab(a)<.42&&d<24)continue;if(V.pads.some(q=>Math.hypot(q.x-x,q.z-z)<q.r+2.5)||V.spiral.some(q=>Math.hypot(q.x-x,q.z-z)<4.6))continue;
    const y=H(x,z);let mn=y;for(let k=0;k<6;k++)mn=Math.min(mn,H(x+Math.cos(k)*1.2,z+Math.sin(k)*1.2));
    if(i%3){const rr=.6+Rm()*Rm()*2.1;OB2.em(x,mn+rr*.22,z,Rm()*6,()=>OB2.add(NATU.matNat(),NATU.geoPedra(rr,i*7+3,{d:rr>1?2:1,sy:.95+Rm()*.5,musgo:.6})));if(rr>.9)for(let k=0;k<2;k++){const b=Rm()*6.3,s2=rr*.4;OB2.em(x+Math.cos(b)*rr*1.05,H(x+Math.cos(b)*rr*1.05,z+Math.sin(b)*rr*1.05)+s2*.2,z+Math.sin(b)*rr*1.05,Rm()*6,()=>OB2.add(NATU.matNat(),NATU.geoPedra(s2,i*7+k+50,{d:1,musgo:.5})));}if(O&&rr>.7)O.addCircle(x,z,rr*.85,{ymin:y-3,ymax:y+rr*1.4});}
    else RU.moita(OB2,x,mn,z,.75+Rm()*.6,i*11,['amarela','rosa','branca',null][i/3%4|0]);}
   for(const [a,h,q] of [[open+2.2,3.4,false],[open-2.3,1.2,true],[open+2.75,.9,true]]){const x=p.x+Math.cos(a)*7.3,z=p.z+Math.sin(a)*7.3;RU.coluna(OB2,x,H(x,z)-.1,z,h,{quebrada:q,s:a*10|0,r:.45});if(O)O.addCircle(x,z,.7);}
   {const a=open+Math.PI*.55,x=p.x+Math.cos(a)*6.9,z=p.z+Math.sin(a)*6.9,tg=new T.Group();tg.position.set(x,p.y+.1,z);tg.rotation.y=Math.PI/2-a;OX().telescopio(tg,{alt:.25});OB2.grupo(tg);if(O)O.addCircle(x,z,.4);}
   for(const s of [-1,1])for(const q of [.42]){const a=open+s*q,x=p.x+Math.cos(a)*6.5,z=p.z+Math.sin(a)*6.5,vg=new T.Group();vg.position.set(x,p.y+.1,z);OX().vasoPorta(vg,s>0?1:0,s+4);OB2.grupo(vg);if(O)O.addCircle(x,z,.35);}
   OB2.fim(scene,'Mirante do monte');
   (window.arcanoGroundOverrides=window.arcanoGroundOverrides||[]).push((x,z)=>{const d=Math.hypot(x-p.x,z-p.z);return d<5.4?p.y+.14:d<8?H(x,z)+.1:null;});
   (window.arcanoNoGrass=window.arcanoNoGrass||[]).push((x,z)=>{const d=Math.hypot(x-p.x,z-p.z);return d<8.2;});}
  g.position.set(p.x,p.y,p.z);all.add(g);
  if(O){for(let i=0;i<24;i++){const a=i/24*Math.PI*2;if(Math.abs(Math.atan2(Math.sin(a-open),Math.cos(a-open)))<.35)continue;O.addBox({x:p.x+Math.cos(a)*5.05,z:p.z+Math.sin(a)*5.05,hw:.65,hd:.2,rot:-a+Math.PI/2+Math.PI/2*0,ymin:p.y-1,ymax:p.y+4});}}
 }
 const root=new T.Group();root.name='Vila da Montanha';scene.add(root);
 mergeInto(all,root,'Vila da Montanha · casas');for(const a of anchors)root.add(a);
 M.glass.userData.noite=[.06,1.9];M.lamp.userData.noite=[.4,2.2];M.lantern.userData.noite=[.5,1.8];   // marcas para a exportação do Godot
 setInterval(()=>{const s=window.arcanoAnimeSky&&window.arcanoAnimeSky.material.uniforms.uSunDir.value;const night=s?Math.min(1,Math.max(0,(-s.y+.02)/.2)):0;
  M.glass.emissiveIntensity=.06+night*1.9;M.lamp.emissiveIntensity=.4+night*2.2;M.lantern.emissiveIntensity=.5+night*1.8;},1000);
 return root;
}

function install(){
 const api=window.arcanoWaterV1226,I=window.arcanoIsland;
 if(!api||!api.scene||!I||!I.village||!I.village.pads){setTimeout(install,400);return;}
 window.arcanoVillage={root:build(api,I.village),data:I.village};
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',install);else install();
})();
