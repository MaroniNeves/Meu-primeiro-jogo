/* Monta o áudio do prólogo (intro-manga.js):
   - voz: as 12 falas escolhidas (escolhe_falas.py), cada uma no seu lugar da linha do tempo, com o mesmo volume;
   - trilha: música original feita com os instrumentos de trilha-arcana.js + efeitos sonoros (estalo da fenda,
     estrondos, sinos das orbes, vento das páginas...), com a música abaixando sozinha quando a narradora fala.
   Também grava as durações/pausas das falas dentro de intro-manga.js (TEMPOS_PADRAO) e em assets/intro/tempos.json,
   para o desenho, a voz e a música ficarem sempre juntos.
   Uso: node monta_audio.js <pasta das falas escolhidas> [pasta de saída = assets/intro] [python com soundfile]
   Saída: voz.mp3 (24 kHz mono) e musica.mp3 (32 kHz estéreo). */
'use strict';
const fs=require('fs'),path=require('path'),{execFileSync}=require('child_process');
const RAIZ=path.resolve(__dirname,'../..');
const pastaFalas=path.resolve(process.argv[2]||'');
const saida=path.resolve(process.argv[3]||path.join(RAIZ,'assets/intro'));
const PY=process.argv[4]||'F:/Pojetos Claude/ferramentas-voz/venv/Scripts/python.exe';
fs.mkdirSync(saida,{recursive:true});

// ---------- WAV ----------
function leWav(arq){const b=fs.readFileSync(arq);if(b.toString('ascii',0,4)!=='RIFF')throw Error('não é WAV: '+arq);
 let p=12,fmt=null,dados=null;
 while(p+8<=b.length){const id=b.toString('ascii',p,p+4),n=b.readUInt32LE(p+4);
  if(id==='fmt ')fmt={tipo:b.readUInt16LE(p+8),canais:b.readUInt16LE(p+10),sr:b.readUInt32LE(p+12),bits:b.readUInt16LE(p+22)};
  else if(id==='data')dados=b.subarray(p+8,p+8+n);p+=8+n+(n&1);}
 const amostras=dados.length/(fmt.bits/8)/fmt.canais,out=new Float32Array(amostras);
 for(let i=0;i<amostras;i++){let s=0;for(let c=0;c<fmt.canais;c++){const o=(i*fmt.canais+c)*(fmt.bits/8);
   s+=fmt.tipo===3?dados.readFloatLE(o):fmt.bits===16?dados.readInt16LE(o)/32768:dados.readInt32LE(o)/2147483648;}out[i]=s/fmt.canais;}
 return{sr:fmt.sr,x:out};}
