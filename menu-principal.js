/* Menu principal do Ateliê Arcano (v91) — site.
   Abertura "Toque para começar" (libera o som e, no celular, a tela cheia) e menu principal por cima do MUNDO VIVO:
   a câmera passeia pela cidade do castelo, o píer, o castelo à noite e a cachoeira; o dedo/mouse mexe a câmera de leve
   (paralaxe), as faíscas seguem o toque e estouram quando se toca no vazio; atrás do nome gira o círculo das sete ilhas.
   Botões: Continuar (se houver jogo salvo), Novo jogo, Carregar, Configurações, Créditos e Sair.
   Jogos salvos: salvamento automático + 3 espaços, com miniatura, lugar, data e tempo de jogo (localStorage
   'arcano.salvos.v1'). Salva sozinho a cada poucos minutos, ao voltar ao menu e ao ocultar/fechar a página.
   No jogo: Esc (PC) abre a pausa com Salvar, Carregar, Configurações e Menu principal; no celular a pausa ⏸
   (menu-mobile.js) ganha os mesmos itens. Trilha e efeitos: trilha-arcana.js num Worker (composta em código; a mesma
   do Godot). As telas de carregamento são as de carregamento.js (window.arcanoCarga).
   Testes automáticos (?semmenu=1 ou raf=1): sem menu, como antes. */
(function(){
'use strict';
const url=new URLSearchParams(location.search);
if(url.has('semmenu')||url.has('raf'))return;
const movel=/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent)||innerWidth<680;
const $=id=>document.getElementById(id);
const api=()=>window.arcanoWaterV1226;
const esperaMs=ms=>new Promise(r=>setTimeout(r,ms));
const quadros=n=>new Promise(r=>{let k=0;const f=()=>{if(++k>=n)r();else requestAnimationFrame(f);};requestAnimationFrame(f);});
const lerJSON=(k,d)=>{try{const v=JSON.parse(localStorage.getItem(k)||'null');return v&&typeof v==='object'?v:d;}catch(e){return d;}};
const gravaJSON=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true;}catch(e){console.warn('[Menu] não gravou '+k,e);return false;}};
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

// ---------------- configurações do menu ----------------
const cfg=Object.assign({musica:.7,sonsMenu:true,musicaJogo:false,autosave:true,intervalo:3,minimapa:true,paralaxe:true},lerJSON('arcano.menu.v1',{}));
const salvaCfg=()=>gravaJSON('arcano.menu.v1',cfg);

// ---------------- trilha e efeitos (trilha-arcana.js num Worker) ----------------
const som={ac:null,mus:null,sfx:null,trilha:null,fonte:null,buf:{},cru:{trilha:null,ef:{}},alvo:0};
try{
 const w=new Worker('trilha-arcana.js?v=1');
 w.onmessage=e=>{const m=e.data;if(!m)return;if(m.tipo==='efeito')som.cru.ef[m.nome]=m;else if(m.tipo==='trilha'){som.cru.trilha=m;w.terminate();}converteAudio();};
 w.onerror=e=>console.warn('[Menu] a trilha não foi calculada:',e.message);
 w.postMessage({sr:32000});
}catch(e){console.warn('[Menu] sem Worker para a trilha',e);}
function criaBuffer(m){const b=som.ac.createBuffer(2,m.L.length,m.sr);b.getChannelData(0).set(m.L);b.getChannelData(1).set(m.R);return b;}
function converteAudio(){
 if(!som.ac)return;
 for(const n in som.cru.ef)if(!som.buf[n])som.buf[n]=criaBuffer(som.cru.ef[n]);
 if(som.cru.trilha&&!som.trilha){som.trilha=criaBuffer(som.cru.trilha);som.cru.trilha=null;tocaTrilha();}
}
const volSfx=()=>cfg.sonsMenu?.85*((window.arcanoAudio&&window.arcanoAudio.volume!=null)?window.arcanoAudio.volume:1):0;
function ligaAudio(){
 if(som.ac){if(som.ac.state==='suspended')som.ac.resume().catch(()=>{});return;}
 const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
 try{som.ac=new AC({latencyHint:'interactive'});}catch(e){return;}
 const comp=som.ac.createDynamicsCompressor();comp.threshold.value=-8;comp.ratio.value=4;comp.connect(som.ac.destination);
 som.mus=som.ac.createGain();som.mus.gain.value=0;som.mus.connect(comp);
 som.sfx=som.ac.createGain();som.sfx.gain.value=volSfx();som.sfx.connect(comp);
 if(som.ac.state==='suspended')som.ac.resume().catch(()=>{});
 converteAudio();
}
function tocaTrilha(){if(!som.ac||!som.trilha||som.fonte)return;const f=som.ac.createBufferSource();f.buffer=som.trilha;f.loop=true;f.connect(som.mus);f.start();som.fonte=f;musica(som.alvo,3);}
// nível 0–1 (vezes o volume da música nas Configurações), com transição suave de "tempo" segundos
function musica(nivel,tempo){som.alvo=nivel;if(!som.ac||!som.mus)return;const g=som.mus.gain,t=som.ac.currentTime;
 g.cancelScheduledValues(t);g.setValueAtTime(g.value,t);g.setTargetAtTime(nivel*cfg.musica,t,Math.max(.04,(tempo||1)/3));}
let ultPassar=0;
function toca(nome,vol){
 if(!som.ac||!som.buf[nome]||!cfg.sonsMenu)return;
 if(nome==='passar'){const a=performance.now();if(a-ultPassar<70)return;ultPassar=a;}
 try{const f=som.ac.createBufferSource();f.buffer=som.buf[nome];const g=som.ac.createGain();g.gain.value=vol==null?1:vol;f.connect(g);g.connect(som.sfx);f.start();}catch(e){}
}
document.addEventListener('visibilitychange',()=>{if(!som.ac)return;if(document.hidden)som.ac.suspend().catch(()=>{});else som.ac.resume().catch(()=>{});});

// ---------------- ícones ----------------
const IC={
 continuar:'<path d="M8 5l11 7-11 7z"/>',
 novo:'<path d="M12 2.5l2.1 7.4 7.4 2.1-7.4 2.1-2.1 7.4-2.1-7.4-7.4-2.1 7.4-2.1z"/>',
 carregar:'<path d="M4 5.5C4 4.7 4.7 4 5.5 4H11v16H5.5C4.7 20 4 19.3 4 18.5zM20 5.5c0-.8-.7-1.5-1.5-1.5H13v16h5.5c.8 0 1.5-.7 1.5-1.5z"/>',
 config:'<path d="M4 7h10M18 7h2M4 17h4M12 17h8M4 12h2M10 12h10"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/><circle cx="8" cy="12" r="2"/>',
 creditos:'<circle cx="12" cy="12" r="9"/><path d="M12 7.3l1.4 3 3.2.3-2.4 2.1.7 3.2-2.9-1.6-2.9 1.6.7-3.2-2.4-2.1 3.2-.3z"/>',
 sair:'<path d="M10 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4M14 8l4 4-4 4M18 12H9"/>',
 salvar:'<path d="M5 4h11l3 3v12a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1z"/><path d="M8 4v5h7V4M8 20v-6h8v6"/>',
 casa:'<path d="M4 11l8-7 8 7M6 9.5V20h12V9.5"/>',
 lixo:'<path d="M5 7h14M10 7V5h4v2M7 7l1 13h8l1-13"/>',
 voltar:'<path d="M15 5l-7 7 7 7"/>'
};
const ic=n=>`<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${IC[n]}</svg>`;
const circulo=()=>window.arcanoCirculoSVG?window.arcanoCirculoSVG():'<div class="arc-circulo"></div>';

