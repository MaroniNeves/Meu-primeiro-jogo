/* Natureza e objetos de fora com detalhe (site v110). Acrescenta a window.arcanoObjetos:
   - tronco(p,L,r,o): tora com casca em placas, cotocos de galho, musgo, cogumelos e o corte com anéis;
   - lenha/fogueira(p,o) e fogo(cena,x,y,z,s): chamas desenhadas na placa de vídeo (línguas que se soltam), um lote só para o mapa;
   - pedra(p,x,y,z,r,o): pedra lascada com musgo em cima;
   - canoa(p,o): casco de tábuas sobrepostas, cavernas, bancos, piso, remos e corda;
   - caixa(p,…), balde, corda: carga de píer; vasoPorta(p,k) e floreira(p,L): plantas folha por folha;
   - pavilhao(p,o): mirante octogonal com telhado curvo de dois andares, forro, colunas com base e lanternas. */
(function(){
'use strict';
const T=window.THREE,O=window.arcanoObjetos;if(!T||!O)return;
const PI=Math.PI,TAU=PI*2,{torno,tubo,cel,C,F,Folhas,por,sub}=O,V=(x,y,z)=>new T.Vector3(x,y,z);
const rng=s=>{s=(s>>>0)||1;return()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;};};
const lona=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h||w;return c;};
const tx=(c,rep,cor)=>{const t=new T.CanvasTexture(c);if(cor!==false)t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;if(rep)t.wrapS=t.wrapT=T.RepeatWrapping;return t;};

/* ---------- materiais ---------- */
const MT={};
function casca(){if(MT.casca)return MT.casca;if(window.arcanoCasca){const k=window.arcanoCasca.par(window.arcanoCasca.cores.chao,256,512);return MT.casca=new T.MeshStandardMaterial({name:'casca de tronco',map:tx(k.cor,true),bumpMap:tx(k.altura,true,false),bumpScale:1.1,roughness:1});}
 const W=256,H=512,c=lona(W,H),b=lona(W,H),g=c.getContext('2d'),q=b.getContext('2d'),R=rng(77);
 g.fillStyle='#2c1a10';g.fillRect(0,0,W,H);q.fillStyle='#202020';q.fillRect(0,0,W,H);
 // placas compridas de casca, em colunas que serpenteiam; repete sem emenda nos dois sentidos
 const n=9,on=(i,y)=>i*W/n+Math.sin(y/H*TAU+i*1.9)*7+Math.sin(y/H*TAU*3+i)*3;
 for(let i=0;i<n;i++){let y=-R()*70;const y00=y;while(y<H+y00){const h=Math.min(46+R()*92,H+y00-y+2),m=3+R()*2.5,L=30+R()*14,hue=20+R()*9;
   for(const dx of [-W,0,W])for(const dy of [0,H]){const P=[];const k=6;for(let j=0;j<=k;j++){const yy=y+3+(h-6)*j/k;P.push([on(i,yy)+m+dx+(j===0||j===k?7:0)+(R()-.5)*2,yy+dy]);}for(let j=k;j>=0;j--){const yy=y+3+(h-6)*j/k;P.push([on(i+1,yy)-m+dx-(j===0||j===k?7:0),yy+dy]);}
    const path=x=>{x.beginPath();P.forEach((p,j)=>j?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1]));x.closePath();};
    const gr=g.createLinearGradient(P[0][0],0,P[0][0]+W/n,0);gr.addColorStop(0,`hsl(${hue+6},36%,${L+13}%)`);gr.addColorStop(.35,`hsl(${hue},38%,${L}%)`);gr.addColorStop(1,`hsl(${hue-4},42%,${L-13}%)`);path(g);g.fillStyle=gr;g.fill();
    g.save();path(g);g.clip();for(let z=0;z<9;z++){const X=P[0][0]+R()*W/n;g.strokeStyle=z%2?'rgba(24,12,6,.42)':'rgba(255,220,170,.2)';g.lineWidth=1+R()*1.6;g.beginPath();g.moveTo(X,y+dy);g.quadraticCurveTo(X+5*(R()-.5)*2,y+dy+h/2,X+(R()-.5)*7,y+dy+h);g.stroke();}g.restore();
    path(q);q.fillStyle='#b8b8b8';q.fill();q.strokeStyle='#6a6a6a';q.lineWidth=4;q.stroke();}
   y+=h;}}
 return MT.casca=new T.MeshStandardMaterial({name:'casca de tronco',map:tx(c,true),bumpMap:tx(b,true,false),bumpScale:1.1,roughness:1});}
