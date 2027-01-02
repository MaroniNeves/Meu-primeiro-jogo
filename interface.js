/* Interface do jogo (site v106): fontes, ícones desenhados à mão em SVG, roda de atalhos e tela de personagem.
   Paleta: papel (#efe7d6), tinta (#363e50), ardósia translúcida e um azul-turquesa só para o que está ativo.
   window.arcanoUI = {ic(nome), marca, abreRoda, abrePersonagem, avisa}. Carregada antes dos menus. */
(function(){
'use strict';
const raiz=new URL('./',document.currentScript?document.currentScript.src:location.href).href,F=raiz+'assets/fontes/';
const movel=/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent)||innerWidth<680;
// ícones cheios, 24×24 (desenho próprio)
const IC={
 continuar:'<path d="M7 4.5v15l12.5-7.5z"/>',
 novo:'<path d="M12 1.8c.9 6 3.6 9 9.7 10.2-6.1 1.2-8.8 4.2-9.7 10.2-.9-6-3.6-9-9.7-10.2C8.4 10.8 11.1 7.8 12 1.8z"/>',
 carregar:'<path d="M3 5.2c0-.7.5-1.2 1.2-1.2h5l2 2.5h8.6c.7 0 1.2.5 1.2 1.2V9H3z"/><path d="M2.4 10.5h19.2l-1.7 8.4c-.1.6-.6 1.1-1.3 1.1H5.4c-.7 0-1.2-.5-1.3-1.1z"/>',
 salvar:'<path d="M6 2.5h12c.6 0 1 .4 1 1v18L12 17l-7 4.5v-18c0-.6.4-1 1-1zm6 3.2-1.3 2.9-3.1.3 2.3 2.1-.7 3.1L12 12.5l2.8 1.6-.7-3.1 2.3-2.1-3.1-.3z" fill-rule="evenodd"/>',
 config:'<path fill-rule="evenodd" d="M10.2 2h3.6l.6 2.7 1.9.8 2.4-1.5 2.5 2.6-1.5 2.3.8 2 2.7.6v3.5l-2.7.6-.8 1.9 1.5 2.4-2.5 2.5-2.4-1.5-1.9.8-.6 2.7h-3.6l-.6-2.7-1.9-.8-2.4 1.5-2.5-2.5 1.5-2.4-.8-1.9L.8 15v-3.5l2.7-.6.8-2-1.5-2.3 2.5-2.6 2.4 1.5 1.9-.8zM12 8.6a3.6 3.6 0 1 0 0 7.2 3.6 3.6 0 0 0 0-7.2z"/>',
 creditos:'<path d="M20.5 2C13 3 7.5 8 5.7 15.2L3 21.5l1.2.5 1.9-4.2c6.9.2 12.3-4 13.5-10.3l-3.3.7 3.7-2.5c.4-1.2.5-2.4.5-3.7z"/>',
 sair:'<path d="M4 3h9v2.5H6.5v13H13V21H4z"/><path d="m15 7 6 5-6 5v-3.5H9.5v-3H15z"/>',
 casa:'<path d="M12 2.5 1.8 11.3l1.6 1.8L5 11.7V21h5.2v-6h3.6v6H19v-9.3l1.6 1.4 1.6-1.8z"/>',
 lixo:'<path d="M9 2.5h6l.8 1.7H21v2.3H3V4.2h5.2zM4.7 8h14.6l-1 13.5H5.7z"/>',
 voltar:'<path d="M14.5 4 6 12l8.5 8 1.8-1.9L9.9 12l6.4-6.1z"/>',
 fechar:'<path d="m5.2 3.5 6.8 6.7 6.8-6.7 1.7 1.7-6.7 6.8 6.7 6.8-1.7 1.7-6.8-6.7-6.8 6.7-1.7-1.7 6.7-6.8-6.7-6.8z"/>',
 personagem:'<path d="M12 2.2c3 0 5.2 2.3 5.2 5.3 0 1.3-.3 2.5-.9 3.5l1.5 2.2-3 .2c-.8.7-1.8 1-2.8 1s-2-.3-2.8-1l-3-.2L7.7 11c-.6-1-.9-2.2-.9-3.5 0-3 2.2-5.3 5.2-5.3z"/><path d="M3 21.5c.4-4 3-6.4 6-6.9l3 2.7 3-2.7c3 .5 5.6 2.9 6 6.9z"/>',
 mapa:'<path d="m2 5.5 6-2.7v15.7l-6 2.7zM9.3 2.8l5.4 2.7v15.7l-5.4-2.7zM16 5.5l6-2.7v15.7l-6 2.7z"/>',
 tesouro:'<path d="M5.5 4h13C20.5 4 22 5.7 22 8v2.7h-7.5V9.2h-5v1.5H2V8c0-2.3 1.5-4 3.5-4z"/><path d="M2 12.2h7.5v2.3h5v-2.3H22V20H2z"/><path d="M11 10.7h2v2.5h-2z"/>',
 magia:'<path fill-rule="evenodd" d="M4 3h7c.6 0 1 .3 1 .8.1-.5.5-.8 1-.8h7v16h-7c-.5 0-.9.3-1 .8-.1-.5-.4-.8-1-.8H4zm4 4.3-.9 2.3-2.3.9 2.3.9.9 2.3.9-2.3 2.3-.9-2.3-.9z"/>',
 orbe:'<path fill-rule="evenodd" d="M12 2a8 8 0 1 1 0 16 8 8 0 0 1 0-16zm-1.2 2.8c-2.6.6-4.4 2.6-4.6 5.3l1.7.1c.1-2 1.3-3.3 3.2-3.8z"/><path d="M7 19.3h10l1.5 2.7h-13z"/>',
 olho:'<path fill-rule="evenodd" d="M12 5c5 0 8.5 3.2 10.5 7-2 3.8-5.5 7-10.5 7S3.5 15.8 1.5 12C3.5 8.2 7 5 12 5zm0 2.8a4.2 4.2 0 1 0 0 8.4 4.2 4.2 0 0 0 0-8.4zm0 2.2a2 2 0 1 1 0 4 2 2 0 0 1 0-4z"/>',
 som:'<path d="M2 8.5h4.5L12 3.7v16.6l-5.5-4.8H2z"/><path d="M14.5 7.5c2.7 1.7 2.7 7.3 0 9l-.9-1.5c1.5-1.2 1.5-4.8 0-6zM17 4.2c5 3 5 12.6 0 15.6l-1-1.6c3.7-2.5 3.7-9.9 0-12.4z"/>',
 tela:'<path fill-rule="evenodd" d="M2 4h20v13H2zm2 2v9h16V6z"/><path d="M9.5 18h5l1 3h-7z"/>',
 sol:'<path d="M12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10zM11 1h2v4h-2zM11 19h2v4h-2zM1 11h4v2H1zM19 11h4v2h-4zM3.5 4.9l1.4-1.4 2.8 2.8-1.4 1.4zM16.3 17.7l1.4-1.4 2.8 2.8-1.4 1.4zM3.5 19.1l2.8-2.8 1.4 1.4-2.8 2.8zM16.3 6.3l2.8-2.8 1.4 1.4-2.8 2.8z"/>',
 roda:'<path d="M10.9 2.1v6.2a4 4 0 0 0-2.6 2.6H2.1a10 10 0 0 1 8.8-8.8zM13.1 2.1a10 10 0 0 1 8.8 8.8h-6.2a4 4 0 0 0-2.6-2.6zM2.1 13.1h6.2a4 4 0 0 0 2.6 2.6v6.2a10 10 0 0 1-8.8-8.8zM13.1 21.9v-6.2a4 4 0 0 0 2.6-2.6h6.2a10 10 0 0 1-8.8 8.8z"/>',
 pausa:'<path d="M5.5 4h4.5v16H5.5zM14 4h4.5v16H14z"/>',
 jogar:'<path d="M7 4.5v15l12.5-7.5z"/>'};
const ic=n=>`<svg class="ui-ic" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">${IC[n]||IC.novo}</svg>`;
// marca: só um fio com a estrela de quatro pontas (a mesma dos estandartes da cidade)
const marca='<svg class="ui-fio" viewBox="0 0 240 16" aria-hidden="true"><path d="M0 8h104M136 8h104" stroke="currentColor" stroke-width="1" opacity=".55"/><path fill="currentColor" d="M120 0c.7 4.8 2.7 7.2 8 8-5.3.8-7.3 3.2-8 8-.7-4.8-2.7-7.2-8-8 5.3-.8 7.3-3.2 8-8z"/><path fill="currentColor" d="m106 8 3-2 3 2-3 2zM128 8l3-2 3 2-3 2z" opacity=".7"/></svg>';
const css=document.createElement('style');css.textContent=`
@font-face{font-family:'Philosopher';font-weight:400;font-display:swap;src:url(${F}philosopher-latin-400-normal.woff2) format('woff2')}
@font-face{font-family:'Philosopher';font-weight:700;font-display:swap;src:url(${F}philosopher-latin-700-normal.woff2) format('woff2')}
@font-face{font-family:'Alegreya Sans';font-weight:500;font-display:swap;src:url(${F}alegreya-sans-latin-500-normal.woff2) format('woff2')}
@font-face{font-family:'Alegreya Sans';font-weight:700;font-display:swap;src:url(${F}alegreya-sans-latin-700-normal.woff2) format('woff2')}
:root{--ui-papel:#efe7d6;--ui-tinta:#363e50;--ui-tit:'Philosopher',Georgia,serif;--ui-tx:'Alegreya Sans','Segoe UI',sans-serif;--ui-ativo:#8fdcd6;--ui-ouro:#e2c078;--ui-ardosia:rgba(42,50,68,.86);--ui-fio:rgba(239,231,214,.24)}
.ui-ic{width:1.25em;height:1.25em;display:block;flex:none}
.ui-fio{display:block;width:240px;max-width:70%;height:16px;color:var(--ui-papel)}
/* botão "pílula" de papel, com o ícone num disco de tinta */
.ui-pil{display:inline-flex;align-items:center;gap:12px;height:42px;padding:0 24px 0 6px;border:0;border-radius:21px;background:var(--ui-papel);color:var(--ui-tinta);font:700 17px/1 var(--ui-tit);cursor:pointer;box-shadow:0 0 0 1px rgba(54,62,80,.35),0 0 0 3px rgba(239,231,214,.22);-webkit-tap-highlight-color:transparent;transition:background .15s}
.ui-pil>i{display:grid;place-items:center;width:30px;height:30px;border-radius:50%;background:var(--ui-tinta);color:var(--ui-ouro);font-size:14px}
.ui-pil:hover,.ui-pil:focus-visible{background:#fffaf0;outline:none}.ui-pil:active{background:#d9cfba}.ui-pil[disabled]{opacity:.55;cursor:default}
.ui-x{display:grid;place-items:center;width:42px;height:42px;padding:0;border-radius:50%;border:0;background:var(--ui-papel);color:var(--ui-tinta);font-size:15px;cursor:pointer;box-shadow:0 0 0 1px rgba(54,62,80,.35),0 0 0 3px rgba(239,231,214,.22);-webkit-tap-highlight-color:transparent}
.ui-x:hover,.ui-x:focus-visible{background:#fffaf0;outline:none}
/* botões do jogo no canto */
.ui-canto{position:fixed;top:10px;z-index:60;width:42px;height:42px;padding:0;border:0;background:none;color:#fff;font-size:21px;display:none;place-items:center;cursor:pointer;filter:drop-shadow(0 1px 2px rgba(20,26,40,.75));-webkit-tap-highlight-color:transparent}
.ui-canto:active{color:var(--ui-ouro)}body.play-active .ui-canto{display:grid}
body.arc-menu-on .ui-canto{display:none!important}body.play-active #arcanoModeMenu{display:none!important}
#uiRodaBt{right:58px}body:not(.arc-mobile) #uiRodaBt{top:auto;bottom:14px;right:14px}
/* botões de ação do jogo: discos translúcidos */
body.play-active #gameHUD .game-joystick{border:1.5px solid rgba(255,255,255,.55);background:radial-gradient(circle,rgba(255,255,255,.04) 45%,rgba(40,52,74,.32))}
body.play-active #gameHUD #gameStick{border:0;background:rgba(255,255,255,.72);box-shadow:0 1px 6px rgba(24,32,50,.4)}
body.play-active #gameHUD #gameRun{min-width:0;width:78px;height:78px;padding:0;border:1.5px solid rgba(255,255,255,.7);border-radius:50%;background:rgba(40,52,74,.5);color:#fff;font:700 0/1 var(--ui-tit);display:grid;place-items:center}
body.play-active #gameHUD #gameRun svg{width:38px;height:38px}body.play-active #gameHUD #gameRun:active{background:rgba(239,231,214,.85);color:var(--ui-tinta)}
#gameHUD .game-spells{right:96px;bottom:calc(10px + env(safe-area-inset-bottom));gap:10px;align-items:flex-end}
#gameHUD .game-spells button{width:54px;height:54px;min-height:0;padding:0;border-radius:50%;border:1.5px solid rgba(255,255,255,.65);background:rgba(40,52,74,.5);color:#fff;font:700 0/1 var(--ui-tx);box-shadow:none;position:relative}
#gameHUD .game-spells button svg{width:28px;height:28px}#gameHUD .game-spells button em{position:absolute;right:-3px;bottom:-3px;min-width:17px;height:17px;border-radius:4px;background:var(--ui-papel);color:var(--ui-tinta);font:700 13px/17px var(--ui-tx)}
body.arc-mobile #gameHUD .game-spells button em{display:none}#gameHUD .game-spells button:active{background:rgba(239,231,214,.85);color:var(--ui-tinta)}
#gameHUD .game-spells button.recarga,#gameHUD .game-spells button:disabled{opacity:.5}
#gameSpell1 svg{color:#c9b4ff}#gameSpell2 svg{color:#ffb27a}#gameSpell3 svg{color:#a5e6ff}
#gameHUD #gameSpellStatus{right:96px;bottom:calc(76px + env(safe-area-inset-bottom));padding:0;background:none;color:#fff;font:500 14px var(--ui-tx);text-shadow:0 1px 3px rgba(24,32,50,.9)}#gameHUD #gameSpellStatus.quieto{display:none}
#gameHUD .game-zoom{right:22px;bottom:calc(92px + env(safe-area-inset-bottom));top:auto;flex-direction:column;gap:2px;padding:3px;border:0;border-radius:20px;background:rgba(40,52,74,.42)}
#gameHUD .game-zoom button{min-width:0;width:34px;height:34px;border:0;border-radius:50%;background:none;font:500 24px/1 var(--ui-tx)}#gameHUD #gameZoomLevel{display:none}
body.arc-mobile #gameHUD .game-legend{display:none}#gameHUD .game-legend{left:160px;border-radius:3px;background:rgba(40,52,74,.55);font:500 14px var(--ui-tx)}
body:not(.arc-mobile) #gameHUD .game-top button,body:not(.arc-mobile) #gameHUD .game-top a{min-height:34px;padding:0 14px;border:0;border-radius:17px;background:rgba(40,52,74,.62);color:var(--ui-papel);font:700 14px var(--ui-tx)}
/* roda de atalhos */
#uiRoda{position:fixed;inset:0;z-index:75;display:none;place-items:center;background:radial-gradient(circle,rgba(24,32,50,.10) 0,rgba(24,32,50,.5) 75%);touch-action:none}
#uiRoda.on{display:grid}
#uiRoda svg.anel{width:min(86vh,86vw,440px);height:auto;overflow:visible}
#uiRoda .fatia{fill:rgba(46,60,86,.66);cursor:pointer;transition:fill .12s}
#uiRoda .fatia.on{fill:rgba(239,231,214,.93)}
#uiRoda g.it{color:#fff;pointer-events:none}#uiRoda g.it.on{color:var(--ui-tinta)}
#uiRoda .num{font:700 11px var(--ui-tx);fill:var(--ui-tinta)}
#uiRoda .nome{font:700 21px var(--ui-tit);fill:#fff;text-anchor:middle;paint-order:stroke;stroke:rgba(24,32,50,.65);stroke-width:4px}
#uiRoda .dica{font:500 13px var(--ui-tx);fill:#e8e4d8;text-anchor:middle;paint-order:stroke;stroke:rgba(24,32,50,.6);stroke-width:3px}
/* aviso */
#uiAviso{position:fixed;left:50%;top:18%;z-index:99996;transform:translateX(-50%);min-width:240px;padding:9px 60px;text-align:center;color:#fff;font:700 17px var(--ui-tit);background:linear-gradient(90deg,transparent,rgba(42,50,68,.86) 22%,rgba(42,50,68,.86) 78%,transparent);opacity:0;pointer-events:none;transition:opacity .3s}
#uiAviso.on{opacity:1}#uiAviso small{display:block;font:500 13.5px var(--ui-tx);color:#dcd6c8;margin-top:1px}
/* tela de personagem */
#uiPers{position:fixed;inset:0;z-index:99985;display:none;color:var(--ui-papel);font:500 16px/1.35 var(--ui-tx);background:radial-gradient(ellipse 70% 60% at 50% 88%,#6fb9c4 0,rgba(63,122,150,.55) 40%,transparent 75%),linear-gradient(#22375a,#2f5a7c 55%,#3f7f96);overflow:hidden;user-select:none;-webkit-user-select:none}
#uiPers.on{display:block}
#uiPers canvas{position:absolute;inset:0;width:100%;height:100%;touch-action:none}
#uiPers .topo{position:absolute;left:max(18px,env(safe-area-inset-left));top:12px;font:700 15px var(--ui-tit);color:var(--ui-ouro);display:flex;align-items:center;gap:8px}
#uiPers .ui-x{position:absolute;right:max(16px,env(safe-area-inset-right));top:12px;z-index:3}
#uiPers .lista{position:absolute;left:max(16px,env(safe-area-inset-left));top:50px;bottom:14px;width:60px;display:flex;flex-direction:column;gap:9px;z-index:2;overflow:auto;padding:4px}
#uiPers .lista button{position:relative;flex:none;width:50px;height:50px;border-radius:50%;padding:0;border:2px solid rgba(239,231,214,.5);background:#4d6a86 center/cover;color:var(--ui-papel);font-size:20px;display:grid;place-items:center;cursor:pointer}
#uiPers .lista button.on{border-color:var(--ui-papel);box-shadow:0 0 0 3px rgba(239,231,214,.35)}
#uiPers .lista button.uso::after{content:'';position:absolute;right:0;bottom:0;width:11px;height:11px;border-radius:50%;background:#9bd36a;border:2px solid #2b4663}
#uiPers .abas{position:absolute;left:calc(max(16px,env(safe-area-inset-left)) + 84px);top:58px;display:flex;flex-direction:column;gap:6px;z-index:2}
#uiPers .abas button{border:0;background:none;color:rgba(239,231,214,.72);font:700 18px var(--ui-tit);text-align:left;padding:6px 10px 6px 0;cursor:pointer;display:flex;align-items:center;gap:10px}
#uiPers .abas button::before{content:'';width:7px;height:7px;transform:rotate(45deg);background:currentColor;opacity:.6}
#uiPers .abas button.on{color:#fff;font-size:21px}#uiPers .abas button.on::before{background:var(--ui-ouro);opacity:1;width:9px;height:9px}
#uiPers .ficha{position:absolute;right:max(22px,env(safe-area-inset-right));top:64px;width:min(270px,32vw);bottom:14px;z-index:2;display:flex;flex-direction:column}
#uiPers .ficha h2{margin:0;font:700 27px/1.05 var(--ui-tit);color:#fff}
#uiPers .ficha .sub{margin:2px 0 8px;color:#dfe6e2;font-size:15px}
#uiPers .ficha hr{width:100%;height:2px;border:0;margin:0 0 8px;background:linear-gradient(90deg,var(--ui-papel),transparent)}
#uiPers dl{margin:0;overflow:auto;flex:0 1 auto}#uiPers dl div{display:flex;justify-content:space-between;gap:12px;padding:5px 8px}#uiPers dl div:nth-child(odd){background:rgba(24,40,64,.28)}
#uiPers dt{opacity:.9}#uiPers dd{margin:0;font-weight:700;text-align:right}
#uiPers .movs{display:grid;gap:6px;overflow:auto;min-height:0;margin-bottom:12px;align-content:start}#uiPers .movs button{height:36px;border:0;border-radius:3px;background:rgba(24,40,64,.38);color:var(--ui-papel);font:700 15px var(--ui-tx);text-align:left;padding:0 12px;cursor:pointer}
#uiPers .movs button.on{background:var(--ui-papel);color:var(--ui-tinta)}
#uiPers .ficha .ui-pil{margin-top:auto;align-self:flex-end}
#uiPers .espera{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);font:700 16px var(--ui-tit);opacity:.85}
@media (orientation:portrait){#uiPers .ficha{left:20px;right:20px;width:auto;top:auto;bottom:18px;max-height:40vh}#uiPers .ficha .ui-pil{margin-top:12px}}
@media (max-height:430px){#uiPers .lista{top:44px}#uiPers .lista button{width:44px;height:44px}#uiPers .ficha{top:60px}#uiPers .ficha h2{font-size:23px}#uiPers dl div{padding:4px 8px}}
`;document.head.appendChild(css);

const quando=f=>document.body?f():requestAnimationFrame(()=>quando(f));
const aviso=document.createElement('div');aviso.id='uiAviso';aviso.setAttribute('role','status');
function avisa(t,sub){aviso.innerHTML='';aviso.append(t);if(sub){const s=document.createElement('small');s.textContent=sub;aviso.append(s);}aviso.classList.add('on');clearTimeout(avisa.t);avisa.t=setTimeout(()=>aviso.classList.remove('on'),2600);}
const jogo=()=>{const A=window.arcanoWaterV1226;return A&&A.getGrassPlayer&&A.getGrassPlayer();};
function para(){window.arcanoPausa=true;const g=jogo();if(g){if(g.keys&&g.keys.clear)g.keys.clear();if(g.input){g.input.x=0;g.input.y=0;g.input.run=false;}}}
const segue=()=>{window.arcanoPausa=false;};

/* ---------- roda de atalhos ---------- */
const horaNome=h=>h<5||h>=19?'noite':h<8?'amanhecer':h<16?'dia':'fim da tarde';
const ITENS=[
 {n:'Personagem',i:'personagem',f:()=>abrePersonagem()},
 {n:'Tesouros',i:'tesouro',f:()=>{const B=window.arcanoTesouros;if(B)avisa(B.abertos+' de '+B.total+' baús abertos',B.cristais+' cristais guardados');}},
 {n:'Mudar a hora',i:'sol',f:()=>{const g=window.arcanoGetHour&&window.arcanoGetHour();if(g==null)return;const alvo=[6.5,11,17.5,21.5].find(h=>h>g+.6)??6.5;window.arcanoSetHour(alvo);avisa('Agora é '+horaNome(alvo));}},
 {n:'Câmera',i:'olho',f:()=>{const b=document.getElementById('gameFirstPerson');if(b)b.click();}},
 {n:'Mapa',i:'mapa',f:()=>{const m=window.arcanoMapa;if(m)m.abre();}},
 {n:'Salvar',i:'salvar',f:()=>{const M=window.arcanoMenuPrincipal;if(M)M.abrir('salvar',document.body.classList.contains('arc-mobile')?'direto':'direto');}},
 {n:'Configurações',i:'config',f:()=>{const M=window.arcanoMenuPrincipal;if(M)M.abrir('config','direto');}},
 {n:'Som',i:'som',f:()=>{const b=document.getElementById('arcSom');if(b){b.click();let on=true;try{on=localStorage.getItem('arcanoSom')!=='0';}catch(e){}avisa(on?'Som ligado':'Som desligado');}}}];
const roda=document.createElement('div');roda.id='uiRoda';roda.setAttribute('role','menu');roda.setAttribute('aria-label','Atalhos');
{const N=ITENS.length,R0=112,R1=192,pt=(r,a)=>[(200+Math.cos(a)*r).toFixed(2),(200+Math.sin(a)*r).toFixed(2)];let fs='',is='';
 ITENS.forEach((it,k)=>{const m=-Math.PI/2+k*2*Math.PI/N,h=Math.PI/N-.012,[a,b]=[m-h,m+h],[x0,y0]=pt(R0,a),[x1,y1]=pt(R1,a),[x2,y2]=pt(R1,b),[x3,y3]=pt(R0,b),[cx,cy]=pt((R0+R1)/2,m);
  fs+=`<path class="fatia" data-k="${k}" role="menuitem" aria-label="${it.n}" d="M${x0} ${y0}L${x1} ${y1}A${R1} ${R1} 0 0 1 ${x2} ${y2}L${x3} ${y3}A${R0} ${R0} 0 0 0 ${x0} ${y0}z"/>`;
  is+=`<g class="it" data-i="${k}"><svg x="${cx-17}" y="${cy-19}" width="34" height="34" viewBox="0 0 24 24" fill="currentColor">${IC[it.i]}</svg>${movel?'':`<rect x="${+cx+8}" y="${+cy+8}" width="16" height="15" rx="3" fill="#efe7d6"/><text class="num" x="${+cx+16}" y="${+cy+20}" text-anchor="middle">${k+1}</text>`}</g>`;});
 roda.innerHTML=`<svg class="anel" viewBox="0 0 400 400"><circle cx="200" cy="200" r="102" fill="none" stroke="rgba(239,231,214,.5)" stroke-width="5"/><circle cx="200" cy="200" r="198" fill="none" stroke="rgba(239,231,214,.28)" stroke-width="1"/>${fs}${is}<text class="nome" x="200" y="202"></text><text class="dica" x="200" y="226"></text></svg>`;}
let sel=-1;
const nomeEl=roda.querySelector('.nome'),dicaEl=roda.querySelector('.dica');
function marcaFatia(k){sel=k;for(const e of roda.querySelectorAll('.fatia'))e.classList.toggle('on',+e.dataset.k===k);for(const e of roda.querySelectorAll('.it'))e.classList.toggle('on',+e.dataset.i===k);
 nomeEl.textContent=k<0?'':ITENS[k].n;dicaEl.textContent=k<0?(movel?'Toque num ícone':'Aponte e solte'):'';}
function fatiaEm(x,y){const r=roda.querySelector('svg').getBoundingClientRect(),dx=x-(r.left+r.width/2),dy=y-(r.top+r.height/2),d=Math.hypot(dx,dy)/(r.width/2);if(d<.28||d>1.06)return -1;return Math.round((Math.atan2(dy,dx)+Math.PI/2)/(2*Math.PI/ITENS.length)+ITENS.length)%ITENS.length;}
const podeRoda=()=>document.body.classList.contains('play-active')&&!document.body.classList.contains('arc-menu-on')&&!window.arcanoPausa;
function abreRoda(){if(!podeRoda()||!jogo())return;para();marcaFatia(-1);roda.classList.add('on');if(document.exitPointerLock&&document.pointerLockElement)document.exitPointerLock();}
function fechaRoda(k){if(!roda.classList.contains('on'))return;roda.classList.remove('on');segue();if(k>=0)ITENS[k].f();}
roda.addEventListener('pointermove',e=>marcaFatia(fatiaEm(e.clientX,e.clientY)));
roda.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();marcaFatia(fatiaEm(e.clientX,e.clientY));});
roda.addEventListener('pointerup',e=>{e.stopPropagation();fechaRoda(fatiaEm(e.clientX,e.clientY));});
addEventListener('keydown',e=>{
 if(roda.classList.contains('on')){if(/^[1-8]$/.test(e.key)){e.preventDefault();e.stopImmediatePropagation();fechaRoda(+e.key-1);}else if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();fechaRoda(-1);}else if(e.key==='Tab')e.preventDefault();return;}
 if(pers.classList.contains('on')){e.stopImmediatePropagation();if(e.key==='Escape'){e.preventDefault();fechaPersonagem();}return;}
 if(e.key==='Tab'&&!e.repeat&&podeRoda()&&jogo()){e.preventDefault();abreRoda();}
},true);
addEventListener('keyup',e=>{if(e.key==='Tab'&&roda.classList.contains('on')){e.preventDefault();fechaRoda(sel);}},true);

