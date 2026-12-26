/* Ruínas antigas pelo mapa (site v110): os mesmos construtores das minas, à vista.
   - lajes(): piso de pedras grandes e gastas, cada uma cortada num formato, rachada, com vãos por onde sai o capim; segue o terreno;
   - coluna(), mureta(), blocos, arco quebrado, relógio de estrelas (esfera armilar) e arena de degraus em anel, com hera;
   - portico(): entrada das quatro minas — colunas com capitel dourado, vergas recuadas, degraus e muros caídos;
   - cinco lugares: Arena do Leste, Observatório Caído, Portal do Vale, Terraço do Oeste e o topo do monte da Vila da Montanha.
   Os lugares aplainam o terreno (arcanoPits) e tiram a floresta (arcanoRuinas, lido por ilha-central.js). */
(function(){
'use strict';
const T=window.THREE,O=window.arcanoObjetos;if(!T||!O||!O.NAT)return;
const PI=Math.PI,TAU=PI*2,{torno,tubo,Folhas,F}=O,{nc,matNat,geoPedra}=O.NAT,V=(x,y,z)=>new T.Vector3(x,y,z);
const rng=s=>{s=(s>>>0)||1;return()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;};};
const sm=(a,b,t)=>{t=Math.min(1,Math.max(0,(t-a)/(b-a)));return t*t*(3-2*t);};
const LUG=[{id:'arena',nome:'Arena do Leste',g:9.7,x:250,z:-108,r:21,ch:16,dx:-.5,dz:-.86},{id:'obs',nome:'Observatório Caído',g:12.46,x:106,z:-64,r:17,ch:12.5,dx:.3,dz:.95},
 {id:'portal',nome:'Portal do Vale',g:-4,x:-88,z:44,r:16,ch:11.5,dx:.6,dz:-.8},{id:'oeste',nome:'Terraço do Oeste',g:9.17,x:-250,z:-100,r:16,ch:11.5,dx:.9,dz:-.3}];
window.arcanoRuinas=LUG;
{const ant=window.arcanoPits;window.arcanoPits=(x,z,y0)=>{let y=ant?ant(x,z,y0):y0;for(const l of LUG){const dx=x-l.x,dz=z-l.z,m=l.ch+9;if(dx>m||dx<-m||dz>m||dz<-m)continue;const d=Math.hypot(dx,dz);if(d<m)y+=(l.g-y)*(1-sm(l.ch-1,m,d));}return y;};}
(window.arcanoNoGrass=window.arcanoNoGrass||[]).push((x,z)=>{for(const l of LUG){const d=Math.hypot(x-l.x,z-l.z);if(d<l.ch-2.4)return ((Math.sin(x*12.9+z*78.2)*43758.5)%1+1)%1>.1;}return false;});

/* ---------- texturas: laje gasta (repete) ---------- */
let ML=null;
function matLaje(){if(ML)return ML;const S=1024,c=document.createElement('canvas'),b=document.createElement('canvas');c.width=c.height=b.width=b.height=S;const g=c.getContext('2d'),q=b.getContext('2d'),R=rng(71);g.fillStyle='#a3957c';g.fillRect(0,0,S,S);q.fillStyle='#8c8c8c';q.fillRect(0,0,S,S);
 const rep=(x,y,r,f)=>{for(const dx of [-S,0,S])for(const dy of [-S,0,S])if(x+dx>-r&&x+dx<S+r&&y+dy>-r&&y+dy<S+r)f(x+dx,y+dy);};
 for(let i=0;i<130;i++){const r=50+R()*120,col=['186,170,142','128,114,96','152,146,134','196,180,150','120,122,118'][Math.floor(R()*5)],a=.14+R()*.2;rep(R()*S,R()*S,r,(x,y)=>{const m=g.createRadialGradient(x,y,2,x,y,r);m.addColorStop(0,`rgba(${col},${a})`);m.addColorStop(1,`rgba(${col},0)`);g.fillStyle=m;g.fillRect(x-r,y-r,2*r,2*r);});}
 for(let i=0;i<900;i++){const l=20+R()*70,an=-.5+R()*1.0,cl=R()<.5,w=2+R()*9,a=.05+R()*.1;rep(R()*S,R()*S,l,(x,y)=>{g.strokeStyle=cl?`rgba(226,212,184,${a})`:`rgba(74,62,54,${a})`;g.lineWidth=w;g.lineCap='round';g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(an)*l,y+Math.sin(an)*l);g.stroke();});}
 for(let i=0;i<15;i++){const x0=R()*S,y0=R()*S,sd=R()*1e9;rep(x0,y0,170,(x,y)=>{const r=rng(sd);let a=r()*TAU,X=x,Y=y;for(const [k,co,w] of [[g,'rgba(74,62,52,.5)',2.2],[q,'rgba(60,60,60,.6)',3]]){const r2=rng(sd+1);X=x;Y=y;let an=a;k.strokeStyle=co;k.lineWidth=w;k.beginPath();k.moveTo(X,Y);for(let j=0;j<8;j++){an+=(r2()-.5)*1.1;X+=Math.cos(an)*20;Y+=Math.sin(an)*20;k.lineTo(X,Y);}k.stroke();}});}
 for(let i=0;i<60;i++){const r=3+R()*9;rep(R()*S,R()*S,r,(x,y)=>{g.fillStyle='rgba(66,56,48,.3)';g.beginPath();g.ellipse(x,y,r,r*.6,1,0,7);g.fill();q.fillStyle='rgba(50,50,50,.7)';q.beginPath();q.ellipse(x,y,r,r*.6,1,0,7);q.fill();});}
 const t=new T.CanvasTexture(c),u=new T.CanvasTexture(b);t.colorSpace=T.SRGBColorSpace;for(const v of [t,u]){v.wrapS=v.wrapT=T.RepeatWrapping;v.anisotropy=8;}
 return ML=new T.MeshStandardMaterial({name:'laje de ruína',map:t,bumpMap:u,bumpScale:1,roughness:1,vertexColors:true});}

