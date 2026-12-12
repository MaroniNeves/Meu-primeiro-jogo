# Escolhe uma versão de cada fala sem precisar ouvir, pensando primeiro em leitura CORRIDA (sem a voz "travar"):
#  - fluidez: pausa no meio da frase pesa muito; vírgula ou ponto longos demais pesam; ritmo arrastado (ou corrido demais) pesa;
#    passar direto (sem respiro) por ponto ou reticências também pesa — fluida não é sem pausa nenhuma;
#  - conteúdo: compara (DTW de MFCC, só os trechos com voz) com a fala de referência e com as outras versões da mesma fala,
#    para não escolher uma que pulou, repetiu ou trocou palavras;
#  - mesma voz em todas (impressão digital do timbre perto da voz de referência), volume firme do começo ao fim.
# Depois encurta as pausas que passaram do limite (vírgula .30 s, dois-pontos .36, ponto .55, reticências .62,
# no meio da frase .14; fica o limite + 20% do excesso) tirando o pedaço mais silencioso de cada uma,
# e grava fala_N.wav + tempos.json. SEM_APERTO=1 não encurta; PESO_TIMBRE muda o peso do timbre (padrão .4).
# Uso: python -I escolhe_falas.py <narracao.json> <pasta_versoes> <pasta_saida> [pasta_referencia com fala_N.wav]
#      (as falas da referência também concorrem, com o nome "ref")
import sys, os, re, json, glob
import numpy as np, soundfile as sf, librosa
cfg = json.load(open(sys.argv[1], encoding="utf-8")); FL = cfg["falas"]
pasta, out = sys.argv[2], sys.argv[3]; os.makedirs(out, exist_ok=True)
REF = sys.argv[4] if len(sys.argv) > 4 else None
LIM = {",": .30, "~": .30, ":": .36, ".": .55, "…": .62, "…,": .34, "?": .14}
V = "aeiouáéíóúâêôãõàü"

def silabas(t):
    n = 0
    for w in re.findall(r"[a-záéíóúâêôãõàüç]+", t.lower()):
        k = 0
        for x in re.findall("[%s]+" % V, w):
            k += 1 + sum(1 for i in range(1, len(x)) if x[i] in "áéíóú" or (x[i - 1] in "aeo" and x[i] in "aeo"))
        n += max(1, k)
    return n

def pontuacao(t):
    # [(fração de sílabas, tipo)] das pontuações no meio do texto
    t = t.replace("...", "…"); tot = silabas(t); acc = 0; r = []
    for m in re.finditer(r"([^,.;:!?…]+)([,.;:!?…]+|$)", t):
        acc += silabas(m.group(1)); p = m.group(2)
        if p and acc < tot:
            r.append((acc / tot, "…" if "…" in p else "." if p[0] in ".!?" else ":" if p[0] in ":;" else ","))
    return r

def tipos(k):
    # pontuação do texto da legenda; reticências que viraram vírgula no texto falado ("tts") contam como pausa curta,
    # e vírgula que não existe no texto falado vira "~" (pausa opcional: não faz falta se a voz passar direto)
    f = FL[k - 1]; base = pontuacao(f["texto"]); tts = pontuacao(f.get("tts", f["texto"]))
    def tipo(x, t):
        no_tts = [u for y, u in tts if abs(x - y) < .02]
        if not no_tts: return "~"
        if t == "…": return "…" if "…" in no_tts else "…,"
        return t
    return [(x, tipo(x, t)) for x, t in base]

def vad(w, sr):
    H = int(sr * .01); n = len(w) // H
    db = np.array([20 * np.log10(np.sqrt(np.mean(w[i * H:(i + 1) * H] ** 2)) + 1e-9) for i in range(n)])
    ref = np.percentile(db, 80); return db, ref, db > ref - 28

def pausas(vz, a, b, minp=.12):
    r = []; i = a
    while i < b:
        if not vz[i]:
            j = i
            while j < b and not vz[j]: j += 1
            if (j - i) * .01 >= minp: r.append((i * .01, j * .01))
            i = j
        else: i += 1
    return r

