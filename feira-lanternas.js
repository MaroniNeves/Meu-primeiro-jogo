/* Lanternas, feira, cerca de paus e telescópio (site v109). Acrescenta peças a window.arcanoObjetos:
   - lanterna(): {ferro,ouro,vidro} — lanterna sextavada de ferro batido: base torneada, montantes, travessas, telhadinho de
     duas águas curvas com chaminé, pinha dourada e argola; vidro com chama pintada (matLanterna, acende à noite).
     Origem no meio do vidro; escala 1: pé em y=-.335, argola em y=.60, 54 cm de largura no telhado.
   - tenda()/toldo(): lona com espessura, barriga entre os caibros e babado recortado em volta.
   - feira: frutas, legumes, pães e queijos leves (80–300 triângulos cada), todos no atlas pintado de objetos-detalhados.js.
   - cerca: poste com amarração de corda e vara roliça (as mesmas das cercas da estrada, tesouros.js).
   - telescopio(p,{tripe}): refrator de latão e nogueira em forquilha, com buscador, focalizador e pedestal de mármore. */
(function(){
'use strict';
const T=window.THREE,O=window.arcanoObjetos;if(!T||!O)return;
const PI=Math.PI,TAU=PI*2,{cel,tubo,torno,C}=O;
// junta geometrias (posição, normal, uv) sem índice; plano=true recalcula as normais por face (cantos vivos)
function junta(L,plano){let n=0;L=L.map(g=>g.index?g.toNonIndexed():g);for(const g of L){if(plano||!g.attributes.normal)g.computeVertexNormals();n+=g.attributes.position.count;}
 const P=new Float32Array(n*3),N=new Float32Array(n*3),U=new Float32Array(n*2);let o=0;for(const g of L){const c=g.attributes.position.count;P.set(g.attributes.position.array,o*3);N.set(g.attributes.normal.array,o*3);if(g.attributes.uv)U.set(g.attributes.uv.array,o*2);o+=c;}
 const r=new T.BufferGeometry();r.setAttribute('position',new T.BufferAttribute(P,3));r.setAttribute('normal',new T.BufferAttribute(N,3));r.setAttribute('uv',new T.BufferAttribute(U,2));return r;}
const em=(g,x,y,z,rx,ry,rz)=>{if(rx)g.rotateX(rx);if(rz)g.rotateZ(rz);if(ry)g.rotateY(ry);return g.translate(x||0,y||0,z||0);};

/* ---------- lanterna ---------- */
let LT=null,ML=null;
const RB=.15,RT=.205,HV=.42,hx=(k,r)=>{const a=k/6*TAU;return [Math.sin(a)*r,Math.cos(a)*r];};
function lanterna(){if(LT)return LT;
 const fe=[],barra=(a,b,r)=>{const d=new T.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]),l=d.length(),g=new T.CylinderGeometry(r,r,l,4,1,true);g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.normalize()));fe.push(g.translate((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2));};
 const rm=y=>RB+(RT-RB)*(y/HV+.5)+.004;
 for(let k=0;k<6;k++){const [x0,z0]=hx(k,RB+.006),[x1,z1]=hx(k,RT+.006);barra([x0,-HV/2,z0],[x1,HV/2,z1],.013);
  const [a0,b0]=hx(k,rm(.09)),[a1,b1]=hx(k+1,rm(.09));barra([a0,.09,b0],[a1,.09,b1],.007);
  const [p,q]=hx(k,.27);fe.push(em(new T.ConeGeometry(.013,.05,4,1,true).rotateX(PI),p,.185,q));}
 fe.push(torno([[0,-.335],[.045,-.33],[.05,-.3],[.1,-.285],[.125,-.255],[.185,-.24],[.185,-.212],[0,-.212]],6));
 fe.push(torno([[.19,.205],[.285,.19],[.292,.214],[.215,.258],[.135,.325],[.098,.365],[.098,.405],[.135,.412],[.12,.437],[.055,.475],[0,.482]],6));
 const ou=[torno([[.108,.366],[.114,.374],[.108,.383]],6),torno([[0,.47],[.03,.48],[.02,.495],[.037,.52],[.02,.545],[0,.552]],8),new T.TorusGeometry(.03,.007,3,8).translate(0,.578,0),torno([[0,-.372],[.02,-.36],[.026,-.345],[.012,-.33]],6)];
 const v=[];for(let k=0;k<6;k++){const g=new T.PlaneGeometry(1,1),p=g.attributes.position,[a,b]=hx(k,RB),[c,d]=hx(k+1,RB),[e,f]=hx(k,RT),[h,i]=hx(k+1,RT);p.setXYZ(0,e,HV/2,f);p.setXYZ(1,h,HV/2,i);p.setXYZ(2,a,-HV/2,b);p.setXYZ(3,c,-HV/2,d);v.push(g);}
 return LT={ferro:junta(fe,true),ouro:junta(ou),vidro:junta(v,true),pe:.335,topo:.605};}