/* ---------- tela de personagem ---------- */
const pers=document.createElement('div');pers.id='uiPers';pers.setAttribute('role','dialog');pers.setAttribute('aria-label','Personagem');
const NOMES={idle:'Parado',walk:'Andar',run:'Correr',jump:'Pular',cast:'Lançar magia',wave:'Acenar'};
let P3=null,qual=null,aba='perfil',veioDaPausa=null;
function abrePersonagem(volta){const L=window.arcanoPersonagem;if(!L)return;veioDaPausa=volta||null;para();pers.classList.add('on');
 pers.innerHTML=`<canvas></canvas><div class="topo">${ic('personagem')}<span>Personagem</span></div><button type="button" class="ui-x" aria-label="Fechar">${ic('fechar')}</button><div class="lista"></div><div class="abas"><button type="button" data-b="perfil">Perfil</button><button type="button" data-b="mov">Movimentos</button></div><div class="ficha"></div><div class="espera">Carregando…</div>`;
 pers.querySelector('.ui-x').onclick=fechaPersonagem;
 const li=pers.querySelector('.lista');for(const p of L.lista){const b=document.createElement('button');b.type='button';b.dataset.id=p.id;b.setAttribute('aria-label',p.nome);if(p.url)b.style.backgroundImage=`url(${raiz}assets/personagens/retrato-${p.id}.webp?v=1)`;else b.innerHTML=ic('personagem');b.onclick=()=>mostraP(p.id);li.append(b);}
 for(const b of pers.querySelectorAll('.abas button'))b.onclick=()=>{aba=b.dataset.b;pinta();};
 palco();mostraP(L.atual.id);}
