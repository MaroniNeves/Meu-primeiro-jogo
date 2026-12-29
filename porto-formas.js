/* Porto dos Ventos: formas detalhadas (site v122). Só desenho; colisão, chão, portas e animação ficam em porto-anime.js.
   - navio: casco com proa em balanço, borda-falsa pintada, verdugos dourados, vigias, espelho de popa com janelas, leme,
     carranca de ave, mastros com cestos, velas cheias de vento, enxárcias, giba e traquete, asas com varetas, hélices em aro;
   - píer: tábuas uma a uma, guarda-corpo de corda, cabeços, amarras, carga; barquinhos de balão;
   - farol com cornija, varanda e lanterna envidraçada; guindaste de roda; fachadas da capitania e do armazém; pórtico. */
(function(){
'use strict';
const T=window.THREE,OX=window.arcanoObjetos,F=window.arcanoFormas,AT=window.arcanoTex;if(!T||!OX||!F||!AT)return;
const PI=Math.PI,TAU=PI*2,cos=Math.cos,sin=Math.sin,min=Math.min,max=Math.max,abs=Math.abs,pow=Math.pow;
const {tubo,torno,por,sub,almofada,mat}=OX,{to,al,tb}=OX._,{voluta}=F;
const chapa=(p,s,e,m,x,y,z,o)=>{const q=F.chapa(p,s,e,typeof m==='string'?m:'latao',x,y,z,o);if(typeof m!=='string')q.material=m;return q;};
const rng=s=>{s=(s>>>0)||1;return()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;};};
const suav=(a,b,x)=>{const t=max(0,min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
const tela=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return t;};
const sm=o=>{const m=new T.MeshStandardMaterial(Object.assign({roughness:.85,metalness:0},o));m.userData.arcTom='castelo';return m;};

// ---------- materiais ----------
const tex=(t,sc,o)=>sm(Object.assign({map:t.map,bumpMap:t.bump,bumpScale:sc},o||{}));
const MP={};
function materiais(){if(MP.casco)return MP;
 MP.casco=tex(AT.wood({hue:27,sat:44,light:43,horizontal:true,seed:81,limpa:true}),.35,{side:T.DoubleSide,name:'porto casco'});
 MP.tabua=tex(AT.wood({hue:38,sat:40,light:54,peca:true,seed:82}),.22,{name:'porto tábua'});
 MP.viga=tex(AT.wood({hue:24,sat:36,light:31,peca:true,seed:83}),.6,{name:'porto viga'});
 MP.mastro=tex(AT.wood({hue:30,sat:42,light:50,peca:true,seed:84}),.45,{name:'porto mastro'});
 MP.cabine=tex(AT.wood({hue:33,sat:40,light:62,seed:85,limpa:true}),.5,{side:T.DoubleSide,name:'porto cabine'});
 MP.reboco=tex(AT.plaster({hue:40,sat:42,l:86}),.6,{name:'porto reboco'});
 MP.pedra=tex(AT.stone({hue:36,sat:12,l0:58,l1:74,seed:86}),.8,{side:T.DoubleSide,name:'porto cantaria'});
 MP.bloco=tex(AT.plaster({hue:36,sat:13,l:76}),.8,{side:T.DoubleSide,color:'#eadfcb',name:'porto pedra lavrada'});MP.tabuaB=MP.tabua.clone();MP.tabuaB.color.set('#e2d3b4');MP.tabuaC=MP.tabua.clone();MP.tabuaC.color.set('#c0aa84');for(const m of [MP.tabuaB,MP.tabuaC])m.userData={arcTom:'castelo'};
 // chapas de cobre esverdeado no fundo do casco
 MP.fundo=sm({name:'porto fundo',side:T.DoubleSide,roughness:.55,metalness:.15,map:tela(256,256,(g,w,h)=>{const R=rng(9);g.fillStyle='#2f7f78';g.fillRect(0,0,w,h);for(let r=0;r<6;r++)for(let c=-1;c<4;c++){const x=c*85.3+(r%2)*42.6,y=r*42.6;g.fillStyle=`hsl(${168+R()*14},${36+R()*12}%,${33+R()*9}%)`;g.fillRect(x+1.5,y+1.5,82,39.5);g.fillStyle='rgba(210,255,240,.16)';g.fillRect(x+3,y+3,78,3);g.fillStyle='rgba(20,60,60,.5)';for(let k=0;k<6;k++)for(const yy of [7,36]){g.beginPath();g.arc(x+9+k*13,y+yy,1.5,0,7);g.fill();}}for(let i=0;i<26;i++){const x=R()*w;g.fillStyle=`rgba(${R()<.5?'190,240,220':'150,96,60'},.13)`;g.fillRect(x,R()*h,3+R()*5,30+R()*60);}})});
 // borda-falsa azul com painéis e estrelas
 MP.borda=sm({name:'porto borda',side:T.DoubleSide,roughness:.85,map:tela(512,256,(g,w,h)=>{const R=rng(4);g.fillStyle='#27507f';g.fillRect(0,0,w,h);for(let i=0;i<160;i++){g.fillStyle=R()<.5?'rgba(120,170,215,.10)':'rgba(8,20,48,.10)';g.fillRect(R()*w,R()*h,40+R()*120,2+R()*5);}g.strokeStyle='#e0b65a';g.lineWidth=7;for(let k=0;k<2;k++){const x=k*256;g.beginPath();g.roundRect(x+18,34,220,188,34);g.stroke();g.save();g.translate(x+128,128);g.fillStyle='#e8c46a';g.beginPath();for(let i=0;i<16;i++){const a=i/16*TAU,r=i%2?15:i%4?34:62;g.lineTo(cos(a)*r,sin(a)*r);}g.closePath();g.fill();g.fillStyle='#27507f';g.beginPath();g.arc(0,0,11,0,7);g.fill();g.restore();}})});
 const vela=(emb)=>tela(512,512,(g,w,h)=>{const R=rng(emb?21:33),q=g.createLinearGradient(0,0,0,h);q.addColorStop(0,'#fffaf0');q.addColorStop(1,'#efe3c8');g.fillStyle=q;g.fillRect(0,0,w,h);
  for(let i=0;i<900;i++){g.fillStyle=R()<.5?'rgba(255,255,255,.12)':'rgba(170,140,90,.06)';g.fillRect(R()*w,R()*h,2+R()*14,1.4);}
  for(let x=0;x<=w;x+=64){g.fillStyle='rgba(150,122,80,.42)';g.fillRect(x-1.5,0,3,h);g.fillStyle='rgba(255,255,255,.5)';g.fillRect(x+2,0,2,h);g.strokeStyle='rgba(120,90,50,.4)';g.setLineDash([5,5]);g.lineWidth=1.3;g.beginPath();g.moveTo(x+7,0);g.lineTo(x+7,h);g.stroke();g.setLineDash([]);}
  g.fillStyle='#2f649c';g.fillRect(0,h-46,w,26);g.fillRect(0,18,w,14);g.fillStyle='#d9a94a';g.fillRect(0,h-52,w,5);g.fillRect(0,h-19,w,5);g.fillRect(0,34,w,4);
  for(let x=32;x<w;x+=64)for(const y of [92]){g.strokeStyle='#a8834e';g.lineWidth=4;g.beginPath();g.moveTo(x,y);g.lineTo(x+3,y+26);g.stroke();}
  if(emb){g.translate(w/2,h*.53);g.strokeStyle='#2f649c';g.lineWidth=15;g.beginPath();g.arc(0,0,128,.5*PI+.55,2.5*PI-.55);g.stroke();
   g.fillStyle='#2f649c';for(const e of [-1,1])for(let k=0;k<4;k++){g.save();g.scale(e,1);g.rotate(.34*k-.35);g.beginPath();g.moveTo(26,0);g.quadraticCurveTo(80-k*6,-30,112-k*9,-6);g.quadraticCurveTo(74,2,26,12);g.fill();g.restore();}
   g.fillStyle='#d9a94a';g.beginPath();for(let i=0;i<16;i++){const a=i/16*TAU-PI/2,r=i%2?20:i%4?44:84;g.lineTo(cos(a)*r,sin(a)*r);}g.closePath();g.fill();g.fillStyle='#fff6dc';g.beginPath();g.arc(0,0,13,0,7);g.fill();}});
 MP.velaG=sm({name:'porto lona',map:vela(true),side:T.DoubleSide,roughness:.95});MP.vela=sm({name:'porto lona lisa',map:vela(false),side:T.DoubleSide,roughness:.95});
 MP.asa=sm({name:'porto lona asa',side:T.DoubleSide,roughness:.8,map:tela(256,256,(g,w,h)=>{const q=g.createLinearGradient(0,0,0,h);q.addColorStop(0,'#f3dfa8');q.addColorStop(.10,'#e2b458');q.addColorStop(.12,'#3f8fc0');q.addColorStop(.6,'#2d6aa8');q.addColorStop(1,'#234c86');g.fillStyle=q;g.fillRect(0,0,w,h);const R=rng(6);for(let i=0;i<220;i++){g.fillStyle=R()<.6?'rgba(190,230,255,.12)':'rgba(10,30,70,.09)';g.fillRect(R()*w,R()*h,1.5,20+R()*60);}})});
 const faixa=(a,b,c)=>tela(256,128,(g,w,h)=>{for(let i=0;i<8;i++){g.fillStyle=i%2?a:b;g.fillRect(i*32,0,32,h);g.fillStyle='rgba(60,30,20,.18)';g.fillRect(i*32,0,2,h);}g.fillStyle=c;g.fillRect(0,h-12,w,12);});
 MP.balao=sm({name:'porto lona balão',map:faixa('#c8483c','#f6e8c8','#d9a94a'),side:T.DoubleSide});MP.balaoB=sm({name:'porto lona balão b',map:faixa('#2f6f9c','#f6e8c8','#d9a94a'),side:T.DoubleSide});
 MP.janela=sm({name:'porto janela',roughness:.25,map:tela(128,128,(g,w,h)=>{const q=g.createLinearGradient(0,0,w,h);q.addColorStop(0,'#7fb4d6');q.addColorStop(.5,'#cfe6f2');q.addColorStop(1,'#6d9cc0');g.fillStyle=q;g.fillRect(0,0,w,h);g.strokeStyle='#5a4028';g.lineWidth=5;for(let i=0;i<=4;i++){g.beginPath();g.moveTo(i*32,0);g.lineTo(i*32,h);g.moveTo(0,i*32);g.lineTo(w,i*32);g.stroke();}}),emissive:new T.Color('#ffb656'),emissiveIntensity:.06});
 MP.janela.userData.vidro=1;
 MP.telhaA=tex(AT.shingles({hue:214,sat:34,l0:34,l1:50,seed:91}),.9,{side:T.DoubleSide,name:'porto telha azul'});MP.telhaV=tex(AT.shingles({hue:20,sat:56,l0:35,l1:50,seed:92}),.9,{side:T.DoubleSide,name:'porto telha'});
 MP.ouro=mat('latao');MP.ferro=mat('ferro');MP.noz=mat('nogueira');MP.corda=sm({name:'porto corda',color:'#c2a06c',roughness:1});MP.cobre=sm({name:'porto cobre',color:'#4f9a88',roughness:.5,metalness:.2});MP.verm=sm({name:'porto pano',color:'#b23a34',side:T.DoubleSide});MP.pano=sm({name:'porto pano azul',color:'#2f649c',side:T.DoubleSide});
 return MP;}

// ---------- ferramentas ----------
function malhaG(P,U,I,m){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setIndex(I);g.computeVertexNormals();return new T.Mesh(g,m);}
// peça de madeira de cantos macios, veio no sentido mais comprido
function peca(p,w,h,d,m,x,y,z,rx,ry,rz){const L=max(w,h,d),r=min(.03,min(w,h,d)*.22);let g;const o={sx:1,sy:1,sz:1,tile:1.2};o.sx=o.sy=o.sz=2;
 if(L===w){g=almofada(h,w,d,r,o);g.rotateZ(PI/2);}else if(L===d){g=almofada(w,d,h,r,o);g.rotateX(PI/2);}else g=almofada(w,h,d,r,o);return por(p,g,m,x,y,z,rx,ry,rz);}
// perfil retangular varrido por uma linha (corrimão, verdugo)
function trilho(p,pts,w,h,m,t){const P=[],U=[],I=[],n=pts.length;let L=0;t=t||1.2;
 for(let i=0;i<n;i++){const a=pts[max(0,i-1)],b=pts[min(n-1,i+1)],dx=b[0]-a[0],dz=b[2]-a[2],l=Math.hypot(dx,dz)||1,nx=-dz/l,nz=dx/l,q=pts[i];if(i)L+=Math.hypot(q[0]-pts[i-1][0],q[1]-pts[i-1][1],q[2]-pts[i-1][2]);
  const c=[[-w/2,0],[-w/2,h],[w/2,h],[w/2,0]];for(let k=0;k<4;k++)for(const e of [0,1]){const v=c[(k+e)%4];P.push(q[0]+nx*v[0],q[1]+v[1],q[2]+nz*v[0]);U.push((k%2?w:h)*e/t,L/t);}}
 for(let i=0;i<n-1;i++)for(let k=0;k<4;k++){const a=i*8+k*2;I.push(a,a+8,a+1,a+1,a+8,a+9);}
 for(const i of [0,n-1]){const a=i*8;i?I.push(a,a+2,a+4,a,a+4,a+6):I.push(a,a+4,a+2,a,a+6,a+4);}
 const q=malhaG(P,U,I,m);p.add(q);return q;}
const linha=(p,pts,r,m,s)=>por(p,tubo(pts,r,s||5),m);
const curva=(a,b,barriga,n)=>{const P=[];n=n||10;for(let i=0;i<=n;i++){const t=i/n;P.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t-barriga*4*t*(1-t),a[2]+(b[2]-a[2])*t]);}return P;};
const bola=(p,r,m,x,y,z,a)=>por(p,new T.SphereGeometry(r,a||10,a?a-2:8),m,x,y,z);
const anel=(p,R,r,m,x,y,z,rx,ry,k)=>por(p,new T.TorusGeometry(R,r,r<.04?4:6,k||20),m,x,y,z,rx,ry);
const estrela=(R,r,n)=>{const s=new T.Shape();for(let i=0;i<n*2;i++){const a=i/(n*2)*TAU+PI/2,k=i%2?r:(n===8&&i%4?R*.62:R);s[i?'lineTo':'moveTo'](cos(a)*k,sin(a)*k);}s.closePath();return s;};
const lant=(p,x,y,z,s,ry)=>OX.poeLanterna(p,x,y,z,s||1,MP.ferro,MP.ouro,ry||0);
function giraMastro(p,x,z,y0,y1,r0,r1,m){const P=[[0,y0],[r0*1.25,y0],[r0*1.25,y0+.35],[r0,y0+.45]],n=6;for(let i=1;i<=n;i++){const t=i/n;P.push([r0+(r1-r0)*t,y0+.45+(y1-y0-.45)*t]);}P.push([0,y1]);const g=torno(P,14),uv=g.attributes.uv,q=g.attributes.position;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*1.6,q.getY(i)/2.6);por(p,g,m,x,0,z);}

