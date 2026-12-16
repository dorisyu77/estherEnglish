/* 錄我的聲音：逐字錄音 → 只存這台裝置（voice.js 的 Voice.save → IndexedDB）。瀏覽器能錄音時才出現。
 * iPad 重點：錄完一定要先關麥克風再播放，不然 iOS 停在「錄音模式」，回放會沒聲音／很小聲。 */
(() => {
  const G = window.Game, V = window.Voice;
  const { $, h } = G;
  const btn = $("#btnRecord");
  if (!V || !V.canRecord()) return;
  btn.hidden = false;

  const MAX_MS = 6000;
  let stream = null, active = null; // active: { row, mr, chunks, timer }
  const pickMime = () => ["audio/mp4", "audio/webm;codecs=opus", "audio/webm"].find(m => MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(m)) || "";
  // 每段錄音各自開一條麥克風 stream，錄完就關（不重用，避免換字時關到新那條）
  const getStream = async () => {
    // 不開 echoCancellation／noiseSuppression：iOS 會因此切到通話模式、壓低之後的播放音量
    stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    return stream;
  };
  const release = (s = stream) => { if (s) s.getTracks().forEach(t => t.stop()); if (s === stream) stream = null; };

  const setState = (row, text) => {
    const done = V.has(text);
    row.classList.toggle("done", done);
    row.querySelector(".st").textContent = done ? "✓ 我的聲音" : (V.hasAI(text) ? "AI 語音" : "內建語音");
    row.querySelector(".del-btn").disabled = !done;
  };

  const stopRec = () => { if (active && active.mr.state !== "inactive") active.mr.stop(); };
  let starting = false;
  const startRec = async (row, text) => {
    if (starting) return; // 還在開麥克風：忽略連點
    if (active) { const same = active.row === row; stopRec(); if (same) return; }
    G.speak(""); V.stop();
    let s;
    starting = true;
    try { s = await getStream(); } catch { row.querySelector(".st").textContent = "麥克風沒開"; return; } finally { starting = false; }
    const mime = pickMime(), chunks = [];
    const mr = mime ? new MediaRecorder(s, { mimeType: mime }) : new MediaRecorder(s);
    active = { row, mr, chunks };
    row.classList.add("recording"); row.querySelector(".rec-btn").textContent = "■"; row.querySelector(".st").textContent = "錄音中…";
    mr.ondataavailable = e => { if (e.data && e.data.size) chunks.push(e.data); };
    mr.onstop = async () => {
      if (active && active.mr === mr) { clearTimeout(active.timer); active = null; }
      row.classList.remove("recording"); row.querySelector(".rec-btn").textContent = "●";
      release(s); // 先關麥克風，iOS 才會回到正常播放模式
      const blob = new Blob(chunks, { type: (mr.mimeType || mime || "audio/mp4").split(";")[0] });
      if (blob.size < 1500) { row.querySelector(".st").textContent = "太短了，再錄一次"; return; }
      row.querySelector(".st").textContent = "存檔中…";
      try { await V.save(text, blob); } catch (e) { row.querySelector(".st").textContent = e.message || "存檔失敗"; return; }
      setState(row, text);
      // 回放一次剛錄的；被 iPad 擋住就請她按 ▶（真的點擊一定能播）
      if (!(await V.playLocal(text))) row.querySelector(".st").textContent = "✓ 已存，按 ▶ 聽聽看";
    };
    mr.start();
    active.timer = setTimeout(stopRec, MAX_MS);
  };

  const del = async (row, text) => {
    row.querySelector(".st").textContent = "刪除中…";
    try { await V.save(text, null); } catch (e) { row.querySelector(".st").textContent = e.message || "刪除失敗"; return; }
    setState(row, text);
  };

  const render = () => {
    $("#recWeek").textContent = G.weekTitle() || "";
    const list = $("#recList"); list.innerHTML = "";
    G.weekTexts().forEach(text => {
      const row = h("div", "rec-row");
      const isSentence = /\s\S+\s/.test(text) && /[.?!]$/.test(text);
      row.append(h("div", "txt", `${text.replace(/[&<>]/g, "")}<small>${isSentence ? "句子" : "單字"}</small>`), h("div", "st"));
      const play = h("button", "play-btn", "▶"); play.setAttribute("aria-label", "聽聽看"); play.onclick = () => G.speak(text);
      const rec = h("button", "rec-btn", "●"); rec.setAttribute("aria-label", "錄音"); rec.onclick = () => startRec(row, text);
      const d = h("button", "del-btn", "🗑"); d.setAttribute("aria-label", "刪掉錄音"); d.onclick = () => del(row, text);
      row.append(play, rec, d); list.appendChild(row);
      setState(row, text);
    });
  };

  btn.onclick = async () => { G.show("recorder"); render(); await V.ready; render(); };
  $("#recHome").onclick = () => { stopRec(); release(); V.stop(); G.show("home"); };
})();
