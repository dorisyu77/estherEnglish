/* 發音：媽媽錄音 → Kokoro 預錄 mp3（audio/kk/）→ iPad 內建語音
 * - 錄音存在 Google 雲端（apps-script/Code.gs 的 voices / voice / saveVoice），下載過的存進 Cache Storage。
 * - Kokoro mp3 由 tools/kokoro-tts.py 在 Mac 產生，audio/kk/index.json 是「文字 → 檔名」對照。
 * - key 規則要跟 tools/kokoro-tts.py、Code.gs 一致：小寫、只留 a-z 0-9 ' 和空白。 */
(() => {
  const key = t => String(t || "").toLowerCase().replace(/[’‘]/g, "'").replace(/[^a-z0-9' ]+/g, " ").replace(/\s+/g, " ").trim();
  const audio = new Audio(); audio.preload = "auto";
  let kk = {}, rec = {}, seq = 0;          // rec: { key: { id, t } }
  const urls = {};                          // 錄音 id → blob URL
  const pending = {};                       // 錄音 id → 下載中的 Promise
  const CACHE = "voice-v1";
  const hasApi = () => typeof SHEET_API !== "undefined" && SHEET_API && window.Auth && Auth.session();

  fetch("audio/kk/index.json").then(r => r.ok ? r.json() : {}).then(j => { kk = j || {}; }).catch(() => {});

  // iOS：第一次觸控時用同一個 Audio 播一段靜音，之後 setTimeout 裡自動唸才不會被擋
  const silent = (() => {
    const n = 800, b = new Uint8Array(44 + n), v = new DataView(b.buffer), w = (o, s) => [...s].forEach((c, i) => b[o + i] = c.charCodeAt(0));
    w(0, "RIFF"); v.setUint32(4, 36 + n, true); w(8, "WAVEfmt "); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
    v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); w(36, "data"); v.setUint32(40, n, true); b.fill(128, 44);
    return URL.createObjectURL(new Blob([b], { type: "audio/wav" }));
  })();
  // iPad Safari 只認 touchend／click 這類「真的點了」的事件（pointerdown 不算）。
  // 第一次點的時候：同一個 Audio 播靜音、內建語音也唸一段無聲的，之後在 setTimeout 裡自動唸才不會被擋。
  let unlocked = false;
  const unlock = () => {
    if (unlocked) return; unlocked = true;
    if ("speechSynthesis" in window) {
      try { speechSynthesis.resume(); } catch {} // iPad 從背景回來，內建語音會卡在暫停
      try { const u = new SpeechSynthesisUtterance(" "); u.volume = 0; speechSynthesis.speak(u); } catch {}
    }
    if (audio.src && !audio.paused) return; // 這一下點擊本來就在播了
    audio.src = silent; audio.play().catch(() => { unlocked = false; });
  };
  ["touchend", "click", "keydown"].forEach(ev => addEventListener(ev, unlock, { capture: true }));
  // iPad 切到背景／鎖屏／從 bfcache 回來，音訊會被系統中斷、解鎖失效（以前要登出重整才有聲音）。
  // 回到前景就把狀態清掉，下一次點擊重新解鎖。
  const relock = () => {
    stop(); unlocked = false;
    if ("speechSynthesis" in window) { try { speechSynthesis.cancel(); speechSynthesis.resume(); } catch {} }
  };
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") relock(); });
  addEventListener("pageshow", e => { if (e.persisted) relock(); });
  addEventListener("pagehide", () => { unlocked = false; });

  /* ---------- 錄音清單與下載 ---------- */
  const loadList = () => !hasApi() ? Promise.resolve() :
    Auth.api("voices", Auth.session()).then(r => {
      if (!r.ok) return;
      rec = {}; r.voices.forEach(v => { rec[v.key] = { id: v.id, t: v.t }; });
      cleanCache();
    }).catch(() => {});
  const ready = loadList();
  const cacheUrl = id => new URL(`__voice/${id}`, location.href).href;
  const cleanCache = async () => {
    if (!("caches" in window)) return;
    try {
      const c = await caches.open(CACHE), keep = new Set(Object.values(rec).map(v => cacheUrl(v.id)));
      (await c.keys()).forEach(req => { if (!keep.has(req.url)) c.delete(req); });
    } catch {}
  };
  const b64Blob = (data, mime) => { const s = atob(data), a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return new Blob([a], { type: mime }); };
  const fetchRec = id => {
    if (urls[id]) return Promise.resolve(urls[id]);
    if (pending[id]) return pending[id];
    return pending[id] = (async () => {
      let blob = null;
      try { const c = await caches.open(CACHE), hit = await c.match(cacheUrl(id)); if (hit) blob = await hit.blob(); } catch {}
      if (!blob && hasApi()) {
        const r = await Auth.api("voice", { ...Auth.session(), id });
        if (r.ok) {
          blob = b64Blob(r.data, r.mime);
          try { (await caches.open(CACHE)).put(cacheUrl(id), new Response(blob, { headers: { "Content-Type": r.mime } })); } catch {}
        }
      }
      if (!blob) return null;
      return urls[id] = URL.createObjectURL(blob);
    })().catch(() => null).finally(() => { delete pending[id]; });
  };
  // 進遊戲前先把這一週的錄音抓下來，播放時就不用等
  const prefetch = texts => ready.then(() => texts.forEach(t => { const r = rec[key(t)]; if (r) fetchRec(r.id); }));

  /* ---------- 播放 ---------- */
  // 重要：iPad 只允許「在點擊當下、同步」呼叫 audio.play()／speechSynthesis.speak()。
  // 所以第一段一定要同步開始播（中間不能有 await），後面幾段接在 onended 之後播（同一個 Audio 已解鎖）。
  const timeout = (p, ms) => Promise.race([p, new Promise(res => setTimeout(() => res(null), ms))]);
  // 不用等就知道的音源：已下載的錄音 → Kokoro mp3
  const sourceNow = t => {
    const k = key(t), r = rec[k];
    if (r && urls[r.id]) return urls[r.id];
    if (kk[k]) return "audio/kk/" + kk[k];
    return null;
  };
  const playSrc = (src, my) => new Promise((res, rej) => {
    if (my !== seq) return res();
    const done = () => { audio.onended = audio.onerror = null; res(); };
    audio.onended = done; audio.onerror = () => { audio.onended = audio.onerror = null; rej(new Error("audio")); };
    audio.src = src;
    audio.play().catch(e => { audio.onended = audio.onerror = null; rej(e); });
  });
  const stop = () => { seq++; try { audio.pause(); } catch {} audio.onended = audio.onerror = null; };
  const playOne = (t, tts, my) => {
    const fallback = () => (my === seq ? tts(t) : undefined);
    const now = sourceNow(t);
    if (now) return playSrc(now, my).catch(fallback);
    const r = rec[key(t)];
    if (r) return timeout(fetchRec(r.id), 1500).then(u => my !== seq ? null : (u ? playSrc(u, my).catch(fallback) : fallback()));
    return tts(t);
  };
  // texts 依序唸；tts(text) 是內建語音、要回傳唸完的 Promise
  const play = (texts, tts) => {
    stop(); const my = seq, list = texts.filter(Boolean);
    const step = i => (i >= list.length || my !== seq) ? Promise.resolve() : Promise.resolve(playOne(list[i], tts, my)).then(() => step(i + 1));
    return step(0);
  };

  /* ---------- 給錄音畫面用 ---------- */
  const save = async (text, blob) => {
    const k = key(text);
    const data = blob ? await new Promise(res => { const fr = new FileReader(); fr.onload = () => res(String(fr.result).split(",")[1] || ""); fr.readAsDataURL(blob); }) : "";
    const r = await Auth.api("saveVoice", { ...Auth.session(), key: k, mime: blob ? blob.type : "", data });
    if (!r.ok) throw new Error(r.error || "存檔失敗");
    const old = rec[k];
    if (old && urls[old.id]) { URL.revokeObjectURL(urls[old.id]); delete urls[old.id]; }
    if (r.voice) {
      rec[k] = { id: r.voice.id, t: r.voice.t };
      urls[r.voice.id] = URL.createObjectURL(blob);
      try { (await caches.open(CACHE)).put(cacheUrl(r.voice.id), new Response(blob, { headers: { "Content-Type": blob.type } })); } catch {}
    } else delete rec[k];
    cleanCache();
  };

  window.Voice = {
    key, play, stop, prefetch, save, ready,
    canRecord: () => !!hasApi() && !!navigator.mediaDevices && typeof MediaRecorder !== "undefined",
    has: t => key(t) in rec, hasAI: t => key(t) in kk,
  };
})();