// atlas 4×4: 0 pedra 1 pedra com musgo 2 corte com anéis 3 carvão 4 cinza 5 musgo 6 chapéu vermelho 7 cogumelo claro 8 corda 9 ferro 10 lona 11 cesto 12 laje 13 glifo dourado 14 mármore gasto 15 tinta azul com faixa
const NC=4,CS=256;
function matNat(){if(MT.nat)return MT.nat;const c=lona(NC*CS),g=c.getContext('2d'),S=CS;
 const pinc=(R,cs,n,a,b,al)=>{g.globalAlpha=al;for(let i=0;i<n;i++){g.strokeStyle=cs[Math.floor(R()*cs.length)];g.lineWidth=a+R()*(b-a);const x=R()*S,y=R()*S,l=10+R()*34,an=-.4+R()*.8;g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(an)*l,y+Math.sin(an)*l);g.stroke();}g.globalAlpha=1;};
 const pt=(R,c1,n,a,b,al)=>{g.globalAlpha=al;for(let i=0;i<n;i++){g.fillStyle=c1[Math.floor(R()*c1.length)];g.beginPath();g.ellipse(R()*S,R()*S,a+R()*(b-a),(a+R()*(b-a))*.7,R()*3,0,7);g.fill();}g.globalAlpha=1;};
 const rocha=R=>{g.fillStyle='#8b8f94';g.fillRect(0,0,S,S);pt(R,['#9da1a2','#767b84','#a39c8e'],40,18,50,.3);pinc(R,['#b8bab6','#666c76','#54596a'],120,2,7,.22);g.strokeStyle='rgba(44,48,60,.55)';for(let i=0;i<7;i++){let x=R()*S,y=R()*S;g.lineWidth=1+R()*1.6;g.beginPath();g.moveTo(x,y);for(let k=0;k<5;k++){x+=(R()-.5)*50;y+=(R()-.3)*40;g.lineTo(x,y);}g.stroke();}};
 const D=[
  rocha,
  R=>{rocha(R);pt(R,['#6f9a3e','#5a8534','#8bb04c'],90,10,34,.62);pt(R,['#a6c65c','#4a7430'],120,3,8,.6);},
  R=>{g.fillStyle='#3a2415';g.fillRect(0,0,S,S);const cx=S*.5+6,cy=S*.5-5;for(let i=0;i<17;i++){const r=S*.475*(1-i/17);g.fillStyle=i===0?'#5a3a20':i%2?'#d9ab6c':'#c18d4e';g.beginPath();for(let k=0;k<=40;k++){const a=k/40*TAU,rr=r*(1+.035*Math.sin(a*3+i*.4)+.02*Math.sin(a*7+1));const x=S/2+(cx-S/2)*(i/17)+Math.cos(a)*rr,y=S/2+(cy-S/2)*(i/17)+Math.sin(a)*rr;k?g.lineTo(x,y):g.moveTo(x,y);}g.fill();}
    g.strokeStyle='rgba(70,38,16,.75)';for(let i=0;i<9;i++){const a=R()*TAU,r0=S*(.03+R()*.1),r1=S*(.24+R()*.2);g.lineWidth=1.2+R()*2;g.beginPath();g.moveTo(cx+Math.cos(a)*r0,cy+Math.sin(a)*r0);g.lineTo(cx+Math.cos(a+.06)*r1,cy+Math.sin(a+.06)*r1);g.stroke();}},
  R=>{g.fillStyle='#17120f';g.fillRect(0,0,S,S);pt(R,['#2c2420','#0c0908','#3a322e'],80,6,22,.6);for(let i=0;i<26;i++){g.strokeStyle=R()<.4?'rgba(150,146,140,.5)':'rgba(0,0,0,.7)';g.lineWidth=1.5;const x=R()*S;g.beginPath();g.moveTo(x,0);g.lineTo(x+(R()-.5)*24,S);g.stroke();}for(let i=0;i<12;i++){const y=R()*S;g.strokeStyle='rgba(0,0,0,.65)';g.beginPath();g.moveTo(0,y);g.lineTo(S,y+(R()-.5)*16);g.stroke();}},
  R=>{g.fillStyle='#57524d';g.fillRect(0,0,S,S);pt(R,['#7d7770','#3a3532','#948d84','#241f1c'],260,3,13,.55);},
  R=>{g.fillStyle='#648f38';g.fillRect(0,0,S,S);pt(R,['#7faa46','#4c7430','#93bb54','#3f6428'],420,3,11,.65);},
  R=>{const q=g.createLinearGradient(0,0,0,S);q.addColorStop(0,'#d8472e');q.addColorStop(1,'#a32a20');g.fillStyle=q;g.fillRect(0,0,S,S);g.fillStyle='#fbeed8';for(let i=0;i<16;i++){g.beginPath();g.arc(R()*S,R()*S*.85,7+R()*11,0,7);g.fill();}},
  R=>{const q=g.createLinearGradient(0,0,0,S);q.addColorStop(0,'#f2e4c6');q.addColorStop(1,'#cdb58a');g.fillStyle=q;g.fillRect(0,0,S,S);pinc(R,['#b79c70'],40,1,2,.4);},
  R=>{g.fillStyle='#8a6a3c';g.fillRect(0,0,S,S);for(let i=-2;i<22;i++){const y=i*14;g.fillStyle=i%2?'#d8b67a':'#c49e60';g.beginPath();g.moveTo(0,y);g.lineTo(S,y+42);g.lineTo(S,y+52);g.lineTo(0,y+11);g.fill();}pinc(R,['#6a4e28','#f0d8a4'],90,1,2,.3);},
  R=>{g.fillStyle='#2f323b';g.fillRect(0,0,S,S);pt(R,['#474c58','#1c1e26','#5c6270'],70,5,24,.3);g.fillStyle='rgba(150,84,44,.25)';for(let i=0;i<14;i++)g.fillRect(R()*S,R()*S,4+R()*20,3+R()*8);},
  R=>{g.fillStyle='#d8c8a4';g.fillRect(0,0,S,S);g.strokeStyle='rgba(120,98,62,.25)';g.lineWidth=1;for(let i=0;i<S;i+=5){g.beginPath();g.moveTo(i,0);g.lineTo(i,S);g.moveTo(0,i);g.lineTo(S,i);g.stroke();}pinc(R,['#b8a478','#efe2c2'],60,3,9,.25);},
  R=>{g.fillStyle='#6e4a22';g.fillRect(0,0,S,S);const p=32;for(let j=0;j<8;j++)for(let i=0;i<8;i++){const h=(i+j)%2;g.fillStyle=['#d2a254','#c08c40','#dfb468'][Math.floor(R()*3)];h?g.fillRect(i*p-2,j*p+5,p+4,p-10):g.fillRect(i*p+5,j*p-2,p-10,p+4);}},
  R=>{g.fillStyle='#a89c88';g.fillRect(0,0,S,S);pt(R,['#bab09a','#928672','#9c9484'],50,18,56,.35);pinc(R,['#cfc6b0','#7c7262'],130,2,8,.22);},
  R=>{// capitel: fundo de pedra escura e greca dourada (desenho próprio: ondas e estrelas)
   const q=g.createLinearGradient(0,0,0,S);q.addColorStop(0,'#5a4a36');q.addColorStop(1,'#3e3428');g.fillStyle=q;g.fillRect(0,0,S,S);g.strokeStyle='#f0b83c';g.shadowColor='#ffb020';g.shadowBlur=8;g.lineWidth=9;g.strokeRect(12,12,S-24,S-24);g.lineWidth=7;
   for(const e of [0,1]){g.save();if(e){g.translate(S,0);g.scale(-1,1);}g.beginPath();g.moveTo(30,S-34);g.lineTo(30,40);g.lineTo(104,40);g.lineTo(104,112);g.lineTo(60,112);g.lineTo(60,76);g.stroke();g.beginPath();g.moveTo(54,S-34);g.lineTo(54,140);g.lineTo(104,140);g.lineTo(104,190);g.lineTo(80,190);g.stroke();g.restore();}
   g.fillStyle='#ffd466';g.beginPath();for(let i=0;i<16;i++){const a=i*PI/8,r=i%2?8:24;g[i?'lineTo':'moveTo'](S/2+Math.sin(a)*r,S/2-Math.cos(a)*r);}g.fill();g.shadowBlur=0;pt(R,['#2c241a'],30,2,6,.4);},
  R=>{g.fillStyle='#cfc9bb';g.fillRect(0,0,S,S);pt(R,['#e2ddd0','#b2ab9a','#c0b8a4'],50,16,50,.35);pinc(R,['#f0ece0','#968e7c'],110,2,6,.2);},
  R=>{g.fillStyle='#2b6a80';g.fillRect(0,0,S,S);pinc(R,['#3b86a0','#1d4e62'],120,3,9,.35);g.fillStyle='#ecdcae';g.fillRect(0,S*.4,S,S*.2);g.fillStyle='#c8573a';for(let i=0;i<8;i++){const x=i*32+16,y=S*.5;g.beginPath();g.moveTo(x,y-20);g.lineTo(x+13,y);g.lineTo(x,y+20);g.lineTo(x-13,y);g.fill();}}];
 D.forEach((d,i)=>{g.save();g.translate((i%NC)*S,Math.floor(i/NC)*S);g.beginPath();g.rect(0,0,S,S);g.clip();d(rng(31+i*53));g.restore();});
 return MT.nat=new T.MeshStandardMaterial({name:'natureza pintada',map:tx(c),roughness:.95});}
function nc(geo,n,du,dv){const uv=geo.attributes.uv,cx=n%NC,cy=Math.floor(n/NC),m=.02;for(let i=0;i<uv.count;i++){let u=uv.getX(i)*(du||1),v=uv.getY(i)*(dv||1);if(u>1||u<0)u=Math.abs(((u%2)+2)%2-1);if(v>1||v<0)v=Math.abs(((v%2)+2)%2-1);uv.setXY(i,(cx+m+(1-2*m)*u)/NC,1-(cy+m+(1-2*m)*(1-v))/NC);}return geo;}
const np=(p,g,n,x,y,z,rx,ry,rz)=>por(p,nc(g,n),matNat(),x,y,z,rx,ry,rz);

/* ---------- pedra lascada ---------- */
function geoPedra(r,sd,o){o=o||{};const R=rng(sd*97+13),g=new T.IcosahedronGeometry(1,o.d==null?2:o.d),p=g.attributes.position,pl=[],o1=R()*9,o2=R()*9;
 for(let k=0;k<(o.n||9);k++){const u=R()*2-1,a=R()*TAU,s=Math.sqrt(1-u*u);pl.push([s*Math.cos(a),u*.85,s*Math.sin(a),.56+R()*.3]);}
 for(let i=0;i<p.count;i++){let x=p.getX(i),y=p.getY(i),z=p.getZ(i);const k=1+.12*Math.sin(x*2.3+o1)*Math.cos(z*2.1+o2)+.07*Math.sin(y*3.7+o2);x*=k;y*=k;z*=k;for(const q of pl){const d=x*q[0]+y*q[1]+z*q[2]-q[3];if(d>0){x-=q[0]*d;y-=q[1]*d;z-=q[2]*d;}}p.setXYZ(i,x*r*(o.sx||1),y*r*(o.sy||.8),z*r*(o.sz||1));}
 g.computeVertexNormals();const n=g.attributes.normal,uv=g.attributes.uv,mu=o.musgo==null?.5:o.musgo;
 for(let f=0;f<p.count;f+=3){const ny=(n.getY(f)+n.getY(f+1)+n.getY(f+2))/3,ms=ny>.45&&R()<mu*1.5,ce=o.cel!=null&&!ms?o.cel:ms?1:0,ax=Math.abs(n.getX(f)),az=Math.abs(n.getZ(f)),cx=ce%NC,cy=Math.floor(ce/NC);
  for(let i=f;i<f+3;i++){const a=(Math.abs(ny)>.6||az>=ax?p.getX(i):p.getZ(i))/(r*2.6)+.5,b=(Math.abs(ny)>.6?p.getZ(i):p.getY(i))/(r*2.6)+.5;uv.setXY(i,(cx+.03+.94*Math.min(1,Math.max(0,a)))/NC,1-(cy+.03+.94*Math.min(1,Math.max(0,1-b)))/NC);}}
 return g;}
