/* Prólogo do Ateliê Arcano: intro em mangá colorido, animado e narrado.
   Toca na primeira vez que o jogo começa (depois do "toque para começar") e pode ser revista no menu ("Ver o prólogo").
   Sete páginas contam a história: as terras eram uma só → a noite das fendas → o colapso → o mago e as nove orbes →
   as ilhas erguidas → as sete ilhas acima das nuvens (a do centro é a ilha do jogo, as outras seis em volta) →
   "uma delas escolheu você" (a orbe que acompanha o jogador).
   - Arte: desenhada em código (traço de nanquim, cor chapada com sombra, retícula de pontos, linhas de ação,
     onomatopeias). Cada quadro tem camadas guardadas em telas fora da página (desenha uma vez, anima a cada quadro:
     câmera, paralaxe, movimento, revelação) e efeitos vivos (partículas, fendas que crescem, brilhos, raios, orbes).
   - Orbes: as esferas de verdade do jogo, capturadas de esferas-fbx.js (assets/intro/orbes.webp).
   - Voz: narradora gerada com Qwen3-TTS (assets/intro/voz.mp3). Música e efeitos sonoros feitos em código com os
     instrumentos da trilha (assets/intro/musica.mp3). Durações e pausas das falas: assets/intro/tempos.json.
     Ferramentas: ferramentas/intro/ (gera_falas.py, analisa_voz.py, monta_audio.js, captura_orbes.js, exporta_godot.js).
   - O Godot recebe as mesmas camadas (imagens) e esta mesma cena pronta em JSON (ui/intro/), tocada por ui/intro_manga.gd.
   API: window.arcanoIntro = {deveTocar(), tocar(op), pular(), preparar(), cena(), quadro(t)} */