// ---------------- estilo ----------------
const css=document.createElement('style');
css.textContent=`
body.arc-menu-on>button,body.arc-menu-on>a,body.arc-menu-on>header,body.arc-menu-on>section,body.arc-menu-on>nav,
body.arc-menu-on>div:not(#arcMenu):not(#arcLoad):not(#animeGlow):not(#animeUnderwater):not(#arcAviso):not(#arcIntro){display:none!important}
body.arc-menu-on.arc-avancado>#arcanoQuickPanel{display:block!important;z-index:99996!important}
body.arc-sem-minimapa #forestMini{display:none!important}
#arcMenu{position:fixed;inset:0;z-index:99990;display:none;color:#eaf2ff;font:500 15px system-ui,'Segoe UI',Roboto,sans-serif;
 user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent;touch-action:none;overflow:hidden}
#arcMenu.on{display:block}
#arcMenu [hidden]{display:none!important}
#arcMenu button{font-family:inherit;-webkit-tap-highlight-color:transparent}
#arcMenu .fx{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:3}
#arcMenu .vinheta{position:absolute;inset:0;pointer-events:none;z-index:1;transition:background .6s;
 background:linear-gradient(90deg,rgba(4,7,18,.84) 0%,rgba(4,7,18,.62) 28%,rgba(4,7,18,.12) 58%,rgba(4,7,18,0) 72%),radial-gradient(ellipse at 60% 50%,transparent 55%,rgba(3,5,12,.5) 100%)}
#arcMenu[data-tela="titulo"] .vinheta{background:radial-gradient(ellipse at 50% 46%,rgba(4,7,18,.3) 0%,rgba(4,7,18,.42) 42%,rgba(3,5,12,.82) 100%)}
#arcMenu[data-tela="slots"] .vinheta,#arcMenu[data-tela="config"] .vinheta,#arcMenu[data-tela="sair"] .vinheta{background:rgba(4,7,18,.52)}
#arcMenu[data-tela="creditos"] .vinheta{background:linear-gradient(90deg,rgba(4,7,18,.2),rgba(4,7,18,.78) 30%,rgba(4,7,18,.78) 70%,rgba(4,7,18,.2))}
#arcMenu.em-jogo .vinheta{background:rgba(4,6,14,.62)}
#arcMenu .cortina{position:absolute;inset:0;background:#03050b;opacity:0;pointer-events:none;z-index:2;transition:opacity .95s ease}
#arcMenu .cortina.on{opacity:1}
#arcMenu.em-jogo .cortina{display:none}
#arcMenu .tela{position:absolute;inset:0;z-index:4;opacity:0;visibility:hidden;transition:opacity .45s ease,visibility 0s linear .45s}
#arcMenu .tela.on{opacity:1;visibility:visible;transition:opacity .45s ease,visibility 0s}
/* marca: círculo das sete ilhas atrás do nome */
#arcMenu .marca{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;will-change:transform}
#arcMenu .marca .arc-circulo{position:absolute;left:50%;top:50%;width:var(--circ,180px);height:var(--circ,180px);margin:calc(var(--circ,180px)/-2) 0 0 calc(var(--circ,180px)/-2);opacity:.78;pointer-events:none}
#arcMenu .marca h1{position:relative;margin:0;font:700 var(--tit,48px)/1.02 Georgia,'Noto Serif','Times New Roman',serif;letter-spacing:.035em;white-space:nowrap;
 background:linear-gradient(180deg,#fffaf0 0%,#f3dc98 45%,#c99a3e 100%);-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;
 filter:drop-shadow(0 2px 3px rgba(0,0,0,.75)) drop-shadow(0 0 16px rgba(255,205,110,.32))}
#arcMenu .marca .sub{position:relative;margin-top:.5em;font:600 var(--sub,12px)/1.2 system-ui,sans-serif;letter-spacing:.34em;text-transform:uppercase;color:#e3cf9c;text-shadow:0 1px 3px #000}
/* abertura */
#arcMenu .titulo{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:clamp(6px,3vh,30px)}
#arcMenu .titulo .marca{--circ:min(64vh,440px);--tit:clamp(40px,10vh,88px);--sub:clamp(10px,2vh,14px);min-height:calc(var(--circ)*.96);transform:translateY(-2vh)}
#arcMenu .titulo .marca .arc-circulo{opacity:.9}
#arcMenu .toque{font:600 clamp(14px,2.6vh,19px)/1.2 Georgia,serif;letter-spacing:.14em;color:#fff3d0;text-shadow:0 0 12px rgba(255,210,120,.7),0 2px 4px #000;animation:arcPulsa 2.2s ease-in-out infinite;transform:translateY(-3vh)}
@keyframes arcPulsa{0%,100%{opacity:.45}50%{opacity:1}}
#arcMenu .canto{position:absolute;right:14px;bottom:10px;font-size:12px;color:#b9c3d6;opacity:.75;text-shadow:0 1px 2px #000}
/* menu principal */
#arcMenu .coluna{position:absolute;left:clamp(14px,5vw,80px);top:0;bottom:0;width:min(400px,44vw);display:flex;flex-direction:column;justify-content:center;gap:clamp(8px,2.6vh,26px)}
#arcMenu .principal .marca{--circ:clamp(120px,27vh,210px);--tit:clamp(30px,6.6vh,56px);--sub:clamp(9px,1.6vh,12px);min-height:calc(var(--circ)*.82)}
#arcMenu .botoes{display:flex;flex-direction:column;gap:clamp(5px,1.2vh,10px)}
#arcMenu .botoes button{position:relative;display:flex;align-items:center;gap:14px;width:100%;min-height:clamp(38px,7.4vh,58px);padding:6px 16px 6px 10px;
 border:1px solid rgba(232,197,106,.3);border-radius:12px;background:linear-gradient(90deg,rgba(12,19,40,.8),rgba(12,19,40,.34));color:#f3ead2;text-align:left;cursor:pointer;overflow:hidden;
 transition:transform .22s ease,border-color .22s,box-shadow .22s,background .22s,opacity .4s;box-shadow:0 2px 10px rgba(0,0,0,.25)}
#arcMenu .botoes button::after{content:'';position:absolute;top:0;bottom:0;left:-45%;width:38%;background:linear-gradient(90deg,transparent,rgba(255,240,205,.2),transparent);transform:skewX(-18deg);transition:left .6s ease;pointer-events:none}
#arcMenu .botoes button:hover,#arcMenu .botoes button:focus-visible{transform:translateX(7px);border-color:#f0d58a;outline:none;
 background:linear-gradient(90deg,rgba(46,36,88,.9),rgba(18,28,58,.5));box-shadow:0 0 0 1px rgba(240,213,138,.25),0 0 22px rgba(240,213,138,.28),inset 0 0 24px rgba(127,214,255,.12)}
#arcMenu .botoes button:hover::after,#arcMenu .botoes button:focus-visible::after{left:120%}
#arcMenu .botoes button:active{transform:translateX(4px) scale(.985)}
#arcMenu .botoes .ic{flex:none;display:grid;place-items:center;width:34px;height:34px;color:#f0d58a;position:relative}
#arcMenu .botoes .ic::before{content:'';position:absolute;inset:5px;border:1px solid rgba(240,213,138,.55);transform:rotate(45deg);border-radius:4px;background:rgba(240,213,138,.06);transition:background .22s,box-shadow .22s}
#arcMenu .botoes button:hover .ic::before,#arcMenu .botoes button:focus-visible .ic::before{background:rgba(127,214,255,.16);box-shadow:0 0 12px rgba(127,214,255,.55)}
#arcMenu .botoes .ic svg{position:relative;width:17px;height:17px}
#arcMenu .botoes .tx{display:flex;flex-direction:column;min-width:0}
#arcMenu .botoes b{font:600 clamp(15px,2.7vh,19px)/1.15 Georgia,'Noto Serif',serif;letter-spacing:.03em;color:#f7ecd0}
#arcMenu .botoes small{font-size:12px;color:#b8c2d8;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#arcMenu .botoes .destaque{border-color:rgba(127,214,255,.55);background:linear-gradient(90deg,rgba(26,52,92,.88),rgba(16,26,54,.4))}
#arcMenu .botoes .destaque .ic{color:#bfeaff}
#arcMenu .principal .botoes button{opacity:0;transform:translateX(-26px)}
#arcMenu .principal.on .botoes button{opacity:1;transform:none;transition:transform .5s cubic-bezier(.2,.8,.2,1),opacity .5s,border-color .22s,box-shadow .22s,background .22s}
#arcMenu .principal.on .botoes button:hover,#arcMenu .principal.on .botoes button:focus-visible{transform:translateX(7px);transition:transform .22s ease,border-color .22s,box-shadow .22s,background .22s}
${[0,1,2,3,4,5,6].map(i=>`#arcMenu .principal.on .botoes button:nth-child(${i+1}){transition-delay:${(.06+i*.06).toFixed(2)}s,${(.06+i*.06).toFixed(2)}s,0s,0s,0s}`).join('\n')}
#arcMenu .principal.on .botoes button:hover,#arcMenu .principal.on .botoes button:focus-visible{transition-delay:0s}
#arcMenu .rodape{display:flex;flex-wrap:wrap;gap:6px 14px;font-size:12px;color:#aab6cc;padding-left:4px}
#arcMenu .rodape a{color:#d9c48e;text-decoration:none;cursor:pointer;border-bottom:1px dotted rgba(217,196,142,.5)}
#arcMenu .rodape a:hover{color:#fff1c8}
#arcMenu .rodape [hidden]{display:none}
/* painéis (carregar, configurações, sair, pausa) */
#arcMenu .painel{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%) scale(.97);width:min(980px,94vw);max-height:94vh;display:flex;flex-direction:column;
 background:linear-gradient(165deg,rgba(24,32,62,.94),rgba(9,14,30,.95));border:1px solid rgba(232,197,106,.42);border-radius:18px;
 box-shadow:0 0 0 4px rgba(8,12,26,.55),0 0 0 5px rgba(232,197,106,.18),0 24px 70px rgba(0,0,0,.6);padding:clamp(10px,2.2vh,20px) clamp(12px,2.4vw,24px);box-sizing:border-box;transition:transform .45s ease}
