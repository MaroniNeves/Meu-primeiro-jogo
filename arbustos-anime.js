/* Arbustos folha por folha, com galhos por dentro.
   window.arcanoBush.make({w,h,d,...}) devolve um grupo com:
   - núcleo escuro e arredondado (fecha o miolo, projeta sombra),
   - galhos marrons que sobem do chão e se ramificam (aparecem entre as folhas),
   - centenas de folhas pintadas (cartões com nervura e contorno), cor variando com a altura,
     mais densas na casca e algumas pelo interior.
   O material se chama "bush leaf", então o vento das folhas do jogo também faz balançar. */
(function(){
'use strict';
const T=window.THREE;
if(!T)return;
let seed=9001;const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};

const leafTex=(()=>{
 const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');g.translate(64,64);
 const shape=()=>{g.beginPath();g.moveTo(0,-60);g.bezierCurveTo(38,-36,36,30,0,60);g.bezierCurveTo(-36,30,-38,-36,0,-60);g.closePath();};
 const gr=g.createLinearGradient(0,-60,0,60);gr.addColorStop(0,'#b4e46a');gr.addColorStop(.5,'#74c04a');gr.addColorStop(1,'#3d8f3c');
 shape();g.fillStyle=gr;g.fill();
 g.save();shape();g.clip();
 g.strokeStyle='rgba(20,70,30,.55)';g.lineWidth=3.2;g.beginPath();g.moveTo(0,-58);g.lineTo(0,58);g.stroke();
 g.lineWidth=2;for(let i=-4;i<=4;i++){const y=i*12;g.beginPath();g.moveTo(0,y);g.lineTo(26,y-14);g.moveTo(0,y);g.lineTo(-26,y-14);g.stroke();}
 g.fillStyle='rgba(255,255,210,.22)';g.beginPath();g.ellipse(-12,-22,9,24,.25,0,6.3);g.fill();
 g.restore();
 shape();g.lineWidth=4;g.strokeStyle='rgba(18,54,26,.9)';g.stroke();
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;
})();
const leafMat=new T.MeshStandardMaterial({map:leafTex,alphaTest:.5,side:T.DoubleSide,vertexColors:true,roughness:1,name:'bush leaf'});if(window.arcanoPaintLeaf)window.arcanoPaintLeaf(leafMat);
const coreMat=new T.MeshStandardMaterial({color:'#2a5a2e',roughness:1,name:'bush core'});
const twigMat=new T.MeshStandardMaterial({color:'#5a3c24',roughness:1,name:'bush twig'});

// miolo com folhagem pintada (sem manchas lisas entre as folhas)
let MIOLO=null;function miolo(){if(MIOLO)return MIOLO;const S=256,c=document.createElement('canvas');c.width=c.height=S;const g=c.getContext('2d');g.fillStyle='#1f5230';g.fillRect(0,0,S,S);
 for(let i=0;i<520;i++){const x=rnd()*S,y=rnd()*S,r=11+rnd()*13,a=rnd()*6.283,l=20+i/520*22+rnd()*7;for(const ox of [-S,0,S])for(const oy of [-S,0,S]){const X=x+ox,Y=y+oy;if(X<-26||Y<-26||X>S+26||Y>S+26)continue;g.save();g.translate(X,Y);g.rotate(a);g.fillStyle=`hsl(${112+rnd()*18},48%,${l}%)`;g.beginPath();g.moveTo(0,-r);g.quadraticCurveTo(r*.7,0,0,r);g.quadraticCurveTo(-r*.7,0,0,-r);g.fill();g.strokeStyle='rgba(8,40,20,.5)';g.lineWidth=1.4;g.stroke();g.beginPath();g.moveTo(0,-r);g.lineTo(0,r);g.stroke();g.restore();}}
 const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return MIOLO=new T.MeshStandardMaterial({color:'#ffffff',map:t,roughness:1,name:'bush core'});}
function hsl2rgb(h,s,l){const a=s*Math.min(l,1-l),f=n=>{const k=(n+h/30)%12;return l-a*Math.max(-1,Math.min(k-3,9-k,1));};return [f(0),f(8),f(4)];}

// Galhos: hastes que sobem do chão e se abrem; juntadas numa malha só.
function branchGeometry(w,h,d,count){
 const P=[],N=[];
 const add=(ax,ay,az,bx,by,bz,r)=>{
  const dir=new T.Vector3(bx-ax,by-ay,bz-az),len=dir.length();if(len<.01)return;
  const g=new T.CylinderGeometry(r*.6,r,len,5,1,true).toNonIndexed();
  const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),dir.clone().normalize());
  const m=new T.Matrix4().compose(new T.Vector3((ax+bx)/2,(ay+by)/2,(az+bz)/2),q,new T.Vector3(1,1,1));g.applyMatrix4(m);
  P.push(...g.attributes.position.array);N.push(...g.attributes.normal.array);g.dispose();};
 for(let i=0;i<count;i++){
  const bx=(rnd()-.5)*w*.55,bz=(rnd()-.5)*d*.55;
  const cl=(v,m)=>Math.max(-m,Math.min(m,v));
  const mx=cl(bx+(rnd()-.5)*w*.4,w*.3),my=h*(.3+rnd()*.22),mz=cl(bz+(rnd()-.5)*d*.4,d*.3);
  add(bx,0,bz,mx,my,mz,.05);
  for(let k=0;k<3;k++){const ex=cl(mx+(rnd()-.5)*w*.5,w*.36),ey=Math.min(h*.74,my+h*(.14+rnd()*.26)),ez=cl(mz+(rnd()-.5)*d*.5,d*.36);add(mx,my,mz,ex,ey,ez,.028);
   if(rnd()<.6)add((mx+ex)/2,(my+ey)/2,(mz+ez)/2,cl(ex+(rnd()-.5)*.35,w*.4),Math.min(h*.8,ey+rnd()*.15),cl(ez+(rnd()-.5)*.35,d*.4),.016);}
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));return g;
}