(function(){
'use strict';
const TAU=Math.PI*2,PW=1800,PH=900,INK='#1d1428',PAPEL='#f7f2e8';
const clamp=(x,a,b)=>x<a?a:x>b?b:x,lerp=(a,b,t)=>a+(b-a)*t,sst=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
const easeOut=t=>1-Math.pow(1-clamp(t,0,1),3);
function rng(seed){let a=seed>>>0;return()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296;};}
// hash 0..1 de três inteiros (o mesmo cálculo existe no Godot: partículas idênticas nos dois)
function hash(i,j,k){let h=((i*73856093)^(j*19349663)^(k*83492791))>>>0;
 h=Math.imul(h^(h>>>16),0x45d9f3b)>>>0;h=Math.imul(h^(h>>>16),0x45d9f3b)>>>0;return((h^(h>>>16))>>>0)/4294967296;}
function rgb(h){h=h.replace('#','');if(h.length===3)h=h.split('').map(c=>c+c).join('');const n=parseInt(h,16);return[(n>>16)&255,(n>>8)&255,n&255];}
function hex(r,g,b){return'#'+((1<<24)|(clamp(Math.round(r),0,255)<<16)|(clamp(Math.round(g),0,255)<<8)|clamp(Math.round(b),0,255)).toString(16).slice(1);}
function mix(a,b,t){const A=rgb(a),B=rgb(b);return hex(lerp(A[0],B[0],t),lerp(A[1],B[1],t),lerp(A[2],B[2],t));}
function rgba(c,a){const A=rgb(c);return'rgba('+A[0]+','+A[1]+','+A[2]+','+a+')';}

// ======================= KIT DE DESENHO =======================
function P(g,a,fechado){g.beginPath();g.moveTo(a[0],a[1]);for(let i=2;i<a.length;i+=2)g.lineTo(a[i],a[i+1]);if(fechado!==false)g.closePath();}
// curva suave (Catmull-Rom) passando pelos pontos
function S(g,a,fechado,novo){const n=a.length>>1,X=i=>a[2*i],Y=i=>a[2*i+1],fe=fechado!==false;if(novo!==false)g.beginPath();g.moveTo(X(0),Y(0));
 const m=fe?n:n-1;
 for(let i=0;i<m;i++){const i0=fe?(i-1+n)%n:Math.max(0,i-1),i2=fe?(i+1)%n:i+1,i3=fe?(i+2)%n:Math.min(n-1,i+2);
  g.bezierCurveTo(X(i)+(X(i2)-X(i0))/6,Y(i)+(Y(i2)-Y(i0))/6,X(i2)-(X(i3)-X(i))/6,Y(i2)-(Y(i3)-Y(i))/6,X(i2),Y(i2));}
 if(fe)g.closePath();}
function tinta(g,lw,cor){g.lineWidth=lw;g.strokeStyle=cor||INK;g.lineJoin='round';g.lineCap='round';g.stroke();}
function enche(g,cor){g.fillStyle=cor;g.fill();}
function lin(g,x0,y0,x1,y1,stops){const G=g.createLinearGradient(x0,y0,x1,y1);for(const[o,c]of stops)G.addColorStop(o,c);return G;}
function rad(g,x,y,r0,r1,stops){const G=g.createRadialGradient(x,y,r0,x,y,r1);for(const[o,c]of stops)G.addColorStop(o,c);return G;}
function circ(g,x,y,r){g.beginPath();g.arc(x,y,r,0,TAU);}
function elipse(g,x,y,rx,ry,rot){g.beginPath();g.ellipse(x,y,Math.max(.1,rx),Math.max(.1,ry),rot||0,0,TAU);}
// retícula de pontos (45°) — raio(x,y) devolve o raio do ponto (0 = sem ponto); desenha dentro do recorte atual
function reticula(g,x,y,w,h,passo,raio,cor,ang){
 ang=ang==null?Math.PI/4:ang;const c=Math.cos(ang),s=Math.sin(ang),cx=x+w/2,cy=y+h/2,R=Math.hypot(w,h)/2+passo;
 g.fillStyle=cor;g.beginPath();
 for(let v=-R;v<=R;v+=passo)for(let u=-R;u<=R;u+=passo){const px=cx+u*c-v*s,py=cy+u*s+v*c;
  if(px<x-passo||px>x+w+passo||py<y-passo||py>y+h+passo)continue;const r=raio(px,py);if(r<.3)continue;g.moveTo(px+r,py);g.arc(px,py,r,0,TAU);}
 g.fill();}
// céu em faixas (degradê de anime, com as faixas marcadas de leve)
function ceu(g,x,y,w,h,cores,faixas){
 g.fillStyle=lin(g,0,y,0,y+h,cores.map((c,i)=>[i/(cores.length-1),c]));g.fillRect(x,y,w,h);
 if(faixas){const n=faixas;for(let i=1;i<n;i++){const yy=y+h*i/n;g.fillStyle='rgba(255,255,255,'+(.025+.02*(i%2))+')';g.fillRect(x,yy,w,h/n*.5);}}
}
// sol ou lua com anéis e halo geométrico (raios em cunha, anel pontilhado, estrela de oito pontas)
function astro(g,x,y,r,cor,anel,o){o=o||{};
 g.save();g.globalCompositeOperation='lighter';
 g.fillStyle=rad(g,x,y,r*.4,r*5,[[0,rgba(anel,.55)],[.25,rgba(anel,.18)],[1,rgba(anel,0)]]);g.fillRect(x-r*5,y-r*5,r*10,r*10);
 for(let i=1;i<=3;i++){circ(g,x,y,r*(1+i*.55));g.lineWidth=r*.12;g.strokeStyle=rgba(anel,.16/i);g.stroke();}
 if(o.deco!==false){const n=o.raios||16,f=o.fase||0;
  g.fillStyle=rgba(anel,.24);g.beginPath();
  for(let i=0;i<n;i++){const a=i/n*TAU+f,r1=r*(i%2?1.5:1.95),da=Math.PI/n*.5;
   g.moveTo(x+Math.cos(a-da)*r*1.2,y+Math.sin(a-da)*r*1.2);g.lineTo(x+Math.cos(a)*r1,y+Math.sin(a)*r1);g.lineTo(x+Math.cos(a+da)*r*1.2,y+Math.sin(a+da)*r*1.2);g.closePath();}
  g.fill();
  g.fillStyle=rgba(anel,.4);g.beginPath();for(let i=0;i<n*2;i++){const a=(i+.5)/(n*2)*TAU+f,px=x+Math.cos(a)*r*2.2,py=y+Math.sin(a)*r*2.2;g.moveTo(px+r*.05,py);g.arc(px,py,r*.05,0,TAU);}g.fill();
  circ(g,x,y,r*1.13);g.lineWidth=Math.max(1,r*.03);g.strokeStyle=rgba(anel,.55);g.stroke();
  estrelaPol(g,x,y,r*2.6,8,3,f+Math.PI/8);g.lineWidth=Math.max(1,r*.02);g.strokeStyle=rgba(anel,.18);g.stroke();}
 g.restore();circ(g,x,y,r);enche(g,cor);
 if(o.deco!==false){circ(g,x,y,r*.8);g.lineWidth=Math.max(1,r*.025);g.strokeStyle=rgba(mix(cor,anel,.6),.55);g.stroke();}
}
// nuvem de algodão: círculos unidos com contorno só por fora, base reta e sombra embaixo com retícula
function nuvem(g,x,y,w,h,R,o){o=o||{};
 const cor=o.cor||'#ffffff',som=o.sombra||'#cfd9f0',lw=o.lw==null?2.6:o.lw,tin=o.tinta||INK;
 const cs=[],n=Math.max(3,Math.round(w/(h*.85)));
 for(let i=0;i<n;i++){const t=i/(n-1);const r=h*(.3+.42*Math.sin(Math.PI*(.12+.76*t)))*(.82+.36*R());cs.push([x+w*(.1+.8*t)+(R()-.5)*w*.05,y+h-r*.8,r]);}
 for(let i=0;i<Math.max(1,Math.round(n*.5));i++){const r=h*(.3+.2*R());cs.push([x+w*(.3+.4*R()),y+h*.5-r*.3,r]);}
 const base=y+h;
 g.save();g.beginPath();g.rect(x-w,y-h*4,w*3,base-(y-h*4));g.clip();
 const uniao=()=>{g.beginPath();for(const[cx,cy,r]of cs){g.moveTo(cx+r,cy);g.arc(cx,cy,r,0,TAU);}};
 if(lw>0){uniao();g.lineWidth=lw*2;g.strokeStyle=tin;g.lineJoin='round';g.stroke();}
 uniao();g.fillStyle=cor;g.fill();
 g.save();uniao();g.clip();
 g.fillStyle=som;g.beginPath();for(const[cx,cy,r]of cs){g.moveTo(cx+r*.98,cy+r*.62);g.arc(cx+r*.08,cy+r*.62,r*.98,0,TAU);}g.fill();
 if(o.retic!==false)reticula(g,x-6,y+h*.5,w+12,h*.55,Math.max(3,h*.07),(px,py)=>clamp((py-(y+h*.72))/(h*.28),0,1)*Math.max(1,h*.045),rgba(o.retCor||'#8a9ccc',.5));
 if(o.luz){g.fillStyle=o.luz;g.beginPath();for(const[cx,cy,r]of cs){g.moveTo(cx-r*.15+r*.5,cy-r*.45);g.arc(cx-r*.15,cy-r*.45,r*.5,0,TAU);}g.globalAlpha=.55;g.fill();g.globalAlpha=1;}
 // espirais nos gomos de cima (nuvem estilizada, de pergaminho)
 if(o.espiral!==false&&h>14){g.globalAlpha=o.alfaEsp||.55;g.beginPath();
  for(let i=0;i<n;i++){const[cx,cy,r]=cs[i];if(r<h*.3)continue;espiral(g,cx-r*.06,cy+r*.04,r*.6,Math.PI*(1.02+.12*R()),1.15);}
  tinta(g,Math.max(.8,(lw||1.4)*.6),o.corEsp||mix(som,tin,.3));g.globalAlpha=1;}
 g.restore();
 if(lw>0){let a=1e9,b=-1e9;for(const[cx,cy,r]of cs){const d=r*r-(base-cy)*(base-cy);if(d>0){const q=Math.sqrt(d);a=Math.min(a,cx-q);b=Math.max(b,cx+q);}}
  if(b>a){g.beginPath();g.moveTo(a+lw,base-lw*.5);g.lineTo(b-lw,base-lw*.5);tinta(g,lw,tin);}}
 g.restore();
}
// fileira de nuvens (horizonte)
function nuvens(g,x,y,w,h,n,R,o){for(let i=0;i<n;i++){const ww=w/n*(1.1+R()*.9),hh=h*(.55+R()*.45);nuvem(g,x+w*i/n-ww*.15+(R()-.5)*w/n*.4,y+h-hh,ww,hh,R,o);}}
// copa redonda: círculos unidos, três tons (luz em cima à esquerda) e contorno
function copa(g,cx,cy,rw,R,o){o=o||{};const fol=o.fol||'#7cc35a',som=o.som||'#4d8f3f',luz=o.luz||'#b9e783',lw=o.lw==null?Math.max(1,rw*.06):o.lw;
 const cs=[[cx,cy,rw*.68]];const n=o.n||7;
 for(let i=0;i<n;i++){const a=Math.PI*(1.0+i/(n-1))+(R()-.5)*.3;cs.push([cx+Math.cos(a)*rw*.55,cy+Math.sin(a)*rw*.48,rw*(.36+.16*R())]);}
 cs.push([cx-rw*.42,cy+rw*.25,rw*.42],[cx+rw*.42,cy+rw*.25,rw*.42],[cx,cy+rw*.35,rw*.45]);
 const uniao=(dx,dy,k)=>{g.beginPath();for(const[x,y,r]of cs){g.moveTo(x+dx+r*k,y+dy);g.arc(x+dx,y+dy,r*k,0,TAU);}};
 if(lw>0){uniao(0,0,1);g.lineWidth=lw*2;g.strokeStyle=o.tinta||INK;g.stroke();}
 uniao(0,0,1);enche(g,som);
 g.save();uniao(0,0,1);g.clip();
 uniao(-rw*.13,-rw*.17,.9);enche(g,fol);
 g.fillStyle=luz;g.beginPath();for(let i=1;i<cs.length-3;i+=2){const[x,y,r]=cs[i];g.moveTo(x-r*.1+r*.32,y-r*.25);g.arc(x-r*.1,y-r*.25,r*.32,0,TAU);}g.fill();
 // escamas de folhagem (arcos em fileiras, como bordado) — ou a retícula antiga
 if(o.escamas!==false&&rw>9){const s=Math.max(4.5,rw*.24);g.beginPath();
  for(let yy=cy-rw*1.05,k=0;yy<cy+rw*.9;yy+=s*.5,k++)for(let xx=cx-rw-s+(k%2)*s*.5;xx<cx+rw+s;xx+=s){g.moveTo(xx+s*.42,yy);g.arc(xx,yy,s*.42,0,Math.PI);}
  g.globalAlpha=.3;tinta(g,Math.max(.7,lw*.75),o.escCor||mix(som,INK,.25));g.globalAlpha=1;
  g.fillStyle=rgba('#ffffff',.22);g.beginPath();for(let i=1;i<cs.length-3;i+=3){const[x,y,r]=cs[i];const px=x-r*.25,py=y-r*.35;g.moveTo(px,py-r*.16);g.lineTo(px+r*.08,py);g.lineTo(px,py+r*.16);g.lineTo(px-r*.08,py);g.closePath();}g.fill();}
 else if(o.retic!==false&&rw>18)reticula(g,cx-rw,cy-rw,rw*2,rw*2,Math.max(2.6,rw*.09),(px,py)=>clamp(((px-cx)+(py-cy))/(rw*1.3)-.15,0,1)*Math.max(.8,rw*.04),rgba(o.retCor||'#1e4a2a',.35));
 g.restore();
}
function arvore(g,x,y,s,R,o){o=o||{};const tr=o.tronco||'#7a5236',lw=o.lw==null?Math.max(1,s*.022):o.lw;const tw=s*.085;
 P(g,[x-tw*.7,y,x-tw*.38,y-s*.5,x-tw*.9,y-s*.62,x,y-s*.55,x+tw*.9,y-s*.64,x+tw*.38,y-s*.5,x+tw*.7,y]);enche(g,tr);if(lw>0)tinta(g,lw,o.tinta);
 copa(g,x,y-s*.68,s*.34,R,Object.assign({lw},o));}
function pinheiro(g,x,y,s,R,o){o=o||{};const fol=o.fol||'#4f9a57',som=o.som||'#2f6b44',lw=o.lw==null?Math.max(1,s*.02):o.lw;
 g.fillStyle=o.tronco||'#6b4630';g.fillRect(x-s*.04,y-s*.18,s*.08,s*.18);
 for(let i=0;i<3;i++){const yb=y-s*.12-i*s*.24,w=s*(.34-i*.08),hh=s*.42;
  P(g,[x-w,yb,x,yb-hh,x+w,yb]);enche(g,fol);g.save();P(g,[x-w,yb,x,yb-hh,x+w,yb]);g.clip();P(g,[x+w*.05,yb-hh,x+w*1.2,yb,x+w*.15,yb]);enche(g,som);
  // divisas em V (pinheiro de bordado)
  if(s>16){g.beginPath();for(let c=1;c<=2;c++){const yy=yb-hh*(.62-.27*c),ww=w*(.22+.22*c);g.moveTo(x-ww,yy+hh*.22);g.lineTo(x,yy);g.lineTo(x+ww,yy+hh*.22);}
   g.moveTo(x,yb-hh*.86);g.lineTo(x,yb-hh*.08);g.globalAlpha=.45;tinta(g,Math.max(.7,lw*.8),o.vCor||mix(som,INK,.3));g.globalAlpha=1;}
  g.restore();
  P(g,[x-w,yb,x,yb-hh,x+w,yb]);if(lw>0)tinta(g,lw,o.tinta);}}
// um pico facetado (estilo cristal): faixas de triângulos entre a encosta da esquerda, a crista e a encosta da direita;
// luz da esquerda; neve nas facetas de cima; com o.cratera vira um vulcão de boca chata
function pico(g,x,w,base,h,px,R,o){o=o||{};const cor=o.cor||'#93a8d8',som=o.som||'#7186bd',neve=o.neve,lw=o.lw==null?2:o.lw,cw=o.cratera||0;
 const py=base-h,claros=[mix(cor,'#ffffff',.18),cor,mix(cor,som,.24)],escuros=[som,mix(som,'#1d1428',.18),mix(som,cor,.24)],cost=o.costura||'rgba(255,255,255,.2)';
 const nl=o.niveis||3,L=[[px-cw/2,py]],D=[[px+cw/2,py]],E=[[px+cw*.1,py+cw*.12]];
 for(let i=1;i<=nl;i++){const t=i/nl,fim=i===nl;
  L.push(fim?[x,base]:[lerp(px-cw/2,x,t)+(R()-.5)*w*.05,lerp(py,base,t)+(R()-.5)*h*.06]);
  D.push(fim?[x+w,base]:[lerp(px+cw/2,x+w,t)+(R()-.5)*w*.05,lerp(py,base,t)+(R()-.5)*h*.06]);
  E.push([px+w*(.05+.07*R())*t,fim?base:lerp(py+cw*.12,base,t)+(R()-.5)*h*.08]);}
 const tri=(a,b,c,k)=>{g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.lineTo(c[0],c[1]);g.closePath();g.fillStyle=k;g.fill();g.lineWidth=Math.max(.6,lw*.4);g.strokeStyle=cost;g.stroke();};
 const tom=(lista,i,j,a,b,c)=>{const cy=(a[1]+b[1]+c[1])/3;if(neve&&cy<py+h*.3)return lista===claros?(j?neve:mix(neve,cor,.15)):mix(neve,som,.42);return lista[(i+j+(R()<.3?1:0))%3];};
 for(let i=0;i<nl;i++){
  tri(L[i],L[i+1],E[i+1],tom(claros,i,0,L[i],L[i+1],E[i+1]));tri(L[i],E[i+1],E[i],tom(claros,i,1,L[i],E[i+1],E[i]));
  tri(E[i],E[i+1],D[i+1],tom(escuros,i,0,E[i],E[i+1],D[i+1]));tri(E[i],D[i+1],D[i],tom(escuros,i,1,E[i],D[i+1],D[i]));}
 if(lw>0){g.beginPath();for(let i=nl;i>=0;i--)g.lineTo(L[i][0],L[i][1]);for(let i=0;i<=nl;i++)g.lineTo(D[i][0],D[i][1]);tinta(g,lw,o.tinta);}
 return{L,D,E,py};}
// cordilheira de picos facetados
function serra(g,x0,x1,base,hmin,hmax,R,o){o=o||{};
 let x=x0;while(x<x1){const w=(hmax*1.6)*(.7+.6*R()),h=hmin+(hmax-hmin)*R(),px=x+w*(.4+.2*R());
  pico(g,x,w,base,h,px,R,o);x+=w*(.45+.3*R());}
}
// colinas suaves (faixa preenchida até embaixo)
function colina(g,x0,x1,y,amp,ondas,fase,cor,lw,fundo,tin){const pts=[];const n=40;
 for(let i=0;i<=n;i++){const t=i/n,x=lerp(x0,x1,t);pts.push(x,y-amp*(.5+.5*Math.sin(t*ondas*TAU+fase))*(.6+.4*Math.sin(t*ondas*1.7*TAU+fase*2)));}
 g.beginPath();g.moveTo(x0,fundo);for(let i=0;i<pts.length;i+=2)g.lineTo(pts[i],pts[i+1]);g.lineTo(x1,fundo);g.closePath();enche(g,cor);
 if(lw>0){g.beginPath();g.moveTo(pts[0],pts[1]);for(let i=2;i<pts.length;i+=2)g.lineTo(pts[i],pts[i+1]);tinta(g,lw,tin);}
 return pts;}
// casinha em perspectiva (fachada + lado + telhado de duas águas); x,y = canto de baixo à esquerda da fachada
function casa(g,x,y,w,h,o){o=o||{};const d=o.d==null?w*.5:o.d,sk=d*.45,rh=o.rh==null?w*.5:o.rh,lw=o.lw==null?Math.max(1,w*.05):o.lw;
 const par=o.parede||'#f6ecd6',parS=o.paredeS||mix(par,'#6b5a7a',.28),tet=o.teto||'#d9534a',tetS=mix(tet,'#1d1428',.3),tin=o.tinta||INK;
 P(g,[x+w,y,x+w+d,y-sk,x+w+d,y-h-sk,x+w,y-h]);enche(g,parS);if(lw>0)tinta(g,lw,tin);
 P(g,[x,y,x+w,y,x+w,y-h,x,y-h]);enche(g,par);if(lw>0)tinta(g,lw,tin);
 P(g,[x+w*.5,y-h-rh,x+w*.5+d,y-h-rh-sk,x+w+d+w*.06,y-h-sk+w*.04,x+w+w*.06,y-h+w*.04]);enche(g,tetS);if(lw>0)tinta(g,lw,tin);
 P(g,[x-w*.08,y-h+w*.05,x+w*.5,y-h-rh,x+w+w*.08,y-h+w*.05]);enche(g,tet);if(lw>0)tinta(g,lw,tin);
 if(w>14){const jan=o.janela||'#6f9fd8';g.fillStyle=jan;
  if(!o.semPorta){g.fillStyle=o.porta||'#7a4a32';g.fillRect(x+w*.4,y-h*.48,w*.2,h*.48);if(lw>0){g.strokeStyle=tin;g.lineWidth=lw*.7;g.strokeRect(x+w*.4,y-h*.48,w*.2,h*.48);}}
  g.fillStyle=jan;const jw=w*.17,jh=h*.22;for(const jx of[x+w*.12,x+w*.71]){g.fillRect(jx,y-h*.78,jw,jh);if(lw>0){g.strokeStyle=tin;g.lineWidth=lw*.6;g.strokeRect(jx,y-h*.78,jw,jh);}}
  P(g,[x+w+d*.3,y-h*.55-sk*.3,x+w+d*.7,y-h*.55-sk*.7,x+w+d*.7,y-h*.8-sk*.7,x+w+d*.3,y-h*.8-sk*.3]);enche(g,o.luzJanela||jan);if(lw>0)tinta(g,lw*.6,tin);}
}
// torre redonda com telhado cônico
function torre(g,x,y,w,h,o){o=o||{};const lw=o.lw==null?Math.max(1,w*.05):o.lw,par=o.parede||'#efe3c6',parS=o.paredeS||'#cdbb95',tet=o.teto||'#3d5fb8',tetS=o.tetoS||'#273f86',tin=o.tinta||INK;
 const ch=o.cone==null?w*1.25:o.cone;
 P(g,[x-w/2,y,x-w/2,y-h,x+w/2,y-h,x+w/2,y]);enche(g,par);g.save();P(g,[x-w/2,y,x-w/2,y-h,x+w/2,y-h,x+w/2,y]);g.clip();g.fillStyle=parS;g.fillRect(x+w*.12,y-h,w,h);
 if(w>10){g.fillStyle=o.janela||'#2c2440';for(let k=0;k<Math.max(1,Math.floor(h/(w*.9)));k++){const jy=y-h+w*.5+k*w*.9;if(jy>y-w*.3)break;g.fillRect(x-w*.08,jy,w*.16,w*.28);}}
 g.restore();P(g,[x-w/2,y,x-w/2,y-h,x+w/2,y-h,x+w/2,y]);if(lw>0)tinta(g,lw,tin);
 elipse(g,x,y-h,w*.62,w*.14);enche(g,tetS);if(lw>0)tinta(g,lw,tin);
 P(g,[x-w*.62,y-h,x,y-h-ch,x+w*.62,y-h]);enche(g,tet);g.save();P(g,[x-w*.62,y-h,x,y-h-ch,x+w*.62,y-h]);g.clip();P(g,[x,y-h-ch,x+w*.7,y-h,x+w*.18,y-h+2]);enche(g,tetS);g.restore();
 P(g,[x-w*.62,y-h,x,y-h-ch,x+w*.62,y-h]);if(lw>0)tinta(g,lw,tin);
 if(o.bandeira){g.beginPath();g.moveTo(x,y-h-ch);g.lineTo(x,y-h-ch-w*.6);tinta(g,Math.max(1,lw*.7),tin);P(g,[x,y-h-ch-w*.6,x+w*.45,y-h-ch-w*.5,x,y-h-ch-w*.38]);enche(g,o.bandeira);if(lw>0)tinta(g,lw*.6,tin);}
}
// castelo da ilha central (paredes creme, telhados azuis); x,y = base no meio; s = altura da torre maior
function castelo(g,x,y,s,o){o=o||{};const lw=o.lw==null?Math.max(1,s*.02):o.lw,par=o.parede||'#efe3c6',parS=o.paredeS||'#cdbb95',tin=o.tinta||INK;
 const tor=Object.assign({lw},o);
 // muralha baixa com ameias
 const mw=s*1.5,mh=s*.2;P(g,[x-mw/2,y,x-mw/2,y-mh,x+mw/2,y-mh,x+mw/2,y]);enche(g,par);g.save();P(g,[x-mw/2,y,x-mw/2,y-mh,x+mw/2,y-mh,x+mw/2,y]);g.clip();g.fillStyle=parS;g.fillRect(x+mw*.2,y-mh,mw,mh);g.restore();
 P(g,[x-mw/2,y,x-mw/2,y-mh,x+mw/2,y-mh,x+mw/2,y]);if(lw>0)tinta(g,lw,tin);
 const nA=Math.max(4,Math.round(mw/(s*.08)));for(let i=0;i<nA;i+=2){const ax=x-mw/2+mw*i/nA;g.fillStyle=par;g.fillRect(ax,y-mh-s*.04,mw/nA,s*.04);if(lw>0){g.strokeStyle=tin;g.lineWidth=lw*.7;g.strokeRect(ax,y-mh-s*.04,mw/nA,s*.04);}}
 // corpo principal (prédio alto) + telhado
 const bw=s*.62,bh=s*.62;P(g,[x-bw/2,y-mh*.5,x-bw/2,y-bh,x+bw/2,y-bh,x+bw/2,y-mh*.5]);enche(g,par);
 g.save();P(g,[x-bw/2,y-mh*.5,x-bw/2,y-bh,x+bw/2,y-bh,x+bw/2,y-mh*.5]);g.clip();g.fillStyle=parS;g.fillRect(x+bw*.18,y-bh,bw,bh);
 if(s>40){g.fillStyle='#2c2440';for(let r=0;r<3;r++)for(let c=0;c<5;c++)g.fillRect(x-bw*.4+c*bw*.19,y-bh+s*.1+r*s*.13,s*.035,s*.06);}g.restore();
 P(g,[x-bw/2,y-mh*.5,x-bw/2,y-bh,x+bw/2,y-bh,x+bw/2,y-mh*.5]);if(lw>0)tinta(g,lw,tin);
 P(g,[x-bw*.56,y-bh,x-bw*.2,y-bh-s*.2,x+bw*.2,y-bh-s*.2,x+bw*.56,y-bh]);enche(g,o.teto||'#3d5fb8');g.save();P(g,[x-bw*.56,y-bh,x-bw*.2,y-bh-s*.2,x+bw*.2,y-bh-s*.2,x+bw*.56,y-bh]);g.clip();g.fillStyle=o.tetoS||'#273f86';g.fillRect(x+bw*.05,y-bh-s*.3,bw,s*.4);g.restore();
 P(g,[x-bw*.56,y-bh,x-bw*.2,y-bh-s*.2,x+bw*.2,y-bh-s*.2,x+bw*.56,y-bh]);if(lw>0)tinta(g,lw,tin);
 // torres
 torre(g,x-mw*.47,y,s*.17,s*.42,tor);torre(g,x+mw*.47,y,s*.17,s*.42,tor);
 torre(g,x-bw*.42,y-mh*.4,s*.16,s*.72,Object.assign({bandeira:'#e05a6a'},tor));torre(g,x+bw*.45,y-mh*.4,s*.16,s*.68,Object.assign({bandeira:'#e8c56a'},tor));
 torre(g,x,y-bh+s*.02,s*.2,s*.38,Object.assign({bandeira:'#e05a6a',cone:s*.3},tor));
 // portão
 g.beginPath();g.moveTo(x-s*.07,y);g.lineTo(x-s*.07,y-s*.1);g.arc(x,y-s*.1,s*.07,Math.PI,0);g.lineTo(x+s*.07,y);g.closePath();enche(g,'#5a3a2a');if(lw>0)tinta(g,lw,tin);
}
// gente pequena de frente (aldeia): pose = pe | acena | anda | pipa
function pessoa(g,x,y,h,o){o=o||{};const lw=o.lw==null?Math.max(1,h*.04):o.lw,ro=o.roupa||'#4a7bd1',pe=o.pele||'#f2cfb0',ca=o.cabelo||'#4a3428',tin=o.tinta||INK,pose=o.pose||'pe';
 const hy=y-h*.86,hr=h*.12,sh=y-h*.7,qu=y-h*.4;
 const perna=(dx0,dx1)=>{g.beginPath();g.moveTo(x+dx0,qu);g.lineTo(x+dx1,y);g.lineWidth=h*.1;g.strokeStyle=o.calca||'#3b3350';g.lineCap='round';g.stroke();};
 if(pose==='anda'){perna(-h*.04,-h*.13);perna(h*.04,h*.12);}else{perna(-h*.05,-h*.06);perna(h*.05,h*.06);}
 const braco=(lado,ang)=>{g.beginPath();g.moveTo(x+lado*h*.11,sh+h*.04);g.lineTo(x+lado*h*.11+Math.cos(ang)*h*.28,sh+h*.04+Math.sin(ang)*h*.28);g.lineWidth=h*.075;g.strokeStyle=ro;g.lineCap='round';g.stroke();};
 const angE=pose==='acena'||pose==='pipa'?-2.2:1.9,angD=pose==='anda'?1.2:1.3;braco(-1,Math.PI-angE+Math.PI*0);braco(1,pose==='pipa'?-1.0:angD);
 P(g,[x-h*.13,sh,x+h*.13,sh,x+h*(o.saia?.2:.14),qu+h*(o.saia?.08:0),x-h*(o.saia?.2:.14),qu+h*(o.saia?.08:0)]);enche(g,ro);if(lw>0)tinta(g,lw,tin);
 circ(g,x,hy,hr);enche(g,pe);if(lw>0)tinta(g,lw,tin);
 g.beginPath();g.arc(x,hy-hr*.1,hr*1.05,Math.PI*1.02,Math.PI*1.98);g.closePath();enche(g,ca);
 if(o.coque){circ(g,x,hy-hr*1.1,hr*.45);enche(g,ca);}
}
// silhueta correndo para a esquerda (fuga), com luz de contorno
function correndo(g,x,y,h,o){o=o||{};const cor=o.cor||'#1a0f22',luz=o.luz||'#ff8a5a',f=o.fase||0;
 const inc=.32,hx=x-h*.18,hy=y-h*.86;g.lineCap='round';g.lineJoin='round';
 const L=(x0,y0,x1,y1,x2,y2,w)=>{g.beginPath();g.moveTo(x0,y0);g.lineTo(x1,y1);g.lineTo(x2,y2);g.lineWidth=w;g.strokeStyle=cor;g.stroke();};
 const qx=x,qy=y-h*.45,sx=x-h*inc*.55,sy=y-h*.74;
 L(qx,qy,qx-h*.2-f*h*.05,qy+h*.2,qx-h*.32,y-h*.02,h*.1);
 L(qx,qy,qx+h*.12,qy+h*.24,qx+h*.3+f*h*.05,y-h*.12,h*.1);
 L(sx,sy,sx+h*.16,sy+h*.18,sx+h*.3,sy+h*.06,h*.08);
 L(sx,sy,sx-h*.18,sy+h*.1,sx-h*.3,sy-h*.06,h*.08);
 g.beginPath();g.moveTo(qx-h*.06,qy);g.lineTo(sx-h*.08,sy-h*.02);g.lineTo(sx+h*.06,sy+h*.03);g.lineTo(qx+h*.07,qy+h*.02);g.closePath();enche(g,cor);g.lineWidth=h*.06;g.strokeStyle=cor;g.stroke();
 circ(g,hx,hy,h*.1);enche(g,cor);
 if(o.carrega){circ(g,sx+h*.1,sy-h*.14,h*.075);enche(g,cor);g.beginPath();g.moveTo(sx+h*.08,sy-h*.08);g.lineTo(sx+h*.2,sy+h*.05);g.lineWidth=h*.09;g.strokeStyle=cor;g.stroke();}
 if(o.trouxa){circ(g,sx+h*.12,sy+h*.02,h*.13);enche(g,cor);}
 // luz de contorno nas costas (o fogo atrás)
 g.save();g.globalCompositeOperation='source-atop';g.restore();
 g.beginPath();g.arc(hx,hy,h*.1,-1.2,.6);g.lineWidth=h*.025;g.strokeStyle=luz;g.stroke();
 g.beginPath();g.moveTo(sx+h*.07,sy+h*.03);g.lineTo(qx+h*.08,qy+h*.02);g.stroke();
}
// criatura de sombra: corpo de fumaça escura, tentáculos, olhos acesos (os olhos brilham por efeito)
function criatura(g,x,y,s,R,o){o=o||{};const corA=o.corA||'#2b1340',corB=o.corB||'#0e0716',luz=o.luz||'#c45cff';
 const pts=[];const n=18;
 for(let i=0;i<=n;i++){const t=i/n,a=Math.PI*(1-t);const rx=s*(.36+.08*Math.sin(t*9+R()*2)),ry=s*(.95+(t>.3&&t<.7?.05:0));
  pts.push(x+Math.cos(a)*rx*(1+.15*(R()-.5)),y-Math.sin(a)*ry*(.82+.25*Math.pow(Math.sin(Math.PI*t),3))*(1+.12*(R()-.5)));}
 // tentáculos (para a esquerda, buscando quem foge)
 for(let k=0;k<(o.tent||3);k++){const y0=y-s*(.3+.35*R()),ang=Math.PI*(.92+.18*(R()-.5)),len=s*(.7+.6*R());
  const p=[];for(let i=0;i<=10;i++){const t=i/10;p.push(x-s*.25+Math.cos(ang)*len*t+Math.sin(t*6+k)*s*.06*t,y0+Math.sin(ang)*len*t*.25+Math.sin(t*5+k*2)*s*.1*t);}
  g.beginPath();for(let i=0;i<=10;i++){const w=s*.07*(1-i/10)+1;const xx=p[2*i],yy=p[2*i+1]-w;i?g.lineTo(xx,yy):g.moveTo(xx,yy);}
  for(let i=10;i>=0;i--){const w=s*.07*(1-i/10)+1;g.lineTo(p[2*i],p[2*i+1]+w);}g.closePath();enche(g,corB);tinta(g,1.6,luz);}
 g.beginPath();g.moveTo(x-s*.5,y);for(let i=0;i<pts.length;i+=2)g.lineTo(pts[i],pts[i+1]);g.lineTo(x+s*.5,y);g.closePath();
 g.fillStyle=lin(g,0,y-s,0,y,[[0,corA],[1,corB]]);g.fill();
 g.save();g.clip();g.globalAlpha=.35;for(let k=0;k<6;k++){g.beginPath();const yy=y-s*(.1+.12*k);g.moveTo(x-s*.4,yy);g.bezierCurveTo(x-s*.1,yy-s*.1,x+s*.1,yy+s*.08,x+s*.4,yy-s*.04);tinta(g,s*.012,'#5a2d86');}g.restore();
 // chifres
 if(o.chifres!==false){for(const l of[-1,1]){const bx=x+l*s*.12,by=y-s*.9;g.beginPath();g.moveTo(bx-l*s*.04,by);g.quadraticCurveTo(bx+l*s*.12,by-s*.12,bx+l*s*.2,by-s*.28);g.quadraticCurveTo(bx+l*s*.06,by-s*.12,bx+l*s*.06,by+s*.02);g.closePath();enche(g,corB);tinta(g,1.6,luz);}}
 g.beginPath();g.moveTo(x-s*.5,y);for(let i=0;i<pts.length;i+=2)g.lineTo(pts[i],pts[i+1]);g.lineTo(x+s*.5,y);tinta(g,2.2,luz);
 // olhos (forma; o brilho vivo vem dos efeitos)
 for(const l of[-1,1]){g.save();g.translate(x+l*s*.1-s*.04,y-s*.72);g.rotate(l*.25);elipse(g,0,0,s*.06,s*.022);enche(g,o.olho||'#ffe36a');g.restore();}
}
// mago de costas, de pé, cajado na mão direita, capa voando para a esquerda; x,y = pés; h = altura
function magoCostas(g,x,y,h,o){o=o||{};const roupa=o.roupa||'#28356e',som=o.som||'#161f47',ouro=o.ouro||'#e8c56a',luz=o.luz||'#a9bcff',lw=o.lw==null?Math.max(1.2,h*.012):o.lw;
 // cajado
 g.beginPath();g.moveTo(x+h*.21,y+h*.01);g.lineTo(x+h*.25,y-h*1.08);tinta(g,h*.028,'#4a3020');tinta(g,lw,INK);
 P(g,[x+h*.25,y-h*1.2,x+h*.285,y-h*1.13,x+h*.25,y-h*1.06,x+h*.215,y-h*1.13]);enche(g,o.cristal||'#bfe6ff');tinta(g,lw,INK);
 // capa (voando para a esquerda)
 const capa=[x-h*.12,y-h*.8,x-h*.2,y-h*.6,x-h*.34,y-h*.42,x-h*.56,y-h*.3,x-h*.5,y-h*.2,x-h*.6,y-h*.1,x-h*.4,y-h*.06,x-h*.3,y+h*.005,x-h*.1,y-h*.02,x+h*.08,y,x+h*.18,y-h*.02,x+h*.15,y-h*.45,x+h*.12,y-h*.8];
 S(g,capa);enche(g,roupa);g.save();S(g,capa);g.clip();
 g.fillStyle=som;S(g,[x-h*.02,y-h*.8,x-h*.15,y-h*.45,x-h*.35,y-h*.25,x-h*.62,y-h*.1,x-h*.4,y+h*.05,x-h*.05,y+h*.05,x-h*.04,y-h*.4]);g.fill();
 g.globalAlpha=.6;for(let k=0;k<4;k++){g.beginPath();g.moveTo(x-h*(.02+k*.04),y-h*.7);g.quadraticCurveTo(x-h*(.12+k*.1),y-h*.35,x-h*(.25+k*.09),y-h*.05);tinta(g,lw*.8,mix(som,'#000',.3));}g.globalAlpha=1;
 g.restore();S(g,capa);tinta(g,lw);
 // barra dourada
 g.beginPath();g.moveTo(x-h*.4,y-h*.065);g.quadraticCurveTo(x-h*.12,y-h*.005,x+h*.17,y-h*.04);tinta(g,h*.016,ouro);
 // braço com o cajado
 S(g,[x+h*.1,y-h*.76,x+h*.2,y-h*.6,x+h*.25,y-h*.52,x+h*.2,y-h*.48,x+h*.1,y-h*.6]);enche(g,roupa);tinta(g,lw);
 // capuz
 const cap=[x-h*.13,y-h*.79,x-h*.12,y-h*.92,x-h*.06,y-h*.99,x-h*.13,y-h*1.06,x+h*.02,y-h*1.01,x+h*.1,y-h*.93,x+h*.12,y-h*.79];
 S(g,cap);enche(g,roupa);g.save();S(g,cap);g.clip();g.fillStyle=som;g.fillRect(x-h*.2,y-h*1.1,h*.1,h*.35);g.restore();S(g,cap);tinta(g,lw);
 // luz de contorno (lua à direita)
 g.beginPath();g.moveTo(x+h*.1,y-h*.93);g.quadraticCurveTo(x+h*.14,y-h*.86,x+h*.12,y-h*.79);g.lineTo(x+h*.15,y-h*.45);g.lineTo(x+h*.18,y-h*.03);tinta(g,h*.012,luz);
}
// mago de frente com os braços erguidos (como no mural); x,y = pés
function magoBracos(g,x,y,h,o){o=o||{};const roupa=o.roupa||'#2b3a7a',som=o.som||'#1a2350',ouro=o.ouro||'#e8c56a',lw=o.lw==null?Math.max(1.2,h*.013):o.lw,costas=!!o.costas;
 // mangas erguidas
 for(const l of[-1,1]){const ox=x+l*h*.1,oy=y-h*.7;
  const m=[ox,oy,ox+l*h*.12,oy-h*.18,ox+l*h*.2,oy-h*.32,ox+l*h*.29,oy-h*.36,ox+l*h*.27,oy-h*.24,ox+l*h*.16,oy-h*.08,ox+l*h*.02,oy+h*.06];
  S(g,m);enche(g,roupa);g.save();S(g,m);g.clip();g.fillStyle=som;g.fillRect(ox+(l>0?0:-h*.4),oy-h*.1,h*.4,h*.2);g.restore();S(g,m);tinta(g,lw);
  circ(g,ox+l*h*.24,oy-h*.37,h*.035);enche(g,costas?roupa:'#e9c9ad');tinta(g,lw*.8);}
 // manto
 const man=[x-h*.11,y-h*.72,x-h*.16,y-h*.4,x-h*.22,y-h*.08,x-h*.25,y,x+h*.25,y,x+h*.22,y-h*.08,x+h*.16,y-h*.4,x+h*.11,y-h*.72];
 S(g,man);enche(g,roupa);g.save();S(g,man);g.clip();g.fillStyle=som;g.fillRect(x+h*.04,y-h*.8,h*.3,h*.85);
 if(!costas){g.fillStyle=ouro;g.fillRect(x-h*.025,y-h*.62,h*.05,h*.62);}
 g.fillStyle=ouro;g.fillRect(x-h*.3,y-h*.035,h*.6,h*.025);g.restore();S(g,man);tinta(g,lw);
 // capuz e rosto escuro com olhos
 const cap=[x-h*.12,y-h*.72,x-h*.13,y-h*.86,x-h*.06,y-h*.97,x,y-h*1.0,x+h*.06,y-h*.97,x+h*.13,y-h*.86,x+h*.12,y-h*.72];
 S(g,cap);enche(g,roupa);tinta(g,lw);
 if(!costas){elipse(g,x,y-h*.84,h*.065,h*.085);enche(g,'#07040c');
  for(const l of[-1,1]){elipse(g,x+l*h*.026,y-h*.85,h*.013,h*.009);enche(g,o.olho||'#fff3a8');}}
 else{g.beginPath();g.moveTo(x,y-h*.99);g.lineTo(x,y-h*.74);tinta(g,lw*.8,som);}
}
// busto do mago (close): capuz grande, rosto na sombra com olhos acesos, gola bordada, mãos em concha
function magoBusto(g,x,y,s,o){o=o||{};const roupa=o.roupa||'#2b3a7a',som=o.som||'#18204a',ouro=o.ouro||'#e8c56a',lw=o.lw==null?Math.max(2,s*.012):o.lw;
 // ombros e peito
 const corpo=[x-s*.62,y+s*.62,x-s*.55,y+s*.25,x-s*.32,y+s*.08,x-s*.15,y+s*.02,x+s*.15,y+s*.02,x+s*.34,y+s*.08,x+s*.58,y+s*.28,x+s*.66,y+s*.62];
 S(g,corpo);enche(g,roupa);g.save();S(g,corpo);g.clip();g.fillStyle=som;g.fillRect(x+s*.12,y,s*.7,s*.7);g.restore();S(g,corpo);tinta(g,lw);
 // gola bordada
 g.beginPath();g.moveTo(x-s*.34,y+s*.1);g.quadraticCurveTo(x,y+s*.5,x+s*.36,y+s*.1);tinta(g,s*.06,ouro);tinta(g,lw*.8);
 g.beginPath();g.moveTo(x-s*.34,y+s*.1);g.quadraticCurveTo(x,y+s*.5,x+s*.36,y+s*.1);tinta(g,s*.015,'#a8822e');
 for(let i=0;i<9;i++){const t=(i+.5)/9,bx=lerp(x-s*.3,x+s*.32,t),by=y+s*.1+Math.sin(Math.PI*t)*s*.36;circ(g,bx,by,s*.012);enche(g,'#fff1c0');}
 circ(g,x,y+s*.42,s*.05);enche(g,ouro);tinta(g,lw*.8);circ(g,x,y+s*.42,s*.028);enche(g,'#b06cff');
 // capuz
 const cap=[x-s*.36,y+s*.12,x-s*.42,y-s*.2,x-s*.32,y-s*.52,x-s*.08,y-s*.72,x+s*.1,y-s*.68,x+s*.3,y-s*.52,x+s*.42,y-s*.2,x+s*.38,y+s*.12];
 S(g,cap);enche(g,roupa);g.save();S(g,cap);g.clip();g.fillStyle=som;g.fillRect(x+s*.15,y-s*.8,s*.5,s);
 g.globalAlpha=.6;for(let k=0;k<3;k++){g.beginPath();g.moveTo(x-s*(.3-k*.04),y+s*.1);g.quadraticCurveTo(x-s*(.36-k*.03),y-s*.25,x-s*(.12-k*.04),y-s*.6);tinta(g,lw*.8,'#141a3c');}g.globalAlpha=1;g.restore();
 S(g,cap);tinta(g,lw);
 // abertura do rosto (escuro) com olhos
 const ros=[x-s*.2,y+s*.06,x-s*.24,y-s*.18,x-s*.14,y-s*.4,x,y-s*.46,x+s*.14,y-s*.4,x+s*.24,y-s*.18,x+s*.2,y+s*.06,x,y+s*.14];
 S(g,ros);g.fillStyle=rad(g,x,y-s*.1,s*.05,s*.32,[[0,'#120a1e'],[1,'#030106']]);g.fill();S(g,ros);tinta(g,lw);
 for(const l of[-1,1]){g.save();g.translate(x+l*s*.085,y-s*.14);g.rotate(l*-.12);elipse(g,0,0,s*.05,s*.018);enche(g,o.olho||'#fff3a8');elipse(g,0,0,s*.025,s*.009);enche(g,'#ffffff');g.restore();}
 // mangas e mãos em concha (as orbes flutuam em cima)
 for(const l of[-1,1]){const mx=x+l*s*.42,my=y+s*.55;
  const m=[mx-l*s*.2,y+s*.75,mx-l*s*.05,my-s*.05,mx+l*s*.12,my-s*.12,mx+l*s*.28,my-s*.02,mx+l*s*.26,y+s*.75];
  S(g,m);enche(g,roupa);tinta(g,lw);g.beginPath();g.moveTo(mx-l*s*.05,my-s*.05);g.quadraticCurveTo(mx+l*s*.1,my-s*.2,mx+l*s*.28,my-s*.02);tinta(g,s*.03,ouro);tinta(g,lw*.7);}
 const mao=[x-s*.3,y+s*.44,x-s*.18,y+s*.6,x,y+s*.64,x+s*.18,y+s*.6,x+s*.3,y+s*.44,x+s*.2,y+s*.52,x,y+s*.55,x-s*.2,y+s*.52];
 S(g,mao);enche(g,'#ecc9ab');g.save();S(g,mao);g.clip();g.fillStyle='#c99a7c';g.fillRect(x-s*.4,y+s*.55,s*.8,s*.2);g.restore();S(g,mao);tinta(g,lw);
}
// a jogadora de costas (cabelo preso, capa curta); x,y = pés; h = altura
function jogadora(g,x,y,h,o){o=o||{};const lw=o.lw==null?Math.max(1.4,h*.011):o.lw,cab=o.cabelo||'#3a2630',capa=o.capa||'#b8434f',capaS=mix(capa,'#1d1428',.32),
 roupa=o.roupa||'#2f6f7a',roupaS=mix(roupa,'#1d1428',.3),bota=o.bota||'#4a3022',luz=o.luz||'#ffe0b0';
 // pernas e botas
 for(const l of[-1,1]){P(g,[x+l*h*.02,y-h*.46,x+l*h*.1,y-h*.46,x+l*h*.095,y-h*.04,x+l*h*.03,y-h*.04]);enche(g,'#3b3350');tinta(g,lw);
  P(g,[x+l*h*.025,y-h*.17,x+l*h*.1,y-h*.17,x+l*h*.11,y,x+l*h*.01,y]);enche(g,bota);tinta(g,lw);}
 // braços
 for(const l of[-1,1]){S(g,[x+l*h*.12,y-h*.76,x+l*h*.18,y-h*.6,x+l*h*.19,y-h*.46,x+l*h*.15,y-h*.45,x+l*h*.12,y-h*.6]);enche(g,roupa);tinta(g,lw);
  circ(g,x+l*h*.17,y-h*.44,h*.025);enche(g,'#e9c2a2');tinta(g,lw*.8);}
 // túnica
 const tun=[x-h*.12,y-h*.78,x-h*.13,y-h*.6,x-h*.15,y-h*.42,x+h*.15,y-h*.42,x+h*.13,y-h*.6,x+h*.12,y-h*.78];
 S(g,tun);enche(g,roupa);g.save();S(g,tun);g.clip();g.fillStyle=roupaS;g.fillRect(x+h*.03,y-h*.8,h*.2,h*.4);g.restore();S(g,tun);tinta(g,lw);
 P(g,[x-h*.14,y-h*.5,x+h*.14,y-h*.5,x+h*.14,y-h*.47,x-h*.14,y-h*.47]);enche(g,'#5a3a22');
 // capa curta
 const cp=[x-h*.13,y-h*.79,x-h*.2,y-h*.62,x-h*.24,y-h*.5,x-h*.1,y-h*.53,x+h*.04,y-h*.5,x+h*.16,y-h*.54,x+h*.14,y-h*.79];
 S(g,cp);enche(g,capa);g.save();S(g,cp);g.clip();g.fillStyle=capaS;g.fillRect(x+h*.02,y-h*.8,h*.2,h*.35);g.restore();S(g,cp);tinta(g,lw);
 // cabeça e cabelo (rabo de cavalo)
 const rabo=[x-h*.01,y-h*.86,x-h*.06,y-h*.74,x-h*.09,y-h*.62,x-h*.15,y-h*.56,x-h*.05,y-h*.6,x+h*.03,y-h*.72,x+h*.03,y-h*.86];
 S(g,rabo);enche(g,cab);tinta(g,lw);
 circ(g,x,y-h*.9,h*.075);enche(g,cab);tinta(g,lw);
 g.beginPath();g.arc(x,y-h*.9,h*.075,-1.3,-.2);tinta(g,h*.012,mix(cab,'#ffffff',.35));
 // luz de contorno (o sol à frente, à direita)
 g.beginPath();g.moveTo(x+h*.07,y-h*.93);g.quadraticCurveTo(x+h*.08,y-h*.86,x+h*.06,y-h*.84);g.moveTo(x+h*.14,y-h*.78);g.lineTo(x+h*.15,y-h*.43);tinta(g,h*.01,luz);
}
// ilha flutuante: topo de grama, rocha em cone embaixo com estratos e raízes; devolve a elipse do topo
function ilha(g,cx,ty,w,R,o){o=o||{};const lw=o.lw==null?Math.max(1.2,w*.006):o.lw,tin=o.tinta||INK,ry=w*(o.achata||.13),fundo=w*(o.fundo||.62);
 const rocha=o.rocha||'#b49a82',rochaS=o.rochaS||'#7d6556',grama=o.grama||'#8ccf5e',gramaS=o.gramaS||'#5f9e45',terra=o.terra||'#8a6a4e',cri=o.cristal||'#9fe4ff';
 // rocha de baixo em facetas (fileiras curvas que afinam até a ponta), como um cristal bruto
 const K=w>300?5:w>130?4:3,M=w>300?12:w>130?9:6,tx=cx+w*(o.ponta||.04),ponta=[tx+(R()-.5)*w*.02,ty+ry*.6+fundo],fil=[];
 for(let k=0;k<K;k++){const t=k/K,row=[];
  for(let j=0;j<=M;j++){const u=j/M;
   if(k===0){const a=Math.PI*u;row.push([cx-Math.cos(a)*w*.5,ty+Math.sin(a)*ry]);continue;}
   const xl=lerp(cx-w*.5,tx,t),xr=lerp(cx+w*.5,tx,t),bd=j===0||j===M;
   row.push([lerp(xl,xr,u)+(R()-.5)*w*(bd?.08:.035),ty+ry*.6+Math.pow(t,1.35)*fundo+Math.sin(Math.PI*u)*ry*(1-t)*.85+(R()-.35)*w*(bd?.05:.028)]);}
  fil.push(row);}
 const tris=[];
 for(let k=0;k<K-1;k++)for(let j=0;j<M;j++){const a=fil[k][j],b=fil[k][j+1],c=fil[k+1][j+1],d=fil[k+1][j];if(R()<.5)tris.push([a,b,c],[a,c,d]);else tris.push([a,b,d],[b,c,d]);}
 for(let j=0;j<M;j++)tris.push([fil[K-1][j],fil[K-1][j+1],ponta]);
 const contorno=[];for(let k=0;k<K;k++)contorno.push(fil[k][0][0],fil[k][0][1]);contorno.push(ponta[0],ponta[1]);for(let k=K-1;k>=0;k--)contorno.push(fil[k][M][0],fil[k][M][1]);
 for(let j=M-1;j>0;j--)contorno.push(fil[0][j][0],fil[0][j][1]);
 const tons=[mix(rocha,'#ffffff',.16),rocha,mix(rocha,rochaS,.45),rochaS,mix(rochaS,'#1d1428',.3)],pc=o.cristais==null?.09:o.cristais;
 for(const T of tris){const mx=(T[0][0]+T[1][0]+T[2][0])/3,my=(T[0][1]+T[1][1]+T[2][1])/3;
  const i=clamp(Math.round((mx-cx)/(w*.5)*1.35+1.35+(my-ty)/(fundo+ry)*1.4+(R()-.5)*1.1),0,4),ehC=R()<pc;
  g.beginPath();g.moveTo(T[0][0],T[0][1]);g.lineTo(T[1][0],T[1][1]);g.lineTo(T[2][0],T[2][1]);g.closePath();
  g.fillStyle=ehC?mix(cri,tons[i],.3):tons[i];g.fill();g.lineWidth=Math.max(.5,lw*.45);g.strokeStyle=ehC?'rgba(255,255,255,.55)':'rgba(255,255,255,.15)';g.stroke();}
 g.save();P(g,contorno);g.clip();
 if(w>90)reticula(g,cx-w*.55,ty,w*1.1,fundo*1.15,Math.max(3,w*.012),(px,py)=>clamp((py-ty-ry)/(fundo*.9),0,1)*Math.max(1,w*.006)*1.2,rgba('#2a1a26',.32));
 // faixa de terra sob a grama
 g.beginPath();g.moveTo(cx-w*.5,ty);for(let j=0;j<=M;j++){const a=Math.PI*j/M;g.lineTo(cx-Math.cos(a)*w*.5,ty+Math.sin(a)*ry+w*.035);}g.lineTo(cx+w*.5,ty);g.closePath();enche(g,terra);
 g.restore();
 // cristais pendurados
 const nc=o.pontas==null?(w>220?3:w>110?2:1):o.pontas;
 for(let i=0;i<nc;i++){const row=fil[Math.max(1,K-1-(i%2))],j=1+Math.floor(R()*(M-1)),p=row[j];cristalPendente(g,p[0],p[1]-w*.012,w*(.08+.07*R()),w*(.03+.015*R()),cri,lw,tin);}
 // raízes penduradas
 g.globalAlpha=.85;for(let k=0;k<(o.raizes==null?5:o.raizes);k++){const t=.12+.76*R(),a=Math.PI*t,rx=cx-Math.cos(a)*w*.46,ry2=ty+Math.sin(a)*ry+w*.03;
  g.beginPath();g.moveTo(rx,ry2);g.quadraticCurveTo(rx+(R()-.5)*w*.04,ry2+w*.06,rx+(R()-.5)*w*.05,ry2+w*(.06+.1*R()));tinta(g,lw*.9,o.raiz||'#5a4030');}g.globalAlpha=1;
 P(g,contorno);tinta(g,lw,tin);
 // topo de grama
 elipse(g,cx,ty,w*.5,ry);g.fillStyle=rad(g,cx-w*.1,ty-ry*.3,w*.05,w*.55,[[0,mix(grama,'#ffffff',.18)],[.7,grama],[1,gramaS]]);g.fill();tinta(g,lw,tin);
 // tufos pendurados na borda
 g.fillStyle=gramaS;for(let k=0;k<10;k++){const t=.05+.9*k/9,a=Math.PI*t,bx=cx-Math.cos(a)*w*.5,by=ty+Math.sin(a)*ry;g.beginPath();g.moveTo(bx-w*.015,by);g.quadraticCurveTo(bx,by+w*(.02+.02*R()),bx+w*.015,by);g.fill();}
 return{cx,cy:ty,rx:w*.5,ry};
}
// cristal pendurado (prisma com face de sombra e reflexo); x,y = topo, l = comprimento
function cristalPendente(g,x,y,l,lar,cor,lw,tin){const pts=[x-lar*.5,y,x+lar*.5,y,x+lar*.42,y+l*.62,x+lar*.05,y+l,x-lar*.4,y+l*.66];
 P(g,pts);g.fillStyle=lin(g,x-lar*.5,y,x+lar*.5,y+l,[[0,mix(cor,'#ffffff',.5)],[.5,cor],[1,mix(cor,'#1d1428',.35)]]);g.fill();
 P(g,[x+lar*.08,y,x+lar*.5,y,x+lar*.42,y+l*.62,x+lar*.05,y+l]);g.fillStyle=rgba(mix(cor,'#1d1428',.55),.45);g.fill();
 g.beginPath();g.moveTo(x-lar*.24,y+l*.1);g.lineTo(x-lar*.17,y+l*.55);tinta(g,Math.max(.8,lar*.1),'rgba(255,255,255,.75)');
 P(g,pts);tinta(g,lw*.9,tin);}
// cachoeira caindo da borda
function cachoeira(g,x,y,w,h){g.fillStyle=lin(g,0,y,0,y+h,[[0,'rgba(170,220,255,.95)'],[.7,'rgba(200,235,255,.6)'],[1,'rgba(220,240,255,0)']]);
 g.beginPath();g.moveTo(x-w/2,y);g.lineTo(x+w/2,y);g.lineTo(x+w*.7,y+h);g.lineTo(x-w*.7,y+h);g.closePath();g.fill();
 g.globalAlpha=.8;for(let i=0;i<5;i++){const xx=x-w*.4+w*.8*i/4;g.beginPath();g.moveTo(xx,y+2);g.lineTo(xx+(i-2)*w*.06,y+h*.75);tinta(g,Math.max(1,w*.06),'#ffffff');}g.globalAlpha=1;
 g.beginPath();g.moveTo(x-w/2,y);g.lineTo(x-w*.62,y+h*.6);g.moveTo(x+w/2,y);g.lineTo(x+w*.62,y+h*.6);tinta(g,Math.max(1,w*.05),'rgba(29,20,40,.5)');}
// rio (faixa com largura variável); pts = [x,y,...]; larg = [l0,...] por ponto
function rio(g,pts,larg,o){o=o||{};const n=pts.length>>1,E=[],D=[];
 for(let i=0;i<n;i++){const i0=Math.max(0,i-1),i1=Math.min(n-1,i+1);let dx=pts[2*i1]-pts[2*i0],dy=pts[2*i1+1]-pts[2*i0+1];const l=Math.hypot(dx,dy)||1;dx/=l;dy/=l;
  const w=larg[i]/2;E.push(pts[2*i]-dy*w,pts[2*i+1]+dx*w);D.push(pts[2*i]+dy*w,pts[2*i+1]-dx*w);}
 const contorno=E.slice();for(let i=n-1;i>=0;i--)contorno.push(D[2*i],D[2*i+1]);
 S(g,contorno);enche(g,o.cor||'#5fb6e8');
 // água em escamas de onda (seigaiha)
 let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(let i=0;i<contorno.length;i+=2){x0=Math.min(x0,contorno[i]);x1=Math.max(x1,contorno[i]);y0=Math.min(y0,contorno[i+1]);y1=Math.max(y1,contorno[i+1]);}
 g.save();S(g,contorno);g.clip();seigaiha(g,x0,y0,x1-x0,y1-y0,o.onda||clamp(Math.max(...larg)*.32,9,34),o.cor||'#5fb6e8',o.brilho||'#d8f2ff');g.restore();
 if(o.lw!==0){S(g,E,false);tinta(g,o.lw||2,o.tinta);S(g,D,false);tinta(g,o.lw||2,o.tinta);}
}
// linhas de foco (cunhas pretas vindo das bordas até perto do centro)
function linhasFoco(g,cx,cy,w,h,r0,n,R,cor){const Rm=Math.hypot(w,h);g.fillStyle=cor||INK;g.beginPath();
 for(let i=0;i<n;i++){const a=R()*TAU,da=.003+.011*R(),ri=r0*(1+.6*R());
  g.moveTo(cx+Math.cos(a)*ri,cy+Math.sin(a)*ri);g.lineTo(cx+Math.cos(a-da)*Rm,cy+Math.sin(a-da)*Rm);g.lineTo(cx+Math.cos(a+da)*Rm,cy+Math.sin(a+da)*Rm);g.closePath();}
 g.fill();}
// ruínas (silhueta de cidade quebrada)
function ruinas(g,x,y,w,h,R,cor){g.fillStyle=cor;g.beginPath();g.moveTo(x,y);let xx=x;
 while(xx<x+w){const bw=w*(.03+.05*R()),bh=h*(.25+.75*R());g.lineTo(xx,y-bh);
  if(R()<.5){g.lineTo(xx+bw*.3,y-bh-h*.1*R());g.lineTo(xx+bw*.6,y-bh+h*.06);}g.lineTo(xx+bw,y-bh*(.6+.4*R()));xx+=bw;}
 g.lineTo(x+w,y);g.closePath();g.fill();}
// névoa roxa (bolhas suaves com contorno de redemoinho)
function nevoa(g,x,y,w,h,R,o){o=o||{};const cor=o.cor||'#9b5be0',n=o.n||14,alfa=o.alfa||.7;
 for(let i=0;i<n;i++){const cx=x+w*R(),cy=y+h*(.3+.7*R()),r=h*(.25+.35*R());
  g.fillStyle=rad(g,cx,cy,r*.1,r,[[0,rgba(o.miolo||'#c58bff',alfa)],[.6,rgba(cor,alfa*.75)],[1,rgba(cor,0)]]);circ(g,cx,cy,r);g.fill();}
 if(o.espiral!==false){g.globalAlpha=o.alfaLinha||.55;for(let i=0;i<(o.espirais||5);i++){const cx=x+w*R(),cy=y+h*(.3+.6*R()),r=h*(.12+.18*R());
  g.beginPath();for(let k=0;k<=30;k++){const a=k/30*TAU*1.2,rr=r*(1-k/38);const px=cx+Math.cos(a)*rr,py=cy+Math.sin(a)*rr*.7;k?g.lineTo(px,py):g.moveTo(px,py);}tinta(g,Math.max(1.5,h*.012),o.linha||'#e3c2ff');}g.globalAlpha=1;}
}
// árvore seca (galhos recursivos)
function arvoreSeca(g,x,y,s,R,cor){const galho=(x0,y0,a,l,w,d)=>{const x1=x0+Math.cos(a)*l,y1=y0+Math.sin(a)*l;g.beginPath();g.moveTo(x0,y0);
  g.quadraticCurveTo((x0+x1)/2+(R()-.5)*l*.3,(y0+y1)/2,x1,y1);tinta(g,w,cor||'#4a3a40');
  if(d>0){const n=d>2?2:2+(R()<.5?1:0);for(let i=0;i<n;i++)galho(x1,y1,a+(R()-.5)*1.3+(i-(n-1)/2)*.5,l*(.62+.15*R()),w*.62,d-1);}};
 galho(x,y,-Math.PI/2+(R()-.5)*.2,s*.35,s*.05,5);}
// onomatopeia: letras grandes com contorno grosso, inclinadas, cada uma num tamanho
function onomatopeia(g,txt,x,y,tam,rot,cor,borda,esc){g.save();g.translate(x,y);g.rotate(rot||0);g.scale(esc||1,esc||1);g.transform(1,0,-.2,1,0,0);
 g.textBaseline='middle';g.textAlign='left';g.lineJoin='round';const ch=[...txt];const sz=ch.map((c,i)=>tam*(.75+.45*Math.sin(Math.PI*(i+.5)/ch.length)));
 let tot=0;const ws=ch.map((c,i)=>{g.font='900 '+sz[i]+'px "Arial Black","Roboto",system-ui,sans-serif';const w=g.measureText(c).width*.92;tot+=w;return w;});
 let px=-tot/2;for(let pass=0;pass<3;pass++){px=-tot/2;ch.forEach((c,i)=>{g.font='900 '+sz[i]+'px "Arial Black","Roboto",system-ui,sans-serif';const dy=(i%2?1:-1)*tam*.06;
  if(pass===0){g.lineWidth=sz[i]*.3;g.strokeStyle=INK;g.strokeText(c,px,dy);}else if(pass===1){g.lineWidth=sz[i]*.14;g.strokeStyle=borda||'#ffffff';g.strokeText(c,px,dy);}
  else{g.fillStyle=cor;g.fillText(c,px,dy);}px+=ws[i];});}
 g.restore();}
// ---------- peças menores ----------
function aldeia(g,x,y,n,s,R,o){o=o||{};const cs=[];for(let i=0;i<n;i++)cs.push([x+(R()-.5)*s*n*.9,y+(R()-.5)*s*.9]);cs.sort((a,b)=>a[1]-b[1]);
 const tetos=o.tetos||['#d9534a','#4a6fd1','#3f9a6a','#9a5a3a','#c4643a'];
 for(const[cx,cy]of cs)casa(g,cx,cy,s*(.8+.4*R()),s*(.6+.3*R()),{teto:tetos[Math.floor(R()*tetos.length)],lw:o.lw==null?Math.max(.8,s*.06):o.lw,parede:o.parede,paredeS:o.paredeS,janela:o.janela,luzJanela:o.luzJanela,semPorta:s<20,tinta:o.tinta});}
function floresta(g,x,y,w,n,s,R,o){const ts=[];for(let i=0;i<n;i++)ts.push([x+R()*w,y+(R()-.5)*s*.5,s*(.7+.6*R()),R()<.35]);ts.sort((a,b)=>a[1]-b[1]);
 for(const[tx,ty,ss,pin]of ts){if(pin)pinheiro(g,tx,ty,ss*1.2,R,o);else arvore(g,tx,ty,ss,R,Object.assign({retic:false},o));}}
function flores(g,x,y,w,h,n,R,cores){for(let i=0;i<n;i++){const fx=x+R()*w,fy=y+R()*h,r=1.6+R()*2.4;circ(g,fx,fy,r);enche(g,cores[Math.floor(R()*cores.length)]);g.lineWidth=.8;g.strokeStyle=INK;g.stroke();}}
function sentado(g,x,y,h,o){o=o||{};const lw=Math.max(1.2,h*.03);
 S(g,[x-h*.28,y,x-h*.24,y-h*.35,x-h*.12,y-h*.55,x+h*.12,y-h*.55,x+h*.24,y-h*.35,x+h*.28,y]);enche(g,o.roupa||'#c25a5a');tinta(g,lw);
 circ(g,x,y-h*.72,h*.19);enche(g,o.cabelo||'#4a3428');tinta(g,lw);if(o.coque){circ(g,x,y-h*.92,h*.09);enche(g,o.cabelo||'#4a3428');tinta(g,lw);}}
function ponteVermelha(g,x0,y0,x1,y1,alt,lw){const ar=(t)=>[lerp(x0,x1,t),lerp(y0,y1,t)-Math.sin(Math.PI*t)*alt];
 const n=16,cima=[],baixo=[];for(let i=0;i<=n;i++){const[x,y]=ar(i/n);cima.push(x,y);baixo.push(x,y+alt*.18);}
 const deck=cima.concat(baixo.slice().reverse().flatMap((v,i,a)=>i%2?[]:[a[i+1],a[i]]).reverse());void deck;
 g.beginPath();g.moveTo(cima[0],cima[1]);for(let i=2;i<cima.length;i+=2)g.lineTo(cima[i],cima[i+1]);for(let i=baixo.length-2;i>=0;i-=2)g.lineTo(baixo[i],baixo[i+1]);g.closePath();enche(g,'#c8423a');tinta(g,lw);
 // corrimão e postes
 for(let i=0;i<=n;i+=2){const[x,y]=ar(i/n);g.beginPath();g.moveTo(x,y);g.lineTo(x,y-alt*.35);tinta(g,lw*1.6,'#d9534a');tinta(g,lw*.6);}
 g.beginPath();for(let i=0;i<=n;i++){const[x,y]=ar(i/n);i?g.lineTo(x,y-alt*.33):g.moveTo(x,y-alt*.33);}tinta(g,lw*2.2,'#d9534a');tinta(g,lw*.7);
 g.beginPath();for(let i=0;i<=n;i++){const[x,y]=ar(i/n);i?g.lineTo(x,y+alt*.18):g.moveTo(x,y+alt*.18);}tinta(g,lw*1.2,'#7a2a26');}
function barco(g,x,y,s){const lw=Math.max(1,s*.04);P(g,[x-s*.5,y-s*.12,x+s*.5,y-s*.12,x+s*.36,y+s*.05,x-s*.38,y+s*.05]);enche(g,'#8a5a3a');tinta(g,lw);
 g.beginPath();g.moveTo(x,y-s*.12);g.lineTo(x,y-s*.85);tinta(g,lw*1.2);P(g,[x+s*.02,y-s*.82,x+s*.38,y-s*.2,x+s*.02,y-s*.18]);enche(g,'#fff6e6');tinta(g,lw);
 P(g,[x-s*.02,y-s*.7,x-s*.3,y-s*.2,x-s*.02,y-s*.18]);enche(g,'#e8d8c0');tinta(g,lw);}
function bandeirinhas(g,x0,y0,x1,y1,curva,n,R,lw){g.beginPath();g.moveTo(x0,y0);g.quadraticCurveTo((x0+x1)/2,(y0+y1)/2+curva,x1,y1);tinta(g,lw*.7);
 const cores=['#e05a6a','#e8c56a','#4a8fe0','#5ab870','#c07ad8'];for(let i=1;i<n;i++){const t=i/n,x=(1-t)*(1-t)*x0+2*t*(1-t)*(x0+x1)/2+t*t*x1,y=(1-t)*(1-t)*y0+2*t*(1-t)*((y0+y1)/2+curva)+t*t*y1;
  P(g,[x-7,y,x+7,y,x,y+15]);enche(g,cores[i%cores.length]);tinta(g,lw*.5);}}
function pipa(g,x,y,s,fioX,fioY){g.beginPath();g.moveTo(x,y+s*.6);g.quadraticCurveTo((x+fioX)/2+30,(y+fioY)/2,fioX,fioY);tinta(g,1.2,'rgba(29,20,40,.7)');
 P(g,[x,y-s*.6,x+s*.42,y,x,y+s*.6,x-s*.42,y]);enche(g,'#e05a6a');g.save();P(g,[x,y-s*.6,x+s*.42,y,x,y+s*.6,x-s*.42,y]);g.clip();P(g,[x,y-s,x+s,y,x,y]);enche(g,'#e8c56a');g.restore();
 P(g,[x,y-s*.6,x+s*.42,y,x,y+s*.6,x-s*.42,y]);tinta(g,2);
 g.beginPath();g.moveTo(x,y+s*.6);for(let i=1;i<=5;i++)g.lineTo(x+Math.sin(i*1.3)*8,y+s*.6+i*s*.22);tinta(g,1.4);
 for(let i=1;i<=4;i++){const bx=x+Math.sin((i+.5)*1.3)*8,by=y+s*.6+(i+.5)*s*.22;P(g,[bx-5,by-4,bx+5,by+4,bx+5,by-4,bx-5,by+4]);enche(g,i%2?'#4a8fe0':'#e05a6a');}}
function chao(g,x,y,w,h,cor,linha){g.fillStyle=cor;g.fillRect(x,y,w,h);g.globalAlpha=.35;for(let r=0;r<10;r++){const yy=y+h*Math.pow(r/10,1.6);g.beginPath();g.moveTo(x,yy);g.lineTo(x+w,yy);tinta(g,1,linha);
  const n=8+r*3;for(let c=0;c<n;c++){const xx=x+w*(c+(r%2)*.5)/n;g.beginPath();g.moveTo(xx,yy);g.lineTo(xx+(xx-(x+w/2))*.08,yy+h*.06);tinta(g,1,linha);}}g.globalAlpha=1;}
// rachadura (fenda): linha principal em zigue-zague + ramos; cada linha tem a janela de crescimento [a,b] (0..1 do total)
function geraFenda(seed,x0,y0,x1,y1,n,amp,ramos,w0,w1){const R=rng(seed),L=[];const p=[];
 const dx=x1-x0,dy=y1-y0,len=Math.hypot(dx,dy),nx=-dy/len,ny=dx/len;
 for(let i=0;i<=n;i++){const t=i/n,j=(i===0||i===n)?0:(R()-.5)*2*amp*(.4+.6*t);p.push(+(x0+dx*t+nx*j).toFixed(1),+(y0+dy*t+ny*j).toFixed(1));}
 L.push({p,a:0,b:.75,w0,w1});
 for(let k=0;k<ramos;k++){const i=1+Math.floor(R()*(n-2)),t=i/n,bx=p[2*i],by=p[2*i+1],ang=Math.atan2(dy,dx)+(R()<.5?-1:1)*(.6+.7*R()),bl=len*(.12+.18*R())*(.5+t);
  const q=[bx,by];const m=4+Math.floor(R()*3);for(let s=1;s<=m;s++){const tt=s/m;q.push(+(bx+Math.cos(ang)*bl*tt+(R()-.5)*amp*.5).toFixed(1),+(by+Math.sin(ang)*bl*tt+(R()-.5)*amp*.5).toFixed(1));}
  L.push({p:q,a:.75*t,b:Math.min(1,.75*t+.35),w0:lerp(w0,w1,t)*.45,w1:1});}
 return L;}
const pontoFenda=(L,f)=>{const p=L[0].p,n=p.length/2-1,i=Math.min(n-1,Math.floor(f*n)),t=f*n-i;return[lerp(p[2*i],p[2*i+2],t),lerp(p[2*i+1],p[2*i+3],t)];};

// ---------- geometria ornamental ----------
// espiral que enrola para dentro (nuvens, fumaça, ornamentos); só monta o caminho
function espiral(g,x,y,r,a0,voltas){const N=Math.max(12,Math.round(voltas*24));for(let k=0;k<=N;k++){const f=k/N,a=a0+f*voltas*TAU,rr=r*(1-.78*f),px=x+Math.cos(a)*rr,py=y+Math.sin(a)*rr;k?g.lineTo(px,py):g.moveTo(px,py);}}
function mdc(a,b){return b?mdc(b,a%b):a;}
// polígono estrelado {n/k} (k=1: polígono comum); só monta o caminho
function estrelaPol(g,x,y,r,n,k,a0){a0=a0||0;g.beginPath();const c=mdc(n,k),m=n/c;
 for(let q=0;q<c;q++)for(let i=0;i<=m;i++){const j=(q+i*k)%n,a=a0+j/n*TAU,px=x+Math.cos(a)*r,py=y+Math.sin(a)*r;i?g.lineTo(px,py):g.moveTo(px,py);}}
// escamas de onda (seigaiha): fileiras de círculos concêntricos sobrepostas; desenhar dentro de um recorte
function seigaiha(g,x,y,w,h,s,c1,c2){const r=s/2,dy=r*.5,an=[1,.78,.56,.34,.12];let k=0;g.lineWidth=Math.max(.7,r*.085);
 for(let yy=y-r*.5;yy<y+h+r;yy+=dy,k++){const off=(k%2)*r;g.beginPath();
  for(let xx=x-s+off;xx<x+w+s;xx+=s){g.moveTo(xx+r,yy);g.arc(xx,yy,r,0,TAU);}g.fillStyle=c1;g.fill();
  g.beginPath();for(let xx=x-s+off;xx<x+w+s;xx+=s)for(const a of an){g.moveTo(xx+r*a,yy);g.arc(xx,yy,r*a,0,TAU);}g.strokeStyle=c2;g.stroke();}}
// círculo mágico das nove orbes: enneagramas {9/4} e {9/2}, anéis com marcas, losangos e os nove encaixes (luz em duas passadas)
function circuloMagico(g,x,y,r,o){o=o||{};const cor=o.cor||'#ffe7a8',lw=o.lw||Math.max(1.2,r*.011),n=9,a0=-Math.PI/2;
 const luz=(w,a)=>{g.lineWidth=w*3.4;g.strokeStyle=rgba(cor,.16*a);g.stroke();g.lineWidth=w;g.strokeStyle=rgba(cor,.95*a);g.stroke();};
 for(const k of[1,.94,.64,.58,.22]){circ(g,x,y,r*k);luz(lw*(k===1?1.5:1),1);}
 g.beginPath();const m=n*12;for(let i=0;i<m;i++){if(i%12===0)continue;const a=i/m*TAU+a0,l=i%3?.022:.045;g.moveTo(x+Math.cos(a)*r*.94,y+Math.sin(a)*r*.94);g.lineTo(x+Math.cos(a)*r*(.94+l),y+Math.sin(a)*r*(.94+l));}luz(lw*.7,.85);
 g.beginPath();for(let i=0;i<n*2;i++){const a=(i+.5)/(n*2)*TAU+a0,c=r*.61,px=x+Math.cos(a)*c,py=y+Math.sin(a)*c,d=r*.024,ca=Math.cos(a),sa=Math.sin(a);
  g.moveTo(px+ca*d*1.6,py+sa*d*1.6);g.lineTo(px-sa*d,py+ca*d);g.lineTo(px-ca*d*1.6,py-sa*d*1.6);g.lineTo(px+sa*d,py-ca*d);g.closePath();}luz(lw*.6,.8);
 estrelaPol(g,x,y,r*.94,n,4,a0);luz(lw,1);
 estrelaPol(g,x,y,r*.58,n,2,a0+Math.PI/n);luz(lw*.85,.9);
 estrelaPol(g,x,y,r*.22,6,1,0);luz(lw*.7,.8);estrelaPol(g,x,y,r*.2,3,1,a0);luz(lw*.6,.75);estrelaPol(g,x,y,r*.2,3,1,-a0);luz(lw*.6,.75);
 for(let i=0;i<n;i++){const a=a0+i/n*TAU,px=x+Math.cos(a)*r*.94,py=y+Math.sin(a)*r*.94;circ(g,px,py,r*.075);g.fillStyle=o.fundo||'rgba(18,10,32,.85)';g.fill();luz(lw,1);
  if(o.cores){circ(g,px,py,r*.04);g.fillStyle=rgba(COR_ORBE[ORBES[i]],.9);g.fill();}}}
// rosácea de vitral: anéis de vidros coloridos com chumbo escuro, pétalas góticas, moldura de pedra e reflexo
function vitral(g,x,y,r,R,o){o=o||{};const cores=o.cores||['#3b4fd8','#8a3fd0','#d8487a','#f0c040','#2fa6b8','#e07a2a','#5ab85a'],ch=o.chumbo||'#120a1a',lw=Math.max(1.5,r*.014);
 circ(g,x,y,r*1.05);enche(g,ch);
 [[0,.2,1],[.2,.46,9],[.46,.72,18],[.72,1,27]].forEach(([r0,r1,n],ai)=>{for(let i=0;i<n;i++){const a0=i/n*TAU-Math.PI/2,a1=(i+1)/n*TAU-Math.PI/2;
  if(r0===0)circ(g,x,y,r*r1);else{g.beginPath();g.arc(x,y,r*r1,a0,a1);g.arc(x,y,r*r0,a1,a0,true);g.closePath();}
  const c=cores[(i*(ai+2)+ai*3)%cores.length],am=(a0+a1)/2,rm=r*(r0+r1)/2;
  g.fillStyle=rad(g,x+Math.cos(am)*rm*.9,y+Math.sin(am)*rm*.9,0,r*(r1-r0)*1.2+r*.1,[[0,mix(c,'#ffffff',.25+.22*R())],[1,c]]);g.fill();g.lineWidth=lw*1.6;g.strokeStyle=ch;g.stroke();}});
 const petalas=()=>{g.beginPath();for(let i=0;i<9;i++){const a=i/9*TAU-Math.PI/2,px=x+Math.cos(a)*r*.46,py=y+Math.sin(a)*r*.46;g.moveTo(px+r*.17,py);g.arc(px,py,r*.17,0,TAU);}};
 petalas();g.lineWidth=lw*2.4;g.strokeStyle=ch;g.stroke();petalas();g.lineWidth=lw*.6;g.strokeStyle=rgba('#f0d890',.5);g.stroke();
 circ(g,x,y,r*1.05);g.lineWidth=r*.07;g.strokeStyle=o.pedra||'#5a4a6a';g.stroke();circ(g,x,y,r*1.09);g.lineWidth=lw*1.4;g.strokeStyle=ch;g.stroke();circ(g,x,y,r*1.01);g.stroke();
 g.save();g.globalCompositeOperation='lighter';g.fillStyle=rad(g,x-r*.3,y-r*.35,0,r*.9,[[0,'rgba(255,255,255,.18)'],[1,'rgba(255,255,255,0)']]);g.fillRect(x-r,y-r,r*2,r*2);g.restore();}
// ---------- peças dos biomas ----------
function palmeira(g,x,y,s,R,o){o=o||{};const lw=o.lw==null?Math.max(1,s*.02):o.lw,tin=o.tinta||INK,tx=x+s*.18,ty=y-s;
 for(let i=0;i<7;i++){const t0=i/7,t1=(i+1)/7,c0=lerp(x,tx,t0)+Math.sin(t0*Math.PI)*s*.07,c1=lerp(x,tx,t1)+Math.sin(t1*Math.PI)*s*.07,w0=s*.05*(1-t0*.4),w1=s*.05*(1-t1*.4);
  P(g,[c0-w0,lerp(y,ty,t0),c0+w0,lerp(y,ty,t0),c1+w1*1.15,lerp(y,ty,t1),c1-w1*1.15,lerp(y,ty,t1)]);enche(g,i%2?'#9a6a3e':'#b8844e');tinta(g,lw*.8,tin);}
 for(let k=0;k<7;k++){const a=-Math.PI/2+(k-3)*.52+(R()-.5)*.15,l=s*(.42+.12*R()),cai=.45+.35*Math.abs(k-3)/3,ex=tx+Math.cos(a)*l,ey=ty+Math.sin(a)*l*.45+l*cai*.55,mx=tx+Math.cos(a)*l*.55,my=ty+Math.sin(a)*l*.55-l*.12;
  const nx=-(ey-ty),ny=ex-tx,nl=Math.hypot(nx,ny)||1,lar=s*.07;
  g.beginPath();g.moveTo(tx,ty);g.quadraticCurveTo(mx+nx/nl*lar,my+ny/nl*lar,ex,ey);g.quadraticCurveTo(mx-nx/nl*lar,my-ny/nl*lar,tx,ty);g.closePath();enche(g,k%2?(o.fol||'#4f9a57'):(o.folS||'#3a7a48'));tinta(g,lw*.8,tin);
  g.beginPath();g.moveTo(tx,ty);g.quadraticCurveTo(mx,my,ex,ey);tinta(g,lw*.5,'rgba(29,20,40,.5)');}
 circ(g,tx,ty,s*.04);enche(g,'#6a4a2a');}
function cacto(g,x,y,s,o){o=o||{};const lw=o.lw==null?Math.max(1,s*.04):o.lw,cor=o.cor||'#5aa05a',r=s*.09;
 const tubo=(x0,y0,x1,y1,rr)=>{g.beginPath();g.moveTo(x0,y0);g.lineTo(x1,y1);g.lineCap='round';g.lineWidth=rr*2+lw*2;g.strokeStyle=INK;g.stroke();g.lineWidth=rr*2;g.strokeStyle=cor;g.stroke();};
 tubo(x-s*.18,y-s*.58,x-s*.18,y-s*.32,r*.75);tubo(x-s*.18,y-s*.32,x,y-s*.32,r*.75);tubo(x+s*.17,y-s*.74,x+s*.17,y-s*.46,r*.75);tubo(x+s*.17,y-s*.46,x,y-s*.46,r*.75);tubo(x,y,x,y-s,r);
 g.beginPath();g.moveTo(x+r*.4,y-s*.05);g.lineTo(x+r*.4,y-s*.94);g.moveTo(x-r*.35,y-s*.08);g.lineTo(x-r*.35,y-s*.9);tinta(g,Math.max(.7,lw*.6),'#3a7a44');}
// pirâmide de degraus (frente, lado de sombra e topo de cada degrau), escadaria e templo com ponta de ouro
function piramide(g,x,y,w,n,o){o=o||{};const lw=o.lw==null?Math.max(1,w*.012):o.lw,cor=o.cor||'#ebc98c',som=o.som||'#b88a52',tin=o.tinta||INK,th=w*.12,dx=w*.08,dy=-w*.05;
 for(let i=0;i<n;i++){const fw=w*(1-i*.19),xl=x-fw/2,xr=x+fw/2,yb=y-i*th,yt=yb-th;
  P(g,[xr,yb,xr+dx,yb+dy,xr+dx,yt+dy,xr,yt]);enche(g,som);tinta(g,lw,tin);
  P(g,[xl,yt,xr,yt,xr+dx,yt+dy,xl+dx,yt+dy]);enche(g,mix(cor,'#ffffff',.32));tinta(g,lw,tin);
  P(g,[xl,yb,xr,yb,xr,yt,xl,yt]);enche(g,cor);tinta(g,lw,tin);
  g.beginPath();const nb=Math.max(2,Math.round(fw/(w*.1)));for(let k=1;k<nb;k++){const xx=xl+fw*(k+(i%2)*.5)/nb;if(xx<xr-1){g.moveTo(xx,yb);g.lineTo(xx,yt);}}g.moveTo(xl,(yb+yt)/2);g.lineTo(xr,(yb+yt)/2);
  g.globalAlpha=.35;tinta(g,Math.max(.6,lw*.6),som);g.globalAlpha=1;}
 const sw=w*.13,top=y-n*th;P(g,[x-sw/2,y,x+sw/2,y,x+sw*.3,top,x-sw*.3,top]);enche(g,mix(cor,som,.35));tinta(g,lw,tin);
 g.beginPath();for(let k=1;k<n*3;k++){const f=k/(n*3),yy=lerp(y,top,f),ww=lerp(sw/2,sw*.3,f);g.moveTo(x-ww,yy);g.lineTo(x+ww,yy);}tinta(g,Math.max(.6,lw*.6),'rgba(29,20,40,.5)');
 const tw=w*(1-n*.19)*.75;P(g,[x-tw/2,top,x+tw/2,top,x+tw/2,top-th*.9,x-tw/2,top-th*.9]);enche(g,cor);tinta(g,lw,tin);
 g.fillStyle='#2a1a20';g.fillRect(x-tw*.15,top-th*.62,tw*.3,th*.62);
 P(g,[x-tw*.62,top-th*.9,x,top-th*1.9,x+tw*.62,top-th*.9]);enche(g,o.ouro||'#f0c850');tinta(g,lw,tin);P(g,[x,top-th*1.9,x+tw*.62,top-th*.9,x+tw*.1,top-th*.9]);enche(g,'rgba(138,90,16,.35)');}
function obelisco(g,x,y,w,h,o){o=o||{};const lw=o.lw==null?Math.max(1,w*.06):o.lw,cor=o.cor||'#ebc98c',som=o.som||'#b88a52',tin=o.tinta||INK;
 P(g,[x+w*.1,y,x+w/2,y-w*.15,x+w*.38,y-h-w*.1,x+w*.06,y-h]);enche(g,som);tinta(g,lw,tin);
 P(g,[x-w/2,y,x+w*.1,y,x+w*.06,y-h,x-w*.36,y-h]);enche(g,cor);tinta(g,lw,tin);
 P(g,[x-w*.36,y-h,x+w*.06,y-h,x+w*.38,y-h-w*.1,x-w*.02,y-h-w*.8]);enche(g,o.ouro||'#f0c850');tinta(g,lw,tin);
 g.globalAlpha=.55;for(let i=0;i<4;i++){const gy=y-h*(.22+.18*i),gx=x-w*.15;if(i%2){circ(g,gx,gy,w*.1);tinta(g,lw*.6,som);}else{P(g,[gx-w*.11,gy+w*.08,gx,gy-w*.1,gx+w*.11,gy+w*.08]);tinta(g,lw*.6,som);}}g.globalAlpha=1;}
function arvorePantano(g,x,y,s,R,o){o=o||{};const lw=o.lw==null?Math.max(1,s*.018):o.lw,tr=o.tronco||'#4a3a34',tin=o.tinta||INK;
 for(let k=0;k<5;k++){const dx=(k-2)*s*.12+(R()-.5)*s*.04;g.beginPath();g.moveTo(x+dx*.25,y-s*.22);g.quadraticCurveTo(x+dx*1.3,y-s*.25,x+dx*1.6,y);tinta(g,s*.03+lw*2,tin);tinta(g,s*.03,tr);}
 g.beginPath();g.moveTo(x-s*.05,y-s*.2);g.bezierCurveTo(x-s*.12,y-s*.45,x+s*.08,y-s*.55,x-s*.03,y-s*.78);g.lineTo(x+s*.05,y-s*.78);g.bezierCurveTo(x+s*.15,y-s*.55,x-s*.02,y-s*.45,x+s*.06,y-s*.2);g.closePath();enche(g,tr);tinta(g,lw,tin);
 const cop={fol:'#5f7f46',som:'#3a5432',luz:'#86a660',lw,tinta:tin};
 copa(g,x-s*.18,y-s*.76,s*.22,R,cop);copa(g,x+s*.17,y-s*.8,s*.2,R,cop);copa(g,x,y-s*.92,s*.25,R,cop);
 g.globalAlpha=.85;g.beginPath();for(let k=0;k<10;k++){const mx=x+(R()-.5)*s*.62,my=y-s*(.7+.14*R()),ml=s*(.12+.2*R());g.moveTo(mx,my);for(let j=1;j<=5;j++)g.lineTo(mx+Math.sin(j*1.7+k)*s*.012,my+ml*j/5);}tinta(g,Math.max(.8,s*.011),'#9ab878');g.globalAlpha=1;}
function juncos(g,x,y,w,n,s,R,lw){for(let i=0;i<n;i++){const jx=x+R()*w,jh=s*(.6+.5*R()),cv=(R()-.5)*s*.25;
 g.beginPath();g.moveTo(jx,y);g.quadraticCurveTo(jx+cv*.3,y-jh*.5,jx+cv,y-jh);tinta(g,Math.max(1,lw*1.1),'#4a6a32');
 if(R()<.6){elipse(g,jx+cv*.9,y-jh*.86,Math.max(1.2,s*.035),s*.1,cv/jh);enche(g,'#7a4a2a');tinta(g,lw*.5);}}}
function palafita(g,x,y,s,o){o=o||{};const lw=o.lw==null?Math.max(1,s*.04):o.lw,tin=o.tinta||INK;
 for(const dx of[-.42,-.1,.25,.55]){g.beginPath();g.moveTo(x+s*dx,y);g.lineTo(x+s*dx,y-s*.45);tinta(g,Math.max(1,s*.05),'#4a3424');}
 P(g,[x-s*.5,y-s*.42,x+s*.66,y-s*.42,x+s*.66,y-s*.49,x-s*.5,y-s*.49]);enche(g,'#7a5a3a');tinta(g,lw*.8,tin);
 casa(g,x-s*.38,y-s*.49,s*.66,s*.4,{parede:'#9a8a62',paredeS:'#6e5e46',teto:'#5f7040',janela:'#ffd27a',luzJanela:'#ffc860',lw,tinta:tin,d:s*.3});}
function coluna(g,x,y,w,h,R,o){o=o||{};const lw=o.lw==null?Math.max(1,w*.06):o.lw,cor=o.cor||'#d8d0e0',som=o.som||'#a49ab8',tin=o.tinta||INK,yb=y-w*.38;
 P(g,[x-w*.75,y,x+w*.75,y,x+w*.75,y-w*.22,x-w*.75,y-w*.22]);enche(g,cor);tinta(g,lw,tin);P(g,[x-w*.62,y-w*.22,x+w*.62,y-w*.22,x+w*.62,yb,x-w*.62,yb]);enche(g,cor);tinta(g,lw,tin);
 const hb=o.quebrada?h*(.35+.4*R()):h,yt=yb-hb;
 const pts=o.quebrada?[x-w*.5,yb,x+w*.5,yb,x+w*.5,yt+w*.2*R(),x+w*.2,yt-w*.3,x,yt+w*.15,x-w*.25,yt-w*.2*R(),x-w*.5,yt+w*.1]:[x-w*.5,yb,x+w*.5,yb,x+w*.45,yt,x-w*.45,yt];
 P(g,pts);enche(g,cor);g.save();P(g,pts);g.clip();g.fillStyle=som;g.fillRect(x+w*.15,yt-w,w,hb+w*2);
 g.beginPath();for(let k=-2;k<=2;k++){g.moveTo(x+k*w*.18,yb);g.lineTo(x+k*w*.17,yt-w);}g.globalAlpha=.35;tinta(g,Math.max(.6,lw*.6),'#1d1428');g.globalAlpha=1;g.restore();P(g,pts);tinta(g,lw,tin);
 if(!o.quebrada){P(g,[x-w*.7,yt,x+w*.7,yt,x+w*.7,yt-w*.25,x-w*.7,yt-w*.25]);enche(g,cor);tinta(g,lw,tin);
  for(const l of[-1,1]){circ(g,x+l*w*.62,yt-w*.05,w*.16);enche(g,cor);tinta(g,lw*.8,tin);circ(g,x+l*w*.62,yt-w*.05,w*.06);enche(g,som);}
  P(g,[x-w*.85,yt-w*.25,x+w*.85,yt-w*.25,x+w*.85,yt-w*.42,x-w*.85,yt-w*.42]);enche(g,cor);tinta(g,lw,tin);}
 if(o.hera){g.beginPath();for(let k=0;k<=16;k++){const f=k/16,yy=yb-hb*f*.85,xx=x+Math.sin(f*9)*w*.55;k?g.lineTo(xx,yy):g.moveTo(xx,yy);}tinta(g,Math.max(.8,lw*.9),'#4a7a3a');
  for(let k=1;k<16;k+=3){const f=k/16;elipse(g,x+Math.sin(f*9)*w*.55,yb-hb*f*.85,w*.2,w*.1,.6);enche(g,'#6aaa4a');tinta(g,lw*.4,tin);}}}
function arcoRuina(g,x,y,w,h,R,o){o=o||{};const lw=o.lw==null?Math.max(1,w*.012):o.lw,cor=o.cor||'#d4ccdc',som=o.som||'#9a90ae',tin=o.tinta||INK,pil=w*.16,ri=w*.5-pil,ro=w*.5,cy=y-h;
 for(const l of[-1,1]){const px=x+l*(w*.5-pil/2);P(g,[px-pil/2,y,px+pil/2,y,px+pil/2,cy,px-pil/2,cy]);enche(g,l>0?som:cor);tinta(g,lw,tin);
  g.beginPath();for(let k=1;k<5;k++){const yy=y-(y-cy)*k/5;g.moveTo(px-pil/2,yy);g.lineTo(px+pil/2,yy);}g.globalAlpha=.4;tinta(g,Math.max(.6,lw*.6),'#4a3a5a');g.globalAlpha=1;}
 const n=9,falta=o.quebrado?6+Math.floor(R()*2):99;
 for(let k=0;k<n&&k<falta;k++){const a0=Math.PI+k/n*Math.PI,a1=Math.PI+(k+1)/n*Math.PI;g.beginPath();g.arc(x,cy,ro,a0,a1);g.arc(x,cy,ri,a1,a0,true);g.closePath();enche(g,k===4?mix(cor,'#ffffff',.3):(k%2?cor:mix(cor,som,.4)));tinta(g,lw,tin);}
 if(o.quebrado){P(g,[x+w*.3,y,x+w*.46,y,x+w*.5,y-w*.05,x+w*.36,y-w*.07]);enche(g,cor);tinta(g,lw,tin);}}
function torreRuina(g,x,y,w,h,R,o){o=o||{};const lw=o.lw==null?Math.max(1,w*.05):o.lw,cor=o.cor||'#c8c0d4',som=o.som||'#8e84a6',tin=o.tinta||INK,yt=y-h;
 const pts=[x-w/2,y,x+w/2,y,x+w/2,yt-w*.05,x+w*.32,yt+w*.05,x+w*.15,yt-w*.25,x-w*.05,yt+w*.15,x-w*.25,yt-w*.1,x-w/2,yt+w*.2];
 P(g,pts);enche(g,cor);g.save();P(g,pts);g.clip();g.fillStyle=som;g.fillRect(x+w*.12,yt-w,w,h+w*2);
 g.beginPath();for(let k=1;k<h/(w*.22);k++){const yy=y-k*w*.22;g.moveTo(x-w/2,yy);g.lineTo(x+w/2,yy);for(let c=0;c<3;c++){const xx=x-w/2+w*(c+(k%2)*.5)/3;g.moveTo(xx,yy);g.lineTo(xx,yy+w*.22);}}g.globalAlpha=.32;tinta(g,Math.max(.6,lw*.6),'#3a2a4a');g.globalAlpha=1;
 g.beginPath();g.moveTo(x-w*.13,y-h*.42);g.lineTo(x-w*.13,y-h*.54);g.arc(x,y-h*.54,w*.13,Math.PI,0);g.lineTo(x+w*.13,y-h*.42);g.closePath();enche(g,'#2a2236');g.restore();P(g,pts);tinta(g,lw,tin);}
// ponte de cordas com tábuas; e = escala das tábuas
function ponteCorda(g,x0,y0,x1,y1,cai,e,lw){const n=Math.max(4,Math.round(Math.hypot(x1-x0,y1-y0)/(e*7))),alto=e*9,pt=t=>[lerp(x0,x1,t),lerp(y0,y1,t)+Math.sin(Math.PI*t)*cai];
 const corda=(dy,l)=>{g.beginPath();for(let i=0;i<=24;i++){const[x,y]=pt(i/24);i?g.lineTo(x,y+dy):g.moveTo(x,y+dy);}tinta(g,l,'#5a3a22');};
 corda(-alto,Math.max(.8,lw*.8));
 for(let i=1;i<n;i++){const[x,y]=pt(i/n);P(g,[x-e*2.4,y-e,x+e*2.4,y-e,x+e*2.4,y+e*1.4,x-e*2.4,y+e*1.4]);enche(g,i%2?'#b07a46':'#c8935a');tinta(g,Math.max(.5,lw*.45));
  if(i%2===0){g.beginPath();g.moveTo(x,y-e);g.lineTo(x,y-alto);tinta(g,Math.max(.6,lw*.5),'#5a3a22');}}
 corda(e*1.5,Math.max(.8,lw*.7));}
function lava(g,pts,w){g.save();g.lineCap='round';g.lineJoin='round';
 for(const[k,c]of[[3.2,'rgba(255,90,30,.28)'],[1.5,'#ff5a1e'],[.8,'#ff9a3a'],[.3,'#ffe08a']]){S(g,pts,false);g.lineWidth=w*k;g.strokeStyle=c;g.stroke();}g.restore();}
function fumaca(g,x,y,s,R,o){o=o||{};const cor=o.cor||'#5a5058',luz=o.luz||'#8a8088',tin=o.tinta||INK,lw=o.lw==null?Math.max(1,s*.012):o.lw,n=o.n||7,cs=[];
 for(let k=0;k<n;k++){const f=k/(n-1);cs.push([x+f*s*(o.deriva==null?.5:o.deriva)+Math.sin(f*5+R())*s*.05,y-f*s,s*(.07+.13*f)*(.85+.3*R())]);}
 const un=()=>{g.beginPath();for(const[cx,cy,r]of cs){g.moveTo(cx+r,cy);g.arc(cx,cy,r,0,TAU);}};
 un();g.lineWidth=lw*2;g.strokeStyle=tin;g.stroke();un();g.fillStyle=cor;g.fill();
 g.save();un();g.clip();g.fillStyle=luz;g.beginPath();for(const[cx,cy,r]of cs){g.moveTo(cx-r*.2+r*.55,cy-r*.3);g.arc(cx-r*.2,cy-r*.3,r*.55,0,TAU);}g.globalAlpha=.6;g.fill();
 g.globalAlpha=.5;g.beginPath();for(const[cx,cy,r]of cs)if(r>s*.08)espiral(g,cx,cy,r*.55,Math.PI*1.1,1.1);tinta(g,lw*.8,mix(cor,tin,.4));g.restore();}
function cogumelo(g,x,y,s,cor,lw){P(g,[x-s*.12,y,x+s*.12,y,x+s*.09,y-s*.5,x-s*.09,y-s*.5]);enche(g,'#f2e6d0');tinta(g,lw);
 g.beginPath();g.moveTo(x-s*.5,y-s*.45);g.quadraticCurveTo(x,y-s*1.15,x+s*.5,y-s*.45);g.closePath();enche(g,cor);tinta(g,lw);
 for(const[dx,dy,r]of[[-.2,-.62,.07],[.12,-.75,.06],[.28,-.55,.05]]){circ(g,x+s*dx,y+s*dy,s*r);enche(g,'#ffffff');}}
function moinho(g,x,y,s,lw,tin){P(g,[x-s*.14,y,x-s*.09,y-s*.62,x+s*.09,y-s*.62,x+s*.14,y]);enche(g,'#f2e6cc');tinta(g,lw,tin);
 P(g,[x-s*.12,y-s*.62,x,y-s*.78,x+s*.12,y-s*.62]);enche(g,'#c8423a');tinta(g,lw,tin);g.fillStyle='#5a3a2a';g.fillRect(x-s*.035,y-s*.18,s*.07,s*.18);
 for(let k=0;k<4;k++){const a=k*Math.PI/2+.5,c=Math.cos(a),sn=Math.sin(a),hy=y-s*.62;
  P(g,[x+c*s*.08-sn*s*.02,hy+sn*s*.08+c*s*.02,x+c*s*.5-sn*s*.02,hy+sn*s*.5+c*s*.02,x+c*s*.5-sn*s*.11,hy+sn*s*.5+c*s*.11,x+c*s*.12-sn*s*.09,hy+sn*s*.12+c*s*.09]);enche(g,'#fff8ec');tinta(g,lw*.8,tin);}
 circ(g,x,y-s*.62,s*.04);enche(g,'#5a3a2a');}
function farol(g,x,y,s,lw,tin){const w0=s*.2,w1=s*.13,h=s*.8,f=[x-w0/2,y,x+w0/2,y,x+w1/2,y-h,x-w1/2,y-h];
 P(g,f);enche(g,'#f6f0e4');g.save();P(g,f);g.clip();g.fillStyle='#d9534a';g.fillRect(x-s,y-h*.25,s*2,h*.25);g.fillRect(x-s,y-h*.75,s*2,h*.25);g.restore();P(g,f);tinta(g,lw,tin);
 g.fillStyle='#ffe9a0';g.fillRect(x-w1*.42,y-h-s*.14,w1*.84,s*.14);g.strokeStyle=tin;g.lineWidth=lw;g.strokeRect(x-w1*.42,y-h-s*.14,w1*.84,s*.14);
 P(g,[x-w1*.62,y-h-s*.14,x,y-h-s*.27,x+w1*.62,y-h-s*.14]);enche(g,'#3a4a8a');tinta(g,lw,tin);}
// ---------- as ilhas e seus biomas ----------
const BIOMAS={central:{},
 deserto:{rocha:'#e2b273',rochaS:'#a86c3c',terra:'#c98b4b',grama:'#f4d48c',gramaS:'#d9a95a',cristal:'#ffd36a',raiz:'#8a5a2a',raizes:2},
 pantano:{rocha:'#6e7a68',rochaS:'#3e4a40',terra:'#4a3e2e',grama:'#6f8c50',gramaS:'#4c683a',cristal:'#8affc8',raiz:'#3a4a2a',raizes:8},
 vulcao:{rocha:'#5e4c52',rochaS:'#2e2228',terra:'#3a2a2a',grama:'#6a5a5c',gramaS:'#4a3a3e',cristal:'#ff8a3a',raizes:0},
 arquipelago:{rocha:'#c0a890',rochaS:'#86705e',grama:'#92d46a',gramaS:'#62a44a',cristal:'#9fe4ff'},
 floresta:{rocha:'#8f7c68',rochaS:'#5c4a3e',terra:'#6a5034',grama:'#58a048',gramaS:'#3a7a3a',cristal:'#b4ff9a',raizes:9},
 ruinas:{rocha:'#aaa2bc',rochaS:'#6c6284',terra:'#7a6c74',grama:'#a3b08f',gramaS:'#76846a',cristal:'#cfa8ff',raizes:3}};
function ilhaBioma(g,tipo,cx,ty,w,R,o){const mat=Object.assign({fundo:.58,raizes:4,lw:Math.max(1,w*.006)},BIOMAS[tipo]||{},o||{});
 if(tipo==='arquipelago')return arquipelago(g,cx,ty,w,R,mat);
 if(tipo==='central')return ilhaCentral(g,cx,ty,w,R,mat);
 const E=ilha(g,cx,ty,w,R,mat),f={deserto:topoDeserto,pantano:topoPantano,vulcao:topoVulcao,floresta:topoFloresta,ruinas:topoRuinas}[tipo];
 if(f)f(g,cx,ty,w,E.ry,R,mat);return E;}
// recorte do topo da ilha que deixa as coisas subirem acima da borda de trás (dunas, morros)
function recorteTopo(g,cx,ty,w,ry){g.beginPath();g.ellipse(cx,ty,w*.5,ry,0,0,TAU);g.rect(cx-w*.5,ty-w,w,w);g.clip();}
function topoDeserto(g,cx,ty,w,ry,R,o){const lw=o.lw,tin=o.tinta||INK;
 g.save();recorteTopo(g,cx,ty,w,ry);
 for(const[xc,yb,lar,alt]of[[cx-w*.3,ty-ry*.05,w*.34,ry*.75],[cx+w*.24,ty-ry*.22,w*.36,ry*.9],[cx-w*.03,ty+ry*.55,w*.42,ry*.7],[cx+w*.36,ty+ry*.5,w*.3,ry*.55]]){const yc=yb-alt,xl=xc-lar*.6,xr=xc+lar*.55;
  g.beginPath();g.moveTo(xl,yb);g.quadraticCurveTo(xc-lar*.28,yc+alt*.08,xc,yc);g.quadraticCurveTo(xc+lar*.02,yb-alt*.4,xc+lar*.1,yb);g.closePath();enche(g,'#ffe3a2');
  g.beginPath();g.moveTo(xc,yc);g.quadraticCurveTo(xc+lar*.3,yc+alt*.12,xr,yb);g.lineTo(xc+lar*.1,yb);g.quadraticCurveTo(xc+lar*.02,yb-alt*.4,xc,yc);g.closePath();enche(g,'#d39a54');
  g.beginPath();for(let i=1;i<=3;i++){const f=i/4,bx=lerp(xl,xc,f),by=lerp(yb,yc,f*.8);g.moveTo(bx-lar*.05,by+alt*.25);g.quadraticCurveTo(bx+lar*.06,by+alt*.1,bx+lar*.14,by+alt*.22);}g.globalAlpha=.5;tinta(g,Math.max(.7,lw*.6),'#c9893f');g.globalAlpha=1;
  g.beginPath();g.moveTo(xl,yb);g.quadraticCurveTo(xc-lar*.28,yc+alt*.08,xc,yc);g.quadraticCurveTo(xc+lar*.3,yc+alt*.12,xr,yb);tinta(g,lw,tin);}
 g.restore();
 piramide(g,cx+w*.15,ty-ry*.05,w*.3,4,{lw,tinta:tin});obelisco(g,cx-w*.27,ty+ry*.1,w*.045,w*.2,{lw:lw*.9,tinta:tin});
 const ox=cx-w*.08,oy=ty+ry*.52;elipse(g,ox,oy,w*.1,ry*.28);enche(g,'#3fa6c8');g.save();elipse(g,ox,oy,w*.1,ry*.28);g.clip();seigaiha(g,ox-w*.12,oy-ry*.3,w*.24,ry*.6,Math.max(5,w*.026),'#3fa6c8','#bfeaff');g.restore();elipse(g,ox,oy,w*.1,ry*.28);tinta(g,lw,tin);
 palmeira(g,cx-w*.17,ty+ry*.5,w*.2,R,{lw,tinta:tin});palmeira(g,cx-w*.01,ty+ry*.6,w*.16,R,{lw,tinta:tin});
 cacto(g,cx+w*.33,ty+ry*.62,w*.1,{lw:lw*.9});cacto(g,cx-w*.37,ty+ry*.55,w*.08,{lw:lw*.9});}
function topoPantano(g,cx,ty,w,ry,R,o){const lw=o.lw,tin=o.tinta||INK;
 g.save();elipse(g,cx,ty,w*.5,ry);g.clip();
 for(const[px,py,rx]of[[cx-w*.18,ty+ry*.15,w*.17],[cx+w*.2,ty-ry*.25,w*.13],[cx+w*.1,ty+ry*.55,w*.11],[cx-w*.34,ty-ry*.3,w*.08]]){
  S(g,[px-rx,py,px-rx*.5,py-rx*.24,px+rx*.3,py-rx*.3,px+rx,py-rx*.05,px+rx*.6,py+rx*.25,px-rx*.4,py+rx*.22]);enche(g,'#2c544c');
  g.save();g.clip();g.beginPath();for(let k=0;k<4;k++){const yy=py-rx*.15+k*rx*.11;g.moveTo(px-rx*.6+k*rx*.1,yy);g.lineTo(px+rx*.3+k*rx*.08,yy);}g.globalAlpha=.5;tinta(g,Math.max(.8,lw*.7),'#7ab0a0');g.globalAlpha=1;g.restore();
  for(let k=0;k<3;k++){const lx=px+(R()-.5)*rx*1.2,ly=py+(R()-.5)*rx*.25,lr=Math.max(2,w*.018);g.beginPath();g.ellipse(lx,ly,lr,lr*.45,0,.3,TAU-.3);g.lineTo(lx,ly);g.closePath();enche(g,'#5a9a4a');tinta(g,lw*.5,tin);}}
 g.restore();
 palafita(g,cx+w*.22,ty+ry*.05,w*.16,{lw,tinta:tin});arvorePantano(g,cx-w*.08,ty-ry*.1,w*.42,R,{lw,tinta:tin});arvorePantano(g,cx-w*.35,ty+ry*.3,w*.3,R,{lw,tinta:tin});
 juncos(g,cx-w*.45,ty+ry*.72,w*.9,Math.round(8+w*.03),w*.08,R,lw);
 g.save();g.globalAlpha=.4;for(let k=0;k<5;k++){elipse(g,cx+(R()-.5)*w*.8,ty+ry*(.2+.5*R()),w*(.12+.1*R()),ry*.18);enche(g,'#e8f4e0');}g.restore();}
function topoVulcao(g,cx,ty,w,ry,R,o){const lw=o.lw,tin=o.tinta||INK,base=ty+ry*.45,vw=w*.72,vh=w*.46,px=cx+w*.03,cw=w*.11,top=base-vh;
 pico(g,cx-vw/2,vw,base,vh,px,R,{cor:'#6e5c62',som:'#3a2a32',lw,cratera:cw,tinta:tin,costura:'rgba(255,170,120,.2)',niveis:4});
 elipse(g,px,top,cw*.5,cw*.16);g.fillStyle=rad(g,px,top,0,cw*.5,[[0,'#fff0a0'],[.5,'#ff8a2a'],[1,'#a8281a']]);g.fill();tinta(g,lw,tin);
 for(const[dx,ex]of[[-.25,-.26],[.1,.08],[.35,.3]]){const pts=[px+cw*dx,top+cw*.05];for(let k=1;k<=5;k++)pts.push(lerp(px+cw*dx,cx+w*ex,k/5)+(R()-.5)*w*.03,lerp(top,base,k/5)+(R()-.5)*w*.01);lava(g,pts,Math.max(1.5,w*.012));}
 for(let k=0;k<6;k++){const sx=cx+(R()-.5)*w*.85,sy=ty+ry*(.3+.5*R()),sh=w*(.04+.05*R());P(g,[sx-sh*.25,sy,sx+sh*.05,sy-sh,sx+sh*.25,sy]);enche(g,'#2a1e2a');tinta(g,lw*.7,tin);g.beginPath();g.moveTo(sx-sh*.1,sy-sh*.1);g.lineTo(sx+sh*.02,sy-sh*.8);tinta(g,lw*.5,'#9a7aaa');}
 fumaca(g,px,top-cw*.1,w*.55,R,{lw,tinta:tin,deriva:.45});}
function topoFloresta(g,cx,ty,w,ry,R,o){const lw=o.lw,tin=o.tinta||INK,arv=[];
 for(let i=0;i<Math.round(14+w*.03);i++){const a=R()*TAU,rr=Math.sqrt(R());arv.push([cx+Math.cos(a)*w*.44*rr,ty+Math.sin(a)*ry*.8*rr,R()]);}
 arv.push([cx,ty-ry*.05,-1]);arv.sort((a,b)=>a[1]-b[1]);
 for(const[x,y,k]of arv){if(k<0){arvore(g,x,y,w*.62,R,{lw:lw*1.3,tinta:tin,fol:'#4c9a48',som:'#2e6a36',luz:'#8ad06a',tronco:'#6a4a30'});continue;}
  const s=w*(.12+.08*k);if(k<.4)pinheiro(g,x,y,s*1.3,R,{lw,tinta:tin,fol:'#3f8a4a',som:'#245a36'});else arvore(g,x,y,s,R,{lw,tinta:tin,fol:k<.7?'#62ae4e':'#7cc35a',som:'#3a7a3a',luz:'#b4e27e'});}
 cachoeira(g,cx+w*.3,ty+ry*.76,w*.045,w*.55);
 for(let k=0;k<4;k++)cogumelo(g,cx-w*.3+k*w*.08,ty+ry*(.8+.08*R()),w*.035,k%2?'#e05a4a':'#e8a03a',lw*.6);}
function topoRuinas(g,cx,ty,w,ry,R,o){const lw=o.lw,tin=o.tinta||INK;
 g.save();elipse(g,cx,ty,w*.5,ry);g.clip();elipse(g,cx,ty,w*.46,ry*.86);enche(g,'#c4bccc');
 g.beginPath();for(let i=-6;i<=6;i++){g.moveTo(cx+i*w*.07,ty-ry);g.lineTo(cx+i*w*.085,ty+ry);}for(let j=-3;j<=3;j++){const yy=ty+j*ry*.3;g.moveTo(cx-w*.5,yy);g.lineTo(cx+w*.5,yy);}tinta(g,Math.max(.7,lw*.6),'#8a80a0');
 for(let k=0;k<8;k++){const i=Math.floor(R()*10)-5,j=Math.floor(R()*6)-3,x0=cx+i*w*.078,y0=ty+j*ry*.3;P(g,[x0,y0,x0+w*.078,y0,x0+w*.08,y0+ry*.3,x0+w*.002,y0+ry*.3]);enche(g,k%2?'#8a9a7a':'#6a6080');}
 g.restore();elipse(g,cx,ty,w*.46,ry*.86);tinta(g,lw*.7,'#8a80a0');
 const it=[['col',cx-w*.34,ty-ry*.2],['arco',cx-w*.05,ty-ry*.35],['col',cx+w*.3,ty-ry*.05],['torre',cx+w*.17,ty-ry*.48],['col',cx-w*.18,ty+ry*.45],['col',cx+w*.37,ty+ry*.38],['pedra',cx+w*.05,ty+ry*.58]];
 it.sort((a,b)=>a[2]-b[2]);
 for(const[t,x,y]of it){if(t==='col')coluna(g,x,y,w*.04,w*.2*(.6+.5*R()),R,{lw,tinta:tin,quebrada:R()<.6,hera:R()<.5});
  else if(t==='arco')arcoRuina(g,x,y,w*.24,w*.2,R,{lw,tinta:tin,quebrado:true});else if(t==='torre')torreRuina(g,x,y,w*.1,w*.34,R,{lw,tinta:tin});
  else{P(g,[x-w*.05,y,x+w*.04,y,x+w*.06,y-w*.03,x-w*.02,y-w*.045]);enche(g,'#b4acc4');tinta(g,lw,tin);}}}
function topoIlhota(g,i,x,y,s,R,o){const lw=Math.max(.8,s*.01),tin=o.tinta||INK;
 switch(i%6){case 0:moinho(g,x+s*.06,y+s*.02,s*.7,lw,tin);arvore(g,x-s*.25,y+s*.04,s*.35,R,{lw,tinta:tin});break;
  case 1:casa(g,x-s*.15,y+s*.04,s*.2,s*.15,{lw,tinta:tin,teto:'#4a6fd1'});pinheiro(g,x+s*.24,y+s*.03,s*.3,R,{lw,tinta:tin});break;
  case 2:farol(g,x+s*.12,y+s*.02,s*.75,lw,tin);casa(g,x-s*.32,y+s*.05,s*.18,s*.13,{lw,tinta:tin,teto:'#d9534a'});break;
  case 3:arvore(g,x,y+s*.03,s*.55,R,{lw,tinta:tin,fol:'#e89ab8',som:'#c06a90',luz:'#ffd0e0'});break;
  case 4:casa(g,x-s*.3,y+s*.05,s*.2,s*.14,{lw,tinta:tin,teto:'#3f9a6a'});casa(g,x+s*.02,y+s*.02,s*.22,s*.16,{lw,tinta:tin,teto:'#c4643a'});break;
  default:pinheiro(g,x-s*.1,y+s*.02,s*.4,R,{lw,tinta:tin});pinheiro(g,x+s*.15,y+s*.04,s*.32,R,{lw,tinta:tin});}}
// arquipélago: ilhotas em alturas diferentes ligadas por pontes de corda (cada ponte entra logo depois da ilhota mais à frente)
function arquipelago(g,cx,ty,w,R,o){const lw=o.lw,E=[[-.34,.02,.3],[-.06,-.16,.24],[.22,-.02,.3],[.42,-.2,.2],[.02,.22,.26],[-.4,-.24,.17]].map(([dx,dy,s])=>({x:cx+dx*w,y:ty+dy*w,s:s*w}));
 const pontes=[[5,1],[1,2],[2,3],[0,4],[4,2],[0,1]],feito=new Set(),ordem=E.map((e,i)=>i).sort((a,b)=>E[a].y-E[b].y);
 for(const i of ordem){const e=E[i];ilha(g,e.x,e.y,e.s,R,Object.assign({},o,{fundo:.55,raizes:2,pontas:1,lw:Math.max(1,e.s*.008)}));topoIlhota(g,i,e.x,e.y,e.s,R,o);feito.add(i);
  for(const[a,b]of pontes){if(!feito.has(a)||!feito.has(b)||(a!==i&&b!==i))continue;const A=E[a],B=E[b],ax=A.x+(B.x>A.x?1:-1)*A.s*.4,bx=B.x+(A.x>B.x?1:-1)*B.s*.4;
   ponteCorda(g,ax,A.y+A.s*.03,bx,B.y+B.s*.03,w*.03,Math.max(.4,w*.0018),lw);}}
 return{cx,cy:ty,rx:w*.5,ry:w*.13};}
// pessoa de frente, da cintura para cima, olhando a centelha nas mãos em concha (estilos: curto, longo, coque, idoso)
function busto(g,x,y,s,o){o=o||{};const lw=o.lw==null?Math.max(1.4,s*.012):o.lw,pele=o.pele||'#f0c8a8',peleS=mix(pele,'#8a5a5a',.3),ro=o.roupa||'#4a7bd1',roS=mix(ro,'#1d1428',.3),ca=o.cabelo||'#3a2a22',luz=o.luz||'#ffb070',est=o.estilo||'curto';
 if(est==='longo'){S(g,[x-s*.17,y-s*.32,x-s*.21,y-s*.05,x-s*.24,y+s*.14,x-s*.1,y+s*.08,x+s*.1,y+s*.08,x+s*.24,y+s*.14,x+s*.21,y-s*.05,x+s*.17,y-s*.32,x,y-s*.46]);enche(g,ca);tinta(g,lw);}
 const tr=[x-s*.36,y+s*.55,x-s*.33,y+s*.08,x-s*.16,y-s*.02,x+s*.16,y-s*.02,x+s*.33,y+s*.08,x+s*.36,y+s*.55];
 S(g,tr);enche(g,ro);g.save();S(g,tr);g.clip();g.fillStyle=roS;g.fillRect(x+s*.08,y-s*.1,s*.5,s*.7);
 g.beginPath();for(let k=0;k<7;k++){const xx=x-s*.3+k*s*.1;g.moveTo(xx,y+s*.5);g.lineTo(xx+s*.05,y+s*.44);g.lineTo(xx+s*.1,y+s*.5);}tinta(g,s*.012,o.detalhe||'#f0d890');
 g.beginPath();g.moveTo(x-s*.14,y);g.lineTo(x,y+s*.12);g.lineTo(x+s*.14,y);tinta(g,s*.025,o.detalhe||'#f0d890');g.restore();S(g,tr);tinta(g,lw);
 P(g,[x-s*.06,y+s*.02,x-s*.06,y-s*.1,x+s*.06,y-s*.1,x+s*.06,y+s*.02]);enche(g,peleS);tinta(g,lw);
 elipse(g,x,y-s*.24,s*.15,s*.18);enche(g,pele);tinta(g,lw);
 if(est==='idoso'){for(const l of[-1,1]){elipse(g,x+l*s*.145,y-s*.26,s*.045,s*.08);enche(g,'#ece8f0');tinta(g,lw*.8);}}
 else{g.beginPath();g.ellipse(x,y-s*.26,s*.165,s*.19,0,Math.PI*.96,Math.PI*2.04);g.quadraticCurveTo(x+s*.1,y-s*.31,x+s*.03,y-s*.35);g.quadraticCurveTo(x-s*.07,y-s*.27,x-s*.165,y-s*.22);g.closePath();enche(g,ca);tinta(g,lw);
  if(est==='coque'){circ(g,x,y-s*.45,s*.07);enche(g,ca);tinta(g,lw);}
  if(est==='curto'){g.beginPath();g.moveTo(x+s*.02,y-s*.43);g.quadraticCurveTo(x+s*.08,y-s*.52,x+s*.13,y-s*.47);tinta(g,lw*1.2,ca);}}
 for(const l of[-1,1]){g.beginPath();g.arc(x+l*s*.06,y-s*.23,s*.03,.25,Math.PI-.25);tinta(g,lw*.9);}
 if(est==='idoso'){S(g,[x-s*.13,y-s*.19,x-s*.12,y-s*.06,x-s*.05,y+s*.04,x,y+s*.07,x+s*.05,y+s*.04,x+s*.12,y-s*.06,x+s*.13,y-s*.19,x+s*.06,y-s*.12,x,y-s*.11,x-s*.06,y-s*.12]);enche(g,'#f2eef6');tinta(g,lw*.8);
  g.beginPath();g.moveTo(x-s*.1,y-s*.3);g.lineTo(x-s*.03,y-s*.31);g.moveTo(x+s*.03,y-s*.31);g.lineTo(x+s*.1,y-s*.3);tinta(g,lw*1.4,'#ece8f0');}
 else{g.beginPath();g.arc(x,y-s*.15,s*.035,.3,Math.PI-.3);tinta(g,lw*.8);g.globalAlpha=.35;elipse(g,x-s*.09,y-s*.17,s*.03,s*.015);enche(g,'#ff8a8a');elipse(g,x+s*.09,y-s*.17,s*.03,s*.015);enche(g,'#ff8a8a');g.globalAlpha=1;}
 for(const l of[-1,1]){S(g,[x+l*s*.33,y+s*.1,x+l*s*.37,y+s*.32,x+l*s*.2,y+s*.33,x+l*s*.15,y+s*.25,x+l*s*.25,y+s*.14]);enche(g,ro);tinta(g,lw);}
 const mao=[x-s*.2,y+s*.22,x-s*.12,y+s*.34,x,y+s*.37,x+s*.12,y+s*.34,x+s*.2,y+s*.22,x+s*.12,y+s*.28,x,y+s*.29,x-s*.12,y+s*.28];S(g,mao);enche(g,pele);tinta(g,lw);
 g.save();g.globalCompositeOperation='lighter';g.fillStyle=rad(g,x,y+s*.2,0,s*.62,[[0,rgba(luz,.5)],[.5,rgba(luz,.16)],[1,rgba(luz,0)]]);g.fillRect(x-s*.7,y-s*.5,s*1.4,s*1.2);g.restore();}
// altar redondo de três degraus com faixas gravadas
function altar(g,x,y,w,h,o){o=o||{};const lw=o.lw||2,cor=o.cor||'#8e86a6',som=o.som||'#575070',tin=o.tinta||INK;
 for(let k=0;k<3;k++){const rw=w*(.5-k*.11),yy=y-k*h*.2,th=h*.2,ry=rw*.22;
  g.beginPath();g.moveTo(x-rw,yy-th);g.lineTo(x-rw,yy);g.ellipse(x,yy,rw,ry,0,Math.PI,0,true);g.lineTo(x+rw,yy-th);g.ellipse(x,yy-th,rw,ry,0,0,Math.PI,false);g.closePath();
  g.fillStyle=lin(g,x-rw,0,x+rw,0,[[0,mix(cor,'#ffffff',.2)],[.55,cor],[1,som]]);g.fill();tinta(g,lw,tin);
  g.save();g.clip();g.beginPath();const n=Math.round(rw/(w*.04));for(let i=0;i<=n;i++){const u=i/n,a=Math.PI*(1-u),px=x+Math.cos(a)*rw,py=yy-th*.5+Math.sin(a)*ry;g.lineTo(px,py-(i%2?th*.22:-th*.22));}g.globalAlpha=.5;tinta(g,lw*.8,mix(som,INK,.3));g.globalAlpha=1;g.restore();
  elipse(g,x,yy-th,rw,ry);enche(g,mix(cor,'#ffffff',.3));tinta(g,lw,tin);}}

// ======================= PÁGINAS =======================
// Cada quadro: poly (página), camadas desenhadas no espaço do quadro (0..w, 0..h a partir do canto do retângulo
// que envolve o poly), efeitos vivos, câmera e legendas. Tempos ("deixas"): P = começo da página, P> = fim,
// Q = quando o quadro aparece, Ln = começo da fala n, Ln> = fim, Ln@f = fração f da fala, Ln~f = fração f
// encaixada no fim da pausa mais próxima (começo de frase), Ln^f = no COMEÇO da pausa mais próxima (impactos que
// precisam do silêncio da voz: estalo, estrondo); +s/-s somam segundos.
const ORBES=['fogo','agua','eletrica','veneno','arcana','natureza','vortice','trevas','universal'];
const COR_ORBE={fogo:'#ffb056',agua:'#7fd6ff',eletrica:'#c8dcff',veneno:'#9dff5a',arcana:'#d3a2ff',natureza:'#8fe07a',vortice:'#ff7aa8',trevas:'#b58cff',universal:'#f3f0ff'};
const W6=1744,H6=844;
const VAOS6=[[.4,.86],[.58,.9],[.72,.84],[.86,.92],[.5,.95]];   // buracos no mar de nuvens (página 6): mostram as fendas lá embaixo   // tamanho do quadro da página 6 (as ilhas em volta são camadas próprias)
const F2=geraFenda(2207,500,205,610,560,15,34,6,3,58);
const PAGINAS=[
// ---------------- 1 · uma terra só ----------------
{papel:PAPEL,quadros:[
 {id:'1a',poly:[28,28,1772,28,1772,520,28,580],cam:[['P',1.1,-40,10],['P>',1.0,40,0]],
  camadas:[
   {par:.15,desenha(g,w,h,R){ceu(g,-90,-90,w+180,h+180,['#4aa2e4','#8dccf3','#d2ebf6','#fde6c2'],6);astro(g,w*.83,h*.2,44,'#fff8da','#ffe9a8');
     g.globalAlpha=.75;for(let i=0;i<7;i++){const x=R()*w,y=30+R()*110;elipse(g,x,y,90+R()*120,6+R()*5,-.04);enche(g,'#ffffff');}g.globalAlpha=1;
     nuvens(g,-80,h*.36,w+160,h*.18,9,R,{sombra:'#d7e1f5',lw:2.2,retCor:'#9fb0d8'});}},
   {par:.3,desenha(g,w,h,R){g.fillStyle=lin(g,0,h*.53,0,h*.64,[[0,'#86ccef'],[1,'#4c9bd6']]);g.fillRect(w*.66,h*.535,w*.45,h*.11);
     g.globalAlpha=.9;for(let i=0;i<26;i++){const x=w*.68+R()*w*.36,y=h*(.55+.08*R());g.beginPath();g.moveTo(x,y);g.lineTo(x+10+R()*18,y);tinta(g,1.6,'#ffffff');}g.globalAlpha=1;
     g.beginPath();g.moveTo(w*.66,h*.535);g.lineTo(w+90,h*.535);tinta(g,2);
     serra(g,-90,w*.74,h*.62,h*.14,h*.3,R,{cor:'#a2b5e2',som:'#7f93c8',neve:'#ffffff',lw:2});}},
   {par:.6,desenha(g,w,h,R){colina(g,-90,w+90,h*.6,h*.05,2.2,.5,'#a8d97c',2,h+90);
     const cam=['#cfe38c','#e8d47c','#9fcb6c','#b9d980','#d9e8a0'];
     for(let i=0;i<70;i++){const x=R()*w,y=h*(.6+.12*R()),ww=18+R()*40,hh=5+R()*7;P(g,[x,y,x+ww,y-hh*.3,x+ww+8,y+hh,x+6,y+hh*1.3]);enche(g,cam[Math.floor(R()*cam.length)]);tinta(g,1,'rgba(29,20,40,.55)');}
     floresta(g,w*.06,h*.66,w*.12,9,26,R,{lw:1.2});floresta(g,w*.58,h*.64,w*.1,8,22,R,{lw:1.1});
     aldeia(g,w*.28,h*.66,6,20,R);aldeia(g,w*.7,h*.62,5,17,R);
     colina(g,-90,w+90,h*.72,h*.07,1.6,2.1,'#90cd64',2.2,h+90);
     rio(g,[w*.02,h*.6,w*.14,h*.64,w*.26,h*.71,w*.38,h*.8,w*.5,h*.84,w*.6,h*.78,w*.68,h*.69,w*.74,h*.62,w*.78,h*.58],[3,7,13,22,28,22,13,7,4],{lw:2});
     castelo(g,w*.47,h*.69,74,{lw:1.5});
     aldeia(g,w*.56,h*.76,6,26,R);floresta(g,w*.78,h*.74,w*.16,10,34,R,{lw:1.4});
     // moinho
     const mx=w*.88,my=h*.7;P(g,[mx-10,my,mx-6,my-46,mx+6,my-46,mx+10,my]);enche(g,'#f2e6cc');tinta(g,1.6);for(let k=0;k<4;k++){const a=k*Math.PI/2+.4;P(g,[mx,my-46,mx+Math.cos(a)*34-Math.sin(a)*5,my-46+Math.sin(a)*34+Math.cos(a)*5,mx+Math.cos(a)*34+Math.sin(a)*5,my-46+Math.sin(a)*34-Math.cos(a)*5]);enche(g,'#fff8ec');tinta(g,1.2);}
     colina(g,-90,w+90,h*.88,h*.06,1.2,4.0,'#7cc058',2.4,h+90);}},
   {par:1,desenha(g,w,h,R){g.beginPath();g.moveTo(-90,h+90);g.lineTo(-90,h*.76);g.quadraticCurveTo(w*.16,h*.72,w*.36,h*.95);g.lineTo(w*.4,h+90);g.closePath();enche(g,'#6cb04c');
     g.beginPath();g.moveTo(-90,h*.76);g.quadraticCurveTo(w*.16,h*.72,w*.36,h*.95);tinta(g,3);
     flores(g,0,h*.8,w*.3,h*.2,60,R,['#ffffff','#ffd84a','#ff8fb0','#b78cff']);
     arvore(g,w*.07,h*.9,h*1.1,R,{fol:'#7cc35a',som:'#4a8a3c',luz:'#c1ea8c',lw:3,tronco:'#6e4a30'});
     sentado(g,w*.2,h*.86,62,{roupa:'#c25a5a',cabelo:'#5a3a2a',coque:true});sentado(g,w*.235,h*.875,40,{roupa:'#4a7bd1',cabelo:'#3a2a20'});}}],
  efeitos:[
   {tipo:'brilho',z:5,x:'w*.83',y:'h*.2',r:190,cor:'#fff1c0',int:.35,pulso:[.25,.15]},
   {tipo:'part',z:15,forma:'passaro',n:6,area:['w*.28','h*.1','w*.25','h*.16'],vel:[52,-3],var:[10,5],vida:[10,13],tam:[7,11],cor:INK},
   {tipo:'part',z:50,forma:'circ',aditivo:true,n:30,area:[0,'h*.3','w','h*.7'],vel:[8,-12],var:[6,6],vida:[4,7],tam:[1.4,3],cor:'#fff6c8',alfa:.8}],
  legendas:[{txt:'Houve um tempo em que o mundo era uma terra só.',fala:1,x:58,y:52,w:600}]},
 {id:'1b',poly:[28,596,884,566,850,872,28,872],cam:[['Q',1.07,12,0],['P>',1.0,-12,0]],
  camadas:[
   {par:.3,desenha(g,w,h,R){ceu(g,-70,-70,w+140,h+140,['#5aaee8','#a6d8f5','#e9f4f2'],4);nuvens(g,-40,h*.12,w+80,h*.16,5,R,{lw:2});
     colina(g,-70,w+70,h*.42,h*.06,1.4,1.2,'#9ccf72',2,h+70);floresta(g,-20,h*.42,w*1.05,22,30,R,{lw:1.3});}},
   {par:.65,desenha(g,w,h,R){g.fillStyle='#86c95e';g.fillRect(-70,h*.4,w+140,h);
     rio(g,[w*.78,h*.38,w*.7,h*.48,w*.6,h*.6,w*.44,h*.76,w*.26,h*.92,w*.1,h*1.1],[24,44,70,110,160,220],{lw:2.4});
     for(let i=0;i<12;i++){const t=R(),x=lerp(w*.75,w*.05,t)+(R()<.5?-1:1)*lerp(14,120,t),y=lerp(h*.4,h*1.05,t);elipse(g,x,y,6+12*t,4+7*t);enche(g,'#b9b4c4');tinta(g,1.4);}
     ponteVermelha(g,w*.38,h*.6,w*.86,h*.5,46,1.8);}},
   {par:1,desenha(g,w,h,R){for(let i=0;i<26;i++){const x=w*(.78+.24*R()),y=h*(.82+.2*R()),hh=40+R()*60;g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+(R()-.5)*14,y-hh*.5,x+(R()-.5)*20,y-hh);tinta(g,3.2,'#4f8e3e');tinta(g,1,INK);
      if(R()<.4){elipse(g,x+(R()-.5)*10,y-hh*.9,3,9);enche(g,'#7a4a2a');}}
     flores(g,w*.6,h*.85,w*.4,h*.15,22,R,['#ffffff','#ffd84a','#ff8fb0']);}},
   {par:.8,ret:[300,150,230,150],mov:[['Q',0,0],['P>',-70,36]],osc:{ay:2,f:.5,rot:.03},desenha(g,w,h,R){barco(g,415,265,70);}}],
  efeitos:[{tipo:'part',z:28,forma:'faisca',aditivo:true,n:18,area:['w*.12','h*.55','w*.55','h*.45'],vel:[-8,4],var:[4,3],vida:[1,2],tam:[2,4.5],cor:'#ffffff'}],
  legendas:[{txt:'Rios corriam de ponta a ponta,',fala:1,x:54,y:618,w:390}]},
 {id:'1c',poly:[900,565,1772,536,1772,872,866,872],cam:[['Q',1.06,-10,6],['P>',1.0,10,0]],
  camadas:[
   {par:.2,desenha(g,w,h,R){ceu(g,-70,-70,w+140,h+140,['#58aee9','#a9daf6','#fff2d2'],4);astro(g,w*.82,h*.18,34,'#fffbe6','#fff0b0');}},
   {par:.55,desenha(g,w,h,R){const tet=['#d9534a','#4a6fd1','#3f9a6a','#c4643a','#4a6fd1','#d9534a'];
     for(let i=0;i<6;i++){const x=-30+i*w*.19,y=h*(.66+.03*(i%2)),cw=w*(.11+.03*R()),ch=h*(.2+.08*R());casa(g,x,y,cw,ch,{teto:tet[i],lw:2,d:cw*.4});
      if(i<5)bandeirinhas(g,x+cw*.5,y-ch-cw*.3,x+w*.19+cw*.5,y-ch-cw*.3+h*.02,26,8,R,2);}
     arvore(g,w*.34,h*.66,h*.38,R,{lw:1.8});arvore(g,w*.74,h*.67,h*.34,R,{lw:1.8});}},
   {par:1,desenha(g,w,h,R){chao(g,-70,h*.66,w+140,h*.5,'#e6d2a8','#9a7a5a');
     // fonte
     elipse(g,w*.5,h*.8,70,18);enche(g,'#c9c2d4');tinta(g,2);elipse(g,w*.5,h*.785,58,12);enche(g,'#7fc8ee');tinta(g,1.5);
     g.beginPath();g.moveTo(w*.5,h*.785);g.lineTo(w*.5,h*.66);tinta(g,5,'#b8b0c6');tinta(g,1.4);
     const gente=[[w*.12,h*.96,74,{roupa:'#4a7bd1',pose:'acena'}],[w*.2,h*.95,64,{roupa:'#e05a6a',saia:true,cabelo:'#6a3a2a',coque:true}],[w*.33,h*.97,46,{roupa:'#e8c56a',pose:'pipa'}],
      [w*.66,h*.94,70,{roupa:'#5ab870',pose:'anda'}],[w*.76,h*.97,72,{roupa:'#9a5ad8',saia:true,pose:'acena'}],[w*.86,h*.95,44,{roupa:'#e07a3a',pose:'anda'}],[w*.92,h*.97,66,{roupa:'#3a6a9a'}]];
     for(const[x,y,hh,o]of gente)pessoa(g,x,y,hh,o);}},
   {par:.9,ret:[230,10,230,250],osc:{ax:5,ay:7,f:.35,rot:.05},desenha(g,w,h,R){pipa(g,340,70,34,w*.33+12,h*.97-38);}}],
  efeitos:[{tipo:'sol',z:5,x:'w*.82',y:'h*.18',n:14,r0:46,r1:360,cor:'#fff2c0',alfa:.22,giro:.05}],
  legendas:[{txt:'e todos os povos viviam sob o mesmo sol.',fala:1,x:1748,y:848,w:470,anc:'br'}]}
]},
// ---------------- 2 · a noite das fendas ----------------
{papel:'#0e0a14',borda:'#e9e2f5',quadros:[
 {id:'2a',poly:[28,28,600,28,560,872,28,872],cam:[['Q',1.0,0,0],['P>',1.09,0,-24]],
  camadas:[
   {par:.2,desenha(g,w,h,R){ceu(g,-70,-70,w+140,h+140,['#0a0c24','#141838','#2a2350','#4a2f6a'],5);
     for(let i=0;i<7;i++){const y=h*(.05+.09*i),hh=30+R()*40;g.globalAlpha=.85;nuvem(g,-60+R()*w*.4,y,w*(.6+.5*R()),hh,R,{cor:'#1e2448',sombra:'#151a38',lw:1.2,tinta:'#3a4478',retic:false});g.globalAlpha=1;}}},
   {par:.6,desenha(g,w,h,R){g.beginPath();g.moveTo(-70,h+70);g.lineTo(-70,h*.64);g.quadraticCurveTo(w*.4,h*.62,w*.7,h*.52);g.quadraticCurveTo(w*.9,h*.48,w+70,h*.5);g.lineTo(w+70,h+70);g.closePath();enche(g,'#141f33');
     g.beginPath();g.moveTo(-70,h*.64);g.quadraticCurveTo(w*.4,h*.62,w*.7,h*.52);g.quadraticCurveTo(w*.9,h*.48,w+70,h*.5);tinta(g,2,'#3a4a78');
     casa(g,w*.66,h*.535,64,48,{parede:'#2a3352',paredeS:'#1c233c',teto:'#3a2a4a',janela:'#ffd27a',luzJanela:'#ffc860',lw:2,tinta:'#06040a'});
     for(let i=0;i<7;i++){const x=w*.2+i*w*.06,y=h*.62-i*h*.008;g.beginPath();g.moveTo(x,y);g.lineTo(x,y-20);tinta(g,3,'#0c1220');}}},
   {par:1,desenha(g,w,h,R){g.beginPath();g.moveTo(-70,h+70);g.lineTo(-70,h*.9);g.quadraticCurveTo(w*.5,h*.86,w+70,h*.93);g.lineTo(w+70,h+70);g.closePath();enche(g,'#0c1322');
     jogadora(g,w*.46,h*.95,300,{roupa:'#5a4a7a',capa:'#3a3058',cabelo:'#2a1a22',luz:'#ffcf8a',lw:2.2});
     g.beginPath();g.moveTo(w*.46+51,h*.95-133);g.lineTo(w*.46+64,h*.95-170);tinta(g,2.4,'#2a1a10');
     P(g,[w*.46+56,h*.95-168,w*.46+72,h*.95-168,w*.46+74,h*.95-146,w*.46+54,h*.95-146]);enche(g,'#ffd27a');tinta(g,2);}}],
  efeitos:[
   {tipo:'brilho',z:12,x:'w*.3',y:'h*.63',r:300,cor:'#b06cff',int:.55,t0:'L2@.4',t1:'P>',sobe:2.5,pulso:[.6,.25]},
   {tipo:'brilho',z:15,x:'w*.66+70',y:'h*.535-24',r:38,cor:'#ffc860',int:.55,pulso:[3,.15]},
   {tipo:'brilho',z:30,x:'w*.46+64',y:'h*.95-157',r:110,cor:'#ffc66a',int:.75,pulso:[7,.18]},
   {tipo:'part',z:40,forma:'risco',n:16,area:[0,0,'w','h'],vel:[-160,12],var:[40,8],vida:[1.2,2],tam:[18,40],cor:'#8f9ad0',alfa:.35}],
  legendas:[{txt:'Até que, numa noite sem estrelas...',fala:2,x:56,y:56,w:470}]},
 {id:'2b',poly:[616,28,1772,28,1772,540,595,470],cam:[['Q',1.0,0,0],['L2^.6',1.0,0,0],['L2^.6+0.45',1.12,0,26],['P>',1.07,0,18]],
  camadas:[
   {par:.2,desenha(g,w,h,R){ceu(g,-70,-70,w+140,h+140,['#0e0c2a','#1c1840','#2e2452'],4);
     for(let i=0;i<5;i++){g.globalAlpha=.8;nuvem(g,R()*w-100,h*(.04+.07*i),w*(.4+.4*R()),26+R()*30,R,{cor:'#1f2450',sombra:'#171c40',lw:1,tinta:'#3a4478',retic:false});g.globalAlpha=1;}
     serra(g,-70,w+70,h*.42,h*.06,h*.13,R,{cor:'#1b1a3c',som:'#141330',lw:1.5,tinta:'#3a3a70'});}},
   {par:.6,desenha(g,w,h,R){g.fillStyle=lin(g,0,h*.4,0,h,[[0,'#16233a'],[1,'#1f3340']]);g.fillRect(-70,h*.4,w+140,h);
     for(let i=0;i<40;i++){const y=h*(.42+.5*Math.pow(R(),1.4)),x=R()*w,ww=(30+R()*80)*(.4+(y/h)),hh=ww*.12;P(g,[x,y,x+ww,y-hh*.2,x+ww*1.1,y+hh,x+ww*.1,y+hh*1.1]);enche(g,R()<.5?'#1a2b3a':'#223646');}
     aldeia(g,w*.82,h*.47,7,20,R,{parede:'#2a3352',paredeS:'#1c233c',janela:'#ffd27a',luzJanela:'#ffc860',tetos:['#3a2a4a','#2a2a48'],tinta:'#06040a',lw:1.2});
     aldeia(g,w*.16,h*.5,5,18,R,{parede:'#2a3352',paredeS:'#1c233c',janela:'#ffd27a',luzJanela:'#ffc860',tetos:['#3a2a4a','#2a2a48'],tinta:'#06040a',lw:1.2});
     for(let i=0;i<14;i++){const x=R()*w,y=h*(.45+.4*R());copa(g,x,y,10+y/h*14,R,{fol:'#1c3a3a',som:'#12282a',luz:'#24484a',lw:1,tinta:'#06040a',retic:false});}}}],
  efeitos:[
   {tipo:'fenda',z:50,t0:'L2^.6',t1:'L2^.6+1.0',linhas:F2,cor:'#c27bff',nucleo:'#fff4ff',pulso:[1.4,.2]},
   {tipo:'raios',z:55,t0:'L2^.6+0.25',t1:'P>',de:[[...pontoFenda(F2,.25)],[...pontoFenda(F2,.4)],[...pontoFenda(F2,.55)],[...pontoFenda(F2,.7)],[...pontoFenda(F2,.85)]],sobe:-560,larg:[14,22,30,38,48],cor:'#d9a8ff',cresce:.5,tremula:.25},
   {tipo:'part',z:60,forma:'pedra',n:22,t0:'L2^.6',t1:'L2^.6+1.4',area:['w*.4','h*.6','w*.2','h*.3'],vel:[0,-280],var:[170,90],acel:[0,560],vida:[1.2,1.8],tam:[5,14],cor:'#2a2238'},
   {tipo:'foco',z:70,t0:'L2^.6',t1:'L2^.6+0.7',x:'w*.48',y:'h*.66',r0:'h*.36',n:70,cor:'rgba(240,225,255,.8)'},
   {tipo:'flash',t:'L2^.6',dur:.55,cor:'#ecd8ff',alfa:.85},{tipo:'tremor',t:'L2^.6',dur:1.3,amp:16},
   {tipo:'sfx',t:'L2^.6',txt:'CRAAAC!',x:1400,y:205,tam:118,rot:-.12,cor:'#ffffff',borda:'#b26cff'}],
  legendas:[{txt:'...a terra se partiu.',fala:2,x:650,y:52,w:340}]},
 {id:'2c',poly:[594,486,1772,556,1772,872,576,872],cam:[['Q',1.05,0,20],['P>',1.0,0,-10]],
  camadas:[
   {par:.15,desenha(g,w,h,R){ceu(g,-70,-70,w+140,h+140,['#160f30','#2a1a50','#4a2a70'],4);
     for(let i=0;i<4;i++){g.globalAlpha=.85;nuvem(g,R()*w-80,h*(.05+.1*i),w*(.35+.3*R()),30+R()*30,R,{cor:'#2c2058',sombra:'#5a2f8a',lw:1,tinta:'#4a3a8a',retic:false});g.globalAlpha=1;}}},
   {par:.4,desenha(g,w,h,R){serra(g,-70,w+70,h*.6,h*.05,h*.12,R,{cor:'#1c1838',som:'#141128',lw:1.3,tinta:'#3a3270'});
     g.fillStyle='#141a2a';g.fillRect(-70,h*.6,w+140,h);
     for(let k=0;k<5;k++){const L=geraFenda(300+k,R()*w,h*(.62+.05*R()),R()*w,h*(.8+.25*R()),8,18,1,2,10);for(const l of L){S(g,l.p,false);tinta(g,8,'rgba(178,108,255,.35)');S(g,l.p,false);tinta(g,2.4,'#e0b8ff');}}}},
   {par:.7,mov:[['Q',0,40],['P>',0,-30]],desenha(g,w,h,R){nevoa(g,-40,h*.2,w+80,h*.75,R,{n:22,alfa:.55,espirais:6});}},
   {par:1,mov:[['Q',-20,70],['P>',20,-30]],desenha(g,w,h,R){nevoa(g,-60,h*.5,w+120,h*.6,R,{n:16,alfa:.6,cor:'#7a3fc0',miolo:'#b47aff',espirais:5,linha:'#f0d8ff'});}}],
  efeitos:[{tipo:'part',z:35,forma:'circ',aditivo:true,n:40,area:[0,'h*.4','w','h*.6'],vel:[0,-38],var:[14,12],vida:[3,5],tam:[1.5,3.5],cor:'#d9b0ff',alfa:.9},
   {tipo:'brilho',z:25,x:'w*.5',y:'h*.75',r:520,cor:'#9a5ae0',int:.35,pulso:[.5,.3]}],
  legendas:[{txt:'Das fendas subiu uma névoa roxa, que não pertencia a este mundo.',fala:3,x:1748,y:848,w:560,anc:'br'}]}
]},
// ---------------- 3 · o colapso ----------------
{papel:'#0e0a14',borda:'#e9e2f5',quadros:[
 {id:'3a',poly:[28,28,860,28,830,430,28,470],cam:[['Q',1.0,0,0],['P>',1.06,10,0]],
  camadas:[
   {par:.2,desenha(g,w,h,R){ceu(g,-70,-70,w+140,h+140,['#6a6aa8','#b49ac0','#ead0b0'],4);nuvens(g,-40,h*.3,w+80,h*.12,5,R,{cor:'#f0e4f0',sombra:'#c8b0d0',lw:1.8});}},
   {par:.6,revela:{de:'dir',t0:'L4+0.25',t1:'L4^.3+0.2',suave:70,inverso:true},desenha(g,w,h,R){quadro3a(g,w,h,rng(77),false);}},
   {par:.6,revela:{de:'dir',t0:'L4+0.25',t1:'L4^.3+0.2',suave:70},desenha(g,w,h,R){quadro3a(g,w,h,rng(77),true);}},
   {par:.9,ret:['w*.42','-h*.1','w*.92','h*1.2'],mov:[['L4','w*.55',0],['L4^.3+0.5','-w*.7',0],['P>','-w*1.3',0]],desenha(g,w,h,R){nevoa(g,w*.5,-h*.02,w*.75,h*1.07,R,{n:20,alfa:.7,espirais:4});}}],
  efeitos:[{tipo:'part',z:45,forma:'folha',n:16,t0:'L4~.12',area:[0,'-h*.1','w','h*.4'],vel:[-24,46],var:[22,14],vida:[3,5],tam:[5,8],cor:'#8a7a5a',gira:3}],
  legendas:[{txt:'Onde ela tocava, a vida secava.',fala:4,x:56,y:52,w:430}]},
 {id:'3b',poly:[876,28,1772,28,1772,390,846,428],cam:[['Q',1.0,0,0],['P>',1.08,0,20]],
  camadas:[
   {par:.2,desenha(g,w,h,R){ceu(g,-70,-70,w+140,h+140,['#22102c','#5a1f36','#b8463a'],4);
     for(let i=0;i<4;i++){const x=w*(.15+.25*i),y=h*.55;g.globalAlpha=.7;for(let k=0;k<6;k++){circ(g,x+k*12+(R()-.5)*20,y-k*48,26+k*9);enche(g,'#2a1a26');}g.globalAlpha=1;}}},
   {par:.5,desenha(g,w,h,R){P(g,[w*.38,h*.46,w*.46,h*.43,w*.53,h*.47,w*.6,h*.44,w*.7,h*.5,w*.7,h+70,w*.38,h+70]);g.fillStyle=lin(g,0,h*.44,0,h,[[0,'#1c0c28'],[.55,'#3e1760'],[1,'#a452f2']]);g.fill();
     g.globalAlpha=.45;for(let i=0;i<7;i++){circ(g,w*(.42+.26*R()),h*(.86+.2*R()),34+R()*46);enche(g,'#8a4ad0');}g.globalAlpha=1;
     P(g,[w*.66,h+70,w*.66,h*.58,w*.72,h*.52,w+70,h*.5,w+70,h+70]);enche(g,'#2a1a2a');tinta(g,2,'#5a3a5a');
     ruinas(g,w*.75,h*.5,w*.3,h*.15,R,'#24142a');}},
   {par:.8,pivo:['w*.47','h*.82'],mov:[['L4^.3',0,0,1,0],['L4^.3+2.4',12,26,1,.16]],desenha(g,w,h,R){
     P(g,[-70,h+70,-70,h*.82,w*.47,h*.82,w*.43,h+70]);enche(g,'#3a2430');tinta(g,2.4);
     const tet=['#7a3a3a','#4a3a6a','#6a4a3a'];for(let i=0;i<7;i++){const x=w*(.02+.06*i),y=h*.82,cw=w*.05,ch=h*(.12+.12*R());casa(g,x,y,cw,ch,{teto:tet[i%3],parede:'#8a7a80',paredeS:'#5a4a5a',janela:'#ffb04a',luzJanela:'#ff9a3a',lw:1.6,d:cw*.3});}
     torre(g,w*.4,h*.82,w*.05,h*.42,{parede:'#9a8a8a',paredeS:'#6a5a60',teto:'#5a3a5a',tetoS:'#3a2440',bandeira:'#7a2a2a',lw:2});}}],
  efeitos:[{tipo:'tremor',t:'L4^.3',dur:2.2,amp:10},
   {tipo:'part',z:60,forma:'pedra',n:22,t0:'L4^.3',t1:'P>',area:['w*.38','h*.45','w*.16','h*.3'],vel:[60,30],var:[40,30],acel:[0,430],vida:[1.4,2.2],tam:[4,11],cor:'#3a2430'},
   {tipo:'part',z:65,forma:'circ',n:14,t0:'L4^.3+0.3',area:['w*.3','h*.6','w*.35','h*.3'],vel:[10,-20],var:[20,10],vida:[3,4],tam:[20,40],cor:'#6a5a6a',alfa:.35},
   {tipo:'sfx',t:'L4^.3+0.15',txt:'BRRUUUM!',x:1380,y:315,tam:86,rot:.08,cor:'#ffb35a',borda:'#5a1a1a'}],
  legendas:[{txt:'Cidades inteiras desabaram no abismo...',fala:4,x:1748,y:52,w:420,anc:'tr'}]},
 {id:'3c',poly:[28,486,1772,406,1772,872,28,872],cam:[['Q',1.0,0,0],['P>',1.05,-20,0]],
  camadas:[
   {par:.15,desenha(g,w,h,R){ceu(g,-70,-70,w+140,h+140,['#2a0f30','#6a1f3a','#c2483a','#f08a4a'],5);
     ruinas(g,-70,h*.56,w+140,h*.16,R,'#2a1020');
     for(let i=0;i<9;i++){const x=R()*w;g.fillStyle=rad(g,x,h*.55,4,60,[[0,'rgba(255,170,90,.6)'],[1,'rgba(255,120,60,0)']]);g.fillRect(x-60,h*.55-60,120,120);}}},
   {par:.5,mov:[['L4~.62-0.4',0,150],['L4~.62+1.8',0,0]],osc:{ax:4,ay:6,f:.25},desenha(g,w,h,R){
     criatura(g,w*.63,h*.98,h*.78,R,{tent:3});criatura(g,w*.94,h*1.0,h*.7,R,{tent:2,chifres:false});criatura(g,w*.8,h*1.02,h*.95,R,{tent:4});}},
   {par:.7,desenha(g,w,h,R){nevoa(g,w*.45,h*.55,w*.65,h*.5,R,{n:20,alfa:.75,cor:'#3a1a5a',miolo:'#5a2a8a',espirais:5,linha:'#b07ae0'});}},
   {par:1,osc:{ay:3,f:2.6},desenha(g,w,h,R){
     const gente=[[w*.07,h*.96,h*.36,{}],[w*.13,h*.98,h*.42,{carrega:true}],[w*.2,h*.95,h*.3,{}],[w*.27,h*.97,h*.4,{trouxa:true}],[w*.34,h*.96,h*.33,{}],[w*.4,h*.98,h*.38,{carrega:true}],[w*.46,h*.95,h*.28,{}]];
     gente.forEach(([x,y,hh,o],i)=>{g.globalAlpha=.35;elipse(g,x+hh*.25,y+4,hh*.4,6);enche(g,'#1a0812');g.globalAlpha=1;correndo(g,x,y,hh,Object.assign({fase:i%2?1:-1},o));});}}],
  efeitos:[
   {tipo:'linhas',z:40,t0:'Q',area:[0,'h*.45','w*.55','h*.55'],n:26,cor:'rgba(255,214,190,.45)',vel:-900},
   {tipo:'olhos',z:55,segue:1,t0:'L4~.62',pontos:[['w*.63-h*.78*.14','h*.98-h*.78*.72'],['w*.63+h*.78*.06','h*.98-h*.78*.72'],['w*.8-h*.95*.14','h*1.02-h*.95*.72'],['w*.8+h*.95*.06','h*1.02-h*.95*.72'],['w*.94-h*.7*.14','h*1.0-h*.7*.72'],['w*.94+h*.7*.06','h*1.0-h*.7*.72']],cor:'#ffe36a',r:26},
   {tipo:'part',z:45,forma:'circ',aditivo:true,n:26,area:[0,'h*.3','w','h*.7'],vel:[-20,-40],var:[20,14],vida:[2,4],tam:[1.5,3],cor:'#ffb070',alfa:.85}],
  legendas:[{txt:'...e das sombras nasceram criaturas sem nome.',fala:4,x:60,y:508,w:500}]}
]},
// ---------------- 4 · o mago e as nove orbes ----------------
{papel:'#0e0a14',borda:'#e9e2f5',quadros:[
 {id:'4a',poly:[28,28,640,28,600,872,28,872],cam:[['Q',1.08,0,60],['P>',1.0,0,-10]],
  camadas:[
   {par:.15,desenha(g,w,h,R){ceu(g,-70,-70,w+140,h+140,['#0b1230','#1a2860','#33448a','#4a4a8a'],5);
     astro(g,w*.6,h*.3,150,'#f3ecd0','#cfd8ff');g.globalAlpha=.25;for(let i=0;i<9;i++){circ(g,w*.6+(R()-.5)*190,h*.3+(R()-.5)*190,8+R()*22);enche(g,'#c8c0a8');}g.globalAlpha=1;
     circ(g,w*.6,h*.3,150);tinta(g,2.5,'#8a90c0');
     for(let i=0;i<5;i++){g.globalAlpha=.9;nuvem(g,R()*w-120,h*(.18+.1*i),w*(.5+.4*R()),40+R()*30,R,{cor:'#26346a',sombra:'#1a2450',lw:1.2,tinta:'#5a6aa8',luz:'#7a8ad0',retic:false});g.globalAlpha=1;}}},
   {par:.4,desenha(g,w,h,R){g.fillStyle=lin(g,0,h*.62,0,h,[[0,'#1a1a3a'],[1,'#120f22']]);g.fillRect(-70,h*.62,w+140,h);
     ruinas(g,-70,h*.68,w+140,h*.06,R,'#0e0c1c');
     for(let k=0;k<4;k++){const L=geraFenda(400+k,R()*w,h*(.66+.05*R()),R()*w,h*(.8+.2*R()),7,14,1,2,8);for(const l of L){S(g,l.p,false);tinta(g,7,'rgba(178,108,255,.35)');S(g,l.p,false);tinta(g,2,'#e0b8ff');}}
     nevoa(g,-40,h*.7,w+80,h*.3,R,{n:10,alfa:.45,espiral:false});}},
   {par:1,desenha(g,w,h,R){P(g,[-70,h+70,-70,h*.8,w*.2,h*.78,w*.55,h*.8,w*.8,h*.84,w*.86,h+70]);enche(g,'#1c1830');
     g.save();P(g,[-70,h+70,-70,h*.8,w*.2,h*.78,w*.55,h*.8,w*.8,h*.84,w*.86,h+70]);g.clip();reticula(g,-70,h*.8,w,h*.25,5,(x,y)=>clamp((y-h*.82)/(h*.15),0,1)*2,'rgba(0,0,0,.5)');g.restore();
     g.beginPath();g.moveTo(-70,h*.8);g.lineTo(w*.2,h*.78);g.lineTo(w*.55,h*.8);g.lineTo(w*.8,h*.84);g.lineTo(w*.86,h+70);tinta(g,3,'#8a9ad8');
     magoCostas(g,w*.42,h*.8,h*.42,{luz:'#cfd8ff'});}}],
  efeitos:[{tipo:'brilho',z:5,x:'w*.6',y:'h*.3',r:420,cor:'#c8d4ff',int:.3,pulso:[.3,.2]},
   {tipo:'brilho',z:30,x:'w*.42+h*.42*.25',y:'h*.8-h*.42*1.13',r:46,cor:'#bfe6ff',int:.9,pulso:[2,.2]},
   {tipo:'part',z:40,forma:'risco',n:18,area:[0,0,'w','h'],vel:[-190,16],var:[50,10],vida:[1,1.8],tam:[20,50],cor:'#c9d6ff',alfa:.35}],
  legendas:[{txt:'Foi então que um mago reuniu as nove orbes,',fala:5,x:56,y:846,w:510,anc:'bl'}]},
 {id:'4b',poly:[656,28,1772,28,1772,430,637,470],cam:[['Q',1.0,0,0],['P>',1.07,0,10]],
  camadas:[
   {par:.3,desenha(g,w,h,R){g.fillStyle=lin(g,0,0,0,h,[[0,'#160f30'],[1,'#0a0818']]);g.fillRect(-70,-70,w+140,h+140);
     g.globalAlpha=.32;g.beginPath();for(let r=0;r<14;r++){const yy=-70+r*h*.09;g.moveTo(-70,yy);g.lineTo(w+70,yy);for(let c=0;c<17;c++){const xx=-70+c*w*.075+(r%2)*w*.0375;g.moveTo(xx,yy);g.lineTo(xx,yy+h*.09);}}tinta(g,1.4,'#04020a');g.globalAlpha=1;
     vitral(g,w*.42,h*.42,h*.62,R);
     g.save();g.globalCompositeOperation='lighter';g.fillStyle=rad(g,w*.42,h*.42,h*.2,h*1.2,[[0,'rgba(150,120,255,.22)'],[1,'rgba(150,120,255,0)']]);g.fillRect(-70,-70,w+140,h+140);g.restore();}},
   {par:.8,desenha(g,w,h,R){magoBusto(g,w*.42,h*.4,h*.74);}}],
  efeitos:[{tipo:'olhos',z:40,t0:'Q',pontos:[['w*.42-h*.74*.085','h*.4-h*.74*.14'],['w*.42+h*.74*.085','h*.4-h*.74*.14']],cor:'#fff3a8',r:30},
   {tipo:'orbes',z:50,arco:{x:'w*.42',y:'h*.4+h*.74*.36',rx:'h*.74*.33',ry:'h*.74*.1',a0:3.6,a1:5.82},r:15,acende:'L5~.62',passo:.42,flutua:3}],
  legendas:[{txt:'as pedras que guardavam o coração do mundo.',fala:5,x:1748,y:52,w:420,anc:'tr'}]},
 {id:'4c',poly:[636,486,1772,446,1772,872,616,872],cam:[['Q',1.0,0,0],['P>',1.08,0,-12]],
  camadas:[
   {par:.2,desenha(g,w,h,R){g.fillStyle=lin(g,0,0,0,h,[[0,'#100c2a'],[1,'#2a1f50']]);g.fillRect(-70,-70,w+140,h+140);
     for(let k=0;k<3;k++){g.globalAlpha=.25;g.beginPath();for(let i=0;i<=80;i++){const a=i/80*TAU*1.6+k*2.1,r=40+i*4.2;const x=w*.5+Math.cos(a)*r*1.5,y=h*.42+Math.sin(a)*r*.55;i?g.lineTo(x,y):g.moveTo(x,y);}tinta(g,18,k===1?'#6a4ad0':'#3a5ad0');g.globalAlpha=1;}
     for(let i=0;i<80;i++){circ(g,R()*w,R()*h*.85,.7+R()*1.5);enche(g,'rgba(240,235,255,.85)');}
     P(g,[-70,h+70,-70,h*.93,w*.3,h*.9,w*.7,h*.91,w+70,h*.94,w+70,h+70]);enche(g,'#141024');g.beginPath();g.moveTo(-70,h*.93);g.lineTo(w*.3,h*.9);g.lineTo(w*.7,h*.91);g.lineTo(w+70,h*.94);tinta(g,2.4,'#6a6ab0');}},
   {par:.45,ret:['w*.5-h*.64','h*.4616-h*.64','h*1.28','h*1.28'],gira:.09,mov:[['L5~.62-0.6',0,0,1,0,0],['L5~.62+1.4',0,0,1,0,1]],desenha(g,w,h,R){circuloMagico(g,w*.5,h*.4616,h*.6,{cor:'#cfe0ff'});}},
   {par:.7,desenha(g,w,h,R){magoBracos(g,w*.5,h*.94,h*.52);}}],
  efeitos:[{tipo:'olhos',z:30,t0:'Q',pontos:[['w*.5-h*.52*.026','h*.94-h*.52*.85'],['w*.5+h*.52*.026','h*.94-h*.52*.85']],cor:'#fff3a8',r:14},
   {tipo:'orbes',z:50,arco:{x:'w*.5',y:'h*.94-h*.52*.92',rx:'w*.27',ry:'h*.3',a0:3.35,a1:6.07},r:30,acende:'L5~.62',passo:.42,flutua:5,fios:['w*.5','h*.94-h*.52*1.06']},
   {tipo:'part',z:45,forma:'faisca',aditivo:true,n:30,t0:'L5~.62',area:['w*.15',0,'w*.7','h*.75'],vel:[0,-14],var:[12,10],vida:[1.5,3],tam:[2,4.5],cor:'#fff2c0'}],
  legendas:[{txt:'Uma a uma, ele despertou a luz de cada uma delas.',fala:5,x:1748,y:848,w:450,anc:'br'}]}
]},
// ---------------- 5 · as ilhas erguidas ----------------
{papel:PAPEL,quadros:[
 {id:'5a',poly:[28,28,1772,28,1772,400,28,440],cam:[['Q',1.0,0,0],['P>',1.06,-24,0]],
  camadas:[
   {par:.15,desenha(g,w,h,R){ceu(g,-70,-70,w+140,h+140,['#26357a','#7a4a8a','#e07a7a','#ffb86a'],6);astro(g,w*.66,h*.66,60,'#fff1c8','#ffd28a');
     nuvens(g,-40,h*.4,w+80,h*.14,8,R,{cor:'#ffd9c0',sombra:'#c98aa0',lw:1.8,retCor:'#8a5a8a'});}},
   {par:.45,desenha(g,w,h,R){serra(g,-70,w+70,h*.68,h*.06,h*.16,R,{cor:'#5a4a7a',som:'#43385e',lw:1.8});
     g.fillStyle=lin(g,0,h*.66,0,h,[[0,'#4a3a5a'],[1,'#2a2034']]);g.fillRect(-70,h*.66,w+140,h);
     for(let k=0;k<6;k++){const L=geraFenda(500+k,R()*w,h*(.7+.05*R()),R()*w,h*(.85+.2*R()),8,16,1,2,10);for(const l of L){S(g,l.p,false);tinta(g,8,'rgba(178,108,255,.35)');S(g,l.p,false);tinta(g,2.2,'#e0b8ff');}}
     nevoa(g,-40,h*.72,w+80,h*.3,R,{n:14,alfa:.4,espiral:false});}},
   {par:.8,desenha(g,w,h,R){P(g,[w*.22,h+70,w*.24,h*.86,w*.28,h*.82,w*.33,h*.83,w*.37,h*.88,w*.4,h+70]);enche(g,'#2a2236');tinta(g,2.4);magoBracos(g,w*.305,h*.83,h*.34,{costas:true});}}],
  efeitos:[{tipo:'orbes',z:40,arco:{x:'w*.305',y:'h*.83-h*.34*1.1',rx:'w*.085',ry:'h*.16',a0:3.4,a1:6.02},r:20,acende:'Q-1',passo:0,flutua:3,
    raios:{t0:'L6^.15',cresce:.6,alvos:[['w*.05','h*.95'],['w*.14','h*.82'],['w*.22','h*.98'],['w*.42','h*.9'],['w*.52','h*.78'],['w*.62','h*.96'],['w*.74','h*.84'],['w*.86','h*.95'],['w*.96','h*.8']]}},
   {tipo:'tremor',t:'L6^.15+0.1',dur:2.4,amp:9},
   {tipo:'sfx',t:'L6^.15+0.1',txt:'RRRUUUM!',x:1360,y:150,tam:100,rot:-.06,cor:'#ffd27a',borda:'#7a3a1a'},
   {tipo:'part',z:45,forma:'faisca',aditivo:true,n:24,t0:'L6^.15',area:[0,'h*.6','w','h*.4'],vel:[0,-40],var:[20,20],vida:[1,2],tam:[2,4],cor:'#fff0c8'}],
  legendas:[{txt:'Com o poder das orbes,',fala:6,x:56,y:52,w:360}]},
 {id:'5b',poly:[28,456,760,439,730,872,28,872],cam:[['Q',1.0,0,10],['P>',1.05,0,-20]],
  camadas:[
   {par:.2,desenha(g,w,h,R){ceu(g,-70,-70,w+140,h+140,['#6a5a9a','#e09a8a','#ffcf8a'],4);nuvens(g,-40,h*.18,w+80,h*.12,4,R,{cor:'#ffe6cc',sombra:'#e0a8a0',lw:1.6});}},
   {par:.5,desenha(g,w,h,R){g.fillStyle='#4a3a4a';g.fillRect(-70,h*.62,w+140,h);
     elipse(g,w*.5,h*.82,w*.3,h*.1);g.fillStyle=rad(g,w*.5,h*.84,10,w*.3,[[0,'#ffd28a'],[.5,'#a0503a'],[1,'#1a0f18']]);g.fill();tinta(g,2.5);
     for(let k=0;k<8;k++){const a=k/8*TAU,L=geraFenda(600+k,w*.5+Math.cos(a)*w*.3,h*.82+Math.sin(a)*h*.1,w*.5+Math.cos(a)*w*.62,h*.82+Math.sin(a)*h*.22,5,8,0,2,4);
      for(const l of L){S(g,l.p,false);tinta(g,6,rgba(COR_ORBE[ORBES[k]],.4));S(g,l.p,false);tinta(g,2,'#fff4d0');}}
     for(let i=0;i<16;i++){const x=R()*w,y=h*(.66+.3*R());elipse(g,x,y,6+R()*10,4+R()*6);enche(g,'#6a5560');tinta(g,1.4);}}},
   {par:.8,ret:[110,120,520,330],mov:[['L6~.3',0,50],['P>',0,-170]],osc:{rot:.02,f:.3},desenha(g,w,h,R){
     ilha(g,w*.5,h*.6,w*.48,R,{fundo:.5,raizes:9});arvore(g,w*.42,h*.6,58,R,{lw:1.6});pinheiro(g,w*.58,h*.6,52,R,{lw:1.4});casa(g,w*.47,h*.63,30,22,{lw:1.4,teto:'#4a6fd1'});}}],
  efeitos:[{tipo:'brilho',z:15,x:'w*.5',y:'h*.84',r:240,cor:'#ffc070',int:.55,pulso:[2,.25]},
   {tipo:'part',z:50,forma:'pedra',segue:2,n:16,t0:'L6~.3',t1:'P>',area:['w*.36','h*.78','w*.28','h*.08'],vel:[0,40],var:[30,20],acel:[0,520],vida:[1,1.6],tam:[3,9],cor:'#6a5560'},
   {tipo:'raios',z:55,t0:'L6~.3-0.2',t1:'P>',de:[['w*.2','-h*.2'],['w*.5','-h*.25'],['w*.8','-h*.2']],para:[['w*.4','h*.7'],['w*.5','h*.66'],['w*.6','h*.7']],larg:[16,22,16],cor:'#ffe7a8',cresce:.4,tremula:.2}],
  legendas:[{txt:'ele arrancou da terra os últimos pedaços ainda puros...',fala:6,x:58,y:480,w:450}]},
 {id:'5c',poly:[776,438,1772,416,1772,872,746,872],cam:[['Q',1.0,0,0],['P>',1.04,0,-10]],
  camadas:[
   {par:.1,desenha(g,w,h,R){ceu(g,-70,-70,w+140,h+140,['#3a7ad0','#8ec2ee','#f7d29a'],5);}},
   {par:.6,mov:[['L6~.7-0.7',0,280],['P>',0,0]],desenha(g,w,h,R){
     const ils=[['deserto',w*.16,h*.36,w*.14],['pantano',w*.84,h*.34,w*.15],['ruinas',w*.3,h*.18,w*.1],['arquipelago',w*.7,h*.17,w*.11],['floresta',w*.08,h*.62,w*.11],['vulcao',w*.92,h*.6,w*.12]];
     for(const[t,x,y,ww]of ils)ilhaBioma(g,t,x,y,ww,R,{lw:1.1});
     ilhaCentral(g,w*.5,h*.38,w*.34,R);}},
   {par:1,mov:[['L6~.7-0.7',0,-40],['P>',0,150]],desenha(g,w,h,R){for(let r=0;r<3;r++)nuvens(g,-80,h*(.62+.12*r),w+160,h*.18,6+r,R,{lw:2,sombra:'#d4def2'});}}],
  efeitos:[{tipo:'sol',z:5,x:'w*.5',y:'h*1.1',n:16,r0:60,r1:900,cor:'#fff2c0',alfa:.18,giro:.03},
   {tipo:'part',z:45,forma:'faisca',aditivo:true,n:24,area:[0,0,'w','h*.8'],vel:[0,-20],var:[10,10],vida:[1.5,3],tam:[2,4],cor:'#fff6d8'}],
  legendas:[{txt:'...e os ergueu aos céus.',fala:6,x:1748,y:848,w:380,anc:'br'}]}
]},
// ---------------- 6 · acima das nuvens (página inteira) ----------------
{papel:PAPEL,quadros:[
 {id:'6',poly:[28,28,1772,28,1772,872,28,872],cache:1.3,
  cam:[['P',1.0,0,0],['L7~.38',1.0,0,0],['L7~.38+1.8',1.32,0,30],['L7~.72',1.32,0,30],['L7~.72+1.6',1.0,0,0],['P>',1.05,0,12]],
  camadas:[
   {par:.1,desenha(g,w,h,R){ceu(g,-70,-70,w+140,h+140,['#3a8ae0','#86c4f2','#cfe6f6','#fde2b6'],7);astro(g,w*.13,h*.14,52,'#fffbe6','#fff0b0');
     g.globalAlpha=.7;for(let i=0;i<9;i++){elipse(g,R()*w,40+R()*h*.3,120+R()*160,7+R()*6,-.05);enche(g,'#ffffff');}g.globalAlpha=1;
     nuvens(g,-80,h*.5,w+160,h*.12,10,R,{lw:1.6,sombra:'#dfe6f6',retCor:'#aab6dc'});}},
   ilha6(.31,.25,170,.3,'ruinas',0),ilha6(.69,.25,170,.3,'arquipelago',1.3),ilha6(.11,.43,230,.45,'deserto',2.1),ilha6(.89,.43,230,.45,'pantano',3.2),
   {par:.55,ret:[520,120,710,700],osc:{ay:5,f:.12},desenha(g,w,h,R){ilhaCentral(g,w*.5,h*.42,560,R);}},
   {par:.85,desenha(g,w,h,R){marNuvens(g,w,h,R);}},
   ilha6(.25,.66,300,.75,'floresta',4.4),ilha6(.75,.66,300,.75,'vulcao',5.1),
   {par:1.1,desenha(g,w,h,R){nuvem(g,-160,h*.78,520,150,R,{lw:2.4});nuvem(g,w-340,h*.8,520,140,R,{lw:2.4});}}],
  efeitos:[
   {tipo:'brilho',z:5,x:'w*.13',y:'h*.14',r:260,cor:'#fff2c8',int:.4,pulso:[.2,.1]},
   {tipo:'brilho',z:45,x:'w*.5',y:'h*.4',r:330,cor:'#ffe9a8',int:.22,t0:'L7~.38',pulso:[.4,.25]},
   {tipo:'fendas',z:65,par:.85,pontos:VAOS6.map(([x,y])=>['w*'+x,'h*'+(y+.01).toFixed(3)]),r:130,cor:'#b06cff',int:.5,mais:'P>',pulso:[.45,.5]},
   {tipo:'part',z:20,forma:'passaro',n:7,area:['w*.55','h*.12','w*.25','h*.12'],vel:[-46,-3],var:[8,4],vida:[12,15],tam:[7,10],cor:INK},
   {tipo:'part',z:46,forma:'faisca',aditivo:true,n:26,area:['w*.32','h*.25','w*.36','h*.3'],vel:[0,-10],var:[8,6],vida:[2,4],tam:[2,4],cor:'#fff2c0'},
   {tipo:'part',z:95,forma:'faisca',aditivo:true,n:16,area:['w*.735','h*.47','w*.04','h*.04'],vel:[4,-40],var:[10,12],vida:[1,2],tam:[1.5,3],cor:'#ffb060'},
   ...[[.31,.25,.3],[.69,.25,.3],[.11,.43,.45],[.89,.43,.45],[.25,.66,.75],[.75,.66,.75]].map(([x,y,p],i)=>({tipo:'brilho',z:i<2?25:i<4?45:95,par:p,x:'w*'+x,y:'h*'+(y-.02).toFixed(2),r:110+90*p,cor:'#fff0c0',int:.32,t0:'L7~.72+'+(i*.22).toFixed(2),t1:'L7~.72+'+(1.6+i*.22).toFixed(2),sobe:.35}))],
  legendas:[{txt:'Acima das nuvens, as sete ilhas flutuam até hoje.',fala:7,x:58,y:54,w:500},
   {txt:'No centro, a ilha onde a vida resistiu... e, ao seu redor, outras seis.',fala:7,x:1742,y:54,w:500,anc:'tr'}]}
]},
// ---------------- 7 · seis mundos (um quadro para cada bioma; cada um aparece quando a narradora fala dele) ----------------
{papel:PAPEL,quadros:[
 quadroBioma('7a',[28,28,600,28,588,388,28,388],'deserto',['#f0a048','#f8c67a','#fde4b0','#fff3d8'],
  [{txt:'Cada uma guarda um mundo próprio:',fala:8,x:44,y:42,w:400},{txt:'o deserto de areias douradas,',fala:8,x:572,y:372,w:330,anc:'br'}],
  {fundo(g,w,h,R){astro(g,w*.16,h*.3,34,'#fff6d0','#ffd27a');nuvens(g,-40,h*.8,w+80,h*.22,7,R,{cor:'#fff0d8',sombra:'#f0c8a0',lw:1.6,retCor:'#d09a7a'});},
   efeitos:[{tipo:'brilho',z:5,x:'w*.16',y:'h*.3',r:150,cor:'#fff0c0',int:.4,pulso:[.3,.15]},
    {tipo:'part',z:40,forma:'risco',n:18,area:[0,'h*.25','w','h*.6'],vel:[-170,6],var:[40,6],vida:[1.2,2],tam:[14,34],cor:'#f8d48a',alfa:.6}]}),
 quadroBioma('7b',[616,28,1184,28,1196,382,604,388],'pantano',['#4e6c6a','#7a9a8a','#b8c8b0','#e0e8d4'],
  [{txt:'o pântano coberto de névoa,',fala:8,x:1170,y:366,w:330,anc:'br'}],
  {fundo(g,w,h,R){circ(g,w*.78,h*.26,30);g.fillStyle='rgba(255,252,230,.55)';g.fill();nevoa(g,-40,h*.45,w+80,h*.55,R,{n:12,alfa:.35,cor:'#c8dcc8',miolo:'#eef6e8',espiral:false});},
   frente(g,w,h,R){nevoa(g,-60,h*.55,w+120,h*.5,R,{n:10,alfa:.42,cor:'#d8e8d0',miolo:'#f4fbef',espirais:3,linha:'#ffffff',alfaLinha:.4});},movFrente:[['Q',-40,0],['P>',40,0]],
   efeitos:[{tipo:'part',z:45,forma:'circ',aditivo:true,n:26,area:['w*.15','h*.2','w*.7','h*.6'],vel:[6,-8],var:[14,12],vida:[2,4],tam:[1.6,3.2],cor:'#e6ff8a',alfa:.95}]}),
 quadroBioma('7c',[1200,28,1772,28,1772,376,1212,382],'vulcao',['#24101a','#5e1a22','#b8402a','#ee8a3a'],
  [{txt:'o vulcão que nunca dorme,',fala:8,x:1756,y:360,w:320,anc:'br'}],
  {wi:290,ty:.6,fundo(g,w,h,R){for(let i=0;i<5;i++){g.globalAlpha=.8;nuvem(g,R()*w-100,h*(.05+.12*i),w*(.4+.4*R()),26+R()*26,R,{cor:'#3a2228',sombra:'#2a161c',lw:1.2,tinta:'#5a2a2a',retic:false});g.globalAlpha=1;}
    g.fillStyle=rad(g,w*.5,h*1.05,10,w*.6,[[0,'rgba(255,140,60,.55)'],[1,'rgba(255,90,40,0)']]);g.fillRect(-70,-70,w+140,h+140);},
   efeitos:[{tipo:'brilho',z:15,segue:1,x:'w*.5+290*.03',y:'h*.6-290*.4',r:110,cor:'#ff8a3a',int:.65,pulso:[1.3,.3]},
    {tipo:'part',z:30,segue:1,forma:'faisca',aditivo:true,n:26,area:['w*.5-30','h*.6-290*.45','60','30'],vel:[10,-70],var:[30,25],vida:[1,2.2],tam:[1.5,3.5],cor:'#ffb060'},
    {tipo:'part',z:28,forma:'circ',n:10,area:['w*.45','h*.05','w*.3','h*.2'],vel:[14,-16],var:[8,6],vida:[3,5],tam:[10,22],cor:'#2a1a20',alfa:.35}]}),
 quadroBioma('7d',[28,404,588,404,600,762,28,762],'arquipelago',['#3a8ae0','#7cc0f0','#cfe8f8','#f6f0e0'],
  [{txt:'as ilhotas unidas por pontes,',fala:8,x:44,y:418,w:330}],
  {wi:340,ty:.5,fundo(g,w,h,R){nuvens(g,-40,h*.82,w+80,h*.2,7,R,{lw:1.8,sombra:'#d7e1f5',retCor:'#9fb0d8'});g.globalAlpha=.7;for(let i=0;i<5;i++){elipse(g,R()*w,20+R()*h*.3,60+R()*90,5+R()*4,-.04);enche(g,'#ffffff');}g.globalAlpha=1;},
   frente(g,w,h,R){nuvem(g,-90,h*.86,300,90,R,{lw:2});nuvem(g,w-200,h*.9,300,80,R,{lw:2});},movFrente:[['Q',-20,0],['P>',30,0]],
   efeitos:[{tipo:'part',z:20,forma:'passaro',n:5,area:['w*.6','h*.12','w*.3','h*.2'],vel:[-40,-3],var:[8,4],vida:[10,13],tam:[6,9],cor:INK}]}),
 quadroBioma('7e',[604,404,1196,398,1184,756,616,762],'floresta',['#6ab89a','#a8d8b8','#eaf0c4','#fff6d8'],
  [{txt:'a floresta sem fim...',fala:8,x:1170,y:416,w:280,anc:'tr'}],
  {wi:300,ty:.55,fundo(g,w,h,R){serra(g,-70,w+70,h*.92,h*.12,h*.26,R,{cor:'#9ac8b8',som:'#78a898',lw:1.2,tinta:'#4a7a6a'});nuvens(g,-40,h*.84,w+80,h*.2,6,R,{lw:1.6,sombra:'#d4e6dc',retCor:'#9ac0b0'});},
   efeitos:[{tipo:'sol',z:3,x:'w*.1',y:'-h*.1',n:12,r0:40,r1:700,cor:'#fff6c8',alfa:.16,giro:.04},
    {tipo:'part',z:45,forma:'folha',n:14,area:[0,'-h*.1','w','h*.4'],vel:[-20,40],var:[20,12],vida:[3,5],tam:[4,7],cor:'#7cc35a',gira:3},
    {tipo:'part',z:20,forma:'passaro',n:4,area:['w*.1','h*.1','w*.3','h*.2'],vel:[36,-4],var:[8,4],vida:[10,13],tam:[6,8],cor:INK}]}),
 quadroBioma('7f',[1212,398,1772,392,1772,750,1200,756],'ruinas',['#262050','#4e4282','#a882b0','#eebca4'],
  [{txt:'e as ruínas de um tempo esquecido.',fala:8,x:1756,y:736,w:340,anc:'br'}],
  {wi:310,ty:.5,fundo(g,w,h,R){astro(g,w*.78,h*.2,26,'#f3ecd0','#cfd8ff',{raios:12});for(let i=0;i<40;i++){circ(g,R()*w,R()*h*.5,.6+R()*1.3);enche(g,'rgba(255,250,235,.8)');}
    nuvens(g,-40,h*.84,w+80,h*.2,6,R,{lw:1.6,cor:'#d8c8e8',sombra:'#a890c0',retCor:'#7a6a9a',tinta:'#3a2a5a'});},
   efeitos:[{tipo:'estrelas',z:3,n:16,area:[0,0,'w','h*.45'],cor:'#fffbe8'},
    {tipo:'part',z:45,forma:'circ',aditivo:true,n:20,area:['w*.2','h*.2','w*.6','h*.6'],vel:[4,-10],var:[8,8],vida:[3,5],tam:[1.4,2.8],cor:'#e0c8ff',alfa:.85}]}),
 {id:'7g',poly:[28,778,1772,766,1772,872,28,872],cam:[['Q',1.0,0,0],['P>',1.06,0,0]],
  camadas:[
   {par:.3,desenha(g,w,h,R){g.fillStyle=lin(g,0,0,0,h,[[0,'#2a1c4a'],[1,'#0c0716']]);g.fillRect(-70,-70,w+140,h+140);
     for(let k=0;k<6;k++){const L=geraFenda(820+k,w*(.08+.17*k),h*.35,w*(.14+.17*k),h*1.05,6,12,1,2,6);for(const l of L){S(g,l.p,false);tinta(g,7,'rgba(178,108,255,.4)');S(g,l.p,false);tinta(g,2,'#f0d8ff');}}}},
   {par:.7,mov:[['Q',-30,0],['P>',30,0]],desenha(g,w,h,R){for(let i=0;i<16;i++){const x=-80+i*(w+160)/16+(R()-.5)*30;if(i%3===1)continue;nuvem(g,x,-h*.35,(w+160)/16*1.5,h*.75,R,{lw:1.6,cor:'#e8e2f4',sombra:'#b8a8d8',retCor:'#8a7ab0',retic:false});}}}],
  efeitos:[{tipo:'fendas',z:15,pontos:[['w*.14','h*.75'],['w*.31','h*.8'],['w*.48','h*.72'],['w*.65','h*.82'],['w*.82','h*.76']],r:50,cor:'#b06cff',int:.55,mais:'L9',pulso:[.45,.5]},
   {tipo:'part',z:20,forma:'circ',aditivo:true,n:18,area:[0,'h*.4','w','h*.6'],vel:[0,-16],var:[6,6],vida:[2,4],tam:[1.2,2.6],cor:'#d9b0ff',alfa:.9}],
  legendas:[{txt:'Lá embaixo, as fendas ainda pulsam, à espera.',fala:9,x:1748,y:860,w:760,anc:'br'}]}
]},
// ---------------- 8 · o poder espalhado ----------------
{papel:'#0e0a14',borda:'#e9e2f5',quadros:[
 {id:'8a',poly:[28,28,640,28,600,872,28,872],cam:[['Q',1.04,0,20],['P>',1.0,0,-20]],
  camadas:[
   {par:.15,desenha(g,w,h,R){ceu(g,-70,-70,w+140,h+140,['#0b0f2e','#1f2458','#4a3a78','#a06a98'],6);astro(g,w*.72,h*.15,46,'#f3ecd0','#cfd8ff');
     for(let i=0;i<70;i++){circ(g,R()*w,R()*h*.6,.6+R()*1.5);enche(g,'rgba(255,250,235,'+(.5+.5*R())+')');}}},
   {par:.35,desenha(g,w,h,R){for(const[x,y,s,t]of[[w*.15,h*.5,110,'deserto'],[w*.85,h*.46,120,'ruinas'],[w*.55,h*.58,90,'arquipelago']]){ilhaBioma(g,t,x,y,s,R,{lw:1});}
     g.save();g.globalCompositeOperation='source-atop';g.fillStyle='rgba(30,30,80,.55)';g.fillRect(-70,-70,w+140,h+140);g.restore();
     nuvens(g,-60,h*.64,w+120,h*.1,6,R,{cor:'#3a3a70',sombra:'#2a2a58',lw:1.2,tinta:'#1a1838',retic:false,corEsp:'#5a5a98'});}},
   {par:.85,desenha(g,w,h,R){// alto da torre do castelo: parapeito de pedra com ameias
     const y0=h*.86;g.fillStyle=lin(g,0,y0,0,h,[[0,'#5a5478'],[1,'#2a2440']]);g.fillRect(-70,y0,w+140,h);
     for(let i=-1;i<9;i++){const x=i*w*.13;P(g,[x,y0,x+w*.08,y0,x+w*.08,y0-h*.05,x,y0-h*.05]);enche(g,'#6a6488');tinta(g,2,'#120c20');}
     g.beginPath();g.moveTo(-70,y0);g.lineTo(w+70,y0);for(let r=1;r<5;r++){const yy=y0+r*h*.035;g.moveTo(-70,yy);g.lineTo(w+70,yy);for(let c=0;c<10;c++){const xx=c*w*.11+(r%2)*w*.055;g.moveTo(xx,yy-h*.035);g.lineTo(xx,yy);}}tinta(g,1.6,'#1a1430');}},
   {par:.85,mov:[['L10~.15',0,0,1,0,1],['L10~.15+2.6',0,-24,1,0,0]],desenha(g,w,h,R){magoBracos(g,w*.5,h*.86,h*.46);}}],
  efeitos:[{tipo:'brilho',z:32,x:'w*.5',y:'h*.62',r:260,cor:'#ffe0a0',int:.55,t0:'L10~.15',t1:'L10~.15+2.4',sobe:.8},
   {tipo:'orbes',z:50,arco:{x:'w*.5',y:'h*.86-h*.46*.96',rx:'w*.36',ry:'h*.17',a0:3.25,a1:6.17},r:22,acende:'Q-8',passo:0,flutua:4,apaga:'L10~.15+0.5'},
   {tipo:'part',z:45,forma:'circ',aditivo:true,n:40,t0:'L10~.15',t1:'P>',area:['w*.36','h*.4','w*.28','h*.48'],vel:[0,-46],var:[26,18],vida:[1.5,3],tam:[1.5,4],cor:'#ffe6a8',modo:'emite'},
   {tipo:'part',z:55,forma:'cometa',aditivo:true,n:14,t0:'L10~.15+0.4',t1:'P>',area:['w*.42','h*.35','w*.16','h*.2'],vel:[0,-430],var:[240,90],vida:[.8,1.4],tam:[40,80],cores:ORBES.map(o=>COR_ORBE[o]),modo:'emite'}],
  legendas:[{txt:'Quando o mago se foi,',fala:10,x:56,y:52,w:380}]},
 {id:'8b',poly:[656,28,1772,28,1772,470,637,510],cam:[['Q',1.0,0,0],['P>',1.07,-20,10]],
  camadas:[
   {par:.15,desenha(g,w,h,R){ceu(g,-70,-70,w+140,h+140,['#060920','#111846','#26286a','#4a3a7a'],5);
     g.save();g.globalAlpha=.25;g.translate(w*.5,h*.4);g.rotate(-.35);elipse(g,0,0,w*.7,h*.12);g.fillStyle=rad(g,0,0,0,w*.7,[[0,'#c8c0ff'],[1,'rgba(200,192,255,0)']]);g.fill();g.restore();
     for(let i=0;i<120;i++){circ(g,R()*w,R()*h,.5+R()*1.3);enche(g,'rgba(240,235,255,'+(.4+.6*R())+')');}}},
   {par:.5,desenha(g,w,h,R){const ils=[['vulcao',w*.12,h*.62,150],['floresta',w*.88,h*.6,160],['pantano',w*.32,h*.74,120],['ruinas',w*.7,h*.76,120]];
     for(const[t,x,y,s]of ils)ilhaBioma(g,t,x,y,s,R,{lw:1.2});ilhaCentral(g,w*.5,h*.66,300,R);
     g.save();g.globalCompositeOperation='source-atop';g.fillStyle='rgba(20,22,70,.58)';g.fillRect(-70,-70,w+140,h+140);g.restore();
     for(let i=0;i<26;i++){const x=w*.5+(R()-.5)*300*.7,y=h*.66+(R()-.3)*40;g.fillStyle='rgba(255,210,120,.95)';g.fillRect(x,y,2.5,3);}}},
   {par:.85,desenha(g,w,h,R){nuvens(g,-80,h*.86,w+160,h*.16,9,R,{cor:'#2e2e64',sombra:'#22224e',lw:1.4,tinta:'#141236',retic:false,corEsp:'#4a4a8a'});}}],
  efeitos:[{tipo:'estrelas',z:5,n:30,area:[0,0,'w','h*.5'],cor:'#fffbe8'},
   {tipo:'part',z:30,forma:'cometa',aditivo:true,n:30,area:['w*.15','-h*.25','w*1.0','h*.3'],vel:[-170,220],var:[60,50],vida:[1.6,2.6],tam:[70,140],cores:ORBES.map(o=>COR_ORBE[o])},
   ...[[.5,.62,'#ffd27a'],[.14,.58,'#ffb056'],[.87,.56,'#8fe07a'],[.33,.72,'#7fd6ff'],[.7,.74,'#d3a2ff']].map(([x,y,c],i)=>({tipo:'brilho',z:35,x:'w*'+x,y:'h*'+y,r:70,cor:c,int:.5,t0:'Q+'+(1+i*.6).toFixed(1),sobe:.6,pulso:[.8+i*.2,.35]}))],
  legendas:[{txt:'o poder das orbes se espalhou pelo mundo como sementes de luz...',fala:10,x:690,y:50,w:560}]},
 {id:'8c',poly:[636,526,1772,486,1772,872,616,872],cam:[['Q',1.05,0,8],['P>',1.0,0,-8]],
  camadas:[
   {par:.3,desenha(g,w,h,R){ceu(g,-70,-70,w+140,h+140,['#1e2050','#4a3a6a','#a86a78','#e8a080'],5);
     const tet=['#5a3a4a','#3a3a5a','#4a3a3a'];for(let i=0;i<9;i++){const x=-40+i*w*.125,y=h*(.62+.03*(i%2)),cw=w*.08,ch=h*(.22+.08*R());casa(g,x,y,cw,ch,{teto:tet[i%3],parede:'#4a4268',paredeS:'#36304e',janela:'#ffd27a',luzJanela:'#ffc860',lw:1.6,d:cw*.35,tinta:'#0e0a1a'});
      if(i<8)bandeirinhas(g,x+cw*.5,y-ch-cw*.2,x+w*.125+cw*.5,y-ch-cw*.2+h*.02,22,7,R,1.6);}
     g.fillStyle=lin(g,0,h*.62,0,h,[[0,'#3a3050'],[1,'#1a1428']]);g.fillRect(-70,h*.62,w+140,h);}},
   {par:.85,desenha(g,w,h,R){busto(g,w*.2,h*.5,h*.78,{estilo:'curto',roupa:'#c8423a',cabelo:'#4a2a1a',luz:'#ffb056',pele:'#f2cfb0'});
     busto(g,w*.52,h*.42,h*.92,{estilo:'longo',roupa:'#3a6ab0',cabelo:'#2a1a3a',luz:'#7fd6ff',pele:'#e8c0a0'});
     busto(g,w*.83,h*.45,h*.88,{estilo:'idoso',roupa:'#5a7a3a',luz:'#8fe07a',pele:'#e8c4a8',detalhe:'#e8d8a0'});}}],
  efeitos:[...[[.2,.5,.78,'#ffb056'],[.52,.42,.92,'#7fd6ff'],[.83,.45,.88,'#8fe07a']].flatMap(([x,y,s,c],i)=>[
    {tipo:'brilho',z:40,x:'w*'+x,y:'h*'+y+'+h*'+(s*.22).toFixed(3),r:80,cor:c,int:.85,t0:'L10~.75+'+(i*.35).toFixed(2),sobe:.5,pulso:[1.1+i*.3,.25]},
    {tipo:'part',z:45,forma:'faisca',aditivo:true,n:8,t0:'L10~.75+'+(i*.35).toFixed(2),area:['w*'+x+'-40','h*'+y+'+h*'+(s*.1).toFixed(3),'80','40'],vel:[0,-26],var:[16,10],vida:[.8,1.6],tam:[1.5,3.5],cor:c}])],
  legendas:[{txt:'...e nasceu nas pessoas.',fala:10,x:1748,y:848,w:360,anc:'br'}]}
]},
// ---------------- 9 · só você ----------------
{papel:PAPEL,quadros:[
 {id:'9a',poly:[28,28,760,28,700,872,28,872],cam:[['Q',1.06,0,30],['P>',1.0,0,-10]],
  camadas:[
   {par:.2,desenha(g,w,h,R){g.fillStyle=lin(g,0,0,0,h,[[0,'#1a1430'],[.6,'#2a2244'],[1,'#141022']]);g.fillRect(-70,-70,w+140,h+140);
     g.globalAlpha=.35;g.beginPath();for(let r=0;r<26;r++){const yy=-70+r*h*.045;g.moveTo(-70,yy);g.lineTo(w+70,yy);for(let c=0;c<10;c++){const xx=-70+c*w*.13+(r%2)*w*.065;g.moveTo(xx,yy);g.lineTo(xx,yy+h*.045);}}tinta(g,1.4,'#0a0614');g.globalAlpha=1;
     vitral(g,w*.5,h*.22,w*.24,R);
     coluna(g,w*.08,h*.66,w*.06,h*.48,R,{lw:2,cor:'#6a6288',som:'#4a4266',tinta:'#0e0a1a',hera:true});coluna(g,w*.92,h*.66,w*.06,h*.48,R,{lw:2,cor:'#6a6288',som:'#4a4266',tinta:'#0e0a1a',hera:true});
     g.fillStyle=lin(g,0,h*.62,0,h,[[0,'#3a3256'],[1,'#1c1630']]);g.fillRect(-70,h*.62,w+140,h);
     g.beginPath();for(let i=-8;i<=8;i++){g.moveTo(w*.5+i*w*.02,h*.62);g.lineTo(w*.5+i*w*.16,h+70);}for(let k=1;k<9;k++){const yy=h*.62+h*.38*Math.pow(k/9,1.6);g.moveTo(-70,yy);g.lineTo(w+70,yy);}tinta(g,1.4,'rgba(140,120,200,.35)');
     g.save();g.translate(w*.5,h*.86);g.scale(1,.26);circuloMagico(g,0,0,w*.44,{cor:'#9a88d8',lw:3});g.restore();}},
   {par:.6,desenha(g,w,h,R){altar(g,w*.5,h*.86,w*.52,h*.28,{lw:2.2,tinta:'#0e0a1a'});}}],
  efeitos:[{tipo:'raios',z:5,t0:'Q',de:[['w*.4','h*.3'],['w*.5','h*.32'],['w*.6','h*.3']],para:[['w*.28','h*.9'],['w*.5','h*.92'],['w*.72','h*.9']],larg:[70,90,70],cor:'#7a6ad0',cresce:1.4,tremula:.06},
   {tipo:'orbes',z:50,arco:{x:'w*.5',y:'h*.6',rx:'w*.3',ry:'h*.16',a0:Math.PI+.18,a1:TAU-.18},r:19,acende:'P>+60',passo:0,flutua:3,sono:true},
   {tipo:'part',z:40,forma:'circ',aditivo:true,n:30,area:['w*.3','h*.3','w*.4','h*.55'],vel:[3,-6],var:[6,6],vida:[3,6],tam:[1.2,2.6],cor:'#e8e0ff',alfa:.8}],
  legendas:[{txt:'Mas as orbes do antigo mago...',fala:11,x:56,y:52,w:420},{txt:'...essas, só uma pessoa é capaz de usar.',fala:11,x:56,y:848,w:440,anc:'bl'}]},
 {id:'9b',poly:[776,28,1772,28,1772,872,716,872],aparece:'L11@.62',cam:[['Q',1.08,-30,40],['L12~.4',1.04,-20,20],['P>',1.12,-40,-10]],
  camadas:[
   {par:.15,desenha(g,w,h,R){ceu(g,-70,-70,w+140,h+140,['#4a6ad0','#9a9ad8','#f2a8a0','#ffd9a0'],6);
     g.fillStyle=rad(g,w*.86,h*.58,10,w*.55,[[0,'rgba(255,240,200,.9)'],[1,'rgba(255,220,170,0)']]);g.fillRect(-70,-70,w+140,h+140);
     for(const[t,x,y,s]of[['arquipelago',w*.6,h*.18,120],['floresta',w*.3,h*.24,110],['deserto',w*.12,h*.42,120],['vulcao',w*.88,h*.36,130]])ilhaBioma(g,t,x,y,s,R,{lw:1});
     g.save();g.globalCompositeOperation='source-atop';g.fillStyle='rgba(255,220,210,.3)';g.fillRect(-70,-70,w+140,h+140);g.restore();
     nuvens(g,-80,h*.6,w+160,h*.12,8,R,{lw:1.6,cor:'#fff4ec',sombra:'#f0c8c0',retCor:'#d09aa0'});}},
   {par:.7,desenha(g,w,h,R){g.beginPath();g.moveTo(-70,h+70);g.lineTo(-70,h*.86);g.quadraticCurveTo(w*.4,h*.82,w+70,h*.88);g.lineTo(w+70,h+70);g.closePath();enche(g,'#5aa04a');
     g.beginPath();g.moveTo(-70,h*.86);g.quadraticCurveTo(w*.4,h*.82,w+70,h*.88);tinta(g,3);
     for(let i=0;i<60;i++){const x=R()*w,y=h*(.87+.1*R());g.beginPath();g.moveTo(x,y);g.lineTo(x+(R()-.5)*8,y-10-R()*14);tinta(g,2,'#3f7a3a');}
     flores(g,0,h*.87,w,h*.13,50,R,['#ffffff','#ffd84a','#ff8fb0','#b78cff']);}},
   {par:.85,mov:[['L12-0.8',0,0,1,0,0],['L12+0.6',0,0,1,0,1]],desenha(g,w,h,R){g.save();g.translate(w*.42,h*.94);g.scale(1,.26);circuloMagico(g,0,0,w*.3,{cor:'#ffe7a8',lw:3.4,cores:true});g.restore();}},
   {par:.85,desenha(g,w,h,R){jogadora(g,w*.42,h*.95,h*.5,{});}}],
  efeitos:[{tipo:'sol',z:3,x:'w*.86',y:'h*.58',n:16,r0:60,r1:900,cor:'#fff2c0',alfa:.14,giro:.03},
   {tipo:'brilho',z:38,x:'w*.42',y:'h*.94',r:300,cor:'#ffe7a8',int:.4,t0:'L12-0.6',sobe:1.2,pulso:[.8,.2]},
   {tipo:'orbes',z:50,arco:{x:'w*.42',y:'h*.95-h*.5*.6',rx:'w*.31',ry:'h*.11',a0:2.967,a1:2.967+TAU*8/9},r:26,acende:'L12-0.5',passo:.2,flutua:6,surge:true},
   {tipo:'part',z:45,forma:'faisca',aditivo:true,n:26,t0:'L12',area:['w*.15','h*.45','w*.55','h*.4'],vel:[0,-18],var:[16,12],vida:[1,2.2],tam:[2,4.5],cor:'#fff2c0'}],
  legendas:[{txt:'E agora... elas escolheram você.',fala:12,x:1742,y:54,w:460,anc:'tr'}]}
]}
];
// prado do quadro 3a: o mesmo desenho vivo e seco (as posições saem da mesma sequência; só as cores mudam)
function quadro3a(g,w,h,R,morto){
 const fl=[];for(let i=0;i<70;i++)fl.push([R()*w,h*(.72+.28*R()),R()]);const tufos=[];for(let i=0;i<90;i++)tufos.push([R()*w,h*(.66+.34*R()),R()]);
 const grama=morto?'#9a9080':'#8ccf5e',gramaE=morto?'#7a7068':'#6fb34f',lw=2;
 colina(g,-70,w+70,h*.62,h*.05,1.4,1.1,morto?'#a89c8c':'#a6d77a',lw,h+70);
 casa(g,w*.1,h*.64,46,36,{teto:morto?'#6a5a5a':'#d9534a',parede:morto?'#bcb2a8':'#f6ecd6',lw:1.6});
 colina(g,-70,w+70,h*.72,h*.04,1.1,2.4,grama,lw,h+70);
 for(const[x,y,k]of tufos){g.beginPath();g.moveTo(x,y);g.lineTo(x-3,y-8-k*8);g.moveTo(x,y);g.lineTo(x+3,y-7-k*9);tinta(g,1.6,morto?'#6a6058':gramaE);}
 if(morto){arvoreSeca(g,w*.62,h*.88,h*.95,rng(91),'#4a3a40');P(g,[w*.58,h*.9,w*.66,h*.9,w*.7,h*.94,w*.54,h*.94]);enche(g,'#5a4a48');}
 else arvore(g,w*.62,h*.9,h*.88,rng(90),{lw:2.4});
 for(const[x,y,k]of fl){if(morto){g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+4,y-8,x+7,y-4);tinta(g,1.4,'#6a5848');circ(g,x+7,y-4,1.8);enche(g,'#5a4838');}
  else{g.beginPath();g.moveTo(x,y);g.lineTo(x,y-9);tinta(g,1.2,'#3f7a3a');circ(g,x,y-10,2.2+k*1.6);enche(g,['#ffffff','#ffd84a','#ff8fb0','#b78cff'][Math.floor(k*4)]);g.lineWidth=.8;g.strokeStyle=INK;g.stroke();}}
 if(morto){g.globalAlpha=.6;for(let i=0;i<9;i++){const x=R()*w,y=h*(.75+.2*R());g.beginPath();g.moveTo(x,y);g.lineTo(x+20+R()*40,y+(R()-.5)*8);g.lineTo(x+30+R()*50,y+6);tinta(g,1.4,'#3a2a2a');}g.globalAlpha=1;}
}
// ilhas em volta da central (página 6): cada uma é uma camada que boia no seu ritmo, com o seu bioma; as de trás ganham névoa
function ilha6(fx,fy,wi,par,tipo,fase){const cx=fx*W6,ty=fy*H6,longe=par<.5,seed=11+Object.keys(BIOMAS).indexOf(tipo),alto={vulcao:1.02,floresta:.86,ruinas:.46,deserto:.4,pantano:.5,arquipelago:.52}[tipo]||.5;
 return{par,ret:[cx-wi*.66,ty-wi*alto-wi*.1,wi*1.32,wi*(alto+.88)],osc:{ay:4+wi*.02,f:.11+.05*(seed%3),fase},desenha(g){const R=rng(seed);
  ilhaBioma(g,tipo,cx,ty,wi,R,longe?{lw:1,tinta:'#3a3458'}:{lw:Math.max(1.2,wi*.006)});
  if(longe){g.save();g.globalCompositeOperation='source-atop';g.fillStyle='rgba(196,210,242,.3)';g.fillRect(cx-wi*2,ty-wi*2,wi*4,wi*4);g.restore();}}};}