function fechaPersonagem(){pers.classList.remove('on');if(P3){cancelAnimationFrame(P3.raf);P3.limpa();P3.r.dispose();P3.r.forceContextLoss&&P3.r.forceContextLoss();P3=null;}pers.innerHTML='';const v=veioDaPausa;veioDaPausa=null;if(v)v();else segue();}
function pinta(){const L=window.arcanoPersonagem,p=L.lista.find(q=>q.id===qual),uso=L.atual.id===qual,f=pers.querySelector('.ficha');
 for(const b of pers.querySelectorAll('.lista button')){b.classList.toggle('on',b.dataset.id===qual);b.classList.toggle('uso',b.dataset.id===L.atual.id);}
 for(const b of pers.querySelectorAll('.abas button'))b.classList.toggle('on',b.dataset.b===aba);
 const clipes=P3&&P3.clipes||[];
 f.innerHTML=`<h2></h2><div class="sub">${uso?'Em jogo agora':'Disponível'}</div><hr>`+(aba==='perfil'?`<dl><div><dt>Altura</dt><dd>${String(p.altura.toFixed(2)).replace('.',',')} m</dd></div><div><dt>Roupa</dt><dd>${p.roupa||'Padrão'}</dd></div><div><dt>Movimentos</dt><dd>${clipes.length||'–'}</dd></div><div><dt>Magias</dt><dd>3</dd></div></dl>`
  :`<div class="movs">${clipes.map(c=>`<button type="button" data-c="${c.name}" class="${P3.tocando===c.name?'on':''}">${NOMES[c.name]||c.name}</button>`).join('')||'<span>Este modelo só aparece em jogo.</span>'}</div>`)+`<button type="button" class="ui-pil" ${uso?'disabled':''}><i>${ic('continuar')}</i>${uso?'Em uso':'Jogar com este'}</button>`;
 f.querySelector('h2').textContent=p.nome;
 for(const b of f.querySelectorAll('.movs button'))b.onclick=()=>{P3.toca(b.dataset.c);pinta();};
 f.querySelector('.ui-pil').onclick=()=>{if(uso)return;L.troca(qual);avisa(p.nome,'entrou em jogo');pinta();};}
