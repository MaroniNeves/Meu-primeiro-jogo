/* Muralha e portão da Cidade Aurora (site v110). No lugar do círculo de paredes iguais e torres redondas:
   - doze faces RETAS (uma encostada em cada túnel e no portão), torres quadradas nas quinas;
   - base alta de pedras grandes e irregulares, moldura de cantaria, tijolão comprido pintado bloco a bloco, contrafortes com
     cunhais, cachorros sustentando o parapeito e ameias com capa;
   - casa do portão: arco ogival de aduelas, nervuras, brasão de Aurora (escudo com a estrela e as sete orbes), três janelas
     acesas, grade levadiça, folhas de madeira com ferragens em voluta, postes com lanterna e estandarte.
   window.arcanoMuralha.constroi(ctx) é chamado por ilha-central.js; .raio(a) = distância do centro à muralha no ângulo a. */
(function(){
'use strict';
const T=window.THREE;if(!T)return;
const PI=Math.PI,TAU=PI*2,D=PI/180,TL=4.8;
const rng=s=>{s=(s>>>0)||1;return()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;};};
// normais das faces (graus, z para o sul): portão 90; túneis 192,3 · 225 · 245,5 · 270 · 315 · 352,9; as outras completam
const FACES=[90,124.1,158.2,192.3,225,245.5,270,292.5,315,352.9,385.3,417.7].map(g=>g*D),RC=130;
const raio=a=>{let m=1e9;for(const f of FACES){const c=Math.cos(a-f);if(c>.05)m=Math.min(m,RC/c);}return m;};

/* ---------- texturas pintadas ---------- */
const lona=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h||w;return c;};
const tx=(c,cor)=>{const t=new T.CanvasTexture(c);if(cor!==false)t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;return t;};
const cam=(g,P)=>{g.beginPath();P.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.closePath();};
// um bloco pintado: cor-base, luz de cima, sombra embaixo, pinceladas largas e quinas gastas
function bloco(g,q,P,cor,R,o){o=o||{};let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(const p of P){x0=Math.min(x0,p[0]);x1=Math.max(x1,p[0]);y0=Math.min(y0,p[1]);y1=Math.max(y1,p[1]);}const w=x1-x0,h=y1-y0,[H,S,L]=cor;
 g.save();cam(g,P);g.clip();const gr=g.createLinearGradient(x0,y0,x0+w*.25,y1);gr.addColorStop(0,`hsl(${H+4},${S+4}%,${L+9}%)`);gr.addColorStop(.45,`hsl(${H},${S}%,${L}%)`);gr.addColorStop(1,`hsl(${H-12},${S}%,${L-11}%)`);g.fillStyle=gr;g.fillRect(x0,y0,w,h);
 for(let i=0,n=8+w*h/700;i<n;i++){const X=x0+R()*w,Y=y0+R()*h,l=12+R()*Math.min(70,w*.5),a=-.25+R()*.5;g.strokeStyle=R()<.5?`hsla(${H+8},${S+8}%,${L+16}%,${.08+R()*.12})`:`hsla(${H-20},${S}%,${L-18}%,${.08+R()*.12})`;g.lineWidth=2+R()*(o.g||7);g.lineCap='round';g.beginPath();g.moveTo(X,Y);g.quadraticCurveTo(X+l/2,Y+(R()-.5)*8,X+Math.cos(a)*l,Y+Math.sin(a)*l);g.stroke();}
 if(R()<.22){let X=x0+w*(.2+R()*.6),Y=y0;g.strokeStyle=`hsla(${H-25},${S}%,${L-28}%,.6)`;g.lineWidth=1.8;g.beginPath();g.moveTo(X,Y);for(let k=0;k<4;k++){X+=(R()-.5)*22;Y+=h*(.12+R()*.14);g.lineTo(X,Y);}g.stroke();}
 if(o.musgo&&R()<o.musgo){const X=x0+R()*w,r=w*(.15+R()*.2),m=g.createRadialGradient(X,y1,2,X,y1,r);m.addColorStop(0,'rgba(98,122,62,.55)');m.addColorStop(1,'rgba(98,122,62,0)');g.fillStyle=m;g.fillRect(X-r,y1-r,2*r,r);}
 // luz na quina de cima e da esquerda, sombra nas outras
 g.lineJoin='round';g.lineWidth=o.b||5;g.strokeStyle=`hsla(${H+12},${S+14}%,${L+24}%,.5)`;g.save();g.translate(1.6,2.4);cam(g,P);g.stroke();g.restore();g.strokeStyle=`hsla(${H-24},${S+4}%,${L-26}%,.55)`;g.save();g.translate(-1.8,-2.6);cam(g,P);g.globalCompositeOperation='multiply';g.stroke();g.restore();g.restore();
 cam(g,P);g.lineWidth=2;g.strokeStyle=`hsla(${H-12},18%,24%,.5)`;g.stroke();
 if(q){q.save();const b=150+R()*50;cam(q,P);q.fillStyle=`rgb(${b},${b},${b})`;q.fill();q.lineWidth=6;q.strokeStyle='rgba(70,70,70,.6)';q.stroke();q.restore();}}
const PAL=[[35,16,58],[31,13,54],[40,18,62],[212,4,54],[29,16,52],[37,20,60],[206,4,57]];
function tijolao(){const S=1024,c=lona(S),b=lona(S),g=c.getContext('2d'),q=b.getContext('2d'),R=rng(401),n=11,h=S/n;g.fillStyle='#5d554c';g.fillRect(0,0,S,S);q.fillStyle='#303030';q.fillRect(0,0,S,S);
 for(let r=0;r<n;r++){const ws=[];let s=0;while(s<S-60){const w=h*(1.35+R()*1.75);ws.push(w);s+=w;}const k=S/s,off=R()*S;let x=0;for(const w0 of ws){const w=w0*k,X=(x+off)%S,cor=PAL[Math.floor(R()*PAL.length)].slice();cor[2]+=(R()-.5)*7;const m=2.6,j=()=>(R()-.5)*5,P=[[m+j(),m+j()],[w*.5,m+j()*.7],[w-m+j(),m+j()],[w-m+j(),h-m+j()],[w*.5,h-m+j()*.7],[m+j(),h-m+j()]];
   const sd=R()*1e9;for(const dx of X+w>S?[0,-S]:[0])bloco(g,q,P.map(p=>[p[0]+X+dx,p[1]+r*h]),cor,rng(sd),{musgo:.07});x+=w;}}
 return {map:tx(c),bump:tx(b,false)};}