function matLanterna(){if(ML)return ML;const c=document.createElement('canvas');c.width=128;c.height=192;const g=c.getContext('2d'),W=128,H=192;
 let q=g.createLinearGradient(0,0,0,H);q.addColorStop(0,'#b8621c');q.addColorStop(.3,'#eaa040');q.addColorStop(.65,'#ffd27c');q.addColorStop(1,'#d98a34');g.fillStyle=q;g.fillRect(0,0,W,H);
 q=g.createRadialGradient(W/2,H*.62,4,W/2,H*.62,W*.72);q.addColorStop(0,'rgba(255,250,214,1)');q.addColorStop(.35,'rgba(255,226,142,.85)');q.addColorStop(1,'rgba(255,170,70,0)');g.fillStyle=q;g.fillRect(0,0,W,H);
 // vela e chama
 g.fillStyle='#fff0cc';g.fillRect(W/2-13,H*.76,26,H*.24);g.fillStyle='#e8c78c';g.fillRect(W/2+5,H*.76,8,H*.24);g.beginPath();g.fillStyle='#fff8e4';g.ellipse(W/2,H*.76,13,4,0,0,7);g.fill();g.fillStyle='#5a3010';g.fillRect(W/2-1.5,H*.71,3,10);
 const ch=(w,h,k)=>{g.fillStyle=k;g.beginPath();g.moveTo(W/2,H*.73-h);g.bezierCurveTo(W/2+w*.3,H*.73-h*.6,W/2+w,H*.73-h*.35,W/2+w*.55,H*.73-2);g.quadraticCurveTo(W/2,H*.73+6,W/2-w*.55,H*.73-2);g.bezierCurveTo(W/2-w,H*.73-h*.35,W/2-w*.2,H*.73-h*.6,W/2,H*.73-h);g.fill();};
 ch(25,72,'#ff9a2a');ch(18,56,'#ffd84a');ch(10,34,'#fffbe0');
 // vidro soprado: riscos claros e cantos escuros
 g.strokeStyle='rgba(255,255,255,.28)';g.lineWidth=3;for(const [x,y,l] of [[18,24,60],[27,20,34],[106,96,46]]){g.beginPath();g.moveTo(x,y);g.lineTo(x-6,y+l);g.stroke();}
 for(const [x0,x1] of [[0,16],[W,W-16]]){q=g.createLinearGradient(x0,0,x1,0);q.addColorStop(0,'rgba(110,46,8,.6)');q.addColorStop(1,'rgba(110,46,8,0)');g.fillStyle=q;g.fillRect(0,0,W,H);}
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;
 ML=new T.MeshStandardMaterial({name:'vidro de lanterna',map:t,emissive:new T.Color('#ffffff'),emissiveMap:t,emissiveIntensity:.35,roughness:.4});ML.userData.noite=[.35,.85];
 setInterval(()=>{const s=window.arcanoAnimeSky&&window.arcanoAnimeSky.material.uniforms.uSunDir.value,n=s?Math.min(1,Math.max(0,(-s.y+.1)/.24)):0;ML.color.setScalar(1-.55*n);ML.emissiveIntensity=.35+.85*n;},1000);return ML;}
// numa malha comum (mergeInto junta depois): mf ferro, mo dourado
function poeLanterna(p,x,y,z,s,mf,mo,ry){const L=lanterna();for(const [k,m] of [['ferro',mf||O.mat('ferro')],['ouro',mo||O.mat('latao')],['vidro',matLanterna()]]){const o=new T.Mesh(L[k],m);o.position.set(x,y,z);o.rotation.y=ry||0;o.scale.setScalar(s||1);p.add(o);}}