function barril(p,x,y,z,s,deit,ry){s=s||1;const g=sub(p,x,y,z,ry||0,s);const h=deit?sub(g,0,.36,0):g;if(deit){h.rotation.z=PI/2;h.position.set(.5,.36,0);}
 const P=[[0,.03],[.25,.03],[.25,0],[.28,0]];for(let i=1;i<=8;i++){const t=i/8;P.push([.28+.085*sin(PI*t),t]);}P.push([.25,1],[.25,.97],[0,.97]);const G=torno(P,16),uv=G.attributes.uv,q=G.attributes.position;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*3,q.getY(i)/1.1);por(h,G,MP.mastro);
 for(const t of [.07,.27,.73,.93]){const r=.284+.085*sin(PI*t);por(h,torno([[r-.01,t-.028],[r+.012,t-.028],[r+.012,t+.028],[r-.01,t+.028]],16),MP.ferro);}return g;}
const caixa=(p,x,y,z,s,ry,o)=>OX.caixaX(p,x,y,z,s*1.15,s,s,ry||0,o);
function rolo(p,x,y,z,r,v){const P=[];v=v||4;for(let i=0;i<=v*12;i++){const t=i/12,a=t*TAU;P.push([cos(a)*r*(1-.02*t),.035+t*.055,sin(a)*r*(1-.02*t)]);}P.push([r*1.5,.03,r*.5],[r*2.1,.025,r*.9]);linha(p,P.map(q=>[q[0]+x,q[1]+y,q[2]+z]),.03,MP.corda,5);}
function rede(p,x,y,z,w,h,d){// rede de carga sobre um monte
 const f=(u,v)=>{const a=pow(abs(u),3),b=pow(abs(v),3),k=max(a,b);return [x+u*w/2*(1+.05*k),y+h*(1-pow(max(abs(u),abs(v)),7))+.02,z+v*d/2*(1+.05*k)];};
 for(let i=0;i<=8;i++){const c=i/4-1,A=[],B=[];for(let j=0;j<=14;j++){const e=j/7-1;A.push(f(c,e));B.push(f(e,c));}linha(p,A,.013,MP.corda,4);linha(p,B,.013,MP.corda,4);}}