// pedras grandes de fundação: células irregulares arredondadas, sem emenda
function fundacao(){const S=1024,c=lona(S),b=lona(S),g=c.getContext('2d'),q=b.getContext('2d'),R=rng(77),nx=4,ny=5,pts=[];g.fillStyle='#5a5247';g.fillRect(0,0,S,S);q.fillStyle='#181818';q.fillRect(0,0,S,S);
 for(let j=0;j<ny;j++)for(let i=0;i<nx;i++)pts.push([(i+.5+(j%2)*.5+(R()-.5)*.95)*S/nx,(j+.5+(R()-.5)*.62)*S/ny]);const N=[];pts.forEach((p,k)=>{for(const dx of [-S,0,S])for(const dy of [-S,0,S])N.push([p[0]+dx,p[1]+dy,k]);});
 pts.forEach((p,k)=>{let P=[[p[0]-S*.4,p[1]-S*.4],[p[0]+S*.4,p[1]-S*.4],[p[0]+S*.4,p[1]+S*.4],[p[0]-S*.4,p[1]+S*.4]];for(const o of N){if(o[0]===p[0]&&o[1]===p[1])continue;const ax=(o[0]-p[0]),ay=(o[1]-p[1])*1.25,mx=(o[0]+p[0])/2,my=(o[1]+p[1])/2,f=v=>(v[0]-mx)*ax+(v[1]-my)*ay,Q=[];for(let i=0;i<P.length;i++){const a=P[i],e=P[(i+1)%P.length],fa=f(a),fe=f(e);if(fa<=0)Q.push(a);if(fa*fe<0){const t=fa/(fa-fe);Q.push([a[0]+(e[0]-a[0])*t,a[1]+(e[1]-a[1])*t]);}}P=Q;if(P.length<3)return;}
  // encolhe e arredonda (Chaikin)
  let cx=0,cy=0;for(const v of P){cx+=v[0]/P.length;cy+=v[1]/P.length;}P=P.map(v=>{const d=Math.hypot(v[0]-cx,v[1]-cy);return [cx+(v[0]-cx)*(1-3.5/d),cy+(v[1]-cy)*(1-3.5/d)];});for(let z=0;z<3;z++){const Q=[];P.forEach((a,i)=>{const e=P[(i+1)%P.length],t=z?.25:.16;Q.push([a[0]+(e[0]-a[0])*t,a[1]+(e[1]-a[1])*t],[a[0]+(e[0]-a[0])*(1-t),a[1]+(e[1]-a[1])*(1-t)]);});P=Q;}
  const cor=[[36,17,59],[32,13,54],[42,17,62],[210,4,55],[28,15,52]][k%5].slice(),sd=R()*1e9;for(const dx of [-S,0,S])for(const dy of [-S,0,S]){if(cx+dx<-S*.35||cx+dx>S*1.35||cy+dy<-S*.35||cy+dy>S*1.35)continue;bloco(g,q,P.map(v=>[v[0]+dx,v[1]+dy]),cor,rng(sd),{g:14,b:12,musgo:.3});}});
 return {map:tx(c),bump:tx(b,false)};}
function cantaria(){const S=512,c=lona(S),b=lona(S),g=c.getContext('2d'),q=b.getContext('2d'),R=rng(19);g.fillStyle='#7d725d';g.fillRect(0,0,S,S);q.fillStyle='#505050';q.fillRect(0,0,S,S);const n=3,h=S/n;for(let r=0;r<n;r++){const ws=[.55,.45].map(v=>v*S),off=[0,.3,.62][r]*S;let x=0;for(const w of ws){const X=(x+off)%S,sd=R()*1e9,cor=[38+R()*4,20+R()*5,68+R()*5],m=2,P=[[m,m],[w-m,m],[w-m,h-m],[m,h-m]];for(const dx of X+w>S?[0,-S]:[0])bloco(g,q,P.map(p=>[p[0]+X+dx,p[1]+r*h]),cor,rng(sd),{g:9});x+=w;}}return {map:tx(c),bump:tx(b,false)};}
function vidraca(){const c=lona(128,192),g=c.getContext('2d');const q=g.createLinearGradient(0,0,0,192);q.addColorStop(0,'#ffb84a');q.addColorStop(.6,'#ffe08a');q.addColorStop(1,'#ffc45a');g.fillStyle=q;g.fillRect(0,0,128,192);g.strokeStyle='#4a2c16';g.lineWidth=2.5;for(let i=-8;i<16;i++){g.beginPath();g.moveTo(i*21,0);g.lineTo(i*21+128,192);g.moveTo(i*21+128,0);g.lineTo(i*21,192);g.stroke();}g.lineWidth=7;g.beginPath();g.moveTo(64,0);g.lineTo(64,192);g.moveTo(0,96);g.lineTo(128,96);g.stroke();return tx(c);}
// estandarte: azul e prata com fio dourado, estrela de oito pontas e raios caindo (desenho próprio)
function pano(){const W=160,H=512,c=lona(W,H),g=c.getContext('2d'),R=rng(5);g.fillStyle='#24487e';g.fillRect(0,0,W,H);for(let i=0;i<160;i++){g.fillStyle=R()<.5?'rgba(255,255,255,.035)':'rgba(0,0,20,.05)';g.fillRect(R()*W,0,2+R()*5,H);}
 g.strokeStyle='#e4c26a';g.lineWidth=5;g.strokeRect(9,9,W-18,H*2);g.fillStyle='#e9eef6';for(const [x,h,w] of [[W/2,250,9],[W/2-20,205,6],[W/2+20,205,6],[W/2-37,150,5],[W/2+37,150,5]]){g.beginPath();g.moveTo(x-w/2,20);g.lineTo(x+w/2,20);g.lineTo(x+w/2,h);g.lineTo(x,h+16);g.lineTo(x-w/2,h);g.fill();}
 const st=(x,y,a,b,n)=>{g.beginPath();for(let i=0;i<n*2;i++){const t=i*PI/n,r=i%2?b:a;g[i?'lineTo':'moveTo'](x+Math.sin(t)*r,y-Math.cos(t)*r);}g.closePath();g.fill();};g.fillStyle='#e9eef6';st(W/2,322,44,13,4);g.save();g.translate(W/2,322);g.rotate(PI/4);g.translate(-W/2,-322);st(W/2,322,25,9,4);g.restore();g.fillStyle='#e4c26a';g.beginPath();g.arc(W/2,322,8,0,7);g.fill();for(let i=0;i<7;i++){const a=-PI/2+(i-3)*.42+PI;g.beginPath();g.arc(W/2+Math.cos(a+PI/2+PI/2)*56,322-Math.sin(a+PI/2+PI/2)*56*-1,4.4,0,7);g.fill();}
 g.strokeStyle='#e9eef6';g.lineWidth=9;for(const y of [404,428]){g.beginPath();g.moveTo(20,y);g.lineTo(W/2,y+38);g.lineTo(W-20,y);g.stroke();}const t=tx(c);t.wrapS=t.wrapT=T.ClampToEdgeWrapping;return t;}