// a mesma pedra para peças que entram em fusões sem cor por vértice
let MP=null;const matPedra=()=>{if(!MP){MP=matLaje().clone();MP.vertexColors=false;MP.name='pedra de ruína';}return MP;};

/* ---------- montador ---------- */
function Obra(){const B=new Map(),N=new T.Vector3(),P=new T.Vector3();let M=new T.Matrix4(),nm=new T.Matrix3();const A={
 // geometria com UV pronta; cor multiplica (só na laje)
 add(m,g,cor){if(!g.attributes.normal)g.computeVertexNormals();nm.getNormalMatrix(M);let b=B.get(m);if(!b)B.set(m,b={P:[],N:[],U:[],C:[],I:[]});{const b0=b.P.length/3,ix=g.index,n=ix?ix.count:g.attributes.position.count;for(let i=0;i<n;i++)b.I.push(b0+(ix?ix.getX(i):i));}const p=g.attributes.position,n=g.attributes.normal,u=g.attributes.uv,c=g.attributes.color;for(let i=0;i<p.count;i++){P.fromBufferAttribute(p,i).applyMatrix4(M);N.fromBufferAttribute(n,i).applyMatrix3(nm).normalize();b.P.push(P.x,P.y,P.z);b.N.push(N.x,N.y,N.z);b.U.push(u?u.getX(i):0,u?u.getY(i):0);const k=cor||[1,1,1];b.C.push(k[0]*(c?c.getX(i):1),k[1]*(c?c.getY(i):1),k[2]*(c?c.getZ(i):1));}},
 em(x,y,z,ry,f,rx,rz){const a=M;M=a.clone().multiply(new T.Matrix4().makeRotationFromEuler(new T.Euler(rx||0,ry||0,rz||0,'YXZ')).setPosition(x,y,z));f();M=a;},
 grupo(g){g.updateMatrixWorld(true);g.traverse(m=>{if(!m.isMesh)return;const q=m.geometry.clone();q.applyMatrix4(m.matrixWorld);A.add(m.material,q);});},
 fim(cena,nome){const G=new T.Group();G.name=nome;for(const [m,b] of B){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(b.P,3));g.setAttribute('normal',new T.Float32BufferAttribute(b.N,3));g.setAttribute('uv',new T.Float32BufferAttribute(b.U,2));if(m.vertexColors)g.setAttribute('color',new T.Float32BufferAttribute(b.C,3));g.setIndex(b.P.length/3>65535?new T.Uint32BufferAttribute(b.I,1):new T.Uint16BufferAttribute(b.I,1));g.computeBoundingSphere();const q=new T.Mesh(g,m);q.name=nome;q.castShadow=!/vidro|laje/.test(m.name||'');q.receiveShadow=true;G.add(q);}cena.add(G);B.clear();return G;}};return A;}
const TOM=[[1.02,1,.95],[.9,.9,.9],[1.08,1.03,.94],[.96,.93,.88],[.86,.88,.9],[1.1,1.06,1]];
// pedra talhada: caixa com quinas gastas, UV em metros na textura da laje
function talhada(w,h,d,R,g0){g0=g0==null?.05:g0;const g=new T.BoxGeometry(w,h,d,3,3,3),p=g.attributes.position,k=new Map();for(let i=0;i<p.count;i++){let x=p.getX(i),y=p.getY(i),z=p.getZ(i);const id=Math.round(x*1e3)+','+Math.round(y*1e3)+','+Math.round(z*1e3);let o=k.get(id);if(!o){const ex=Math.abs(x)>w/2-1e-3,ey=Math.abs(y)>h/2-1e-3,ez=Math.abs(z)>d/2-1e-3,n=ex+ey+ez,c=n>=3?g0*(1+R()*1.6):n===2?g0*(.35+R()*.5):0;o=[x-(ex?Math.sign(x)*c:0)+(R()-.5)*g0*.3,y-(ey?Math.sign(y)*c:0),z-(ez?Math.sign(z)*c:0)+(R()-.5)*g0*.3];k.set(id,o);}p.setXYZ(i,...o);}
 g.computeVertexNormals();const n=g.attributes.normal,u=g.attributes.uv,a=R()*7,b=R()*7;for(let i=0;i<p.count;i++){const nx=Math.abs(n.getX(i)),ny=Math.abs(n.getY(i)),nz=Math.abs(n.getZ(i)),f=Math.floor(i/16);if(f===2||f===3)u.setXY(i,p.getX(i)/3+a,p.getZ(i)/3+b);else if(f<2)u.setXY(i,p.getZ(i)/3+a,p.getY(i)/3+b);else u.setXY(i,p.getX(i)/3+a,p.getY(i)/3+b);}return g;}
const tom=R=>TOM[Math.floor(R()*TOM.length)];
const bl=(A,R,w,h,d,x,y,z,ry,rx,rz,g)=>A.em(x,y,z,ry||0,()=>A.add(matLaje(),talhada(w,h,d,R,g),tom(R)),rx,rz);