// ================= NAVIO =================
function navio(sg,K){materiais();const {LEN,wAt,dAt,GW,CX,CL,CD,CH}=K,sx=s=>(s-.5)*LEN,B=s=>suav(.58,1,s);
 const topo=s=>.98+1.15*pow(suav(.66,1,s),1.4),fundo=s=>dAt(s)*(1-.42*pow(B(s),2)),X=(s,y)=>{const d=fundo(s);return sx(s)+pow(B(s),2)*(2.1*pow(max(0,(y+d)/(d+1)),1.3)-.1);};
 const Wd=(s,y)=>{const w=max(s<.3?4.0:.07,wAt(s)),b=B(s);if(y>=0)return w+y*(.03+.22*b);const q=min(1,-y/fundo(s));return max(.05,w*pow(cos(q*PI/2),.42+.75*b));};
 const pt=(s,y,k)=>[X(s,y),y,k*Wd(s,y)];
 const g0=.5-GW/2/LEN,g1=.5+GW/2/LEN,S=[];for(let i=0;i<=52;i++)S.push(1-pow(1-i/52,1.15));S.push(g0,g1);S.sort((a,b)=>a-b);
 // faixas do casco: [altura de cima, altura de baixo, material, linhas, por metro]
 const faixa=(a,b,m,n,tu,tv,dentro,cola)=>{for(const k of [-1,1]){const P=[],U=[],I=[];S.forEach((s,i)=>{for(let j=0;j<=n;j++){const t=j/n,y=a(s)+(b(s)-a(s))*t,q=pt(s,y,k);if(dentro)q[2]-=k*min(.13,abs(q[2])*.8);P.push(...q);U.push(s*LEN/tu,cola?1-t:-y/tv);}});
   for(let i=0;i<S.length-1;i++){const c=(S[i]+S[i+1])/2;if(cola&&k<0&&c>g0&&c<g1)continue;for(let j=0;j<n;j++){const o=i*(n+1)+j;(k<0)===!dentro?I.push(o,o+n+1,o+1,o+1,o+n+1,o+n+2):I.push(o,o+1,o+n+1,o+1,o+n+2,o+n+1);}}sg.add(malhaG(P,U,I,m));}};
 const zero=()=>-.12,agua=s=>-fundo(s)*.56,quilha=s=>-fundo(s);
 faixa(topo,zero,MP.borda,2,3.2,1,false,true);faixa(topo,zero,MP.cabine,1,2.4,1.2,true,true);faixa(zero,agua,MP.casco,6,3,2.4);faixa(agua,quilha,MP.fundo,7,2,2);
 // convés
 {const sh=new T.Shape();for(let i=0;i<=44;i++){const s=i/44;sh[i?'lineTo':'moveTo'](X(s,0),Wd(s,0));}for(let i=44;i>=0;i--){const s=i/44;sh.lineTo(X(s,0),-Wd(s,0));}const dg=new T.ExtrudeGeometry(sh,{depth:.16,bevelEnabled:false});dg.rotateX(PI/2);const u=dg.attributes.uv,q=dg.attributes.position;for(let i=0;i<u.count;i++)u.setXY(i,q.getZ(i)/2.1,q.getX(i)/2.1);sg.add(new T.Mesh(dg,MP.conves||(MP.conves=tex(AT.wood({hue:39,sat:42,light:58,seed:87}),.6,{name:'porto convés'}))));
  // junta escura entre as tábuas do trincaniz
  for(const k of [-1,1]){const L=[];for(let i=0;i<=40;i++){const s=i/40;L.push([X(s,0),.0,k*max(.02,Wd(s,0)-.3)]);}trilho(sg,L,.26,.045,MP.viga);}}
 const lin=(y,k,a,b,n)=>{const L=[];n=n||44;for(let i=0;i<=n;i++){const s=(a||0)+((b==null?1:b)-(a||0))*i/n,q=pt(s,typeof y==='function'?y(s):y,k);L.push(q);}return L;};
 for(const k of [-1,1]){const partes=k<0?[[0,g0],[g1,1]]:[[0,1]];
  for(const [a,b] of partes){const n=b-a>.9?48:26;trilho(sg,lin(topo,k,a,b,n),.3,.09,MP.noz);linha(sg,lin(s=>topo(s)-.1,k,a,b,n).map(q=>[q[0],q[1],q[2]+k*.03]),.04,MP.ouro,6);
   for(let s=a+.02;s<b-.005;s+=.0355){const L=[],t=topo(s);for(let i=0;i<=3;i++){const q=pt(s,-.1+(t+.1)*i/3,k);q[2]-=k*.18;L.push(q);}linha(sg,L,.055,MP.noz,5);}}
  linha(sg,lin(-.14,k).map(q=>[q[0],q[1],q[2]+k*.03]),.1,MP.ouro,7);
  for(const f of [.2,.38])linha(sg,lin(s=>-fundo(s)*f,k,0,.985).map(q=>[q[0],q[1],q[2]+k*.02]),.085,MP.viga,6);
  linha(sg,lin(agua,k,0,.985).map(q=>[q[0],q[1],q[2]+k*.015]),.05,MP.ouro,5);
  // vigias acesas
  for(const s of [.1,.18,.26,.34,.42,.58,.66,.74]){const y=-fundo(s)*.29,q=pt(s,y,k),q2=pt(s+.01,y,k),ry=k>0?Math.atan2(-(q2[2]-q[2]),q2[0]-q[0]):Math.atan2(-(q2[2]-q[2]),q2[0]-q[0])+PI,G=sub(sg,q[0],q[1],q[2],ry);G.rotation.order='YXZ';G.rotation.x=.10;
   por(G,new T.CircleGeometry(.27,18),MP.janela,0,0,.05);anel(G,.29,.055,MP.ouro,0,0,.06);for(let i=0;i<6;i++){const a=i/6*TAU;bola(G,.026,MP.ouro,cos(a)*.29,sin(a)*.29,.115,6);}}
  // âncora na amura
  {const s=.86,q=pt(s,-.5,k),G=sub(sg,q[0],q[1],q[2]+k*.12,k>0?.45:PI-.45);linha(G,[[0,.7,0],[0,-.55,0]],.05,MP.ferro,7);linha(G,[[-.42,-.2,0],[-.3,-.5,0],[0,-.62,0],[.3,-.5,0],[.42,-.2,0]],.055,MP.ferro,6);linha(G,[[-.3,.5,0],[.3,.5,0]],.045,MP.noz,6);anel(G,.12,.03,MP.ferro,0,.82,0);}
  // moldura da passagem
  if(k<0)for(const s of [g0,g1]){const q=pt(s,0,k);peca(sg,.2,1.35,.24,MP.noz,q[0],.6,q[2]);bola(sg,.13,MP.ouro,q[0],1.36,q[2]);}}
 // roda de proa, quilha e talha-mar
 {const L=[];for(let i=0;i<=12;i++){const y=topo(1)+.25-(topo(1)+.25+fundo(1))*i/12;L.push([X(1,y)+.02,y,0]);}for(let i=1;i<=18;i++){const s=1-i/18;L.push([X(s,-fundo(s)),-fundo(s)-.03,0]);}linha(sg,L,L.map((_,i)=>i<13?.15:.17),MP.viga,7);
  const s2=new T.Shape(),x0=X(1,.2);s2.moveTo(X(1,1.45)-.15,1.45);s2.quadraticCurveTo(x0+1.0,1.3,x0+1.75,1.7);s2.quadraticCurveTo(x0+.95,.75,X(1,-.7)+.12,-.7);for(let i=0;i<=6;i++){const y=-.7+i*.355;s2.lineTo(X(1,y)-.15,y);}s2.closePath();chapa(sg,s2,.2,MP.viga,0,0,-.1,{b:.03});
  for(const k of [-1,1]){voluta(sg,x0+.45,.95,k*.15,.3,1.6,0,.035,'latao',false,1);linha(sg,[[X(.93,.7),.75,k*Wd(.93,.7)],[x0+.3,.85,k*.3],[x0+1.5,1.45,k*.12]],[.05,.05,.03],MP.ouro,6);linha(sg,[[X(.93,.1),.1,k*Wd(.93,.1)],[x0+.2,.2,k*.25],[x0+1.2,1.0,k*.1]],[.05,.05,.03],MP.ouro,6);}}
 // carranca: ave dourada de asas recolhidas
 {const G=sub(sg,X(1,1)+1.55,1.75,0);G.rotation.z=.12;linha(G,[[-.75,-.55,0],[-.2,-.15,0],[.12,.35,0],[.2,.78,0],[.42,1.02,0]],[.2,.33,.25,.16,.15],MP.ouro,10);const c=bola(G,.2,MP.ouro,.46,1.07,0,12);c.scale.set(1.25,1,.95);
  const bi=por(G,new T.ConeGeometry(.09,.42,8),MP.noz,.8,1.02,0,0,0,-PI/2-.18);bi.scale.z=.8;for(const k of [-1,1]){bola(G,.032,MP.ferro,.56,1.13,k*.155,7);
   for(let i=0;i<6;i++){const t=i/5,L=1.5-.16*i,a=2.75-.13*i;linha(G,[[.02-.05*i,.25-.08*i,k*.22],[cos(a)*L*.5,.35+sin(a)*L*.5-.05*i,k*(.42+.02*i)],[cos(a)*L*1.05,.42+sin(a)*L*.8-.1*i,k*(.36-.02*i)]],[.1,.085,.02],MP.ouro,6);}}
  for(let i=0;i<4;i++)linha(G,[[.36,1.22,0],[.2-.06*i,1.42-.03*i,0],[.02-.09*i,1.5-.13*i,0]],[.05,.035,.01],MP.ouro,5);}
 // espelho de popa: painel, três janelas em arco, sol dourado, lanternas
 {const x=sx(0),P=[],n=16;for(let i=0;i<=n;i++){const y=.98-(.98+fundo(0))*pow(i/n,.9);P.push([Wd(0,y),y]);}const sh=new T.Shape();P.forEach((q,i)=>i?sh.lineTo(q[0],q[1]):sh.moveTo(q[0],q[1]));for(let i=n;i>=0;i--)sh.lineTo(-P[i][0],P[i][1]);sh.closePath();
  const q=chapa(sg,sh,.14,MP.casco,x-.02,0,0,{ry:-PI/2,t:2.6});const G=sub(sg,x-.17,0,0,-PI/2);
  linha(G,P.concat(P.slice().reverse().map(a=>[-a[0],a[1]])).map(a=>[a[0]*1.0,a[1],0]),.09,MP.ouro,6);
  peca(G,6.9,.16,.3,MP.ouro,0,-.22,.05);peca(G,6.7,.14,.26,MP.ouro,0,-2.02,.05);
  for(const u of [-2.05,0,2.05]){const w=1.25,h=1.35,s=F.arcoS(w,h);por(G,(()=>{const g=new T.ShapeGeometry(s,10),v=g.attributes.uv;for(let i=0;i<v.count;i++)v.setXY(i,v.getX(i)/.9,v.getY(i)/.9);return g;})(),MP.janela,u,-1.86,.05);linha(G,F.arcoP(w,h,12).map(a=>[a[0]+u,a[1]-1.86,.07]),.055,MP.ouro,6);peca(G,w+.25,.09,.22,MP.noz,u,-1.88,.1);}
  for(const u of [-1.03,1.03,-3.05,3.05])to(G,[[0,-2],[.12,-2],[.12,-1.88],[.07,-1.8],[.09,-1.2],[.06,-.55],[.12,-.42],[.12,-.3],[0,-.3]],'latao',u,0,.1,10);
  chapa(G,estrela(.62,.2,8),.07,MP.ouro,0,-2.95,.02,{b:.015});anel(G,.72,.04,MP.ouro,0,-2.95,.04,0,0,28);for(const k of [-1,1]){voluta(G,k*1.4,-2.75,.05,.42,1.7,k>0?PI:0,.05,'latao',false,-k);voluta(G,k*2.25,-2.55,.05,.28,1.5,k>0?PI:0,.04,'latao',false,-k);}}
 // leme em leque com varetas
 {const G=sub(sg,sx(0)-.25,-1.35,0,0,.82),P=[[0,.9],[-1.2,1.5],[-2.5,1.35],[-3.1,.3],[-2.95,-.9],[-2.0,-1.9],[-.8,-2.2],[0,-1.7]],s=new T.Shape();P.forEach((a,i)=>{if(!i)return s.moveTo(a[0],a[1]);const b=P[i-1];s.quadraticCurveTo((a[0]+b[0])/2*.93,(a[1]+b[1])/2*.93,a[0],a[1]);});s.closePath();
  const g=new T.ShapeGeometry(s,6),u=g.attributes.uv,q=g.attributes.position;for(let i=0;i<u.count;i++)u.setXY(i,q.getY(i)/2,min(1,max(0,1+q.getX(i)/3.2)));por(G,g,MP.asa);for(const a of P)linha(G,[[0,-.35,0],[a[0]*.5,-.35+(a[1]+.35)*.5,0],[a[0],a[1],0]],[.075,.05,.025],MP.noz,5);linha(G,[[0,1.2,0],[0,-2.0,0]],.11,MP.ferro,7);for(const y of [.7,-.4,-1.5])anel(G,.14,.04,MP.ouro,0,y,0,PI/2);}
 // ---------- mastreação ----------
 const vela=(x,y0,y1,w0,w1,bj,m)=>{const P=[],U=[],I=[],n=14,k=10;for(let j=0;j<=k;j++){const v=j/k;for(let i=0;i<=n;i++){const u=i/n*2-1,w=w0+(w1-w0)*v;P.push(x+bj*sin(PI*(.1+.82*(1-v)))*(1-.72*u*u)-.12,y0+(y1-y0)*v+pow(1-v,2)*.75*(1-u*u),u*w/2*(1-.05*sin(PI*v)));U.push((u+1)/2,v);}}
  for(let j=0;j<k;j++)for(let i=0;i<n;i++){const o=j*(n+1)+i;I.push(o,o+1,o+n+1,o+1,o+n+2,o+n+1);}sg.add(malhaG(P,U,I,m));
  const barra=[];for(let i=0;i<=n;i++)barra.push([P[i*3],P[i*3+1],P[i*3+2]]);linha(sg,barra,.03,MP.corda,4);for(const i of [0,n]){const l=[];for(let j=0;j<=k;j++){const o=(j*(n+1)+i)*3;l.push([P[o],P[o+1],P[o+2]]);}linha(sg,l,.028,MP.corda,4);}
  return [[P[0],P[1],P[2]],[P[n*3],P[n*3+1],P[n*3+2]]];};
 const verga=(x,y,w)=>{linha(sg,[[x,y,-w/2],[x,y,-w*.25],[x,y,0],[x,y,w*.25],[x,y,w/2]],[.055,.1,.13,.1,.055],MP.mastro,8);for(const k of [-1,1]){bola(sg,.085,MP.ouro,x,y,k*w/2,8);for(const f of [.16,.3,.42])anel(sg,.11,.028,MP.corda,x,y,k*w*f,0,0,10);}anel(sg,.2,.05,MP.ferro,x-.15,y,0,PI/2);};
 const cesto=(x,y,r)=>{to(sg,[[.12,-.35],[r*.5,-.2],[r*.86,-.04],[r,0],[r,.07],[0,.07]],'nogueira',x,y,0,16);for(let i=0;i<14;i++){const a=i/14*TAU;linha(sg,[[x+cos(a)*r*.94,y+.05,sin(a)*r*.94],[x+cos(a)*r*1.05,y+.8,sin(a)*r*1.05]],.028,MP.noz,5);}anel(sg,r*1.05,.045,MP.noz,x,y+.82,0,PI/2,0,24);anel(sg,r*1.0,.03,MP.ouro,x,y+.42,0,PI/2,0,24);};
 const MA=[{s:.42,h:17,v:[[5.0,10.1,8.0,7.0,1.5,MP.velaG],[10.7,14.3,6.3,5.0,1.1,MP.vela]],c:14.75},{s:.7,h:14,v:[[4.9,8.8,6.6,5.8,1.2,MP.vela],[9.3,12.3,5.2,4.2,.9,MP.velaG]],c:0}];
 for(const M of MA){const x=sx(M.s);giraMastro(sg,x,0,0,M.h,.33,.13,MP.mastro);for(const y of [.55,1.7,3,4.4,6.6,8.9,11.2]){if(y>M.h-2)continue;const r=.33-.2*y/M.h+.012;por(sg,torno([[r-.03,-.06],[r+.02,-.06],[r+.02,.06],[r-.03,.06]],14),MP.ferro,x,y,0);}to(sg,[[0,0],[.14,0],[.2,.1],[.1,.22],[.15,.36],[0,.55]],'latao',x,M.h-.05,0,12);
  // mesa de malaguetas com cabos
  for(const k of [-1,1]){peca(sg,.14,.1,1.0,MP.noz,x+k*.55,.95,0);for(const z of [-.42,.42])linha(sg,[[x+k*.55,0,z],[x+k*.55,.95,z]],.05,MP.noz,6);for(const z of [-.28,0,.28]){linha(sg,[[x+k*.55,.78,z],[x+k*.55,1.15,z]],.022,MP.ouro,5);anel(sg,.1,.03,MP.corda,x+k*.63,.82,z,0,PI/2,10).scale.y=1.5;}}
  for(const [y0,y1,w0,w1,bj,m] of M.v){verga(x+.28,y1+.12,w1+.7);verga(x+.28,y0-.02,w0+.5);const c=vela(x+.42,y0,y1,w0,w1,bj,m);for(const q of c)linha(sg,[q,[x+.28,y0,q[2]*1.02]],.02,MP.corda,3);}
  if(M.c)cesto(x,M.c,.85);
  // enxárcias com degraus de corda
  const yt=M.v[0][1]+.35;for(const k of [-1,1]){const pe=[],N=5;for(let i=0;i<N;i++){const dx=-1.9+i*.42,s=M.s+dx/LEN,q=pt(s,topo(s)+.05,k);pe.push([[q[0],q[1],q[2]+k*.06],[x-.12+i*.03,yt,k*.17]]);linha(sg,pe[i],.024,MP.corda,4);const d=por(sg,torno([[0,-.05],[.075,-.04],[.085,0],[.075,.04],[0,.05]],8),MP.noz,q[0],q[1]+.16,q[2]+k*.05);d.rotation.x=PI/2;}
   for(let j=1;j<17;j++){const t=j/18;linha(sg,pe.map(q=>[0,1,2].map(c=>q[0][c]+(q[1][c]-q[0][c])*t)),.013,MP.corda,3);}}}
 // gurupés, estais e velas de proa
 const xg=X(1,1.8)-1.7,gp=[[xg-1.2,1.55,0],[xg+3.4,3.15,0],[xg+7.6,4.55,0]];linha(sg,gp,[.24,.19,.08],MP.mastro,10);for(const t of [.15,.42,.7])anel(sg,.2-.07*t,.04,MP.ferro,gp[0][0]+(gp[2][0]-gp[0][0])*t,gp[0][1]+(gp[2][1]-gp[0][1])*t,0,0,PI/2);bola(sg,.13,MP.ouro,gp[2][0],gp[2][1],0);
 const xf=sx(.7),jib=(a,b,c,bj,m)=>{const P=[],U=[],I=[],n=10;for(let j=0;j<=n;j++)for(let i=0;i<=j;i++){const t=j/n,u=j?i/j:0,q=[0,1,2].map(k=>a[k]+((b[k]+(c[k]-b[k])*u)-a[k])*t);q[2]+=bj*sin(PI*min(1,t))*sin(PI*u)*.9+bj*.25*t*u;P.push(...q);U.push(.5+(u-.5)*t,1-t);}const id=(j,i)=>j*(j+1)/2+i;for(let j=0;j<n;j++)for(let i=0;i<=j;i++){I.push(id(j,i),id(j+1,i),id(j+1,i+1));if(i<j)I.push(id(j,i),id(j+1,i+1),id(j,i+1));}sg.add(malhaG(P,U,I,m));linha(sg,[a,b],.022,MP.corda,4);linha(sg,[a,c],.016,MP.corda,3);};
 linha(sg,[[xf+.1,13.4,0],gp[2]],.024,MP.corda,4);jib([xf+3.2,11.2,0],[gp[2][0]-.6,4.9,0],[xf+6.6,4.7,.9],.7,MP.vela);jib([xf+1.7,9.6,0],[gp[1][0]+.6,4.3,0],[xf+3.2,4.3,.8],.5,MP.vela);linha(sg,[[xf+.1,11,0],[gp[1][0]+.7,4.1,0]],.022,MP.corda,4);
 // mezena pequena sobre a cabine, com vela latina
 {const x=CX-1.9,y=CH+.35;giraMastro(sg,x,0,y,y+7.4,.2,.08,MP.mastro);to(sg,[[0,0],[.09,0],[.13,.07],[.06,.15],[0,.34]],'latao',x,y+7.4,0,10);const A=[x-2.6,y+7.3,.12],b=[x+3.2,y+2.6,.12];linha(sg,[A,[(A[0]+b[0])/2,(A[1]+b[1])/2,.12],b],[.045,.09,.05],MP.mastro,7);jib(A,b,[x-2.9,y+2.0,.7],.75,MP.vela);linha(sg,[[x,y+7.2,0],[sx(.42),12.6,0]],.022,MP.corda,4);}
 // bandeirolas entre os mastros
 {const a=[sx(.42)+.2,14.2,0],b=[xf-.1,13.2,0],L=curva(a,b,.9,18);linha(sg,L,.018,MP.corda,3);const cs=[MP.verm,MP.pano,MP.ouro];for(let i=1;i<18;i++){const q=L[i],s=new T.Shape();s.moveTo(-.19,0);s.lineTo(.19,0);s.lineTo(0,-.5);s.closePath();por(sg,new T.ShapeGeometry(s),i%3===2?MP.balao:cs[i%3],q[0],q[1],q[2],0,(i%2-.5)*.4);}}
 // ---------- convés ----------
 {const x=4.1;for(const k of [-1,1]){peca(sg,2.3,.34,.16,MP.noz,x,.15,k*.92);peca(sg,.16,.34,2.0,MP.noz,x+k*1.08,.15,0);}for(let i=0;i<9;i++){peca(sg,2.0,.05,.07,MP.mastro,x,.27,-.76+i*.19);peca(sg,.07,.05,1.7,MP.mastro,x-.88+i*.22,.3,0);}
  // cabrestante na proa
  const c=11.2;to(sg,[[0,0],[.62,0],[.62,.1],[.36,.18],[.27,.5],[.33,.78],[.5,.86],[.5,1.04],[.3,1.12],[0,1.14]],'nogueira',c,0,0,16);for(let i=0;i<8;i++){const a=i/8*TAU;linha(sg,[[c+cos(a)*.4,.95,sin(a)*.4],[c+cos(a)*1.15,.95,sin(a)*1.15]],[.05,.035],MP.mastro,6);}for(const y of [.3,.38,.46])anel(sg,.33,.05,MP.corda,c,y,0,PI/2);por(sg,torno([[.49,.88],[.53,.88],[.53,1.02],[.49,1.02]],16),MP.ouro,c,0,0);
  // sino no mastro de proa
  linha(sg,[[xf+.3,2.3,0],[xf+.6,2.42,0],[xf+.85,2.3,0]],.03,MP.ferro,6);to(sg,[[.03,.32],[.09,.3],[.12,.14],[.2,0],[.17,0],[.1,.1],[.03,.27]],'latao',xf+.85,1.95,0,14);linha(sg,[[xf+.85,2.1,0],[xf+.85,1.75,0]],.015,MP.corda,4);
  // carga nas bordas
  const e=(s,k,d)=>k*(Wd(s,0)-(d||.75));barril(sg,-8.6,.0,e(.26,1),.95);barril(sg,-7.7,0,e(.285,1),.95);barril(sg,-8.15,0,e(.27,1,1.5),.9);caixa(sg,-6.4,0,e(.32,1,.8),.8,.1);caixa(sg,-6.4,.8,e(.32,1,.8),.55,.35);rolo(sg,-5.1,0,e(.36,1,.8),.34,5);rolo(sg,2.6,0,e(.57,1,.8),.36,5);rolo(sg,9.4,0,e(.76,-1,.75),.3,4);caixa(sg,-7.8,0,e(.28,-1,.8),.8,.05);barril(sg,-6.5,0,e(.32,-1,.75),.95);barril(sg,6.2,0,e(.67,1,.75),.95);barril(sg,7.1,0,e(.69,1,.75),.95);}
 // lanternas da borda, penduradas em braço de ferro
 for(const s of [.3,.58,.8])for(const k of [-1,1]){const q=pt(s,topo(s),k),z=q[2];linha(sg,[[q[0],q[1],z],[q[0],q[1]+.8,z],[q[0],q[1]+1.12,z+k*.12],[q[0],q[1]+1.12,z+k*.36],[q[0],q[1]+1.04,z+k*.42]],.032,MP.ferro,6);voluta(sg,q[0],q[1]+.86,z+k*.17,.12,1.3,PI/2,.016,'ferro',true,k);lant(sg,q[0],q[1]+1.03-.6*.72,z+k*.42,.72);}
 return {Wd,topo,pt,X};}

