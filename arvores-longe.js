/* Árvores ao longe em imagem (site v107).
   Cada modelo de árvore é fotografado aqui mesmo, no jogo, de 8 ângulos e em 4 giros, com os materiais e a luz do momento,
   numa folha de imagens com transparência (o mesmo que um PNG, só que sempre com a cor e o sol da hora).
   Longe, a árvore é um retângulo com a foto do ângulo certo: 2 triângulos no lugar de centenas ou milhares.
   A troca só acontece quando a foto tem mais pixels do que a árvore ocupa na tela, para não haver perda.
   As fotos vão sendo refeitas aos poucos; se a luz muda de repente (hora, chuva), são refeitas em seguida.
   ?semimagens=1 desliga. */
(function(){
'use strict';
const T=window.THREE,movel=/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent)||innerWidth<680;
const L=window.arcanoLonge={ligado:!!T&&!/[?&](semimagens|semcorte)=1/.test(location.search),pronto:false,prepara(){},comeca(){},termina(){},poe(){return false;},distancia(){return 1e9;}};
if(!L.ligado)return;
const V=8,G=4,TILE=movel?80:128,TAU=Math.PI*2,MIN=movel?60:112;
let api,r,cena,mods,idx,atlas,tira,cols,lins,im,mat,fim=null,fila=[],volta=0,assinatura=null,ultima=0,n=0,cap=0;
const M=new T.Matrix4(),q0=new T.Quaternion(),P=new T.Vector3(),S=new T.Vector3(),tam=new T.Vector2(),C=new T.Color();
const cam=new T.OrthographicCamera(-1,1,1,-1,.1,200),grp=new T.Group(),copia=new T.Scene(),cc=new T.OrthographicCamera(-1,1,1,-1,0,1);
let quad=null;
L.prepara=(a,ms,pronto)=>{api=a;r=a.renderer;cena=a.scene;mods=ms;fim=pronto;idx=new Map();if(!r.capabilities.isWebGL2){L.ligado=false;return;}
 // enquadramento de cada modelo: quadrado que cabe a árvore em qualquer giro
 const b=new T.Box3(),v=new T.Vector3();
 mods.forEach((m,i)=>{idx.set(m.k,i);let R=0,y0=1e9,y1=-1e9;for(const p of m.partes){const A=p.geometry.attributes.position,st=Math.max(1,Math.floor(A.count/4000));for(let k=0;k<A.count;k+=st){v.fromBufferAttribute(A,k).applyMatrix4(p.rel);R=Math.max(R,Math.hypot(v.x,v.z));y0=Math.min(y0,v.y);y1=Math.max(y1,v.y);}}
  m.S=Math.max(2*R,y1-y0)*1.05+.1;m.cy=(y0+y1)/2;});
 const N=mods.length*G,maxT=r.capabilities.maxTextureSize;cols=Math.min(Math.floor(Math.min(maxT,movel?2560:4096)/(TILE*V)),N);lins=Math.ceil(N/cols);
 if(lins*TILE>maxT){L.ligado=false;console.warn('[Longe] folha grande demais');return;}
 const op={minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthBuffer:false};
 atlas=new T.WebGLRenderTarget(cols*V*TILE,lins*TILE,Object.assign({},op,{minFilter:T.LinearMipmapLinearFilter,generateMipmaps:true}));
 tira=new T.WebGLRenderTarget(V*TILE*2,TILE*2,Object.assign({},op,{depthBuffer:true}));tira.isXRRenderTarget=true;tira.texture.colorSpace=T.SRGBColorSpace;   // os materiais gravam a mesma cor que gravam na tela
 quad=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:{t:{value:tira.texture}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'varying vec2 u;uniform sampler2D t;void main(){gl_FragColor=texture2D(t,u);}',depthTest:false,depthWrite:false,blending:T.NoBlending,toneMapped:false}));quad.frustumCulled=false;copia.add(quad);
 grp.name='Foto das árvores';grp.visible=false;cena.add(grp);
 mat=new T.ShaderMaterial({name:'Árvore ao longe (imagem)',fog:true,toneMapped:false,alphaToCoverage:true,side:T.DoubleSide,
  uniforms:T.UniformsUtils.merge([T.UniformsLib.fog,{tA:{value:null},gr:{value:new T.Vector2(cols,lins)},px:{value:.5/TILE}}]),
  vertexShader:`varying vec2 vU;varying float vI;varying float vF;varying float vL;
  #include <fog_pars_vertex>
  void main(){vec3 c=instanceMatrix[3].xyz;float s=length(instanceMatrix[0].xyz);vec2 d=cameraPosition.xz-c.xz;d/=max(length(d),.001);
   vec3 lado=vec3(d.y,0.,-d.x);vec4 mvPosition=viewMatrix*vec4(c+(lado*position.x+vec3(0.,1.,0.)*position.y)*s,1.);gl_Position=projectionMatrix*mvPosition;
   float f=fract(atan(d.x,d.y)/6.2831853+1.)*8.;vI=floor(f);vF=fract(f);vL=floor(instanceColor.r+.5);vU=uv;
   #include <fog_vertex>
  }`,
  fragmentShader:`uniform sampler2D tA;uniform vec2 gr;uniform float px;varying vec2 vU;varying float vI;varying float vF;varying float vL;
  #include <fog_pars_fragment>
  vec4 foto(float k,vec2 gx,vec2 gy){vec2 o=vec2(mod(vL,gr.x),floor(vL/gr.x));vec2 u=clamp(vU,vec2(px),vec2(1.-px));vec2 e=1./vec2(gr.x*8.,gr.y);return textureGrad(tA,vec2((o.x*8.+mod(k,8.)+u.x)*e.x,(o.y+u.y)*e.y),gx*e,gy*e);}
  void main(){vec2 gx=dFdx(vU),gy=dFdy(vU);float m=smoothstep(.3,.7,vF);vec4 t=mix(foto(vI,gx,gy),foto(vI+1.,gx,gy),m);
   float a=clamp((t.a-.42)/max(fwidth(t.a),.0001)+.5,0.,1.);if(a<.02)discard;gl_FragColor=vec4(t.rgb/max(t.a,.004),a);
   #include <fog_fragment>
  }`});
 mat.uniforms.tA.value=atlas.texture;
 for(let i=0;i<N;i++)fila.push(i);
 setTimeout(passo,1200);};