function pedra(p,x,y,z,r,o){o=o||{};return por(p,geoPedra(r,o.s||((x*71+z*37+r*13)|0)+3,o),matNat(),x,y,z,0,o.ry||0,0);}

/* ---------- tora ---------- */
// casca em volta de um caminho reto em x, com sulcos, calombos e leve curva; pontas com o corte
function tronco(p,L,r,o){o=o||{};const R=rng(o.s||5),nu=o.nu||18,nv=Math.max(4,Math.round(L/.13)),P=[],U=[],I=[],cu=(R()-.5)*.12*L,k1=R()*9,k2=R()*9,caro=[...Array(3)].map(()=>[R()*L,R()*TAU,.5+R()*.6]);
 const raio=(t,a)=>{const x=t*L;let q=r*(1-.13*t+.03*Math.sin(x*4+k1));q*=1+.035*Math.sin(a*7+k1+Math.sin(x*3)*.6)+.025*Math.sin(a*12+k2-x*2);for(const c of caro){const d=Math.hypot(x-c[0],(Math.atan2(Math.sin(a-c[1]),Math.cos(a-c[1])))*r);q+=r*.16*c[2]*Math.exp(-d*d/(r*r*.35));}return q;};
 const eixo=t=>[(t-.5)*L,Math.sin(t*PI)*cu*.35,Math.sin(t*PI)*cu];
 const pt=(t,a,e)=>{const q=raio(t,a)+(e||0),c=eixo(t);return [c[0],c[1]+Math.cos(a)*q,c[2]+Math.sin(a)*q];};
 for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){const t=j/nv,a=i/nu*TAU,dente=(j===0||j===nv)?(R()-.5)*.03:0,q=pt(t,i===nu?0:a);P.push(q[0]+dente*(i===nu?0:1),q[1],q[2]);U.push(i/nu*Math.max(1,Math.round(TAU*r/.55)),t*L/1.1);}
 for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=j*(nu+1)+i;I.push(a,a+1,a+nu+1,a+1,a+nu+2,a+nu+1);}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setIndex(I);g.computeVertexNormals();
 {const n=g.attributes.normal;for(let j=0;j<=nv;j++){const a=j*(nu+1),b=a+nu,v=V(n.getX(a)+n.getX(b),n.getY(a)+n.getY(b),n.getZ(a)+n.getZ(b)).normalize();n.setXYZ(a,v.x,v.y,v.z);n.setXYZ(b,v.x,v.y,v.z);}
  const c=eixo(.5),y0=n.getY(0);if(y0<0)for(let i=0;i<I.length;i+=3){const t=I[i];I[i]=I[i+1];I[i+1]=t;}if(y0<0){g.setIndex(I);for(let i=0;i<n.count;i++)n.setXYZ(i,-n.getX(i),-n.getY(i),-n.getZ(i));}}
 const G=sub(p,o.x||0,o.y||0,o.z||0,o.ry||0);G.rotation.z=o.rz||0;por(G,g,casca());
 for(const e of [0,1]){const Pq=[],Uq=[],c=eixo(e),s=e?1:-1;for(let i=0;i<nu;i++){const a=i/nu*TAU,b=(i+1)/nu*TAU,A=pt(e,a,-.006),B=pt(e,b===TAU?0:b,-.006),x=c[0]-s*.012;const tri=s>0?[[c[0]+s*.012,c[1],c[2],.5,.5],[x,A[1],A[2],.5+.49*Math.sin(a),.5+.49*Math.cos(a)],[x,B[1],B[2],.5+.49*Math.sin(b),.5+.49*Math.cos(b)]]:[[c[0]+s*.012,c[1],c[2],.5,.5],[x,B[1],B[2],.5+.49*Math.sin(b),.5+.49*Math.cos(b)],[x,A[1],A[2],.5+.49*Math.sin(a),.5+.49*Math.cos(a)]];
   for(const v of tri){Pq.push(v[0],v[1],v[2]);Uq.push(v[3],v[4]);}}
  const d=new T.BufferGeometry();d.setAttribute('position',new T.Float32BufferAttribute(Pq,3));d.setAttribute('uv',new T.Float32BufferAttribute(Uq,2));d.computeVertexNormals();if(d.attributes.normal.getX(0)*s<0){const a=d.attributes.position.array,u=d.attributes.uv.array;for(let i=0;i<a.length;i+=9)for(let k=0;k<3;k++){const t=a[i+3+k];a[i+3+k]=a[i+6+k];a[i+6+k]=t;if(k<2){const j=i/9*6,q=u[j+2+k];u[j+2+k]=u[j+4+k];u[j+4+k]=q;}}d.computeVertexNormals();}
  por(G,nc(d,2),matNat());}
 // cotocos de galho
 for(let k=0;k<(o.galhos==null?3:o.galhos);k++){const t=.16+.68*(k+R()*.6)/(o.galhos||3),a=[-1.05,1.0,.35,-.5][k%4]+(R()-.5)*.3,A=pt(t,a,-.03),q=raio(t,a),rr=r*(.2+R()*.12),l=r*(.55+R()*.8),d=V(.45*(R()-.3),Math.cos(a),Math.sin(a)).normalize(),B=[A[0]+d.x*l,A[1]+d.y*l,A[2]+d.z*l];
  const gg=tubo([A,[(A[0]+B[0])/2,(A[1]+B[1])/2+.01,(A[2]+B[2])/2],B],[rr*1.35,rr,rr*.9],8);por(G,gg,casca());const dc=new T.CircleGeometry(rr*.9,8);nc(dc,2);const m=por(G,dc,matNat(),B[0]+d.x*.002,B[1]+d.y*.002,B[2]+d.z*.002);m.quaternion.setFromUnitVectors(V(0,0,1),d);}
 if(o.musgo!==0){const Pm=[],Um=[];for(let j=0;j<nv*2;j++)for(let i=0;i<14;i++){const f=(jj,ii)=>{const t=jj/(nv*2),a=(ii/14-.5)*2.7;return [t,a];},[t,a]=f(j+.5,i+.5),w=Math.sin(t*L*3.1+k1)+Math.sin(a*2.2+t*5+k2)*.8+Math.cos(a)*.7+Math.sin(t*L*9+a*5)*.25;if(w<1.15)continue;
    const q=[f(j,i),f(j,i+1),f(j+1,i+1),f(j+1,i)].map(v=>pt(v[0],v[1],.012+.008*Math.sin(v[0]*60+v[1]*20)));for(const z of [0,1,2,0,2,3]){Pm.push(...q[z]);Um.push(((z===1||z===2?1:0)+i)/14*2,((z>=2?1:0)+j)/(nv*2)*3);}}
  if(Pm.length){const d=new T.BufferGeometry();d.setAttribute('position',new T.Float32BufferAttribute(Pm,3));d.setAttribute('uv',new T.Float32BufferAttribute(Um,2));d.computeVertexNormals();let sy=0;for(let i=0;i<d.attributes.normal.count;i++)sy+=d.attributes.normal.getY(i);if(sy<0){const a=d.attributes.position.array;for(let i=0;i<a.length;i+=9)for(let k=0;k<3;k++){const t=a[i+3+k];a[i+3+k]=a[i+6+k];a[i+6+k]=t;}d.computeVertexNormals();}por(G,nc(d,5),matNat());}
  const f=Folhas();for(let i=0;i<9;i++){const t=.1+R()*.8,a=(R()<.5?-1:1)*(1.7+R()*.5),A=pt(t,a,0);f.add(V(...A),V((R()-.5)*.8,.9,Math.sin(a)*.8),.2+R()*.14,.06,i%3?F.samambaia:F.clara,1.4,(R()-.5),3);}f.malha(G);
  for(let i=0;i<4;i++){const t=.2+R()*.6,a=.5+R()*.9,A=pt(t,a,-.01),s=.05+R()*.05;np(G,new T.CylinderGeometry(s*.22,s*.3,s*1.4,6),7,A[0],A[1]+s*.6,A[2]);np(G,torno([[s*.2,s*1.15],[s*.95,s*1.2],[s,s*1.4],[s*.7,s*1.85],[0,s*2.05]],10),i%2?6:7,A[0],A[1],A[2]);}}
 return G;}