let MA=null;
function mats(){if(MA)return MA;const sm=(n,t,s,o)=>new T.MeshStandardMaterial(Object.assign({name:n,map:t.map,bumpMap:t.bump,bumpScale:s,roughness:1},o||{})),V=vidraca(),AT=window.arcanoTex,OX=window.arcanoObjetos;
 const ar=AT?AT.shingles({hue:206,sat:26,l0:27,l1:42,seed:412}):null;
 MA={tij:sm('tijolão da muralha',tijolao(),1.0),fun:sm('fundação da muralha',fundacao(),1.4),can:sm('cantaria da muralha',cantaria(),.6),telha:ar?sm('ardósia da muralha',ar,.9):new T.MeshStandardMaterial({color:'#3a5a78'}),
  vid:new T.MeshStandardMaterial({name:'vidraça da muralha',map:V,emissive:new T.Color('#ffffff'),emissiveMap:V,emissiveIntensity:.25,roughness:.5}),pano:new T.MeshStandardMaterial({name:'estandarte de Aurora',map:pano(),side:T.DoubleSide,roughness:.9}),fe:OX.mat('ferro'),ou:OX.mat('latao'),no:OX.mat('nogueira')};
 for(const k in MA)MA[k].userData.cor101=1;OX.matLanterna().userData.cor101=1;   // estilo-pintado.js não recolore
 MA.vid.userData.noite=[.25,1.3];setInterval(()=>{const s=window.arcanoAnimeSky&&window.arcanoAnimeSky.material.uniforms.uSunDir.value,n=s?Math.min(1,Math.max(0,(-s.y+.06)/.22)):0;MA.vid.emissiveIntensity=.25+1.3*n;MA.vid.color.setScalar(1-.5*n);},1000);return MA;}

/* ---------- montador: junta tudo por material; UV em metros ---------- */
function Obra(){const B=new Map(),pil=[new T.Matrix4()],V=new T.Vector3(),N=new T.Vector3(),nm=new T.Matrix3();let sd=1;
 const O={
  em(x,y,z,ry,f){const m=new T.Matrix4().makeRotationY(ry||0).setPosition(x,y,z);pil.push(pil[pil.length-1].clone().multiply(m));f();pil.pop();},
  // uvm: null = projeta em metros (com deslocamento por peça); true = mantém o UV da peça
  add(k,g,uvm,tl,des){const M=pil[pil.length-1];g=g.index?g.toNonIndexed():g;if(!g.attributes.normal)g.computeVertexNormals();nm.getNormalMatrix(M);let b=B.get(k);if(!b)B.set(k,b={P:[],N:[],U:[]});const p=g.attributes.position,n=g.attributes.normal,u=g.attributes.uv,t=tl||TL,ox=des?((sd=(sd*16807)%2147483647)%997)/97:0;
   for(let i=0;i<p.count;i++){V.fromBufferAttribute(p,i);N.fromBufferAttribute(n,i);if(uvm)b.U.push(u.getX(i),u.getY(i));else{const i3=i-i%3,ax=Math.abs(n.getX(i3)+n.getX(i3+1)+n.getX(i3+2)),ay=Math.abs(n.getY(i3)+n.getY(i3+1)+n.getY(i3+2)),az=Math.abs(n.getZ(i3)+n.getZ(i3+1)+n.getZ(i3+2));if(ay>ax*1.1&&ay>az*1.1)b.U.push(V.x/t+ox,V.z/t);else if(ax>az)b.U.push(V.z/t+ox+.37,V.y/t);else b.U.push(V.x/t+ox,V.y/t);}
    V.applyMatrix4(M);N.applyMatrix3(nm).normalize();b.P.push(V.x,V.y,V.z);b.N.push(N.x,N.y,N.z);}},
  cx(k,w,h,d,x,y,z,o){o=o||{};const g=new T.BoxGeometry(w,h,d);if(o.rz)g.rotateZ(o.rz);if(o.ry)g.rotateY(o.ry);g.translate(x,y+h/2,z);O.add(k,g,false,o.tl,o.des);},
  // prisma ao longo de x: perfil [[z,y],…] (anti-horário visto de +x)
  pr(k,perfil,x0,x1,tl){const s=new T.Shape();perfil.forEach((p,i)=>i?s.lineTo(-p[0],p[1]):s.moveTo(-p[0],p[1]));const g=new T.ExtrudeGeometry(s,{depth:x1-x0,bevelEnabled:false});g.rotateY(PI/2);g.translate(x0,0,0);O.add(k,g,false,tl);},
  // tronco de pirâmide de base retangular
  tp(k,w0,d0,w1,d1,h,x,y,z,tl){const a=[[-w0/2,0,-d0/2],[w0/2,0,-d0/2],[w0/2,0,d0/2],[-w0/2,0,d0/2]],b=[[-w1/2,h,-d1/2],[w1/2,h,-d1/2],[w1/2,h,d1/2],[-w1/2,h,d1/2]],P=[];for(let i=0;i<4;i++){const j=(i+1)%4;for(const v of [a[j],a[i],b[i],a[j],b[i],b[j]])P.push(v[0]+x,v[1]+y,v[2]+z);}for(const v of [b[3],b[2],b[1],b[3],b[1],b[0]])P.push(v[0]+x,v[1]+y,v[2]+z);const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.computeVertexNormals();O.add(k,g,false,tl);},
  grupo(gr,chave){gr.updateMatrixWorld(true);gr.traverse(m=>{if(!m.isMesh)return;const g=m.geometry.clone();g.applyMatrix4(m.matrixWorld);O.add(chave(m.material),g,true);});},
  fim(cena,nome,MM){const G=new T.Group();G.name=nome;for(const [k,b] of B){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(b.P,3));g.setAttribute('normal',new T.Float32BufferAttribute(b.N,3));g.setAttribute('uv',new T.Float32BufferAttribute(b.U,2));g.computeBoundingSphere();const m=typeof k==='string'?MM[k]:k,q=new T.Mesh(g,m);q.name=nome;q.castShadow=k!=='vid'&&!/vidro/.test(m.name||'');q.receiveShadow=true;G.add(q);}cena.add(G);B.clear();return G;}};return O;}