// quadro de um bioma (página 7): céu, a ilha boiando no meio e, se houver, uma camada da frente
function quadroBioma(id,poly,tipo,ceuC,legs,o){o=o||{};const bb=polyBBox(poly),W=bb[2],H=bb[3],wi=o.wi||Math.min(W*.56,320),ty=H*(o.ty||.46),cx=W*(o.cx||.5);
 const cam=[];cam.push(...(o.cam||[['Q',1.06,0,6],['P>',1.0,0,-6]]));
 const camadas=[{par:.15,desenha(g,w,h,R){ceu(g,-70,-70,w+140,h+140,ceuC,5);if(o.fundo)o.fundo(g,w,h,R);}},
  {par:.6,ret:[cx-wi*.72,ty-wi*(tipo==='vulcao'?1.05:tipo==='floresta'?.88:.62),wi*1.44,wi*(tipo==='vulcao'?1.85:tipo==='floresta'?1.7:1.45)],osc:{ay:4,f:.16,fase:id.charCodeAt(1)},desenha(g,w,h,R){ilhaBioma(g,tipo,cx,ty,wi,R,{lw:Math.max(1.2,wi*.0065)});}}];
 if(o.frente)camadas.push({par:1,mov:o.movFrente,desenha:o.frente});
 return{id,poly,cam,camadas,efeitos:o.efeitos||[],legendas:legs};}