/* ---------- piso de lajes ---------- */
// dentro(x,z) → 0..1 (chance de ter pedra); alt(x,z) = altura do chão
function lajes(A,cx,cz,raio,cel,sd,dentro,alt,o){o=o||{};const R=rng(sd),n=Math.ceil(raio/cel)+1,pt=new Map(),key=(i,j)=>i*1000+j;for(let j=-n-2;j<=n+2;j++)for(let i=-n-2;i<=n+2;i++)pt.set(key(i,j),[cx+(i+(j&1?.5:0)+(R()-.5)*.62)*cel*1.12,cz+(j+(R()-.5)*.62)*cel*.9]);
 const out=[];for(let j=-n;j<=n;j++)for(let i=-n;i<=n;i++){const p=pt.get(key(i,j)),ch=dentro(p[0],p[1]);if(R()>ch)continue;let P=[[-3,-3],[3,-3],[3,3],[-3,3]].map(v=>[p[0]+v[0]*cel,p[1]+v[1]*cel]);
  for(let b=-2;b<=2;b++)for(let a=-2;a<=2;a++){if(!a&&!b)continue;const q=pt.get(key(i+a,j+b));if(!q)continue;const dx=q[0]-p[0],dz=q[1]-p[1],mx=(q[0]+p[0])/2,mz=(q[1]+p[1])/2,f=v=>(v[0]-mx)*dx+(v[1]-mz)*dz,Q=[];for(let k=0;k<P.length;k++){const u=P[k],w=P[(k+1)%P.length],fu=f(u),fw=f(w);if(fu<=0)Q.push(u);if(fu*fw<0){const t=fu/(fu-fw);Q.push([u[0]+(w[0]-u[0])*t,u[1]+(w[1]-u[1])*t]);}}P=Q;if(P.length<3)break;}
  if(P.length<3)continue;let mx=0,mz=0;for(const v of P){mx+=v[0]/P.length;mz+=v[1]/P.length;}
  // quinas quebradas e lados levemente tortos
  const Q=[];P.forEach((u,k)=>{const w=P[(k+1)%P.length],L=Math.hypot(w[0]-u[0],w[1]-u[1]);if(L<.12){Q.push(u);return;}const t=Math.min(.22,.13/L+R()*.08);Q.push([u[0]+(w[0]-u[0])*t,u[1]+(w[1]-u[1])*t],[u[0]+(w[0]-u[0])*.5+(R()-.5)*.09,u[1]+(w[1]-u[1])*.5+(R()-.5)*.09],[u[0]+(w[0]-u[0])*(1-t),u[1]+(w[1]-u[1])*(1-t)]);});
  const enc=(v,g)=>{const d=Math.hypot(v[0]-mx,v[1]-mz)||1;return [mx+(v[0]-mx)*(1-g/d),mz+(v[1]-mz)*(1-g/d)];};const jv=.05+R()*.05,h=(o.h||.09)+R()*.045,tx=(R()-.5)*.03,tz=(R()-.5)*.03,cor=tom(R),y=(v,e)=>alt(v[0],v[1])+h+e+(v[0]-mx)*tx+(v[1]-mz)*tz;
  const T0=Q.map(v=>enc(v,jv+.075)),T1=Q.map(v=>enc(v,jv)),P3=[],C=[],U=[];const us=(R()-.5)*8,vs=(R()-.5)*8,an=R()*TAU,ca=Math.cos(an)/3.4,sa=Math.sin(an)/3.4,put=(v,yy,k)=>{P3.push(v[0],yy,v[1]);U.push((v[0]-mx)*ca+(v[1]-mz)*sa+us,(v[1]-mz)*ca-(v[0]-mx)*sa+vs);C.push(k,k,k);};
  const m=Q.length,yc=y([mx,mz],.012);for(let k=0;k<m;k++){const e=(k+1)%m;put([mx,mz],yc,1.04);put(T0[e],y(T0[e],0),1);put(T0[k],y(T0[k],0),1);
   put(T0[k],y(T0[k],0),1.1);put(T0[e],y(T0[e],0),1.1);put(T1[e],y(T1[e],-.045),.82);put(T0[k],y(T0[k],0),1.1);put(T1[e],y(T1[e],-.045),.82);put(T1[k],y(T1[k],-.045),.82);
   put(T1[k],y(T1[k],-.045),.62);put(T1[e],y(T1[e],-.045),.62);put(T1[e],y(T1[e],-.4),.4);put(T1[k],y(T1[k],-.045),.62);put(T1[e],y(T1[e],-.4),.4);put(T1[k],y(T1[k],-.4),.4);}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P3,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.computeVertexNormals();if(g.attributes.normal.getY(0)<0){for(const [k,s] of [['position',3],['uv',2],['color',3]]){const a=g.attributes[k].array;for(let i=0;i<a.length;i+=3*s)for(let q=0;q<s;q++){const t=a[i+s+q];a[i+s+q]=a[i+2*s+q];a[i+2*s+q]=t;}}g.computeVertexNormals();}
  A.add(matLaje(),g,cor);out.push({x:mx,z:mz,r:cel*.55});}
 return out;}