/* fotografa um giro de um modelo: 8 ângulos lado a lado */
function fotografa(l,ultimo){const m=mods[Math.floor(l/G)],giro=(l%G)/G*TAU;
 while(grp.children.length)grp.remove(grp.children[0]);for(const p of m.partes){const q=m.malhas||(m.malhas=[]);let o=q.find(x=>x.userData.p===p);if(!o){o=new T.Mesh(p.geometry,p.material);o.userData.p=p;o.userData.semContorno=o.userData.animeOutline=true;o.matrixAutoUpdate=false;o.matrix.copy(p.rel);o.frustumCulled=false;q.push(o);}if(o.material!==p.material)o.material=p.material;grp.add(o);}
 grp.position.set(0,-900,0);grp.rotation.set(0,giro,0);grp.updateMatrixWorld(true);
 const vis=cena.children.map(o=>o.visible),fundo=cena.background,amb=cena.environment,f=cena.fog,fn=f&&f.near,ff=f&&f.far,rt0=r.getRenderTarget(),auto=r.shadowMap.autoUpdate,nu=r.shadowMap.needsUpdate,ac=r.autoClear,ca=r.getClearAlpha(),ir=r.info.autoReset;r.getClearColor(C);const cor=C.getHex();
 try{window.arcanoAssando=true;cena.children.forEach(o=>{if(o!==grp&&!o.isLight&&!temLuz(o))o.visible=false;});grp.visible=true;cena.background=null;if(f&&f.isFog){f.near=1e6;f.far=2e6;}r.shadowMap.autoUpdate=false;r.shadowMap.needsUpdate=false;r.info.autoReset=false;r.autoClear=false;r.setClearColor(0,0);
  const h=m.S/2;cam.left=cam.bottom=-h;cam.right=cam.top=h;cam.near=.1;cam.far=m.S*4;cam.updateProjectionMatrix();
  tira.scissorTest=false;tira.viewport.set(0,0,V*TILE*2,TILE*2);r.setRenderTarget(tira);r.clear(true,true,true);
  for(let k=0;k<V;k++){const a=k/V*TAU,D=m.S*2;cam.position.set(Math.sin(a)*D,-900+m.cy+D*.07,Math.cos(a)*D);cam.lookAt(0,-900+m.cy,0);cam.updateMatrixWorld();tira.viewport.set(k*TILE*2,0,TILE*2,TILE*2);r.setRenderTarget(tira);r.render(cena,cam);}
  tira.viewport.set(0,0,V*TILE*2,TILE*2);const cx=l%cols,cy=Math.floor(l/cols);atlas.texture.generateMipmaps=ultimo;atlas.viewport.set(cx*V*TILE,cy*TILE,V*TILE,TILE);r.setRenderTarget(atlas);r.render(copia,cc);
 }catch(e){console.warn('[Longe]',e);L.ligado=L.pronto=false;}
 finally{r.setRenderTarget(rt0);cena.children.forEach((o,i)=>{if(i<vis.length)o.visible=vis[i];});grp.visible=false;cena.background=fundo;if(f&&f.isFog){f.near=fn;f.far=ff;}r.shadowMap.autoUpdate=auto;r.shadowMap.needsUpdate=nu;r.autoClear=ac;r.setClearColor(cor,ca);r.info.autoReset=ir;window.arcanoAssando=false;}}
