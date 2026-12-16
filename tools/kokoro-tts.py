#!/usr/bin/env python3
"""用免費開源 Kokoro 語音，把所有單字和句子預先轉成 mp3（audio/kk/），遊戲優先播這些檔案。

每週在試算表加了新字之後，跑一次再 push：
    tools/.venv/bin/python tools/kokoro-tts.py            # 只產生還沒有的
    tools/.venv/bin/python tools/kokoro-tts.py --sample DIR   # 只產生 3 個樣本到 DIR 看效果
需要：tools/models/kokoro-v1.0.int8.onnx、tools/models/voices-v1.0.bin、ffmpeg。
key 規則要跟 voice.js 一致：小寫、只留 a-z 0-9 ' 和空白。
"""
import argparse, hashlib, json, re, subprocess, sys, tempfile, urllib.request, wave
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "audio" / "kk"
MODELS = ROOT / "tools" / "models"
VOICE, SPEED = "af_heart", 0.85


def key(t: str) -> str:
    t = t.lower().replace("’", "'").replace("‘", "'")
    return re.sub(r"\s+", " ", re.sub(r"[^a-z0-9' ]+", " ", t)).strip()


def load_weeks():
    """試算表 words 頁籤（跟遊戲一樣的來源），連不上就用 words.js。"""
    cfg = (ROOT / "config.js").read_text(encoding="utf-8")
    m = re.search(r'SHEET_API\s*=\s*"([^"]+)"', cfg)
    if m:
        try:
            req = urllib.request.Request(m.group(1), data=json.dumps({"action": "words"}).encode(),
                                         headers={"Content-Type": "text/plain;charset=utf-8"})
            with urllib.request.urlopen(req, timeout=30) as r:
                d = json.load(r)
            if d.get("ok") and d.get("weeks"):
                print(f"單字來源：試算表（{len(d['weeks'])} 個單元）")
                return d["weeks"]
        except Exception as e:
            print("試算表讀不到，改用 words.js：", e)
    js = "const fs=require('fs');eval(fs.readFileSync(process.argv[1],'utf8')+';globalThis.W=WEEKS');console.log(JSON.stringify(W))"
    weeks = json.loads(subprocess.check_output(["node", "-e", js, str(ROOT / "words.js")]))
    print(f"單字來源：words.js（{len(weeks)} 個單元）")
    return weeks


def sentence_for(w, wk):
    """跟 game.js 的 sentenceFor 一樣：___ 換成單字，母音開頭 a → an。"""
    tpl = w.get("sentence") or wk.get("sentence")
    if not tpl:
        return None
    if "___" not in tpl:
        return tpl
    if re.match(r"[aeiou]", w["en"], re.I):
        tpl = re.sub(r"\b([Aa]) ___", r"\1n ___", tpl)
    pre, post = tpl.split("___", 1)
    return pre + w["en"] + post


def all_texts(weeks):
    seen, out = set(), []
    for wk in weeks:
        for w in wk["words"]:
            for t in (w["en"], sentence_for(w, wk)):
                if t and key(t) and key(t) not in seen:
                    seen.add(key(t)); out.append(t)
    return out


def synth(kokoro, text, mp3: Path):
    import numpy as np
    samples, sr = kokoro.create(text, voice=VOICE, speed=SPEED, lang="en-us")
    samples, cut = trim_hum(samples, sr, text)
    pcm = (np.clip(samples, -1, 1) * 32767).astype("<i2").tobytes()
    with tempfile.NamedTemporaryFile(suffix=".wav") as tmp:
        with wave.open(tmp.name, "wb") as wf:
            wf.setnchannels(1); wf.setsampwidth(2); wf.setframerate(sr); wf.writeframes(pcm)
        # 頭尾留一點點空白、轉 mono 48kbps mp3
        subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", tmp.name,
                        "-af", "silenceremove=start_periods=1:start_threshold=-50dB,adelay=80,apad=pad_dur=0.15",
                        "-ac", "1", "-b:a", "48k", str(mp3)], check=True)
    return cut


