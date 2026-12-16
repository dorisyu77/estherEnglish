/* 帳號登入＋進度同步到 Google 試算表（透過 apps-script/Code.gs 的網頁應用程式）
 * - 登入後才載入 game.js / room.js：它們一開始就讀 localStorage，所以要先把該帳號的進度灌進去。
 * - 星星（stars）、小房間（pet）、錯字（mistakes）一有變動就排程上傳（2 秒防抖，離開頁面立刻送）。
 * - 沒網路：照樣能玩，進度先記在本機（dirty），下次連上再補送。
 * - config.js 的 SHEET_API 留空＝不登入，跟以前一樣只存本機。 */
(() => {
  const SYNC_KEYS = ["stars", "pet", "mistakes"];
  const $ = s => document.querySelector(s);
  const ls = {
    get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
    del(k) { try { localStorage.removeItem(k); } catch {} },
  };
  const api = (action, data, keepalive = false) =>
    fetch(SHEET_API, {
      method: "POST", keepalive, redirect: "follow",
      headers: { "Content-Type": "text/plain;charset=utf-8" }, // 不觸發 CORS preflight
      body: JSON.stringify({ action, ...data }),
    }).then(r => r.json());

  let session = ls.get("session", null); // { username, token }
  let timer = null, started = false;

  /* ---------- 進度 ---------- */
  const localProgress = () => ({ stars: ls.get("stars", 0), pet: ls.get("pet", {}), mistakes: ls.get("mistakes", {}) });
  const applyProgress = p => { ls.set("stars", p.stars || 0); ls.set("pet", p.pet || {}); ls.set("mistakes", p.mistakes || {}); ls.del("dirty"); };
  const flush = (keepalive = false) => {
    clearTimeout(timer); timer = null;
    if (!session || !ls.get("dirty", false)) return Promise.resolve();
    return api("save", { ...session, ...localProgress() }, keepalive)
      .then(r => { if (r.ok) ls.del("dirty"); else if (r.relogin) logout(false); })
      .catch(() => {}); // 沒網路：保留 dirty，下次再送
  };
  const changed = k => {
    if (!session || !SYNC_KEYS.includes(k)) return;
    ls.set("dirty", true);
    clearTimeout(timer); timer = setTimeout(flush, 2000);
  };
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") flush(true); });
  addEventListener("online", () => flush());

  /* ---------- 單字：試算表 words 頁籤 → 快取 → words.js ---------- */
  // game.js 初始化時就用 WEEKS 建下拉選單，所以一定要在載入 game.js 前換好（WEEKS 是 const，就地替換內容）
  const useWeeks = weeks => {
    if (!Array.isArray(weeks) || !weeks.length) return false;
    WEEKS.splice(0, WEEKS.length, ...weeks); return true;
  };
  const wordsReady = !SHEET_API ? Promise.resolve() :
    Promise.race([
      api("words", {}).then(r => { if (r.ok && useWeeks(r.weeks)) { ls.set("wordsCache", r.weeks); return true; } }),
      new Promise(res => setTimeout(res, 8000)), // 太慢就先用快取
    ]).catch(() => {}).then(ok => { if (!ok) useWeeks(ls.get("wordsCache", null)); });

  /* ---------- 啟動遊戲 ---------- */
  const loadScript = src => new Promise((res, rej) => { const s = document.createElement("script"); s.src = src; s.onload = res; s.onerror = rej; document.body.appendChild(s); });
  const startGame = async () => {
    $("#userBar").hidden = !session;
    if (session) $("#userName").textContent = session.username;
    if (!started) {
      started = true;
      await wordsReady;
      await loadScript("voice.js");
      await loadScript("game.js");
      await loadScript("room.js");
      await loadScript("recorder.js");
    }
    document.querySelectorAll(".screen").forEach(s => s.classList.toggle("active", s.id === "home"));
  };

  const logout = (save = true) => {
    const done = () => {
      ls.del("session"); SYNC_KEYS.forEach(ls.del); ls.del("dirty");
      location.reload();
    };
    save ? flush().finally(done) : done();
  };

  /* ---------- 登入／註冊畫面 ---------- */
  let tab = "login";
  const setTab = t => {
    tab = t;
    document.querySelectorAll(".login-tab").forEach(b => b.classList.toggle("active", b.dataset.tab === t));
    $("#loginPass2Row").hidden = t !== "register";
    $("#loginSubmit").textContent = t === "register" ? "註冊並開始 ✨" : "登入 🚀";
    $("#loginPass").autocomplete = t === "register" ? "new-password" : "current-password";
    $("#loginMsg").textContent = "";
  };
  const showLogin = msg => {
    document.querySelectorAll(".screen").forEach(s => s.classList.toggle("active", s.id === "login"));
    setTab(tab);
    if (msg) $("#loginMsg").textContent = msg;
  };
  const submit = async e => {
    e.preventDefault();
    const username = $("#loginUser").value.trim(), password = $("#loginPass").value;
    const msg = $("#loginMsg"), btn = $("#loginSubmit");
    if (!/^\S{2,20}$/.test(username)) return (msg.textContent = "帳號要 2–20 個字，不能有空白");
    if (password.length < 4) return (msg.textContent = "密碼至少 4 個字");
    if (tab === "register" && password !== $("#loginPass2").value) return (msg.textContent = "兩次密碼不一樣喔");
    btn.disabled = true; msg.textContent = "連線中…";
    try {
      // 註冊時把這台裝置原本的進度帶進新帳號（登出會清掉，所以不會把別人的星星帶走）
      const r = await api(tab, tab === "register" ? { username, password, ...localProgress() } : { username, password });
      if (!r.ok) { msg.textContent = r.error || "失敗了，再試一次"; return; }
      session = { username: r.username, token: r.token };
      ls.set("session", session);
      applyProgress(r);
      $("#loginPass").value = $("#loginPass2").value = "";
      startGame();
    } catch {
      msg.textContent = "連不上網路，等一下再試試看";
    } finally {
      btn.disabled = false;
    }
  };

  $("#loginForm").addEventListener("submit", submit);
  document.querySelectorAll(".login-tab").forEach(b => b.onclick = () => setTab(b.dataset.tab));
  $("#btnLogout").onclick = () => logout(true);

  window.Auth = { changed, api, session: () => session };

  /* ---------- 開機 ---------- */
  (async () => {
    if (!SHEET_API) return startGame(); // 沒設定後端：不登入
    if (!session) return showLogin();
    try {
      if (ls.get("dirty", false)) await flush(); // 本機有沒送出的進度 → 先上傳
      else {
        const r = await api("load", session);
        if (r.ok) applyProgress(r);
        else if (r.relogin) { ls.del("session"); session = null; return showLogin("請重新登入"); }
      }
    } catch {} // 沒網路：用本機進度
    startGame();
  })();
})();