// asa: varetas em leque e pano com borda recortada; sai para +z
function asa(p,t){materiais();const N=6,R=[],A0=.62,A1=-1.0;for(let i=0;i<=N;i++){const a=A0+(A1-A0)*i/N,L=(9.4-5.2*pow(i/N,1.25))*t;R.push([sin(a)*L,cos(a)*L]);}
 const y=(d)=>.055*d*d/ t*.32,G=[];for(let i=0;i<=N;i++){const [x,z]=R[i],P=[];for(let k=0;k<=8;k++){const u=k/8;P.push([x*u,sin(u*PI*.6)*.75*t,z*u+.0]);}G.push(P);linha(p,P,P.map((_,k)=>.085*t*(1-.75*k/8)),MP.noz,6);bola(p,.07*t,MP.ouro,...P[8],8);}
 const P=[],U=[],I=[],m=4,n=8;for(let i=0;i<N;i++){const b0=P.length/3;for(let k=0;k<=n;k++)for(let j=0;j<=m;j++){const f=j/m,u=k/n,c=1-.13*sin(PI*f)*u*u,a=G[i][k],b=G[i+1][k];P.push((a[0]+(b[0]-a[0])*f)*c,(a[1]+(b[1]-a[1])*f)-.22*t*sin(PI*f)*u+.015,(a[2]+(b[2]-a[2])*f)*c);U.push((i+f)*.7,1-u*.98);}for(let k=0;k<n;k++)for(let j=0;j<m;j++){const o=b0+k*(m+1)+j;I.push(o,o+m+1,o+1,o+1,o+m+1,o+m+2);}}
 // o pano: borda dourada fora (v=1 no alto da textura)
 for(let i=1;i<U.length;i+=2)U[i]=1-U[i];p.add(malhaG(P,U,I,MP.asa));to(p,[[0,-.22],[.26,-.2],[.32,0],[.26,.2],[0,.22]],'latao',0,0,0,14);anel(p,.34,.05,MP.ferro,0,0,0,PI/2);}
// hélice (gira em x)
function helice(rot,p){materiais();const n=5;for(let b=0;b<n;b++){const g=sub(rot,0,0,0);g.rotation.x=b/n*TAU;const P=[],U=[],I=[],k=8;for(let i=0;i<=k;i++){const t=i/k,w=(.16+.34*sin(PI*pow(t,.8)*.86))*(1-.25*t),a=1.0-.62*t,y=.16+t*1.42;for(const e of [-1,1]){P.push(e*w*cos(a)*.9,y,e*w*sin(a)*1.0+.18*t*t);U.push((e+1)/4,t*1.2);}}for(let i=0;i<k;i++){const o=i*2;I.push(o,o+2,o+1,o+1,o+2,o+3);}const m=MP.helice||(MP.helice=(()=>{const q=MP.mastro.clone();q.side=T.DoubleSide;q.name='porto hélice';q.userData.arcTom='castelo';return q;})());g.add(malhaG(P,U,I,m));linha(g,[[0,1.5,.15],[0,1.6,.19]],[.14,.05],MP.ouro,6);}
 const c=por(rot,torno([[0,-.42],[.1,-.38],[.2,-.2],[.24,.02],[.2,.2],[0,.2]],14),MP.ouro);c.rotation.z=-PI/2;
 // aro de guarda e braços
 anel(p,1.86,.075,MP.noz,-.05,0,0,0,PI/2,36);anel(p,1.86,.04,MP.ouro,.08,0,0,0,PI/2,36);for(let i=0;i<4;i++){const a=i/4*TAU+PI/4;linha(p,[[.28,0,0],[.22,cos(a)*1,sin(a)*1],[.02,cos(a)*1.84,sin(a)*1.84]],[.07,.05,.045],MP.ferro,6);}
 const q=por(p,torno([[0,0],[.3,.02],[.4,.3],[.42,.8],[.33,1.3],[.2,1.6],[0,1.65]],16),MP.casco);q.rotation.z=-PI/2;q.position.x=.24;for(const x of [.5,1.2])anel(p,.43,.035,MP.ouro,x,0,0,0,PI/2);}
// gaiola do motor de cristal
function motor(p,D){materiais();for(let i=0;i<6;i++){const a=i/6*TAU;linha(p,[[cos(a)*.5,1.25,sin(a)*.5],[cos(a)*1.35,.85,sin(a)*1.35],[cos(a)*1.62,-.1,sin(a)*1.62],[cos(a)*1.1,-1.35,sin(a)*1.1],[cos(a)*.12,-2.15,sin(a)*.12]],[.09,.075,.06,.05,.04],MP.ouro,6);}
 to(p,[[0,-2.75],[.05,-2.6],[.14,-2.35],[.1,-2.2],[.2,-2.1],[.16,-1.98],[0,-1.95]],'latao',0,0,0,12);to(p,[[0,1.15],[.55,1.15],[.7,1.3],[.62,1.55],[.9,1.75],[.9,2.0],[0,2.0]],'cobre',0,0,0,20);anel(p,1.5,.06,MP.ferro,0,-.65,0,PI/2,0,30);}