/* opts: w,h,d (caixa do arbusto), leaf (tamanho da folha), density (folhas por m²), hue (matiz médio),
   round (0..1 arredondamento das quinas), branches (quantidade). */
function make(o){
 o=o||{};const w=o.w||1,h=o.h||1,d=o.d||1,leaf=o.leaf||.2,dens=o.density||95,hue=o.hue||108,rd=o.round==null?.55:o.round,nb=o.branches||Math.max(8,Math.round(w*d*7+8));
 if(o.seed)seed=o.seed>>>0;
 const g=new T.Group();g.name='Arbusto';
 // núcleo: caixa arredondada (esfera achatada + caixa) que fecha o miolo
 // v108: o arbusto é um conjunto de tufos redondos encostados (antes era uma caixa: as faces lisas apareciam entre as folhas)
 const LB=[],lz=d>=w,comp=Math.max(w,d),larg=Math.min(w,d),nl=Math.max(1,Math.round(comp/(larg*.62)));
 for(let i=0;i<nl;i++){const t=nl===1?0:(i/(nl-1)-.5)*(comp-larg*.94),k=.9+rnd()*.2,o2=(rnd()-.5)*larg*.12,ry=h*.5*(.94+rnd()*.14);LB.push([lz?o2:t,ry*.96,lz?t:o2,larg*.5*k,ry,larg*.5*(.92+rnd()*.2)]);
  if(nl>1||larg>.8){const u=t+(rnd()-.5)*larg*.5,v=(rnd()-.5)*larg*.34,r=larg*(.24+rnd()*.1);LB.push([lz?v:u,h*(.66+rnd()*.12),lz?u:v,r,r*.95,r]);}}
 const dentro=(x,y,z,k,f)=>{for(let j=0;j<LB.length;j++){if(j===k)continue;const q=LB[j],a=(x-q[0])/q[3],b=(y-q[1])/q[4],c=(z-q[2])/q[5];if(a*a+b*b+c*c<f)return true;}return false;};
 {const P=[],Nn=[],U=[],ic=new T.IcosahedronGeometry(1,2),q=ic.attributes.position,e=new T.Vector3();for(const L of LB)for(let i=0;i<q.count;i++){const x=q.getX(i),y=q.getY(i),z=q.getZ(i),b=1+.05*Math.sin(x*7+L[0]*9)+.05*Math.sin(z*8+y*6+L[2]*5);P.push(L[0]+x*L[3]*.84*b,Math.max(.01,L[1]+y*L[4]*.86*b),L[2]+z*L[5]*.84*b);e.set(x/L[3],y/L[4],z/L[5]).normalize();Nn.push(e.x,e.y,e.z);const X=P[P.length-3],Y=P[P.length-2],Z=P[P.length-1];Math.abs(e.x)>Math.max(Math.abs(e.y),Math.abs(e.z))?U.push(Z*1.6,Y*1.6):Math.abs(e.y)>Math.abs(e.z)?U.push(X*1.6,Z*1.6):U.push(X*1.6,Y*1.6);}
  const cg=new T.BufferGeometry();cg.setAttribute('position',new T.Float32BufferAttribute(P,3));cg.setAttribute('normal',new T.Float32BufferAttribute(Nn,3));cg.setAttribute('uv',new T.Float32BufferAttribute(U,2));const core=new T.Mesh(cg,miolo());core.castShadow=true;core.receiveShadow=true;core.name='Arbusto miolo';g.add(core);}
 {const tw=new T.Mesh(branchGeometry(w*.55,h*.5,d*.8,Math.min(6,nb)),twigMat);g.add(tw);}
 // folhas
 const area={px:d*h,pz:w*h,top:w*d},tot=2*area.px+2*area.pz+area.top,lite=/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent)||innerWidth<700,n=Math.max(40,Math.round(tot*dens*(o.mult||1)*(lite?.62:1)));
 const P=new Float32Array(n*12),U=new Float32Array(n*8),C=new Float32Array(n*12),I=new Uint32Array(n*6);
 let areaT=0;for(const L of LB){L[6]=L[3]*L[4]+L[4]*L[5]+L[3]*L[5];areaT+=L[6];}
 const nrm=new T.Vector3(),t1=new T.Vector3(),t2=new T.Vector3(),pt=new T.Vector3(),tmp=new T.Vector3();
 for(let i=0;i<n;i++){
  // ponto na casca de um tufo (que não esteja dentro de outro); algumas folhas mais para dentro
  let ok=false,L=null,sink=0;for(let tr=0;tr<9&&!ok;tr++){let r=rnd()*areaT,k=0;while(k<LB.length-1&&r>LB[k][6]){r-=LB[k][6];k++;}L=LB[k];const u=rnd()*1.86-.86,a=rnd()*6.283,s2=Math.sqrt(Math.max(0,1-u*u));sink=Math.pow(rnd(),2)*.2;const e=1.0-sink+(rnd()<.08?.08:0);
   nrm.set(Math.cos(a)*s2,u,Math.sin(a)*s2);pt.set(L[0]+nrm.x*L[3]*e,L[1]+nrm.y*L[4]*e,L[2]+nrm.z*L[5]*e);ok=pt.y>.03&&!dentro(pt.x,pt.y,pt.z,k,.8);}
  sink*=.4;nrm.set(nrm.x/L[3],nrm.y/L[4],nrm.z/L[5]).normalize();nrm.x+=(rnd()-.5)*.75;nrm.y+=(rnd()-.35)*.75;nrm.z+=(rnd()-.5)*.75;nrm.normalize();
  if(pt.y<.05)pt.y=.05+rnd()*.15;
  // folha: eixo comprido t2 (para cima, caindo um pouco), largura t1
  t1.set(rnd()-.5,rnd()-.5,rnd()-.5).cross(nrm).normalize();t2.copy(nrm).cross(t1).normalize();
  if(t2.y<0)t2.negate();tmp.copy(t2).multiplyScalar(-.25*rnd());
  const s=leaf*(.72+rnd()*.7),lw=s*.6,ll=s;
  const cx=pt.x,cy=pt.y,cz=pt.z,v=i*12;
  const px=[[-lw/2,0],[lw/2,0],[lw/2,ll],[-lw/2,ll]];
  for(let k=0;k<4;k++){const ax=px[k][0],ay=px[k][1];P[v+k*3]=cx+t1.x*ax+t2.x*ay;P[v+k*3+1]=cy+t1.y*ax+t2.y*ay;P[v+k*3+2]=cz+t1.z*ax+t2.z*ay;}
  U.set([0,0,1,0,1,1,0,1],i*8);
  const hh=cy/h,l=.2+.2*hh+rnd()*.12+(sink<.06?.04:0),col=hsl2rgb(hue+(rnd()-.5)*26+(rnd()<.08?-24:0),.5+rnd()*.2,l);
  for(let k=0;k<4;k++){C[v+k*3]=col[0];C[v+k*3+1]=col[1];C[v+k*3+2]=col[2];}
  I.set([i*4,i*4+1,i*4+2,i*4,i*4+2,i*4+3],i*6);
 }
 const lg=new T.BufferGeometry();lg.setAttribute('position',new T.BufferAttribute(P,3));lg.setAttribute('uv',new T.BufferAttribute(U,2));lg.setAttribute('color',new T.BufferAttribute(C,3));lg.setIndex(new T.BufferAttribute(I,1));lg.computeVertexNormals();
 // normais "de arbusto": apontam para fora do centro (sombreamento redondo em vez de cartões soltos)
 {const nn=lg.attributes.normal,pp=lg.attributes.position,cen=new T.Vector3(0,h*.45,0);for(let i=0;i<pp.count;i++){tmp.set(pp.getX(i),pp.getY(i),pp.getZ(i)).sub(cen);tmp.x/=w;tmp.y/=h;tmp.z/=d;tmp.normalize();nn.setXYZ(i,tmp.x,tmp.y*.8+.2,tmp.z);}}
 const lm=new T.Mesh(lg,leafMat);lm.name='Arbusto folhas';lm.castShadow=false;lm.receiveShadow=true;lm.frustumCulled=true;g.add(lm);
 return g;
}
window.arcanoBush={make,leafMat};
})();