function palco(){const T=window.THREE,cv=pers.querySelector('canvas'),r=new T.WebGLRenderer({canvas:cv,antialias:true,alpha:true});r.setPixelRatio(Math.min(devicePixelRatio||1,movel?1.5:2));r.outputColorSpace=T.SRGBColorSpace;
 const s=new T.Scene(),c=new T.PerspectiveCamera(26,1,.1,60);s.add(new T.HemisphereLight('#dff2ff','#6b7f8f',1.5));const k=new T.DirectionalLight('#fff0d8',2.1);k.position.set(-2,3.5,4);s.add(k);const b=new T.DirectionalLight('#7fd8ff',1.6);b.position.set(2.5,2.5,-3);s.add(b);
 // piso: disco de luz e, por cima, estrelinhas subindo
 const disco=(()=>{const q=document.createElement('canvas');q.width=q.height=256;const g=q.getContext('2d'),gr=g.createRadialGradient(128,128,10,128,128,126);gr.addColorStop(0,'rgba(230,250,255,.75)');gr.addColorStop(.35,'rgba(180,232,240,.28)');gr.addColorStop(1,'rgba(180,232,240,0)');g.fillStyle=gr;g.fillRect(0,0,256,256);g.strokeStyle='rgba(239,250,255,.55)';g.lineWidth=1.5;for(const rr of [58,64]){g.beginPath();g.arc(128,128,rr,0,7);g.stroke();}
  const m=new T.Mesh(new T.PlaneGeometry(4.2,4.2),new T.MeshBasicMaterial({map:new T.CanvasTexture(q),transparent:true,depthWrite:false}));m.rotation.x=-Math.PI/2;return m;})();s.add(disco);
 const NP=70,pg=new T.BufferGeometry(),pp=new Float32Array(NP*3),vel=[];for(let i=0;i<NP;i++){pp[i*3]=(Math.random()-.5)*7;pp[i*3+1]=Math.random()*3;pp[i*3+2]=-1.5-Math.random()*3;vel.push(.05+Math.random()*.16);}pg.setAttribute('position',new T.BufferAttribute(pp,3));
 const st=(()=>{const q=document.createElement('canvas');q.width=q.height=32;const g=q.getContext('2d');g.fillStyle='#fff';g.beginPath();g.moveTo(16,0);g.quadraticCurveTo(17,15,32,16);g.quadraticCurveTo(17,17,16,32);g.quadraticCurveTo(15,17,0,16);g.quadraticCurveTo(15,15,16,0);g.fill();return new T.CanvasTexture(q);})();
 const pts=new T.Points(pg,new T.PointsMaterial({map:st,size:.07,transparent:true,opacity:.8,depthWrite:false,color:'#e6fbff'}));s.add(pts);
 const o=P3={r,s,c,raf:0,mix:null,modelo:null,clipes:[],tocando:null,giro:0,puxa:null,
  limpa(){if(o.modelo){s.remove(o.modelo);o.modelo.traverse(m=>{if(m.isMesh){m.geometry.dispose();for(const q of [].concat(m.material)){if(q.map)q.map.dispose();q.dispose();}}});o.modelo=null;}o.mix=null;o.clipes=[];},
  toca(n){const cl=o.clipes.find(q=>q.name===n);if(!cl||!o.mix)return;const a=o.mix.clipAction(cl);if(o.acao&&o.acao!==a)o.acao.fadeOut(.25);a.reset().fadeIn(.25).play();o.acao=a;o.tocando=n;}};
 let ant=performance.now(),W=0,H=0;
 (function anda(t){if(P3!==o)return;o.raf=requestAnimationFrame(anda);const dt=Math.min(.05,(t-ant)/1000);ant=t;const w=cv.clientWidth,h=cv.clientHeight;if(w!==W||h!==H){W=w;H=h;r.setSize(w,h,false);c.aspect=w/h;c.position.set(0,1.0,h>w?6.6:4.5);c.lookAt(0,h>w?.55:.92,0);c.updateProjectionMatrix();}
  if(o.mix)o.mix.update(dt);if(o.modelo)o.modelo.rotation.y=o.giro;for(let i=0;i<NP;i++){pp[i*3+1]+=vel[i]*dt;if(pp[i*3+1]>3)pp[i*3+1]=0;}pg.attributes.position.needsUpdate=true;r.render(s,c);})(performance.now());
 cv.addEventListener('pointerdown',e=>{o.puxa=[e.clientX,o.giro];try{cv.setPointerCapture(e.pointerId);}catch(_){}});cv.addEventListener('pointermove',e=>{if(o.puxa)o.giro=o.puxa[1]+(e.clientX-o.puxa[0])*.011;});cv.addEventListener('pointerup',()=>o.puxa=null);cv.addEventListener('pointercancel',()=>o.puxa=null);}