/* ---------- arco ogival ---------- */
function ogiva(w,hs,k,d,n){// d: afastamento para fora (molduras); devolve pontos da esquerda para a direita
 const r=w*k,c=r-w/2,R=r+(d||0),P=[],N=n||12;const t1=Math.acos(c/R);for(let i=0;i<=N;i++){const t=t1*i/N;P.push([c-Math.cos(t)*R,hs+Math.sin(t)*R]);}for(let i=N-1;i>=0;i--){const t=t1*i/N;P.push([-c+Math.cos(t)*R,hs+Math.sin(t)*R]);}return P;}
// moldura em faixa entre dois arcos, com aduelas separadas
function aduelas(B,k,w,hs,kk,d0,d1,z0,z1,n,y0){const A=ogiva(w,hs,kk,d0,n),C=ogiva(w,hs,kk,d1,n);for(let i=0;i<A.length-1;i++){const a=A[i],b=A[i+1],c=C[i+1],d=C[i],s=new T.Shape(),e=.012;const m=(p,q)=>[p[0]+(q[0]-p[0])*e,p[1]+(q[1]-p[1])*e],q=[m(a,b),m(b,a),m(c,d),m(d,c)];q.forEach((v,j)=>j?s.lineTo(v[0],v[1]):s.moveTo(v[0],v[1]));const g=new T.ExtrudeGeometry(s,{depth:z1-z0-(i%2?.05:0),bevelEnabled:false});g.translate(0,0,z0);B.add(k,g,false,2.2,true);}
 if(y0!=null)for(const s of [-1,1]){const x0=s*(w/2+d0),x1=s*(w/2+d1),h=(hs-y0)/Math.max(1,Math.round((hs-y0)/.75));for(let y=y0,i=0;y<hs-.01;y+=h,i++)B.cx(k,Math.abs(x1-x0),h-.02,z1-z0-(i%2?.05:0),(x0+x1)/2,y,(z0+z1)/2,{tl:2.2,des:true});}}
// janela alta de arco ogival, acesa; na face z, olhando para +z
function janela(B,x,y,z,w,h){const P=ogiva(w,h-w*.75,.95,0,6),s=new T.Shape();s.moveTo(P[0][0],0);P.forEach(p=>s.lineTo(p[0],p[1]));s.lineTo(P[P.length-1][0],0);const g=new T.ShapeGeometry(s),u=g.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)/w+.5,u.getY(i)/h);g.translate(x,y,z+.03);B.add('vid',g,true);
 B.em(x,y,z,0,()=>{aduelas(B,'can',w,h-w*.75,.95,0,.2,-.05,.2,5,0);aduelas(B,'can',w,h-w*.75,.95,.2,.3,-.05,.1,5);B.cx('can',w+.7,.16,.38,0,-.16,.1,{tl:2});B.cx('can',w+.5,.12,.26,0,-.28,.06,{tl:2});B.cx('fe',.05,h*.94,.05,0,0,.07);});}

/* ---------- peças da muralha ---------- */
const WH=11,BA=4,Y1=4.15;                     // altura do passadiço, fundo enterrado, topo da base de pedras
const MOLD=(z,y,s)=>[[z-.1,y],[z+.42*s,y],[z+.5*s,y+.12],[z+.5*s,y+.34],[z+.18*s,y+.62],[z-.1,y+.62]];
function cunhal(B,x,z,y0,y1,sx,sz,g){let y=y0,i=0;while(y<y1-.2){const h=Math.min(.62,y1-y),a=i%2?1.05:.66,b=i%2?.66:1.05;B.cx('can',a,h-.03,b,x-sx*(a/2-.1)*(g||1),y,z-sz*(b/2-.1),{tl:2.3,des:true});y+=h;i++;}}
function ameias(B,x0,x1,z,y,s){const L=x1-x0,n=Math.max(1,Math.round(L/2.5)),p=L/n;B.cx('tij',L,.55,.5,(x0+x1)/2,y,z);for(let i=0;i<n;i++){const x=x0+(i+.5)*p;B.cx('tij',p*.6,.95,.62,x,y+.55,z);B.cx('can',p*.6+.16,.16,.8,x,y+1.5,z,{tl:2});}
 for(let i=0;i<=n;i++){const x=x0+i*p;if(i<n)B.cx('can',p*.4,.1,.64,x0+i*p,y+.55,z,{tl:2});}}
// trecho de muro reto de x0 a x1 (local: x ao longo, +z para fora)
function muro(B,x0,x1,o){o=o||{};const L=x1-x0;if(L<.3)return;
 B.cx('tij',L,WH-Y1,3.2,(x0+x1)/2,Y1,0);B.pr('fun',[[-1.75,-BA],[2.55,-BA],[2.12,Y1],[-1.6,Y1]],x0,x1);
 B.pr('can',MOLD(1.6,Y1,1.25),x0,x1,2.3);B.pr('can',[[-1.98,Y1],[-1.5,Y1],[-1.5,Y1+.5],[-1.72,Y1+.5],[-1.98,Y1+.28]],x0,x1,2.3);
 const n=Math.max(1,Math.round(L/11)),p=L/n;for(let i=0;i<=n;i++){if((i===0&&o.semA)||(i===n&&o.semB))continue;const x=Math.min(x1-.9,Math.max(x0+.9,x0+i*p));contraforte(B,x);}}
