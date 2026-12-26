/* Menu de pausa no celular.
   No celular (tela de toque), durante o jogo, os botões espalhados pela tela (sair, visão 1ª/3ª pessoa, magias,
   esferas, baixar modelo, ajustes, resolução, som, textos de status e FPS) somem da tela e vão para um painel
   que abre no botão ⏸ (canto superior direito). Abrir o painel PAUSA o jogo; "Continuar" volta.
   O minimapa sai de cima do direcional (canto inferior esquerdo) e vai para o canto superior direito.
   Os botões originais continuam existindo (escondidos): o painel apenas os aciona. */
(function(){
'use strict';
const touch=/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent)||(navigator.maxTouchPoints>0&&matchMedia('(pointer:coarse)').matches);
if(!touch)return;
const css=document.createElement('style');
css.textContent=`
body.arc-mobile.play-active .game-top,body.arc-mobile.play-active #gameStatus,body.arc-mobile.play-active #gameFPS,
body.arc-mobile.play-active #arcanoQuickToggle,body.arc-mobile.play-active #animeResolution,body.arc-mobile.play-active #arcSom{display:none!important}
body.arc-mobile.play-active #forestMini{left:max(10px,env(safe-area-inset-left))!important;right:auto!important;top:8px!important;bottom:auto!important;width:96px!important;height:96px!important}
#arcPauseBtn{right:10px}
#arcPause{position:fixed;inset:0;z-index:70;display:none;color:var(--ui-papel);font:500 16px/1.3 var(--ui-tx);background:linear-gradient(90deg,rgba(34,42,60,.95) 0,rgba(34,42,60,.9) min(420px,62vw),rgba(34,42,60,.3) calc(min(420px,62vw) + 1px),rgba(34,42,60,.12));user-select:none;-webkit-user-select:none}
#arcPause.on{display:block}
#arcPause .box{position:absolute;left:0;top:0;bottom:0;width:min(420px,62vw);box-sizing:border-box;padding:14px 18px 12px max(20px,env(safe-area-inset-left));display:flex;flex-direction:column;gap:10px;overflow:auto}
#arcPause .quem{display:flex;align-items:center;gap:12px;padding-bottom:10px;border-bottom:1px solid var(--ui-fio)}
#arcPause .quem i{width:52px;height:52px;flex:none;border-radius:50%;border:2px solid var(--ui-papel);background:#5d7288 center/cover}
#arcPause .quem b{display:block;font:700 21px/1.1 var(--ui-tit);color:#fff}#arcPause .quem small{font-size:14.5px;color:#d9d6ca}
#arcPause .grid{display:grid;grid-template-columns:repeat(4,1fr);gap:4px;flex:1 0 auto;align-content:center}
#arcPause .grid button,#arcPause .grid a{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:5px;min-height:64px;padding:4px 2px;border:0;border-radius:4px;background:none;color:var(--ui-papel);font:700 13.5px/1.1 var(--ui-tx);text-align:center;text-decoration:none;cursor:pointer;-webkit-tap-highlight-color:transparent}
#arcPause .grid .ui-ic{width:27px;height:27px}
#arcPause .grid button:active,#arcPause .grid a:active{background:rgba(239,231,214,.18)}
#arcPause .pe{display:flex;align-items:center;gap:14px}#arcPause .exit{border:0;background:none;color:var(--ui-papel);font:700 15.5px var(--ui-tit);padding:10px 4px;text-decoration:underline;text-decoration-color:rgba(239,231,214,.4);text-underline-offset:4px;cursor:pointer}
#arcPause .info{position:absolute;right:14px;bottom:10px;font-size:13px;color:#fff;text-shadow:0 1px 3px rgba(24,32,50,.9);text-align:right}
#arcPause .so-menu{display:none!important}body.arc-com-menu #arcPause .so-menu{display:flex!important}body.arc-com-menu #arcPause span.so-menu{display:inline!important}body.arc-com-menu #arcPause .sem-menu{display:none}
@media (orientation:portrait){#arcPause{background:rgba(34,42,60,.94)}#arcPause .box{width:100%}}`;
document.head.appendChild(css);

const ic=n=>window.arcanoUI.ic(n);
const btn=document.createElement('button');btn.id='arcPauseBtn';btn.className='ui-canto';btn.type='button';btn.setAttribute('aria-label','Pausar e abrir as configurações');btn.innerHTML=ic('pausa');
const panel=document.createElement('div');panel.id='arcPause';panel.innerHTML=`<div class="box" role="dialog" aria-label="Pausa">
 <div class="quem"><i></i><div><b></b><small></small></div></div>
 <div class="grid">
  <button data-a="personagem">${ic('personagem')}Personagem</button>
  <button data-a="mapa">${ic('mapa')}Mapa</button>
  <button class="so-menu" data-a="salvar">${ic('salvar')}Salvar</button>
  <button class="so-menu" data-a="carregar">${ic('carregar')}Carregar</button>
  <a href="./magias/index.html" data-a="link">${ic('magia')}Magias</a>
  <a href="./orbes.html" data-a="link">${ic('orbe')}Esferas</a>
  <button data-a="som">${ic('som')}<span data-l="som">Som</span></button>
  <button data-a="visao">${ic('olho')}<span data-l="visao">Câmera</span></button>
  <button data-a="resolucao">${ic('tela')}<span data-l="res">Resolução</span></button>
  <a href="./small-magic/index.html" data-a="link">${ic('novo')}Small Magic</a>
  <button data-a="ajustes">${ic('config')}Ajustes</button>
 </div>
 <div class="pe"><button type="button" class="ui-pil" data-a="continuar"><i>${ic('jogar')}</i>Continuar</button><button type="button" class="exit" data-a="sair"><span class="sem-menu">Sair do jogo</span><span class="so-menu">Menu principal</span></button></div>
 </div><div class="info" data-l="status"></div>`;
const mount=()=>{if(!document.body){requestAnimationFrame(mount);return;}document.body.appendChild(btn);document.body.appendChild(panel);document.body.classList.add('arc-mobile');};mount();

const $=id=>document.getElementById(id);
const label=(k,t)=>{const e=panel.querySelector('[data-l="'+k+'"]');if(e)e.textContent=t;};
function refresh(){
 const fp=$('gameFirstPerson');const clean=t=>(t||'').replace(/[^A-Za-zÀ-ÿ0-9ª%., ]/g,' ').replace(/\s+/g,' ').trim();
 label('visao',fp?clean(fp.textContent).slice(0,24):'Câmera');
 {const L=window.arcanoPersonagem,g=window.arcanoWaterV1226&&window.arcanoWaterV1226.getGrassPlayer&&window.arcanoWaterV1226.getGrassPlayer(),M=window.arcanoMenuPrincipal,q=panel.querySelector('.quem');
  if(L){q.querySelector('b').textContent=L.atual.nome;q.querySelector('i').style.backgroundImage=L.atual.url?`url(./assets/personagens/retrato-${L.atual.id}.webp?v=1)`:'none';}
  const B=window.arcanoTesouros;q.querySelector('small').textContent=[g&&M&&M.lugarDe?M.lugarDe(g.position):'',B?B.cristais+' cristais':''].filter(Boolean).join(' · ');}
 let somOn=true;try{somOn=localStorage.getItem('arcanoSom')!=='0';}catch(e){}label('som','Som: '+(somOn?'ligado':'desligado'));
 const rs=$('animeResolution');label('res',rs?clean(rs.textContent).slice(0,24):'Resolução');
 const st=$('gameStatus'),fps=$('gameFPS');label('status',[(fps&&fps.textContent)||'',(st&&st.textContent)||''].filter(Boolean).join(' · '));
}
function open(){window.arcanoPausa=true;const g=window.arcanoWaterV1226&&window.arcanoWaterV1226.getGrassPlayer&&window.arcanoWaterV1226.getGrassPlayer();
 if(g){if(g.keys&&g.keys.clear)g.keys.clear();if(g.input){g.input.x=0;g.input.y=0;g.input.run=false;}}
 refresh();panel.classList.add('on');}
function close(){panel.classList.remove('on');window.arcanoPausa=false;}
btn.addEventListener('click',e=>{e.stopPropagation();open();});
panel.addEventListener('click',e=>{if(e.target===panel)close();});
panel.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b)return;const a=b.dataset.a;
 if(a==='continuar')close();
 else if(a==='personagem'){close();window.arcanoUI.abrePersonagem(open);}
 else if(a==='mapa'){close();if(window.arcanoMapa)window.arcanoMapa.abre();}
 else if(a==='visao'){$('gameFirstPerson')&&$('gameFirstPerson').click();setTimeout(refresh,60);}
 else if(a==='som'){$('arcSom')&&$('arcSom').click();setTimeout(refresh,60);}
 else if(a==='resolucao'){$('animeResolution')&&$('animeResolution').click();setTimeout(refresh,120);}
 else if(a==='salvar'||a==='carregar'){const M=window.arcanoMenuPrincipal;if(M){close();M.abrir(a,'movel');}}
 else if(a==='ajustes'){close();const M=window.arcanoMenuPrincipal;if(M)M.abrir('config','movel');else $('arcanoQuickToggle')&&$('arcanoQuickToggle').click();}
 else if(a==='sair'){close();const M=window.arcanoMenuPrincipal;if(M)M.irParaMenu();else $('gameExit')&&$('gameExit').click();}
 else if(a==='link'){window.arcanoPausa=false;}});
// saiu do modo Jogar: fecha o painel
new MutationObserver(()=>{if(!document.body.classList.contains('play-active')&&panel.classList.contains('on'))close();}).observe(document.body||document.documentElement,{attributes:true,attributeFilter:['class']});
// botão "voltar" do Android abre/fecha a pausa em vez de sair
addEventListener('keydown',e=>{if(e.key==='Escape'&&document.body.classList.contains('play-active')){panel.classList.contains('on')?close():open();}});
window.arcanoMenuMobile={open,close};
})();