// tamanho de verdade de um modelo com esqueleto (a caixa comum ignora os ossos)
function medida(cena){const T=window.THREE,b=new T.Box3(),v=new T.Vector3();cena.updateMatrixWorld(true);cena.traverse(m=>{if(!m.isMesh)return;if(m.skeleton)m.skeleton.update();const p=m.geometry.attributes.position,q=Math.max(1,Math.floor(p.count/1500));for(let i=0;i<p.count;i+=q){v.fromBufferAttribute(p,i);if(m.isSkinnedMesh)(m.applyBoneTransform||m.boneTransform).call(m,i,v);b.expandByPoint(v.applyMatrix4(m.matrixWorld));}});return b;}
async function mostraP(id){const L=window.arcanoPersonagem,p=L.lista.find(q=>q.id===id),o=P3;qual=id;o.limpa();o.giro=0;pinta();const esp=pers.querySelector('.espera');esp.textContent=p.url?'Carregando…':'Sem prévia para este boneco';esp.style.display='';if(!p.url)return;
 try{const {GLTFLoader}=await import('https://cdn.jsdelivr.net/npm/three@0.152.2/examples/jsm/loaders/GLTFLoader.js');const leitor=new GLTFLoader();try{leitor.setMeshoptDecoder((await import('https://cdn.jsdelivr.net/npm/three@0.152.2/examples/jsm/libs/meshopt_decoder.module.js')).MeshoptDecoder);}catch(e){}const g=await leitor.loadAsync(raiz+'assets/personagens/'+p.url);if(P3!==o||qual!==id)return;
  const T=window.THREE,mx=new T.AnimationMixer(g.scene),pr=g.animations.find(a=>a.name==='idle')||g.animations[0];if(pr){mx.clipAction(pr).play();mx.update(.01);}const b=medida(g.scene),h=b.max.y-b.min.y,e=p.escala||p.altura/h,grp=new T.Group();g.scene.scale.multiplyScalar(e);g.scene.position.y=p.escala?0:-b.min.y*e;g.scene.traverse(m=>{if(m.isMesh)m.frustumCulled=false;});grp.add(g.scene);o.limpa();o.modelo=grp;o.s.add(grp);o.mix=mx;o.clipes=g.animations;o.acao=null;o.toca((g.animations.find(a=>a.name==='idle')||g.animations[0]||{}).name);esp.style.display='none';pinta();}
 catch(err){console.warn('[Personagem]',err);if(P3===o)esp.textContent='Não consegui carregar o modelo';}}

