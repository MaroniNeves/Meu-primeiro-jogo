/* Elevador mágico do castelo (site v131). Substitui a escada em espiral.
   - Uma plataforma de pedra com círculo de runas liga o térreo, os três andares e a Sala da Dama, no topo.
   - Pise na plataforma e escolha o andar na lista (ou aperte E para ir ao próximo). Ela sempre está no andar em que você
     está, então o vão nunca fica aberto. Durante a viagem o personagem vai preso ao disco.
   A moldura fixa de cada andar (aro, colunas curvas e cristais) fica em castelo-salas.js; aqui só o que se mexe. */
(function(){
'use strict';
const T=window.THREE;if(!T)return;
const TAU=Math.PI*2;
// círculo de runas: traços próprios, claros sobre transparente
function runas(S){const c=document.createElement('canvas');c.width=c.height=S;const g=c.getContext('2d');let s=41;const R=()=>{s=(s*16807)%2147483647;return s/2147483647;};
 g.translate(S/2,S/2);g.strokeStyle=g.fillStyle='#fff';g.lineCap='round';const u=S/2;
 for(const [r,w] of [[.96,.016],[.90,.007],[.72,.008],[.67,.014],[.30,.012],[.25,.006]]){g.lineWidth=w*u;g.beginPath();g.arc(0,0,r*u,0,TAU);g.stroke();}
 for(let i=0;i<28;i++){g.save();g.rotate(i/28*TAU);g.translate(0,-.81*u);g.lineWidth=.011*u;const h=.05*u;g.beginPath();g.moveTo(0,-h);g.lineTo(0,h);for(let k=0;k<2;k++){const y=(R()*1.6-.8)*h,d=(R()<.5?-1:1)*(.3+R()*.4)*h*1.2;g.moveTo(0,y);g.lineTo(d,y+(R()-.5)*h);if(R()<.5)g.lineTo(d,y+h*.6);}g.stroke();g.restore();}
 g.lineWidth=.011*u;for(const a0 of [0,Math.PI/7]){g.beginPath();for(let i=0;i<=7;i++){const a=a0+i*3/7*TAU-Math.PI/2;g[i?'lineTo':'moveTo'](Math.cos(a)*.665*u,Math.sin(a)*.665*u);}g.globalAlpha=a0?.45:1;g.stroke();}g.globalAlpha=1;
 for(let i=0;i<7;i++){const a=i/7*TAU-Math.PI/2,x=Math.cos(a)*.665*u,y=Math.sin(a)*.665*u;g.beginPath();g.arc(x,y,.045*u,0,TAU);g.fill();}
 g.beginPath();for(let i=0;i<16;i++){const a=i/16*TAU-Math.PI/2,r=(i%2?.07:i%4?.15:.22)*u;g[i?'lineTo':'moveTo'](Math.cos(a)*r,Math.sin(a)*r);}g.closePath();g.fill();
 const t=new T.CanvasTexture(c);t.anisotropy=4;return t;}
window.arcanoElevadorCastelo=function(cx){
 // frustumCulled=false: so-na-tela.js não pode guardar o lugar do elevador (ele viaja) e escondê-lo por engano
 const {root,EL,FH,NT,nomes,M}=cx,TOPO=k=>k*FH+.425,RP=EL.r-.04;
 const g=new T.Group();g.name='Elevador mágico';g.position.set(EL.x,TOPO(0),EL.z);root.add(g);g.userData.semCongelar=true;
 const pedra=new T.MeshStandardMaterial({color:'#39406a',roughness:.3,name:'elevador pedra'}),ouro=M.gold;
 const add=(geo,m,y,pai)=>{const q=new T.Mesh(geo,m);q.position.y=y||0;q.receiveShadow=true;q.frustumCulled=false;q.userData.descolaFixo=true;(pai||g).add(q);return q;};
 add(new T.CylinderGeometry(RP,RP-.12,.2,48),pedra,-.1);
 add(new T.TorusGeometry(RP-.03,.045,8,56).rotateX(Math.PI/2),ouro,.0);
 add(new T.CylinderGeometry(RP-.2,.5,.42,28,1),ouro,-.4);
 const cri=new T.MeshStandardMaterial({color:'#bfeaff',emissive:new T.Color('#58b8ff'),emissiveIntensity:1.2,roughness:.15,flatShading:true,name:'elevador cristal'});
 {const c=add(new T.OctahedronGeometry(.42,0),cri,-1.05);c.scale.y=1.6;}
 const tex=runas(1024),luz=(cor,op)=>new T.MeshBasicMaterial({map:tex,color:cor,transparent:true,opacity:op,depthWrite:false,blending:T.AdditiveBlending,fog:false,toneMapped:false});
 // (sem renderOrder: o que é desenhado depois da água do rio some quando ela está no campo de visão, mesmo escondida)
 const r1=add(new T.CircleGeometry(RP-.1,48).rotateX(-Math.PI/2),luz('#8fdcff',.85),.018);
 // coluna de luz: riscos que sobem, mais forte embaixo
 const U={t:{value:0},f:{value:0},h:{value:FH}};
 const feixe=new T.Mesh(new T.CylinderGeometry(RP-.12,RP-.12,1,40,1,true).translate(0,.5,0),new T.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,
  vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`uniform float t,f,h;varying vec2 v;float k(float p){return fract(sin(p*91.7)*43758.5);}
   void main(){float a=v.x*46.,i=floor(a),r=k(i),y=fract(v.y*(1.1+r*.6)-t*(.16+r*.22+f*.9)-r*7.);
    float risco=smoothstep(.0,.5,fract(a))*smoothstep(1.,.5,fract(a))*smoothstep(.72,1.,y)*step(.42,r);
    float base=pow(1.-v.y,2.6)*(.30+.10*sin(t*1.7));float o=(base+risco*(.42+.5*f)*(1.-v.y))*smoothstep(1.,.86,v.y);
    gl_FragColor=vec4(mix(vec3(.38,.72,1.),vec3(.74,.62,1.),v.y+.25*r),o*(.75+.5*f));}`}));
 feixe.scale.y=FH-.7;feixe.frustumCulled=false;g.add(feixe);
 const aroM=new T.MeshBasicMaterial({color:'#a9e2ff',transparent:true,opacity:.55,depthWrite:false,blending:T.AdditiveBlending,fog:false,toneMapped:false}),aros=[0,1,2].map(i=>{const a=add(new T.TorusGeometry(RP-.06,.018,5,56).rotateX(Math.PI/2),aroM,.5);return a;});
 // tampa luminosa do vão no teto (só na primeira pessoa, junto com o teto do andar)
 const tampa=new T.Mesh(new T.CircleGeometry(EL.r+.02,40).rotateX(Math.PI/2),new T.MeshBasicMaterial({map:tex,color:'#6f8fe0',fog:false,side:T.DoubleSide}));tampa.frustumCulled=false;tampa.visible=false;root.add(tampa);

 /* ---------- lista de andares ---------- */
 const css=document.createElement('style');css.textContent=`#arcElev{position:fixed;left:calc(50% + 92px);top:46%;transform:translateY(-50%);z-index:58;display:none;flex-direction:column;gap:5px;width:216px}
body.play-active #arcElev.on{display:flex}body.arc-menu-on #arcElev{display:none!important}
#arcElev b{font:700 13px/1 var(--ui-tit,Georgia,serif);color:#fff;text-shadow:0 1px 3px rgba(20,24,40,.9);padding:0 0 2px 8px}
#arcElev button{display:flex;align-items:center;gap:10px;height:40px;padding:0 14px 0 5px;border:0;border-radius:20px;background:var(--ui-papel,#efe7d6);color:var(--ui-tinta,#363e50);font:700 15px/1 var(--ui-tit,Georgia,serif);text-align:left;cursor:pointer;box-shadow:0 0 0 1px rgba(54,62,80,.35);-webkit-tap-highlight-color:transparent;touch-action:manipulation}
#arcElev button i{flex:none;display:grid;place-items:center;width:30px;height:30px;border-radius:50%;background:var(--ui-tinta,#363e50);color:var(--ui-ouro,#f0cd6e);font:700 14px/1 var(--ui-tit,Georgia,serif)}
#arcElev button:active{background:#d9cfba}#arcElev button[disabled]{background:rgba(54,62,80,.82);color:#f3ead6;cursor:default}#arcElev button[disabled] i{background:var(--ui-ouro,#f0cd6e);color:var(--ui-tinta,#363e50)}
@media (orientation:portrait){#arcElev{left:auto;right:12px;top:38%}}@media (max-height:420px){#arcElev{gap:4px}#arcElev button{height:36px}#arcElev button i{width:27px;height:27px}}`;document.head.appendChild(css);
 const painel=document.createElement('div');painel.id='arcElev';painel.setAttribute('role','group');painel.setAttribute('aria-label','Andares do elevador mágico');painel.innerHTML='<b>Elevador mágico</b>';
 const bts=[];for(let k=NT-1;k>=0;k--){const b=document.createElement('button');b.type='button';b.innerHTML=`<i>${k===0?'T':k===NT-1?'★':k}</i>${nomes[k]}`;b.addEventListener('click',e=>{e.stopPropagation();E.vai(k);});bts[k]=b;painel.append(b);}
 for(const ev of ['pointerdown','touchstart','wheel'])painel.addEventListener(ev,e=>e.stopPropagation(),{passive:true});
 document.body.append(painel);
 addEventListener('keydown',e=>{if(e.key&&e.key.toLowerCase()==='e'&&!e.repeat&&aberto&&!window.arcanoPausa)E.vai((E.k+1)%NT);});
 let aberto=false,marcado=-1,ult=0;
 const E={k:0,viagem:null,y:0,grupo:g,get lista(){return aberto;},
  vai(k){if(E.viagem||k===E.k||!aberto||window.arcanoPausa)return false;const p=cx.jogador();if(!p)return false;
   let dx=p.position.x-cx.site.x-EL.x,dz=p.position.z-cx.site.z-EL.z;const d=Math.hypot(dx,dz)||1,m=Math.min(1,(RP-.7)/d);
   E.viagem={de:E.k,para:k,t:0,dur:1.5+.7*Math.abs(k-E.k),dx:dx*m,dz:dz*m};return true;},
  // altura do piso dentro do vão (null = fora do vão)
  piso(lx,lz){if(Math.hypot(lx-EL.x,lz-EL.z)>EL.r+.02)return null;return E.viagem?E.y:undefined;},
  // chamado a cada quadro pelo castelo
  quadro(dentro,andar,lx,lz,pp,agora){const dt=Math.min(.1,Math.max(0,(agora-ult)/1000));ult=agora;U.t.value=agora/1000;const v=E.viagem;
   if(v){v.t+=dt;const q=Math.min(1,v.t/v.dur),s=q*q*q*(q*(q*6-15)+10);E.y=(v.de+(v.para-v.de)*s)*FH;U.f.value=Math.sin(q*Math.PI);
    const p=cx.jogador();if(p){p.position.x=cx.site.x+EL.x+v.dx;p.position.z=cx.site.z+EL.z+v.dz;p.position.y=cx.site.y+E.y+.4;}
    if(q>=1){E.k=v.para;E.y=E.k*FH;E.viagem=null;}
   }else{U.f.value*=.9;if(dentro&&andar!==E.k||!dentro&&E.k){E.k=dentro?andar:0;E.y=E.k*FH;}}
   g.position.y=E.y+.425;r1.rotation.y=agora*(.00018+.0009*U.f.value);
   aros.forEach((a,i)=>{const q=(agora*.00022*(1+U.f.value*3)+i/3)%1;a.position.y=.05+q*3.6;a.scale.setScalar(1-.12*q);a.visible=dentro;});aroM.opacity=.38+.3*U.f.value;
   tampa.visible=pp&&dentro&&!E.viagem;tampa.position.set(EL.x,(E.k+1)*FH+(E.k===NT-1?5:-.24),EL.z);if(E.k===NT-1)tampa.visible=false;
   if(v&&E.viagem){const f=Math.floor((E.y+.5)/FH);if(f>0&&E.y-f*FH>.75){tampa.visible=true;tampa.position.set(EL.x,f*FH+.36,EL.z);}}   // de cima, tapa o vão por onde ele acabou de passar
   aberto=dentro&&!E.viagem&&Math.hypot(lx-EL.x,lz-EL.z)<EL.r-.25;
   if(aberto!==painel.classList.contains('on'))painel.classList.toggle('on',aberto);
   if(marcado!==E.k){marcado=E.k;bts.forEach((b,k)=>b.disabled=k===E.k);}}};
 return E;};
})();
