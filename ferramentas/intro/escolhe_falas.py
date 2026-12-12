# Escolhe uma versão de cada fala sem precisar ouvir: mesma voz em todas (impressão digital do timbre parecida),
# ritmo de fala natural, volume firme do começo ao fim, sem silêncios longos no meio.
# Grava as escolhidas aparadas (fala_N.wav) e tempos.json (duração e pausas internas de cada fala).
# Uso: python -I escolhe_falas.py <narracao.json> <pasta_versoes> <pasta_saida>
import sys, os, json, glob
import numpy as np, soundfile as sf
cfg = json.load(open(sys.argv[1], encoding="utf-8")); falas = [f["texto"] for f in cfg["falas"]]
pasta = sys.argv[2]; out = sys.argv[3]; os.makedirs(out, exist_ok=True)
def mel_banco(sr, nfft, n=36, f0=90, f1=7600):
    m = lambda f: 2595 * np.log10(1 + f / 700); im = lambda x: 700 * (10 ** (x / 2595) - 1)
    pts = im(np.linspace(m(f0), m(f1), n + 2)); bins = np.floor((nfft + 1) * pts / sr).astype(int)
    B = np.zeros((n, nfft // 2 + 1))
    for i in range(n):
        a, b, c = bins[i], bins[i + 1], bins[i + 2]
        for k in range(a, b): B[i, k] = (k - a) / max(1, b - a)
        for k in range(b, c): B[i, k] = (c - k) / max(1, c - b)
    return B
def mede(arq, txt):
    w, sr = sf.read(arq, dtype="float32")
    H = int(sr * .01); n = len(w) // H
    db = np.array([20 * np.log10(np.sqrt(np.mean(w[i*H:(i+1)*H] ** 2)) + 1e-9) for i in range(n)])
    ref = np.percentile(db, 80); voz = db > ref - 28
    idx = np.where(voz)[0]; a, b = idx[0], idx[-1] + 1
    # silêncio mais longo no meio
    sil = ~voz[a:b]; maior = 0; cur = 0
    for s in sil:
        cur = cur + 1 if s else 0; maior = max(maior, cur)
    dv = db[a:b][voz[a:b]]
    meio = (a + b) // 2
    d1 = np.mean(db[a:meio][voz[a:meio]]); d2 = np.mean(db[meio:b][voz[meio:b]])
    # impressão digital: log-mel médio nos quadros com voz
    nfft = 1024; hop = 256; B = mel_banco(sr, nfft); jan = np.hanning(nfft); M = []
    seg = w[a * H:b * H]
    for s in range(0, len(seg) - nfft, hop):
        x = seg[s:s + nfft]
        if np.sqrt(np.mean(x ** 2)) < 10 ** ((ref - 22) / 20): continue
        S = np.abs(np.fft.rfft(x * jan)) ** 2; M.append(np.log(B @ S + 1e-9))
    M = np.array(M); fp = M.mean(0); fp = fp - fp.mean()
    # altura da voz
    W = int(sr * .04); f0s = []
    for s in range(0, len(seg) - W, W):
        x = seg[s:s + W] - seg[s:s + W].mean()
        if np.sqrt(np.mean(x ** 2)) < 10 ** ((ref - 18) / 20): continue
        c = np.correlate(x, x, "full")[W - 1:]; lo, hi = int(sr / 380), int(sr / 100)
        k = lo + int(np.argmax(c[lo:hi]))
        if c[k] > .4 * c[0]: f0s.append(sr / k)
    dur = (b - a) * .01
    return {"arq": arq, "sr": sr, "a": a * .01, "b": b * .01, "dur": dur, "ls": len(txt) / dur, "db": float(np.mean(dv)), "dstd": float(np.std(dv)),
            "queda": float(d1 - d2), "maior_sil": maior * .01, "f0": float(np.median(f0s)) if f0s else 0, "f0d": float(np.std(f0s)) if f0s else 0, "fp": fp}
C = {}
for k in range(1, len(falas) + 1):
    C[k] = [mede(a, falas[k - 1]) for a in sorted(glob.glob(os.path.join(pasta, "f%d_*.wav" % k)))]
todas = [c for k in C for c in C[k]]
ls_med = np.median([c["ls"] for c in todas]); f0_med = np.median([c["f0"] for c in todas])
def pena(c):
    p = 0
    r = (c["ls"] - ls_med) / ls_med
    p += max(0, r - .12) * 12 + max(0, -r - .2) * 8                # ritmo destoante: corrido demais (ou pulou palavras) pesa mais que devagar
    p += max(0, c["maior_sil"] - 1.1) * 3                          # silêncio longo no meio
    p += max(0, c["queda"] - 4) * .6                               # perdeu volume no fim
    p += max(0, abs(c["f0"] - f0_med) / f0_med - .1) * 6           # voz mais grave/aguda que as outras
    return p
# começa pelo medoide do timbre e refina 4 vezes
F = np.array([c["fp"] for c in todas]); cen = np.median(F, axis=0)
for it in range(5):
    esc = {}
    for k in C:
        esc[k] = min(C[k], key=lambda c: np.linalg.norm(c["fp"] - cen) * 1.0 + pena(c))
    cen = np.mean([esc[k]["fp"] for k in esc], axis=0)
tempos = {"falas": []}
for k in sorted(esc):
    c = esc[k]; w, sr = sf.read(c["arq"], dtype="float32")
    a = max(0, int((c["a"] - .05) * sr)); b = min(len(w), int((c["b"] + .1) * sr)); seg = w[a:b].copy()
    r = int(sr * .012); seg[:r] *= np.linspace(0, 1, r); seg[-r:] *= np.linspace(1, 0, r)
    sf.write(os.path.join(out, "fala_%d.wav" % k), seg, sr, subtype="PCM_16")
    # pausas internas (para alinhar o desenho com as frases)
    H = int(sr * .01); n = len(seg) // H
    db = np.array([20 * np.log10(np.sqrt(np.mean(seg[i*H:(i+1)*H] ** 2)) + 1e-9) for i in range(n)])
    vz = db > np.percentile(db, 80) - 28; pz = []; i = 0
    while i < n:
        if not vz[i]:
            j = i
            while j < n and not vz[j]: j += 1
            if (j - i) >= 15 and i > 5 and j < n - 5: pz.append([round(i * .01, 2), round(j * .01, 2)])
            i = j
        else: i += 1
    tempos["falas"].append({"fala": k, "d": round(len(seg) / sr, 3), "pausas": pz, "arquivo": os.path.basename(c["arq"])})
    print("fala %d: %s  %.2fs  %.1f letras/s  %.1f dB (queda %.1f)  F0 %.0f  sil %.2f  dist %.2f  pena %.2f" % (
        k, os.path.basename(c["arq"]), c["dur"], c["ls"], c["db"], c["queda"], c["f0"], c["maior_sil"], np.linalg.norm(c["fp"] - cen), pena(c)))
json.dump(tempos, open(os.path.join(out, "tempos.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print("mediana letras/s %.1f  F0 %.0f" % (ls_med, f0_med))
# distâncias de todas as versões (para ver se alguma voz destoa muito)
for k in C: print(k, " ".join("%s:%.2f/%.1f" % (os.path.basename(c["arq"])[len("f%d_" % k):-4], np.linalg.norm(c["fp"] - cen), pena(c)) for c in C[k]))
