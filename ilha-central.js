/* Ilha Central (Luz) — primeiro mapa, baseado no protótipo 2D (jogabilidade/).
   Ilha redonda e flutuante, com:
   - Cidade Aurora DEMARCADA (ainda sem construções): platô de ~260 m de
     diâmetro (como a cidade principal do Genshin), anel de fundação da muralha,
     quatro portões com estandartes e estradas de terra.
   - Local do grande castelo no centro: colina, fundação de pedra e o núcleo
     de energia da ilha (o "orbe" do protótipo) brilhando no alto.
   - Floresta em volta usando as MESMAS árvores originais do jogo (instanciadas).
   - A área detalhada atual (rio, cachoeira, casa, ponte) fica no anel de
     floresta ao sul da cidade; o rio nasce num lago ao norte e cai da borda
     da ilha no céu, ao sul.
   - Base de rocha pendurada sob a ilha e pedras flutuando em volta. */
(function(){
'use strict';
const T=window.THREE;
if(!T)return;
const mobile=/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent)||innerWidth<680;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const sm=(e0,e1,v)=>{const t=clamp((v-e0)/(e1-e0),0,1);return t*t*(3-2*t);};

// ---------- Dimensões ----------
const C={x:0,z:-230};          // centro da ilha e da cidade
const R=430;                    // raio da ilha
const CITY_R=130;               // cidade Aurora (~260 m de diâmetro)
const CASTLE_R=42;              // colina do castelo
const CITY_Y=10,CASTLE_Y=CITY_Y+12; // platô baixo o bastante para a estrada subir em rampa
const INNER={x0:-64,x1:64,z0:-50,z1:50};   // área detalhada já existente
// 2 m: as linhas da malha caem EXATAMENTE nas bordas da área detalhada
// (x=±64, z=±50), sem triângulos atravessando o terreno detalhado.
const STEP=2;

let seed=4242;
const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};