// timão, bitácula e balaustrada do tombadilho; as três lanternas de popa
function tombadilho(up,L,D,H){materiais();const y=H+.4;const cont=[[-L/2-.05,-D/2],[L/2+.05,-D/2],[L/2+.05,D/2],[-L/2-.05,D/2]];
 for(const s of [-1,1]){peca(up,L+.5,.16,.32,MP.noz,0,H+.02,s*(D/2+.05));peca(up,L+.36,.07,.24,MP.ouro,0,H+.15,s*(D/2+.05));peca(up,.32,.16,D+.4,MP.noz,s*(L/2+.05),H+.02,0);peca(up,.24,.07,D+.3,MP.ouro,s*(L/2+.05),H+.15,0);}
 por(up,(()=>{const g=new T.BoxGeometry(L,.18,D),q=g.attributes.position,u=g.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,q.getZ(i)/2.1,q.getX(i)/2.1);return g;})(),MP.conves,0,H+.3,0);
 const bal=(x0,z0,x1,z1)=>{const l=Math.hypot(x1-x0,z1-z0),n=Math.round(l/.34);for(let i=0;i<=n;i++){const t=i/n;to(up,[[0,0],[.055,0],[.055,.06],[.03,.1],[.065,.28],[.028,.5],[.045,.62],[.045,.68],[0,.68]],'claro',x0+(x1-x0)*t,y,z0+(z1-z0)*t,7);}trilho(up,[[x0,y+.68,z0],[x1,y+.68,z1]],.2,.09,MP.noz);trilho(up,[[x0,y-.01,z0],[x1,y-.01,z1]],.2,.06,MP.noz);};
 const a=L/2-.1,b=D/2-.1;bal(-a,-b,a,-b);bal(-a,b,a,b);bal(-a,-b,-a,b);bal(a,-b,a,-1.0);bal(a,1.0,a,b);for(const e of [-1,1])for(const f of [-1,1]){peca(up,.2,.95,.2,MP.noz,e*a,y+.45,f*b);bola(up,.13,MP.ouro,e*a,y+1.03,f*b);}
 // timão
 {const x=1.7;to(up,[[0,0],[.3,0],[.3,.08],[.16,.16],[.12,.5],[.17,.72],[.12,.8],[0,.8]],'nogueira',x-.2,y,0,12);const G=sub(up,x,y+1.12,0,PI/2);anel(G,.6,.05,MP.noz,0,0,0,0,0,32);anel(G,.6,.022,MP.ouro,0,0,.05,0,0,32);anel(G,.24,.04,MP.noz,0,0,0);for(let i=0;i<8;i++){const t=i/8*TAU;linha(G,[[cos(t)*.1,sin(t)*.1,0],[cos(t)*.42,sin(t)*.42,0],[cos(t)*.66,sin(t)*.66,0],[cos(t)*.86,sin(t)*.86,0]],[.028,.036,.022,.034],MP.noz,6);}const c=por(G,torno([[0,-.1],[.11,-.08],[.13,0],[.09,.09],[0,.13]],12),MP.ouro);c.rotation.x=PI/2;linha(up,[[x-.35,y+1.12,0],[x,y+1.12,0]],.05,MP.ouro,6);
  to(up,[[0,0],[.22,0],[.2,.1],[.13,.2],[.13,.75],[.24,.86],[.24,.92],[0,.92]],'nogueira',x+.95,y,0,12);por(up,new T.SphereGeometry(.2,14,8,0,TAU,0,PI/2),MP.ouro,x+.95,y+.92,0);}
 for(const z of [-D/2+.5,0,D/2-.5]){const s=z?1.15:1.6,x=-L/2-.35;linha(up,[[-L/2+.05,y+.25,z],[x-.05,y+.4,z],[x-.12,y+.75,z],[x,y+.98,z]],.05,MP.ouro,6);lant(up,x,y+.98+.335*s,z,s);}}
// parede da cabine por fora: pilastras, almofadas e frontão (moldura: x ao longo, z para fora)
function cabineFora(fr,len,H,lado){materiais();if(lado[0]==='v')for(const e of [-1,1]){peca(fr,.34,H-1.05,.34,MP.noz,e*(len/2+.02),1.0+(H-1.05)/2,.02);peca(fr,.4,.12,.4,MP.ouro,e*(len/2+.02),1.02,.02);peca(fr,.4,.14,.4,MP.ouro,e*(len/2+.02),H-.3,.02);}
 if(lado==='u+')for(const e of [-1,1])peca(fr,len/2-.9,.12,.16,MP.ouro,e*(len/4+.5),.86,.16);else peca(fr,len+.2,.12,.16,MP.ouro,0,.86,.16);const n=Math.round(len/.95);for(let i=0;i<n;i++){const x=-len/2+(i+.5)*len/n;if(lado==='u+'&&abs(x)<.9)continue;al(fr,len/n-.16,.5,.05,.02,'lacaAzul',x,.29,.16,{sx:1,sy:1,sz:1});}
 if(lado==='u+'){for(const e of [-1,1])to(fr,[[0,0],[.12,0],[.12,.15],[.07,.22],[.075,2.0],[.06,2.1],[.12,2.2],[.12,2.34],[0,2.34]],'latao',e*.88,.05,.2,10);const s=new T.Shape();s.moveTo(-1.05,0);s.lineTo(1.05,0);s.quadraticCurveTo(.6,.05,0,.42);s.quadraticCurveTo(-.6,.05,-1.05,0);chapa(fr,s,.16,MP.noz,0,2.36,.14,{b:.02});chapa(fr,estrela(.15,.05,8),.03,MP.ouro,0,2.5,.31);for(const e of [-1,1])lant(fr,e*1.55,1.9,.5,.7);for(const e of [-1,1])linha(fr,[[e*1.55,2.05,.15],[e*1.55,2.4,.3],[e*1.55,2.32,.5]],.025,MP.ferro,5);}}

// ================= PÍER =================
function pier(g,o){materiais();const {x0,x1,y,hw,xa,ext}=o,R=rng(71);
 // tábuas atravessadas, uma a uma
 const L=[];for(let x=x0;x<x1;){const w=.42+R()*.16;L.push([x,min(w,x1-x)]);x+=w;}
 const V3=[0,1,2].map(()=>({P:[],N:[],U:[]}));let P,N,U;const face=(a,b,c,d,n,u)=>{for(const [q,t] of [[a,0],[b,1],[c,2],[a,0],[c,2],[d,3]]){P.push(...q);N.push(...n);U.push(...u[t]);}};
 for(const [x,w] of L){const k=R();({P,N,U}=V3[k<.5?0:k<.82?1:2]);const e=x>=xa,z0=-hw-(e?ext:0)-R()*.10,z1=hw+R()*.10,h=y-.012*R(),a=x+.02,b=x+w-.02,t=h-.1,u0=R()*3,v0=R()*3,W=w/1.1,Z=(z1-z0)/2.4,cor=[[u0,v0],[u0+W,v0],[u0+W,v0+Z],[u0,v0+Z]];
  face([a,h,z1],[b,h,z1],[b,h,z0],[a,h,z0],[0,1,0],cor);face([a,t,z1],[b,t,z1],[b,h,z1],[a,h,z1],[0,0,1],[[u0,0],[u0+W,0],[u0+W,.08],[u0,.08]]);face([b,t,z0],[a,t,z0],[a,h,z0],[b,h,z0],[0,0,-1],[[u0,0],[u0+W,0],[u0+W,.08],[u0,.08]]);face([a,t,z0],[a,t,z1],[a,h,z1],[a,h,z0],[-1,0,0],[[0,0],[0,Z],[.08,Z],[.08,0]]);face([b,t,z1],[b,t,z0],[b,h,z0],[b,h,z1],[1,0,0],[[0,0],[0,Z],[.08,Z],[.08,0]]);}
 V3.forEach((v,i)=>{const G=new T.BufferGeometry();G.setAttribute('position',new T.Float32BufferAttribute(v.P,3));G.setAttribute('normal',new T.Float32BufferAttribute(v.N,3));G.setAttribute('uv',new T.Float32BufferAttribute(v.U,2));g.add(new T.Mesh(G,[MP.tabua,MP.tabuaB,MP.tabuaC][i]));});
 // longarinas e fileira de cravos
 for(const z of [-hw+.35,0,hw-.35])peca(g,x1-x0,.32,.3,MP.viga,(x0+x1)/2,y-.28,z);peca(g,x1-xa,.32,.3,MP.viga,(xa+x1)/2,y-.28,-hw-ext+.3);}
function guarda(g,a,b,y,o){// guarda-corpo: estacas torneadas, corrimão e duas cordas com barriga. a,b=[x,z]
 materiais();o=o||{};const L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L<.3)return;const n=max(1,Math.round(L/2.1)),pt=i=>[a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n];
 for(let i=0;i<=n;i++){const [x,z]=pt(i);to(g,[[0,-.5],[.13,-.5],[.13,.18],[.1,.24],[.095,.8],[.12,.86],[.12,1.02],[.085,1.08],[.13,1.16],[.09,1.27],[0,1.31]],'nogueira',x,y,z,7);for(const h of [.52,.86])anel(g,.115,.03,MP.corda,x,y+h,z,PI/2,0,10);por(g,torno([[.12,1.0],[.135,1.0],[.135,1.05],[.12,1.05]],9),MP.ouro,x,y,z);
  if(i<n){const q=pt(i+1);for(const h of [.52,.86])linha(g,curva([x,y+h,z],[q[0],y+h,q[1]],.09,5),.03,MP.corda,4);}}}
function poste(g,x,y,z,h,ry){// lampião de ferro com dois braços em voluta e lanternas penduradas
 materiais();to(g,[[0,0],[.26,0],[.26,.12],[.2,.18],[.16,.42],[.2,.5],[.12,.58],[.07,.75],[.055,h*.55],[.09,h*.57],[.05,h*.6],[.045,h-.1],[.09,h],[.05,h+.12],[.1,h+.24],[0,h+.42]],'ferro',x,y,z,8);por(g,torno([[.19,.42],[.215,.42],[.215,.5],[.19,.5]],12),MP.ouro,x,y,z);
 const c=cos(ry||0),s=-sin(ry||0);for(const e of [-1,1]){const q=(d,yy)=>[x+c*e*d,y+yy,z+s*e*d];linha(g,[q(.03,h-.55),q(.2,h-.2),q(.38,h+.05),q(.56,h+.02),q(.6,h-.1)],.028,MP.ferro,6);const v=sub(g,x,y,z,ry||0);voluta(v,e*.24,h-.12,0,.13,1.4,e>0?PI:0,.016,'ferro',false,-e);const p=q(.6,h-.1-.6*.85);lant(g,p[0],p[1],p[2],.85,ry);}}
function cabeco(g,x,y,z){materiais();to(g,[[0,0],[.42,0],[.42,.08],[.3,.14],[.24,.3],[.23,.52],[.36,.66],[.38,.76],[.3,.84],[0,.88]],'ferro',x,y,z,16);for(const h of [.26,.34,.42])anel(g,.27,.045,MP.corda,x,y+h,z,PI/2,0,16);}
function carga(g,x,y,z,ry,k){const p=sub(g,x,y,z,ry);if(k===0){caixa(p,0,0,0,.95,.05);caixa(p,1.15,0,.1,.85,-.1);caixa(p,.45,.95,.02,.75,.3);rede(p,.5,0,.05,2.7,1.78,1.35);}else if(k===1){for(let i=0;i<3;i++)barril(p,-.5,0,i*.74,1,true);for(let i=0;i<2;i++)barril(p,-.5,.62,.37+i*.74,1,true);for(const s of [-1,1])peca(p,1.2,.14,.12,MP.viga,0,.06,.74+s*1.15);}
 else{barril(p,0,0,0,1);barril(p,.8,0,.1,1);barril(p,.35,0,.72,.9);rolo(p,1.55,0,.6,.32,5);}}