function contraforte(B,x){B.pr('fun',[[1.4,-BA],[3.55,-BA],[3.1,Y1-.25],[1.4,Y1-.25]],x-1.0,x+1.0);B.em(x,Y1-.25,2.35,0,()=>{B.pr('can',[[-.9,0],[.86,0],[.92,.1],[.92,.3],[.5,.62],[-.9,.62]],-1.1,1.1,2.3);});
 let y=Y1+.37,i=0;B.cx('tij',1.5,4.5,1.2,x,y,2.15);while(y<8.8){for(const s of [-1,1]){const w=i%2?.62:.4;B.cx('can',w,.6,1.3,x+s*(.82-w/2),y,2.17,{tl:2.3,des:true});}y+=.63;i++;}
 B.pr('can',[[1.4,8.95],[2.95,8.95],[2.95,9.15],[1.55,10.15],[1.4,10.15]],x-.95,x+.95,2.3);
 // pilastra rasa do lado da cidade
 B.cx('can',.95,6.2,.3,x,Y1+.5,-1.68,{tl:2.3});B.cx('fun',1.3,Y1+BA,.45,x,-BA,-1.85);}
// parapeito corrido em cima do muro (passa também por cima dos túneis)
function coroa(B,x0,x1){const L=x1-x0;B.cx('can',L,.34,4.5,(x0+x1)/2,WH-.02,.28,{tl:2.3});const n=Math.round(L/1.45);for(let i=0;i<n;i++){const x=x0+(i+.5)*L/n;B.pr('can',[[1.5,WH-1.0],[1.72,WH-1.0],[2.05,WH-.72],[2.1,WH-.45],[2.42,WH-.25],[2.42,WH],[1.5,WH]],x-.21,x+.21,2.3);}
 ameias(B,x0,x1,2.2,WH+.32);B.cx('tij',L,.85,.42,(x0+x1)/2,WH+.32,-1.72);B.cx('can',L,.12,.58,(x0+x1)/2,WH+1.17,-1.72,{tl:2});}
// torre quadrada com telhado; h = altura do corpo
function torre(B,h,hw,o){o=o||{};B.tp('fun',hw*2+1.9,hw*2+1.9,hw*2+.9,hw*2+.9,Y1+BA,0,-BA,0);const an=(k,w,hh,y,tl)=>B.cx(k,w,hh,w,0,y,0,{tl});
 an('can',hw*2+1.25,.24,Y1,2.3);an('can',hw*2+.8,.22,Y1+.24,2.3);an('tij',hw*2,h-Y1-.4,Y1+.4);for(const a of [-1,1])for(const b of [-1,1])cunhal(B,a*hw,b*hw,Y1+.46,h-.7,a,b);
 const ym=WH+.1;an('can',hw*2+.45,.3,ym,2.3);an('can',hw*2+.62,.16,ym+.3,2.3);
 for(let f=0;f<4;f++)B.em(0,0,0,f*PI/2,()=>{for(const x of o.uma?[0]:[-1.35,1.35])janela(B,x,h-4.35,hw,.95,2.3);if(f!==(o.cega??-1))janela(B,0,6.4,hw,.85,2.0);
  for(let i=0;i<7;i++){const x=(i-3)*hw*.3;B.pr('can',[[hw-.1,h-1.05],[hw+.14,h-1.05],[hw+.45,h-.7],[hw+.5,h-.45],[hw+.78,h-.25],[hw+.78,h],[hw-.1,h]],x-.2,x+.2,2.3);}
  ameias(B,-hw-.7,hw+.7,hw+.55,h+.36);});
 an('can',hw*2+1.7,.36,h,2.3);
 if(o.telhado!==false){const W=hw*2+.2,rh=hw*1.9;B.cx('tij',W-.9,1.5,W-.9,0,h+.3,0);B.cx('can',W+.9,.22,W+.9,0,h+1.8,0,{tl:2});
  // água do telhado em dois tempos (a beira mais deitada) com cumeeiras de cobre
  const P=[[W/2+.75,0],[W/2-.15,.8],[W*.23,rh*.55],[.06,rh]],y0=h+2.0;for(let f=0;f<4;f++)B.em(0,y0,0,f*PI/2,()=>{let v=0;for(let i=0;i<3;i++){const [a,ya]=P[i],[b,yb]=P[i+1],l=Math.hypot(a-b,yb-ya),g=new T.BufferGeometry(),q=[[-a,ya,a],[a,ya,a],[b,yb,b],[-b,yb,b]],u=[[-a/2.6,v],[a/2.6,v],[b/2.6,v+l/2.6],[-b/2.6,v+l/2.6]];g.setAttribute('position',new T.Float32BufferAttribute([0,1,2,0,2,3].flatMap(j=>q[j]),3));g.setAttribute('uv',new T.Float32BufferAttribute([0,1,2,0,2,3].flatMap(j=>u[j]),2));g.computeVertexNormals();B.add('telha',g,true);v+=l/2.6;}
   const L=P.map(p=>[p[0],p[1]+.02,p[0]]);B.add('can',window.arcanoObjetos.tubo(L,.13,6),false,2);});
  B.add('ou',window.arcanoObjetos.torno([[0,0],[.22,0],[.24,.14],[.1,.3],[.07,.55],[.2,.75],[.2,.95],[.06,1.12],[.035,2.3],[0,2.35]],10).translate(0,y0+rh-.1,0),true);
  {const g=new T.PlaneGeometry(1.5,.7,6,1),q=g.attributes.position;for(let i=0;i<q.count;i++){const t=(q.getX(i)+.75)/1.5;q.setXYZ(i,t*1.6,q.getY(i)*(1-t*.75)+Math.sin(t*4)*.08,Math.sin(t*5)*.14);}const u=g.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,.08+u.getX(i)*.1,.02+u.getY(i)*.02);g.computeVertexNormals();g.translate(.04,y0+rh+1.75,0);B.add('pano',g,true);}}}
