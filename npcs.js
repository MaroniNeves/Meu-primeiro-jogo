/* NPCs de teste (site v81).
   Modelo: o Xbot dos exemplos do three.js (o mesmo do personagem), clonado com SkeletonUtils, com cor de roupa e chapéu
   próprios. Movimentos do próprio Xbot: idle, walk e run como base; agree, headShake, sad_pose e sneak_pose como gestos
   ADITIVOS por cima (como no exemplo webgl_animation_skinning_additive_blending): a moça triste fica em sad_pose, o
   ladrão anda agachado (walk + sneak_pose), e ao conversar cada um concorda (agree) ou nega (headShake) com a cabeça.
   Dados em npcs.json (os mesmos do Godot): rota em pontos x,z do mundo, modo (vaivem/parado), velocidade, pausas, falas.
   Chegando a 2,8 m o NPC para, vira para o personagem, faz o gesto e mostra um balão com o nome e uma fala; a 4,2 m volta
   ao que fazia. O personagem não atravessa os NPCs (entram no arcanoObstacles.blocked, como os cervos). */
(()=>{
'use strict';
const T=window.THREE;if(!T)return;
const URLS_XBOT=['https://raw.githubusercontent.com/mrdoob/three.js/dev/examples/models/gltf/Xbot.glb','https://cdn.jsdelivr.net/gh/mrdoob/three.js@r152/examples/models/gltf/Xbot.glb'];   // o mesmo das estátuas e do personagem (cache); jsDelivr de reserva
const JSM='https://cdn.jsdelivr.net/npm/three@0.152.2/examples/jsm/';
const PERTO=2.8,LONGE=4.2,VISTA=85,RAIO=.42,PASSO=.5,TAU=Math.PI*2;
const espera=ms=>new Promise(r=>setTimeout(r,ms));
const dAng=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
const npcs=[],clipes={};
let api=null,gltf=null,SkU=null,balao=null,falando=null;

function chao(x,z){const f=window.arcanoChaoPes;if(f){const y=f(x,z);if(Number.isFinite(y))return y;}const h=window.arcanoIslandHeight;return h?h(x,z):0;}

/* ---------- animações: base (idle/walk/run) e aditivas (gestos e poses) ---------- */
function prepararClipes(){
 for(const c of gltf.animations){const n=c.name;
  if(n==='idle'||n==='walk'||n==='run'){clipes[n]=c;continue;}
  let k=c.clone();T.AnimationUtils.makeClipAdditive(k);          // tira o quadro de referência: vira um "acréscimo" à base
  if(n.endsWith('_pose'))k=T.AnimationUtils.subclip(k,n,2,3,30);  // as poses são um quadro só (como no exemplo do three.js)
  clipes[n]=k;}
}

/* ---------- chapéus (presos ao osso da cabeça) ---------- */
function chapeu(tipo,corJ,corC){
 if(!tipo)return null;const g=new T.Group(),M=(c,o)=>new T.MeshStandardMaterial(Object.assign({color:c,roughness:.8},o||{}));
 const add=(geo,mat,x,y,z,rx)=>{const m=new T.Mesh(geo,mat);m.position.set(x||0,y||0,z||0);if(rx)m.rotation.x=rx;g.add(m);return m;};
 if(tipo==='aba'){add(new T.CylinderGeometry(.2,.2,.014,18),M('#5a3a24'));add(new T.CylinderGeometry(.095,.11,.12,14),M('#5a3a24'),0,.06);add(new T.CylinderGeometry(.113,.113,.026,14),M('#2a1a10'),0,.02);}
 else if(tipo==='palha'){add(new T.CylinderGeometry(.24,.24,.012,20),M('#d8b56a'));add(new T.ConeGeometry(.12,.13,16),M('#d8b56a'),0,.065);add(new T.CylinderGeometry(.106,.11,.024,16),M('#b0413e'),0,.014);}
 else if(tipo==='bone'){add(new T.SphereGeometry(.112,16,8,0,TAU,0,Math.PI/2),M(corJ));add(new T.BoxGeometry(.14,.012,.11),M(corJ),0,.004,.105);}
 else if(tipo==='elmo'){add(new T.SphereGeometry(.126,18,10,0,TAU,0,Math.PI*.56),M('#aab4bf',{metalness:.7,roughness:.35}),0,-.01);
  add(new T.TorusGeometry(.123,.013,6,22),M('#c9a640',{metalness:.6,roughness:.4}),0,-.018,0,Math.PI/2);add(new T.ConeGeometry(.026,.08,8),M('#c9a640',{metalness:.6,roughness:.4}),0,.13);}
 else if(tipo==='lenco'){const c=new T.Color(corC).lerp(new T.Color('#fff8ec'),.18);   // tom mais claro da roupa (a mistura é linear: pouco branco já clareia bastante)
 add(new T.SphereGeometry(.12,16,8,0,TAU,0,Math.PI*.6),M(c),0,-.005,-.01);add(new T.SphereGeometry(.036,8,6),M(c),0,-.05,-.115);}
 else if(tipo==='capuz'){const c=add(new T.SphereGeometry(.15,16,10,0,TAU,0,Math.PI*.64),M('#1c1c24'),0,-.03,-.025);c.scale.set(1,1.1,1.08);add(new T.ConeGeometry(.075,.16,10),M('#1c1c24'),0,.06,-.12,-.75);}
 g.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=false;}});
 return g;
}

