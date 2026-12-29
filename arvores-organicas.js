/* Biblioteca de árvores orgânicas: troncos em tubo contínuo (raiz alargada, caroços na casca, galhos que afinam)
   e copas feitas de folhas/flores desenhadas uma a uma, em massas com volume.
   window.arcanoTrees.make(tipo,{h:altura em metros,seed}) -> THREE.Group com a base em (0,0,0).
   Tipos: cerejeira, carvalho, pinheiro, betula, salgueiro, bordo, acacia, outono. */
(function(){
'use strict';
const T=window.THREE;if(!T)return;
const PI=Math.PI,TAU=PI*2;
const CUR={density:1,shadows:true,lod:0}; // lod 0 = completa, 1 = meia distância, 2 = longe (mesma árvore, menos polígonos)
const mkRng=sd=>{let s=(sd>>>0)||1;return()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;};};

/* ---------- Texturas ---------- */
const cache={};
function canvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c;}
function tex(c,rep){const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;if(rep){t.wrapS=t.wrapT=T.RepeatWrapping;}return t;}
function barkTex(kind){
 const k='b'+kind;if(cache[k])return cache[k];
 const R=mkRng(kind.length*977+kind.charCodeAt(0)),c=canvas(128,256),g=c.getContext('2d');
 const base={cherry:'#5b3a30',oak:'#4a3a2c',pine:'#5a3a28',birch:'#e6e2d8',willow:'#5c5648',maple:'#5a4636',acacia:'#4a4034',outono:'#bb8f62',bambuzal:'#8a9c3e'}[kind]||'#5a4030';
 const CP=window.arcanoCasca;if(CP&&CP.cores[kind]){const t=tex(CP.par(CP.cores[kind],256,512,true).cor,true);   // v112: casca pintada, veios longos
  if(kind==='birch'){const q=canvas(256,512),h=q.getContext('2d');h.drawImage(t.image,0,0);h.lineCap='round';for(let i=0;i<44;i++){const x=R()*256,y=R()*512,w=34+R()*90,e=6+R()*13,cv=(R()-.5)*8;for(const dx of [-256,0]){h.fillStyle='rgba(52,46,42,'+(.5+R()*.35)+')';h.beginPath();h.moveTo(x+dx,y);h.quadraticCurveTo(x+dx+w/2,y+cv-e,x+dx+w,y);h.quadraticCurveTo(x+dx+w/2,y+cv+e,x+dx,y);h.fill();}}t.image=q;}
  cache[k]=t;return t;}
 g.fillStyle=base;g.fillRect(0,0,128,256);
 if(kind==='bambuzal'){ // colmo liso com nós: anel claro, sulco escuro e um pó azulado logo abaixo
  const q=g.createLinearGradient(0,0,128,0);q.addColorStop(0,'#5d7a2c');q.addColorStop(.4,'#a9bd4e');q.addColorStop(1,'#567228');g.fillStyle=q;g.fillRect(0,0,128,256);
  for(let i=0;i<50;i++){g.fillStyle='rgba(40,66,20,'+(.06+R()*.12)+')';g.fillRect(R()*128,0,1+R()*2,256);}
  for(const y of [60,188]){g.fillStyle='rgba(206,226,190,.35)';g.fillRect(0,y+6,128,14);g.fillStyle='#e0cf74';g.fillRect(0,y-4,128,6);g.fillStyle='#4a5a22';g.fillRect(0,y+2,128,4);}}
 const t=tex(c,true);cache[k]=t;return t;
}
// site v124: ramo com várias folhas no mesmo cartão. Longe (ou no celular) cada cartão cobre mais área; antes ele era UMA folha esticada
function ramoTex(base,nv){const f=leafTex(base).image,S=nv>1?512:256,c=canvas(S,S),g=c.getContext('2d'),R=mkRng(base.length*61+nv*17+base.charCodeAt(1));
 const tons=[-.42,-.26,-.12,0,0,.16].map(v=>{const q=canvas(f.width,f.height),h=q.getContext('2d');h.drawImage(f,0,0);h.globalCompositeOperation='source-atop';h.fillStyle=v<0?'rgba(16,30,46,'+(-v)+')':'rgba(255,255,226,'+v+')';h.fillRect(0,0,q.width,q.height);return q;});
 const ramo=(x,y,a,L,lf,n)=>{const dx=Math.sin(a),dy=-Math.cos(a),fl=[];for(let i=0;i<n;i++){const t=.12+.88*i/(n-1),sd=i%2?1:-1;fl.push(i===n-1?[x+dx*L,y+dy*L,a+(R()-.5)*.2,1]:[x+dx*L*t,y+dy*L*t,a+sd*(1.12-.45*t+(R()-.5)*.35),.86+R()*.24]);}
  g.strokeStyle='rgba(74,58,36,.95)';g.lineWidth=S*(nv>1?.007:.013);g.beginPath();g.moveTo(x,y);g.lineTo(x+dx*L,y+dy*L);g.stroke();
  for(const [px,py,an,k] of fl){const w=lf*k*S;g.save();g.translate(px,py);g.rotate(an);g.drawImage(tons[Math.floor(R()*tons.length)],-w/2,-w*.93,w,w);g.restore();}};
 if(nv===1){ramo(S*.5,S*.99,0,S*.68,.31,9);ramo(S*.5,S*.80,-.85,S*.24,.27,4);ramo(S*.5,S*.78,.85,S*.24,.27,4);}
 else{for(const [x,y,a,L,n] of [[.5,.98,0,.70,10],[.5,.84,-.98,.42,8],[.5,.82,.98,.42,8],[.5,.60,-.80,.36,7],[.5,.58,.80,.36,7],[.5,.96,-1.25,.30,6],[.5,.96,1.25,.30,6]])ramo(S*x,S*y,a,S*L,.165,n+1);}
 return tex(c,false);}
