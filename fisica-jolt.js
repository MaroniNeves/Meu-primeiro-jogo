/* Objetos com física (site v99), com o Jolt Physics (bibliotecas/jolt, licença MIT).
   Caixotes, barris e abóboras em três lugares: dá para empurrar, derrubar a pilha e espalhar com as magias (teclas 1, 2 e 3).
   - A biblioteca (uns 3 MB) só é baixada quando o jogador chega perto do primeiro lugar.
   - Chão: relevo do jogo medido em volta; paredes: as faces de construção que a câmera já conhece (camera-colisao.js).
   - Longe do lugar a física dele para; quem ficou muito longe volta à posição inicial. */
(function(){
'use strict';
const T=window.THREE;if(!T)return;
const LUGARES=[{n:'Início',x:7,z:-11.5,r:8},{n:'Feira do Portão',x:-9,z:-126,r:12},{n:'Praça do Poço',x:-80,z:-161,r:12}];
const LIGA=26,VE=75,raiz=new URL('./',document.currentScript?document.currentScript.src:location.href).href;
const est=window.arcanoFisica={lugares:LUGARES,pronta:false,ms:0};
const mov=1,fixo=0;let J=null,mundo=null,BI=null,jol=null,jogC=null,api=null,carrega=null;
/* ---- aparência ---- */
function madeira(cor){const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');g.fillStyle=cor;g.fillRect(0,0,128,128);
 for(let i=0;i<4;i++){g.fillStyle='rgba(40,22,10,.55)';g.fillRect(0,i*32,128,2.5);for(let k=0;k<9;k++){g.fillStyle='rgba('+(k%2?'60,34,16':'255,214,160')+',.13)';g.fillRect(0,i*32+4+k*3,128,1.4);}}
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t;}
function modelos(){
 const mC=new T.MeshStandardMaterial({map:madeira('#a9794a'),roughness:1}),mB=new T.MeshStandardMaterial({map:madeira('#8a5c36'),roughness:1}),mA=new T.MeshStandardMaterial({color:'#e8862e',roughness:.9});
 {const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');g.drawImage(mC.map.image,0,0);g.fillStyle='#7a5230';for(const r of [[0,0,128,15],[0,113,128,15],[0,0,15,128],[113,0,15,128]])g.fillRect(...r);g.save();g.translate(64,64);g.rotate(-Math.PI/4);g.fillRect(-74,-7,148,14);g.restore();g.fillStyle='#3a2616';for(const x of [7,121])for(const y of [7,121]){g.beginPath();g.arc(x,y,2.6,0,7);g.fill();}
  mC.map=new T.CanvasTexture(c);mC.map.colorSpace=T.SRGBColorSpace;}
 const perfil=[[0,-.45],[.27,-.45],[.3,-.3],[.335,0],[.3,.3],[.27,.45],[0,.45]].map(p=>new T.Vector2(...p)),gB=new T.LatheGeometry(perfil,16);
 {const p=gB.attributes.position,c=new Float32Array(p.count*3);for(let i=0;i<p.count;i++)c.set([1,1,1],i*3);gB.setAttribute('color',new T.BufferAttribute(c,3));}
 const gA=new T.SphereGeometry(.26,20,12);{const p=gA.attributes.position;for(let i=0;i<p.count;i++){const a=Math.atan2(p.getZ(i),p.getX(i)),k=.93+.07*Math.abs(Math.cos(a*4));p.setXYZ(i,p.getX(i)*k,p.getY(i)*.86,p.getZ(i)*k);}gA.computeVertexNormals();}
 const aro=new T.TorusGeometry(.325,.016,6,18);aro.rotateX(Math.PI/2);
 return {caixa:[[new T.BoxGeometry(.6,.6,.6),mC]],barril:[[gB,mB],[aro.clone().translate(0,.17,0),new T.MeshStandardMaterial({color:'#4b4a52',roughness:.6})],[aro.clone().translate(0,-.17,0),new T.MeshStandardMaterial({color:'#4b4a52',roughness:.6})]],
  abobora:[[gA,mA],[new T.CylinderGeometry(.025,.045,.12,7).translate(0,.25,0),new T.MeshStandardMaterial({color:'#5d7a34',roughness:1})]]};
}
// pilha: 3-2-1 caixotes, barris e abóboras em volta
const PECAS=[...[-.62,0,.62].map(x=>['caixa',x,.3,0]),...[-.31,.31].map(x=>['caixa',x,.91,0]),['caixa',0,1.52,0],['barril',-1.5,.45,.3],['barril',-1.6,.45,1.05],['barril',1.55,.45,.2],['abobora',.5,.24,1],['abobora',-.4,.24,1.05],['abobora',1.2,.24,1.2]];
function monta(L){
 const H=window.arcanoChaoPes;L.y=H(L.x,L.z);const M=est.modelos||(est.modelos=modelos());L.itens=PECAS.map(([t,x,y,z],i)=>{const px=L.x+x,pz=L.z+z;return {t,casa:[px,H(px,pz)+y+.02,pz],p:new T.Vector3(px,H(px,pz)+y,pz),q:new T.Quaternion(),c:null};});
 // a pilha usa a mesma base para não nascer torta
 const base=Math.max(...L.itens.slice(0,3).map(i=>i.casa[1]));L.itens.forEach((it,i)=>{if(i<6){it.casa[1]=base+PECAS[i][2]-.3;it.p.y=it.casa[1];}});
 L.g=new T.Group();L.g.name='Física · '+L.n;L.im=[];for(const t in M)for(const [g,m] of M[t]){const its=L.itens.filter(i=>i.t===t),im=new T.InstancedMesh(g,m,its.length);im.frustumCulled=false;im.castShadow=true;im.receiveShadow=true;L.im.push([im,its]);L.g.add(im);}
 api.scene.add(L.g);desenha(L);
}
const Mx=new T.Matrix4(),um=new T.Vector3(1,1,1);
function desenha(L){for(const [im,its] of L.im){its.forEach((i,k)=>im.setMatrixAt(k,Mx.compose(i.p,i.q,um)));im.instanceMatrix.needsUpdate=true;}}
/* ---- física ---- */
async function carregaJolt(){
 const f=(await import(raiz+'bibliotecas/jolt/jolt-physics.wasm.js')).default;J=await f({locateFile:p=>raiz+'bibliotecas/jolt/'+p});
 const s=new J.JoltSettings(),par=new J.ObjectLayerPairFilterTable(2);par.EnableCollision(fixo,mov);par.EnableCollision(mov,mov);
 const bp=new J.BroadPhaseLayerInterfaceTable(2,2);bp.MapObjectToBroadPhaseLayer(fixo,new J.BroadPhaseLayer(0));bp.MapObjectToBroadPhaseLayer(mov,new J.BroadPhaseLayer(1));
 s.mObjectLayerPairFilter=par;s.mBroadPhaseLayerInterface=bp;s.mObjectVsBroadPhaseLayerFilter=new J.ObjectVsBroadPhaseLayerFilterTable(bp,2,par,2);
 jol=new J.JoltInterface(s);J.destroy(s);mundo=jol.GetPhysicsSystem();BI=mundo.GetBodyInterface();
 jogC=corpo(new J.CapsuleShape(.55,.3),[0,-50,0],J.EMotionType_Kinematic,mov);
}
function corpo(forma,p,tipo,camada,kg,r,atrito){
 const P=new J.RVec3(...p),R=new J.Quat(0,0,0,1),c=new J.BodyCreationSettings(forma,P,R,tipo,camada);
 if(kg){c.mOverrideMassProperties=J.EOverrideMassProperties_CalculateInertia;c.mMassPropertiesOverride.mMass=kg;c.mAngularDamping=.35;c.mLinearDamping=.12;}
 c.mFriction=atrito||.7;c.mRestitution=r||.05;const b=BI.CreateBody(c);J.destroy(c);J.destroy(P);J.destroy(R);BI.AddBody(b.GetID(),tipo===J.EMotionType_Static?J.EActivation_DontActivate:J.EActivation_Activate);return b;
}
function malha(tris){const l=new J.TriangleList();const n=tris.length/9;l.resize(n);for(let i=0;i<n;i++){const t=l.at(i);for(let v=0;v<3;v++){const q=t.get_mV(v);q.x=tris[i*9+v*3];q.y=tris[i*9+v*3+1];q.z=tris[i*9+v*3+2];}}
 const m=new J.PhysicsMaterialList(),s=new J.MeshShapeSettings(l,m),r=s.Create();if(r.HasError())throw new Error('malha: '+r.GetError().c_str());const f=r.Get();f.AddRef();J.destroy(l);J.destroy(m);return f;}
function ergue(L){
 const H=window.arcanoChaoPes,R=L.r+4,D=.5,n=Math.round(2*R/D),h=[];for(let j=0;j<=n;j++)for(let i=0;i<=n;i++)h.push(H(L.x-R+i*D,L.z-R+j*D));
 const t=[],v=(i,j)=>t.push(L.x-R+i*D,h[j*(n+1)+i],L.z-R+j*D);for(let j=0;j<n;j++)for(let i=0;i<n;i++){v(i,j);v(i,j+1);v(i+1,j);v(i+1,j);v(i,j+1);v(i+1,j+1);}
 const paredes=window.arcanoCameraMalha&&window.arcanoCameraMalha.facesPerto?window.arcanoCameraMalha.facesPerto(L.x,L.z,R):[];
 L.fixos=[corpo(malha(t),[0,0,0],J.EMotionType_Static,fixo,0,0,.8)];if(paredes.length)L.fixos.push(corpo(malha(paredes),[0,0,0],J.EMotionType_Static,fixo));
 // cerca invisível: nada sai rolando até o rio
 for(const [x,z,a,b] of [[-L.r,0,.2,L.r],[L.r,0,.2,L.r],[0,-L.r,L.r,.2],[0,L.r,L.r,.2]]){const e=new J.Vec3(a,6,b);L.fixos.push(corpo(new J.BoxShape(e,.05),[L.x+x,L.y,L.z+z],J.EMotionType_Static,fixo));J.destroy(e);}
 for(const i of L.itens){let f,kg,r=0,at=.7;if(i.t==='caixa'){const e=new J.Vec3(.3,.3,.3);f=new J.BoxShape(e,.02);J.destroy(e);kg=14;}else if(i.t==='barril'){f=new J.CylinderShape(.45,.32,.03);kg=18;}else{f=new J.SphereShape(.245);kg=4;r=.25;at=.5;}
  i.c=corpo(f,i.casa,J.EMotionType_Dynamic,mov,kg,r,at);}
 L.ligado=true;
}
function volta(L){const z=new J.Vec3(0,0,0),R=new J.Quat(0,0,0,1);for(const i of L.itens){const P=new J.RVec3(...i.casa);BI.SetPositionAndRotation(i.c.GetID(),P,R,J.EActivation_Activate);BI.SetLinearVelocity(i.c.GetID(),z);BI.SetAngularVelocity(i.c.GetID(),z);J.destroy(P);}J.destroy(z);J.destroy(R);}
function le(L){for(const i of L.itens){const p=i.c.GetPosition(),q=i.c.GetRotation();i.p.set(p.GetX(),p.GetY(),p.GetZ());i.q.set(q.GetX(),q.GetY(),q.GetZ(),q.GetW());
  if(i.p.y<L.y-6){const P=new J.RVec3(...i.casa);BI.SetPosition(i.c.GetID(),P,J.EActivation_Activate);J.destroy(P);}}desenha(L);}
// magia: empurra o que estiver num cone à frente do jogador
est.impulso=(x,y,z,dir,forca,alc)=>{if(!J)return 0;let n=0;for(const L of LUGARES)if(L.ligado)for(const i of L.itens){const dx=i.p.x-x,dz=i.p.z-z,d=Math.hypot(dx,dz);if(d>alc||d<.05)continue;const fr=(dx*Math.sin(dir)+dz*Math.cos(dir))/d;if(fr<.45)continue;
 const k=forca*(1-.6*d/alc)*(i.t==='abobora'?4:15),v=new J.Vec3(dx/d*k,k*.55,dz/d*k);BI.ActivateBody(i.c.GetID());BI.AddImpulse(i.c.GetID(),v);J.destroy(v);n++;}return n;};
let ultMagia=0;function magia(){const g=api&&api.getGrassPlayer&&api.getGrassPlayer(),t=performance.now();if(!g||window.arcanoPausa||t-ultMagia<350)return;ultMagia=t;setTimeout(()=>est.impulso(g.position.x,g.position.y,g.position.z,g.heading,6.5,9),320);}
addEventListener('keydown',e=>{if(!e.repeat&&/^[123]$/.test(e.key)&&document.body.classList.contains('play-active'))magia();});
addEventListener('pointerdown',e=>{const b=e.target&&e.target.closest&&e.target.closest('[data-spell],.magic-button,[id^="gameSpell"],[id^="mageSpell"]');if(b)magia();},true);
function anda(){
 let ant=performance.now(),acum=0,falhou=false;
 (function f(t){requestAnimationFrame(f);const dt=Math.min(.1,Math.max(0,(t-ant)/1000));ant=t;const g=api.getGrassPlayer&&api.getGrassPlayer(),cam=api.getMainCamera();if(!cam||document.hidden)return;
  for(const L of LUGARES)L.g.visible=Math.hypot(L.x-cam.position.x,L.z-cam.position.z)<VE;
  if(!g||window.arcanoPausa||falhou)return;const P=g.position;
  const L=LUGARES.find(l=>Math.hypot(l.x-P.x,l.z-P.z)<LIGA);
  for(const l of LUGARES)if(l.ligado&&l!==L&&Math.hypot(l.x-P.x,l.z-P.z)>VE+10&&!l.arrumado){volta(l);l.arrumado=true;for(const i of l.itens){i.p.set(...i.casa);i.q.identity();}desenha(l);}
  if(!L)return;
  if(!J){if(!carrega)carrega=carregaJolt().then(()=>{est.pronta=true;}).catch(e=>{falhou=true;console.warn('[Física] Jolt não carregou:',e);});return;}
  if(!est.pronta)return;if(!L.ligado){if(!window.arcanoCameraMalha||!window.arcanoCameraMalha.pronta)return;ergue(L);}
  L.arrumado=false;const t0=performance.now();
  // o corpo do jogador acompanha o personagem e empurra
  const Rq=new J.Quat(0,0,0,1),Pv=new J.RVec3(P.x,P.y+.87,P.z),c=jogC.GetPosition(),longe=Math.hypot(c.GetX()-P.x,c.GetZ()-P.z)>2||Math.abs(c.GetY()-P.y-.87)>2;
  if(longe)BI.SetPosition(jogC.GetID(),Pv,J.EActivation_Activate);else BI.MoveKinematic(jogC.GetID(),Pv,Rq,Math.max(dt,1/120));
  J.destroy(Rq);J.destroy(Pv);jol.Step(Math.max(dt,1/120),dt>1/50?Math.min(4,Math.ceil(dt*60)):1);le(L);est.ms=est.ms*.95+(performance.now()-t0)*.05;
 })(ant);
}
(function espera(){api=window.arcanoWaterV1226;if(!api||!window.arcanoCidadePronta||!window.arcanoChaoPes||!api.getGrassPlayer()){setTimeout(espera,900);return;}
 for(const L of LUGARES)monta(L);anda();})();
})();