// escudo de Aurora em relevo: estrela de oito pontas, órbita e as sete orbes
function brasao(B,y,z,e){const s=new T.Shape(),W=1.35*e,H=1.9*e;s.moveTo(-W,H*.72);s.lineTo(-W*.62,H*.98);s.lineTo(0,H*.84);s.lineTo(W*.62,H*.98);s.lineTo(W,H*.72);s.bezierCurveTo(W*.82,H*.2,W*1.05,-H*.35,0,-H);s.bezierCurveTo(-W*1.05,-H*.35,-W*.82,H*.2,-W,H*.72);
 const ex=(sh,d,x,yy,zz,k,b)=>{const g=new T.ExtrudeGeometry(sh,{depth:d,bevelEnabled:true,bevelSize:b,bevelThickness:b,bevelSegments:2,curveSegments:10});g.translate(x,yy,zz);B.add(k,g,false,2.6);};
 ex(s,.22,0,y,z,'can',.09);{const i=new T.Shape(s.getPoints(10).map(p=>new T.Vector2(p.x*.82,p.y*.82)));ex(i,.05,0,y,z+.3,'fun',.02);}
 const st=(a,b,n,rot)=>{const q=new T.Shape();for(let i=0;i<n*2;i++){const t=i*PI/n+(rot||0),r=(i%2?b:a)*e;q[i?'lineTo':'moveTo'](Math.sin(t)*r,Math.cos(t)*r);}q.closePath();return q;};ex(st(.95,.26,4),.14,0,y+.12*e,z+.36,'can',.05);ex(st(.58,.2,4,PI/4),.1,0,y+.12*e,z+.35,'can',.04);
 {const g=new T.TorusGeometry(.78*e,.05*e,6,36);g.translate(0,y+.12*e,z+.4);B.add('ou',g,true);}for(let i=0;i<7;i++){const a=i/7*TAU+.22,g=new T.SphereGeometry(.115*e,10,7);g.translate(Math.sin(a)*.78*e,y+.12*e+Math.cos(a)*.78*e,z+.42);B.add('ou',g,true);}
 // folhagem de pedra dos dois lados
 for(const q of [-1,1])for(const [y0,k] of [[.75,1],[-.1,.8]]){const L=[];for(let i=0;i<=10;i++){const t=i/10,a=-.4+t*4.6,r=.5*k*e*(1-t*.72);L.push([q*(W*.95+.34*k*e+Math.sin(a)*r*.8),y+y0*e+Math.cos(a)*r-.2*e,z+.16]);}B.add('can',window.arcanoObjetos.tubo(L,L.map((_,i)=>.11*e*k*(1-i/14)),6),false,2);}}
// poste com lanterna de um lado e estandarte do outro
function poste(B,x,y,z,lado,ry){const OX=window.arcanoObjetos;B.em(x,y,z,ry||0,()=>{B.add('can',OX.torno([[.62,-1],[.62,.12],[.5,.2],[.44,.8],[.52,.9],[.52,1.02],[.34,1.12],[0,1.12]],8),false,2);
  B.add('fe',OX.torno([[.24,1.1],[.26,1.25],[.15,1.4],[.13,1.9],[.18,1.96],[.18,2.06],[.09,2.14],[.075,5.6],[.15,5.7],[.15,5.86],[.08,5.96],[.06,6.7],[.1,6.76],[.05,6.95],[.0,7.35]],8),true);for(const yy of [2.0,5.78])B.add('ou',OX.torno([[.17,-.05],[.21,-.03],[.21,.03],[.17,.05]],10).translate(0,yy,0),true);
  const tb=(L,r)=>B.add('fe',OX.tubo(L,r,6),true);tb([[-1.45,6.2,0],[1.4,6.2,0]],.05);tb([[-1.45,6.2,0],[-1.56,6.3,0],[-1.5,6.4,0]],.03);tb([[1.4,6.2,0],[1.53,6.28,0],[1.5,6.42,0],[1.38,6.42,0]],.035);
  for(const s of [-1,1]){const L=[[s*.08,5.5,0],[s*.45,5.62,0],[s*.75,6.0,0],[s*.95,6.14,0]];tb(L,.032);const V=[];for(let i=0;i<=10;i++){const a=-.6+i*.55,r=.2*(1-i*.07);V.push([s*(.42+Math.sin(a)*r),5.9+Math.cos(a)*r,0]);}tb(V,.022);}
  const q=lado,g=new T.Group();OX.poeLanterna(g,q*1.2,6.2-.62*1.15,0,1.15,MA.fe,MA.ou);B.grupo(g,m=>m===MA.fe?'fe':m===MA.ou?'ou':m);
  // estandarte com ponta e leve ondulação
  const W=1.05,H=3.4,P=[],U=[],f=(u,v)=>{const yy=v*H*(1-(v>.99?0:0)),pt=v>=1?-(1-Math.abs(u-.5)*2)*.55:0;return [-q*.95+(u-.5)*W,6.1-yy+pt,Math.sin(v*3.1+u*1.4)*.1*v];};for(let j=0;j<6;j++)for(let i=0;i<4;i++)for(const [a,b] of [[0,0],[0,1],[1,1],[0,0],[1,1],[1,0]]){const u=(i+a)/4,v=(j+b)/6;P.push(...f(u,v));U.push(u,1-v*.86-(v>=1?(1-Math.abs(u-.5)*2)*.14:0));}const e=new T.BufferGeometry();e.setAttribute('position',new T.Float32BufferAttribute(P,3));e.setAttribute('uv',new T.Float32BufferAttribute(U,2));e.computeVertexNormals();B.add('pano',e,true);});}