/* ---------- fogo ---------- */
const FG={lista:[],mesh:null,cena:null,sujo:false};
const VF=`attribute vec4 aF;attribute vec2 aG;uniform float uT;varying vec2 vU;varying vec3 vS;
#include <common>
#include <fog_pars_vertex>
#include <logdepthbuf_pars_vertex>
void main(){vU=position.xy;vec4 c=modelMatrix*vec4(aF.xyz,1.);vec3 d=cameraPosition-c.xyz;vec2 h=normalize(d.xz+vec2(1e-4));vec3 dir=vec3(h.y,0.,-h.x);float s=aF.w,fl=1.+.07*sin(uT*9.+aG.x)+.05*sin(uT*15.7+aG.x*2.);
 vec3 w=c.xyz+dir*position.x*s*.92+vec3(0.,position.y*s*1.55*fl,0.)+vec3(h.x,0.,h.y)*aG.y*s;vS=vec3(aG.x,aG.y,s);vec4 mvPosition=viewMatrix*vec4(w,1.);gl_Position=projectionMatrix*mvPosition;
#include <logdepthbuf_vertex>
#include <fog_vertex>
}`,FF=`uniform float uT;varying vec2 vU;varying vec3 vS;
#include <common>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1.,0.)),f.x),mix(h2(i+vec2(0.,1.)),h2(i+1.),f.x),f.y);}
void main(){
#include <logdepthbuf_fragment>
 float x=vU.x*2.,y=vU.y,t=uT*1.25+vS.x;
 float a=ns(vec2(x*1.7+vS.x,y*2.2-t*1.55)),b=ns(vec2(x*3.6-vS.x,y*4.4-t*2.5)),c=ns(vec2(x*7.,y*8.-t*3.6));
 float n=a*.55+b*.3+c*.15;x+=(n-.5)*1.15*y;
 // três línguas: a do meio alta, as dos lados mais baixas
 float l0=1.-abs(x)/(.56*(1.-pow(y,1.35))+.02),l1=1.-abs(x-.4)/(.32*(1.-pow(min(1.,y/.62),1.5))+.015),l2=1.-abs(x+.38)/(.34*(1.-pow(min(1.,y/.72),1.5))+.015);
 if(y>.62)l1=-1.;if(y>.72)l2=-1.;
 float f=max(l0,max(l1*.86,l2*.86));f+=(n-.52)*(.55+1.5*y)-.12*y;f*=smoothstep(0.,.05,y+.03);
 float al=smoothstep(.03,.12,f);if(al<.02)discard;
 vec3 k=mix(vec3(.72,.07,.015),vec3(.98,.22,.02),smoothstep(.06,.22,f));k=mix(k,vec3(1.,.5,.05),smoothstep(.22,.4,f));k=mix(k,vec3(1.,.8,.2),smoothstep(.42,.62,f));k=mix(k,vec3(1.,.95,.62),smoothstep(.7,.95,f)*(1.-y*.8));
 k=mix(k,vec3(.25,.35,.95),smoothstep(.12,.0,y)*.35);
 gl_FragColor=vec4(k,al*(.96-.35*smoothstep(.6,1.,y)));
#include <tonemapping_fragment>
#include <encodings_fragment>
#include <fog_fragment>
}`;
function refazFogo(){FG.sujo=false;const n=FG.lista.length;if(!n||!FG.cena)return;if(FG.mesh){FG.cena.remove(FG.mesh);FG.mesh.geometry.dispose();}
 const q=new T.InstancedBufferGeometry();q.setAttribute('position',new T.Float32BufferAttribute([-.5,0,0,.5,0,0,.5,1,0,-.5,1,0],3));q.setIndex([0,1,2,0,2,3]);const A=new Float32Array(n*8),B=new Float32Array(n*4);
 FG.lista.forEach((f,i)=>{for(const e of [0,1]){const k=i*2+e;A.set([f[0],f[1],f[2],f[3]*(e?.74:1)],k*4);B.set([f[4]+e*5.3,e?.13:-.04],k*2);}});q.setAttribute('aF',new T.InstancedBufferAttribute(A,4));q.setAttribute('aG',new T.InstancedBufferAttribute(B,2));q.instanceCount=n*2;
 if(!FG.mat){FG.mat=new T.ShaderMaterial({name:'Fogo',uniforms:Object.assign(T.UniformsUtils.clone(T.UniformsLib.fog),{uT:{value:0}}),vertexShader:VF,fragmentShader:FF,transparent:true,depthWrite:false,fog:true,side:T.DoubleSide,toneMapped:false});const t0=performance.now();(function anda(t){requestAnimationFrame(anda);FG.mat.uniforms.uT.value=((t-t0)/1000)%4000;})(t0);}
 const m=FG.mesh=new T.Mesh(q,FG.mat);m.name='Fogo das fogueiras e lareiras';m.frustumCulled=false;m.renderOrder=4;m.userData.semCongelar=true;FG.cena.add(m);}
// chama no mundo; s = largura em metros (a altura é uma vez e meia)
function fogo(cena,x,y,z,s){FG.cena=cena;FG.lista.push([x,y,z,s,(x*3.1+z*7.7)%40]);if(!FG.sujo){FG.sujo=true;setTimeout(refazFogo,300);}}
// chama parada num ponto de um móvel (lareiras): três cartões cruzados que sobrevivem à fusão das salas
let MCH=null,NCH=0;
function chama(p,x,y,z,s){if(!MCH){refazFogo();const u=Object.assign(T.UniformsUtils.clone(T.UniformsLib.fog),{uT:{value:0}});MCH=new T.ShaderMaterial({name:'chama de lareira',uniforms:u,vertexShader:VF.replace(/attribute vec4 aF;attribute vec2 aG;/,'').replace(/void main\(\)\{[\s\S]*?gl_Position=projectionMatrix\*mvPosition;/,'void main(){float k=floor(uv.x);vU=vec2(fract(uv.x)-.5,uv.y);vS=vec3(k*5.3,0.,1.);vec4 mvPosition=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mvPosition;'),fragmentShader:FF,transparent:true,depthWrite:false,fog:true,side:T.DoubleSide,toneMapped:false});
  const t0=performance.now();(function anda(t){requestAnimationFrame(anda);MCH.uniforms.uT.value=((t-t0)/1000)%4000;})(t0);}
 for(let i=0;i<3;i++){const g=new T.PlaneGeometry(s*(i?.8:1),s*(i?1.15:1.5)),u=g.attributes.uv,k=(NCH++)%31;for(let j=0;j<u.count;j++)u.setXY(j,k+.002+.996*u.getX(j),u.getY(j));const m=new T.Mesh(g,MCH);m.position.set(x,y+s*(i?.575:.75),z+(i-1)*.012);m.rotation.y=i?(i===1?.7:-.7):0;p.add(m);}}
let MBR=null;
function matBrasa(){if(MBR)return MBR;const S=128,c=lona(S),g=c.getContext('2d'),R=rng(9);g.fillStyle='#1c100c';g.fillRect(0,0,S,S);for(let i=0;i<70;i++){const x=R()*S,y=R()*S,r=5+R()*11,q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,'#ffd860');q.addColorStop(.4,'#ff7a1c');q.addColorStop(1,'rgba(120,14,0,0)');g.fillStyle=q;g.fillRect(x-r,y-r,2*r,2*r);}g.strokeStyle='#160a08';g.lineWidth=2.5;for(let i=0;i<34;i++){let x=R()*S,y=R()*S;g.beginPath();g.moveTo(x,y);for(let k=0;k<3;k++){x+=(R()-.5)*34;y+=(R()-.5)*34;g.lineTo(x,y);}g.stroke();}
 const t=tx(c,true);MBR=new T.MeshStandardMaterial({name:'brasa',map:t,emissiveMap:t,emissive:new T.Color('#ffffff'),emissiveIntensity:1.1,roughness:1});return MBR;}
