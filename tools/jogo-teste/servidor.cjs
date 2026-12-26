// Abre o jogo num Chrome sem janela e aceita comandos em http://127.0.0.1:7788 (usado por jogo.sh).
const http=require('http'),fs=require('fs'),path=require('path');
const CACHE=process.env.ATELIE_CACHE,RAIZ=path.resolve(__dirname,'../..'),NM=path.join(CACHE,'node_modules');
const {chromium}=require(path.join(NM,'playwright-core'));
const TIPO={'.html':'text/html','.js':'text/javascript','.json':'application/json','.css':'text/css','.wasm':'application/wasm','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml'};
(async()=>{
 const site=http.createServer((q,r)=>{const p=path.join(RAIZ,decodeURIComponent(q.url.split('?')[0]));if(!p.startsWith(RAIZ)){r.writeHead(403);return r.end();}
  fs.readFile(p.endsWith('/')||p===RAIZ?path.join(p,'index.html'):p,(e,d)=>{if(e){r.writeHead(404);return r.end();}
   // sem placa de vídeo, a grama completa trava o teste: só aqui ela é reduzida
   if(p.endsWith('ecossistema-v1232.js'))d=Buffer.from(d.toString().replace(/const grassBudgets=mobileDevice\?[^;]+;/,'const grassBudgets={high:12000,balanced:12000,low:12000};'));
   r.writeHead(200,{'content-type':TIPO[path.extname(p)]||'application/octet-stream'});r.end(d);});});
 await new Promise(r=>site.listen(0,'127.0.0.1',r));
 const b=await chromium.launch({executablePath:process.env.CHROME,headless:true,args:['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']});
 const c=await b.newContext({viewport:{width:800,height:380},hasTouch:true,userAgent:'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Mobile Safari/537.36'});
 const p=await c.newPage(),erros=[];p.setDefaultTimeout(500000);
 p.on('pageerror',e=>erros.push('ERRO '+e.message));p.on('crash',()=>erros.push('A PÁGINA CAIU (falta de memória?)'));p.on('console',e=>{if(e.type()==='error')erros.push(e.text().slice(0,200));});
 await p.route(u=>u.hostname!=='127.0.0.1',r=>{const u=r.request().url();let f=null;const m=u.match(/npm\/(three|fflate)@[\d.]+\/([^?]+)/);
  if(m)f=path.join(NM,m[1],m[2]);else if(/Xbot\.glb/.test(u))f=path.join(CACHE,'Xbot.glb');
  return f&&fs.existsSync(f)?r.fulfill({path:f,contentType:f.endsWith('.js')?'text/javascript':'application/octet-stream',headers:{'access-control-allow-origin':'*'}}):r.abort();});
 await p.goto(`http://127.0.0.1:${site.address().port}/index.html`,{waitUntil:'commit',timeout:60000});
 http.createServer((q,r)=>{let t='';q.on('data',d=>t+=d).on('end',async()=>{try{
  if(q.url==='/fechar'){setTimeout(()=>process.exit(0),8000);await b.close().catch(()=>{});r.end('fechado\n',()=>process.exit(0));return;}
  if(q.url==='/tela'){await p.screenshot({path:t,timeout:300000});return r.end('ok\n');}
  r.end((q.url==='/erros'?JSON.stringify(erros,null,1):JSON.stringify(await p.evaluate(t)))+'\n');}catch(e){r.end('ERRO '+e.message+'\n');}});}).listen(7788,'127.0.0.1');
 console.log('pronto');
})().catch(e=>{console.log('FALHOU '+e.message);process.exit(1);});