/* ---------- rota: pontos a cada 0,5 m com a altura do chão já medida ---------- */
function densa(rota){
 const L=[];if(rota.length===1){const [x,z]=rota[0];return [{x,z,y:chao(x,z)}];}
 for(let i=0;i<rota.length-1;i++){const a=rota[i],b=rota[i+1],n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/PASSO));
  for(let j=0;j<n;j++){const x=a[0]+(b[0]-a[0])*j/n,z=a[1]+(b[1]-a[1])*j/n;L.push({x,z,y:chao(x,z)});}}
 const u=rota[rota.length-1];L.push({x:u[0],z:u[1],y:chao(u[0],u[1])});return L;
}

function criar(d){
 const m=SkU.clone(gltf.scene);
 m.updateMatrixWorld(true);
 const box=new T.Box3().setFromObject(m),sz=box.getSize(new T.Vector3()),c=box.getCenter(new T.Vector3()),s=(d.altura||1.73)/Math.max(.001,sz.y);
 m.scale.multiplyScalar(s);m.position.set(-c.x*s,-box.min.y*s,-c.z*s);
 const corpo=new T.Color(d.corpo||'#9aa4ae'),juntas=new T.Color(d.juntas||'#30343c');
 let cabeca=null;
 m.traverse(o=>{
  if(o.isBone&&/Head$/.test(o.name))cabeca=o;
  if(!o.isMesh)return;o.castShadow=false;o.receiveShadow=false;
  const lista=Array.isArray(o.material)?o.material:[o.material];
  const novos=lista.map(mt=>{const k=mt.clone();k.color=(/joint/i.test(mt.name)?juntas:corpo).clone();return k;});
  o.material=Array.isArray(o.material)?novos:novos[0];});
 const root=new T.Group();root.name='NPC · '+d.nome;root.add(m);
 api.scene.add(root);
 const pts=densa(d.rota),p0=pts[0];
 root.position.set(p0.x,p0.y,p0.z);root.updateMatrixWorld(true);
 // chapéu: tamanho em metros, desfazendo a escala do osso da cabeça
 const ch=chapeu(d.chapeu,d.juntas||'#30343c',d.corpo||'#9aa4ae');
 if(ch&&cabeca){const ws=cabeca.getWorldScale(new T.Vector3()).x||1;ch.scale.setScalar(1/ws);ch.position.set(0,.175/ws,.012/ws);cabeca.add(ch);}
 const mixer=new T.AnimationMixer(m),act={};
 for(const n of ['idle','walk','run'])if(clipes[n]){const a=mixer.clipAction(clipes[n]);a.play();a.setEffectiveWeight(n==='idle'?1:0);a.time=Math.random()*clipes[n].duration;act[n]=a;}
 let pose=null;if(d.pose&&clipes[d.pose]){pose=mixer.clipAction(clipes[d.pose]);pose.play();pose.setEffectiveWeight(1);}
 const gestos={};for(const g of ['agree','headShake'])if(clipes[g]){const a=mixer.clipAction(clipes[g]);a.setLoop(T.LoopOnce,1);a.clampWhenFinished=false;gestos[g]=a;}
 // vel do clipe: walk ≈ 1,35 m/s, run ≈ 3,6 m/s no Xbot com 1,73 m
 const anim=d.anim||'walk',base=anim==='run'?3.6:1.35;
 if(act[anim])act[anim].setEffectiveTimeScale(Math.max(.4,(d.vel||1.2)/base*(1.73/(d.altura||1.73))));
 const ry0=d.olharPara?Math.atan2(d.olharPara[0]-p0.x,d.olharPara[1]-p0.z):(d.olhar!=null?d.olhar:0);
 const n={d,root,m,mixer,act,gestos,pose,pts,i:0,dir:1,x:p0.x,z:p0.z,y:p0.y,ry:ry0,ryParado:ry0,estado:pts.length>1?'anda':'parado',t:0,falaI:0,
  peso:{idle:1,walk:0,run:0},anim,cabecaY:(d.altura||1.73)+.42};
 root.rotation.y=ry0;
 npcs.push(n);
}