// folha do portão: abre para dentro do vão; s = lado da dobradiça
function folha(B,LW,LH,s){const OX=window.arcanoObjetos,no='no',b=(k,w,h,d,x,y,z,rz)=>{const g=OX.almofada(w,h,d,.018,{tile:1.5,sx:1,sy:1,sz:1});if(rz)g.rotateZ(rz);g.translate(-s*x,y,z);B.add(k,g,true);};
 const n=7;for(let i=0;i<n;i++)b(no,LW/n-.012,LH,.13,(i+.5)*LW/n,LH/2,0);
 for(const x of [.13,LW-.13])b(no,.26,LH,.24,x,LH/2,0);for(const y of [.17,LH*.46,LH-.17])b(no,LW,.3,.24,LW/2,y,0);
 // almofadas em losango nos dois painéis
 for(const [y0,y1] of [[.32,LH*.46-.15],[LH*.46+.15,LH-.32]])for(const z of [-1,1]){const cy=(y0+y1)/2,h=y1-y0,w=LW-.52;b(no,w-.24,h-.24,.05,LW/2,cy,z*.085);b(no,.62,.62,.05,LW/2,cy,z*.115,PI/4);b('fe',.34,.34,.03,LW/2,cy,z*.15,PI/4);{const g=new T.SphereGeometry(.09,10,6);g.scale(1,1,.6);g.translate(-s*LW/2,cy,z*.17);B.add('ou',g,true);}}
 // dobradiças compridas com pontas em voluta e cravos
 for(const y of [.62,LH*.46+.62,LH-.62])for(const z of [-1,1]){const zz=z*.135;b('fe',LW*.74,.13,.03,LW*.37,y,zz);for(const e of [-1,1]){const L=[];for(let i=0;i<=9;i++){const a=i*.52,r=.2*(1-i*.075);L.push([-s*(LW*.62+Math.sin(a)*r+.05),y+e*(.02+(1-Math.cos(a))*r*.9),zz]);}B.add('fe',OX.tubo(L,.022,5),true);}{const g=new T.ConeGeometry(.12,.26,4);g.rotateZ(s*PI/2);g.scale(1,1,.25);g.translate(-s*(LW*.74+.1),y,zz);B.add('fe',g,true);}
   for(let k=0;k<6;k++){const g=new T.SphereGeometry(.036,7,5);g.translate(-s*(.18+k*LW*.115),y,zz+z*.02);B.add('ou',g,true);}{const g=new T.CylinderGeometry(.075,.075,.3,8);g.translate(0,y,0);B.add('fe',g,true);}}
 for(const z of [-1,1]){const x=-s*(LW-.4),g=new T.TorusGeometry(.17,.028,7,20);g.translate(x,LH*.46-.12,z*.19);B.add('fe',g,true);const h=new T.SphereGeometry(.09,10,6);h.scale(1,1,.7);h.translate(x,LH*.46+.05,z*.14);B.add('ou',h,true);}}