// a ilha central, a do jogo: castelo creme de telhados azuis, cidade em volta, floresta e o rio que cai em cachoeira
function ilhaCentral(g,cx,ty,w,R,o){const k=w/560,E=ilha(g,cx,ty,w,R,Object.assign({fundo:.68,raizes:12,achata:.15,lw:2.2*k,pontas:3,cristal:'#bfe6ff'},o||{},{lw:Math.max(1,2.2*k)}));const ry=E.ry,l=v=>Math.max(.8,v*k);
 floresta(g,cx-w*.42,ty-ry*.25,w*.22,9,40*k,R,{lw:l(1.4)});floresta(g,cx+w*.2,ty-ry*.3,w*.22,9,40*k,R,{lw:l(1.4)});
 elipse(g,cx,ty-ry*.05,w*.2,ry*.42);enche(g,'#e6d6b4');tinta(g,l(1.6));
 castelo(g,cx,ty-ry*.05,118*k,{lw:l(1.8)});
 const tet=['#d9534a','#3f9a6a','#9a5a3a','#4a6fd1'];for(let i=0;i<9;i++){const a=Math.PI*(.12+.76*i/8),x=cx-Math.cos(a)*w*.27,y=ty+Math.sin(a)*ry*.55;casa(g,x-10*k,y,22*k,16*k,{teto:tet[i%4],lw:l(1.3)});}
 rio(g,[cx+w*.08,ty+ry*.15,cx+w*.12,ty+ry*.5,cx+w*.1,ty+ry*.85,cx+w*.12,ty+ry*1.0],[6*k,10*k,14*k,16*k],{lw:l(1.6),onda:Math.max(5,9*k)});
 cachoeira(g,cx+w*.12,ty+ry*1.0,26*k,w*.62);
 floresta(g,cx-w*.38,ty+ry*.45,w*.16,5,30*k,R,{lw:l(1.3)});floresta(g,cx+w*.24,ty+ry*.5,w*.14,4,28*k,R,{lw:l(1.3)});return E;}
