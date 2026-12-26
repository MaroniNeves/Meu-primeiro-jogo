/* Telas de carregamento do Ateliê Arcano (v91): cobrem o jogo enquanto a ilha, as minas e os shaders ficam prontos
   e de novo em Novo jogo / Continuar / Carregar (menu-principal.js), para começar sem travadas.
   Visual: céu arcano, círculo mágico com o heptagrama das sete ilhas, um mural da história (assets/menu/mural-N.jpg,
   os murais "azul e ouro" das minas) com o texto do capítulo, barra de progresso, etapa e dicas.
   As animações são só transform/opacity (CSS): continuam lisas mesmo quando o jogo ocupa o processador.
   O mesmo desenho existe no Godot (ui/carregamento.gd). API: window.arcanoCarga. */
(function(){
'use strict';
const url=new URLSearchParams(location.search);
const comMenu=!(url.has('semmenu')||url.has('raf'));   // testes automáticos: sem menu (comportamento antigo)
const movel=/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent)||innerWidth<680;

// ---------- círculo mágico (também usado pelo menu) ----------
// heptagrama {7/3} das sete ilhas, anel de runas geradas por semente (as mesmas no Godot) e sete orbes
function rng(seed){let a=seed>>>0;return()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296;};}
function runas(seed,n){const R=rng(seed),out=[];
 for(let k=0;k<n;k++){const tr=[[[1,0],[1,3]]],q=1+Math.floor(R()*3);
  for(let j=0;j<q;j++){const y0=Math.floor(R()*4),y1=Math.floor(R()*4),lado=R()<.5?0:2;tr.push(R()<.35?[[0,y0],[2,y1]]:[[1,y0],[lado,y1===y0?(y0+1)%4:y1]]);}
  out.push(tr);}
 return out;}
const ILHAS=['#ffb056','#7fd6ff','#9dff5a','#d3a2ff','#ff7aa8','#c8dcff','#b58cff'];
function circuloSVG(){
 const pt=(r,a)=>[(r*Math.cos(a)).toFixed(2),(r*Math.sin(a)).toFixed(2)];
 const ang=i=>-Math.PI/2+i*2*Math.PI/7;
 let ext='<circle r="48" stroke-width=".7"/><circle r="46.4" stroke-width=".3"/><circle r="39.6" stroke-width=".35"/>';
 const G=runas(20261211,28);
 G.forEach((tr,k)=>{const a=k*360/28;let d='';for(const[[x0,y0],[x1,y1]]of tr)d+=`M${(x0-1)*1.1} ${(y0-1.5)*1.1}L${(x1-1)*1.1} ${(y1-1.5)*1.1}`;
  ext+=`<path d="${d}" transform="rotate(${a}) translate(0 -43)" stroke-width=".42" stroke-linecap="round"/>`;});
 for(let k=0;k<56;k++){const a=k*2*Math.PI/56,[x0,y0]=pt(46.4,a),[x1,y1]=pt(k%2?45.2:44.4,a);ext+=`<path d="M${x0} ${y0}L${x1} ${y1}" stroke-width=".3"/>`;}
 let int='';
 const est=[];for(let i=0;i<7;i++)est.push(pt(37,ang((i*3)%7)).join(' '));
 int+=`<polygon points="${est.join(' ')}" stroke-width=".55" stroke-linejoin="round"/>`;
 const hep=[];for(let i=0;i<7;i++)hep.push(pt(37,ang(i)).join(' '));
 int+=`<polygon points="${hep.join(' ')}" stroke-width=".28"/>`;
 int+='<circle r="22.5" stroke-width=".45"/><circle r="20.8" stroke-width=".25"/>';
 const est2=[];for(let i=0;i<7;i++)est2.push(pt(20.8,ang((i*2)%7)+Math.PI/7).join(' '));
 int+=`<polygon points="${est2.join(' ')}" stroke-width=".4" stroke="#7fd6ff"/>`;
 for(let i=0;i<7;i++){const[x,y]=pt(37,ang(i));int+=`<circle cx="${x}" cy="${y}" r="3.3" fill="${ILHAS[i]}" fill-opacity=".22" stroke="none"/><circle cx="${x}" cy="${y}" r="1.7" fill="${ILHAS[i]}" stroke="#fff6da" stroke-width=".3"/>`;}
 int+='<circle r="5.2" fill="#7fd6ff" fill-opacity=".18" stroke="#7fd6ff" stroke-width=".4"/><circle r="2.2" fill="#e6f8ff" stroke="none"/>';
 const svg=(cls,g)=>`<svg class="${cls}" viewBox="-50 -50 100 100" aria-hidden="true"><g fill="none" stroke="#e8c56a">${g}</g></svg>`;
 return `<div class="arc-circulo">${svg('ext',ext)}${svg('int',int)}</div>`;
}
window.arcanoCirculoSVG=circuloSVG;

