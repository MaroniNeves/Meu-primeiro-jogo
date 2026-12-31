/* Cache de renderização: o que já foi desenhado e não mudou não é desenhado de novo.
   - Sombras do sol: antes eram recalculadas a cada quadro para ~2.300 objetos, mesmo com tudo parado.
     Agora o mapa de sombras fica guardado e só é refeito quando o sol/luz mudam, quando o personagem se mexe
     (a cada 2 quadros enquanto anda) ou, no máximo, a cada ~0,5 s (galhos ao vento, bichos andando).
   window.arcanoRenderCache.stats() mostra quantas vezes as sombras foram refeitas e quantas foram reaproveitadas. */
(function(){
'use strict';
function install(){
 const api=window.arcanoWaterV1226;
 if(!api||!api.renderer||!api.scene){setTimeout(install,500);return;}
 const r=api.renderer,scene=api.scene;
 if(!r.shadowMap.enabled)return;
 let lights=[];const refreshLights=()=>{lights=[];scene.traverse(o=>{if(o.isLight&&o.castShadow)lights.push(o);});};
 refreshLights();setInterval(refreshLights,5000);
 r.shadowMap.autoUpdate=false;r.shadowMap.needsUpdate=true;
 // Reflexo da água: a grama (o objeto mais pesado do jogo) não entra no reflexo — ela fica só na câmera principal.
 // Antes, com tempo seco, o reflexo redesenhava a cena inteira COM a grama: o dobro de triângulos por quadro.
 const GRASS=/Tapete de grama|Grama da Ilha|Tufos reais de grama/i,GL=2;
 const tag=o=>{if(o&&o.isMesh&&GRASS.test(o.name||(o.parent&&o.parent.name)||''))o.layers.set(GL);};
 // a grama nasce aos poucos dentro de grupos que já estão na cena: remarcar de tempos em tempos
 setInterval(()=>scene.traverse(tag),2500);
 scene.traverse(tag);(window.__animeAddHooks=window.__animeAddHooks||[]).push(o=>{if(o)o.traverse?o.traverse(tag):tag(o);});
 const camLayers=()=>{const c=api.getMainCamera&&api.getMainCamera();if(c&&!c.layers.isEnabled(GL))c.layers.enable(GL);};camLayers();setInterval(camLayers,1000);
 const sigs=new WeakMap();let frame=0,sinceUpdate=0,sinceLonge=0,reprise=false,lastPlayer=null,updates=0,reused=0;
 const orig=r.render;
 r.render=function(s,c){
  if(s===scene&&(r.getRenderTarget()===null||r.getRenderTarget()===window.arcanoMainRT)){
   // site v118: cada mapa tem o seu ritmo — o de perto acompanha o personagem; o grande, que é o caro, só quando o sol ou o centro mudam
   // (ou a cada ~2 s, pelo vento)
   frame++;sinceUpdate++;sinceLonge++;let algum=false;const dois=lights.length>1,pertoL=window.arcanoLuzNova&&window.arcanoLuzNova.perto;
   const fixa=o=>{o.updateMatrix();o.parent?o.matrixWorld.multiplyMatrices(o.parent.matrixWorld,o.matrix):o.matrixWorld.copy(o.matrix);};const pede=l=>{fixa(l);if(l.target)fixa(l.target);l.shadow.needsUpdate=true;algum=true;};   // site v119: congelar.js adia as matrizes; sem isto a sombra era refeita com o sol no lugar antigo
   for(const l of lights){
    l.shadow.autoUpdate=false;
    const p=l.position,t=l.target?l.target.position:p,sg=[p.x,p.y,p.z,t.x,t.y,t.z,l.intensity],old=sigs.get(l);
    if(!l.shadow.map||l.shadow.needsUpdate||!old||sg.some((q,k)=>Math.abs(q-old[k])>(k===6?.02:.08)&&!(k===6&&dois))){pede(l);sigs.set(l,sg);}
   }
   const pl=api.getGrassPlayer&&api.getGrassPlayer();let andou=false;
   if(pl&&document.body.classList.contains('play-active')){const p=pl.position;
    if(!lastPlayer||Math.abs(p.x-lastPlayer.x)+Math.abs(p.y-lastPlayer.y)+Math.abs(p.z-lastPlayer.z)>.01){andou=true;lastPlayer={x:p.x,y:p.y,z:p.z};}}
   const deQuem=dois&&pertoL?[pertoL]:lights;
   if((andou&&frame%2===0)||sinceUpdate>=30)for(const l of deQuem)pede(l);
   if(sinceLonge>=(dois?120:30))for(const l of lights)pede(l);
   if(algum){r.shadowMap.needsUpdate=true;if(lights.some(l=>l!==pertoL&&l.shadow.needsUpdate))sinceLonge=reprise?0:dois?85:0,reprise=!reprise;   // mudou de lugar: refaz de novo ~0,6 s depois, quando o que estava escondido já apareceu
    sinceUpdate=0;updates++;}else reused++;
  }
  return orig.apply(this,arguments);
 };
 // Corte por distância das peças pequenas de construções (castelo, vilas, torres, árvore gigante, pontes, porto...):
 // cada peça só é desenhada até uma distância proporcional ao seu tamanho (uma xícara some antes de uma casa).
 // Usa uma 'camada' própria (não mexe em .visible, que outros scripts controlam). Nada que se move entra aqui.
 const STATIC=/castelo|Vilas e acampamentos|Torre da muralha|Árvore gigante|Grande portão|Ponte em arco|Píer e escada|Porto dos Ventos|Casa anime|Vila da Montanha|Floresta Quaternius|Muralha|Fonte|Lago do castelo/i;
 let pieces=[],built=0;const FAR=3,v3=new (window.THREE.Vector3)();
 function collect(){pieces=[];for(const top of scene.children){let nm=top.name||'';if(!nm){let hit=false;top.traverse(o=>{if(!hit&&/castelo/i.test(o.name||''))hit=true;});if(hit)nm='castelo';}
   if(!STATIC.test(nm))continue;top.updateMatrixWorld(true);
   top.traverse(o=>{if(!o.isMesh||o.isInstancedMesh||o.isSkinnedMesh||!o.geometry)return;const g=o.geometry;if(!g.boundingSphere)g.computeBoundingSphere();if(!g.boundingSphere)return;
    const c=g.boundingSphere.center.clone().applyMatrix4(o.matrixWorld),sc=new (window.THREE.Vector3)();o.matrixWorld.decompose(new (window.THREE.Vector3)(),new (window.THREE.Quaternion)(),sc);
    const r=g.boundingSphere.radius*Math.max(sc.x,sc.y,sc.z);
    // v87: a lista é refeita quando a cena muda; a peça começa no estado em que está (antes começava 'visível' e, se
    // estivesse escondida e a câmera já tivesse chegado perto, ficava escondida até a câmera ir longe e voltar)
    pieces.push({o,c,lim:62+r*150,off:o.layers.isEnabled(FAR)&&!o.layers.isEnabled(0)});});}
  built=scene.children.length;}
 setTimeout(collect,8000);setInterval(()=>{if(scene.children.length!==built)collect();},15000);
 let li=0;setInterval(()=>{const cam=api.getMainCamera&&api.getMainCamera();if(!cam||!pieces.length)return;const p=cam.position;
  const n=Math.min(pieces.length,1500);for(let k=0;k<n;k++){li=(li+1)%pieces.length;const q=pieces[li],d=q.c.distanceTo(p),off=d>q.lim*(q.off?1:1.1);   // site v134: some mais longe e com folga, para não piscar no limite
   if(off!==q.off){q.off=off;if(off){q.o.layers.disable(0);q.o.layers.enable(FAR);}else{q.o.layers.enable(0);q.o.layers.disable(FAR);}}}},200);
 window.arcanoRenderCache={pecas:()=>({total:pieces.length,cortadas:pieces.filter(q=>q.off).length}),stats:()=>({sombrasRefeitas:updates,sombrasReaproveitadas:reused}),invalidate:()=>{for(const l of lights)l.shadow.needsUpdate=true;r.shadowMap.needsUpdate=true;}};
}
install();
})();