/* ---------- lona: retalhos com espessura ---------- */
function Lona(){const P=[],U=[],K=[],F=.2;   // F: largura da faixa (textura: 8 faixas por unidade)
 const q=(a,b,c,d,f)=>{for(const [v,w] of [[a,b,c],[a,c,d]].flatMap(t=>t.map(p=>[p,f])))P.push(v[0],v[1],v[2]),U.push(v[3]/(F*8),v[4]==null?.5:v[4]),K.push(w);};
 return {q,
  // superfície f(u,v)→[x,y,z,faixa] com a face de baixo 3 cm para dentro
  folha(f,nu,nv,baixo){for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){const a=f(i/nu,j/nv),b=f((i+1)/nu,j/nv),c=f((i+1)/nu,(j+1)/nv),d=f(i/nu,(j+1)/nv);q(a,b,c,d,1);if(baixo){const e=v=>[v[0],v[1]-baixo,v[2],v[3]];q(e(d),e(c),e(b),e(a),.62);}}},
  // babado recortado de a até b, caindo h, com 2,4 cm de espessura para o lado n
  babado(a,b,h,n,fa){const L=Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]),m=Math.max(2,Math.round(L/F)),S=3,e=.024;
   for(let i=0;i<m;i++)for(let k=0;k<S;k++){const pt=t=>{const u=(i+t)/m;return [a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u,a[2]+(b[2]-a[2])*u,(fa||0)+(i+.02+.96*t)*F];},cai=t=>h*(.58+.42*Math.sin(PI*(.04+.92*t)));
    const t0=k/S,t1=(k+1)/S,p=pt(t0),r=pt(t1),d=(v,y,o)=>[v[0]+n[0]*o,v[1]-y,v[2]+n[1]*o,v[3]],w=.35;
    const y0=cai(t0),y1=cai(t1);q(d(p,0,e),d(r,0,e),d(r,y1,e*(1+w)),d(p,y0,e*(1+w)),.94);q(d(r,0,0),d(p,0,0),d(p,y0,e*w),d(r,y1,e*w),.6);q(d(p,y0,e*(1+w)),d(r,y1,e*(1+w)),d(r,y1,e*w),d(p,y0,e*w),.8);}},
  geo(){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.computeVertexNormals();return {geo:g,k:K};}};}
// tenda de duas águas: cumeeira em x a y=yc, beirais em z=±hd a y=yb; empenas fechadas em x=±ex
function tenda(w,hd,yc,yb,ex){const L=Lona(),bar=(u,v)=>-.05*Math.sin(PI*v)-.022*Math.pow(Math.sin(u*PI*3),2)*Math.sin(PI*Math.min(1,v*1.15));
 for(const s of [1,-1])L.folha((u,v)=>{const x=(u-.5)*w*s;return [x,yc+(yb-yc)*v+bar(u,v),s*hd*v,x+w/2];},9,4,.03);
 for(const s of [1,-1]){L.babado([-w/2*s,yb+.012,s*hd],[w/2*s,yb+.012,s*hd],.21,[0,s]);
  for(const e of [1,-1]){const A=[s*w/2,yb+.012,s*e*hd],B=[s*w/2,yc+.012,0];e>0?L.babado(A,B,.13,[s,0]):L.babado(B,A,.13,[s,0]);
   // empena
   const g=[s*ex,yc-.035,0,0],h=[s*ex,yb+.05,e*(hd-.2),.7],i=[s*ex,yb+.05,0,0];(e*s>0)?L.q(i,h,g,g,.84):L.q(g,h,i,i,.84);}}
 const c=[-w/2,yc+.03,0],d=[w/2,yc+.03,0];L.q([c[0],c[1]-.045,.06,0],[d[0],d[1]-.045,.06,w],[...d,w],[...c,0],1.06);L.q([...c,0],[...d,w],[d[0],d[1]-.045,-.06,w],[c[0],c[1]-.045,-.06,0],1.06);return L.geo();}
// toldo de parede: sai de (y=0,z=0) e desce até (y=-cai,z=prof), com laterais fechadas
function toldo(w,prof,cai){const L=Lona();L.folha((u,v)=>[(u-.5)*w,-cai*v-.035*Math.sin(PI*v),prof*v,u*w],Math.max(3,Math.round(w/.45)),3,.03);
 L.babado([-w/2,-cai+.012,prof],[w/2,-cai+.012,prof],.2,[0,1]);
 for(const s of [1,-1]){const x=s*(w/2-.012),A=[x,-.02,0,0],B=[x,-cai-.02,prof,prof],D=[x,-cai-.02,0,0];s>0?L.q(D,B,A,A,.86):L.q(A,B,D,D,.86);const a=[s*w/2,-cai+.012,.02],b=[s*w/2,-cai+.012,prof];s>0?L.babado(b,a,.2,[1,0]):L.babado(a,b,.2,[-1,0]);}
 return L.geo();}

