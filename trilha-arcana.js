/* Trilha do menu do Ateliê Arcano — "Acima das Nuvens", música original feita em código.
   A mesma composição e os mesmos instrumentos tocam no site e no Godot:
   - no site, este arquivo roda num Worker (menu-principal.js): renderTrilha(32000) calcula o laço inteiro
     (32 compassos, ~101 s) e os sons curtos do menu, sem baixar áudio nenhum;
   - no Godot, ferramentas/site/gera_trilha.js (no projeto do Godot) chama as mesmas funções e grava os WAV.
   Instrumentos: harpa (Karplus-Strong), pad de cordas, celesta, flauta, cordas solo, baixo e brilhos de sino,
   com eco (Freeverb) e atraso pontuado. Ré menor, 76 BPM, 4/4. Tudo determinístico (mesma semente). */
(function(){
'use strict';
function criaSynth(){
const BPM=76,BEAT=60/BPM,BAR=BEAT*4,COMPASSOS=32;
const mtof=m=>440*Math.pow(2,(m-69)/12);
function rng(seed){let a=seed>>>0;return()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296;};}

// ---------- barramentos ----------
function Bus(n){this.L=new Float32Array(n);this.R=new Float32Array(n);}
function mixInto(bus,i0,mono,ganho,pan){
 const gl=ganho*Math.cos((pan+1)*Math.PI/4),gr=ganho*Math.sin((pan+1)*Math.PI/4),L=bus.L,R=bus.R,n=Math.min(mono.length,L.length-i0);
 for(let i=Math.max(0,-i0);i<n;i++){const v=mono[i];L[i0+i]+=v*gl;R[i0+i]+=v*gr;}
}

// ---------- instrumentos (devolvem a nota em mono; quem chama mistura) ----------
// harpa: corda de Karplus-Strong com afinação fracionária (passa-tudo) e ataque de ruído filtrado
function harpa(sr,midi,vel,dur,R){
 const f=mtof(midi),P=sr/f,n=Math.floor(dur*sr),out=new Float32Array(n);
 let N=Math.floor(P-.5),d=P-.5-N;if(d<.15){N-=1;d+=1;}
 const C=(1-d)/(1+d),buf=new Float32Array(N);
 const t60=Math.max(.9,3.4-Math.max(0,midi-50)*.05),g=Math.pow(.001,1/(t60*f));
 // ataque macio: ruído com dois passa-baixas (antes o estalo ia até os agudos)
 let lp=0,lp2=0;const a=.12+.36*vel;
 for(let i=0;i<N;i++){lp+=a*((R()*2-1)-lp);lp2+=a*(lp-lp2);buf[i]=lp2*1.6;}
 const pos=Math.max(1,Math.floor(N*.13));let mean=0;
 for(let i=0;i<N;i++)mean+=buf[i];mean/=N;
 const tmp=Float32Array.from(buf);for(let i=0;i<N;i++)buf[i]=(tmp[i]-mean)-.6*(tmp[(i+N-pos)%N]-mean);
 let idx=0,last=0,ax=0,ay=0,dc1=0,dc2=0;
 const fim=Math.floor(.05*sr);
 for(let i=0;i<n;i++){
  const x=buf[idx],m=.5*(x+last);last=x;const ap=C*m+ax-C*ay;ax=m;ay=ap;buf[idx]=ap*g;idx++;if(idx===N)idx=0;
  const y=x-dc1+.995*dc2;dc1=x;dc2=y;
  out[i]=y*(i>n-fim?(n-i)/fim:1);
 }
 return out;
}
// celesta / caixinha de música: parciais quase harmônicos que somem depressa, com leve coro
function celesta(sr,midi,vel,dur){
 const f=mtof(midi),n=Math.floor(dur*sr),out=new Float32Array(n);
 const P=[[1,1,1.9],[2.005,.30,.75],[3,.12,.4],[4.18,.09,.22],[5.43,.05,.12]];
 const at=Math.floor(.004*sr),fim=Math.floor(.04*sr);
 for(const[r,a,tau]of P){
  const fr=f*r;if(fr>sr*.45)continue;
  for(const det of[-.0018,.0018]){
   // oscilador por rotação (sem Math.sin por amostra: a celesta é o instrumento mais usado)
   const w=2*Math.PI*fr*(1+det)/sr,cw=Math.cos(w),sw=Math.sin(w),k=Math.exp(-1/(tau*sr)),amp=a*.5*vel;
   let e=amp,s=0,c=1;const m=Math.min(n,Math.ceil(tau*sr*7));
   for(let i=0;i<m;i++){out[i]+=s*e*(i<at?i/at:1)*(i>n-fim?(n-i)/fim:1);const s2=s*cw+c*sw;c=c*cw-s*sw;s=s2;e*=k;}
  }
 }
 return out;
}
// sino agudo dos brilhos (FM com índice que cai)
function sino(sr,midi,vel,dur){
 const f=mtof(midi),n=Math.floor(dur*sr),out=new Float32Array(n),fim=Math.floor(.03*sr);
 const wc=2*Math.PI*f/sr,wm=2*Math.PI*f*3.51/sr,k=Math.exp(-1/(.9*sr)),ki=Math.exp(-1/(.18*sr));
 let e=vel,I=2.4,pc=0,pm=0;
 for(let i=0;i<n;i++){out[i]=Math.sin(pc+I*Math.sin(pm))*e*(i<48?i/48:1)*(i>n-fim?(n-i)/fim:1);pc+=wc;pm+=wm;e*=k;I*=ki;}
 return out;
}
// flauta: seno + 2º e 3º harmônicos, vibrato que entra devagar e sopro filtrado
function flauta(sr,midi,vel,dur,R){
 const f=mtof(midi),rel=.22,n=Math.floor((dur+rel)*sr),out=new Float32Array(n);
 const at=.09,sus=dur;let ph=0,b1=0,b2=0;
 for(let i=0;i<n;i++){
  const t=i/sr,vib=1+.0028*Math.sin(2*Math.PI*5.1*t)*Math.min(1,Math.max(0,(t-.25)/.4));
  ph+=2*Math.PI*f*vib/sr;
  let e=t<at?t/at:1;if(t>sus)e*=Math.max(0,1-(t-sus)/rel);
  const s=Math.sin(ph)+.18*Math.sin(2*ph)+.05*Math.sin(3*ph);
  const nz=R()*2-1;b1+=.08*(nz-b1);b2+=.08*(b1-b2);
  out[i]=(s*.9+(b1-b2)*1.6)*e*vel;
 }
 return out;
}
// serra sem serrilhado (PolyBLEP)
function blep(t,dt){if(t<dt){t/=dt;return t+t-t*t-1;}if(t>1-dt){t=(t-1)/dt;return t*t+t+t+1;}return 0;}
// cordas: 3 serras desafinadas + passa-baixa de 2 polos; ataque/soltura lentos (pad) ou médios (solo)
function cordas(sr,midi,vel,dur,ataque,soltura,corte,vibr,R){
 const f=mtof(midi),n=Math.floor((dur+soltura)*sr),out=new Float32Array(n);
 const dets=[-.0042,0,.0047],ph=[R(),R(),R()];
 let lp1=0,lp2=0;const fc=Math.min(.45,corte/sr),kf=1-Math.exp(-2*Math.PI*fc);
 for(let i=0;i<n;i++){
  const t=i/sr,vb=1+vibr*Math.sin(2*Math.PI*4.7*t+ph[0]*6)*Math.min(1,t/.6);
  let s=0;
  for(let j=0;j<3;j++){const dt=f*(1+dets[j])*vb/sr;let p=ph[j]+dt;if(p>=1)p-=1;ph[j]=p;s+=2*p-1-blep(p,dt);}
  lp1+=kf*(s-lp1);lp2+=kf*(lp1-lp2);
  let e=t<ataque?t/ataque:1;if(t>dur)e*=Math.max(0,1-(t-dur)/soltura);
  out[i]=lp2*e*vel*.33;
 }
 return out;
}
// baixo: seno + triângulo suave
function baixo(sr,midi,vel,dur){
 const f=mtof(midi),rel=.6,n=Math.floor((dur+rel)*sr),out=new Float32Array(n);let ph=0;
 for(let i=0;i<n;i++){const t=i/sr;ph+=2*Math.PI*f/sr;let e=t<.06?t/.06:Math.exp(-(t-.06)*.35);if(t>dur)e*=Math.max(0,1-(t-dur)/rel);
  const tri=(2/Math.PI)*Math.asin(Math.sin(ph));out[i]=(Math.sin(ph)*.85+tri*.12)*e*vel;}
 return out;
}
// subida de ruído filtrado (passagem entre partes)
function subida(sr,dur,R){
 const n=Math.floor(dur*sr),out=new Float32Array(n);let lp=0,hp=0;
 for(let i=0;i<n;i++){const t=i/n,fc=.01+.18*t*t;lp+=fc*((R()*2-1)-lp);hp+=.02*(lp-hp);
  out[i]=(lp-hp)*Math.pow(t,2.2)*(i>n-200?(n-i)/200:1);}
 return out;
}

// ---------- efeitos de mixagem ----------
function freeverb(inL,inR,sr,sala,amort,larg){
 const esc=sr/44100,CT=[1116,1188,1277,1356,1422,1491,1557,1617],AT=[556,441,341,225],spread=23;
 const fb=sala*.28+.7,d1=amort*.4,d2=1-d1,n=inL.length,oL=new Float32Array(n),oR=new Float32Array(n);
 for(const[canal,ent,sai,off]of[[0,inL,oL,0],[1,inR,oR,spread]]){
  const combs=CT.map(c=>({b:new Float32Array(Math.max(1,Math.round((c+off)*esc))),i:0,f:0}));
  const aps=AT.map(c=>({b:new Float32Array(Math.max(1,Math.round((c+off)*esc))),i:0}));
  for(let k=0;k<n;k++){
   const x=ent[k]*.015;let s=0;
   for(let c=0;c<8;c++){const C=combs[c],o=C.b[C.i];C.f=o*d2+C.f*d1;C.b[C.i]=x+C.f*fb;if(++C.i>=C.b.length)C.i=0;s+=o;}
   for(let a=0;a<4;a++){const A=aps[a],bo=A.b[A.i],o=-s+bo;A.b[A.i]=s+bo*.5;if(++A.i>=A.b.length)A.i=0;s=o;}
   sai[k]=s;
  }
 }
 // largura estéreo
 const w1=larg/2+.5,w2=(1-larg)/2;
 for(let k=0;k<n;k++){const l=oL[k],r=oR[k];oL[k]=(l*w1+r*w2)*3;oR[k]=(r*w1+l*w2)*3;}
 return[oL,oR];
}
function atraso(inL,inR,sr,tempo,fb,corte){
 const d=Math.round(tempo*sr),n=inL.length,oL=new Float32Array(n),oR=new Float32Array(n);
 const bL=new Float32Array(d),bR=new Float32Array(d),k=1-Math.exp(-2*Math.PI*corte/sr);let i=0,lL=0,lR=0;
 for(let s=0;s<n;s++){
  const yL=bL[i],yR=bR[i];lL+=k*(yR-lL);lR+=k*(yL-lR);   // pingue-pongue
  bL[i]=inL[s]+lL*fb;bR[i]=inR[s]+lR*fb;oL[s]=yL;oR[s]=yR;if(++i>=d)i=0;
 }
 return[oL,oR];
}
function finaliza(L,R,pico){
 let dc=[0,0,0,0];const a=Math.exp(-2*Math.PI*28/32000);
 for(let i=0;i<L.length;i++){const l=L[i],r=R[i];const yl=l-dc[0]+a*dc[1];dc[0]=l;dc[1]=yl;const yr=r-dc[2]+a*dc[3];dc[2]=r;dc[3]=yr;L[i]=yl;R[i]=yr;}
 let m=1e-9;for(let i=0;i<L.length;i++){m=Math.max(m,Math.abs(L[i]),Math.abs(R[i]));}
 const g=1.15/m;
 for(let i=0;i<L.length;i++){L[i]=Math.tanh(L[i]*g)*pico/Math.tanh(1.15);R[i]=Math.tanh(R[i]*g)*pico/Math.tanh(1.15);}
}

// ---------- a composição ----------
// acordes: [nome, notas (classes de altura), baixo (MIDI)]
const PC={C:0,'C#':1,D:2,E:4,F:5,G:7,A:9,Bb:10};
const ac=(nome,notas,bx)=>({nome,pcs:notas.split(' ').map(x=>PC[x]),bx});
const ACORDES=[
 ac('Dm9','D F A E',38),ac('Bbmaj7','Bb D F A',34),ac('F/A','F A C',33),ac('Csus2','C D G',36),
 ac('Dm','D F A',38),ac('Bb','Bb D F',34),ac('F','F A C',41),ac('C','C E G',36),
 ac('Dm','D F A',38),ac('Bb','Bb D F',34),ac('Gm7','G Bb D F',43),ac('A7sus4','A D E G',33),
 ac('Dm','D F A',38),ac('Bb','Bb D F',34),ac('F','F A C',41),ac('C','C E G',36),
 ac('Dm','D F A',38),ac('Bb','Bb D F',34),ac('Gm','G Bb D',43),ac('A','A C# E',33),
 ac('Bbmaj7','Bb D F A',34),ac('C','C E G',36),ac('Am7','A C E G',33),ac('Dm','D F A',38),
 ac('Gm7','G Bb D F',43),ac('C','C E G',36),ac('Fmaj7','F A C E',41),ac('A7','A C# E G',33),
 ac('Dm9','D F A E',38),ac('Bbmaj7','Bb D F A',34),ac('Gm6','G Bb D E',43),ac('A7sus4','A D E G',33)
];
// melodia: por compasso, [MIDI, duração em tempos] (0 = pausa)
const M={
 5:[[69,1],[74,1],[76,1],[77,1]],6:[[79,1.5],[77,.5],[74,2]],7:[[72,1],[77,1],[81,1],[79,.5],[77,.5]],8:[[76,1.5],[74,.5],[72,2]],
 9:[[69,1],[74,1],[76,1],[77,1]],10:[[79,1],[81,1],[82,1],[81,.5],[79,.5]],11:[[81,1.5],[79,.5],[77,1],[74,1]],12:[[76,2],[73,1],[76,1]],
 17:[[69,1],[74,1],[76,1],[77,1]],18:[[79,1],[81,1],[82,1],[86,1]],19:[[84,1.5],[82,.5],[81,1],[79,1]],20:[[81,3],[0,1]],
 21:[[77,1],[81,1],[86,2]],22:[[84,1],[82,.5],[81,.5],[79,2]],23:[[76,1],[79,1],[84,2]],24:[[81,1.5],[79,.5],[77,2]],
 25:[[74,1],[77,1],[82,2]],26:[[81,1],[79,1],[76,2]],27:[[77,1],[81,1],[84,1],[81,1]],28:[[79,1],[77,1],[76,1],[73,1]],
 29:[[74,2],[76,1],[77,1]],30:[[74,4]]
};
for(const b of[13,14,15,16])M[b]=M[b-8];

function notasDoAcorde(a,lo,hi){const r=[];for(let m=lo;m<=hi;m++)if(a.pcs.includes(((m%12)+12)%12))r.push(m);return r;}
// condução de vozes do pad: 4 vozes entre F3 e D5, perto das anteriores
function voicings(a){
 const pcs=a.pcs.length>=4?a.pcs.slice(0,4):[...a.pcs,a.pcs[0]];const out=[];
 const opc=pcs.map(pc=>{const r=[];for(let m=53;m<=74;m++)if(m%12===pc)r.push(m);return r;});
 const rec=(i,acc)=>{if(i===opc.length){const s=[...acc].sort((x,y)=>x-y);if(s[3]-s[0]<=16&&new Set(s).size===4)out.push(s);return;}for(const m of opc[i])rec(i+1,[...acc,m]);};
 rec(0,[]);return out;
}

function renderTrilha(sr){
 sr=sr||32000;
 const R=rng(20261211),T=COMPASSOS*BAR,cauda=5,N=Math.ceil((T+cauda)*sr);
 const seco=new Bus(N),eco=new Bus(N),dl=new Bus(N);
 const at=(tempo)=>Math.round(tempo*sr);
 const hum=()=>(R()-.5)*.016;
 const toca=(nota,t,gSeco,gEco,gAtraso,pan)=>{const i=at(t);mixInto(seco,i,nota,gSeco,pan);if(gEco)mixInto(eco,i,nota,gEco,pan);if(gAtraso)mixInto(dl,i,nota,gAtraso,pan);};
 let anterior=[57,62,65,69];
 for(let b=1;b<=COMPASSOS;b++){
  const a=ACORDES[b-1],t0=(b-1)*BAR;
  // pad de cordas (sempre), mais cheio na parte B
  const vs=voicings(a);let melhor=vs[0],dm=1e9;
  for(const v of vs){let d=0;for(let k=0;k<4;k++)d+=Math.abs(v[k]-anterior[k]);if(d<dm){dm=d;melhor=v;}}
  anterior=melhor;
  const forte=b>=21&&b<=28?1:b>=13?.85:b>=5?.75:.6;
  for(const m of melhor)toca(cordas(sr,m,.5*forte,BAR+.15,1.1,1.6,1500+400*forte,.0022,R),t0-.08,.42,.5,0,(m-64)/18);
  // baixo
  if(b>=3){const v=b<5?.45:.7;
   if(b>=21&&b<=28){toca(baixo(sr,a.bx,v,BEAT*2),t0,.42,.08,0,0);toca(baixo(sr,a.bx+7,v*.8,BEAT*2),t0+BEAT*2,.42,.08,0,0);}
   else toca(baixo(sr,a.bx,v,BAR-.1),t0,.42,.08,0,0);}
  // harpa
  const arp=notasDoAcorde(a,a.bx+12>50?a.bx:a.bx+12,81);
  if(b<=4||b>=31){
   const passos=b===32?8:4;
   for(let k=0;k<passos;k++){const m=arp[Math.min(arp.length-1,k*(b===32?1:2))];const t=t0+k*(BAR/passos)+hum();
    toca(harpa(sr,m,.55+R()*.15,3.2,R),t,.5,.35,0,(m-64)/22);}
  }else{
   const pad=b>=21&&b<=28?[0,2,4,6,7,6,4,2]:[0,2,4,5,6,5,4,2];
   const vel=b>=21&&b<=28?.7:b>=13?.62:.5;
   for(let k=0;k<8;k++){const m=arp[Math.min(arp.length-1,pad[k])];const t=t0+k*BEAT/2+hum();
    toca(harpa(sr,m,vel*(k%2?.82:1)*(.9+R()*.2),2.6,R),t,.46,.32,0,(m-64)/22);}
  }
  // melodia
  const mel=M[b];
  if(mel){let t=t0;
   for(const[m,d]of mel){
    if(m){
     if(b>=13&&b<=20)toca(flauta(sr,m,.55,d*BEAT*.97,R),t+hum()*.5,.5,.42,.06,-.12);
     else if(b>=21&&b<=28){toca(cordas(sr,m-12,.95,d*BEAT*.98,.16,.45,2400,.0045,R),t,.62,.38,0,.1);toca(celesta(sr,m,.42,2.2),t+hum()*.5,.38,.5,.2,-.25);}
     else toca(celesta(sr,m,b>=29?.6:.75,2.6),t+hum()*.5,.6,.5,.25,-.15);
    }
    t+=d*BEAT;
   }
  }
  // contracanto agudo na parte A' (celesta nos contratempos)
  if(b>=13&&b<=20){const alto=notasDoAcorde(a,86,96);
   for(const k of[1,3]){const m=alto[Math.floor(R()*alto.length)];toca(celesta(sr,m,.3,1.6),t0+k*BEAT+BEAT/2+hum(),.3,.55,.3,.45);}}
  // brilhos de sino
  const qtd=b<=4||b>=29?3:(b%2?1:0);
  for(let k=0;k<qtd;k++){const alto=notasDoAcorde(a,86,100);const m=alto[Math.floor(R()*alto.length)];
   toca(sino(sr,m,.35+R()*.2,2.2),t0+Math.floor(R()*8)*BEAT/2+hum(),.16,.7,.35,R()*1.6-.8);}
 }
 // passagens: subida de ruído para a parte B e para a volta do laço
 toca(subida(sr,BEAT*2,R),20*BAR-BEAT*2,.10,.5,0,0);
 toca(subida(sr,BEAT*2,R),32*BAR-BEAT*2,.08,.5,0,0);
 // eco e atraso
 const[dL,dR]=atraso(dl.L,dl.R,sr,BEAT*.75,.38,3500);
 for(let i=0;i<N;i++){eco.L[i]+=dL[i]*.6;eco.R[i]+=dR[i]*.6;seco.L[i]+=dL[i]*.35;seco.R[i]+=dR[i]*.35;}
 const[eL,eR]=freeverb(eco.L,eco.R,sr,.86,.32,1);
 for(let i=0;i<N;i++){seco.L[i]+=eL[i]*.55;seco.R[i]+=eR[i]*.55;}
 // fecha o laço: a cauda depois do compasso 32 volta para o começo
 const n=at(T),L=seco.L.slice(0,n),Rr=seco.R.slice(0,n);
 for(let i=n;i<N;i++){L[i-n]+=seco.L[i];Rr[i-n]+=seco.R[i];}
 finaliza(L,Rr,.88);
 return{sr,L,R:Rr,duracao:T};
}

// ---------- sons curtos do menu ----------
const EFEITOS=['passar','clicar','voltar','abrir','comecar','salvar','faisca'];
function renderEfeito(nome,sr){
 sr=sr||32000;const R=rng(77+EFEITOS.indexOf(nome)*131),dur={passar:1,clicar:1.4,voltar:1.2,abrir:1.4,comecar:3.4,salvar:2.2,faisca:2}[nome]||1.5;
 const N=Math.ceil(dur*sr),seco=new Bus(N),eco=new Bus(N);
 const toca=(nota,t,g,ge,pan)=>{const i=Math.round(t*sr);mixInto(seco,i,nota,g,pan);mixInto(eco,i,nota,ge,pan);};
 if(nome==='passar')toca(celesta(sr,93,.35,.8),0,.5,.4,.2);
 else if(nome==='clicar'){toca(celesta(sr,88,.6,1),0,.6,.5,-.2);toca(celesta(sr,93,.6,1),.06,.6,.5,.2);}
 else if(nome==='voltar'){toca(celesta(sr,81,.5,1),0,.55,.45,.2);toca(celesta(sr,76,.5,1),.07,.55,.45,-.2);}
 else if(nome==='abrir'){toca(subida(sr,.35,R),0,.5,.4,0);toca(celesta(sr,86,.45,1),.28,.5,.5,.1);}
 else if(nome==='comecar'){
  [62,65,69,74,77,81,86].forEach((m,k)=>toca(harpa(sr,m,.75,2.4,R),k*.045,.6,.4,(m-74)/16));
  toca(subida(sr,.9,R),0,.25,.4,0);
  [86,89,93,98].forEach((m,k)=>toca(sino(sr,m,.4,1.8),.35+k*.11,.25,.6,k%2?.5:-.5));
 }
 else if(nome==='salvar'){[74,78,81,86].forEach((m,k)=>toca(celesta(sr,m,.55,1.5),k*.06,.5,.5,(k-1.5)/3));toca(sino(sr,98,.3,1.2),.3,.2,.6,.4);}
 else if(nome==='faisca'){const ps=[86,88,91,93,95,98,100];for(let k=0;k<6;k++)toca(sino(sr,ps[Math.floor(R()*ps.length)],.25+R()*.2,1.2),R()*.25,.28,.6,R()*1.6-.8);}
 const[eL,eR]=freeverb(eco.L,eco.R,sr,.8,.35,1);
 for(let i=0;i<N;i++){seco.L[i]+=eL[i]*.5;seco.R[i]+=eR[i]*.5;}
 // sem saturar: só normaliza para -6 dB de pico (os efeitos são mais baixos que a música)
 let m=1e-9;for(let i=0;i<N;i++)m=Math.max(m,Math.abs(seco.L[i]),Math.abs(seco.R[i]));
 const g=.5/m,fim=Math.floor(.05*sr);
 for(let i=0;i<N;i++){const f=i>N-fim?(N-i)/fim:1;seco.L[i]*=g*f;seco.R[i]*=g*f;}
 return{sr,L:seco.L,R:seco.R};
}
return{renderTrilha,renderEfeito,EFEITOS,BPM,COMPASSOS};
}

if(typeof module!=='undefined'&&module.exports){module.exports=criaSynth();}
else if(typeof window==='undefined'&&typeof self!=='undefined'){
 // dentro do Worker do site: calcula e devolve os buffers (sem cópia)
 const S=criaSynth();
 self.onmessage=e=>{
  const sr=(e.data&&e.data.sr)||32000;
  for(const nome of S.EFEITOS){const r=S.renderEfeito(nome,sr);self.postMessage({tipo:'efeito',nome,sr,L:r.L,R:r.R},[r.L.buffer,r.R.buffer]);}
  const t=S.renderTrilha(sr);self.postMessage({tipo:'trilha',sr,L:t.L,R:t.R,duracao:t.duracao},[t.L.buffer,t.R.buffer]);
 };
}
})();