// carrinho de mão do porto
function carrinho(g,x,y,z,ry){materiais();const p=sub(g,x,y,z,ry);peca(p,1.7,.08,.95,MP.mastro,0,.62,0);for(const s of [-1,1]){peca(p,2.5,.09,.09,MP.noz,-.35,.56,s*.42);for(let i=0;i<5;i++)linha(p,[[-.75+i*.37,.62,s*.45],[-.78+i*.39,1.05,s*.53]],.025,MP.noz,5);trilho(p,[[-.85,1.03,s*.53],[.85,1.03,s*.53]],.07,.06,MP.noz);const w=sub(p,.35,.46,s*.62);anel(w,.42,.05,MP.noz,0,0,0,0,0,24);anel(w,.46,.022,MP.ferro,0,0,0,0,0,24);for(let i=0;i<8;i++){const a=i/8*TAU;linha(w,[[0,0,0],[cos(a)*.42,sin(a)*.42,0]],.022,MP.noz,5);}bola(w,.075,MP.ferro,0,0,0,8);}linha(p,[[-.9,.5,.3],[-.9,.0,.3]],.04,MP.noz,6);linha(p,[[-.9,.5,-.3],[-.9,.0,-.3]],.04,MP.noz,6);for(const [a,b,c] of [[-.35,-.1,.4],[.35,.15,1.2],[0,.1,2.2]]){const q=por(p,almofada(.62,.3,.42,.13,{sx:5,sy:4,sz:4,gordo:.07}),MP.saco||(MP.saco=sm({name:'porto saco',color:'#cbb084',roughness:1})),a,.82+(c>2?.27:0),b);q.rotation.y=c;}}
// barquinho de balão (grupo próprio, para flutuar)
function barquinho(p,cor){materiais();const G=[],L=3.6,Bq=.78,n=16,k=8;const P=[],U=[],I=[];for(let i=0;i<=n;i++){const s=i/n,x=(s-.5)*L,w=Bq*pow(sin(PI*(.12+.86*(1-s)*.98)),.7)*(s>.96?.35:1),t=.55+.35*pow(abs(s-.4)*1.5,2.2),d=.62*(1-.5*pow(abs(s-.45)*1.7,3));for(let j=0;j<=k;j++){const f=j/k*PI;P.push(x+.25*(s>.5?(s-.5)*2:0)*(1-sin(f)),t-(t+d-.55)*pow(sin(f),.75),w*cos(f));U.push(x/1.6,j/k*1.4);}}for(let i=0;i<n;i++)for(let j=0;j<k;j++){const o=i*(k+1)+j;I.push(o,o+1,o+k+1,o+1,o+k+2,o+k+1);}p.add(malhaG(P,U,I,MP.casco));
 for(const j of [0,k]){const l=[];for(let i=0;i<=n;i++){const o=(i*(k+1)+j)*3;l.push([P[o],P[o+1],P[o+2]]);}linha(p,l,.055,MP.ouro,6);}for(const x of [-.8,.1,.95])peca(p,.26,.06,1.25,MP.noz,x,.42,0);por(p,new T.PlaneGeometry(2.9,1.1).rotateX(-PI/2),MP.tabua,-.05,.18,0);
 // balão gomado
 const y0=4.35,N=10;for(let i=0;i<N;i++){const Pp=[],Uu=[],Ii=[],m=12,q=4;for(let a=0;a<=m;a++){const t=a/m,r=1.28*pow(sin(PI*min(.985,max(.015,t))),.62),xx=(t-.5)*4.5;for(let b=0;b<=q;b++){const f=(i+b/q)/N*TAU,rr=r*(1-.045*(1-sin(PI*b/q)));Pp.push(xx,y0+cos(f)*rr,sin(f)*rr);Uu.push(t*2,.1+.8*b/q);}}for(let a=0;a<m;a++)for(let b=0;b<q;b++){const o=a*(q+1)+b;Ii.push(o,o+1,o+q+1,o+1,o+q+2,o+q+1);}p.add(malhaG(Pp,Uu,Ii,cor?MP.balaoB:MP.balao));}
 for(const x of [-1.25,0,1.25])por(p,(()=>{const r=1.28*pow(sin(PI*(x/4.5+.5)),.62)+.02;return new T.TorusGeometry(r,.035,5,30);})(),MP.corda,x,y0,0,0,PI/2);for(const x of [-1.25,0,1.25])for(const s of [-1,1]){const r=1.28*pow(sin(PI*(x/4.5+.5)),.62);linha(p,[[x,y0,s*(r+.01)],[x,y0-r*.45,s*r*.95],[x*.95,.72,s*.66]],.022,MP.corda,4);}
 for(const e of [-1,1])to(p,[[0,0],[.16,.0],[.1,.12],[.05,.3],[0,.36]],'latao',e*2.22,y0,0,10).rotation.z=-e*PI/2;for(const f of [0,1]){const s=new T.Shape();s.moveTo(0,0);s.quadraticCurveTo(-.7,.15,-1.0,.95);s.quadraticCurveTo(-.2,.95,.55,.12);s.closePath();const q=por(p,new T.ShapeGeometry(s,6),MP.asa,-1.6,y0+(f?0:.75),f?.75:0);if(f)q.rotation.x=PI/2;}
 const q=por(p,(()=>{const s=new T.Shape();s.moveTo(0,0);s.quadraticCurveTo(-.7,.15,-1.0,.95);s.quadraticCurveTo(-.2,.95,.55,.12);s.closePath();return new T.ShapeGeometry(s,6);})(),MP.asa,-1.6,y0,-.75);q.rotation.x=-PI/2;lant(p,1.95,1.35,0,.7);linha(p,[[1.75,.9,0],[1.8,1.9,0],[1.95,1.8,0]],.028,MP.ferro,5);}

// ================= GUINDASTE =================
function guindaste(g,x,y,z,ry){materiais();const p=sub(g,x,y,z,ry);to(p,[[0,0],[1.35,0],[1.35,.14],[1.2,.2],[1.2,.5],[1.08,.6],[0,.6]],'claro',0,0,0,20).material=MP.bloco;
 giraMastro(p,0,0,.5,7.4,.36,.26,MP.mastro);for(const h of [1.4,3.2,5,6.3])por(p,torno([[.3,-.08],[.39,-.08],[.39,.08],[.3,.08]],14),MP.ferro,0,h,0);for(let i=0;i<4;i++){const a=i/4*TAU+PI/4;linha(p,[[cos(a)*1.0,.55,sin(a)*1.0],[cos(a)*.3,2.7,sin(a)*.3]],.11,MP.viga,6);}
 // lança com treliça, contrapeso e tirantes
 for(const s of [-1,1]){linha(p,[[-2.6,6.6,s*.2],[0,6.75,s*.26],[7.4,8.5,s*.12]],[.09,.12,.075],MP.mastro,8);linha(p,[[.2,4.3,s*.22],[2.2,5.6,s*.2],[4.2,7.65,s*.17]],[.11,.1,.08],MP.mastro,8);}for(let i=0;i<8;i++){const t=i/7;peca(p,.09,.09,.62-.3*t,MP.noz,.6+t*6.4,6.9+t*1.5,0);}
 to(p,[[0,7.3],[.3,7.3],[.34,7.4],[.2,7.55],[.12,8.5],[.2,8.6],[0,8.9]],'nogueira',0,0,0,12);for(const s of [-1,1])for(const q of [[7.2,8.5],[4.2,7.75],[-2.5,6.65]])linha(p,[[0,8.55,0],[q[0],q[1],s*.12]],.03,MP.corda,4);
 peca(p,1.1,1.0,1.0,MP.bloco,-2.5,5.95,0);for(const k of [-1,1])peca(p,.1,1.12,1.1,MP.ferro,-2.5+k*.35,5.95,0);
 // roda de tração com escora
 const w=sub(p,-.1,2.35,1.0);for(const zz of [0,.62]){anel(w,1.25,.085,MP.noz,0,0,zz,0,0,32);anel(w,1.25,.03,MP.ferro,0,0,zz+(zz?.09:-.09),0,0,32);for(let i=0;i<8;i++){const a=i/8*TAU;linha(w,[[0,0,zz],[cos(a)*1.22,sin(a)*1.22,zz]],.05,MP.mastro,6);}}for(let i=0;i<20;i++){const a=i/20*TAU;peca(w,.24,.05,.62,MP.tabua,cos(a)*1.19,sin(a)*1.19,.31,0,0,a+PI/2);}linha(w,[[0,0,-1.1],[0,0,.85]],.1,MP.ferro,8);for(const s of [-1,1])linha(p,[[-.1+s*.8,.0,1.85],[-.1,2.35,1.85]],.09,MP.viga,6);
 // roldanas, cabo, gancho e carga
 const c=sub(p,7.35,8.35,0);anel(c,.26,.075,MP.ouro,0,-.05,0,0,0,18);por(c,torno([[0,-.05],[.22,-.05],[.22,.05],[0,.05]],14),MP.noz,0,-.05,0,PI/2);linha(p,[[.0,3.4,.5],[.15,6.9,.1],[3.6,7.9,0],[7.3,8.58,0]],.03,MP.corda,4);
 linha(p,[[7.61,8.25,0],[7.61,3.9,0]],.028,MP.corda,4);const h=sub(p,7.61,3.7,0);peca(h,.2,.36,.16,MP.noz,0,.12,0);linha(h,[[0,-.05,0],[0,-.22,0],[.13,-.36,0],[0,-.5,0],[-.13,-.38,0]],.032,MP.ferro,6);for(const a of [-1,1])for(const b of [-1,1])linha(h,[[0,-.48,0],[a*.55,-1.35,b*.48],[a*.6,-2.35,b*.52]],.022,MP.corda,4);caixa(h,0,-2.38,0,1.0,0);}

// ================= FAROL =================
function farol(lo,tw,o){materiais();const {RI,H}=o,V=[[RI-.02,0],[RI-.1,.4]];
 const y1=H+7,P=[[2.36,H-.05],[2.36,H+.2],[2.18,H+.3]];for(let i=0;i<=10;i++){const t=i/10;P.push([2.12-.52*pow(t,.8),H+.32+t*5.9]);}P.push([1.72,H+6.3],[1.95,H+6.55],[2.42,H+6.8],[2.5,H+6.85],[2.5,H+7.02],[0,H+7.02]);
 const g=torno(P,28),u=g.attributes.uv,q=g.attributes.position;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)*5,q.getY(i)/2.5);por(tw,g,MP.reboco);
 // faixa azul em espiral e anéis de latão
 {const Pp=[],U=[],I=[],n=90;for(let i=0;i<=n;i++){const t=i/n,a=t*TAU*1.5+.6,hh=H+.5+t*4.9;for(const e of [0,1]){const y=hh+e*.85,tt=(y-H-.32)/5.9,r=2.12-.52*pow(max(0,min(1,tt)),.8)+.022;Pp.push(cos(a)*r,y,sin(a)*r);U.push(t*14,e);}}for(let i=0;i<n;i++){const k=i*2;I.push(k,k+1,k+2,k+1,k+3,k+2);}const m=MP.pinta||(MP.pinta=sm({name:'porto pintura',color:'#2f6496',side:T.DoubleSide,roughness:.75}));tw.add(malhaG(Pp,U,I,m));}
 for(const [r,y] of [[2.4,H+.1],[1.75,H+6.28]])anel(tw,r,.07,MP.ouro,0,y,0,PI/2,0,36);
 for(let i=0;i<16;i++){const a=i/16*TAU;const m=sub(tw,cos(a)*1.8,H+6.27,sin(a)*1.8,-a);const s=new T.Shape();s.moveTo(-.05,0);s.quadraticCurveTo(.15,.08,.2,.3);s.quadraticCurveTo(.5,.32,.72,.52);s.lineTo(-.1,.52);s.closePath();chapa(m,s,.14,MP.bloco,0,0,-.07,{b:.01});}
 // janelas com moldura
 for(const [a,y] of [[PI*.95,H+1.6],[PI*1.55,H+3.3],[PI*.35,H+3.3],[PI*.95,H+4.7]]){const t=(y-H-.32)/5.9,r=2.12-.52*pow(t,.8),G=sub(tw,cos(a)*(r+.0),y,sin(a)*(r+.0),PI/2-a);por(G,new T.ShapeGeometry(F.arcoS(.6,1.05),10),MP.janela,0,-.5,.06);linha(G,F.arcoP(.68,1.12,12).map(k=>[k[0],k[1]-.52,.06]),.075,MP.bloco,6);peca(G,1.0,.12,.3,MP.bloco,0,-.56,.08);}
 // varanda, lanterna e cúpula
 const yv=y1+.02;for(let i=0;i<28;i++){const a=i/28*TAU;to(tw,[[0,0],[.045,0],[.03,.1],[.055,.3],[.025,.6],[.04,.8],[0,.8]],'ferro',cos(a)*2.32,yv,sin(a)*2.32,7);}anel(tw,2.32,.055,MP.ouro,0,yv+.82,0,PI/2,0,40);anel(tw,2.32,.03,MP.ferro,0,yv+.42,0,PI/2,0,40);
 por(tw,torno([[1.5,0],[1.62,0],[1.62,.55],[1.5,.62],[1.4,.62]],24),MP.bloco,0,yv,0);for(let i=0;i<8;i++){const a=i/8*TAU+PI/8;linha(tw,[[cos(a)*1.45,yv+.6,sin(a)*1.45],[cos(a)*1.45,yv+2.75,sin(a)*1.45]],.06,MP.ferro,6);for(const s of [-1,1]){const b=a+s*.39;linha(tw,[[cos(a)*1.45,yv+.6,sin(a)*1.45],[cos(b)*1.34,yv+2.7,sin(b)*1.34]],.022,MP.ferro,4);}}for(const h of [.62,1.7,2.72])anel(tw,1.45,.05,h===1.7?MP.ferro:MP.ouro,0,yv+h,0,PI/2,0,32);
 {const c=torno([[2.05,2.72],[1.95,2.86],[1.72,2.95],[1.66,3.25],[1.42,3.75],[1.0,4.2],[.5,4.5],[.32,4.7],[.32,4.95],[.42,5.02],[.1,5.2],[0,5.2]],24);por(tw,c,MP.cobre,0,yv,0);por(tw,torno([[1.2,2.72],[2.05,2.72]],24),MP.viga,0,yv,0);for(let i=0;i<12;i++){const a=i/12*TAU;linha(tw,[[1.95,2.9],[1.68,3.27],[1.45,3.77],[1.02,4.23],[.52,4.54]].map(k=>[cos(a)*k[0],yv+k[1],sin(a)*k[0]]),.035,MP.ouro,5);}
  to(tw,[[0,0],[.12,0],[.18,.14],[.08,.28],[.05,.8],[.09,.86],[0,1.0]],'latao',0,yv+5.2,0,12);const v=sub(tw,0,yv+6.0,0,.5);linha(v,[[-.75,0,0],[.75,0,0]],.028,MP.ouro,5);const s=new T.Shape();s.moveTo(.95,0);s.lineTo(.6,.14);s.lineTo(.6,-.14);chapa(v,s,.03,MP.ouro,0,0,-.015);const n=new T.Shape();n.moveTo(-.45,.1);n.quadraticCurveTo(0,.0,.4,.12);n.lineTo(.3,.22);n.lineTo(.02,.22);n.lineTo(.02,.65);n.quadraticCurveTo(-.05,.35,-.35,.26);n.closePath();chapa(v,n,.035,MP.ouro,0,.02,-.018);}
 // pé de pedra e cantaria na porta
 por(lo,torno([[RI+.62,-.02],[RI+.62,.12],[RI+.45,.18],[RI+.45,.3],[RI+.2,.42],[RI+.08,.44]],28),MP.bloco);
 for(const s of [-1,1])for(let i=0;i<5;i++)por(lo,almofada(.55,.46,i%2?.42:.62,.03,{sx:1,sy:1,sz:1}),MP.bloco,-RI+.02,.42+i*.48,s*(1.18+(i%2?0:.08)));for(let i=0;i<7;i++){const a=(i-3)*.27;por(lo,almofada(.58,.5,.36,.03,{sx:1,sy:1,sz:1}),MP.bloco,-RI+.02,2.25+cos(a)*.72,sin(a)*1.28,-a*.0+a,0,0);}
 for(const s of [-1,1]){lant(lo,-RI-.35,2.1,s*1.75,.75);linha(lo,[[-RI+.05,2.35,s*1.62],[-RI-.2,2.62,s*1.72],[-RI-.35,2.55,s*1.75]],.028,MP.ferro,5);}}

