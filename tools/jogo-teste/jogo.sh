#!/usr/bin/env bash
# Abre e fotografa o jogo sem janela. Um jogo por vez (gasta 6 a 8 GB de memória).
#   jogo.sh abrir                          prepara, abre e entra no mundo (uns 3 minutos)
#   jogo.sh js "expressão"                 roda JavaScript na página e mostra o resultado
#   jogo.sh ir x z                         leva o personagem até o ponto
#   jogo.sh vista arq.jpg x y z ax ay az [hora]   foto livre: olho x y z, mirando ax ay az
#   jogo.sh tela arq.png                   foto da tela com menus e botões
#   jogo.sh filme '{"pasta":"/tmp/f","quadros":60,"de":[x,y,z,ax,ay,az],"ate":[...],"hora":10}'   quadros a 30 por segundo
#   jogo.sh erros | jogo.sh fechar
# Para vídeo vertical, antes de abrir: export LARGURA=540 ALTURA=960 ESCALA=2 GRAMA=1 (RAIZ=pasta abre outra versão)
set -euo pipefail
AQUI="$(cd "$(dirname "$0")" && pwd)"; export ATELIE_CACHE="${ATELIE_CACHE:-$HOME/.cache/atelie-teste}"; U=http://127.0.0.1:7788
js(){ curl -s -m 480 --data-binary "$1" $U/js; }
prepara(){ mkdir -p "$ATELIE_CACHE"; cd "$ATELIE_CACHE"
 [ -d node_modules/playwright-core ] && [ -d node_modules/three ] || npm i --silent --no-audit --no-fund --prefix . playwright-core three@0.152.2 fflate@0.8.2
 [ -s Xbot.glb ] || curl -sfL -o Xbot.glb https://raw.githubusercontent.com/mrdoob/three.js/r152/examples/models/gltf/Xbot.glb
 export CHROME="${CHROME:-$(command -v google-chrome || command -v chromium || command -v chromium-browser || true)}"
 [ -n "$CHROME" ] || { echo "Não achei o Chrome. Defina CHROME=/caminho/do/chrome"; exit 1; }; }
case "${1:-}" in
abrir) if [ "$(js 1 || true)" = 1 ]; then echo "Já está aberto."; exit 0; fi
 curl -s -m 20 $U/fechar >/dev/null || true; sleep 2
 mem=$(awk '/MemAvailable|SwapFree/{s+=$2}END{print int(s/1048576)}' /proc/meminfo 2>/dev/null || echo 99)
 [ "$mem" -ge 9 ] || { echo "Só há $mem GB livres (memória + swap) e o jogo pede uns 9. Libere memória ou ligue um swap antes."; exit 1; }
 prepara; nohup setsid node "$AQUI/servidor.cjs" > "$ATELIE_CACHE/jogo.log" 2>&1 &
 for i in $(seq 90); do sleep 2; grep -qE "pronto|FALHOU" "$ATELIE_CACHE/jogo.log" 2>/dev/null && break; done
 grep -q pronto "$ATELIE_CACHE/jogo.log" || { cat "$ATELIE_CACHE/jogo.log"; exit 1; }
 for i in $(seq 60); do [ "$(js '!!(window.arcanoMenuPrincipal&&window.arcanoIntro&&document.querySelector("[data-a=novo]"))')" = true ] && break; sleep 3; done
 sleep 25; js 'arcanoIntro.marcaVista();1' >/dev/null
 for i in 1 2; do js 'document.querySelector("[data-a=novo]").click();1' >/dev/null; sleep 4; done
 for i in $(seq 60); do [ "$(js '!!(window.arcanoWaterV1226&&arcanoWaterV1226.getGrassPlayer&&arcanoWaterV1226.getGrassPlayer()&&window.arcanoFirstPerson&&window.arcanoClima)')" = true ] && break; sleep 3; done
 sleep 30; [ "$(js 1)" = 1 ] || { curl -s $U/erros; exit 1; }
 for i in $(seq 60); do [ "$(js 'arcanoMenuPrincipal.estado')" = '"carregando"' ] || break; sleep 3; done
 echo "versão $(js 'window.arcanoVersao||null'), estado $(js 'arcanoMenuPrincipal.estado')"; curl -s $U/erros;;
js) js "$2";;
ir) js "(async()=>{const G=arcanoWaterV1226.getGrassPlayer(),t=performance.now();while(performance.now()-t<2500){G.position.x=$2;G.position.z=$3;await new Promise(q=>requestAnimationFrame(q));}return G.position.toArray().map(n=>+n.toFixed(2))})()";;
vista) S="$2"; js "(async()=>{const A=arcanoWaterV1226,G=A.getGrassPlayer(),q=()=>new Promise(r=>requestAnimationFrame(r));arcanoSetHour(${9:-10.5});arcanoClima.parar();const t=performance.now();while(performance.now()-t<2200){G.position.x=$3;G.position.z=$5;await q();}const n=window.arcanoFirstPerson,o=Object.getOwnPropertyDescriptor(n,'active'),ap=n.apply;try{Object.defineProperty(n,'active',{configurable:true,get:()=>true});n.apply=k=>{k.position.set($3,$4,$5);k.lookAt($6,$7,$8);};G.root.visible=false;for(let i=0;i<4;i++)await q();window.__foto=true;await q();await q();return A.renderer.domElement.toDataURL('image/jpeg',.9);}finally{window.__foto=false;Object.defineProperty(n,'active',o);n.apply=ap;G.root.visible=true;}})()" | python3 -c "import sys,json,base64
t=sys.stdin.read()
if t.startswith('ERRO') or 'base64,' not in t: sys.exit('foto falhou: '+t[:300])
open(sys.argv[1],'wb').write(base64.b64decode(json.loads(t).split(',')[1]));print('salvo',sys.argv[1])" "$S";;
tela) curl -s -m 480 --data-binary "$(realpath -m "$2")" $U/tela;;
filme) curl -s -m 3600 --data-binary "$2" $U/filme;;
erros) curl -s $U/erros;;
fechar) curl -s -m 20 $U/fechar || echo "não estava aberto";;
*) sed -n 2,11p "$0";;
esac
