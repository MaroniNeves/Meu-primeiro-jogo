/* Câmera que não atravessa construções (site v96).
   Antes a câmera só conhecia os prédios da cidade e dois paredões (cidade-aurora.js, arcanoCameraCaixas). Muralha,
   portão, torres, castelo, escadas, túneis, porto e casas das vilas não contavam, e ela entrava neles.
   Agora:
   - as faces de verdade dessas construções entram num índice por quadrados de 4 m, montado aos poucos (sem travar);
   - do personagem até a câmera saem 5 raios (centro e 4 cantos), para nem a borda da tela cortar a parede;
   - parede no caminho: a câmera chega perto; se o lugar é apertado (beco, canto), ela também sobe e olha mais de cima,
     em vez de entrar no corpo do personagem; se ainda assim ficar colada nele, o corpo some até ela se afastar;
   - ela volta devagar quando o caminho abre.
   Salas vistas de cima (castelo, casa, masmorra, porto) têm câmera própria e ficam de fora: window.arcanoVistaDeCima.
   Abrir com ?camantiga=1 usa a colisão anterior, para comparar. */
(function(){
'use strict';
if(/[?&]camantiga=1/.test(location.search))return;
const T=window.THREE,CEL=4,RAIO=.24,MARGEM=.16,PERTO=2.4,PMAX=1.4;
const FORA=/interior|fachadas|detalhes|mob[íi]lia|partes m[óo]veis|Sala da casa|Lustre|grama|capim|flor|folha|Musgo|Arbusto|Moscas|Vaga-lume|contorno|Armadura|[áa]gua|Rio |do rio|Lago d|Lago g|afluente|C[ée]u|terreno|Terra |Base inferior|Est?rada|Pedrinhas|Gr[ãa]os|Areia|Gravetos|Peixe|Bichos|Mina|mina|Ru[íi]na|Rocha|Mural |Bandeira|tecido|toldo|lona|vidro|runa|c[íi]rculo|luz|Esfera|N[ée]voa|Personagem|NPC|Navio|sob a ilha|flutuante|[áa]rvores/;
const gr=new Map(),kc=(i,j)=>i*100003+j;
let V=new Float32Array(9*60000),nT=0,dono=new Uint16Array(60000),selo=new Uint32Array(60000),marca=0;
const malhas=[],visto=new WeakSet();
function tri(ax,ay,az,bx,by,bz,cx,cy,cz,id){
 // só faces com largura de parede: postes finos, cordas e enfeites não mexem com a câmera
 const e1x=bx-ax,e1y=by-ay,e1z=bz-az,e2x=cx-ax,e2y=cy-ay,e2z=cz-az;
 const nx=e1y*e2z-e1z*e2y,ny=e1z*e2x-e1x*e2z,nz=e1x*e2y-e1y*e2x,a2=Math.hypot(nx,ny,nz);
 const m=Math.max(Math.hypot(e1x,e1y,e1z),Math.hypot(e2x,e2y,e2z),Math.hypot(cx-bx,cy-by,cz-bz));
 if(!(m>.4)||a2/m<.22)return;
 const i0=Math.floor(Math.min(ax,bx,cx)/CEL),i1=Math.floor(Math.max(ax,bx,cx)/CEL),j0=Math.floor(Math.min(az,bz,cz)/CEL),j1=Math.floor(Math.max(az,bz,cz)/CEL);
 if((i1-i0+1)*(j1-j0+1)>900)return;
 if(nT===dono.length){const n=nT*2,v=new Float32Array(9*n),d=new Uint16Array(n),s=new Uint32Array(n);v.set(V);d.set(dono);s.set(selo);V=v;dono=d;selo=s;}
 V.set([ax,ay,az,e1x,e1y,e1z,e2x,e2y,e2z],nT*9);dono[nT]=id;
 for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){const k=kc(i,j);let L=gr.get(k);if(!L)gr.set(k,L=[]);L.push(nT);}
 nT++;
}
function serve(o){
 if(!o.isMesh||o.isSkinnedMesh||visto.has(o))return false;visto.add(o);
 const g=o.geometry,p=g&&g.attributes.position;if(!p||g.morphAttributes.position)return false;
 const ms=Array.isArray(o.material)?o.material:[o.material];
 if(ms.every(m=>!m||m.transparent||m.alphaTest>0||m.isShaderMaterial||m.visible===false))return false;
 for(let q=o;q;q=q.parent)if(FORA.test(q.name||'')||q.isSkinnedMesh||q.isBone)return false;
 if(o.isInstancedMesh){if(!g.boundingSphere)g.computeBoundingSphere();if(g.boundingSphere.radius<.8||o.count*p.count>400000)return false;}
 return malhas.length<65000;
}
// percorre as malhas em fatias de poucos milissegundos
const tmpM=new T.Matrix4(),A=new T.Vector3(),B=new T.Vector3(),C=new T.Vector3();
function* indexa(cena){
 const lista=[];cena.traverse(o=>{if(serve(o))lista.push(o);});
 for(const o of lista){
  const g=o.geometry,p=g.attributes.position,ix=g.index,n=ix?ix.count:p.count,id=malhas.push(o)-1;
  o.updateWorldMatrix(true,false);
  for(let c=0,nc=o.isInstancedMesh?o.count:1;c<nc;c++){
   const m=tmpM.clone();if(o.isInstancedMesh){o.getMatrixAt(c,m);m.premultiply(o.matrixWorld);}else m.copy(o.matrixWorld);
   for(let k=0;k+2<n;k+=3){
    A.fromBufferAttribute(p,ix?ix.getX(k):k).applyMatrix4(m);B.fromBufferAttribute(p,ix?ix.getX(k+1):k+1).applyMatrix4(m);C.fromBufferAttribute(p,ix?ix.getX(k+2):k+2).applyMatrix4(m);
    tri(A.x,A.y,A.z,B.x,B.y,B.z,C.x,C.y,C.z,id);
    if(k%1500===0)yield;
   }
   yield;
  }
 }
}
// prédios da cidade: as caixas que a cidade já calcula (12 faces cada)
function caixas(){
 for(const b of window.arcanoCameraCaixas){const id=malhas.push({caixa:b})-1;
  const q=(sx,sz)=>{const lx=sx*b.hw,lz=sz*b.hd;return [b.x+lx*b.c+lz*b.s,b.z-lx*b.s+lz*b.c];},P=[q(-1,-1),q(1,-1),q(1,1),q(-1,1)];
  const f=(a,ya,c,yc,d,yd)=>tri(a[0],ya,a[1],c[0],yc,c[1],d[0],yd,d[1],id);
  for(let i=0;i<4;i++){const a=P[i],c=P[(i+1)%4];f(a,b.y0,c,b.y0,c,b.y1);f(a,b.y0,c,b.y1,a,b.y1);}
  f(P[0],b.y1,P[1],b.y1,P[2],b.y1);f(P[0],b.y1,P[2],b.y1,P[3],b.y1);
 }
}
// caixa com o personagem dentro (cômodo) não conta: lá quem cuida é o arcanoCameraLimit
const dentro=(b,F)=>{const x=F.x-b.x,z=F.z-b.z;return Math.abs(x*b.c-z*b.s)<b.hw&&Math.abs(x*b.s+z*b.c)<b.hd&&F.y>b.y0&&F.y<b.y1;};
const aparece=o=>{for(let q=o;q;q=q.parent)if(!q.visible)return false;return true;};
// faces perto do trecho, juntadas uma vez por quadro
const perto=[];
function junta(F,L){
 perto.length=0;marca++;const vis=new Map();
 for(let i=Math.floor((F.x-L)/CEL);i<=Math.floor((F.x+L)/CEL);i++)for(let j=Math.floor((F.z-L)/CEL);j<=Math.floor((F.z+L)/CEL);j++){
  const l=gr.get(kc(i,j));if(!l)continue;
  for(const t of l){if(selo[t]===marca)continue;selo[t]=marca;
   const o=t*9,y=V[o+1],a=y+V[o+4],b=y+V[o+7];
   if(Math.max(y,a,b)<F.y-L||Math.min(y,a,b)>F.y+L)continue;
   const d=dono[t];let v=vis.get(d);if(v===undefined){const o2=malhas[d];v=o2.caixa?!dentro(o2.caixa,F):aparece(o2);vis.set(d,v);}
   if(v)perto.push(o);}}
}
// distância até a primeira face na direção (dx,dy,dz) unitária, no máximo L
function raio(F,dx,dy,dz,L){
 let r=L;
 for(let n=0;n<perto.length;n++){const o=perto[n];
  const e1x=V[o+3],e1y=V[o+4],e1z=V[o+5],e2x=V[o+6],e2y=V[o+7],e2z=V[o+8];
  const px=dy*e2z-dz*e2y,py=dz*e2x-dx*e2z,pz=dx*e2y-dy*e2x,det=e1x*px+e1y*py+e1z*pz;
  if(det>-1e-7&&det<1e-7)continue;const iv=1/det;
  const tx=F.x-V[o],ty=F.y-V[o+1],tz=F.z-V[o+2],u=(tx*px+ty*py+tz*pz)*iv;if(u<-1e-4||u>1.0001)continue;
  const qx=ty*e1z-tz*e1y,qy=tz*e1x-tx*e1z,qz=tx*e1y-ty*e1x,v=(dx*qx+dy*qy+dz*qz)*iv;if(v<-1e-4||u+v>1.0001)continue;
  const t=(e2x*qx+e2y*qy+e2z*qz)*iv;if(t>.2&&t<r)r=t;}   // o corpo tem 0,28 m: face mais perto que isso é pedra em que ele está encravado
 return r;
}
// caminho livre no rumo (hx,hz) com inclinação p; os cantos abrem até rad na ponta
function livre(F,hx,hz,p,L,rad){
 const c=Math.cos(p),s=Math.sin(p),dx=hx*c,dy=s,dz=hz*c;
 let r=raio(F,dx,dy,dz,L+MARGEM);
 const ux=-hx*s,uy=c,uz=-hz*s,sx=-hz,sz=hx,k=rad/L;
 for(let a=-1;a<=1;a+=2)for(let b=-1;b<=1;b+=2){
  const x=dx+(sx*a+ux*b)*k,y=dy+uy*b*k,z=dz+(sz*a+uz*b)*k,m=Math.hypot(x,y,z);
  r=Math.min(r,raio(F,x/m,y/m,z/m,(L+MARGEM)*m)/m);}
 return Math.max(.3,Math.min(L,r-MARGEM));
}
let lim=1e9,sobe=0,espera=0,tA=0,sumiu=false;
function corpo(g,d){
 if(!g||!g.root)return;
 if(!sumiu&&d<.8){sumiu=true;g.root.visible=false;}
 else if(sumiu&&d>.95){sumiu=false;g.root.visible=true;}
}
function colisao(F,Cp,g,limitada){
 const t=performance.now(),dt=Math.min(.1,(t-tA)/1000);if(t-tA>600){lim=1e9;sobe=0;espera=0;}tA=t;
 const cima=window.arcanoVistaDeCima;
 let dx=Cp.x-F.x,dy=Cp.y-F.y,dz=Cp.z-F.z;const L=Math.hypot(dx,dy,dz);
 if(L<.05){corpo(g,L);return false;}
 if(cima&&Object.values(cima).some(Boolean)){lim=L;sobe=0;corpo(g,9);return false;}
 const h=Math.hypot(dx,dz),p0=Math.asin(Math.max(-1,Math.min(1,dy/L)));
 let hx,hz;if(h>1e-3){hx=dx/h;hz=dz/h;}else{const a=g?g.camHeading:0;hx=-Math.sin(a);hz=-Math.cos(a);}
 junta(F,L+.6);
 const base=livre(F,hx,hz,p0,L,RAIO),M=Math.min(L,PERTO);
 // lugar apertado: procura a menor subida que dá espaço
 let alvoS=0;
 if(!limitada&&base<M+(sobe>.05?.35:0)&&base<L-.01){let melhor=base;
  for(let s=.15;p0+s<=PMAX;s+=.15){const d=livre(F,hx,hz,p0+s,L,RAIO);if(d>melhor+.12){melhor=d;alvoS=s;}if(d>=M)break;}}
 sobe+=(alvoS-sobe)*(1-Math.exp(-dt*(alvoS>sobe?7:3)));if(sobe<.002&&!alvoS)sobe=0;
 const p=p0+sobe,duro=sobe?livre(F,hx,hz,p,L,RAIO):base;
 // raios mais abertos avisam da parede antes: a aproximação começa suave
 const alvo=Math.min(duro,Math.max(livre(F,hx,hz,p,L,.7),duro*.75));
 if(lim>L)lim=L;
 if(alvo<lim){lim+=(alvo-lim)*(1-Math.exp(-dt*9));espera=.2;}
 else if(espera>0)espera-=dt;
 else lim+=(alvo-lim)*(1-Math.exp(-dt*3));
 if(lim>duro)lim=duro;              // nunca além da parede
 corpo(g,lim);
 if(!sobe&&lim>=L-1e-3)return false;
 const c=Math.cos(p);Cp.set(F.x+hx*c*lim,F.y+Math.sin(p)*lim,F.z+hz*c*lim);
 return true;
}
const est=window.arcanoCameraMalha={pronta:false,ms:0,get faces(){return nT;},get malhas(){return malhas.length;},facesPerto(x,z,r){const o=[];marca++;for(let i=Math.floor((x-r)/CEL);i<=Math.floor((x+r)/CEL);i++)for(let j=Math.floor((z-r)/CEL);j<=Math.floor((z+r)/CEL);j++)for(const t of gr.get(kc(i,j))||[]){if(selo[t]===marca)continue;selo[t]=marca;const k=t*9,a=V[k],b=V[k+1],c=V[k+2];o.push(a,b,c,a+V[k+3],b+V[k+4],c+V[k+5],a+V[k+6],b+V[k+7],c+V[k+8]);}return o;},get distancia(){return lim;},get subida(){return sobe;},livre:(F,D)=>{const L=Math.hypot(D.x-F.x,D.y-F.y,D.z-F.z);junta(F,L+.6);return raio(F,(D.x-F.x)/L,(D.y-F.y)/L,(D.z-F.z)/L,L)/L;}};
function roda(it,fim){
 // fatia proporcional ao tempo desde a última: ~12% do tempo em qualquer aparelho (em quadro lento, 4 ms nunca acabariam)
 let ant=performance.now();
 const passo=()=>{const t0=performance.now(),fatia=Math.max(4,Math.min(80,(t0-ant)*.12));let r;do{r=it.next();}while(!r.done&&performance.now()-t0<fatia);
  ant=performance.now();est.ms+=ant-t0;if(r.done)fim();else setTimeout(passo,8);};passo();
}
(function espera1(){
 const api=window.arcanoWaterV1226;
 if(!api||!window.arcanoCameraCaixas||!window.arcanoVilasProntas){setTimeout(espera1,500);return;}
 caixas();
 roda(indexa(api.scene),()=>{est.pronta=true;window.arcanoCameraColisao=colisao;
  console.info('[Câmera] '+nT+' faces de construções, '+Math.round(est.ms)+' ms');
  // o que terminar de montar depois (estátuas, porto) entra nas passadas seguintes
  let n=0;const mais=()=>{if(n++<6)setTimeout(()=>roda(indexa(api.scene),mais),5000);};mais();});
})();
})();