/* ---------- peças ---------- */
const hera=(f,R,x,y,z,nx,nz,n,L)=>{for(let i=0;i<n;i++){const u=R(),q=(R()-.5)*(.5+u*.5);f.add(V(x-nz*q+nx*.03,y-u*L,z+nx*q+nz*.03),V(nx*.5-nz*(R()-.5),-.75-R()*.4,nz*.5+nx*(R()-.5)),.2+R()*.1,.18,R()<.22?F.clara:F.videira,.5,(R()-.5)*.6,1);}};
// h: altura do fuste; quebrada: sem capitel, topo lascado
function coluna(A,x,y,z,h,o){o=o||{};const R=rng(o.s||((x*31+z*17)|0)+7),r=o.r||.52,f=Folhas(),ry=o.ry==null?R()*.5:o.ry;A.em(x,y,z,ry,()=>{
  bl(A,R,r*3.1,.55,r*3.1,0,.05,0);bl(A,R,r*2.75,.34,r*2.75,0,.48,0);let yy=.64;const n=Math.max(1,Math.round(h/(r*1.75))),dh=h/n;
  if(o.quadrada)for(let i=0;i<n;i++){bl(A,R,r*2,dh-.02,r*2,(R()-.5)*.03,yy+dh/2,(R()-.5)*.03,(R()-.5)*.03);for(const s of [-1,1])for(const e of [0,1]){A.em(0,yy+dh/2,0,e*PI/2,()=>A.add(matLaje(),talhada(r*1.1,dh*.62,.06,R,.02).translate(0,0,s*(r+.015)),[.8,.78,.74]));}yy+=dh;}
  else{for(let i=0;i<n;i++){const g=torno([[r*.97,0],[r*1.0,.04],[r*(1-.02*i),dh*.5],[r*(1-.02*(i+1)),dh-.05],[r*.95*(1-.02*(i+1)),dh]],20),p=g.attributes.position,u=g.attributes.uv;for(let k=0;k<p.count;k++){const a=Math.atan2(p.getZ(k),p.getX(k)),q=1-.05*Math.pow(Math.abs(Math.sin(a*8)),3);let Y=p.getY(k);if(o.quebrada&&i===n-1&&Y>dh*.4)Y+=(Math.sin(a*2+R()*.1)+.4*Math.sin(a*5))*dh*.12;p.setXYZ(k,p.getX(k)*q,Y,p.getZ(k)*q);u.setXY(k,u.getX(k)*2.1+i*.37,Y/3+i*.61);}g.computeVertexNormals();A.em((R()-.5)*.04,yy,(R()-.5)*.04,R(),()=>A.add(matLaje(),g,tom(R)));yy+=dh;}
   if(o.quebrada)A.add(matNat(),geoPedra(r*.93,(o.s||3)+9,{d:1,sy:.42,cel:14,musgo:.5}).translate(0,yy-.12,0));}
  if(!o.quebrada){// colarinho, capitel que abre para fora com a greca dourada nas quatro faces, ábaco
   bl(A,R,r*2.35,.2,r*2.35,0,yy+.1,0);const H=r*1.55,w0=r*1.02,w1=r*1.62,P=[],U=[];for(let i=0;i<4;i++){const c=a=>[[-1,1],[1,1],[1,-1],[-1,-1]][(a+4)%4],q=[c(i),c(i+1)],v=[[q[0][0]*w0,yy+.2,q[0][1]*w0],[q[1][0]*w0,yy+.2,q[1][1]*w0],[q[1][0]*w1,yy+.2+H,q[1][1]*w1],[q[0][0]*w1,yy+.2+H,q[0][1]*w1]],t=[[0,0],[1,0],[1,1],[0,1]];for(const k of [0,1,2,0,2,3]){P.push(...v[k]);U.push(...t[k]);}}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.computeVertexNormals();A.add(matGlifo(),g);
   bl(A,R,w1*2+.16,.3,w1*2+.16,0,yy+.2+H+.15,0);yy+=.2+H+.3;}
  if(o.hera!==0)for(let k=0;k<3;k++){const a=R()*TAU,e=o.quadrada?r*1.05:r;hera(f,R,Math.cos(a)*e,yy-R()*.7,Math.sin(a)*e,Math.cos(a),Math.sin(a),26,h*(.4+R()*.4));}
  const G=new T.Group();if(f.malha(G))A.grupo(G);});return y+.64+h;}
let MG=null;
function matGlifo(){if(MG)return MG;const S=256,c=document.createElement('canvas'),e=document.createElement('canvas');c.width=c.height=e.width=e.height=S;const M=matNat().map.image,g=c.getContext('2d'),q=e.getContext('2d');g.drawImage(M,256,768,256,256,0,0,S,S);q.drawImage(M,256,768,256,256,0,0,S,S);const d=q.getImageData(0,0,S,S);for(let i=0;i<d.data.length;i+=4){const k=Math.max(0,Math.min(1,(d.data[i]-d.data[i+2]-70)/90));d.data[i]*=k;d.data[i+1]*=k;d.data[i+2]*=k;}q.putImageData(d,0,0);const t=new T.CanvasTexture(c),u=new T.CanvasTexture(e);t.colorSpace=u.colorSpace=T.SRGBColorSpace;t.anisotropy=u.anisotropy=4;return MG=new T.MeshStandardMaterial({name:'capitel dourado',map:t,emissive:new T.Color('#ffc050'),emissiveMap:u,emissiveIntensity:.55,roughness:.7});}
// mureta em ruína: fiadas que vão sumindo para um lado
function mureta(A,x0,z0,x1,z1,h,alt,sd,cai){const R=rng(sd),L=Math.hypot(x1-x0,z1-z0),ry=-Math.atan2(z1-z0,x1-x0),n=Math.max(1,Math.round(h/.52)),f=Folhas();for(let k=0;k<n;k++){let s=(k%2)*.45;while(s<L-.3){const w=Math.min(L-s,.8+R()*.75),t=(s+w/2)/L,te=1-(cai||.8)*t+.25*Math.sin(t*9+sd);if(k/n<te&&R()>.05){const x=x0+(x1-x0)*t,z=z0+(z1-z0)*t,y=alt(x,z)-.12+k*.5;bl(A,R,w-.03,.5,.62+R()*.08,x,y+.25,z,ry+(R()-.5)*.05);if(k===Math.floor(te*n)-1&&R()<.45)hera(f,R,x+Math.sin(ry)*.33,y+.55,z+Math.cos(ry)*.33,Math.sin(ry),Math.cos(ry),16,.9);}s+=w;}}
 for(let i=0;i<Math.round(L/1.6);i++){const t=.45+R()*.6,x=x0+(x1-x0)*t+(R()-.5)*2.6,z=z0+(z1-z0)*t+(R()-.5)*2.6;bl(A,R,.45+R()*.5,.35+R()*.2,.45+R()*.3,x,alt(x,z)+.12,z,R()*6,(R()-.5)*.5,(R()-.5)*.5);}const G=new T.Group();if(f.malha(G))A.grupo(G);}
