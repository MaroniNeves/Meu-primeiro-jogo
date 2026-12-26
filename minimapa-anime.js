/* Mapa da Ilha Central (site v106), pintado à mão em código.
   - Fundo: relevo com luz de noroeste, verdes de oliva, barrancos em traço de tinta, margem clara na água e tufos de floresta.
     É pintado uma vez, aos poucos (sem travar o jogo).
   - Por cima, sempre nítido em qualquer zoom: estradas, muralha, praças, telhados, nomes e pinos.
   - Tela cheia: arraste, pinça ou roda do mouse, régua de zoom; toque num pino (ou num ponto) e escolha "Ir para lá".
   - Minimapa redondo: o mesmo desenho em volta do personagem. */
(function(){
'use strict';
const small=document.getElementById('forestMapSmall'),dialog=document.getElementById('forestMapDialog'),toggle=document.getElementById('forestMini');
if(!small||!dialog||!toggle)return;
const movel=/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent)||innerWidth<680,ui=n=>window.arcanoUI?window.arcanoUI.ic(n):'';
for(const e of toggle.querySelectorAll('strong,em'))e.remove();toggle.setAttribute('aria-label','Abrir o mapa');
const css=document.createElement('style');css.textContent=`
#forestMini{border:0!important;background:none!important;box-shadow:none!important;overflow:visible!important}
#forestMini canvas{border-radius:0!important;width:100%!important;height:100%!important}
#forestMapDialog{position:fixed;inset:0;z-index:90;padding:0!important;display:block;background:#b9cdd2!important;backdrop-filter:none!important;color:#fff;font:500 16px/1.3 var(--ui-tx);user-select:none;-webkit-user-select:none}
#forestMapDialog canvas{position:absolute;inset:0;width:100%;height:100%;touch-action:none;cursor:grab}#forestMapDialog canvas:active{cursor:grabbing}
#forestMapDialog .ui-x{position:absolute;right:max(16px,env(safe-area-inset-right));top:12px}
#forestMapDialog .zoom{position:absolute;left:max(16px,env(safe-area-inset-left));top:50%;transform:translateY(-50%);display:flex;flex-direction:column;align-items:center;gap:6px}
#forestMapDialog .zoom button{width:36px;height:36px;border:0;border-radius:50%;background:rgba(54,62,80,.78);color:var(--ui-papel);font:700 22px/1 var(--ui-tx);cursor:pointer}
#forestMapDialog .zoom i{position:relative;width:3px;height:min(130px,28vh);background:rgba(255,255,255,.75);box-shadow:0 0 0 1px rgba(54,62,80,.45)}
#forestMapDialog .zoom i::after{content:'';position:absolute;left:-6px;top:calc(var(--z,0)*100%);width:11px;height:11px;margin-top:-7px;transform:rotate(45deg);background:var(--ui-papel);border:2px solid var(--ui-tinta)}
#forestMapDialog .aqui{position:absolute;right:max(16px,env(safe-area-inset-right));bottom:16px}
#forestMapDialog .lugar{position:absolute;left:0;top:14px;padding:7px 46px 8px max(18px,env(safe-area-inset-left));background:linear-gradient(90deg,rgba(54,62,80,.85) 60%,transparent);font:700 18px/1.1 var(--ui-tit)}#forestMapDialog .lugar small{display:block;font:500 13.5px var(--ui-tx);color:#dcd8cb;margin-top:2px}
#forestMapDialog .ficha{position:absolute;right:0;top:0;bottom:0;width:min(300px,42vw);box-sizing:border-box;padding:70px 24px 20px;display:none;flex-direction:column;background:linear-gradient(90deg,rgba(48,57,76,.93),rgba(48,57,76,.97))}#forestMapDialog .ficha.on{display:flex}
#forestMapDialog .ficha.on~.aqui{display:none}#forestMapDialog .ficha .ui-ic{font-size:26px;color:var(--ui-ouro)}
#forestMapDialog .ficha h3{margin:8px 0 2px;font:700 24px/1.1 var(--ui-tit)}#forestMapDialog .ficha p{margin:0;color:#dcd8cb}
#forestMapDialog .ficha .ui-pil{margin-top:auto;align-self:center}
@media (orientation:portrait){#forestMapDialog .ficha{top:auto;left:0;width:auto;padding:20px 24px 24px}#forestMapDialog .ficha .ui-pil{margin-top:16px}#forestMapDialog .lugar{top:12px}}`;document.head.appendChild(css);
dialog.innerHTML=`<canvas></canvas><div class="lugar"></div><div class="zoom"><button type="button" data-z="1" aria-label="Aproximar">+</button><i></i><button type="button" data-z="-1" aria-label="Afastar">−</button></div><div class="ficha"></div><button type="button" class="ui-pil aqui"><i>${ui('personagem')}</i>Onde estou</button><button type="button" class="ui-x" aria-label="Fechar o mapa">${ui('fechar')}</button>`;
const big=dialog.querySelector('canvas'),ficha=dialog.querySelector('.ficha'),lugarEl=dialog.querySelector('.lugar'),regua=dialog.querySelector('.zoom i');
const RES=movel?900:1200,base=document.createElement('canvas');base.width=base.height=RES;
let pronto=false,info=null,M0=null;
const game=()=>window.arcanoWaterV1226?.getGrassPlayer?.()||null;
const rnd=(i,j)=>{let h=(i*73856093)^(j*19349663);h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967296;};
const liso=(x,y)=>{const i=Math.floor(x),j=Math.floor(y),f=x-i,g=y-j,u=f*f*(3-2*f),v=g*g*(3-2*g);return (rnd(i,j)*(1-u)+rnd(i+1,j)*u)*(1-v)+(rnd(i,j+1)*(1-u)+rnd(i+1,j+1)*u)*v;};
const cl=(v,a,b)=>v<a?a:v>b?b:v,ss=(a,b,v)=>{v=cl((v-a)/(b-a),0,1);return v*v*(3-2*v);};

/* ---------- fundo ---------- */
function constroi(){
 const isl=window.arcanoIsland,H=window.arcanoIslandHeight,api=window.arcanoWaterV1226;
 if(!isl||!H||!api){setTimeout(constroi,500);return;}info=isl;
 if(!isl.forest&&(constroi.n=(constroi.n||0)+1)<60){setTimeout(constroi,500);return;}
 const C=isl.center,R=isl.radius,x0=C.x-R,z0=C.z-R,st=2*R/RES;M0={x0,z0,st,C,R};
 const alt=new Float32Array(RES*RES),ag=new Float32Array(RES*RES);let lin=0;
 const agua=(x,z)=>{if(Math.abs(x)<64&&Math.abs(z)<50){const p=window.arcanoRiverProfile;return !!(p&&p.depthAt(x,z)>.02);}const o=window.arcanoOuterWater&&window.arcanoOuterWater(x,z);return !!(o&&o.depth>.02);};
 (function mede(){const t=performance.now();
  while(lin<RES&&performance.now()-t<7){const z=z0+(lin+.5)*st;for(let c=0;c<RES;c++){const x=x0+(c+.5)*st;if((x-C.x)**2+(z-C.z)**2>(R+3)**2)continue;const k=lin*RES+c;alt[k]=H(x,z);ag[k]=agua(x,z)?1:0;}lin++;}
  if(lin<RES){setTimeout(mede,12);return;}
  // margem: a máscara da água borrada dá a distância até a beira
  const borra=(A,r)=>{const B=new Float32Array(A.length),w=2*r+1;for(let j=0;j<RES;j++){let s=0;for(let i=-r;i<=r;i++)s+=A[j*RES+cl(i,0,RES-1)];for(let i=0;i<RES;i++){B[j*RES+i]=s/w;s+=A[j*RES+Math.min(RES-1,i+r+1)]-A[j*RES+Math.max(0,i-r)];}}
   const D=new Float32Array(A.length);for(let i=0;i<RES;i++){let s=0;for(let j=-r;j<=r;j++)s+=B[cl(j,0,RES-1)*RES+i];for(let j=0;j<RES;j++){D[j*RES+i]=s/w;s+=B[Math.min(RES-1,j+r+1)*RES+i]-B[Math.max(0,j-r)*RES+i];}}return D;};
  setTimeout(()=>{const beira=borra(ag,2),largo=borra(ag,7);setTimeout(()=>{const suave=borra(alt,1);pinta(isl,api,alt,suave,ag,beira,largo);},20);},20);})();
}
function pinta(isl,api,alt,sv,ag,beira,largo){
 const {x0,z0,st,C,R}=M0,g=base.getContext('2d'),img=g.createImageData(RES,RES),d=img.data;let j=0;
 (function faixa(){const t=performance.now();
  for(;j<RES&&performance.now()-t<8;j++)for(let i=0;i<RES;i++){const x=x0+(i+.5)*st,z=z0+(j+.5)*st,k=j*RES+i,o=k*4,dist=Math.hypot(x-C.x,z-C.z);if(dist>R){d[o+3]=0;continue;}
   const e=k+(i<RES-1?1:0),w=k-(i>0?1:0),s=k+(j<RES-1?RES:0),n=k-(j>0?RES:0),dx=(sv[e]-sv[w])/(2*st),dz=(sv[s]-sv[n])/(2*st),incl=Math.hypot(dx,dz);
   const luz=cl((-dx*-.62-dz*.62*-1)*-1,-1.6,1.6);   // luz de noroeste: encosta virada para lá clareia
   const m=liso(x*.022,z*.022)*.6+liso(x*.07,z*.07)*.4,h=alt[k],al=ss(8,46,h);
   let r=122+al*36+(m-.5)*26,gg=142+al*18+(m-.5)*20,b=74+al*18+(m-.5)*10;
   if(m>.60){r+=9;gg+=9;b+=2;}                                  // manchas de borda firme, como aguada
   const pedra=ss(.62,1.05,incl);r+=(150-r)*pedra*.75;gg+=(138-gg)*pedra*.75;b+=(106-b)*pedra*.75;
   let f=1+luz*.26;
   const cv=(h/5)%1,lc=Math.min(cv,1-cv)/Math.max(.04,incl*st/5);if(lc<.55&&incl>.05)f*=.93;                     // curvas de nível bem leves
   const risco=ss(.85,1.5,incl)*(.5+.5*liso(x*.9+h*.7,z*.9));f*=1-risco*.42;                                       // barrancos a traço
   const W=beira[k];if(W>.04){const mix=(R2,G2,B2,q)=>{r+=(R2-r)*q;gg+=(G2-gg)*q;b+=(B2-b)*q;};   // areia, traço, raso e fundo, com bordas suaves
    mix(200,188,138,ss(.04,.2,W));f+=(1-f)*ss(.1,.4,W);mix(70,92,90,ss(.3,.44,W));mix(166,210,200,ss(.52,.66,W));const fundo=ss(.45,1,largo[k]);mix(122-fundo*60,184-fundo*38,186-fundo*18,ss(.7,.95,W));f*=1+(liso(x*.05,z*.12)-.5)*.07*W;}
   const cid=dist<isl.cityRadius?1:0;if(cid&&W<.1&&dist>71){r=214;gg=204;b=178;f=1+(m-.5)*.08;}
   const bd=R-dist;if(bd<9){const q=1-bd/9;r+=(116-r)*q;gg+=(104-gg)*q;b+=(82-b)*q;if(bd<1.6)f*=.55;}
   d[o]=cl(r*f,0,255);d[o+1]=cl(gg*f,0,255);d[o+2]=cl(b*f,0,255);d[o+3]=255;}
  if(j<RES){setTimeout(faixa,12);return;}
  g.putImageData(img,0,0);
  // floresta: sombra, copa e luz de cada tufo
  const L=[];for(const a of api.forestInstances||[])if(a.type==='tree'||a.type==='pine')L.push([a.x,a.z]);if(isl.forest&&isl.forest.spots)for(const s of isl.forest.spots)L.push([s.x,s.z]);
  const rr=1.9/st*1.15;for(const [cor,ox,oy,k] of [['rgba(62,78,42,.34)',.4,.5,1.05],['#748a49',0,0,.95],['#8a9f55',-.25,-.3,.5]]){g.fillStyle=cor;g.beginPath();for(const [x,z] of L){const px=(x-x0)/st+ox*rr,py=(z-z0)/st+oy*rr,q=rr*k*(.8+.4*rnd(x*7|0,z*7|0));g.moveTo(px+q,py);g.arc(px,py,q,0,6.283);}g.fill();}
  pronto=true;suja=true;})();
}
window.arcanoMinimapaFundo=()=>pronto?base:null;   // exportação do fundo para o Godot
window.arcanoMinimapaCidade=()=>{suja=true;return true;};

/* ---------- camadas vetoriais (nítidas em qualquer zoom) ---------- */
const TELHA={quente:['#c06b4c','#a65640'],frio:['#5f86a0','#4c6f8a']};
const FRIOS=new Set(['elegante','hotel','mansao','academia','banco','observatorio','templo','joalheria','alfaiataria','encantamentos','cartografo']);
const caminho=(c,L,at)=>{c.beginPath();const q=L.map(p=>at(p.x,p.z)),n=q.length;c.moveTo(...q[0]);for(let i=1;i<n-1;i++){const f=.3,a=q[i-1],o=q[i],b=q[i+1];c.lineTo(o[0]+(a[0]-o[0])*f,o[1]+(a[1]-o[1])*f);c.quadraticCurveTo(o[0],o[1],o[0]+(b[0]-o[0])*f,o[1]+(b[1]-o[1])*f);}c.lineTo(...q[n-1]);};
function camadas(c,at,zoom){const isl=info,C=isl.center,Cd=window.arcanoCidade,D=Cd&&Cd.dados,[cx,cy]=at(C.x,C.z),k=zoom;c.lineJoin=c.lineCap='round';
 // estradas
 for(const [cor,l] of [['#7d6d49',5.8],['#e0cf9f',4.2]]){c.strokeStyle=cor;c.lineWidth=Math.max(cor==='#7d6d49'?3.4:2,l*k);for(const L of isl.roads||[]){caminho(c,L,at);c.stroke();}
  c.beginPath();for(let x=-64;x<=64;x+=4){const [a,b]=at(x,.92-.70*Math.sin(x*.47+.6)+.17*Math.sin(x*1.34));x>-64?c.lineTo(a,b):c.moveTo(a,b);}c.stroke();}
 for(const s of isl.streams||[]){if(!s.pts)continue;for(const [cor,l] of [['#4f7a80',4.4],['#8fc6c6',3]]){c.strokeStyle=cor;c.lineWidth=Math.max(1.2,l*k);caminho(c,s.pts,at);c.stroke();}}
 // cidade
 const arco=(r,x,y)=>{c.beginPath();c.arc(x==null?cx:x,y==null?cy:y,Math.max(.1,r*k),0,6.2832);};
 if(D){
  c.fillStyle='#c9bd9f';for(const r of D.ruas){if(r.tipo==='anel'){c.beginPath();c.arc(cx,cy,r.r1*k,0,6.2832);c.arc(cx,cy,r.r0*k,0,6.2832,true);c.fill();}}
  c.strokeStyle='#c9bd9f';c.lineCap='butt';for(const r of D.ruas){if(r.tipo!=='radial')continue;const a=r.a*Math.PI/180;c.lineWidth=(r.a===90?10:6)*k;c.beginPath();c.moveTo(cx+Math.cos(a)*75*k,cy+Math.sin(a)*75*k);c.lineTo(cx+Math.cos(a)*(r.a===90?131:123)*k,cy+Math.sin(a)*(r.a===90?131:123)*k);c.stroke();}
  if(D.alta){const A=D.alta;for(const [r,f] of [[A.r1[1],'#ddd2b6'],[A.r2[1],'#e8dfc8'],[A.r2[0],'#9fae6e']]){arco(r);c.fillStyle=f;c.fill();c.strokeStyle='#8d8166';c.lineWidth=Math.max(1,1.3*k);c.stroke();}
   c.fillStyle='#d2c6a8';c.fillRect(cx-A.faixa*k,cy+20*k,2*A.faixa*k,(A.r1[1]-19)*k);}
  for(const q of D.pracas){const [a,b]=at(q.x,q.z);arco(q.R,a,b);c.fillStyle='#ece3cc';c.fill();c.strokeStyle='#a89a78';c.lineWidth=Math.max(.8,.7*k);c.stroke();arco(q.R*.55,a,b);c.strokeStyle='#cbbd99';c.stroke();}
  {const [a,b]=at(C.x,C.z+88);arco(13,a,b);c.fillStyle='#ece3cc';c.fill();c.stroke();arco(5,a,b);c.fillStyle='#86bfc4';c.fill();c.strokeStyle='#6d7f80';c.stroke();}
  for(const l of D.predios){const [a,b]=at(l.x,l.z),w=l.w*k,h=l.d*k;if(['jardim','patio','terraco'].includes(l.tipo)){c.save();c.translate(a,b);c.rotate(-l.ry);c.fillStyle=l.tipo==='jardim'?'#9fb26c':'#d8cba9';c.fillRect(-w/2,-h/2,w,h);c.restore();continue;}
   const T=FRIOS.has(l.tipo)?TELHA.frio:TELHA.quente;c.save();c.translate(a,b);c.rotate(-l.ry);c.fillStyle='rgba(70,56,40,.35)';c.fillRect(-w/2+.9*k,-h/2+1.1*k,w,h);c.fillStyle=T[0];c.fillRect(-w/2,-h/2,w,h/2);c.fillStyle=T[1];c.fillRect(-w/2,0,w,h/2);
   if(k>1.1){c.strokeStyle='rgba(255,240,215,.45)';c.lineWidth=Math.max(.7,.35*k);c.beginPath();c.moveTo(-w/2,0);c.lineTo(w/2,0);c.stroke();c.strokeStyle='rgba(74,46,34,.75)';c.lineWidth=Math.max(.6,.3*k);c.strokeRect(-w/2,-h/2,w,h);}c.restore();}
 }
 // castelo
 {const s=window.arcanoCastleSite;if(s){const [a,b]=at(s.x,s.z),u=k;c.fillStyle='#e9e2d0';c.strokeStyle='#7f7763';c.lineWidth=Math.max(1,.9*k);c.beginPath();c.rect(a-15*u,b-16*u,30*u,26*u);c.fill();c.stroke();c.fillStyle='#5f86a0';c.fillRect(a-11*u,b-13*u,22*u,16*u);c.strokeRect(a-11*u,b-13*u,22*u,16*u);
   for(const [i,q] of [[-15,-16],[15,-16],[-15,10],[15,10],[0,-5]]){arco(i?4:5,a+i*u,b+q*u);c.fillStyle='#4c6f8a';c.fill();c.stroke();}}}
 // muralha com torres
 {const r=isl.cityRadius;c.lineCap='butt';for(const [cor,l] of [['#776b52',6.4],['#e6dcc2',4]]){const M=window.arcanoMuralha;if(M){c.beginPath();for(let i=0;i<=240;i++){const a=i/240*6.28319,q=M.raio(a)*k,x=cx+Math.cos(a)*q,y=cy+Math.sin(a)*q;i?c.lineTo(x,y):c.moveTo(x,y);}c.closePath();c.lineJoin='miter';}else arco(r);c.strokeStyle=cor;c.lineWidth=Math.max(2,l*k);c.stroke();}
  const MF=window.arcanoMuralha?window.arcanoMuralha.faces:null,NT=MF?MF.length:16;for(let i=0;i<NT;i++){const a=MF?(MF[i]+(i<NT-1?MF[i+1]:MF[0]+6.28319))/2:i/16*6.2832+.196,q=MF?window.arcanoMuralha.raio(a):r,x=cx+Math.cos(a)*q*k,y=cy+Math.sin(a)*q*k;if(MF){c.beginPath();c.rect(x-4*k,y-4*k,8*k,8*k);}else arco(3.6,x,y);c.fillStyle='#e6dcc2';c.fill();c.strokeStyle='#776b52';c.lineWidth=Math.max(.8,1.1*k);c.stroke();}}
 // vilas, casa do começo e píer
 const V=isl.village;if(V&&V.pads)for(const p of V.pads){const [a,b]=at(p.x,p.z),w=Math.max(3,p.w*k);c.save();c.translate(a,b);c.rotate(-p.rot);c.fillStyle='#c06b4c';c.fillRect(-w/2,-w*.4,w,w*.4);c.fillStyle='#a65640';c.fillRect(-w/2,0,w,w*.4);c.restore();}
 for(const v of window.arcanoVilas||[]){const [a,b]=at(v.x,v.z);arco(12,a,b);c.fillStyle='rgba(222,208,165,.85)';c.fill();for(let i=0;i<7;i++){const q=i/7*6.283+v.x,x=a+Math.cos(q)*17*k,y=b+Math.sin(q)*17*k,w=6.5*k;c.save();c.translate(x,y);c.rotate(q);c.fillStyle='#c06b4c';c.fillRect(-w/2,-w/2,w/2,w);c.fillStyle='#a65640';c.fillRect(0,-w/2,w/2,w);c.restore();}}
 const casa=window.arcanoAnimeHouse;if(casa){const [a,b]=at(casa.position.x,casa.position.z),w=9*k;c.fillStyle='#5f86a0';c.fillRect(a-w/2,b-w/2,w,w/2);c.fillStyle='#4c6f8a';c.fillRect(a-w/2,b,w,w/2);}
}
/* ---------- pinos ---------- */
const PIN={
 portal:(c,s)=>{c.beginPath();c.moveTo(0,-s);c.lineTo(s*.72,0);c.lineTo(0,s);c.lineTo(-s*.72,0);c.closePath();c.fillStyle='#fff';c.fill();c.strokeStyle='#3d4c66';c.lineWidth=s*.14;c.stroke();c.beginPath();c.moveTo(0,-s*.55);c.quadraticCurveTo(s*.06,-s*.06,s*.4,0);c.quadraticCurveTo(s*.06,s*.06,0,s*.55);c.quadraticCurveTo(-s*.06,s*.06,-s*.4,0);c.quadraticCurveTo(-s*.06,-s*.06,0,-s*.55);c.fillStyle='#3fb3c9';c.fill();},
 disco:(d,cor)=>(c,s)=>{c.beginPath();c.arc(0,0,s*.86,0,7);c.fillStyle='#3d4659';c.fill();c.strokeStyle='#efe7d6';c.lineWidth=s*.12;c.stroke();const p=new Path2D(d),e=s*1.05/24;c.save();c.scale(e,e);c.translate(-12,-12);c.fillStyle=cor||'#efe7d6';c.fill(p,'evenodd');c.restore();}};
const DS={vila:'M12 2.5 1.8 11.300l1.6 1.800L5 11.700V21h5.200v-6h3.600v6H19v-9.300l1.6 1.4 1.6-1.800z',mina:'M3 7.500C8 3 16 3 21 7.500l-1.3 1.800c-1.8-1.5-3.7-2.4-5.9-2.800l-.3 2 7.5 11-2.2 1.700L11.6 10l-1.5-3.400C8 7 6.1 7.9 4.3 9.300z',porto:'M12 2a3 3 0 0 1 1.3 5.700V10H17v2.300h-3.700v6.600c2.7-.5 4.3-2 4.9-4.300l-1.9.2 3.2-4.3 2 4.8-1.4-.2C19.3 19.3 16 21.7 12 22c-4-.3-7.3-2.7-8.1-6.900l-1.4.2 2-4.8 3.2 4.3-1.9-.2c.6 2.3 2.2 3.8 4.9 4.300v-6.600H7V10h3.700V7.700A3 3 0 0 1 12 2z',fogo:'M12.5 2c1 4 6.5 6.5 6.5 12.5 0 4-3 7.5-7 7.500s-7-3.3-7-7.300c0-3.2 1.8-5 3-7.2.6 1.3 1.2 2 2 2.5.2-3 .9-5.5 2.5-8z',arvore:'M12 2c4 0 7 2.7 7 6 1.7.9 2.5 2.3 2.5 4 0 2.6-2.2 4.5-5 4.500h-2.800V22h-3.400v-5.500H7.500c-2.8 0-5-1.9-5-4.5 0-1.7.8-3.1 2.5-4 0-3.3 3-6 7-6z',castelo:'M3 3h3v2.500h2.500V3h2.200v2.500h2.600V3h2.200v2.500H18V3h3v7l-2 2v9h-4.800v-4a2.2 2.2 0 0 0-4.4 0v4H5v-9l-2-2z',loja:'M4 3h16l2 6.500a2.7 2.7 0 0 1-5 1 2.7 2.7 0 0 1-5 0 2.7 2.7 0 0 1-5 0 2.7 2.7 0 0 1-5-1zM4 13.500h16V21h-6v-5h-4v5H4z',olho:'M12 5c5 0 8.5 3.2 10.5 7-2 3.8-5.5 7-10.5 7S3.5 15.8 1.5 12C3.5 8.2 7 5 12 5zm0 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8z',bau:window.arcanoUI?window.arcanoUI.IC.tesouro.match(/d="[^"]+"/g).map(q=>q.slice(3,-1)).join(' '):''};
let pinos=null;
function listaPinos(){const L=[],p=(n,t,x,z,ic,o)=>{if(x!=null&&isFinite(x)&&isFinite(z))L.push(Object.assign({n,t,x,z,ic},o||{}));},C=window.arcanoCidade,i=info,s=window.arcanoCastleSite;
 if(s)p('Castelo','Pátio de entrada',s.x,s.z+31,'castelo',{min:.9});
 p('Vale do Rio','Onde a aventura começa',0,1,'vila',{min:0});
 for(const v of window.arcanoVilas||[])p(v.nome,'Vila',v.x,v.z+6,'vila',{min:0});
 for(const m of window.arcanoMinas||[])if(m.front)p(m.nome,'Entrada da mina',m.front[0],m.front[1],'mina',{min:0});
 for(const c of window.arcanoAcampamentos||[])p(c.lit?'Acampamento aceso':'Acampamento apagado','Acampamento',c.x+5,c.z+5,'fogo',{min:1.1,ax:c.x,az:c.z});
 if(i.portSite){const a=i.portSite.at(i.radius-30,-3),b=i.portSite.at(i.radius+25,13.2);p('Porto dos Ventos','Porto',a.x,a.z,'porto',{min:0});p('Navio voador','Convés',b.x,b.z,'porto',{min:1.6});}
 {const g=window.arcanoLagoGrande;if(g)p('Árvore gigante','Margem do lago',g.x,g.z+g.r+14,'arvore',{min:0,ax:g.x,az:g.z});}
 if(i.village){const v=i.village;p('Vila da Montanha','Vila',v.spiral[20].x,v.spiral[20].z,'vila',{min:0});if(v.peakPad)p('Mirante da montanha','Vista',v.peakPad.x+2,v.peakPad.z,'olho',{min:.9});}
 if(i.streams&&i.streams[0]){const q=i.streams[0].pts[0];p('Nascente','Começo do rio',q.x+7,q.z+7,'olho',{min:1.1});}
 if(window.arcanoPierCastelo){const q=window.arcanoPierCastelo;p('Píer do castelo','Lago',q.x,q.zStart+4,'porto',{min:1.3});}
 for(const c of window.arcanoCirculos||[])if(c.para)p(c.nome==='Cidade Aurora'?'Portal para a cidade':'Portal · '+c.nome,'Altar de teleporte',c.saida.x,c.saida.z,'portal',{ax:c.x,az:c.z,min:c.nome==='Cidade Aurora'?.8:1.9});
 if(C)for(const l of C.lotes)if(l.nome&&l.porta)p(l.nome,'Cidade Aurora',l.porta.x,l.porta.z,'loja',{ax:l.x,az:l.z,min:2.9});
 const B=window.arcanoTesouros;if(B)for(const b of B.lista)if(b.aberto)p('Baú aberto',b.nome,b.x,b.z,'bau',{min:1.4,cor:'#b9b4a6'});
 for(const q of L)q.des=q.ic==='portal'?PIN.portal:PIN.disco(DS[q.ic],q.cor);return L;}
const NOMES=()=>{const L=[['Cidade Aurora',info.center.x,info.center.z,1.2,62],['Vale do Rio',0,1,.95]],g=window.arcanoLagoGrande;if(info.portSite){const a=info.portSite.at(info.radius-30,-3);L.push(['Porto dos Ventos',a.x,a.z,.85]);}if(info.village)L.push(['Vila da Montanha',info.village.spiral[20].x,info.village.spiral[20].z,.8]);if(g)L.push(['Árvore gigante',g.x,g.z,.85]);
 for(const v of window.arcanoVilas||[])L.push([v.nome,v.x,v.z+6,.8]);for(const m of window.arcanoMinas||[])if(m.front)L.push([m.nome,m.front[0],m.front[1],.72]);return L;};   // mais importantes primeiro: quem não cabe não aparece

/* ---------- desenho ---------- */
function ceu(c,w,h,t){c.fillStyle='#b4cbd3';c.fillRect(0,0,w,h);c.fillStyle='rgba(236,240,232,.55)';for(let i=0;i<26;i++){const x=((rnd(i,3)*1.3*w+t.x*.25)%(w*1.3)+w*1.3)%(w*1.3)-w*.15,y=((rnd(i,9)*1.3*h+t.y*.25)%(h*1.3)+h*1.3)%(h*1.3)-h*.15,r=30+rnd(i,5)*70;c.beginPath();for(let q=0;q<4;q++)c.ellipse(x+(q-1.5)*r*.75,y+(q%2)*r*.16,r*(q%3?.7:.5),r*.26,0,0,7);c.fill();}}
function seta(c,x,y,rumo,s){c.save();c.translate(x,y);c.rotate(Math.PI-rumo);const g=c.createRadialGradient(0,0,0,0,0,s*4);g.addColorStop(0,'rgba(255,255,255,.6)');g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.beginPath();c.moveTo(0,0);c.arc(0,0,s*4,-Math.PI/2-.55,-Math.PI/2+.55);c.fill();
 c.beginPath();c.moveTo(0,-s*1.25);c.lineTo(s*.95,s);c.lineTo(0,s*.5);c.lineTo(-s*.95,s);c.closePath();c.fillStyle='#46c3dc';c.strokeStyle='#fff';c.lineWidth=s*.24;c.lineJoin='round';c.stroke();c.fill();c.restore();}
const vis={x:0,z:-230,k:1},LIM={a:.4,b:7};let suja=true,sel=null,lote=[];
function grande(){const w=big.clientWidth,h=big.clientHeight,dp=Math.min(devicePixelRatio||1,2);if(big.width!==Math.round(w*dp)||big.height!==Math.round(h*dp)){big.width=Math.round(w*dp);big.height=Math.round(h*dp);}
 const c=big.getContext('2d');c.setTransform(dp,0,0,dp,0,0);const k=vis.k,at=(x,z)=>[w/2+(x-vis.x)*k,h/2+(z-vis.z)*k];ceu(c,w,h,{x:-vis.x*k,y:-vis.z*k});
 regua.style.setProperty('--z',(1-Math.log(k/LIM.a)/Math.log(LIM.b/LIM.a)).toFixed(3));
 if(!info||!pronto){c.fillStyle='#363e50';c.font="700 18px Philosopher,serif";c.textAlign='center';c.fillText('Desenhando o mapa…',w/2,h/2);return;}
 const {C,R}=M0,[bx,by]=at(C.x-R,C.z-R);c.save();c.shadowColor='rgba(52,66,84,.55)';c.shadowBlur=22;c.shadowOffsetY=9*dp;c.beginPath();{const [a,b]=at(C.x,C.z);c.arc(a,b,(R-.8)*k,0,7);}c.fillStyle='#74684f';c.fill();c.restore();
 c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';c.drawImage(base,bx,by,2*R*k,2*R*k);camadas(c,at,k);
 c.textAlign='center';c.textBaseline='middle';
 pinos=pinos||listaPinos();lote=[];const s=movel?13:14;for(const p of pinos){if(k<p.min&&p!==sel)continue;const [a,b]=at(p.ax??p.x,p.az??p.z);if(a<-20||a>w+20||b<-20||b>h+20)continue;const q=p===sel?s*1.3:s;c.save();c.translate(a,b);if(p===sel){c.beginPath();c.arc(0,0,q*1.45,0,7);c.strokeStyle='#fff';c.lineWidth=2.5;c.stroke();}p.des(c,q);c.restore();lote.push([p,a,b]);
  if(p.ic==='loja'&&k>4.2){c.font="700 13px 'Alegreya Sans',sans-serif";c.strokeStyle='rgba(54,62,80,.75)';c.lineWidth=3;c.strokeText(p.n,a,b+22);c.fillStyle='#fff';c.fillText(p.n,a,b+22);}}
 c.textAlign='center';c.textBaseline='middle';const al=1-ss(2.8,4.2,k);if(al>.02){const cx=[];for(const [n,x,z,f,dz] of NOMES()){const [a,b0]=at(x,z+(dz||0)),t=cl(14+k*8,16,32)*f,b=b0+(dz?0:15+t*.6);if(a<-200||a>w+200||b<-40||b>h+40)continue;c.font=`700 ${t}px Philosopher,serif`;const L=c.measureText(n).width/2+3,q=[a-L,b-t*.55,a+L,b+t*.55];if(cx.some(o=>q[0]<o[2]&&q[2]>o[0]&&q[1]<o[3]&&q[3]>o[1]))continue;cx.push(q);c.globalAlpha=al;c.strokeStyle='rgba(62,62,44,.62)';c.lineWidth=t*.16;c.lineJoin='round';c.strokeText(n,a,b);c.fillStyle='#f8f3e4';c.fillText(n,a,b);}c.globalAlpha=1;}
 if(sel&&sel.solto){const [a,b]=at(sel.x,sel.z);c.strokeStyle='#fff';c.lineWidth=2.5;c.beginPath();c.arc(a,b,11,0,7);c.moveTo(a-17,b);c.lineTo(a-6,b);c.moveTo(a+6,b);c.lineTo(a+17,b);c.moveTo(a,b-17);c.lineTo(a,b-6);c.moveTo(a,b+6);c.lineTo(a,b+17);c.stroke();}
 const g=game();if(g){const [a,b]=at(g.position.x,g.position.z);seta(c,a,b,g.heading||0,11);}
}
// minimapa: recorte redondo, aro claro e o norte
const tira=document.createElement('canvas');let tr=null;
function pequeno(){const c=small.getContext('2d'),w=small.width,h=small.height,g=game();c.clearRect(0,0,w,h);const px=g?g.position.x:0,pz=g?g.position.z:0,k=w/150,r=w/2-9;
 c.save();c.beginPath();c.arc(w/2,h/2,r,0,7);c.clip();c.fillStyle='#b4cbd3';c.fillRect(0,0,w,h);
 if(pronto){ // as camadas são desenhadas num recorte maior e só refeitas quando o jogador anda bastante
  if(!tr||Math.hypot(px-tr.x,pz-tr.z)>34||suja){suja=false;tira.width=tira.height=Math.ceil(w*1.5);tr={x:px,z:pz};const q=tira.getContext('2d'),W=tira.width,at=(x,z)=>[W/2+(x-px)*k,W/2+(z-pz)*k],{C,R}=M0,[bx,by]=at(C.x-R,C.z-R);q.clearRect(0,0,W,W);q.drawImage(base,bx,by,2*R*k,2*R*k);camadas(q,at,k);
   pinos=listaPinos();for(const p of pinos){if(k<p.min||p.ic==='loja')continue;const [a,b]=at(p.ax??p.x,p.az??p.z);if(a<0||b<0||a>W||b>W)continue;q.save();q.translate(a,b);p.des(q,w*.052);q.restore();}}
  c.drawImage(tira,w/2-tira.width/2-(px-tr.x)*k,h/2-tira.height/2-(pz-tr.z)*k);}
 seta(c,w/2,h/2,g&&g.heading||0,w*.04);c.restore();
 c.lineWidth=5;c.strokeStyle='rgba(54,62,80,.55)';c.beginPath();c.arc(w/2,h/2,r+1,0,7);c.stroke();c.lineWidth=2.6;c.strokeStyle='#efe7d6';c.beginPath();c.arc(w/2,h/2,r+1,0,7);c.stroke();
 c.beginPath();c.arc(w/2,10,10,0,7);c.fillStyle='#3d4659';c.fill();c.fillStyle='#efe7d6';c.font='700 14px Philosopher,serif';c.textAlign='center';c.textBaseline='middle';c.fillText('N',w/2,11);}

/* ---------- interação ---------- */
let volta=null;
function limita(){vis.k=cl(vis.k,LIM.a,LIM.b);if(M0){const d=Math.hypot(vis.x-M0.C.x,vis.z-M0.C.z);if(d>M0.R){const q=M0.R/d;vis.x=M0.C.x+(vis.x-M0.C.x)*q;vis.z=M0.C.z+(vis.z-M0.C.z)*q;}}}
function zoomEm(f,sx,sy){const w=big.clientWidth,h=big.clientHeight,wx=vis.x+(sx-w/2)/vis.k,wz=vis.z+(sy-h/2)/vis.k;vis.k=cl(vis.k*f,LIM.a,LIM.b);vis.x=wx-(sx-w/2)/vis.k;vis.z=wz-(sy-h/2)/vis.k;limita();grande();}
function escolhe(p){sel=p;if(!p){ficha.classList.remove('on');ficha.innerHTML='';grande();return;}const g=game(),m=g?Math.round(Math.hypot(p.x-g.position.x,p.z-g.position.z)):0;
 ficha.innerHTML=`${ui(p.ic==='portal'?'novo':p.ic==='bau'?'tesouro':p.solto?'mapa':'casa')}<h3></h3><p></p><button type="button" class="ui-pil"><i>${ui('jogar')}</i>Ir para lá</button>`;ficha.querySelector('h3').textContent=p.n;ficha.querySelector('p').textContent=p.t+' · a '+m+' m';ficha.querySelector('button').onclick=()=>teleport(p.x,p.z);ficha.classList.add('on');grande();}
function abre(){if(!dialog.hidden)return;dialog.hidden=false;toggle.setAttribute('aria-expanded','true');window.arcanoPausa=true;pinos=null;sel=null;ficha.classList.remove('on');const g=game();if(g){vis.x=g.position.x;vis.z=g.position.z;if(g.keys&&g.keys.clear)g.keys.clear();if(g.input){g.input.x=0;g.input.y=0;g.input.run=false;}}vis.k=cl(big.clientWidth/330,1.2,3);limita();
 const M=window.arcanoMenuPrincipal,B=window.arcanoTesouros;lugarEl.innerHTML='';lugarEl.append(g&&M&&M.lugarDe?M.lugarDe(g.position):'Ilha Central');const s=document.createElement('small');s.textContent=B?`Baús abertos: ${B.abertos} de ${B.total}`:'';lugarEl.append(s);grande();}
function fecha(){if(dialog.hidden)return;dialog.hidden=true;toggle.setAttribute('aria-expanded','false');window.arcanoPausa=false;}
toggle.addEventListener('click',e=>{e.stopPropagation();abre();});dialog.querySelector('.ui-x').addEventListener('click',fecha);
dialog.querySelector('.aqui').addEventListener('click',()=>{const g=game();if(g){vis.x=g.position.x;vis.z=g.position.z;vis.k=Math.max(vis.k,2);grande();}});
for(const b of dialog.querySelectorAll('.zoom button'))b.addEventListener('click',()=>zoomEm(b.dataset.z>0?1.45:1/1.45,big.clientWidth/2,big.clientHeight/2));
addEventListener('keydown',e=>{if(e.key==='Escape'&&!dialog.hidden){e.preventDefault();e.stopImmediatePropagation();sel?escolhe(null):fecha();}
 else if(e.key&&e.key.toLowerCase()==='n'&&!e.repeat&&document.body.classList.contains('play-active')&&!document.body.classList.contains('arc-menu-on')&&!/INPUT|TEXTAREA|SELECT/.test((document.activeElement||{}).tagName||'')){dialog.hidden?(window.arcanoPausa||abre()):fecha();}},true);
const dedos=new Map();let andou=0,pinca=0,quadro=0;const pede=()=>{if(!quadro)quadro=requestAnimationFrame(()=>{quadro=0;if(!dialog.hidden)grande();});};
big.addEventListener('pointerdown',e=>{try{big.setPointerCapture(e.pointerId);}catch(_){}dedos.set(e.pointerId,[e.clientX,e.clientY]);if(dedos.size===1)andou=0;pinca=0;});
big.addEventListener('pointermove',e=>{const a=dedos.get(e.pointerId);if(!a)return;const dx=e.clientX-a[0],dy=e.clientY-a[1];
 if(dedos.size===1){andou+=Math.abs(dx)+Math.abs(dy);vis.x-=dx/vis.k;vis.z-=dy/vis.k;limita();}
 dedos.set(e.pointerId,[e.clientX,e.clientY]);
 if(dedos.size===2){andou=99;const [p,q]=[...dedos.values()],d=Math.hypot(p[0]-q[0],p[1]-q[1]);if(pinca>0)zoomEm(d/pinca,(p[0]+q[0])/2,(p[1]+q[1])/2);pinca=d;}pede();});
const solta=e=>{const era=dedos.has(e.pointerId);dedos.delete(e.pointerId);pinca=0;if(!era||e.type==='pointercancel'||andou>9||dedos.size)return;let m=null,md=24;for(const [p,a,b] of lote){const d=Math.hypot(a-e.clientX,b-e.clientY);if(d<md){md=d;m=p;}}
 if(m){escolhe(m);return;}if(sel){escolhe(null);return;}const x=vis.x+(e.clientX-big.clientWidth/2)/vis.k,z=vis.z+(e.clientY-big.clientHeight/2)/vis.k;if(info&&Math.hypot(x-info.center.x,z-info.center.z)<info.radius)escolhe({n:'Ponto no mapa',t:'Lugar marcado',x,z,ic:'',solto:true,des:()=>{},min:99});};
big.addEventListener('pointerup',solta);big.addEventListener('pointercancel',solta);
big.addEventListener('wheel',e=>{e.preventDefault();zoomEm(Math.exp(-e.deltaY*.0014),e.clientX,e.clientY);},{passive:false});addEventListener('resize',pede);
if(document.fonts)Promise.all(['700 20px Philosopher',"700 13px 'Alegreya Sans'"].map(f=>document.fonts.load(f))).then(()=>{suja=true;pede();}).catch(()=>{});
/* ---------- ir para um ponto ---------- */
function groundAt(x,z){
 const inner=Math.abs(x)<63.6&&Math.abs(z)<49.6;
 let y=inner&&window.arcanoAnimeGround?window.arcanoAnimeGround.heightAt(x,z):(window.arcanoIslandHeight?window.arcanoIslandHeight(x,z):0);
 for(const f of window.arcanoGroundOverrides||[]){const h=f(x,z);if(h!=null&&h>y)y=h;}
 const w=window.arcanoOuterWater&&window.arcanoOuterWater(x,z);if(w)y=Math.max(y,w.level);
 return y;
}
function teleport(x,z){
 const p=game();if(!p)return false;
 if(window.arcanoIslandClamp){const c=window.arcanoIslandClamp(x,z);x=c[0];z=c[1];}
 p.position.set(x,groundAt(x,z)+.4,z);
 if(p.velocity&&p.velocity.set)p.velocity.set(0,0,0);
 fecha();return true;
}

constroi();let ct=0;(function tick(){requestAnimationFrame(tick);if(document.body.classList.contains('play-active')&&dialog.hidden&&!window.arcanoPausa&&(ct++%5===0))pequeno();})();
window.arcanoMapa={abre,fecha,vis,desenha:grande,escolhe,get pinos(){return pinos=listaPinos();},get pronto(){return pronto;},atualiza(){suja=true;}};
})();