/* ---------- frutas e legumes leves ---------- */
const GE=new Map(),bo=(r,w,h)=>new T.SphereGeometry(r,w,h),lt=(p,s,n)=>torno(p.map(q=>[q[0]*s,q[1]*s]),n),cabo=(y,h,r)=>cel(tubo([[0,y,0],[h*.12,y+h*.6,0],[h*.35,y+h,0]],r||.004,3),C.tronco);
const folhinha=(y,L,a)=>{const g=new T.PlaneGeometry(L*.5,L,1,2),p=g.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,-Math.pow(p.getY(i)/L,2)*L*.4);for(const i of [0,1,4,5])p.setX(i,p.getX(i)*.12);g.translate(0,L/2,0);g.rotateX(1.15);g.rotateY(a);g.translate(0,y,0);return cel(g,C.verde);};
const GEO={   // cada peça assenta em y=0
 maca:()=>[cel(em(lt([[0,-.03],[.015,-.034],[.037,-.012],[.041,.01],[.028,.034],[.008,.032],[0,.024]],1.45,9),0,.049),C.maca),cabo(.082,.034)],
 macaV:()=>[cel(em(lt([[0,-.03],[.015,-.034],[.037,-.012],[.041,.01],[.028,.034],[.008,.032],[0,.024]],1.45,9),0,.049),C.uvaV),cabo(.082,.034)],
 laranja:()=>[cel(em(bo(.054,9,6),0,.052),C.laranja),cel(em(new T.ConeGeometry(.011,.008,5),0,.107),C.caule)],
 pessego:()=>[cel(em(bo(.052,9,6),0,.05),C.pessego),folhinha(.098,.07,.6)],
 limao:()=>[cel(em(lt([[0,-.043],[.007,-.039],[.022,-.026],[.029,0],[.022,.026],[.007,.039],[0,.043]],1.4,8),0,.04,0,0,0,PI/2),C.limao)],
 pera:()=>[cel(em(lt([[0,-.036],[.022,-.036],[.038,-.014],[.034,.008],[.02,.034],[.013,.052],[0,.062]],1.4,9),0,.05),C.pera),cabo(.13,.04)],
 tomate:()=>{const g=bo(.056,10,6);g.scale(1,.8,1);const p=[cel(em(g,0,.045),C.tomate)];for(let i=0;i<5;i++){const f=new T.ConeGeometry(.009,.04,3);f.rotateX(PI/2);f.translate(0,.09,.02);f.rotateY(i/5*TAU);p.push(cel(f,C.verde));}return p;},
 berinjela:()=>[cel(em(lt([[0,-.1],[.03,-.095],[.045,-.06],[.038,0],[.022,.06],[.014,.085],[0,.09]],1.1,9),0,.05,0,0,0,1.45),55),cel(em(lt([[.026,.05],[.02,.085],[.008,.1],[.007,.125],[0,.125]],1.15,6),0,.05,0,0,0,1.45),C.verde)],
 cenoura:()=>{const p=[];for(let i=0;i<4;i++)p.push(cel(em(lt([[0,-.15],[.01,-.12],[.02,-.03],[.026,.05],[.02,.07],[0,.072]],1,7),(i-1.5)*.044,.026+(i%2)*.018,0,PI/2,(i-1.5)*.07),C.cenoura));for(let i=0;i<6;i++){const f=folhinha(0,.17,0);f.rotateX(.25+(i%3)*.12);f.rotateY(PI+(i-2.5)*.22);f.translate((i-2.5)*.024,.045,-.06);p.push(f);}return p;},
 banana:()=>{const p=[];for(let i=0;i<5;i++){const P=[];for(let k=0;k<6;k++){const a=(k/5-.42)*1.75;P.push([Math.sin(a)*.14,(1-Math.cos(a))*.14,0]);}const g=tubo(P,[.006,.02,.026,.026,.019,.006],6);g.rotateX((i-2)*.2);g.translate(0,.026,(i-2)*.034);p.push(cel(g,C.banana));}p.push(cel(em(new T.CylinderGeometry(.014,.018,.05,5),.125,.09,0,0,0,-.9),C.tronco));return p;},
 cachoB:()=>{const p=[];for(let n=0;n<3;n++)for(let i=0;i<7;i++){const P=[];for(let k=0;k<5;k++){const a=k/4*1.5;P.push([.035+Math.sin(a)*.11,-(1-Math.cos(a))*.02+k*.032,0]);}const g=tubo(P,[.007,.02,.022,.017,.005],5);g.rotateY(i/7*TAU+n*.45);g.translate(0,-n*.125,0);p.push(cel(g,C.banana));}p.push(cel(em(new T.CylinderGeometry(.018,.022,.5,5),0,-.05),C.caule));return p;},
 uva:()=>cacho(C.uva),uvaV:()=>cacho(C.uvaV),
 melancia:()=>{const g=bo(.15,14,9);g.scale(1,.9,1.25);return [cel(em(g,0,.13),53),cel(em(new T.CylinderGeometry(.006,.01,.05,4),0,.14,-.2,1.2),C.tronco)];},
 fatia:()=>{const g=new T.CylinderGeometry(.15,.15,.05,12,1,false,0,PI);const c=cel(em(new T.CylinderGeometry(.15,.15,.05,12,1,true,0,PI),0,.0),53),d=[];for(const s of [1,-1]){const q=new T.CircleGeometry(.15,12,0,PI);if(s<0)q.rotateY(PI);q.translate(0,0,s*.025);d.push(cel(q,56));}g.dispose();c.rotateX(PI/2);c.rotateZ(PI/2);return [c,...d].map(q=>q.rotateZ(PI).translate(0,.15,0));},
 abobora:()=>{const g=bo(.16,20,8),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),r=Math.hypot(x,z),k=.9+.13*Math.abs(Math.sin(Math.atan2(z,x)*5)),c=1-.25*Math.exp(-r*r/.004);p.setXYZ(i,x*k,y*.72*c,z*k);}g.computeVertexNormals();return [cel(em(g,0,.112),54),cel(tubo([[0,.19,0],[.008,.23,0],[.035,.262,.01]],[.024,.015,.018],5),C.caule)];},
 repolho:()=>{const p=[cel(em(bo(.088,10,7),0,.092),C.uvaV)];for(let j=0;j<2;j++)for(let i=0;i<5;i++){   // folhas em concha, abraçando o miolo e virando na ponta
   const g=new T.PlaneGeometry(1,1,3,3),q=g.attributes.position,u=g.attributes.uv;for(let k=0;k<q.count;k++){const a=q.getX(k),v=q.getY(k)+.5,r=(.095+j*.02)*(1+.35*j*Math.max(0,v-.6)),t=.15+v*(1.75-j*.35),w=(1.25-.35*v)*(j?1.05:1),on=.007*Math.cos(a*TAU*2)*v;q.setXYZ(k,Math.sin(a*w)*r*Math.sin(t),.1-Math.cos(t)*(r*.95)+on,Math.cos(a*w)*r*Math.sin(t));}
   const b=g.clone();b.index.array.reverse();for(const h of [g,b]){h.computeVertexNormals();h.rotateY(i/5*TAU+j*.6);p.push(cel(h,j?C.verde:C.ervilha));}}return p;},
 pao:()=>{const g=bo(.1,11,7);g.scale(1,.66,1);return [cel(em(g,0,.055),C.paoR)];},
 baguete:()=>{const g=bo(1,7,8);g.scale(.045,.22,.04);return [cel(em(g,0,.038,0,0,0,PI/2),C.baguete)];},
 croissant:()=>{const P=[],R=[];for(let i=0;i<=10;i++){const t=i/10,a=(t-.5)*3.2;P.push([Math.sin(a)*.075,0,Math.cos(a)*.075-.03]);R.push(.006+.042*Math.sin(t*PI)*(i%2?1.1:.94));}return [cel(em(tubo(P,R,6),0,.036),C.croissant)];},
 queijo:()=>{const a=.9,R=.15,h=.1,p=[cel(em(new T.CylinderGeometry(R,R,h,16,1,false,0,TAU-a),0,h/2),C.cascaQ)];for(const [t,s] of [[0,1],[TAU-a,-1]]){const q=new T.PlaneGeometry(R,h);q.translate(R/2,h/2,0);if(s<0){q.index.array.reverse();q.computeVertexNormals();}q.rotateY(t-PI/2);p.push(cel(q,C.queijo));}return p;},
 placa:()=>{const g=new T.BoxGeometry(.15,.1,.008);return [cel(em(g,0,.2),57),cel(em(new T.CylinderGeometry(.004,.004,.17,4),0,.08),C.madeira)];}
};
function cacho(c){const p=[],R=(()=>{let s=77;return()=>(s=(s*16807)%2147483647)/2147483647;})();for(const [y,n,r] of [[.02,1,0],[.045,3,.022],[.075,5,.04],[.105,6,.048],[.13,4,.03]])for(let i=0;i<n;i++){const a=i/n*TAU+y*40;p.push(cel(em(bo(.025*(.92+R()*.16),5,4),Math.cos(a)*r,y,Math.sin(a)*r),c));}p.push(cabo(.14,.05,.005));return p;}
const fruta=n=>{let g=GE.get(n);if(!g)GE.set(n,g=junta(GEO[n]()));return g;};
// passo entre as peças numa bandeja e giro livre
const PASSO={maca:.112,macaV:.112,laranja:.108,pessego:.106,limao:.1,pera:.108,tomate:.112,berinjela:.12,cenoura:.19,uva:.14,uvaV:.14,pao:.19,baguete:.1,croissant:.17,banana:.17,repolho:.2};
/* enche um retângulo w×d com a fruta n, com barriga no meio. poe(geo,x,y,z,ry,rx,rz) */
function monte(poe,n,w,d,R){const s=PASSO[n]||.12,g=fruta(n),liv=!/baguete|cenoura|berinjela|banana/.test(n),nx=Math.max(1,Math.floor(w/(liv?s:n==='banana'?.3:n==='baguete'?w:n==='cenoura'?.2:.24))),nz=Math.max(1,Math.floor(d/(n==='cenoura'?.21:s)));
 for(let j=0;j<nz;j++)for(let i=0;i<nx-(liv&&nx>2&&j%2?1:0);i++){const m=nx-(liv&&nx>2&&j%2?1:0),u=(i+.5)/m-.5,v=(j+.5)/nz-.5,x=u*(m/nx)*w+(R()-.5)*.012,z=v*d+(R()-.5)*.012,al=(1-4*u*u)*(1-4*v*v)*.055;
  poe(g,x,al+(R()-.5)*.008,z,liv?R()*TAU:(R()-.5)*.25,liv?(R()-.5)*.5:0,liv?(R()-.5)*.5:0);}}

