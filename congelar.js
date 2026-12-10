/* Congela as matrizes dos objetos parados (site v84).
   O three.js recalcula, a cada quadro, a matriz de TODOS os objetos da cena (18 mil: casas, árvores, pedras, ponte…), mesmo os
   que nunca se mexem — e fazia isso DUAS vezes por quadro (uma para o reflexo da água, outra para a tela). No celular isso era
   um dos maiores gastos de CPU do jogo. Aqui o jogo observa cada objeto por um tempo e, se a posição, a rotação e a escala não
   mudaram, desliga o recálculo dele (matrixAutoUpdate = false). Um ramo inteiro parado nem é mais visitado
   (matrixWorldAutoUpdate = false), e a cena passa a ser recalculada uma vez por quadro, antes do desenho da tela (o reflexo usa
   as matrizes do quadro anterior: 16 ms de diferença, invisível na água).
   Segurança: um congelado que gira acorda na hora (Euler/Quaternion avisam quando mudam); um que muda de posição ou escala, que
   chama updateMatrix() ou que ganha um filho novo também acorda (a ronda confere ~400 por quadro, a volta toda em menos de 1 s).
   Ficam de fora os grupos que se mexem (bichos, NPCs, personagem, magias, chuva, água…), portas e círculos de teleporte.
   A cada 20 s uma nova volta pega o que foi criado depois (floresta e vilas que aparecem conforme você anda).
   window.arcanoCongelar.estado mostra os números; window.arcanoCongelar.solta() desliga tudo e volta ao normal. */