const IDEAL={maple:.36,oakleaf:.36,round:.27,small:.22,fan:.28,olive:.22,lance:.42,broad:.32};   // tamanho natural da folha, em metros
function leafTex(kind){
 const k='l'+kind;if(cache[k])return cache[k];const hs=kind.indexOf('#');if(hs>0)return cache[k]=ramoTex(kind.slice(0,hs),+kind.slice(hs+1));
 const SZ=kind==='oakleaf'?256:128,c=canvas(SZ,SZ),g=c.getContext('2d');g.translate(SZ/2,SZ/2);g.scale(SZ/128,SZ/128);
 const vein=(col)=>{g.strokeStyle=col;g.lineWidth=2;g.beginPath();g.moveTo(0,-54);g.lineTo(0,56);g.stroke();for(let i=-3;i<=3;i++){g.beginPath();g.moveTo(0,i*14);g.lineTo(24,i*14-12);g.moveTo(0,i*14);g.lineTo(-24,i*14-12);g.stroke();}};
 if(kind==='blossom'){
  const petal=ang=>{g.save();g.rotate(ang);g.beginPath();g.moveTo(0,-4);g.bezierCurveTo(-26,-18,-24,-52,-7,-56);g.lineTo(0,-48);g.lineTo(7,-56);g.bezierCurveTo(24,-52,26,-18,0,-4);g.closePath();
   const gr=g.createLinearGradient(0,-4,0,-56);gr.addColorStop(0,'#e0608a');gr.addColorStop(.35,'#ff9cbd');gr.addColorStop(1,'#fff2f6');g.fillStyle=gr;g.fill();g.strokeStyle='rgba(150,40,80,.55)';g.lineWidth=2.2;g.stroke();g.strokeStyle='rgba(190,70,110,.4)';g.lineWidth=1.3;g.beginPath();g.moveTo(0,-8);g.lineTo(0,-40);g.stroke();g.restore();};
  for(let i=0;i<5;i++)petal(i*TAU/5);g.fillStyle='#c0305f';g.beginPath();g.arc(0,0,7,0,6.3);g.fill();
  for(let i=0;i<9;i++){const an=i/9*TAU;g.strokeStyle='#ffe27a';g.lineWidth=2;g.beginPath();g.moveTo(0,0);g.lineTo(Math.cos(an)*16,Math.sin(an)*16);g.stroke();g.fillStyle='#ffd24a';g.beginPath();g.arc(Math.cos(an)*16,Math.sin(an)*16,2.4,0,6.3);g.fill();}
 }else if(kind==='oakleaf'){
  // folha de carvalho: 3 a 4 lóbulos arredondados de cada lado, seios fundos, nervuras que entram em cada lóbulo
  const N=90,side=sg=>{const pts=[];for(let i=0;i<=N;i++){const t=i/N,y=-56+t*104,env=Math.pow(Math.sin(Math.PI*Math.pow(t,.85)),.75),lob=Math.pow(Math.abs(Math.sin(Math.PI*3.5*t+(sg>0?0:.4))),.7),w=env*(5+36*lob*(.6+.4*Math.sin(Math.PI*Math.min(1,t*1.2))));pts.push([sg*w,y]);}return pts;};
  const R1=side(1),L1=side(-1);
  g.beginPath();g.moveTo(0,-58);for(const [x,y] of R1)g.lineTo(x,y);g.lineTo(0,50);for(let i=L1.length-1;i>=0;i--)g.lineTo(L1[i][0],L1[i][1]);g.closePath();
  const gr=g.createLinearGradient(-30,-50,30,50);gr.addColorStop(0,'#d0ef80');gr.addColorStop(.45,'#7cc24a');gr.addColorStop(1,'#3e8a38');g.fillStyle=gr;g.fill();
  g.save();g.clip();
  g.fillStyle='rgba(255,255,200,.18)';g.beginPath();g.ellipse(-10,-20,10,34,.2,0,6.3);g.fill();
  g.fillStyle='rgba(20,70,30,.13)';g.beginPath();g.ellipse(14,26,14,30,-.2,0,6.3);g.fill();
  g.strokeStyle='rgba(30,90,40,.65)';g.lineWidth=2.6;g.beginPath();g.moveTo(0,-56);g.lineTo(0,52);g.stroke();
  g.lineWidth=1.5;for(let i=0;i<7;i++){const y=-42+i*13;for(const sg of [-1,1]){g.beginPath();g.moveTo(0,y+6);g.quadraticCurveTo(sg*14,y+2,sg*28,y-5);g.stroke();}}
  for(let i=0;i<60;i++){g.fillStyle='rgba(30,80,30,'+(.05+Math.random()*.08)+')';g.beginPath();g.arc((Math.random()-.5)*50,(Math.random()-.5)*100,.8+Math.random()*1.4,0,6.3);g.fill();}
  g.restore();
  g.lineJoin='round';g.lineWidth=2.6;g.strokeStyle='rgba(22,64,28,.92)';g.beginPath();g.moveTo(0,-58);for(const [x,y] of R1)g.lineTo(x,y);g.lineTo(0,50);for(let i=L1.length-1;i>=0;i--)g.lineTo(L1[i][0],L1[i][1]);g.closePath();g.stroke();
  g.strokeStyle='#5a4a2a';g.lineWidth=3;g.beginPath();g.moveTo(0,50);g.lineTo(0,62);g.stroke();
 }else if(kind==='broad'){
  g.beginPath();if(kind==='oakleaf'){g.moveTo(0,-58);for(let i=0;i<5;i++){const y=-46+i*21;g.quadraticCurveTo(30,y-4,18+ (i%2)*8,y+10);g.quadraticCurveTo(26,y+16,4,y+22);} g.lineTo(0,58);for(let i=4;i>=0;i--){const y=-46+i*21;g.quadraticCurveTo(-4,y+22,-26,y+16);g.quadraticCurveTo(-18-(i%2)*8,y+10,-30,y-4);}g.closePath();}
  else{g.moveTo(0,-58);g.bezierCurveTo(40,-36,38,30,0,58);g.bezierCurveTo(-38,30,-40,-36,0,-58);g.closePath();}
  const gr=g.createLinearGradient(0,-58,0,58);gr.addColorStop(0,'#c4ea78');gr.addColorStop(.5,'#7fc24e');gr.addColorStop(1,'#3f8f3c');g.fillStyle=gr;g.fill();g.save();g.clip();vein('rgba(20,70,30,.55)');g.fillStyle='rgba(255,255,210,.2)';g.beginPath();g.ellipse(-12,-22,9,24,.25,0,6.3);g.fill();g.restore();g.lineWidth=3.5;g.strokeStyle='rgba(18,54,26,.9)';g.stroke();
 }else if(kind==='maple'){
  g.beginPath();const pts=[[0,-60],[10,-38],[34,-46],[26,-20],[52,-12],[30,6],[38,34],[10,22],[0,56],[-10,22],[-38,34],[-30,6],[-52,-12],[-26,-20],[-34,-46],[-10,-38]];pts.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();
  const gr=g.createRadialGradient(0,0,4,0,0,60);gr.addColorStop(0,'#ffd04a');gr.addColorStop(.55,'#ff8a2a');gr.addColorStop(1,'#d83a1f');g.fillStyle=gr;g.fill();g.save();g.clip();g.strokeStyle='rgba(120,30,10,.6)';g.lineWidth=2.2;for(const [x,y] of [[0,-58],[34,-44],[50,-12],[36,32],[-36,32],[-50,-12],[-34,-44]]){g.beginPath();g.moveTo(0,10);g.lineTo(x,y);g.stroke();}g.restore();g.lineWidth=3;g.strokeStyle='rgba(110,26,10,.9)';g.stroke();
 }else if(kind==='needle'){
  g.lineCap='round';for(let i=0;i<26;i++){const a=-PI/2+(i-13)/13*1.05,L=34+((i*37)%16),x0=(i%3-1)*3,col=i%2?'#2f6a3a':'#3f8449';g.strokeStyle=col;g.lineWidth=3.2;g.beginPath();g.moveTo(x0,40);g.lineTo(x0+Math.cos(a)*L,40+Math.sin(a)*L*1.5);g.stroke();}
  g.strokeStyle='#4a3a28';g.lineWidth=3;g.beginPath();g.moveTo(0,58);g.lineTo(0,34);g.stroke();
 }else if(kind==='small'){
  g.beginPath();g.moveTo(0,-50);g.bezierCurveTo(30,-30,30,26,0,52);g.bezierCurveTo(-30,26,-30,-30,0,-50);g.closePath();const gr=g.createLinearGradient(0,-50,0,52);gr.addColorStop(0,'#d8f08a');gr.addColorStop(1,'#8cc84a');g.fillStyle=gr;g.fill();g.save();g.clip();vein('rgba(60,100,30,.5)');g.restore();g.lineWidth=3;g.strokeStyle='rgba(40,80,26,.85)';g.stroke();
 }else if(kind==='olive'){
  // folha de oliveira: estreita, verde-acinzentada em cima e prateada na metade de baixo, nervura clara
  g.beginPath();g.moveTo(0,-60);g.bezierCurveTo(13,-30,12,34,0,60);g.bezierCurveTo(-12,34,-13,-30,0,-60);g.closePath();
  const gr=g.createLinearGradient(-12,0,12,0);gr.addColorStop(0,'#c9d3bd');gr.addColorStop(.48,'#9aab88');gr.addColorStop(.52,'#7d9270');gr.addColorStop(1,'#62775a');g.fillStyle=gr;g.fill();
  g.strokeStyle='rgba(40,60,40,.75)';g.lineWidth=2.4;g.stroke();g.strokeStyle='rgba(230,236,220,.7)';g.lineWidth=1.6;g.beginPath();g.moveTo(0,-54);g.lineTo(0,56);g.stroke();
 }else if(kind==='lance'){
  g.beginPath();g.moveTo(0,-60);g.bezierCurveTo(16,-30,14,34,0,60);g.bezierCurveTo(-14,34,-16,-30,0,-60);g.closePath();const gr=g.createLinearGradient(0,-60,0,60);gr.addColorStop(0,'#c8e87c');gr.addColorStop(1,'#6fb148');g.fillStyle=gr;g.fill();g.strokeStyle='rgba(30,80,30,.8)';g.lineWidth=2.6;g.stroke();g.beginPath();g.moveTo(0,-54);g.lineTo(0,56);g.stroke();
 }else if(kind==='round'){
  g.beginPath();g.moveTo(0,-56);g.bezierCurveTo(44,-44,46,30,0,58);g.bezierCurveTo(-46,30,-44,-44,0,-56);g.closePath();
  const gr=g.createLinearGradient(-30,-50,30,50);gr.addColorStop(0,'#b4b4b4');gr.addColorStop(1,'#7c7c7c');g.fillStyle=gr;g.fill();
  g.save();g.clip();g.strokeStyle='rgba(90,90,90,.55)';g.lineWidth=2.4;g.beginPath();g.moveTo(0,-50);g.lineTo(0,54);g.stroke();
  g.lineWidth=1.4;for(let i=-2;i<=2;i++){g.beginPath();g.moveTo(0,i*16+4);g.quadraticCurveTo(12,i*16-2,26,i*16-10);g.moveTo(0,i*16+4);g.quadraticCurveTo(-12,i*16-2,-26,i*16-10);g.stroke();}
  g.fillStyle='rgba(255,255,255,.22)';g.beginPath();g.ellipse(-12,-18,8,22,.25,0,6.3);g.fill();g.restore();
  g.lineWidth=3;g.strokeStyle='rgba(60,60,60,.85)';g.beginPath();g.moveTo(0,-56);g.bezierCurveTo(44,-44,46,30,0,58);g.bezierCurveTo(-46,30,-44,-44,0,-56);g.closePath();g.stroke();
 }else if(kind==='fan'){
  g.beginPath();g.moveTo(0,52);g.lineTo(-44,-26);g.quadraticCurveTo(-30,-56,-6,-50);g.lineTo(0,-38);g.lineTo(6,-50);g.quadraticCurveTo(30,-56,44,-26);g.closePath();
  const gr=g.createRadialGradient(0,40,4,0,40,96);gr.addColorStop(0,'#7e7e7e');gr.addColorStop(1,'#b8b8b8');g.fillStyle=gr;g.fill();
  g.save();g.clip();g.strokeStyle='rgba(110,110,110,.45)';g.lineWidth=1.3;for(let i=-6;i<=6;i++){const a=-PI/2+i*.13;g.beginPath();g.moveTo(0,48);g.lineTo(Math.cos(a)*100,48+Math.sin(a)*100);g.stroke();}g.restore();
  g.lineWidth=3;g.strokeStyle='rgba(70,70,70,.85)';g.stroke();g.strokeStyle='#6b5a3a';g.lineWidth=3;g.beginPath();g.moveTo(0,52);g.lineTo(0,62);g.stroke();
 }else if(kind==='petal'){
  for(let i=0;i<5;i++){g.save();g.rotate(i*TAU/5);g.beginPath();g.moveTo(0,-4);g.bezierCurveTo(-24,-18,-22,-50,0,-56);g.bezierCurveTo(22,-50,24,-18,0,-4);g.closePath();
   const gr=g.createLinearGradient(0,-4,0,-56);gr.addColorStop(0,'#868686');gr.addColorStop(1,'#cfcfcf');g.fillStyle=gr;g.fill();g.strokeStyle='rgba(80,80,80,.55)';g.lineWidth=2;g.stroke();g.restore();}
  g.fillStyle='#e8d070';g.beginPath();g.arc(0,0,8,0,6.3);g.fill();
 }else if(kind==='acacia'){
  for(let i=-5;i<=5;i++){g.save();g.translate(0,i*10);g.beginPath();g.ellipse(-20,0,20,6,.25,0,6.3);g.ellipse(20,0,20,6,-.25,0,6.3);g.fillStyle=i%2?'#8fc04a':'#a8d25a';g.fill();g.restore();}
  g.strokeStyle='#5f7a30';g.lineWidth=3;g.beginPath();g.moveTo(0,-56);g.lineTo(0,56);g.stroke();
 }
 const t=tex(c,false);cache[k]=t;return t;
}
const matCache={};
function barkMat(kind){return matCache['b'+kind]||(matCache['b'+kind]=(m=>window.arcanoCasca&&!/birch|bambu/.test(kind)?window.arcanoCasca.musgo(m):m)(new T.MeshStandardMaterial({name:'casca '+kind,map:barkTex(kind),roughness:1,side:T.DoubleSide})));}
function leafMat(kind){if(matCache['l'+kind])return matCache['l'+kind];const m=matCache['l'+kind]=new T.MeshStandardMaterial({map:leafTex(kind),alphaTest:kind.indexOf('#')>0?.36:.45,side:T.DoubleSide,vertexColors:true,roughness:1,name:'tree leaf '+kind});if(window.arcanoPaintLeaf)window.arcanoPaintLeaf(m);return m;}