/* ---------- cerca de paus da estrada ---------- */
let CE=null;
function cerca(){if(CE)return CE;const P=()=>{const L=[],K=[],c=new T.Color();return {a(g,cor,x,y,z,rz,t){g=g.toNonIndexed();if(rz)g.rotateZ(rz);g.translate(x,y,z);c.set(cor).multiplyScalar(t||1);for(let i=0;i<g.attributes.position.count;i++)K.push(c.r,c.g,c.b);L.push(g);},f(){const g=junta(L);g.setAttribute('color',new T.Float32BufferAttribute(K,3));return g;}};};
 const cy=(a,b,h,s)=>new T.CylinderGeometry(a,b,h,s),p=P(),v=P(),co='#d9c48f';p.a(cy(.062,.078,1.1,7),'#a98a5e',0,.45,0);p.a(cy(.03,.062,.07,7),'#d0b487',0,1.035,0);
 for(const y of [.42,.82]){p.a(cy(.084,.084,.045,8),co,0,y-.026,0);p.a(cy(.084,.084,.03,8),co,0,y+.026,0,0,.85);}
 v.a(cy(.042,.05,1,6),'#b4976a',0,0,0,PI/2);for(const s of [-1,1])v.a(cy(.043,.043,.012,6),'#dcc498',s*.5,0,0,PI/2);
 return CE={poste:p.f(),vara:v.f(),mat:new T.MeshStandardMaterial({name:'Cerca de paus',vertexColors:true,roughness:1}),ALT:[.42,.82]};}
