# Gera cada fala da intro separadamente (várias versões por fala) com Qwen3-TTS VoiceDesign.
# (Numa geração única de 1 min e meio, a voz ia perdendo volume até virar sussurro.)
# Metade das versões usa só a descrição da voz; a outra metade ganha uma indicação de emoção da fala.
# Uso: python -I gera_falas.py <narracao.json> <pasta_saida> <versoes_por_grupo> [falas: 1,2,...]
# Opcional (variáveis de ambiente): ROTULO (prefixo do nome, p.ex. n1 -> f3_n1a0.wav), GRUPOS (a, b ou ab),
# TEMPERATURA (da amostragem, padrão 0.9), SEMENTE (padrão 1234).
# Cada fala usa "tts" se existir (o mesmo texto com outra pontuação, para a voz não parar à toa), senão "texto".
import sys, os, json, time
import numpy as np, torch, soundfile as sf
from qwen_tts import Qwen3TTSModel
MODELO = "F:/Pojetos Claude/ferramentas-voz/modelos/Qwen3-TTS-12Hz-1.7B-VoiceDesign"
cfg = json.load(open(sys.argv[1], encoding="utf-8"))
saida = sys.argv[2]; os.makedirs(saida, exist_ok=True)
nv = int(sys.argv[3])
quais = [int(x) for x in sys.argv[4].split(",")] if len(sys.argv) > 4 else list(range(1, len(cfg["falas"]) + 1))
modelo = Qwen3TTSModel.from_pretrained(MODELO, device_map="cuda:0", dtype=torch.bfloat16)
ROT = os.environ.get("ROTULO", ""); GR = os.environ.get("GRUPOS", "ab"); SEM = int(os.environ.get("SEMENTE", "1234"))
amostra = {"temperature": float(os.environ["TEMPERATURA"]), "subtalker_temperature": float(os.environ["TEMPERATURA"])} if os.environ.get("TEMPERATURA") else {}
torch.manual_seed(SEM); torch.cuda.manual_seed_all(SEM)
for k in quais:
    f = cfg["falas"][k - 1]
    txt = f.get("tts", f["texto"]); grupos = []
    if "a" in GR: grupos.append(("a", cfg["voz"]))
    if f.get("emocao") and "b" in GR: grupos.append(("b", cfg["voz"] + " In this line: " + f["emocao"]))
    for g, instr in grupos:
        t = time.time()
        try:
            wavs, sr = modelo.generate_voice_design(text=[txt] * nv, language=[cfg["idioma"]] * nv, instruct=[instr] * nv, **amostra)
        except torch.cuda.OutOfMemoryError:
            torch.cuda.empty_cache(); wavs = []
            for i in range(nv):
                w1, sr = modelo.generate_voice_design(text=txt, language=cfg["idioma"], instruct=instr, **amostra); wavs += w1
        for i, w in enumerate(wavs):
            w = np.asarray(w, dtype=np.float32)
            sf.write(os.path.join(saida, "f%d_%s%s%d.wav" % (k, ROT, g, i)), w, sr, subtype="PCM_16")
        print("fala %d grupo %s: %d versoes em %.1fs (%s s)" % (k, g, len(wavs), time.time() - t, ",".join("%.1f" % (len(w) / sr) for w in wavs)), flush=True)
        torch.cuda.empty_cache()
