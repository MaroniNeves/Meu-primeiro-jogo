/* Partículas na placa de vídeo (site v124): folhas ao vento e pólen dourado em volta de quem joga.
   O processador não move nenhuma: cada uma tem só quatro números sorteados, e o vertex shader calcula posição, giro e tamanho a cada quadro
   numa caixa que acompanha a câmera (quem sai por um lado volta pelo outro). Dois desenhos no total. Desligar: ?particulas=0 */
(function(){
'use strict';
const T=window.THREE;if(!T||/[?&]particulas=0/.test(location.search))return;
const mobile=/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent)||innerWidth<680;
function monta(){const a=window.arcanoWaterV1226,I=window.arcanoIsland;if(!a||!a.scene||!I||!window.arcanoEstilo||!window.arcanoEstilo.uniforms){setTimeout(monta,900);return;}
 const E=window.arcanoEstilo.uniforms,cena=a.scene,U={uT:{value:0},uC:{value:new T.Vector3()},uV:{value:new T.Vector2(1,.4)},uM:{value:0},uDia:E.epDia,uSol:E.epSol,uCh:{value:0},uTam:{value:700}};
 const sem=(n,s)=>{const d=new Float32Array(n*4);for(let i=0;i<d.length;i++){s=(s*1664525+1013904223)>>>0;d[i]=s/4294967296;}return d;};
 // folhas: cartões que giram e planam
 const NF=mobile?90:200,g=new T.InstancedBufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([-.5,-.5,0,.5,-.5,0,.5,.5,0,-.5,.5,0],3));g.setIndex([0,1,2,0,2,3]);g.setAttribute('s',new T.InstancedBufferAttribute(sem(NF,91),4));g.instanceCount=NF;
 const mf=new T.ShaderMaterial({uniforms:U,side:T.DoubleSide,toneMapped:false,vertexShader:`attribute vec4 s;uniform float uT,uM,uCh;uniform vec3 uC;uniform vec2 uV;varying vec2 vU;varying vec3 vC;varying float vL;
  void main(){vec3 B=vec3(34.,13.,34.);float t=uT*(1.+uCh*.7),q=s.w*6.283;vec3 p=s.xyz*B;p.xz+=uV*t*(1.1+s.w);p.y-=t*(.42+.5*fract(s.w*7.3))*(1.+uCh);
   p+=vec3(sin(t*1.1+q),.35*sin(t*2.3+q*2.),cos(t*.9+q*1.7))*(.55+.5*s.x);vec3 o=uC+vec3(0.,2.6,0.)-B*.5;p=mod(p-o,B)+o;
   vec3 e=abs(p-(o+B*.5))/(B*.5);float vive=smoothstep(1.,.8,max(e.x,max(e.y,e.z)))*step(fract(s.x*91.7+s.z*13.1),uM)*smoothstep(1.2,2.6,distance(p,cameraPosition));
   float a=t*(1.4+2.*s.y)+q,b=t*(.9+s.z)+q*2.,ca=cos(a),sa=sin(a),cb=cos(b),sb=sin(b);vec3 v=position*(.10+.07*s.y)*vive*vec3(.62,1.,1.);v=vec3(v.x*ca,v.y,v.x*sa);v=vec3(v.x,v.y*cb-v.z*sb,v.y*sb+v.z*cb);
   vU=uv;vU=position.xy*2.;vec3 n=normalize(vec3(-sa,-sb*ca,cb*ca)+1e-4);vL=.62+.38*abs(n.y);float k=fract(s.w*5.7+s.x*3.1);
   vC=k<.34?vec3(.95,.42,.10):k<.58?vec3(.98,.70,.16):k<.74?vec3(.82,.20,.10):k<.9?vec3(.50,.74,.20):vec3(.30,.58,.18);gl_Position=projectionMatrix*viewMatrix*vec4(p+v,1.);}`,
  fragmentShader:`uniform float uDia;varying vec2 vU;varying vec3 vC;varying float vL;void main(){float w=.92*sin(3.1416*pow(clamp(vU.y*.5+.5,0.,1.),.8));if(abs(vU.x)>w)discard;float v=smoothstep(.10,.03,abs(vU.x))*.22+smoothstep(.62,1.,abs(vU.x)/max(w,.01))*.16;gl_FragColor=vec4(vC*(vL-v)*mix(.22,1.,uDia),1.);}`});
 const F=new T.Mesh(g,mf);F.name='Partículas · folhas ao vento';F.frustumCulled=false;F.userData.semContorno=F.userData.semCorte=true;F.raycast=()=>{};cena.add(F);
 // pólen: pontos que cintilam contra o sol; passam do branco e entram no brilho da imagem
 const NP=mobile?170:420,h=new T.BufferGeometry();h.setAttribute('position',new T.Float32BufferAttribute(new Float32Array(NP*3),3));h.setAttribute('s',new T.BufferAttribute(sem(NP,1777),4));
 const mp=new T.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false,vertexShader:`attribute vec4 s;uniform float uT,uM,uCh,uTam,uDia;uniform vec3 uC,uSol;uniform vec2 uV;varying float vA;
  void main(){vec3 B=vec3(22.,7.5,22.);float q=s.w*6.283;vec3 p=s.xyz*B;p.xz+=uV*uT*.16;p+=vec3(sin(uT*.35+q)+.4*sin(uT*.9+q*3.),.6*sin(uT*.42+q*2.),cos(uT*.31+q*1.3))*.9;vec3 o=uC+vec3(0.,.9,0.)-B*.5;p=mod(p-o,B)+o;
   vec3 e=abs(p-(o+B*.5))/(B*.5);float d=distance(p,cameraPosition),c=.5+.5*sin(uT*(1.2+2.*s.x)+q*3.);vec3 V=normalize(p-cameraPosition);float contra=pow(max(dot(V,normalize(uSol)),0.),3.);
   vA=smoothstep(1.,.7,max(e.x,max(e.y,e.z)))*smoothstep(.7,2.,d)*(.25+.75*c*c)*(.45+1.9*contra)*uDia*(1.-uCh)*uM;vec4 m=viewMatrix*vec4(p,1.);gl_PointSize=clamp((.022+.030*s.y)*uTam/max(.1,-m.z),1.5,14.);gl_Position=projectionMatrix*m;}`,
  fragmentShader:`varying float vA;void main(){float r=length(gl_PointCoord-.5)*2.;float a=smoothstep(1.,.0,r);gl_FragColor=vec4(vec3(1.,.86,.52)*a*a*vA*1.5,1.);}`});
 const P=new T.Points(h,mp);P.name='Partículas · pólen';P.frustumCulled=false;P.renderOrder=9;P.userData.semContorno=true;P.raycast=()=>{};cena.add(P);
 // quanto há de mata em volta (a cada segundo): na cidade quase nada, no mato bastante
 let mata=0,t=0,ant=performance.now(),q=0;const c0=I.center,cont=()=>{const f=I.forest,c=U.uC.value;if(!f||!f.spots)return .4;let n=0;for(const s of f.spots){const dx=s.x-c.x,dz=s.z-c.z;if(dx*dx+dz*dz<900&&++n>=9)break;}return Math.min(1,n/9);};
 (function laco(agora){requestAnimationFrame(laco);const dt=Math.min(.1,(agora-ant)/1000);ant=agora;const cam=a.getMainCamera&&a.getMainCamera();if(!cam||document.hidden||window.arcanoPausa)return;t+=dt;U.uT.value=t;const pl=a.getGrassPlayer&&a.getGrassPlayer();
  U.uC.value.copy(pl&&document.body.classList.contains('play-active')?pl.position:cam.position);if(q++%60===0)mata=cont();const L=window.arcanoLuzNova,den=L&&L.dentro||0,av=L&&L.alivio>1?.4:1;let ch=0;try{const e=window.arcanoClima&&window.arcanoClima.estado;ch=e&&e.chovendo?1:0;}catch(e){}
  U.uCh.value+=(ch-U.uCh.value)*dt;U.uM.value+=((den>.5?0:(.12+.88*mata)*av)-U.uM.value)*Math.min(1,dt*1.5);U.uTam.value=a.renderer.domElement.height/(2*Math.tan(cam.fov*Math.PI/360));F.visible=P.visible=U.uM.value>.02;})(ant);
 window.arcanoParticulas={U,folhas:F,polen:P};}
monta();
})();
