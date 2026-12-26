/* Casa do início, no vale (site v114). É a casa de enxaimel da biblioteca casas-genshin.js, a mesma família da Vila dos
   Cogumelos e da cidade: torre com telhado cônico, varanda sobre pórtico, hera, portas e janelas que abrem de verdade, e a
   mobília detalhada de moveis-anime.js por dentro. Portas, piso interno e câmera dentro da sala são os das outras casas
   (casasInteracao em vilas-mundo.js, pela lista window.arcanoCasasJogo).
   Aqui ficam só o lugar, a base de pedra, a escadinha, as colisões e a limpeza de plantas embaixo dela. */
(function(){
'use strict';
const T=window.THREE;if(!T)return;
// telhado azul de sempre, reboco creme e madeira de nogueira
const ESTILO={plaster:['#efe4cc','#f6eedb','#e4d6b8','#dccba8','#fbf6e8'],timber:['#3c2a20','#4e382a','#614736','#755846'],door:['#3f2c22','#54402f','#6c523d','#83664c'],
 roof:['#3a64a6','#4a78bc','#2e5290','#6090d0','#264478'],roofLine:'#1b3158',glass:'#8fb2d8',glassEm:'#2a4768',postW:.27,beamH:.27,braces:'knee',cap:'#8a7d6b'};
const CFG={estilo:ESTILO,style:'vale',floors:2,w:8,d:5.8,tower:'left',towerR:1.55,bay:true,bayW:3.7,annex:false,roofH:3.5,roofQ:1.5,ov:.85,dormers:1,shut:.6,seed:4127,light:true,camaTerreo:true,leafShadow:false};
function findSpot(ground){
 const b=ground.bounds;let best=null;
 for(let r=12;r<=34&&!best;r+=2.5){
  for(let a=0;a<24;a++){
   const ang=a/24*Math.PI*2+r*.13,x=Math.cos(ang)*r,z=Math.sin(ang)*r;
   if(x<b.x0+8||x>b.x1-8||z<b.z0+8||z>b.z1-8)continue;
   if(!ground.isOpen(x,z,4))continue;
   if(ground.greenAt(x,z)<.01)continue;
   let lo=Infinity,hi=-Infinity;
   for(const dx of [-3.5,0,3.5])for(const dz of [-3,0,3]){const h=ground.heightAt(x+dx,z+dz);lo=Math.min(lo,h);hi=Math.max(hi,h);}
   if(hi-lo>.9)continue;
   best={x,z,y:hi-.05};break;}}
 return best;}
function install(){
 const api=window.arcanoWaterV1226,ground=window.arcanoAnimeGround,CS=window.arcanoCasas;
 if(!api||!api.scene||!ground||!CS){setTimeout(install,300);return;}
 const spot=findSpot(ground);if(!spot){console.warn('[Casa do início] sem espaço plano disponível');return;}
 const W=CFG.w,D=CFG.d,rot=Math.atan2(-spot.x,-spot.z),cs=Math.cos(rot),sn=Math.sin(rot);
 const toWorld=(lx,lz)=>({x:spot.x+lx*cs+lz*sn,z:spot.z-lx*sn+lz*cs}),toLocal=(x,z)=>{const dx=x-spot.x,dz=z-spot.z;return {x:dx*cs-dz*sn,z:dx*sn+dz*cs};};
 const h=CS.build(CFG);h.name='Casa anime do início';
 h.position.set(spot.x,spot.y-.12,spot.z);h.rotation.y=rot;
 // base de pedra que desce até o chão mais baixo, patamar do pórtico e dois degraus
 const pm=(window.__vm&&window.__vm.mats&&window.__vm.mats.stone)||h.children.map(c=>c.material).find(m=>m&&/stone/i.test(m.name||''))||new T.MeshStandardMaterial({color:'#b9ab90',roughness:1});
 const pedra=(w,hh,d,x,y,z)=>{const g=new T.BoxGeometry(w,hh,d),uv=g.attributes.uv,F=[[d,hh],[d,hh],[w,d],[w,d],[w,hh],[w,hh]];for(let f=0;f<6;f++)for(let v=0;v<4;v++){const i=f*4+v;uv.setXY(i,uv.getX(i)*F[f][0]/1.8,uv.getY(i)*F[f][1]/1.8);}const m=new T.Mesh(g,pm);m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;m.name='Base de pedra da casa';h.add(m);return m;};
 pedra(W+.7,2.6,D+.7,0,-1.22,0);pedra(CFG.bayW+1.1,2.6,2.3,0,-.92,D/2+1.0);
 pedra(2.6,2.4,.5,0,-1.0,D/2+2.35);pedra(3.0,2.3,.5,0,-1.13,D/2+2.8);
 {const r=CFG.towerR,g=new T.CylinderGeometry(r+.42,r+.55,2.6,8),m=new T.Mesh(g,pm);m.position.set(-(W/2+.2),-1.24,D/2-.5);m.castShadow=m.receiveShadow=true;m.name='Base da torre';h.add(m);}
 h.userData.floor.step={x0:-(CFG.bayW/2+.4),x1:CFG.bayW/2+.4,z0:D/2-.3,z1:D/2+2.1};h.userData.floor.y=.38/.55;   // patamar do pórtico
 api.scene.add(h);h.updateMatrixWorld(true);window.arcanoAnimeHouse=h;h.userData.juntada=true;   // já vem numa malha por material
 (window.arcanoCasasJogo=window.arcanoCasasJogo||[]).push(h);
 (window.arcanoGroundOverrides=window.arcanoGroundOverrides||[]).push((x,z)=>{const l=toLocal(x,z);if(Math.abs(l.x)>1.5)return null;if(l.z>D/2+2.1&&l.z<=D/2+2.6)return spot.y-.12+.2;if(l.z>D/2+2.6&&l.z<=D/2+3.05)return spot.y-.12+.02;return null;});
 const O=window.arcanoObstacles;
 if(O)for(const k of h.userData.colliders){if(k.b){const w=toWorld(k.b[0],k.b[1]);O.addBox({x:w.x,z:w.z,hw:k.b[2],hd:k.b[3],rot:rot+(k.b[4]||0)});}else{const w=toWorld(k.c[0],k.c[1]);O.addCircle(w.x,w.z,k.c[2]);}}
 const dentro=(x,z,f)=>{const l=toLocal(x,z);return (Math.abs(l.x)<W/2+.5+f&&Math.abs(l.z)<D/2+.5+f)||(Math.abs(l.x)<CFG.bayW/2+.7+f&&l.z>0&&l.z<D/2+3.1+f)||Math.hypot(l.x+W/2+.2,l.z-D/2+.5)<CFG.towerR+.6+f;};
 (window.arcanoNoGrass=window.arcanoNoGrass||[]).push((x,z)=>dentro(x,z,.15));
 // plantas que nasceram em cima da casa somem
 const clear=()=>{for(const a of api.forestInstances||[]){if(!a||!a.obj||a.type==='grass')continue;const p=a.obj.position;if(dentro(p.x,p.z,a.type==='tree'||a.type==='pine'?3:.7)){if(a.fullScale&&a.fullScale.setScalar)a.fullScale.setScalar(.0001);if(a.obj.scale.x>.001){a.obj.scale.setScalar(.0001);a.obj.updateMatrixWorld(true);}}}};
 clear();setInterval(clear,3000);
 const zero=new T.Matrix4().makeScale(0,0,0),im=new T.Matrix4(),ip=new T.Vector3();
 const clearGrass=()=>{api.scene.traverse(o=>{if(!o.isInstancedMesh||!o.name||!o.name.startsWith('Tapete de grama')||o.userData.houseFar)return;let changed=false,near=false;
   for(let i=0;i<o.count;i++){o.getMatrixAt(i,im);ip.setFromMatrixPosition(im);if(Math.abs(ip.x-spot.x)>9||Math.abs(ip.z-spot.z)>9)continue;near=true;if(im.elements[0]!==0&&dentro(ip.x,ip.z,.1)){o.setMatrixAt(i,zero);changed=true;}}
   if(!near)o.userData.houseFar=true;if(changed)o.instanceMatrix.needsUpdate=true;});};
 clearGrass();setInterval(clearGrass,4000);
 // janelas acesas à noite
 const vid=new Set();h.traverse(o=>{for(const m of [].concat(o.material||[]))if(m&&m.emissive&&/glass|vidro/i.test((m.name||'')+(o.name||'')))vid.add(m);});for(const m of vid)m.userData.em0=m.emissive.clone();
 const quente=new T.Color('#ffbe62');setInterval(()=>{const sol=window.arcanoAnimeSky&&window.arcanoAnimeSky.material.uniforms.uSunDir.value,n=sol?Math.min(1,Math.max(0,(-sol.y+.02)/.2)):0;for(const m of vid){m.emissive.copy(m.userData.em0).lerp(quente,n);if(n>0)m.emissiveIntensity=.35+.75*n;}},500);
 h.userData.vidros=vid.size;
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',install);else install();
})();