#arcMenu .tela.on .painel{transform:translate(-50%,-50%) scale(1)}
#arcMenu .painel::before,#arcMenu .painel::after{content:'◆';position:absolute;top:-9px;font-size:14px;color:#f0d58a;text-shadow:0 0 8px rgba(240,213,138,.8)}
#arcMenu .painel::before{left:22px}#arcMenu .painel::after{right:22px}
#arcMenu .painel>header{display:flex;align-items:center;gap:12px;margin-bottom:clamp(8px,1.8vh,14px);flex:none}
#arcMenu .painel h2{margin:0;font:700 clamp(19px,3.6vh,28px)/1.1 Georgia,'Noto Serif',serif;color:#f3dc98;letter-spacing:.03em;text-shadow:0 0 14px rgba(240,213,138,.25)}
#arcMenu .painel header .info{margin-left:auto;font-size:12px;color:#aab6cc;text-align:right}
#arcMenu .bvoltar{display:flex;align-items:center;gap:4px;padding:7px 12px 7px 8px;border-radius:10px;border:1px solid rgba(232,197,106,.38);background:rgba(255,255,255,.04);color:#f0d58a;font:600 14px system-ui,sans-serif;cursor:pointer}
#arcMenu .bvoltar svg{width:16px;height:16px}
#arcMenu .bvoltar:hover,#arcMenu .bvoltar:focus-visible{background:rgba(240,213,138,.12);outline:none;box-shadow:0 0 12px rgba(240,213,138,.25)}
/* espaços de jogo salvo */
#arcMenu .cartoes{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:clamp(8px,1.4vw,14px);overflow:auto;touch-action:pan-y;padding:2px}
@media (max-width:760px) and (min-height:520px){#arcMenu .cartoes{grid-template-columns:repeat(2,minmax(0,1fr))}}
#arcMenu .cartao{position:relative;display:flex;flex-direction:column;border-radius:13px;border:1px solid rgba(232,197,106,.28);background:rgba(255,255,255,.035);overflow:hidden;transition:border-color .2s,box-shadow .2s,transform .2s}
#arcMenu .cartao:hover{border-color:#f0d58a;box-shadow:0 0 18px rgba(240,213,138,.22);transform:translateY(-2px)}
#arcMenu .cartao .abre{display:flex;flex-direction:column;align-items:stretch;padding:0;border:0;background:none;color:inherit;text-align:left;cursor:pointer;width:100%}
#arcMenu .cartao .abre:disabled{cursor:default}
#arcMenu .cartao .abre:focus-visible{outline:2px solid #f0d58a;outline-offset:-2px}
#arcMenu .foto{position:relative;aspect-ratio:16/9;max-height:26vh;background:radial-gradient(ellipse at 50% 60%,#26365e,#0c1326);background-size:cover;background-position:center;display:grid;place-items:center}
#arcMenu .foto .runa{font:400 clamp(22px,5vh,36px) Georgia,serif;color:rgba(240,213,138,.35)}
#arcMenu .foto .selo{position:absolute;left:8px;top:8px;padding:2px 8px;border-radius:20px;font:700 10px system-ui,sans-serif;letter-spacing:.08em;text-transform:uppercase;background:rgba(10,16,34,.8);color:#bfeaff;border:1px solid rgba(127,214,255,.5)}
#arcMenu .foto .hora{position:absolute;right:8px;bottom:7px;padding:1px 7px;border-radius:12px;font:600 11px system-ui,sans-serif;background:rgba(8,12,26,.72);color:#f3dc98}
#arcMenu .cartao .dados{display:flex;flex-direction:column;gap:2px;padding:8px 10px 10px}
#arcMenu .cartao .dados b{font:600 clamp(13px,2.3vh,15px)/1.2 Georgia,serif;color:#f7ecd0}
#arcMenu .cartao .dados span{font-size:12.5px;color:#dfe7f5;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#arcMenu .cartao .dados small{font-size:11.5px;color:#9fb0c8}
#arcMenu .cartao.vazio .dados span{color:#8d9ab2;font-style:italic}
#arcMenu .cartao .apagar{position:absolute;right:6px;top:6px;width:30px;height:30px;border-radius:9px;border:1px solid rgba(255,140,120,.4);background:rgba(20,10,16,.72);color:#ffb3a6;display:grid;place-items:center;cursor:pointer;opacity:.85}
#arcMenu .cartao .apagar svg{width:16px;height:16px}
#arcMenu .cartao .apagar:hover{opacity:1;background:rgba(120,30,30,.7)}
#arcMenu .slots .rodape-slots{margin-top:10px;font-size:12px;color:#9fb0c8;text-align:center}
/* configurações */
#arcMenu .abas{display:flex;gap:6px;flex:none;margin-bottom:10px;overflow-x:auto;touch-action:pan-x}
#arcMenu .abas button{flex:1 1 auto;padding:8px 12px;border-radius:10px;border:1px solid rgba(232,197,106,.25);background:rgba(255,255,255,.03);color:#cfd8ea;font:600 14px Georgia,serif;cursor:pointer;white-space:nowrap}
#arcMenu .abas button.on{color:#fff3d0;border-color:#f0d58a;background:linear-gradient(180deg,rgba(240,213,138,.18),rgba(240,213,138,.05));box-shadow:0 0 14px rgba(240,213,138,.18)}
#arcMenu .conteudo{overflow:auto;touch-action:pan-y;flex:1 1 auto;min-height:0;padding-right:4px}
#arcMenu .linha{display:flex;align-items:center;justify-content:space-between;gap:14px;padding:9px 4px;border-bottom:1px solid rgba(255,255,255,.06)}
#arcMenu .linha .rot{display:flex;flex-direction:column;font-weight:600;color:#eef2fb;min-width:0}
#arcMenu .linha .rot small{font-weight:400;font-size:12px;color:#9fb0c8;margin-top:2px}
#arcMenu .linha .ctl{flex:none;display:flex;justify-content:flex-end;max-width:62%}
#arcMenu .seg{display:flex;flex-wrap:wrap;justify-content:flex-end;gap:4px}
#arcMenu .seg button{padding:6px 10px;border-radius:9px;border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.04);color:#cfd8ea;font:600 12.5px system-ui,sans-serif;cursor:pointer}
#arcMenu .seg button.on{background:linear-gradient(180deg,#f3dc98,#c99a3e);color:#1a1206;border-color:#f3dc98}
#arcMenu .chave{position:relative;width:48px;height:26px;border-radius:14px;border:1px solid rgba(255,255,255,.2);background:rgba(255,255,255,.08);cursor:pointer;padding:0}
#arcMenu .chave i{position:absolute;left:3px;top:3px;width:18px;height:18px;border-radius:50%;background:#cfd8ea;transition:transform .2s,background .2s}
#arcMenu .chave.on{background:rgba(240,213,138,.35);border-color:#f0d58a}
#arcMenu .chave.on i{transform:translateX(22px);background:#fff3d0;box-shadow:0 0 8px rgba(255,220,140,.8)}
#arcMenu .barra{display:flex;align-items:center;gap:10px}
#arcMenu .barra input{width:min(220px,30vw);accent-color:#f0d58a;touch-action:pan-x}
#arcMenu .barra output{min-width:46px;text-align:right;font:600 13px system-ui,sans-serif;color:#f3dc98}
#arcMenu .bacao{padding:7px 12px;border-radius:10px;border:1px solid rgba(232,197,106,.38);background:rgba(255,255,255,.04);color:#f0d58a;font:600 13px system-ui,sans-serif;cursor:pointer}
#arcMenu .bacao.perigo{border-color:rgba(255,140,120,.45);color:#ffb3a6}
#arcMenu .teclas{display:grid;grid-template-columns:auto 1fr;gap:7px 16px;padding:8px 4px;font-size:14px}
#arcMenu .teclas kbd{justify-self:start;display:inline-block;padding:3px 8px;border-radius:7px;border:1px solid rgba(240,213,138,.45);border-bottom-width:3px;background:rgba(255,255,255,.05);color:#f3dc98;font:600 12.5px system-ui,sans-serif;white-space:nowrap}
#arcMenu .nota{font-size:12px;color:#9fb0c8;padding:10px 4px 2px}
/* créditos */
#arcMenu .creditos .rolo{position:absolute;left:50%;top:0;bottom:0;width:min(640px,90vw);transform:translateX(-50%);overflow:hidden;
 -webkit-mask-image:linear-gradient(180deg,transparent 0%,#000 14%,#000 86%,transparent 100%);mask-image:linear-gradient(180deg,transparent 0%,#000 14%,#000 86%,transparent 100%);touch-action:none;cursor:grab}
#arcMenu .creditos .texto{position:absolute;left:0;right:0;top:0;text-align:center;will-change:transform}
#arcMenu .creditos .texto .marca{--circ:clamp(110px,24vh,180px);--tit:clamp(28px,6vh,46px);--sub:11px;min-height:calc(var(--circ)*.9);margin-bottom:4vh}
#arcMenu .creditos h3{margin:5vh 0 1.2vh;font:600 12px system-ui,sans-serif;letter-spacing:.3em;text-transform:uppercase;color:#bfeaff}
#arcMenu .creditos p{margin:.35em 0;font:500 clamp(14px,2.5vh,18px)/1.45 Georgia,'Noto Serif',serif;color:#f1e7cc}
#arcMenu .creditos p small{display:block;font:400 12.5px/1.45 system-ui,sans-serif;color:#a9b7cf}
#arcMenu .creditos .fim{margin:9vh 0 50vh;font:700 clamp(18px,3.4vh,26px) Georgia,serif;color:#f3dc98}
#arcMenu .creditos .bvoltar{position:absolute;left:16px;top:14px}
#arcMenu .creditos .dica{position:absolute;right:16px;bottom:12px;font-size:12px;color:#8d9ab2}
/* sair e pausa */
#arcMenu .painel.estreito{width:min(460px,92vw);align-items:center;text-align:center}
#arcMenu .painel.estreito .marca{--circ:110px;--tit:30px;--sub:10px;min-height:100px;margin:4px 0 8px}
#arcMenu .painel.estreito p{margin:.4em 0;color:#d7deec;line-height:1.45}
#arcMenu .painel.estreito .botoes{width:100%;margin-top:12px}
#arcMenu .pausa .painel{width:min(440px,92vw)}
#arcMenu .pausa h2{text-align:center}
#arcMenu .pausa .onde{text-align:center;font-size:12.5px;color:#aab6cc;margin:-4px 0 10px}
#arcMenu .pausa .botoes button{min-height:clamp(38px,7vh,50px)}
#arcMenu .pausa .botoes small{display:none}
/* diálogo de confirmação */
#arcMenu .dialogo{position:absolute;inset:0;z-index:8;display:none;align-items:center;justify-content:center;background:rgba(3,5,12,.55)}
#arcMenu .dialogo.on{display:flex}
#arcMenu .dialogo .caixa{width:min(420px,90vw);padding:18px 18px 14px;border-radius:16px;background:linear-gradient(165deg,#1d2748,#0c1226);border:1px solid rgba(232,197,106,.5);box-shadow:0 20px 60px rgba(0,0,0,.6);text-align:center}
#arcMenu .dialogo .msg{margin:0 0 14px;font:500 16px/1.45 Georgia,serif;color:#f1e7cc}
#arcMenu .dialogo .msg small{display:block;margin-top:6px;font:400 13px/1.4 system-ui,sans-serif;color:#a9b7cf}
#arcMenu .dialogo .acoes{display:flex;gap:10px;justify-content:center}
#arcMenu .dialogo .acoes button{min-width:120px;padding:9px 14px;border-radius:11px;font:600 14px system-ui,sans-serif;cursor:pointer;border:1px solid rgba(232,197,106,.4);background:rgba(255,255,255,.05);color:#f0d58a}
#arcMenu .dialogo .acoes .sim{background:linear-gradient(180deg,#f3dc98,#c99a3e);color:#1a1206;border-color:#f3dc98}
#arcMenu .dialogo .acoes button:focus-visible{outline:2px solid #bfeaff;outline-offset:2px}
#arcAviso{position:fixed;left:50%;top:14px;z-index:99995;transform:translate(-50%,-30px);opacity:0;pointer-events:none;padding:7px 16px;border-radius:20px;
 background:rgba(10,16,34,.82);border:1px solid rgba(232,197,106,.5);color:#f3dc98;font:600 13px system-ui,sans-serif;letter-spacing:.03em;transition:transform .35s,opacity .35s;box-shadow:0 6px 20px rgba(0,0,0,.4)}
#arcAviso.on{transform:translate(-50%,0);opacity:1}
/* telas baixas (celular deitado) */
@media (max-height:520px){
 #arcMenu .botoes small{display:none}
 #arcMenu .botoes .destaque small{display:block}
 #arcMenu .coluna{gap:8px;justify-content:center}
 #arcMenu .principal .marca{--circ:clamp(96px,30vh,150px);--tit:clamp(26px,8vh,40px);min-height:calc(var(--circ)*.7)}
 #arcMenu .botoes button{min-height:34px;padding:3px 14px 3px 8px}
 #arcMenu .botoes .ic{width:28px;height:28px}
 #arcMenu .linha{padding:6px 4px}
 #arcMenu .foto{max-height:30vh}
}
@media (max-height:380px){#arcMenu .principal .marca .sub{display:none}}
@media (max-width:620px) and (orientation:portrait){#arcMenu .coluna{left:5vw;right:5vw;width:auto}#arcMenu .vinheta{background:rgba(4,7,18,.55)!important}#arcMenu .cartoes{grid-template-columns:repeat(2,minmax(0,1fr))}}
`;
document.head.appendChild(css);

// ---------------- telas ----------------
const menu=document.createElement('div');menu.id='arcMenu';menu.setAttribute('role','dialog');menu.setAttribute('aria-label','Menu do Ateliê Arcano');
const BOTOES=[
 ['continuar','Continuar','','destaque'],['novo','Novo jogo','Comece uma nova aventura nas sete ilhas'],['carregar','Carregar','Salvamento automático e três espaços'],
 ['config','Configurações','Gráficos, áudio, controles e jogo'],['creditos','Créditos','Quem fez o Ateliê Arcano'],['sair','Sair','Até a próxima, aventureiro']];
const PAUSA=[['retomar','Continuar','','destaque','continuar'],['salvar','Salvar jogo','','','salvar'],['carregar','Carregar jogo','','','carregar'],['config','Configurações','','','config'],['menu','Menu principal','','','casa']];
const bt=([a,t,s,cls,icone])=>`<button type="button" data-a="${a}" class="${cls||''}"><span class="ic">${ic(icone||a)}</span><span class="tx"><b>${t}</b><small>${s||''}</small></span></button>`;
menu.innerHTML=`<div class="vinheta"></div><div class="cortina"></div><canvas class="fx"></canvas>
<div class="tela titulo" data-t="titulo"><div class="marca">${circulo()}<h1>Ateliê Arcano</h1><div class="sub">✦ As sete ilhas acima das nuvens ✦</div></div>
 <div class="toque">${movel?'Toque para começar':'Clique ou aperte uma tecla para começar'}</div><div class="canto">versão ${esc(window.arcanoVersao||'')}</div></div>
<div class="tela principal" data-t="principal"><div class="coluna">
 <div class="marca">${circulo()}<h1>Ateliê Arcano</h1><div class="sub">As sete ilhas</div></div>
 <nav class="botoes">${BOTOES.map(bt).join('')}</nav>
 <div class="rodape"><span>versão ${esc(window.arcanoVersao||'')}</span><a data-a="prologo" role="button" tabindex="0">Ver o prólogo</a><a data-a="lab" role="button" tabindex="0">Laboratório e outros modos</a><a data-a="instalar" role="button" tabindex="0" hidden>Instalar aplicativo</a></div>
</div></div>
<div class="tela slots" data-t="slots"><div class="painel"><header><button type="button" class="bvoltar" data-a="voltar">${ic('voltar')}Voltar</button><h2></h2><div class="info"></div></header>
 <div class="cartoes"></div><div class="rodape-slots"></div></div></div>
<div class="tela config" data-t="config"><div class="painel"><header><button type="button" class="bvoltar" data-a="voltar">${ic('voltar')}Voltar</button><h2>Configurações</h2></header>
 <div class="abas"><button type="button" data-aba="graficos">Gráficos</button><button type="button" data-aba="audio">Áudio</button><button type="button" data-aba="controles">Controles</button><button type="button" data-aba="jogo">Jogo</button></div>
 <div class="conteudo"></div></div></div>
<div class="tela creditos" data-t="creditos"><div class="rolo"><div class="texto"></div></div><button type="button" class="bvoltar" data-a="voltar">${ic('voltar')}Voltar</button><div class="dica">${movel?'Segure para acelerar':'Segure o clique ou use a roda para rolar'}</div></div>
<div class="tela sair" data-t="sair"><div class="painel estreito"><div class="marca">${circulo()}<h1>Até a próxima!</h1></div>
 <p>As sete ilhas esperam a sua volta, aventureiro.</p><p class="obs" style="font-size:13px;color:#9fb0c8">Seu progresso está salvo. Você já pode fechar esta aba.</p>
 <nav class="botoes"><button type="button" data-a="voltarMenu" class="destaque"><span class="ic">${ic('casa')}</span><span class="tx"><b>Voltar ao menu</b><small></small></span></button></nav></div></div>
<div class="tela pausa" data-t="pausa"><div class="painel"><h2>Pausa</h2><div class="onde"></div><nav class="botoes">${PAUSA.map(bt).join('')}</nav></div></div>
<div class="dialogo"><div class="caixa" role="alertdialog"><p class="msg"></p><div class="acoes"><button type="button" class="nao">Cancelar</button><button type="button" class="sim">Confirmar</button></div></div></div>`;
const aviso=document.createElement('div');aviso.id='arcAviso';aviso.setAttribute('role','status');
const montar=()=>{if(!document.body){requestAnimationFrame(montar);return;}document.body.appendChild(menu);document.body.appendChild(aviso);document.body.classList.add('arc-com-menu');
 document.body.classList.toggle('arc-sem-minimapa',!cfg.minimapa);};
montar();
const Q=s=>menu.querySelector(s);
const cortinaEl=Q('.cortina'),dlg=Q('.dialogo');
function avisa(t){aviso.textContent=t;aviso.classList.add('on');clearTimeout(avisa.t);avisa.t=setTimeout(()=>aviso.classList.remove('on'),2400);}

let estado='boot';   // boot · titulo · intro · menu · lab · carregando · jogo · pausa · saindo
let tela='',origem='principal';
function mostra(nome){
 tela=nome;menu.dataset.tela=nome;
 for(const t of menu.querySelectorAll('.tela'))t.classList.toggle('on',t.dataset.t===nome);
 if(nome==='principal')pintaPrincipal();
 if(nome==='creditos')iniciaCreditos();else pararCreditos();
 const f=Q('.tela.on [data-a]:not([hidden])');
 if(f&&!movel&&nome!=='titulo')setTimeout(()=>{try{f.focus({preventScroll:true});}catch(e){}},60);
}

// ---------------- jogos salvos ----------------
const CHAVE='arcano.salvos.v1';
const ESPACOS=[{id:'auto',nome:'Salvamento automático'},{id:'s1',nome:'Espaço 1'},{id:'s2',nome:'Espaço 2'},{id:'s3',nome:'Espaço 3'}];
const lerSalvos=()=>{const s=lerJSON(CHAVE,{});for(const k of Object.keys(s)){const r=s[k];if(!r||!Array.isArray(r.pos)||r.pos.length!==3||!r.pos.every(Number.isFinite))delete s[k];}return s;};
function maisRecente(){const s=lerSalvos();let m=null;for(const e of ESPACOS){const r=s[e.id];if(r&&(!m||r.data>m.data))m=r;}return m;}
let jogo=null,spawn=null,tempoBase=0,tempoSessao=0,ultimoAuto=0,ultimaFoto='';
const tempoTotal=()=>tempoBase+tempoSessao;
const LUGARES=[['Cidade do castelo',0,-226,80],['Porto dos Ventos',430,-200,70],['Árvore gigante',69,-478,58],['Píer do lago',30,-62,24],['Cachoeira',-4,18,15]];
function lugarDe(p){
 const S=window.arcanoMinas,M=window.arcanoMinasObj;
 try{if(S&&M&&M.findCell)for(const s of S){const l=s.toL(p.x,p.z);if(M.findCell(s,l.x,l.z,p.y-s.g))return s.nome;}}catch(e){}
 let melhor=null,md=1e9;
 for(const[n,x,z,r]of LUGARES){const d=Math.hypot(p.x-x,p.z-z);if(d<r&&d<md){md=d;melhor=n;}}
 try{if(!melhor&&S)for(const s of S){const d=Math.hypot(p.x-s.x,p.z-s.z);if(d<30&&d<md){md=d;melhor='Arredores da '+s.nome;}}}catch(e){}
 return melhor||'Ilha central';
}
function estadoAtual(id){
 const g=jogo;if(!g||!g.position)return null;const p=g.position,C=window.arcanoClima,e=C&&C.estado;
 return {v:1,id,data:Date.now(),pos:[p.x,p.y,p.z].map(n=>Math.round(n*1000)/1000),rumo:+(+g.heading||0).toFixed(4),
  cam:[+(+g.camHeading||0).toFixed(4),+(+g.camPitch||.35).toFixed(4)],hora:window.arcanoGetHour?+window.arcanoGetHour().toFixed(3):null,
  chuva:e?{chovendo:!!e.chovendo,temporal:!!e.temporal}:null,tempo:Math.round(tempoTotal()),lugar:lugarDe(p),versao:String(window.arcanoVersao||'')};
}
function grava(reg){
 const s=lerSalvos();s[reg.id]=reg;
 if(gravaJSON(CHAVE,s))return true;
 for(const k in s)if(k!==reg.id)s[k].foto='';          // navegador sem espaço: tira as miniaturas dos outros
 if(gravaJSON(CHAVE,s))return true;
 reg.foto='';return gravaJSON(CHAVE,s);
}
// miniatura: copia a imagem do jogo logo depois de o quadro ser desenhado (2 quadros adiante), recortada em 16:9
function fotografa(){
 return new Promise(res=>{
  const A=api(),cv=A&&A.renderer&&A.renderer.domElement;if(!cv||!cv.width){res('');return;}
  requestAnimationFrame(()=>requestAnimationFrame(()=>{
   try{const w=256,h=144,c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');
    const sw=Math.min(cv.width,cv.height*w/h),sh=sw*h/w;g.drawImage(cv,(cv.width-sw)/2,(cv.height-sh)/2,sw,sh,0,0,w,h);
    res(c.toDataURL('image/jpeg',.74));}catch(e){res('');}
  }));
 });
}
async function salvar(id,comFoto){
 const reg=estadoAtual(id);if(!reg)return false;
 if(comFoto){const f=await Promise.race([fotografa(),esperaMs(900).then(()=>'')]);if(f)ultimaFoto=f;}
 reg.foto=ultimaFoto||'';
 const ok=grava(reg);if(id==='auto')ultimoAuto=tempoSessao;
 return ok;
}
function salvaRapido(){if(!(estado==='jogo'||estado==='pausa'))return;const reg=estadoAtual('auto');if(!reg)return;reg.foto=ultimaFoto||'';grava(reg);ultimoAuto=tempoSessao;}
addEventListener('pagehide',salvaRapido);
document.addEventListener('visibilitychange',()=>{if(document.hidden)salvaRapido();});
setInterval(()=>{
 if(estado!=='jogo'||window.arcanoPausa||document.hidden)return;
 tempoSessao++;
 if(cfg.autosave&&tempoSessao-ultimoAuto>=cfg.intervalo*60){ultimoAuto=tempoSessao;salvar('auto',true).then(ok=>{if(ok&&estado==='jogo')avisa('✦ Jogo salvo automaticamente');});}
},1000);
function aplica(reg){
 const g=jogo;if(!g)return;
 if(reg){
  g.position.set(reg.pos[0],reg.pos[1],reg.pos[2]);
  if(Number.isFinite(reg.rumo))g.heading=reg.rumo;
  if(Array.isArray(reg.cam)){if(Number.isFinite(reg.cam[0]))g.camHeading=reg.cam[0];if(Number.isFinite(reg.cam[1]))g.camPitch=reg.cam[1];}
  if(window.arcanoSetHour&&Number.isFinite(reg.hora))window.arcanoSetHour(reg.hora);
  const C=window.arcanoClima;if(C){if(reg.chuva&&reg.chuva.chovendo)C.chover(!!reg.chuva.temporal);else C.parar();}
  tempoBase=reg.tempo||0;
 }else{
  const s=spawn||{x:0,y:window.arcanoChaoPes?window.arcanoChaoPes(0,.92):0,z:.92};
  g.position.set(s.x,s.y,s.z);g.heading=Math.PI;g.camHeading=Math.PI;g.camPitch=.35;
  if(window.arcanoSetHour)window.arcanoSetHour(7.5);
  if(window.arcanoClima)window.arcanoClima.parar();
  tempoBase=0;
 }
 g.swimming=false;g.swimY=null;g.grassOnGround=true;g.grassSpeed=0;
 if(g.keys)g.keys.clear();if(g.input){g.input.x=0;g.input.y=0;g.input.run=false;}
 tempoSessao=0;ultimoAuto=0;
}
const limpaEntrada=()=>{const g=jogo;if(g){if(g.keys)g.keys.clear();if(g.input){g.input.x=0;g.input.y=0;g.input.run=false;}}};

// ---------------- formatação ----------------
function quando(t){
 const d=(Date.now()-t)/1000;if(d<60)return 'agora mesmo';if(d<3600)return 'há '+Math.round(d/60)+' min';
 const dt=new Date(t),hoje=new Date(),hh=dt.toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'});
 if(dt.toDateString()===hoje.toDateString())return 'hoje, '+hh;
 if(dt.toDateString()===new Date(hoje-864e5).toDateString())return 'ontem, '+hh;
 return dt.toLocaleDateString('pt-BR',{day:'2-digit',month:'short'})+', '+hh;
}
function duracao(s){s=Math.max(0,Math.round(s||0));const h=Math.floor(s/3600),m=Math.floor(s%3600/60);return h?h+' h '+String(m).padStart(2,'0')+' min':m?m+' min':s+' s';}
function horaJogo(h){if(!Number.isFinite(h))return '';const hh=Math.floor(h),mm=Math.floor((h-hh)*60);return (h>=6&&h<18.5?'☀ ':'☾ ')+String(hh).padStart(2,'0')+':'+String(mm).padStart(2,'0');}

// ---------------- menu principal ----------------
function pintaPrincipal(){
 const r=maisRecente(),b=Q('.principal [data-a="continuar"]');
 b.hidden=!r;if(r)b.querySelector('small').textContent=r.lugar+' · '+quando(r.data)+' · '+duracao(r.tempo)+' de jogo';
 const ins=$('arcanoInstalar');Q('.rodape [data-a="instalar"]').hidden=!ins||ins.hidden;
}
Q('.principal [data-a="continuar"]').hidden=true;

// ---------------- carregar / salvar ----------------
let modoSlots='carregar';
function abreSlots(modo){
 modoSlots=modo;const s=lerSalvos();
 Q('.slots h2').textContent=modo==='salvar'?'Salvar jogo':'Carregar jogo';
 Q('.slots header .info').textContent=modo==='salvar'&&jogo?lugarDe(jogo.position)+' · '+duracao(tempoTotal())+' de jogo':'';
 Q('.slots .rodape-slots').textContent=modo==='salvar'?'Escolha um espaço. O salvamento automático é feito sozinho a cada '+cfg.intervalo+' min.':'O jogo também salva sozinho a cada '+cfg.intervalo+' min e quando você volta ao menu.';
 Q('.cartoes').innerHTML=ESPACOS.map(e=>{
  const r=s[e.id],auto=e.id==='auto',bloq=modo==='salvar'&&auto||modo==='carregar'&&!r;
  const foto=r&&r.foto?` style="background-image:url('${r.foto}')"`:'';
  return `<div class="cartao${r?'':' vazio'}" data-id="${e.id}"><button type="button" class="abre" ${bloq?'disabled':''}>
   <div class="foto"${foto}>${r&&r.foto?'':'<span class="runa">✦</span>'}${auto?'<span class="selo">Automático</span>':''}${r&&Number.isFinite(r.hora)?`<span class="hora">${horaJogo(r.hora)}</span>`:''}</div>
   <div class="dados"><b>${e.nome}</b>${r?`<span>${esc(r.lugar)}</span><small>${quando(r.data)} · ${duracao(r.tempo)}</small>`:`<span>${modo==='salvar'&&!auto?'Espaço vazio — salvar aqui':'Vazio'}</span><small>&nbsp;</small>`}</div></button>
   ${r&&!(modo==='salvar'&&auto)?`<button type="button" class="apagar" title="Apagar" aria-label="Apagar ${e.nome}">${ic('lixo')}</button>`:''}</div>`;
 }).join('');
 mostra('slots');
}
Q('.cartoes').addEventListener('click',async ev=>{
 const c=ev.target.closest('.cartao');if(!c)return;const id=c.dataset.id,nome=ESPACOS.find(e=>e.id===id).nome;
 if(ev.target.closest('.apagar')){
  toca('clicar',.7);
  if(await confirma(`Apagar <b>${nome}</b>?<small>Isto não pode ser desfeito.</small>`,'Apagar','Cancelar')){const s=lerSalvos();delete s[id];gravaJSON(CHAVE,s);abreSlots(modoSlots);}
  return;}
 if(!ev.target.closest('.abre')||ev.target.closest('.abre').disabled)return;
 const s=lerSalvos(),r=s[id];
 if(modoSlots==='salvar'){
  toca('clicar');
  if(r&&!await confirma(`Salvar por cima de <b>${nome}</b>?<small>${esc(r.lugar)} · ${quando(r.data)}</small>`,'Salvar','Cancelar'))return;
  const ok=await salvar(id,true);
  if(ok){toca('salvar');avisa('✦ Jogo salvo em '+nome);}else avisa('Não foi possível salvar (o navegador está sem espaço).');
  abreSlots('salvar');
 }else if(r){
  if((estado==='pausa')&&!await confirma('Carregar <b>'+nome+'</b>?<small>O que não foi salvo desde então será perdido.</small>','Carregar','Cancelar'))return;
  entrar(r);
 }
});

// ---------------- configurações ----------------
const SEL_EF={traco:['efTraco',[['0','Desligado'],['s','Suave'],['f','Forte']]],ssao:['efSsao',[['0','Desligado'],['s','Suave'],['f','Forte']]],
 ouro:['efOuro',[['0','Desligada'],['s','Suave'],['n','Normal'],['f','Forte']]],fsr:['efFsr',[['0','Desligado'],['q','Qualidade'],['e','Equilibrado'],['d','Desempenho']]],
 luz:['efLuz',[['0','Desligada'],['1','Ligada']]]};
const selVal=id=>{const e=$(id);return e?e.value:null;};
const selPoe=(id,v)=>{const e=$(id);if(!e)return;e.value=v;e.dispatchEvent(new Event('change',{bubbles:true}));};
const AJ={
 qualidade:{get:()=>api().getGraphicsQuality(),set:v=>api().setGraphicsQuality(v)},
 resolucao:{get:()=>window.arcanoAnimeResolution?window.arcanoAnimeResolution.state.mode:'auto',
  set:v=>{const b=$('animeResolution'),R=window.arcanoAnimeResolution;if(!b||!R)return;for(let i=0;i<6&&R.state.mode!==v;i++)b.click();}},
 grama:{get:()=>window.arcanoGrama.nivel,set:v=>window.arcanoGrama.set(v)},
 distancia:{get:()=>api().getViewDistance(),set:v=>api().setViewSettings(api().getViewFov(),+v),txt:v=>v+' m'},
 fov:{get:()=>api().getViewFov(),set:v=>api().setViewSettings(+v,api().getViewDistance()),txt:v=>v+'°'},
 telaCheia:{get:()=>!!document.fullscreenElement,set:v=>telaCheia(!!v)},
 musica:{get:()=>Math.round(cfg.musica*100),set:v=>{cfg.musica=v/100;salvaCfg();musica(som.alvo,.25);},txt:v=>v+'%'},
 efeitos:{get:()=>Math.round(((window.arcanoAudio&&window.arcanoAudio.volume!=null)?window.arcanoAudio.volume:1)*100),
  set:v=>{if(window.arcanoAudio&&window.arcanoAudio.setVolume)window.arcanoAudio.setVolume(v/100);if(som.sfx)som.sfx.gain.value=volSfx();},txt:v=>v+'%'},
 somMundo:{get:()=>!!(window.arcanoAudio&&window.arcanoAudio.ligado),set:v=>{const A=window.arcanoAudio;if(A&&A.ligado!==!!v){A.start();A.toggle();}}},
 sonsMenu:{get:()=>cfg.sonsMenu,set:v=>{cfg.sonsMenu=!!v;salvaCfg();if(som.sfx)som.sfx.gain.value=volSfx();}},
 musicaJogo:{get:()=>cfg.musicaJogo,set:v=>{cfg.musicaJogo=!!v;salvaCfg();if(estado==='jogo'||estado==='pausa')musica(cfg.musicaJogo?.45:0,1.5);}},
 visao:{get:()=>window.arcanoFirstPerson&&window.arcanoFirstPerson.active?'1':'3',set:v=>{if(window.arcanoFirstPerson)window.arcanoFirstPerson.active=v==='1';}},
 paralaxe:{get:()=>cfg.paralaxe,set:v=>{cfg.paralaxe=!!v;salvaCfg();}},
 autosave:{get:()=>cfg.autosave,set:v=>{cfg.autosave=!!v;salvaCfg();}},
 intervalo:{get:()=>String(cfg.intervalo),set:v=>{cfg.intervalo=+v;salvaCfg();}},
 minimapa:{get:()=>cfg.minimapa,set:v=>{cfg.minimapa=!!v;salvaCfg();document.body.classList.toggle('arc-sem-minimapa',!cfg.minimapa);}}
};
for(const k in SEL_EF)AJ[k]={get:()=>selVal(SEL_EF[k][0]),set:v=>selPoe(SEL_EF[k][0],v)};
const linha=(rot,dica,ctl)=>`<div class="linha"><div class="rot">${rot}${dica?`<small>${dica}</small>`:''}</div><div class="ctl">${ctl}</div></div>`;
const seg=(id,ops)=>{const v=String(AJ[id].get());return `<div class="seg" data-id="${id}">`+ops.map(([o,t])=>`<button type="button" data-v="${o}" class="${String(o)===v?'on':''}">${t}</button>`).join('')+'</div>';};
const chave=id=>{const on=!!AJ[id].get();return `<button type="button" class="chave${on?' on':''}" data-id="${id}" aria-pressed="${on}" aria-label="Ligar ou desligar"><i></i></button>`;};
const barra=(id,min,max,passo)=>{const v=AJ[id].get();return `<div class="barra"><input type="range" data-id="${id}" min="${min}" max="${max}" step="${passo}" value="${v}" aria-label="${id}"><output>${AJ[id].txt(v)}</output></div>`;};
let abaAtual='graficos';
function pintaConfig(aba){
 abaAtual=aba||abaAtual;
 for(const b of menu.querySelectorAll('.abas button'))b.classList.toggle('on',b.dataset.aba===abaAtual);
 let h='';
 if(abaAtual==='graficos'){
  h+=linha('Qualidade gráfica','Sombras, árvores e grama. Mais alta = mais bonita e mais pesada.',seg('qualidade',[['low','Econômica'],['balanced','Equilibrada'],['high','Alta']]));
  if(window.arcanoGrama)h+=linha('Quantidade de grama','Mais grama = campo mais cheio e jogo mais pesado. Se travar, desça um nível.',seg('grama',Object.entries(window.arcanoGrama.niveis).map(([k,n])=>[k,n[0]])));
  if(window.arcanoAnimeResolution)h+=linha('Resolução','Nitidez da imagem; "Auto" ajusta ao aparelho.',seg('resolucao',[['auto','Auto'],['.75','75%'],['1','100%'],['1.5','150%'],['2','200%']]));
  h+=linha('Distância de visão','Até onde o mundo é desenhado.',barra('distancia',55,240,5));
  h+=linha('Campo de visão','Abertura da câmera durante o jogo.',barra('fov',35,75,1));
  if($('efTraco'))h+=linha('Contorno anime','Traço desenhado em volta dos objetos.',seg('traco',SEL_EF.traco[1]));
  if($('efSsao'))h+=linha('Sombra nos cantos (SSAO)','Escurece encontros e cantos.',seg('ssao',SEL_EF.ssao[1]));
  if($('efOuro'))h+=linha('Luz dourada','Brilho quente do fim de tarde.',seg('ouro',SEL_EF.ouro[1]));
  if($('efFsr'))h+=linha('FSR (desempenho)','Desenha menor e amplia com nitidez.',seg('fsr',SEL_EF.fsr[1]));
  if($('efLuz'))h+=linha('Luz pré-calculada nas construções','Iluminação suave dentro das casas.',seg('luz',SEL_EF.luz[1]));
  if(document.documentElement.requestFullscreen)h+=linha('Tela cheia','',chave('telaCheia'));
  h+=linha('Movimento da câmera no menu','A câmera acompanha o dedo ou o mouse.',chave('paralaxe'));
  h+=linha('Ajustes avançados do mundo','Clima, água, floresta e desempenho.','<button type="button" class="bacao" data-acao="avancado">Abrir…</button>');
 }else if(abaAtual==='audio'){
  h+=linha('Música','Trilha do menu e das telas de carregamento.',barra('musica',0,100,5));
  h+=linha('Efeitos e ambiente','Pássaros, água, vento, passos e magias.',barra('efeitos',0,150,5));
  h+=linha('Som do mundo','Liga ou desliga o som ambiente (tecla M).',chave('somMundo'));
  h+=linha('Sons do menu','Toques e brilhos dos botões.',chave('sonsMenu'));
  h+=linha('Música durante o jogo','A trilha continua baixinho enquanto você explora.',chave('musicaJogo'));
  h+='<div class="nota">A trilha "Arcana" é composta e sintetizada em código: harpa, celesta, cordas, sinos e flauta.</div>';
 }else if(abaAtual==='controles'){
  if(window.arcanoFirstPerson)h+=linha('Câmera','Primeira ou terceira pessoa (tecla V).',seg('visao',[['3','3ª pessoa'],['1','1ª pessoa']]));
  const T=movel?[['Direcional','andar (canto inferior esquerdo)'],['Correr','segure para correr'],['Arrastar na tela','girar a câmera'],['Pinça ou + / −','aproximar e afastar'],
   ['1 · 2 · 3','Arcane Volley, Dragonbreath e Glacier'],['Botões de interação','ler murais, entrar em casas e portas'],['⏸','pausa: salvar, carregar e configurações']]:
   [['W A S D / setas','andar'],['Shift','correr'],['Arrastar o mouse','girar a câmera'],['Roda do mouse','aproximar e afastar'],['1 · 2 · 3','Arcane Volley, Dragonbreath e Glacier'],
   ['E','interagir: ler murais, casas e portas'],['Espaço / C','mergulhar na água'],['V','primeira ou terceira pessoa'],['M','som do mundo'],['Esc','pausa']];
  h+='<div class="teclas">'+T.map(([k,t])=>`<kbd>${k}</kbd><span>${t}</span>`).join('')+'</div>';
 }else{
  h+=linha('Salvamento automático','Salva sozinho enquanto você joga.',chave('autosave'));
  h+=linha('Salvar a cada','',seg('intervalo',[['1','1 min'],['3','3 min'],['5','5 min'],['10','10 min']]));
  h+=linha('Minimapa','Mapa pequeno no canto da tela.',chave('minimapa'));
  h+=linha('Apagar jogos salvos','Remove o automático e os três espaços.','<button type="button" class="bacao perigo" data-acao="apagarTudo">Apagar tudo…</button>');
 }
 Q('.conteudo').innerHTML=h;Q('.conteudo').scrollTop=0;
}
function abreConfig(){pintaConfig(abaAtual);mostra('config');}
Q('.abas').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;toca('clicar',.6);pintaConfig(b.dataset.aba);});
Q('.conteudo').addEventListener('click',async e=>{
 const sb=e.target.closest('.seg button');
 if(sb){const id=sb.parentNode.dataset.id;toca('clicar',.6);AJ[id].set(sb.dataset.v);for(const o of sb.parentNode.children)o.classList.toggle('on',o===sb);return;}
 const ch=e.target.closest('.chave');
 if(ch){const id=ch.dataset.id,v=!ch.classList.contains('on');toca('clicar',.6);AJ[id].set(v);setTimeout(()=>{const on=!!AJ[id].get();ch.classList.toggle('on',on);ch.setAttribute('aria-pressed',String(on));},id==='telaCheia'?400:0);return;}
 const ac=e.target.closest('[data-acao]');if(!ac)return;toca('clicar',.7);
 if(ac.dataset.acao==='avancado'){const p=$('arcanoQuickPanel');if(p){document.body.classList.add('arc-avancado');p.hidden=false;}}
 if(ac.dataset.acao==='apagarTudo'&&await confirma('Apagar <b>todos</b> os jogos salvos?<small>O automático e os três espaços. Isto não pode ser desfeito.</small>','Apagar tudo','Cancelar')){gravaJSON(CHAVE,{});avisa('Jogos salvos apagados');}
});
Q('.conteudo').addEventListener('input',e=>{const r=e.target.closest('input[type=range]');if(!r)return;const id=r.dataset.id;AJ[id].set(+r.value);const o=r.parentNode.querySelector('output');if(o)o.textContent=AJ[id].txt(+r.value);});
// o painel avançado (Ajustes do mundo) fecha pelo próprio ✕
{const p=$('arcanoQuickPanel');if(p)new MutationObserver(()=>{if(p.hidden)document.body.classList.remove('arc-avancado');}).observe(p,{attributes:true,attributeFilter:['hidden']});}

// ---------------- créditos ----------------
const CREDITOS=`<div class="marca">${circulo()}<h1>Ateliê Arcano</h1><div class="sub">As sete ilhas acima das nuvens</div></div>
<h3>Criação, direção e mundo</h3><p>MaroniNeves</p>
<h3>Programação</h3><p>MaroniNeves<small>com a assistência de Claude (Anthropic)</small></p>
<h3>Música e sons</h3><p>"Trilha Arcana"<small>composta e sintetizada em código — harpa, celesta, cordas, sinos e flauta</small></p><p>Sons do ambiente e do menu<small>síntese própria, feita em tempo real</small></p>
<h3>História</h3><p>Os murais das minas<small>"Antes das fendas, as terras eram uma só…"</small></p>
<h3>Modelos e texturas de terceiros</h3>
<p>Quaternius<small>Stylized Nature MegaKit, Ultimate Stylized Nature e aves — CC0</small></p>
<p>Poly by Google<small>gaivota, coruja, beija-flor, pomba, pardal, águia e arara — CC-BY 3.0, via Poly Pizza</small></p>
<p>Poly Haven<small>texturas de solo — CC0</small></p>
<p>OpenGameArt<small>animação de fogo — CC0</small></p>
<h3>Tecnologia</h3><p>three.js<small>licença MIT</small></p><p>Godot Engine<small>versão aplicativo — licença MIT</small></p><p>AMD FidelityFX Super Resolution 1<small>adaptado do código aberto — licença MIT</small></p>
<h3>Agradecimento especial</h3><p>A você, que atravessou as nuvens até aqui.</p>
<div class="fim">✦ Obrigado por jogar ✦</div>`;
Q('.creditos .texto').innerHTML=CREDITOS;
let cred={raf:0,y:0,vel:1,ult:0,arrasta:null};
function iniciaCreditos(){
 const rolo=Q('.creditos .rolo'),tx=Q('.creditos .texto');cred.y=rolo.clientHeight*.62;cred.ult=performance.now();cancelAnimationFrame(cred.raf);
 const passo=agora=>{const dt=Math.min(.05,(agora-cred.ult)/1000);cred.ult=agora;
  if(!cred.arrasta)cred.y-=dt*34*cred.vel;
  const H=tx.offsetHeight,Hr=rolo.clientHeight;if(cred.y<-H+Hr*.4)cred.y=Hr*.62;if(cred.y>Hr)cred.y=Hr;
  tx.style.transform=`translate3d(0,${cred.y.toFixed(1)}px,0)`;cred.raf=requestAnimationFrame(passo);};
 cred.raf=requestAnimationFrame(passo);
}
function pararCreditos(){cancelAnimationFrame(cred.raf);cred.raf=0;}
{const rolo=Q('.creditos .rolo');
 rolo.addEventListener('pointerdown',e=>{cred.vel=movel?5:1;cred.arrasta=movel?null:{y:e.clientY,y0:cred.y};try{rolo.setPointerCapture(e.pointerId);}catch(_){}});
 rolo.addEventListener('pointermove',e=>{if(cred.arrasta)cred.y=cred.arrasta.y0+(e.clientY-cred.arrasta.y);});
 const solta=()=>{cred.vel=1;cred.arrasta=null;};rolo.addEventListener('pointerup',solta);rolo.addEventListener('pointercancel',solta);
 rolo.addEventListener('wheel',e=>{cred.y-=e.deltaY*.6;e.preventDefault();},{passive:false});}

// ---------------- diálogo ----------------
let dlgFim=null;
function confirma(msg,sim,nao){
 return new Promise(res=>{
  Q('.dialogo .msg').innerHTML=msg;Q('.dialogo .sim').textContent=sim||'Confirmar';Q('.dialogo .nao').textContent=nao||'Cancelar';
  dlg.classList.add('on');toca('abrir',.55);
  dlgFim=v=>{dlg.classList.remove('on');dlgFim=null;toca(v?'clicar':'voltar',.8);res(v);};
  setTimeout(()=>{try{Q('.dialogo .nao').focus({preventScroll:true});}catch(e){}},40);
 });
}
Q('.dialogo .sim').addEventListener('click',()=>dlgFim&&dlgFim(true));
Q('.dialogo .nao').addEventListener('click',()=>dlgFim&&dlgFim(false));
dlg.addEventListener('click',e=>{if(e.target===dlg&&dlgFim)dlgFim(false);});

// ---------------- passeio de câmera ----------------
// tomadas: de → até (posição), olhando de → até, campo de visão e hora do dia (segura a hora durante a tomada)
// cidade do castelo · Porto dos Ventos (a ilha vista do céu, com o navio voador) · castelo à noite · árvore gigante · cachoeira
const TOMADAS=[
 {de:[84,58,-152],ate:[58,53,-117],olhaDe:[0,15,-226],olhaAte:[-3,17,-230],fov:50,hora:17.1,dur:22},
 {porto:true,de:[512.1,31.1,-158.2],ate:[508.6,28.9,-193.2],olhaDe:[434.5,22.4,-188.7],olhaAte:[435.2,22.4,-197.3],fov:55,hora:9.2,dur:20},
 {de:[-17,30,-175],ate:[15,33,-178],olhaDe:[0,33,-230],olhaAte:[0,35,-230],fov:60,hora:21.3,dur:20},
 {arvore:true,de:[-23.9,41.7,-416.8],ate:[2.6,39.9,-394.7],olhaDe:[68.9,47.4,-480.9],olhaAte:[68.9,47.4,-480.9],fov:55,hora:11,dur:20},
 {de:[-12,-.6,22.5],ate:[5,-.6,22.5],olhaDe:[-6,-3,15.8],olhaAte:[1,-3,15.8],fov:60,hora:15,dur:19}];
// o porto e a árvore são montados a partir da ilha: confere a posição verdadeira dos objetos (se mudarem, a câmera acompanha)
function ajustaTomadas(){
 const A=api(),T3=window.THREE;if(!A||!A.scene||!T3)return;
 const caixa=n=>{const o=A.scene.getObjectByName(n);if(!o)return null;o.updateWorldMatrix(true,true);const b=new T3.Box3().setFromObject(o);if(b.isEmpty())return null;
  const c=b.getCenter(new T3.Vector3()),z=b.getSize(new T3.Vector3());return {c:[c.x,c.y,c.z],r:Math.max(z.x,z.y,z.z)/2};};
 const I=window.arcanoIsland,C=I&&I.center?[I.center.x,I.center.z]:[0,-230];
 const nav=caixa('Navio voador');
 if(nav&&nav.r>4&&nav.r<80){const c=nav.c,r=nav.r;let dx=c[0]-C[0],dz=c[2]-C[1];const L=Math.hypot(dx,dz)||1;dx/=L;dz/=L;const px=-dz,pz=dx;
  const t=TOMADAS.find(t=>t.porto),P=(a,b,h)=>[c[0]+dx*a*r+px*b*r,c[1]+h*r,c[2]+dz*a*r+pz*b*r];
  t.de=P(2.7,1.3,.4);t.ate=P(2.4,-.3,.3);t.olhaDe=P(-1,.2,0);t.olhaAte=P(-1,-.2,0);}
 const arv=caixa('Árvore gigante');
 if(arv&&arv.r>8&&arv.r<150){const c=arv.c,r=arv.r,t=TOMADAS.find(t=>t.arvore);
  t.de=[c[0]-2.1*r,c[1]-.28*r,c[2]+1.45*r];t.ate=[c[0]-1.5*r,c[1]-.32*r,c[2]+1.95*r];t.olhaDe=t.olhaAte=[c[0],c[1]-.15*r,c[2]];}
}
let cameraAtiva=false,tomada=0,tomadaT0=0,cortinaOn=false;
const par={x:0,y:0,ax:0,ay:0};
const mistura=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
function iniciaTomada(i){tomada=(i+TOMADAS.length)%TOMADAS.length;tomadaT0=performance.now();cortinaOn=false;cortinaEl.classList.remove('on');}
window.arcanoCameraMenu=function(cam){
 if(!cameraAtiva)return false;
 let T=TOMADAS[tomada],t=(performance.now()-tomadaT0)/(T.dur*1000);
 if(t>=1){iniciaTomada(tomada+1);T=TOMADAS[tomada];t=0;}
 if(!cortinaOn&&t>1-1.05/T.dur){cortinaOn=true;cortinaEl.classList.add('on');}
 const e=.5-.5*Math.cos(Math.PI*t),p=mistura(T.de,T.ate,e),o=mistura(T.olhaDe,T.olhaAte,e);
 const k=cfg.paralaxe?1:0;par.x+=(par.ax*k-par.x)*.04;par.y+=(par.ay*k-par.y)*.04;
 const dx=o[0]-p[0],dz=o[2]-p[2],dl=Math.hypot(dx,dz)||1,rx=-dz/dl,rz=dx/dl;
 cam.position.set(p[0]+rx*par.x*1.5,p[1]-par.y*.8,p[2]+rz*par.x*1.5);
 cam.lookAt(o[0]+rx*par.x*.4,o[1]-par.y*.3,o[2]+rz*par.x*.4);
 if(cam.fov!==T.fov||cam.far<420){cam.fov=T.fov;cam.far=Math.max(cam.far,420);cam.updateProjectionMatrix();}
 if(window.arcanoSetHour)window.arcanoSetHour(T.hora);
 return true;
};
function restauraVista(){const A=api();try{if(A&&A.setViewSettings)A.setViewSettings(A.getViewFov(),A.getViewDistance());}catch(e){}}

// ---------------- faíscas (canvas 2D por cima do mundo) ----------------
const fx={cv:Q('canvas.fx'),g:null,p:[],aneis:[],motas:0,rodando:false,ult:0,dpr:1,w:0,h:0,spr:[]};
fx.g=fx.cv.getContext('2d');
const CORES=['255,214,130','127,214,255','196,160,255','255,236,200'];
for(const c of CORES){const s=document.createElement('canvas');s.width=s.height=64;const g=s.getContext('2d'),r=g.createRadialGradient(32,32,0,32,32,32);
 r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(.16,`rgba(${c},.95)`);r.addColorStop(.45,`rgba(${c},.28)`);r.addColorStop(1,`rgba(${c},0)`);g.fillStyle=r;g.fillRect(0,0,64,64);fx.spr.push(s);}
const MAXP=movel?150:260,NMOTAS=movel?16:28;
function tamanhoFx(){fx.dpr=Math.min(devicePixelRatio||1,movel?1.5:2);fx.w=innerWidth;fx.h=innerHeight;fx.cv.width=Math.round(fx.w*fx.dpr);fx.cv.height=Math.round(fx.h*fx.dpr);}
addEventListener('resize',()=>{if(fx.rodando)tamanhoFx();});
function particula(o){if(fx.p.length>=MAXP)return;fx.p.push(Object.assign({x:0,y:0,vx:0,vy:0,vida:1,max:1,tam:6,cor:0,atrito:.96,grav:0,mota:false,pisca:1,fase:0},o));}
function novaMota(){fx.motas++;const v=6+Math.random()*10;particula({mota:true,x:Math.random()*fx.w,y:fx.h*(.15+Math.random()*.9),vx:(Math.random()-.5)*8,vy:-v,vida:7+Math.random()*7,
 tam:3+Math.random()*5,cor:Math.random()<.5?0:Math.random()<.5?1:2,atrito:1,pisca:.6+Math.random()*1.6,fase:Math.random()*6.3});fx.p[fx.p.length-1].max=fx.p[fx.p.length-1].vida;}
function rastro(x,y,n){for(let i=0;i<n;i++){const a=Math.random()*6.283,v=10+Math.random()*40,vida=.5+Math.random()*.6;particula({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-12,vida,max:vida,tam:3+Math.random()*5,cor:Math.random()<.6?0:1,atrito:.94,grav:-10});}}
function estouro(x,y){const n=movel?22:34;for(let i=0;i<n;i++){const a=i/n*6.283+Math.random()*.2,v=90+Math.random()*190,vida=.6+Math.random()*.8;
 particula({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,vida,max:vida,tam:4+Math.random()*7,cor:i%4,atrito:.93,grav:60});}
 fx.aneis.push({x,y,r0:4,r1:70+Math.random()*30,t:0,dur:.7,cor:'rgba(255,224,160,1)'},{x,y,r0:2,r1:40,t:0,dur:.5,cor:'rgba(127,214,255,1)'});}
function passoFx(agora){
 if(!fx.rodando)return;requestAnimationFrame(passoFx);
 const dt=Math.min(.05,Math.max(0,(agora-fx.ult)/1000));fx.ult=agora;
 const g=fx.g;g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,fx.cv.width,fx.cv.height);
 if(menu.classList.contains('em-jogo'))return;
 g.setTransform(fx.dpr,0,0,fx.dpr,0,0);g.globalCompositeOperation='lighter';
 while(fx.motas<NMOTAS&&fx.p.length<MAXP)novaMota();
 for(let i=fx.p.length-1;i>=0;i--){const q=fx.p[i];q.vida-=dt;if(q.vida<=0){if(q.mota)fx.motas--;fx.p.splice(i,1);continue;}
  q.vx*=q.atrito;q.vy=q.vy*q.atrito+q.grav*dt;q.x+=q.vx*dt;q.y+=q.vy*dt;
  const f=q.vida/q.max,a=q.mota?Math.sin(Math.PI*(1-f))*(.5+.5*Math.sin(agora*.003*q.pisca+q.fase)):Math.min(1,f*1.7);
  const s=q.tam*(q.mota?1:(.45+.55*f));g.globalAlpha=Math.max(0,Math.min(1,a));g.drawImage(fx.spr[q.cor],q.x-s*2,q.y-s*2,s*4,s*4);}
 g.lineCap='round';
 for(let i=fx.aneis.length-1;i>=0;i--){const r=fx.aneis[i];r.t+=dt;const f=r.t/r.dur;if(f>=1){fx.aneis.splice(i,1);continue;}
  g.globalAlpha=(1-f)*.7;g.strokeStyle=r.cor;g.lineWidth=2.2*(1-f)+.4;g.beginPath();g.arc(r.x,r.y,r.r0+(r.r1-r.r0)*(1-Math.pow(1-f,3)),0,6.2832);g.stroke();}
 g.globalAlpha=1;g.globalCompositeOperation='source-over';
}
function iniciaFx(){if(fx.rodando)return;tamanhoFx();fx.rodando=true;fx.ult=performance.now();requestAnimationFrame(passoFx);}
function pararFx(){fx.rodando=false;fx.p.length=0;fx.aneis.length=0;fx.motas=0;fx.g.setTransform(1,0,0,1,0,0);fx.g.clearRect(0,0,fx.cv.width,fx.cv.height);}

// paralaxe e faíscas pelo dedo/mouse
let ultRastro=0;
menu.addEventListener('pointermove',e=>{
 if(estado!=='menu'&&estado!=='titulo')return;
 par.ax=(e.clientX/innerWidth)*2-1;par.ay=(e.clientY/innerHeight)*2-1;
 const a=performance.now();if(a-ultRastro>(e.pointerType==='mouse'?28:18)){ultRastro=a;rastro(e.clientX,e.clientY,e.pointerType==='mouse'?1:2);}
 const m=Q('.tela.on .marca');if(m&&cfg.paralaxe)m.style.transform=(tela==='titulo'?'translateY(-2vh) ':'')+`translate(${(-par.ax*6).toFixed(1)}px,${(-par.ay*4).toFixed(1)}px)`;
},{passive:true});
menu.addEventListener('pointerup',e=>{if(e.pointerType!=='mouse'){par.ax=0;par.ay=0;if(estado==='titulo')comecar();}},{passive:true});
menu.addEventListener('pointerdown',e=>{
 if(estado==='titulo'){estouro(e.clientX,e.clientY);return;}
 if(estado!=='menu'||e.target.closest('button,a,input,.painel,.rolo'))return;
 estouro(e.clientX,e.clientY);toca('faisca',.8);
});
// som ao passar o mouse
let ultAlvo=null;
menu.addEventListener('pointerover',e=>{if(e.pointerType!=='mouse')return;const b=e.target.closest('.botoes button,.cartao .abre:not(:disabled),.abas button,.bvoltar');if(b&&b!==ultAlvo){ultAlvo=b;toca('passar',.5);}else if(!b)ultAlvo=null;});

// ---------------- fluxo ----------------
function telaCheia(on){
 try{
  if(on&&!document.fullscreenElement&&document.documentElement.requestFullscreen){
   document.documentElement.requestFullscreen({navigationUI:'hide'}).then(()=>{try{if(screen.orientation&&screen.orientation.lock)screen.orientation.lock('landscape').catch(()=>{});}catch(e){}}).catch(()=>{});
  }else if(!on&&document.fullscreenElement)document.exitFullscreen().catch(()=>{});
 }catch(e){}
}
function abreMenu(nome){
 estado='menu';origem='principal';
 document.body.classList.add('arc-menu-on');
 const mm=$('arcanoModeMenu');if(mm)mm.hidden=true;
 menu.classList.remove('em-jogo');menu.classList.add('on');
 if(!cameraAtiva){cameraAtiva=true;iniciaTomada(tomada+1);}
 if(window.arcanoClima)window.arcanoClima.parar();
 musica(1,2.5);iniciaFx();mostra(nome||'principal');
}
let semCliqueAte=0;
function comecar(){
 if(estado!=='titulo')return;
 semCliqueAte=performance.now()+650;
 ligaAudio();if(movel)telaCheia(true);
 if(window.arcanoIntro&&window.arcanoIntro.deveTocar()){tocaPrologo();return;}
 toca('comecar',.9);musica(1,3);
 estado='menu';mostra('principal');
}
// prólogo (intro-manga.js): na primeira vez que o jogo começa e pelo link "Ver o prólogo" do menu.
// O mundo 3D e o som ambiente param enquanto ele passa; a voz e a música usam o mesmo áudio do menu.
function tocaPrologo(){
 if(!window.arcanoIntro||estado==='intro')return;
 estado='intro';musica(0,.4);pararFx();window.arcanoIntroAtiva=true;
 const aa=window.arcanoAudio;try{if(aa&&aa.master&&aa.ctx)aa.master.gain.setTargetAtTime(0,aa.ctx.currentTime,.15);}catch(e){}
 const vg=(aa&&aa.volume!=null)?aa.volume:1;
 window.arcanoIntro.tocar({ac:som.ac,volVoz:Math.min(1.2,vg),volMusica:.9*Math.min(1.3,cfg.musica/.7),aoFim(){
  window.arcanoIntroAtiva=false;
  try{if(aa&&aa.master&&aa.ctx)aa.master.gain.setTargetAtTime(aa.ligado?1.3*aa.volume:0,aa.ctx.currentTime,.6);}catch(e){}
  estado='menu';semCliqueAte=performance.now()+500;iniciaFx();musica(1,3);toca('comecar',.6);mostra('principal');}});
}
async function mundoPronto(){
 if(estado!=='boot')return;
 try{ajustaTomadas();}catch(e){console.warn('[Menu] tomadas',e);}
 document.body.classList.add('arc-menu-on');
 const mm=$('arcanoModeMenu');if(mm)mm.hidden=true;
 menu.classList.add('on');cameraAtiva=true;iniciaTomada(0);
 if(window.arcanoClima)window.arcanoClima.parar();
 estado='titulo';mostra('titulo');iniciaFx();
 try{if(window.arcanoIntro&&window.arcanoIntro.deveTocar())window.arcanoIntro.preparar();}catch(e){}
 await quadros(3);
 if(window.arcanoCarga)window.arcanoCarga.esconder();
}
let clicandoJogar=false;
async function entrar(reg){
 if(estado==='carregando')return;
 const deJogo=estado==='pausa';
 const C=window.arcanoCarga,A=api(),t0=performance.now();
 if(!A){avisa('O mundo ainda não terminou de carregar.');return;}
 estado='carregando';ligaAudio();toca('comecar',.9);musica(1,1);
 if(C)C.mostrar(reg?'✦ Retomando a aventura ✦':'✦ Uma nova aventura começa ✦');
 await quadros(2);
 menu.classList.remove('on','em-jogo');pararFx();dlg.classList.remove('on');
 cameraAtiva=false;restauraVista();document.body.classList.remove('arc-menu-on');
 if(!deJogo){clicandoJogar=true;try{$('playEntry').click();}finally{clicandoJogar=false;}}
 jogo=A.getGrassPlayer&&A.getGrassPlayer();
 if(!jogo&&C)jogo=await C.aguardar(()=>A.getGrassPlayer(),6000)?A.getGrassPlayer():null;
 if(!jogo){if(C)C.esconder();abreMenu('principal');avisa('Não foi possível começar o jogo.');return;}
 if(!spawn)spawn={x:jogo.position.x,y:jogo.position.y,z:jogo.position.z};
 window.arcanoPausa=false;
 if(C){C.progresso(.25,'Chamando o aventureiro…');await C.aguardar(()=>{const g=A.getGrassPlayer();return g&&g.hasModel&&!g.loading;},15000);}
 aplica(reg);
 if(C)C.progresso(.55,reg?'Voltando para '+reg.lugar+'…':'Chegando à ilha central…');
 await quadros(14);
 if(C){C.progresso(.8,'Acendendo a magia (shaders)…');await quadros(2);C.compilar();await quadros(4);}
 const falta=2600-(performance.now()-t0);if(falta>0)await esperaMs(falta);
 if(C){C.progresso(1,'Pronto!');await quadros(3);}
 estado='jogo';window.arcanoPausa=false;limpaEntrada();
 if(C)C.esconder();
 musica(cfg.musicaJogo?.45:0,3.5);
 setTimeout(()=>{if(estado==='jogo')fotografa().then(f=>{if(f&&!ultimaFoto)ultimaFoto=f;});},2000);
}
let saindoPorNos=false;
async function irParaMenu(){
 if(!(estado==='jogo'||estado==='pausa'))return;
 menu.classList.remove('on','em-jogo');dlg.classList.remove('on');window.arcanoPausa=false;
 estado='saindo';
 await salvar('auto',true);
 if(jogo)jogo.openedFullscreen=false;   // o menu continua em tela cheia
 saindoPorNos=true;try{$('gameExit').click();}finally{saindoPorNos=false;}
 tempoSessao=0;ultimoAuto=0;
 abreMenu('principal');
}
function abrePausa(){
 if(estado!=='jogo')return;
 estado='pausa';origem='pausa';window.arcanoPausa=true;limpaEntrada();
 Q('.pausa .onde').textContent=jogo?lugarDe(jogo.position)+' · '+duracao(tempoTotal())+' de jogo':'';
 menu.classList.add('on','em-jogo');mostra('pausa');toca('abrir',.6);
}
function fechaPausa(){menu.classList.remove('on','em-jogo');dlg.classList.remove('on');estado='jogo';window.arcanoPausa=false;limpaEntrada();}
// usada pela pausa do celular (menu-mobile.js): abre Salvar, Carregar ou Configurações por cima do jogo
function abrir(qual,de){
 if(estado==='jogo'){estado='pausa';window.arcanoPausa=true;limpaEntrada();menu.classList.add('on','em-jogo');}
 if(estado!=='pausa'&&estado!=='menu')return;
 if(de)origem=de;
 toca('abrir',.6);
 if(qual==='salvar'||qual==='carregar')abreSlots(qual);else if(qual==='config')abreConfig();else mostra(qual);
}
function voltar(){
 if(dlgFim){dlgFim(false);return;}
 if(estado==='menu'){if(tela==='principal'||tela==='titulo')return;toca('voltar',.8);mostra('principal');return;}
 if(estado==='pausa'){toca('voltar',.8);
  if(tela==='pausa'){fechaPausa();return;}
  if(origem==='movel'){fechaPausa();if(window.arcanoMenuMobile)window.arcanoMenuMobile.open();return;}
  mostra('pausa');}
}
function irLaboratorio(){
 estado='lab';cameraAtiva=false;cortinaEl.classList.remove('on');restauraVista();pararFx();
 menu.classList.remove('on');document.body.classList.remove('arc-menu-on');musica(0,1.5);
 const mm=$('arcanoModeMenu');if(mm)mm.hidden=false;
}
async function sair(){
 if(!await confirma('Sair do Ateliê Arcano?','Sair','Ficar'))return;
 musica(0,1.4);mostra('sair');
 setTimeout(()=>{if(tela!=='sair')return;telaCheia(false);try{window.close();}catch(e){}},1200);
}

// cliques nos botões das telas
menu.addEventListener('click',async e=>{
 if(estado==='titulo'){comecar();return;}
 if(performance.now()<semCliqueAte)return;
 const b=e.target.closest('[data-a]');if(!b||!menu.contains(b))return;const a=b.dataset.a;
 if(estado==='carregando'||estado==='saindo')return;
 if(a==='voltar'){voltar();return;}
 if(a==='continuar'){const r=maisRecente();if(r)entrar(r);return;}
 if(a==='novo'){toca('clicar');
  if(maisRecente()&&!await confirma('Começar uma nova aventura?<small>O salvamento automático será substituído. Os espaços 1, 2 e 3 continuam guardados.</small>','Começar','Cancelar'))return;
  entrar(null);return;}
 if(a==='carregar'){toca('abrir',.7);abreSlots('carregar');return;}
 if(a==='salvar'){toca('abrir',.7);abreSlots('salvar');return;}
 if(a==='config'){toca('abrir',.7);abreConfig();return;}
 if(a==='creditos'){toca('abrir',.7);mostra('creditos');return;}
 if(a==='sair'){toca('clicar');sair();return;}
 if(a==='voltarMenu'){toca('voltar');abreMenu('principal');return;}
 if(a==='retomar'){toca('voltar',.7);fechaPausa();return;}
 if(a==='menu'){toca('clicar');if(await confirma('Voltar ao menu principal?<small>O jogo será salvo no salvamento automático.</small>','Voltar ao menu','Cancelar'))irParaMenu();return;}
 if(a==='lab'){toca('clicar',.7);irLaboratorio();return;}
 if(a==='prologo'){toca('clicar',.7);tocaPrologo();return;}
 if(a==='instalar'){toca('clicar',.7);const i=$('arcanoInstalar');if(i)i.click();return;}
});
menu.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.matches('a[data-a]')){e.preventDefault();e.target.click();}});

// teclado: Esc abre/fecha a pausa (antes do jogo, que sairia direto), setas andam pelos botões
function painelDoMundoAberto(){
 const d=$('forestMapDialog'),q=$('arcanoQuickPanel'),l=$('minaLore');
 return d&&!d.hidden||q&&!q.hidden||l&&l.offsetParent!==null&&getComputedStyle(l).opacity!=='0'&&getComputedStyle(l).visibility!=='hidden';
}
function moveFoco(passo){
 const bs=[...menu.querySelectorAll('.tela.on .botoes button:not([hidden]),.tela.on .cartao .abre:not(:disabled),.tela.on .bvoltar,.dialogo.on button')].filter(b=>b.offsetParent!==null);
 if(!bs.length)return;const i=bs.indexOf(document.activeElement);const n=bs[(i<0?(passo>0?0:bs.length-1):(i+passo+bs.length)%bs.length)];n.focus({preventScroll:false});toca('passar',.5);
}
addEventListener('keydown',e=>{
 const k=e.key;
 if(estado==='titulo'){e.stopImmediatePropagation();if(!e.repeat&&!['Shift','Control','Alt','Meta','Tab','F11','F12'].includes(k)){e.preventDefault();comecar();}return;}
 if(estado==='carregando'||estado==='saindo'){e.stopImmediatePropagation();return;}
 if(estado==='intro'){e.stopImmediatePropagation();if(k==='Escape'||k==='Enter'||k===' '){e.preventDefault();if(window.arcanoIntro)window.arcanoIntro.pular();}return;}
 const aberto=menu.classList.contains('on');
 if(aberto&&(estado==='menu'||estado==='pausa')){
  if(document.body.classList.contains('arc-avancado'))return;
  if(k==='Escape'){e.preventDefault();e.stopImmediatePropagation();voltar();return;}
  if(k==='ArrowDown'||k==='ArrowUp'){e.preventDefault();e.stopImmediatePropagation();moveFoco(k==='ArrowDown'?1:-1);return;}
  e.stopImmediatePropagation();return;   // atalhos do mundo não valem com o menu aberto
 }
 if(estado==='jogo'&&k==='Escape'){
  if(painelDoMundoAberto())return;
  e.preventDefault();e.stopImmediatePropagation();
  if(document.body.classList.contains('arc-mobile')&&window.arcanoMenuMobile){const p=$('arcPause');if(p&&p.classList.contains('on'))window.arcanoMenuMobile.close();else window.arcanoMenuMobile.open();}
  else abrePausa();
 }
},true);
// saiu da tela cheia durante o jogo (Esc do navegador, gesto de voltar): pausa
document.addEventListener('fullscreenchange',()=>{
 if(!document.fullscreenElement&&estado==='jogo'){if(document.body.classList.contains('arc-mobile')&&window.arcanoMenuMobile)window.arcanoMenuMobile.open();else abrePausa();}
 if(tela==='config'&&abaAtual==='graficos'&&menu.classList.contains('on')){const c=Q('.chave[data-id="telaCheia"]');if(c)c.classList.toggle('on',!!document.fullscreenElement);}
});
// "Sair do jogo" do HUD e "Jogar" do laboratório passam pelo menu
document.addEventListener('click',e=>{
 const t=e.target&&e.target.closest?e.target:null;if(!t)return;
 if(t.closest('#gameExit')&&!saindoPorNos){e.preventDefault();e.stopImmediatePropagation();if(estado==='jogo'||estado==='pausa')irParaMenu();return;}
 if(t.closest('#playEntry')&&!clicandoJogar){e.preventDefault();e.stopImmediatePropagation();if(estado==='lab'||estado==='menu')abreMenu('principal');}
},true);
// saiu do modo Jogar por outro caminho: salva e volta ao menu
new MutationObserver(()=>{
 if(!document.body.classList.contains('play-active')&&(estado==='jogo'||estado==='pausa')){salvaRapido();menu.classList.remove('em-jogo');abreMenu('principal');}
}).observe(document.body,{attributes:true,attributeFilter:['class']});
// textos do laboratório
{const ge=$('gameExit');if(ge)ge.textContent='← Menu principal';
 const mp=$('arcanoModePlay');if(mp){const s=mp.querySelector('strong'),m=mp.querySelector('small');if(s)s.textContent='Menu principal';if(m)m.textContent='Novo jogo, carregar e configurações';}}

window.arcanoMenuPrincipal={mundoPronto,abrir,irParaMenu,abrePausa,salvar,lerSalvos,vaiTomada:i=>iniciaTomada(i),get estado(){return estado;},get tela(){return tela;},cfg,som};
// o mundo já estava pronto (ou o aviso chega por evento)
document.addEventListener('arcano:mundo-pronto',()=>mundoPronto());
if(window.arcanoCarga&&window.arcanoCarga.pronto)mundoPronto();
setTimeout(()=>{if(estado==='boot')mundoPronto();},80000);
})();