/* ---------- tudo junto ---------- */
function constroi(o){const {scene,C,CITY_Y,O}=o,M=mats(),B=Obra(),n=FACES.length,PI2=PI/2;
 const TUN=o.tuneis,MEIO=5.2,PORT={hw:10.6,AW:7.5,hs:5.6,k:.86,GH:20.2,GD:9,tx:15.2,th:4.3};
 // local de cada face: +z para fora (normal f); x = direção que gira com rotY = PI/2 − f
 const cxs=(f,x0,x1,z,hd)=>{const L=x1-x0,k=Math.max(1,Math.ceil(L/9)),ry=PI2-f;for(let i=0;i<k;i++){const x=x0+(i+.5)*L/k,w={x:C.x+Math.cos(f)*(RC+z)+Math.cos(ry)*x,z:C.z+Math.sin(f)*(RC+z)-Math.sin(ry)*x};if(O)O.addBox({x:w.x,z:w.z,hw:L/k/2+.05,hd,rot:ry});}};
 for(let i=0;i<n;i++){const f=FACES[i],fa=FACES[(i+n-1)%n]-(i?0:TAU),fb=FACES[(i+1)%n]+(i===n-1?TAU:0),ry=PI2-f;
  // x cresce quando o ângulo diminui (rotY): a ponta x>0 encosta na face anterior
  const xa=RC*Math.tan((f-fa)/2),xb=-RC*Math.tan((fb-f)/2),tu=TUN.find(t=>Math.abs(Math.atan2(Math.sin(t.a-f),Math.cos(t.a-f)))<.01),g=i===0;
  B.em(C.x+Math.cos(f)*RC,CITY_Y,C.z+Math.sin(f)*RC,ry,()=>{const v=g?PORT.tx:tu?MEIO:0;
   if(v){muro(B,xb,-v,{semB:!!tu||g,semA:true});muro(B,v,xa,{semA:!!tu||g,semB:true});cxs(f,xb,-v,0,1.75);cxs(f,v,xa,0,1.75);if(g){coroa(B,xb,-v);coroa(B,v,xa);}else coroa(B,xb,xa);}else{muro(B,xb,xa,{semA:true,semB:true});coroa(B,xb,xa);cxs(f,xb,xa,0,1.75);}});
  // torre na quina com a face seguinte
  {const am=(f+fb)/2,r=RC/Math.cos((fb-f)/2),x=C.x+Math.cos(am)*r,z=C.z+Math.sin(am)*r,rt=PI2-am;B.em(x,CITY_Y,z,rt,()=>torre(B,16.2+(i%3)*1.1,4.2));if(O)O.addBox({x,z,hw:4.9,hd:4.9,rot:rt});}
  if(i%2===1||i===n-1)B.fim(scene,'Muralha de Aurora',M);}
 // ---------- casa do portão ----------
 {const f=FACES[0],{hw,AW,hs,k,GH,GD,tx,th}=PORT,gx=C.x+Math.cos(f)*RC,gz=C.z+Math.sin(f)*RC,ry=PI2-f,zf=GD/2;
  B.em(gx,CITY_Y,gz,ry,()=>{
   const AR=ogiva(AW,hs,k,0,16),topo=Math.max(...AR.map(p=>p[1]));
   {const s=new T.Shape();s.moveTo(-hw,Y1);s.lineTo(AR[0][0],Y1);AR.forEach(p=>s.lineTo(p[0],p[1]));s.lineTo(AR[AR.length-1][0],Y1);s.lineTo(hw,Y1);s.lineTo(hw,GH);s.lineTo(-hw,GH);s.lineTo(-hw,Y1);const g=new T.ExtrudeGeometry(s,{depth:GD,bevelEnabled:false,curveSegments:1});g.translate(0,0,-GD/2);B.add('tij',g,false);}
   for(const s of [-1,1]){B.cx('fun',hw-AW/2,Y1+BA,GD+.9,s*(hw+AW/2)/2,-BA,0);
    for(const e of [-1,1])B.em(0,0,0,e>0?0:PI,()=>{const a=Math.min(s*e*hw,s*e*(AW/2+1.55)),b=Math.max(s*e*hw,s*e*(AW/2+1.55));B.pr('can',MOLD(zf,Y1,1.25),a,b,2.3);});}
   for(const e of [-1,1])B.em(0,0,0,e>0?0:PI,()=>{
    // arco em três ordens, colunelos e pilastras altas
    aduelas(B,'can',AW,hs,k,-.05,.62,zf-.3,zf+.52,9,0);aduelas(B,'can',AW,hs,k,.62,1.05,zf-.3,zf+.68,9,0);aduelas(B,'can',AW,hs,k,1.05,1.3,zf-.3,zf+.86,12,0);
    for(const s of [-1,1]){B.cx('can',.75,.5,1.15,s*(AW/2+.42),hs-.35,zf+.2,{tl:2});const px=s*(AW/2+2.25);B.cx('can',1.5,.9,1.6,px,0,zf+.5,{tl:2.3});B.cx('can',1.1,14.9,1.0,px,.9,zf+.35,{tl:2.3});B.cx('can',.5,14.4,.3,px,1.2,zf+.95,{tl:2.3});B.cx('can',1.5,.35,1.45,px,15.7,zf+.4,{tl:2});B.cx('can',1.75,.3,1.7,px,16.05,zf+.4,{tl:2});
     B.cx('can',1.5,.4,1.4,px,hs+.1,zf+.42,{tl:2});cunhal(B,s*hw,zf,Y1+.7,GH-1,s,1);}
    // cornija alta apoiada nas pilastras, brasão e janelas
    B.pr('can',MOLD(zf,16.2,1.5),-hw,hw,2.3);brasao(B,topo+3.05,zf+.3,1.0);for(const [x,y] of [[-2.35,17.05],[0,17.3],[2.35,17.05]])janela(B,x,y,zf+(x?0:0),.85,2.05);for(const s of [-1,1])janela(B,s*8.0,8.2,zf,.95,2.4);
    for(let i=0;i<13;i++){const x=-hw+.9+i*(hw*2-1.8)/12;B.pr('can',[[zf-.1,GH-1.05],[zf+.14,GH-1.05],[zf+.45,GH-.7],[zf+.5,GH-.45],[zf+.78,GH-.25],[zf+.78,GH],[zf-.1,GH]],x-.22,x+.22,2.3);}ameias(B,-hw,hw,zf+.55,GH+.34);});
   B.cx('can',hw*2+.1,.36,GD+1.7,0,GH,0,{tl:2.3});
   // nervuras da abóbada por dentro
   for(const z of [-2.3,0,2.3])aduelas(B,'can',AW,hs,k,-.02,-.3,z-.24,z+.24,9);for(const z of [-2.3,0,2.3])for(const s of [-1,1])B.cx('can',.34,hs,.48,s*(AW/2-.15),0,z,{tl:2.3});
   // grade levadiça erguida até a metade do arco
   {const z=2.9,y0=7.6;for(let i=-4;i<=4;i++){const x=i*.82;let t=topo;for(let j=1;j<AR.length;j++)if((AR[j-1][0]<=x&&AR[j][0]>=x)){const u=(x-AR[j-1][0])/((AR[j][0]-AR[j-1][0])||1);t=AR[j-1][1]+(AR[j][1]-AR[j-1][1])*u;}if(t-y0<.3)continue;B.cx('fe',.13,t-y0,.13,x,y0,z);const g=new T.ConeGeometry(.1,.34,4);g.rotateX(PI);g.translate(x,y0-.16,z);B.add('fe',g,true);}
    for(const y of [y0+.35,y0+1.35,y0+2.35]){let w=0;for(const p of AR)if(p[1]>=y)w=Math.max(w,Math.abs(p[0]));if(w>.3)B.cx('fe',w*2,.14,.17,0,y,z);}}
  });
  B.fim(scene,'Grande portão de Aurora',M);
  const MPT={};
  // folhas: giram em volta da dobradiça, encostadas na parede do vão
  for(const s of [-1,1]){const G=new T.Group();G.position.set(gx,CITY_Y,gz);G.rotation.y=ry;scene.add(G);const h=new T.Group();h.position.set(s*(AW/2-.42),.13,-GD/2+.75);h.rotation.y=s*1.47;G.add(h);const Q=Obra();folha(Q,3.25,5.05,s);Q.fim(h,'Folha do portão de Aurora',M);
   h.traverse(o=>{if(o.isMesh&&/nogueira|claro/.test(o.material.name||'')){const n=o.material.name;if(!MPT[n]){const c=MPT[n]=o.material.clone();c.name='madeira do portão';c.roughness=.92;c.userData={};}o.material=MPT[n];}});}   // madeira de fora: fosca (site v124)
  // torres que ladeiam o portão
  for(const s of [-1,1]){const w={x:gx+s*tx*Math.cos(ry),z:gz-s*tx*Math.sin(ry)};B.em(w.x,CITY_Y,w.z,ry,()=>torre(B,22.6,th));if(O)O.addBox({x:w.x,z:w.z,hw:th+.7,hd:th+.7,rot:ry});}
  B.fim(scene,'Torres do portão de Aurora',M);
  for(const s of [-1,1]){const a=AW/2-.3,b=hw;if(O)O.addBox({x:gx+s*(a+b)/2*Math.cos(ry),z:gz-s*(a+b)/2*Math.sin(ry),hw:(b-a)/2,hd:GD/2+1.0,rot:ry});}
  // postes com lanterna e estandarte, fora e dentro
  const H=window.arcanoIslandHeight;for(const [lx,lz] of [[-7.6,8.2],[7.6,8.2],[-7.6,-8.4],[7.6,-8.4]]){const x=gx+lx*Math.cos(ry)+lz*Math.sin(ry),z=gz-lx*Math.sin(ry)+lz*Math.cos(ry);poste(B,x,lz>0?H(x,z):CITY_Y+.1,z,lx>0?-1:1,ry+(lz<0?0:0));if(O)O.addCircle(x,z,.62);}
  B.fim(scene,'Estandartes do portão de Aurora',M);
 }
 return {mat:M.tij,tile:TL};}
window.arcanoMuralha={constroi,raio,faces:FACES,r:RC,mats};
})();