def hum_frames(samples, sr, text=""):
    """Kokoro 會在開頭多唸一小段低沉的「嗯」（<400Hz 為主，約 70～100ms）才進入第一個子音。
    只處理子音開頭的字（母音、m/n/l/r/w/h/y、th 開頭的本來就低沉，不切）。
    「嗯」之後接摩擦音（低頻佔比 <35%，如 s、ch）→ 切在摩擦音前；
    接閉塞（掉 ≥10dB 再回升，如 b、d）→ 切在最安靜那格。回傳要切到第幾格（10ms 一格），0＝不切。"""
    import numpy as np
    t = text.strip().lower()
    if not t or t[0] not in "bcdfgjkpqstvxz" or t.startswith("th"):
        return 0
    hop = int(sr * 0.01); n = len(samples) // hop
    fr = samples[:n * hop].reshape(n, hop) * np.hanning(hop)
    sp = np.abs(np.fft.rfft(fr, axis=1)) ** 2; f = np.fft.rfftfreq(hop, 1 / sr)
    tot = 10 * np.log10(sp.sum(1) + 1e-12); lf = sp[:, f < 400].sum(1) / (sp.sum(1) + 1e-12)
    on = int(np.argmax(tot > tot.max() - 25))
    for i in range(on + 3, min(on + 12, n - 8)):
        if lf[on:i].mean() < 0.6:
            continue
        if lf[i] < 0.35 and lf[i + 1] < 0.35:
            return i
        if tot[on:i].max() - tot[i] >= 10 and tot[i + 1:i + 8].max() - tot[i] >= 8:
            return i + int(np.argmin(tot[i:i + 4]))
    return 0


def trim_hum(samples, sr, text=""):
    """切掉開頭的「嗯」，切點做 8ms 淡入。回傳 (音訊, 切掉的 ms)。"""
    import numpy as np
    i = hum_frames(samples, sr, text)
    if not i:
        return samples, 0
    hop = int(sr * 0.01); cut = max(0, i * hop - hop // 2)
    out = samples[cut:].copy(); fade = int(sr * 0.008)
    out[:fade] *= np.linspace(0, 1, fade)
    return out, round(cut / sr * 1000)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--sample", metavar="DIR", help="只產生 3 個樣本到這個資料夾")
    ap.add_argument("--force", action="store_true", help="全部重新產生")
    a = ap.parse_args()
    from kokoro_onnx import Kokoro
    kokoro = Kokoro(str(MODELS / "kokoro-v1.0.int8.onnx"), str(MODELS / "voices-v1.0.bin"))
    texts = all_texts(load_weeks())

    if a.sample:
        out = Path(a.sample); out.mkdir(parents=True, exist_ok=True)
        picks = [texts[0], next((t for t in texts if " " in t and t.endswith(".")), texts[1]), texts[-1]]
        for i, t in enumerate(picks, 1):
            cut = synth(kokoro, t, out / f"sample{i}.mp3"); print(out / f"sample{i}.mp3", "←", t)
        return

    OUT.mkdir(parents=True, exist_ok=True)
    idx_path = OUT / "index.json"
    index = json.loads(idx_path.read_text()) if idx_path.exists() else {}
    made = 0
    for t in texts:
        k = key(t)
        name = hashlib.sha1(k.encode()).hexdigest()[:10] + ".mp3"
        if not a.force and index.get(k) == name and (OUT / name).exists():
            continue
        cut = synth(kokoro, t, OUT / name); index[k] = name; made += 1
        print(f"+ {name}  {t}" + (f"  （切掉開頭 {cut}ms 嗯聲）" if cut else ""))
    idx_path.write_text(json.dumps(dict(sorted(index.items())), ensure_ascii=False, indent=0) + "\n")
    print(f"完成：新增 {made} 段，共 {len(index)} 段 → {OUT}")


if __name__ == "__main__":
    sys.exit(main())