/* ---------- balão de fala ---------- */
function criarBalao(){
 const st=document.createElement('style');
 st.textContent='#arcNpcBalao{position:fixed;left:0;top:0;z-index:55;display:none;transform:translate(-50%,-100%);max-width:min(64vw,270px);padding:7px 12px 8px;'+
  'background:rgba(255,251,242,.97);color:#2b2140;border:2px solid #2b2140;border-radius:14px;font:600 13px/1.35 system-ui,-apple-system,"Segoe UI",sans-serif;'+
  'pointer-events:none;box-shadow:0 4px 14px rgba(20,12,40,.28);text-align:left}'+
  '#arcNpcBalao b{display:block;font-size:11px;letter-spacing:.02em;color:#7a4d9a;margin-bottom:2px}'+
  '#arcNpcBalao:after{content:"";position:absolute;left:50%;bottom:-9px;margin-left:-8px;border:8px solid transparent;border-bottom:0;border-top-color:#2b2140}';
 document.head.appendChild(st);
 balao=document.createElement('div');balao.id='arcNpcBalao';
 const b=document.createElement('b'),t=document.createElement('span');balao.append(b,t);document.body.appendChild(balao);
}
function mostrarBalao(n,texto){balao.firstChild.textContent=n.d.nome;balao.lastChild.textContent=texto;falando=n;}
const Vb=new T.Vector3();
function posicionarBalao(cam){
 if(!falando||!falando.root.visible){balao.style.display='none';return;}
 Vb.set(falando.x,falando.y+falando.cabecaY,falando.z).project(cam);
 if(Vb.z>1||Math.abs(Vb.x)>1.2||Math.abs(Vb.y)>1.2){balao.style.display='none';return;}
 const cv=api.renderer&&api.renderer.domElement,r=cv?cv.getBoundingClientRect():{left:0,top:0,width:innerWidth,height:innerHeight};
 balao.style.left=(r.left+(Vb.x*.5+.5)*r.width).toFixed(1)+'px';balao.style.top=(r.top+(-Vb.y*.5+.5)*r.height-10).toFixed(1)+'px';
 balao.style.display='block';
}

/* ---------- o personagem não atravessa os NPCs ---------- */
function ligarObstaculos(){
 const O=window.arcanoObstacles;if(!O||!O.blocked||O.__npcs)return;O.__npcs=true;const ant=O.blocked;
 O.blocked=function(fx,fz,tx,tz){
  const pl=api.getGrassPlayer&&api.getGrassPlayer(),py=pl?pl.position.y:0;
  for(const n of npcs){if(!n.root.visible||Math.abs(py-n.y)>1.6)continue;const a=Math.hypot(tx-n.x,tz-n.z);if(a<RAIO+.28&&a<Math.hypot(fx-n.x,fz-n.z)-1e-6)return true;}
  return ant.call(this,fx,fz,tx,tz);};
}