// ---------- história (murais das minas) e dicas ----------
const HIST=[
 ['I','Antes das fendas, as terras eram uma só. Rios corriam de ponta a ponta e as aldeias viviam sob o mesmo sol.'],
 ['II','Num dia sem aviso, o chão se rasgou. Das fendas subiu uma névoa roxa que não pertencia a este mundo.'],
 ['III','Onde a névoa tocava, a terra secava e as árvores morriam. Criaturas de sombra nasceram dela, e o povo fugiu.'],
 ['IV','Um mago reuniu as orbes, pedras que guardavam o poder do mundo, e despertou a luz de cada uma delas.'],
 ['V','Com o poder das orbes, o mago arrancou sete pedaços de terra ainda puros e os ergueu aos céus.'],
 ['VI','Acima das nuvens, as sete ilhas flutuam até hoje. Lá embaixo, as fendas ainda pulsam, à espera.']];
const DICAS=movel?[
 'Segure o botão Correr para atravessar a ilha mais depressa.',
 'Deslize o dedo na tela para girar a câmera; use a pinça ou + e − para aproximar.',
 'Os botões 1, 2 e 3 lançam Arcane Volley, Dragonbreath e Glacier.',
 'Nas minas, toque em "Ler o mural" para conhecer a história das sete ilhas.',
 'O jogo salva sozinho a cada poucos minutos. Na pausa você também pode salvar.',
 'Procure a árvore gigante no meio do lago: uma ponte em arco leva até ela.',
 'Na borda leste da ilha fica o Porto dos Ventos, com um navio voador atracado.',
 'Portas e janelas do porto abrem: chegue perto e toque no botão que aparece.']:[
 'Segure Shift para correr pelas estradas da ilha.',
 'As teclas 1, 2 e 3 lançam Arcane Volley, Dragonbreath e Glacier.',
 'Nas minas, aperte E perto dos murais para ler a história das sete ilhas.',
 'V alterna entre a primeira e a terceira pessoa.',
 'O jogo salva sozinho a cada poucos minutos. Esc abre a pausa, onde você também pode salvar.',
 'A roda do mouse aproxima e afasta a câmera.',
 'Procure a árvore gigante no meio do lago: uma ponte em arco leva até ela.',
 'Na borda leste da ilha fica o Porto dos Ventos, com um navio voador atracado.',
 'Portas e janelas do porto abrem: chegue perto e aperte E.'];

