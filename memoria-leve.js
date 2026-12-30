/* Memória mais leve (site v133).
   As malhas guardavam a direção da luz (normal) e a cor de cada vértice em números de 4 bytes, duas vezes: na memória comum e
   na da placa de vídeo. Aqui elas passam para 1 byte por eixo (normal) e 1 ou 2 bytes por canal (cor): a posição não muda.
   - Antes do primeiro desenho (com a tela de carregamento na frente) tudo é compactado de uma vez, sem envio repetido.
   - O que nasce depois (minas, andares do castelo, vilas) é compactado aos poucos, só depois de ficar parado.
   - Cor: 1 byte quando o erro não aparece (sem tons muito escuros); senão 2 bytes.
   - Ficam de fora: terreno, água, bichos com formas (morph), o que muda durante o jogo e peças pequenas (são moldes de outras).
   window.arcanoCru(atributo) devolve a lista comum de números de qualquer atributo, compactado ou não: quem junta malhas usa isso.
   ?memoria=0 desliga (para comparar). window.arcanoMemoria.numeros mostra quanto foi poupado. */
(function(){
'use strict';
const T=window.THREE;
window.arcanoCru=a=>{if(!a)return null;if(!a.isInterleavedBufferAttribute&&!a.normalized)return a.array;const n=a.count,k=a.itemSize,r=new Float32Array(n*k);for(let i=0;i<n;i++){r[i*k]=a.getX(i);if(k>1)r[i*k+1]=a.getY(i);if(k>2)r[i*k+2]=a.getZ(i);if(k>3)r[i*k+3]=a.getW(i);}return r;};
if(!T)return;
const ligado=!/[?&]memoria=0/.test(location.search),FORA=/terreno|água|\bagua\b|\brio\b|lago\b|cachoeira|personagem|jogável|esfera/i,MIN=1200;
const troca=new WeakMap(),visto=new WeakMap(),S={malhas:0,poupadoMB:0,ms:0};let poupado=0;
const parado=a=>a&&!a.isInterleavedBufferAttribute&&!a.isInstancedBufferAttribute&&!a.normalized&&a.itemSize===3&&a.array instanceof Float32Array&&a.usage===T.StaticDrawUsage;
function normal(a){const n=a.count,s=a.array,d=new Int8Array(n*4);for(let i=0,j=0,k=0;i<n;i++,j+=3,k+=4){const x=s[j],y=s[j+1],z=s[j+2],l=Math.sqrt(x*x+y*y+z*z);if(!(l>.5&&l<1.5)){if(l>1e-6)return null;continue;}const f=127/l;d[k]=Math.round(x*f);d[k+1]=Math.round(y*f);d[k+2]=Math.round(z*f);}
 return new T.InterleavedBufferAttribute(new T.InterleavedBuffer(d,4),3,0,true);}
function cor(a){const s=a.array,m=a.count*3;let curto=true;for(let i=0;i<m;i++){const v=s[i];if(!(v>=0&&v<=1))return null;if(v>.002&&v<.12)curto=false;}
 const M=curto?255:65535,d=new (curto?Uint8Array:Uint16Array)(a.count*4);for(let i=0,j=0,k=0;i<a.count;i++,j+=3,k+=4){d[k]=Math.round(s[j]*M);d[k+1]=Math.round(s[j+1]*M);d[k+2]=Math.round(s[j+2]*M);}
 return new T.InterleavedBufferAttribute(new T.InterleavedBuffer(d,4),3,0,true);}
function serve(o){const g=o.geometry;if(!g||!o.isMesh||g.isInstancedBufferGeometry||Object.keys(g.morphAttributes||{}).length)return false;const p=g.attributes.position;if(!p||p.count<MIN||o.userData.semCompactar||g.userData.semCompactar)return false;
 for(const m of Array.isArray(o.material)?o.material:[o.material])if(!m||m.isShaderMaterial)return false;for(let q=o;q&&q.parent;q=q.parent)if(FORA.test(q.name||''))return false;return true;}
// novas[]: geometrias que já foram para a placa de vídeo soltam as listas antigas (dispose) e voltam no próximo desenho
function compacta(g,solta){let N=null,C=null;const at=g.attributes;
 for(const k of ['normal','color']){const a=at[k];if(!parado(a))continue;let b=troca.get(a);if(b===undefined){b=(k==='normal'?normal:cor)(a);troca.set(a,b);if(b)poupado+=a.array.byteLength-b.data.array.byteLength;}if(b){if(k==='normal')N=b;else C=b;}}
 if(!N&&!C)return false;if(solta)for(const q of solta)q.dispose();if(N)at.normal=N;if(C)at.color=C;S.malhas++;S.poupadoMB=Math.round(poupado/1e6);return true;}
const assina=g=>{const a=g.attributes;return [a.position.version,a.normal?a.normal.version:0,a.color?a.color.version:0,a.position.count].join();};
let feito=false;
// desenha já as texturas que estão em uso (texturas-anime.js só pinta quando alguém pede a imagem): nada de travadinha andando
function pinta(cena){cena.traverse(o=>{for(const m of Array.isArray(o.material)?o.material:[o.material])if(m)for(const k in m){const t=m[k];if(t&&t.isTexture)void t.image;}});}
function tudo(cena){pinta(cena);if(!ligado||feito)return;feito=true;const t=performance.now(),V=new Set();cena.traverse(o=>{if(!o.isMesh||V.has(o.geometry)||!serve(o))return;V.add(o.geometry);try{compacta(o.geometry,null);}catch(e){console.warn('[Memória]',e);}});S.ms=Math.round(performance.now()-t);ronda();}
// ronda: a cada 5 s olha o que nasceu depois; só mexe no que ficou igual por duas voltas
function ronda(){setInterval(()=>{const A=window.arcanoWaterV1226;if(document.hidden||!A||!A.scene)return;const donos=new Map(),fila=[];
  A.scene.traverse(o=>{const g=o.geometry;if(!o.isMesh||!g||!g.attributes||!g.attributes.position)return;const n=g.attributes.normal,c=g.attributes.color;for(const a of [n,c])if(parado(a)){let l=donos.get(a);if(!l)donos.set(a,l=new Set());l.add(g);}
   if(!(parado(n)||parado(c))||troca.get(n)===null&&(!c||troca.get(c)===null)||!serve(o))return;const s=assina(g);if(visto.get(g)===s)fila.push(g);else visto.set(g,s);});
  let i=0;const passo=()=>{const t=performance.now();while(i<fila.length&&performance.now()-t<4){const g=fila[i++],r=new Set([g]);for(const a of [g.attributes.normal,g.attributes.color])for(const q of donos.get(a)||[])r.add(q);const D=window.arcanoSimples&&window.arcanoSimples.dados&&window.arcanoSimples.dados.get((g.userData&&g.userData.longeDe)||g);if(D&&D.geo)for(const q of D.geo)if(q)r.add(q);
    try{const nn=g.attributes.normal,cc=g.attributes.color;if(compacta(g,r))for(const q of r){if(q.attributes.normal===nn)q.attributes.normal=g.attributes.normal;if(cc&&q.attributes.color===cc)q.attributes.color=g.attributes.color;}else visto.delete(g);}catch(e){console.warn('[Memória]',e);}}
   if(i<fila.length)requestAnimationFrame(passo);};passo();},5000);}
window.arcanoMemoria={ligado,tudo,get numeros(){return S;}};
})();