// mar de nuvens com vãos por onde se vê o fundo escuro e as fendas roxas
function marNuvens(g,w,h,R){g.fillStyle=lin(g,0,h*.64,0,h,[[0,'#3a2c66'],[1,'#120d26']]);g.fillRect(-70,h*.64,w+140,h);
 const vaos=VAOS6;
 for(const[vx,vy]of vaos){const L=geraFenda(700+Math.round(vx*100),w*vx-60,h*vy-10,w*vx+60,h*vy+20,6,10,1,2,7);for(const l of L){S(g,l.p,false);tinta(g,9,'rgba(178,108,255,.4)');S(g,l.p,false);tinta(g,2.4,'#f0d8ff');}}
 for(let r=0;r<6;r++){const y=h*(.64+.07*r),hh=h*(.07+.035*r),n=7+r;
  for(let i=0;i<n;i++){const ww=w/n*(1.25+.5*R()),x=-80+(w+160)*i/n+(R()-.5)*w/n*.4;const mx=(x+ww/2)/w;
   if(vaos.some(([vx,vy])=>Math.abs(mx-vx)<.075&&y/h<vy+.03&&(y+hh)/h>vy-.02))continue;
   nuvem(g,x,y,ww,hh,R,{lw:1.8,sombra:'#d6def0',retCor:'#9aa8d0'});}}}