// ---------- estilo ----------
const css=document.createElement('style');
css.textContent=`
#arcLoad{position:fixed;inset:0;z-index:99999;display:flex;flex-direction:column;align-items:center;justify-content:space-between;overflow:hidden;
 padding:clamp(10px,3.2vh,34px) clamp(14px,4vw,48px) clamp(12px,3vh,30px);box-sizing:border-box;color:#eaf2ff;font:500 15px system-ui,'Segoe UI',sans-serif;
 background:radial-gradient(ellipse at 50% 118%,#3b1f5c 0%,#1a1236 34%,transparent 62%),radial-gradient(ellipse at 50% 30%,#1b2b4d 0%,#0b1224 58%,#05070e 100%);transition:opacity .7s ease}
#arcLoad.hide{opacity:0;pointer-events:none}
#arcLoad .estrelas{position:absolute;inset:0;pointer-events:none;opacity:.8;background-image:
 radial-gradient(1.2px 1.2px at 12% 18%,#fff8,transparent),radial-gradient(1px 1px at 27% 62%,#fff6,transparent),radial-gradient(1.4px 1.4px at 41% 12%,#ffffffa0,transparent),
 radial-gradient(1px 1px at 58% 34%,#fff7,transparent),radial-gradient(1.3px 1.3px at 73% 8%,#fff9,transparent),radial-gradient(1px 1px at 86% 47%,#fff6,transparent),
 radial-gradient(1.2px 1.2px at 94% 21%,#fff8,transparent),radial-gradient(1px 1px at 6% 78%,#fff5,transparent),radial-gradient(1px 1px at 66% 72%,#fff5,transparent),
 radial-gradient(1.5px 1.5px at 33% 39%,#ffe7b0aa,transparent),radial-gradient(1.5px 1.5px at 79% 63%,#bfe9ffaa,transparent)}
#arcLoad .motas{position:absolute;inset:0;pointer-events:none;overflow:hidden}
#arcLoad .motas i{position:absolute;bottom:-12px;width:5px;height:5px;border-radius:50%;background:#ffe3a0;box-shadow:0 0 10px 2px #ffd27a88;opacity:0;animation:arcMota 9s linear infinite;will-change:transform,opacity}
#arcLoad .motas i:nth-child(3n){background:#bfe9ff;box-shadow:0 0 10px 2px #7fd6ff88}
#arcLoad .motas i:nth-child(4n){background:#e2c8ff;box-shadow:0 0 10px 2px #b58cff88}
@keyframes arcMota{0%{transform:translate3d(0,0,0) scale(.6);opacity:0}12%{opacity:.9}80%{opacity:.6}100%{transform:translate3d(var(--dx,20px),-96vh,0) scale(1.1);opacity:0}}
#arcLoad .topo{position:relative;display:flex;align-items:center;gap:clamp(10px,2vw,22px);z-index:1}
#arcLoad .arc-circulo{position:relative;width:clamp(64px,13vh,118px);height:clamp(64px,13vh,118px);flex:none}
.arc-circulo svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible;will-change:transform;filter:drop-shadow(0 0 5px rgba(232,197,106,.55))}
.arc-circulo .ext{animation:arcGira 90s linear infinite}
.arc-circulo .int{animation:arcGira 60s linear infinite reverse}
@keyframes arcGira{to{transform:rotate(360deg)}}
#arcLoad h1{margin:0;font:700 clamp(28px,6.2vh,54px)/1.02 Georgia,'Noto Serif','Times New Roman',serif;letter-spacing:.035em;color:#f4e9c8;
 background:linear-gradient(180deg,#fff6da 0%,#f0d58a 48%,#c99a3e 100%);-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;filter:drop-shadow(0 0 14px rgba(255,205,110,.35))}
#arcLoad .sub{margin-top:4px;font:600 clamp(10px,1.7vh,13px)/1.2 system-ui,sans-serif;letter-spacing:.34em;text-transform:uppercase;color:#cdb88a}
#arcLoad .historia{position:relative;z-index:1;display:flex;flex-direction:column;align-items:center;gap:clamp(6px,1.6vh,14px);width:min(760px,92vw);min-height:0;flex:1 1 auto;justify-content:center}
#arcLoad .mural{position:relative;width:100%;max-height:44vh;aspect-ratio:1024/427;border-radius:10px;overflow:hidden;
 box-shadow:0 0 0 1px rgba(232,197,106,.45),0 0 0 5px rgba(12,18,34,.7),0 0 0 6px rgba(232,197,106,.25),0 18px 50px rgba(0,0,0,.6),0 0 60px rgba(127,214,255,.12)}
#arcLoad .mural img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0;transition:opacity 1.2s ease;transform:scale(1.04);animation:arcZoom 16s ease-in-out infinite alternate}
#arcLoad .mural img.on{opacity:1}
@keyframes arcZoom{from{transform:scale(1.02)}to{transform:scale(1.09) translateX(-1.2%)}}
#arcLoad .texto{max-width:680px;text-align:center;font:italic 500 clamp(12px,2.1vh,16px)/1.45 Georgia,'Noto Serif',serif;color:#e7dcc0;min-height:2.9em;transition:opacity .8s}
#arcLoad .texto b{font-style:normal;font-weight:700;color:#f0d58a;letter-spacing:.08em;margin-right:.4em}
#arcLoad .base{position:relative;z-index:1;width:min(760px,92vw)}
#arcLoad .linha{display:flex;justify-content:space-between;align-items:baseline;margin-bottom:7px;font-size:clamp(12px,1.9vh,14px)}
#arcLoad .etapa{color:#eaf2ff;opacity:.92}
#arcLoad .pct{font:700 13px system-ui,sans-serif;color:#f0d58a;letter-spacing:.06em}
#arcLoad .barra{position:relative;height:9px;border-radius:6px;background:rgba(255,255,255,.07);border:1px solid rgba(232,197,106,.38);overflow:hidden;box-shadow:inset 0 1px 3px rgba(0,0,0,.5)}
#arcLoad .cheio{position:absolute;left:0;top:0;bottom:0;width:0;border-radius:6px;background:linear-gradient(90deg,#6a4fd8 0%,#5fc8ff 46%,#ffd27a 100%);box-shadow:0 0 12px rgba(127,214,255,.55);transition:width .45s ease}
#arcLoad .brilho{position:absolute;top:0;bottom:0;left:0;width:28%;background:linear-gradient(90deg,transparent,rgba(255,255,255,.38),transparent);animation:arcBrilho 1.9s linear infinite;will-change:transform}
@keyframes arcBrilho{from{transform:translateX(-110%)}to{transform:translateX(380%)}}
#arcLoad .dica{margin-top:9px;text-align:center;font-size:clamp(11px,1.8vh,13px);color:#a9b8d0;min-height:1.3em;transition:opacity .6s}
#arcLoad .dica b{color:#f0d58a;font-weight:600}
@media (max-height:480px){#arcLoad .mural{max-height:40vh}#arcLoad .sub{display:none}#arcLoad .texto{min-height:0}}
@media (max-width:560px) and (orientation:portrait){#arcLoad .topo{flex-direction:column;text-align:center}}
/* visual da v106: folha de papel, tinta e um fio de progresso (as fontes vêm de interface.js) */
#arcLoad{background:#ece4d3;color:#363e50;font:500 16px 'Alegreya Sans','Segoe UI',sans-serif}
#arcLoad .estrelas,#arcLoad .motas,#arcLoad .topo .arc-circulo,#arcLoad .brilho{display:none}
#arcLoad h1{font:700 clamp(26px,7vh,46px)/1 'Philosopher',Georgia,serif;letter-spacing:-.01em;background:none;-webkit-text-fill-color:currentColor;color:#363e50;filter:none;text-align:center}
#arcLoad .sub{display:none}
#arcLoad .mural{border-radius:2px;box-shadow:0 0 0 1px #363e50,0 0 0 6px #ece4d3,0 0 0 7px rgba(54,62,80,.4)}
#arcLoad .texto{margin-top:6px;font:400 clamp(14px,3.2vh,19px)/1.3 'Philosopher',Georgia,serif;color:#454d5f}
#arcLoad .texto b{color:#363e50;letter-spacing:0}
#arcLoad .linha{font-size:15px;margin-bottom:6px}#arcLoad .etapa{color:#5b6375}#arcLoad .pct{font:700 15px 'Alegreya Sans',sans-serif;color:#363e50;letter-spacing:0}
#arcLoad .barra{height:4px;border:0;border-radius:2px;background:rgba(54,62,80,.2);box-shadow:none;overflow:visible}
#arcLoad .cheio{background:#363e50;border-radius:2px;box-shadow:none}
#arcLoad .cheio::after{content:'';position:absolute;right:-9px;top:-7px;width:18px;height:18px;background:#b5823a;clip-path:polygon(50% 0,60% 40%,100% 50%,60% 60%,50% 100%,40% 60%,0 50%,40% 40%)}
#arcLoad .dica{font-size:14.5px;color:#5b6375}#arcLoad .dica b{color:#8a5f22;font-weight:700}
#arcLoad.falha .historia{display:none}#arcLoad.falha{justify-content:space-evenly}#arcFalha p{margin:2px 0 10px;font-size:17px;line-height:1.3;color:#363e50}#arcFalha button{min-height:46px;padding:0 28px;border:0;border-radius:23px;background:#363e50;color:#f6f0e2;font:700 18px 'Philosopher',Georgia,serif}#arcFalha small{display:block;margin-top:9px;font-size:13px;opacity:.8}`;
document.head.appendChild(css);

