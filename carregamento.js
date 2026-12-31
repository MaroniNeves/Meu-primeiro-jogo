/* Telas de carregamento (v126): cobrem o jogo enquanto a ilha, as minas e os shaders ficam prontos e de novo em
   Novo jogo / Continuar / Carregar (menu-principal.js), para começar sem travadas.
   Visual: um lugar de verdade da ilha em tela cheia (assets/telas, fotografado dentro do jogo), o nome dele, uma frase
   e sete orbes que se acendem conforme o mundo fica pronto. Quem continua um jogo vê o lugar mais perto de onde parou.
   As animações são só transform/opacity (CSS): continuam lisas mesmo quando o jogo ocupa o processador.
   API: window.arcanoCarga. */
(function(){
'use strict';
const url=new URLSearchParams(location.search);
const comMenu=!(url.has('semmenu')||url.has('raf'));   // testes automáticos: sem menu (comportamento antigo)
const movel=/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent)||innerWidth<680;

// ---------- lugares ----------
// arquivo, nome, frase, posição no mapa e a parte da foto que nunca pode sair do quadro (tela em pé)
const LUGARES=[
 {arq:'cachoeira',nome:'Cachoeira',frase:'O rio passa por baixo da ponte vermelha e cai ao lado da primeira casa.',x:-4,z:18,foco:46,mini:'UklGRm4BAABXRUJQVlA4IGIBAADQBwCdASowABYAPu1oqE6ppiOiMBqoATAdiWwAnTKEiKcgPS7cAaA/3ltAiV7oGK4PjBqd4xQOyj9JK8GsJrrfp9yQFPBMHAD+WJGSECJDK2DJVSK2/HAncAGxl/V++c/LcQ0CpvOpWT2IS75gIGF+wzPoIsAGVM86nqu5iS66yOW5J643dk9W4MNfr4zAqnpqAyPFU/YYlOzY7aM8e15Ko5l2kEfir3Fe5/mO6b/2HCz/ePV2hbotJ2AqDJ4UTd375L4GQjYV/zzNmGUDe4ce5O8dFmwF+K+oXB1gd9HwMexkzNMAhVDCeniRhFl7FRL34Rf2oSRUxHQKK50ueZ4iSJsXhYacmnK6cuSQ9BO4n25HgJXu70AVKOdfSYnGM8jD0Hwnq+iM9kfgtt+FtZ6u9U4WKxDK+gr+WFAOOQaS4ni8weOSxU/uXhGoHvTltuWfzLXed/D/P6TJfIjdOnQAAAA='},
 {arq:'cidade',nome:'Cidade do castelo',frase:'Quando escurece, as janelas acendem rua por rua.',x:0,z:-190,foco:50,mini:'UklGRuoAAABXRUJQVlA4IN4AAACQBgCdASowABYAPuVaqU2pJSQiMBqtUSAciWIAw68zMu9Ceq/MKOUfpNCIK2PEMnkyrER8T6DbM2EIBNsAAP72jlLGmRVn0Bo+gUiw5hJOcJvZVE4S9e6T9T/P6GQssDbGQGw6Ma1kjMs4jTurlhyxjw5M8Sm1AK0AMfSbIAH2jwhDdaycdOAtFEcJe+hCxlObDtp4R7YU+36CcjeSV9zwe0crP4KK3I7+DTZK24DV5HWuzPOKANgG0xDDtrT4x8MVmI6YGkNaNsCXdPI0Ox/Ot2oMnYJ/0Jz88/ECAAA='},
 {arq:'castelo',nome:'Castelo de Aurora',frase:'As torres aparecem de quase toda a ilha. Bom ponto para se orientar.',x:0,z:-250,foco:54,mini:'UklGRiwBAABXRUJQVlA4ICABAACQBgCdASowABYAPu1mrFAppSQisBVYATAdiWwAnTLHApg3Kb+cRAedOVqD0hkf+obzuXHAO9JEdnj/TbxQAP7fYAzfW4jBmdR93OGT/7m3UwXN+DgQlKIrvdTSIYg80BiaA6JZJrJM6mSNbKv/cFu8U+fknjENxOnwMDrau0etEXy33awOaF3tX13rbGZJzPOqZ8xiIFqrCnEexMyre5yPKCiDscFxwDSOOmiQ6smYkeLY4NiZ8oPeHVNvIWNQb67jX6TNRZ4xEjN4tVEiac8JqsLa+7mz1ppVJm/sZ5Emo6r4yUAJsa90an4/EgNL3Seez3Hx/vi50O4DNjoY6ppmg1RGtO9P216vQeOZNMgnj7tTlkCfo7yzMIkolcf4UAA='},
 {arq:'arvore',nome:'Árvore gigante',frase:'Uma ponte de madeira cruza o lago até a porta no tronco.',x:69,z:-478,foco:50,mini:'UklGRtIAAABXRUJQVlA4IMYAAABQBgCdASowABYAPu1opk+ppiMiKqwBMB2JbACdMsD34DCoUQZRFLBH3tGHTbMPfZzgx6K9vD7NcjvAwAD+U/OozvCIMMBHIvlWSvrhqtYB0By1wWY4/bMdGuCmDyteG5yIUZLs6OgbkZck0kcchiaXj1By6/lsH6/1t8wJ+m4j2PgvsnaAMqB2TzwOckOQoWAuoW0nVye5Dh3459kASjBm+rq5JJKK2uZJYDXi0QzMh2xL/xfvsKYIfV5MavMXKIDHLRdiFAA='},
 {arq:'porto',nome:'Porto dos Ventos',frase:'Aqui os navios atracam no ar, na borda da ilha.',x:430,z:-200,foco:52,mini:'UklGRgABAABXRUJQVlA4IPQAAACQBgCdASowABYAPuVgpk2pJaOiMBqtUSAciWQAuzN2xEgBBlRMMyPC9r9gjksXqgkjXC5qt1AAfGSkQd7IAP3c9FtEAiF664Jha7ZHlOZoZDlsTzS+xi8J64eKGqKX+U3AxQmEWVbNEdvOGLZD9nIASy82I8/FZ6o/2Tx6uf+Zs+1rul5HECNOdqbIxHwQdH7U9qM5iqzOAHEXzTudgPOGZQHNVsFYuh+mMCIMwgzkMsctSEMMOsRfmarb0giRAYCD7M+6v58dlYOyEBSe/Z0vuRJtAz5jTxP2kT28Nm3/zowywYO/p2iygAx+0FxS/ChTTAAA'},
 {arq:'lagoa',nome:'Lagoa da mata',frase:'O braço oeste do rio acaba aqui, em água parada e clara.',x:-104,z:131,foco:48,mini:'UklGRsIAAABXRUJQVlA4ILYAAABwBgCdASowABYAPuFaqE2opSQiNVgMARAcCWwAnTMTBne7Aj7MdNsT+7jxtYai/tHkvIDxmtjWlj99wEAA/IvP/zvaznY+RiEP1a3aHikuLkyaolAvYKfdWNuB71Gi2WKTLgbWzm//TQPY5lO4HXkPGMjtAaO5sSJU3B/GXc/eWKLSZ99yMvfZElE/JIb7NXTQkpSLs4H1Zuul8RcxFc4fDVsBE0yrIw82jQPNKBpL6boSokoAAA=='},
 {arq:'vila',nome:'Vila dos Cogumelos',frase:'Casas pequenas, telhados tortos e um caminho de pedra entre elas.',x:318,z:-269,foco:42,mini:'UklGRsQAAABXRUJQVlA4ILgAAABQBgCdASowABYAPu1qqk6ppqOmMBqoATAdiWwAnTMOOrEedGAKM2i9bSIDhNSCjQrRcPYY/rmaWxY0AADMSHy7lyq8LwDTeR5lo8cstDtLLdpt7wmviDwoDU+oe9tlHIL8gIxEeWSgxUDRq3mxFTGS+X2mZfPkvWSKq074Cw7jrJzD7YaZexREY+johv5DnvZay9eC1PlakuoIx1z/LmiqCGLnnms1wYNxrxyDQPwE9c+7ms2wAAAA'}
];
const DICAS=movel?[
 'Segure o botão Correr para atravessar a ilha mais depressa.',
 'Deslize o dedo na tela para girar a câmera; use a pinça ou + e − para aproximar.',
 'Os botões 1, 2 e 3 lançam Arcane Volley, Dragonbreath e Glacier.',
 'Nas minas, toque em "Ler o mural" para conhecer a história das sete ilhas.',
 'O jogo salva sozinho a cada poucos minutos. Na pausa você também pode salvar.',
 'Procure a árvore gigante no meio do lago: uma ponte de madeira leva até ela.',
 'Na borda leste da ilha fica o Porto dos Ventos, com um navio voador atracado.',
 'Portas e janelas do porto abrem: chegue perto e toque no botão que aparece.']:[
 'Segure Shift para correr pelas estradas da ilha.',
 'As teclas 1, 2 e 3 lançam Arcane Volley, Dragonbreath e Glacier.',
 'Nas minas, aperte E perto dos murais para ler a história das sete ilhas.',
 'V alterna entre a primeira e a terceira pessoa.',
 'O jogo salva sozinho a cada poucos minutos. Esc abre a pausa, onde você também pode salvar.',
 'A roda do mouse aproxima e afasta a câmera.',
 'Procure a árvore gigante no meio do lago: uma ponte de madeira leva até ela.',
 'Na borda leste da ilha fica o Porto dos Ventos, com um navio voador atracado.',
 'Portas e janelas do porto abrem: chegue perto e aperte E.'];

// ---------- estilo ----------
const css=document.createElement('style'),FT='assets/fontes/';
css.textContent=`
@font-face{font-family:'Philosopher';font-weight:700;font-display:swap;src:url(${FT}philosopher-latin-700-normal.woff2) format('woff2')}
@font-face{font-family:'Alegreya Sans';font-weight:500;font-display:swap;src:url(${FT}alegreya-sans-latin-500-normal.woff2) format('woff2')}
#arcLoad{position:fixed;inset:0;z-index:99999;overflow:hidden;background:#1c2436;color:#f4ecdb;font:500 17px/1.35 'Alegreya Sans','Segoe UI',sans-serif;transition:opacity .9s ease;-webkit-user-select:none;user-select:none}
#arcLoad.hide{opacity:0;pointer-events:none}
#arcLoad .arte{position:absolute;inset:0;transition:transform 1.1s cubic-bezier(.3,0,.4,1);will-change:transform}
#arcLoad.hide .arte{transform:scale(1.05)}
#arcLoad .foto{position:absolute;inset:0;opacity:0;transition:opacity 1.4s ease;background-size:cover}
#arcLoad .foto.on{opacity:1}
#arcLoad .foto img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0;transition:opacity .9s ease;transform-origin:50% 40%;animation:arcVai 24s linear infinite alternate;will-change:transform}
#arcLoad .foto:nth-child(even) img{animation-name:arcVem}
#arcLoad .foto img.ok{opacity:1}
@keyframes arcVai{from{transform:scale(1.01)}to{transform:scale(1.10)}}
@keyframes arcVem{from{transform:scale(1.10)}to{transform:scale(1.01)}}
#arcLoad .veu{position:absolute;inset:0;background:linear-gradient(0deg,rgba(20,27,43,.94) 0,rgba(20,27,43,.80) 24%,rgba(20,27,43,.42) 45%,rgba(20,27,43,0) 68%)}
#arcLoad .pe{position:absolute;left:0;right:0;bottom:0;display:flex;align-items:flex-end;justify-content:space-between;gap:clamp(24px,6vw,90px);
 padding:0 max(clamp(22px,4.6vw,72px),env(safe-area-inset-right)) calc(clamp(18px,6vh,56px) + env(safe-area-inset-bottom)) max(clamp(22px,4.6vw,72px),env(safe-area-inset-left))}
#arcLoad .lugar{flex:1 1 auto;min-width:0;transition:opacity .5s ease}
#arcLoad h2{margin:0 0 .16em;font:700 clamp(34px,11.5vh,76px)/1 'Philosopher',Georgia,serif;letter-spacing:-.012em;color:#fbf5e6;text-wrap:balance}
#arcLoad .lugar p{margin:0;max-width:36ch;font-size:clamp(16px,4.6vh,22px);line-height:1.3;color:#e6dcc6;text-wrap:pretty}
#arcLoad .estado{flex:0 0 auto;width:min(292px,40vw)}#arcLoad .pe{text-shadow:0 1px 10px rgba(20,27,43,.75)}#arcLoad button{text-shadow:none}
#arcLoad .dica{margin:0 0 14px;font-size:clamp(14px,3.8vh,17px);line-height:1.3;color:#cfd3dc;transition:opacity .5s ease;text-wrap:pretty}
#arcLoad .orbes{display:flex;justify-content:space-between;margin:0 -5px 8px}
#arcLoad .orbes i{position:relative;width:34px;height:34px;flex:none}
#arcLoad .orbes i::before{content:'';position:absolute;inset:9px;border-radius:50%;background:rgba(244,236,219,.10);box-shadow:inset 0 0 0 1.5px rgba(244,236,219,.42)}
#arcLoad .orbes b{position:absolute;inset:6px;border-radius:50%;background:radial-gradient(circle at 36% 30%,rgba(255,255,255,.55),rgba(255,255,255,0) 46%),radial-gradient(circle at 50% 50%,rgba(0,0,0,0) 52%,rgba(0,0,0,.22) 100%),var(--c);box-shadow:0 0 9px -1px var(--c);opacity:0;transform:scale(.55);transition:opacity .6s ease,transform .7s cubic-bezier(.2,.8,.3,1)}
#arcLoad .orbes .on b{opacity:1;transform:none}
#arcLoad .orbes .vez::before{animation:arcVez 1.5s ease-in-out infinite alternate}
@keyframes arcVez{from{opacity:.55;transform:scale(.86)}to{opacity:1;transform:scale(1.12)}}
#arcLoad .linha{display:flex;justify-content:space-between;gap:12px;font-size:15px;line-height:1.25;color:#cfd3dc}
#arcLoad .pct{font-variant-numeric:tabular-nums;color:#f4ecdb}
@media (max-aspect-ratio:1/1){
 #arcLoad .pe{flex-direction:column;align-items:stretch;gap:26px;padding-bottom:calc(34px + env(safe-area-inset-bottom))}
 #arcLoad h2{font-size:clamp(38px,11.5vw,72px)}#arcLoad .lugar p{font-size:19px}#arcLoad .estado{width:100%;max-width:440px}#arcLoad .dica{font-size:16px}
 #arcLoad .veu{background:linear-gradient(0deg,rgba(20,27,43,.95) 0,rgba(20,27,43,.82) 28%,rgba(20,27,43,.32) 48%,rgba(20,27,43,0) 64%)}}
#arcLoad.falha .veu{background:rgba(20,27,43,.86)}#arcLoad.falha .estado{display:none}
#arcLoad.falha .lugar p{max-width:46ch}
#arcLoad.falha h2{font-size:clamp(28px,8.5vh,48px);margin-bottom:.3em}
#arcLoad button{margin:18px 0 10px;min-height:48px;padding:0 28px;border:0;border-radius:24px;background:#f4ecdb;color:#263048;font:700 19px 'Philosopher',Georgia,serif;cursor:pointer}
#arcLoad button:focus-visible{outline:3px solid #f4ecdb;outline-offset:4px}#arcLoad button:disabled{opacity:.7}
#arcLoad small{display:block;font-size:14px;color:#b9bfcc;overflow-wrap:anywhere}
@media (prefers-reduced-motion:reduce){#arcLoad .foto img,#arcLoad .orbes .vez::before{animation:none}#arcLoad .arte{transition:none}}`;
document.head.appendChild(css);

// ---------- montagem ----------
const el=document.createElement('div');el.id='arcLoad';el.setAttribute('role','status');el.setAttribute('aria-live','polite');
el.innerHTML=`<div class="arte"></div><div class="veu"></div><div class="pe"><div class="lugar"><h2></h2><p></p></div>
<div class="estado"><p class="dica"></p><div class="orbes" role="progressbar" aria-label="Carregando o jogo" aria-valuemin="0" aria-valuemax="100">${['#ff8a1e','#45bcff','#4fd43a','#2f63f2','#a441ee','#f5366f','#bda8ff'].map(c=>`<i><b style="--c:${c}"></b></i>`).join('')}</div>
<div class="linha"><span class="etapa">Preparando</span><span class="pct">0%</span></div></div></div>`;
const mount=()=>{if(document.body)document.body.appendChild(el);else requestAnimationFrame(mount);};mount();
const $$=q=>el.querySelector(q),arte=$$('.arte'),bloco=$$('.lugar'),nomeL=$$('h2'),fraseL=$$('.lugar p'),step=$$('.etapa'),pct=$$('.pct'),dica=$$('.dica'),barra=$$('.orbes'),orbes=[...barra.children];
let falhou=false,atual=-1,ndica=Math.floor(Math.random()*DICAS.length);const fotos=[];
function pede(i){   // a miniatura borrada (dentro deste arquivo) aparece na hora; a foto entra por cima quando chega
 if(fotos[i])return fotos[i];const L=LUGARES[i],d=document.createElement('div'),im=new Image();d.className='foto';
 d.style.backgroundImage='url(data:image/webp;base64,'+L.mini+')';d.style.backgroundPosition=im.style.objectPosition=L.foco+'% 50%';
 im.alt='';im.decoding='async';im.onload=()=>im.classList.add('ok');im.src='assets/telas/'+L.arq+'.webp?v=129';d.appendChild(im);arte.appendChild(d);return fotos[i]=d;}
function escreve(L){nomeL.textContent=L.nome;fraseL.textContent=L.frase;}
function mostraLugar(i,ja){
 i=(i+LUGARES.length)%LUGARES.length;if(i===atual)return;const d=pede(i),L=LUGARES[i];atual=i;
 const troca=()=>{if(atual!==i||falhou)return;fotos.forEach(o=>o&&o.classList.toggle('on',o===d));
  if(ja){escreve(L);return;}bloco.style.opacity=0;setTimeout(()=>{if(falhou||atual!==i)return;escreve(L);bloco.style.opacity=1;},500);};
 const im=d.firstChild;if(ja||im.complete)troca();else{im.addEventListener('load',troca,{once:true});im.addEventListener('error',troca,{once:true});}   // só troca quando a próxima já chegou
}
const pertoDe=p=>{let m=0,md=1e9;LUGARES.forEach((L,i)=>{const d=Math.hypot(L.x-p[0],L.z-p[2]);if(d<md){md=d;m=i;}});return m;};
const inicio=LUGARES.findIndex(L=>L.arq==='cachoeira');
function doSalvo(){   // quem já joga abre no lugar onde parou
 try{let r=null;const s=JSON.parse(localStorage.getItem('arcano.salvos.v1')||'{}');for(const k in s)if(s[k]&&Array.isArray(s[k].pos)&&(!r||s[k].data>r.data))r=s[k];if(r)return pertoDe(r.pos);}catch(e){}
 return Math.floor(Math.random()*LUGARES.length);}
function mostraDica(){ndica=(ndica+1)%DICAS.length;dica.style.opacity=0;setTimeout(()=>{if(falhou)return;dica.textContent=DICAS[ndica];dica.style.opacity=1;},atual<0?0:450);}
mostraLugar(doSalvo(),true);dica.textContent=DICAS[ndica];
let relogio=null,passo=0,fixo=false;   // fixo: indo para um lugar, a foto fica nele e só a dica muda
const roda=()=>{clearInterval(relogio);passo=0;relogio=setInterval(()=>{if(el.style.display==='none')return;if(++passo%2||fixo)mostraDica();else{mostraLugar(atual+1);pede((atual+1)%LUGARES.length);}},6000);};roda();

let ultimoP=0;
const set=(p,msg)=>{ultimoP=p;const n=Math.round(p*100),k=Math.min(7,Math.floor(p*7+.02));orbes.forEach((o,i)=>{o.className=i<k?'on':i===k?'vez':'';});pct.textContent=n+'%';barra.setAttribute('aria-valuenow',n);if(msg)step.textContent=msg;};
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
 nomeL.textContent='O mundo não abriu';bloco.style.opacity=1;fraseL.textContent=t;
 if(!$$('button')){const b=document.createElement('button'),m=document.createElement('small');b.type='button';b.textContent='Tentar de novo';bloco.append(b,m);b.onclick=()=>{b.disabled=true;b.textContent='Abrindo de novo…';tent(0);recarrega();};}
 $$('small').textContent='versão '+(window.arcanoVersao||'?')+' · '+det;
}
async function motorPronto(){   // true: pode seguir; false: recarregando ou mostrando o aviso
 const t0=performance.now();let lento=false;
 for(;;){const F=FA(),ruim=F.fim&&(!motor()||F.arquivos.length);
  if(motor()&&F.fim&&!F.arquivos.length){tent(0);return true;}
  if(ruim){const n=tent();if(n<2&&navigator.onLine!==false){tent(n+1);set(.04,'Algo falhou ao abrir. Tentando de novo');await recarrega();return false;}
   if(motor()){return true;}telaFalha();return false;}
  if(!lento&&performance.now()-t0>25000){lento=true;set(.08,'Internet lenta. Ainda baixando o jogo');}
  await new Promise(r=>setTimeout(r,120));}
}
const show=()=>{el.classList.remove('hide');el.style.display='flex';};
const hide=()=>{el.classList.add('hide');setTimeout(()=>{if(el.classList.contains('hide'))el.style.display='none';},800);};
function compile(){const api=window.arcanoWaterV1226;if(!api||!api.renderer)return;const cam=api.getMainCamera&&api.getMainCamera();if(!cam)return;
 const M=window.arcanoMinasObj;try{if(M&&M.showAll)M.showAll(true);api.renderer.compile(api.scene,cam);}catch(e){console.warn('compile',e);}}
