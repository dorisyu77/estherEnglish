/* 單字大冒險 — 五種模式共用一份 words.js */
(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const h = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const sleep = ms => new Promise(r => setTimeout(r, ms));

  /* ---------- 儲存（localStorage 失效也能玩） ---------- */
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} window.Auth && Auth.changed(k); }, // 有登入就同步到試算表
  };
  let totalStars = store.get("stars", 0);
  const mistakes = store.get("mistakes", {}); // { word: 次數 }
  const addStars = n => { totalStars += n; store.set("stars", totalStars); $("#starTotal").textContent = totalStars; };
  const miss = w => { mistakes[w.en] = (mistakes[w.en] || 0) + 1; store.set("mistakes", mistakes); };
  const hit = w => { if (mistakes[w.en]) { mistakes[w.en] = Math.max(0, mistakes[w.en] - 0.5); store.set("mistakes", mistakes); } };
  // 錯越多次的字越常出現
  const weightedOrder = (words, n) => {
    const pool = [];
    words.forEach(w => { const k = 1 + Math.min(3, Math.ceil(mistakes[w.en] || 0)); for (let i = 0; i < k; i++) pool.push(w); });
    const out = []; let last = null;
    const base = shuffle(words); // 先保證每個字至少一次
    base.forEach(w => out.push(w));
    while (out.length < n) { const w = pool[Math.floor(Math.random() * pool.length)]; if (w !== last) { out.push(w); last = w; } }
    return out.slice(0, n);
  };

  /* ---------- 發音與音效 ---------- */
  // 每次唸都重新拿 voice：iPad 從背景回來後，之前拿到的 voice 物件會失效（用了就沒聲音）
  const pickVoice = () => {
    const vs = speechSynthesis.getVoices().filter(v => /^en[-_]US/i.test(v.lang));
    return vs.find(v => /Samantha|Google US|Ava|Allison/i.test(v.name)) || vs[0] || null;
  };
  // 內建語音唸一段，唸完才 resolve（最多等 8 秒，避免 iPad 偶爾不回 onend 卡住）
  const tts = (text, rate = 0.8) => new Promise(res => {
    if (!("speechSynthesis" in window)) return res();
    try { speechSynthesis.resume(); } catch {}
    const u = new SpeechSynthesisUtterance(text), voice = pickVoice();
    u.lang = "en-US"; u.rate = rate; if (voice) u.voice = voice;
    const t = setTimeout(res, 8000); u.onend = u.onerror = () => { clearTimeout(t); res(); };
    speechSynthesis.speak(u);
  });
  // 依序唸多段（只在開頭打斷一次），例：先唸單字再唸句子。
  // 有錄音／Kokoro mp3 就播音檔（voice.js），沒有才用內建語音
  const speakSeq = (texts, rate = 0.8) => {
    if ("speechSynthesis" in window) speechSynthesis.cancel();
    if (window.Voice) return Voice.play(texts, t => tts(t, rate));
    texts.filter(Boolean).reduce((p, t) => p.then(() => tts(t, rate)), Promise.resolve());
  };
  const speak = (text, rate = 0.8) => speakSeq([text], rate);
  // 音效：AudioContext 只能在點擊當下建立／恢復；iPad 切背景回來會變 interrupted，要在下一次點擊 resume。
  let actx = null;
  const AC = window.AudioContext || window.webkitAudioContext;
  const wakeAudio = () => {
    if (!AC) return;
    try {
      if (!actx || actx.state === "closed") actx = new AC();
      if (actx.state !== "running") actx.resume().catch(() => {});
    } catch {}
  };
  ["touchend", "click", "keydown"].forEach(ev => addEventListener(ev, wakeAudio, { capture: true }));
  const tone = (freqs, dur = 0.12, type = "sine") => {
    try {
      if (!actx) wakeAudio();
      if (actx.state !== "running") actx.resume().catch(() => {});
      freqs.forEach((f, i) => {
        const o = actx.createOscillator(), g = actx.createGain(), t = actx.currentTime + i * dur;
        o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0.18, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur * 1.4);
        o.connect(g).connect(actx.destination); o.start(t); o.stop(t + dur * 1.5);
      });
    } catch {}
  };
  const sfx = { ok: () => tone([660, 880, 1320]), bad: () => tone([300, 220], 0.15, "triangle"), win: () => tone([523, 659, 784, 1047, 1319], 0.13) };

  const starBurst = (el) => {
    const r = el ? el.getBoundingClientRect() : { left: innerWidth / 2, top: innerHeight / 2, width: 0, height: 0 };
    for (let i = 0; i < 6; i++) {
      const s = h("div", "fx", "⭐");
      s.style.left = r.left + r.width / 2 - 24 + "px"; s.style.top = r.top + r.height / 2 - 24 + "px";
      s.style.setProperty("--dx", (Math.random() * 240 - 120) + "px"); s.style.setProperty("--dy", (-80 - Math.random() * 160) + "px");
      $("#starFx").appendChild(s); setTimeout(() => s.remove(), 950);
    }
  };

  /* ---------- 圖片：有 images/<word>.png 就用，沒有就顯示 emoji＋中文 ---------- */
  const imgOK = {};
  const imgSrc = w => w.img || `images/${w.en.trim().replace(/\s+/g, "-")}.png`; // 片語：空白→-（mop the floor → mop-the-floor.png）
  const preload = words => Promise.all(words.map(w => new Promise(res => {
    if (w.en in imgOK) return res();
    const i = new Image(); i.onload = () => { imgOK[w.en] = true; res(); }; i.onerror = () => { imgOK[w.en] = false; res(); }; i.src = imgSrc(w);
  })));
  // showZh：沒圖時是否顯示中文（聽音選圖/拼字需要提示）
  const picture = (w, cls = "card", showZh = true) => {
    const c = h("div", cls);
    if (imgOK[w.en]) { const i = h("img"); i.src = imgSrc(w); i.alt = ""; i.draggable = false; c.appendChild(i); }
    else { c.appendChild(h("div", "emo", w.emoji || "❓")); if (showZh) c.appendChild(h("div", "zh", w.zh)); }
    return c;
  };

  /* ---------- 畫面切換 ---------- */
  const show = id => { document.querySelectorAll(".screen").forEach(s => s.classList.toggle("active", s.id === id)); };
  let words = [], week = null, currentMode = null, cleanup = null, roundId = 0;
  /* ---------- 跟唸句型：week.sentence 的 ___ 換成單字，母音開頭自動 a → an ---------- */
  const esc = t => t.replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const sentenceFor = w => {
    let tpl = w.sentence || (week && week.sentence);
    if (!tpl) return null;
    if (!tpl.includes("___")) return { text: tpl, html: esc(tpl) };
    if (/^[aeiou]/i.test(w.en)) tpl = tpl.replace(/\b([Aa]) ___/, "$1n ___");
    const [pre, post] = tpl.split("___");
    return { text: pre + w.en + post, html: esc(pre) + "<b>" + esc(w.en) + "</b>" + esc(post) };
  };
  const sentenceRow = sent => {
    const row = h("div", "sentence-row");
    const t = h("div", "sentence", sent.html);
    const say = h("button", "speak-btn small", "🔊"); say.setAttribute("aria-label", "唸句子"); say.onclick = () => speak(sent.text);
    row.append(t, say); return row;
  };
  const stage = () => $("#stage");
  const hud = html => { $("#hud").innerHTML = html; };
  const stop = () => { roundId++; if (cleanup) { cleanup(); cleanup = null; } if ("speechSynthesis" in window) speechSynthesis.cancel(); window.Voice && Voice.stop(); };

  const finish = (stars, text) => {
    stop(); addStars(stars); sfx.win();
    $("#resultEmoji").textContent = stars >= 8 ? "🏆" : stars >= 4 ? "🎉" : "💪";
    $("#resultText").textContent = text;
    $("#resultStars").textContent = stars ? "⭐".repeat(Math.min(stars, 15)) + (stars > 15 ? ` ×${stars}` : "") : "下次一定可以！";
    show("result"); starBurst();
  };

  /* ===== 模式 0：單字卡 ===== */
  function modeCards() {
    let i = 0;
    const render = () => {
      const w = words[i], s = stage(); s.innerHTML = "";
      hud(`<span>${i + 1} / ${words.length}</span>`);
      const sent = sentenceFor(w);
      const card = picture(w, sent ? "card flash has-sent" : "card flash", false);
      card.onclick = () => speak(w.en);
      s.appendChild(card);
      s.appendChild(h("div", "flash-word", w.en));
      s.appendChild(h("div", "flash-zh", w.zh));
      if (sent) s.appendChild(sentenceRow(sent));
      const row = h("div", "row");
      const prev = h("button", "btn alt", "⬅️"), say = h("button", "speak-btn", "🔊"), next = h("button", "btn", i === words.length - 1 ? "完成 ✅" : "➡️");
      prev.onclick = () => { if (i > 0) { i--; render(); } };
      say.onclick = () => speak(w.en);
      next.onclick = () => { if (i < words.length - 1) { i++; render(); } else finish(1, "單字都看過了！"); };
      row.append(prev, say, next); s.appendChild(row);
      speakSeq([w.en, sent && sent.text]);
    };
    render();
  }

  /* ===== 模式 1：聽音選圖 ===== */
  function modeListen() {
    const rounds = weightedOrder(words, Math.max(8, words.length));
    let r = 0, stars = 0;
    const my = roundId;
    const ask = () => {
      if (my !== roundId) return;
      if (r >= rounds.length) return finish(stars, `答對 ${stars} / ${rounds.length} 題`);
      const target = rounds[r];
      const opts = shuffle([target, ...shuffle(words.filter(w => w !== target)).slice(0, Math.min(3, words.length - 1))]);
      hud(`<span>${r + 1} / ${rounds.length}</span><span>⭐ ${stars}</span>`);
      const s = stage(); s.innerHTML = "";
      const say = h("button", "speak-btn", "🔊"); say.onclick = () => speak(target.en);
      s.appendChild(say);
      const grid = h("div", "choices"); let locked = false, firstTry = true;
      opts.forEach(w => {
        const c = picture(w, "card", true);
        c.setAttribute("role", "button"); c.dataset.en = w.en;
        c.onclick = async () => {
          if (locked) return;
          if (w === target) {
            locked = true; c.classList.add("ok"); sfx.ok(); starBurst(c);
            if (firstTry) { stars++; hit(target); }
            speak(target.en); await sleep(1100); r++; ask();
          } else {
            firstTry = false; miss(target); sfx.bad(); c.classList.remove("bad"); void c.offsetWidth; c.classList.add("bad");
            await sleep(500); speak(target.en);
          }
        };
        grid.appendChild(c);
      });
      s.appendChild(grid);
      setTimeout(() => my === roundId && speak(target.en), 250);
    };
    ask();
  }

  /* ===== 模式 2：翻牌配對 ===== */
  function modeMatch() {
    const set = shuffle(words).slice(0, Math.min(6, words.length));
    const cards = shuffle(set.flatMap(w => [{ w, kind: "pic" }, { w, kind: "word" }]));
    let open = [], moves = 0, pairs = 0;
    const upd = () => hud(`<span>步數 ${moves}</span><span>${pairs} / ${set.length} 對</span>`);
    upd();
    const s = stage(); s.innerHTML = "";
    const grid = h("div", "match-grid"); s.appendChild(grid);
    cards.forEach(c => {
      const b = h("button", "flip"); b.dataset.en = c.w.en;
      const inner = h("div", "inner");
      const back = h("div", "face back", "❓");
      const front = c.kind === "pic" ? picture(c.w, "face front card", false) : (() => { const f = h("div", "face front card"); f.appendChild(h("div", c.w.en.length > 10 ? "en long" : "en", c.w.en)); return f; })();
      inner.append(back, front); b.appendChild(inner);
      b.onclick = async () => {
        if (b.classList.contains("open") || open.length >= 2) return;
        b.classList.add("open"); speak(c.w.en); open.push({ b, c });
        if (open.length === 2) {
          moves++; upd();
          const [a, d] = open;
          if (a.c.w === d.c.w) {
            await sleep(400); a.b.classList.add("done"); d.b.classList.add("done"); sfx.ok(); starBurst(d.b); hit(a.c.w);
            pairs++; upd(); open = [];
            if (pairs === set.length) { await sleep(700); const st = Math.max(1, set.length * 2 - Math.max(0, moves - set.length)); finish(Math.min(st, set.length + 2), `${moves} 步完成配對！`); }
          } else {
            await sleep(1000); sfx.bad(); a.b.classList.remove("open"); d.b.classList.remove("open"); open = [];
          }
        }
      };
      grid.appendChild(b);
    });
  }

  /* ===== 模式 3：打地鼠 ===== */
  function modeWhack() {
    const s = stage(); s.innerHTML = "";
    let time = 60, score = 0, combo = 0, target = null;
    const my = roundId;
    const top = h("div", "whack-target");
    const say = h("button", "speak-btn", "🔊"); say.onclick = () => target && speak(target.en);
    const label = h("div", null, "找出聽到的單字！");
    top.append(say, label); s.appendChild(top);
    const grid = h("div", "holes"); s.appendChild(grid);
    const holes = Array.from({ length: 9 }, (_, i) => { const b = h("button", "hole"); b.dataset.i = i; grid.appendChild(b); return b; });
    const upd = () => hud(`<span>⏱ ${time}</span><span>⭐ ${score}</span>${combo >= 2 ? `<span>🔥 ×${combo}</span>` : ""}`);
    const newTarget = () => { target = words[Math.floor(Math.random() * words.length)]; speak(target.en); };
    const popUp = () => {
      const free = holes.filter(b => !b.classList.contains("up"));
      if (!free.length) return;
      const b = free[Math.floor(Math.random() * free.length)];
      const showTarget = !holes.some(x => x.classList.contains("up") && x.dataset.en === target.en) && Math.random() < 0.5;
      const w = showTarget ? target : words[Math.floor(Math.random() * words.length)];
      b.innerHTML = ""; const m = picture(w, "mole card", true); b.appendChild(m); b.dataset.en = w.en;
      requestAnimationFrame(() => b.classList.add("up"));
      clearTimeout(b._t); b._t = setTimeout(() => b.classList.remove("up"), 1700);
    };
    holes.forEach(b => b.onclick = () => {
      if (!b.classList.contains("up") || my !== roundId) return;
      b.classList.remove("up"); clearTimeout(b._t);
      if (b.dataset.en === target.en) {
        combo++; score += combo >= 3 ? 2 : 1; sfx.ok(); starBurst(b); hit(target); newTarget();
      } else {
        combo = 0; time = Math.max(0, time - 3); sfx.bad(); miss(target); speak(target.en);
      }
      upd();
    });
    newTarget(); upd();
    const popT = setInterval(popUp, 800);
    const clock = setInterval(() => { time--; upd(); if (time <= 0) finish(score, `打到 ${score} 分！`); }, 1000);
    cleanup = () => { clearInterval(popT); clearInterval(clock); holes.forEach(b => clearTimeout(b._t)); };
  }

  /* ===== 模式 4：拼字 ===== */
  function modeSpell() {
    const rounds = weightedOrder(words, words.length);
    let r = 0, stars = 0;
    const my = roundId;
    const next = () => {
      if (my !== roundId) return;
      if (r >= rounds.length) return finish(stars, `拼對 ${stars} / ${rounds.length} 個字`);
      const w = rounds[r], letters = w.en.split("");
      const isGap = i => letters[i] === " "; // 片語的空白：預先留好、不用拼
      const nLetters = letters.filter(ch => ch !== " ").length;
      const size = nLetters > 11 ? " xl" : nLetters > 8 ? " long" : "";
      let pos = 0, mistakesHere = 0;
      const skipGaps = () => { while (pos < letters.length && isGap(pos)) pos++; };
      hud(`<span>${r + 1} / ${rounds.length}</span><span>⭐ ${stars}</span>`);
      const s = stage(); s.innerHTML = "";
      const top = h("div", "row");
      const pic = picture(w, "card spell-pic", true); pic.onclick = () => speak(w.en);
      const say = h("button", "speak-btn", "🔊"); say.onclick = () => speak(w.en);
      const hint = h("button", "btn alt hint-btn", "💡 按住看提示");
      top.append(pic, say, hint); s.appendChild(top);
      // 空格依「字」分組，片語太長時只會在字與字之間換行
      const slots = h("div", "slots" + size); const slotEls = [];
      let group = h("div", "slot-word"); slots.appendChild(group);
      letters.forEach(ch => {
        if (ch === " ") { const g = h("div", "slot gap"); slots.appendChild(g); slotEls.push(g); group = h("div", "slot-word"); slots.appendChild(group); }
        else { const sl = h("div", "slot"); group.appendChild(sl); slotEls.push(sl); }
      });
      s.appendChild(slots);
      let order = shuffle(letters.map((ch, i) => ({ ch, i })).filter(o => o.ch !== " "));
      if (order.length > 1 && order.every((o, k) => k === 0 || o.i > order[k - 1].i)) order = order.reverse();
      const tiles = h("div", "tiles" + size); s.appendChild(tiles);
      const place = tile => {
        tile.classList.add("used");
        const sl = slotEls[pos]; sl.textContent = letters[pos]; sl.classList.add("filled"); pos++; skipGaps();
        if (pos === letters.length) {
          if (mistakesHere === 0) { stars++; hit(w); }
          sfx.ok(); starBurst(slots); hideGhost();
          const sent = sentenceFor(w);
          if (!sent) { speak(w.en); setTimeout(() => { r++; next(); }, 1300); return; }
          // 有句型：顯示句子＋唸出來，等她跟唸完按「我唸好了」才下一題
          hint.disabled = true; tiles.remove();
          const done = h("div", "spell-done");
          done.appendChild(sentenceRow(sent));
          const go = h("button", "btn", "我唸好了 ➡️");
          go.onclick = () => { if (my !== roundId) return; r++; next(); };
          done.appendChild(go); s.appendChild(done);
          setTimeout(() => my === roundId && speakSeq([w.en, sent.text]), 500);
        }
      };
      order.forEach(o => {
        const t = h("button", "tile", o.ch);
        t.onclick = () => {
          if (t.classList.contains("used") || pos >= letters.length) return;
          if (o.ch === letters[pos]) { tone([700 + pos * 40], 0.08); place(t); }
          else { mistakesHere++; miss(w); sfx.bad(); t.classList.remove("bad"); void t.offsetWidth; t.classList.add("bad"); }
        };
        tiles.appendChild(t);
      });
      // 提示：按住時在空格裡淡淡顯示整個單字，放開就消失；字母仍要自己點（看過提示這題就不給星星）
      let peeked = false;
      const showGhost = e => {
        if (e) e.preventDefault();
        if (pos >= letters.length) return;
        if (!peeked) { peeked = true; mistakesHere++; }
        slotEls.forEach((sl, i) => {
          if (i >= pos && !isGap(i) && !sl.querySelector(".ghost")) sl.appendChild(h("span", "ghost", letters[i]));
        });
      };
      const hideGhost = () => slots.querySelectorAll(".ghost").forEach(g => g.remove());
      hint.addEventListener("pointerdown", e => { try { hint.setPointerCapture(e.pointerId); } catch {} showGhost(e); });
      ["pointerup", "pointercancel", "lostpointercapture"].forEach(ev => hint.addEventListener(ev, hideGhost));
      hint.addEventListener("keydown", e => { if (e.key === " " || e.key === "Enter") showGhost(e); });
      hint.addEventListener("keyup", hideGhost);
      hint.addEventListener("contextmenu", e => e.preventDefault());
      setTimeout(() => my === roundId && speak(w.en), 250);
    };
    next();
  }

  const MODES = {
    cards: ["📖 單字卡", modeCards], listen: ["👂 聽音選圖", modeListen], match: ["🃏 翻牌配對", modeMatch],
    whack: ["🔨 打地鼠", modeWhack], spell: ["🔤 拼字", modeSpell],
  };
  const start = async mode => {
    stop(); currentMode = mode;
    await preload(words);
    $("#playTitle").textContent = MODES[mode][0];
    show("play"); MODES[mode][1]();
  };

  /* ---------- 首頁 ---------- */
  const sel = $("#weekSelect");
  WEEKS.forEach((wk, i) => { const o = h("option"); o.value = i; o.textContent = wk.title; sel.appendChild(o); });
  sel.value = Math.min(store.get("week", 0), WEEKS.length - 1);
  const weekTexts = () => [...new Set(words.flatMap(w => [w.en, sentenceFor(w)?.text]).filter(Boolean))];
  const setWeek = () => { week = WEEKS[+sel.value]; words = week.words; store.set("week", +sel.value); preload(words); window.Voice && Voice.prefetch(weekTexts()); };
  sel.onchange = setWeek; setWeek();
  $("#starTotal").textContent = totalStars;
  document.querySelectorAll(".mode").forEach(b => b.onclick = () => start(b.dataset.mode));
  $("#btnHome").onclick = () => { stop(); show("home"); };
  $("#btnBack").onclick = () => show("home");
  $("#btnAgain").onclick = () => start(currentMode);
  document.addEventListener("dblclick", e => e.preventDefault(), { passive: false });

  /* ---------- 給小房間（room.js）用：星星錢包與共用工具 ---------- */
  window.Game = {
    $, h, store, sfx, tone, speak, starBurst, show,
    stars: () => totalStars,
    spend: n => { if (totalStars < n) return false; addStars(-n); return true; },
    sentences: () => words.map(w => sentenceFor(w)?.text || w.en),
    weekTexts, weekTitle: () => week && week.title, speak,
  };
})();