let comLuz=null;function temLuz(o){if(!comLuz){comLuz=new WeakMap();}let v=comLuz.get(o);if(v===undefined){v=false;o.traverse(q=>{if(q.isLight)v=true;});comLuz.set(o,v);}return v;}
// o que a luz tem de importante para a foto
function luz(){const s=[];const E=window.arcanoEstilo;if(E&&E.uniforms){const d=E.uniforms.epSol.value;s.push(d.x*2.2,d.y*2.2,d.z*2.2,E.uniforms.epDia.value*2);}for(const o of cena.children)if(o.isLight){const k=o.intensity*.5;s.push(k*o.color.r,k*o.color.g,k*o.color.b);}return s;}
const difere=(a,b)=>{if(!a||a.length!==b.length)return 9;let d=0;for(let i=0;i<a.length;i++)d+=Math.abs(a[i]-b[i]);return d;};
function passo(){if(!L.ligado)return;let espera=40;
 if(!document.hidden&&!window.arcanoIntroAtiva){const agora=luz();
  if(!fila.length&&difere(assinatura,agora)>.07){assinatura=agora;for(let i=0;i<mods.length*G;i++)fila.push(i);}   // o sol andou ~2°: outra rodada, devagar; mudança brusca: depressa
  if(fila.length){if(!assinatura)assinatura=agora;const pressa=!L.pronto||difere(assinatura,agora)>.5||L.brusco;const k=!L.pronto?3:1;
   requestAnimationFrame(()=>{for(let i=0;i<k&&fila.length;i++){const l=fila.shift();fotografa(l,!fila.length);}if(!fila.length){L.brusco=false;if(!L.pronto){L.pronto=true;console.info('[Longe] '+mods.length+' árvores fotografadas em '+atlas.width+'×'+atlas.height);if(fim)fim();}}});
   espera=pressa?16:110;}
  else espera=400;
  if(L.antes&&difere(L.antes,agora)>.6)L.brusco=true;L.antes=agora;}
 setTimeout(passo,espera);}
/* lista de árvores */
L.distancia=(k,e)=>{const m=mods[idx.get(k)];if(!m)return 1e9;const c=api.getMainCamera();return Math.max(MIN,r.getDrawingBufferSize(tam).y/(2*Math.tan(c.fov*Math.PI/360))*m.S*e/(TILE*.95));};   // onde a foto passa a ter pixels de sobra
let lista=[];
L.comeca=()=>{lista=[];};
L.poe=(k,x,y,z,rot,e)=>{const i=idx.get(k);if(i===undefined)return false;lista.push(i,x,y,z,rot,e);return true;};
L.termina=()=>{n=lista.length/6;if(!im||cap<n){if(im){im.parent&&im.parent.remove(im);im.dispose();}cap=Math.ceil(n*1.25)+64;const g=new T.PlaneGeometry(1,1);g.boundingSphere=new T.Sphere(new T.Vector3(),.72);im=new T.InstancedMesh(g,mat,cap);im.instanceColor=new T.InstancedBufferAttribute(new Float32Array(cap*3),3);im.name='Árvores ao longe (imagens)';im.frustumCulled=false;im.castShadow=im.receiveShadow=false;im.userData.semCongelar=im.userData.semContorno=true;cena.getObjectByName('Floresta da Ilha Central').add(im);}
 for(let i=0;i<n;i++){const o=i*6,m=mods[lista[o]],e=lista[o+5],g=((Math.round(lista[o+4]/TAU*G)%G)+G)%G;im.setMatrixAt(i,M.compose(P.set(lista[o+1],lista[o+2]-.06+m.cy*e,lista[o+3]),q0,S.setScalar(m.S*e)));im.instanceColor.setXYZ(i,lista[o]*G+g,0,0);}
 im.count=n;im.instanceMatrix.needsUpdate=true;im.instanceColor.needsUpdate=true;};
Object.defineProperty(L,'numeros',{get:()=>({arvores:n,folha:atlas&&[atlas.width,atlas.height],modelos:mods&&mods.length,fila:fila.length})});L.atlas=()=>atlas;L.tira=()=>tira;L.fotografa=fotografa;L.mat=()=>mat;
})();