// as falas (as mesmas de ferramentas/intro/narracao.json)
const FALAS=['Houve um tempo em que o mundo era uma terra só. Rios corriam de ponta a ponta, e todos os povos viviam sob o mesmo sol.',
 'Até que, numa noite sem estrelas... a terra se partiu.',
 'Das fendas subiu uma névoa roxa, que não pertencia a este mundo.',
 'Onde ela tocava, a vida secava. Cidades inteiras desabaram no abismo... e das sombras nasceram criaturas sem nome.',
 'Foi então que um mago reuniu as nove orbes, as pedras que guardavam o coração do mundo. Uma a uma, ele despertou a luz de cada uma delas.',
 'Com o poder das orbes, ele arrancou da terra os últimos pedaços ainda puros... e os ergueu aos céus.',
 'Acima das nuvens, as sete ilhas flutuam até hoje. No centro, a ilha onde a vida resistiu... e, ao seu redor, outras seis.',
 'Cada uma guarda um mundo próprio: o deserto de areias douradas, o pântano coberto de névoa, o vulcão que nunca dorme, as ilhotas unidas por pontes, a floresta sem fim... e as ruínas de um tempo esquecido.',
 'Lá embaixo, as fendas ainda pulsam, à espera.',
 'Quando o mago se foi, o poder das orbes se espalhou pelo mundo como sementes de luz... e nasceu nas pessoas.',
 'Mas as orbes do antigo mago... essas, só uma pessoa é capaz de usar.',
 'E agora... elas escolheram você.'];