// lenha entre dois pontos: casca por fora, ponta de dentro queimada, corte com anéis na ponta de fora
function acha(p,a,b,r,queima){const A=V(...a),B=V(...b),M=A.clone().lerp(B,1-(queima||.45)),pt=v=>[v.x,v.y,v.z];const g=tubo([pt(A),pt(A.clone().lerp(M,.5)),pt(M)],[r,r*1.04,r*.98],8);{const u=g.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)*2,u.getY(i));}por(p,g,casca());
 const E=M.clone().addScaledVector(V().subVectors(A,B).normalize(),.015);por(p,nc(tubo([pt(E),pt(E.clone().lerp(B,.5)),pt(B)],[r*.99,r*.88,r*.45],8),3),matNat());
 const d=new T.CircleGeometry(r,10),m=por(p,nc(d,2),matNat(),A.x,A.y,A.z);m.quaternion.setFromUnitVectors(V(0,0,1),V().subVectors(A,B).normalize());m.position.addScaledVector(V().subVectors(A,B).normalize(),.004);}
function fogueira(p,o){o=o||{};const R=rng(o.s||3);
 for(let i=0;i<11;i++){const a=i/11*TAU+(R()-.5)*.12,r=.15+R()*.055,d=.66+(R()-.5)*.05;pedra(p,Math.cos(a)*d,r*.38,Math.sin(a)*d,r,{s:i*7+(o.s||3),d:1,n:7,sx:1.1,sy:.85,musgo:i%4===0?.6:.05,ry:R()*6});}
 {const g=new T.CircleGeometry(.6,20),q=g.attributes.position;for(let i=1;i<q.count;i++)q.setZ(i,(R()-.5)*.03);q.setZ(0,.07);np(p,g,4,0,.045,0,-PI/2);}
 if(o.acesa!==false){const g=new T.CircleGeometry(.34,14),q=g.attributes.position;q.setZ(0,.07);const u=g.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)*1.6,u.getY(i)*1.6);por(p,g,matBrasa(),0,.075,0,-PI/2);for(let i=0;i<12;i++){const a=R()*TAU,d=R()*.34,s=.035+R()*.035;por(p,new T.IcosahedronGeometry(s,0),i%3?matBrasa():casca(),Math.cos(a)*d,.1+R()*.03,Math.sin(a)*d,R()*3,R()*3,0);}}
 for(let i=0;i<4;i++){const a=i/4*TAU+.4+(R()-.5)*.3;acha(p,[Math.cos(a)*.58,.1+R()*.03,Math.sin(a)*.58],[-Math.cos(a+.25)*.12,.16+i*.015,-Math.sin(a+.25)*.12],.052+R()*.018,.42);}
 for(let i=0;i<5;i++){const a=i/5*TAU+R()*.3;acha(p,[Math.cos(a)*.36,.07,Math.sin(a)*.36],[Math.cos(a+.7)*.05,.5+R()*.07,Math.sin(a+.7)*.05],.04+R()*.014,o.acesa===false?.75:.6);}}
// tripé de galhos com caldeirão de barriga, corrente e alça
function tripe(p,o){o=o||{};for(let i=0;i<3;i++){const a=i/3*TAU+.5,c=Math.cos(a),s=Math.sin(a);por(p,tubo([[c*.98,0,s*.98],[c*.5+.02,.86,s*.5],[c*.04,1.62,s*.04],[-c*.09,1.86,-s*.09]],[.036,.031,.027,.02],7),casca());}
 np(p,torno([[.05,-.05],[.075,-.035],[.08,0],[.075,.035],[.05,.05]],10),8,0,1.68,0);if(o.vazio)return;
 for(let i=0;i<7;i++){const e=new T.TorusGeometry(.022,.0065,4,8);np(p,e,9,0,1.6-i*.036,0,0,i%2*PI/2,0);}
 np(p,tubo([[-.19,1.08,0],[-.16,1.27,0],[0,1.35,0],[.16,1.27,0],[.19,1.08,0]],.009,5),9);
 np(p,torno([[0,.76],[.1,.77],[.19,.83],[.225,.93],[.21,1.03],[.185,1.08],[.21,1.1],[.215,1.12],[.195,1.12],[.18,1.09],[.2,1.02],[.205,.94],[.17,.86],[0,.82]],18),9);
 for(let i=0;i<3;i++){const a=i/3*TAU;np(p,new T.ConeGeometry(.022,.07,5),9,Math.cos(a)*.14,.755,Math.sin(a)*.14,PI);}
 {const g=new T.CircleGeometry(.19,16);por(p,cel(g,C.sopa),null,0,1.06,0,-PI/2);}por(p,tubo([[.02,1.03,0],[.12,1.16,.05],[.2,1.3,.09]],.011,5),O.mat('claro'));}