def classifica(pz, a, b, k):
    # alinha (em ordem) pausas e pontuações: cada pausa vira o tipo da pontuação em que caiu, ou "?" (meio da frase)
    fon = (b - a) * .01 - sum(q - p for p, q in pz); ps = tipos(k)
    def t_de(f):
        rest = f * fon; cur = a * .01
        for p, q in pz:
            if cur + rest <= p: return cur + rest
            rest -= p - cur; cur = q
        return cur + rest
    E = [(t_de(f), t) for f, t in ps]
    t0, t1 = a * .01, b * .01
    # o erro da estimativa cresce no meio da fala (ritmo muda): tolerância .3 s + 15% da distância até a ponta mais perto
    def dist(pq, e):
        tol = .3 + .15 * min(e - t0, t1 - e)
        return (pq[0] - tol) - e if e < pq[0] - tol else e - (pq[1] + .15) if e > pq[1] + .15 else 0
    casa = lambda i, j: 2 * max(0, dist(pz[i], E[j][0]))
    pula_p = lambda i: .25 + .9 * min(1, (pz[i][1] - pz[i][0]) / .6)        # pausa longa quase sempre é pontuação
    pula_e = lambda j: .8 if E[j][1] in ".…" else .5
    m, n = len(pz), len(E); C = np.full((m + 1, n + 1), 1e9); C[0, 0] = 0
    for j in range(1, n + 1): C[0, j] = C[0, j - 1] + pula_e(j - 1)
    for i in range(1, m + 1): C[i, 0] = C[i - 1, 0] + pula_p(i - 1)
    for i in range(1, m + 1):
        for j in range(1, n + 1):
            C[i, j] = min(C[i - 1, j - 1] + casa(i - 1, j - 1), C[i - 1, j] + pula_p(i - 1), C[i, j - 1] + pula_e(j - 1))
    tp = ["?"] * m; usada = [False] * n; i, j = m, n
    while i > 0 and j > 0:
        if abs(C[i, j] - (C[i - 1, j - 1] + casa(i - 1, j - 1))) < 1e-9: tp[i - 1] = E[j - 1][1]; usada[j - 1] = True; i -= 1; j -= 1
        elif abs(C[i, j] - (C[i - 1, j] + pula_p(i - 1))) < 1e-9: i -= 1
        else: j -= 1
    return tp, fon, [E[j][1] for j in range(n) if not usada[j]]