/* linhas: [[ [x,y,z], [x,y,z], … ], …] — poste em cada ponto (e a cada 2,3 m entre eles), duas varas amarradas em cada vão */
function fazCerca(linhas,nome){const Q=cerca(),h=(i,k)=>{let q=Math.imul(i*374761393+k*668265263,1274126177);q^=q>>>15;return ((Math.imul(q,2246822519)^(q>>>13))>>>0)/4294967296;},PO=[],VA=[];let n=0;const ja=new Map();
 const poste=p=>{const k=Math.round(p[0]*5)+','+Math.round(p[2]*5);if(ja.has(k))return ja.get(k);const o={x:p[0],y:p[1],z:p[2],k:n++};ja.set(k,o);PO.push(o);return o;};
 for(const L of linhas)for(let i=0;i<L.length-1;i++){const a=L[i],b=L[i+1],D=Math.hypot(b[0]-a[0],b[2]-a[2]),m=Math.max(1,Math.ceil(D/2.35));let ant=poste(a);for(let k=1;k<=m;k++){const t=k/m,p=poste([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t]);
   for(const al of Q.ALT)VA.push([ant,p,al+(h(p.k,al*10)-.5)*.05,h(p.k,al*20)>.5?1:-1]);ant=p;}}
 const M=new T.Matrix4(),R=new T.Quaternion(),E=new T.Euler(),P=new T.Vector3(),S=new T.Vector3(),X=new T.Vector3(1,0,0),V=new T.Vector3(),C2=new T.Color(),g=new T.Group();g.name=nome;
 const ip=new T.InstancedMesh(Q.poste,Q.mat,PO.length),iv=new T.InstancedMesh(Q.vara,Q.mat,VA.length);
 PO.forEach((p,i)=>{ip.setMatrixAt(i,M.compose(P.set(p.x,p.y-.02,p.z),R.setFromEuler(E.set((h(p.k,1)-.5)*.06,h(p.k,2)*TAU,(h(p.k,5)-.5)*.06)),S.setScalar(.96+h(p.k,6)*.1)));ip.setColorAt(i,C2.setScalar(.88+h(p.k,7)*.2));});
 VA.forEach(([a,b,al,s],i)=>{V.set(b.x-a.x,b.y-a.y,b.z-a.z);const D=V.length();V.normalize();R.setFromUnitVectors(X,V);iv.setMatrixAt(i,M.compose(P.set((a.x+b.x)/2-V.z*.085*s,(a.y+b.y)/2+al,(a.z+b.z)/2+V.x*.085*s),R,S.set(D+.24,1,1)));iv.setColorAt(i,C2.setScalar(.86+h(i,8)*.22));});
 for(const m of [ip,iv]){m.name=nome;m.castShadow=m.receiveShadow=true;m.instanceMatrix.needsUpdate=true;m.computeBoundingSphere&&m.computeBoundingSphere();g.add(m);}return g;}