// ================= FACHADAS (moldura da parede: x ao longo, z para fora) =================
const cunhais=(fr,len,H)=>{for(const e of [-1,1])for(let i=0,y=.32;y<H-.3;i++,y+=.46)por(fr,almofada(i%2?.62:.42,.42,.16,.03,{sx:1,sy:1,sz:1}),MP.bloco,e*(len/2-(i%2?.2:.1)),y+.21,.17);};
const janelaAlta=(p,x,y,z,w,h,flor,ab)=>{// janela com arco, venezianas e jardineira
 const G=sub(p,x,y,z);por(G,(()=>{const g=new T.ShapeGeometry(F.arcoS(w,h),10),u=g.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)/.9,u.getY(i)/.9);return g;})(),MP.janela,0,0,.03);linha(G,F.arcoP(w+.1,h+.05,12).map(k=>[k[0],k[1],.05]),.08,MP.bloco,6);peca(G,w+.5,.12,.34,MP.bloco,0,-.05,.12);por(G,almofada(.24,.32,.2,.03,{sx:1,sy:1,sz:1}),MP.bloco,0,h+.1,.07);
 for(const e of [-1,1]){const v=sub(G,e*(w/2+.08),.02,.1,-e*(ab||.25));const hh=h-w*.3;peca(v,.46,hh,.05,mat('lacaAzul'),e*.24,hh/2,0);for(let i=0;i<Math.floor(hh/.13)-1;i++)peca(v,.36,.05,.04,mat('lacaAzul'),e*.24,.13+i*.13,.035,.5);}
 if(flor)OX.floreira(sub(G,0,-.32,.32),w+.35,flor&63,MP.noz);};
function toldo(p,x,y,z,w,prof,m){const P=[],U=[],I=[],n=max(4,Math.round(w/.28));for(let i=0;i<=n*3;i++){const u=i/(n*3),X=x-w/2+w*u,b=.06*sin(PI*((i%3)/3));const f=[[0,0],[prof*.5,-.22-b*.4],[prof,-.5],[prof+.01,-.66-.10*sin(PI*((i%3)/3))]];f.forEach((q,k)=>{P.push(X,y+q[1],z+q[0]);U.push(u*w/2.2,[1,.6,.2,.02][k]);});}for(let i=0;i<n*3;i++)for(let k=0;k<3;k++){const o=i*4+k;I.push(o,o+4,o+1,o+1,o+4,o+5);}p.add(malhaG(P,U,I,m));for(const e of [-1,1])linha(p,[[x+e*w/2,y-.75,z],[x+e*w/2,y-.5,z+prof]],.025,MP.ferro,5);linha(p,[[x-w/2,y-.5,z+prof],[x+w/2,y-.5,z+prof]],.025,MP.ferro,5);}
const ancora=(p,x,y,z,s)=>{const G=sub(p,x,y,z,0,s);linha(G,[[0,.55,0],[0,-.6,0]],.05,MP.ouro,7);linha(G,[[-.5,-.15,0],[-.36,-.5,0],[0,-.66,0],[.36,-.5,0],[.5,-.15,0]],[.02,.06,.07,.06,.02],MP.ouro,6);linha(G,[[-.3,.34,0],[.3,.34,0]],.045,MP.ouro,6);anel(G,.13,.035,MP.ouro,0,.68,0);};
function capitania(b0,up,o){materiais();const {L,D,H,junta}=o,yb=H+.3,b={walls:{}};for(const k in b0.walls)b.walls[k]=new T.Group();
 for(const k in b.walls)cunhais(b.walls[k],k[0]==='v'?L:D,H);
 // andar de cima: cunhais, cornija, janelas
 for(const e of [-1,1])for(const f of [-1,1])for(let i=0,y=yb;y<yb+2.7;i++,y+=.46)por(up,almofada(i%2?.6:.4,.42,i%2?.4:.6,.03,{sx:1,sy:1,sz:1}),MP.bloco,e*(L/2-.1),y+.21,f*(D/2-.1));
 for(const s of [-1,1]){peca(up,L+.7,.2,.36,MP.noz,0,H+.12,s*(D/2+.12));peca(up,.36,.2,D+.5,MP.noz,s*(L/2+.12),H+.12,0);for(let x=-L/2+.3;x<L/2;x+=.62)peca(up,.14,.18,.4,MP.noz,x,yb+2.78,s*(D/2+.18));}
 for(const x of [-3.6,-1.2])janelaAltaR(up,x,yb+.75,-D/2,.95,1.55,PI,11+x*3|0);
 for(const x of [-3.2,0])janelaAltaR(up,x,yb+.75,D/2,.95,1.55,0,0);for(const s of [-1,1])janelaAltaR(up,s*L/2,yb+.75,s>0?1.6:0,.95,1.55,s*PI/2,s>0?0:9);
 // sacada com porta sobre a entrada (lado da praça, -z)
 {const G=sub(up,2.5,yb,-D/2,PI);janelaAlta(G,0,.05,0,1.15,2.2,0,.9);const sw=2.5;por(G,almofada(sw,.18,1.15,.04,{sx:1,sy:1,sz:1}),MP.bloco,0,-.02,.55);for(const e of [-1,1]){const s=new T.Shape();s.moveTo(0,0);s.lineTo(.85,0);s.quadraticCurveTo(.3,-.12,.0,-.65);s.closePath();chapa(G,s,.18,MP.bloco,e*.95+.09,-.1,0,{ry:-PI/2,b:.015});}
  const r=[[-sw/2+.08,.05],[-sw/2+.08,1.03],[sw/2-.08,1.03],[sw/2-.08,.05]];for(let i=0;i<3;i++){const a=r[i],c=r[i+1],n=Math.round(Math.hypot(c[0]-a[0],c[1]-a[1])/.2);trilho(G,[[a[0],.95,a[1]],[c[0],.95,c[1]]],.09,.06,MP.noz);for(let k=0;k<=n;k++){const t=k/n,x=a[0]+(c[0]-a[0])*t,z=a[1]+(c[1]-a[1])*t;linha(G,[[x,.07,z],[x,.32,z+(i===1?.09:0)],[x,.6,z],[x,.95,z]],.016,MP.ferro,5);}}}
 // telhado: chaminé, água-furtada e cumeeira
 {const y=H+3.3;for(let i=0;i<Math.round(L/.4);i++)por(up,new T.CylinderGeometry(.15,.17,.44,8,1,false,0,TAU).rotateZ(PI/2),MP.telhaA,-L/2-.2+i*.41,y+2.72,0);
  peca(up,.75,2.4,.75,MP.bloco,-L/2+1.6,y+2.3,1.3);peca(up,.95,.16,.95,MP.bloco,-L/2+1.6,y+3.5,1.3);for(const s of [-1,1])to(up,[[0,0],[.13,0],[.1,.4],[.14,.45],[0,.45]],'terracota',-L/2+1.6+s*.2,y+3.58,1.3,9);}
 // torre do relógio: campanário aberto com sino
 {const x=L/2-1.5,y0=H+2.4,y1=H+8.4,w=3;for(const e of [-1,1])for(const f of [-1,1])for(let i=0,y=H+6;y<y1-.3;i++,y+=.46)por(up,almofada(i%2?.55:.36,.42,i%2?.36:.55,.03,{sx:1,sy:1,sz:1}),MP.bloco,x+e*(w/2-.1),y+.2,f*(w/2-.1));
  por(up,almofada(w+.5,.26,w+.5,.05,{sx:1,sy:1,sz:1}),MP.bloco,x,y1+.05,0);por(up,almofada(w+.25,.2,w+.25,.05,{sx:1,sy:1,sz:1}),MP.bloco,x,y1+.26,0);
  for(const [rx,dx,dz] of [[PI,0,-1],[0,0,1],[PI/2,1,0]]){const G=sub(up,x+dx*(w/2+.02),H+7.1,dz*(w/2+.02),rx);por(G,new T.CircleGeometry(.95,32),MP.relogio||(MP.relogio=sm({name:'porto relógio',map:tela(256,256,(g,W,h)=>{g.fillStyle='#f7edd2';g.fillRect(0,0,W,h);g.translate(W/2,h/2);g.strokeStyle='#2f649c';g.lineWidth=7;g.beginPath();g.arc(0,0,112,0,7);g.stroke();g.fillStyle='#27406a';for(let i=0;i<12;i++){g.save();g.rotate(i*PI/6);g.fillRect(-(i%3?3:6),-102,i%3?6:12,i%3?16:26);g.restore();}g.fillStyle='#d9a94a';g.beginPath();for(let i=0;i<16;i++){const a=i/16*TAU,r=i%2?12:44;g.lineTo(cos(a)*r,sin(a)*r);}g.fill();g.fillStyle='#22304c';g.save();g.rotate(.9);g.fillRect(-4,-58,8,66);g.restore();g.save();g.rotate(-1.05);g.fillRect(-3,-88,6,98);g.restore();g.beginPath();g.arc(0,0,8,0,7);g.fill();})})),0,0,.02);anel(G,.98,.08,MP.ouro,0,0,.04,0,0,36);}
  const yc=y1+.36;for(const e of [-1,1])for(const f of [-1,1])to(up,[[0,0],[.22,0],[.22,.14],[.14,.22],[.15,1.45],[.22,1.55],[.22,1.7],[0,1.7]],'marmore',x+e*1.12,yc,f*1.12,12);for(let r=0;r<4;r++){const G=sub(up,x,yc+.75,0,r*PI/2),s=new T.Shape();s.moveTo(-1.1,0);s.absarc(0,0,.95,PI,0,true);s.lineTo(1.1,0);s.lineTo(1.1,1.0);s.lineTo(-1.1,1.0);s.closePath();chapa(G,s,.2,MP.reboco,0,0,1.02,{});}
  to(up,[[.05,.75],[.18,.7],[.26,.4],[.34,.12],[.46,0],[.4,0],[.26,.2],[.1,.62]],'latao',x,yc+.42,0,16);bola(up,.09,MP.ferro,x,yc+.4,0);linha(up,[[x-1,yc+1.25,0],[x+1,yc+1.25,0]],.08,MP.noz,6);por(up,almofada(w+.1,.2,w+.1,.05,{sx:1,sy:1,sz:1}),MP.bloco,x,yc+1.82,0);
  const cg=torno([[2.35,0],[1.7,.42],[1.05,1.2],[.55,2.2],[.16,3.4],[0,3.5]],4);{const u=cg.attributes.uv,q=cg.attributes.position;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)*4,q.getY(i)/2.2);}const c=por(up,cg.toNonIndexed(),MP.telhaA,x,yc+1.9,0);c.geometry.computeVertexNormals();c.rotation.y=PI/4;
  to(up,[[0,0],[.12,0],[.18,.15],[.08,.3],[.05,1.0],[0,1.05]],'latao',x,yc+5.3,0,12);ancora(up,x,yc+6.75,0,.75);}
 // térreo do lado da praça: toldo, placa pendurada, lanternas
 {const f=b.walls['v-'];toldo(f,-2.2,2.74,.15,2.9,1.15,MP.balaoB);for(const x of [1.45,3.55]){lant(f,x,1.95,.5,.8);linha(f,[[x,2.2,.14],[x,2.58,.3],[x,2.45,.5]],.03,MP.ferro,5);}
  linha(f,[[4.75,3.2,.15],[4.75,3.2,1.4]],.045,MP.ferro,6);voluta(f,4.75,3.0,.5,.17,1.4,PI/2,.02,'ferro',true,1);const G=sub(f,4.75,2.35,.85,PI/2);por(G,torno([[0,-.05],[.6,-.05],[.6,.05],[0,.05]],24),mat('lacaAzul'),0,0,0,PI/2);for(const s of [-1,1]){anel(G,.6,.045,MP.ouro,0,0,s*.05,0,0,28);ancora(G,0,-.02,s*.08,.55);}for(const e of [-1,1])linha(f,[[4.75,3.2,.85+e*.4],[4.75,2.8,.85+e*.38]],.02,MP.ferro,4);for(const k in b.walls)junta(b.walls[k],b0.walls[k],'Capitania · cantaria');
  }}