def mel_banco(sr, nfft, n=36, f0=90, f1=7600):
    m = lambda f: 2595 * np.log10(1 + f / 700); im = lambda x: 700 * (10 ** (x / 2595) - 1)
    pts = im(np.linspace(m(f0), m(f1), n + 2)); bins = np.floor((nfft + 1) * pts / sr).astype(int)
    B = np.zeros((n, nfft // 2 + 1))
    for i in range(n):
        a, b, c = bins[i], bins[i + 1], bins[i + 2]
        for k in range(a, b): B[i, k] = (k - a) / max(1, b - a)
        for k in range(b, c): B[i, k] = (c - k) / max(1, c - b)
    return B

def mede(arq, k, nome):
    w, sr = sf.read(arq, dtype="float32")
    if w.ndim > 1: w = w.mean(1)
    db, ref, vz = vad(w, sr); idx = np.where(vz)[0]; a, b = idx[0], idx[-1] + 1
    pz = pausas(vz, a, b); tp, fon, faltou = classifica(pz, a, b, k)
    dv = db[a:b][vz[a:b]]; meio = (a + b) // 2
    queda = float(np.mean(db[a:meio][vz[a:meio]]) - np.mean(db[meio:b][vz[meio:b]]))
    H = int(sr * .01); seg = w[a * H:b * H]
    # timbre: log-mel médio nos quadros com voz
    nfft = 1024; hop = 256; B = mel_banco(sr, nfft); jan = np.hanning(nfft); M = []
    for s in range(0, len(seg) - nfft, hop):
        x = seg[s:s + nfft]
        if np.sqrt(np.mean(x ** 2)) < 10 ** ((ref - 22) / 20): continue
        M.append(np.log(B @ (np.abs(np.fft.rfft(x * jan)) ** 2) + 1e-9))
    fp = np.array(M).mean(0); fp = fp - fp.mean()
    # altura
    W = int(sr * .04); f0s = []
    for s in range(0, len(seg) - W, W):
        x = seg[s:s + W] - seg[s:s + W].mean()
        if np.sqrt(np.mean(x ** 2)) < 10 ** ((ref - 18) / 20): continue
        c = np.correlate(x, x, "full")[W - 1:]; lo, hi = int(sr / 380), int(sr / 100); j = lo + int(np.argmax(c[lo:hi]))
        if c[j] > .4 * c[0]: f0s.append(sr / j)
    # conteúdo: MFCC só dos quadros com voz, normalizados
    mf = librosa.feature.mfcc(y=w, sr=sr, n_mfcc=21, n_fft=1024, hop_length=H, center=False)[1:]
    nq = min(mf.shape[1], len(vz)); sel = np.where(vz[:nq])[0]; mf = mf[:, sel]
    mf = (mf - mf.mean(1, keepdims=True)) / (mf.std(1, keepdims=True) + 1e-6)
    sil = silabas(FL[k - 1]["texto"])
    return {"arq": arq, "nome": nome, "sr": sr, "w": w, "a": a * .01, "b": b * .01, "dur": (b - a) * .01, "fon": fon, "taxa": sil / fon,
            "pz": pz, "tp": tp, "faltou": faltou, "db": float(np.mean(dv)), "queda": queda, "f0": float(np.median(f0s)) if f0s else 0, "fp": fp, "mf": mf}

def dtw(x, y):
    D, wp = librosa.sequence.dtw(X=x, Y=y, metric="euclidean"); return float(D[-1, -1] / len(wp))

C = {}
for k in range(1, len(FL) + 1):
    C[k] = [mede(a, k, os.path.basename(a)[len("f%d_" % k):-4]) for a in sorted(glob.glob(os.path.join(pasta, "f%d_*.wav" % k)))]
    if REF and os.path.exists(os.path.join(REF, "fala_%d.wav" % k)):
        C[k].append(mede(os.path.join(REF, "fala_%d.wav" % k), k, "ref"))
    if not C[k]: del C[k]; continue
    # conteúdo: custo DTW contra a referência e contra as outras versões (mediana); vira nota z dentro da fala
    L = C[k]; n = len(L); M = np.zeros((n, n))
    for i in range(n):
        for j in range(i + 1, n): M[i, j] = M[j, i] = dtw(L[i]["mf"], L[j]["mf"])
    iref = [i for i, c in enumerate(L) if c["nome"] == "ref"]
    for i, c in enumerate(L):
        c["cons"] = float(np.median([M[i, j] for j in range(n) if j != i])) if n > 1 else 0
        c["cref"] = float(M[i, iref[0]]) if iref and i != iref[0] else 0
    for chave in ("cons", "cref"):
        v = np.array([c[chave] for c in L if not (chave == "cref" and c["nome"] == "ref")])
        mu, sd = (np.median(v), np.std(v) + 1e-6) if len(v) else (0, 1)
        for c in L: c["z_" + chave] = 0 if (chave == "cref" and (c["nome"] == "ref" or not iref)) else (c[chave] - mu) / sd
    print("fala %d: %d versões medidas" % (k, n), flush=True)

todas = [c for k in C for c in C[k]]
f0_med = np.median([c["f0"] for c in todas])

def pena(c):
    det = {}
    meio = [q - s for (s, q), t in zip(c["pz"], c["tp"]) if t == "?"]
    det["meio"] = sum(4 * max(0, d - .14) + (.6 if d > .25 else 0) for d in meio)        # parou no meio da frase
    det["longa"] = sum(.8 * max(0, (q - s) - LIM[t] * 1.6) for (s, q), t in zip(c["pz"], c["tp"]) if t != "?")
    det["faltou"] = sum(.5 if t in (".", "…", "…,") else 0 if t == "~" else .12 for t in c["faltou"])       # passou direto por ponto/reticências (a história perde o respiro)
    r = c["taxa"]; det["ritmo"] = 3 * max(0, 4.6 - r) + 4 * max(0, r - 6.0)              # arrastado / corrido demais
    det["conteudo"] = 1.5 * max(0, c["z_cons"] - 1) + 1.5 * max(0, c["z_cref"] - 1)       # pulou/trocou palavras
    det["volume"] = .6 * max(0, c["queda"] - 4)
    det["altura"] = 6 * max(0, abs(c["f0"] - f0_med) / f0_med - .1)
    return sum(det.values()), det

refs = [c["fp"] for c in todas if c["nome"] == "ref"]
ref_fp = np.mean(refs, axis=0) if refs else np.median([c["fp"] for c in todas], axis=0)
cen = ref_fp; PESO_T = float(os.environ.get("PESO_TIMBRE", ".4"))
def nota_de(k):
    # timbre: pouco peso dentro da variação normal entre versões; muito peso para quem destoa (1,0 acima da mediana da fala)
    ds = {id(c): float(np.linalg.norm(c["fp"] - cen)) for c in C[k]}; med = float(np.median(list(ds.values())))
    return lambda c: PESO_T * ds[id(c)] + 2 * max(0, ds[id(c)] - med - 1.0) + pena(c)[0]
for it in range(5):
    esc = {k: min(C[k], key=nota_de(k)) for k in C}
    cen = .5 * ref_fp + .5 * np.mean([esc[k]["fp"] for k in esc], axis=0) if refs else np.mean([esc[k]["fp"] for k in esc], axis=0)

def aperta(w, sr, cortes):
    # tira de cada pausa o trecho mais silencioso necessário para ela caber no limite (emenda de 10 ms). Joelho suave:
    # a pausa fica com o limite + 20% do que passava dele, para não ficarem todas do mesmo tamanho (soaria mecânico)
    H = int(sr * .01); X = H
    for p, q, lim in sorted(cortes, reverse=True):
        R = int(.8 * ((q - p) - lim) * sr)
        lo, hi = int((p + .06) * sr), int((q - .06) * sr)
        R = min(R, hi - lo - 2 * X)
        if R < 2 * H: continue
        e = np.concatenate([[0], np.cumsum(w[lo:hi].astype(np.float64) ** 2)])
        ini = np.arange(0, hi - lo - R - X + 1, H); s = lo + int(ini[np.argmin(e[ini + R] - e[ini])])
        f = np.linspace(0, 1, X, dtype=np.float32)
        w = np.concatenate([w[:s], w[s:s + X] * (1 - f) + w[s + R:s + R + X] * f, w[s + R + X:]])
    return w

tempos = {"falas": []}
for k in sorted(esc):
    c = esc[k]; w, sr = c["w"], c["sr"]
    a = max(0, int((c["a"] - .05) * sr)); b = min(len(w), int((c["b"] + .1) * sr)); seg = w[a:b].copy()
    o = a / sr; cortes = [(p - o, q - o, LIM[t]) for (p, q), t in zip(c["pz"], c["tp"])]
    if os.environ.get("SEM_APERTO") != "1": seg = aperta(seg, sr, cortes)
    r = int(sr * .012); seg[:r] *= np.linspace(0, 1, r); seg[-r:] *= np.linspace(1, 0, r)
    sf.write(os.path.join(out, "fala_%d.wav" % k), seg, sr, subtype="PCM_16")
    db, ref, vz = vad(seg, sr); n = len(vz); pz = []; i = 0
    while i < n:
        if not vz[i]:
            j = i
            while j < n and not vz[j]: j += 1
            if (j - i) >= 15 and i > 5 and j < n - 5: pz.append([round(i * .01, 2), round(j * .01, 2)])
            i = j
        else: i += 1
    tempos["falas"].append({"fala": k, "d": round(len(seg) / sr, 3), "pausas": pz, "arquivo": c["nome"] if c["nome"] == "ref" else os.path.basename(c["arq"])})
    tot, det = pena(c)
    print("fala %2d: %-8s %5.2fs -> %5.2fs  %.2f síl/s  pausas [%s]  timbre %.2f  pena %.2f (%s)" % (
        k, c["nome"], c["dur"], len(seg) / sr, c["taxa"], " ".join("%s%.2f" % (t, q - p) for (p, q), t in zip(c["pz"], c["tp"])),
        np.linalg.norm(c["fp"] - cen), tot, " ".join("%s %.2f" % (x, y) for x, y in det.items() if y > 0)))
json.dump(tempos, open(os.path.join(out, "tempos.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print("F0 mediana %.0f Hz" % f0_med)
for k in C:
    nota = nota_de(k)
    print(k, " ".join("%s:%.2f(pena %.2f z%.1f/%.1f)" % (c["nome"], nota(c), pena(c)[0], c["z_cons"], c["z_cref"]) for c in sorted(C[k], key=nota)[:6]))
