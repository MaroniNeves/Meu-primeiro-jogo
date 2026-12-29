/* Reflexos de verdade (site v124)
   1. Chão molhado: pouco depois de começar a chover, calçada, pátio, píer e poças viram espelho (reflexo planar: a cena é desenhada
      de novo, de cabeça para baixo, numa imagem pequena). Dura enquanto está molhado e some em cerca de 2 minutos depois da chuva.
      Só é desenhado quando há chão desses na tela, um quadro sim, dois não; o alívio automático (luz-nova.js) desliga.
   2. Vidros: janelas refletem o lugar onde você está (árvores, casas, céu), fotografado em volta de tempos em tempos, um lado por vez.
   window.arcanoReflexos.testa(1) molha tudo na hora (para teste); testa(0) volta ao clima. Desligar: ?reflexos=0 */
(function(){
'use strict';
const T=window.THREE;if(!T||/[?&]reflexos=0/.test(location.search))return;
const mobile=/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent)||innerWidth<680;
let api,r,cena,teste=0;
const formato={minFilter:T.LinearFilter,magFilter:T.LinearFilter,generateMipmaps:false,depthBuffer:true};
const comoTela=rt=>{rt.isXRRenderTarget=true;rt.texture.colorSpace=T.SRGBColorSpace;return rt;};   // mesmos programas da tela: nada recompila quando chove
const FORA=/grama|Tapete|Tufos|n[ée]voa|chuva|Poças|Bichos|[áa]gua|^Rio |^Lago|Afluente|Canal|Po[cç]o|part[ií]cula|Partículas|Costura|Barranco|Seixos|Perguntas|Pedra da base|Pontas de pedra/i;
let some=[],someT=0;
function escondidos(){const L=[];cena.traverse(o=>{if(o.name&&FORA.test(o.name)&&!/terreno|cidade|castelo|porto/i.test(o.name)){L.push(o);return;}if(o.isMesh&&o.renderOrder===3&&o.material&&o.material.uniforms)L.push(o);});return L;}
function desenha(alvo,cam,face){const at=r.getRenderTarget(),au=r.shadowMap.autoUpdate,nu=r.shadowMap.needsUpdate,ir=r.info.autoReset;if(!some.length||performance.now()-someT>9000){some=escondidos();someT=performance.now();}
 const vis=some.map(o=>o.visible);some.forEach(o=>{o.visible=false;});r.shadowMap.autoUpdate=false;r.shadowMap.needsUpdate=false;r.info.autoReset=false;
 try{r.setRenderTarget(alvo,face||0);r.clear(true,true,true);const t0=r.info.render.triangles,c0=r.info.render.calls;r.render(cena,cam);R.custo[face==null?'chao':'vidro'+face]=[r.info.render.calls-c0,r.info.render.triangles-t0];}finally{r.setRenderTarget(at);r.shadowMap.autoUpdate=au;r.shadowMap.needsUpdate=nu;r.info.autoReset=ir;some.forEach((o,i)=>{o.visible=vis[i];});}}

// ---------- 1. espelho do chão ----------
let rt=null,esp=null,quad=0,wet=0,yChao=0,aberto=false;const tam=new T.Vector2(),dir=new T.Vector3(),olha=new T.Vector3(),bias=new T.Matrix4().set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1),pl=new T.Plane(),cp=new T.Vector4(),q4=new T.Vector4(),up=new T.Vector3(0,1,0),fr=new T.Frustum(),m4=new T.Matrix4(),cx=new T.Box3(),pc=new T.Vector3();
function temChao(cam){fr.setFromProjectionMatrix(m4.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
 const P=window.arcanoPocas;if(P)for(const p of P.pools)if(p.grow>.03&&Math.hypot(p.x-cam.position.x,p.z-cam.position.z)<30&&fr.containsPoint(pc.set(p.x,p.y,p.z)))return true;
 for(const o of window.arcanoTons.chao){if(!o.parent||!o.visible)continue;const g=o.geometry;if(!g)continue;if(!g.boundingBox)g.computeBoundingBox();cx.copy(g.boundingBox).applyMatrix4(o.matrixWorld);if(cx.min.y>yChao+.4||cx.max.y<yChao-.4||cx.distanceToPoint(cam.position)>26||!fr.intersectsBox(cx))continue;return true;}return false;}
function espelho(cam){r.getDrawingBufferSize(tam);const k=mobile?.30:.42,w=Math.max(160,Math.round(tam.x*k)),h=Math.max(96,Math.round(tam.y*k));
 if(!rt){rt=comoTela(new T.WebGLRenderTarget(w,h,formato));esp=new T.PerspectiveCamera();}if(rt.width!==w||rt.height!==h)rt.setSize(w,h);
 const y=yChao;esp.copy(cam,false);esp.layers.disable(2);esp.position.copy(cam.position);esp.position.y=2*y-cam.position.y;cam.getWorldDirection(dir);olha.copy(cam.position).add(dir);olha.y=2*y-olha.y;
 esp.up.set(cam.up.x,-cam.up.y,cam.up.z);esp.lookAt(olha);esp.far=Math.min(cam.far,mobile?110:170);esp.updateProjectionMatrix();esp.updateMatrixWorld(true);esp.matrixWorldInverse.copy(esp.matrixWorld).invert();
 // corta o que está abaixo do chão dobrando o plano de perto (sem plano de recorte: os materiais não recompilam)
 pl.setFromNormalAndCoplanarPoint(up,olha.set(0,y+.02,0)).applyMatrix4(esp.matrixWorldInverse);cp.set(pl.normal.x,pl.normal.y,pl.normal.z,pl.constant);const e=esp.projectionMatrix.elements;
 q4.set((Math.sign(cp.x)+e[8])/e[0],(Math.sign(cp.y)+e[9])/e[5],-1,(1+e[10])/e[14]);cp.multiplyScalar(2/cp.dot(q4));e[2]=cp.x;e[6]=cp.y;e[10]=cp.z+1;e[14]=cp.w;esp.projectionMatrixInverse.copy(esp.projectionMatrix).invert();
 const U=window.arcanoTons.plano,f=U.uPlaF.value;U.uPla.value=U.VAZIO;U.uPlaF.value=0;window.arcanoEspelhoChao=true;
 try{desenha(rt,esp);}finally{window.arcanoEspelhoChao=false;U.uPla.value=rt.texture;U.uPlaF.value=f;}
 U.uPlaM.value.copy(bias).multiply(esp.projectionMatrix).multiply(esp.matrixWorldInverse);U.uPlaY.value=y;R.espelhos++;}

// ---------- 2. vidros ----------
const V={cubo:{value:null},on:{value:0},sol:null,dia:null,den:{value:0}},feitos=new WeakSet();let cubo=null,cc=null,face=6,foto=new T.Vector3(1e9,0,0),fotoSol=9;
const EH=m=>m.userData.vidro||(/casa vidro|vidro|vidra[cç]a|janela/i.test(m.name||'')&&!/lanterna/i.test(m.name||'')?1:0);
function vidro(o){if(!o||!o.traverse)return;o.traverse(q=>{if(!q.isMesh)return;for(const m of Array.isArray(q.material)?q.material:[q.material]){if(!m||feitos.has(m)||!(m.isMeshStandardMaterial||m.isMeshToonMaterial))continue;const k=EH(m);if(!k)continue;feitos.add(m);R.vidros++;
  const ant=m.onBeforeCompile,ch=m.customProgramCacheKey,uK={value:k};
  m.onBeforeCompile=function(sh,rr){if(ant)ant.call(this,sh,rr);const g=['#include <opaque_fragment>','#include <output_fragment>'].find(x=>sh.fragmentShader.includes(x));if(!g||!sh.vertexShader.includes('#include <project_vertex>'))return;
   Object.assign(sh.uniforms,{vCubo:V.cubo,vOn:V.on,vSol:V.sol,vDia:V.dia,vDen:V.den,vK:uK});
   sh.vertexShader='varying vec3 vVid;\n'+sh.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n{vec4 q=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nq=instanceMatrix*q;\n#endif\nvVid=(modelMatrix*q).xyz;}');
   sh.fragmentShader='varying vec3 vVid;uniform samplerCube vCubo;uniform float vOn,vDia,vDen,vK;uniform vec3 vSol;\n'+sh.fragmentShader.replace(g,`{vec3 n=normalize(cross(dFdx(vVid),dFdy(vVid))),v=normalize(vVid-cameraPosition);if(dot(n,v)>0.)n=-n;
    // cada vidro tem a sua inclinação, e o vidro antigo ondula um pouco
    vec3 pn=floor(vVid*2.2+n*.2);float a=fract(sin(dot(pn,vec3(12.9,78.2,37.7)))*43758.5),b=fract(a*57.31);
    n=normalize(n+vec3(a-.5,b-.5,fract(b*31.7)-.5)*.075+vec3(sin(vVid.y*9.+vVid.x*3.),sin(vVid.x*7.+vVid.z*8.),sin(vVid.y*8.+2.))*.012);
    vec3 rf=reflect(v,n);float fr=.045+.955*pow(1.-clamp(dot(-v,n),0.,1.),5.);
    vec3 c=textureCube(vCubo,rf).rgb;c=c*c*(.7*c+.3);float lumi=dot(totalEmissiveRadiance,vec3(.333));
    float k=vOn*vK*(.40+.60*fr)*(1.-.6*vDen)*(1.-.75*smoothstep(.12,.7,lumi));
    outgoingLight=mix(outgoingLight,c,k);
    float s=max(dot(rf,normalize(vSol)),0.);outgoingLight+=vec3(1.,.93,.80)*(pow(s,900.)*7.+pow(s,60.)*.22)*vDia*vK*(1.-vDen);
    #ifdef USE_TRANSMISSION
    #endif
    diffuseColor.a=max(diffuseColor.a,min(1.,diffuseColor.a+k*.6));}
   `+g);};
  m.customProgramCacheKey=function(){return (ch?ch.call(this):'')+'|'+(ant?String(ant).length:0)+'vidro1';};m.needsUpdate=true;}});}
let pesados=[];
function lado(cam){if(!cubo){cubo=new T.WebGLCubeRenderTarget(mobile?96:160,formato);comoTela(cubo);cubo.texture.colorSpace=T.SRGBColorSpace;V.cubo.value=cubo.texture;cc=new T.CubeCamera(.4,60,cubo);cena.add(cc);cc.name='Foto para os vidros';}
 if(face===6)return;
 if(face===0){foto.copy(cam.position);cc.position.copy(cam.position);cc.position.y+=.6;cc.updateMatrixWorld(true);pesados=[];const K=window.arcanoCorte;if(K&&K.recs)for(const [o] of K.recs){const g=o.geometry,t=(g.index?g.index.count:g.attributes.position.count)/3;if(/Paredão|Flores|arbust|cogumelo|pedr|seixo/i.test(o.name||'')||t*o.count>6e4)pesados.push(o);}}
 const g=api.getGrassPlayer&&api.getGrassPlayer(),c=g&&g.character,cv=c&&c.visible,vs=pesados.map(o=>o.visible);if(c)c.visible=false;pesados.forEach(o=>{o.visible=false;});const on=V.on.value,ct=V.cubo.value;V.on.value=0;V.cubo.value=vazio;
 const U=window.arcanoTons&&window.arcanoTons.plano,f=U&&U.uPlaF.value;if(U)U.uPlaF.value=0;
 try{desenha(cubo,cc.children[face],face);}finally{if(c)c.visible=cv;pesados.forEach((o,i)=>{o.visible=vs[i];});V.on.value=on;V.cubo.value=ct;if(U)U.uPlaF.value=f;}
 if(++face===6){V.on.value=1;R.fotos++;}}
const vazio=(()=>{const d=()=>{const t=document.createElement('canvas');t.width=t.height=1;return t;};const t=new T.CubeTexture([d(),d(),d(),d(),d(),d()]);t.needsUpdate=true;return t;})();

const R=window.arcanoReflexos={espelhos:0,fotos:0,vidros:0,custo:{},V,testa(v){teste=v;if(v)wet=1;},get rt(){return rt;},get cubo(){return cubo;},get molhado(){return wet;},refaz(){face=0;}};
(function espera(){api=window.arcanoWaterV1226;if(!api||!api.scene||!api.renderer||!window.arcanoTons||!window.arcanoTons.plano){setTimeout(espera,300);return;}
 r=api.renderer;cena=api.scene;if(!r.capabilities.isWebGL2)return;const E=window.arcanoEstilo&&window.arcanoEstilo.uniforms;V.sol=E?E.epSol:{value:new T.Vector3(.4,.8,.4)};V.dia=E?E.epDia:{value:1};V.cubo.value=vazio;
 vidro(cena);(window.__animeAddHooks=window.__animeAddHooks||[]).push(vidro);setInterval(()=>{if(!document.hidden)vidro(cena);},7000);
 let ant=performance.now(),espera2=0,vazia=0;
 (function laco(agora){requestAnimationFrame(laco);const dt=Math.min(.1,(agora-ant)/1000);ant=agora;if(document.hidden||window.arcanoIntroAtiva||r.getRenderTarget())return;
  const cam=api.getMainCamera&&api.getMainCamera();if(!cam)return;const U=window.arcanoTons.plano,LN=window.arcanoLuzNova,den=LN&&LN.dentro||0,ql=api.getGraphicsQuality?api.getGraphicsQuality():'balanced';V.den.value=den;quad++;
  // molhado: enche em ~10 s de chuva, seca em ~2 min
  let ch=0;try{const e=window.arcanoClima&&window.arcanoClima.estado;ch=e&&e.chovendo&&e.nivel>0?1:0;}catch(e){}if(teste)ch=1;
  wet=ch?Math.min(1,wet+dt/10):Math.max(0,wet-dt/115);U.uPlaT.value=(agora/1000)%600;U.uPlaC.value+=((ch&&!den?1:0)-U.uPlaC.value)*Math.min(1,dt*2);
  const g=api.getGrassPlayer&&api.getGrassPlayer(),jog=g&&document.body.classList.contains('play-active')?g.position:null;
  let y=jog?jog.y:null;if(y==null){const H=window.arcanoChaoPes||window.arcanoIslandHeight;y=H?H(cam.position.x,cam.position.z):0;}if(teste&&R.y!=null)y=R.y;
  if(Math.abs(y-yChao)>.3)yChao=y;else yChao+=(y-yChao)*.1;
  const alvo=wet*(1-den)*(LN&&LN.alivio>0?0:1);
  if(alvo>.02&&cam.position.y>yChao+.15){if(quad%12===0)aberto=temChao(cam);if(aberto&&(quad%(mobile?3:2)===0||!rt))espelho(cam);U.uPlaF.value=rt&&aberto?Math.min(1,alvo*1.15):0;}else U.uPlaF.value=0;
  // vidros: nova foto a cada ~28 m andados ou quando o sol muda; um lado a cada 14 quadros
  if(ql!=='low'||!V.on.value){const s=V.sol.value.y;if(face===6&&(agora-espera2>9000)&&(foto.distanceTo(cam.position)>28||Math.abs(s-fotoSol)>.12)&&!(LN&&LN.alivio>1&&V.on.value)&&den<.5){face=0;fotoSol=s;espera2=agora;}
   if(face<6&&quad%(V.on.value?14:5)===1)try{lado(cam);}catch(e){face=6;console.warn('[Reflexos] vidro',e);}}
 })(ant);
})();
})();