/* ---------- Construção ---------- */
function Builder(kind,R){
 const g=new T.Group(),leaves={};let rng=R; // folhas usam um gerador próprio por massa: a forma da árvore é a mesma em todos os níveis de detalhe
 function tube(pts,rad,flare,sd,sides){
  if((CUR.lod===2&&rad[0]<.07)||(CUR.lod===1&&rad[0]<.035))return;
  const curve=new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(p[0],p[1],p[2]))),N=CUR.lod===2?Math.max(2,Math.round(curve.getLength()*.45)):CUR.lod===1?Math.max(4,Math.round(curve.getLength()*.9)):Math.max(10,Math.round(curve.getLength()*3.5)),S=CUR.lod===2?3:CUR.lod===1?5:(flare>0?Math.max(sides||10,16):(sides||10)),fr=curve.computeFrenetFrames(N,false),len=curve.getLength();
  const P=[],U=[],I=[],voltas=Math.max(1,Math.round(rad[0]*1.8)),forte=flare>.45?.11:0;
  for(let i=0;i<=N;i++){const t=i/N,pos=curve.getPoint(t),f=t*(rad.length-1),k=Math.min(rad.length-2,Math.floor(f)),rr=(rad[k]+(rad[k+1]-rad[k])*(f-k))*(1+flare*Math.exp(-t*8)),nn=fr.normals[i],bb=fr.binormals[i];
   for(let j=0;j<=S;j++){const an=j/S*TAU,lump=1+forte*(Math.pow(.5+.5*Math.sin(an*4+t*7+sd),2)-.4)+.09*Math.sin(an*3+t*8+sd)+.06*Math.sin(an*5-t*13+sd*2)+(flare>0?.2*Math.pow(.5+.5*Math.cos(an*5+sd),3)*Math.exp(-t*6):0),dx=nn.x*Math.cos(an)+bb.x*Math.sin(an),dy=nn.y*Math.cos(an)+bb.y*Math.sin(an),dz=nn.z*Math.cos(an)+bb.z*Math.sin(an);
    P.push(pos.x+dx*rr*lump,pos.y+dy*rr*lump,pos.z+dz*rr*lump);U.push(j/S*voltas+(flare>0?t*len*.17:0),t*len/(voltas>1?3.4:1.8));}}
  for(let i=0;i<N;i++)for(let j=0;j<S;j++){const q=i*(S+1)+j;I.push(q,q+S+1,q+1,q+1,q+S+1,q+S+2);}
  const base0=twigs.P.length/3;for(let i=0;i<P.length;i++)twigs.P.push(P[i]);for(let i=0;i<U.length;i++)twigs.U.push(U[i]);for(let i=0;i<I.length;i++)twigs.I.push(I[i]+base0);
 }
 function card(lk,px,py,pz,size,nrm,col,orient){ // um cartão de folha/flor
  const L=leaves[lk]||(leaves[lk]=[]);
  const a=rng()*TAU,ca=Math.cos(a),sa=Math.sin(a),tl=rng()*1.4-.7;
  let ux=[ca,0,sa],uy=[-sa*Math.sin(tl),Math.cos(tl),ca*Math.sin(tl)];
  if(orient){ux=orient.u;uy=orient.v;}
  const hs=size/2,asp=orient&&orient.asp?orient.asp:1,p=[[-hs,-hs*asp],[hs,-hs*asp],[hs,hs*asp],[-hs,hs*asp]].map(([u,v])=>[px+ux[0]*u+uy[0]*v,py+ux[1]*u+uy[1]*v,pz+ux[2]*u+uy[2]*v]);
  L.push({p,n:nrm,c:col});
 }
 const twigs={P:[],U:[],I:[]};
 function twig(a,b,r){ // galhinho reto de 5 lados, base grossa e ponta fina
  if(CUR.lod)return;
  const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],L=Math.hypot(dx,dy,dz)||1,dir=[dx/L,dy/L,dz/L];
  let ux=Math.abs(dir[1])>.9?[1,0,0]:[0,1,0];const nx=[dir[1]*ux[2]-dir[2]*ux[1],dir[2]*ux[0]-dir[0]*ux[2],dir[0]*ux[1]-dir[1]*ux[0]],nl=Math.hypot(...nx)||1;nx[0]/=nl;nx[1]/=nl;nx[2]/=nl;
  const bx=[dir[1]*nx[2]-dir[2]*nx[1],dir[2]*nx[0]-dir[0]*nx[2],dir[0]*nx[1]-dir[1]*nx[0]],S=5,base=twigs.P.length/3;
  for(let ring=0;ring<2;ring++){const rr=ring?r*.35:r,c=ring?b:a;for(let j=0;j<=S;j++){const an=j/S*TAU,ca=Math.cos(an),sa=Math.sin(an);twigs.P.push(c[0]+(nx[0]*ca+bx[0]*sa)*rr,c[1]+(nx[1]*ca+bx[1]*sa)*rr,c[2]+(nx[2]*ca+bx[2]*sa)*rr);twigs.U.push(j/S,ring*Math.max(.3,L));}}
  for(let j=0;j<S;j++){const q=base+j;twigs.I.push(q,q+S+1,q+1,q+1,q+S+1,q+S+2);}
 }
 const ALIGNED={oakleaf:1,small:1,lance:1,olive:1,maple:1,acacia:1,broad:1,round:1,fan:1};
 /* Massa de folhagem com "cumes": vários lóbulos, cada um com galhinhos que saem do miolo e folhas ao longo deles. */
 function clump(lk,cx,cy,cz,rx,ry,rz,n,size,palette,opt){
  opt=opt||{};const Rl=mkRng(Math.floor(R()*4294967295)+1),R0=rng;rng=Rl;if(ALIGNED[lk]){n*=2.4;size*=1.3;}
  const lod=CUR.lod,n0=Math.max(30,n*(lod?.4:CUR.density));n=lod===2?Math.max(5,n0*.09):lod===1?Math.max(12,n0*.32):n0;if(lod)size*=1.33;else if(CUR.density<.8)size*=1+(1-CUR.density)*.55;const lobes=[{x:0,y:0,z:0,r:.62,w:1.3}];
  const nl=lod===2?3:(opt.lobes||(5+Math.floor(Rl()*3)));
  for(let i=0;i<nl;i++){let vx=Rl()-.5,vy=Rl()-.15,vz=Rl()-.5;if(opt.flat)vy*=.25;const l=Math.hypot(vx,vy,vz)||1;lobes.push({x:vx/l*.62,y:vy/l*.5,z:vz/l*.62,r:.42+Rl()*.2,w:1});}
  const wsum=lobes.reduce((a,b)=>a+b.w*b.r*b.r,0),per=lod===2?2:lod===1?4:9,minS=lod?1:2;
  if(lod){let est=0;for(const lb of lobes)est+=Math.max(minS,Math.round(n*lb.w*lb.r*lb.r/wsum/per))*per;size*=Math.min(2.6,Math.sqrt(n0/est))*.9;}
  const real=ALIGNED[lk],ideal=IDEAL[lk];if(ideal){const q=size*1.25/ideal;if(q>2.7)lk+='#2';else if(q>1.25)lk+='#1';}
  for(const lb of lobes){
   const share=n*lb.w*lb.r*lb.r/wsum,sprigs=Math.max(minS,Math.round(share/per));
   // galho principal do lóbulo (do centro da massa até o centro do lóbulo)
   const c0=[cx,cy,cz],c1=[cx+lb.x*rx,cy+lb.y*ry,cz+lb.z*rz];
   if(lb.x||lb.y||lb.z)twig(c0,c1,size*.14);
   for(let sp=0;sp<sprigs;sp++){
    let vx=Rl()-.5,vy=Rl()-.5,vz=Rl()-.5;const l=Math.hypot(vx,vy,vz)||1;vx/=l;vy/=l;vz/=l;if(vy<0)vy*=opt.flat?.3:.8;
    const sh=(opt.inner||.5)+(1-(opt.inner||.5))*Math.pow(Rl(),.45);
    const e=[c1[0]+vx*lb.r*rx*sh,c1[1]+vy*lb.r*ry*sh,c1[2]+vz*lb.r*rz*sh],s0=[c1[0]+vx*lb.r*rx*sh*.3,c1[1]+vy*lb.r*ry*sh*.3,c1[2]+vz*lb.r*rz*sh*.3];
    twig(s0,e,size*.05);
    const dx=e[0]-s0[0],dy=e[1]-s0[1],dz=e[2]-s0[2],dl=Math.hypot(dx,dy,dz)||1,dir=[dx/dl,dy/dl,dz/dl];
    // cor: alto e perto da casca = claro; dentro e embaixo = escuro (dá volume a cada lóbulo)
    const rad=Math.hypot(vx*.9,vz*.9)*0,top=Math.max(0,vy),low=Math.max(0,-vy);
    const br=Math.max(.45,.5+.42*sh+.22*top-.16*low-(lb.x===0&&lb.y===0&&lb.z===0?.1:0));
    for(let k=0;k<per;k++){
     const t=.45+.55*Rl(),px=s0[0]+dx*t+(Rl()-.5)*size*.5,py=s0[1]+dy*t+(Rl()-.5)*size*.5,pz=s0[2]+dz*t+(Rl()-.5)*size*.5;
     const pc=palette[Math.floor(Rl()*palette.length)],col=pc.map(v=>Math.min(1.2,v*(br+(Rl()-.5)*.08))),sz=size*(1.0+Rl()*.5);
     const nrm=[vx*.8,vy*.8+.35,vz*.8];
     if(real){ // folha presa ao galhinho, apontando para fora e abrindo para os lados
      const ang=(Rl()-.5)*1.6,ca=Math.cos(ang),sa=Math.sin(ang);let sx=Rl()-.5,sy=Rl()-.5,sz2=Rl()-.5;const dd=sx*dir[0]+sy*dir[1]+sz2*dir[2];sx-=dd*dir[0];sy-=dd*dir[1];sz2-=dd*dir[2];const sl=Math.hypot(sx,sy,sz2)||1;sx/=sl;sy/=sl;sz2/=sl;
      const v=[dir[0]*ca+sx*sa,dir[1]*ca+sy*sa-.12,dir[2]*ca+sz2*sa],vl=Math.hypot(...v);v[0]/=vl;v[1]/=vl;v[2]/=vl;
      let u=[v[1]*sz2-v[2]*sy,v[2]*sx-v[0]*sz2,v[0]*sy-v[1]*sx];const ul=Math.hypot(...u)||1;u=[u[0]/ul,u[1]/ul,u[2]/ul];
      // o cartão nasce na ponta do galho: base em (px,py,pz) e cresce para fora
      card(lk,px+v[0]*sz*.5,py+v[1]*sz*.5,pz+v[2]*sz*.5,sz,nrm,col,{u,v,asp:1});
     }else card(lk,px,py,pz,sz,nrm,col);
    }
   }
  }
  rng=R0;
 }
 function finish(){
  if(twigs.P.length){const gg=new T.BufferGeometry();gg.setAttribute('position',new T.Float32BufferAttribute(twigs.P,3));gg.setAttribute('uv',new T.Float32BufferAttribute(twigs.U,2));gg.setIndex(twigs.I);gg.computeVertexNormals();const m=new T.Mesh(gg,barkMat(kind));m.castShadow=true;m.receiveShadow=true;g.add(m);}
  for(const lk in leaves){const list=leaves[lk],n=list.length;if(!n)continue;
   const P=new Float32Array(n*12),U=new Float32Array(n*8),C=new Float32Array(n*12),Nn=new Float32Array(n*12),I=new Uint32Array(n*6);
   list.forEach((q,i)=>{for(let k=0;k<4;k++){P.set(q.p[k],i*12+k*3);Nn.set(q.n,i*12+k*3);C.set(q.c,i*12+k*3);}U.set([0,0,1,0,1,1,0,1],i*8);I.set([i*4,i*4+1,i*4+2,i*4,i*4+2,i*4+3],i*6);});
   const gg=new T.BufferGeometry();gg.setAttribute('position',new T.BufferAttribute(P,3));gg.setAttribute('uv',new T.BufferAttribute(U,2));gg.setAttribute('color',new T.BufferAttribute(C,3));gg.setAttribute('normal',new T.BufferAttribute(Nn,3));gg.setIndex(new T.BufferAttribute(I,1));
   const m=new T.Mesh(gg,leafMat(lk));m.castShadow=CUR.shadows;m.receiveShadow=true;if(CUR.shadows)m.customDepthMaterial=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,map:leafTex(lk),alphaTest:.45});g.add(m);}
  return g;
 }
 return {g,tube,card,clump,finish,R};
}