quando(()=>{const b=document.createElement('button');b.type='button';b.id='uiRodaBt';b.className='ui-canto';b.setAttribute('aria-label','Atalhos (Tab)');b.innerHTML=ic('roda');b.addEventListener('click',e=>{e.stopPropagation();abreRoda();});
 document.body.append(b,roda,pers,aviso);
 // ícones das três magias e da corrida (desenho próprio); o texto original continua para leitores de tela (aria-label)
 const D={gameSpell1:'<path d="M12 1.5 14 9l7.5-3.5L18 12l3.5 6.5L14 15l-2 7.5L10 15l-7.5 3.5L6 12 2.5 5.5 10 9z"/>',gameSpell2:'<path d="M12.5 2c1 4 6.5 6.5 6.5 12.5 0 4-3 7.5-7 7.5s-7-3.3-7-7.3c0-3.2 1.8-5 3-7.2.6 1.3 1.2 2 2 2.5.2-3 .9-5.5 2.5-8z"/>',gameSpell3:'<path d="M11 1.5h2v4l2.5-1.7 1 1.7L13 8v2.3l2-1.2.2-4.2 2 .1-.2 3 3.5-2 1 1.7-3.5 2 2.7 1.3-.9 1.8-3.8-1.9L14 12l2 1.1 3.8-1.9.9 1.8-2.7 1.3 3.5 2-1 1.7-3.5-2 .2 3-2 .1-.2-4.2-2-1.2V16l3.5 2.5-1 1.7L13 18.5v4h-2v-4l-2.5 1.7-1-1.7L11 16v-2.3l-2 1.2-.2 4.2-2-.1.2-3-3.5 2-1-1.7 3.5-2L3.3 13l.9-1.8L8 13.1 10 12l-2-1.1-3.8 1.9-.9-1.8L6 9.7l-3.5-2 1-1.7 3.5 2-.2-3 2-.1.2 4.2 2 1.2V8L7.5 5.5l1-1.7L11 5.5z"/>',gameRun:'<path d="M14.8 1.8a2.2 2.2 0 1 1 0 4.4 2.2 2.2 0 0 1 0-4.4zM9.3 5.5l4.6 1.6c.6.2 1 .6 1.2 1.2l1 2.3 3.4.9-.5 2-4.2-1c-.4-.1-.7-.4-.9-.8l-.5-1-1.5 3.6 3 2.3c.3.3.5.6.5 1l.5 5.2-2.2.2-.5-4.6-3.7-2.6-1.3 3c-.2.5-.6.8-1.1.9l-4.5.9-.4-2.1 3.8-.9L9.5 9l-2 .7-.9 2.9-2-.6 1.2-3.9c.1-.4.4-.6.8-.8z"/>'};
 for(const k in D){const e=document.getElementById(k);if(!e)continue;const n=k.slice(-1);e.innerHTML=`<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${D[k]}</svg>`+(k==='gameRun'?'':`<em>${n}</em>`);}
 {const st=document.getElementById('gameSpellStatus');if(st){const v=()=>{const q=/prontas?|Preparando|carreg/i.test(st.textContent);if(st.classList.contains('quieto')!==q)st.classList.toggle('quieto',q);};v();new MutationObserver(v).observe(st,{childList:true,characterData:true,subtree:true});}}
 new MutationObserver(()=>{if(!document.body.classList.contains('play-active')){if(roda.classList.contains('on'))fechaRoda(-1);if(pers.classList.contains('on')){veioDaPausa=null;fechaPersonagem();}}}).observe(document.body,{attributes:true,attributeFilter:['class']});});
window.arcanoUI={medida,ic,IC,marca,abreRoda,fechaRoda,abrePersonagem,fechaPersonagem,avisa,movel};
})();
