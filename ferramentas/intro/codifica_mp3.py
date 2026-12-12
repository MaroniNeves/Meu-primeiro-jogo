# Converte WAV em MP3 (libsndfile via soundfile). Uso: codifica_mp3.py <entrada.wav> <saida.mp3> [qualidade 0..1, menor = melhor]
import sys
import soundfile as sf

entrada, saida = sys.argv[1], sys.argv[2]
qual = float(sys.argv[3]) if len(sys.argv) > 3 else 0.5
dados, sr = sf.read(entrada, dtype="float32")
sf.write(saida, dados, sr, format="MP3", bitrate_mode="VARIABLE", compression_level=qual)
info = sf.info(saida)
print("%s: %.2f s, %d Hz, %d canal(is)" % (saida, info.duration, info.samplerate, info.channels))
