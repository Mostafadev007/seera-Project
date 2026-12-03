import json, sys, os, subprocess
import numpy as np
def load(f):
    raw = subprocess.run(['ffmpeg','-v','error','-i',f,'-ac','1','-ar','16000','-f','f32le','-'],capture_output=True).stdout
    return np.frombuffer(raw, np.float32)
from faster_whisper import WhisperModel
m = WhisperModel(sys.argv[1] if len(sys.argv)>1 else "large-v3-turbo", device="cpu", compute_type="int8", cpu_threads=4)
out = {}
base = os.path.join(os.path.dirname(__file__), "..", "public", "audio")
for n in range(1, 8):
    segs, info = m.transcribe(load(os.path.join(base, f"scene0{n}.wav")), language="ar", word_timestamps=True, beam_size=5)
    words = []
    text = []
    for s in segs:
        text.append(s.text)
        for w in s.words:
            words.append({"w": w.word.strip(), "s": round(w.start, 3), "e": round(w.end, 3)})
    out[f"scene0{n}"] = {"text": " ".join(text), "words": words}
    print(n, " ".join(text), flush=True)
json.dump(out, open(os.path.join(os.path.dirname(__file__), "..", "src", "transcript.json"), "w"), ensure_ascii=False, indent=1)
