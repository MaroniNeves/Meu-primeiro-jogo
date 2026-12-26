/* Baús e cercas do campo (site v106). Desenho próprio, em código, sem textura.
   - 18 baús em três níveis: de viagem (madeira e ferro), do lago (azul-petróleo e prata) e da coroa (vinho e ouro).
     Chegue perto e toque em "Abrir" (ou E). O que foi aberto fica salvo no navegador; cada um dá cristais.
   - Cercas de paus roliços amarrados com corda, em trechos ao lado das estradas do campo, com vãos para passar. */
(function(){
'use strict';
const T=window.THREE;if(!T)return;
const TAU=Math.PI*2,KEY='arcano.tesouros';
// nome, nível, x, z, giro
const LUGARES=[['Beira do Rio',0,10.83,-28.86,2.6],['Casa do Vale',0,11.48,8.73,-2.0],['Mina da Estrada',1,160.4,-31.5,-1.9],['Mina do Oeste',0,-140.6,-25.6,.6],['Mina do Leste',1,290.58,-135.23,2.2],['Mina Antiga',2,-269.33,-205.24,1.2],['Vila do Moinho',0,-262.83,-312.15,.8],['Vila dos Lenhadores',0,-176.83,-386.15,.4],['Vila Branca',1,-112.83,-483.15,.4],['Vila do Norte',1,-43.2,-549.88,1.1],['Vila das Cerejeiras',1,159.8,-455.88,1.5],['Vila dos Cogumelos',0,296.8,-274.88,1.4],['Árvore gigante',2,81.5,-459.2,.75],['Portão sul',0,12,-92,-1.1],['Mirante',2,-171.71,-182.92,.2],['Acampamento do norte',0,-200.89,-440.74,1.9],['Acampamento da mata',0,239.69,-341.53,-2.4],['Porto dos Ventos',1,368.5,-200.59,1.7]];
const NIVEL=[{n:'Baú de viagem',c:10,mad:['#9c7550','#8c6744','#a9835b'],met:'#737a86',cla:'#9aa1ab',det:'#d8c08a'},{n:'Baú do lago',c:30,mad:['#2f7d88','#286f7c','#3a8b93'],met:'#b9c3cc',cla:'#e6ecef',det:'#9fe9ef'},{n:'Baú da coroa',c:60,mad:['#8d3048','#7d2840','#9b3a52'],met:'#d9a13c',cla:'#f3cf74',det:'#9ff0ea'}];
let est={abertos:[],cristais:0};try{const v=JSON.parse(localStorage.getItem(KEY)||'null');if(v&&Array.isArray(v.abertos))est={abertos:v.abertos.filter(n=>LUGARES.some(l=>l[0]===n)),cristais:+v.cristais||0};}catch(e){}
const grava=()=>{try{localStorage.setItem(KEY,JSON.stringify(est));}catch(e){}};
(window.arcanoNoGrass=window.arcanoNoGrass||[]).push((x,z)=>{for(const l of LUGARES)if((x-l[2])**2+(z-l[3])**2<1.2)return true;return false;});
let sd=7;const R=()=>{sd=(sd*1664525+1013904223)>>>0;return sd/4294967296;};

/* ---------- peças ---------- */
function Peca(){const P=[],N=[],C=[],m=new T.Matrix4(),e=new T.Euler(),q=new T.Quaternion(),c=new T.Color(),um=new T.Vector3(1,1,1);
 return {add(g,cor,x,y,z,rx,ry,rz,tom){const a=g.index?g.toNonIndexed():g;a.applyMatrix4(m.compose(new T.Vector3(x||0,y||0,z||0),q.setFromEuler(e.set(rx||0,ry||0,rz||0)),um));c.set(cor).multiplyScalar(tom||1);const p=a.attributes.position,n=a.attributes.normal;for(let i=0;i<p.count;i++){P.push(p.getX(i),p.getY(i),p.getZ(i));N.push(n.getX(i),n.getY(i),n.getZ(i));C.push(c.r,c.g,c.b);}return this;},
  box(w,h,d,cor,x,y,z,rx,ry,rz,tom){return this.add(new T.BoxGeometry(w,h,d),cor,x,y,z,rx,ry,rz,tom);},
  geo(){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.computeBoundingSphere();return g;}};}
function estrela(r1,r2,h){const s=new T.Shape();for(let i=0;i<8;i++){const a=i*Math.PI/4,r=i%2?r2:r1;s[i?'lineTo':'moveTo'](Math.sin(a)*r*(i%2?1:i%4?.78:1),Math.cos(a)*r);}return new T.ExtrudeGeometry(s,{depth:h,bevelEnabled:true,bevelSize:.012,bevelThickness:.012,bevelSegments:1});}
// corpo e tampa. Medidas em metros: 1,16 × 0,74, 0,92 de altura
function modelo(k){const V=NIVEL[k],W=1.16,D=.74,H=.5,A=Peca(),B=Peca(),pk=()=>V.mad[Math.floor(R()*3)],rr=D/2+.015,HL=.34,CX=H+.02;
 A.box(W+.08,.09,D+.08,V.met,0,.045,0);A.box(W-.06,H-.06,D-.06,'#2a211d',0,H/2,0);
 const nf=6;for(let i=0;i<nf;i++)for(const s of [-1,1]){const w=(W-.1)/nf,x=-W/2+.05+w*(i+.5);A.box(w-.012,H-.13,.05,pk(),x,.09+(H-.13)/2,s*(D/2-.02));if(!k)A.box(w-.012,.05+R()*.07,.052,'#6f8a42',x,.115,s*(D/2-.0195));}
 for(let i=0;i<4;i++)for(const s of [-1,1]){const w=(D-.1)/4;A.box(.05,H-.13,w-.012,pk(),s*(W/2-.02),.09+(H-.13)/2,-D/2+.05+w*(i+.5));}
 for(const x of [-1,1])for(const z of [-1,1]){A.box(.11,H-.02,.11,V.met,x*(W/2-.03),H/2,z*(D/2-.03));A.box(.13,.07,.13,V.cla,x*(W/2-.03),.09,z*(D/2-.03));A.add(new T.SphereGeometry(.022,6,5),V.cla,x*(W/2-.03),H*.55,z*(D/2+.027));if(k===2)A.add(new T.SphereGeometry(.07,8,6),V.met,x*(W/2-.02),.0,z*(D/2-.02));}
 A.box(W+.05,.07,D+.05,V.met,0,H-.02,0);A.box(W-.1,.02,D-.1,'#1d1613',0,H+.012,0);
 for(const z of [-1,1])if(k){for(const x of [-.27,.27]){A.add(estrela(.12,.035,.02),V.cla,x,.27,z>0?D/2+.0:-D/2-.02);}A.box(.09,H-.1,.03,V.met,0,H/2,z*(D/2+.01));}
  else for(const x of [-.3,.3])A.box(.08,H-.08,.03,V.met,x,H/2,z*(D/2+.012));
 for(const s of [-1,1])A.add(new T.TorusGeometry(.085,.017,6,14),V.cla,s*(W/2+.03),.27,0,0,Math.PI/2,0);
 // tampa: dobradiça em (0, CX, -D/2); aqui as peças já ficam em relação a ela
 const ny=8,arco=(a)=>[Math.cos(a)*rr,Math.sin(a)*HL],dz=D/2;
 const rip=(x,w,cor,esp,fora)=>{for(let i=0;i<ny;i++){const a=Math.PI*i/ny,b=Math.PI*(i+1)/ny,[z0,y0]=arco(a),[z1,y1]=arco(b),L=Math.hypot(z1-z0,y1-y0),an=Math.atan2(y1-y0,z1-z0),nx=(z0+z1)/2,nyy=(y0+y1)/2,nn=Math.hypot(nx/rr,nyy/HL)||1;B.box(w,esp,L+(fora?.012:-.006),typeof cor==='function'?cor():cor,x,nyy+fora*nyy/HL/nn+.03,nx+fora*nx/rr/nn+dz,-an,0,0);}};
 rip(0,W-.02,pk,.045,0);
 for(const x of k===2?[-W/2+.05,-.0,W/2-.05]:k?[-W/2+.05,W/2-.05]:[-.3,.3])rip(x,k===2&&!x?.2:.1,V.met,.05,.012);
 if(k===2)rip(0,.08,V.mad[2],.05,.02);
 for(const s of [-1,1]){const f=new T.Shape();f.moveTo(-rr+.02,0);for(let i=ny;i>=0;i--){const [z,y]=arco(Math.PI*i/ny);f.lineTo(z*.97,y*.97);}B.add(new T.ExtrudeGeometry(f,{depth:.04,bevelEnabled:false}),V.mad[1],s*(W/2-.03)-.02,.03,dz,0,Math.PI/2,0);B.add(estrela(.1,.03,.014),V.cla,s*(W/2-.004)+(s>0?0:-.014),.16,dz,0,Math.PI/2,0);}
 B.box(W+.06,.08,D+.06,V.met,0,.035,dz);
 // fecho: estrela com pedra
 B.box(.17,.2,.03,V.met,0,.0,D+.035);B.add(estrela(k?.17:.13,.05,.03),V.cla,0,.02,D+.045);B.add(new T.OctahedronGeometry(k?.05:.035,0),V.det,0,.02,D+.09,0,0,0,1.3);
 return {corpo:A.geo(),tampa:B.geo(),eixo:[0,CX,-D/2]};}

window.arcanoBauModelo=k=>modelo(k);   // as minas usam os mesmos baús

/* ---------- instala ---------- */
const lista=LUGARES.map(([nome,k,x,z,ry])=>({nome,k,x,z,ry,aberto:est.abertos.includes(nome)}));
const TS=window.arcanoTesouros={lista,get total(){return lista.length;},get abertos(){return lista.filter(b=>b.aberto).length;},get cristais(){return est.cristais;}};
let perto=null;
const bt=document.createElement('button');bt.type='button';bt.id='arcBau';bt.className='ui-pil';
const css=document.createElement('style');css.textContent='#arcBau{position:fixed;left:calc(50% + 84px);top:54%;z-index:58;display:none}body.play-active #arcBau.on{display:inline-flex}body.arc-menu-on #arcBau{display:none!important}';document.head.appendChild(css);
bt.addEventListener('click',e=>{e.stopPropagation();abre();});(function p(){document.body?document.body.append(bt):requestAnimationFrame(p);})();
addEventListener('keydown',e=>{if(e.key&&e.key.toLowerCase()==='e'&&!e.repeat&&perto&&!window.arcanoPausa)abre();});
function abre(){const b=perto;if(!b||b.aberto||window.arcanoPausa)return;b.aberto=true;b.t=0;est.abertos.push(b.nome);est.cristais+=NIVEL[b.k].c;grava();perto=null;bt.classList.remove('on');
 if(window.arcanoUI)setTimeout(()=>window.arcanoUI.avisa('+'+NIVEL[b.k].c+' cristais',NIVEL[b.k].n+' · '+TS.abertos+' de '+TS.total),650);if(window.arcanoMapa)window.arcanoMapa.atualiza();}
function instala(){const api=window.arcanoWaterV1226,G=window.arcanoIslandGrass;
 if(!api||!G||!G.lugar||!window.arcanoVilasProntas){setTimeout(instala,800);return;}
 const cena=api.scene,O=window.arcanoObstacles,mat=new T.MeshStandardMaterial({name:'Baú',vertexColors:true,roughness:.75,metalness:0}),mods=[0,1,2].map(modelo),H=window.arcanoIslandHeight,chao=window.arcanoAnimeGround;
 const estT=(()=>{const q=document.createElement('canvas');q.width=q.height=64;const g=q.getContext('2d');g.fillStyle='#fff';g.beginPath();g.moveTo(32,0);g.quadraticCurveTo(34,30,64,32);g.quadraticCurveTo(34,34,32,64);g.quadraticCurveTo(30,34,0,32);g.quadraticCurveTo(30,30,32,0);g.fill();return new T.CanvasTexture(q);})();
 for(const b of lista){const m=mods[b.k],g=new T.Group(),v=Math.abs(b.x)<63&&Math.abs(b.z)<49;b.y=v&&chao?chao.heightAt(b.x,b.z):H(b.x,b.z);g.name='Baú · '+b.nome;g.position.set(b.x,b.y-.02,b.z);g.rotation.y=b.ry;const s=1+b.k*.08;g.scale.setScalar(s);
  const c=new T.Mesh(m.corpo,mat),t=new T.Mesh(m.tampa,mat);for(const q of [c,t]){q.castShadow=q.receiveShadow=true;q.name=g.name;}t.position.set(...m.eixo);t.userData.semCongelar=c.userData.semCongelar=g.userData.semCongelar=true;g.add(c,t);
  const sp=new T.Sprite(new T.SpriteMaterial({map:estT,transparent:true,depthWrite:false,blending:T.AdditiveBlending,color:['#ffe9b0','#b8f4ff','#ffd977'][b.k],toneMapped:false}));sp.position.set(.32,1.0,.2);sp.scale.setScalar(.001);g.add(sp);
  b.g=g;b.tampa=t;b.luz=sp;if(b.aberto)t.rotation.x=-1.85;cena.add(g);if(O)O.addCircle(b.x,b.z,.55*s);}
 // cristais que saltam do baú
 const NC=14,cg=new T.OctahedronGeometry(.055,0),cr=new T.InstancedMesh(cg,new T.MeshBasicMaterial({color:'#bff6ff',toneMapped:false}),NC);cr.name='Cristais do baú';cr.frustumCulled=false;cr.visible=false;cr.userData.semCongelar=true;cena.add(cr);const cv=[],M=new T.Matrix4(),Q=new T.Quaternion(),E=new T.Euler(),Pp=new T.Vector3(),S=new T.Vector3();for(let i=0;i<NC;i++)cv.push([(R()-.5)*1.5,2.6+R()*1.6,(R()-.5)*1.5,R()*TAU]);
 let ant=performance.now(),px=0;
 (function anda(t){requestAnimationFrame(anda);const dt=Math.min(.05,(t-ant)/1000);ant=t;if(document.hidden||window.arcanoPausa)return;const pl=api.getGrassPlayer&&api.getGrassPlayer();
  for(const b of lista){if(!b.g.visible)continue;
   if(!b.aberto){const f=(t/1000*.45+b.x*.13)%1,k=f<.3?Math.sin(f/.3*Math.PI):0;b.luz.scale.setScalar(.001+.42*k);b.luz.material.rotation=f*1.6;}
   else if(b.t!=null){b.t+=dt;const u=Math.min(1,b.t/.75),e=1+2.2*Math.pow(u-1,3)+1.2*Math.pow(u-1,2);b.tampa.rotation.x=-1.85*e;b.luz.position.set(0,.75,.05);b.luz.scale.setScalar(Math.max(.001,2.2*Math.sin(Math.min(1,b.t/1.5)*Math.PI)));
    cr.visible=true;for(let i=0;i<NC;i++){const [a,vy,c,w]=cv[i],q=Math.max(0,b.t-.25),vai=Math.min(1,Math.max(0,(q-.75)/.5));Pp.set(b.x+a*q,b.y+.5+vy*q-4.9*q*q,b.z+c*q);if(pl)Pp.lerp(S.set(pl.position.x,pl.position.y+.9,pl.position.z),vai*vai);Pp.y=Math.max(Pp.y,b.y+.08);const s=q>0&&vai<1?1:0;M.compose(Pp,Q.setFromEuler(E.set(w+q*5,q*4,0)),S.setScalar(s||.0001));cr.setMatrixAt(i,M);}cr.instanceMatrix.needsUpdate=true;
    if(b.t>1.8){b.t=null;cr.visible=false;b.luz.scale.setScalar(.001);}}}
  if(t>px){px=t+200;const cam=api.getMainCamera(),o=pl?pl.position:cam.position;let m=null,md=1.9;for(const b of lista){const d=Math.hypot(b.x-o.x,b.z-o.z);b.g.visible=d<75;if(pl&&!b.aberto&&d<md&&Math.abs(o.y-b.y)<2){md=d;m=b;}}
   if(m!==perto){perto=m;if(m)bt.innerHTML='<i>'+(window.arcanoUI?window.arcanoUI.ic('tesouro'):'')+'</i>Abrir';bt.classList.toggle('on',!!m);}}})(performance.now());
 try{cercas(api,G,O);}catch(e){console.warn('[Cercas]',e);}}

/* ---------- cercas ---------- */
function cercas(api,G,O){const I=window.arcanoIsland,h=(i,k)=>{let q=Math.imul(i*374761393+k*668265263,1274126177);q^=q>>>15;return ((Math.imul(q,2246822519)^(q>>>13))>>>0)/4294967296;};
 const mad=['#a98a5e','#9a7a50','#b4976a'],corda='#d9c48f',poste=(()=>{const A=Peca();A.add(new T.CylinderGeometry(.062,.078,1.1,7),mad[0],0,.45,0);A.add(new T.CylinderGeometry(.03,.062,.07,7),'#d0b487',0,1.035,0);for(const y of [.42,.82]){A.add(new T.CylinderGeometry(.084,.084,.045,8),corda,0,y-.026,0);A.add(new T.CylinderGeometry(.084,.084,.03,8),corda,0,y+.026,0,0,0,0,.85);}return A.geo();})(),
  vara=(()=>{const A=Peca();A.add(new T.CylinderGeometry(.042,.05,1,6),mad[2],0,0,0,0,0,Math.PI/2);for(const s of [-1,1])A.add(new T.CylinderGeometry(.043,.043,.012,6),'#dcc498',s*.5,0,0,0,0,Math.PI/2);return A.geo();})();
 const cel=new Map(),pega=(x,z)=>{const k=Math.floor(x/60)+','+Math.floor(z/60);let c=cel.get(k);if(!c)cel.set(k,c={p:[],v:[]});return c;},ry0=.95,PASSO=2.35,FORA=4.4;let n=0,vaos=0;
 const estr=(I.roads||[]).slice(0,3).concat([[...Array(29)].map((_,i)=>({x:-60+i*4.3,z:.92-.7*Math.sin((-60+i*4.3)*.47+.6)}))]);
 estr.forEach((L,ri)=>{for(const lado of [-1,1]){let resto=0,k=0,ant=null;
   for(let i=0;i<L.length-1;i++){const a=L[i],b=L[i+1],D=Math.hypot(b.x-a.x,b.z-a.z),ux=(b.x-a.x)/D,uz=(b.z-a.z)/D;let s=resto;
    for(;s<D;s+=PASSO,k++){const bloco=Math.floor((k+(lado>0?6:0))/11),liga=(k+(lado>0?6:0))%11<7&&h(bloco,ri*2+lado)<.72;const x=a.x+ux*s-uz*lado*FORA,z=a.z+uz*s+ux*lado*FORA,y=liga?G.lugar(x,z):null;
     if(y==null||O.blocked(x+.5,z+.5,x,z)){ant=null;continue;}
     const p={x,y,z,k:n++};pega(x,z).p.push(p);
     if(ant&&Math.hypot(ant.x-x,ant.z-z)<PASSO*1.5&&Math.abs(ant.y-y)<1.1){const c=pega(x,z),L2=Math.hypot(ant.x-x,ant.z-z);for(const alt of [.42,.82]){const q=h(p.k,alt*10),caida=q<.09;c.v.push({a:[ant.x,ant.y+alt+(h(p.k,3)-.5)*.1,ant.z],b:[x,y+(caida?.05:alt)+(h(p.k,4)-.5)*.1,z],off:(q>.5?1:-1)*.085});}
      O.addBox({x:(ant.x+x)/2,z:(ant.z+z)/2,hw:L2/2,hd:.1,rot:-Math.atan2(z-ant.z,x-ant.x),ymin:Math.min(y,ant.y)-1,ymax:Math.max(y,ant.y)+1.2});vaos++;}
     ant=p;}
    resto=s-D;}}});
 const mat=new T.MeshStandardMaterial({name:'Cerca de paus',vertexColors:true,roughness:1}),M=new T.Matrix4(),Q=new T.Quaternion(),E=new T.Euler(),P=new T.Vector3(),S=new T.Vector3(),X=new T.Vector3(1,0,0),V=new T.Vector3(),C=new T.Color(),gr=[];
 for(const [k,c] of cel){if(!c.p.length)continue;const ip=new T.InstancedMesh(poste,mat,c.p.length);c.p.forEach((p,i)=>{ip.setMatrixAt(i,M.compose(P.set(p.x,p.y-.05,p.z),Q.setFromEuler(E.set((h(p.k,1)-.5)*.14,h(p.k,2)*TAU,(h(p.k,5)-.5)*.14)),S.setScalar(.94+h(p.k,6)*.14)));ip.setColorAt(i,C.setScalar(.88+h(p.k,7)*.2));});
  const L=[ip];if(c.v.length){const iv=new T.InstancedMesh(vara,mat,c.v.length);c.v.forEach((v,i)=>{V.set(v.b[0]-v.a[0],v.b[1]-v.a[1],v.b[2]-v.a[2]);const D=V.length();V.normalize();Q.setFromUnitVectors(X,V);const lx=-V.z,lz=V.x;iv.setMatrixAt(i,M.compose(P.set((v.a[0]+v.b[0])/2+lx*v.off,(v.a[1]+v.b[1])/2,(v.a[2]+v.b[2])/2+lz*v.off),Q,S.set(D+.34,1,1)));iv.setColorAt(i,C.setScalar(.86+h(i,8)*.22));});L.push(iv);}
  const g=new T.Group();g.name='Cercas do campo · '+k;for(const m of L){m.name=g.name;m.castShadow=m.receiveShadow=true;m.instanceMatrix.needsUpdate=true;m.computeBoundingSphere&&m.computeBoundingSphere();g.add(m);}api.scene.add(g);const [i,j]=k.split(',');gr.push({g,x:(+i+.5)*60,z:(+j+.5)*60});}
 setInterval(()=>{const c=api.getMainCamera().position;for(const q of gr)q.g.visible=Math.hypot(q.x-c.x,q.z-c.z)<130;},700);TS.cercas={postes:n,vaos,grupos:gr};}
instala();
})();