/* ---------- comportamento ---------- */
function pesos(n,dt,alvo){
 const k=Math.min(1,dt*5);for(const a of ['idle','walk','run']){if(!n.act[a])continue;const w=a===alvo?1:0;n.peso[a]+=(w-n.peso[a])*k;n.act[a].setEffectiveWeight(n.peso[a]);}
}
function virar(n,alvo,dt,vel){n.ry+=dAng(alvo,n.ry)*Math.min(1,dt*(vel||6));n.root.rotation.y=n.ry;}
function atualizar(n,dt,px,pz,py,jogando){
 const dx=px-n.x,dz=pz-n.z,dist=Math.hypot(dx,dz),pertoY=Math.abs(py-n.y)<2.4;
 // conversa
 if(jogando&&pertoY&&dist<PERTO&&n.estado!=='fala'){
  n.antes=n.estado;n.estado='fala';const g=n.gestos[n.d.gesto||'agree'];if(g){g.reset();g.setEffectiveWeight(1);g.play();}
  const F=n.d.falas||['Olá!'];mostrarBalao(n,F[n.falaI%F.length]);n.falaI++;
 }
 if(n.estado==='fala'){
  virar(n,Math.atan2(dx,dz),dt,7);pesos(n,dt,'idle');
  if(!jogando||!pertoY||dist>LONGE){n.estado=n.antes==='fala'?'anda':(n.antes||'anda');if(n.pts.length===1)n.estado='parado';if(falando===n)falando=null;}
  return;
 }
 if(n.guia){n.guia(n,dt,pesos,virar);return;}   // morador guiado pelo mapa de caminhos (moradores-recast.js)
 if(n.estado==='parado'){virar(n,n.ryParado,dt,3);pesos(n,dt,'idle');return;}
 if(n.estado==='pausa'){n.t-=dt;pesos(n,dt,'idle');if(n.t<=0)n.estado='anda';return;}
 // andando pela rota (vai e volta)
 const vel=n.d.vel||1.2;let resta=vel*dt,guarda=0;
 while(resta>0&&guarda++<8){
  const j=n.i+n.dir;
  if(j<0||j>=n.pts.length){n.dir=-n.dir;const p=n.d.pausa||[2,4];n.estado='pausa';n.t=p[0]+Math.random()*(p[1]-p[0]);break;}
  const q=n.pts[j],ex=q.x-n.x,ez=q.z-n.z,L=Math.hypot(ex,ez);
  if(L<=resta){n.x=q.x;n.z=q.z;n.y=q.y;n.i=j;resta-=L;
   if(n.anim!=='run'&&j>0&&j<n.pts.length-1&&Math.random()<.012){n.estado='pausa';n.t=1.5+Math.random()*2.5;break;}}
  else{const f=resta/L,a=n.pts[n.i];n.x+=ex*f;n.z+=ez*f;const tt=Math.hypot(n.x-a.x,n.z-a.z)/Math.max(1e-6,Math.hypot(q.x-a.x,q.z-a.z));n.y=a.y+(q.y-a.y)*tt;resta=0;
   virar(n,Math.atan2(ex,ez),dt,8);}
 }
 pesos(n,dt,n.estado==='anda'?n.anim:'idle');
}

function laco(){
 let ultimo=performance.now();
 (function f(agora){requestAnimationFrame(f);const dt=Math.min(.05,(agora-ultimo)/1000);ultimo=agora;if(dt<=0||window.arcanoPausa)return;
  const pl=api.getGrassPlayer&&api.getGrassPlayer(),cam=api.getMainCamera&&api.getMainCamera();if(!cam)return;
  const jogando=!!pl&&document.body.classList.contains('play-active');
  const px=pl?pl.position.x:1e9,pz=pl?pl.position.z:1e9,py=pl?pl.position.y:0;
  for(const n of npcs){
   const vis=jogando&&Math.hypot(n.x-cam.position.x,n.z-cam.position.z)<VISTA;
   if(n.root.visible!==vis)n.root.visible=vis;
   atualizar(n,dt,px,pz,py,jogando);
   n.root.position.set(n.x,n.y,n.z);
   if(vis)n.mixer.update(dt);
  }
  posicionarBalao(cam);
 })(ultimo);
}

async function iniciar(){
 for(let i=0;i<1200&&!(window.arcanoWaterV1226&&window.arcanoWaterV1226.getGrassPlayer&&window.arcanoWaterV1226.getGrassPlayer());i++)await espera(500);
 api=window.arcanoWaterV1226;if(!api||!api.getGrassPlayer())return;
 // a cidade registra os pisos dela no chão do jogo: espera ficar pronta (até 60 s) antes de medir as rotas
 for(let i=0;i<120&&!window.arcanoCidadePronta;i++)await espera(500);
 try{
  const [dados,{GLTFLoader},SU]=await Promise.all([fetch('./npcs.json?v=1').then(r=>r.json()),import(JSM+'loaders/GLTFLoader.js'),import(JSM+'utils/SkeletonUtils.js')]);
  SkU=SU;gltf=null;for(const u of URLS_XBOT){try{gltf=await new GLTFLoader().loadAsync(u);break;}catch(e){console.warn('[NPCs] Xbot não veio de',u,e);}}
  if(!gltf)throw new Error('Xbot indisponível');
  prepararClipes();criarBalao();
  for(const d of dados.npcs){try{criar(d);}catch(e){console.warn('[NPCs] não criou',d.id,e);}}
  ligarObstaculos();laco();
  window.arcanoNPCs={lista:npcs,criar,chao,dados,clipes:Object.keys(clipes)};
 }catch(e){console.warn('[NPCs] falhou ao carregar',e);}
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',iniciar);else iniciar();
})();