/* ---------- canoa ---------- */
function canoa(p,o){o=o||{};const LX=o.L||2.45,B=o.B||.62,la=O.mat('claro'),no=O.mat('nogueira'),ns=6,nl=22,P=[],U=[],Pf=[],Uf=[];
 const cur=t=>{const a=Math.abs(t);return {b:B*Math.pow(Math.max(0,1-Math.pow(a,2.5)),.8),q:-.2+.44*Math.pow(a,3.6),s:.34+.4*Math.pow(a,2.6)};};
 // ponto do casco: t ao longo (z), s 0 borda → 1 quilha, e = espessura para dentro
 const pt=(t,s,sd,e)=>{const c=cur(t),f=s*PI/2,b=Math.max(0,c.b-(e||0)),y=c.s+(c.q+(e||0)*.8-c.s)*Math.pow(Math.sin(f),1.35);return [sd*b*Math.pow(Math.cos(f),.62),y,t*LX];};
 const quad=(A,Q,a,b,c,d,u)=>{for(const k of [0,1,2,0,2,3]){A.push(...[a,b,c,d][k]);Q.push(...u[k]);}};
 const Pc=[],Uc=[];   // fiada de cima pintada
 for(const sd of [-1,1])for(let j=0;j<nl;j++){const t0=(j/nl)*2-1,t1=((j+1)/nl)*2-1;
  for(let k=0;k<ns;k++){const s0=k/ns,s1=(k+1)/ns,e0=-.004,e1=-.02;let a=pt(t0,s0,sd,e0),b=pt(t1,s0,sd,e0),c=pt(t1,s1,sd,e1),d=pt(t0,s1,sd,e1);const uu=[[t0*LX/1.4,s0*.62],[t1*LX/1.4,s0*.62],[t1*LX/1.4,s1*.62],[t0*LX/1.4,s1*.62]];
   const up=k===0,A=up?Pc:P,Q=up?Uc:U,w=up?[[(j%4)/4,1],[(j%4+1)/4,1],[(j%4+1)/4,0],[(j%4)/4,0]]:uu;sd>0?quad(A,Q,b,a,d,c,[w[1],w[0],w[3],w[2]]):quad(A,Q,a,b,c,d,w);
   {const c2=pt(t1,s1,sd,0),d2=pt(t0,s1,sd,0);sd>0?quad(P,U,c,d,d2,c2,uu):quad(P,U,d,c,c2,d2,uu);}   // beira de baixo da tábua
   a=pt(t0,s0,sd,.03);b=pt(t1,s0,sd,.03);c=pt(t1,s1,sd,.03);d=pt(t0,s1,sd,.03);sd>0?quad(Pf,Uf,a,b,c,d,uu):quad(Pf,Uf,b,a,d,c,[uu[1],uu[0],uu[3],uu[2]]);}}
 const vira=(A,Q)=>{for(let i=0,j=0;i<A.length;i+=9,j+=6){for(let k=0;k<3;k++){const t=A[i+3+k];A[i+3+k]=A[i+6+k];A[i+6+k]=t;}for(let k=0;k<2;k++){const t=Q[j+2+k];Q[j+2+k]=Q[j+4+k];Q[j+4+k]=t;}}};
 const mk=(A,Q)=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(A,3));g.setAttribute('uv',new T.Float32BufferAttribute(Q,2));g.computeVertexNormals();return g;};
 vira(P,U);vira(Pf,Uf);vira(Pc,Uc);por(p,mk(P,U),la);por(p,mk(Pf,Uf),no);por(p,nc(mk(Pc,Uc),15),matNat());
 // borda, rodas de proa com voluta e quilha
 for(const sd of [-1,1]){const L=[];for(let j=0;j<=16;j++){const t=(j/16*2-1)*.985,q=pt(t,0,sd,.012);L.push([q[0],q[1]+.012,q[2]]);}por(p,tubo(L,.028,6),no);}
 for(const e of [-1,1]){const c=[];for(const t of [.8,.9,.97,1.0]){const q=cur(t);c.push([0,q.q-.012,e*t*LX]);}por(p,tubo([...c,[0,.44,e*LX*1.02],[0,.72,e*LX*1.03],[0,.9,e*LX*1.0],[0,.95,e*LX*.955],[0,.9,e*LX*.925],[0,.85,e*LX*.94]],[.022,.034,.04,.044,.044,.042,.036,.03,.022,.014],8),no);}
 {const L=[];for(let j=0;j<=10;j++){const t=(j/10*2-1)*.8;L.push([0,cur(t).q-.012,t*LX]);}por(p,tubo(L,.03,5),no);}
 // cavernas (costelas), piso de tábuas e bancos
 for(let j=1;j<10;j++){const t=j/10*2-1,L=[];for(let k=0;k<=5;k++)L.push(pt(t,k/5*.92,-1,.045));for(let k=5;k>=0;k--)L.push(pt(t,k/5*.92,1,.045));por(p,tubo(L,.017,5),la);}
 {const A=[],Q=[],yF=.15;for(let j=0;j<18;j++){const t0=(j/18*2-1)*.86,t1=((j+1)/18*2-1)*.86;const larg=t=>{const c=cur(t);let s=.5;for(let i=0;i<14;i++){const q=pt(t,s,1,.034);s+=(q[1]>yF?1:-1)*.25*Math.pow(.6,i);}return Math.max(0,pt(t,Math.min(.98,Math.max(.02,s)),1,.034)[0]);};
   const a=larg(t0),b=larg(t1);if(a+b<.02)continue;quad(A,Q,[-a,yF,t0*LX],[-b,yF,t1*LX],[b,yF,t1*LX],[a,yF,t0*LX],[[t0*LX/1.6,-a/1.2],[t1*LX/1.6,-b/1.2],[t1*LX/1.6,b/1.2],[t0*LX/1.6,a/1.2]]);}por(p,mk(A,Q),la);}
 for(const t of [-.5,0,.48]){const q=pt(t,.16,1,.03),w=q[0]*2;por(p,O.almofada(w,.045,.24,.012,{tile:1,sx:2,sy:1,sz:2}),no,0,q[1],t*LX);for(const s of [-1,1])por(p,O.almofada(.05,.13,.05,.01,{sx:1,sy:1,sz:1}),no,s*w*.42,q[1]-.08,t*LX);}
 // remos deitados sobre os bancos
 for(const s of [-1,1]){const g=sub(p,s*.17,.39,-.05,s*.1);const r=sub(g,0,0,0,0);r.rotation.x=PI/2+.02;por(r,tubo([[0,-.95,0],[0,0,0],[0,.72,0]],[.019,.017,.021],7),la);{const h=torno([[0,-.03],[.026,-.02],[.026,.02],[0,.03]],8);h.rotateZ(PI/2);h.scale(2.4,1,1);por(r,h,no,0,-.96,0);}
  const b=new T.SphereGeometry(1,12,8);b.scale(.085,.3,.014);{const q=b.attributes.position;for(let i=0;i<q.count;i++)q.setX(i,q.getX(i)*(1+.35*q.getY(i)/.3));b.computeVertexNormals();}por(r,b,la,0,.98,0);np(r,torno([[.02,-.03],[.03,-.02],[.03,.02],[.02,.03]],8),8,0,.7,0);}
 corda(p,0,.165,LX*.62,.13);np(p,torno([[0,0],[.11,0],[.15,.17],[.165,.17],[.12,-.005],[0,-.005]].reverse(),14),11,.02,.16,-LX*.6);for(let i=0;i<6;i++){const a=i*1.05,r=i?.075:0;O.por(p,O.feira.fruta(i%2?'laranja':'maca'),O.matObjetos(),.02+Math.cos(a)*r,.24+(i?0:.05),-LX*.6+Math.sin(a)*r,0,a,0);}
}
function corda(p,x,y,z,r,v){v=v||3;const P=[];for(let i=0;i<=v*14;i++){const t=i/14,a=t*TAU;P.push([Math.cos(a)*r*(1-.03*t),.02+t*.036,Math.sin(a)*r*(1-.03*t)]);}P.push([r*1.35,.02,r*.7],[r*1.8,.015,r*.2]);np(p,tubo(P,.019,5),8,x,y,z);}
// corda frouxa entre dois pontos
function cordaSolta(p,a,b,barriga,r){const P=[];for(let i=0;i<=12;i++){const t=i/12;P.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t-barriga*4*t*(1-t),a[2]+(b[2]-a[2])*t]);}np(p,tubo(P,r||.018,5),8);}
/* ---------- carga ---------- */
function caixa(p,x,y,z,w,h,d,ry,o){o=o||{};const g=sub(p,x,y,z,ry),la=O.mat('claro'),no=O.mat('nogueira'),b=(W,H,D,X,Y,Z,m,rz,rx)=>por(g,O.almofada(W,H,D,.008,{tile:.9,sx:1,sy:1,sz:1}),m||la,X,Y,Z,rx||0,0,rz||0),t=.05,n=Math.max(2,Math.round(h/.15)),hr=h/n;
 for(const s of [-1,1])for(const e of [-1,1])b(t,h,t,s*(w/2-t/2),h/2,e*(d/2-t/2),no);
 for(let k=0;k<n;k++)for(const s of [-1,1]){b(w,hr-.018,.022,0,(k+.5)*hr,s*(d/2+.008));b(.022,hr-.018,d-.02,s*(w/2+.008),(k+.5)*hr,0);}
 for(const s of [-1,1]){for(const yy of [.035,h-.035]){b(w+.03,.07,.02,0,yy,s*(d/2+.03),no);b(.02,.07,d+.03,s*(w/2+.03),yy,0,no);}for(const e of [-1,1])b(.07,h,.02,e*(w/2-.02),h/2,s*(d/2+.031),no);
  const L=Math.hypot(w-.12,h-.12);b(L,.06,.018,0,h/2,s*(d/2+.029),no,s*Math.atan2(h-.12,w-.12));
  for(const e of [-1,1])for(const yy of [.035,h-.035])np(g,new T.SphereGeometry(.011,6,4),9,e*(w/2-.02),yy,s*(d/2+.044));
  np(g,tubo([[s*(w/2+.03),h*.62,-.11],[s*(w/2+.07),h*.52,-.07],[s*(w/2+.075),h*.48,0],[s*(w/2+.07),h*.52,.07],[s*(w/2+.03),h*.62,.11]],.014,5),8);}
 if(o.aberta){b(w-.05,.02,d-.05,0,h*.45,0,no);}else{const m=Math.max(3,Math.round(d/.14));for(let k=0;k<m;k++)b(w+.02,.028,d/m-.012,0,h+.014,(k+.5)/m*d-d/2);for(const s of [-1,1])b(.08,.022,d+.01,s*w*.3,h+.038,0,no);}return g;}
function balde(p,x,y,z,s){s=s||1;const g=sub(p,x,y,z,0,s);por(g,torno([[0,.01],[.115,.01],[.15,.27],[.165,.27],[.128,0],[0,0]].reverse(),14),O.mat('claro'));for(const yy of [.06,.21]){const r=.133+yy*.12;np(g,torno([[r-.004,-.014],[r+.006,-.014],[r+.009,.014],[r-.002,.014]],14),9,0,yy,0);}np(g,tubo([[-.16,.26,0],[-.13,.4,0],[0,.46,0],[.13,.4,0],[.16,.26,0]],.007,5),9);return g;}