// ======================= LINHA DO TEMPO =======================
// durações e pausas das falas gravadas (ferramentas/intro/monta_audio.js atualiza este bloco)
const TEMPOS_PADRAO=/*TEMPOS*/{"falas":[{"d":8.892,"pausas":[[2.94,3.54],[5.67,6.01]]},{"d":4.554,"pausas":[[2.37,3.09]]},{"d":4.598,"pausas":[[2.24,2.64]]},{"d":8.88,"pausas":[[2.48,3.07],[5.63,6.01]]},{"d":10.734,"pausas":[[2.93,3.29],[5.89,6.56],[7.68,8.05]]},{"d":6.798,"pausas":[[1.41,1.71],[4.95,5.29]]},{"d":10.092,"pausas":[[1.37,1.7],[4.1,4.76],[5.58,5.73],[7.47,7.9],[8.81,9.13]]},{"d":14.348,"pausas":[[1.96,2.3],[4.32,4.64],[6.36,6.68],[8.15,8.48],[10.26,10.57],[11.82,12.23]]},{"d":4.02,"pausas":[[0.88,1.19],[2.81,3.16]]},{"d":8.01,"pausas":[[1.55,1.89],[5.8,6.23]]},{"d":6.028,"pausas":[[1.97,2.62],[3.32,3.75]]},{"d":2.984,"pausas":[[0.78,1.48]]}]}/*FIM*/;
const LEAD=[1.7,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0],GAP=.6,TAIL=1.5,TURN=1.25,FINAL=2.6,MARGEM=70;
const TEMPOS_KEYS=new Set(['t','t0','t1','acende','mais','aparece','apaga']);
function polyBBox(p){let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(let i=0;i<p.length;i+=2){x0=Math.min(x0,p[i]);x1=Math.max(x1,p[i]);y0=Math.min(y0,p[i+1]);y1=Math.max(y1,p[i+1]);}return[x0,y0,x1-x0,y1-y0];}
function fracDe(txt,k){const L=FALAS[k-1],chave=txt.replace(/^[.\s]+/,'').slice(0,14);const i=L.indexOf(chave);return i<0?0:i/L.length;}
function montaCena(tempos){
 const F=((tempos||TEMPOS_PADRAO)&&(tempos||TEMPOS_PADRAO).falas)||FALAS.map(t=>({d:t.length/12.5,pausas:[]}));
 const lin=[],pags=[];let t=0;
 PAGINAS.forEach((p,i)=>{const ks=[];for(const q of p.quadros)for(const l of q.legendas||[])if(!ks.includes(l.fala))ks.push(l.fala);
  const ini=t;let c=ini+LEAD[i];for(const k of ks){const f=F[k-1];lin[k]={ini:c,d:f.d,fim:c+f.d,pausas:f.pausas||[]};c=lin[k].fim+GAP;}
  const fim=c-GAP+TAIL;pags.push({ini,fim});t=fim+TURN;});
 const total=pags[pags.length-1].fim+FINAL;
 const cena={versao:1,total,PW,PH,turn:TURN,falas:lin.slice(1).map(l=>({ini:+l.ini.toFixed(3),fim:+l.fim.toFixed(3)})),paginas:[]};
 // fração f do texto -> segundos dentro da fala contando só o tempo com voz (as pausas não "gastam" texto)
 const emVoz=(L,f)=>{let tot=L.d;for(const[a,b]of L.pausas)tot-=b-a;let resta=f*tot,cur=0;
  for(const[a,b]of L.pausas){if(cur+resta<=a)return cur+resta;resta-=a-cur;cur=b;}return Math.min(L.d,cur+resta);};
 const deixa=(s,ctx)=>{if(typeof s==='number')return s;const m=/^(P>|P|Q|L(\d+)(>|@([\d.]+)|([~^])([\d.]+))?)([+-][\d.]+)?$/.exec(String(s).replace(/\s/g,''));if(!m)throw Error('deixa '+s);
  let v;if(m[1]==='P')v=ctx.p.ini;else if(m[1]==='P>')v=ctx.p.fim;else if(m[1]==='Q')v=ctx.q;else{const L=lin[+m[2]];
   if(!m[3])v=L.ini;else if(m[3]==='>')v=L.fim;else if(m[4]!=null)v=L.ini+(+m[4])*L.d;else{const alvo=emVoz(L,+m[6]),ini=m[5]==='^';let mel=alvo,dist=.75;
    for(const[a,b]of L.pausas){const d=alvo<a?a-alvo:alvo>b?alvo-b:0;if(d<dist){dist=d;mel=ini?a:b;}}v=L.ini+mel;}}
  return v+(m[7]?+m[7]:0);};
 const expr=(v,w,h)=>typeof v==='string'&&/^[-+]?[0-9.]+$/.test(v)?+v:typeof v==='string'&&/^[-+*/.0-9 wh()]+$/.test(v)&&/[wh]/.test(v)?+Function('w','h','return ('+v+')')(w,h).toFixed(2):v;
 const resolve=(o,w,h,ctx,chave)=>{if(Array.isArray(o))return o.map(x=>resolve(x,w,h,ctx));
  if(o&&typeof o==='object'){const r={};for(const k in o)r[k]=TEMPOS_KEYS.has(k)?+deixa(o[k],ctx).toFixed(3):resolve(o[k],w,h,ctx,k);return r;}
  return expr(o,w,h);};
 PAGINAS.forEach((p,pi)=>{const pg=pags[pi];const P2={ini:+pg.ini.toFixed(3),fim:+pg.fim.toFixed(3),papel:p.papel||PAPEL,borda:p.borda||INK,quadros:[],legendas:[],sfx:[],flashes:[],tremores:[]};
  p.quadros.forEach((q,qi)=>{const bb=polyBBox(q.poly),[bx,by,w,h]=bb;
   let ap=Infinity;for(const l of q.legendas||[])ap=Math.min(ap,deixa('L'+l.fala+(fracDe(l.txt,l.fala)>0?'~'+fracDe(l.txt,l.fala).toFixed(3):''),{p:pg})-.35);
   if(!isFinite(ap))ap=pg.ini+.3;ap=Math.max(ap,pg.ini+.25);if(q.aparece)ap=deixa(q.aparece,{p:pg});
   else if(qi===0&&pi>0)ap=pg.ini-TURN-.5;   // o 1º quadro já está impresso na folha de baixo quando a página vira
   const ctx={p:pg,q:ap};
   const Q={id:q.id,poly:q.poly.map((v,i)=>+(v-(i%2?by:bx)).toFixed(1)),bbox:bb,aparece:+ap.toFixed(3),cache:q.cache||1.15,
    cam:(q.cam||[['Q',1,0,0]]).map(([c,s,x,y])=>[+deixa(c,ctx).toFixed(3),s,expr(x,w,h),expr(y,w,h)]),camadas:[],efeitos:[]};
   q.camadas.forEach((c,ci)=>{const ret=c.ret?c.ret.map(v=>expr(v,w,h)):[0,0,w,h];
    const C={i:ci,id:q.id+'-'+ci,par:c.par==null?1:c.par,ret,z:ci*10};
    if(c.mov)C.mov=c.mov.map(([cc,dx,dy,s,rot,a])=>[+deixa(cc,ctx).toFixed(3),expr(dx||0,w,h),expr(dy||0,w,h),s==null?1:s,rot||0,a==null?1:a]);
    if(c.osc)C.osc=c.osc;if(c.gira)C.gira=c.gira;if(c.pivo)C.pivo=c.pivo.map(v=>expr(v,w,h));
    if(c.revela)C.revela={de:c.revela.de,t0:+deixa(c.revela.t0,ctx).toFixed(3),t1:+deixa(c.revela.t1,ctx).toFixed(3),suave:c.revela.suave||0,inverso:!!c.revela.inverso};
    Q.camadas.push(C);});
   (q.efeitos||[]).forEach((e,ei)=>{const E=resolve(e,w,h,ctx);E.seed=(pi+1)*1000+qi*100+ei;
    if(E.t0==null)E.t0=Q.aparece;if(E.t1==null)E.t1=+(pg.fim+TURN).toFixed(3);
    if(e.tipo==='flash')P2.flashes.push({t:E.t,dur:E.dur,cor:E.cor,alfa:E.alfa});
    else if(e.tipo==='tremor')P2.tremores.push({t:E.t,dur:E.dur,amp:E.amp});
    else if(e.tipo==='sfx')P2.sfx.push({t:E.t,txt:E.txt,x:E.x,y:E.y,tam:E.tam,rot:E.rot,cor:E.cor,borda:E.borda});
    else{if(E.z==null)E.z=100;Q.efeitos.push(E);}});
   for(const l of q.legendas||[]){const f0=fracDe(l.txt,l.fala),f1=f0+l.txt.replace(/^[.\s]+/,'').length/FALAS[l.fala-1].length;
    const t0=deixa('L'+l.fala+(f0>0?'~'+f0.toFixed(3):''),{p:pg});let t1=deixa('L'+l.fala+'@'+Math.min(1,f1*1.02).toFixed(3),{p:pg});
    // o trecho termina de ser escrito quando a voz faz a pausa dele (começo da pausa mais perto), se houver uma
    if(f1<.97){const L=lin[l.fala],fr=+f1.toFixed(3),s=deixa('L'+l.fala+'^'+fr,{p:pg});if(Math.abs(s-(L.ini+emVoz(L,fr)))>1e-6&&s>t0+.4)t1=s;}
    t1=Math.max(t0+.4,t1);
    P2.legendas.push({txt:l.txt,x:l.x,y:l.y,w:l.w,anc:l.anc||'tl',t0:+t0.toFixed(3),t1:+t1.toFixed(3),qb:bb.map(v=>+v.toFixed(1))});}
   P2.quadros.push(Q);});
  cena.paginas.push(P2);});
 return cena;}

// ======================= DESENHO DA CENA =======================
if(typeof module!=='undefined'&&module.exports&&typeof window==='undefined'){module.exports={montaCena,PAGINAS,FALAS,ORBES,COR_ORBE,PW,PH,TURN,hash};return;}
const VER='2',BASE=(()=>{const s=document.currentScript&&document.currentScript.src;return s?s.replace(/[^/]*$/,''):'./';})();
const CEL=256,RB=.29;   // atlas das orbes: células de 256 px (corpo | brilho), raio do corpo = 29% da célula
let ATLAS=null;
function novaTela(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c;}
function defQuadro(id){for(const p of PAGINAS)for(const q of p.quadros)if(q.id===id)return q;return null;}
function semente(id,i){let h=7;for(const ch of id)h=h*31+ch.charCodeAt(0);return(h*97+i*7919)>>>0;}
const cache=new Map();   // id da camada -> {cv,x,y,w,h,esc}
function renderCamada(q,c,esc){const M=MARGEM,[rx,ry,rw,rh]=c.ret,x=rx-M,y=ry-M,w=rw+2*M,h=rh+2*M;
 const W=Math.max(2,Math.min(4096,Math.ceil(w*esc))),H=Math.max(2,Math.min(4096,Math.ceil(h*esc)));
 const cv=novaTela(W,H),g=cv.getContext('2d');g.scale(W/w,H/h);g.translate(-x,-y);g.lineJoin='round';g.lineCap='round';
 try{defQuadro(q.id).camadas[c.i].desenha(g,q.bbox[2],q.bbox[3],rng(semente(q.id,c.i)));}catch(e){console.warn('[Intro] camada',c.id,e);}
 return{cv,x,y,w,h,esc};}
let cena=null,escAtual=1;const fila=[];
// camadas de fundo (paralaxe baixa) quase não aumentam com a câmera: guardam menos pixels
const escCamada=(q,c,esc)=>esc*(1+(q.cache-1)*Math.min(1,Math.max(.25,c.par)));
function precisa(pi,esc){const P=cena.paginas[pi];if(!P)return;for(const q of P.quadros)for(const c of q.camadas){const k=cache.get(c.id),e=escCamada(q,c,esc);
 if((!k||Math.abs(k.esc-e)/e>.18)&&!fila.some(f=>f.c===c))fila.push({q,c,e});}}
function preparaJa(pi,esc){precisa(pi,esc);while(fila.length){const f=fila.shift();cache.set(f.c.id,renderCamada(f.q,f.c,f.e));}}
function preparaUmPouco(ms){const t0=performance.now();while(fila.length&&performance.now()-t0<ms){const f=fila.shift();cache.set(f.c.id,renderCamada(f.q,f.c,f.e));}}
function solta(pi){const P=cena.paginas[pi];if(!P)return;for(const q of P.quadros)for(const c of q.camadas){const k=cache.get(c.id);if(k){k.cv.width=k.cv.height=0;cache.delete(c.id);}}}
// ---------- tempo das camadas e da câmera ----------
function kf(lista,t,n){if(!lista||!lista.length)return null;if(t<=lista[0][0])return lista[0].slice(1);const u=lista[lista.length-1];if(t>=u[0])return u.slice(1);
 for(let i=0;i<lista.length-1;i++){const a=lista[i],b=lista[i+1];if(t<b[0]){const f=sst((t-a[0])/Math.max(1e-3,b[0]-a[0]));const r=[];for(let j=1;j<=n;j++)r.push(lerp(a[j],b[j],f));return r;}}return u.slice(1);}
function estadoCamada(c,t){let dx=0,dy=0,s=1,rot=0,a=1;const m=kf(c.mov,t,5);if(m){[dx,dy,s,rot,a]=m;}
 if(c.osc){const o=c.osc,ph=TAU*(o.f||.2)*t+(o.fase||0);dx+=(o.ax||0)*Math.sin(ph);dy+=(o.ay||0)*Math.sin(ph*1.13+1);rot+=(o.rot||0)*Math.sin(ph*.9+2);}
 if(c.gira)rot+=c.gira*t;
 return{dx,dy,s,rot,a};}
function camEm(q,t){const m=kf(q.cam,t,3)||[1,0,0];return{s:m[0],x:m[1],y:m[2]};}
function camTransform(g,q,cam,par){const cx=q.bbox[2]/2,cy=q.bbox[3]/2,s=1+(cam.s-1)*par;g.translate(cx,cy);g.scale(s,s);g.translate(-cx-cam.x*par,-cy-cam.y*par);}
function camadaTransform(g,c,st){g.translate(st.dx,st.dy);if(st.rot||st.s!==1){const pv=c.pivo||[c.ret[0]+c.ret[2]/2,c.ret[1]+c.ret[3]/2];g.translate(pv[0],pv[1]);g.rotate(st.rot);g.scale(st.s,st.s);g.translate(-pv[0],-pv[1]);}}
function desenhaCamada(g,q,c,t,cam){const img=cache.get(c.id);if(!img)return;const st=estadoCamada(c,t);if(st.a<=.002)return;
 g.save();camTransform(g,q,cam,c.par);
 const fim=()=>{g.save();camadaTransform(g,c,st);if(st.a<1)g.globalAlpha*=st.a;g.drawImage(img.cv,img.x,img.y,img.w,img.h);g.restore();};
 if(c.revela){const r=c.revela,u=sst((t-r.t0)/Math.max(.01,r.t1-r.t0)),W=q.bbox[2],H=q.bbox[3],sv=r.suave||0;
  if(r.inverso){if(u>=1){g.restore();return;}if(u>0){const bd=r.de==='dir'?lerp(W+sv+MARGEM,-sv-MARGEM,u):lerp(-sv-MARGEM,W+sv+MARGEM,u);g.beginPath();
    if(r.de==='dir')g.rect(-MARGEM*2,-MARGEM*2,bd+sv+MARGEM*2,H+MARGEM*4);else g.rect(bd-sv,-MARGEM*2,W+MARGEM*4,H+MARGEM*4);g.clip();}fim();g.restore();return;}
  if(u<=0){g.restore();return;}
  const borda=r.de==='dir'?lerp(W+sv+MARGEM,-sv-MARGEM,u):lerp(-sv-MARGEM,W+sv+MARGEM,u);const a0=g.globalAlpha;
  for(let k=0;k<3;k++){g.save();g.beginPath();const off=sv*k/3;if(r.de==='dir')g.rect(borda+off,-MARGEM*2,W+MARGEM*4,H+MARGEM*4);else g.rect(-MARGEM*2,-MARGEM*2,borda-off+MARGEM*2,H+MARGEM*4);g.clip();
   g.globalAlpha=a0*(k===2?1:.34);fim();g.restore();}
 }else fim();
 g.restore();}
// ---------- efeitos vivos ----------
function partPos(e,i,t){const L=lerp(e.vida[0],e.vida[1],hash(e.seed,i,1)),fase=hash(e.seed,i,2)*L,modo=e.modo||(e.forma==='pedra'?'emite':'amb');let idade,ciclo,nasc;
 if(modo==='rajada'){nasc=e.t0+hash(e.seed,i,9)*(e.espalha||.35);idade=t-nasc;ciclo=0;if(idade<0||idade>L)return null;}
 else if(modo==='emite'){const tau=t-e.t0-fase;if(tau<0)return null;ciclo=Math.floor(tau/L);idade=tau-ciclo*L;nasc=t-idade;}
 else{const tau=t-e.t0+fase;ciclo=Math.floor(tau/L);idade=tau-ciclo*L;nasc=t-idade;}
 if(nasc>e.t1)return null;const k=ciclo*7;
 const x0=e.area[0]+hash(e.seed,i,3+k)*e.area[2],y0=e.area[1]+hash(e.seed,i,4+k)*e.area[3];
 const vx=e.vel[0]+(e.var?e.var[0]:0)*(2*hash(e.seed,i,5+k)-1),vy=e.vel[1]+(e.var?e.var[1]:0)*(2*hash(e.seed,i,6+k)-1);
 const ax=e.acel?e.acel[0]:0,ay=e.acel?e.acel[1]:0;
 const a=Math.min(1,idade/(L*.15),(L-idade)/(L*.3))*(e.alfa==null?1:e.alfa);
 return{x:x0+vx*idade+.5*ax*idade*idade,y:y0+vy*idade+.5*ay*idade*idade,vx:vx+ax*idade,vy:vy+ay*idade,a:Math.max(0,a),s:lerp(e.tam[0],e.tam[1],hash(e.seed,i,8)),idade,i};}
function efPart(g,e,t){g.save();if(e.aditivo)g.globalCompositeOperation='lighter';
 for(let i=0;i<e.n;i++){const p=partPos(e,i,t);if(!p||p.a<=.01)continue;g.globalAlpha=p.a;const s=p.s;
  const cor=e.cores?e.cores[Math.floor(hash(e.seed,i,11)*e.cores.length)]:e.cor;
  switch(e.forma){
   case'cometa':{const l=Math.hypot(p.vx,p.vy)||1,ux=p.vx/l,uy=p.vy/l;g.lineCap='round';
    g.beginPath();g.moveTo(p.x,p.y);g.lineTo(p.x-ux*s,p.y-uy*s);g.lineWidth=Math.max(1,s*.05);g.strokeStyle=rgba(cor,.35);g.stroke();
    g.beginPath();g.moveTo(p.x,p.y);g.lineTo(p.x-ux*s*.45,p.y-uy*s*.45);g.lineWidth=Math.max(1.2,s*.08);g.strokeStyle=rgba(cor,.8);g.stroke();
    circ(g,p.x,p.y,Math.max(1.5,s*.07));g.fillStyle='#ffffff';g.fill();circ(g,p.x,p.y,Math.max(3,s*.16));g.fillStyle=rgba(cor,.45);g.fill();break;}
   case'faisca':g.fillStyle=cor;g.beginPath();g.moveTo(p.x,p.y-s*2);g.lineTo(p.x+s*.35,p.y);g.lineTo(p.x,p.y+s*2);g.lineTo(p.x-s*.35,p.y);g.closePath();g.moveTo(p.x-s*2,p.y);g.lineTo(p.x,p.y+s*.35);g.lineTo(p.x+s*2,p.y);g.lineTo(p.x,p.y-s*.35);g.closePath();g.fill();break;
   case'risco':{const l=Math.hypot(p.vx,p.vy)||1;g.beginPath();g.moveTo(p.x,p.y);g.lineTo(p.x-p.vx/l*s,p.y-p.vy/l*s);g.lineWidth=1.6;g.strokeStyle=cor;g.stroke();break;}
   case'passaro':{const b=Math.sin(p.idade*9+p.i)*.6;g.beginPath();g.moveTo(p.x-s,p.y-s*b);g.quadraticCurveTo(p.x-s*.4,p.y-s*.3,p.x,p.y);g.quadraticCurveTo(p.x+s*.4,p.y-s*.3,p.x+s,p.y-s*b);g.lineWidth=1.8;g.strokeStyle=cor;g.stroke();break;}
   case'pedra':{const r=p.idade*4+p.i;g.save();g.translate(p.x,p.y);g.rotate(r);g.beginPath();for(let k=0;k<5;k++){const a=k/5*TAU,rr=s*(.7+.3*hash(e.seed,p.i,20+k));k?g.lineTo(Math.cos(a)*rr,Math.sin(a)*rr):g.moveTo(Math.cos(a)*rr,Math.sin(a)*rr);}g.closePath();g.fillStyle=cor;g.fill();g.lineWidth=1.4;g.strokeStyle=INK;g.stroke();g.restore();break;}
   case'folha':{g.save();g.translate(p.x+Math.sin(p.idade*2+p.i)*12,p.y);g.rotate(p.idade*(e.gira||2)+p.i);elipse(g,0,0,s,s*.45);g.fillStyle=cor;g.fill();g.lineWidth=1;g.strokeStyle=INK;g.stroke();g.restore();break;}
   default:circ(g,p.x,p.y,s);g.fillStyle=cor;g.fill();}}
 g.restore();}