/* ---------- telescópio ---------- */
let MLE=null;
function telescopio(p,o){o=o||{};const la=O.mat('latao'),no=O.mat('nogueira'),fe=O.mat('ferro'),ma=O.mat('marmore'),por=O.por;MLE=MLE||new T.MeshStandardMaterial({name:'lente',color:'#16345c',emissive:new T.Color('#16406a'),emissiveIntensity:.25,roughness:.08,metalness:.3});
 const ye=o.tripe?1.42:1.4,cy=(a,b,h,s)=>new T.CylinderGeometry(a,b,h,s||14);
 if(o.tripe){for(let k=0;k<3;k++){const a=k/3*TAU+PI/6+(o.giro||0),c=Math.cos(a),s=Math.sin(a);por(p,tubo([[c*.05,1.2,s*.05],[c*.27,.62,s*.27]],[.034,.03],6),no);por(p,tubo([[c*.25,.68,s*.25],[c*.5,.03,s*.5]],[.021,.018],6),no);por(p,torno([[.036,-.03],[.042,-.02],[.042,.02],[.036,.03]],10),la,c*.265,.645,s*.265,s*.36,0,-c*.36);por(p,new T.SphereGeometry(.026,8,6),la,c*.505,.025,s*.505);por(p,tubo([[0,.6,0],[c*.27,.63,s*.27]],.008,4),la);}
  por(p,torno([[0,1.12],[.05,1.13],[.085,1.18],[.09,1.22],[.05,1.235],[0,1.235]],14),la);por(p,cy(.022,.022,.09,8),la,0,.6);}
 else{por(p,torno([[.34,0],[.34,.09],[.3,.11],[.27,.12],[.27,.2],[.2,.23],[.135,.29],[.12,.36],[.15,.52],[.165,.62],[.14,.74],[.105,.84],[.11,.88],[.19,.93],[.21,.95],[.21,1.0],[0,1.0]],8),ma);
  for(const [r,y] of [[.128,.33],[.118,.82]])por(p,torno([[r,-.022],[r+.016,-.012],[r+.016,.012],[r,.022]],16),la,0,y);por(p,torno([[.12,1.0],[.13,1.02],[.07,1.06],[.045,1.12],[.045,1.19],[.075,1.2],[.075,1.225],[0,1.225]],16),la);}
 // forquilha
 for(const s of [-1,1]){por(p,tubo([[0,1.215,0],[s*.09,1.225,0],[s*.142,1.275,0],[s*.15,ye-.03,0],[s*.15,ye+.02,0]],[.026,.026,.022,.022,.03],8),la);const kn=por(p,torno([[0,-.03],[.04,-.028],[.046,0],[.04,.022],[.018,.03],[0,.032]],12),la,s*.18,ye,0,0,0,-s*PI/2);kn.name='manípulo';}
 // tubo: eixo +y do torno → frente +z, inclinado para cima
 const g=O.sub(p,0,ye,0,0);g.rotation.x=PI/2-(o.alt==null?.34:o.alt);const S=22;
 por(g,torno([[.062,-.42],[.068,-.36],[.074,-.1],[.086,.2],[.098,.5]],S),no);                                   // corpo de nogueira, mais largo na frente
 for(const [y,r] of [[-.36,.072],[-.12,.077],[.12,.087],[.5,.102]])por(g,torno([[r-.004,-.022],[r+.007,-.016],[r+.01,0],[r+.007,.016],[r-.004,.022]],S),la,0,y,0);
 por(g,torno([[.1,.5],[.106,.52],[.106,.76],[.122,.775],[.126,.8],[.12,.815],[.108,.81],[.1,.79],[.098,.64]],S),la);  // para-sol
 {const l=new T.SphereGeometry(.1,S,5,0,TAU,0,.5);l.scale(2.05,1,2.05);por(g,l,MLE,0,.655-.0877,0);}
 por(g,torno([[.066,-.41],[.066,-.45],[.05,-.47],[.05,-.56],[.057,-.57],[.057,-.59],[.034,-.6],[.034,-.68],[.046,-.69],[.05,-.73],[.04,-.742],[.02,-.735],[0,-.725]].reverse(),S),la);
 for(const s of [-1,1]){por(g,cy(.007,.007,.06,6),la,s*.075,-.51,0,0,0,PI/2);por(g,torno([[0,-.012],[.028,-.012],[.031,0],[.028,.012],[0,.012]],12),la,s*.108,-.51,0,0,0,PI/2);}
 por(g,torno([[.094,-.05],[.1,-.045],[.1,.045],[.094,.05]],S),la,0,.0,0);por(g,cy(.016,.016,.31,8),la,0,0,0,0,0,PI/2);
 // buscador
 const b=O.sub(g,0,0,-.128,0);por(b,torno([[0,-.3],[.014,-.3],[.018,-.285],[.018,-.25],[.012,-.24],[.017,-.2],[.017,.02],[.025,.05],[.025,.12],[.021,.12],[.019,.09],[0,.088]],12),la);for(const y of [-.17,-.02])por(b,torno([[.017,-.01],[.024,-.008],[.024,.008],[.017,.01]],10),fe,0,y,0);for(const y of [-.17,-.02])por(b,cy(.006,.006,.05,5),la,0,y,.035,PI/2);
}
// junta as malhas de um grupo por material (grupo na origem do destino)
function fundeMats(src,dest){src.updateMatrixWorld(true);const m=new Map();src.traverse(o=>{if(!o.isMesh)return;const g=o.geometry.clone();g.applyMatrix4(o.matrixWorld);if(!m.has(o.material))m.set(o.material,[]);m.get(o.material).push(g);});for(const [mt,L] of m){const o=new T.Mesh(junta(L),mt);o.castShadow=o.receiveShadow=true;dest.add(o);}}
Object.assign(O,{fundeMats,lanterna,matLanterna,poeLanterna,tenda,toldo,feira:{fruta,monte},cerca,fazCerca,telescopio,junta});
})();
