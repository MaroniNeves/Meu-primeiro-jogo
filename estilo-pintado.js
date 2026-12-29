/* Estilo pintado (site v98): folhagem macia de ilustração em todo o mundo.
   1. Folhas: em vez de degraus duros e contorno, cor contínua com
      - sombra interna colorida: o miolo da copa vira um tom frio (verde → azul, laranja → vinho), não preto;
      - degradê de altura: pontas de cima mais claras e quentes, embaixo mais fundas;
      - luz atravessando a folha contra o sol e borda iluminada do lado do sol.
   2. Troncos e construções: sombra violeta suave e borda clara do lado da luz.
   3. Imagem final: névoa lilás com a distância, sombras violeta e luzes quentes; o traço preto fica só perto e leve.
   Desligar: ?estilo=antigo (ou window.arcanoEstilo.liga(false) antes de recarregar). */
(function(){
'use strict';
const T=window.THREE;if(!T)return;
const KEY='arcano.estilo';let on=true;
try{const q=/[?&]estilo=(antigo|pintado)/.exec(location.search);if(q)localStorage.setItem(KEY,q[1]);on=localStorage.getItem(KEY)!=='antigo';}catch(e){}
const U={epSol:{value:new T.Vector3(.4,.8,.4)},epDia:{value:1}};
window.arcanoEstilo={get ligado(){return on;},liga(v){try{localStorage.setItem(KEY,v?'pintado':'antigo');}catch(e){}},uniforms:U};
if(!on)return;
// matiz: gira a cor em torno do cinza (barato, sem converter para HSV)
const FUN=`
uniform vec3 epSol;uniform float epDia;
vec3 epGira(vec3 c,float a){const vec3 k=vec3(.57735);float s=sin(a),o=cos(a);return max(c*o+cross(k,c)*s+k*dot(k,c)*(1.-o),0.);}
`;
const FOLHA=`
 {
  vec3 epC=epBase;float epY=dot(epC,vec3(.299,.587,.114));
  // luz recebida, sem o desenho da folha: é ela que decide sombra ou claro
  float epI=clamp(dot(reflectedLight.directDiffuse,vec3(.333))/max(dot(diffuseColor.rgb,vec3(.333)),.03)*1.15,0.,1.);
  float epO=clamp(epAO,0.,1.);
  float epL=smoothstep(.02,.75,epI*.75+epO*.42-.12);
  float epVerde=smoothstep(-.02,.12,epC.g-max(epC.r,epC.b));
  float epMx=max(epC.r,max(epC.g,epC.b)),epAm=smoothstep(.15,.45,(min(epC.r,epC.g)-epC.b)/max(epMx,.02))*(1.-smoothstep(.12,.34,abs(epC.r-epC.g)/max(epMx,.02)));   // amarelos: sombra laranja, não marrom
  // sombra interna: verde puxa para azul-petróleo, tons quentes puxam para vinho
  vec3 epS=mix(epGira(epC,-.13)*vec3(.62,.42,.56),epGira(epC,.40)*vec3(.40,.50,.62),epVerde)*.66+vec3(.012,.014,.04);
  epS=mix(epS,epGira(epC,-.24)*vec3(.80,.62,.60),epAm*(1.-.6*epVerde));
  vec3 epM=epC*vec3(.98,.96,.94);
  vec3 epH=mix(epGira(epC,.14)*1.34,epGira(epC,-.20)*1.34,epVerde)+vec3(.05,.045,.0);
  vec3 epR=mix(epS,epM,smoothstep(0.,.52,epL));epR=mix(epR,epH,smoothstep(.50,1.,epL)*.72);
  // sol atravessando a folha quando a câmera olha contra ele
  vec3 epV=normalize(vViewPosition),epSv=normalize((viewMatrix*vec4(epSol,0.)).xyz);
  float epT=pow(clamp(dot(-epV,epSv),0.,1.),3.)*(.35+.65*epO);
  epR+=epH*epT*.42*epDia;
  float epB=smoothstep(.35,.95,dot(normalize(vNormal),epSv))*pow(1.-abs(dot(normalize(vNormal),epV)),2.);
  epR+=vec3(1.,.86,.55)*epB*.16*epDia*epO;
  float epN=clamp(dot(reflectedLight.indirectDiffuse+reflectedLight.directDiffuse,vec3(.333))/max(dot(diffuseColor.rgb,vec3(.333)),.03)*1.5,.10,1.);
  outgoingLight=epR*mix(epN,1.,epDia);
 }
`;
const SOLIDO=`
 {
  float epL=dot(outgoingLight,vec3(.299,.587,.114)),epSm=1.-smoothstep(.05,.42,epL);
  outgoingLight=mix(outgoingLight,outgoingLight*vec3(.86,.95,1.10)+vec3(.004,.010,.022)*epDia,epSm*.8);
  #if !defined(FLAT_SHADED)
   vec3 epSv=normalize((viewMatrix*vec4(epSol,0.)).xyz),epNn=normalize(vNormal);
   float epF=pow(1.-clamp(dot(epNn,normalize(vViewPosition)),0.,1.),3.);
   float epSo=1.;
   #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
    epSo=arcS;   // site v127: o contorno quente do sol também entrava na sombra e deixava a grama sombreada cinza
   #endif
   outgoingLight+=vec3(1.,.84,.62)*epF*smoothstep(.0,.6,dot(epNn,epSv))*.20*epDia*epSo;
  #endif
 }
`;
const ehFolha=m=>/leaf|leaves|folha|foliage|canopy/i.test(m.name||'')||m.userData.paintLeaf;
function gancho(s){return s.includes('#include <opaque_fragment>')?'#include <opaque_fragment>':s.includes('#include <output_fragment>')?'#include <output_fragment>':null;}
function injeta(m){
 if(!m||m.userData.estiloPintado||!m.isMeshStandardMaterial)return m;
 m.userData.estiloPintado=true;const folha=ehFolha(m),ant=m.onBeforeCompile;
 if(folha)m.userData.animeStyled=m.userData.paintLeaf=true;   // a folha não passa pelos degraus do cel-shading
 m.onBeforeCompile=function(sh,r){
  if(ant)ant.call(this,sh,r);
  let f=sh.fragmentShader;const h=gancho(f);if(!h||!f.includes('#include <common>'))return;
  Object.assign(sh.uniforms,U);
  f=f.replace('#include <common>','#include <common>'+FUN);
  if(folha){
   // guarda a cor da folha e quanto ela está para fora da copa (brilho gravado no vértice)
   f=f.replace('#include <color_fragment>',`vec3 epTx=diffuseColor.rgb;float epAO=.6;
 #include <color_fragment>
 #if defined(USE_COLOR)||defined(USE_COLOR_ALPHA)||defined(USE_INSTANCING_COLOR)
  {float mv=max(vColor.r,max(vColor.g,vColor.b));epAO=smoothstep(.42,1.02,mv);}
 #endif
 vec3 epBase=diffuseColor.rgb;
 {float mt=dot(epTx,vec3(.299,.587,.114));vec3 mc=epBase/max(dot(epBase,vec3(.299,.587,.114)),.02);epBase=mc*mix(.30,clamp(mt,.12,.62),.45);{float mx=max(mc.r,max(mc.g,mc.b));epBase*=1.+.75*smoothstep(.15,.5,(min(mc.r,mc.g)-mc.b)/mx)*(1.-smoothstep(.12,.34,abs(mc.r-mc.g)/mx));}epBase=mix(vec3(dot(epBase,vec3(.299,.587,.114))),epBase,.80);}`);
  }
  sh.fragmentShader=f.replace(h,(folha?FOLHA:SOLIDO)+h);
 };
 const k=m.customProgramCacheKey;m.customProgramCacheKey=function(){return (k?k.call(this):'')+(folha?'ep-folha-1':'ep-solido-1');};
 m.needsUpdate=true;return m;
}
// folhas: sem os 4 degraus de folhas-pintadas.js; o estilo novo assume o lugar
window.arcanoPaintLeaf=m=>{if(m&&m.isMeshStandardMaterial){m.userData.paintLeaf=true;injeta(m);}return m;};
const passa=o=>o.traverse(q=>{if(!q.isMesh||q.userData.animeOutline||(q.name&&q.name.startsWith('Tapete de grama')))return;for(const m of Array.isArray(q.material)?q.material:[q.material])if(m)injeta(m);});
(window.__animeAddHooks=window.__animeAddHooks||[]).push(passa);
(function espera(){const api=window.arcanoWaterV1226;if(!api||!api.scene){setTimeout(espera,150);return;}
 passa(api.scene);
 // site v101: construções do mundo todo na mesma paleta — pedra creme, madeira cor de mel, telhas vivas (multiplica a textura de cada material)
 (function cores(){const V=window.__vm;if(!V||!V.mats||!window.arcanoCidadePronta){setTimeout(cores,700);return;}
  const K={stone:[1.3,1.18,.94],stoneDark:[1.75,1.5,1.12],plaster:[1.16,1.1,.98],white:[1.05,1.02,.96],wood:[1.35,1.18,.95],woodDark:[2.5,1.95,1.35],woodDarkT:[2.5,1.95,1.35],woodH:[1.4,1.2,.95],log:[1.4,1.2,1],deck:[1.3,1.15,.95],
   roofTerra:[1.5,1.25,1.1],roofSlate:[1.35,1.75,2.1],roofRed:[1.6,1.25,1.1],roofTeal:[1.35,1.45,1.45],roofShake:[1.6,1.35,1.1],thatch:[1.25,1.15,.95],cobble:[1.2,1.12,.95]};
  for(const k in K){const m=V.mats[k];if(m&&m.color&&!m.userData.cor101){m.userData.cor101=1;m.color.multiply(new T.Color().setRGB(...K[k]));}}
  const N=[[/^casa timber/,[2.3,1.85,1.35]],[/^casa roof/,[1.4,1.5,1.6]],[/^casa plaster/,[1.12,1.08,.98]],[/Muralha de Aurora|Ameias da muralha|Torre da muralha|Grande port/,[1.75,1.5,1.08]]];
  const faz=()=>api.scene.traverse(o=>{if(!o.isMesh)return;const nm=(o.name||'')+'|'+((o.parent&&o.parent.name)||'');for(const [re,c] of N)if(nm.split('|').some(x=>re.test(x)))for(const m of [].concat(o.material))if(m&&m.map&&m.color&&!m.userData.cor101){m.userData.cor101=1;m.color.multiply(new T.Color().setRGB(...c));}});
  faz();setTimeout(faz,9000);})();
 setInterval(()=>{if(!document.hidden)passa(api.scene);},7000);
 (function luz(){requestAnimationFrame(luz);const c=window.arcanoAnimeSky,s=c&&c.material.uniforms.uSunDir&&c.material.uniforms.uSunDir.value;if(!s)return;
  U.epSol.value.copy(s).normalize();U.epDia.value=Math.max(.0,Math.min(1,(s.y+.08)/.28));})();
})();
})();