// moita de folhas com flores amarelas
function moita(A,x,y,z,s,sd,flor){const R=rng(sd),f=Folhas(),G=new T.Group();for(let i=0;i<90;i++){const u=1-1.15*(i+.5)/90,a=i*2.39996,q=Math.sqrt(Math.max(0,1-u*u)),d=V(Math.cos(a)*q,u,Math.sin(a)*q),k=.75+R()*.35;f.add(V(d.x*s*.62*k,Math.max(.02,d.y*s*.55*k+.1*s),d.z*s*.62*k),V(d.x+(R()-.5)*.6,.65+d.y*.4,d.z+(R()-.5)*.6),(.36+R()*.14)*s,.24*s,i%4===0?F.clara:F.ficus,1,(R()-.5)*.6,1);}
 if(flor)for(let i=0;i<9;i++){const u=.95-.75*i/9,a=i*2.4,q=Math.sqrt(1-u*u);O.florSolta(f,Math.cos(a)*q*s*.72,u*s*.66+.12*s,Math.sin(a)*q*s*.72,.1*s+.03,F[flor],V(Math.cos(a)*q*.7,.8,Math.sin(a)*q*.7).normalize());}f.malha(G);A.em(x,y,z,0,()=>A.grupo(G));}
// degraus em anel, com trechos caídos
function anel(A,R,r0,r1,h,alt,cx,cz,falha,abre){const n=Math.max(8,Math.round(TAU*(r0+r1)/2/1.7));for(let i=0;i<n;i++){const a=(i+.5)/n*TAU;if(abre&&abre(a))continue;if(R()<falha)continue;const rm=(r0+r1)/2,x=cx+Math.cos(a)*rm,z=cz+Math.sin(a)*rm;bl(A,R,TAU*rm/n-.05,h+.5,r1-r0,x,alt(x,z)-.25+h/2+(R()-.5)*.03,z,PI/2-a+(R()-.5)*.03,(R()-.5)*.02,(R()-.5)*.02);}}
// esfera armilar de latão em base de pedra
function armilar(A,x,y,z,s){const la=O.mat('latao'),R=rng(4);A.em(x,y,z,.4,()=>{bl(A,R,3.0,.4,3.0,0,.1,0);bl(A,R,2.3,.4,2.3,0,.48,0);const p=torno([[1.0,0],[1.0,.1],[.62,.24],[.5,.9],[.66,1.2],[.82,1.3],[.82,1.42],[0,1.42]],16),u=p.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)*1.6,u.getY(i)*.6);A.add(matLaje(),p.translate(0,.66,0),[1,.98,.94]);const yc=2.1+1.35*s;
  const an=(r,t,rx,ry,m)=>{const g=new T.TorusGeometry(r*s,t*s,6,48);g.scale(1,1,2.6);g.rotateX(rx);g.rotateY(ry);g.translate(0,yc,0);A.add(m||la,g);};an(1.3,.045,0,0);an(1.2,.04,PI/2,0);an(1.12,.035,1.1,.4);an(1.02,.03,.5,1.3);{const g=new T.SphereGeometry(.34*s,18,12);g.translate(0,yc,0);A.add(la,g);}A.add(la,tubo([[-.55*s,yc-1.32*s,0],[.55*s,yc+1.32*s,0]],.035*s,7));
  for(const q of [-1,1])A.add(la,tubo([[q*.15,2.05,0],[q*.8*s,2.3,0],[q*1.32*s,yc-.5*s,0],[q*1.32*s,yc,0]],[.09,.08,.06,.05],7));for(let i=0;i<7;i++){const a=i/7*TAU,g=new T.SphereGeometry(.085*s,9,7);g.translate(Math.cos(a)*1.2*s,yc,Math.sin(a)*1.2*s);A.add(matGlifo(),g);}});}
// roda gravada no centro da praça: disco de pedra com círculos e estrela em baixo-relevo
let MD=null;
function matDisco(){if(MD)return MD;const S=1024,c=document.createElement('canvas'),b=document.createElement('canvas');c.width=c.height=b.width=b.height=S;const g=c.getContext('2d'),q=b.getContext('2d');g.drawImage(matLaje().map.image,0,0);q.fillStyle='#a0a0a0';q.fillRect(0,0,S,S);const de=(f,w)=>{for(const [k,co,o] of [[g,'rgba(238,222,190,.5)',3],[g,'rgba(56,46,40,.8)',0],[q,'#202020',0]]){k.save();k.translate(S/2+o,S/2+o);k.strokeStyle=co;k.lineWidth=w;k.beginPath();f(k);k.stroke();k.restore();}};
 for(const [r,w] of [[490,12],[452,5],[330,9],[310,4],[150,9]])de(k=>k.arc(0,0,r,0,7),w);de(k=>{for(let i=0;i<=16;i++){const a=i*PI/8,r=i%2?120:300;k[i?'lineTo':'moveTo'](Math.sin(a)*r,Math.cos(a)*r);}},9);for(let i=0;i<24;i++)de(k=>{const a=i/24*TAU;k.moveTo(Math.cos(a)*334,Math.sin(a)*334);k.lineTo(Math.cos(a)*448,Math.sin(a)*448);},6);
 for(let i=0;i<24;i++)de(k=>{const a=(i+.5)/24*TAU,x=Math.cos(a)*391,y=Math.sin(a)*391;if(i%3===0)k.arc(x,y,20,0,7);else if(i%3===1){k.moveTo(x-16,y-16);k.lineTo(x+16,y+16);k.moveTo(x+16,y-16);k.lineTo(x-16,y+16);}else{k.moveTo(x,y-22);k.lineTo(x+18,y+12);k.lineTo(x-18,y+12);k.closePath();}},6);for(let i=0;i<7;i++)de(k=>{const a=i/7*TAU;k.arc(Math.cos(a)*92,Math.sin(a)*92,20,0,7);},7);
 const t=new T.CanvasTexture(c),u=new T.CanvasTexture(b);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return MD=new T.MeshStandardMaterial({name:'laje gravada',map:t,bumpMap:u,bumpScale:1.6,roughness:1});}