const janelaAltaR=(p,x,y,z,w,h,ry,flor)=>janelaAlta(sub(p,x,y,z,ry),0,0,.02,w,h,flor?abs(flor)+1:0);
function armazem(b0,up,o){materiais();const {L,D,H,portas,junta}=o,b={walls:{}};for(const k in b0.walls)b.walls[k]=new T.Group();
 for(const k in b.walls){const fr=b.walls[k],len=k[0]==='v'?L:D,ocup=portas[k]||[],livre=(x,w,y0,y1)=>!ocup.some(q=>abs(x-q[0])<q[1]/2+w/2&&y1>q[2]&&y0<q[3]);
  // embasamento de pedra em blocos
  for(let j=0;j<3;j++)for(let x=-len/2-.12-(j%2)*.41;x<len/2;x+=.82){const x0=max(-len/2-.12,x),x1=min(len/2+.12,x+.79);if(x1-x0<.12)continue;let a0=x0,a1=x1;for(const q of ocup)if(q[2]<1){const l=q[0]-q[1]/2,rr=q[0]+q[1]/2;if(a0<rr&&a1>l){if(l-a0>a1-rr)a1=l;else a0=rr;}}if(a1-a0<.1)continue;por(fr,almofada(a1-a0,.39,.14,.035,{sx:1,sy:1,sz:1,tile:1.4}),MP.bloco,(a0+a1)/2,.34+j*.42,.17);}
  // enxaimel
  const n=Math.round(len/1.85);for(let i=0;i<=n;i++){const x=-len/2-.04+(len+.08)*i/n;if(livre(x,.3,1.6,H))peca(fr,.22,H-1.75,.12,MP.viga,x,1.62+(H-1.75)/2,.17);else if(livre(x,.3,3.75,H))peca(fr,.22,H-3.95,.12,MP.viga,x,3.75+(H-3.95)/2,.17);if(i<n){const xm=x+(len-.24)/n/2;if(livre(xm,1.75,1.6,3.6)){const s=i%2?1:-1;peca(fr,.17,2.35,.1,MP.viga,xm,2.62,.165,0,0,s*.66);}if(i%2===0)peca(fr,.15,1.55,.1,MP.viga,xm,4.3,.165,0,0,.9);else peca(fr,.15,1.55,.1,MP.viga,xm,4.3,.165,0,0,-.9);}}
  for(const y of [3.72,H-.12])peca(fr,len+.2,.22,.16,MP.viga,0,y,.18);for(const e of [-1,1]){}
  let c=-len/2;for(const q of ocup.filter(q=>q[2]<1.6).sort((a,z)=>a[0]-z[0]).concat([[len/2+9,18,0,9]])){const f=min(len/2,q[0]-q[1]/2-.12);if(f-c>.2)peca(fr,f-c,.2,.18,MP.viga,(c+f)/2,1.62,.18);c=q[0]+q[1]/2+.12;}
 }
 {const f=b.walls['v+'];for(const x of [-4,5]){toldo(f,x,4.05,.2,3.9,1.3,MP.balao);for(const e of [-1,1]){lant(f,x+e*2.15,2.35,.52,.85);linha(f,[[x+e*2.15,2.6,.16],[x+e*2.15,3.0,.32],[x+e*2.15,2.86,.52]],.03,MP.ferro,5);}}}
 // telhado: caibros aparentes, cumeeira, duas lucarnas com guincho e respiros
 for(let x=-L/2;x<=L/2+.01;x+=.92)for(const s of [-1,1])peca(up,.14,.18,1.1,MP.viga,x,H+.04,s*(D/2+.32),s*.44);
 for(let i=0;i<Math.round((L+1)/.42);i++)por(up,new T.CylinderGeometry(.17,.19,.46,8).rotateZ(PI/2),MP.telhaV,-L/2-.45+i*.42,H+2.54,0);
 for(const x of [-5.2,.6,6.4]){const G=sub(up,x,H+.45,D/2-.55),w=2.0,h=1.45;peca(G,w,h,2.4,MP.reboco,0,h/2,-1.2);for(const e of [-1,1])peca(G,.18,h,.14,MP.viga,e*(w/2-.08),h/2,.04);peca(G,w+.1,.16,.16,MP.viga,0,h,.05);janelaAlta(G,0,.28,.02,.8,1.0,0,.5);
  const P=[],U=[],I=[],hw=1.4,r=.95,zf=.45,zb=-3.4;for(const s of [-1,1]){const k=P.length/3;P.push(0,h+r,zf, s*hw,h-.12,zf, s*hw,h-.12,zb, 0,h+r,zb);U.push(0,1,0,.3,1.7,.3,1.7,1);s>0?I.push(k,k+1,k+2,k,k+2,k+3):I.push(k,k+2,k+1,k,k+3,k+2);}G.add(malhaG(P,U,I,MP.telhaV));const s=new T.Shape();s.moveTo(-w/2,0);s.lineTo(w/2,0);s.lineTo(0,r*.78);s.closePath();chapa(G,s,.1,MP.reboco,0,h,-.06,{t:2});for(const e of [-1,1])peca(G,1.75,.13,.13,MP.viga,e*.7,h+.42,.38,0,0,-e*.655);chapa(G,estrela(.18,.07,8),.05,MP.ouro,0,h+.28,.05);}
 {const x=.6,G=sub(up,x,H+2.05,D/2);peca(G,.2,.24,2.3,MP.viga,0,.75,-.1);anel(G,.17,.05,MP.ferro,0,.5,.85,0,PI/2);linha(G,[[0,.35,.85],[0,-1.3,.85]],.025,MP.corda,4);linha(G,[[0,-1.3,.85],[.1,-1.45,.85],[0,-1.58,.85],[-.1,-1.48,.85]],.03,MP.ferro,5);}
 for(const e of [-1,1]){const G=sub(up,e*(L/2+.02),H,0,e*PI/2);for(const s of [-1,1])peca(G,5.35,.2,.16,MP.viga,s*2.35,1.28,.55,0,0,-s*.448);chapa(G,estrela(.55,.2,8),.08,MP.ouro,0,1.3,.02);anel(G,.68,.06,MP.viga,0,1.3,.04,0,0,28);peca(G,D-.6,.18,.14,MP.viga,0,.12,.04);}for(const k in b.walls)junta(b.walls[k],b0.walls[k],'Armazém · enxaimel');}
// pórtico de entrada
function portico(g,x,y){materiais();for(const s of [-1,1]){const z=s*5;por(g,almofada(1.9,.5,1.9,.06,{sx:2,sy:2,sz:2}),MP.bloco,x,y+.25,z);for(let i=0;i<9;i++)por(g,almofada(i%2?1.42:1.54,.5,i%2?1.54:1.42,.05,{sx:2,sy:1,sz:2,tile:1.8}),MP.bloco,x,y+.76+i*.505,z);por(g,almofada(1.95,.22,1.95,.05,{sx:2,sy:1,sz:2}),MP.bloco,x,y+5.12,z);por(g,almofada(1.7,.24,1.7,.05,{sx:2,sy:1,sz:2}),MP.bloco,x,y+5.35,z);
  for(const e of [-1,1]){linha(g,[[x+e*.75,y+3.6,z],[x+e*1.05,y+4.15,z],[x+e*1.35,y+4.05,z]],.05,MP.ferro,6);lant(g,x+e*1.35,y+4.05-.6*1.3,z,1.3);}
  const G=sub(g,x,y+6.2,z);giraMastro(G,0,0,-.75,2.9,.26,.17,MP.mastro);to(G,[[0,2.9],[.22,2.9],[.28,3.05],[.15,3.2],[.2,3.38],[0,3.62]],'latao',0,0,0,12);for(const h of [.05,.15,.25,2.15,2.25])anel(G,.25,.05,MP.corda,0,h,0,PI/2);}
 linha(g,[[x,y+6.0,-5.2],[x,y+6.05,0],[x,y+6.0,5.2]],.19,MP.mastro,10);
 // coroa recortada sobre a placa
 for(const f of [-1,1]){const s=new T.Shape();s.moveTo(-4.7,0);s.lineTo(4.7,0);s.quadraticCurveTo(4.4,.42,3.2,.38);s.quadraticCurveTo(1.6,.36,1.0,.95);s.quadraticCurveTo(0,1.55,-1.0,.95);s.quadraticCurveTo(-1.6,.36,-3.2,.38);s.quadraticCurveTo(-4.4,.42,-4.7,0);if(f>0)chapa(g,s,.3,MP.noz,x-.15,y+8.5,0,{ry:PI/2,b:.03});const G=sub(g,x+f*.17,y+9.0,0,f*PI/2);ancora(G,0,.02,.06,.75);for(const e of [-1,1]){voluta(G,e*1.55,-.2,.05,.24,1.5,e>0?PI:0,.035,'latao',false,-e);voluta(G,e*2.35,-.27,.05,.17,1.4,e>0?PI:0,.03,'latao',false,-e);}}
 for(const s of [-1,1])linha(g,curva([x,y+8.6,s*4.9],[x,y+8.95,s*2.3],.5,10),.05,MP.corda,6);}
window.arcanoPortoFormas={materiais,MP,navio,asa,helice,motor,tombadilho,cabineFora,pier,guarda,poste,cabeco,carga,carrinho,barquinho,barril,caixa,rolo,guindaste,farol,capitania,armazem,portico,peca,linha,curva,lant,toldo,trilho,anel};
})();
