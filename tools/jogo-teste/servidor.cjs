// Abre o jogo num Chrome sem janela e aceita comandos em http://127.0.0.1:7788 (usado por jogo.sh).
const http=require('http'),fs=require('fs'),path=require('path');
const CACHE=process.env.ATELIE_CACHE,E=process.env,RAIZ=path.resolve(E.RAIZ||path.join(__dirname,'../..')),NM=path.join(CACHE,'node_modules');
const {chromium}=require(path.join(NM,'playwright-core'));
const TIPO={'.html':'text/html','.js':'text/javascript','.json':'application/json','.css':'text/css','.wasm':'application/wasm','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml'};
(async()=>{
 const site=http.createServer((q,r)=>{const p=path.join(RAIZ,decodeURIComponent(q.url.split('?')[0]));if(!p.startsWith(RAIZ)){r.writeHead(403);return r.end();}
  fs.readFile(p.endsWith('/')||p===RAIZ?path.join(p,'index.html'):p,(e,d)=>{if(e){r.writeHead(404);return r.end();}
   // sem placa de vídeo, a grama completa trava o teste: só aqui ela é reduzida
   if(!E.GRAMA&&p.endsWith('ecossistema-v1232.js'))d=Buffer.from(d.toString().replace(/const grassBudgets=mobileDevice\?[^;]+;/,'const grassBudgets={high:12000,balanced:12000,low:12000};'));
   r.writeHead(200,{'content-type':TIPO[path.extname(p)]||'application/octet-stream'});r.end(d);});});
 await new Promise(r=>site.listen(0,'127.0.0.1',r));
 const b=await chromium.launch({executablePath:process.env.CHROME,headless:true,args:['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']});
 const c=await b.newContext({viewport:{width:+E.LARGURA||800,height:+E.ALTURA||380},deviceScaleFactor:+E.ESCALA||1,hasTouch:true,userAgent:'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Mobile Safari/537.36'});
 const p=await c.newPage(),erros=[];p.setDefaultTimeout(500000);
 p.on('pageerror',e=>erros.push('ERRO '+e.message));p.on('crash',()=>erros.push('A PÁGINA CAIU (falta de memória?)'));p.on('console',e=>{if(e.type()==='error')erros.push(e.text().slice(0,200));});
 // relógio que pode ser parado: __relogio(true) congela o tempo do jogo e __passo(ms) avança (para filmar quadro a quadro)
 await p.addInitScript(()=>{const real=performance.now.bind(performance),raf=window.requestAnimationFrame.bind(window),d0=Date.now()-real(),RD=Date;let v=null,dif=0;
  const agora=()=>v!==null?v:real()-dif;performance.now=agora;Date.now=()=>d0+agora();
  window.requestAnimationFrame=f=>raf(()=>f(agora()));
  window.__relogio=para=>{if(para)v=agora();else if(v!==null){dif=real()-v;v=null;}};window.__passo=ms=>{v+=ms;};});
 await p.route(u=>u.hostname!=='127.0.0.1',r=>{const u=r.request().url();let f=null;const m=u.match(/npm\/(three|fflate)@[\d.]+\/([^?]+)/);
  if(m)f=path.join(NM,m[1],m[2]);else if(/Xbot\.glb/.test(u))f=path.join(CACHE,'Xbot.glb');
  return f&&fs.existsSync(f)?r.fulfill({path:f,contentType:f.endsWith('.js')?'text/javascript':'application/octet-stream',headers:{'access-control-allow-origin':'*'}}):r.abort();});
 await p.goto(`http://127.0.0.1:${site.address().port}/index.html`,{waitUntil:'commit',timeout:60000});
 http.createServer((q,r)=>{let t='';q.on('data',d=>t+=d).on('end',async()=>{try{
  if(q.url==='/fechar'){setTimeout(()=>process.exit(0),8000);await b.close().catch(()=>{});r.end('fechado\n',()=>process.exit(0));return;}
  if(q.url==='/filme'){const f=JSON.parse(t);fs.mkdirSync(f.pasta,{recursive:true});
   await p.evaluate(f=>{const A=arcanoWaterV1226,G=A.getGrassPlayer(),n=window.arcanoFirstPerson,R=window.arcanoAnimeResolution;R.state.mode=String(f.nitidez||1);R.apply();
    window.__fim=[Object.getOwnPropertyDescriptor(n,'active'),n.apply];window.__cam=[...f.de];
    Object.defineProperty(n,'active',{configurable:true,get:()=>true});n.apply=k=>{const c=window.__cam;k.position.set(c[0],c[1],c[2]);k.lookAt(c[3],c[4],c[5]);};
    G.root.visible=false;window.arcanoSetHour(f.hora);if(window.arcanoClima)arcanoClima.parar();},f);
   await p.evaluate(async f=>{const G=arcanoWaterV1226.getGrassPlayer(),q=()=>new Promise(r=>requestAnimationFrame(r)),t=performance.now();while(performance.now()-t<(f.espera||6000)){G.position.x=(f.pe||f.de)[0];G.position.z=(f.pe||f.de)[f.pe?1:2];await q();}__relogio(true);},f);
   for(let i=f.inicio||0;i<f.quadros;i++){const u=await p.evaluate(async([f,i])=>{const G=arcanoWaterV1226.getGrassPlayer(),q=()=>new Promise(r=>requestAnimationFrame(r)),a=f.quadros<2?0:i/(f.quadros-1),e=f.suave?a*a*(3-2*a):a;
     window.__cam=f.de.map((v,k)=>v+(f.ate[k]-v)*e);window.arcanoSetHour(f.hora);G.position.x=(f.pe||f.de)[0];G.position.z=(f.pe||f.de)[f.pe?1:2];if(i)__passo(1000/(f.fps||30));
     window.__foto=true;for(let k=0;k<(i===(f.inicio||0)?6:1);k++)await q();return arcanoWaterV1226.renderer.domElement.toDataURL('image/jpeg',.94);},[f,i]);
    fs.writeFileSync(path.join(f.pasta,String(i).padStart(4,'0')+'.jpg'),Buffer.from(u.split(',')[1],'base64'));}
   await p.evaluate(()=>{const n=window.arcanoFirstPerson;window.__foto=false;Object.defineProperty(n,'active',__fim[0]);n.apply=__fim[1];arcanoWaterV1226.getGrassPlayer().root.visible=true;arcanoAnimeResolution.state.mode='auto';arcanoAnimeResolution.apply();__relogio(false);});
   return r.end('ok\n');}
  if(q.url==='/tela'){await p.screenshot({path:t,timeout:300000});return r.end('ok\n');}
  r.end((q.url==='/erros'?JSON.stringify(erros,null,1):JSON.stringify(await p.evaluate(t)))+'\n');}catch(e){r.end('ERRO '+e.message+'\n');}});}).listen(7788,'127.0.0.1');
 console.log('pronto');
})().catch(e=>{console.log('FALHOU '+e.message);process.exit(1);});