function disco(A,x,y,z,r,h){const g=new T.CircleGeometry(r,48);g.rotateX(-PI/2);g.translate(x,y+h,z);A.add(matDisco(),g);const c=new T.CylinderGeometry(r,r*1.02,h+.4,48,1,true),u=c.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)*r*2,u.getY(i)*.2);c.translate(x,y+h/2-.2,z);A.add(matLaje(),c,[.85,.83,.8]);}
// arco partido: dois pilares, aduelas até onde a pedra aguentou
function arcoCaido(A,x,y,z,ry,w,h,sd){const R=rng(sd),f=Folhas();A.em(x,y,z,ry,()=>{for(const s of [-1,1]){let yy=-.2;while(yy<h){bl(A,R,1.25+(R()-.5)*.08,.68,1.25,s*(w/2+.6),yy+.34,0,(R()-.5)*.04);yy+=.68;}bl(A,R,1.7,.36,1.65,s*(w/2+.6),h+.3,0);}
  const n=11,r=w/2+.35;for(let i=0;i<n;i++){const a=PI*(i+.5)/n;if(i>6&&i<9)continue;bl(A,R,.78,.8,1.1,Math.cos(PI-a)*r,h+.45+Math.sin(a)*r,0,0,0,(PI-a)-PI/2,.04);}
  bl(A,R,.8,.75,1.05,w*.2,.25,1.9,.5,.4,.3);bl(A,R,.8,.75,1.05,w*.38,.22,-1.7,1.2,.2,.9);for(const s of [-1,1])for(const e of [-1,1])hera(f,R,s*(w/2+.6),h+.3,e*.66,0,e,34,h*.75);const G=new T.Group();f.malha(G);A.grupo(G);});}

/* ---------- entrada das minas (sistema local da mina: boca em z=PZ, +z para fora) ---------- */
function portico(ext,s,o){const {PZ,TW,TH,O:OB}=o,A=Obra(),R=rng(s.seed*13),f=Folhas(),yL=o.yL,X=TW/2;
 // vergas e ombreiras recuadas (três degraus para dentro), sem estreitar a passagem
 for(const [k,d,z] of [[0,.0,.25],[1,.42,.75],[2,.84,1.2]])for(const q of [-1,1]){let y=-.2;const H=TH+.25+k*.42;while(y<H-.05){const h=Math.min(.78,H-y);bl(A,R,.46,h-.015,.62,q*(X+.25+d),y+h/2,PZ+z,0,0,0,.035);y+=h;}}
 for(const [k,d,z] of [[0,.0,.25],[1,.42,.75],[2,.84,1.2]]){const w=TW+1.0+d*2,H=TH+.25+k*.42;for(const q of [-1,1])bl(A,R,w/2-.01,.5,.64,q*w/4,H+.24,PZ+z,0,0,0,.035);}
 // friso com a greca e cornija
 bl(A,R,TW+4.1,.55,1.5,0,TH+1.62,PZ+1.1);{const w=TW+1.6,n=5;for(let i=0;i<n;i++){const g=nc(new T.PlaneGeometry(w/n-.08,.72),13);g.translate(-w/2+(i+.5)*w/n,TH+2.28,PZ+1.72);A.add(matNat(),g);}bl(A,R,TW+3.6,.8,1.2,0,TH+2.28,PZ+1.05);bl(A,R,TW+4.7,.36,1.75,0,TH+2.85,PZ+1.15);bl(A,R,TW+2.6,.5,1.2,-.35,TH+3.25,PZ+1.0,0,0,.02);bl(A,R,1.4,.5,1.1,-1.0,TH+3.7,PZ+1.0,.1);}
 // colunas quadradas com capitel dourado, uma de cada lado
 for(const q of [-1,1]){const x=q*(X+2.05),z=PZ+2.55,y=yL(x,z)-.1;coluna(A,x,y,z,4.1,{r:.56,quadrada:true,ry:0,s:s.seed+q});if(OB){const w=s.toW(x,z);OB.addCircle(w.x,w.z,.98);}
  // muro lateral em ruína, rocha e blocos caídos
  mureta(A,q*(X+3.3),PZ+2.1,q*(X+7.4),PZ+4.4,2.5,yL,s.seed*3+q,.75);if(OB)for(let i=0;i<4;i++){const w=s.toW(q*(X+3.6+i*1.1),PZ+2.3+i*.6);OB.addCircle(w.x,w.z,.62);}
  for(let i=0;i<4;i++){const rx=q*(X+3.6+i*1.5+R()),rz=PZ+.4+R()*1.2,r=1.2+R()*.9;A.em(rx,yL(rx,rz)+r*.35,rz,R()*6,()=>A.add(matNat(),geoPedra(r,s.seed+i*5+(q>0?40:0),{d:2,sy:1.15,musgo:.35})));}
  for(const [px,pz,w,h] of [[X+1.15,3.9,.62,.42],[X+2.9,4.5,.8,.5],[X+3.4,3.7,.55,.4],[X+1.9,5.6,.5,.34]])bl(A,R,w,h,w*.8,q*px,yL(q*px,PZ+pz)+h*.32,PZ+pz,R()*6,(R()-.5)*.4,(R()-.5)*.4);
  hera(f,R,q*(X+1.0),TH+2.6,PZ+1.75,0,1,46,2.7);hera(f,R,q*(X+.6),TH+3.3,PZ+1.65,0,1,30,1.4);
  for(let i=0;i<3;i++){const px=q*(X+3.7+i*1.5),pz=PZ+4.9+R()*1.3;moita(A,px,yL(px,pz),pz,.8+R()*.35,s.seed*7+i+(q>0?20:0),i===1?null:'amarela');}}
 // piso de lajes no pátio (os trilhos passam por cima)
 const al=(x,z)=>yL(x,z);lajes(A,0,PZ+5.6,9,1.35,s.seed+5,(x,z)=>{const u=Math.abs(x)/6.2,v=(z-PZ-.6)/9.6;if(v<0||v>1)return 0;if(Math.abs(x)<.95)return 0;return u*u+v*v*.9<1?1-Math.pow(u*u+v*v,3)*.7:0;},al,{h:.03});
 const G=new T.Group();f.malha(G);A.grupo(G);return A.fim(ext,'Pórtico da mina');}