// ---------- montagem ----------
const el=document.createElement('div');el.id='arcLoad';el.setAttribute('role','status');el.setAttribute('aria-live','polite');
let motas='';for(let i=0;i<14;i++){const x=(i*73)%100,dur=7+(i*37)%6,dl=-(i*1.3)%9,dx=((i*29)%60)-30;motas+=`<i style="left:${x}%;animation-duration:${dur}s;animation-delay:${dl}s;--dx:${dx}px"></i>`;}
el.innerHTML=`<div class="estrelas"></div><div class="motas">${motas}</div>
<div class="topo">${circuloSVG()}<div><h1>Ateliê Arcano</h1><div class="sub">✦ As sete ilhas acima das nuvens ✦</div></div></div>
<div class="historia"><div class="mural"></div><div class="texto"></div></div>
<div class="base"><div class="linha"><span class="etapa">Carregando…</span><span class="pct">0%</span></div><div class="barra"><div class="cheio"></div><div class="brilho"></div></div><div class="dica"></div></div>`;
const mount=()=>{if(document.body)document.body.appendChild(el);else requestAnimationFrame(mount);};mount();
const fill=el.querySelector('.cheio'),step=el.querySelector('.etapa'),pct=el.querySelector('.pct'),mural=el.querySelector('.mural'),texto=el.querySelector('.texto'),dica=el.querySelector('.dica');
let falhou=false;let cap=Math.floor(Math.random()*6),ndica=Math.floor(Math.random()*DICAS.length),imgs=[];
function mostraCap(i){
 cap=(i+6)%6;let im=imgs[cap];
 if(!im){im=new Image();im.alt='';im.decoding='async';im.src='assets/menu/mural-'+(cap+1)+'.jpg';imgs[cap]=im;mural.appendChild(im);}
 const liga=()=>{for(const o of mural.querySelectorAll('img'))o.classList.toggle('on',o===im);};
 if(im.complete)liga();else im.onload=liga;
 texto.style.opacity=0;setTimeout(()=>{if(falhou)return;texto.innerHTML='<b>'+HIST[cap][0]+'</b>'+HIST[cap][1];texto.style.opacity=1;},350);
 // já pede o próximo
 const p=(cap+1)%6;if(!imgs[p]){const n=new Image();n.alt='';n.decoding='async';n.src='assets/menu/mural-'+(p+1)+'.jpg';imgs[p]=n;mural.appendChild(n);}
}
function mostraDica(){ndica=(ndica+1)%DICAS.length;dica.style.opacity=0;setTimeout(()=>{if(falhou)return;dica.innerHTML='<b>Dica:</b> '+DICAS[ndica];dica.style.opacity=1;},300);}
mostraCap(cap);mostraDica();
let relogio=null;
const roda=()=>{clearInterval(relogio);relogio=setInterval(()=>{if(el.style.display==='none')return;mostraCap(cap+1);mostraDica();},8000);};roda();

