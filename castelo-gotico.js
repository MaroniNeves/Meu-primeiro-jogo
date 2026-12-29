/* Castelo de Aurora por fora (site v127): fortaleza-catedral de pedra cinza. castelo-anime.js continua dono do prédio
   (32 × 24 m, 4 andares, salas, escada, colisão) e chama window.arcanoCasteloGotico(ctx) para levantar o que se vê de fora:
   duas torres na fachada com agulhas de telha cor de vinho, portal ogival com arquivoltas, rosácea, contrafortes e arcobotantes nos lados,
   torre-mestra atrás com o núcleo de energia no sino, torres da muralha e telhados íngremes.
   Desenho próprio, na linguagem do gótico: arcos quebrados, pináculos, tudo puxando para cima.
   Medidas no espaço do castelo: frente em +z, chão em 0. Devolve grupos soltos; quem chama funde por material. */
(function(){
'use strict';
const T=window.THREE;if(!T)return;
const PI=Math.PI,TAU=PI*2,V=(x,y,z)=>new T.Vector3(x,y,z);
window.arcanoCasteloGotico=function(K){
 const {M,BX,BZ0,BZ1,TOP}=K;
 // ---------- materiais: a mesma cantaria do castelo, mais fria e mais escura ----------
 const pedra=(src,cor)=>{const m=src.clone();m.color.set(cor);m.userData=Object.assign({},src.userData,{uvFace:4,arcTom:'castelo'});return m;};
 const P=pedra(M.wall,'#aeb7c6'),E=pedra(M.base,'#8d97ab'),F=pedra(M.wall,'#cdd3dc'),A=pedra(M.slate,'#8fa0c4'),C=pedra(M.copper,'#f2e6e8');
 P.name='pedra do castelo';E.name='pedra escura do castelo';F.name='friso do castelo';A.userData.uvFace=3.5;C.userData.uvFace=3;for(const m of[P,E,F])m.roughness=.86;
 const FE=M.iron,OU=M.goldM||M.gold,VI=M.winOut;
 const cv=document.createElement('canvas');cv.width=cv.height=512;   // vitral da rosácea
 {const g=cv.getContext('2d'),c=256,fat=(r0,r1,a0,a1,cor)=>{g.beginPath();g.arc(c,c,r1,a0,a1);g.arc(c,c,r0,a1,a0,true);g.closePath();g.fillStyle=cor;g.fill();g.lineWidth=5;g.strokeStyle='#141a2c';g.stroke();};
  g.fillStyle='#141a2c';g.fillRect(0,0,512,512);const az=['#2f62c9','#3f86dd','#274b9e','#58a8e6'],qu=['#d9583f','#e9a93c'];
  for(let i=0;i<24;i++)fat(196,250,i/24*TAU,(i+1)/24*TAU,az[(i*7)%4]);for(let i=0;i<12;i++){fat(118,194,i/12*TAU,(i+1)/12*TAU,az[(i*3+1)%4]);const a=(i+.5)/12*TAU;g.beginPath();g.arc(c+Math.cos(a)*160,c+Math.sin(a)*160,22,0,TAU);g.fillStyle=qu[i%2];g.fill();g.stroke();}
  for(let i=0;i<12;i++)fat(44,116,(i+.5)/12*TAU,(i+1.5)/12*TAU,i%2?'#6cbbe8':'#315fbe');g.beginPath();g.arc(c,c,42,0,TAU);g.fillStyle='#ffd776';g.fill();g.stroke();}
 const tr=new T.CanvasTexture(cv);tr.colorSpace=T.SRGBColorSpace;tr.anisotropy=4;
 const RO=new T.MeshStandardMaterial({map:tr,emissive:new T.Color('#ffffff'),emissiveMap:tr,emissiveIntensity:.22,roughness:.35,side:T.DoubleSide});RO.name='vitral da rosácea';RO.userData.vidro=.4;

 // ---------- peças ----------
 const malha=(g,geo,m,x,y,z,ry)=>{const q=new T.Mesh(geo,m);q.position.set(x||0,y||0,z||0);if(ry)q.rotation.y=ry;g.add(q);return q;};
 const box=(g,w,h,d,m,x,y,z,ry)=>malha(g,new T.BoxGeometry(w,h,d),m,x,y,z,ry);
 const cx=(g,w,h,d,m,x,y0,z,ry)=>box(g,w,h,d,m,x,y0+h/2,z,ry);          // caixa pela base
 const sub=(g,x,y,z,ry)=>{const s=new T.Group();s.position.set(x,y,z);s.rotation.y=ry||0;g.add(s);return s;};
 const haste=(g,a,b,r,m,n)=>{const d=b.clone().sub(a),q=new T.Mesh(new T.CylinderGeometry(r,r,d.length(),n||5,1),m);q.position.copy(a).addScaledVector(d,.5);q.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());g.add(q);};
 const cone=(g,r,h,n,m,x,y,z,gira)=>{const c=new T.ConeGeometry(r,h,n,1,true).toNonIndexed();c.computeVertexNormals();return malha(g,c,m,x,y+h/2,z,gira);};
 // arco quebrado: meia-largura hw, raio hw·k (k=2: ogiva equilátera; maior: mais pontuda). Devolve pontos da esquerda à direita, base em 0
 const alt=(hw,k)=>hw*Math.sqrt(k*k-(k-1)*(k-1));
 const ogiva=(hw,k,n)=>{n=n||7;const r=hw*k,c=r-hw,t1=Math.acos(c/r),o=[];for(let i=0;i<=n;i++){const t=t1*i/n;o.push([c-Math.cos(t)*r,Math.sin(t)*r]);}for(let i=n-1;i>=0;i--)o.push([-o[i][0],o[i][1]]);return o;};
 const forma=(hw,reta,k,n)=>{const s=new T.Shape();s.moveTo(-hw,0);for(const [x,y] of ogiva(hw,k,n))s.lineTo(x,reta+y);s.lineTo(hw,0);s.closePath();return s;};
 // moldura em ogiva: faixa de espessura t em volta do vão, com as pernas até o chão
 const moldura=(g,hw,reta,k,t,d,m,z,n)=>{const s=forma(hw+t,reta,(hw*k+t)/(hw+t),n),b=new T.Path();b.moveTo(-hw,-.001);for(const [x,y] of ogiva(hw,k,n))b.lineTo(x,reta+y);b.lineTo(hw,-.001);
  const q=new T.Shape();q.moveTo(-hw-t,0);for(const [x,y] of ogiva(hw+t,(hw*k+t)/(hw+t),n))q.lineTo(x,reta+y);q.lineTo(hw+t,0);q.lineTo(hw,0);for(const [x,y] of ogiva(hw,k,n).reverse())q.lineTo(x,reta+y);q.lineTo(-hw,0);q.closePath();
  return malha(g,new T.ExtrudeGeometry(q,{depth:d,bevelEnabled:false}),m,0,0,z);};
 const vidro=(g,hw,reta,k,m,z)=>{const geo=new T.ShapeGeometry(forma(hw,reta,k,6)),p=geo.attributes.position,uv=geo.attributes.uv,H=reta+alt(hw,k);for(let i=0;i<p.count;i++)uv.setXY(i,(p.getX(i)+hw)/(2*hw),p.getY(i)/H);return malha(g,geo,m,0,0,z);};
 // janela estreita (lanceta): vidro, moldura, peitoril e pinázios. (x,y) = meio da base; ry vira a face para fora
 function lanceta(g,x,y,z,ry,w,h,o){o=o||{};const s=sub(g,x,y,z,ry),hw=w/2,k=o.k||2.3,r=h-alt(hw,k);vidro(s,hw,r,k,VI,.04);moldura(s,hw,r,k,o.t||.16,.26,F,0,5);
  if(!o.semPeitoril)box(s,w+.6,.16,.42,F,0,-.08,.18);if(w>.7)box(s,.06,h-hw*.5,.06,FE,0,(h-hw*.5)/2,.09);for(let yy=1.1;yy<r;yy+=1.25)box(s,w,.05,.06,FE,0,yy,.09);return s;}
 // par de lancetas com óculo em cima, dentro de um arco maior
 function biforio(g,x,y,z,ry,w,h){const s=sub(g,x,y,z,ry),hw=w/2,k=2.1,r=h-alt(hw,k),q=w*.21;vidro(s,hw,r,k,VI,.03);moldura(s,hw,r,k,.3,.42,F,0,7);moldura(s,hw+.3,r,(hw*k+.3)/(hw+.3),.16,.6,E,0,7);
  for(const e of[-1,1]){const l=sub(s,e*w*.25,0,.06);moldura(l,w*.19,r-w*.10,2.2,.07,.2,F,0,5);}cx(s,.16,r+.1,.26,F,0,0,.12);
  const t=malha(s,new T.TorusGeometry(q,.075,5,16),F,0,r+w*.36,.16);for(let i=0;i<4;i++){const a=i*PI/2;haste(s,V(0,r+w*.36,.14),V(Math.cos(a)*q,r+w*.36+Math.sin(a)*q,.14),.035,F,4);}
  box(s,w+1,.22,.62,F,0,-.11,.26);for(let yy=1.5;yy<r;yy+=1.6)box(s,w,.05,.05,FE,0,yy,.09);}
 // florão: bola e ponta dourada
 const florao=(g,x,y,z,k)=>{malha(g,new T.OctahedronGeometry(.2*k,0),OU,x,y+.1*k,z);malha(g,new T.ConeGeometry(.07*k,1.1*k,6),OU,x,y+.75*k,z);const n=malha(g,new T.TorusGeometry(.24*k,.045*k,4,10),OU,x,y+.6*k,z);n.rotation.x=PI/2;};
 // agulha de oito faces com nervuras e folhinhas de pedra subindo pelas quinas
 function agulha(g,x,y,z,r,h,m,o){o=o||{};const n=o.n||8,gi=PI/n;cone(g,r,h,n,m,x,y,z,0);const nf=o.folhas==null?Math.max(3,Math.round(h/2.2)):o.folhas;
  for(let i=0;i<n;i++){const a=i/n*TAU,sx=Math.sin(a),cz=Math.cos(a);if(!o.semNervura)haste(g,V(x+sx*r,y,z+cz*r),V(x,y+h,z),.05+r*.018,o.nerv||m,4);
   for(let j=0;j<nf;j++){const t=(j+.6)/(nf+.6),q=r*(1-t)+.08,f=malha(g,new T.OctahedronGeometry(.10+r*.045*(1-t*.5),0),o.nerv||F,x+sx*q,y+h*t,z+cz*q);f.scale.y=1.5;}}
  florao(g,x,y+h-.15,z,o.fl||Math.max(.7,r*.42));void gi;}
 const empena=(g,w,h,d,m,x,y,z,ry)=>{const s=new T.Shape();s.moveTo(-w/2,0);s.lineTo(w/2,0);s.lineTo(0,h);s.closePath();const e=new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:false});e.translate(0,0,-d/2);return malha(g,e,m,x,y,z,ry);};
 // empena decorada (gablete): triângulo, friso inclinado, folhas na borda e florão
 function gablete(g,w,h,d,x,y,z,ry,o){o=o||{};const s=sub(g,x,y,z,ry);empena(s,w,h,d,o.m||P,0,0,0);const L=Math.hypot(w/2,h);
  for(const e of[-1,1]){const q=box(s,L+.2,.2+w*.012,d+.24,F,e*w/4,h/2,0);q.rotation.z=-e*Math.atan2(h,w/2);const n=o.folhas==null?Math.round(L/1.1):o.folhas;for(let i=1;i<=n;i++){const t=i/(n+1);const f=malha(s,new T.OctahedronGeometry(.13+w*.010,0),F,e*w/2*(1-t)+e*.12,h*t+.22,0);f.scale.y=1.4;}}
  florao(s,0,h,0,o.fl||.9);return s;}
 // pináculo: haste quadrada com quatro gabletes e ponta
 function pinaculo(g,x,y,z,s,h,m){const c=h*.42;cx(g,s,c,s,P,x,y,z);cx(g,s+.22,.16,s+.22,F,x,y+c-.1,z);cx(g,s+.16,.14,s+.16,F,x,y+c*.38,z);
  for(let i=0;i<4;i++){const a=i*PI/2;empena(g,s*.94,s*.95,.14,F,x+Math.sin(a)*s*.5,y+c,z+Math.cos(a)*s*.5,a);if(s>.7){const l=sub(g,x+Math.sin(a)*(s/2+.01),y+c*.46,z+Math.cos(a)*(s/2+.01),a);vidro(l,s*.2,c*.3,2.2,E,.01);}}
  const q=cone(g,s*.62,h-c,4,m||P,x,y+c,z,PI/4);void q;for(let i=0;i<4;i++)for(let j=0;j<3;j++){const t=(j+.8)/3.8,a=PI/4+i*PI/2,r=s*.62*(1-t);const f=malha(g,new T.OctahedronGeometry(.07+s*.06,0),F,x+Math.sin(a)*r,y+c+(h-c)*t,z+Math.cos(a)*r);f.scale.y=1.4;}
  florao(g,x,y+h-.1,z,.35+s*.38);}
 // contraforte em três degraus de topo inclinado (face para +z local)
 function contraforte(g,x,z,ry,w,d,h,o){o=o||{};const s=sub(g,x,0,z,ry),N=o.n||3;cx(s,w+.4,1.9,d+.35,E,0,0,d/2);box(s,w+.55,.2,d+.5,F,0,1.95,d/2);
  for(let i=0;i<N;i++){const y0=i?h*i/N:0,y1=h*(i+1)/N,dd=d*(1-i*.24),ww=w*(1-i*.08);cx(s,ww,y1-y0,dd,P,0,y0,dd/2);const pr=d*.24+.2,c=new T.Shape();c.moveTo(0,0);c.lineTo(pr,0);c.lineTo(0,pr*1.7);c.closePath();const e=new T.ExtrudeGeometry(c,{depth:ww+.16,bevelEnabled:false});e.rotateY(-PI/2);e.translate((ww+.16)/2,0,0);malha(s,e,F,0,y1,dd-pr+.06);
   const l=sub(s,0,y0+(y1-y0)*.34+(i?0:1),dd+.01);if(ww>.8)vidro(l,ww*.24,(y1-y0)*.34,2.2,E,.01);}
  return s;}
 const cordao=(g,x,y,z,s,m)=>{cx(g,s+.42,.3,s+.42,m||F,x,y,z);cx(g,s+.6,.12,s+.6,m||F,x,y+.3,z);};
 // parapeito de arquinhos numa linha de comprimento L (centro x,z; ry vira)
 function parapeito(g,x,y,z,L,ry,h){h=h||1.15;const s=sub(g,x,y,z,ry),n=Math.max(2,Math.round(L/.95)),p=L/n;cx(s,L+.1,.2,.42,F,0,0,0);cx(s,L+.1,.18,.46,F,0,h-.18,0);for(let i=0;i<=n;i++)cx(s,.16,h-.3,.22,F,-L/2+i*p,.15,0);
  for(let i=0;i<n;i++){const a=sub(s,-L/2+(i+.5)*p,h-.30-alt(p*.42,2),0);for(const e of[-1,1]){const sh=new T.Shape(),o=ogiva(p*.42,2,3).slice(0,4);sh.moveTo(-p/2,0);for(const [xx,yy] of o)sh.lineTo(xx,yy);sh.lineTo(0,alt(p*.42,2)+.12);sh.lineTo(-p/2,alt(p*.42,2)+.12);sh.closePath();const q=malha(a,new T.ShapeGeometry(sh),F,0,0,0,e<0?0:PI);q.material=F;}}}

 // ---------- torre quadrada com agulha ----------
 function torre(g,x,z,s,h,o){const hs=s/2;cx(g,s+.9,2,s+.9,E,x,0,z);cx(g,s+1.1,.24,s+1.1,F,x,2,z);cx(g,s,h,s,P,x,0,z);
  for(const y of o.cordoes)cordao(g,x,y,z,s);
  for(let i=0;i<4;i++){const a=PI/4+i*PI/2;if(o.semQuina&&o.semQuina(Math.sin(a),Math.cos(a)))continue;const c=contraforte(g,x+Math.sin(a)*(hs*1.414-.5),z+Math.cos(a)*(hs*1.414-.5),a,s*.2,s*.26,h*.9);pinaculo(c,0,h*.9,s*.07,s*.15,h*.17);}
  for(let i=0;i<4;i++){const a=i*PI/2,nx=Math.round(Math.sin(a)),nz=Math.round(Math.cos(a));for(const j of o.janelas){if(o.semFace&&o.semFace(nx,nz,j[0]))continue;(j[3]?lanceta:biforio)(g,x+nx*(hs+.01),j[0],z+nz*(hs+.01),a,j[1],j[2]);}}
  // coroa: cornija, parapeito, quatro pináculos, gabletes e a agulha saindo de um tambor de oito lados
  cx(g,s+.5,.5,s+.5,F,x,h-.5,z);cx(g,s+1.1,.55,s+1.1,F,x,h,z);for(let i=0;i<4;i++){const a=i*PI/2;parapeito(g,x+Math.sin(a)*(hs+.35),h+.55,z+Math.cos(a)*(hs+.35),s+.5,a,1.2);}
  for(const ex of[-1,1])for(const ez of[-1,1])pinaculo(g,x+ex*(hs+.1),h+.5,z+ez*(hs+.1),s*.17,o.pin||s*1.15,o.cobre?C:P);
  const R=s*.47,ht=o.tambor;malha(g,new T.CylinderGeometry(R,R*1.04,ht,8),P,x,h+.5+ht/2,z,PI/8);malha(g,new T.CylinderGeometry(R*1.12,R*1.12,.4,8),F,x,h+.5+ht,z,PI/8);
  if(ht>1.5)for(let i=0;i<8;i++){const a=i*PI/4,ap=R*Math.cos(PI/8);lanceta(g,x+Math.sin(a)*(ap+.03),h+.9,z+Math.cos(a)*(ap+.03),a,R*.36,ht*.74,{semPeitoril:1,t:.1});gablete(g,R*.74,R*.85,.16,x+Math.sin(a)*(ap+.1),h+.6+ht,z+Math.cos(a)*(ap+.1),a,{fl:.45,folhas:2});}
  agulha(g,x,h+.7+ht,z,R*1.04,o.agulha,C,{nerv:C});}

 // ===== o que fica sempre: torres, muralha, contrafortes =====
 const ext=new T.Group(),fachada=new T.Group(),telhado=new T.Group(),obst=[];
 const TX=13.4,TZ=BZ1+3.35,TS=6.4;   // torres da fachada: à frente do prédio, sem tapar as janelas do meio
 for(const e of[-1,1]){torre(ext,e*TX,TZ,TS,37,{cordoes:[9.4,20.6,31.2],janelas:[[11.2,2.7,8.2],[22.4,2.7,7.8]],tambor:5,agulha:19,pin:8.5,cobre:1,semFace:(nx,nz)=>nz<0,semQuina:(sx,sz)=>sz<0});
  obst.push([e*TX,TZ,TS/2+.3,TS/2+.3]);
  // rosácea pequena e porta cega na base de cada torre
  const f=sub(ext,e*TX,0,TZ+TS/2);rosacea(f,0,33.9,.02,1.55,8);
  const p=sub(f,0,0,0);cx(p,5,.3,1.5,F,0,.02,.5);for(let i=0;i<3;i++)moldura(p,1.15+i*.34,3.2,2,.34,.35+.32*i,i%2?E:F,.02,7);vidro(p,1.15,3.2,2,M.woodDark||FE,.05);cx(p,.12,4.6,.1,FE,0,.1,.08);for(const y of[1,2.6])box(p,2.2,.14,.08,FE,0,y,.09);
  gablete(p,5.4,4.3,.5,0,5.1,.42,0,{folhas:4,fl:1});const m=sub(p,0,6.4,.7);malha(m,new T.TorusGeometry(.5,.09,5,14),F,0,0,0);malha(m,new T.CircleGeometry(.48,14),RO,0,0,-.01);}
 function rosacea(g,x,y,z,R,n){const s=sub(g,x,y,z);malha(s,new T.CircleGeometry(R,36),RO,0,0,.05);malha(s,new T.TorusGeometry(R+.12,R*.075+.05,6,36),F,0,0,.1);malha(s,new T.TorusGeometry(R+.12+R*.11,R*.05+.03,5,36),E,0,0,.08);malha(s,new T.TorusGeometry(R*.3,R*.03+.02,5,18),F,0,0,.12);
  for(let i=0;i<n;i++){const a=i/n*TAU,b=(i+.5)/n*TAU,c=Math.cos,d=Math.sin;haste(s,V(c(a)*R*.3,d(a)*R*.3,.12),V(c(a)*R*.99,d(a)*R*.99,.12),R*.017+.02,F,4);
   malha(s,new T.TorusGeometry(R*(n>10?.145:.19),R*.018+.02,4,12),F,c(b)*R*(n>10?.8:.72),d(b)*R*(n>10?.8:.72),.12);}return s;}

 // torre-mestra atrás: sineira aberta com o núcleo (y=62) e a agulha mais alta da ilha
 {const z=BZ0-7,s=10,hs=5;cx(ext,s+1.2,2.2,s+1.2,E,0,0,z);cx(ext,s+1.4,.26,s+1.4,F,0,2.2,z);cx(ext,s,57.6,s,P,0,0,z);for(const y of[13.6,28,42.4,56.6])cordao(ext,0,y,z,s);
  for(let i=0;i<4;i++){const a=PI/4+i*PI/2;const c=contraforte(ext,Math.sin(a)*(hs*1.414-.6),z+Math.cos(a)*(hs*1.414-.6),a,1.9,2.6,55,{n:4});pinaculo(c,0,55,.6,1.4,13);}
  for(let i=0;i<4;i++){const a=i*PI/2,nx=Math.sin(a),nz=Math.cos(a);for(const e of[-1,1]){const px=x=>nx*(hs+.01)+Math.cos(a)*x,pz=x=>z+nz*(hs+.01)-Math.sin(a)*x;for(const [y,h] of[[4.4,7.6],[16.6,9.6],[30.6,10],[44.8,10.2]]){if(i===0&&y<20)continue;biforio(ext,px(e*2.05),y,pz(e*2.05),a,2.5,h);}}
   // sineira: arco ogival aberto em cada face
   const f=sub(ext,nx*4.35,57.6,z+nz*4.35,a);moldura(f,2.7,5.2,1.9,.7,1.1,P,-.3,9);moldura(f,2.7,5.2,1.9,.24,1.4,F,-.42,9);cx(f,7,1.05,.3,F,0,0,.62);gablete(f,8,7,.5,0,11.1,.5,0,{folhas:6,fl:1.2});rosacea(f,0,13.3,.78,1.05,8);}
  for(const ex of[-1,1])for(const ez of[-1,1]){cx(ext,1.7,11.4,1.7,P,ex*4.15,57.6,z+ez*4.15);pinaculo(ext,ex*4.7,69,z+ez*4.7,1.5,13,C);}
  for(let i=0;i<4;i++){const a=i*PI/2;cx(ext,6.8,1.2,1.2,P,Math.sin(a)*4.35,68,z+Math.cos(a)*4.35,a);}
  cx(ext,11,.6,11,F,0,69,z);for(let i=0;i<4;i++){const a=i*PI/2;parapeito(ext,Math.sin(a)*5.4,69.6,z+Math.cos(a)*5.4,8.4,a,1.4);}
  malha(ext,new T.CylinderGeometry(4.1,4.3,5,8),P,0,72.1,z,PI/8);malha(ext,new T.CylinderGeometry(4.6,4.6,.5,8),F,0,74.6,z,PI/8);
  for(let i=0;i<8;i++){const a=i*PI/4,ap=4.2*Math.cos(PI/8);lanceta(ext,Math.sin(a)*ap,70.2,z+Math.cos(a)*ap,a,1.35,3.7,{semPeitoril:1});gablete(ext,3.1,3.5,.22,Math.sin(a)*(ap+.25),74.7,z+Math.cos(a)*(ap+.25),a,{fl:.7,folhas:3});}
  agulha(ext,0,74.8,z,4.25,36,C,{nerv:C,folhas:13,fl:2});obst.push([0,z,hs+.8,hs+.8]);}

 // torres finas nos dois cantos de trás
 for(const e of[-1,1]){const x=e*(BX+.4),z=BZ0-.2,s=4;torre(ext,x,z,s,TOP+4,{cordoes:[9.4,20.6],janelas:[[11.4,1.3,6,1],[22,1.3,5,1]],tambor:3,agulha:12,pin:5.2,cobre:1,semFace:(nx,nz)=>nx===-e||nz>0,semQuina:(sx,sz)=>sx*e<0||sz>0});obst.push([x+e*1,z-1,1.4,1.4]);}

 // contrafortes encostados nas laterais e arcobotantes que saltam por cima do jardim
 for(const e of[-1,1]){for(const z of[-9,-3,2.5]){const c=contraforte(ext,e*(BX+.45),z,e*PI/2,1.3,1.5,22);pinaculo(c,0,22,.45,1.05,8.5);}
  for(const z of[-10.6,.9]){const xp=BX+4.6,p=contraforte(ext,e*(xp-.9),z,e*PI/2,1.5,1.9,13);pinaculo(p,0,13,.8,1.25,8);obst.push([e*xp,z,1.1,.95]);
   for(const [y0,y1] of[[13.2,20.6],[8.2,14.6]]){const n=9,s=new T.Shape(),x0=xp-.6,x1=BX+.4,pt=[];for(let i=0;i<=n;i++){const t=i/n;pt.push([x0+(x1-x0)*t,y0+(y1-y0)*Math.sin(t*PI/2)]);}
     s.moveTo(x0,y0-.2);for(const [a,b] of pt)s.lineTo(a,b);s.lineTo(x1,y1+1);s.lineTo(x0,y0+(y1-y0)*.62+1);s.closePath();const geo=new T.ExtrudeGeometry(s,{depth:.75,bevelEnabled:false});geo.translate(0,0,-.375);const q=malha(ext,geo,P,0,0,z);if(e<0){q.rotation.y=PI;}
     const a=V(e*x0,y0+(y1-y0)*.62+1.05,z),b=V(e*x1,y1+1.05,z);haste(ext,a,b,.22,F,6);}}}

 // muralha do pátio
 {const RW=29,seg=60,gate=PI/2,ang=(a,b)=>Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)));
  for(let i=0;i<seg;i++){const a=(i+.5)/seg*TAU;if(ang(a,gate)<.15)continue;const x=Math.cos(a)*RW,z=Math.sin(a)*RW,L=TAU*RW/seg*1.06,ry=-a+PI/2;cx(ext,L,1.5,2.3,E,x,0,z,ry);cx(ext,L,6,1.8,P,x,1.4,z,ry);cx(ext,L,.24,2.35,F,x,1.45,z,ry);cx(ext,L,.42,2.3,F,x,7.1,z,ry);
   const s=sub(ext,Math.cos(a)*(RW+.75),7.5,Math.sin(a)*(RW+.75),ry);for(const e of[-1,1]){cx(s,.86,1.05,.5,P,e*L/4,0,0);const c=cone(s,.62,.7,4,F,e*L/4,1.05,0,PI/4);c.scale.z=.7;}
   if(i%2){for(const lado of[1,-1]){const v=sub(ext,Math.cos(a)*(RW+lado*.91),2.4,Math.sin(a)*(RW+lado*.91),ry+(lado<0?PI:0));moldura(v,.62,2,2,.14,.16,F,0,5);vidro(v,.62,2,2,E,.02);}}}
  for(const a of[gate-.2,gate+.2,gate+1.2,gate+2.25,gate+PI,gate-1.2,gate-2.25]){const x=Math.cos(a)*RW,z=Math.sin(a)*RW;torre(ext,x,z,4,12.4,{cordoes:[6.8],janelas:[[8,1.15,3.4,1]],tambor:.8,agulha:9,pin:3.8,cobre:1,semQuina:(sx,sz)=>Math.abs(x)<8&&z>0&&sz>0&&sx*x<0});}   // sem o contraforte que tapava as bandeiras do portão
  // portão da muralha: arco ogival fundo entre as duas torres, com gablete
  const g=sub(ext,0,0,RW),s=new T.Shape();s.moveTo(-5,0);s.lineTo(-5,11);s.lineTo(5,11);s.lineTo(5,0);s.lineTo(2.3,0);for(const [x,y] of ogiva(2.3,2,9).reverse())s.lineTo(x,4+y);s.lineTo(-2.3,0);s.closePath();const e=new T.ExtrudeGeometry(s,{depth:2.6,bevelEnabled:false});e.translate(0,0,-1.3);malha(g,e,P);
  for(const l of[1,-1]){const q=sub(g,0,0,0,l>0?0:PI);for(let i=0;i<3;i++)moldura(q,2.3+i*.36,4,(2.3*2+i*.36)/(2.3+i*.36),.36,.22+.2*(2-i),i%2?E:F,1.28,9);gablete(q,8.4,5.6,.5,0,9.3,1.35,0,{folhas:5,fl:1.3});rosacea(q,0,11.1,1.62,.9,8);}
  cx(g,10.4,.5,3,F,0,11,0);}

 // ===== fachada entre as torres: some junto com a parede da frente quando a câmera olha de fora para dentro =====
 {const z=BZ1+.55,W=10.2,Y0=TOP+.2,HG=17;
  for(const e of[-1,1]){cx(fachada,1.1,Y0,1.2,P,e*5.25,0,z+.3);cx(fachada,1.4,1.9,1.5,E,e*5.25,0,z+.4);pinaculo(fachada,e*5.25,Y0,z+.4,1.15,10.5);
   lanceta(fachada,e*7.75,8.3,z,0,2,16.2,{k:2.4,t:.3});for(const y of[7.4,25.2])cx(fachada,4.4,.36,.8,F,e*7.75,y,z+.2);}
  // pano central com a rosácea
  const s=new T.Shape();s.moveTo(-4.8,12.6);s.lineTo(4.8,12.6);s.lineTo(4.8,Y0);s.lineTo(-4.8,Y0);s.closePath();malha(fachada,new T.ExtrudeGeometry(s,{depth:.55,bevelEnabled:false}),P,0,0,z);
  rosacea(fachada,0,20.1,z+.6,3.75,12);moldura(sub(fachada,0,14.2,z+.5),4.35,3.9,1.75,.3,.35,F,0,10);cx(fachada,9.6,.4,1,F,0,12.5,z+.3);
  for(const [x,y] of[[-3.9,24.9],[3.9,24.9],[-3.9,15],[3.9,15]]){malha(fachada,new T.TorusGeometry(.42,.09,5,12),F,x,y,z+.6);malha(fachada,new T.CircleGeometry(.4,12),RO,x,y,z+.58);}
  // galeria e a grande empena da nave
  cx(fachada,2*W,.6,1.4,F,0,Y0,z+.2);parapeito(fachada,0,Y0+.6,z+.75,2*W-.4,0,1.5);
  gablete(fachada,2*W,HG,.9,0,Y0+.5,z,0,{folhas:13,fl:2.4});for(const [x,y,h] of[[0,Y0+3.2,7.4],[-3,Y0+3.2,5],[3,Y0+3.2,5],[-5.6,Y0+3.2,2.8],[5.6,Y0+3.2,2.8]])lanceta(fachada,x,y,z+.46,0,1.35,h);
  const o=sub(fachada,0,Y0+12.6,z+.48);rosacea(o,0,0,0,1.05,8);
  // portal: quatro arquivoltas em degrau, colunas finas, tímpano com vitral e gablete alto
  const p=sub(fachada,0,.45,0),K0=2,R0=2.45,RT=3.55;for(let i=0;i<5;i++){const hw=R0+i*.46;moldura(p,hw,RT+.2,(R0*K0+i*.46)/hw,.46,.5+i*.62,i%2?E:F,z-.05,10);for(const e of[-1,1])if(i<4){const x=e*(hw+.46),zz=z+.42+i*.62;haste(p,V(x,0,zz+.1),V(x,RT+.15,zz+.1),.12,F,7);malha(p,new T.SphereGeometry(.2,7,5),F,x,RT+.2,zz+.1);malha(p,new T.CylinderGeometry(.2,.24,.3,7),E,x,.15,zz+.1);}}
  {const t=new T.Shape();t.moveTo(-R0,RT+.1);for(const [x,y] of ogiva(R0,K0,8))t.lineTo(x,RT+.2+y);t.lineTo(R0,RT+.1);t.lineTo(2.17,RT+.1);for(let i=0;i<=14;i++){const a=PI*i/14;t.lineTo(Math.cos(a)*2.17,3.35+Math.sin(a)*2.17);}t.lineTo(-2.17,RT+.1);t.closePath();malha(p,new T.ExtrudeGeometry(t,{depth:.2,bevelEnabled:false}),F,0,0,z+.02);
   malha(p,new T.TorusGeometry(.42,.08,5,14),OU,0,6.75,z+.26);malha(p,new T.CircleGeometry(.4,14),RO,0,6.75,z+.24);}
  {const wg=11.8,hg=11.2,y0=6.1,ha=R0+5*.46,ka=(R0*K0+5*.46)/ha,g=gablete(p,wg,hg,.55,0,y0,z+3.1,0,{folhas:9,fl:1.7});g.remove(g.children[0]);
   const q=new T.Shape(),v=ogiva(ha-.05,ka,16).map(([x,y])=>[x,y+RT+.2-y0]).filter(o=>o[1]>=0);q.moveTo(-wg/2,0);q.lineTo(v[0][0],0);for(const [x,y] of v)q.lineTo(x,y);q.lineTo(v[v.length-1][0],0);q.lineTo(wg/2,0);q.lineTo(0,hg);q.closePath();malha(g,new T.ExtrudeGeometry(q,{depth:.55,bevelEnabled:false}),P,0,0,-.275);rosacea(g,0,6.9,.3,.95,8);}
  for(const e of[-1,1]){cx(fachada,1.3,7.4,3.5,P,e*5.35,0,z+1.7);pinaculo(fachada,e*5.45,7.4,z+3,1.15,7.4);obst.push([e*4.95,BZ1+2.4,1.25,1.95]);}
  cx(fachada,9.8,.5,4,F,0,0,BZ1+2);}

 // ===== telhados (somem ao entrar) =====
 {const zc=(BZ0+BZ1)/2,Y0=TOP+.8,D=(BZ1-BZ0)+1.2,W=2*BX+1.6,cum=(g,x0,x1,y,z,ao)=>{const n=Math.round((x1-x0)/1.1);for(let i=0;i<=n;i++){const u=x0+(x1-x0)*i/n,x=ao?z:u,zz=ao?u:z;malha(g,new T.ConeGeometry(.13,i%4?.8:1.5,4),FE,x,y+(i%4?.4:.75),zz);}box(g,ao?.3:x1-x0,.24,ao?x1-x0:.3,F,ao?z:(x0+x1)/2,y,ao?(x0+x1)/2:z);};
  cx(telhado,2*BX+.9,1,BZ1-BZ0+.9,F,0,TOP,zc);
  empena(telhado,D,13,W,A,0,Y0,zc,PI/2);cum(telhado,-W/2,W/2,Y0+13,zc,false);for(const e of[-1,1]){const q=sub(telhado,e*(W/2+.02),Y0,zc,e*PI/2);gablete(q,D+.3,13.3,.5,0,0,0,0,{folhas:9,fl:1.6});for(const [x,h] of[[-3,4.6],[0,7],[3,4.6]])lanceta(q,x,1.4,.27,0,1.3,h);}
  empena(telhado,20,16.4,D-.4,A,0,Y0,zc+.1);cum(telhado,BZ0,BZ1-.4,Y0+16.4,0,true);
  // mansardas pontudas nas águas laterais
  for(const f of[-1,1])for(const x of[-12.6,12.6]){const q=sub(telhado,x,Y0+1.3,zc+f*(D/2-1.6),f>0?0:PI);cx(q,2.3,2.8,3.4,P,0,-.4,-1.3);lanceta(q,0,.1,.42,0,1.1,2.1,{semPeitoril:1,t:.12});empena(q,3,3.6,4.6,A,0,2.4,-1.7);gablete(q,3.1,3.7,.26,0,2.4,.48,0,{folhas:3,fl:.7});}
  for(const e of[-1,1])parapeito(telhado,e*(BX+.4),TOP+1,zc,BZ1-BZ0-3,PI/2,1.3);}
 // estandartes: [largura, altura, tipo, x, y do varão, z]
 const panos=[];for(const e of[-1,1]){panos.push([1.7,8.6,'red',e*5.3,18.4,BZ1+1.62]);panos.push([1.9,6.6,'red',e*TX,20.2,TZ+TS/2+.62]);panos.push([1.3,3.6,'red',e*3.72,8.6,30.75]);}
 for(const [w,,,x,y,z] of panos){const g=ext;box(g,w+.34,.12,.12,OU,x,y+.04,z-.04);for(const e of[-1,1]){box(g,.1,.12,.55,OU,x+e*w*.45,y+.04,z-.3);malha(g,new T.SphereGeometry(.1,7,5),OU,x+e*(w/2+.17),y+.04,z-.04);}}
 return {ext,fachada,telhado,obst,panos,vitral:RO,pedra:P,friso:F,escura:E,alt,ogiva};
};
})();
