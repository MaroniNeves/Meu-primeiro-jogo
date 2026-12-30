/* Luz nova (site v118): sombras em duas distâncias, luz do céu baseada em imagem, brilho dos emissivos e luz volumétrica.
   Carrega logo depois do three.min.js, porque troca trechos dos shaders antes de qualquer material ser compilado.
   1. Sombra: o sol ganha um segundo mapa, só em volta do personagem ("Sol de perto", luz preta: não ilumina, só empresta o mapa).
      Perto usa o mapa detalhado; a borda passa suave para o mapa grande, que agora também some aos poucos no limite.
   2. Emissivos: todo material opaco guarda no alfa da imagem interna o quanto emite (1 = nada, 0 = muito). O brilho lê dali,
      então parede branca ao sol não brilha; janela, lampião, cristal e magia sim.
   3. Céu como luz (IBL): o domo é desenhado num cubinho; dele saem harmônicas esféricas (cada lado do objeto recebe a cor do
      pedaço de céu que enxerga) e o reflexo dos materiais polidos.
   4. Volumétrica: passes usados por efeitos-imagem.js. */
(function(){
'use strict';
const T=window.THREE;if(!T||!T.ShaderChunk)return;
if(/[?&]luz=antiga/.test(location.search))return;
const C=T.ShaderChunk,troca=(k,a,b)=>{if(!C[k]||!C[k].includes(a)){console.warn('[Luz nova] trecho não encontrado',k);return false;}C[k]=C[k].replace(a,b);return true;};
const uBrilha={value:1};

// ---------- 1. duas sombras do mesmo sol ----------
const okSombra=troca('lights_fragment_begin',
 'getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] )',
 'arcSombra( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] )')
&&troca('lights_fragment_begin',
 'directionalLight = directionalLights[ i ];\n\t\tgetDirectionalLightInfo',
 '#if !( ( NUM_DIR_LIGHT_SHADOWS > 1 ) && ( UNROLLED_LOOP_INDEX == 1 ) )\n\t\tdirectionalLight = directionalLights[ i ];\n\t\tgetDirectionalLightInfo')
&&troca('lights_fragment_begin',
 'RE_Direct( directLight, geometry, material, reflectedLight );\n\t}\n\t#pragma unroll_loop_end\n#endif\n#if ( NUM_RECT_AREA_LIGHTS',
 'RE_Direct( directLight, geometry, material, reflectedLight );\n\t\t#endif\n\t}\n\t#pragma unroll_loop_end\n#endif\n#if ( NUM_RECT_AREA_LIGHTS');
{const p=C.shadowmap_pars_fragment,i=p.lastIndexOf('#endif');
 C.shadowmap_pars_fragment=p.slice(0,i)+`
	#if NUM_DIR_LIGHT_SHADOWS > 0
	float arcS=1.;
	float arcSombra( sampler2D m, vec2 s, float b, float r, vec4 c ) {
		vec2 e=abs(c.xy/c.w-.5)*2.;float borda=smoothstep(.86,.99,max(e.x,e.y));
		float longe=1.;
		#if NUM_DIR_LIGHT_SHADOWS > 1
		vec4 q=vDirectionalShadowCoord[1];vec2 eq=abs(q.xy/q.w-.5)*2.;float k=smoothstep(.80,.97,max(eq.x,eq.y));
		if(k>0.)longe=mix(getShadow(m,s,b,r,c),1.,borda);
		if(k<1.){float perto=getShadow(directionalShadowMap[1],directionalLightShadows[1].shadowMapSize,directionalLightShadows[1].shadowBias,directionalLightShadows[1].shadowRadius,q);longe=mix(perto,longe,k);}
		arcS=longe;return longe;
		#else
		arcS=mix(getShadow(m,s,b,r,c),1.,borda);return arcS;
		#endif
	}
	#endif
`+p.slice(i);}

// na sombra do sol a luz do céu também cai um pouco e esfria: a sombra fica funda e azulada, sem mexer no que está ao sol
C.lights_fragment_end+=`
#if defined( USE_SHADOWMAP ) && ( NUM_DIR_LIGHT_SHADOWS > 0 ) && defined( RE_IndirectDiffuse )
	{ float arcL=clamp(dot(directionalLights[0].color,vec3(.3333))*.55,0.,1.);
	#if NUM_DIR_LIGHT_SHADOWS > 1
	 // shadowRadius do sol de perto não é usado pelo filtro PCFSoft: leva "quanto a câmera está dentro de casa" (0 a 1)
	 float arcD=clamp(directionalLightShadows[1].shadowRadius-1.,0.,1.);
	#else
	 float arcD=0.;
	#endif
	 reflectedLight.indirectDiffuse*=mix(vec3(1.),mix(vec3(.62,.72,.88),vec3(1.16,1.06,.90),arcD),(1.-arcS)*mix(arcL,1.,arcD)); }
#endif
`;

// ---------- 2. quanto o material emite, guardado no alfa ----------
troca('output_fragment','gl_FragColor = vec4( outgoingLight, diffuseColor.a );',`gl_FragColor = vec4( outgoingLight, diffuseColor.a );
#if defined( OPAQUE ) && ( defined( STANDARD ) || defined( TOON ) || defined( LAMBERT ) || defined( PHONG ) )
	gl_FragColor.a = 1. - .98 * smoothstep( .16, 1.1, max( totalEmissiveRadiance.r, max( totalEmissiveRadiance.g, totalEmissiveRadiance.b ) ) );
#endif`);

let sol=null,perto=null,cena=null;
const mobile=/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent)||innerWidth<680,ALC=mobile?17:22;
const TAM={low:512,balanced:mobile?1024:1536,high:mobile?1536:2048};
const v=new T.Vector3(),d=new T.Vector3(),X=new T.Vector3(),Y=new T.Vector3(),UP=new T.Vector3(0,1,0);
function liga(scene,luz){ // chamado por agua-v1226.js assim que o sol nasce, antes de compilar os materiais
 if(!okSombra)return;cena=scene;sol=luz;
 perto=new T.DirectionalLight('#000000',0);perto.name='Sol de perto (só sombra)';perto.castShadow=true;
 Object.assign(perto.shadow.camera,{left:-ALC,right:ALC,top:ALC,bottom:-ALC,near:-70,far:90});
 perto.shadow.mapSize.set(1024,1024);perto.shadow.bias=-.00035;perto.shadow.normalBias=.022;perto.shadow.camera.updateProjectionMatrix();
 scene.add(perto);scene.add(perto.target);
}
function qualidade(q){if(!perto)return;const n=TAM[q]||1024;if(perto.shadow.mapSize.x!==n){perto.shadow.mapSize.set(n,n);if(perto.shadow.map){perto.shadow.map.dispose();perto.shadow.map=null;}}perto.shadow.needsUpdate=true;}
// centro um pouco à frente da câmera, travado na grade do próprio mapa: a borda da sombra não treme quando se anda
function segue(cam,alvo){
 if(!perto||!sol)return;const sv=sol.userData.sunVec;if(!sv)return;
 d.copy(sv).normalize();X.crossVectors(UP,d);if(X.lengthSq()<1e-4)X.set(1,0,0);X.normalize();Y.crossVectors(d,X);
 v.copy(alvo||cam.position);if(cam){const e=cam.matrixWorld.elements;v.x-=e[8]*ALC*.38;v.z-=e[10]*ALC*.38;}
 const passo=ALC*2/perto.shadow.mapSize.x*Math.round(perto.shadow.mapSize.x/ALC*.5),a=Math.round(v.dot(X)/passo)*passo,b=Math.round(v.dot(Y)/passo)*passo,c=Math.round(v.dot(d)/2)*2;   // anda de ~1 em 1 m, sempre em pontos inteiros do mapa
 perto.target.position.set(0,0,0).addScaledVector(X,a).addScaledVector(Y,b).addScaledVector(d,c);perto.target.updateMatrixWorld();
 perto.position.copy(perto.target.position).addScaledVector(d,sv.length());
}

// ---------- 3. céu como fonte de luz ----------
const POLIDO=m=>m.isMeshStandardMaterial&&!m.transparent&&(m.metalness>.3||m.roughness<.42);
let ibl=null;
function ceu(r,scene){
 const domo=window.arcanoAnimeSky&&window.arcanoAnimeSky.domo;if(!domo||!domo.material||!domo.geometry){setTimeout(()=>ceu(r,scene),700);return;}
 const N=32,rt=new T.WebGLCubeRenderTarget(N,{generateMipmaps:false,minFilter:T.LinearFilter,magFilter:T.LinearFilter}),cc=new T.CubeCamera(.1,5000,rt),s2=new T.Scene(),m2=new T.Mesh(domo.geometry,domo.material);m2.frustumCulled=false;s2.add(m2);s2.add(cc);s2.updateMatrixWorld(true);
 const probe=new T.LightProbe();probe.name='Luz do céu';probe.intensity=0;scene.add(probe);
 const buf=new Uint8Array(N*N*4),cor=[],dir=[],peso=[];let pm=null,env=null,face=0,vez=0,ult=null,tex=new Set();
 const lin=x=>{x/=255;return x<=.04045?x/12.92:Math.pow((x+.055)/1.055,2.4);},p3=new T.Vector3();
 for(let f=0;f<6;f++){const c=cc.children[f];c.updateMatrixWorld(true);for(let j=1;j<N;j+=2)for(let i=1;i<N;i+=2){const x=(i+.5)/N*2-1,y=(j+.5)/N*2-1;p3.set(x,y,-1).normalize().transformDirection(c.matrixWorld);dir.push(p3.clone());peso.push(1/Math.pow(1+x*x+y*y,1.5));cor.push([0,0,0]);}}
 const PF=dir.length/6,base=new Array(9).fill(0),alvo=Array.from({length:9},()=>new T.Vector3());
 function harmonicas(){let W=0,m=[0,0,0];for(let i=0;i<dir.length;i++)if(dir[i].y>.02){W+=peso[i];for(let k=0;k<3;k++)m[k]+=cor[i][k]*peso[i];}m=m.map(q=>q/Math.max(W,1e-6));
  let T4=0;for(const a of alvo)a.set(0,0,0);
  // só o desvio em relação à média do céu: a quantidade total de luz continua a mesma, muda a cor de cada lado
  for(let i=0;i<dir.length;i++){T4+=peso[i];if(dir[i].y<=.02)continue;T.SphericalHarmonics3.getBasisAt(dir[i],base);const w=peso[i];for(let n=1;n<9;n++){alvo[n].x+=(cor[i][0]-m[0])*w*base[n];alvo[n].y+=(cor[i][1]-m[1])*w*base[n];alvo[n].z+=(cor[i][2]-m[2])*w*base[n];}}
  const e=4*Math.PI/T4;for(const a of alvo)a.multiplyScalar(e);}
 function lado(){const at=r.getRenderTarget(),au=r.shadowMap.needsUpdate;r.shadowMap.needsUpdate=false;const tm=r.toneMapping;r.toneMapping=T.NoToneMapping;
  try{r.setRenderTarget(rt,face);r.render(s2,cc.children[face]);r.setRenderTarget(null);r.readRenderTargetPixels(rt,0,0,N,N,buf,face);}finally{r.setRenderTarget(at);r.toneMapping=tm;r.shadowMap.needsUpdate=au;}
  let q=face*PF;for(let j=1;j<N;j+=2)for(let i=1;i<N;i+=2){const o=(j*N+i)*4,c=cor[q++];c[0]=lin(buf[o]);c[1]=lin(buf[o+1]);c[2]=lin(buf[o+2]);}
  if(++face===6){face=0;vez++;harmonicas();if(!ult||vez%4===0)reflexo();ult=1;}}
 function reflexo(){try{const at=r.getRenderTarget(),au=r.shadowMap.needsUpdate;r.shadowMap.needsUpdate=false;pm=pm||new T.PMREMGenerator(r);env=pm.fromCubemap(rt.texture,env);r.setRenderTarget(at);r.shadowMap.needsUpdate=au;if(tex.size===0){marca(scene);(window.__animeAddHooks=window.__animeAddHooks||[]).push(marca);}}catch(e){console.warn('[Luz nova] reflexo do céu',e);}}
 function marca(o){if(!env||!o||!o.traverse)return;o.traverse(q=>{if(!q.isMesh)return;for(const m of Array.isArray(q.material)?q.material:[q.material])if(m&&!tex.has(m)&&!m.envMap&&POLIDO(m)){tex.add(m);m.envMap=env.texture;m.envMapIntensity=m.metalness>.3?.55:.32;m.needsUpdate=true;}});}
 let n=0;
 ibl={probe,passo(){n++;const dia=window.arcanoEstilo&&window.arcanoEstilo.uniforms?window.arcanoEstilo.uniforms.epDia.value:1;
   if(vez===0||n%(vez<2?2:24)===0)lado();
   for(let i=1;i<9;i++)probe.sh.coefficients[i].lerp(alvo[i],.04);probe.intensity=vez?(.25+.75*dia)*1.15*api.ibl:0;
   const k=(.35+.65*dia)*api.ibl;if(n%30===0)for(const m of tex)m.envMapIntensity=(m.metalness>.3?.55:.32)*k;},
  get env(){return env&&env.texture;},polidos:tex};
}

// ---------- 4. árvores da mata projetam sombra só perto (até 52 m): é onde se vê, e o mapa não precisa redesenhar a floresta toda ----------
function mata(scene,a){
 let L=[],n=-1;const p=new T.Vector3(),MATA=/Floresta Quaternius|Na tela · árv|Arbustos|Bambu/i;
 const junta=()=>{L=[];for(const g of scene.children){if(!MATA.test(g.name||''))continue;g.updateMatrixWorld();g.traverse(o=>{if(!o.isMesh||o.isInstancedMesh||o.userData.animeOutline||!o.geometry)return;const b=o.geometry.boundingSphere||(o.geometry.computeBoundingSphere(),o.geometry.boundingSphere);if(!b)return;p.copy(b.center).applyMatrix4(o.matrixWorld);L.push({o,x:p.x,z:p.z});});}};
 setInterval(()=>{if(document.hidden)return;const c=scene.children.length;if(c!==n||(junta.t=(junta.t||0)+1)%20===0){n=c;junta();}
  const pl=a.getGrassPlayer&&a.getGrassPlayer(),k=a.getMainCamera&&a.getMainCamera(),e=pl&&document.body.classList.contains('play-active')?pl.position:k&&k.position;if(!e)return;let mudou=false;
  for(const t of L){const d=Math.hypot(t.x-e.x,t.z-e.z),s=d<(t.o.castShadow?56:50);if(s!==t.o.castShadow){t.o.castShadow=s;mudou=true;}}
  if(mudou&&sol){sol.shadow.needsUpdate=true;perto.shadow.needsUpdate=true;}},450);
}

// ---------- 5. a câmera está dentro de algum lugar? (casa, castelo, porto, mina, árvore gigante) ----------
const inv=new T.Matrix4(),l=new T.Vector3();let dentro=0,alvoD=0,nd=0;const ULT=new T.Vector3();
function coberto(c){
 for(const h of [...(window.arcanoCasasJogo||[]),...(window.arcanoSalasVilas||[])]){const e=h.matrixWorld.elements;if(Math.abs(e[12]-c.x)>24||Math.abs(e[14]-c.z)>24||!h.userData.rooms)continue;l.copy(c).applyMatrix4(inv.copy(h.matrixWorld).invert());for(const r of h.userData.rooms)if(Math.abs(l.x-r.x)<r.hw+.15&&Math.abs(l.z-r.z)<r.hd+.15&&l.y>r.y-.6&&l.y<r.top+.6)return true;}
 const K=window.arcanoCastle;if(K&&K.site){const dx=c.x-K.site.x,dz=c.z-K.site.z;if(Math.abs(dx)<15.6&&Math.abs(dz)<15.6&&c.y>21.5&&c.y<21.5+(K.floorH||6.5)*((K.floors||5)-1)+8)return true;}
 for(const b of (window.arcanoPort&&window.arcanoPort.buildings)||[]){if(!b.L||!b.bg)continue;l.copy(c).applyMatrix4(inv.copy(b.bg.matrixWorld).invert());if(Math.abs(l.x)<b.L/2&&Math.abs(l.z)<b.D/2&&l.y>0&&l.y<b.H)return true;}
 const G=window.arcanoArvoreGigante&&window.arcanoArvoreGigante.interior;if(G&&Math.hypot(c.x-G.x,c.z-G.z)<G.RIN)return true;
 const M=window.arcanoMinasObj;if(M&&M.SITES)for(const s of M.SITES){if(!s.L||!s.toL)continue;if((c.x-s.x)**2+(c.z-s.z)**2>2600)continue;const chao=window.arcanoWaterV1226.getGroundHeight;if(chao&&c.y<chao(c.x,c.z)-2)return true;}
 return false;}

// ---------- 6. alívio automático: se o aparelho não segura 24 quadros mesmo com a resolução no mínimo, desliga primeiro a luz
// volumétrica e depois a sombra de canto (só nesta sessão; a escolha do menu fica guardada) ----------
function vigia(){let n=0,t=performance.now(),ruim=0;(function q(){requestAnimationFrame(q);n++;const a=performance.now();if(a-t<3000)return;const f=n*1000/(a-t);n=0;t=a;
 if(document.hidden||!document.body.classList.contains('play-active')||f<1.5)return;const R=window.arcanoAnimeResolution&&window.arcanoAnimeResolution.state;
 ruim=f<24&&(!R||R.mode!=='auto'||R.scale<=.75)?ruim+1:0;if(ruim>=4&&api.alivio<2){api.alivio++;ruim=0;console.info('[Luz nova] alívio',api.alivio);}})();}

const api=window.arcanoLuzNova={alivio:0,get dentro(){return dentro;},liga,qualidade,segue,ibl:1,uBrilha,get sol(){return sol;},get perto(){return perto;},get ceu(){return ibl;}};
(function espera(){const a=window.arcanoWaterV1226;if(!a||!a.scene||!a.renderer){setTimeout(espera,200);return;}
 ceu(a.renderer,a.scene);mata(a.scene,a);vigia();
 (function q(){requestAnimationFrame(q);const cam=a.getMainCamera&&a.getMainCamera(),pl=a.getGrassPlayer&&a.getGrassPlayer();if(!cam||document.hidden)return;
  segue(cam,pl&&document.body.classList.contains('play-active')?pl.position:cam.position);if(ibl)ibl.passo();
  if(nd++%6===0)try{alvoD=coberto(cam.position)?1:0;}catch(e){alvoD=0;}if(ULT.distanceToSquared(cam.position)>36)dentro=alvoD=(()=>{try{return coberto(cam.position)?1:0;}catch(e){return 0;}})();ULT.copy(cam.position);dentro+=(alvoD-dentro)*.12;if(perto)perto.shadow.radius=1+dentro;})();
})();
})();