/* ---------- plantas de porta e janela ---------- */
const FLS=['rosa','amarela','roxa','vermelha','branca','azul'];
function florSolta(f,x,y,z,s,c,up,m){up=up||V(0,1,0);const t1=V().crossVectors(up,V(.3,.1,1)).normalize(),t2=V().crossVectors(up,t1),b=V(x,y,z);for(let k=0;k<6;k++){const w=k/6*TAU;f.add(b,up.clone().multiplyScalar(.45).addScaledVector(t1,Math.cos(w)).addScaledVector(t2,Math.sin(w)),s,s*.85,c,-.2,w,1);}if(m)por(m,cel(new T.SphereGeometry(s*.2,6,4),C.manteiga),null,x+up.x*s*.12,y+up.y*s*.12,z+up.z*s*.12);}
// 0 buxinho de folhas com flores, 1 roseira, 2 arbusto de folhas longas com flores
function vasoPorta(p,k,sd){const R=rng(sd*31+k*7+5),f=Folhas(),cv=[C.vasoAz,C.vasoVd,C.terracota,C.vasoNo,C.vasoCr][sd%5];
 por(p,cel(torno([[0,0],[.2,0],[.215,.03],[.19,.055],[.27,.2],[.3,.34],[.285,.43],[.315,.46],[.32,.5],[.29,.505],[.26,.45],[0,.45]],20),cv));por(p,cel(new T.CircleGeometry(.262,16),C.terra),null,0,.462,0,-PI/2);
 const fl=F[FLS[(sd*3+k)%6]];
 if(k===0){por(p,cel(tubo([[0,.45,0],[.015,.62,0],[0,.76,0]],[.035,.03,.026],6),C.tronco));for(let i=0;i<210;i++){const u=1-2*(i+.5)/210,a=i*2.39996,s=Math.sqrt(1-u*u),d=V(Math.cos(a)*s,u,Math.sin(a)*s),r=.3+R()*.05;f.add(V(d.x*r*.86,.98+d.y*r*.86,d.z*r*.86),V(d.x*.75+(R()-.5)*.6,.75+d.y*.3,d.z*.75+(R()-.5)*.6),.17+R()*.05,.12,i%5===0?F.clara:F.ficus,1.1,(R()-.5)*.5,1);}
  for(let i=0;i<9;i++){const u=.9-1.5*i/9,a=i*2.4,s=Math.sqrt(1-u*u),d=V(Math.cos(a)*s,u,Math.sin(a)*s);florSolta(f,d.x*.37,.98+d.y*.37,d.z*.37,.065,fl,d,p);}}
 else if(k===1){for(let b=0;b<9;b++){const a=b*2.4,l=.5+R()*.35,e=V(Math.cos(a)*(.14+R()*.16),.46+l,Math.sin(a)*(.14+R()*.16));por(p,cel(tubo([[Math.cos(a)*.05,.45,Math.sin(a)*.05],[e.x*.6,.46+l*.55,e.z*.6],[e.x,e.y,e.z]],[.012,.01,.006],5),C.caule));for(let i=0;i<9;i++){const t=.25+.7*i/9,w=i*2.4;f.add(V(e.x*t,.46+l*t,e.z*t),V(Math.cos(w),.45,Math.sin(w)),.17,.11,i%3?F.ficus:F.clara,.9,(R()-.5)*.6);}
   florSolta(f,e.x,e.y+.01,e.z,.095,fl,V(Math.cos(a)*.4,1,Math.sin(a)*.4).normalize(),p);florSolta(f,e.x,e.y+.02,e.z,.06,fl,V(Math.cos(a)*.3,1,Math.sin(a)*.3).normalize());}}
 else{for(let i=0;i<46;i++){const a=i*2.4,t=i/46;f.add(V(Math.cos(a)*.1,.46,Math.sin(a)*.1),V(Math.cos(a)*(1-.75*t),.7+t,Math.sin(a)*(1-.75*t)),.42+R()*.2+.12*t,.075,i%4?F.alface:F.clara,1.2-.7*t,(R()-.5)*.4,3);}
  for(let i=0;i<11;i++){const a=i*2.4,r=.06+.2*(i%4)/4,y=.86+R()*.24;por(p,cel(tubo([[Math.cos(a)*.05,.46,Math.sin(a)*.05],[Math.cos(a)*r,y,Math.sin(a)*r]],.006,4),C.caule));florSolta(f,Math.cos(a)*r,y,Math.sin(a)*r,.075,i%3?fl:F.branca,V(Math.cos(a)*.35,1,Math.sin(a)*.35).normalize(),p);}}
 f.malha(p);}
// jardineira de janela: caixa de tábuas com suporte, folhas caindo e flores
function floreira(p,L,sd,m){const R=rng(sd*17+3),f=Folhas(),no=m||O.mat('nogueira'),b=(w,h,d,x,y,z)=>por(p,O.almofada(w,h,d,.008,{tile:.8,sx:1,sy:1,sz:1}),no,x,y,z);
 b(L,.2,.03,0,0,.12);b(L,.2,.03,0,0,-.12);b(L,.03,.26,0,-.09,0);for(const s of [-1,1]){b(.03,.22,.28,s*L/2,0,0);b(.045,.05,.3,s*L*.32,-.13,0);}b(L+.05,.03,.05,0,.1,.125);por(p,cel(new T.PlaneGeometry(L-.03,.22),C.terra),null,0,.075,0,-PI/2);
 const n=Math.round(L*46);for(let i=0;i<n;i++){const x=(R()-.5)*(L-.08),fr=R();f.add(V(x,.08,(R()-.5)*.16),V((R()-.5)*.9,fr<.4?.35:1,fr<.4?1:(R()-.5)*.8),.16+R()*.1,.1,i%4===0?F.samambaia:i%3?F.clara:F.ficus,fr<.4?2.2:1,(R()-.5)*.6,2);}
 const k=Math.max(4,Math.round(L*8)),c1=F[FLS[sd%6]],c2=F[FLS[(sd+2)%6]];for(let i=0;i<k;i++){const x=((i+.5)/k-.5)*(L-.1),z=(R()-.35)*.16,y=.2+R()*.1;florSolta(f,x,y,z,.062+R()*.014,i%3?c1:c2,V((R()-.5)*.5,.8,.55).normalize(),p);}f.malha(p);}

/* ---------- pavilhão do mirante ---------- */
// telhado octogonal curvo: do raio r1 (alto, y1) ao beiral r0 (y0); as pontas sobem 'pt'
function telhado8(r0,y0,r1,y1,pt,esp,tile,baixo){const P=[],U=[],Q=[],W=[],nr=7,na=4;const f=(k,i,e)=>{const t=k/nr,A=(Math.floor(i/na)+(i%na)/na)/8*TAU,m=((i%na)/na-.5)*2,cn=Math.abs(m),R=(r1+(r0-r1)*t),ap=Math.cos(PI/8)/Math.cos(((i%na)/na-.5)*TAU/8),c=t*t*t*Math.pow(cn,2.2),rr=R*ap*(1+.07*c)/Math.cos(PI/8)*Math.cos(PI/8),y=y1+(y0-y1)*Math.pow(t,.62)+pt*c-(e||0);return [Math.cos(A)*rr/Math.cos(PI/8),y,Math.sin(A)*rr/Math.cos(PI/8)];};
 const L=Math.hypot(r0-r1,y1-y0);for(let k=0;k<nr;k++)for(let i=0;i<8*na;i++){const a=f(k,i),b=f(k,i+1),c=f(k+1,i+1),d=f(k+1,i),per0=TAU*(r1+(r0-r1)*k/nr)/(8*na)/tile,per1=TAU*(r1+(r0-r1)*(k+1)/nr)/(8*na)/tile,m=i%na-na/2,u=[[m*per0,-k/nr*L/tile],[(m+1)*per0,-k/nr*L/tile],[(m+1)*per1,-(k+1)/nr*L/tile],[m*per1,-(k+1)/nr*L/tile]];
   for(const z of [0,1,2,0,2,3]){P.push(...[a,b,c,d][z]);U.push(...u[z]);}const q=[a,b,c,d].map(v=>[v[0],v[1]-esp,v[2]]);for(const z of [1,0,3,1,3,2]){Q.push(...q[z]);W.push(...u[z]);}
   if(k===nr-1)for(const z of [d,c,q[2],d,q[2],q[3]]){Q.push(...z);W.push(z[0],z[1]);}}
 const mk=(a,b)=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(a,3));g.setAttribute('uv',new T.Float32BufferAttribute(b,2));g.computeVertexNormals();return g;};
 const G=mk(P,U),g2=mk(Q,W);if(G.attributes.normal.getY(0)<0)for(const g of [G,g2]){for(const n of ['position','uv']){const s=n==='uv'?2:3,a=g.attributes[n].array;for(let i=0;i<a.length;i+=3*s)for(let k=0;k<s;k++){const t=a[i+s+k];a[i+s+k]=a[i+2*s+k];a[i+2*s+k]=t;}}g.computeVertexNormals();}
 const cum=[];for(let e=0;e<8;e++){const l=[];for(let k=0;k<=nr;k++){const q=f(k,e*na);l.push([q[0],q[1]+.03,q[2]]);}cum.push(l);}return {topo:G,baixo:g2,cum};}