let pronto=false;
// site v132: enquanto esta tela cobre o jogo, o mundo não é desenhado por trás dela (era o que mais demorava ao abrir);
// ele volta a ser desenhado nos últimos quadros, já com tudo compilado, antes de a tela sair.
let desenha=false;
(function guarda(){const a=window.arcanoWaterV1226;if(!a||!a.renderer||!a.scene){setTimeout(guarda,30);return;}const r=a.renderer,d=r.render;
 r.render=function(s){if(!desenha&&s===a.scene&&el.style.display!=='none'&&!el.classList.contains('hide')&&!window.arcanoAssando)return;return d.apply(this,arguments);};})();
// API usada pelo menu principal (Novo jogo, Continuar, Carregar)
window.arcanoCarga={
 mostrar(sub,pos){fixo=true;desenha=false;set(0,sub||'Preparando');mostraLugar(pos?pertoDe(pos):inicio,true);mostraDica();roda();show();},   // pos: onde o jogo salvo parou; sem ela, o começo da aventura
 progresso:set,falha:telaFalha,esconder:hide,aguardar:wait,quadros:frames,compilar(){compile();desenha=true;},
 get pronto(){return pronto;},get visivel(){return el.style.display!=='none'&&!el.classList.contains('hide');}
};
let prazo=0;
function fimBoot(){
 if(pronto)return;clearTimeout(prazo);pronto=true;desenha=true;
 // com o menu, quem tira esta tela é ele (a abertura aparece por baixo e a tela some devagar)
 if(comMenu&&window.arcanoMenuPrincipal)window.arcanoMenuPrincipal.mundoPronto();else hide();
 document.dispatchEvent(new Event('arcano:mundo-pronto'));
}
async function boot(){
 set(.04,'Reunindo as orbes');
 if(!await motorPronto())return;prazo=setTimeout(()=>{if(!pronto)fimBoot();},70000);set(.2,'Erguendo a ilha acima das nuvens');
 await wait(()=>window.arcanoIsland&&window.arcanoIsland.forest,35000);set(.45,'Plantando a floresta e as vilas');
 await wait(()=>document.readyState==='complete',15000);await wait(()=>window.arcanoMinasObj,15000);set(.6,'Abrindo as minas');
 set(.8,'Acendendo a magia');await frames(2);try{const a=window.arcanoWaterV1226;if(window.arcanoMemoria&&a)window.arcanoMemoria.tudo(a.scene);}catch(e){console.warn(e);}compile();await frames(3);compile();
 desenha=true;set(1,'Pronto');await frames(3);fimBoot();
 // a primeira mina é montada depois, com o menu já na tela
 setTimeout(()=>{const M=window.arcanoMinasObj;if(M&&M.prewarm)M.prewarm().then(()=>{try{const a=window.arcanoWaterV1226;a.renderer.compile(M.objs[0].root,a.getMainCamera(),a.scene);}catch(e){}});},5000);}
boot().catch(e=>{console.warn(e);if(motor())fimBoot();else telaFalha();});
// sem menu (testes): ao entrar no modo Jogar, a tela volta enquanto o personagem fica pronto (como antes)
if(!comMenu){
 let wasPlay=false;
 new MutationObserver(async()=>{const on=document.body.classList.contains('play-active');if(on&&!wasPlay){wasPlay=true;window.__arcPlayLoading=true;show();set(.3,'Preparando o personagem');
   const api=window.arcanoWaterV1226;await wait(()=>{const g=api&&api.getGrassPlayer&&api.getGrassPlayer();return g&&g.hasModel&&!g.loading;},15000);
   set(.7,'Acendendo a magia');await frames(2);compile();desenha=true;await frames(4);set(1,'Pronto');await frames(3);window.__arcPlayLoading=false;hide();}
  else if(!on)wasPlay=false;}).observe(document.body||document.documentElement,{attributes:true,attributeFilter:['class']});
}
})();