function gravaWav(arq,sr,canais){const n=canais[0].length,nc=canais.length,b=Buffer.alloc(44+n*nc*2);
 b.write('RIFF',0);b.writeUInt32LE(36+n*nc*2,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(nc,22);
 b.writeUInt32LE(sr,24);b.writeUInt32LE(sr*nc*2,28);b.writeUInt16LE(nc*2,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(n*nc*2,40);
 for(let i=0;i<n;i++)for(let c=0;c<nc;c++){const v=Math.max(-1,Math.min(1,canais[c][i]));b.writeInt16LE(Math.round(v*32767),44+(i*nc+c)*2);}
 fs.writeFileSync(arq,b);}

// ---------- 1) tempos das falas → intro-manga.js e tempos.json ----------
const T=JSON.parse(fs.readFileSync(path.join(pastaFalas,'tempos.json'),'utf8'));
const comp={falas:T.falas.map(f=>({d:f.d,pausas:f.pausas}))};
const arqJs=path.join(RAIZ,'intro-manga.js');let js=fs.readFileSync(arqJs,'utf8');
if(!/\/\*TEMPOS\*\/[\s\S]*?\/\*FIM\*\//.test(js))throw Error('intro-manga.js sem o bloco /*TEMPOS*/');
js=js.replace(/\/\*TEMPOS\*\/[\s\S]*?\/\*FIM\*\//,()=>'/*TEMPOS*/'+JSON.stringify(comp)+'/*FIM*/');fs.writeFileSync(arqJs,js);
fs.writeFileSync(path.join(saida,'tempos.json'),JSON.stringify(T,null,1));
const I=require(arqJs),cena=I.montaCena(comp),PG=cena.paginas,FL=cena.falas;
console.log('cena: %s s, %d páginas',cena.total.toFixed(2),PG.length);

// ---------- 2) voz ----------
const SRV=24000,NV=Math.ceil((cena.total+.5)*SRV),voz=new Float32Array(NV);
T.falas.forEach((f,k)=>{const w=leWav(path.join(pastaFalas,'fala_'+(k+1)+'.wav'));if(w.sr!==SRV)throw Error('fala '+(k+1)+' não está em 24 kHz');
 // volume igual em todas: RMS dos trechos com voz → -18 dBFS
 const H=Math.round(SRV*.02),rs=[];for(let i=0;i+H<=w.x.length;i+=H){let s=0;for(let j=0;j<H;j++)s+=w.x[i+j]**2;rs.push(Math.sqrt(s/H));}
 const mx=Math.max(...rs),ativos=rs.filter(r=>r>mx*.1),rms=Math.sqrt(ativos.reduce((a,r)=>a+r*r,0)/Math.max(1,ativos.length));
 const g=Math.pow(10,-18/20)/Math.max(1e-6,rms),i0=Math.round(FL[k].ini*SRV);
 for(let i=0;i<w.x.length&&i0+i<NV;i++)voz[i0+i]+=w.x[i]*g;
 console.log('fala %d: %s s em %s s (ganho %s dB)',k+1,(w.x.length/SRV).toFixed(2),FL[k].ini.toFixed(2),(20*Math.log10(g)).toFixed(1));});
for(let i=0;i<NV;i++){const v=voz[i];if(Math.abs(v)>.9)voz[i]=Math.sign(v)*(.9+.1*Math.tanh((Math.abs(v)-.9)/.1));}
// quanto a voz está falando (0..1), para abaixar a música. Sem "bombear": a música desce 0,35 s ANTES da voz começar,
// fica abaixada nas pausas de até 1,6 s (entre frases e entre falas da mesma página) e só volta devagar (1,2 s)
// quando a narradora para de verdade (virada de página). Antes ela subia e descia a cada vírgula.
const QV=Math.round(SRV*.01),NQ=Math.ceil(NV/QV),atv=new Float32Array(NQ);
{const lim=Math.pow(10,-36/20),fala=new Uint8Array(NQ);
 for(let q=0;q<NQ;q++){let s=0,n=0;for(let i=q*QV;i<Math.min(NV,(q+1)*QV);i++){s+=voz[i]**2;n++;}fala[q]=Math.sqrt(s/Math.max(1,n))>lim?1:0;}
 for(let q=0,ult=-1e9;q<NQ;q++)if(fala[q]){if(q-ult>1&&q-ult<=160)for(let j=ult+1;j<q;j++)fala[j]=1;ult=q;}
 const SOBE=35,DESCE=120;let e=0;
 for(let q=NQ-1,prox=1e9;q>=0;q--){if(fala[q])prox=q;atv[q]=fala[q]?1:Math.max(0,1-(prox-q)/SOBE);}   // antecipa a descida
 for(let q=0;q<NQ;q++){e=atv[q]>e?atv[q]:Math.max(atv[q],e-1/DESCE);atv[q]=e;}
 for(let q=0;q<NQ;q++)atv[q]=.5-.5*Math.cos(Math.PI*atv[q]);}                                           // curva suave nas pontas
const falando=t=>{const q=t*100;const i=Math.floor(q);if(i<0||i>=atv.length-1)return 0;return atv[i]+(atv[i+1]-atv[i])*(q-i);};

// ---------- 3) trilha ----------
const srcSynth=fs.readFileSync(path.join(RAIZ,'trilha-arcana.js'),'utf8').replace('return{renderTrilha,renderEfeito,EFEITOS,BPM,COMPASSOS};',
 'return{renderTrilha,renderEfeito,EFEITOS,BPM,COMPASSOS,harpa,celesta,sino,flauta,cordas,baixo,subida,freeverb,atraso,Bus,mixInto,rng,mtof};');
const mod={exports:{}};new Function('module',srcSynth)(mod);const S=mod.exports;if(!S.harpa)throw Error('não expus os instrumentos de trilha-arcana.js');
const SR=32000,TT=cena.total+1.2,N=Math.ceil(TT*SR),R=S.rng(20261212);
const seco=new S.Bus(N),eco=new S.Bus(N),dl=new S.Bus(N),fx=new S.Bus(N),fxEco=new S.Bus(N);
const at=t=>Math.round(t*SR);
const toca=(nota,t,g,ge,gd,pan)=>{const i=at(t);S.mixInto(seco,i,nota,g,pan||0);if(ge)S.mixInto(eco,i,nota,ge,pan||0);if(gd)S.mixInto(dl,i,nota,gd,pan||0);};
const som=(x,t,g,ge,pan)=>{const i=at(t);S.mixInto(fx,i,x,g,pan||0);if(ge)S.mixInto(fxEco,i,x,ge,pan||0);};
const BEAT=60/76,BAR=BEAT*4;
const hum=()=>(R()-.5)*.016;
// acordes (vozes do pad entre F3 e D5) e baixo
const AC={
 F:[[57,60,65,69],41],'C/E':[[55,60,64,67],40],Dm7:[[57,60,62,65],38],Bbmaj7:[[58,62,65,69],34],C:[[55,60,64,67],36],Dm:[[57,62,65,69],38],
 Dm9:[[53,57,62,64],38],Gm7:[[55,58,62,65],43],A7sus4:[[57,62,64,67],33],A:[[57,61,64,69],33],Gm:[[55,58,62,67],43],'F/A':[[57,60,65,69],33],
 Bb:[[58,62,65,70],34],Csus2:[[55,60,62,67],36],D:[[57,62,66,69],38],Gm6:[[55,58,62,64],43],Eb:[[58,63,67,70],39]};
function pad(nome,t,dur,vel,corte,ataque){const[vs]=AC[nome];for(const m of vs)toca(S.cordas(SR,m,vel,dur,ataque||1.1,1.6,corte||1500,.0022,R),t-.06,.42,.5,0,(m-64)/18);}
function grave(nome,t,dur,vel){toca(S.baixo(SR,AC[nome][1],vel,dur),t,.42,.08,0,0);}
function arpejo(nome,t,dur,passo,vel,ordem){const[vs]=AC[nome];const ns=[...new Set([...vs,...vs.map(m=>m+12)])].sort((a,b)=>a-b).filter(m=>m<=86);
 const o=ordem||[0,2,4,5,6,5,4,2];let k=0;for(let tt=t;tt<t+dur-.05;tt+=passo,k++){const m=ns[Math.min(ns.length-1,o[k%o.length])];
  toca(S.harpa(SR,m,vel*(k%2?.82:1)*(.9+R()*.2),2.6,R),tt+hum(),.46,.32,0,(m-64)/22);}}
function melodia(notas,t,inst,vel,pan){let tt=t;for(const[m,d]of notas){if(m){
  if(inst==='celesta')toca(S.celesta(SR,m,vel,2.4),tt+hum()*.5,.55,.5,.22,pan||-.15);
  else if(inst==='flauta')toca(S.flauta(SR,m,vel,d*BEAT*.97,R),tt+hum()*.5,.5,.42,.06,pan||-.12);
  else if(inst==='cordas'){toca(S.cordas(SR,m-12,vel,d*BEAT*.98,.16,.45,2400,.0045,R),tt,.62,.38,0,.1);toca(S.celesta(SR,m,vel*.45,2.2),tt+hum()*.5,.38,.5,.2,-.25);}}
  tt+=d*BEAT;}return tt;}
// ---------- efeitos sonoros (feitos aqui mesmo, sem arquivos) ----------
function normaliza(o,pico){let m=1e-9;for(let i=0;i<o.length;i++)m=Math.max(m,Math.abs(o[i]));const g=pico/m;for(let i=0;i<o.length;i++)o[i]*=g;return o;}
function boom(f0,f1,dur,vel){const n=Math.floor(dur*SR),o=new Float32Array(n);let ph=0;
 for(let i=0;i<n;i++){const t=i/SR,f=f1+(f0-f1)*Math.exp(-t*7);ph+=2*Math.PI*f/SR;const e=Math.min(1,t/.003)*Math.exp(-t*4/dur);o[i]=Math.tanh(Math.sin(ph)*1.8)*e;}
 return normaliza(o,vel);}
function estalo(dur,vel){const n=Math.floor(dur*SR),o=new Float32Array(n);let hp=0,ant=0;
 for(let i=0;i<Math.min(n,SR*.3);i++){const t=i/SR,x=R()*2-1;hp=.93*(hp+x-ant);ant=x;o[i]+=hp*Math.exp(-t/.03);}
 for(let k=0;k<70;k++){const t0=Math.pow(R(),1.7)*dur*.85,i0=Math.floor(t0*SR),a=(.2+.8*R())*Math.exp(-t0*2),L=Math.floor(SR*(.002+.012*R()));let lp=0;
  for(let j=0;j<L&&i0+j<n;j++){lp+=.45*((R()*2-1)-lp);o[i0+j]+=lp*a*1.6*(1-j/L);}}
 return normaliza(o,vel);}
function ronco(dur,vel,corte,sobe){const n=Math.floor(dur*SR),o=new Float32Array(n);let b=0,l1=0,l2=0,am=.6,alvo=.6;
 for(let i=0;i<n;i++){const t=i/SR,u=t/dur,fc=(corte||140)*(sobe?(.6+.8*u):1),k=1-Math.exp(-2*Math.PI*fc/SR);b=(b+.03*(R()*2-1))*.997;l1+=k*(b-l1);l2+=k*(l1-l2);
  if(i%900===0)alvo=.45+.55*R();am+=(alvo-am)*.0012;o[i]=l2*am*Math.min(1,t/.12)*Math.pow(Math.max(0,1-u),1.2);}
 return normaliza(o,vel);}
function sopro(dur,vel,f0,f1,q){const n=Math.floor(dur*SR),o=new Float32Array(n);let lo=0,ba=0;
 for(let i=0;i<n;i++){const u=i/n,fc=f0*Math.pow(f1/f0,u),F=2*Math.sin(Math.PI*Math.min(fc,SR*.2)/SR),x=R()*2-1;lo+=F*ba;const hi=x-lo-(q||.6)*ba;ba+=F*hi;o[i]=ba*Math.pow(Math.sin(Math.PI*u),1.6);}
 return normaliza(o,vel);}
function rosnado(dur,vel){const n=Math.floor(dur*SR),o=new Float32Array(n);let ph=0,l1=0,l2=0;
 for(let i=0;i<n;i++){const t=i/SR,u=t/dur,f=48+10*Math.sin(t*2.3)+6*Math.sin(t*7.1);ph+=f/SR;const saw=2*(ph%1)-1,k=.02;l1+=k*(saw+.6*(R()*2-1)-l1);l2+=k*(l1-l2);
  o[i]=l2*(.65+.35*Math.sin(t*2*Math.PI*9))*Math.min(1,t/.3)*Math.pow(Math.max(0,1-u),.8);}
 return normaliza(o,vel);}
function brilhos(t,qtd,vel,alto,espalha){const ps=alto||[86,88,91,93,95,98,100];for(let k=0;k<qtd;k++)som(S.sino(SR,ps[Math.floor(R()*ps.length)],vel*(.6+.4*R()),1.6),t+R()*(espalha||.3),.3,.6,R()*1.6-.8);}
// ---------- eventos da cena ----------
const efeitoDe=(pi,qid,tipo)=>{const q=PG[pi].quadros.find(q=>q.id===qid);return q&&q.efeitos.find(e=>e.tipo===tipo);};
const camadaDe=(pi,id)=>{for(const q of PG[pi].quadros)for(const c of q.camadas)if(c.id===id)return c;return null;};
const sfxT=(pi,txt)=>{const s=PG[pi].sfx.find(s=>s.txt===txt);return s?s.t:null;};
const P=PG.map(p=>({ini:p.ini,fim:p.fim}));

// virada de página: vento de papel
for(let i=0;i<P.length-1;i++)som(sopro(I.TURN+.25,.55,700,2600,.9),P[i].fim-.05,.5,.25,.3);

// ===== 1 · o mundo era uma terra só (Fá maior, harpa e flauta) =====
{const t0=.5,nc=Math.max(2,Math.min(4,Math.floor((P[0].fim-t0-2.2)/BAR)));   // quantos compassos cabem antes da virada
 const ch=[['F','Bbmaj7'],['F','Dm7','Bbmaj7'],['F','C/E','Dm7','Bbmaj7']][nc-2];
 ch.forEach((c,k)=>{const t=t0+k*BAR;pad(c,t,BAR+.2,.36,1300);grave(c,t,BAR-.1,.4);arpejo(c,t,BAR,BEAT/2,.48);});
 const tf=t0+nc*BAR,tF=tf+BEAT*2;pad('C',tf,1.2,.3,1300);arpejo('C',tf,1.0,BEAT/2,.4);pad('F',tF,Math.max(1.2,P[0].fim-tF+1),.3,1200);grave('F',tF,Math.max(.8,P[0].fim-tF),.35);
 // motivo de flauta só onde a narradora não fala (antes e depois da fala 1)
 melodia([[69,.5],[72,.5],[77,1]],t0+.05,'flauta',.42);
 melodia([[77,1],[76,.5],[74,.5],[72,1.5]],FL[0].fim+.1,'flauta',.4);
 // brilhos de sino bem leves sob a fala
 for(let k=0;k<nc;k++)toca(S.sino(SR,[84,86,89,91][k],.25,2),t0+BAR*(k+.5)+hum(),.12,.6,.3,R()*1.4-.7);}

// ===== 2 · a noite sem estrelas e a fenda =====
{const p=P[1],tC=sfxT(1,'CRAAAC!')||(p.ini+4.4);
 pad('Dm',p.ini,tC-p.ini+.1,.26,700,1.6);toca(S.baixo(SR,38,.45,tC-p.ini),p.ini,.4,.06,0,0);
 [[81,1.0],[86,2.4],[77,3.6]].forEach(([m,dt])=>{if(p.ini+dt<tC-.3)toca(S.celesta(SR,m,.32,3),p.ini+dt,.3,.7,.3,R()-.5);});
 toca(S.subida(SR,2.2,R),tC-2.2,.22,.4,0,0);   // tensão subindo até o estalo
 // o estalo: CRAAAC! + estrondo + ronco que fica
 som(estalo(1.6,.95),tC,.9,.35,.1);som(boom(95,30,2.6,1),tC,.95,.3,0);som(ronco(5.5,.8,120),tC+.05,.7,.2,0);
 // depois: acorde escuro e dissonante (cordas graves Ré + Mi bemol) e um fio agudo
 for(const m of[38,39,45])toca(S.cordas(SR,m,.6,p.fim-tC+.4,.4,2.2,520,.004,R),tC+.05,.5,.35,0,(m-40)/20);
 toca(S.cordas(SR,86,.16,p.fim-tC-1,2.5,2,3200,.006,R),tC+1.2,.25,.6,0,.4);toca(S.cordas(SR,87,.12,p.fim-tC-1.5,2.5,2,3200,.006,R),tC+1.8,.2,.6,0,-.4);
 // a névoa roxa (fala 3): vento e sininhos estranhos
 const f3=FL[2];som(sopro(f3.fim-f3.ini+2,.4,180,700,1.2),f3.ini-.6,.45,.4,-.2);
 for(let tt=f3.ini+.2;tt<p.fim;tt+=.85+R()*.5)toca(S.sino(SR,[85,88,91,94,97][Math.floor(R()*5)],.22,2.2),tt,.14,.75,.3,R()*1.6-.8);}

// ===== 3 · o colapso: pulso grave, estrondo da cidade, criaturas =====
{const p=P[2],tB=sfxT(2,'BRRUUUM!')||(p.ini+4.3),c3=camadaDe(2,'3c-1'),tCr=c3&&c3.mov?c3.mov[0][0]:p.ini+7;
 const seq=['Dm','Bb','Gm','A'],dur=(p.fim-p.ini+.9)/4;
 seq.forEach((c,k)=>{const t=p.ini+k*dur;pad(c,t,dur+.15,.4+.06*k,900+250*k,.8);grave(c,t,dur-.1,.55);});
 // tambor grave (boom curto) marcando o tempo, mais forte perto do fim
 for(let t=p.ini+.2,k=0;t<p.fim+.5;t+=BEAT,k++)som(boom(70,44,.9,.32+.18*Math.min(1,(t-p.ini)/(p.fim-p.ini))*(k%4===0?1.4:1)),t,.55,.06,0);
 som(ronco(3.4,.9,150),tB-.15,.75,.25,.2);som(boom(80,32,2.2,1),tB-.15,.9,.25,0);som(estalo(1.2,.5),tB,.45,.3,.3);
 som(rosnado(3.2,.8),tCr+.2,.55,.3,.35);som(rosnado(2.6,.7),tCr+1.3,.45,.3,-.1);}

// ===== 4 · o mago e as nove orbes =====
{const p=P[3],eo=efeitoDe(3,'4c','orbes'),ta=eo?eo.acende:p.ini+8.3,passo=eo?eo.passo:.42;
 pad('Bbmaj7',p.ini,3.4,.34,1400);pad('F/A',p.ini+3.3,3.4,.34,1400);pad('Gm7',p.ini+6.6,ta-p.ini-6.6+.2,.36,1500);
 grave('Bbmaj7',p.ini,3.3,.4);grave('F/A',p.ini+3.3,3.3,.4);grave('Gm7',p.ini+6.6,ta-p.ini-6.6,.4);
 arpejo('Bbmaj7',p.ini,3.3,BEAT,.4);arpejo('F/A',p.ini+3.3,3.3,BEAT,.4);arpejo('Gm7',p.ini+6.6,ta-p.ini-6.6,BEAT,.4);
 melodia([[69,1],[74,1],[76,1],[77,1]],p.ini+.05,'celesta',.5);   // o motivo do tema do menu, que volta na página 6
 // uma a uma, as orbes acendem: sino + celesta subindo (pentatônica de Ré menor), da esquerda para a direita
 const notas=[74,77,79,81,84,86,89,91,93];
 notas.forEach((m,i)=>{const t=ta+i*passo,pan=-.8+1.6*i/8;toca(S.sino(SR,m,.42,2.6),t,.32,.6,.25,pan);toca(S.celesta(SR,m,.5,2.4),t+.005,.42,.5,.2,pan);});
 const tf=ta+9*passo;pad('A7sus4',ta,tf-ta+.3,.4,1800);grave('A7sus4',ta,tf-ta,.45);
 pad('Dm9',tf,p.fim-tf+1,.46,2100,.6);grave('Dm9',tf,p.fim-tf+.8,.5);arpejo('Dm9',tf,p.fim-tf+.6,BEAT/2,.45);
 brilhos(tf,6,.3,null,.8);}

// ===== 5 · o poder das orbes: a terra sobe =====
{const p=P[4],tR=sfxT(4,'RRRUUUM!')||(p.ini+2.5),er=efeitoDe(4,'5a','orbes'),tRaio=er&&er.raios?er.raios.t0:tR-.35,c5=camadaDe(4,'5c-1'),tI=c5&&c5.mov?c5.mov[0][0]:p.ini+6.4;
 pad('Bb',p.ini,tR-p.ini+.2,.42,1600);grave('Bb',p.ini,tR-p.ini,.5);arpejo('Bb',p.ini,tR-p.ini,BEAT/2,.5);
 toca(S.subida(SR,tRaio-p.ini+.1,R),p.ini,.16,.4,0,0);
 // raios das orbes + RRRUUUM
 som(sopro(1.4,.6,300,5000,.4),tRaio,.5,.5,0);brilhos(tRaio,8,.35,null,.5);
 som(ronco(4.2,1,110,true),tR-.1,.8,.25,0);som(boom(85,30,2.6,1),tR-.1,.9,.3,0);
 pad('Dm',tR,3.2,.6,2600,.3);grave('Dm',tR,3.1,.65);
 for(let k=0;k<14;k++)som(boom(66,46,.5,.25+.02*k),tR+.25+k*.19,.45,.05,0);   // rufar
 pad('Bb',tR+3.1,tI-tR-3.1+.2,.5,2200,.5);pad('C',tI,(p.fim-tI)/2+.2,.55,2500,.5);pad('Gm',tI+(p.fim-tI)/2,(p.fim-tI)/2+.3,.6,2800,.4);
 grave('Bb',tR+3.1,tI-tR-3.1,.55);grave('C',tI,(p.fim-tI)/2,.6);grave('Gm',tI+(p.fim-tI)/2,(p.fim-tI)/2,.6);
 // harpa subindo com as ilhas
 const sobe=[50,53,57,60,62,65,69,72,74,77,81,84,86,89];sobe.forEach((m,k)=>toca(S.harpa(SR,m,.62,2.4,R),tI+k*.11,.45,.35,.1,-.6+1.2*k/13));
 arpejo('C',tI+1.6,(p.fim-tI)/2-1.6,BEAT/2,.52);arpejo('Gm',tI+(p.fim-tI)/2,(p.fim-tI)/2,BEAT/2,.55);
 pad('A',p.fim,P[5].ini-p.fim+.3,.62,3000,.3);grave('A',p.fim,P[5].ini-p.fim,.6);
 toca(S.subida(SR,P[5].ini-tI-.4,R),tI+.4,.2,.45,0,0);}

// ===== 6 · acima das nuvens: o tema do menu ("Acima das Nuvens") =====
{const p=P[5],t0=p.ini;
 // chegada: acorde cheio + harpa
 pad('Dm9',t0,BAR+.2,.55,2400,.25);grave('Dm9',t0,BAR,.6);arpejo('Dm9',t0,BAR,BEAT/2,.55,[0,2,4,6,7,6,4,2]);
 [62,65,69,74,76,81,86].forEach((m,k)=>toca(S.harpa(SR,m,.7,2.6,R),t0+k*.05,.5,.4,0,(m-74)/16));brilhos(t0+.1,5,.35);
 const M={5:[[69,1],[74,1],[76,1],[77,1]],6:[[79,1.5],[77,.5],[74,2]],7:[[72,1],[77,1],[81,1],[79,.5],[77,.5]],8:[[76,1.5],[74,.5],[72,2]]};
 const CH={5:'Dm',6:'Bb',7:'F',8:'C'};
 let t=t0+BAR;for(const b of[5,6,7,8]){const c=CH[b],d=Math.min(BAR,P[6].ini-t);if(d<BAR*.5)break;
  pad(c,t,d+.15,.5,2000);grave(c,t,d-.05,.6);arpejo(c,t,d,BEAT/2,.5,[0,2,4,6,7,6,4,2]);melodia(M[b],t,'cordas',.62);t+=BAR;}
 if(t<P[6].ini-.3){pad('Dm',t,P[6].ini-t+.5,.46,1800);grave('Dm',t,P[6].ini-t+.3,.5);arpejo('Dm',t,P[6].ini-t,BEAT/2,.42);}
 // "ao seu redor, outras seis": cada ilha que brilha ganha um sino
 const q6=PG[5].quadros[0];q6.efeitos.filter(e=>e.tipo==='brilho'&&e.sobe).forEach((e,k)=>toca(S.sino(SR,[81,84,86,88,91,93][k%6],.34,2.2),e.t0,.26,.6,.25,-.7+1.4*k/5));}

// ===== 7 · seis mundos: um tema curtinho para cada bioma, na hora em que a narradora fala dele =====
{const p=P[6],LG=PG[6].legendas,tl=(pal,d)=>{const l=LG.find(l=>l.txt.includes(pal));return l?l.t0:d;};
 const tDe=tl('deserto',p.ini+3.5),tPa=tl('pântano',tDe+2.7),tVu=tl('vulcão',tPa+2.6),tAr=tl('ilhotas',tVu+2.6),tFl=tl('floresta',tAr+2.6),tRu=tl('ruínas',tFl+2.5),tFe=tl('fendas',tRu+3.3);
 // abertura ("Cada uma guarda um mundo próprio")
 pad('Dm9',p.ini-.3,tDe-p.ini+.5,.4,1700,.8);grave('Dm9',p.ini-.3,tDe-p.ini+.3,.45);arpejo('Dm9',p.ini,tDe-p.ini,BEAT/2,.42);
 melodia([[69,1],[74,1],[76,2]],p.ini+.2,'celesta',.42);
 // deserto: Ré frígio dominante (Ré, Mi bemol, Fá sustenido) na flauta, com tambor de mão
 {const d=tPa-tDe;pad('D',tDe,d*.5+.2,.42,1900,.4);pad('Eb',tDe+d*.5,d*.5+.3,.4,1900,.4);grave('D',tDe,d*.5,.5);grave('Eb',tDe+d*.5,d*.5,.48);
  melodia([[74,.25],[75,.25],[78,.5],[79,.5],[78,.5],[75,.5],[74,1]],tDe+.05,'flauta',.5,-.2);
  for(let k=0;k<Math.floor(d/(BEAT/2));k++)som(boom(k%4===0?140:190,90,.3,k%4===0?.42:.24),tDe+k*BEAT/2,.4,.08,.25);
  som(sopro(d+.4,.2,1800,4200,.8),tDe-.2,.18,.3,.5);}
 // pântano: Sol menor grave, névoa (vento baixo) e gotas
 {const d=tVu-tPa;pad('Gm',tPa,d+.3,.4,700,1.2);grave('Gm',tPa,d,.45);som(sopro(d+.8,.35,160,480,1.4),tPa-.2,.4,.4,-.3);
  melodia([[62,1],[63,1],[62,1.2]],tPa+.15,'cordas',.4);
  for(let k=0;k<5;k++)toca(S.sino(SR,[91,94,96,98][Math.floor(R()*4)],.16,1.2),tPa+.3+k*d/5+R()*.2,.12,.7,.35,R()*1.6-.8);}
 // vulcão: estrondo, ronco e lava estalando, acorde grave e dissonante
 {const d=tAr-tVu;som(boom(62,26,2.6,1),tVu,.85,.3,0);som(ronco(d+1.2,.8,120),tVu+.05,.6,.2,.1);som(estalo(1.2,.4),tVu+.4,.35,.35,.4);
  for(const m of[38,39,45])toca(S.cordas(SR,m,.55,d+.3,.3,1.4,600,.004,R),tVu,.45,.3,0,(m-40)/20);
  toca(S.baixo(SR,26,.6,d),tVu,.45,.05,0,0);}
 // arquipélago: Fá maior claro, harpa rápida como ondas e sinos
 {const d=tFl-tAr;pad('F',tAr,d*.5+.2,.42,2600,.3);pad('C',tAr+d*.5,d*.5+.3,.42,2600,.3);grave('F',tAr,d*.5,.48);grave('C',tAr+d*.5,d*.5,.48);
  arpejo('F',tAr,d*.5,BEAT/4,.42,[0,1,2,3,4,5,6,5,4,3,2,1]);arpejo('C',tAr+d*.5,d*.5,BEAT/4,.42,[0,1,2,3,4,5,6,5,4,3,2,1]);
  melodia([[81,.5],[84,.5],[86,1],[84,.5],[81,.5]],tAr+.1,'celesta',.42,.3);}
 // floresta: Si bemol → Fá, flauta imitando passarinho e harpa
 {const d=tRu-tFl;pad('Bb',tFl,d*.5+.2,.42,2000,.4);pad('F',tFl+d*.5,d*.5+.3,.42,2000,.4);grave('Bb',tFl,d*.5,.48);grave('F',tFl+d*.5,d*.5,.48);
  arpejo('Bb',tFl,d*.5,BEAT/2,.44);arpejo('F',tFl+d*.5,d*.5,BEAT/2,.44);
  melodia([[86,.25],[88,.25],[86,.25],[88,.25],[91,1],[0,.5],[89,.25],[91,.25],[93,1]],tFl+.05,'flauta',.36,.35);}
 // ruínas: celesta melancólica com eco, Sol menor com sexta
 {const d=tFe-tRu;pad('Gm6',tRu,d+.3,.36,1300,.9);grave('Gm6',tRu,d,.4);
  melodia([[74,1],[72,1],[69,1.5],[70,.5],[69,1]],tRu+.1,'celesta',.46,-.2);}
 // "lá embaixo, as fendas ainda pulsam": cai para o grave e pulsa junto com o brilho roxo
 {const fimF=P[7].ini;pad('Gm6',tFe-.2,fimF-tFe+.6,.42,800,.5);toca(S.baixo(SR,31,.6,fimF-tFe),tFe-.2,.45,.08,0,0);
  for(let tt=tFe+.2;tt<p.fim+.4;tt+=1/.45){som(boom(55,38,1.4,.5),tt,.6,.15,0);toca(S.cordas(SR,87,.1,1.2,.5,.8,2600,.006,R),tt+.1,.15,.55,0,R()-.5);}
  som(estalo(1.4,.25),tFe+.6,.25,.4,-.4);som(ronco(3,.35,100),tFe+.3,.3,.2,0);}}

// ===== 8 · quando o mago se foi: as orbes apagam e o poder se espalha como sementes de luz =====
{const p=P[7],eo=efeitoDe(7,'8a','orbes'),tA=eo&&eo.apaga!=null?eo.apaga:p.ini+2.8,q8b=PG[7].quadros.find(q=>q.id==='8b'),tB=q8b?Math.max(q8b.aparece,tA+.6):tA+.8;
 const gl=(PG[7].quadros.find(q=>q.id==='8c')||{efeitos:[]}).efeitos.filter(e=>e.tipo==='brilho').map(e=>e.t0),tC=gl.length?gl[0]:p.fim-3;
 // começo: as orbes ainda acesas sobre o mago
 pad('Dm9',p.ini-.2,tA-p.ini+.6,.4,1700,.8);grave('Dm9',p.ini-.2,tA-p.ini+.4,.44);arpejo('Dm9',p.ini,tA-p.ini,BEAT/2,.4);
 melodia([[81,1],[79,.5],[77,.5],[74,1.5]],p.ini+.3,'flauta',.4);
 // o mago se vai: as orbes apagam uma a uma (sinos descendo) e a luz sobe num sopro
 [93,91,89,86,84,81,79,77,74].forEach((m,i)=>toca(S.sino(SR,m,.3,2.4),tA+i*.12,.22,.6,.3,-.8+1.6*i/8));
 som(sopro(2.4,.5,400,4200,.6),tA-.1,.4,.45,0);toca(S.subida(SR,1.8,R),tA-.4,.16,.45,0,0);
 pad('Gm7',tA,tB-tA+.4,.42,1600,.5);grave('Gm7',tA,tB-tA+.2,.45);
 // sementes de luz caindo pelo mundo: Si bemol com sétima, chuva de sininhos
 pad('Bbmaj7',tB,tC-tB+.3,.46,2200,.5);grave('Bbmaj7',tB,tC-tB,.5);arpejo('Bbmaj7',tB,tC-tB,BEAT/2,.46,[0,2,4,6,7,6,4,2]);
 for(let tt=tB+.2;tt<tC-.15;tt+=.3+R()*.28)toca(S.sino(SR,[86,89,91,93,96,98][Math.floor(R()*6)],.2+R()*.1,1.8),tt,.15,.65,.3,R()*1.6-.8);
 melodia([[77,1],[81,1],[84,2]],tB+.2,'cordas',.5);
 // nasceu nas pessoas: Fá maior quente, uma nota para cada luz (fogo, água, natureza)
 const tF=P[8].ini+.4;pad('F',tC,tF-tC,.46,2000,.4);grave('F',tC,tF-tC-.2,.5);arpejo('F',tC+.2,tF-tC-.4,BEAT/2,.44);
 gl.forEach((t,k)=>{const m=[72,76,79][k%3];toca(S.celesta(SR,m+12,.5,2.6),t,.42,.5,.2,-.6+.6*k);toca(S.harpa(SR,m,.55,2.6,R),t+.01,.4,.4,0,-.6+.6*k);});}

// ===== 9 · só você: as orbes do antigo mago escolhem a heroína =====
{const p=P[8],eo=efeitoDe(8,'9b','orbes'),ta=eo?eo.acende:p.ini+7.5,passo=eo?eo.passo:.2,q9b=PG[8].quadros.find(q=>q.id==='9b'),tH=q9b?q9b.aparece:ta-2.5;
 // o santuário: Ré menor com nona bem baixinho, as orbes dormindo (celesta com eco)
 pad('Dm9',p.ini-.2,tH-p.ini+.5,.36,1200,1.4);grave('Dm9',p.ini-.2,tH-p.ini+.3,.38);
 melodia([[69,1],[74,1],[76,1],[77,2]],p.ini+.5,'celesta',.4);
 for(let k=0;k<4;k++)toca(S.sino(SR,[81,84,86,89][k],.16,2.4),p.ini+1.4+k*1.2,.1,.7,.3,R()-.5);
 // "só uma pessoa": a heroína aparece — Si bemol e a música começa a subir
 pad('Bbmaj7',tH,ta-tH+.3,.42,1700,.7);grave('Bbmaj7',tH,ta-tH,.44);arpejo('Bbmaj7',tH,ta-tH,BEAT/2,.42);toca(S.subida(SR,ta-tH+.4,R),tH,.18,.45,0,0);
 // "elas escolheram você": as nove orbes nascem em volta dela, uma a uma (sino + celesta subindo)
 const tC=ta+9*passo,a0=eo&&eo.arco?eo.arco.a0:2.97,a1=eo&&eo.arco?eo.arco.a1:a0+2*Math.PI*8/9;
 pad('A7sus4',ta,tC-ta+.3,.46,2000,.3);grave('A7sus4',ta,tC-ta,.48);
 [74,77,79,81,84,86,89,91,93].forEach((m,i)=>{const t=ta+i*passo,pan=.8*Math.cos(a0+(a1-a0)*i/8);toca(S.sino(SR,m,.42,2.6),t,.32,.6,.25,pan);toca(S.celesta(SR,m,.5,2.4),t+.005,.42,.5,.2,pan);});
 // a luz: Ré maior, harpa subindo, brilhos — e some no branco do fim
 const fim=cena.total-tC;pad('D',tC,fim+.4,.5,2600,.15);toca(S.baixo(SR,38,.55,fim),tC,.42,.1,0,0);
 [62,66,69,74,78,81,86,90,93].forEach((m,k)=>toca(S.harpa(SR,m,.66,3.2,R),tC+k*.06,.48,.42,.1,(m-76)/18));
 brilhos(tC,9,.42,[86,90,93,98,102],.6);[86,90,93].forEach((m,k)=>toca(S.celesta(SR,m,.5,3),tC+.5+k*.18,.4,.55,.25,(k-1)*.4));
 melodia([[78,1],[81,1],[86,2]],tC+1.2,'cordas',.55);}

// ---------- mixagem ----------
{const[dL,dR]=S.atraso(dl.L,dl.R,SR,BEAT*.75,.35,3500);for(let i=0;i<N;i++){eco.L[i]+=dL[i]*.55;eco.R[i]+=dR[i]*.55;seco.L[i]+=dL[i]*.3;seco.R[i]+=dR[i]*.3;}
 const[eL,eR]=S.freeverb(eco.L,eco.R,SR,.86,.32,1);for(let i=0;i<N;i++){seco.L[i]+=eL[i]*.55;seco.R[i]+=eR[i]*.55;}
 const[xL,xR]=S.freeverb(fxEco.L,fxEco.R,SR,.8,.4,1);for(let i=0;i<N;i++){fx.L[i]+=xL[i]*.5;fx.R[i]+=xR[i]*.5;}}
// tira o DC, ajusta o volume (RMS -22 dBFS) e abaixa a música quando a narradora fala
function semDC(L){let x1=0,y1=0;const a=Math.exp(-2*Math.PI*25/SR);for(let i=0;i<L.length;i++){const x=L[i],y=x-x1+a*y1;x1=x;y1=y;L[i]=y;}}
for(const c of[seco.L,seco.R,fx.L,fx.R])semDC(c);
const rmsDe=(A,B)=>{let s=0;for(let i=0;i<A.length;i++)s+=A[i]*A[i]+B[i]*B[i];return Math.sqrt(s/(2*A.length));};
const gM=Math.pow(10,-22/20)/rmsDe(seco.L,seco.R);
let pf=1e-9;for(let i=0;i<N;i++)pf=Math.max(pf,Math.abs(fx.L[i]),Math.abs(fx.R[i]));const gF=.8/pf;
const L=new Float32Array(N),Rr=new Float32Array(N);
for(let i=0;i<N;i++){const t=i/SR,v=falando(t),fade=Math.min(1,t/.4)*Math.min(1,Math.max(0,(TT-t)/1.2));
 const gm=gM*(1-.6*v)*fade,gf=gF*(1-.45*v)*fade;let l=seco.L[i]*gm+fx.L[i]*gf,r=seco.R[i]*gm+fx.R[i]*gf;
 // limitador suave
 l=Math.abs(l)>.85?Math.sign(l)*(.85+.15*Math.tanh((Math.abs(l)-.85)/.15)):l;r=Math.abs(r)>.85?Math.sign(r)*(.85+.15*Math.tanh((Math.abs(r)-.85)/.15)):r;L[i]=l;Rr[i]=r;}
console.log('trilha: %s s, RMS %s dBFS',(N/SR).toFixed(2),(20*Math.log10(rmsDe(L,Rr))).toFixed(1));

// ---------- gravação ----------
const wv=path.join(saida,'voz.wav'),wm=path.join(saida,'musica.wav');
gravaWav(wv,SRV,[voz]);gravaWav(wm,SR,[L,Rr]);
for(const[w,m,q]of[[wv,'voz.mp3',.45],[wm,'musica.mp3',.55]]){
 const out=execFileSync(PY,['-I',path.join(__dirname,'codifica_mp3.py'),w,path.join(saida,m),String(q)],{encoding:'utf8'});process.stdout.write(out);
 console.log('  %s: %s KB',m,(fs.statSync(path.join(saida,m)).size/1024).toFixed(0));}
if(!process.env.MANTEM_WAV){fs.unlinkSync(wv);fs.unlinkSync(wm);}