let ultimoP=0;
const set=(p,msg)=>{ultimoP=p;fill.style.width=Math.round(p*100)+'%';pct.textContent=Math.round(p*100)+'%';if(msg)step.textContent=msg;};
const wait=(cond,max)=>new Promise(res=>{const t0=performance.now(),f=()=>{let ok=false;try{ok=cond();}catch(e){}if(ok||performance.now()-t0>max)res(ok);else setTimeout(f,120);};f();});
const frames=n=>new Promise(res=>{let k=0;const f=()=>{if(++k>=n)res();else requestAnimationFrame(f);};requestAnimationFrame(f);});
/* v113: se o motor do jogo não subiu, descobre o motivo e tenta sozinho (até 2 vezes) antes de pedir ajuda.
   Antes o menu abria mesmo assim e "Novo jogo" respondia só que o mundo não terminou de carregar. */
const CH='arcano.tentativas',FA=()=>window.arcanoFalhas||{arquivos:[],motivo:'',fim:true},motor=()=>!!(window.arcanoWaterV1226&&window.arcanoWaterV1226.scene);
const tent=v=>{try{if(v===undefined)return +sessionStorage.getItem(CH)||0;if(v)sessionStorage.setItem(CH,v);else sessionStorage.removeItem(CH);}catch(e){return 9;}return v;};
async function recarrega(){const F=FA();   // baixa de novo, sem usar a cópia guardada, só o que falhou
 await Promise.race([Promise.all(F.arquivos.map(u=>fetch(u,{cache:'reload'}).then(r=>r.blob()).catch(()=>{}))),new Promise(r=>setTimeout(r,20000))]);location.reload();}