/* limbs: caminho curvo com subgalhos */
function limbs(B,base,tips,rad0,sub,sd){
 const R=B.R;
 for(const t of tips){const st=base(t),en=t.end,mid=[(st[0]+en[0])/2+(R()-.5)*.4,(st[1]+en[1])/2+(t.up||0),(st[2]+en[2])/2+(R()-.5)*.4];
  B.tube([st,mid,en],[rad0*(t.r||1),rad0*(t.r||1)*.62,rad0*(t.r||1)*.3],.15,R()*6);
  for(let k=0;k<sub;k++){const sb=[en[0]+(R()-.5)*1.4,en[1]+R()*.9,en[2]+(R()-.5)*1.4];B.tube([en,[(en[0]+sb[0])/2,(en[1]+sb[1])/2+.15,(en[2]+sb[2])/2],sb],[rad0*.2,rad0*.13,rad0*.06],0,R()*6,6);}}
}

const TYPES={
 /* árvore dourada (tipo ginkgo): tronco claro e esguio, copa alta de folhas em leque */
 dourada(h,R){const s=h/8,B=Builder('birch',R),lean=(R()-.5)*.5;
  B.tube([[0,-.2,0],[lean*.3*s,1.8*s,.05*s],[lean*.7*s,3.6*s,-.08*s],[lean*s,5.2*s,0]],[.34*s,.26*s,.2*s,.13*s],.7,R()*6,10);
  const n=6+Math.floor(R()*4),tips=[];for(let q=0;q<n;q++){const a=q/n*TAU+R()*.6,r=(1.1+R()*1.0)*s;tips.push({end:[lean*s+Math.cos(a)*r,(4.2+R()*2.6)*s,Math.sin(a)*r],up:.5*s,r:.8});}
  tips.push({end:[lean*s,7.6*s,0],up:.2*s,r:.7});
  limbs(B,()=>[lean*.6*s,(2.4+R()*2.2)*s,0],tips,.14*s,2);
  const g=R()<.5,pal=g?[[1,.8,.12],[1,.68,.06],[1,.92,.34],[.95,.56,.04]]:[[1,.86,.2],[.98,.74,.1],[1,.95,.45],[.9,.62,.06]];
  for(const t of tips){const [x,y,z]=t.end;B.clump('fan',x,y,z,1.3*s,1.2*s,1.3*s,Math.round(380*s*s),.3*(.8+.2*s),pal);}
  B.clump('fan',lean*s,6.2*s,0,1.8*s,2.2*s,1.8*s,Math.round(700*s*s),.3*(.8+.2*s),pal);
  return B.finish();},
 /* árvore de flores roxas (glicínia / jacarandá): copa larga de pétalas + cachos pendentes */
 roxa(h,R){const s=h/6,B=Builder('cherry',R);
  B.tube([[0,-.2,0],[.1*s,1.1*s,.05*s],[.35*s,2.2*s,-.06*s],[.2*s,3.0*s,.04*s]],[.42*s,.3*s,.23*s,.17*s],1,R()*6,10);
  const n=5+Math.floor(R()*3),tips=[];for(let q=0;q<n;q++){const a=q/n*TAU+R()*.5,r=(1.4+R()*.8)*s;tips.push({end:[Math.cos(a)*r,(3.4+R()*.9)*s,Math.sin(a)*r],up:-.1*s});}
  limbs(B,()=>[.2*s,(2.2+R()*.5)*s,0],tips,.15*s,2);
  const hue=R(),pal=hue<.5?[[.82,.6,1],[.7,.48,.96],[.95,.78,1],[.6,.38,.9]]:[[.9,.55,.95],[.78,.45,.92],[1,.75,.98],[.66,.35,.86]];
  for(const t of tips){const [x,y,z]=t.end;B.clump('petal',x,y,z,1.3*s,1.0*s,1.3*s,Math.round(520*s*s),.26*(.8+.2*s),pal);}
  B.clump('petal',.2*s,4.1*s,0,1.9*s,1.3*s,1.9*s,Math.round(700*s*s),.26*(.8+.2*s),pal,{inner:0});
  for(let k=0;k<30*s;k++){const a=R()*TAU,r=(.8+R()*1.6)*s,x=Math.cos(a)*r,z=Math.sin(a)*r,y0=(3.2+R()*.8)*s,len=(.5+R()*.9)*s;
   const m=Math.round(len*14);for(let i=0;i<m;i++){const f=i/m;B.card('petal',x+(R()-.5)*.12,y0-len*f,z+(R()-.5)*.12,.22*(1-f*.4),[x/r*.5,.2,z/r*.5],pal[Math.floor(R()*4)]);}}
  return B.finish();},
 /* cipreste: cone alto e estreito, verde-azulado */
 cipreste(h,R){const s=h/9,B=Builder('pine',R);
  B.tube([[0,-.2,0],[0,1.2*s,0]],[.26*s,.2*s],.4,R()*6,8);
  const pal=R()<.5?[[.1,.52,.44],[.14,.62,.52],[.06,.42,.38],[.3,.76,.6]]:[[.14,.5,.3],[.2,.62,.36],[.08,.4,.26],[.4,.76,.42]];
  const fat=.8+R()*.4,nl=7;for(let i=0;i<nl;i++){const t=i/(nl-1),y=(1.4+t*7.0)*s,r=(1.25*(1-t*.85)+.25)*s*fat;
   B.clump('round',(R()-.5)*.2*s,y,(R()-.5)*.2*s,r,1.1*s,r,Math.round(260*s*s*(1-t*.6)),.22*(.8+.2*s),pal,{lobes:4});}
  return B.finish();},
 /* bambu: vários colmos finos e altos com tufos de folhas compridas */
 bambu(h,R){const s=h/9,B=Builder('willow',R);
  const pal=[[.62,.9,.42],[.52,.82,.36],[.72,.95,.5],[.45,.74,.32]],n=4+Math.floor(R()*4);
  for(let c=0;c<n;c++){const a=R()*TAU,r0=R()*.5*s,bx=Math.cos(a)*r0,bz=Math.sin(a)*r0,hh=(6.5+R()*3)*s,lx=(R()-.5)*1.6*s,lz=(R()-.5)*1.6*s;
   B.tube([[bx,-.1,bz],[bx+lx*.2,hh*.4,bz+lz*.2],[bx+lx*.6,hh*.75,bz+lz*.6],[bx+lx,hh,bz+lz]],[.07*s,.065*s,.055*s,.03*s],0,R()*6,7);
   for(let k=0;k<5;k++){const t=.45+k*.12,px=bx+lx*t*t,py=hh*t,pz=bz+lz*t*t;B.clump('lance',px,py,pz,.9*s,.55*s,.9*s,Math.round(90*s),.3,pal,{lobes:3,flat:true});}}
  return B.finish();},
 /* frondosa: árvore grande e velha, tronco grosso inclinado e copa larga em camadas */
 frondosa(h,R){const s=h/11,B=Builder('oak',R),lean=(R()-.5)*1.2;
  B.tube([[0,-.4,0],[lean*.3*s,1.6*s,.1*s],[lean*.8*s,3.4*s,-.1*s],[lean*1.2*s,4.6*s,0]],[.95*s,.7*s,.55*s,.42*s],1.3,R()*6,14);
  for(let q=0;q<7;q++){const a=q/7*TAU+R()*.4,dx=Math.cos(a),dz=Math.sin(a);B.tube([[dx*.4*s,.6*s,dz*.4*s],[dx*1.4*s,.12*s,dz*1.4*s],[dx*2.6*s,-.25*s,dz*2.6*s]],[.38*s,.22*s,.07*s],0,R()*6,7);}
  const n=7+Math.floor(R()*4),tips=[];for(let q=0;q<n;q++){const a=q/n*TAU+R()*.5,r=(2.8+R()*1.6)*s;tips.push({end:[lean*s+Math.cos(a)*r,(5.6+R()*2.2)*s,Math.sin(a)*r],up:.7*s,r:1.1});}
  tips.push({end:[lean*1.2*s,8.6*s,0],up:.3*s,r:1});
  limbs(B,()=>[lean*s,(3.6+R()*.8)*s,0],tips,.42*s,3);
  const pal=R()<.5?[[.16,.5,.16],[.24,.62,.18],[.1,.4,.14],[.48,.8,.22]]:[[.22,.56,.14],[.3,.68,.16],[.14,.44,.12],[.58,.84,.24]];
  for(const t of tips){const [x,y,z]=t.end;B.clump('round',x,y,z,2.9*s,1.8*s,2.9*s,Math.round(700*s*s),.42*(.8+.2*s),pal);}
  B.clump('round',lean*1.2*s,8.2*s,0,4.4*s,2.4*s,4.4*s,Math.round(1300*s*s),.42*(.8+.2*s),pal);
  return B.finish();},
 /* redonda: arvoreta de copa em bola, verde vivo */
 // Oliveira: tronco curto, retorcido e grosso; copa larga e baixa de folhas estreitas verde-prateadas.
 oliveira(h,R){const s=h/5,B=Builder('oak',R),lean=(R()-.5)*.7;
  B.tube([[0,-.25,0],[.16*s+lean*.15*s,.7*s,.1*s],[-.12*s+lean*.35*s,1.35*s,-.12*s],[.1*s+lean*.5*s,1.95*s,.04*s]],[.3*s,.23*s,.2*s,.16*s],.7,R()*6,16);
  const tips=[];for(let q=0;q<6;q++){const a=q/6*TAU+R()*.5,r=(1.15+R()*.55)*s;tips.push({end:[Math.cos(a)*r+lean*.45*s,(2.55+R()*.5)*s,Math.sin(a)*r],up:.12*s,r:.8});}
  limbs(B,t=>[lean*.4*s,(1.65+R()*.3)*s,0],tips,.12*s,1);
  const pal=[[.95,.98,.92],[1.05,1.06,1],[.85,.9,.82],[1.12,1.1,1.05]];
  for(const t of tips){const [x,y,z]=t.end;B.clump('olive',x,y+.1*s,z,1.2*s,.75*s,1.2*s,Math.round(560*s*s),.24*(.8+.2*s),pal);}
  B.clump('olive',lean*.45*s,2.95*s,0,1.9*s,.85*s,1.9*s,Math.round(820*s*s),.24*(.8+.2*s),pal);
  return B.finish();},
 redonda(h,R){const s=h/5,B=Builder('oak',R);
  B.tube([[0,-.2,0],[.05*s,1.0*s,0],[(R()-.5)*.3*s,2.0*s,0]],[.26*s,.2*s,.15*s],.8,R()*6,9);
  const tips=[];for(let q=0;q<5;q++){const a=q/5*TAU+R()*.5,r=(.7+R()*.4)*s;tips.push({end:[Math.cos(a)*r,(2.6+R()*.6)*s,Math.sin(a)*r],up:.2*s,r:.7});}
  limbs(B,()=>[0,1.8*s,0],tips,.12*s,1);
  const pal=R()<.5?[[.3,.76,.18],[.4,.85,.22],[.22,.64,.14],[.62,.92,.3]]:[[.46,.8,.14],[.56,.88,.18],[.36,.7,.12],[.76,.95,.3]];
  B.clump('round',0,3.0*s,0,1.5*s,1.3*s,1.5*s,Math.round(900*s*s),.26*(.8+.2*s),pal);
  return B.finish();},
 cerejeira(h,R){const s=h/5,B=Builder('cherry',R);
  B.tube([[0,-.2,0],[.05*s,.9*s,.05*s],[.25*s,1.8*s,-.04*s],[.16*s,2.7*s,.03*s]],[.38*s,.27*s,.21*s,.16*s],.9,R()*6);
  for(let q=0;q<5;q++){const a=q/5*TAU+R()*.5,dx=Math.cos(a),dz=Math.sin(a);B.tube([[dx*.2*s,.35*s,dz*.2*s],[dx*.7*s,.08*s,dz*.7*s],[dx*1.3*s,-.12*s,dz*1.3*s]],[.17*s,.1*s,.04*s],0,R()*6,7);}
  const tips=[[1.1,3.2,.5],[-1.05,3.1,-.4],[.35,4.1,.1],[.1,3.2,-1.1],[-.25,3.4,1.1]].map(([x,y,z])=>({end:[x*s,y*s,z*s],up:-.15*s}));
  limbs(B,()=>[.18*s,(1.9+R()*.5)*s,.02*s],tips,.14*s,2);
  const pal=[[1,.95,.97],[1,.85,.92],[.98,.72,.84],[.96,.62,.78]];
  for(const [x,y,z,r] of [[.3,3.4,0,1.35],[1.15,3.1,.45,1.05],[-1.05,3.0,-.35,1.1],[.2,4.1,.1,.95],[.1,3.2,-1.05,.9],[-.2,3.4,1.05,.9]])B.clump('blossom',x*s,y*s,z*s,r*s,r*s*.82,r*s,Math.round(500*r*r*Math.min(1.2,s)),.3*(.8+.2*s),pal);
  B.clump('blossom',.3*s,3.3*s,0,1.7*s,1.4*s,1.7*s,Math.round(500*s*Math.min(1.3,s)),.3*(.8+.2*s),pal,{inner:0});
  for(let q=0;q<5;q++){const a=q/5*TAU+.4,r=1.25*s;B.clump('blossom',Math.cos(a)*r,2.55*s+R()*.3*s,Math.sin(a)*r,.95*s,.8*s,.95*s,Math.round(300*s),.3*(.8+.2*s),pal);}
  return B.finish();},
 carvalho(h,R){const s=h/8,B=Builder('oak',R);
  B.tube([[0,-.3,0],[.12*s,1.3*s,.06*s],[-.05*s,2.6*s,-.1*s],[.04*s,3.4*s,0]],[.62*s,.46*s,.38*s,.3*s],1.1,R()*6,12);
  for(let q=0;q<6;q++){const a=q/6*TAU+R()*.4,dx=Math.cos(a),dz=Math.sin(a);B.tube([[dx*.3*s,.5*s,dz*.3*s],[dx*1.0*s,.1*s,dz*1.0*s],[dx*1.8*s,-.2*s,dz*1.8*s]],[.26*s,.16*s,.06*s],0,R()*6,7);}
  const tips=[];for(let q=0;q<6;q++){const a=q/6*TAU+R()*.5,r=(2.1+R()*.8)*s;tips.push({end:[Math.cos(a)*r,(4.4+R()*1.3)*s,Math.sin(a)*r],up:.4*s});}tips.push({end:[.3*s,6.2*s,0],up:.2*s,r:.9});
  limbs(B,t=>[0,(2.9+R()*.5)*s,0],tips,.3*s,2);
  const pal=[[.45,.85,.35],[.5,.9,.4],[.38,.78,.3],[.62,.92,.4]];
  for(const t of tips){const [x,y,z]=t.end;B.clump('oakleaf',x,y+.2*s,z,1.9*s,1.45*s,1.9*s,Math.round(520*s*s),.36*(.8+.2*s),pal);}
  for(let q=0;q<6;q++){const a=q/6*TAU+.3,r=1.7*s;B.clump('oakleaf',Math.cos(a)*r,3.7*s+R()*.4*s,Math.sin(a)*r,1.5*s,1.3*s,1.5*s,Math.round(380*s*s),.36*(.8+.2*s),pal);}
  B.clump('oakleaf',0,5.4*s,0,2.8*s,2*s,2.8*s,Math.round(800*s*s),.36*(.8+.2*s),pal);
  return B.finish();},
 pinheiro(h,R){const B=Builder('pine',R),s=h/10;
  B.tube([[0,-.2,0],[.06*s,h*.35,.04*s],[-.04*s,h*.7,.03*s],[0,h*.98,0]],[.34*s,.22*s,.12*s,.02*s],.7,R()*6,10);
  const pal=[[.85,1,.85],[.7,.95,.75],[.6,.9,.65]];
  let y=h*.16,tier=0;
  while(y<h*.96){const t=(y-h*.16)/(h*.8),L=(1-t)*h*.3+.35,n=6+Math.round((1-t)*3);
   for(let q=0;q<n;q++){const a=q/n*TAU+tier*.5+R()*.3,dx=Math.cos(a),dz=Math.sin(a),end=[dx*L,y-L*.3,dz*L],mid=[dx*L*.5,y+.1,dz*L*.5];
    B.tube([[dx*.1,y,dz*.1],mid,end],[.09*s,.055*s,.02*s],0,R()*6,5);
    const cnt=Math.max(7,Math.round(L*8));for(let k=0;k<cnt;k++){const f=.25+.75*k/cnt,px=dx*L*f,pz=dz*L*f,py=y+.1-(L*.3+.1)*f*f+.1,oy=R()*.2-.05;
     for(let w=0;w<3;w++)B.card('needle',px+(R()-.5)*.1,py+oy,pz+(R()-.5)*.1,.8*(1-t*.35),[dx*.6,.5,dz*.6],pal[Math.floor(R()*3)].map(v=>v*(.8+.2*(1-f))),{u:[-dz,0,dx],v:[dx*.5,.78,dz*.5],asp:.9});}}
   y+=.6+R()*.15;tier++;}
  for(let k=0;k<8;k++)B.card('needle',0,h*(.95+k*.012),0,.6,[0,1,0],pal[0],{u:[Math.cos(k),0,Math.sin(k)],v:[0,1,0],asp:1});
  return B.finish();},
 betula(h,R){const s=h/7,B=Builder('birch',R);
  B.tube([[0,-.15,0],[.3*s,1.6*s,.1*s],[-.1*s,3.4*s,-.1*s],[.25*s,5.2*s,.05*s]],[.2*s,.16*s,.12*s,.07*s],.5,R()*6,9);
  const tips=[[1.3,5.2,.5],[-1.2,5.6,-.6],[.6,6.6,.3],[-.3,6.9,-.4],[1.0,4.3,-1.0],[-1.0,4.1,.9]].map(([x,y,z])=>({end:[x*s,y*s,z*s],up:.2*s,r:.8}));
  limbs(B,()=>[.15*s,(3.4+R()*1.6)*s,0],tips,.1*s,3);
  const pal=[[.78,.95,.45],[.85,1,.5],[.7,.9,.4],[.95,.9,.4]];
  for(const t of tips){const [x,y,z]=t.end;B.clump('small',x,y+.2*s,z,1.3*s,1.0*s,1.3*s,Math.round(330*s*s),.26*(.8+.2*s),pal);}
  B.clump('small',.2*s,6.4*s,0,1.5*s,1.2*s,1.5*s,Math.round(380*s*s),.26*(.8+.2*s),pal);
  return B.finish();},
 salgueiro(h,R){const s=h/7,B=Builder('willow',R);
  B.tube([[0,-.3,0],[.3*s,1.2*s,.1*s],[.1*s,2.4*s,-.2*s],[-.3*s,3.2*s,0]],[.6*s,.45*s,.36*s,.28*s],1.1,R()*6,12);
  const tips=[];for(let q=0;q<6;q++){const a=q/6*TAU+R()*.5,r=(1.8+R()*.8)*s;tips.push({end:[Math.cos(a)*r,(4.6+R()*.8)*s,Math.sin(a)*r],up:.8*s});}
  limbs(B,()=>[0,(2.9+R()*.4)*s,0],tips,.26*s,1);
  const pal=[[.62,.88,.4],[.7,.92,.45],[.55,.82,.38]];
  B.clump('lance',0,5*s,0,3.2*s,1.6*s,3.2*s,Math.round(1500*s*s),.3,pal,{flat:true,inner:.2});
  for(let k=0;k<(110*Math.min(1.3,s));k++){const a=R()*TAU,r=(1.2+R()*2.4)*s,x=Math.cos(a)*r,z=Math.sin(a)*r,y0=(4.2+R()*.7)*s,len=(2+R()*1.6)*s,sag=(R()-.5)*.4;
   const pts=[[x,y0,z],[x*1.04+sag,y0-len*.5,z*1.04],[x*1.08+sag,y0-len,z*1.08]];B.tube(pts,[.018,.012,.007],0,R()*6,4);
   const n=Math.round(len*11);for(let i=0;i<n;i++){const f=i/n,py=y0-len*f,sw=Math.sin(f*3)*sag;for(const sd of [-1,1])B.card('lance',x*(1+.08*f)+sw+sd*.06,py,z*(1+.08*f)+sd*.03,.38,[x/r*.5,0,z/r*.5],pal[Math.floor(R()*3)],{u:[1,0,0],v:[0,-1,0],asp:1});}}
  return B.finish();},
 bordo(h,R){const s=h/6.5,B=Builder('maple',R);
  B.tube([[0,-.25,0],[.1*s,1.1*s,.05*s],[-.05*s,2.2*s,-.08*s],[.05*s,2.9*s,0]],[.5*s,.38*s,.3*s,.24*s],1,R()*6,11);
  const tips=[];for(let q=0;q<6;q++){const a=q/6*TAU+R()*.5,r=(1.6+R()*.7)*s;tips.push({end:[Math.cos(a)*r,(3.9+R()*1.1)*s,Math.sin(a)*r],up:.4*s});}tips.push({end:[0,5.4*s,0],up:.2*s,r:.9});
  limbs(B,()=>[0,(2.4+R()*.4)*s,0],tips,.24*s,2);
  const pal=[[1,.55,.2],[.95,.35,.18],[1,.75,.28],[.85,.28,.15]];
  for(const t of tips){const [x,y,z]=t.end;B.clump('maple',x,y+.2*s,z,1.7*s,1.3*s,1.7*s,Math.round(430*s*s),.4*(.8+.2*s),pal);}
  B.clump('maple',0,4.7*s,0,2.3*s,1.7*s,2.3*s,Math.round(650*s*s),.4*(.8+.2*s),pal);
  return B.finish();},
 /* outono: tronco claro e curvo que se abre em braços longos; copa em guarda-sol, oca por baixo, com as pontas
    caindo; brotos de folha no tronco. As folhas que caem e o tapete no chão ficam em arvore-outono.js */
 outono(h,R){const s=h/6,B=Builder('outono',R),lean=.32*(R()<.5?-1:1);
  B.tube([[0,-.25,0],[-lean*.35*s,.8*s,.04*s],[-lean*.55*s,1.6*s,-.06*s],[lean*.05*s,2.4*s,0],[lean*.5*s,3.0*s,.03*s]],[.36*s,.27*s,.2*s,.17*s,.15*s],1.15,R()*6,14);
  for(let q=0;q<6;q++){const a=q/6*TAU+R()*.6,dx=Math.cos(a),dz=Math.sin(a),l=.8+R()*.5;B.tube([[dx*.18*s,.4*s,dz*.18*s],[dx*.55*s*l,.1*s,dz*.55*s*l],[dx*1.15*s*l,-.14*s,dz*1.15*s*l]],[.17*s,.1*s,.03*s],0,R()*6,7);}
  const cx=lean*.45*s,topo=5.05*s,tufos=[];
  // braços: saem da forquilha, sobem abrindo e dobram para baixo na ponta
  const nb=5;for(let q=0;q<nb;q++){const a=q/nb*TAU+(R()-.5)*.5,dx=Math.cos(a),dz=Math.sin(a),r=(2.05+R()*.5)*s,y=(4.05+R()*.45)*s,b0=[lean*(.2+.3*q/nb)*s,(2.62+.36*q/nb)*s,0];
   B.tube([b0,[cx+dx*r*.3,3.45*s,dz*r*.3],[cx+dx*r*.68,y*.98+.12*s,dz*r*.68],[cx+dx*r,y,dz*r]],[.115*s,.085*s,.055*s,.02*s],.1,R()*6,8);
   for(const sg of [-1,1]){const a2=a+sg*(.32+R()*.2),r2=r*(.78+R()*.2);B.tube([[cx+dx*r*.5,3.85*s,dz*r*.5],[cx+Math.cos(a2)*r2*.75,4.3*s,Math.sin(a2)*r2*.75],[cx+Math.cos(a2)*r2,4.45*s,Math.sin(a2)*r2]],[.055*s,.035*s,.012*s],0,R()*6,6);}
   B.tube([[cx+dx*r*.3,3.45*s,dz*r*.3],[cx+dx*r*.25,4.2*s,dz*r*.25],[cx+dx*r*.38,topo-.15*s,dz*r*.38]],[.06*s,.04*s,.015*s],0,R()*6,6);}
  const claro=[[1.2,1.15,.55],[1.2,1,.4],[1.2,1.2,.75],[1.15,.85,.3]],medio=[[1.12,.8,.3],[1.1,.68,.26],[1.15,.95,.4],[1.05,.58,.22]],escuro=[[1,.5,.2],[.78,.25,.13],[.95,.42,.17],[.68,.2,.12]];
  const lf=.36*(.75+.25*s),anel=(n,r,y,rx,ry,q,pal,j)=>{for(let k=0;k<n;k++){const a=k/n*TAU+j+(R()-.5)*.3,rr=r*(.92+R()*.16);B.clump('maple',cx+Math.cos(a)*rr*s,(y+(R()-.5)*.22)*s,Math.sin(a)*rr*s,rx*s,ry*s,rx*s,Math.round(q*s*s),lf,pal,{lobes:4,flat:true,inner:.35});}};
  anel(9,2.5,3.95,.72,.6,48,escuro,0);anel(8,2.05,4.5,.85,.52,62,medio,.3);anel(5,1.15,4.98,.95,.46,72,claro,.1);
  B.clump('maple',cx,5.22*s,0,1.05*s,.42*s,1.05*s,Math.round(110*s*s),lf,claro,{lobes:5,flat:true,inner:.3});
  // brotos no tronco
  for(let k=0;k<5;k++){const y=(.7+k*.36+R()*.2)*s,a=R()*TAU,x0=-lean*(y<1.6*s?.5:.2)*s,q=.24*s;B.clump('maple',x0+Math.cos(a)*q,y,Math.sin(a)*q,.14*s,.13*s,.14*s,5,lf*.55,medio,{lobes:1});}
  return B.finish();},
 /* bambuzal: moita aberta de colmos arqueados em leque, folhas estreitas só no terço de cima, brotos no pé */
 bambuzal(h,R){const s=h/8,B=Builder('bambuzal',R),n=9,esc=[[.3,.62,.28],[.24,.54,.26],[.36,.68,.3]],cla=[[.66,.9,.3],[.56,.84,.3],[.78,.96,.4]];
  for(let c=0;c<n;c++){const a=c/n*TAU+R()*.5,r0=(.2+R()*.65)*s,bx=Math.cos(a)*r0,bz=Math.sin(a)*r0,hh=(5+R()*3)*s,ab=(.7+R()*1.1)*s,lx=Math.cos(a)*ab,lz=Math.sin(a)*ab,p=t=>[bx+lx*t*t,hh*(t-.07*t*t*t),bz+lz*t*t];
   B.tube([p(0),p(.3),p(.6),p(.85),p(1)].map((q,i)=>i?q:[q[0],-.15,q[2]]),[.075*s,.07*s,.055*s,.035*s,.012*s],0,R()*6,8);
   for(let k=0;k<7;k++){const t=.5+k*.08,q=p(t),b=R()*TAU,l=(.75-.45*(t-.5)*1.6)*s,e=[q[0]+Math.cos(b)*l,q[1]+.12*s,q[2]+Math.sin(b)*l];B.tube([q,[(q[0]+e[0])/2,q[1]+.2*s,(q[2]+e[2])/2],e],[.016*s,.012*s,.005*s],0,R()*6,4);
    B.clump('lance',e[0],e[1],e[2],.62*s,.34*s,.62*s,Math.round(21*s),.3*s,t>.78?cla:esc,{lobes:3,flat:true,inner:.3});}
   if(c%3===0)for(let k=0;k<2;k++){const q=p(.16+k*.13);B.clump('lance',q[0],q[1],q[2],.3*s,.2*s,.3*s,6,.26*s,esc,{lobes:1});}}
  return B.finish();},
 /* betulas: duas ou três bétulas do mesmo pé, abertas em V, copa rala em nuvens alaranjadas */
 betulas(h,R){const s=h/8,B=Builder('birch',R),n=3,base=[[.92,.42,.2],[.98,.52,.2],[.84,.34,.2]],alto=[[1.05,.8,.3],[1.08,.7,.24],[1.02,.6,.22]];
  for(let c=0;c<n;c++){const a=c/n*TAU+R()*.6,ca=Math.cos(a),sa=Math.sin(a),hh=[7.2,6,4.9][c]*s,ab=(.9+R()*.7)*s,r0=.24*s,p=t=>[ca*(r0+ab*Math.pow(t,1.4))+Math.sin(t*5+c)*.1*s,hh*t,sa*(r0+ab*Math.pow(t,1.4))];
   B.tube([[ca*r0,-.2,sa*r0],p(.3),p(.6),p(.85),p(1)],[.19*s,.14*s,.1*s,.06*s,.02*s],.7,R()*6,10);
   for(let k=0;k<8;k++){const t=.4+k*.082,q=p(t),b=k*2.4+R(),l=(1.45-1.2*(t-.4))*s,e=[q[0]+Math.cos(b)*l,q[1]+(.35+R()*.3)*s,q[2]+Math.sin(b)*l];B.tube([q,[q[0]*.5+e[0]*.5,q[1]+.12*s,q[2]*.5+e[2]*.5],e],[.05*s,.032*s,.01*s],0,R()*6,5);
    B.clump('round',e[0],e[1],e[2],.82*s,.5*s,.82*s,Math.round(66*s),.2*(.7+.3*s),t>.7?alto:base,{lobes:4,flat:true,inner:.3});}
   const q=p(1);B.clump('round',q[0],q[1],q[2],.75*s,.6*s,.75*s,Math.round(70*s),.2*(.7+.3*s),alto,{lobes:4,inner:.3});}
  return B.finish();},
 acacia(h,R){const s=h/7,B=Builder('acacia',R);
  B.tube([[0,-.2,0],[.3*s,1.6*s,.1*s],[.7*s,3.2*s,-.1*s],[.5*s,4.4*s,0]],[.4*s,.27*s,.2*s,.16*s],.9,R()*6,10);
  const tips=[];for(let q=0;q<4;q++){const a=q/4*TAU+R()*.6,r=(2.4+R()*1.3)*s;tips.push({end:[.5*s+Math.cos(a)*r,(5.2+R()*.8)*s,Math.sin(a)*r],up:.5*s});}
  limbs(B,()=>[.5*s,(4.2+R()*.3)*s,0],tips,.17*s,2);
  const pal=[[.62,.82,.32],[.7,.88,.38],[.55,.76,.3]];
  for(const t of tips){const [x,y,z]=t.end;B.clump('acacia',x,y+.1*s,z,2.8*s,.8*s,2.8*s,Math.round(760*s*s),.42,pal,{flat:true,inner:.1});}
  B.clump('acacia',.5*s,5.7*s,0,4.2*s,.9*s,4.2*s,Math.round(1100*s*s),.42,pal,{flat:true,inner:.1});
  return B.finish();}
};

