/* Escolha do personagem jogável (site v100, em teste): botão "👤" na barra do jogo, ou Shift+P no jogo (P sozinho abre os Ajustes).
   Os modelos ficam em assets/personagens, já leves e com os clipes idle, walk e run. A escolha fica salva no navegador.
   Para acrescentar um: ponha o .glb na pasta e uma linha em LISTA. */
(function(){
'use strict';
const KEY='arcano.personagem',raiz=new URL('./',document.currentScript?document.currentScript.src:location.href).href+'assets/personagens/';
const LISTA=[
 {id:'ruiva',nome:'Ruby',url:'ruiva.glb?v=1',altura:1.73},
 // v136: a maga e suas roupas. Corpo em metros (escala), movimentos próprios, ritmo dos passos acertado pela velocidade do jogo.
 ...[['biquini','Maga · biquíni','Biquíni'],['colegial','Maga · academia','Uniforme da academia'],['arcana','Maga Arcana','Manto arcano'],['suprema','Maga Suprema','Manto supremo'],['transformacao','Maga Transformada','Forma desperta']]
  .map(([k,nome,roupa])=>({id:'maga-'+k,nome,roupa,url:'maga-'+k+'.glb?v=1',altura:1.65,escala:1.06,clipes:{run:'Correr rápido',swim:'Voar para frente',float:'Flutuar'},ritmo:{walk:1.6,run:.9},gestos:['Olhar em volta','Mexer o pé','Cruzar os braços','Espreguiçar'],nado:-.2})),
 {id:'rapaz',nome:'Rapaz da jaqueta',url:'rapaz.glb?v=1',altura:1.73},
 {id:'menina',nome:'Menina do tapa-olho',url:'menina.glb?v=1',altura:1.62},
 {id:'xbot',nome:'Boneco de teste',url:null,altura:1.73}];
let i=0;try{i=Math.max(0,LISTA.findIndex(p=>p.id===(new URLSearchParams(location.search).get('personagem')||localStorage.getItem(KEY))));}catch(e){}
let bt=null;const pinta=()=>{if(bt){bt.textContent='👤 '+LISTA[i].nome;bt.title='Trocar de personagem (Shift+P)';}};
const P=window.arcanoPersonagem={lista:LISTA,get atual(){return LISTA[i];},get url(){return LISTA[i].url?raiz+LISTA[i].url:null;},
 troca(id){const n=id==null?(i+1)%LISTA.length:LISTA.findIndex(p=>p.id===id);if(n<0||n===i&&id!=null)return;i=n;try{localStorage.setItem(KEY,LISTA[i].id);}catch(e){}pinta();if(P.recarrega)P.recarrega();}};
(function poe(){const bar=document.querySelector('.game-top');if(!bar){setTimeout(poe,500);return;}
 bt=document.createElement('button');bt.type='button';bt.id='gamePersonagem';bt.addEventListener('click',()=>P.troca());const a=document.getElementById('gameFirstPerson');if(a)a.after(bt);else bar.appendChild(bt);pinta();})();
addEventListener('keydown',e=>{if(e.key&&e.key.toLowerCase()==='p'&&!e.repeat&&e.shiftKey&&document.body.classList.contains('play-active')&&!/INPUT|TEXTAREA|SELECT/.test((document.activeElement||{}).tagName||''))P.troca();});
})();