function telaFalha(){
 falhou=true;el.classList.add('falha');const F=FA(),gpu=/webgl|context/i.test(F.motivo),rede=F.arquivos.length>0;show();clearInterval(relogio);
 const t=gpu?'O navegador não liberou a parte gráfica (WebGL) para o jogo. Feche as outras abas e aplicativos abertos e tente de novo.':rede?'Alguns arquivos do jogo não chegaram pela internet. Confira a conexão e tente de novo.':'O mundo não conseguiu abrir neste aparelho agora. Tente de novo.';
 const nome=u=>{try{return new URL(u).pathname.split('/').pop();}catch(e){return u;}},det=[F.motivo,F.arquivos.slice(0,3).map(nome).join(', ')].filter(Boolean).join(' · ')||'motor não iniciou';
 step.textContent='Não deu para abrir o mundo';pct.textContent='';fill.style.width='0%';texto.style.opacity=0;
 dica.style.opacity=1;dica.innerHTML='<div id="arcFalha"><p></p><button type="button">Tentar de novo</button><small></small></div>';
 dica.querySelector('p').textContent=t;dica.querySelector('small').textContent='versão '+(window.arcanoVersao||'?')+' · '+det;
 dica.querySelector('button').onclick=e=>{e.target.disabled=true;e.target.textContent='Abrindo de novo…';tent(0);recarrega();};
}
async function motorPronto(){   // true: pode seguir; false: recarregando ou mostrando o aviso
 const t0=performance.now();let lento=false;
 for(;;){const F=FA(),ruim=F.fim&&(!motor()||F.arquivos.length);
  if(motor()&&F.fim&&!F.arquivos.length){tent(0);return true;}
  if(ruim){const n=tent();if(n<2&&navigator.onLine!==false){tent(n+1);set(.04,'Algo falhou ao abrir. Tentando de novo…');await recarrega();return false;}
   if(motor()){return true;}telaFalha();return false;}
  if(!lento&&performance.now()-t0>25000){lento=true;set(.08,'A internet está lenta. Ainda baixando o jogo…');}
  await new Promise(r=>setTimeout(r,120));}
}
const show=()=>{el.classList.remove('hide');el.style.display='flex';};
const hide=()=>{el.classList.add('hide');setTimeout(()=>{if(el.classList.contains('hide'))el.style.display='none';},800);};
function compile(){const api=window.arcanoWaterV1226;if(!api||!api.renderer)return;const cam=api.getMainCamera&&api.getMainCamera();if(!cam)return;
 const M=window.arcanoMinasObj;try{if(M&&M.showAll)M.showAll(true);api.renderer.compile(api.scene,cam);}catch(e){console.warn('compile',e);}}
let pronto=false;
// API usada pelo menu principal (Novo jogo, Continuar, Carregar)
window.arcanoCarga={
 mostrar(sub){set(0,'Preparando…');if(sub)el.querySelector('.sub').textContent=sub;mostraCap(cap+1);mostraDica();roda();show();},
 progresso:set,falha:telaFalha,esconder:hide,aguardar:wait,quadros:frames,compilar:compile,
 get pronto(){return pronto;},get visivel(){return el.style.display!=='none'&&!el.classList.contains('hide');}
};
let prazo=0;
function fimBoot(){
 if(pronto)return;clearTimeout(prazo);pronto=true;
 // com o menu, quem tira esta tela é ele (a abertura aparece por baixo e a tela some devagar)
 if(comMenu&&window.arcanoMenuPrincipal)window.arcanoMenuPrincipal.mundoPronto();else hide();
 document.dispatchEvent(new Event('arcano:mundo-pronto'));
}
async function boot(){
 set(.04,'Reunindo as orbes (scripts)…');
 if(!await motorPronto())return;prazo=setTimeout(()=>{if(!pronto)fimBoot();},70000);set(.2,'Erguendo a ilha acima das nuvens…');
 await wait(()=>window.arcanoIsland&&window.arcanoIsland.forest,35000);set(.45,'Plantando a floresta e as vilas…');
 await wait(()=>document.readyState==='complete',15000);await wait(()=>window.arcanoMinasObj,15000);set(.6,'Escavando as ruínas das minas…');
 if(window.arcanoMinasObj&&window.arcanoMinasObj.prewarm)await window.arcanoMinasObj.prewarm();
 set(.8,'Acendendo a magia (shaders)…');await frames(2);compile();await frames(3);compile();
 set(1,'Pronto!');await frames(4);fimBoot();}
boot().catch(e=>{console.warn(e);if(motor())fimBoot();else telaFalha();});
// sem menu (testes): ao entrar no modo Jogar, a tela volta enquanto o personagem fica pronto (como antes)
if(!comMenu){
 let wasPlay=false;
 new MutationObserver(async()=>{const on=document.body.classList.contains('play-active');if(on&&!wasPlay){wasPlay=true;window.__arcPlayLoading=true;show();set(.3,'Preparando o personagem…');
   const api=window.arcanoWaterV1226;await wait(()=>{const g=api&&api.getGrassPlayer&&api.getGrassPlayer();return g&&g.hasModel&&!g.loading;},15000);
   set(.7,'Acendendo a magia (shaders)…');await frames(2);compile();await frames(4);set(1,'Pronto!');await frames(3);window.__arcPlayLoading=false;hide();}
  else if(!on)wasPlay=false;}).observe(document.body||document.documentElement,{attributes:true,attributeFilter:['class']});
}
})();