(()=>{
'use strict';
const PULA_GRUPO=/cervo|animais|pássaro|passaro|aves|peixes|bichos|margens|fauna|npc|personagem|magia|esfera|chuva|respingo|nuvem|céu|ceu|barco|fogo|fumaça|fumaca|vagalume|borboleta|libélula|libelula|inseto|formiga|água|agua|rio |lago interativo|onda/i;
const PULA_OBJ=/porta|door|círculo|circulo|coluna de luz|luz do círculo|bandeira|moinho|roda d|catavento|cata-vento|balanço|balanco/i;
const espera=ms=>new Promise(r=>setTimeout(r,ms));
let api=null,voltas=0,ativo=true,acordados=0;
const cong=new Map();      // objeto congelado -> foto (posição, rotação, escala) de quando congelou
const podados=new Set();   // ramos inteiros parados: o three.js nem desce neles
let obs=new Map();

// uma caminhada só pela árvore da cena: um ramo de grupo que se mexe (ou marcado com userData.semCongelar) sai inteiro
function candidatos(){
 const L=[];
 const anda=o=>{
  if(o.userData.semCongelar)return;
  const nm=o.name;
  if(nm&&(PULA_OBJ.test(nm)||PULA_GRUPO.test(nm)))return;
  vigiaProto(o);
  if(o.matrixAutoUpdate&&!cong.has(o)&&!(o.isBone||o.isSkinnedMesh||o.isCamera||o.isLight))L.push(o);
  const ch=o.children;for(let i=0;i<ch.length;i++)anda(ch[i]);
 };
 for(const g of api.scene.children)anda(g);
 return L;
}
const foto=o=>{const p=o.position,q=o.quaternion,s=o.scale;return [p.x,p.y,p.z,q.x,q.y,q.z,q.w,s.x,s.y,s.z];};
const igual=(a,b)=>{for(let i=0;i<10;i++)if(Math.abs(a[i]-b[i])>1e-6)return false;return true;};

// religa a visita do three.js deste objeto até a raiz (um ramo podado com algo novo/mexido dentro)
function libera(o){for(let p=o;p;p=p.parent)if(podados.has(p)){p.matrixWorldAutoUpdate=true;podados.delete(p);}}
function acorda(o){
 if(!cong.has(o))return;
 cong.delete(o);o.matrixAutoUpdate=true;acordados++;
 if(Object.prototype.hasOwnProperty.call(o,'updateMatrix'))delete o.updateMatrix;
 libera(o);
}
function congela(o){
 o.updateMatrix();o.matrixAutoUpdate=false;cong.set(o,foto(o));
 // quem mexe "à mão" (position.set + updateMatrix()) acorda na hora
 const um=o.updateMatrix;o.updateMatrix=function(){um.call(this);acorda(this);};
 if(!o.userData.__vigia){o.userData.__vigia=true;
  const r0=o.rotation._onChangeCallback,q0=o.quaternion._onChangeCallback;
  o.rotation._onChange(()=>{r0();acorda(o);});o.quaternion._onChange(()=>{q0();acorda(o);});}
}
// filho novo dentro de um ramo podado: religa o ramo; objeto congelado que muda de pai acorda
const protos=new WeakSet();
function vigiaProto(o){
 let p=Object.getPrototypeOf(o);while(p&&!Object.prototype.hasOwnProperty.call(p,'add'))p=Object.getPrototypeOf(p);
 if(!p||protos.has(p))return;protos.add(p);
 const add0=p.add;
 p.add=function(){
  const r=add0.apply(this,arguments);
  if(cong.size||podados.size){libera(this);for(let i=0;i<arguments.length;i++){const c=arguments[i];if(c&&cong.has(c))acorda(c);}}
  return r;
 };
}
// marca como podado todo ramo em que tudo está congelado
function poda(){
 const novos=[];
 const visita=o=>{
  let tudo=cong.has(o);
  const ch=o.children;for(let i=0;i<ch.length;i++)if(!visita(ch[i]))tudo=false;
  if(tudo&&!podados.has(o)){o.matrixWorldAutoUpdate=false;podados.add(o);novos.push(o);}
  return tudo;
 };
 for(const g of api.scene.children)visita(g);
 // a matriz do mundo de quem acabou de ser podado é refeita uma última vez (raízes dos ramos novos)
 for(const o of novos)if(!(o.parent&&podados.has(o.parent))){o.updateMatrixWorld(true);}
}
function volta(){
 if(!ativo)return;
 voltas++;
 const L=candidatos(),novo=new Map();let n=0;
 for(const o of L){
  const f=foto(o),a=obs.get(o);
  if(a&&igual(a,f)){congela(o);n++;}   // igual nas duas últimas voltas: congela
  else novo.set(o,f);
 }
 obs=novo;
 poda();
 window.arcanoCongelar.estado={congelados:cong.size,ramosPodados:podados.size,observando:obs.size,voltas,ultima:n,acordados};
}
// ronda: confere alguns congelados por quadro (posição/escala mexida, saiu da cena ou alguém religou o recálculo)
let it=null;
function ronda(){
 requestAnimationFrame(ronda);
 if(!ativo||!cong.size)return;
 for(let k=Math.min(400,cong.size);k>0;k--){
  let r=it&&it.next();
  if(!r||r.done){it=cong.entries();r=it.next();if(r.done)return;}
  const o=r.value[0],f=r.value[1],p=o.position,s=o.scale;
  if(!o.parent||o.matrixAutoUpdate||p.x!==f[0]||p.y!==f[1]||p.z!==f[2]||s.x!==f[7]||s.y!==f[8]||s.z!==f[9])acorda(o);
 }
}
// uma atualização da cena por quadro: no desenho da tela (o reflexo da água, antes, reaproveita a do quadro anterior)
function umaVezPorQuadro(){
 const sc=api.scene,r=api.renderer;if(!r||!sc)return;
 const r0=r.render;
 r.render=function(s,c){
  if(s===sc&&ativo&&(r.getRenderTarget()===null||r.getRenderTarget()===window.arcanoMainRT))sc.updateMatrixWorld();
  return r0.apply(this,arguments);
 };
 sc.matrixAutoUpdate=false;sc.updateMatrix();sc.matrixWorldAutoUpdate=false;
}

async function iniciar(){
 for(let i=0;i<1200&&!(window.arcanoWaterV1226&&window.arcanoWaterV1226.getGrassPlayer&&window.arcanoWaterV1226.getGrassPlayer());i++)await espera(500);
 api=window.arcanoWaterV1226;if(!api||!api.scene)return;
 for(let i=0;i<120&&!window.arcanoCidadePronta;i++)await espera(500);
 await espera(8000);
 volta();                     // 1ª volta só anota
 const ciclo=async()=>{await espera(20000);volta();ciclo();};
 await espera(12000);volta();
 umaVezPorQuadro();requestAnimationFrame(ronda);ciclo();
}
window.arcanoCongelar={estado:{congelados:0},
 solta(){ativo=false;
  if(api){api.scene.matrixAutoUpdate=true;api.scene.matrixWorldAutoUpdate=true;}
  for(const o of podados)o.matrixWorldAutoUpdate=true;podados.clear();
  for(const o of [...cong.keys()])acorda(o);cong.clear();obs.clear();
  this.estado={congelados:0,solto:true};}};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',iniciar);else iniciar();
})();
