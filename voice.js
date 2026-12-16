/* 發音：媽媽錄音 → iPad 內建語音（Kokoro 預錄 mp3 已關閉，見 USE_KOKORO）
 * - 錄音只存在這台裝置的 IndexedDB（voice-local / rec），不上傳雲端；換裝置或清 Safari 資料就沒了。
 * - Kokoro mp3 由 tools/kokoro-tts.py 在 Mac 產生，audio/kk/index.json 是「文字 → 檔名」對照。
 * - key 規則要跟 tools/kokoro-tts.py、Code.gs 一致：小寫、只留 a-z 0-9 ' 和空白。 */
(() => {
  const key = t => String(t || "").toLowerCase().replace(/[’‘]/g, "'").replace(/[^a-z0-9' ]+/g, " ").replace(/\s+/g, " ").trim();
  const audio = new Audio(); audio.preload = "auto";
  let kk = {}, rec = {}, seq = 0;          // rec: { key: { t } }
  const urls = {};                          // key → blob URL（啟動時一次建好，播放時同步拿得到）

  // 2026-12-16：使用者覺得 Kokoro 發音怪，改回第一版的 iPad 內建語音（Samantha）。
  // 想再開 Kokoro：把 USE_KOKORO 改成 true（mp3 檔都還在 audio/kk/）。
  const USE_KOKORO = false;
  if (USE_KOKORO) fetch("audio/kk/index.json").then(r => r.ok ? r.json() : {}).then(j => { kk = j || {}; }).catch(() => {});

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

  /* ---------- 本機錄音（IndexedDB） ---------- */
  const DB = "voice-local", STORE = "rec";
  const openDb = () => new Promise((res, rej) => {
    if (!("indexedDB" in window)) return rej(new Error("這個瀏覽器不能存錄音"));
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(STORE);
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  });
  const tx = (mode, fn) => openDb().then(db => new Promise((res, rej) => {
    const t = db.transaction(STORE, mode), st = t.objectStore(STORE), out = fn(st);
    t.oncomplete = () => { db.close(); res(out && "result" in out ? out.result : undefined); };
    t.onerror = t.onabort = () => { db.close(); rej(t.error || new Error("存檔失敗")); };
  }));
  const setUrl = (k, blob) => { if (urls[k]) URL.revokeObjectURL(urls[k]); urls[k] = URL.createObjectURL(blob); };
  const ready = openDb().then(db => new Promise(res => {
    const out = {}, cur = db.transaction(STORE, "readonly").objectStore(STORE).openCursor();
    cur.onsuccess = () => { const c = cur.result; if (c) { out[c.key] = c.value; c.continue(); } else { db.close(); res(out); } };
    cur.onerror = () => { db.close(); res(out); };
  })).then(all => {
    Object.entries(all).forEach(([k, v]) => { if (v && v.blob) { rec[k] = { t: v.t }; setUrl(k, v.blob); } });
  }).catch(() => {});
  const prefetch = () => ready; // 錄音都在本機，啟動時已載入

  /* ---------- 播放 ---------- */
  // 重要：iPad 只允許「在點擊當下、同步」呼叫 audio.play()／speechSynthesis.speak()。
  // 所以第一段一定要同步開始播（中間不能有 await），後面幾段接在 onended 之後播（同一個 Audio 已解鎖）。
  // 不用等就知道的音源：本機錄音 →（Kokoro mp3，目前關閉）
  const sourceNow = t => {
    const k = key(t);
    if (urls[k]) return urls[k];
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
    return tts(t);
  };
  // texts 依序唸；tts(text) 是內建語音、要回傳唸完的 Promise
  const play = (texts, tts) => {
    stop(); const my = seq, list = texts.filter(Boolean);
    const step = i => (i >= list.length || my !== seq) ? Promise.resolve() : Promise.resolve(playOne(list[i], tts, my)).then(() => step(i + 1));
    return step(0);
  };

  /* ---------- 給錄音畫面用 ---------- */
  // blob 有值＝存（同一個字只留最新一份）；null＝刪除。只寫本機，不連網。
  const save = async (text, blob) => {
    const k = key(text);
    if (!k) throw new Error("單字格式不對");
    await ready;
    if (blob) {
      const t = Date.now();
      await tx("readwrite", st => st.put({ blob, mime: blob.type, t }, k));
      rec[k] = { t }; setUrl(k, blob);
    } else {
      await tx("readwrite", st => st.delete(k));
      delete rec[k]; if (urls[k]) { URL.revokeObjectURL(urls[k]); delete urls[k]; }
    }
  };

  window.Voice = {
    key, play, stop, prefetch, save, ready,
    // 只播本機錄音（錄完回放用）：播得出來回 true，被擋回 false
    playLocal: t => { stop(); const u = urls[key(t)]; return u ? playSrc(u, seq).then(() => true, () => false) : Promise.resolve(false); },
    canRecord: () => !!navigator.mediaDevices && !!navigator.mediaDevices.getUserMedia && typeof MediaRecorder !== "undefined" && "indexedDB" in window,
    has: t => key(t) in rec, hasAI: t => key(t) in kk,
  };
})();
