/* Moradores que acham o caminho sozinhos (site v99), com o Recast/Detour (bibliotecas/recast, licença MIT).
   - assets/nav-cidade.bin: mapa de caminhos da parte baixa da Cidade Aurora, gerado do chão e dos obstáculos do jogo.
     Mudou prédio ou rua? Gere de novo, senão os moradores andam pelo mapa antigo.
   - Cada morador escolhe um lugar, vai até lá, descansa e escolhe outro. O Detour Crowd desvia uns dos outros e do jogador.
   - Conversa, balão e animação continuam em npcs.js. */
(function(){
'use strict';
const PASSEIO=[[8.9,-119],[73.3,-157],[-73.5,-303.4],[73.4,-305.4],[-73.7,-157.8],[41,-187],[-41,-187],[84,-232],[-84,-232],[0,-112],[104,-262],[-104,-200],[30,-330],[-30,-330]];
const GENTE=[
 {id:'nina',nome:'Nina, a florista',altura:1.63,corpo:'#d98aa8',juntas:'#5a3044',chapeu:'palha',vel:1.15,falas:['As folhas de outono chegaram às praças. Você viu?','Vou levar flores para a Praça das Fontes.']},
 {id:'otto',nome:'Otto, o carregador',altura:1.84,corpo:'#7a6248',juntas:'#33281e',chapeu:'bone',vel:1.05,falas:['Pode empurrar os barris da feira, eu arrumo depois.','Do mercado ao poço, do poço ao mercado...']},
 {id:'iris',nome:'Íris, a aprendiz',altura:1.6,corpo:'#6f78c9',juntas:'#2a2c58',chapeu:'capuz',vel:1.4,falas:['Estou atrasada para a aula na Academia Arcana!','Um dia vou canalizar uma orbe também.']},
 {id:'bento',nome:'Seu Bento, o jardineiro',altura:1.7,corpo:'#6f9a52',juntas:'#2f4024',chapeu:'palha',vel:.95,falas:['Quem varre tanta folha? Eu varro.','Árvore boa é a que dá sombra para dois.']},
 {id:'celia',nome:'Célia, a padeira',altura:1.66,corpo:'#e6cfa6',juntas:'#7a5a3a',chapeu:'lenco',vel:1.1,falas:['Pão quentinho só até o meio-dia!','Conheço todas as ruas desta cidade.']},
 {id:'davi',nome:'Guarda Davi',altura:1.8,corpo:'#8d99a6',juntas:'#22324a',chapeu:'elmo',vel:1.2,falas:['Ronda tranquila hoje.','Portão, mercado, fontes. Todo dia igual.']}];
const espera=ms=>new Promise(r=>setTimeout(r,ms)),raiz=new URL('./',document.currentScript?document.currentScript.src:location.href).href;
async function inicia(){
 while(!window.arcanoNPCs||!window.arcanoCidadePronta)await espera(1000);
 const N=window.arcanoNPCs,api=window.arcanoWaterV1226;
 const [rc,bin]=await Promise.all([import(raiz+'bibliotecas/recast/recast.js'),fetch(raiz+'assets/nav-cidade.bin?v=1').then(r=>{if(!r.ok)throw new Error('mapa '+r.status);return r.arrayBuffer();})]);
 await rc.inicia();const {navMesh}=rc.importNavMesh(new Uint8Array(bin)),busca=new rc.NavMeshQuery(navMesh),gente=new rc.Crowd(navMesh,{maxAgents:GENTE.length+1,maxAgentRadius:.6});
 const lim={halfExtents:{x:5,y:3,z:5}},pts=PASSEIO.map(([x,z])=>busca.findClosestPoint({x,y:N.chao(x,z),z},lim)).filter(p=>p.success).map(p=>p.point);
 if(pts.length<4)throw new Error('mapa de caminhos sem lugares');
 const mor=[];
 GENTE.forEach((d,i)=>{const p=pts[(i*2+1)%pts.length];N.criar(Object.assign({rota:[[p.x,p.z]],gesto:'agree'},d));const n=N.lista[N.lista.length-1];
  const ag=gente.addAgent(p,{radius:.45,height:1.8,maxAcceleration:4,maxSpeed:d.vel,collisionQueryRange:4,pathOptimizationRange:20,separationWeight:1.2});
  const m={n,ag,alvo:-1,pausa:i*1.3,preso:0,y:p.y,fala:false};mor.push(m);
  n.guia=(q,dt,pesos,virar)=>{const v=ag.velocity(),s=Math.hypot(v.x,v.z);pesos(q,dt,s>.15?'walk':'idle');if(s>.15){virar(q,Math.atan2(v.x,v.z),dt,6);if(q.act.walk)q.act.walk.setEffectiveTimeScale(Math.max(.5,s/1.35));}};});
 // o jogador entra na multidão como alguém parado de quem todos desviam
 const eu=gente.addAgent(pts[0],{radius:.5,height:1.8,maxAcceleration:0,maxSpeed:0,collisionQueryRange:.1});let euFora=true;
 let ant=performance.now(),q=0;
 (function anda(t){requestAnimationFrame(anda);const dt=Math.min(.1,(t-ant)/1000);ant=t;if(dt<=0||document.hidden||window.arcanoPausa)return;q++;
  const pl=api.getGrassPlayer&&api.getGrassPlayer();if(!pl)return;const P=pl.position;
  if(q%6===0){const c=Math.hypot(P.x,P.z+230)<126&&Math.abs(P.y-10.1)<1.5;if(c){eu.teleport({x:P.x,y:P.y,z:P.z});euFora=false;}else if(!euFora){eu.teleport(pts[0]);euFora=true;}}
  if(Math.hypot(P.x,P.z+230)>230)return;   // longe da cidade: ninguém precisa andar
  for(const m of mor){const f=m.n.estado==='fala';
   if(f!==m.fala){m.fala=f;m.ag.maxSpeed=f?0:m.n.d.vel;}
   if(f)continue;const a=m.ag.position();
   if(m.alvo<0){m.pausa-=dt;if(m.pausa<=0){m.alvo=Math.floor(Math.random()*pts.length);m.preso=0;m.ag.requestMoveTarget(pts[m.alvo]);}}
   else{const g=pts[m.alvo],v=m.ag.velocity();m.preso=Math.hypot(v.x,v.z)<.08?m.preso+dt:0;
    if(Math.hypot(g.x-a.x,g.z-a.z)<1.6||m.preso>5){m.alvo=-1;m.pausa=3+Math.random()*6;m.ag.resetMoveTarget();}}}
  gente.update(dt);
  mor.forEach((m,i)=>{const a=m.ag.position();if(m.fala)return;m.n.x=a.x;m.n.z=a.z;if((q+i)%5===0&&m.n.root.visible)m.y=N.chao(a.x,a.z);m.n.y+=(m.y-m.n.y)*Math.min(1,dt*10);});
 })(ant);
 window.arcanoMoradores={lista:mor,pontos:pts,busca};console.info('[Moradores] '+mor.length+' com mapa de caminhos');
}
inicia().catch(e=>console.warn('[Moradores] sem mapa de caminhos:',e));
})();