/* ---------- os lugares ---------- */
function monta(api){const cena=api.scene,OB=window.arcanoObstacles,H=window.arcanoIslandHeight,alt=(x,z)=>H(x,z);
 const PISO=[];const piso=(l,x,z,r,h)=>PISO.push({x,z,r2:r*r,h,x0:x-r,x1:x+r});
 const col=(A,x,z,h,o)=>{o=o||{};const y=coluna(A,x,alt(x,z)-.12,z,h,o);if(OB)OB.addCircle(x,z,(o.r||.52)*1.5);return y;};
 const G=[];
 const caminho=(A,l,sd)=>{// trilha de pedras soltas até a estrada mais próxima
  const I=window.arcanoIsland;let b=null,bd=1e9;for(const L of I.roads||[])for(let i=1;i<L.length;i++){const a=L[i-1],e=L[i],dx=e.x-a.x,dz=e.z-a.z,t=Math.max(0,Math.min(1,((l.x-a.x)*dx+(l.z-a.z)*dz)/(dx*dx+dz*dz||1))),x=a.x+dx*t,z=a.z+dz*t,d=Math.hypot(l.x-x,l.z-z);if(d<bd){bd=d;b={x,z};}}if(!b||bd>75)return;
  const R=rng(sd),ux=(b.x-l.x)/bd,uz=(b.z-l.z)/bd;for(let s=l.ch-.5;s<bd-2.2;s+=1.25+R()*.5){const w=Math.sin(s*.24+sd)*1.1*Math.min(1,(bd-s)/8),x=l.x+ux*s-uz*w+(R()-.5)*.5,z=l.z+uz*s+ux*w+(R()-.5)*.5;lajes(A,x,z,.5,1.15,Math.floor(R()*1e6),(a,c)=>Math.hypot(a-x,c-z)<.62?1:0,alt,{h:.05});}};
 for(const l of LUG){const A=Obra(),R=rng(l.x*7+l.z*3+9001),cx=l.x,cz=l.z,face=Math.atan2(l.dz,l.dx),ab=a=>Math.abs(Math.atan2(Math.sin(a-face),Math.cos(a-face)));
  const chao=(ri)=>lajes(A,cx,cz,l.ch,l.id==='arena'?2.0:1.7,Math.abs(l.x*3+l.z)|0,(x,z)=>{const d=Math.hypot(x-cx,z-cz);return d<ri?0:d<l.ch-3?.97:d<l.ch?.97-(d-l.ch+3)/3*.8:0;},alt);
  const moitas=(n,r0,r1)=>{for(let i=0;i<n;i++){const a=R()*TAU,d=r0+R()*(r1-r0);if(ab(a)<.35)continue;const x=cx+Math.cos(a)*d,z=cz+Math.sin(a)*d;moita(A,x,alt(x,z),z,.7+R()*.6,i*13+l.x,i%2?'amarela':i%4?'roxa':null);}};
  const pedras=(n,r0,r1)=>{for(let i=0;i<n;i++){const a=R()*TAU,d=r0+R()*(r1-r0);if(ab(a)<.3)continue;const x=cx+Math.cos(a)*d,z=cz+Math.sin(a)*d,r=.35+R()*R()*1.3;A.em(x,alt(x,z)+r*.25,z,R()*6,()=>A.add(matNat(),geoPedra(r,i*3+l.z,{d:r>.8?2:1,musgo:.45})));if(OB&&r>.6)OB.addCircle(x,z,r*.85);}};
  if(l.id==='arena'){// piso, dois anéis de arquibancada caída, seis pilares e portões de grade
   chao(3.5);disco(A,cx,alt(cx,cz),cz,4.1,.2);piso(l,cx,cz,4.1,.2);
   anel(A,R,13.2,14.5,.55,alt,cx,cz,.08,a=>ab(a)<.22);anel(A,R,14.5,15.9,1.15,alt,cx,cz,.14,a=>ab(a)<.24);anel(A,R,15.9,17.4,1.8,alt,cx,cz,.3,a=>ab(a)<.26||ab(a+PI)<.3);
   if(OB)for(let i=0;i<44;i++){const a=(i+.5)/44*TAU;if(ab(a)<.27)continue;OB.addBox({x:cx+Math.cos(a)*14.4,z:cz+Math.sin(a)*14.4,hw:1.1,hd:1.15,rot:PI/2-a});}
   for(let i=0;i<8;i++){const a=face+(i+.5)/8*TAU,x=cx+Math.cos(a)*11.4,z=cz+Math.sin(a)*11.4;col(A,x,z,i%3===1?1.5:4.4,{quebrada:i%3===1,r:.6,s:i+3,quadrada:i%2===0&&i%3!==1});}
   {const a=face+PI,x=cx+Math.cos(a)*15.6,z=cz+Math.sin(a)*15.6;arcoCaido(A,x,alt(x,z),z,PI/2-a,3.4,3.3,41);for(const q of [-1,1])if(OB)OB.addCircle(x-Math.sin(a)*q*2.3,z+Math.cos(a)*q*2.3,.9);}
   pedras(14,17.5,20);moitas(12,17.6,20);}
  else if(l.id==='obs'){chao(5.6);anel(A,R,4.4,5.6,.34,alt,cx,cz,0);disco(A,cx,alt(cx,cz),cz,4.5,.4);piso(l,cx,cz,5.6,.36);armilar(A,cx,alt(cx,cz)+.38,cz,1.15);if(OB)OB.addCircle(cx,cz,1.75);
   for(let i=0;i<6;i++){const a=face+PI*.32+i*(TAU-PI*.64)/5,x=cx+Math.cos(a)*9.3,z=cz+Math.sin(a)*9.3;col(A,x,z,[5.2,2.1,5.2,3.2,1.2,5.2][i],{quebrada:i%2===1||i===4,s:i+31});}
   {const a=face+PI*.32,b=a+(TAU-PI*.64)/5*0;}for(const [a0,a1,h] of [[.95,1.7,1.7],[2.4,3.1,2.4],[4.4,5.1,1.4]]){const x0=cx+Math.cos(face+a0)*11.2,z0=cz+Math.sin(face+a0)*11.2,x1=cx+Math.cos(face+a1)*11.2,z1=cz+Math.sin(face+a1)*11.2;mureta(A,x0,z0,x1,z1,h,alt,Math.floor(a0*100),.7);if(OB)OB.addBox({x:(x0+x1)/2,z:(z0+z1)/2,hw:Math.hypot(x1-x0,z1-z0)/2,hd:.4,rot:-Math.atan2(z1-z0,x1-x0)});}
   pedras(10,11.5,16);moitas(10,11,16);}
  else if(l.id==='portal'){chao(0);const nx=Math.cos(face),nz=Math.sin(face);{const x=cx-nx*3.4,z=cz-nz*3.4;arcoCaido(A,x,alt(x,z),z,PI/2-face,4.2,3.9,77);for(const q of [-1,1])if(OB)OB.addCircle(x-nz*q*2.7,z+nx*q*2.7,.92);}
   for(let i=0;i<3;i++)for(const q of [-1,1]){const x=cx+nx*(1.2+i*3.3)-nz*q*4.7,z=cz+nz*(1.2+i*3.3)+nx*q*4.7;col(A,x,z,(i+(q>0?1:0))%3===1?4.3:1.0+i*.5,{quebrada:(i+(q>0?1:0))%3!==1,s:i*2+q+60});}
   for(const q of [-1,1]){const x0=cx-nx*4-nz*q*4.2,z0=cz-nz*4+nx*q*4.2,x1=x0-nz*q*5,z1=z0+nx*q*5;mureta(A,x0,z0,x1,z1,2.6,alt,90+q,.85);if(OB)OB.addBox({x:(x0*.7+x1*.3),z:(z0*.7+z1*.3),hw:1.6,hd:.4,rot:-Math.atan2(z1-z0,x1-x0)});}pedras(9,10.5,15);moitas(10,10,15);}
  else{chao(2.5);disco(A,cx,alt(cx,cz),cz,3.0,.19);piso(l,cx,cz,3.0,.19);for(let i=0;i<7;i++){const a=face+.55+i*(TAU-1.1)/6,x=cx+Math.cos(a)*8.4,z=cz+Math.sin(a)*8.4;col(A,x,z,i===2||i===4?4.6:.9+((i*7)%4)*.7,{quebrada:!(i===2||i===4),s:i+80,quadrada:i===2||i===4,r:.55});}
   {const x0=cx+Math.cos(face+2.6)*10.4,z0=cz+Math.sin(face+2.6)*10.4,x1=cx+Math.cos(face+3.7)*10.4,z1=cz+Math.sin(face+3.7)*10.4;mureta(A,x0,z0,x1,z1,2.9,alt,55,.5);if(OB)OB.addBox({x:(x0+x1)/2,z:(z0+z1)/2,hw:Math.hypot(x1-x0,z1-z0)/2,hd:.4,rot:-Math.atan2(z1-z0,x1-x0)});}pedras(11,10.5,15.5);moitas(11,10,15);}
  caminho(A,l,Math.abs(l.x+l.z)|0);const g=A.fim(cena,'Ruínas · '+l.nome);G.push({g,x:l.x,z:l.z});}
 (window.arcanoGroundOverrides=window.arcanoGroundOverrides||[]).push((x,z)=>{for(const l of LUG){const dx=x-l.x;if(dx>l.ch||dx<-l.ch)continue;const dz=z-l.z;if(dx*dx+dz*dz>(l.ch-1)*(l.ch-1))continue;let h=.1;for(const p of PISO){const a=x-p.x,b=z-p.z;if(a*a+b*b<p.r2)h=Math.max(h,p.h);}return H(x,z)+h;}return null;});
 setInterval(()=>{const c=api.getMainCamera&&api.getMainCamera();if(!c)return;for(const q of G)q.g.visible=Math.hypot(q.x-c.position.x,q.z-c.position.z)<240;},700);
 window.arcanoRuinasProntas=G;console.info('[Ruínas] '+G.length+' lugares');}
Object.assign(O,{ruinas:{Obra,lajes,coluna,mureta,moita,arcoCaido,armilar,disco,anel,bl,portico,matLaje,matPedra,matGlifo,hera}});
(function espera(){const api=window.arcanoWaterV1226;if(!api||!api.scene||!window.arcanoIsland||!window.arcanoIslandHeight||!window.arcanoObstacles){setTimeout(espera,400);return;}try{monta(api);}catch(e){console.warn('[Ruínas]',e);}})();
})();