function pavilhao(p,M){const la=O.mat('latao'),RC=3.5,H=3.35,a8=i=>(i+.5)/8*TAU,vm=M.vermelho,ma=M.madeira;
 const b=(w,h,d,m,x,y,z,ry,t)=>por(p,O.almofada(w,h,d,.015,{tile:t||1.4,sx:1,sy:1,sz:1}),m,x,y,z,0,ry||0,0);
 for(let i=0;i<8;i++){const a=a8(i),x=Math.cos(a)*RC,z=Math.sin(a)*RC,a2=a8(i+1),x2=Math.cos(a2)*RC,z2=Math.sin(a2)*RC,mx=(x+x2)/2,mz=(z+z2)/2,L=Math.hypot(x2-x,z2-z),ry=-Math.atan2(z2-z,x2-x);
  por(p,torno([[.34,0],[.34,.1],[.27,.14],[.3,.22],[.24,.3],[0,.3]],16),M.pedra,x,0,z);
  por(p,torno([[.2,.28],[.205,.6],[.195,1.8],[.18,H-.1],[0,H-.1]],16),vm,x,0,z);for(const y of [.36,H-.42])por(p,torno([[.19,-.05],[.225,-.035],[.225,.035],[.19,.05]],16),la,x,y,z);
  // vigas, friso de treliça e mãos-francesas
  b(L,.2,.18,vm,mx,H-.08,mz,ry);b(L-.2,.1,.12,vm,mx,H-.62,mz,ry);for(let k=1;k<9;k++){const t=k/9;b(.045,.36,.05,vm,x+(x2-x)*t,H-.38,z+(z2-z)*t,ry);}for(let k=0;k<4;k++){const t=(k+.5)/4;const q=new T.TorusGeometry(.11,.02,5,14);por(p,q,la,x+(x2-x)*t,H-.38,z+(z2-z)*t,0,ry,0);}
  for(const s of [0,1]){const X=s?x2:x,Z=s?z2:z,dx=(mx-X)/(L/2),dz=(mz-Z)/(L/2);por(p,tubo([[X+dx*.18,H-1.15,Z+dz*.18],[X+dx*.3,H-.9,Z+dz*.3],[X+dx*.62,H-.7,Z+dz*.62]],[.035,.04,.035],6),vm);}
  // apoios em degraus (três blocos) até o beiral
  for(let k=0;k<3;k++){const r=RC+.05+k*.24;b(.2,.13,.3+.0*k,k%2?la:vm,Math.cos(a)*r,H+.1+k*.13,Math.sin(a)*r,-a);}b(.12,.12,2.3,ma,Math.cos(a)*(RC-.2),H+.42,Math.sin(a)*(RC-.2),PI/2-a);
  // piso de lajes em cunha
 }
 const t1=telhado8(5.35,H+.42,2.2,H+1.62,.62,.13,2.4);por(p,t1.topo,M.telha);por(p,t1.baixo,ma);b(3.2,.0,.0,ma,0,0,0);
 const t2=telhado8(2.95,H+2.02,.16,H+4.1,.42,.1,2.4);
 for(let i=0;i<8;i++){const a=a8(i),a2=a8(i+1),x=Math.cos(a)*1.95,z=Math.sin(a)*1.95,x2=Math.cos(a2)*1.95,z2=Math.sin(a2)*1.95;b(.14,.7,.14,vm,x,H+1.75,z,-a);const L=Math.hypot(x2-x,z2-z);b(L,.42,.06,ma,(x+x2)/2,H+1.72,(z+z2)/2,-Math.atan2(z2-z,x2-x));b(L,.09,.12,la,(x+x2)/2,H+1.98,(z+z2)/2,-Math.atan2(z2-z,x2-x));}
 por(p,t2.topo,M.telha);por(p,t2.baixo,ma);for(const c of [...t1.cum,...t2.cum]){por(p,tubo(c,.07,6),M.cumeeira||la);const n=c.length,A=c[n-2],B=c[n-1],d=V(B[0]-A[0],0,B[2]-A[2]).normalize();por(p,tubo([B,[B[0]+d.x*.16,B[1]+.1,B[2]+d.z*.16],[B[0]+d.x*.22,B[1]+.27,B[2]+d.z*.22],[B[0]+d.x*.12,B[1]+.36,B[2]+d.z*.12]],[.07,.06,.045,.02],6),la);}
 por(p,torno([[0,0],[.34,0],[.36,.08],[.2,.16],[.14,.3],[.26,.44],[.3,.6],[.2,.76],[.09,.84],[.07,1.0],[.12,1.08],[.05,1.24],[.02,1.6],[0,1.62]],16),la,0,H+4.02,0);
 // forro com raios
 for(let i=0;i<8;i++){const a=i/8*TAU;b(.1,.1,3.4,vm,Math.cos(a)*1.6,H+.52,Math.sin(a)*1.6,PI/2-a);}por(p,torno([[0,-.12],[.3,-.1],[.38,0],[.3,.1],[0,.12]],16),la,0,H+.5,0);
 // lanterna grande no centro e uma em cada ponta
 np(p,tubo([[0,H+.4,0],[0,H-.1,0]],.012,5),9);O.poeLanterna(p,0,H-.75,0,1.15);for(let i=0;i<8;i+=2){const q=t1.cum[i][t1.cum[i].length-1];np(p,tubo([[q[0]*.95,q[1]-.12,q[2]*.95],[q[0]*.95,q[1]-.3,q[2]*.95]],.008,4),9);O.poeLanterna(p,q[0]*.95,q[1]-.3-.605*.62,q[2]*.95,.62);}
 // mesa redonda de pedra com quatro bancos
 por(p,torno([[.42,0],[.42,.08],[.2,.16],[.16,.55],[.34,.66],[.72,.7],[.75,.74],[.72,.78],[0,.78]],22),M.pedra);for(let i=0;i<4;i++){const a=i/4*TAU+PI/4;por(p,torno([[.2,0],[.24,.06],[.26,.22],[.24,.38],[.2,.44],[0,.44]],14),M.pedra,Math.cos(a)*1.35,0,Math.sin(a)*1.35);por(p,O.almofada(.38,.07,.38,.03,{sx:3,sy:2,sz:3,gordo:.02}),O.mat(i%2?'vinho':'azul'),Math.cos(a)*1.35,.475,Math.sin(a)*1.35,0,a,0);}
 O.comida.bule(p,.12,.78,.05,1.2);O.comida.xicara(p,-.25,.78,.2,1.2);O.comida.xicara(p,.3,.78,-.25,1.2);O.comida.cestaFrutas(p,-.2,.78,-.2,1,1);}

Object.assign(O,{NAT:{matNat,casca,nc,np,geoPedra},pedra,tronco,fogo,chama,matBrasa,fogueira,tripe,canoa,corda,cordaSolta,caixaX:caixa,balde,vasoPorta,floreira,florSolta,pavilhao});
})();