function efFenda(g,e,t){const prog=clamp((t-e.t0)/Math.max(.01,e.t1-e.t0),0,1);if(prog<=0)return;const pul=prog>=1&&e.pulso?1+e.pulso[1]*Math.sin(TAU*e.pulso[0]*t):1;
 for(const pass of[0,1,2])for(const l of e.linhas){const f=clamp((prog-l.a)/Math.max(.01,l.b-l.a),0,1);if(f<=0)continue;const p=l.p,n=p.length/2-1,lim=f*n;
  for(let j=0;j<n&&j<lim;j++){const u=Math.min(1,lim-j),x0=p[2*j],y0=p[2*j+1],x1=lerp(x0,p[2*j+2],u),y1=lerp(y0,p[2*j+3],u),w=lerp(l.w0,l.w1,(j+.5)/n);
   g.beginPath();g.moveTo(x0,y0);g.lineTo(x1,y1);g.lineCap='round';
   if(pass===0){g.save();g.globalCompositeOperation='lighter';g.lineWidth=w*2.6+14;g.strokeStyle=rgba(e.cor,.32*pul);g.stroke();g.restore();}
   else if(pass===1){g.lineWidth=w;g.strokeStyle='#130a1f';g.stroke();}
   else{g.lineWidth=Math.max(1.4,w*.28);g.strokeStyle=e.nucleo;g.stroke();}}}}
function envelope(e,t,sobe){const a=clamp((t-e.t0)/(sobe||.5),0,1),b=e.t1!=null?clamp(1-(t-e.t1)/.5,0,1):1;return sst(a)*b;}
function efBrilho(g,e,t,x,y,r,int){const v=int*(e.pulso?1+e.pulso[1]*Math.sin(TAU*e.pulso[0]*t+(e.seed%7)):1);if(v<=.005)return;
 g.save();g.globalCompositeOperation='lighter';g.fillStyle=rad(g,x,y,0,r,[[0,rgba(e.cor,Math.min(1,v))],[.35,rgba(e.cor,Math.min(1,v)*.45)],[1,rgba(e.cor,0)]]);g.fillRect(x-r,y-r,r*2,r*2);g.restore();}
function feixe(g,x0,y0,x1,y1,w,cor,a){const dx=x1-x0,dy=y1-y0,l=Math.hypot(dx,dy)||1,nx=-dy/l,ny=dx/l;
 g.fillStyle=lin(g,x0,y0,x1,y1,[[0,rgba(cor,a)],[.7,rgba(cor,a*.5)],[1,rgba(cor,0)]]);
 g.beginPath();g.moveTo(x0+nx*w*.5,y0+ny*w*.5);g.lineTo(x1+nx*w*.15,y1+ny*w*.15);g.lineTo(x1-nx*w*.15,y1-ny*w*.15);g.lineTo(x0-nx*w*.5,y0-ny*w*.5);g.closePath();g.fill();
 g.lineWidth=Math.max(1,w*.12);g.strokeStyle=rgba('#ffffff',a*.8);g.beginPath();g.moveTo(x0,y0);g.lineTo(lerp(x0,x1,.8),lerp(y0,y1,.8));g.stroke();}
function efRaios(g,e,t){const u=easeOut((t-e.t0)/(e.cresce||.5));if(u<=0)return;const env=envelope(e,t,.2);g.save();g.globalCompositeOperation='lighter';
 e.de.forEach((d,i)=>{const fl=1-(e.tremula||0)*hash(e.seed,i,Math.floor(t*16));const alvo=e.para?e.para[i]:[d[0],d[1]+(e.sobe||-400)];
  feixe(g,d[0],d[1],lerp(d[0],alvo[0],u),lerp(d[1],alvo[1],u),(e.larg?e.larg[i]:20),e.cor,.85*env*fl);});g.restore();}
function arcoPos(e,i){const A=e.arco,a=lerp(A.a0,A.a1,i/8);return[A.x+Math.cos(a)*A.rx,A.y+Math.sin(a)*A.ry];}
function aneis(g,x,y,r,u,cor){if(u<0||u>1)return;g.save();g.globalCompositeOperation='lighter';circ(g,x,y,r*(1+2.4*easeOut(u)));g.lineWidth=r*.25*(1-u);g.strokeStyle=rgba(cor,1-u);g.stroke();
 g.fillStyle=rad(g,x,y,0,r*3,[[0,rgba('#ffffff',.9*(1-u))],[1,rgba(cor,0)]]);g.fillRect(x-r*3,y-r*3,r*6,r*6);g.restore();}
function efOrbes(g,e,t){for(let i=0;i<9;i++){let[x,y]=arcoPos(e,i);y+=Math.sin(t*1.3+i*.9)*(e.flutua||0);const ta=e.acende+i*(e.passo||0),id=ORBES[i],cor=COR_ORBE[id];
  const luz=clamp((t-ta)/.35,0,1)*(e.apaga!=null?1-clamp((t-e.apaga-i*.12)/1.2,0,1):1);
  if(e.surge&&luz<=0)continue;   // surge: a orbe não existe antes de acender (nasce do nada)
  const lz=e.sono?Math.max(luz,.2+.14*(.5+.5*Math.sin(t*1.7+i*1.3))):luz;   // sono: adormecida, a cor respira fraquinha
  if(e.fios&&luz>0){g.save();g.globalCompositeOperation='lighter';g.globalAlpha=.45*luz*(.75+.25*Math.sin(t*7+i));g.beginPath();g.moveTo(e.fios[0],e.fios[1]);g.lineTo(x,y);g.lineWidth=2;g.strokeStyle=cor;g.stroke();g.restore();}
  if(e.raios&&t>e.raios.t0){const u=easeOut((t-e.raios.t0)/(e.raios.cresce||.5)),a=e.raios.alvos[i];g.save();g.globalCompositeOperation='lighter';
   feixe(g,x,y,lerp(x,a[0],u),lerp(y,a[1],u),e.r*.9,cor,.8*(.85+.15*Math.sin(t*11+i)));g.restore();}
  if(e.surge&&luz<1){g.save();g.globalAlpha=luz;desenhaOrbe(g,id,x,y,e.r*(.4+.6*easeOut(luz)),1,t);g.restore();}else desenhaOrbe(g,id,x,y,e.r,lz,t);
  aneis(g,x,y,e.r,(t-ta)/.6,cor);}}
function efOlhos(g,e,t){const env=envelope(e,t,.6);if(env<=0)return;g.save();g.globalCompositeOperation='lighter';
 e.pontos.forEach(([x,y],i)=>{const par=Math.floor(i/2),per=3+2*hash(e.seed,par,1),fase=(t+hash(e.seed,par,2)*per)%per,pis=fase<.14?Math.abs(fase-.07)/.07:1;const v=env*pis;
  g.fillStyle=rad(g,x,y,0,e.r,[[0,rgba('#ffffff',v)],[.18,rgba(e.cor,v*.9)],[1,rgba(e.cor,0)]]);g.fillRect(x-e.r,y-e.r,e.r*2,e.r*2);});g.restore();}
function efFoco(g,e,t){const a=envelope(e,t,.05);if(a<=0)return;const R=rng(e.seed*31+Math.floor(t/.07));g.save();g.globalAlpha=a;linhasFoco(g,e.x,e.y,4000,4000,e.r0,e.n,R,e.cor);g.restore();}
function efLinhas(g,e,t){const[ax,ay,aw,ah]=e.area;g.save();g.beginPath();g.rect(ax,ay,aw,ah);g.clip();g.strokeStyle=e.cor;g.lineCap='round';
 for(let i=0;i<e.n;i++){const y=ay+hash(e.seed,i,1)*ah,l=60+hash(e.seed,i,2)*200,v=Math.abs(e.vel||800)*(.6+.8*hash(e.seed,i,3)),per=aw+l;
  const x=ax+aw-((t*v+hash(e.seed,i,4)*per)%per)+l*.0;g.lineWidth=1+hash(e.seed,i,5)*2.2;g.beginPath();g.moveTo(x,y);g.lineTo(x+l,y);g.stroke();}g.restore();}
function efSol(g,e,t){g.save();g.globalCompositeOperation='lighter';g.translate(e.x,e.y);g.rotate(t*(e.giro||.05));g.fillStyle=rgba(e.cor,e.alfa||.2);g.beginPath();
 for(let i=0;i<e.n;i++){const a=i/e.n*TAU,da=(i%2?.035:.07);g.moveTo(Math.cos(a-da*.3)*e.r0,Math.sin(a-da*.3)*e.r0);g.lineTo(Math.cos(a-da)*e.r1,Math.sin(a-da)*e.r1);g.lineTo(Math.cos(a+da)*e.r1,Math.sin(a+da)*e.r1);g.lineTo(Math.cos(a+da*.3)*e.r0,Math.sin(a+da*.3)*e.r0);g.closePath();}
 g.fill();g.restore();}
function efFendas(g,e,t){const k=1+1.3*sst((t-e.mais)/1.6);for(let i=0;i<e.pontos.length;i++){const[x,y]=e.pontos[i],p=1+e.pulso[1]*Math.sin(TAU*e.pulso[0]*t+i*1.7),r=e.r*(1+.15*k),a=Math.min(1,.16*k*p);
  g.fillStyle=rad(g,x,y,0,r*1.5,[[0,rgba('#8a3fe0',a)],[.5,rgba('#8a3fe0',a*.45)],[1,rgba('#8a3fe0',0)]]);g.fillRect(x-r*1.5,y-r*1.5,r*3,r*3);
  efBrilho(g,Object.assign({},e,{seed:e.seed+i}),t,x,y,r,e.int*k*.5);}}
function efVoo(g,e,t){for(let i=0;i<9;i++){const t0=e.t0+i*(e.passo||.14),u=(t-t0)/e.dur;if(u<=0)continue;const id=ORBES[i],cor=COR_ORBE[id];
  const ang=-Math.PI*(.12+.76*i/8),dist=1200,cv=(i%2?1:-1)*160;const P=(uu)=>{const v=sst(uu);return[e.de[0]+Math.cos(ang)*dist*v-Math.sin(ang)*cv*Math.sin(Math.PI*v),e.de[1]+Math.sin(ang)*dist*v+Math.cos(ang)*cv*Math.sin(Math.PI*v)];};
  if(u>1.2)continue;g.save();g.globalCompositeOperation='lighter';for(let k=6;k>=1;k--){const[x,y]=P(Math.max(0,u-k*.03));circ(g,x,y,e.r*(1-k*.12));g.fillStyle=rgba(cor,.22*(1-k/7));g.fill();}g.restore();
  const[x,y]=P(Math.min(1,u));desenhaOrbe(g,id,x,y,e.r*(1-.3*sst(u)),1,t);}}
let ORBE_JOGADOR='fogo';
function catmull(pts,u){const n=pts.length-1,s=clamp(u,0,1)*n,i=Math.min(n-1,Math.floor(s)),f=s-i,p0=pts[Math.max(0,i-1)],p1=pts[i],p2=pts[i+1],p3=pts[Math.min(n,i+2)];
 const c=(a,b,c2,d)=>.5*((2*b)+(-a+c2)*f+(2*a-5*b+4*c2-d)*f*f+(-a+3*b-3*c2+d)*f*f*f);return[c(p0[0],p1[0],p2[0],p3[0]),c(p0[1],p1[1],p2[1],p3[1])];}
function efChegada(g,e,t){if(t<e.t0)return;const u=(t-e.t0)/Math.max(.1,e.t1-e.t0),id=ORBE_JOGADOR,cor=COR_ORBE[id]||'#ffffff';
 let[x,y]=catmull(e.caminho,sst(u));if(u>=1)y+=Math.sin((t-e.t1)*1.6)*(e.flutua||0);
 if(u<1){g.save();g.globalCompositeOperation='lighter';for(let k=8;k>=1;k--){const[px,py]=catmull(e.caminho,sst(Math.max(0,u-k*.025)));circ(g,px,py,e.r*(.9-k*.08));g.fillStyle=rgba(cor,.2*(1-k/9));g.fill();}g.restore();}
 desenhaOrbe(g,id,x,y,e.r,1,t);aneis(g,x,y,e.r,(t-e.t1)/.8,cor);}
function efEstrelas(g,e,t){g.save();g.fillStyle=e.cor;for(let i=0;i<e.n;i++){const x=e.area[0]+hash(e.seed,i,1)*e.area[2],y=e.area[1]+hash(e.seed,i,2)*e.area[3],v=.5+.5*Math.sin(t*(1+2*hash(e.seed,i,3))+i);
  g.globalAlpha=v;const s=1+hash(e.seed,i,4)*2.2;g.beginPath();g.moveTo(x,y-s*2);g.lineTo(x+s*.4,y);g.lineTo(x,y+s*2);g.lineTo(x-s*.4,y);g.closePath();g.moveTo(x-s*2,y);g.lineTo(x,y+s*.4);g.lineTo(x+s*2,y);g.lineTo(x,y-s*.4);g.closePath();g.fill();}g.restore();}
function desenhaOrbe(g,id,x,y,r,luz,t){const i=Math.max(0,ORBES.indexOf(id)),cor=COR_ORBE[id]||'#ffffff';
 // atlas (ferramentas/intro/captura_orbes.html): silhueta preta do corpo + a esfera do jogo sobre preto, somada por cima
 if(ATLAS){const k=r/(RB*CEL),d=CEL*k,sx=(i%3)*CEL*2,sy=Math.floor(i/3)*CEL;
  g.drawImage(ATLAS,sx,sy,CEL,CEL,x-d/2,y-d/2,d,d);
  g.save();g.globalCompositeOperation='lighter';g.globalAlpha=.3+.7*luz;g.drawImage(ATLAS,sx+CEL,sy,CEL,CEL,x-d/2,y-d/2,d,d);g.restore();}
 else{circ(g,x,y,r);g.fillStyle=rad(g,x-r*.3,y-r*.35,r*.08,r*1.15,[[0,'#ffffff'],[.3,cor],[1,mix(cor,'#1d1428',.6)]]);g.fill();}
 if(luz>0){g.save();g.globalCompositeOperation='lighter';g.globalAlpha=luz*(.8+.2*Math.sin(t*3+i));
  g.fillStyle=rad(g,x,y,r*.6,r*3.2,[[0,rgba(cor,.42)],[1,rgba(cor,0)]]);g.fillRect(x-r*3.2,y-r*3.2,r*6.4,r*6.4);g.restore();}
 if(luz<1){circ(g,x,y,r*1.01);g.fillStyle='rgba(52,48,66,'+(.78*(1-luz)).toFixed(3)+')';g.fill();}
 circ(g,x,y,r);g.lineWidth=Math.max(1,r*.05);g.strokeStyle='rgba(29,20,40,.8)';g.stroke();}
function desenhaEfeito(g,q,e,t,cam){if(t<e.t0-.001&&e.tipo!=='olhos'&&e.tipo!=='estrelas'&&e.tipo!=='fendas'&&e.tipo!=='brilho'&&e.tipo!=='sol')return;
 g.save();camTransform(g,q,cam,e.par==null?1:e.par);
 if(e.segue!=null){const c=q.camadas[e.segue];if(c)camadaTransform(g,c,estadoCamada(c,t));}
 switch(e.tipo){
  case'part':efPart(g,e,t);break;case'fenda':efFenda(g,e,t);break;case'raios':efRaios(g,e,t);break;case'orbes':efOrbes(g,e,t);break;
  case'olhos':efOlhos(g,e,t);break;case'foco':efFoco(g,e,t);break;case'linhas':efLinhas(g,e,t);break;case'sol':efSol(g,e,t);break;
  case'fendas':efFendas(g,e,t);break;case'voo':efVoo(g,e,t);break;case'chegada':efChegada(g,e,t);break;case'estrelas':efEstrelas(g,e,t);break;
  case'brilho':efBrilho(g,e,t,e.x,e.y,e.r,e.int*envelope(e,t,e.sobe||.6));break;}
 g.restore();}
// ---------- página ----------
let FS_LEG=28;
function quebra(g,txt,larg){const pal=txt.split(' '),ls=[];let l='';for(const p of pal){const tt=l?l+' '+p:p;if(g.measureText(tt).width>larg&&l){ls.push(l);l=p;}else l=tt;}if(l)ls.push(l);return ls;}
function desenhaLegenda(g,l,t){if(t<l.t0)return;const a=sst((t-l.t0)/.3),fs=FS_LEG,pad=fs*.55,qb=l.qb,w=Math.min(qb?qb[2]-30:1e9,Math.max(l.w,l.w*fs/27));
 g.save();g.globalAlpha=a;g.font='600 '+fs+'px Georgia,"Noto Serif","Times New Roman",serif';const ls=quebra(g,l.txt,w-pad*2),lh=fs*1.28,h=ls.length*lh+pad*1.6;
 let x=l.x,y=l.y;if(l.anc==='tr'||l.anc==='br')x-=w;if(l.anc==='bc'||l.anc==='tc'){x-=w/2;}if(l.anc[0]==='b')y-=h;
 if(qb){x=clamp(x,qb[0]+14,Math.max(qb[0]+14,qb[0]+qb[2]-14-w));y=clamp(y,qb[1]+14,Math.max(qb[1]+14,qb[1]+qb[3]-14-h));}
 g.fillStyle='rgba(20,10,30,.35)';g.fillRect(x+6,y+6,w,h);g.fillStyle='#fffaf0';g.fillRect(x,y,w,h);g.lineWidth=3;g.strokeStyle=INK;g.strokeRect(x,y,w,h);
 g.lineWidth=1;g.strokeStyle='rgba(29,20,40,.45)';g.strokeRect(x+5,y+5,w-10,h-10);
 const u=clamp((t-l.t0)/Math.max(.2,l.t1-l.t0),0,1);let resta=Math.round(u*l.txt.length);g.fillStyle=INK;g.textBaseline='top';
 ls.forEach((s,i)=>{if(resta<=0)return;const parte=s.slice(0,resta);resta-=s.length+1;g.fillText(parte,x+pad,y+pad*.8+i*lh);});
 g.restore();}
function desenhaSfx(g,s,t){const u=(t-s.t)/.3;if(u<0)return;const k=u<1?1.55-.55*easeOut(u):1,tr=u<2.2?Math.sin(t*60)*2*(1-u/2.2):0;
 onomatopeia(g,s.txt,s.x+tr,s.y,s.tam,s.rot,s.cor,s.borda,k);}
function desenhaPagina(g,pi,t){const pg=cena.paginas[pi];if(!pg)return;g.fillStyle=pg.papel;g.fillRect(0,0,PW,PH);
 for(const q of pg.quadros){const ap=(t-q.aparece)/.5;if(ap<=0)continue;const a=easeOut(Math.min(1,ap)),[bx,by,bw,bh]=q.bbox,cam=camEm(q,t);
  g.save();g.translate(bx,by+(1-a)*16);g.globalAlpha=a;P(g,q.poly);g.save();g.clip();g.fillStyle='#1d1428';g.fillRect(-10,-10,bw+20,bh+20);
  if(!q._ordem)q._ordem=q.camadas.map(c=>({z:c.z,c})).concat(q.efeitos.map(e=>({z:e.z,e}))).sort((x,y)=>x.z-y.z);
  for(const it of q._ordem){if(it.c)desenhaCamada(g,q,it.c,t,cam);else desenhaEfeito(g,q,it.e,t,cam);}
  g.restore();P(g,q.poly);g.lineWidth=pg.papel===PAPEL?5:3;g.strokeStyle=pg.borda;g.lineJoin='miter';g.stroke();g.restore();}
 for(const s of pg.sfx)desenhaSfx(g,s,t);
 for(const l of pg.legendas)desenhaLegenda(g,l,t);}
// virada de livro: o canto de baixo à direita sobe e corre para a esquerda; a dobra é a mediatriz entre o canto
// original e a posição atual. fica = parte da página que não levantou, sobe = parte levantada, aba = verso (sobe refletida)
function cortaPlano(pol,px,py,nx,ny,lado){const out=[],n=pol.length/2,d=i=>lado*((pol[2*i]-px)*nx+(pol[2*i+1]-py)*ny);
 for(let i=0;i<n;i++){const j=(i+1)%n,di=d(i),dj=d(j);if(di>=0)out.push(pol[2*i],pol[2*i+1]);
  if((di>=0)!==(dj>=0)){const f=di/(di-dj);out.push(lerp(pol[2*i],pol[2*j],f),lerp(pol[2*i+1],pol[2*j+1],f));}}
 return out;}
function virada(u){const mx=PW-2*PW*u,my=PH-PH*.5*Math.sin(Math.PI*u),dx=PW-mx,dy=PH-my,l=Math.hypot(dx,dy);if(l<1)return null;
 const nx=dx/l,ny=dy/l,px=(PW+mx)/2,py=(PH+my)/2,pag=[0,0,PW,0,PW,PH,0,PH],fica=cortaPlano(pag,px,py,nx,ny,-1),sobe=cortaPlano(pag,px,py,nx,ny,1),aba=[];
 for(let i=0;i<sobe.length;i+=2){const d=(sobe[i]-px)*nx+(sobe[i+1]-py)*ny;aba.push(sobe[i]-2*d*nx,sobe[i+1]-2*d*ny);}
 return{px,py,nx,ny,d:l/2,fica,sobe,aba};}
function paginaEm(t){const ps=cena.paginas;for(let i=0;i<ps.length;i++){if(t<ps[i].fim+(i<ps.length-1?TURN:1e9))return i;}return ps.length-1;}
// desenha a cena inteira no tempo t numa tela (cw × ch px)
function desenhaTudo(g,t,cw,ch){const esc=Math.min(cw/PW,ch/PH),ox=(cw-PW*esc)/2,oy=(ch-PH*esc)/2,pi=paginaEm(t),PG=cena.paginas[pi];
 g.setTransform(1,0,0,1,0,0);g.fillStyle='#07050c';g.fillRect(0,0,cw,ch);
 let sx=0,sy=0;for(const tr of PG.tremores){const u=(t-tr.t)/tr.dur;if(u>=0&&u<1){const k=tr.amp*(1-u)*(1-u);sx+=Math.sin(t*67.3)*k;sy+=Math.cos(t*59.1)*k*.8;}}
 const base=()=>g.setTransform(esc,0,0,esc,ox+sx*esc,oy+sy*esc);
 const virando=pi<cena.paginas.length-1&&t>=PG.fim;
 if(virando){const V=virada(sst((t-PG.fim)/TURN));base();desenhaPagina(g,pi+1,t);
  if(V){// sombra da dobra na página de baixo (a parte já descoberta)
   if(V.sobe.length){g.save();P(g,V.sobe);g.clip();const sw=Math.min(190,V.d*.8);
    g.fillStyle=lin(g,V.px,V.py,V.px+V.nx*sw,V.py+V.ny*sw,[[0,'rgba(10,5,20,.55)'],[.35,'rgba(10,5,20,.22)'],[1,'rgba(10,5,20,0)']]);g.fillRect(-60,-60,PW+120,PH+120);g.restore();}
   // a parte da página que ainda não levantou, com a sombra da folha por cima
   if(V.fica.length){g.save();P(g,V.fica);g.clip();desenhaPagina(g,pi,t);
    for(const[k,a]of[[26,.1],[12,.16]]){g.save();g.translate(-V.nx*k,-V.ny*k+k*.4);P(g,V.aba);g.fillStyle='rgba(10,5,20,'+a+')';g.fill();g.restore();}g.restore();}
   // o verso da folha: papel com a curva de luz da dobra
   if(V.aba.length){P(g,V.aba);g.fillStyle='#efe7d6';g.fill();
    g.save();P(g,V.aba);g.clip();g.fillStyle=lin(g,V.px,V.py,V.px-V.nx*V.d,V.py-V.ny*V.d,[[0,'rgba(40,25,40,.32)'],[.05,'rgba(40,25,40,.1)'],[.13,'rgba(255,255,255,.55)'],[.3,'rgba(255,255,255,.08)'],[.75,'rgba(0,0,0,0)'],[1,'rgba(40,25,40,.16)']]);
    g.fillRect(-PW,-PH,PW*3,PH*3);g.restore();P(g,V.aba);g.lineWidth=2;g.strokeStyle='rgba(29,20,40,.45)';g.stroke();}}
  else desenhaPagina(g,pi,t);}
 else{base();desenhaPagina(g,pi,t);}
 g.setTransform(1,0,0,1,0,0);
 for(const f of PG.flashes){const u=(t-f.t)/f.dur;if(u>=0&&u<1){g.fillStyle=rgba(f.cor,f.alfa*(1-u)*(1-u));g.fillRect(0,0,cw,ch);}}
 if(t<.9){g.fillStyle='rgba(7,5,12,'+(1-sst(t/.9))+')';g.fillRect(0,0,cw,ch);}
 const fimA=sst((t-(cena.total-1.5))/1.4);if(fimA>0){g.fillStyle='rgba(255,252,244,'+fimA+')';g.fillRect(0,0,cw,ch);}
 return{esc,pi};}

// ======================= TOCADOR =======================
const CHAVE='arcanoIntroVista';
function deveTocar(){try{return localStorage.getItem(CHAVE)!=='1'&&!/[?&]semintro/.test(location.search);}catch(e){return false;}}
function marcaVista(){try{localStorage.setItem(CHAVE,'1');}catch(e){}}
function orbeDoJogador(){try{const c=JSON.parse(localStorage.getItem('arcanoEsferasPoder')||'{}'),a=c.ativas&&c.ativas[0];if(ORBES.includes(a))return a;}catch(e){}return'fogo';}
function baixa(url,tipo,ms){return Promise.race([fetch(url).then(r=>{if(!r.ok)throw Error('HTTP '+r.status);return tipo==='json'?r.json():r.arrayBuffer();}),new Promise((_,rej)=>setTimeout(()=>rej(Error('tempo esgotado')),ms||25000))]);}
let recursos=null;
function preparar(){if(recursos)return recursos;
 const img=new Promise(r=>{const im=new Image();im.onload=()=>{ATLAS=im;r(im);};im.onerror=()=>r(null);im.src=BASE+'assets/intro/orbes.webp?v='+VER;});
 recursos=Promise.all([Promise.resolve(null),
  baixa(BASE+'assets/intro/voz.mp3?v='+VER,'buf',40000).catch(e=>{console.warn('[Intro] voz',e);return null;}),
  baixa(BASE+'assets/intro/musica.mp3?v='+VER,'buf',40000).catch(e=>{console.warn('[Intro] música',e);return null;}),img]).then(([tempos,voz,musica])=>({tempos,voz,musica}));
 return recursos;}
const estilo=document.createElement('style');estilo.textContent=`
#arcIntro{position:fixed;inset:0;z-index:2147483000;background:#07050c;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent}
#arcIntro canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
#arcIntro .pular{position:absolute;right:max(14px,env(safe-area-inset-right));top:max(12px,env(safe-area-inset-top));font:600 14px system-ui,sans-serif;color:#fff;background:rgba(20,12,32,.55);
 border:1px solid rgba(255,255,255,.35);border-radius:999px;padding:8px 16px;cursor:pointer;opacity:.82;-webkit-backdrop-filter:blur(3px);backdrop-filter:blur(3px)}
#arcIntro .pular:hover,#arcIntro .pular:focus-visible{opacity:1;background:rgba(48,28,76,.8);outline:none}
#arcIntro .carrega{position:absolute;left:0;right:0;bottom:16%;text-align:center;color:#cfc4e8;font:600 15px Georgia,"Noto Serif",serif;letter-spacing:.05em;transition:opacity .6s}
#arcIntro .carrega::before{content:'✦';display:block;font-size:22px;margin-bottom:8px;color:#e8c56a;animation:arcIntroGira 1.6s linear infinite}
@keyframes arcIntroGira{to{transform:rotate(360deg)}}`;
document.head.appendChild(estilo);
let ativo=null;
async function tocar(op){if(ativo)return;op=op||{};
 const raiz=document.createElement('div');raiz.id='arcIntro';   // o menu (menu-principal.js) esconde as outras div do body, menos estaraiz.setAttribute('role','dialog');raiz.setAttribute('aria-label','Prólogo: a história das sete ilhas');
 raiz.innerHTML='<canvas></canvas><div class="carrega">Preparando o prólogo…</div><button type="button" class="pular" aria-label="Pular o prólogo">Pular ›</button>';
 document.body.appendChild(raiz);
 const cv=raiz.querySelector('canvas'),g=cv.getContext('2d',{alpha:false});
 const st=ativo={raiz,cv,g,op,fontes:[],ac:op.ac||null,fim:false,raf:0};
 raiz.querySelector('.pular').addEventListener('click',e=>{e.stopPropagation();pular();});
 raiz.addEventListener('pointerdown',e=>e.stopPropagation());
 st.tecla=e=>{if(e.key==='Escape'||e.key==='Enter'||e.key===' '){e.preventDefault();e.stopImmediatePropagation();pular();}else e.stopImmediatePropagation();};window.addEventListener('keydown',st.tecla,true);
 ORBE_JOGADOR=orbeDoJogador();
 st.tam=()=>{const dpr=Math.min(window.devicePixelRatio||1,2),W=Math.round(innerWidth*dpr),H=Math.round(innerHeight*dpr);if(cv.width!==W||cv.height!==H){cv.width=W;cv.height=H;}
  FS_LEG=clamp(innerHeight*.034,13.5,22)*dpr/Math.min(W/PW,H/PH);};
 st.tam();window.addEventListener('resize',st.tam);
 g.fillStyle='#07050c';g.fillRect(0,0,cv.width,cv.height);
 const r=await preparar();if(st.fim)return;
 cena=montaCena(r.tempos);escAtual=Math.min(cv.width/PW,cv.height/PH);
 preparaJa(0,escAtual);
 const ac=st.ac;let tocando=false;
 if(ac&&(r.voz||r.musica)){try{if(ac.state==='suspended')await ac.resume();}catch(e){}
  const dec=b=>b?new Promise(res=>{try{const p=ac.decodeAudioData(b.slice(0),res,()=>res(null));if(p&&p.catch)p.catch(()=>res(null));}catch(e){res(null);}}):Promise.resolve(null);
  const[bv,bm]=await Promise.all([dec(r.voz),dec(r.musica)]);if(st.fim)return;
  if(bv||bm){const t=ac.currentTime+.15;
   const liga=(buf,vol)=>{if(!buf)return;const s=ac.createBufferSource();s.buffer=buf;const gn=ac.createGain();gn.gain.value=vol;s.connect(gn);gn.connect(op.destino||ac.destination);s.start(t);st.fontes.push({s,gn});};
   liga(bm,op.volMusica==null?.9:op.volMusica);liga(bv,op.volVoz==null?1:op.volVoz);st.relogio=()=>ac.currentTime-t;tocando=true;}}
 if(!tocando){const p0=performance.now();st.relogio=()=>(performance.now()-p0)/1000;}
 raiz.querySelector('.carrega').style.opacity='0';
 let ultPi=0;
 const passo=()=>{if(st.fim)return;st.raf=requestAnimationFrame(passo);
  const t=Math.max(0,st.relogio()),e=Math.min(cv.width/PW,cv.height/PH);if(Math.abs(e-escAtual)/escAtual>.15)escAtual=e;
  const pi=paginaEm(t);if(pi!==ultPi){for(let k=0;k<pi;k++)solta(k);ultPi=pi;}
  const pg=cena.paginas[pi];let falta=false;for(const q of pg.quadros)for(const c of q.camadas)if(!cache.has(c.id))falta=true;
  if(falta)preparaJa(pi,escAtual);if(pi+1<cena.paginas.length&&t>=pg.fim)preparaJa(pi+1,escAtual);
  precisa(pi+1,escAtual);preparaUmPouco(8);
  desenhaTudo(g,t,cv.width,cv.height);
  if(t>=cena.total)encerra(false);};
 st.raf=requestAnimationFrame(passo);}
function pular(){const st=ativo;if(!st||st.fim)return;
 if(st.ac)for(const f of st.fontes){try{f.gn.gain.setTargetAtTime(0,st.ac.currentTime,.08);f.s.stop(st.ac.currentTime+.5);}catch(e){}}
 encerra(true);}
function encerra(pulou){const st=ativo;if(!st||st.fim)return;st.fim=true;cancelAnimationFrame(st.raf);
 window.removeEventListener('keydown',st.tecla,true);window.removeEventListener('resize',st.tam);marcaVista();
 st.raiz.style.transition='opacity .5s';st.raiz.style.opacity='0';
 setTimeout(()=>{st.raiz.remove();for(const k of cache.values())k.cv.width=k.cv.height=0;cache.clear();fila.length=0;},520);
 ativo=null;if(st.op.aoFim)try{st.op.aoFim(!!pulou);}catch(e){console.warn('[Intro]',e);}}
window.arcanoIntro={deveTocar,tocar,pular,preparar,marcaVista,get ativo(){return!!ativo;},get tempo(){return ativo&&ativo.relogio?+ativo.relogio().toFixed(2):null;},
 cena:t=>montaCena(t),
 // testes: desenha o instante t numa tela (prepara as camadas na hora)
 quadroTeste(cv,t,tempos,orbe){if(!cena||tempos)cena=montaCena(tempos);if(orbe)ORBE_JOGADOR=orbe;const e=Math.min(cv.width/PW,cv.height/PH);FS_LEG=clamp(cv.height/Math.min(window.devicePixelRatio||1,2)*.034,13.5,22)*Math.min(window.devicePixelRatio||1,2)/e;
  const pi=paginaEm(t);preparaJa(pi,e);if(pi+1<cena.paginas.length&&t>=cena.paginas[pi].fim)preparaJa(pi+1,e);desenhaTudo(cv.getContext('2d'),t,cv.width,cv.height);return{pi,total:cena.total};},
 carregaAtlas:()=>preparar(),
 // Godot: a cena pronta e cada camada como imagem (escala fixa)
 exportaCena(tempos){cena=montaCena(tempos);return JSON.parse(JSON.stringify(cena));},
 exportaCamada(id,esc,tipo,qual){for(const p of cena.paginas)for(const q of p.quadros)for(const c of q.camadas)if(c.id===id){const k=renderCamada(q,c,escCamada(q,c,esc));
  const url=k.cv.toDataURL(tipo||'image/webp',qual||.86);const r={x:k.x,y:k.y,w:k.w,h:k.h,px:[k.cv.width,k.cv.height],url};k.cv.width=k.cv.height=0;return r;}return null;},
 medeCamadas(esc){const r=[];for(const p of cena.paginas)for(const q of p.quadros)for(const c of q.camadas){const t0=performance.now();const k=renderCamada(q,c,escCamada(q,c,esc));r.push([c.id,+(performance.now()-t0).toFixed(1),k.cv.width,k.cv.height]);k.cv.width=k.cv.height=0;}return r;}
};
})();
