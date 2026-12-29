/* Seis vilas espalhadas pela floresta da ilha, cada uma num estilo diferente, e acampamentos soltos.
   - As clareiras são registradas ANTES da floresta ser plantada (ilha-central.js lê window.arcanoClearings).
   - Em cada vila as casas NÃO ficam em fileiras: são sorteadas ao longo das estradas, com recuos,
     giros e tamanhos diferentes, cada uma de frente para a estrada mais próxima.
   - Estradas de vários tipos (paralelepípedo, lajes de pedra, terra, barro com poças, cascalho, tábuas),
     curvas, com ramais e caminhos até as portas; grades de madeira só em trechos.
   - Os acampamentos (tendas, fogueira acesa ou apagada) ficam espalhados pelo mapa, fora das vilas.
   Sistema local da vila: x = estrada principal (aponta para o castelo), z = perpendicular. */
(function(){
'use strict';
const T=window.THREE;
if(!T)return;
const PI=Math.PI;
const CASTLE={x:0,z:-230},STOP=150;
const SITES=[
 {id:'moinho',nome:'Vila do Moinho',x:-252,z:-293,fence:'rail'},
 {id:'lenhadores',nome:'Vila dos Lenhadores',x:-166,z:-367,fence:'log'},
 {id:'mediterranea',nome:'Vila Branca',x:-102,z:-464,fence:'wall'},
 {id:'nordica',nome:'Vila do Norte',x:-22,z:-544,fence:'picket'},
 {id:'oriental',nome:'Vila das Cerejeiras',x:181,z:-450,fence:'bamboo'},
 {id:'cogumelos',nome:'Vila dos Cogumelos',x:318,z:-269,fence:'cute'}
];
// tipos de estrada por vila: praça, principal, travessa, ramais, caminhos das portas, ligação ao castelo.
// Site v67: um piso só por vila (antes eram 4 a 6 — terra, lama, cascalho, pedra, laje e tábua na mesma vila — e o chão
// ficava uma colcha de retalhos). Só muda a textura de cada trecho; a geometria e o sorteio das vilas são os mesmos.
const PISO=t=>({plaza:t,main:t,cross:t,branch:t,stub:t,conn:t});
const ROADS={
 moinho:PISO('cobble'),
 lenhadores:PISO('plank'),
 mediterranea:PISO('flag'),
 nordica:PISO('cobble'),
 oriental:PISO('flag'),
 cogumelos:PISO('cobble')
};
// acampamentos: pontos planos escolhidos longe das vilas, estradas, porto e rios; aceso/apagado alternados
const CAMPS=[[-198,-446],[66,-403],[-306,-205],[167,-291],[134,-357],[288,-473],[239,-349],[131,-536],[40,-602],[-50,-401],[-317,-439],[-372,-285],[220,-538],[-265,-498]]
 .map(([x,z],i)=>({x,z,rot:i*1.37+.4,lit:i%2===0,kind:['a','teepee','lean'][i%3],mat:i%4}));

for(const s of SITES){const dx=CASTLE.x-s.x,dz=CASTLE.z-s.z,L=Math.hypot(dx,dz);s.rot=Math.atan2(-dz/L,dx/L);s.dist=L;s.conn=Math.min(Math.max(40,L-STOP),150);}

/* ---------- Clareiras na floresta ---------- */
const CLEAR=window.arcanoClearings=window.arcanoClearings||[];
for(const s of SITES){
 const c=Math.cos(s.rot),sn=Math.sin(s.rot),W=(lx,lz)=>({x:s.x+lx*c+lz*sn,z:s.z-lx*sn+lz*c});
 CLEAR.push({x:s.x,z:s.z,r:54});
 const a=W(-52,0),b=W(s.conn,0);CLEAR.push({x1:a.x,z1:a.z,x2:b.x,z2:b.z,r:7});
 const p=W(0,-30),q=W(0,30);CLEAR.push({x1:p.x,z1:p.z,x2:q.x,z2:q.z,r:7});
}
for(const c of CAMPS)CLEAR.push({x:c.x,z:c.z,r:11});
window.arcanoVilas=SITES;window.arcanoAcampamentos=CAMPS;

// Sem grama nas vilas: grade espacial (antes cada tufo de grama testava TODOS os círculos — 13% da CPU ao plantar grama)
const NG=[];let ngGrid=null,ngLen=-1;const NGC=16;
function ngBuild(){ngGrid=new Map();ngLen=NG.length;for(const n of NG){const r=n[2];for(let i=Math.floor((n[0]-r)/NGC);i<=Math.floor((n[0]+r)/NGC);i++)for(let j=Math.floor((n[1]-r)/NGC);j<=Math.floor((n[1]+r)/NGC);j++){const k=i*65536+j;let l=ngGrid.get(k);if(!l)ngGrid.set(k,l=[]);l.push(n);}}}
(window.arcanoNoGrass=window.arcanoNoGrass||[]).push(Object.assign((x,z)=>{if(ngLen!==NG.length)ngBuild();const l=ngGrid.get(Math.floor(x/NGC)*65536+Math.floor(z/NGC));if(!l)return false;for(let i=0;i<l.length;i++){const n=l[i];if(Math.hypot(x-n[0],z-n[1])<n[2])return true;}return false;},{vila:true}));   // vila: sem capim alto em volta das casas, mas o quintal tem grama baixa (grama-baixa.js)

/* ---------- Geometria 2D para o sorteio das casas ---------- */
const segPt=(px,pz,a,b)=>{const dx=b.x-a.x,dz=b.z-a.z,l=dx*dx+dz*dz||1;let t=((px-a.x)*dx+(pz-a.z)*dz)/l;t=Math.max(0,Math.min(1,t));return {x:a.x+dx*t,z:a.z+dz*t};};
function nearestOnRoads(px,pz,roads){let best=null;for(const r of roads)for(let i=1;i<r.length;i++){const q=segPt(px,pz,r[i-1],r[i]),d=Math.hypot(px-q.x,pz-q.z);if(!best||d<best.d)best={d,x:q.x,z:q.z};}return best;}
const corners=(cx,cz,w,d,ry)=>{const c=Math.cos(ry),s=Math.sin(ry),out=[];for(const [i,j] of [[-1,-1],[1,-1],[1,1],[-1,1],[0,-1],[1,0],[0,1],[-1,0]]){const ox=i*w/2,oz=j*d/2;out.push({x:cx+ox*c+oz*s,z:cz-ox*s+oz*c});}return out;};
// SAT entre dois retângulos girados, com folga
function obbHit(a,b,m){
 const ax=[[Math.cos(a.ry),-Math.sin(a.ry)],[Math.sin(a.ry),Math.cos(a.ry)]],bx=[[Math.cos(b.ry),-Math.sin(b.ry)],[Math.sin(b.ry),Math.cos(b.ry)]];
 const dx=b.cx-a.cx,dz=b.cz-a.cz;
 for(const ax2 of [...ax,...bx]){
  const proj=(o,half)=>Math.abs(ax2[0]*o[0][0]+ax2[1]*o[0][1])*half[0]+Math.abs(ax2[0]*o[1][0]+ax2[1]*o[1][1])*half[1];
  const ra=proj(ax,[a.w/2+m/2,a.d/2+m/2]),rb=proj(bx,[b.w/2+m/2,b.d/2+m/2]),dist=Math.abs(dx*ax2[0]+dz*ax2[1]);
  if(dist>ra+rb)return false;}
 return true;
}
const mkRng=seed=>{let s=(seed>>>0)||1;return()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;};};

function install(){
 const api=window.arcanoWaterV1226,VM=window.__vm,O=window.arcanoObstacles,H=window.arcanoIslandHeight;
 if(!api||!api.scene||!H||!O||!window.arcanoIsland||!VM||!VM.KIT||!VM.campfire||!window.arcanoCasas){setTimeout(install,400);return;}
 const scene=api.scene,KITS=VM.KIT;
 const M=VM.mats=VM.makeMats();
 const tx=VM.TEX,sp={
  flame:new T.SpriteMaterial({map:tx.flame(),transparent:true,blending:T.AdditiveBlending,depthWrite:false,fog:false,toneMapped:false}),
  glow:new T.SpriteMaterial({map:tx.glow(),transparent:true,blending:T.AdditiveBlending,depthWrite:false,fog:false,toneMapped:false,opacity:.5}),
  smoke:new T.SpriteMaterial({map:tx.smoke(),transparent:true,depthWrite:false,opacity:.3}),
  ember:new T.SpriteMaterial({map:tx.glow(),transparent:true,blending:T.AdditiveBlending,depthWrite:false,fog:false,toneMapped:false}),
  pool:new T.MeshBasicMaterial({map:tx.glow(),transparent:true,blending:T.AdditiveBlending,depthWrite:false,fog:false,toneMapped:false,opacity:.15})
 };
 const root=new T.Group();root.name='Vilas e acampamentos da floresta';scene.add(root);

 // contexto de construção (vila ou acampamento): grupo no mundo + malha unida + objetos vivos
 function makeCtx(name,x,z,rot){
  const baseY=H(x,z),group=new T.Group();group.name=name;group.position.set(x,baseY,z);group.rotation.y=rot;root.add(group);
  const live=new T.Group();group.add(live);const c=Math.cos(rot),s=Math.sin(rot);
  const W=(lx,lz)=>({x:x+lx*c+lz*s,z:z-lx*s+lz*c});
  const gy=(lx,lz)=>{const w=W(lx,lz);return H(w.x,w.z)-baseY;};
  const tmp=new T.Group();
  const ctx={g:tmp,live,M,sp,rot,W,gy,group,K:{tree:null},
   pad(lx,lz,w,d,ry){let hi=-1e9,lo=1e9;const cr=Math.cos(ry),sr=Math.sin(ry);for(const i of [-1,0,1])for(const j of [-1,0,1]){const ox=i*w/2,oz=j*d/2,px=lx+ox*cr+oz*sr,pz=lz-ox*sr+oz*cr,h=gy(px,pz);hi=Math.max(hi,h);lo=Math.min(lo,h);}return {y:hi,depth:Math.max(0,hi-lo)+.12};},
   colBox(lx,lz,hw,hd,ang){const w=W(lx,lz);return O.addBox({x:w.x,z:w.z,hw,hd,rot:rot+(ang||0)});},
   colCircle(lx,lz,r){const w=W(lx,lz);O.addCircle(w.x,w.z,r);},
   noGrassC(lx,lz,r){const w=W(lx,lz);NG.push([w.x,w.z,r]);}};
  ctx.K.tree=(cx,px,pz,sc,crown)=>{const y=gy(px,pz);if(!(window.arcanoVillageTree&&window.arcanoVillageTree(tmp,px,y,pz,sc,crown===M.leafDark))){VM.cyl(tmp,.16*sc,.24*sc,2.2*sc,M.bark,px,y,pz,7,1.5);for(const [dx,dy,dz,r] of [[0,2.7,0,1.35],[.8,2.2,.3,.95],[-.7,2.35,-.3,1.0],[.1,3.3,.2,.85]])VM.sph(tmp,r*sc,crown||M.leaf,px+dx*sc,y+dy*sc,pz+dz*sc,1,.85,1,8);}ctx.colCircle(px,pz,.45*sc);ctx.noGrassC(px,pz,1.5*sc);};
  return ctx;
 }

 /* ================= VILAS ================= */
 for(const site of SITES){
  const R=mkRng(Math.abs(site.x*73856093^site.z*19349663)),rnd=R;
  const ctx=makeCtx(site.nome,site.x,site.z,site.rot),K=KITS[site.id],RT=ROADS[site.id],gy=ctx.gy;
  // ----- estradas: curvas suaves (principal, travessa) e ramais sorteados -----
  const f1=.05+R()*.03,f2=.14+R()*.06,A1=2.4+R()*1.6,A2=.8+R()*.9,g1=.06+R()*.03,g2=.17+R()*.05,B1=2.0+R()*1.6,B2=.6+R()*.8;
  const ease=t=>{t=Math.max(0,Math.min(1,(Math.abs(t)-7)/18));return t*t*(3-2*t);};
  const mz=x=>(A1*Math.sin(x*f1)+A2*Math.sin(x*f2))*ease(x),cx=z=>(B1*Math.sin(z*g1)+B2*Math.sin(z*g2))*ease(z);
  const main=[];for(let x=-50;x<=site.conn+.1;x+=4)main.push({x,z:mz(x)});
  {const e=main[main.length-1],e2=main[main.length-2];site.fim=ctx.W(e.x,e.z);site.fimAntes=ctx.W(e2.x,e2.z);}   // fim da estrada (túnel da Cidade Aurora)
  const cross=[];for(let z=-28;z<=28.1;z+=4)cross.push({x:cx(z),z});
  const branches=[];
  for(let i=0;i<3;i++){const sgn=i%2?1:-1,x0=(sgn*(10+R()*20))*(R()<.5?1:-1),a0=sgn*(1.0+R()*1.1),len=15+R()*10;let px=x0,pz=mz(x0),ang=a0;const pts=[{x:px,z:pz}];
   for(let k=0;k<4;k++){ang+=(R()-.5)*.6;px+=Math.sin(ang)*0+Math.cos(ang)*len/4;pz+=Math.sin(ang)*len/4;pts.push({x:px,z:pz});}branches.push(pts);}
  // só considera para o sorteio a parte das estradas dentro da vila
  const near=main.filter(p=>p.x<=58),allRoads=[near,cross,...branches];
  const roadPieces=(pts,x0,x1)=>pts.filter(p=>p.x>=x0-.01&&p.x<=x1+.01);
  // principal em trechos de tipos diferentes; a ligação ao castelo é outra estrada
  const PR=7.2,clipP=(pts,R)=>{R=R||PR;const out=[];let cur=[];for(let i=0;i<pts.length;i++){const p=pts[i],inP=Math.hypot(p.x,p.z)<R;
    if(i>0){const a=pts[i-1],aIn=Math.hypot(a.x,a.z)<R;if(aIn!==inP){let lo=0,hi=1;for(let k=0;k<20;k++){const m=(lo+hi)/2,q={x:a.x+(p.x-a.x)*m,z:a.z+(p.z-a.z)*m};((Math.hypot(q.x,q.z)<R)===aIn)?lo=m:hi=m;}const q={x:a.x+(p.x-a.x)*lo,z:a.z+(p.z-a.z)*lo};cur.push(q);if(!inP){}else{out.push(cur);cur=[];}if(!inP)cur=[q];}}
    if(!inP)cur.push(p);}if(cur.length>1)out.push(cur);return out;};
  // a estrada termina numa reta: corta onde os cantos dela caem sobre o círculo da praça (antes cortava no eixo, a 7,2 m,
  // e sobrava uma lasca de grama entre a borda curva da praça e os cantos da estrada)
  const roadC=(pts,w,t,pr)=>{const hw=w/2+.1;for(const pc of clipP(pts,Math.sqrt(PR*PR-hw*hw)))if(pc.length>1)VM.road(ctx,pc,w,t,pr);};
  const mpiece=(a,b,t,pr)=>{const p=roadPieces(main,a,b);if(p.length>1)roadC(p,3.6,t,pr==null?4:pr);};
  mpiece(-50,-22,RT.main);mpiece(-22,22,RT.plaza);mpiece(22,58,RT.main);mpiece(58,site.conn,RT.conn,3);
  // os trechos se encontram em ±12 m (os pontos da travessa vão de 4 em 4 m: com ±11 e ±9 faltava o trecho de 8 a 12 m
  // dos dois lados e a estrada não chegava à praça)
  roadC(cross.filter(p=>Math.abs(p.z)<=12.01),3.2,RT.plaza,4);roadC(cross.filter(p=>p.z<=-11.99),3.2,RT.cross,3);roadC(cross.filter(p=>p.z>=11.99),3.2,RT.cross,3);
  VM.taperEnd=true;for(const b of branches)roadC(b,2.4,RT.branch,2);VM.taperEnd=false;
  // praça
  // Praça: disco que acompanha o terreno (antes era plano na altura do centro: na encosta a borda flutuava ou sumia)
  // e meio-fio de pedras de verdade (antes um anel chapado com a textura esticada), aberto onde as estradas entram.
  {const RP=7.2,NR=10,NS=56,P=[],U=[],I=[],plY=(lx,lz)=>gy(lx,lz)+.1,TL={dirt:3,mud:3,gravel:2.4,flag:3.2,cobble:2.8,plank:2.4}[RT.plaza]||3;   // TL: mesmo tamanho de ladrilho das ruas (ROAD_TILE)
   P.push(0,plY(0,0),0);U.push(0,0);
   for(let r=1;r<=NR;r++){const rad=RP*r/NR;for(let s=0;s<NS;s++){const a=s/NS*PI*2,lx=Math.cos(a)*rad,lz=Math.sin(a)*rad;P.push(lx,plY(lx,lz),lz);U.push(lx/TL,-lz/TL);}}
   for(let s=0;s<NS;s++)I.push(0,1+(s+1)%NS,1+s);
   for(let r=1;r<NR;r++)for(let s=0;s<NS;s++){const a=1+(r-1)*NS+s,b=1+(r-1)*NS+(s+1)%NS,c=1+r*NS+s,d=1+r*NS+(s+1)%NS;I.push(a,b,c,b,d,c);}
   const pg=new T.BufferGeometry();pg.setAttribute('position',new T.Float32BufferAttribute(P,3));pg.setAttribute('uv',new T.Float32BufferAttribute(U,2));pg.setIndex(I);pg.computeVertexNormals();
   const pm=new T.Mesh(pg,M.cobble.clone());pm.name='Praça da vila';
   // site v67: a praça usa o mesmo piso (e o mesmo material) das ruas da vila — antes tinha uma pedra própria e a vila
   // ficava com até 6 pisos diferentes
   {const t=RT.plaza,base=ctx.M['rd'+t.charAt(0).toUpperCase()+t.slice(1)];if(base){pm.material=base.clone();pm.material.userData=Object.assign({},base.userData);}}
   pm.material.polygonOffset=true;pm.material.polygonOffsetFactor=-1;pm.material.polygonOffsetUnits=-1;pm.receiveShadow=true;ctx.live.add(pm);
   {const pw=ctx.W(0,0);(window.arcanoGroundOverrides=window.arcanoGroundOverrides||[]).push((x,z)=>{const dx=x-pw.x,dz=z-pw.z;return dx*dx+dz*dz<7.3*7.3?window.arcanoIslandHeight(x,z)+.1:null;});}
   // meio-fio: pedras talhadas em volta, 6 cm acima do piso, enterradas 16 cm; nada de pedra no meio das estradas
   const roadsIn=[main,cross],curbM=(site.id==='nordica'||site.id==='lenhadores')?M.stoneDark:M.stone,RC=RP+.15,NB=Math.round(PI*2*RC/.56);
   for(let k=0;k<NB;k++){const a=(k+.5)/NB*PI*2,lx=Math.cos(a)*RC,lz=Math.sin(a)*RC;
    let skip=false;for(const rd of roadsIn)for(let i=1;i<rd.length&&!skip;i++){const q=segPt(lx,lz,rd[i-1],rd[i]);if(Math.hypot(lx-q.x,lz-q.z)<(rd===main?1.8:1.6)+.3)skip=true;}
    if(skip)continue;const top=plY(lx,lz)+.06,w=PI*2*RC/NB-.05;VM.box(ctx.g,w,.34,.3,curbM,lx,top-.34,lz,-a-PI/2,1.2);}
   ctx.noGrassC(0,0,9);}
  // ----- sorteio das construções ao longo das estradas -----
  const occ=[],samples=[];for(const r of [near,cross,...branches])for(let i=1;i<r.length;i++){const a=r[i-1],b=r[i],n=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/3));for(let k=0;k<n;k++)samples.push({x:a.x+(b.x-a.x)*k/n,z:a.z+(b.z-a.z)*k/n});}
  const stubs=[],stubLines=[];
  const valid=(cx,cz,w,d,ry,o)=>{
   if(Math.hypot(cx,cz)>(o.maxR||46)||Math.hypot(cx,cz)<(o.minR||0))return false;
   for(const p of corners(cx,cz,w,d,ry)){if(Math.hypot(p.x,p.z)<(o.plaza||9.6))return false;const n=nearestOnRoads(p.x,p.z,allRoads);if(n&&n.d<(o.road||2.4))return false;}
   const me={cx,cz,w,d,ry};for(const q of occ)if(obbHit(me,q,o.gap||1.6))return false;return true;};
  const place=(w,d,o,run)=>{
   o=o||{};
   for(let a=0;a<320;a++){
    let x,z,ry;
    if(o.mode==='edge'){const ang=R()*PI*2,r=(o.r0||26)+R()*(o.r1||14);x=Math.cos(ang)*r;z=Math.sin(ang)*r;const n=nearestOnRoads(x,z,allRoads);ry=n?Math.atan2(n.x-x,n.z-z)+(R()-.5)*.5:R()*6;}
    else if(o.mode==='free'){const ang=R()*PI*2,r=(o.r0||12)+R()*(o.r1||32);x=Math.cos(ang)*r;z=Math.sin(ang)*r;ry=R()*6.28;}
    else{ // casa: perto de uma estrada, recuo e giro variáveis
     const s=samples[Math.floor(R()*samples.length)],a2=R()*PI*2,off=Math.max(w,d)/2+2.6+R()*9;
     const nx=Math.cos(a2),nz=Math.sin(a2);x=s.x+nx*off;z=s.z+nz*off;const n=nearestOnRoads(x,z,allRoads);ry=n?Math.atan2(n.x-x,n.z-z)+(R()-.5)*.55:R()*6;}
    const gap=o.gap||(o.mode==='free'?.4:1.6);
    if(!valid(x,z,w,d,ry,Object.assign({},o,{gap}))){continue;}
    occ.push({cx:x,cz:z,w,d,ry});
    run(x,z,ry);
    if(o.door!==false){const fx=Math.sin(ry),fz=Math.cos(ry),dp={x:x+fx*(d/2+.5),z:z+fz*(d/2+.5)},n=nearestOnRoads(dp.x,dp.z,allRoads);
     if(n&&n.d>1.4&&n.d<20){const ux=(dp.x-n.x)/n.d,uz=(dp.z-n.z)/n.d,eb=Math.min(1.05,n.d-.3);VM.road(ctx,[dp,{x:n.x+ux*eb,z:n.z+uz*eb}],1.5,RT.stub,1);stubs.push({x:n.x,z:n.z});stubLines.push([dp,{x:n.x,z:n.z}]);}}
    return true;}
   return false;};
  const many=(count,wf,df,o,run)=>{for(let i=0;i<count;i++){const w=wf(),d=df();place(w,d,o,(x,z,ry)=>run(x,z,ry,w,d));}};
  const rr=(a,b)=>()=>a+R()*(b-a);
  const free=(count,r,run,o)=>{for(let i=0;i<count;i++)place(r*2,r*2,Object.assign({mode:'free',door:false},o||{}),(x,z,ry)=>run(x,z,ry));};
  const casaOpt=(w,d)=>({w,d});
  // cabanas pequenas: sempre as duas, nas bordas
  const cabanas=()=>{for(let i=0;i<2;i++)place(4.4,3.8,{mode:'edge',r0:27,r1:14},(x,z,ry)=>K.cabana(ctx,x,z,ry));};
  switch(site.id){
   case 'moinho':{
    K.poco(ctx,0,0);
    place(7.6,7.6,{mode:'edge',r0:24,r1:14},(x,z,ry)=>K.moinho(ctx,x,z,ry));
    place(10.8,8.2,{},(x,z,ry)=>K.celeiro(ctx,x,z,ry));place(4.8,4.8,{},(x,z,ry)=>K.silo(ctx,x,z,ry));
    many(6,rr(6.2,7.4),rr(4.8,5.6),{},(x,z,ry,w,d)=>K.casa(ctx,x,z,ry,{w,d}));
    for(let i=0;i<5;i++){const w=11+R()*5,d=8+R()*3;place(w,d,{mode:'edge',r0:18,r1:24,door:false,road:1.6,gap:1},(x,z,ry)=>K.campo(ctx,x,z,ry,w,d));}
    free(9,1.6,(x,z)=>ctx.K.tree(ctx,x,z,.9+R()*.3,M.leaf));cabanas();break;}
   case 'lenhadores':{
    K.poco(ctx,0,0);
    place(9,6.2,{},(x,z,ry)=>K.serraria(ctx,x,z,ry));
    many(2,()=>10.2,()=>7,{},(x,z,ry)=>K.casarao(ctx,x,z,ry));
    many(5,rr(6.2,7.2),rr(4.8,5.6),{},(x,z,ry,w,d)=>K.casa(ctx,x,z,ry,{w,d}));
    free(7,1.6,(x,z,ry)=>K.pilha(ctx,x,z,ry),{r0:10,r1:34});free(6,.8,(x,z,ry)=>K.toco(ctx,x,z,ry));
    free(9,1.7,(x,z)=>ctx.K.tree(ctx,x,z,1+R()*.3,M.leafDark));cabanas();break;}
   case 'mediterranea':{
    K.fonte(ctx,0,0);
    place(4.2,4.2,{},(x,z,ry)=>K.torre(ctx,x,z,ry));
    many(7,rr(5.8,6.8),rr(4.8,5.6),{},(x,z,ry,w,d)=>K.casa(ctx,x,z,ry,{w,d,terraco:R()<.4}));
    free(10,1.4,(x,z)=>K.oliveira(ctx,x,z,.9+R()*.3));cabanas();break;}
   case 'nordica':{
    K.runa(ctx,0,0,0);
    place(14.8,7,{},(x,z,ry)=>K.longa(ctx,x,z,ry));
    many(3,()=>9.2,()=>6.2,{},(x,z,ry)=>K.sala(ctx,x,z,ry));
    many(3,()=>4.4,()=>4,{},(x,z,ry)=>K.celeiro(ctx,x,z,ry));
    free(3,2,(x,z,ry)=>K.rack(ctx,x,z,ry),{r0:14,r1:30});place(2.8,2.8,{mode:'edge',r0:22,r1:16,door:false},(x,z)=>K.poco(ctx,x,z));
    free(7,1.6,(x,z)=>ctx.K.tree(ctx,x,z,1+R()*.2,M.leafDark));cabanas();break;}
   case 'oriental':{
    // portal torii no fim da estrada principal; lanternas de pedra na praça
    {const tx2=40,tz=mz(tx2),sl=A1*f1*Math.cos(tx2*f1)+A2*f2*Math.cos(tx2*f2);K.torii(ctx,tx2,tz,Math.atan2(-1,-sl));}
    for(const [x,z] of [[-3.8,4],[3.8,-4],[-3.8,-4],[3.8,4]])K.toro(ctx,x,z);K.cerejeira(ctx,0,0,1.25);
    place(6.4,6.4,{},(x,z,ry)=>K.pagode(ctx,x,z,ry));
    many(7,rr(5.8,6.8),rr(4.8,5.6),{},(x,z,ry,w,d)=>K.casa(ctx,x,z,ry,{w,d}));
    for(let i=0;i<2;i++){const r=3.3+R()*.8;place(r*2+1.6,r*2+1.6,{mode:'free',door:false,r0:14,r1:28},(x,z)=>K.lago(ctx,x,z,r));}
    free(9,1.4,(x,z)=>K.cerejeira(ctx,x,z,.9+R()*.3));free(4,1.2,(x,z)=>K.bambu(ctx,x,z,8));cabanas();break;}
   case 'cogumelos':{ // casas de enxaimel (estilo Mondstadt / Porto) com portas e janelas que abrem
    if(KITS.moinho&&KITS.moinho.poco)KITS.moinho.poco(ctx,0,0);
    const CS=window.arcanoCasas;
    const casa=(cfg)=>{const tw=cfg.tower!=='none',an=!tw&&cfg.annex&&cfg.floors>=2;cfg.annex=an;
     const w=cfg.w+(tw?4.6:an?4.2:0)*2,d=cfg.d+3.6;
     place(w,d,{gap:2.2,maxR:48},(x,z,ry)=>{
      const pd=ctx.pad(x,z,cfg.w+1,cfg.d+1,ry),h=CS.build(Object.assign({},cfg,{leafShadow:false}));
      h.position.set(x,pd.y-.32,z);h.rotation.y=ry;ctx.live.add(h);
      if(pd.depth>.2){const sk=new T.Mesh(new T.BoxGeometry(cfg.w+.5,pd.depth+.4,cfg.d+.5),M.stone);sk.position.set(0,-(pd.depth+.4)/2+.08,0);sk.receiveShadow=true;h.add(sk);}
      const c=Math.cos(ry),s2=Math.sin(ry),L=(ox,oz)=>[x+ox*c+oz*s2,z-ox*s2+oz*c];
      for(const k of h.userData.colliders){if(k.b){const [lx,lz]=L(k.b[0],k.b[1]);ctx.colBox(lx,lz,k.b[2],k.b[3],ry+(k.b[4]||0));}else{const [lx,lz]=L(k.c[0],k.c[1]);ctx.colCircle(lx,lz,k.c[2]);}}
      ctx.noGrassC(x,z,Math.hypot(cfg.w/2+(cfg.tower!=='none'?4:0),cfg.d/2+1.5)+1);
      (window.arcanoCasasJogo=window.arcanoCasasJogo||[]).push(h);});};
    for(let i=0;i<7;i++){const cfg=CS.random(Math.abs(site.x*31+site.z*17)+i*977);cfg.floors=Math.min(cfg.floors,i<5?3:1);if(i>=5){cfg.tower='none';cfg.bay=false;cfg.annex=false;cfg.w=7+R()*1.2;cfg.d=5.6;}casa(cfg);}
    free(10,4.2,(x,z)=>ctx.K.tree(ctx,x,z,.9+R()*.4,R()<.5?M.leaf:M.leafDark));
    break;}
  }
  // ----- grades de madeira só em trechos das margens das estradas -----
  const offsetLine=(pts,off)=>pts.map((p,i)=>{const a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)];let dx=b.x-a.x,dz=b.z-a.z;const l=Math.hypot(dx,dz)||1;dx/=l;dz/=l;return {x:p.x-dz*off,z:p.z+dx*off};});
  const ph=R()*6,ph2=R()*6;
  const RW=[[near,1.8],[cross,1.6],...branches.map(b=>[b,1.2])];
  const onRoad=(x,z)=>{for(const [r,hw] of RW){const n=nearestOnRoads(x,z,[r]);if(n&&n.d<hw+.7)return true;}for(const l of stubLines){const n=nearestOnRoads(x,z,[l]);if(n&&n.d<1.3)return true;}return false;};
  const inHouse=(x,z)=>occ.some(o=>{const dx=x-o.cx,dz=z-o.cz,c=Math.cos(o.ry),s2=Math.sin(o.ry),ox=dx*c-dz*s2,oz=dx*s2+dz*c;return Math.abs(ox)<o.w/2+.4&&Math.abs(oz)<o.d/2+.4;});
  const fenceOK=g=>(x,z)=>g(x,z)||onRoad(x,z)||inHouse(x,z);
  const stubNear=(x,z)=>stubs.some(s=>Math.hypot(x-s.x,z-s.z)<2.6);
  const gate=(x,z)=>Math.hypot(x,z)<10.8||stubNear(x,z)||Math.sin(x*.115+z*.17+ph)>.3;
  for(const side of [-1,1])VM.fence(ctx,offsetLine(main.filter(p=>p.x<=58),side*3.0),site.fence,fenceOK(gate));
  // ao longo da ligação com o castelo: lances de 22 m a cada ~38 m
  for(const side of [-1,1]){const cp=offsetLine(main.filter(p=>p.x>=58),side*3.0);VM.fence(ctx,cp,site.fence,(x)=>((x-58)%38)>22);}
  for(const side of [-1,1])VM.fence(ctx,offsetLine(cross,side*2.8),site.fence,fenceOK((x,z)=>Math.hypot(x,z)<10.8||stubNear(x,z)||Math.sin(x*.2+z*.13+ph2)>.2));
  for(const b of branches)for(const side of [-1,1])VM.fence(ctx,offsetLine(b,side*2.4),site.fence,fenceOK((x,z)=>stubNear(x,z)||Math.sin(x*.19+z*.15+ph)>-.1));
  VM.mergeInto(ctx.g,ctx.group,site.nome+' · construções');
 }

 /* ================= ACAMPAMENTOS SOLTOS ================= */
 for(let i=0;i<CAMPS.length;i++){
  const c=CAMPS[i],ctx=makeCtx('Acampamento '+(i+1)+(c.lit?' (aceso)':' (apagado)'),c.x,c.z,c.rot);
  VM.camp(ctx,0,0,0,{lit:c.lit,kind:c.kind,mat:c.mat,two:i%3!==1});
  VM.mergeInto(ctx.g,ctx.group,'Acampamento '+(i+1));
 }
 VM.startAnim();
 casasInteracao();
 window.arcanoVilasProntas=true;   // a Cidade Aurora (cidade-aurora.js) espera as vilas para usar os materiais e o sorteio delas
 console.info('[Vilas] 6 vilas e '+CAMPS.length+' acampamentos montados');
}
/* ---- portas e janelas das casas novas: chão interno, tecla E / botão, animação ---- */
function casasInteracao(){
 const list=[];
 const api=window.arcanoWaterV1226,inv=new Map(),tmp=new T.Vector3();
 const refresh=()=>{list.length=0;list.push(...(window.arcanoCasasJogo||[]),...(window.arcanoSalasVilas||[]));for(const h of list){h.updateWorldMatrix(true,false);inv.set(h,h.matrixWorld.clone().invert());}};refresh();setInterval(refresh,2000);
 // chão de dentro da casa (e degrau da porta) para o personagem andar no piso, não no terreno
 // site v71: descarta antes as casas longe do ponto (com a cidade são ~170 casas; antes cada consulta girava todas)
 (window.arcanoGroundOverrides=window.arcanoGroundOverrides||[]).push((x,z)=>{for(const h of list){const he=h.matrixWorld.elements;if(Math.abs(he[12]-x)>24||Math.abs(he[14]-z)>24)continue;const f=h.userData.floor;tmp.set(x,0,z).applyMatrix4(inv.get(h));
   for(const rm of h.userData.rooms)if(Math.abs(tmp.x-rm.x)<rm.hw+.2&&Math.abs(tmp.z-rm.z)<rm.hd+.2)return h.matrixWorld.elements[13]+rm.y;
   const st=f.step;if(tmp.x>st.x0&&tmp.x<st.x1&&tmp.z>st.z0&&tmp.z<st.z1)return h.matrixWorld.elements[13]+f.y*.55;}return null;});
 // câmera: com o personagem dentro de uma sala, a câmera fica dentro dela; de fora, não atravessa a parede
 const lf=new T.Vector3(),lc=new T.Vector3();
 const inRoom=(h,p,pad)=>{for(const rm of h.userData.rooms){if(Math.abs(p.x-rm.x)<rm.hw+pad&&Math.abs(p.z-rm.z)<rm.hd+pad&&p.y>rm.y-.6&&p.y<rm.top+1.2)return rm;}return null;};
 window.arcanoCameraLimit=(focus,cam)=>{for(const h of list){const he=h.matrixWorld.elements;if(Math.abs(he[12]-focus.x)>40||Math.abs(he[14]-focus.z)>40)continue;const iv=inv.get(h);if(!iv)continue;lf.copy(focus).applyMatrix4(iv);if(Math.abs(lf.x)>40||Math.abs(lf.z)>40)continue;lc.copy(cam).applyMatrix4(iv);
   const rm=inRoom(h,lf,.1);
   if(rm){const y0=0;lc.x=Math.max(rm.x-rm.hw+.15,Math.min(rm.x+rm.hw-.15,lc.x));lc.z=Math.max(rm.z-rm.hd+.15,Math.min(rm.z+rm.hd-.15,lc.z));lc.y=Math.max(rm.y+.35,Math.min(rm.top-.15,lc.y));cam.copy(lc.applyMatrix4(h.matrixWorld));return true;}
   const rc=inRoom(h,lc,.35);if(rc){let lo=0,hi=1;const a=lf.clone(),b=lc.clone();for(let k=0;k<18;k++){const m=(lo+hi)/2,q=a.clone().lerp(b,m);inRoom(h,q,.35)?hi=m:lo=m;}lc.copy(a.lerp(b,lo));cam.copy(lc.applyMatrix4(h.matrixWorld));return true;}}
  return false;};
 const css=document.createElement('style');css.textContent='#casaInteract{position:fixed;left:50%;bottom:120px;transform:translateX(-50%);z-index:45;display:none;font:600 14px system-ui,Segoe UI,sans-serif;color:#fff8e6;background:rgba(32,24,16,.82);border:1px solid #e8c56a;border-radius:12px;padding:10px 16px;cursor:pointer;pointer-events:auto}';document.head.appendChild(css);
 const btn=document.createElement('button');btn.id='casaInteract';btn.type='button';document.body.appendChild(btn);
 let near=null;const toggle=()=>{if(near)near.h.userData.casa.toggleId(near.id);};
 btn.addEventListener('click',toggle);
 addEventListener('keydown',e=>{if(e.key&&e.key.toLowerCase()==='e'&&near&&!e.repeat)toggle();});
 // clique direto na porta/janela (quando o cursor está livre)
 addEventListener('pointerup',e=>{if(document.pointerLockElement)return;const cam=api.getMainCamera&&api.getMainCamera(),r=api.renderer&&api.renderer.domElement;if(!cam||!r||e.target!==r)return;
  const b=r.getBoundingClientRect(),rc=new T.Raycaster();rc.setFromCamera(new T.Vector2((e.clientX-b.left)/b.width*2-1,-((e.clientY-b.top)/b.height*2-1)),cam);rc.far=30;
  for(const h of list){const id=h.userData.casa.pick(rc);if(id){h.userData.casa.toggleId(id);break;}}});
 let last=performance.now(),acc=0;
 (function frame(now){requestAnimationFrame(frame);const dt=Math.min(.1,(now-last)/1000);last=now;
  for(const h of list)h.userData.casa.update(dt);
  acc+=dt;if(acc<.15)return;acc=0;
  const p=api.getGrassPlayer&&api.getGrassPlayer();if(!p||!document.body.classList.contains('play-active')){btn.style.display='none';near=null;return;}
  let best=null,bd=2.6;
  for(const h of list){const hp=h.matrixWorld.elements;if(Math.hypot(hp[12]-p.position.x,hp[14]-p.position.z)>16)continue;const C=h.userData.casa.ctx.centers;
   for(const id in C){tmp.copy(C[id].p);h.localToWorld(tmp);const dy=tmp.y-(p.position.y+1);if(Math.abs(dy)>1.8)continue;const d=Math.hypot(tmp.x-p.position.x,tmp.z-p.position.z);if(d<bd){bd=d;best={h,id:+id};}}}
  near=best;if(!best){btn.style.display='none';return;}
  const it=best.h.userData.casa.ctx.list.find(i=>i.id===best.id),open=it&&it.tgt>0,kind=it&&it.kind==='door'?'porta':'janela';
  btn.textContent='E · '+(open?'Fechar ':'Abrir ')+kind;btn.style.display='block';})(last);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',install);else install();
})();