// Árvore de vila (folha por folha), no lugar das antigas copas de esfera. Devolve false se não puder criar.
const vilaVars={};let vilaN=0;
window.arcanoVillageTree=function(g,x,y,z,s,dark){
 try{const type=dark?'carvalho':(vilaN%3===1?'betula':'carvalho'),vi=vilaN++%3,k=type+vi;
  const v=vilaVars[k]||(vilaVars[k]=window.arcanoTrees.make(type,{h:type==='betula'?6.5:7,seed:500+vi*53+type.length,density:.14,shadows:false}));
  const o=v.clone();o.position.set(x,y-.05,z);o.rotation.y=vilaN*2.4;o.scale.setScalar(s*(type==='betula'?.85:.78));g.add(o);return true;}catch(e){return false;}
};
// v108: espécies da floresta e as alturas de cada variante (mais espécies, menos cópias da mesma)
const VARIA={carvalho:[7,9.5,12],bordo:[5.2,7.5],betula:[5.5,8],frondosa:[10,13],redonda:[5.8],dourada:[8.2],outono:[6.6]};
window.arcanoTrees={
 varia:VARIA,
 types:Object.keys(TYPES),
 make(type,o){o=o||{};const f=TYPES[type];if(!f)return null;CUR.density=o.density||1;CUR.shadows=o.shadows!==false;CUR.lod=o.lod||0;const R=mkRng(o.seed||(type.length*131+7));const g=f(o.h||({cerejeira:5,carvalho:8,pinheiro:10,betula:7,salgueiro:7,bordo:6.5,acacia:7,dourada:8,roxa:6,cipreste:9,bambu:9,frondosa:11,redonda:5,outono:6,bambuzal:8,betulas:8})[type],R);g.name='Árvore '+type;CUR.density=1;CUR.shadows=true;CUR.lod=0;return g;},
 // Floresta instanciada: a MESMA árvore (mesmas variantes do pool) em nível de detalhe menor, milhares numa chamada por peça.
 instPool(scene,o){
  o=o||{};const cap=o.cap||300,VAR=VARIA,sets={},group=new T.Group();group.name=o.name||'Árvores orgânicas (instanciadas)';scene.add(group);
  const getSet=(type,vi)=>{const k=type+vi;if(sets[k])return sets[k];
   const g=window.arcanoTrees.make(type,{h:VAR[type][vi],seed:1000+vi*37+type.length*11,density:.4,lod:o.lod||1,shadows:false});g.updateMatrixWorld(true);const parts=[];
   g.traverse(m=>{if(!m.isMesh)return;const im=new T.InstancedMesh(m.geometry,m.material,cap);im.count=0;im.frustumCulled=false;im.castShadow=false;im.receiveShadow=false;im.userData.rel=m.matrixWorld.clone();group.add(im);parts.push(im);});
   return sets[k]={parts,n:0};};
  const M=new T.Matrix4(),M2=new T.Matrix4(),Q=new T.Quaternion(),E=new T.Euler(),P=new T.Vector3(),S=new T.Vector3();
  return {cap,group,prepare(){for(const ty in VAR)for(let v=0;v<VAR[ty].length;v++)getSet(ty,v);},update(list){for(const k in sets)sets[k].n=0;
   for(const q of list){const st=getSet(q.type,q.k%VAR[q.type].length);if(st.n>=cap)continue;const i=st.n++;M.compose(P.set(q.x,q.y-.05,q.z),Q.setFromEuler(E.set(0,q.rot,0)),S.setScalar(q.sc));
    for(const im of st.parts)im.setMatrixAt(i,M2.copy(M).multiply(im.userData.rel));}
   for(const k in sets)for(const im of sets[k].parts){im.count=sets[k].n;im.instanceMatrix.needsUpdate=true;}}};
 },
 pool(scene,lite,o){
  o=o||{};const cap=o.cap||(lite?7:16),dens=o.density||(lite?.22:.4),VAR=VARIA,vars={},items=[],group=new T.Group();group.name=o.name||'Árvores orgânicas (perto)';scene.add(group);
  const variant=(type,vi)=>{const k=type+vi;return vars[k]||(vars[k]=window.arcanoTrees.make(type,{h:VAR[type][vi],seed:1000+vi*37+type.length*11,density:dens,shadows:false}));};
  return {cap,update(list){
   for(const it of items)it.obj.visible=false;const used={};
   for(const s of list){const vi=s.k%VAR[s.type].length,key=s.type+vi;used[key]=(used[key]||0);let it=items.filter(q=>q.key===key)[used[key]];used[key]++;
    if(!it){it={key,obj:variant(s.type,vi).clone()};items.push(it);group.add(it.obj);}
    it.obj.visible=true;it.obj.position.set(s.x,s.y-.05,s.z);it.obj.rotation.y=s.rot;it.obj.scale.setScalar(s.sc);}
  }};
 }
};
})();