function install(){
 const api=window.arcanoWaterV1226,ground=window.arcanoAnimeGround,river=window.arcanoRiverProfile;
 if(!api||!api.scene||!api.terrain||!ground||!river||!api.terrain.geometry.attributes.animeGreen){setTimeout(install,300);return;}
 if(window.arcanoIsland)return;
 const scene=api.scene;
 const half=z=>typeof river.halfWidth==='function'?river.halfWidth(z):river.halfWidth;
 const roadZ=x=>.92-.70*Math.sin(x*.47+.6)+.17*Math.sin(x*1.34);
 // Lago maior (elipse 60 x 30 m). lakeE = 1 na margem, <1 dentro.
 const LAKE={x:river.center(-50),z:-71,rx:30,rz:15,r:15,y:river.levelAt(-50)};
 const lakeE=(x,z)=>Math.hypot((x-LAKE.x)/LAKE.rx,(z-LAKE.z)/LAKE.rz);
 // Montanha encostada na cidade (oeste) com a nascente do afluente na ponta.
 const MT={x:-178,z:-186,h:44,sig:30};

 // ---------- Estradas (polilinhas) ----------
 const gate=(ang,extra=0)=>({x:C.x+Math.cos(ang)*(CITY_R+extra),z:C.z+Math.sin(ang)*(CITY_R+extra)});
 // Porto dos Ventos: praça no alto do penhasco, na borda leste; o píer sai da borda.
 const PA=Math.atan2(18,R*.8),PU={x:Math.cos(PA),z:Math.sin(PA)},PV={x:-Math.sin(PA),z:Math.cos(PA)};
 const PLAZA={u0:R-58,u1:R+3,hw:22};
 const portUV=(x,z)=>{const dx=x-C.x,dz=z-C.z;return {u:dx*PU.x+dz*PU.z,v:dx*PV.x+dz*PV.z};};
 const portXZ=(u,v)=>({x:C.x+PU.x*u+PV.x*v,z:C.z+PU.z*u+PV.z*v});
 const PORT=portXZ(R-62,0);
 const roads=[
  // Portão sul da cidade até a borda norte da área detalhada (perto do lago).
  [gate(Math.PI/2,2),{x:46,z:-92},{x:42,z:-52}],
  // Estrada da área detalhada, a leste, até o porto.
  [{x:INNER.x1,z:roadZ(INNER.x1)},{x:120,z:-20},{x:210,z:-110},{x:PORT.x-30,z:PORT.z},PORT],
  // Estrada da área detalhada, a oeste, contornando até o grande portão (sul).
  [{x:INNER.x0,z:roadZ(INNER.x0)},{x:-110,z:-20},{x:-72,z:-82},{x:-38,z:-98},gate(Math.PI/2,6)],
  // Rua que atravessa o portão e entra na cidade.
  [gate(Math.PI/2,14),gate(Math.PI/2,-30)]
 ];
 // ---------- Vila da montanha: rua em espiral subindo a encosta ----------
 // Sai da estrada oeste, contorna o pé da montanha pelo sudoeste e sobe em
 // espiral (lado oeste e norte, longe dos afluentes) até um mirante no alto.
 const VILLAGE=(()=>{
  const deg=Math.PI/180,P=(r,a)=>({x:MT.x+Math.cos(a*deg)*r,z:MT.z+Math.sin(a*deg)*r});
  const access=[{x:-110,z:-20},{x:-132,z:-52},{x:-158,z:-88},P(60,97)];
  const spiral=[];const A0=97,A1=300,R0=60,R1=17,N=40;
  for(let i=0;i<=N;i++){const t=i/N;spiral.push(Object.assign(P(R0+(R1-R0)*t,A0+(A1-A0)*t),{t}));}
  return {access,spiral,peak:P(0,0),P,deg};
 })();
 roads.push(VILLAGE.access,VILLAGE.spiral.map(p=>({x:p.x,z:p.z})));
 const roadBoxes=roads.map(l=>{let a=1e9,b=-1e9,c=1e9,d=-1e9;for(const p of l){a=Math.min(a,p.x);b=Math.max(b,p.x);c=Math.min(c,p.z);d=Math.max(d,p.z);}return [a,b,c,d];});
 function roadDist(x,z){
  let best=1e9;
  for(let r=0;r<roads.length;r++){
   const line=roads[r],bx=roadBoxes[r];
   if(x<bx[0]-best||x>bx[1]+best||z<bx[2]-best||z>bx[3]+best)continue;
   for(let i=0;i<line.length-1;i++){
   const a=line[i],b=line[i+1],vx=b.x-a.x,vz=b.z-a.z,wx=x-a.x,wz=z-a.z;
   const t=clamp((wx*vx+wz*vz)/(vx*vx+vz*vz),0,1);
   best=Math.min(best,Math.hypot(wx-vx*t,wz-vz*t));
   }
  }
  return best;
 }

 // ---------- Relevo da ilha ----------
 function field(x,z){
  const d=Math.hypot(x-C.x,z-C.z);
  const zc=clamp(z,-200,200);
  let y=.32-.073*zc-2.6*sm(14,19,z);
  const hill=Math.sin(x*.021+z*.013)*.5+Math.sin(x*.047-z*.031+1.3)*.3+Math.sin(x*.011+z*.043+2.1)*.2;
  const forest=sm(CITY_R+15,CITY_R+55,d);
  y+=(1.5+7.5*Math.pow(Math.max(0,hill),1.3))*forest;
  // Platô da cidade e colina do castelo.
  y=y+(CITY_Y-y)*(1-sm(CITY_R,CITY_R+40,d));
  y+=(CASTLE_Y-CITY_Y)*(1-sm(CASTLE_R-6,CASTLE_R+26,d));
  // Estradas um pouco aplainadas.
  const rd=roadDist(x,z);
  // (dentro da cidade o piso é plano: estradas não rebaixam o chão)
  y-=.25*(1-sm(2,6,rd))*sm(CITY_R+3,CITY_R+10,d);
  // Borda arredondada antes da queda para o céu.
  // Montanha (não sobe dentro da cidade).
  const md=Math.hypot(x-MT.x,z-MT.z);
  y+=MT.h*Math.exp(-md*md/(2*MT.sig*MT.sig))*(1+.12*Math.sin(x*.21)*Math.sin(z*.17))*sm(CITY_R+4,CITY_R+24,d);
  const e=sm(R-45,R,d);y-=7*e*e;
  return y;
 }
 // ---------- Afluentes: nascem na ponta da montanha e descem até o lago ----------
 // O curso principal (A) se divide: B sai do meio de A e entra no lago pelo sul;
 // C sai do alto de A, contorna pelo oeste e se junta a B. Ilhotas entre eles.
 const STREAM_W=3.4;
 // Correnteza: mesma fórmula do rio da área detalhada (0,26 + declive×3,6), mais rápida onde o leito estreita.
 // Declive = quanto a água desce por metro, que acompanha a elevação do terreno.
 const flowSpeed=(grad,wRatio)=>clamp((.26+Math.max(0,grad)*3.6)*Math.pow(clamp(wRatio||1,.45,2.2),-.5),.16,1.45);
 function mkStream(way,startLevel,endLevel,mouth){
  const pts=[];
  for(let i=0;i<way.length-1;i++){const a=way[i],b=way[i+1],L=Math.hypot(b.x-a.x,b.z-a.z),k=Math.ceil(L/2);
   for(let j=0;j<k;j++){const t=j/k,wig=(i||j)?Math.sin((pts.length)*.35)*1.2*Math.sin(Math.PI*t):0;pts.push({x:a.x+(b.x-a.x)*t+wig,z:a.z+(b.z-a.z)*t});}}
  pts.push({x:way[way.length-1].x,z:way[way.length-1].z});
  // Nível da água: sempre abaixo do terreno e só descendo (corredeiras na encosta).
  let lvl=startLevel;
  // Braço que sai de outro curso: começa no nível do curso de cima e desce no máximo 22 cm por metro
  // (antes pegava na hora o nível do terreno: na bifurcação C ficava 2,7 m abaixo, com paredão e água em dois níveis).
  {const br=startLevel!==Infinity;let dd=0;
   for(let i=0;i<pts.length;i++){const p=pts[i];if(i>0)dd+=Math.hypot(p.x-pts[i-1].x,p.z-pts[i-1].z);
    lvl=Math.min(lvl,Math.max(field(p.x,p.z)-.6,br?startLevel-.22*dd:-Infinity));p.level=Math.max(lvl,endLevel);}}
  pts[0].level=Math.min(startLevel,pts[0].level);
  // Últimos metros: o nível desce suave até o da foz (lago ou outro braço), sem degrau.
  {let acc=0;const dist=new Array(pts.length).fill(0);for(let i=pts.length-2;i>=0;i--){acc+=Math.hypot(pts[i+1].x-pts[i].x,pts[i+1].z-pts[i].z);dist[i]=acc;}
   // A foz é o primeiro ponto que entra no lago (ou o fim): dali em diante, nível do lago.
   let iE=pts.length-1;if(mouth)for(let i=0;i<pts.length;i++)if(mouth(pts[i])){iE=i;break;}
   const dE=dist[iE],D=Math.min(40,(acc-dE)*.4);let i0=0;while(i0<iE&&dist[i0]-dE>D)i0++;const L0=pts[i0].level;
   for(let i=i0;i<pts.length;i++)pts[i].level=Math.min(pts[i].level,i>=iE?endLevel:endLevel+(L0-endLevel)*(dist[i]-dE)/D);}
  // Nível em rampa contínua: o "min" com o terreno deixava patamares planos seguidos de quedas bruscas
  // (água em placas com paredes e margens em degraus). Suaviza e mantém sempre descendo; início, foz e trecho no lago ficam fixos.
  {const n=pts.length,L=pts.map(p=>p.level),fix=pts.map((p,i)=>(i===0&&startLevel!==Infinity)||i===n-1||(mouth&&mouth(p)));
   for(let it=0;it<8;it++){const c=L.slice();for(let i=1;i<n-1;i++){if(fix[i])continue;let sum=0,k=0;for(let j=-6;j<=6;j++){sum+=c[Math.min(n-1,Math.max(0,i+j))];k++;}L[i]=sum/k;}}
   for(let i=1;i<n;i++)if(!fix[i])L[i]=Math.min(L[i],L[i-1]-.003);
   pts.forEach((p,i)=>{if(!fix[i])p.level=Math.max(L[i],endLevel);});}
  pts.forEach((p,i)=>{const q=pts[Math.min(pts.length-1,i+1)],o=pts[Math.max(0,i-1)];let tx=q.x-o.x,tz=q.z-o.z;const tl=Math.hypot(tx,tz)||1;p.tx=tx/tl;p.tz=tz/tl;
   const a=pts[Math.max(0,i-3)],b=pts[Math.min(pts.length-1,i+3)];let L=0;for(let k=Math.max(0,i-3);k<Math.min(pts.length-1,i+3);k++)L+=Math.hypot(pts[k+1].x-pts[k].x,pts[k+1].z-pts[k].z);
   p.speed=flowSpeed((a.level-b.level)/Math.max(.5,L),STREAM_W/7);});
  let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(const p of pts){x0=Math.min(x0,p.x);x1=Math.max(x1,p.x);z0=Math.min(z0,p.z);z1=Math.max(z1,p.z);}
  return {pts,box:[x0-12,x1+12,z0-12,z1+12],spring:pts[0]};
 }
 const nearPt=(s,x,z)=>{let b=null,bd=1e9;for(const p of s.pts){const d=Math.hypot(p.x-x,p.z-z);if(d<bd){bd=d;b=p;}}return b;};
 const dirL=Math.atan2(LAKE.z-MT.z,LAKE.x-MT.x);
 const SPRING={x:MT.x+Math.cos(dirL)*22,z:MT.z+Math.sin(dirL)*22};
 const stream=mkStream([SPRING,{x:-136,z:-152},{x:-110,z:-126},{x:-82,z:-104},{x:-56,z:-86},{x:LAKE.x-LAKE.rx+3,z:LAKE.z-1},{x:LAKE.x-LAKE.rx*.6,z:LAKE.z-1}],Infinity,LAKE.y,p=>lakeE(p.x,p.z)<1.02);
 const splitB=nearPt(stream,-82,-104),splitC=nearPt(stream,-136,-152);
 const streamB=mkStream([splitB,{x:-84,z:-80},{x:-62,z:-66},{x:LAKE.x-LAKE.rx+1,z:LAKE.z+7},{x:LAKE.x-LAKE.rx*.62,z:LAKE.z+4}],splitB.level,LAKE.y,p=>lakeE(p.x,p.z)<1.02);
 const joinC=nearPt(streamB,-84,-80);
 const streamC=mkStream([splitC,{x:-142,z:-122},{x:-128,z:-98},{x:-104,z:-86},joinC],splitC.level,joinC.level);
 const STREAMS=[stream,streamB,streamC];
 // ---------- Braços do rio ao sul: o rio se divide em várias direções ----------
 // Oeste: sai do rio e corre por um vale até uma lagoa na mata. Leste: laço grande que volta ao rio perto da borda.
 // Trança curta: sai e volta logo depois, deixando uma ilhota. O nível desce suave do ponto de saída ao de chegada.
 const LAGOON={x:-104,z:131,rx:15,rz:10,y:0};
 const lagoonE=(x,z)=>Math.hypot((x-LAGOON.x)/LAGOON.rx,(z-LAGOON.z)/LAGOON.rz);
 function mkBranch(way,l0,l1){const pts=[];
  for(let i=0;i<way.length-1;i++){const a=way[i],b=way[i+1],L=Math.hypot(b.x-a.x,b.z-a.z),k=Math.ceil(L/2);
   for(let j=0;j<k;j++){const t=j/k,wig=(i||j)?Math.sin(pts.length*.31)*1.4*Math.sin(Math.PI*t):0;pts.push({x:a.x+(b.x-a.x)*t-wig*(b.z-a.z)/L,z:a.z+(b.z-a.z)*t+wig*(b.x-a.x)/L});}}
  pts.push({x:way[way.length-1].x,z:way[way.length-1].z});
  let acc=0;const dist=[0];for(let i=1;i<pts.length;i++){acc+=Math.hypot(pts[i].x-pts[i-1].x,pts[i].z-pts[i-1].z);dist.push(acc);}
  pts.forEach((p,i)=>{p.level=l0+(l1-l0)*dist[i]/acc;});
  pts.forEach((p,i)=>{const q=pts[Math.min(pts.length-1,i+1)],o=pts[Math.max(0,i-1)];let tx=q.x-o.x,tz=q.z-o.z;const tl=Math.hypot(tx,tz)||1;p.tx=tx/tl;p.tz=tz/tl;p.grad=(o.level-q.level)/Math.max(.3,tl);});
  let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(const p of pts){x0=Math.min(x0,p.x);x1=Math.max(x1,p.x);z0=Math.min(z0,p.z);z1=Math.max(z1,p.z);}
  return {pts,box:[x0-16,x1+16,z0-16,z1+16],spring:pts[0],south:true,w:6.4};}
 // Perto de onde sai (e de onde volta ao rio), o braço abre em leque: sem banco de areia na bifurcação.
 function joinLevel(x,z,lv){if(z<=INNER.z1)return lv;const w=half(z),lat=Math.abs(x-river.center(z)),k=1-sm(w,w+12,lat);return lv+(river.levelAt(z)-lv)*k;}
 function branchWiden(S,s){const ds=s*2,de=S.joinEnd?(S.pts.length-1-s)*2:1e9;return 1+.9*(1-sm(0,24,Math.min(ds,de)));}
 const RC=z=>({x:river.center(z),z});
 LAGOON.y=Math.min(river.levelAt(66)-2.5,field(LAGOON.x,LAGOON.z)-1.3);
 const branchW=mkBranch([RC(66),{x:-24,z:76},{x:-58,z:86},{x:-86,z:104},{x:-100,z:121},{x:LAGOON.x,z:LAGOON.z}],river.levelAt(66),LAGOON.y);
 const branchE=mkBranch([RC(136),{x:34,z:146},{x:74,z:150},{x:108,z:158},{x:84,z:170},{x:40,z:175},RC(181)],river.levelAt(136),river.levelAt(181));
 const branchB=mkBranch([RC(58),{x:14,z:68},{x:18,z:80},RC(94)],river.levelAt(58),river.levelAt(94));
 branchE.joinEnd=true;branchB.joinEnd=true;
 {const HM=half(INNER.z1);for(const B of [branchW,branchE,branchB])B.pts.forEach((p,i)=>{p.speed=flowSpeed(p.grad,B.w*branchWiden(B,i)/HM);});}
 const SOUTH=[branchW,branchE,branchB];STREAMS.push(...SOUTH);
 const inMainRiver=(x,z,pad)=>z>INNER.z1&&Math.abs(x-river.center(z))<half(z)+(pad||0);
 // Distância ao afluente mais próximo, nível da água e direção da correnteza.
 function streamInfo(x,z){
  let best=1e9,res=null;
  for(let si_=0;si_<STREAMS.length;si_++){const S=STREAMS[si_];
   const b=S.box;if(x<b[0]||x>b[1]||z<b[2]||z>b[3])continue;
   const P=S.pts;
   for(let i=0;i<P.length-1;i++){
    const a=P[i],c=P[i+1],vx=c.x-a.x,vz=c.z-a.z,wx=x-a.x,wz=z-a.z;
    const t=clamp((wx*vx+wz*vz)/(vx*vx+vz*vz),0,1),dd=Math.hypot(wx-vx*t,wz-vz*t);
    if(dd<best){best=dd;res={d:dd,level:a.level+(c.level-a.level)*t,s:i+t,tx:a.tx,tz:a.tz,speed:a.speed,sid:si_,w:S.south?S.w*branchWiden(S,i+t):STREAM_W};}
   }
  }
  // Nível contínuo: média dos trechos do mesmo curso até 60 cm mais longe que o mais próximo. Só pelo trecho mais
  // próximo, o nível pulava na parte de dentro das curvas (até 70 cm nos trechos íngremes): margem e água em dentes.
  // Perto da nascente (queda forte logo no 1º trecho) fica como era.
  if(res&&!STREAMS[res.sid].south){const P=STREAMS[res.sid].pts;let R=.6;
   if(res.sid===0)R*=sm(3,9,Math.hypot(x-P[0].x,z-P[0].z));
   if(R>.02){let sw=0,sl=0;
    for(let i=0;i<P.length-1;i++){const a=P[i],c=P[i+1],vx=c.x-a.x,vz=c.z-a.z,wx=x-a.x,wz=z-a.z;
     const t=clamp((wx*vx+wz*vz)/(vx*vx+vz*vz),0,1),dd=Math.hypot(wx-vx*t,wz-vz*t);if(dd>best+R)continue;
     const w=(1-(dd-best)/R)**2;sw+=w;sl+=w*(a.level+(c.level-a.level)*t);}
    if(sw>0)res.level=sl/sw;}}
  return res;
 }
 // Os dois afluentes da montanha mais próximos (de cursos diferentes): para emendar margens sem degrau entre eles.
 function streamInfo2(x,z){const res=[];
  for(let si_=0;si_<STREAMS.length;si_++){const S=STREAMS[si_];if(S.south)continue;const b=S.box;if(x<b[0]||x>b[1]||z<b[2]||z>b[3])continue;const P=S.pts;let best=null,bd=1e9;
   for(let i=0;i<P.length-1;i++){const a=P[i],c=P[i+1],vx=c.x-a.x,vz=c.z-a.z,wx=x-a.x,wz=z-a.z;const t=clamp((wx*vx+wz*vz)/(vx*vx+vz*vz),0,1),dd=Math.hypot(wx-vx*t,wz-vz*t);
    if(dd<bd){bd=dd;best={d:dd,level:a.level+(c.level-a.level)*t,sid:si_};}}
   if(best)res.push(best);}
  res.sort((p,q)=>p.d-q.d);return res;}
 // Rio ao sul (continua o rio da área detalhada) e lago da nascente ao norte.
 // Canal do rio com a MESMA fórmula da área detalhada (agua-v1226.js, elevation):
 // fundo e margens continuam iguais dos dois lados da emenda — um mapa só.
 const sI=t=>t*t*(3-2*t);
 function channel(x,z,y,waterline,width){
  const lateral=Math.abs(x-river.center(z));
  const depth=.95-1.65*sI(clamp((lateral/width-.50)/.45,0,1));
  const bankT=sI(clamp((width+7-lateral)/7,0,1));
  return y+(waterline-depth-y)*bankT;
 }
 // Rio e canal do lago: entram na mistura com a área detalhada (emenda sem degrau).
 function carveRiver(x,z,y){
  if(z>INNER.z1-4)y=channel(x,z,y,river.levelAt(z),half(z));
  if(z<INNER.z0+4&&z>LAKE.z&&z>LAKE.z-LAKE.rz-14)y=channel(x,z,y,LAKE.y,half(z));
  return y;
 }
 // Afluentes e bacia do lago: escavados POR INTEIRO (antes eram misturados com o
 // terreno perto da área detalhada e a água ficava flutuando acima do leito).
 function carveWater(x,z,y){
  const si=streamInfo(x,z);
  if(si&&STREAMS[si.sid].south&&si.d<si.w+7){
   const lvJ=joinLevel(x,z,si.level),depth=.95-1.65*sI(clamp((si.d/si.w-.50)/.45,0,1)),bankT=sI(clamp((si.w+7-si.d)/7,0,1)),tgt=y+(lvJ-depth-y)*bankT;
   y=inMainRiver(x,z,2)?Math.min(y,tgt):tgt;
  }
  else if(si&&si.d<STREAM_W+16){
   const two=streamInfo2(x,z),one=q=>{let yy=y;const depth=.75-1.2*sI(clamp((q.d/STREAM_W-.45)/.5,0,1)),bankT=sI(clamp((STREAM_W+6-q.d)/6,0,1));if(bankT>0)yy=yy+(q.level-depth-yy)*bankT;
     if(q.d>STREAM_W*.78&&lakeE(x,z)>1.15){const top=q.level+.12+(Math.min(q.d,STREAM_W+3.5)-STREAM_W*.78)*.12;yy=Math.max(yy,top-Math.max(0,q.d-(STREAM_W+3.5))*.55);}return yy;};
   if(two.length>1&&two[1].d<STREAM_W+16&&two[0].d>STREAM_W*.78){
    // entre dois cursos: mistura as duas margens numa faixa de ~7 m (antes virava um paredão onde trocava o curso mais próximo)
    const yA=one(two[0]),yB=one(two[1]),t=.5*(1-sm(0,7,two[1].d-two[0].d));let ym=yA+(yB-yA)*t;
    // a margem do curso mais próximo continua acima da água dele (sem lâmina d'água escorrendo pela encosta)
    {const cl=q=>q.d<STREAM_W*.78?-1e9:q.level+.12+(Math.min(q.d,STREAM_W+3.5)-STREAM_W*.78)*.12-Math.max(0,q.d-(STREAM_W+3.5))*.55,cA=cl(two[0]),cB=cl(two[1]);ym=Math.max(ym,cB<-1e8?cA:Math.max(cA,cB));}return finishWater(x,z,ym);}
   const depth=.75-1.2*sI(clamp((si.d/STREAM_W-.45)/.5,0,1));
   const bankT=sI(clamp((STREAM_W+6-si.d)/6,0,1));
   if(bankT>0)y=y+(si.level-depth-y)*bankT;
   // Barranco: as margens nunca ficam abaixo da água (encosta da montanha).
   // ...e por fora descem em talude suave até o terreno (antes acabavam num degrau vertical na encosta)
   if(si.d>STREAM_W*.78&&lakeE(x,z)>1.15){const top=si.level+.12+(Math.min(si.d,STREAM_W+3.5)-STREAM_W*.78)*.12,lev=top-Math.max(0,si.d-(STREAM_W+3.5))*.55;y=Math.max(y,lev);}
  }
  return finishWater(x,z,y);
 }
 function finishWater(x,z,y){
  {const le=lagoonE(x,z);if(le<1.7){const bw=6/LAGOON.rz,bankT=sI(clamp((1+bw-le)/bw,0,1)),bed=LAGOON.y-(.8+1.8*(1-clamp(le,0,1)**2))+1.4*sI(clamp((le-.45)/.55,0,1));y=Math.min(y,y+(bed-y)*bankT);}}
  if(z<INNER.z0+4&&z>LAKE.z-LAKE.rz-14){
   // Bacia do lago com margem suave.
   const le=lakeE(x,z),bw=7/LAKE.rz;
   const bankT=sI(clamp((1+bw-le)/bw,0,1));
   const bed=LAKE.y-(.95+2.2*(1-clamp(le,0,1)**2))+1.65*sI(clamp((le-.45)/.55,0,1));
   y=Math.min(y,y+(bed-y)*bankT); // só escava: não levanta um dique entre o lago e o canal
  }
  return y;
 }
 // ---------- Vila da montanha: alturas da rua, terraços das casas e escadas ----------
 {
  const S=VILLAGE.spiral;
  let hm=-1e9;for(const p of S){hm=Math.max(hm,field(p.x,p.z)-.25);p.y=hm;}
  for(let pass=0;pass<4;pass++){const c=S.map(p=>p.y);for(let i=1;i<S.length-1;i++)S[i].y=(c[i-1]+c[i]*2+c[i+1])/4;}
  const pads=[],stairs=[];
  const styles=['enxaimel','pagode','torre','sobrado','chale','pagode','enxaimel','sobrado','torre','chale','sobrado','enxaimel'];
  let n=0;
  let run=0;
  for(let i=2;i<S.length-2;i++){
   run+=Math.hypot(S[i].x-S[i-1].x,S[i].z-S[i-1].z);if(run<13)continue;run=0;
   const p=S[i],ur={x:(p.x-MT.x),z:(p.z-MT.z)},rl=Math.hypot(ur.x,ur.z);ur.x/=rl;ur.z/=rl;
   const style=styles[n%styles.length];
   const w=style==='torre'?7:7+((n*37)%3),d=style==='pagode'?7.5:6+((n*53)%2);
   const rp=Math.hypot(w,d)/2+.6;
   let side=(n%2)?-1:1;if(rl-(2.4+5.5+rp)<20)side=1;    // perto do topo: só do lado de fora
   const off=side>0?2.4+1.4+rp:2.4+5.5+rp;
   const x=p.x+ur.x*off*side,z=p.z+ur.z*off*side;
   const nat=field(x,z);
   const y=side>0?p.y+.15:p.y+clamp((nat-p.y)*.55,.6,3.2);
   pads.push({x,z,y,r:rp,w,d,style,rot:Math.atan2(-ur.x*side,-ur.z*side),side,road:p,idx:n});
   if(side<0){const a={x:p.x-ur.x*2.2,z:p.z-ur.z*2.2,y:p.y},b={x:p.x-ur.x*(off-rp+.4),z:p.z-ur.z*(off-rp+.4),y};stairs.push({a,b,w:1.7});}
   n++;
  }
  // Mirante no alto: terraço redondo e escada desde o fim da rua.
  const end=S[S.length-1],pk=VILLAGE.peak,peakY=Math.max(field(pk.x,pk.z)-.3,end.y+1);
  const toP={x:pk.x-end.x,z:pk.z-end.z},tl=Math.hypot(toP.x,toP.z);
  stairs.push({a:{x:end.x+toP.x/tl*2.2,z:end.z+toP.z/tl*2.2,y:end.y},b:{x:pk.x-toP.x/tl*6,z:pk.z-toP.z/tl*6,y:peakY},w:2});
  VILLAGE.pads=pads;VILLAGE.stairs=stairs;VILLAGE.peakPad={x:pk.x,z:pk.z,y:peakY,r:6.4};
  let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(const p of S.concat(pads)){x0=Math.min(x0,p.x);x1=Math.max(x1,p.x);z0=Math.min(z0,p.z);z1=Math.max(z1,p.z);}
  VILLAGE.box=[x0-14,x1+14,z0-14,z1+14];
 }
 function villageRoad(x,z){
  const S=VILLAGE.spiral;let best=1e9,y=0,k=0;
  for(let i=0;i<S.length-1;i++){const a=S[i],c=S[i+1],vx=c.x-a.x,vz=c.z-a.z,wx=x-a.x,wz=z-a.z;
   const t=clamp((wx*vx+wz*vz)/(vx*vx+vz*vz),0,1),dd=Math.hypot(wx-vx*t,wz-vz*t);if(dd<best){best=dd;y=a.y+(c.y-a.y)*t;k=i+t;}}
  return {d:best,y,k};
 }
 function stairInfo(st,x,z){
  const vx=st.b.x-st.a.x,vz=st.b.z-st.a.z,L2=vx*vx+vz*vz,t=((x-st.a.x)*vx+(z-st.a.z)*vz)/L2;
  const tc=clamp(t,0,1),d=Math.hypot(x-st.a.x-vx*tc,z-st.a.z-vz*tc);
  return {t,d,y:st.a.y+(st.b.y-st.a.y)*tc};
 }
 function villageNear(x,z,m){
  const b=VILLAGE.box;if(x<b[0]||x>b[1]||z<b[2]||z>b[3])return false;
  for(const p of VILLAGE.pads)if(Math.hypot(x-p.x,z-p.z)<p.r+m)return true;
  if(Math.hypot(x-VILLAGE.peakPad.x,z-VILLAGE.peakPad.z)<VILLAGE.peakPad.r+m)return true;
  for(const st of VILLAGE.stairs){const q=stairInfo(st,x,z);if(q.t>-.1&&q.t<1.1&&q.d<st.w*.5+m)return true;}
  return false;
 }
 // Praça do porto: plana, no nível em que a estrada chega.
 let PORT_Y=null;
 function carvePort(x,z,y){
  const q=portUV(x,z);if(q.u<PLAZA.u0-14||Math.abs(q.v)>PLAZA.hw+14)return y;
  if(PORT_Y==null){const e=portXZ(R-62,0);PORT_Y=field(e.x,e.z)+.1;}
  const du=Math.max(PLAZA.u0-q.u,0),dv=Math.max(Math.abs(q.v)-PLAZA.hw,0),out=Math.hypot(du,dv);
  return PORT_Y+(y-PORT_Y)*sm(0,12,out);
 }
 function carveVillage(x,z,y){
  const b=VILLAGE.box;if(x<b[0]||x>b[1]||z<b[2]||z>b[3])return y;
  // Rua: plana de lado a lado, encaixada na encosta.
  const r=villageRoad(x,z);if(r.d<7.5)y=r.y+(y-r.y)*sm(2.7,7.5,r.d);
  // Terraços: as casas ficam sobre chão plano (corte no morro / aterro embaixo).
  for(const p of VILLAGE.pads.concat([VILLAGE.peakPad])){const d=Math.hypot(x-p.x,z-p.z);if(d<p.r+5.5)y=p.y+(y-p.y)*sm(p.r,p.r+5.5,d);}
  // Escadas: rampa por baixo dos degraus.
  for(const st of VILLAGE.stairs){const s=stairInfo(st,x,z);if(s.t>-.08&&s.t<1.08&&s.d<3.2)y=s.y+(y-s.y)*sm(st.w*.5+.15,3.2,s.d);}
  return y;
 }
 // Nível único da água do lago + canal + afluentes (e a correnteza no ponto).
 // malha=true (só para montar a superfície d'água): entre dois cursos, o ponto fora do canal volta marcado
 // como seco em vez de nulo — a célula entra e a borda some pela profundidade negativa, seguindo o terreno.
 // Com nulo, a célula inteira (70 cm) saía e a margem ficava em escada.
 function pondWater(x,z,malha){
  if(z>INNER.z0+.01)return null;
  const le=lakeE(x,z),canal=z>LAKE.z&&Math.abs(x-river.center(z))<half(z)+3;
  const si=streamInfo(x,z);let inS=si&&si.d<STREAM_W+3.4,seca=false;
  // dois cursos lado a lado (perto das bifurcações): a água fica só no canal, sem escorrer pelo barranco entre eles.
  // Dentro do lago (le<1) não: lá é tudo água no nível do lago (site v67 — antes abria uma faixa seca em frente ao píer)
  if(inS&&si.d>STREAM_W*.8&&!STREAMS[si.sid].south&&Math.min(Math.hypot(x-splitB.x,z-splitB.z),Math.hypot(x-splitC.x,z-splitC.z),Math.hypot(x-joinC.x,z-joinC.z))>9){const two=streamInfo2(x,z);if(two.length>1&&two[1].d<STREAM_W+16&&two[1].d-two[0].d<7){if(malha&&le>=1)seca=true;else inS=false;}}
  const lakeish=le<1.6||canal;
  if(!lakeish&&!inS)return null;
  const toRiver=sm(LAKE.z,INNER.z0,z);
  let level=LAKE.y,fx=0,fz=.08+.44*toRiver,sid=-1;
  if(inS){
   const w=lakeish?sm(1.0,1.5,le):1;
   level=Math.max(si.level,LAKE.y);sid=level>LAKE.y+.05?si.sid:-1;
   fx=fx*(1-w)+si.tx*si.speed*w;fz=fz*(1-w)+si.tz*si.speed*w;
  }
  return {level,fx,fz,sid,seca};
 }
 const outsideDist=(x,z)=>{
  const dx=Math.max(INNER.x0-x,0,x-INNER.x1),dz=Math.max(INNER.z0-z,0,z-INNER.z1);
  return Math.hypot(dx,dz);
 };
 // ---------- Relevos: platôs com penhascos em degraus e serra irregular na borda ----------
 // Somados ao terreno base só longe de cidade, vilas, minas, rios, estradas, porto e acampamentos
 // (a máscara usa as clareiras registradas antes da ilha — copiadas aqui para a altura não mudar depois).
 const RELIEF=(()=>{
  const hsh=(i,j)=>{const s=Math.sin(i*127.1+j*311.7)*43758.5453;return s-Math.floor(s);};
  const vn=(x,z)=>{const i=Math.floor(x),j=Math.floor(z),u=x-i,v=z-j,su=u*u*(3-2*u),sv=v*v*(3-2*v),a=hsh(i,j),b=hsh(i+1,j),c=hsh(i,j+1),d=hsh(i+1,j+1);return a+(b-a)*su+(c-a)*sv+(a-b-c+d)*su*sv;};
  const fbm=(x,z)=>vn(x,z)*.55+vn(x*2.03+5.2,z*2.03+1.3)*.28+vn(x*4.1+9.1,z*4.1+3.7)*.17;
  // platôs (mesas): centro, raio do topo, altura, semente
  const MESAS=[
   {x:285,z:25,r:40,h:24,s:1.3},{x:205,z:98,r:26,h:14,s:4.1},{x:-275,z:35,r:46,h:28,s:2.2},{x:-238,z:98,r:24,h:15,s:5.7},
   {x:-345,z:-128,r:32,h:21,s:3.3},{x:320,z:-395,r:34,h:25,s:.6},{x:-255,z:-410,r:25,h:18,s:6.4},{x:-160,z:-560,r:30,h:22,s:2.9}
  ];
  for(const m of MESAS){m.cw=m.h*.4;m.reach=m.r*1.32+m.cw+8;}
  const CL=(window.arcanoClearings||[]).map(q=>Object.assign({},q));
  const MINES=[[310,-140],[180,-30],[-150,-10],[-260,-220]];
  function lift(x,z){
   let L=0;
   for(const m of MESAS){const dx=x-m.x,dz=z-m.z;if(Math.abs(dx)>m.reach||Math.abs(dz)>m.reach)continue;
    const dist=Math.hypot(dx,dz);if(dist>m.reach)continue;
    const a=Math.atan2(dz,dx);
    const re=m.r*(1+.16*Math.sin(3*a+m.s)+.09*Math.sin(5*a+m.s*2.3)+.05*Math.sin(11*a+m.s*.7))+9*(fbm(x*.045+m.s*7,z*.045)-.5);
    const t=dist<=re?1:1-clamp((dist-re)/m.cw,0,1);
    let h=m.h*t+(dist<re?(fbm(x*.06,z*.06+m.s)-.5)*3:0);
    h+=m.h*.14*(1-sm(re,re+m.cw+10,dist)); // sopé de pedras caídas
    L=Math.max(L,h);}
   // serra na borda da ilha, com falhas e picos
   const dx=x-C.x,dz=z-C.z,d=Math.hypot(dx,dz);
   if(d>R-140){const ux=dx/d,uz=dz/d,n=fbm(ux*3.1+11,uz*3.1+4),A=36*sm(.40,.68,n);
    if(A>.01){const foot=R-128+30*fbm(x*.02,z*.02),crest=R-58+14*(fbm(x*.03+3,z*.03)-.5);
     let p=d<crest?sm(foot,crest,d):1-.75*sm(crest+6,R-6,d);
     const peaks=1+.45*(fbm(x*.05+7,z*.05+2)-.5)*2;
     L=Math.max(L,A*p*peaks);}}
   return L;
  }
  // degraus: patamares planos e paredões verticais (estratos como nos penhascos de Genshin)
  function terrace(h,x,z){const st=5.5+1.5*Math.sin(x*.013+z*.011),s=h/st,f=Math.floor(s),fr=s-f;return (f+sm(.42,.82,fr))*st;}
  function mask(x,z){
   const d=Math.hypot(x-C.x,z-C.z);let k=sm(CITY_R+45,CITY_R+85,d);if(k<=0)return 0;
   k*=sm(30,70,outsideDist(x,z));if(k<=0)return 0;
   k*=sm(115,150,Math.hypot(x-MT.x,z-MT.z));if(k<=0)return 0;
   for(const m of MINES){const dd=Math.hypot(x-m[0],z-m[1]);if(dd<90)k*=sm(58,90,dd);}if(k<=0)return 0;
   for(const q of CL){let dd;if(q.x1!=null){const vx=q.x2-q.x1,vz=q.z2-q.z1,l2=vx*vx+vz*vz||1,t=clamp(((x-q.x1)*vx+(z-q.z1)*vz)/l2,0,1);dd=Math.hypot(x-q.x1-vx*t,z-q.z1-vz*t);}else dd=Math.hypot(x-q.x,z-q.z);
    if(dd<q.r+32)k*=sm(q.r+8,q.r+32,dd);if(k<=0)return 0;}
   k*=sm(14,36,roadDist(x,z));if(k<=0)return 0;
   {const q=portUV(x,z),du=Math.max(PLAZA.u0-q.u,0),dv=Math.max(Math.abs(q.v)-PLAZA.hw,0);k*=sm(14,44,Math.hypot(du,dv));}if(k<=0)return 0;
   if(z>INNER.z1-10)k*=sm(half(z)+12,half(z)+42,Math.abs(x-river.center(z)));if(k<=0)return 0;
   {const si=streamInfo(x,z);if(si)k*=sm(si.w+12,si.w+38,si.d);}if(k<=0)return 0;
   k*=sm(12,34,(lagoonE(x,z)-1)*LAGOON.rz)*sm(12,34,(lakeE(x,z)-1)*LAKE.rz);
   return k;
  }
  const cache=new Map();
  return function(x,z){
   const L=lift(x,z);if(L<.05)return 0;
   const key=Math.round(x*8)*100003+Math.round(z*8);let k=cache.get(key);
   if(k===undefined){k=mask(x,z);if(cache.size>400000)cache.clear();cache.set(key,k);}
   if(k<=0)return 0;
   return terrace(L,x,z)*k;
  };
 })();
 window.arcanoRelief=RELIEF;
 function height(x,z){
  const od=outsideDist(x,z);
  if(od<=0)return ground.heightAt(x,z);
  // Emenda suave com a borda da área detalhada.
  const ex=clamp(x,INNER.x0+.3,INNER.x1-.3),ez=clamp(z,INNER.z0+.3,INNER.z1-.3);
  const edge=ground.heightAt(ex,ez);
  // O canal entra na mistura (antes era aplicado por cima e criava um degrau).
  let y=edge+(carveRiver(x,z,field(x,z)+RELIEF(x,z))-edge)*sm(0,38,od);
  const k=sm(0,8,od);if(k>0){const yw=carveWater(x,z,y);y+=(yw-y)*k;}
  // Calha do rio principal: o leito nunca fica acima do perfil do canal (sem faixas de areia cortando a água,
  // nem na emenda com a área detalhada nem perto da saída dos braços).
  if(z>INNER.z1+.5){const w=half(z),lat=Math.abs(x-river.center(z));if(lat<w+1.5){const bedMain=river.levelAt(z)-(.95-1.65*sI(clamp((lat/w-.50)/.45,0,1)));const k=sm(INNER.z1+.5,INNER.z1+3,z)*(1-sm(w,w+1.5,lat));y=y+(Math.min(y,bedMain)-y)*k;}}
  {const yy=carvePort(x,z,carveVillage(x,z,y)),LG=window.arcanoLagoGrande,y2=LG?LG.carve(x,z,yy):yy,PT=window.arcanoPits;return PT?PT(x,z,y2):y2;}
 }

 // ---------- Malha do terreno da ilha ----------
 // Amostra atributos da área detalhada (cor, verde, normal) para emendar sem corte.
 const innerGeo=api.terrain.geometry,IP=innerGeo.attributes.position;
 let INX=1;while(INX<IP.count&&Math.abs(IP.getZ(INX)-IP.getZ(0))<1e-6)INX++;
 const INZ=Math.round(IP.count/INX),IX0=IP.getX(0),IX1=IP.getX(INX-1),IZ0=IP.getZ(0),IZ1=IP.getZ((INZ-1)*INX);
 function innerSample(attr,x,z,c){
  const fi=clamp((x-IX0)/(IX1-IX0)*(INX-1),0,INX-1.001),fj=clamp((z-IZ0)/(IZ1-IZ0)*(INZ-1),0,INZ-1.001);
  const i=Math.floor(fi),j=Math.floor(fj),u=fi-i,v=fj-j,k=j*INX+i;
  const arr=attr.array,sz=attr.itemSize,g=q=>arr[q*sz+c];
  return g(k)*(1-u)*(1-v)+g(k+1)*u*(1-v)+g(k+INX)*(1-u)*v+g(k+INX+1)*u*v;
 }
 const x0=C.x-R-6,z0=C.z-R-6,n=Math.ceil((2*R+12)/STEP)+1;
 // Atributos de um vértice do terreno (uv, cor, verde, margem).
 function vAttr(x,z,y,k,U,Cc,G,S){
  const d=Math.hypot(x-C.x,z-C.z);
  U[k*2]=x/128+.5;U[k*2+1]=z/100+.5;
  const rd=roadDist(x,z),city=1-sm(CITY_R-4,CITY_R+6,d);
  // Grama em quase toda a ilha; terra nas estradas, na cidade e nas margens.
  let g=1-(1-sm(2.5,5.5,rd));
  // Colina do castelo gramada; o anel plano da cidade recebe piso de pedra.
  g*=1-city*sm(CASTLE_R+18,CASTLE_R+28,d);
  // Margens do rio/lago (fora da área detalhada).
  let sd=99,hw=9;
  if(z>INNER.z1-2){sd=Math.abs(x-river.center(z))-half(z);hw=y-river.levelAt(z);}
  const dl=(lakeE(x,z)-1)*LAKE.rz;
  if(dl<sd&&z<INNER.z0+2){sd=dl;hw=y-LAKE.y;}
  // grande lago da floresta (lago-grande.js): margem e praia da ilha sem grama dentro d'água
  {const LG=window.arcanoLagoGrande;if(LG){const dd=Math.hypot(x-LG.x,z-LG.z);if(dd<LG.r+16){const sdl=(y-LG.level)/.45;if(sdl<sd){sd=sdl;hw=y-LG.level;}}}}
  {const si=streamInfo(x,z);if(si&&si.d-si.w<sd){sd=si.d-si.w;hw=y-si.level;}}
  {const dl2=(lagoonE(x,z)-1)*LAGOON.rz;if(dl2<sd){sd=dl2;hw=y-LAGOON.y;}}
  if(sd<14)g*=sm(2.6,4.6,sd)*sm(.55,1.1,hw);
  {const q=portUV(x,z);if(q.u>PLAZA.u0-4&&Math.abs(q.v)<PLAZA.hw+4)g*=Math.max(sm(0,3,PLAZA.u0-q.u),sm(PLAZA.hw,PLAZA.hw+3,Math.abs(q.v)));} // praça do porto
  // Vila: terraços das casas e escadas sem grama (a rua já entra nas estradas).
  {const b=VILLAGE.box;if(x>b[0]&&x<b[1]&&z>b[2]&&z<b[3]){
   for(const p of VILLAGE.pads)g*=sm(p.r-.5,p.r+1.5,Math.hypot(x-p.x,z-p.z));
   g*=sm(5,7,Math.hypot(x-VILLAGE.peakPad.x,z-VILLAGE.peakPad.z));
   for(const st of VILLAGE.stairs){const s=stairInfo(st,x,z);if(s.t>-.1&&s.t<1.1)g*=sm(st.w*.5,st.w*.5+1.5,s.d);}
  }}
  const od=outsideDist(x,z),seam=sm(0,25,od);
  if(seam<1){
   const ex=clamp(x,INNER.x0,INNER.x1),ez=clamp(z,INNER.z0,INNER.z1);
   g=innerSample(innerGeo.attributes.animeGreen,ex,ez,0)*(1-seam)+g*seam;
  }
  G[k]=g;S[k*2]=sd;S[k*2+1]=hw;
  // Cor base: terra quente; na cidade, piso claro (área a construir).
  const v=.92+.08*Math.sin(x*.7+z*1.1);
  if(city>.01){Cc[k*3]=(.62+.16*city)*v;Cc[k*3+1]=(.52+.17*city)*v;Cc[k*3+2]=(.40+.17*city)*v;}
  else{Cc[k*3]=.58*v;Cc[k*3+1]=.46*v;Cc[k*3+2]=.33*v;}
  if(seam<1){
   const ex=clamp(x,INNER.x0,INNER.x1),ez=clamp(z,INNER.z0,INNER.z1),ca=innerGeo.attributes.color;
   for(let c=0;c<3;c++)Cc[k*3+c]=innerSample(ca,ex,ez,c)*(1-seam)+Cc[k*3+c]*seam;
  }
 }
 const heights=new Float32Array(n*n);
 const pos=new Float32Array(n*n*3),uv=new Float32Array(n*n*2),col=new Float32Array(n*n*3);
 const green=new Float32Array(n*n),shore=new Float32Array(n*n*2);
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const k=j*n+i,x=x0+i*STEP,z=z0+j*STEP;
  const d=Math.hypot(x-C.x,z-C.z);
  const y=d<R+4?height(x,z):field(x,z)-8;
  heights[k]=y;
  pos[k*3]=x;pos[k*3+1]=y;pos[k*3+2]=z;
  vAttr(x,z,y,k,uv,col,green,shore);
 }
 const idx=[];
 // Fica de fora a área detalhada + um anel de 1 célula: esse anel é preenchido
 // pela costura (ver abaixo), que liga ponto a ponto as duas malhas.
 const inside=(x,z)=>x>INNER.x0-STEP&&x<INNER.x1+STEP&&z>INNER.z0-STEP&&z<INNER.z1+STEP;
 // ---------- Contorno suave perto da água ----------
 // Células de 2 m perto do rio, lago e afluentes viram 4×4 células de 50 cm: a
 // linha entre areia e água fica curva em vez de "em degraus". Nas bordas com
 // células normais os pontos seguem a reta da célula vizinha (sem frestas).
 const SUB=4,SS=STEP/SUB,NC=n-1,refined=new Uint8Array(NC*NC);
 const nearWater=(x,z)=>{
  if(z>INNER.z1-2&&Math.abs(x-river.center(z))<half(z)+8)return true;
  if(z<INNER.z0+2&&lakeE(x,z)<1.7)return true;
  if(lagoonE(x,z)<1.8)return true;
  const si=streamInfo(x,z);return !!(si&&si.d<si.w+7);
 };
 for(let j=0;j<NC;j++)for(let i=0;i<NC;i++){
  const cx=x0+(i+.5)*STEP,cz=z0+(j+.5)*STEP;
  if(Math.hypot(cx-C.x,cz-C.z)>R-12||inside(cx,cz))continue;
  if(nearWater(cx,cz))refined[j*NC+i]=1;
 }
 const isRef=(i,j)=>i>=0&&j>=0&&i<NC&&j<NC&&refined[j*NC+i]===1;
 const HOLES=window.arcanoTerrainHoles;   // v90: buracos na malha (escadarias das minas, debaixo da colina)
 for(let j=0;j<n-1;j++)for(let i=0;i<n-1;i++){
  const a=j*n+i,b=a+1,c=a+n,d=c+1;
  const cx=x0+(i+.5)*STEP,cz=z0+(j+.5)*STEP;
  if(Math.hypot(cx-C.x,cz-C.z)>R+2)continue;
  if(inside(cx,cz))continue; // célula dentro da área detalhada: sem sobreposição
  if(refined[j*(n-1)+i])continue; // desenhada na malha detalhada perto da água
  if(HOLES&&HOLES(cx,cz))continue;
  idx.push(a,c,b,b,c,d);
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.BufferAttribute(pos,3));
 geo.setAttribute('uv',new T.BufferAttribute(uv,2));
 geo.setAttribute('color',new T.BufferAttribute(col,3));
 geo.setAttribute('animeGreen',new T.BufferAttribute(green,1));
 geo.setAttribute('animeShore',new T.BufferAttribute(shore,2));
 geo.setIndex(idx);geo.computeVertexNormals();geo.computeBoundingSphere();
 // Na borda, a normal (iluminação) é a mesma do terreno detalhado: sem vinco.
 {
  const nrm=geo.attributes.normal,inN=innerGeo.attributes.normal;
  for(let k=0;k<n*n;k++){
   const x=pos[k*3],z=pos[k*3+2],od=outsideDist(x,z);
   if(od>6||!inN)continue;
   const t=sm(0,6,od),ex=clamp(x,INNER.x0,INNER.x1),ez=clamp(z,INNER.z0,INNER.z1);
   const nx=innerSample(inN,ex,ez,0)*(1-t)+nrm.getX(k)*t,ny=innerSample(inN,ex,ez,1)*(1-t)+nrm.getY(k)*t,nz=innerSample(inN,ex,ez,2)*(1-t)+nrm.getZ(k)*t;
   const l=Math.hypot(nx,ny,nz)||1;nrm.setXYZ(k,nx/l,ny/l,nz/l);
  }
  nrm.needsUpdate=true;
 }
 // Mesmo material do solo detalhado: emenda sem diferença de cor/estilo.
 const land=new T.Mesh(geo,api.terrain.material);
 land.name='Ilha Central · terreno';land.receiveShadow=true;
 scene.add(land);
 const fine=new Map();let fineGeoPos=null;   // índice global (I,J) -> vértice da malha detalhada
 {
  const P=[],UV=[],CO=[],GR=[],SH=[],NR=[],fixedN=[],ix=[];
  const mN=geo.attributes.normal;
  const tU=new Float32Array(2),tC=new Float32Array(3),tG=new Float32Array(1),tS=new Float32Array(2);
  const vert=(I,J)=>{
   const key=I*65536+J;let v=fine.get(key);if(v!=null)return v;
   const i=Math.floor(I/SUB),j=Math.floor(J/SUB),si=I-i*SUB,sj=J-j*SUB,x=x0+I*SS,z=z0+J*SS;
   v=P.length/3;fine.set(key,v);
   let ka=-1,kb=-1,t=0;
   if(si===0&&sj===0){ka=kb=j*n+i;}
   else if(si===0&&!(isRef(i-1,j)&&isRef(i,j))){ka=j*n+i;kb=ka+n;t=sj/SUB;}
   else if(sj===0&&!(isRef(i,j-1)&&isRef(i,j))){ka=j*n+i;kb=ka+1;t=si/SUB;}
   if(ka>=0){
    const L=(arr,sz,c)=>arr[ka*sz+c]*(1-t)+arr[kb*sz+c]*t;
    P.push(x,L(pos,3,1),z);UV.push(L(uv,2,0),L(uv,2,1));CO.push(L(col,3,0),L(col,3,1),L(col,3,2));GR.push(L(green,1,0));SH.push(L(shore,2,0),L(shore,2,1));
    const nx=mN.getX(ka)*(1-t)+mN.getX(kb)*t,ny=mN.getY(ka)*(1-t)+mN.getY(kb)*t,nz=mN.getZ(ka)*(1-t)+mN.getZ(kb)*t,l=Math.hypot(nx,ny,nz);
    if(l>.5)fixedN.push([v,nx/l,ny/l,nz/l]); // normal da malha normal (se ela ainda desenha ali)
   }else{
    const y=height(x,z);vAttr(x,z,y,0,tU,tC,tG,tS);
    P.push(x,y,z);UV.push(tU[0],tU[1]);CO.push(tC[0],tC[1],tC[2]);GR.push(tG[0]);SH.push(tS[0],tS[1]);
   }
   return v;
  };
  for(let j=0;j<NC;j++)for(let i=0;i<NC;i++){
   if(!refined[j*NC+i])continue;
   if(HOLES&&HOLES(x0+(i+.5)*STEP,z0+(j+.5)*STEP))continue;
   for(let sj=0;sj<SUB;sj++)for(let si=0;si<SUB;si++){
    const I=i*SUB+si,J=j*SUB+sj,a=vert(I,J),b=vert(I+1,J),c=vert(I,J+1),d=vert(I+1,J+1);
    ix.push(a,c,b,b,c,d);
   }
  }
  const fg=new T.BufferGeometry();
  fg.setAttribute('position',new T.Float32BufferAttribute(P,3));fg.setAttribute('uv',new T.Float32BufferAttribute(UV,2));
  fg.setAttribute('color',new T.Float32BufferAttribute(CO,3));fg.setAttribute('animeGreen',new T.Float32BufferAttribute(GR,1));
  fg.setAttribute('animeShore',new T.Float32BufferAttribute(SH,2));fg.setIndex(ix);fg.computeVertexNormals();
  const fn=fg.attributes.normal;for(const [v,nx,ny,nz] of fixedN)fn.setXYZ(v,nx,ny,nz);fn.needsUpdate=true;
  fg.computeBoundingSphere();
  fineGeoPos=fg.attributes.position.array;const fm=new T.Mesh(fg,api.terrain.material);fm.name='Ilha Central · terreno perto da água';fm.receiveShadow=true;scene.add(fm);
 }
 // Costura: cada ponto da borda da área detalhada (a cada ~45 cm) é ligado
 // por triângulos ao anel de pontos da ilha (a cada 2 m). Malha fechada, sem
 // frestas, degraus ou paredes — o terreno vira uma superfície só.
 {
  const iPos=innerGeo.attributes.position,iNrm=innerGeo.attributes.normal,iUv=innerGeo.attributes.uv,
   iCol=innerGeo.attributes.color,iGr=innerGeo.attributes.animeGreen,iSh=innerGeo.attributes.animeShore,oNrm=geo.attributes.normal;
  const oIdx=(x,z)=>Math.round((z-z0)/STEP)*n+Math.round((x-x0)/STEP);
  const verts=[],map=new Map();
  const vid=(src,k)=>{const key=src+k;if(map.has(key))return map.get(key);map.set(key,verts.length);verts.push([src,k]);return verts.length-1;};
  const tris=[];
  const zip=(A,B,sa,sb)=>{
   let i=0,j=0;
   while(i<A.length-1||j<B.length-1){
    if(j>=B.length-1||(i<A.length-1&&sa[i+1]<=sb[j+1])){tris.push([['I',A[i]],['I',A[i+1]],['O',B[j]]]);i++;}
    else{tris.push([['I',A[i]],['O',B[j+1]],['O',B[j]]]);j++;}
   }
  };
  const X0=INNER.x0,X1=INNER.x1,Z0=INNER.z0,Z1=INNER.z1,E=STEP;
  const outerLine=(fixed,axis,from,to)=>{const out=[];for(let v=from;v<=to+1e-6;v+=E)out.push(axis==='x'?oIdx(v,fixed):oIdx(fixed,v));return out;};
  const param=(arr,get,lo,hi)=>arr.map(k=>(get(k)-lo)/(hi-lo));
  const ix=k=>iPos.getX(k),iz=k=>iPos.getZ(k),ox=k=>pos[k*3],oz=k=>pos[k*3+2];
  // 4 lados (cantos compartilhados entre lados consecutivos).
  let A=[],B;
  A=[];for(let i=0;i<INX;i++)A.push(i);B=outerLine(Z0-E,'x',X0-E,X1+E);
  zip(A,B,param(A,ix,X0,X1),param(B,ox,X0-E,X1+E));
  A=[];for(let j=0;j<INZ;j++)A.push(j*INX+INX-1);B=outerLine(X1+E,'z',Z0-E,Z1+E);
  zip(A,B,param(A,iz,Z0,Z1),param(B,oz,Z0-E,Z1+E));
  A=[];for(let i=0;i<INX;i++)A.push((INZ-1)*INX+i);B=outerLine(Z1+E,'x',X0-E,X1+E);
  zip(A,B,param(A,ix,X0,X1),param(B,ox,X0-E,X1+E));
  A=[];for(let j=0;j<INZ;j++)A.push(j*INX);B=outerLine(X0-E,'z',Z0-E,Z1+E);
  zip(A,B,param(A,iz,Z0,Z1),param(B,oz,Z0-E,Z1+E));
  const indices=[];
  for(const t of tris)indices.push(vid(...t[0]),vid(...t[1]),vid(...t[2]));
  const N=verts.length,P=new Float32Array(N*3),NM=new Float32Array(N*3),U=new Float32Array(N*2),CO=new Float32Array(N*3),GR=new Float32Array(N),SH=new Float32Array(N*2);
  verts.forEach(([src,k],v)=>{
   if(src==='I'){
    P.set([iPos.getX(k),iPos.getY(k),iPos.getZ(k)],v*3);NM.set([iNrm.getX(k),iNrm.getY(k),iNrm.getZ(k)],v*3);
    U.set([iUv.getX(k),iUv.getY(k)],v*2);CO.set([iCol.getX(k),iCol.getY(k),iCol.getZ(k)],v*3);
    GR[v]=iGr?iGr.getX(k):0;SH.set(iSh?[iSh.getX(k),iSh.getY(k)]:[99,9],v*2);
   }else{
    P.set([pos[k*3],pos[k*3+1],pos[k*3+2]],v*3);NM.set([oNrm.getX(k),oNrm.getY(k),oNrm.getZ(k)],v*3);
    U.set([uv[k*2],uv[k*2+1]],v*2);CO.set([col[k*3],col[k*3+1],col[k*3+2]],v*3);
    GR[v]=green[k];SH.set([shore[k*2],shore[k*2+1]],v*2);
   }
  });
  // Triângulos virados para cima.
  for(let t=0;t<indices.length;t+=3){
   const a=indices[t]*3,b=indices[t+1]*3,c=indices[t+2]*3;
   const ux=P[b]-P[a],uz=P[b+2]-P[a+2],vx=P[c]-P[a],vz=P[c+2]-P[a+2];
   if(uz*vx-ux*vz<0){const tmp=indices[t+1];indices[t+1]=indices[t+2];indices[t+2]=tmp;}
  }
  const sg=new T.BufferGeometry();
  sg.setAttribute('position',new T.BufferAttribute(P,3));sg.setAttribute('normal',new T.BufferAttribute(NM,3));
  sg.setAttribute('uv',new T.BufferAttribute(U,2));sg.setAttribute('color',new T.BufferAttribute(CO,3));
  sg.setAttribute('animeGreen',new T.BufferAttribute(GR,1));sg.setAttribute('animeShore',new T.BufferAttribute(SH,2));
  sg.setIndex(indices);sg.computeBoundingSphere();
  const stitch=new T.Mesh(sg,api.terrain.material);stitch.name='Costura do terreno';stitch.receiveShadow=true;
  scene.add(stitch);
 }

 // Altura para o personagem andar (mesma grade da malha).
 window.arcanoIslandHeight=(x,z)=>{
  const fi=clamp((x-x0)/STEP,0,n-1.001),fj=clamp((z-z0)/STEP,0,n-1.001);
  const i=Math.floor(fi),j=Math.floor(fj),u=fi-i,v=fj-j,k=j*n+i;
  if(i<NC&&j<NC&&refined[j*NC+i]){
   const FI=fi*SUB,FJ=fj*SUB,I=Math.min(Math.floor(FI),i*SUB+SUB-1),J=Math.min(Math.floor(FJ),j*SUB+SUB-1),uu=FI-I,vv=FJ-J;
   const fp=fineGeoPos,g=(a,b)=>fp[fine.get(a*65536+b)*3+1];
   const h00=g(I,J),h10=g(I+1,J),h01=g(I,J+1),h11=g(I+1,J+1);
   if(uu+vv<=1)return h00+(h10-h00)*uu+(h01-h00)*vv;
   return h11+(h01-h11)*(1-uu)+(h10-h11)*(1-vv);
  }
  // Mesma divisão em triângulos da malha (a,c,b / b,c,d): o pé fica exatamente
  // na superfície desenhada, sem afundar em encostas íngremes.
  const h00=heights[k],h10=heights[k+1],h01=heights[k+n],h11=heights[k+n+1];
  if(u+v<=1)return h00+(h10-h00)*u+(h01-h00)*v;
  return h11+(h01-h11)*(1-u)+(h10-h11)*(1-v);
 };
 // Quanto o chão é gramado (0..1) — usado pela grama 3D da ilha.
 window.arcanoIslandGreen=(x,z)=>{
  const fi=clamp((x-x0)/STEP,0,n-1.001),fj=clamp((z-z0)/STEP,0,n-1.001);
  const i=Math.floor(fi),j=Math.floor(fj),u=fi-i,v=fj-j,k=j*n+i;
  return green[k]*(1-u)*(1-v)+green[k+1]*u*(1-v)+green[k+n]*(1-u)*v+green[k+n+1]*u*v;
 };
 window.arcanoIslandClamp=(x,z)=>{
  const dx=x-C.x,dz=z-C.z,d=Math.hypot(dx,dz),max=R-7; // antes do paredão de pedras
  if(d<=max)return [x,z];
  return [C.x+dx/d*max,C.z+dz/d*max];
 };

 // As paredes de "horizontes do solo" nas bordas da área detalhada
 // apareciam como um corte no meio da ilha: ficam ocultas.
 // Também somem: as paredes translúcidas que fechavam o volume da água nas pontas
 // do rio (pareciam um corte) e as pegadas de lama antigas (pontos pretos).
 scene.traverse(o=>{if(o.name&&(o.name.startsWith('Horizontes O/A/B/C')||o.name.startsWith('Volume fechado entre o leito')||o.name.startsWith('Pegadas de lama')))o.visible=false;});

 // ---------- Base de rocha da ilha flutuante ----------
 {
  // Bloco de pedra gigante e pontiagudo: paredão quase vertical sob a borda,
  // depois afina em gomos e nervuras até uma ponta afiada lá embaixo.
  // Faces facetadas, camadas de rocha (terra no topo, pedra clara, azul-acinzentada
  // no fundo), pontas penduradas e veios de cristal.
  const SEG=mobile?80:140,RINGS=mobile?26:44,DEPTH=330;
  const hsh=(n)=>{const x=Math.sin(n*127.1)*43758.5453;return x-Math.floor(x);};
  const lobes=a=>.11*Math.sin(a*3+1.3)+.08*Math.sin(a*5+.4)+.06*Math.sin(a*9+2.2);
  const ribs=a=>.07*Math.pow(Math.abs(Math.sin(a*11)),3)+.05*Math.pow(Math.abs(Math.sin(a*23+.7)),4);
  const profile=t=>t<.05?1-t*.4:(1-.02)*Math.pow(Math.max(0,1-(t-.05)/.95),1.25);
  const pos=[],col=[],ix=[];
  const rockColor=(dy,y,a)=>{
   const band=Math.sin(y*.16+Math.sin(a*3)*1.2)>.15?1:0,fine=Math.sin(y*.9+a*5)*.5+.5;
   let c;
   if(dy<3.5)c=[.47,.42,.30];
   else if(dy<45){const k=Math.min(1,(dy-3.5)/41.5);c=[.80-.12*k,.70-.08*k,.56-.02*k];}
   else{const k=Math.min(1,(dy-45)/(DEPTH-45));c=[.60-.22*k,.62-.20*k,.68-.14*k];}
   const m=.84+.14*band+.04*fine;return [c[0]*m,c[1]*m,c[2]*m];
  };
  for(let r=0;r<=RINGS;r++){
   const t=Math.pow(r/RINGS,1.15);
   for(let sI=0;sI<=SEG;sI++){
    const a=sI/SEG*Math.PI*2,ca=Math.cos(a),sa=Math.sin(a);
    const ex=C.x+ca*(R-1),ez=C.z+sa*(R-1);
    // Perto do porto o topo da rocha fica logo abaixo da praça (o píer sai dela).
    const nearPort=Math.abs(Math.atan2(Math.sin(a-PA),Math.cos(a-PA)))<(PLAZA.hw+4)/R;
    const top=window.arcanoIslandHeight(ex,ez)+(nearPort?-.45:.6);
    const grow=Math.min(1,t*6);
    const wob=t>0?1+(lobes(a+t*1.7)+ribs(a+t*.9))*grow+.018*(hsh(r*31+sI*7)-.5)*grow:1;
    const rad=(R+2)*profile(t)*wob;
    const y=top-t*DEPTH-(t>0?6*Math.sin(a*7+t*9)*grow:0);
    pos.push(C.x+ca*rad,y,C.z+sa*rad);col.push(...rockColor(top-y,y,a));
    if(r<RINGS&&sI<SEG){const k=r*(SEG+1)+sI,b=k+SEG+1;ix.push(k,k+1,b,k+1,b+1,b);}
   }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setIndex(ix);g.computeVertexNormals();
  const rockMat=new T.MeshStandardMaterial({vertexColors:true,roughness:1,metalness:0,side:T.DoubleSide,flatShading:true});
  const base=new T.Mesh(g,rockMat);
  // Pontas penduradas (estalactites gigantes) presas na parte de baixo.
  {const sp=[],sc=[],si=[];let off=0;
   const N=mobile?34:64;
   for(let i=0;i<N;i++){
    const a=hsh(i*3.7)*Math.PI*2,t=.12+hsh(i*5.3)*.62,rad=(R+2)*profile(t)*(1+lobes(a+t*1.7)*.9)*.93;
    const top=window.arcanoIslandHeight(C.x+Math.cos(a)*(R-1),C.z+Math.sin(a)*(R-1))+.6;
    const y0=top-t*DEPTH+10,len=(45+hsh(i*9.1)*110)*(1-t*.45),r0=10+hsh(i*2.9)*22;
    const cg=new T.ConeGeometry(r0,len,7,4);cg.rotateX(Math.PI);cg.translate(0,-len/2,0);
    const cp=cg.attributes.position;for(let k=0;k<cp.count;k++){const x=cp.getX(k),yy=cp.getY(k),z=cp.getZ(k),j=1+.22*Math.sin(x*.7+yy*.3+i)+.12*Math.sin(z*.9-yy*.2);cp.setXYZ(k,x*j,yy,z*j);}
    const tilt=new T.Matrix4().makeRotationFromEuler(new T.Euler((hsh(i*7.7)-.5)*.35,a,(hsh(i*1.3)-.5)*.35));
    cg.applyMatrix4(tilt);cg.translate(C.x+Math.cos(a)*rad*.92,y0,C.z+Math.sin(a)*rad*.92);
    const ng=cg.index?cg.toNonIndexed():cg;
    const pa=ng.attributes.position;for(let k=0;k<pa.count;k++){sp.push(pa.getX(k),pa.getY(k),pa.getZ(k));sc.push(...rockColor(top-pa.getY(k),pa.getY(k),a));}
   }
   const sg=new T.BufferGeometry();sg.setAttribute('position',new T.Float32BufferAttribute(sp,3));sg.setAttribute('color',new T.Float32BufferAttribute(sc,3));sg.computeVertexNormals();
   const spikes=new T.Mesh(sg,rockMat);spikes.name='Pontas de pedra sob a ilha';spikes.frustumCulled=false;scene.add(spikes);}
  // Veios de cristal brilhando na rocha.
  {const cm=new T.MeshStandardMaterial({color:'#dff8ff',emissive:new T.Color('#5fd2ff'),emissiveIntensity:1.4,roughness:.25,flatShading:true});
   const cg=new T.OctahedronGeometry(1,0);cg.scale(.6,1.6,.6);
   const N=mobile?40:90,im=new T.InstancedMesh(cg,cm,N),mm=new T.Matrix4(),qq=new T.Quaternion(),ee=new T.Euler(),ss=new T.Vector3(),pv=new T.Vector3();
   for(let i=0;i<N;i++){
    const cl=Math.floor(i/3),a=hsh(cl*4.1)*Math.PI*2,t=.06+hsh(cl*6.7)*.5,rad=(R+2)*profile(t)*(1+lobes(a+t*1.7)+ribs(a+t*.9))-1.5;
    const top=window.arcanoIslandHeight(C.x+Math.cos(a)*(R-1),C.z+Math.sin(a)*(R-1));
    pv.set(C.x+Math.cos(a)*rad+(hsh(i*3.3)-.5)*3,top-t*DEPTH+(hsh(i*8.8)-.5)*4,C.z+Math.sin(a)*rad+(hsh(i*5.5)-.5)*3);
    ee.set((hsh(i*1.1)-.5)*1.4,a,(hsh(i*2.2)-.5)*1.4+Math.PI/2*.6);qq.setFromEuler(ee);const s0=1.5+hsh(i*9.9)*3.5;ss.set(s0,s0,s0);
    mm.compose(pv,qq,ss);im.setMatrixAt(i,mm);
   }
   im.instanceMatrix.needsUpdate=true;im.frustumCulled=false;im.name='Cristais da rocha da ilha';scene.add(im);}
  base.name='Pedra da base da ilha flutuante';base.frustumCulled=false;
  scene.add(base);
  // Pedras flutuando em volta da ilha.
  const rockGeo=new T.SphereGeometry(1,14,10);
  const rp=rockGeo.attributes.position,v=new T.Vector3();
  for(let i=0;i<rp.count;i++){v.fromBufferAttribute(rp,i);const k=1+.18*Math.sin(v.x*3+v.z*2)+.12*Math.sin(v.y*4);v.multiplyScalar(k);if(v.y<0)v.y*=1.8;rp.setXYZ(i,v.x,v.y,v.z);}
  rockGeo.computeVertexNormals();
  const floating=new T.InstancedMesh(rockGeo,new T.MeshStandardMaterial({color:'#b1aca4',roughness:1}),mobile?10:18);
  floating.name='Pedras flutuantes da ilha';
  const m=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler(),sc=new T.Vector3(),pp=new T.Vector3();
  const floatData=[];floating.userData.flutua=floatData;   // exportação do Godot
  for(let i=0;i<floating.count;i++){
   const a=rnd()*Math.PI*2,dist=R+25+rnd()*90,s=4+rnd()*11;
   floatData.push({x:C.x+Math.cos(a)*dist,z:C.z+Math.sin(a)*dist,y:-10-rnd()*70,s,r:rnd()*6.28,ph:rnd()*6.28});
  }
  scene.add(floating);
  // Pedras pontiagudas ao longo da borda (maiores que o personagem), inclinadas
  // para fora; uma abertura onde o rio cai. Também impedem de cair da ilha.
  {
   const sg=new T.ConeGeometry(1,1,7,4);sg.translate(0,.5,0);
   const sp=sg.attributes.position,vv=new T.Vector3();
   for(let i=0;i<sp.count;i++){
    vv.fromBufferAttribute(sp,i);
    const k=1+.22*Math.sin(vv.x*5.1+vv.y*3.3)+.15*Math.sin(vv.z*6.7-vv.y*2.1);
    vv.x*=k;vv.z*=k;vv.x+=.12*Math.sin(vv.y*3.)*vv.y;sp.setXYZ(i,vv.x,vv.y,vv.z);
   }
   sg.computeVertexNormals();
   const exitZ=(()=>{let z=INNER.z1;while(Math.hypot(river.center(z)-C.x,z-C.z)<R-1&&z<C.z+R)z+=.5;return z;})();
   const exitA=Math.atan2(exitZ-C.z,river.center(exitZ)-C.x),gap=(half(exitZ)+3)/R;
   // Paredão contínuo: pedras encostadas umas nas outras formam o limite da ilha.
   const COUNT=mobile?1100:1800,list=[];
   for(let i=0;i<COUNT;i++){
    const a=i/COUNT*Math.PI*2+(rnd()-.5)*.006;
    if(Math.abs(Math.atan2(Math.sin(a-exitA),Math.cos(a-exitA)))<gap)continue;
    if(Math.abs(Math.atan2(Math.sin(a-PA),Math.cos(a-PA)))<(PLAZA.hw+1)/R)continue; // abertura do porto
    const inner=i%2===0,r=inner?R-4.5-rnd()*1.5:R-1.8+rnd()*2;
    const x=C.x+Math.cos(a)*r,z=C.z+Math.sin(a)*r;
    const hgt=inner?2.2+rnd()*2.4:3.4+rnd()*5.5,rad=(inner?1.3:1.8)+rnd()*1.2;
    list.push({a,x,z,y:window.arcanoIslandHeight(x,z)-.6,hgt,rad,tilt:.08+rnd()*.3,ry:rnd()*6.28});
    if(window.arcanoObstacles)window.arcanoObstacles.addCircle(x,z,rad*.8);
   }
   // Textura própria de rocha cinza (sem musgo): faces facetadas e veios.
   const rc=document.createElement('canvas');rc.width=rc.height=128;const rg=rc.getContext('2d');
   rg.fillStyle='#7e7c7a';rg.fillRect(0,0,128,128);
   for(let k=0;k<26;k++){rg.strokeStyle='rgba('+(40+rnd()*30)+','+(40+rnd()*30)+','+(45+rnd()*30)+',.5)';rg.lineWidth=1+rnd()*2;rg.beginPath();rg.moveTo(rnd()*128,0);rg.lineTo(rnd()*128,128);rg.stroke();}
   for(let k=0;k<300;k++){rg.fillStyle='rgba(255,255,255,'+(rnd()*.08)+')';rg.fillRect(rnd()*128,rnd()*128,2,2);}
   const rt=new T.CanvasTexture(rc);rt.wrapS=rt.wrapT=T.RepeatWrapping;rt.colorSpace=T.SRGBColorSpace;
   const spikes=new T.InstancedMesh(sg,new T.MeshStandardMaterial({color:'#b7b4b0',map:rt,roughness:1,flatShading:true}),list.length);
   spikes.name='Paredão de rocha da borda da ilha';
   const m=new T.Matrix4(),q=new T.Quaternion(),qy=new T.Quaternion(),axis=new T.Vector3(),pp=new T.Vector3(),sc=new T.Vector3();
   list.forEach((s,i)=>{
    axis.set(-Math.sin(s.a),0,Math.cos(s.a));
    q.setFromAxisAngle(axis,-s.tilt).multiply(qy.setFromAxisAngle(new T.Vector3(0,1,0),s.ry));
    m.compose(pp.set(s.x,s.y,s.z),q,sc.set(s.rad,s.hgt,s.rad*(.8+rnd()*.4)));
    spikes.setMatrixAt(i,m);
   });
   spikes.instanceMatrix.needsUpdate=true;spikes.castShadow=!mobile;spikes.receiveShadow=true;
   if(spikes.computeBoundingSphere)spikes.computeBoundingSphere();else spikes.frustumCulled=false;
   scene.add(spikes);
  }
  const animateFloating=t=>{
   floatData.forEach((f,i)=>{
    m.compose(pp.set(f.x,f.y+Math.sin(t*.4+f.ph)*1.5,f.z),q.setFromEuler(e.set(0,f.r+t*.03,0)),sc.setScalar(f.s));
    floating.setMatrixAt(i,m);
   });
   floating.instanceMatrix.needsUpdate=true;
  };
  animateFloating(0);
  setInterval(()=>animateFloating(performance.now()/1000),100);
 }

 // ---------- Água fora da área detalhada (mesmo material do rio) ----------
 const riverMat=window.arcanoAnimeRiver&&window.arcanoAnimeRiver.material;
 if(riverMat){
  const u=riverMat.uniforms;
  const shareMat=(fallZ,fallTop=-999,fallDrop=1)=>{
   riverMat.uniforms={};const m=riverMat.clone();riverMat.uniforms=u;   // clona sem copiar o reflexo (render target): só dava aviso
   for(const key of Object.keys(u))m.uniforms[key]=u[key];
   m.uniforms.uFallZ={value:fallZ};m.uniforms.uFallTop={value:fallTop};m.uniforms.uFallDrop={value:fallDrop};
   m.extensions.derivatives=true;
   return m;
  };
  // Faixa de água seguindo o rio (ou reta), com queda opcional no fim.
  function ribbon(zA,zB,levelFn,centerFn,widthFn,fallDepth){
   const COLS=11,rows=[];
   for(let z=zA;z<=zB+.01;z+=.5)rows.push({z,fall:0});
   if(fallDepth){for(let f=1;f<=60;f++)rows.push({z:zB+.25+f*.008,fall:Math.pow(f/60,1.6)});}
   const N=rows.length,p=new Float32Array(N*COLS*3),uvA=new Float32Array(N*COLS*2),
    dep=new Float32Array(N*COLS),flow=new Float32Array(N*COLS*2),ix=[];
   rows.forEach((row,r)=>{
    const z=row.z,cz=Math.min(z,zB),w=widthFn(cz),cx=centerFn(cz),lvl=levelFn(cz);
    const turn=(centerFn(cz+.25)-centerFn(cz-.25))/.5,nrm=Math.hypot(turn,1);
    for(let c=0;c<COLS;c++){
     const s=c/(COLS-1),x=cx+(s*2-1)*w*.98,k=r*COLS+c;
     p[k*3]=x;p[k*3+1]=lvl+.003-row.fall*fallDepth;p[k*3+2]=z;
     uvA[k*2]=s;uvA[k*2+1]=r/(N-1);
     dep[k]=row.fall?1:Math.max(0,lvl-window.arcanoIslandHeight(x,cz));
     // Correnteza pelo declive da água e pela largura (continua igual na emenda com a área detalhada).
     const sp=row.fall?1.2:flowSpeed(Math.abs(levelFn(cz-.5)-levelFn(cz+.5)),widthFn(cz)/half(INNER.z1));
     flow[k*2]=sp*turn/nrm;flow[k*2+1]=sp/nrm;
     if(r<N-1&&c<COLS-1){const a=k,b=k+1,cc=k+COLS,d=cc+1;ix.push(a,cc,b,b,cc,d);}
    }
   });
   const g=new T.BufferGeometry();
   g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('uv',new T.BufferAttribute(uvA,2));
   g.setAttribute('waterDepth',new T.BufferAttribute(dep,1));g.setAttribute('waterFlow',new T.BufferAttribute(flow,2));
   g.setIndex(ix);
   return g;
  }
  // Rio ao sul até a borda, caindo da ilha.
  let zEdge=INNER.z1;
  while(Math.hypot(river.center(zEdge)-C.x,zEdge-C.z)<R-1&&zEdge<C.z+R)zEdge+=.5;
  // O próprio rio dobra na borda e cai (um elemento só com o rio).
  const south=new T.Mesh(ribbon(INNER.z1,zEdge,river.levelAt,river.center,half,150),shareMat(zEdge+.45,river.levelAt(zEdge),150));
  // Queda da borda da ilha com volume (parede de trás e laterais da mesma água).
  if(window.arcanoFallShell){
   const lv=river.levelAt(zEdge),rows=[{y:lv-.01,z:zEdge}];
   for(let f=4;f<=60;f+=4)rows.push({y:lv-Math.pow(f/60,1.6)*150,z:zEdge+.25+f*.008});
   window.arcanoFallShell(south.material,rows,river.center(zEdge),half(zEdge)*.98,.3,'Volume da queda da borda');
  }

  south.name='Rio da Ilha Central · até a borda';south.frustumCulled=false;south.renderOrder=3;
  scene.add(south);
  // Braços do rio: faixa que acompanha a curva do braço; começa/termina na borda do rio e da lagoa (sem água dupla).
  for(const B of SOUTH){const P=B.pts,COLS=11,keep=P.map(p=>lagoonE(p.x,p.z)>1.03&&!inMainRiver(p.x,p.z,-B.w*1.6));
   const pos=[],uvA=[],dep=[],flw=[],ix=[];let prevRow=-1;
   for(let i=0;i<P.length;i++){if(!keep[i]){prevRow=-1;continue;}const p=P[i],nx=p.tz,nz=-p.tx,row=pos.length/3;
    for(let c=0;c<COLS;c++){const bw=B.w*branchWiden(B,i),sc=(c/(COLS-1))*2-1,x=p.x+nx*sc*bw*.98,z=p.z+nz*sc*bw*.98,lvv=inMainRiver(x,z,-.4)?river.levelAt(z)-.03:joinLevel(x,z,p.level);pos.push(x,lvv+.002,z);uvA.push(c/(COLS-1),i/(P.length-1));
     dep.push(Math.max(-.35,lvv-window.arcanoIslandHeight(x,z)));flw.push(p.tx*p.speed,p.tz*p.speed);}
    if(prevRow>=0)for(let c=0;c<COLS-1;c++){const a=prevRow+c,b=a+1,cc=row+c,d=cc+1;ix.push(a,cc,b,b,cc,d);}prevRow=row;}
   if(!ix.length)continue;const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uvA,2));
   g.setAttribute('waterDepth',new T.Float32BufferAttribute(dep,1));g.setAttribute('waterFlow',new T.Float32BufferAttribute(flw,2));g.setIndex(ix);g.computeBoundingSphere();
   const m=new T.Mesh(g,shareMat(-999));m.name='Braço do rio';m.frustumCulled=false;m.renderOrder=3;scene.add(m);}
  // Lagoa no fim do braço oeste.
  {const RN=10,AN=56,pos=[],uvA=[],dep=[],flw=[],ix=[];
   for(let r=0;r<=RN;r++)for(let a=0;a<=AN;a++){const t=r/RN*1.03,an=a/AN*Math.PI*2,x=LAGOON.x+Math.cos(an)*LAGOON.rx*t,z=LAGOON.z+Math.sin(an)*LAGOON.rz*t;
    pos.push(x,LAGOON.y+.002,z);uvA.push(a/AN,r/RN);dep.push(Math.max(-.35,LAGOON.y-window.arcanoIslandHeight(x,z)));flw.push(0,0);}
   for(let r=0;r<RN;r++)for(let a=0;a<AN;a++){const p=r*(AN+1)+a,q=p+AN+1;ix.push(p,p+1,q,p+1,q+1,q);}
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uvA,2));
   g.setAttribute('waterDepth',new T.Float32BufferAttribute(dep,1));g.setAttribute('waterFlow',new T.Float32BufferAttribute(flw,2));g.setIndex(ix);g.computeBoundingSphere();
   const m=new T.Mesh(g,shareMat(-999));m.name='Lagoa do braço oeste';m.frustumCulled=false;m.renderOrder=3;scene.add(m);}
  // Nascente, afluentes, lago e canal numa ÚNICA superfície d'água (uma malha
  // só, nível contínuo): os braços do rio se juntam ao lago sem emenda nem
  // duas águas diferentes. A borda some sozinha onde o chão fica acima d'água.
  {
   let xA=LAKE.x-LAKE.rx-6,xB=LAKE.x+LAKE.rx+6,zA=LAKE.z-LAKE.rz-4;const zB=INNER.z0,S=.7;
   for(const s of STREAMS){if(s.south)continue;xA=Math.min(xA,s.box[0]+6);xB=Math.max(xB,s.box[1]-6);zA=Math.min(zA,s.box[2]+6);}
   const nx=Math.round((xB-xA)/S)+1,nz=Math.round((zB-zA)/S)+1;
   const p=new Float32Array(nx*nz*3),uvA=new Float32Array(nx*nz*2),dep=new Float32Array(nx*nz),fl=new Float32Array(nx*nz*2),ok=new Uint8Array(nx*nz),ix=[],lev=new Float32Array(nx*nz),sidA=new Int8Array(nx*nz);
   for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
    const k=j*nx+i,x=xA+i*S,z=Math.min(zB,zA+j*S),w=pondWater(x,z,true);
    p[k*3]=x;p[k*3+2]=z;uvA[k*2]=i/(nx-1);uvA[k*2+1]=j/(nz-1);
    if(!w){p[k*3+1]=LAKE.y;continue;}
    ok[k]=1;p[k*3+1]=w.level+.003;lev[k]=w.level;sidA[k]=w.sid;
    dep[k]=Math.max(-.35,w.level-window.arcanoIslandHeight(x,z)); // com sinal: borda da água segue o terreno (com 0 ficava em escada na grade)
    if(w.seca)dep[k]=Math.min(-.05,dep[k]);
    fl[k*2]=w.fx;fl[k*2+1]=w.fz;
   }
   // Célula molhada: os 4 cantos com nível definido, alguma profundidade e sem
   // degrau (cantos de braços diferentes com níveis distintos viravam paredes).
   const CN=(nx-1)*(nz-1),wet=new Uint8Array(CN),seen=new Uint8Array(CN);
   for(let j=0;j<nz-1;j++)for(let i=0;i<nx-1;i++){
    const a=j*nx+i,b=a+1,c=a+nx,d=c+1;
    if(!(ok[a]&&ok[b]&&ok[c]&&ok[d]))continue;
    if(Math.max(dep[a],dep[b],dep[c],dep[d])<=0)continue;
    const lo=Math.min(lev[a],lev[b],lev[c],lev[d]),hi=Math.max(lev[a],lev[b],lev[c],lev[d]);
    const jx=p[a*3],jz=p[a*3+2],nearJ=Math.min(Math.hypot(jx-splitB.x,jz-splitB.z),Math.hypot(jx-splitC.x,jz-splitC.z),Math.hypot(jx-joinC.x,jz-joinC.z))<14;
    const same=nearJ||(sidA[a]===sidA[b]&&sidA[a]===sidA[c]&&sidA[a]===sidA[d]);
    const nearSp=Math.hypot(jx-stream.spring.x,jz-stream.spring.z)<8; // queda logo abaixo da nascente: a água desce inteira (antes sumia e deixava dentes)
    if(hi-lo>(nearJ?2.6:same?(nearSp?4.5:1.2):.25))continue;
    wet[j*(nx-1)+i]=1;
   }
   // Só a água ligada ao corpo principal (poças soltas na margem eram os 'vazamentos').
   const q=[];
   for(let c=0;c<CN;c++){if(!wet[c])continue;const i=c%(nx-1),j=(c/(nx-1))|0,a=j*nx+i;if(Math.max(0,dep[a])+Math.max(0,dep[a+1])+Math.max(0,dep[a+nx])+Math.max(0,dep[a+nx+1])>1.0){seen[c]=1;q.push(c);}}
   while(q.length){const c=q.pop(),i=c%(nx-1),j=(c/(nx-1))|0;
    for(const [di,dj] of [[1,0],[-1,0],[0,1],[0,-1]]){const ii=i+di,jj=j+dj;if(ii<0||jj<0||ii>=nx-1||jj>=nz-1)continue;const n=jj*(nx-1)+ii;if(wet[n]&&!seen[n]){seen[n]=1;q.push(n);}}}
   for(let c=0;c<CN;c++){if(!seen[c])continue;const i=c%(nx-1),j=(c/(nx-1))|0,a=j*nx+i,b=a+1,cc=a+nx,d=cc+1;ix.push(a,cc,b,b,cc,d);}
   const lg=new T.BufferGeometry();
   lg.setAttribute('position',new T.BufferAttribute(p,3));lg.setAttribute('uv',new T.BufferAttribute(uvA,2));
   lg.setAttribute('waterDepth',new T.BufferAttribute(dep,1));lg.setAttribute('waterFlow',new T.BufferAttribute(fl,2));
   lg.setIndex(ix);
   const lake=new T.Mesh(lg,shareMat(-9999));lake.name='Lago da nascente';lake.frustumCulled=false;lake.renderOrder=3;
   lake.material.uniforms.uFoamK={value:.4};   // riachos rasos: menos espuma, mesma cara do rio
   scene.add(lake);
  }
  // ---------- Grande lago da floresta (lago-grande.js): uma malha de água com a mesma água dos outros ----------
  {const LG=window.arcanoLagoGrande;
   if(LG){
    const S=1.1,A=LG.r+17,nx=Math.round(2*A/S)+1,nz=nx,p=new Float32Array(nx*nz*3),uvA=new Float32Array(nx*nz*2),dep=new Float32Array(nx*nz),fl=new Float32Array(nx*nz*2),okg=new Uint8Array(nx*nz),ix=[];
    for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const k=j*nx+i,x=LG.x-A+i*S,z=LG.z-A+j*S;p[k*3]=x;p[k*3+1]=LG.level+.003;p[k*3+2]=z;uvA[k*2]=i/(nx-1);uvA[k*2+1]=j/(nz-1);
     const h=window.arcanoIslandHeight(x,z);dep[k]=Math.max(-.35,LG.level-h);okg[k]=Math.hypot(x-LG.x,z-LG.z)<LG.r+15?1:0;}
    for(let j=0;j<nz-1;j++)for(let i=0;i<nx-1;i++){const a=j*nx+i,b=a+1,c2=a+nx,d=c2+1;if(!(okg[a]&&okg[b]&&okg[c2]&&okg[d]))continue;if(Math.max(dep[a],dep[b],dep[c2],dep[d])<=0)continue;ix.push(a,c2,b,b,c2,d);}   // a água passa por baixo da margem: o encontro com o terreno fica liso
    const gg=new T.BufferGeometry();gg.setAttribute('position',new T.BufferAttribute(p,3));gg.setAttribute('uv',new T.BufferAttribute(uvA,2));gg.setAttribute('waterDepth',new T.BufferAttribute(dep,1));gg.setAttribute('waterFlow',new T.BufferAttribute(fl,2));gg.setIndex(ix);
    const big=new T.Mesh(gg,shareMat(-9999));big.name='Lago grande da floresta';big.frustumCulled=false;big.renderOrder=3;scene.add(big);
   }}
  {
   const P=stream.pts;
   // Rochas em volta da nascente.
   const rg=new T.SphereGeometry(1,14,10);const rp=rg.attributes.position,vv=new T.Vector3();
   for(let i=0;i<rp.count;i++){vv.fromBufferAttribute(rp,i);vv.multiplyScalar(1+.2*Math.sin(vv.x*4+vv.z*3));vv.y*=.75;rp.setXYZ(i,vv.x,vv.y,vv.z);}
   rg.computeVertexNormals();
   for(let k=0;k<9;k++){
    const a=k/9*Math.PI*2+.3;if(Math.abs(Math.atan2(Math.sin(a-Math.atan2(P[3].z-P[0].z,P[3].x-P[0].x)),Math.cos(a-Math.atan2(P[3].z-P[0].z,P[3].x-P[0].x))))<.5)continue;
    const r=new T.Mesh(rg,new T.MeshStandardMaterial({color:'#aaa59c',roughness:1}));
    const x=stream.spring.x+Math.cos(a)*5.6,z=stream.spring.z+Math.sin(a)*5.6,s=1.2+rnd()*1.4;
    r.position.set(x,window.arcanoIslandHeight(x,z)-.3,z);r.scale.set(s,s*(1+rnd()*.8),s);r.name='Pedra da nascente';scene.add(r);if(window.arcanoObstacles)window.arcanoObstacles.addCircle(x,z,s*1.1);
   }
  }
 }

 // ---------- Demarcação da cidade Aurora ----------
 const stone=new T.MeshStandardMaterial({color:'#cfc8bb',roughness:1});
 // Muralha de Aurora no estilo Mondstadt: muralha alta com ameias e passarela,
 // torres redondas, estandartes e um GRANDE PORTÃO de entrada ao sul.
 {
  const O=window.arcanoObstacles;
  const stoneTex=(()=>{
   const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');
   g.fillStyle='#5c6068';g.fillRect(0,0,256,256);
   for(let r=0;r<8;r++){let x=-rnd()*40;const y=r*32;
    while(x<256){const w=34+rnd()*40,l=52+rnd()*14;g.fillStyle=`hsl(222,${6+rnd()*7}%,${l}%)`;
     g.beginPath();if(g.roundRect)g.roundRect(x+2,y+2,w-4,28,4);else g.rect(x+2,y+2,w-4,28);g.fill();
     g.fillStyle='rgba(255,255,255,.06)';g.fillRect(x+4,y+4,w-8,5);x+=w;}}
   const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;
  })();
  const wallMat=new T.MeshStandardMaterial({color:'#e6e8ee',map:stoneTex,roughness:1});
  const darkMat=new T.MeshStandardMaterial({color:'#2a2a33',roughness:1});
  const roofMat=new T.MeshStandardMaterial({color:'#3b7a8a',roughness:1});
  const woodMat=new T.MeshStandardMaterial({color:'#6b4630',roughness:1});
  const lampMat=new T.MeshStandardMaterial({color:'#ffe2a0',emissive:new T.Color('#ffc766'),emissiveIntensity:.6});
  const bannerTex=(()=>{
   const c=document.createElement('canvas');c.width=128;c.height=320;const g=c.getContext('2d');
   g.fillStyle='#a8322d';g.fillRect(0,0,128,320);
   g.fillStyle='#e8c56a';g.fillRect(0,0,128,14);g.fillRect(10,0,6,300);g.fillRect(112,0,6,300);
   g.beginPath();g.arc(64,120,30,0,6.3);g.fill();g.fillStyle='#a8322d';g.beginPath();g.arc(64,120,20,0,6.3);g.fill();
   g.fillStyle='#e8c56a';g.beginPath();g.moveTo(64,96);g.lineTo(76,128);g.lineTo(64,150);g.lineTo(52,128);g.closePath();g.fill();
   const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t;
  })();
  const bannerMat=new T.MeshStandardMaterial({map:bannerTex,side:T.DoubleSide,roughness:1});
  {const AT=window.arcanoTex;if(AT){const put=(m,t,sc)=>{m.map=t.map;m.bumpMap=t.bump;m.bumpScale=sc;m.color.set('#ffffff');m.needsUpdate=true;};
   put(wallMat,AT.stone({hue:222,sat:7,l0:56,l1:72,seed:211,rows:8,cracks:.1,moss:.12}),.8);
   put(roofMat,AT.shingles({hue:188,sat:30,l0:30,l1:46,seed:212}),.9);
   put(woodMat,AT.wood({hue:24,light:34,seed:213}),.7);
   put(stone,AT.stone({hue:38,sat:12,l0:60,l1:76,seed:214,rows:5,cracks:.12}),.8);}}
  const boxUV=(geo,w,h,d,tile)=>{const uv=geo.attributes.uv,F=[[d,h],[d,h],[w,d],[w,d],[w,h],[w,h]];for(let f=0;f<6;f++)for(let v=0;v<4;v++){const i=f*4+v;uv.setXY(i,uv.getX(i)*F[f][0]/tile,uv.getY(i)*F[f][1]/tile);}return geo;};
  const WALL_H=11,BASE=4,THK=3.2,GATE_A=Math.PI/2,GATE_HALF=9.5/CITY_R;
  const ang=(a,b)=>Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)));
  const towerAngles=[];for(let i=0;i<10;i++)towerAngles.push(GATE_A+Math.PI/10+i*(2*Math.PI-Math.PI/5)/9);
  // Paredão em segmentos.
  const segLen=4,count=Math.floor(2*Math.PI*CITY_R/segLen),H=WALL_H+BASE;
  // Site v71: passagens (túneis) pela muralha no fim das estradas das seis vilas (vilas-mundo.js). Saem os trechos com
  // centro a menos de 5 m do eixo do túnel; a Cidade Aurora (cidade-aurora.js) fecha a fresta com a parede do túnel.
  const TUNEIS=[['moinho',192.3],['lenhadores',225],['mediterranea',245.5],['nordica',270],['oriental',315],['cogumelos',352.9]].map(([id,g])=>({id,a:g*Math.PI/180,del:[]}));
  const naFresta=a=>TUNEIS.find(t=>ang(a,t.a)*CITY_R<5);
  const wallGeo=boxUV(new T.BoxGeometry(segLen*1.04,H,THK),segLen,H,THK,3.2);
  const walls=new T.InstancedMesh(wallGeo,wallMat,count);walls.name='Muralha de Aurora';
  const merlonGeo=boxUV(new T.BoxGeometry(1.3,1.7,.9),1.3,1.7,.9,3.2);
  const merlons=new T.InstancedMesh(merlonGeo,wallMat,count*2);merlons.name='Ameias da muralha';
  const parapet=new T.InstancedMesh(boxUV(new T.BoxGeometry(segLen*1.04,1,.6),segLen,1,.6,3.2),wallMat,count);
  const M4=new T.Matrix4(),Q=new T.Quaternion(),E=new T.Euler(),P=new T.Vector3(),S=new T.Vector3(1,1,1);
  let wi=0,mi=0,pi=0;
  for(let i=0;i<count;i++){
   const a=(i+.5)/count*Math.PI*2;
   if(ang(a,GATE_A)<GATE_HALF+.02)continue;
   {const t=naFresta(a);if(t){t.del.push(a);continue;}}
   const rot=-a+Math.PI/2,x=C.x+Math.cos(a)*CITY_R,z=C.z+Math.sin(a)*CITY_R;
   M4.compose(P.set(x,CITY_Y-BASE+H/2,z),Q.setFromEuler(E.set(0,rot,0)),S);walls.setMatrixAt(wi++,M4);
   for(const k of [-.25,.25]){
    const aa=a+k*segLen/CITY_R,ro=CITY_R+THK/2-.45;
    M4.compose(P.set(C.x+Math.cos(aa)*ro,CITY_Y+WALL_H+.85,C.z+Math.sin(aa)*ro),Q,S);merlons.setMatrixAt(mi++,M4);
   }
   const ri=CITY_R-THK/2+.3;
   M4.compose(P.set(C.x+Math.cos(a)*ri,CITY_Y+WALL_H+.5,C.z+Math.sin(a)*ri),Q,S);parapet.setMatrixAt(pi++,M4);
   if(O)O.addBox({x,z,hw:segLen*.52,hd:THK/2,rot});
  }
  walls.count=wi;merlons.count=mi;parapet.count=pi;
  // bordas de cada fresta: do fim do trecho que ficou de um lado ao começo do outro (trechos de segLen*1,04 centrados em a)
  window.arcanoMuralhaTuneis=TUNEIS.map(t=>{const lo=Math.min(...t.del),hi=Math.max(...t.del),meia=segLen*1.04/2/CITY_R,passo=2*Math.PI/count;
   return {id:t.id,a:t.a,a0:lo-passo+meia,a1:hi+passo-meia,r:CITY_R,thk:THK,altura:H,base:BASE,wallH:WALL_H,mat:wallMat};});
  for(const im of [walls,merlons,parapet]){im.castShadow=true;im.receiveShadow=true;im.instanceMatrix.needsUpdate=true;if(im.computeBoundingSphere)im.computeBoundingSphere();else im.frustumCulled=false;scene.add(im);}
  // Torre redonda com coroa de ameias (e telhado opcional).
  const towerMerlon=boxUV(new T.BoxGeometry(1.2,1.6,.9),1.2,1.6,.9,3.2);
  function tower(x,z,r,h,roof){
   const g=new T.Group();g.position.set(x,CITY_Y-BASE,z);
   const body=new T.Mesh(new T.CylinderGeometry(r,r*1.1,h+BASE,24),wallMat);body.position.y=(h+BASE)/2;
   const bu=body.geometry.attributes.uv;for(let i=0;i<bu.count;i++)bu.setXY(i,bu.getX(i)*2*Math.PI*r/3.2,bu.getY(i)*(h+BASE)/3.2);
   const crown=new T.Mesh(new T.CylinderGeometry(r+.8,r+.3,1.4,24),wallMat);crown.position.y=h+BASE+.2;
   g.add(body,crown);
   const nm=Math.round(r*2.6);
   for(let k=0;k<nm;k++){const a=k/nm*Math.PI*2;const mm=new T.Mesh(towerMerlon,wallMat);mm.position.set(Math.cos(a)*(r+.4),h+BASE+1.7,Math.sin(a)*(r+.4));mm.rotation.y=-a+Math.PI/2;g.add(mm);}
   for(let k=0;k<4;k++){const a=k/4*Math.PI*2+.4;const sl=new T.Mesh(new T.BoxGeometry(.35,1.6,.3),darkMat);sl.position.set(Math.cos(a)*(r+.02),BASE+h*.6,Math.sin(a)*(r+.02));sl.rotation.y=-a+Math.PI/2;g.add(sl);}
   if(roof){const cg=new T.ConeGeometry(r+1.2,r*1.5,24),cu=cg.attributes.uv,per=2*Math.PI*(r+1.2),sl=Math.hypot(r*1.5,r+1.2);for(let i=0;i<cu.count;i++)cu.setXY(i,cu.getX(i)*Math.round(per/2.6),cu.getY(i)*sl/2.6);const cone=new T.Mesh(cg,roofMat);cone.position.y=h+BASE+1+r*.75;g.add(cone);}
   g.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});
   g.name='Torre da muralha';scene.add(g);
   if(O)O.addCircle(x,z,r+.3);
   return g;
  }
  for(const a of towerAngles)tower(C.x+Math.cos(a)*CITY_R,C.z+Math.sin(a)*CITY_R,5,WALL_H+3,false);
  // Estandartes vermelhos pendurados na face externa de algumas torres.
  towerAngles.forEach((a,i)=>{
   if(i%2)return;
   const ro=CITY_R+5.2,b=new T.Mesh(new T.PlaneGeometry(2.4,6),bannerMat);
   b.position.set(C.x+Math.cos(a)*ro,CITY_Y+WALL_H-2,C.z+Math.sin(a)*ro);b.rotation.y=Math.atan2(Math.cos(a),Math.sin(a));scene.add(b);
  });
  // ---------- Grande portão (sul) ----------
  {
   const gx=C.x+Math.cos(GATE_A)*CITY_R,gz=C.z+Math.sin(GATE_A)*CITY_R,rotY=Math.atan2(Math.cos(GATE_A),Math.sin(GATE_A));
   const G=new T.Group();G.position.set(gx,CITY_Y,gz);G.rotation.y=rotY;G.name='Grande portão de Aurora';scene.add(G);
   const GW=19,GH=WALL_H+4,GD=9,AW=7.5,AH=7.5;
   const shape=new T.Shape();
   shape.moveTo(-GW/2,-BASE);shape.lineTo(GW/2,-BASE);shape.lineTo(GW/2,GH);shape.lineTo(-GW/2,GH);shape.lineTo(-GW/2,-BASE);
   // vão do arco desce abaixo do chão (antes o piso do vão ficava no mesmo plano do terreno e piscava)
   const hole=new T.Path();hole.moveTo(-AW/2,-1.2);hole.lineTo(AW/2,-1.2);hole.lineTo(AW/2,AH);hole.absarc(0,AH,AW/2,0,Math.PI,false);hole.lineTo(-AW/2,-1.2);
   shape.holes.push(hole);
   const gg=new T.ExtrudeGeometry(shape,{depth:GD,bevelEnabled:false});gg.translate(0,0,-GD/2);
   const gu=gg.attributes.uv;for(let i=0;i<gu.count;i++)gu.setXY(i,gu.getX(i)/3.2,gu.getY(i)/3.2);
   const body=new T.Mesh(gg,wallMat);body.castShadow=true;body.receiveShadow=true;G.add(body);
   // Pedras do arco (aduelas) e ameias do topo.
   for(let k=0;k<=12;k++){
    const t=Math.PI*k/12,v=new T.Mesh(boxUV(new T.BoxGeometry(1.1,1.2,GD+.3),1.1,1.2,GD,3.2),wallMat);
    v.position.set(Math.cos(t)*(AW/2+.4),AH+Math.sin(t)*(AW/2+.4),0);v.rotation.z=t-Math.PI/2;G.add(v);
   }
   for(let k=0;k<8;k++)for(const zz of [GD/2-.45,-GD/2+.45]){const mm=new T.Mesh(merlonGeo,wallMat);mm.position.set(-GW/2+1.2+k*(GW-2.4)/7,GH+.85,zz);G.add(mm);}
   // Portas de madeira abertas para dentro.
   for(const side of [-1,1]){
    // site v109: folhas 12 cm acima do piso (antes entravam nele), encostadas na parede do vão, de tábuas com ferragens, cravos e argola
    const hinge=new T.Group();hinge.position.set(side*(AW/2-.06),.22,-GD/2+.6);G.add(hinge);const OX=window.arcanoObjetos,mw=OX.mat('nogueira'),mf=OX.mat('ferro'),LW=AW/2-.08,LH=AH+1.35,fo=new T.Group(),
     bx=(w,h,d,m,x,y,z,rz)=>{const q=new T.Mesh(boxUV(new T.BoxGeometry(w,h,d),w,h,d,1.3),m);q.position.set(-side*x,y,z);if(rz)q.rotation.z=rz;fo.add(q);return q;};
    for(let k=0;k<8;k++)bx(LW/8-.018,LH,.16,mw,(k+.5)*LW/8,LH/2,0);bx(LW-.04,LH-.04,.1,mf,LW/2,LH/2,0);
    for(const y of [.24,LH*.5,LH-.24])bx(LW,.34,.26,mw,LW/2,y,0);for(const x of [.16,LW-.16])bx(.3,LH,.24,mw,x,LH/2,0);
    for(const y of [1.25,LH*.5+1.1,LH-1.2]){bx(LW*.82,.17,.31,mf,LW*.41,y,0);bx(.24,.24,.3,mf,LW*.82,y,0,Math.PI/4);for(let k=0;k<6;k++)for(const s of [-1,1]){const c=new T.Mesh(new T.SphereGeometry(.05,6,4),mf);c.position.set(-side*(.3+k*LW*.13),y,s*.155);fo.add(c);}
     const go=new T.Mesh(new T.CylinderGeometry(.11,.11,.4,10),mf);go.position.set(-side*.0,y,0);fo.add(go);}
    for(const s of [-1,1]){const a=new T.Mesh(new T.TorusGeometry(.17,.028,6,18),mf);a.position.set(-side*(LW-.45),LH*.5-1.0,s*.17);fo.add(a);bx(.2,.2,.32,mf,LW-.45,LH*.5-.82,0);}
    window.arcanoObjetos.fundeMats?window.arcanoObjetos.fundeMats(fo,hinge):hinge.add(fo);
    hinge.rotation.y=side*1.5;
   }
   // Grade levadiça erguida (aparece no alto do arco).
   for(let k=0;k<7;k++){const bar=new T.Mesh(new T.BoxGeometry(.16,3.4,.16),darkMat);bar.position.set(-AW/2+.5+k*(AW-1)/6,AH+AW/2-.9,GD/2-1.2);G.add(bar);const tip=new T.Mesh(new T.ConeGeometry(.11,.32,6),darkMat);tip.rotation.x=Math.PI;tip.position.set(-AW/2+.5+k*(AW-1)/6,AH+AW/2-2.76,GD/2-1.2);G.add(tip);}
   for(const yy of [AH+AW/2-2.3,AH+AW/2-1.3]){const cb=new T.Mesh(new T.BoxGeometry(AW-.4,.14,.2),darkMat);cb.position.set(0,yy,GD/2-1.2);G.add(cb);}
   // Estandartes grandes e lanternas na fachada.
   for(const side of [-1,1]){
    const b=new T.Mesh(new T.PlaneGeometry(2.8,7.5),bannerMat);b.position.set(side*(AW/2+2.6),GH-5,GD/2+.1);G.add(b);
    {const rodB=new T.Mesh(new T.CylinderGeometry(.06,.06,3.3,8),darkMat);rodB.rotation.z=Math.PI/2;rodB.position.set(side*(AW/2+2.6),GH-1.2,GD/2+.14);G.add(rodB);for(const e of [-1,1]){const br=new T.Mesh(new T.BoxGeometry(.08,.08,.18),darkMat);br.position.set(side*(AW/2+2.6)+e*1.3,GH-1.2,GD/2+.07);G.add(br);}}
    // site v109: lanterna sextavada pendurada num braço de ferro
    {const LX=side*(AW/2+1.1),OX=window.arcanoObjetos,arm=new T.Mesh(new T.BoxGeometry(.07,.07,.72),darkMat);arm.position.set(LX,5.0,GD/2+.36);G.add(arm);const mf=new T.Mesh(OX.tubo([[LX,4.55,GD/2+.04],[LX,4.68,GD/2+.3],[LX,4.98,GD/2+.42]],.022,5),darkMat);G.add(mf);
     OX.poeLanterna(G,LX,4.97-.6*1.25,GD/2+.62,1.25);
     const pl=new T.Mesh(new T.BoxGeometry(.32,.42,.05),darkMat);pl.position.set(side*(AW/2+1.1),4.95,GD/2+.025);G.add(pl);}
   }
   // Torres do portão, mais altas e com telhado.
   for(const side of [-1,1]){
    const lx=side*(GW/2+3.8),wx=gx+lx*Math.cos(rotY),wz=gz-lx*Math.sin(rotY);
    tower(wx,wz,6,WALL_H+9,true);
   }
   // Colisão: blocos laterais do portão (a passagem sob o arco fica livre).
   if(O)for(const side of [-1,1]){
    const lx=side*(AW/2+(GW-AW)/4),wx=gx+lx*Math.cos(rotY),wz=gz-lx*Math.sin(rotY);
    O.addBox({x:wx,z:wz,hw:(GW-AW)/4,hd:GD/2,rot:rotY});
   }
   lampMat.userData.noite=[.6,1.8];   // marca para a exportação do Godot (luz da noite = base + noite×k)
   setInterval(()=>{const s=window.arcanoAnimeSky&&window.arcanoAnimeSky.material.uniforms.uSunDir.value;const night=s?Math.min(1,Math.max(0,(-s.y+.02)/.2)):0;lampMat.emissiveIntensity=.6+night*1.8;},1000);
  }
 }
 // Piso de pedra em toda a área da cidade (onde as casas serão construídas).
 {
  const cv=document.createElement('canvas');cv.width=cv.height=256;
  const g=cv.getContext('2d');g.fillStyle='#5f5a53';g.fillRect(0,0,256,256);
  for(let row=0;row<8;row++)for(let c=0;c<8;c++){
   const off=row%2?16:0,x=c*32+off,y=row*32,l=52+Math.floor(rnd()*16);
   g.fillStyle=`hsl(${34+rnd()*10},${10+rnd()*8}%,${l}%)`;
   g.beginPath();g.roundRect?g.roundRect(x+2,y+2,28,28,5):g.rect(x+2,y+2,28,28);g.fill();
   if(off&&c===7){g.beginPath();g.roundRect?g.roundRect(-14,y+2,28,28,5):g.rect(-14,y+2,28,28);g.fill();}
  }
  let tex=new T.CanvasTexture(cv);tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.colorSpace=T.SRGBColorSpace;
  let pbump=null;
  if(window.arcanoTex){const ct=window.arcanoTex.cobble({hue:34,sat:24,l0:54,l1:74,seed:77,n:8,style:'setts'});tex=ct.map;pbump=ct.bump;}
  tex.repeat.set(CITY_R/1.5,CITY_R/1.5);tex.anisotropy=4;if(pbump){pbump.repeat.copy(tex.repeat);}
  const ring=new T.RingGeometry(CASTLE_R+27,CITY_R-1.2,128,6);ring.rotateX(-Math.PI/2);
  const ruv=ring.attributes.uv,rp=ring.attributes.position;
  for(let i=0;i<rp.count;i++)ruv.setXY(i,rp.getX(i)/(2*CITY_R)+.5,rp.getZ(i)/(2*CITY_R)+.5);
  const pave=new T.Mesh(ring,new T.MeshStandardMaterial({map:tex,bumpMap:pbump,bumpScale:.7,roughness:1,color:'#d3bea0',polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));   // site v75: tom mais quente e escuro (a cidade estava esbranquiçada); no Godot: mundo.gd _cidade_prepara
  pave.position.set(C.x,CITY_Y+.09,C.z); // 9 cm acima do terreno (antes 4: as duas superfícies brigavam)
  if(window.arcanoGroundOverrides)window.arcanoGroundOverrides.push((px,pz)=>{const d=Math.hypot(px-C.x,pz-C.z);return d>CASTLE_R+27&&d<CITY_R-1.2?CITY_Y+.09:null;});
  pave.receiveShadow=true;pave.name='Piso da cidade Aurora (área a construir)';
  scene.add(pave);
  // Meio-fio de pedra nas duas bordas do piso (sem fresta entre piso e chão).
  for(const r of [CASTLE_R+27,CITY_R-1.2]){
   const cg=new T.CylinderGeometry(r,r,1.1,160,1,true),cuv=cg.attributes.uv;for(let i=0;i<cuv.count;i++)cuv.setXY(i,cuv.getX(i)*Math.round(2*Math.PI*r/2.4),cuv.getY(i)*1.1/2.4);
   const cm2=new T.MeshStandardMaterial({color:'#ffffff',roughness:1,side:T.DoubleSide});{const AT=window.arcanoTex;if(AT){const t=AT.stone({hue:30,sat:8,l0:52,l1:66,seed:215,rows:2,cracks:.2});cm2.map=t.map;cm2.bumpMap=t.bump;cm2.bumpScale=.7;}else cm2.color.set('#9b958b');}
   const curb=new T.Mesh(cg,cm2);
   curb.position.set(C.x,CITY_Y-.48,C.z);curb.name='Pedra do meio-fio da cidade';curb.receiveShadow=true;scene.add(curb);
  }
 }
 // ---------- Estradas calçadas estilizadas ----------
 {
  // Terra batida pintada (antes: só um degradê marrom chapado — a estrada parecia sem textura). 512 px na largura,
  // 1024 ao longo (8 m): manchas claras e escuras, trilhas de roda compactadas com a corcova clara no meio,
  // rachaduras, seixos com contorno, areia fina; bordas irregulares que somem na grama. Repete sem emenda ao longo.
  const W=512,H=1024,cv=document.createElement('canvas');cv.width=W;cv.height=H;
  const g=cv.getContext('2d'),hb=document.createElement('canvas');hb.width=W;hb.height=H;const hg=hb.getContext('2d');
  {let sd=4242;const R=()=>{sd=(sd*16807)%2147483647;return sd/2147483647;};
   g.fillStyle='hsl(32,36%,47%)';g.fillRect(0,0,W,H);hg.fillStyle='#808080';hg.fillRect(0,0,W,H);
   const blob=(x,y,r,rgb,a)=>{for(const oy of [-H,0,H]){const gr=g.createRadialGradient(x,y+oy,1,x,y+oy,r);gr.addColorStop(0,`rgba(${rgb},${a})`);gr.addColorStop(1,`rgba(${rgb},0)`);g.fillStyle=gr;g.fillRect(x-r,y+oy-r,2*r,2*r);}};
   for(let i=0;i<110;i++){const cl=R()<.5;blob(R()*W,R()*H,26+R()*90,cl?'214,180,128':'92,62,36',.16+R()*.16);}
   // trilhas das rodas (duas faixas compactadas, levemente onduladas) e a corcova clara entre elas
   for(const u0 of [.34,.66])for(let y=0;y<H;y+=2){const x=u0*W+Math.sin(y/H*6.2832*2+u0*9)*7;
    g.fillStyle='rgba(84,58,34,.20)';g.fillRect(x-24,y,48,2);g.fillStyle='rgba(66,44,26,.16)';g.fillRect(x-12,y,24,2);
    hg.fillStyle='rgba(40,40,40,.45)';hg.fillRect(x-22,y,44,2);}
   for(let y=0;y<H;y+=2){g.fillStyle='rgba(236,208,154,.10)';g.fillRect(W*.5-28+Math.sin(y/H*6.2832*3)*4,y,56,2);}
   // rachaduras finas
   g.lineCap='round';
   for(let i=0;i<30;i++){let x=W*(.2+R()*.6),y=R()*H;g.strokeStyle='rgba(64,42,24,.42)';g.lineWidth=1+R()*1.3;g.beginPath();g.moveTo(x,y);
    for(let k=0;k<6;k++){x+=(R()-.5)*26;y+=8+R()*18;g.lineTo(x,y);}g.stroke();}
   // seixos e pedrinhas com contorno (relevo no bump)
   for(let i=0;i<950;i++){const x=W*(.1+.8*R()),y=R()*H,rx=2+R()*5.5,ry=1.5+R()*4,a=R()*3,L=48+R()*30,hu=28+R()*16,sa=8+R()*16;
    for(const oy of [-H,0,H]){g.fillStyle=`hsl(${hu},${sa}%,${L}%)`;g.beginPath();g.ellipse(x,y+oy,rx,ry,a,0,6.2832);g.fill();
     g.strokeStyle='rgba(52,36,26,.5)';g.lineWidth=1;g.stroke();hg.fillStyle='#e4e4e4';hg.beginPath();hg.ellipse(x,y+oy,rx,ry,a,0,6.2832);hg.fill();}}
   // areia fina
   for(let i=0;i<18000;i++){const x=R()*W,y=R()*H;g.fillStyle=R()<.5?'rgba(255,240,205,.16)':'rgba(60,40,22,.16)';g.fillRect(x,y,1.5,1.5);}
   // tufos de grama entrando pelas bordas
   for(let i=0;i<520;i++){const lado=R()<.5,u=lado?.03+R()*.13:.84+R()*.13,x=u*W,y=R()*H,len=5+R()*11;
    g.strokeStyle=`hsla(${84+R()*30},${40+R()*20}%,${30+R()*16}%,.85)`;g.lineWidth=1.2+R();g.beginPath();g.moveTo(x,y);g.lineTo(x+(R()-.5)*7,y-len);g.stroke();}
   // máscara: some nas bordas por uma linha irregular (sem a reta de antes)
   const ed=y=>{const t=y/H*6.2832;return .5*Math.sin(t*3+1.3)+.3*Math.sin(t*7+.4)+.2*Math.sin(t*13+2.1);};
   g.globalCompositeOperation='destination-in';
   for(let y=0;y<H;y+=2){const eL=.09+.035*ed(y),eR=.91-.035*ed(y+H*.37),gr=g.createLinearGradient(0,0,W,0);
    gr.addColorStop(0,'rgba(0,0,0,0)');gr.addColorStop(Math.max(0,eL-.06),'rgba(0,0,0,0)');gr.addColorStop(eL+.05,'rgba(0,0,0,.92)');
    gr.addColorStop(eR-.05,'rgba(0,0,0,.92)');gr.addColorStop(Math.min(1,eR+.06),'rgba(0,0,0,0)');gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(0,y,W,2);}
   g.globalCompositeOperation='source-over';}
  const btex=new T.CanvasTexture(hb);btex.wrapS=T.ClampToEdgeWrapping;btex.wrapT=T.RepeatWrapping;btex.anisotropy=4;
  setTimeout(()=>{window.arcanoTerraBatida={map:tex,bump:btex};},0);   // trilhas das minas usam a mesma terra
  for(let k=0;k<0;k++){ // pedras pintadas desligadas: agora são pedras 3D (ver "Pedras da calçada")
   const x=40+rnd()*176,y=rnd()*256,w=14+rnd()*16,h=11+rnd()*12,l=60+rnd()*14;
   g.fillStyle=`hsl(${32+rnd()*12},${12+rnd()*10}%,${l}%)`;
   g.beginPath();g.ellipse(x,y,w/2,h/2,rnd()*3,0,6.3);g.fill();
   g.strokeStyle='rgba(70,55,40,.45)';g.lineWidth=2;g.stroke();
   if(y<20||y>236){g.beginPath();g.ellipse(x,y+(y<20?256:-256),w/2,h/2,0,0,6.3);g.fill();g.stroke();}
  }
  const tex=new T.CanvasTexture(cv);tex.wrapS=T.ClampToEdgeWrapping;tex.wrapT=T.RepeatWrapping;tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
  const mat=new T.MeshStandardMaterial({map:tex,bumpMap:btex,bumpScale:.9,transparent:true,depthWrite:false,roughness:1,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4});
  const groundAt=(x,z)=>(Math.abs(x)<INNER.x1-.3&&Math.abs(z)<INNER.z1-.3)?ground.heightAt(x,z):window.arcanoIslandHeight(x,z);
  const bridge=window.arcanoBridgeSolid;
  const lines=roads.map(l=>({pts:l,w:2.4}));
  {const pts=[];for(let x=INNER.x0;x<=INNER.x1;x+=1.5)pts.push({x,z:roadZ(x)});lines.push({pts,w:1.7});}
  const pos=[],uvs=[],idx=[];
  // altura da malha desenhada do terreno (grade de 2 m em triângulos), não só da fórmula
  const NODE=new Map(),node=(i,j)=>{const k=i*4096+j;let h=NODE.get(k);if(h===undefined){h=groundAt(-436+i*2,-666+j*2);NODE.set(k,h);}return h;};
  const meshH=(x,z)=>{const fx=(x+436)/2,fz=(z+666)/2,i=Math.floor(fx),j=Math.floor(fz),u=fx-i,v=fz-j;
   const h00=node(i,j),h10=node(i+1,j),h01=node(i,j+1);if(u+v<=1)return h00+(h10-h00)*u+(h01-h00)*v;const h11=node(i+1,j+1);return h11+(h01-h11)*(1-u)+(h10-h11)*(1-v);};
  for(const line of lines){
   // Reamostra a cada 1,2 m.
   const P=[];
   for(let i=0;i<line.pts.length-1;i++){const a=line.pts[i],b=line.pts[i+1],len=Math.hypot(b.x-a.x,b.z-a.z),steps=Math.max(1,Math.ceil(len/.6));for(let s=0;s<steps;s++)P.push({x:a.x+(b.x-a.x)*s/steps,z:a.z+(b.z-a.z)*s/steps});}
   P.push(line.pts[line.pts.length-1]);
   let along=0,prev=null;
   for(let i=0;i<P.length;i++){
    const p=P[i],q=P[Math.min(P.length-1,i+1)],o=P[Math.max(0,i-1)];
    let tx=q.x-o.x,tz=q.z-o.z;const tl=Math.hypot(tx,tz)||1;tx/=tl;tz/=tl;
    if(prev)along+=Math.hypot(p.x-prev.x,p.z-prev.z);prev=p;
    const onBridge=bridge&&bridge.center&&Math.abs(p.x-bridge.center.x)<bridge.span/2+1&&Math.abs(p.z-bridge.center.z)<3||((streamInfo(p.x,p.z)||{d:99}).d<STREAM_W+1.2); // vau do afluente: sem calçada
    const base=pos.length/3;
    // altura da malha desenhada do terreno (grade de 2 m em triângulos), não só da fórmula: a estrada fica rente sem sumir embaixo
    const NC=7; // 7 pontos na largura: a estrada acompanha o relevo de perto
    for(let c=0;c<NC;c++){
     const off=(c/(NC-1)*2-1)*line.w,x=p.x-tz*off,z=p.z+tx*off;
     pos.push(x,Math.max(groundAt(x,z),meshH(x,z))+.012-(onBridge?50:0),z);uvs.push(c/(NC-1),along/8);   // textura de 8 m ao longo
    }
    if(i>0&&!onBridge){const a=base-NC;for(let c=0;c<NC-1;c++)idx.push(a+c,base+c,a+c+1,a+c+1,base+c,base+c+1);}
   }
  }
  // garantia: nenhum ponto da estrada fica abaixo do terreno desenhado. Cada triângulo é conferido em 28 pontos;
  // onde o terreno passa por cima, os cantos sobem só o necessário (alguns milímetros a poucos centímetros).
  for(let it=0;it<6;it++){let fixed=0;const lift=new Float32Array(pos.length/3);
   for(let t=0;t<idx.length;t+=3){const a=idx[t]*3,b=idx[t+1]*3,c=idx[t+2]*3;if(pos[a+1]<-20)continue;let need=0;
    for(let i=0;i<=6;i++)for(let j=0;j<=6-i;j++){const u=i/6,v=j/6,w=1-u-v,x=pos[a]*w+pos[b]*u+pos[c]*v,z=pos[a+2]*w+pos[b+2]*u+pos[c+2]*v,y=pos[a+1]*w+pos[b+1]*u+pos[c+1]*v,d=meshH(x,z)+.008-y;if(d>need)need=d;}
    {const x=(pos[a]+pos[b]+pos[c])/3,z=(pos[a+2]+pos[b+2]+pos[c+2])/3,y=(pos[a+1]+pos[b+1]+pos[c+1])/3,d=groundAt(x,z)+.012-y;if(d>need)need=d;} // malhas mais finas (perto da água) seguem a fórmula
    if(need>1e-4){for(const k of [a,b,c])lift[k/3]=Math.max(lift[k/3],need);fixed++;}}
   if(!fixed)break;for(let k=0;k<lift.length;k++)pos[k*3+1]+=lift[k];}
  const rg=new T.BufferGeometry();
  rg.setAttribute('position',new T.Float32BufferAttribute(pos,3));rg.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));
  rg.setIndex(idx);rg.computeVertexNormals();
  const roadMesh=new T.Mesh(rg,mat);roadMesh.name='Estrada calçada';roadMesh.receiveShadow=true;roadMesh.renderOrder=1;
  scene.add(roadMesh);
  // ---- Estrada assentada nas malhas de terreno reais ----
  // A área central e as margens têm malhas próprias (mais finas, da água) que não seguem a fórmula do relevo.
  // Quando todas existem, cada triângulo da estrada é conferido em 28 pontos contra o triângulo de terreno
  // embaixo; onde o terreno passaria por cima, os cantos sobem só o necessário. Nenhum ponto fica coberto.
  {let tries=0,Y0=null,sig='';
   const run=()=>{const ms=[];scene.traverse(o=>{if(o.isMesh&&o!==roadMesh&&/terreno|Terra absorvente|Costura/i.test(o.name)&&!/Base inferior/i.test(o.name))ms.push(o);});
    if(!ms.some(m=>/Terra absorvente/i.test(m.name))&&tries++<30){setTimeout(run,1000);return;}
    const T0=performance.now(),P=rg.attributes.position,I=rg.index.array,K=(i,j)=>i*100000+j,want=new Set();
    // recomeça da altura original (a malha da área central muda de forma depois de criada)
    if(!Y0){Y0=new Float32Array(P.count);for(let k=0;k<P.count;k++)Y0[k]=P.getY(k);}
    sig=ms.map(m=>m.uuid+':'+m.geometry.attributes.position.version).join('|');
    for(let t=0;t<I.length;t+=3){const a=I[t],b=I[t+1],c=I[t+2];if(P.getY(a)<-20)continue;
     const i0=Math.floor(Math.min(P.getX(a),P.getX(b),P.getX(c))),i1=Math.floor(Math.max(P.getX(a),P.getX(b),P.getX(c))),j0=Math.floor(Math.min(P.getZ(a),P.getZ(b),P.getZ(c))),j1=Math.floor(Math.max(P.getZ(a),P.getZ(b),P.getZ(c)));
     for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++)want.add(K(i,j));}
    const TR=[],cell=new Map();
    for(const m of ms){m.updateMatrixWorld(true);const p=m.geometry.attributes.position,ix=m.geometry.index,e=m.matrixWorld.elements,n=ix?ix.count:p.count;
     const W=k=>{const x=p.getX(k),y=p.getY(k),z=p.getZ(k);return [e[0]*x+e[4]*y+e[8]*z+e[12],e[1]*x+e[5]*y+e[9]*z+e[13],e[2]*x+e[6]*y+e[10]*z+e[14]];};
     for(let t=0;t<n;t+=3){const ka=ix?ix.getX(t):t,kb=ix?ix.getX(t+1):t+1,kc=ix?ix.getX(t+2):t+2;
      const xa=p.getX(ka),xb=p.getX(kb),xc=p.getX(kc),za=p.getZ(ka),zb=p.getZ(kb),zc=p.getZ(kc);
      const i0=Math.floor(Math.min(xa,xb,xc)+e[12]),i1=Math.floor(Math.max(xa,xb,xc)+e[12]),j0=Math.floor(Math.min(za,zb,zc)+e[14]),j1=Math.floor(Math.max(za,zb,zc)+e[14]);
      let hit=false;for(let i=i0;i<=i1&&!hit;i++)for(let j=j0;j<=j1;j++)if(want.has(K(i,j))){hit=true;break;}
      if(!hit)continue;const id=TR.length;TR.push([W(ka),W(kb),W(kc)]);
      for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){const k=K(i,j);if(!want.has(k))continue;let l=cell.get(k);if(!l)cell.set(k,l=[]);l.push(id);}}}
    const top=(x,z)=>{const l=cell.get(K(Math.floor(x),Math.floor(z)));if(!l)return null;let best=null;
     for(const id of l){const [A,B,C]=TR[id],d=(B[2]-C[2])*(A[0]-C[0])+(C[0]-B[0])*(A[2]-C[2]);if(Math.abs(d)<1e-9)continue;
      const u=((B[2]-C[2])*(x-C[0])+(C[0]-B[0])*(z-C[2]))/d,v=((C[2]-A[2])*(x-C[0])+(A[0]-C[0])*(z-C[2]))/d,w=1-u-v;if(u<-1e-6||v<-1e-6||w<-1e-6)continue;
      const y=A[1]*u+B[1]*v+C[1]*w;if(best==null||y>best)best=y;}return best;};
    // cada ponto parte da superfície desenhada do terreno (+1,2 cm): nem flutua, nem afunda
    const SEAT=new Float32Array(P.count);
    for(let k=0;k<P.count;k++){if(Y0[k]<-20){P.setY(k,Y0[k]);continue;}const t=top(P.getX(k),P.getZ(k));P.setY(k,t!=null?t+.012:Y0[k]);SEAT[k]=P.getY(k);}
    for(let it=0;it<10;it++){let fixed=0;const lift=new Float32Array(P.count);
     for(let t=0;t<I.length;t+=3){const a=I[t],b=I[t+1],c=I[t+2];if(P.getY(a)<-20)continue;let need=0;
      for(let i=0;i<=10;i++)for(let j=0;j<=10-i;j++){const u=i/10,v=j/10,w=1-u-v,x=P.getX(a)*w+P.getX(b)*u+P.getX(c)*v,z=P.getZ(a)*w+P.getZ(b)*u+P.getZ(c)*v,y=P.getY(a)*w+P.getY(b)*u+P.getY(c)*v,tp=top(x,z);
       if(tp!=null&&tp+.009-y>need)need=tp+.009-y;}
      // exato: vértices do terreno que caem dentro do triângulo da estrada e bordas em 24 pontos
      {const ax=P.getX(a),az=P.getZ(a),bx=P.getX(b),bz=P.getZ(b),cx=P.getX(c),cz=P.getZ(c),ay=P.getY(a),by=P.getY(b),cy=P.getY(c),dd=(bz-cz)*(ax-cx)+(cx-bx)*(az-cz);
       if(Math.abs(dd)>1e-9){const seen=new Set(),i0=Math.floor(Math.min(ax,bx,cx)),i1=Math.floor(Math.max(ax,bx,cx)),j0=Math.floor(Math.min(az,bz,cz)),j1=Math.floor(Math.max(az,bz,cz));
        for(let ii=i0;ii<=i1;ii++)for(let jj=j0;jj<=j1;jj++){const l=cell.get(K(ii,jj));if(!l)continue;for(const id of l){if(seen.has(id))continue;seen.add(id);for(const V of TR[id]){const u=((bz-cz)*(V[0]-cx)+(cx-bx)*(V[2]-cz))/dd,v=((cz-az)*(V[0]-cx)+(ax-cx)*(V[2]-cz))/dd,w=1-u-v;if(u<-1e-6||v<-1e-6||w<-1e-6)continue;const t2=top(V[0],V[2]);const yy=ay*u+by*v+cy*w;if(t2!=null&&t2+.009-yy>need)need=t2+.009-yy;}}}
        for(const [p0,p1] of [[a,b],[b,c],[c,a]])for(let k=1;k<24;k++){const f=k/24,x=P.getX(p0)+(P.getX(p1)-P.getX(p0))*f,z=P.getZ(p0)+(P.getZ(p1)-P.getZ(p0))*f,y=P.getY(p0)+(P.getY(p1)-P.getY(p0))*f,tp=top(x,z);if(tp!=null&&tp+.009-y>need)need=tp+.009-y;}}}
      if(need>1e-4){lift[a]=Math.max(lift[a],need);lift[b]=Math.max(lift[b],need);lift[c]=Math.max(lift[c],need);fixed++;}}
     if(!fixed)break;for(let k=0;k<P.count;k++)if(lift[k])P.setY(k,P.getY(k)+lift[k]);}
    // As subidas pontuais (um canto sobe e os vizinhos não) faziam quinas que pegavam luz diferente: pareciam cortes.
    // Cada subida se espalha suave para os vizinhos (só sobe, nunca desce: o terreno continua sem cobrir nada).
    const NCv=7,nb=(k,m)=>m>=0&&m<P.count&&Y0[m]>=-20&&Math.abs(P.getX(k)-P.getX(m))+Math.abs(P.getZ(k)-P.getZ(m))<1.8;
    {let D=new Float32Array(P.count);for(let k=0;k<P.count;k++)D[k]=Y0[k]<-20?0:Math.max(0,P.getY(k)-SEAT[k]);
     for(let pass=0;pass<5;pass++){const D2=D.slice();for(let k=0;k<P.count;k++){if(Y0[k]<-20)continue;const c=k%NCv;let m=D[k];
       if(c>0&&nb(k,k-1))m=Math.max(m,D[k-1]*.68);if(c<NCv-1&&nb(k,k+1))m=Math.max(m,D[k+1]*.68);if(nb(k,k-NCv))m=Math.max(m,D[k-NCv]*.68);if(nb(k,k+NCv))m=Math.max(m,D[k+NCv]*.68);D2[k]=m;}D=D2;}
     for(let k=0;k<P.count;k++)if(Y0[k]>=-20)P.setY(k,SEAT[k]+D[k]);}
    P.needsUpdate=true;rg.computeVertexNormals();rg.computeBoundingSphere();
    // luz da estrada sem quinas: normais alisadas com os vizinhos (a estrada é quase plana)
    {const Nn=rg.attributes.normal;let A=Float32Array.from(Nn.array);
     for(let pass=0;pass<3;pass++){const B=A.slice();for(let k=0;k<P.count;k++){if(Y0[k]<-20)continue;const c=k%NCv;let x=A[k*3],y=A[k*3+1],z=A[k*3+2],n=1;
       const add=m=>{x+=A[m*3];y+=A[m*3+1];z+=A[m*3+2];n++;};if(c>0&&nb(k,k-1))add(k-1);if(c<NCv-1&&nb(k,k+1))add(k+1);if(nb(k,k-NCv))add(k-NCv);if(nb(k,k+NCv))add(k+NCv);
       const l=Math.hypot(x,y,z)||1;B[k*3]=x/l;B[k*3+1]=y/l;B[k*3+2]=z/l;}A=B;}
     Nn.array.set(A);Nn.needsUpdate=true;}
    // altura final da estrada em (x,z): usada pelas pedrinhas para não ficarem embaixo das partes que subiram
    const RC=new Map();for(let t=0;t<I.length;t+=3){const a=I[t],b=I[t+1],c=I[t+2];if(P.getY(a)<-20)continue;
     const i0=Math.floor(Math.min(P.getX(a),P.getX(b),P.getX(c))),i1=Math.floor(Math.max(P.getX(a),P.getX(b),P.getX(c))),j0=Math.floor(Math.min(P.getZ(a),P.getZ(b),P.getZ(c))),j1=Math.floor(Math.max(P.getZ(a),P.getZ(b),P.getZ(c)));
     for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){const k=K(i,j);let l=RC.get(k);if(!l)RC.set(k,l=[]);l.push(t);}}
    const roadAt=(x,z)=>{const l=RC.get(K(Math.floor(x),Math.floor(z)));let best=null;if(l)for(const t of l){const a=I[t],b=I[t+1],c=I[t+2],ax=P.getX(a),az=P.getZ(a),bx=P.getX(b),bz=P.getZ(b),cx=P.getX(c),cz=P.getZ(c),d=(bz-cz)*(ax-cx)+(cx-bx)*(az-cz);if(Math.abs(d)<1e-9)continue;
      const u=((bz-cz)*(x-cx)+(cx-bx)*(z-cz))/d,v=((cz-az)*(x-cx)+(ax-cx)*(z-cz))/d,w=1-u-v;if(u<-1e-6||v<-1e-6||w<-1e-6)continue;const y=P.getY(a)*u+P.getY(b)*v+P.getY(c)*w;if(best==null||y>best)best=y;}
     const tp=top(x,z);return best==null?tp:tp==null?best-.012:Math.max(tp,best-.012);};
    window.arcanoEstradaAltura=roadAt;
    // o personagem pisa na superfície da estrada (onde ela subiu um pouco sobre degraus do terreno, não afunda)
    const onRoad=(x,z)=>{const l=RC.get(K(Math.floor(x),Math.floor(z)));if(!l)return null;let best=null;for(const t of l){const a=I[t],b=I[t+1],c=I[t+2],ax=P.getX(a),az=P.getZ(a),bx=P.getX(b),bz=P.getZ(b),cx=P.getX(c),cz=P.getZ(c),d=(bz-cz)*(ax-cx)+(cx-bx)*(az-cz);if(Math.abs(d)<1e-9)continue;
      const u=((bz-cz)*(x-cx)+(cx-bx)*(z-cz))/d,v=((cz-az)*(x-cx)+(ax-cx)*(z-cz))/d,w=1-u-v;if(u<-1e-6||v<-1e-6||w<-1e-6)continue;const y=P.getY(a)*u+P.getY(b)*v+P.getY(c)*w;if(best==null||y>best)best=y;}return best;};
    if(window.arcanoGroundOverrides&&!window.arcanoEstradaPiso){window.arcanoEstradaPiso=1;window.arcanoGroundOverrides.push((x,z)=>window.arcanoEstradaSob?window.arcanoEstradaSob(x,z):null);}
    window.arcanoEstradaSob=onRoad;
    window.arcanoEstradaTopo=top;window.arcanoEstradaTempo=Math.round(performance.now()-T0);if(window.arcanoCalcada&&window.arcanoCalcada.assentar)window.arcanoCalcada.assentar(roadAt);
    // vigia: se alguma malha de terreno mudar, assenta de novo
    const watch=setInterval(()=>{const s2=ms.map(m=>m.uuid+':'+m.geometry.attributes.position.version).join('|');if(s2!==sig){clearInterval(watch);run();}},2000);setTimeout(()=>clearInterval(watch),60000);};
   setTimeout(run,1500);}
  // ---------- Pedras da calçada em 3D (pedras de verdade, baixas e irregulares) ----------
  {
   // 5 formatos diferentes (seixo redondo, pedra angulosa, laje chata, pedra comprida, cascalho quebrado)
   const mk=(geo,fn)=>{const p=geo.attributes.position;for(let i=0;i<p.count;i++){const v=fn(p.getX(i),p.getY(i),p.getZ(i));p.setXYZ(i,v[0],v[1],v[2]);}geo.computeVertexNormals();return geo;};
   const SHAPES=[
    mk(new T.IcosahedronGeometry(1,1),(x,y,z)=>{const n=1+.12*Math.sin(x*4.1+z*3.3);return [x*n,y<0?y*.2:y*.5,z*n];}),                 // seixo liso
    mk(new T.DodecahedronGeometry(1,0),(x,y,z)=>{const n=1+.2*Math.sin(x*6.7-z*5.3+y*2);return [x*n,y<0?y*.25:y*.7,z*n*.9];}),          // angulosa
    mk(new T.IcosahedronGeometry(1,0),(x,y,z)=>[x*1.15,y<0?y*.12:y*.28,z*.95]),                                                      // laje chata
    mk(new T.IcosahedronGeometry(1,1),(x,y,z)=>{const n=1+.15*Math.sin(z*5+x*2);return [x*1.6*n,y<0?y*.2:y*.45,z*.7*n];}),             // comprida
    mk(new T.OctahedronGeometry(1,0),(x,y,z)=>[x*(1+.3*Math.sign(z)),y<0?y*.2:y*.6,z*(.9-.2*Math.sign(x))])                          // cascalho quebrado
   ];
   const MATS=[new T.MeshStandardMaterial({color:'#fff',roughness:.85}),new T.MeshStandardMaterial({color:'#fff',roughness:.95,flatShading:true})];
   const SHMAT=[0,1,1,0,1];
   // cores variadas: bege, cinza, cinza-azulado, marrom-avermelhado, quase preto, quase branco
   const PAL=[[.09,.14,.66],[.08,.04,.5],[.58,.08,.55],[.03,.28,.36],[.07,.05,.26],[.1,.06,.8],[.6,.04,.4]];
   const PX=[],GRID=new Map(),GC=16,NF=8,rs=(()=>{let a=91731;return()=>{a=(a*16807)%2147483647;return a/2147483647;};})();
   for(const line of lines){
    const pts=line.pts,hw=line.w>2?3.3:2.5;   // v108: a terra vai além da faixa calçada; antes as pedras paravam no meio
    for(let i=0;i<pts.length-1;i++){const a=pts[i],b=pts[i+1],len=Math.hypot(b.x-a.x,b.z-a.z);if(len<1e-3)continue;const tx=(b.x-a.x)/len,tz=(b.z-a.z)/len;
     for(let d=0;d<len;d+=.46){const cx=a.x+tx*d,cz=a.z+tz*d;
      if(bridge&&bridge.center&&Math.abs(cx-bridge.center.x)<bridge.span/2+1&&Math.abs(cz-bridge.center.z)<3)continue;
      if(((streamInfo(cx,cz)||{d:99}).d<STREAM_W+1.2))continue;
      for(let off=-hw;off<=hw;off+=.42){const edge=Math.abs(off)/hw,ma=.5+.5*Math.sin(cx*.83+off*1.3+Math.sin(cz*.61)*2)*Math.sin(cz*.71-off*.9);   // manchas: aqui mais, ali menos; as rodas jogam um pouco mais para os lados
       if(rs()>(.12+.42*ma)*(.8+.45*edge)||(edge>.9&&rs()<.5))continue;
       const x=cx-tz*(off+(rs()-.5)*.4)+tx*(rs()-.5)*.45,z=cz+tx*(off+(rs()-.5)*.4)+tz*(rs()-.5)*.45;
       const sh=Math.floor(rs()*SHAPES.length),u=rs(),size=u<.66?.04+rs()*.035:u<.92?.075+rs()*.035:.11+rs()*.045;   // quase todas pequenas
       const k=Math.floor(x/GC)*65536+Math.floor(z/GC);let l=GRID.get(k);if(!l)GRID.set(k,l=[]);l.push(PX.length/NF);
       PX.push(x,groundAt(x,z)+.008,z,size,rs()*6.283,sh,Math.floor(rs()*PAL.length),rs());}}}
   }
   const P=new Float32Array(PX);const MAXN=mobile?1200:2500,RAD=mobile?30:44;
   const IMS=SHAPES.map((g,i)=>{const m=new T.InstancedMesh(g,MATS[SHMAT[i]],MAXN);m.name='Calçada da estrada · blocos 3D '+i;m.count=0;m.frustumCulled=false;m.receiveShadow=true;m.castShadow=false;scene.add(m);return m;});
   const im=IMS[0];
   const o=new T.Object3D(),col=new T.Color();let lx=1e9,lz=1e9;
   function refill(px,pz){const N=IMS.map(()=>0);const c0=Math.floor((px-RAD)/GC),c1=Math.floor((px+RAD)/GC),r0=Math.floor((pz-RAD)/GC),r1=Math.floor((pz+RAD)/GC);
    for(let i=c0;i<=c1;i++)for(let j=r0;j<=r1;j++){const l=GRID.get(i*65536+j);if(!l)continue;
     for(const q of l){const b=q*NF,x=P[b],z=P[b+2];if((x-px)*(x-px)+(z-pz)*(z-pz)>RAD*RAD)continue;
      const sh=P[b+5],m=IMS[sh];if(N[sh]>=MAXN)continue;
      const sc=P[b+3],t=P[b+7],pc=PAL[P[b+6]];
      o.position.set(x,P[b+1],z);o.rotation.set((t-.5)*.35,P[b+4],(t*7%1-.5)*.35);
      o.scale.set(sc*(.8+t*.5),sc*(.7+(t*13%1)*.7),sc*(.8+(t*29%1)*.5));o.updateMatrix();m.setMatrixAt(N[sh],o.matrix);
      col.setHSL(pc[0]+(t-.5)*.03,pc[1]*(.8+t*.4),pc[2]*(.85+(t*17%1)*.3));m.setColorAt(N[sh],col);N[sh]++;}}
    IMS.forEach((m,i)=>{m.count=N[i];m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true;});}
   setInterval(()=>{const a=window.arcanoWaterV1226,pl=a&&a.getGrassPlayer&&a.getGrassPlayer(),cam=a&&a.getMainCamera&&a.getMainCamera(),p=pl?pl.position:cam&&cam.position;if(!p)return;
    if(Math.hypot(p.x-lx,p.z-lz)>5){lx=p.x;lz=p.z;refill(p.x,p.z);}},300);
   // assenta as pedrinhas na superfície real do terreno (chamado depois que todas as malhas existem)
   let PY0=null;const assentar=top=>{if(!PY0){PY0=new Float32Array(P.length/NF);for(let q=0;q<P.length;q+=NF)PY0[q/NF]=P[q+1];}for(let q=0;q<P.length;q+=NF){const b=PY0[q/NF],t=top(P[q],P[q+2]);P[q+1]=t!=null&&t+.008>b?t+.008:b;}lx=lz=1e9;};
   window.arcanoCalcada={total:P.length/NF,mesh:im,meshes:IMS,refill,assentar};
  }
 }
 // ---------- Pontes de pedra onde as estradas cruzam os afluentes ----------
 {
  const bridgeMat=new T.MeshStandardMaterial({color:'#c9c0b0',roughness:1});
  const darkMat=new T.MeshStandardMaterial({color:'#8d857a',roughness:1});
  const H=window.arcanoIslandHeight,list=[];
  for(const line of roads){
   const P=[];
   for(let i=0;i<line.length-1;i++){const a=line[i],b=line[i+1],L=Math.hypot(b.x-a.x,b.z-a.z),k=Math.max(1,Math.ceil(L/.5));for(let j=0;j<k;j++)P.push({x:a.x+(b.x-a.x)*j/k,z:a.z+(b.z-a.z)*j/k});}
   let s=-1;
   for(let i=0;i<=P.length;i++){
    const wet=i<P.length&&outsideDist(P[i].x,P[i].z)>2&&((streamInfo(P[i].x,P[i].z)||{d:99}).d<STREAM_W+1.2);
    if(wet&&s<0)s=i;
    if(!wet&&s>=0){const a=P[Math.max(0,s-4)],b=P[Math.min(P.length-1,i+3)];list.push({a,b});s=-1;}
   }
  }
  const grp=new T.Group();
  for(const br of list){
   const dx=br.b.x-br.a.x,dz=br.b.z-br.a.z,L=Math.hypot(dx,dz),tx=dx/L,tz=dz/L,ang=Math.atan2(tx,tz);
   const y0=H(br.a.x,br.a.z),y1=H(br.b.x,br.b.z),RISE=.55+L*.03,HW=2.1;
   const deck=t=>y0+(y1-y0)*t+.12+RISE*Math.sin(Math.PI*clamp(t,0,1));
   const N=Math.ceil(L/.6);
   for(let i=0;i<N;i++){
    const t0=i/N,t1=(i+1)/N,tm=(t0+t1)/2,ya=deck(t0),yb=deck(t1),seg=Math.hypot(L/N,yb-ya);
    const cx=br.a.x+tx*L*tm,cz=br.a.z+tz*L*tm,ym=(ya+yb)/2,tilt=Math.atan2(yb-ya,L/N);
    const add=(w,h,d,m,ox,oy)=>{const b=new T.Mesh(new T.BoxGeometry(w,h,d),m);b.position.set(cx+tz*ox,ym+oy,cz-tx*ox);b.rotation.set(0,ang,0);b.rotateX(-tilt);b.castShadow=true;b.receiveShadow=true;grp.add(b);};
    add(HW*2,.35,seg+.02,bridgeMat,0,-.17);                        // tabuleiro
    for(const sd of [-1,1]){add(.4,.75,seg+.02,bridgeMat,sd*(HW-.2),.3);add(.5,.12,seg+.04,darkMat,sd*(HW-.2),.72);}
    // Arco por baixo (volume de pedra até perto da água).
    const under=Math.max(.3,ym-(Math.min(y0,y1)-.6));
    if(tm>.12&&tm<.88)add(HW*2-.2,.3,seg,darkMat,0,-.45);
    else add(HW*2,under,seg,darkMat,0,-.35-under/2);
   }
   // Pilaretes com lanterna nas cabeceiras.
   for(const t of [0,1])for(const sd of [-1,1]){
    const x=br.a.x+tx*L*t+tz*sd*(HW-.2),z=br.a.z+tz*L*t-tx*sd*(HW-.2),y=deck(t);
    const p=new T.Mesh(new T.BoxGeometry(.6,1.3,.6),bridgeMat);p.position.set(x,y+.55,z);p.castShadow=true;grp.add(p);
    const c=new T.Mesh(new T.BoxGeometry(.75,.14,.75),darkMat);c.position.set(x,y+1.25,z);grp.add(c);
   }
   // Piso para andar e parapeitos que não deixam cair (quem nada por baixo passa).
   const loc=(x,z)=>{const wx=x-br.a.x,wz=z-br.a.z;return {t:(wx*tx+wz*tz)/L,s:wx*tz-wz*tx};};
   if(window.arcanoGroundOverrides)window.arcanoGroundOverrides.push((x,z)=>{const q=loc(x,z);return (q.t>=0&&q.t<=1&&Math.abs(q.s)<HW-.35)?deck(q.t):null;});
   if(window.arcanoObstacles)for(const sd of [-1,1]){const t=.5,cx=br.a.x+tx*L*t+tz*sd*(HW-.2),cz=br.a.z+tz*L*t-tx*sd*(HW-.2);
    window.arcanoObstacles.addBox({x:cx,z:cz,hw:.2,hd:L/2,rot:ang,ymin:Math.min(y0,y1)-.4,ymax:deck(.5)+2});}
  }
  // Junta tudo por material (poucas chamadas de desenho).
  grp.updateMatrixWorld(true);
  const byMat=new Map();grp.traverse(o=>{if(!o.isMesh)return;const g=o.geometry.clone().applyMatrix4(o.matrixWorld).toNonIndexed();if(!byMat.has(o.material))byMat.set(o.material,[]);byMat.get(o.material).push(g);});
  for(const [m,gs] of byMat){let n=0;for(const g of gs)n+=g.attributes.position.count;const P=new Float32Array(n*3),Nn=new Float32Array(n*3);let o=0;for(const g of gs){P.set(g.attributes.position.array,o*3);Nn.set(g.attributes.normal.array,o*3);o+=g.attributes.position.count;}
   const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(P,3));geo.setAttribute('normal',new T.BufferAttribute(Nn,3));
   const mesh=new T.Mesh(geo,m);mesh.name='Pontes de pedra dos afluentes';mesh.castShadow=true;mesh.receiveShadow=true;scene.add(mesh);}
  window.arcanoStreamBridges=list;
 }
 // ---------- Local do castelo + núcleo de energia ----------
 {
  const y=window.arcanoIslandHeight(C.x,C.z);
  const bg=new T.CylinderGeometry(CASTLE_R-6,CASTLE_R-3,3,48,2);{const p=bg.attributes.position,n=bg.attributes.normal,u=bg.attributes.uv;for(let i=0;i<p.count;i++){if(Math.abs(n.getY(i))>.7)u.setXY(i,p.getX(i)/3.2,p.getZ(i)/3.2);else u.setXY(i,(Math.atan2(p.getZ(i),p.getX(i))+Math.PI)*(CASTLE_R-4.5)/3.2,p.getY(i)/3.2);}}
  const base=new T.Mesh(bg,stone);
  base.position.set(C.x,y-1.2,C.z);base.receiveShadow=true;base.castShadow=true;
  base.name='Pedra da fundação do castelo';scene.add(base);
  // O topo da fundação é piso (o personagem sobe nele em vez de atravessar).
  const topY=y+.3;
  if(window.arcanoGroundOverrides)window.arcanoGroundOverrides.push((px,pz)=>Math.hypot(px-C.x,pz-C.z)<CASTLE_R-5.6?topY:null);
  // O castelo (com o núcleo de energia no alto da torre central) é montado em castelo-anime.js.
  window.arcanoCastleSite={x:C.x,z:C.z,y:topY,radius:CASTLE_R-6};
 }

 // ---------- Floresta em volta da cidade (árvores originais instanciadas) ----------
 function buildForest(){
  const anchors=(api.forestInstances||[]).filter(a=>(a.type==='tree'||a.type==='pine')&&a.obj&&a.obj.scale.x>.01);
  // Espera a floresta original terminar de carregar (mais modelos = mais variedade).
  // v108: antes bastavam 2,5 s sem modelo novo para plantar; com internet lenta só um tinha chegado e a mata inteira saía igual.
  // Agora espera a lista toda (ou 45 s), e as árvores feitas no próprio jogo (sem download) entram sempre na mistura.
  const fm=window.arcanoFloraModelos;buildForest.t0=buildForest.t0||performance.now();
  const calma=anchors.length===buildForest.last,velho=performance.now()-buildForest.t0>45000;buildForest.last=anchors.length;
  if(!velho&&(fm?!fm.fim:!(anchors.length>=20&&calma))){setTimeout(buildForest,1500);return;}
  const byModel=new Map();
  // Evita copiar uma árvore que está translúcida na frente da câmera (material temporário).
  const faded=a=>{let f=false;a.obj.traverse(o=>{if(o.isMesh){const l=Array.isArray(o.material)?o.material:[o.material];if(l.some(m=>m&&m.transparent&&m.depthWrite===false))f=true;}});return f;};
  for(const a of anchors)if(!byModel.has(a.modelName)&&!faded(a))byModel.set(a.modelName,a);
  const templates=[];
  const inv=new T.Matrix4();
  const tb=new T.Box3(),ts=new T.Vector3();
  for(const a of byModel.values()){
   // Copia a árvore em pé: zera a inclinação do vento naquele instante.
   const rx=a.obj.rotation.x,rz=a.obj.rotation.z;a.obj.rotation.x=0;a.obj.rotation.z=0;
   a.obj.updateMatrixWorld(true);
   tb.setFromObject(a.obj);tb.getSize(ts);
   const lying=ts.y<Math.max(ts.x,ts.z)*.9;
   inv.makeTranslation(-a.x,-(a.contactY??a.y),-a.z);
   const parts=[];
   a.obj.traverse(o=>{if(o.isMesh&&!o.isInstancedMesh&&o.visible!==false)parts.push({geometry:o.geometry,material:o.material,rel:inv.clone().multiply(o.matrixWorld)});});
   a.obj.rotation.x=rx;a.obj.rotation.z=rz;a.obj.updateMatrixWorld(true);
   if(parts.length&&!lying)templates.push({name:a.modelName,pine:a.type==='pine',parts,h:ts.y,w:Math.max(ts.x,ts.z)});
  }
  const ORGMAP={BirchTree_1:'betula',CommonTree_1:'carvalho',CommonTree_3:'bordo'},AT0=window.arcanoTrees&&window.arcanoTrees.instPool?window.arcanoTrees.varia:null;
  if(AT0){for(let i=templates.length-1;i>=0;i--)if(ORGMAP[templates[i].name])templates.splice(i,1);
   for(const ty in AT0){ORGMAP['jogo:'+ty]=ty;const h=AT0[ty][0]*1.15;templates.push({name:'jogo:'+ty,pine:false,parts:[],h,w:h*.8,peso:{carvalho:1.25,frondosa:1.05,redonda:.9,dourada:.93,outono:.93}[ty]||1});}}
  if(!templates.length){setTimeout(buildForest,2500);return;}
  // sorteio com memória: a espécie nova é a que está mais longe das árvores iguais já plantadas em volta
  const perto=new Map(),CEL=9,escolhe=(x,z)=>{const ci=Math.floor(x/CEL),cj=Math.floor(z/CEL),D=templates.map(()=>400);
    for(let i=ci-2;i<=ci+2;i++)for(let j=cj-2;j<=cj+2;j++){const l=perto.get(i*4096+j);if(l)for(const q of l){const d=(q.x-x)**2+(q.z-z)**2;if(d<D[q.t])D[q.t]=d;}}
    let b=0,bn=-1;for(let t=0;t<templates.length;t++){const n=Math.sqrt(D[t])*(.55+rnd()*.9)*(templates[t].peso||1);if(n>bn){bn=n;b=t;}}
    const k=ci*4096+cj;let l=perto.get(k);if(!l)perto.set(k,l=[]);l.push({x,z,t:b});return b;};
  // Floresta DENSA em todo o anel entre a cidade e a borda: grade com sorteio
  // (uma árvore a cada ~5,5 m), só pequenas clareiras, longe de estradas,
  // água, vila e porto.
  const SP=mobile?7:5.5,spots=[];
  const ok=(x,z)=>{
   const d=Math.hypot(x-C.x,z-C.z);
   if(d<CITY_R+14||d>R-16)return false;
   if(outsideDist(x,z)<6)return false;
   if(roadDist(x,z)<5)return false;
   {const q=portUV(x,z);if(q.u>PLAZA.u0-8&&Math.abs(q.v)<PLAZA.hw+8)return false;}
   if(z>INNER.z1-4&&Math.abs(x-river.center(z))<half(z)+7)return false;
   {const si=streamInfo(x,z);if(si&&si.d<si.w+(STREAMS[si.sid].south?7:5))return false;}
   if(lagoonE(x,z)<1.45)return false;
   if(villageNear(x,z,3))return false;
   // Clareiras das vilas da floresta (vilas-mundo.js): sem árvores nas vilas e ao longo das estradas delas.
   {const cl=window.arcanoClearings;if(cl)for(let i=0;i<cl.length;i++){const q=cl[i];if(q.x1!=null){const dx=q.x2-q.x1,dz=q.z2-q.z1,l2=dx*dx+dz*dz||1;let t=((x-q.x1)*dx+(z-q.z1)*dz)/l2;t=Math.max(0,Math.min(1,t));if(Math.hypot(x-q.x1-dx*t,z-q.z1-dz*t)<q.r)return false;}else if(Math.hypot(x-q.x,z-q.z)<q.r)return false;}}
   if(lakeE(x,z)<1+7/LAKE.rz||(z<INNER.z0+2&&z>LAKE.z&&Math.abs(x-river.center(z))<half(z)+7))return false;
   return true;
  };
  for(let gz=C.z-R;gz<C.z+R;gz+=SP)for(let gx=C.x-R;gx<C.x+R;gx+=SP){
   const x=gx+(rnd()-.5)*SP*.85,z=gz+(rnd()-.5)*SP*.85;
   if(!ok(x,z))continue;
   // Poucas clareiras pequenas (o resto é mata fechada).
   const dens=Math.sin(x*.031+z*.017)*.5+Math.sin(x*.057-z*.043+2.)*.3+Math.sin(x*.09+z*.08)*.2;
   if(dens<-.62||rnd()<.06)continue;
   const y=window.arcanoIslandHeight(x,z),yx=window.arcanoIslandHeight(x+2,z),yz=window.arcanoIslandHeight(x,z+2);
   if(Math.hypot(yx-y,yz-y)>1.25)continue;
   spots.push({x,y,z,rot:rnd()*Math.PI*2,s:.74+rnd()*.62,t:escolhe(x,z)});
  }
  // Árvores em volta da nascente (modelos originais).
  for(let k=0;k<26;k++){
   const a=k/26*Math.PI*2+rnd()*.2,r=8+rnd()*14,x=stream.spring.x+Math.cos(a)*r,z=stream.spring.z+Math.sin(a)*r;
   const si=streamInfo(x,z);if(si&&si.d<STREAM_W+3)continue;
   if(villageNear(x,z,3)||roadDist(x,z)<5)continue;
   if(spots.some(s=>Math.hypot(s.x-x,s.z-z)<3))continue;
   spots.push({x,y:window.arcanoIslandHeight(x,z),z,rot:rnd()*Math.PI*2,s:.85+rnd()*.4,t:escolhe(x,z)});
  }
  if(window.arcanoObstacles)for(const s of spots)window.arcanoObstacles.addCircle(s.x,s.z,.42*s.s+.05); // tronco
  // ---------- Nível de detalhe ----------
  // Perto do personagem: os modelos originais. Longe: árvore leve no mesmo
  // formato e cor (uma chamada de desenho para milhares). Troca ao andar.
  // Níveis de detalhe: SEMPRE a mesma árvore. Perto: modelo completo; longe: versão simplificada do próprio modelo
  // (mesma silhueta, cores e materiais). As trocas acontecem longe do personagem, quase imperceptíveis.
  const NEAR=mobile?55:115;                       // modelos originais completos
  const ORGR=mobile?26:50,ORGR2=mobile?80:170;    // orgânicas: completa / meia distância / longe
  const group=new T.Group();group.name='Floresta da Ilha Central';
  const M=new T.Matrix4(),Q=new T.Quaternion(),E=new T.Euler(),P=new T.Vector3(),S=new T.Vector3();
  const perT=templates.map(()=>0);for(const s of spots)perT[s.t]++;
  const isOrg=t=>!!(ORGMAP[templates[t].name]&&window.arcanoTrees&&window.arcanoTrees.instPool);
  const nearMeshes=templates.map((tpl,t)=>isOrg(t)?[]:tpl.parts.map(part=>{
   const cap=Math.max(1,Math.min(perT[t],mobile?220:700));
   const im=new T.InstancedMesh(part.geometry,part.material,cap);im.name='Árvore da ilha · '+tpl.name;
   im.count=0;im.castShadow=false;im.receiveShadow=false;im.frustumCulled=false;group.add(im);return {im,part,cap};
  }));
  // Simplificação por agrupamento de vértices (mantém normais por face, uv e cor): poucos triângulos, mesmo formato.
  function lodGeo(geo,rel,target){
   let g=geo.index?geo.toNonIndexed():geo.clone();g.applyMatrix4(rel);g.computeBoundingBox();const sz=new T.Vector3();g.boundingBox.getSize(sz);
   const pos=g.attributes.position,nor=g.attributes.normal,uv=g.attributes.uv,col=g.attributes.color,mx=Math.max(sz.x,sz.y,sz.z)||1;let best=null;
   for(let div=20;div>=3;div--){const cell=mx/div,map=new Map(),PS=[],NS=[],US=[],CS=[],CN=[],idx=[];
    const vid=i=>{const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);let k=Math.round(x/cell)+','+Math.round(y/cell)+','+Math.round(z/cell);
     
     let id=map.get(k);if(id===undefined){id=CN.length;map.set(k,id);CN.push(0);PS.push(0,0,0);NS.push(0,0,0);if(uv)US.push(uv.getX(i),uv.getY(i));if(col)CS.push(col.getX(i),col.getY(i),col.getZ(i));}
     CN[id]++;PS[id*3]+=x;PS[id*3+1]+=y;PS[id*3+2]+=z;if(nor){NS[id*3]+=nor.getX(i);NS[id*3+1]+=nor.getY(i);NS[id*3+2]+=nor.getZ(i);}return id;};
    const grs=g.groups.length?g.groups:[{start:0,count:pos.count,materialIndex:0}],GR=[];for(const gr of grs){const st=idx.length,seen=new Set();for(let i=gr.start;i<Math.min(pos.count,gr.start+gr.count);i+=3){const A=vid(i),B=vid(i+1),C2=vid(i+2);if(A===B||B===C2||A===C2)continue;const key=[A,B,C2].sort((p,q)=>p-q).join(",");if(seen.has(key))continue;seen.add(key);idx.push(A,B,C2);}GR.push([st,idx.length-st,gr.materialIndex]);}
    for(let k=0;k<CN.length;k++){PS[k*3]/=CN[k];PS[k*3+1]/=CN[k];PS[k*3+2]/=CN[k];const l=Math.hypot(NS[k*3],NS[k*3+1],NS[k*3+2])||1;NS[k*3]/=l;NS[k*3+1]/=l;NS[k*3+2]/=l;}
    const out=new T.BufferGeometry();out.setAttribute('position',new T.Float32BufferAttribute(PS,3));if(nor)out.setAttribute('normal',new T.Float32BufferAttribute(NS,3));else out.computeVertexNormals();
    if(uv)out.setAttribute('uv',new T.Float32BufferAttribute(US,2));if(col)out.setAttribute('color',new T.Float32BufferAttribute(CS,col.itemSize===4?3:3));out.setIndex(idx);if(g.groups.length)for(const q of GR)out.addGroup(q[0],q[1],q[2]);
    best=out;if(idx.length/3<=target)break;}
   {const fl=best.toNonIndexed();fl.computeVertexNormals();best.dispose();best=fl;} // faces retas, como o modelo low-poly original
   g.dispose();return best;}
  const farMeshes=templates.map((tpl,t)=>isOrg(t)?[]:tpl.parts.map(part=>{
   const geo=lodGeo(part.geometry,part.rel,tpl.parts.length>1?220:380);
   const im=new T.InstancedMesh(geo,part.material,Math.max(1,perT[t]));im.name='Floresta distante · '+tpl.name+' (mesmo modelo, simplificado)';
   im.count=0;im.castShadow=false;im.receiveShadow=false;im.frustumCulled=false;group.add(im);return im;}));
  let lastX=1e9,lastZ=1e9,orgPool=null,orgMid=null,orgFar=null;
  // v107: longe, a árvore vira uma imagem dela mesma (arvores-longe.js). Os modelos entram uma vez; as listas, a cada refeita.
  const LG=window.arcanoLonge;let lgOk=false;
  function prontoLonge(){if(!LG||!LG.ligado)return false;if(!lgOk&&window.arcanoTrees&&window.arcanoTrees.make){lgOk=true;
    const VAR=window.arcanoTrees.varia,mods=[];
    templates.forEach((tpl,t)=>{if(!isOrg(t))mods.push({k:'t'+t,partes:tpl.parts.map(p=>({geometry:p.geometry,material:p.material,rel:p.rel})),h:tpl.h,w:tpl.w});});
    for(const ty in VAR)for(let v=0;v<VAR[ty].length;v++){const g=window.arcanoTrees.make(ty,{h:VAR[ty][v],seed:1000+v*37+ty.length*11,density:.4,lod:1,shadows:false});g.updateMatrixWorld(true);const partes=[];g.traverse(m=>{if(m.isMesh)partes.push({geometry:m.geometry,material:m.material,rel:m.matrixWorld.clone()});});mods.push({k:ty+v,partes});}
    LG.prepara(api,mods,()=>{lastX=1e9;});}
   return LG.pronto;}
  function rebuild(px,pz){
   lastX=px;lastZ=pz;const usa=prontoLonge(),camY=api.getMainCamera?api.getMainCamera().position.y:0;if(usa)LG.comeca();
   const vaiImagem=(k,s,d,rot,esc)=>usa&&d>LG.distancia(k,esc)&&(camY-s.y)/d<.34&&LG.poe(k,s.x,s.y,s.z,rot,esc);
   const nearCount=templates.map(()=>0),farCount=templates.map(()=>0);
   if(!orgPool&&window.arcanoTrees&&window.arcanoTrees.instPool){
    orgPool=window.arcanoTrees.pool(scene,mobile,{cap:mobile?10:36});
    orgMid=window.arcanoTrees.instPool(scene,{lod:1,cap:mobile?90:320,name:'Árvores orgânicas (meia distância, mesma árvore)'});
    orgFar=window.arcanoTrees.instPool(scene,{lod:2,cap:mobile?500:900,name:'Árvores orgânicas (longe, mesma árvore)'});}
   if(orgPool){const near=[],mid=[],far=[];
    for(const s of spots){const nm=ORGMAP[templates[s.t].name];if(!nm)continue;const d=Math.hypot(s.x-px,s.z-pz);
     const q={x:s.x,y:s.y,z:s.z,rot:s.rot,type:nm,k:Math.floor(Math.abs(Math.sin(s.x*12.9+s.z*78.2))*997)%window.arcanoTrees.varia[nm].length,sc:.84+(s.s-.74)*.62,d};
     if(d>=ORGR2&&vaiImagem(nm+q.k,s,d,s.rot,q.sc))continue;
     (d<ORGR?near:d<ORGR2?mid:far).push(q);}
    near.sort((a,b)=>a.d-b.d);mid.push(...near.splice(orgPool.cap));
    orgPool.update(near);orgMid.update(mid);orgFar.update(far);}
   for(const s of spots){
    const t=s.t;if(isOrg(t))continue;
    const d=Math.hypot(s.x-px,s.z-pz);
    if(d<NEAR&&nearCount[t]<nearMeshes[t][0].cap){
     const k=nearCount[t]++;
     for(const nm of nearMeshes[t]){M.compose(P.set(s.x,s.y-.08,s.z),Q.setFromEuler(E.set(0,s.rot,0)),S.setScalar(s.s)).multiply(nm.part.rel);nm.im.setMatrixAt(k,M);}
     continue;
    }
    if(vaiImagem('t'+t,s,d,s.rot,s.s))continue;
    const k=farCount[t]++;M.compose(P.set(s.x,s.y-.08,s.z),Q.setFromEuler(E.set(0,s.rot,0)),S.setScalar(s.s));
    for(const im of farMeshes[t])im.setMatrixAt(k,M);
   }
   nearMeshes.forEach((parts,t)=>parts.forEach(nm=>{nm.im.count=nearCount[t];nm.im.instanceMatrix.needsUpdate=true;}));
   farMeshes.forEach((parts,t)=>parts.forEach(im=>{im.count=farCount[t];im.instanceMatrix.needsUpdate=true;}));if(usa)LG.termina();
  }
  function where(){const p=api.getGrassPlayer&&api.getGrassPlayer();if(p)return p.position;const c=api.getMainCamera&&api.getMainCamera();return c?c.position:null;}
  {const w=where();rebuild(w?w.x:0,w?w.z:0);}
  let camA=1e9;setInterval(()=>{const w=where(),cy=api.getMainCamera?api.getMainCamera().position.y:0;if(w&&(Math.hypot(w.x-lastX,w.z-lastZ)>8||Math.abs(cy-camA)>6)){camA=cy;rebuild(w.x,w.z);}},300);
  scene.add(group);
  window.arcanoIsland.forest={group,count:spots.length,templates:templates.length,names:templates.map(t=>t.name),dims:templates.map(t=>({h:t.h,w:t.w,pine:!!t.pine})),spots};
 }
 window.arcanoBracos={branches:SOUTH,lagoon:LAGOON};
 window.arcanoIsland={center:C,radius:R,cityRadius:CITY_R,castleRadius:CASTLE_R,height:window.arcanoIslandHeight,land,roads,lake:LAKE,port:PORT,portSite:{angle:PA,u:PU,v:PV,plaza:PLAZA,y:PORT_Y,uvOf:portUV,at:portXZ},inner:INNER,village:VILLAGE,streams:STREAMS};
 // Água fora da área detalhada (rio até a borda, canal e lago): nível e profundidade.
 // Usado para nadar, mergulhar e fazer ondulações também nessas águas.
 window.arcanoFlowAt=(x,z)=>{
  const P=window.arcanoRiverProfile;
  if(x>INNER.x0&&x<INNER.x1&&z>INNER.z0&&z<INNER.z1){if(!P)return [0,0];const g=Math.abs((P.levelAt(z+.25)-P.levelAt(z-.25))/.5),hw=typeof P.halfWidth==='function'?P.halfWidth(z):P.halfWidth;
   if(Math.abs(x-P.center(z))>hw+.5)return [0,0];const sp=clamp(.26+g*3.6,.3,1.25)*Math.pow(clamp(half(INNER.z1)/hw,.45,2.2),.5),t=(P.center(z+.25)-P.center(z-.25))/.5,n=Math.hypot(t,1);return [sp*t/n,sp/n];}
  if(z>INNER.z1&&inMainRiver(x,z,.3)){const t=(river.center(z+.25)-river.center(z-.25))/.5,n=Math.hypot(t,1),sp=flowSpeed(Math.abs(river.levelAt(z-.5)-river.levelAt(z+.5)),half(z)/half(INNER.z1));return [sp*t/n,sp/n];}
  {const LG=window.arcanoLagoGrande;if(LG&&LG.inside(x,z,2))return [0,0];}
  if(lagoonE(x,z)<1.05)return [0,0];
  {const si=streamInfo(x,z);if(si&&STREAMS[si.sid].south&&si.d<si.w+.5)return [si.tx*si.speed,si.tz*si.speed];}
  {const w=pondWater(x,z);if(w)return [w.fx,w.fz];}
  return [0,0];
 };
 window.arcanoOuterWater=(x,z)=>{
  let level=null;
  if(z>INNER.z1&&Math.abs(x-river.center(z))<half(z)+.2)level=river.levelAt(z);
  else{const LG=window.arcanoLagoGrande;if(LG&&LG.inside(x,z,15))level=LG.level;else{const w=pondWater(x,z);if(w)level=w.level;}}
  if(level==null&&z>INNER.z1-2){if(lagoonE(x,z)<1.05)level=LAGOON.y;else{const si=streamInfo(x,z);if(si&&STREAMS[si.sid].south&&si.d<si.w+.3)level=joinLevel(x,z,si.level);}}
  if(level==null)return null;
  const depth=level-window.arcanoIslandHeight(x,z);
  return depth>0?{level,depth}:null;
 };
 buildForest();

 // ---------- Câmera, sombras e névoa para o mundo grande ----------
 const light=(()=>{let l=null;scene.traverse(o=>{if(!l&&o.isDirectionalLight&&o.castShadow)l=o;});return l;})();
 let sunVec=null;const focus=new T.Vector3();
 function frame(){
  requestAnimationFrame(frame);
  const cam=api.getMainCamera&&api.getMainCamera();
  if(cam&&cam.far<700){cam.far=700;cam.updateProjectionMatrix();}
  if(!light)return;
  // A sombra do sol acompanha o personagem (antes só existia perto do centro).
  sunVec=light.userData.sunVec||null;
  const player=api.getGrassPlayer&&api.getGrassPlayer();
  const src=player?player.position:(cam?cam.position:null);
  if(!src||!sunVec)return;
  const fx=Math.round(src.x/6)*6,fz=Math.round(src.z/6)*6,fy=Math.round(src.y/6)*6;
  focus.set(fx,fy,fz);
  light.target.position.copy(focus);light.target.updateMatrixWorld();
  light.position.copy(focus).add(sunVec);
 }
 requestAnimationFrame(frame);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',install);else install();
})();
