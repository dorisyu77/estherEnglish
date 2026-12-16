/* 我的小房間 — 用遊戲賺的星星養寵物：買飼料、套裝、房間裝飾
 * 所有角色／套裝／房間／裝飾／食物都是 Figma AI（gpt-image-2.5-sunburst）繪製的透明底 PNG，放在 images/room/。
 * 套裝是「寵物穿著整套衣服」的整張圖（一次穿一套），衣服才會貼合身形。
 * 角色為原創，畫風參考療癒系手繪（細抖動線、粉彩、幾乎無陰影）。
 * 裝飾買了可以拖到房間任何位置（位置存在 pet.pos，跟著帳號同步）；寵物會自己走動、玩裝飾、睡覺、唸英文。 */
(() => {
  const G = window.Game;
  if (!G) return;
  const { $, h, store, sfx, tone, speak, starBurst, show } = G;
  const IMG = "images/room/";

  const PETS = {
    mochi: { name: "Mochi 小糰鼠" },
    latte: { name: "Latte 奶茶狸" },
    mint: { name: "Mint 薄荷龍" },
  };
  const petImg = (petId, outfit) => `${IMG}pet-${petId}${outfit ? "-" + outfit : ""}.png`;

  /* ---------- 套裝（價格三位數；遊戲得星不變，要存一陣子才買得起） ---------- */
  const OUTFITS = [
    { id: "pajama", name: "睡衣睡帽", price: 220 },
    { id: "rain", name: "黃色雨衣", price: 240 },
    { id: "straw", name: "草帽吊帶褲", price: 260 },
    { id: "dress", name: "蝴蝶結洋裝", price: 280 },
    { id: "winter", name: "毛帽圍巾", price: 300 },
    { id: "prince", name: "皇冠披風", price: 500 },
    { id: "santa", name: "聖誕老人裝", price: 320 },
    { id: "reindeer", name: "馴鹿裝", price: 320 },
  ];

  /* ---------- 飼料 ---------- */
  const FOODS = [
    { id: "riceball", name: "飯糰", price: 100, love: 1 },
    { id: "strawberry", name: "草莓", price: 100, love: 1 },
    { id: "cookie", name: "餅乾", price: 120, love: 1 },
    { id: "pudding", name: "布丁", price: 150, love: 2 },
    { id: "cake", name: "草莓蛋糕", price: 200, love: 3 },
  ].map(f => ({ ...f, img: `${IMG}food-${f.id}.png` }));

  /* ---------- 房間裝飾（固定位置，見 style.css 的 .d-*；under＝畫在寵物下面） ---------- */
  const DECOR = [
    { id: "balloon", name: "愛心氣球", price: 150 },
    { id: "plant", name: "盆栽", price: 180 },
    { id: "painting", name: "掛畫", price: 200 },
    { id: "teddy", name: "熊熊娃娃", price: 220 },
    { id: "rug", name: "圓地毯", price: 250, under: true },
    { id: "curtain", name: "窗簾", price: 280 },
    { id: "lights", name: "星星燈串", price: 300 },
    { id: "bed", name: "軟軟睡墊", price: 400, under: true },
  ].map(d => ({ ...d, img: `${IMG}decor-${d.id}.png` }));

  /* ---------- 聖誕裝飾（def＝預設位置：左上角 x/y 與寬度 w，單位都是房間寬高的 %） ---------- */
  const XMAS = [
    { id: "candycane", name: "拐杖糖", price: 120, def: { x: 13, y: 70, w: 5 } },
    { id: "stocking", name: "聖誕襪", price: 150, def: { x: 33, y: 30, w: 7 } },
    { id: "gingerbread", name: "薑餅人", price: 150, def: { x: 26, y: 74, w: 8 } },
    { id: "wreath", name: "聖誕花圈", price: 200, def: { x: 42, y: 6, w: 11 } },
    { id: "gifts", name: "禮物堆", price: 220, def: { x: 60, y: 72, w: 13 } },
    { id: "snowglobe", name: "雪花球", price: 250, def: { x: 70, y: 62, w: 9 } },
    { id: "snowman", name: "雪人", price: 280, def: { x: 78, y: 50, w: 13 } },
    { id: "tree", name: "聖誕樹", price: 350, def: { x: 16, y: 48, w: 17 } },
  ].map(d => ({ ...d, img: `${IMG}xmas-${d.id}.png` }));
  const ALL_DECOR = [...DECOR, ...XMAS];
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  /* ---------- 存檔（v3：wearing 改成單一 outfit；舊版的配件存檔直接忽略） ---------- */
  const saved = store.get("pet", {});
  const state = {
    petId: PETS[saved.petId] ? saved.petId : null,
    love: saved.love || 0,
    owned: (saved.owned || []).filter(id => OUTFITS.some(o => o.id === id) || ALL_DECOR.some(d => d.id === id)),
    outfit: OUTFITS.some(o => o.id === saved.outfit) ? saved.outfit : null,
    decor: (saved.decor || []).filter(id => ALL_DECOR.some(d => d.id === id)),
    pos: saved.pos && typeof saved.pos === "object" ? saved.pos : {}, // 拖過的裝飾位置 { id: {x, y} }（%）
  };
  state.decor = state.decor.filter(id => state.owned.includes(id));
  const save = () => store.set("pet", state);

  /* ---------- 畫面 ---------- */
  let tab = "food", moodTimer = null;
  const toast = msg => {
    const t = $("#roomToast"); t.textContent = msg; t.classList.remove("show"); void t.offsetWidth; t.classList.add("show");
  };
  const syncStars = () => { $("#roomStars").textContent = G.stars(); };
  const imgTag = (src, cls = "") => `<img class="${cls}" src="${src}" alt="" draggable="false">`;

  /* ---------- 逐格動作：sprite-{pet}[-{outfit}].webp，8 格橫排（見 tools/split-sprites.sh）
   * 0 站、1 走左腳、2 走右腳、3 看旁邊、4 伸懶腰、5 睡、6 睡（吸氣）、7 開心
   * 有 sprite 就全程用 sprite 的影格（站姿也是），畫風才不會跳；沒有就退回靜態 pet-*.png、不做逐格 */
  const F = { stand: 0, walk1: 1, walk2: 2, look: 3, stretch: 4, sleep1: 5, sleep2: 6, happy: 7 };
  const spriteSrc = (petId, outfit) => `${IMG}sprite-${petId}${outfit ? "-" + outfit : ""}.webp`;
  const spriteOk = {}; // src → true / false
  const checkSprite = src => new Promise(res => {
    if (src in spriteOk) return res(spriteOk[src]);
    const im = new Image(); im.onload = () => res(spriteOk[src] = true); im.onerror = () => res(spriteOk[src] = false); im.src = src;
  });
  let frameLoop = null;
  const frame = i => { const sp = $("#petStage .pet-sprite"); if (sp) sp.style.backgroundPositionX = (i / 7 * 100) + "%"; };
  const pose = name => { clearInterval(frameLoop); frameLoop = null; frame(F[name]); };
  const playFrames = (names, ms) => {
    clearInterval(frameLoop); let k = 0; frame(F[names[0]]);
    frameLoop = setInterval(() => { k = (k + 1) % names.length; frame(F[names[k]]); }, ms);
  };
  const renderPet = () => {
    const src = spriteSrc(state.petId, state.outfit), flip = brain.facing < 0 ? " flip" : "";
    const stg = $("#petStage");
    stg.innerHTML = imgTag(petImg(state.petId, state.outfit), "pet-img" + flip) + `<div class="pet-sprite${flip}"></div>`;
    stg.classList.toggle("has-sprite", spriteOk[src] === true);
    $("#petStage .pet-sprite").style.backgroundImage = `url("${src}")`;
    if (frameLoop === null) frame(F[brain.sleeping ? "sleep1" : "stand"]);
    if (!(src in spriteOk)) checkSprite(src).then(ok => { if (ok && src === spriteSrc(state.petId, state.outfit)) stg.classList.add("has-sprite"); });
    const lv = Math.floor(state.love / 5) + 1, n = state.love % 5;
    $("#petName").textContent = PETS[state.petId].name;
    $("#petLove").innerHTML = `Lv.${lv} ` + "❤️".repeat(n) + "🤍".repeat(5 - n);
  };
  // 表情用動畫表現：eat＝咀嚼＋飄出食物圖，happy＝跳一下＋飄愛心
  const floatUp = (html, n = 3) => {
    const area = $(".pet-area");
    for (let i = 0; i < n; i++) {
      const f = h("div", "pet-float", html);
      f.style.left = 25 + Math.random() * 40 + "%"; f.style.animationDelay = i * .18 + "s";
      area.appendChild(f); setTimeout(() => f.remove(), 1600 + i * 180);
    }
  };
  const setMood = (mood, html) => {
    clearTimeout(moodTimer);
    const el = $("#petStage"); el.classList.remove("bounce", "chew"); void el.offsetWidth;
    el.classList.add(mood === "eat" ? "chew" : "bounce");
    if (mood !== "eat" && !brain.sleeping) pose("happy");
    floatUp(html || "💕", mood === "eat" ? 2 : 3);
    moodTimer = setTimeout(() => { el.classList.remove("bounce", "chew"); if (!brain.sleeping && !el.classList.contains("walking")) pose("stand"); }, 1000);
  };
  const bubble = text => {
    const b = $("#petBubble"); b.textContent = text;
    // 寵物走到房間邊邊時，把對話框往中間推，避免被房間切掉（left 以 pet-area 寬＝房間 50% 計）
    const px = brain.x;
    b.style.left = 50 + (clamp(px, 38, 62) - px) * 2 + "%"; b.classList.remove("show"); void b.offsetWidth; b.classList.add("show");
  };

  /* ---------- 裝飾：可以拖到房間任何位置；越靠下面的越前面 ---------- */
  let dragging = false;
  const depth = el => { // 依物件底邊算前後順序，寵物也用同一套（見 placePet）
    if (el.classList.contains("under")) return;
    const sr = $(".room-scene").getBoundingClientRect(), r = el.getBoundingClientRect();
    if (sr.height) el.style.zIndex = 10 + Math.round((r.bottom - sr.top) / sr.height * 100);
  };
  const placeAt = (el, p) => Object.assign(el.style, { left: p.x + "%", top: p.y + "%", right: "auto", bottom: "auto" });
  const enableDrag = (el, id) => {
    el.onpointerdown = e => {
      e.preventDefault();
      const sr = $(".room-scene").getBoundingClientRect(), r = el.getBoundingClientRect();
      const offX = e.clientX - r.left, offY = e.clientY - r.top;
      const maxX = Math.max(0, 100 - r.width / sr.width * 100), maxY = Math.max(0, 100 - r.height / sr.height * 100);
      let p = null;
      el.setPointerCapture(e.pointerId); el.classList.add("dragging"); dragging = true; brainPause();
      el.onpointermove = ev => {
        p = { x: clamp((ev.clientX - offX - sr.left) / sr.width * 100, 0, maxX), y: clamp((ev.clientY - offY - sr.top) / sr.height * 100, 0, maxY) };
        placeAt(el, p); depth(el);
      };
      el.onpointerup = el.onpointercancel = () => {
        el.onpointermove = el.onpointerup = el.onpointercancel = null;
        el.classList.remove("dragging"); dragging = false;
        if (p) { state.pos[id] = { x: +p.x.toFixed(1), y: +p.y.toFixed(1) }; save(); tone([523, 784], 0.06); }
      };
    };
  };
  const renderDecor = () => {
    const layer = $("#decorLayer"), under = $("#decorUnder");
    layer.innerHTML = ""; under.innerHTML = "";
    ALL_DECOR.filter(d => state.decor.includes(d.id)).forEach(d => {
      const el = h("div", "decor d-" + d.id + (d.under ? " under" : ""), imgTag(d.img));
      el.dataset.id = d.id;
      if (d.def) { el.style.width = d.def.w + "%"; placeAt(el, d.def); }
      if (state.pos[d.id]) placeAt(el, state.pos[d.id]);
      enableDrag(el, d.id);
      (d.under ? under : layer).appendChild(el);
    });
    requestAnimationFrame(() => document.querySelectorAll("#decorLayer .decor").forEach(depth));
  };

  const itemCard = (imgSrc, name, label, { affordable = true, active = false, onClick, big = false }) => {
    const b = h("button", "shop-item" + (active ? " active" : "") + (affordable ? "" : " poor") + (big ? " big" : ""));
    b.append(h("span", "si-ic", imgTag(imgSrc)), h("span", "si-name", name), h("span", "si-btn", label));
    b.onclick = onClick; return b;
  };
  /* ---------- 寵物自己活動：走來走去、跑去玩裝飾、東張西望、伸懶腰、睡覺、唸英文 ---------- */
  const brain = { x: 50, y: 1, facing: 1, sleeping: false, timer: null, zzz: null, waits: [], lastTalk: Date.now(), lastSleep: Date.now() };
  const roomOpen = () => $("#room").classList.contains("active");
  const later = (ms, fn) => { const t = setTimeout(fn, ms); brain.waits.push(t); return t; };
  const clearWaits = () => { brain.waits.forEach(clearTimeout); brain.waits = []; };
  const stage = () => $("#petStage");
  const placePet = (dur = 0) => {
    const a = $(".pet-area");
    a.style.transitionDuration = dur + "s";
    a.style.left = brain.x + "%"; a.style.bottom = brain.y + "%";
    a.style.zIndex = 10 + Math.round(100 - brain.y);
  };
  const setFacing = dir => {
    brain.facing = dir;
    document.querySelectorAll("#petStage .pet-img, #petStage .pet-sprite").forEach(el => el.classList.toggle("flip", dir < 0));
  };
  const walkTo = (x, y, done) => {
    x = clamp(x, 22, 78); y = clamp(y, 1, 10);
    const d = Math.hypot(x - brain.x, (y - brain.y) * 2);
    if (d < 3) return done();
    setFacing(x < brain.x ? -1 : 1);
    const dur = Math.max(1.2, d * 0.09);
    brain.x = x; brain.y = y;
    stage().classList.add("walking"); placePet(dur); playFrames(["walk1", "stand", "walk2", "stand"], 170);
    later(dur * 1000, () => { stage().classList.remove("walking"); pose("stand"); done(); });
  };
  const wake = () => {
    if (!brain.sleeping) return;
    brain.sleeping = false; clearInterval(brain.zzz); stage().classList.remove("sleeping"); pose("stand");
  };
  const anim = (cls, ms, done) => {
    const s = stage(); s.classList.remove(cls); void s.offsetWidth; s.classList.add(cls);
    later(ms, () => { s.classList.remove(cls); done && done(); });
  };
  const ACTIONS = {
    walk: done => walkTo(22 + Math.random() * 56, 1 + Math.random() * 9, () => later(400, done)),
    play: done => {
      const els = [...document.querySelectorAll("#decorLayer .decor, #decorUnder .decor")];
      if (!els.length) return ACTIONS.walk(done);
      const el = els[Math.floor(Math.random() * els.length)];
      const sr = $(".room-scene").getBoundingClientRect(), r = el.getBoundingClientRect();
      const cx = (r.left + r.width / 2 - sr.left) / sr.width * 100;
      const side = cx > 50 ? -14 : 14; // 站在裝飾旁邊（靠房間中間那一側）
      walkTo(cx + side, brain.y, () => {
        setFacing(side > 0 ? -1 : 1);
        pose("happy"); anim("bounce", 600); floatUp(["❤️", "🎵", "✨", "💕"][Math.floor(Math.random() * 4)], 3);
        later(1000, () => pose("stand")); later(1500, done);
      });
    },
    look: done => {
      const f = brain.facing;
      pose("look"); setFacing(-f);
      later(1100, () => { setFacing(f); later(1100, () => { pose("stand"); setFacing(-f); later(700, done); }); });
    },
    stretch: done => { pose("stretch"); later(1400, () => { pose("stand"); later(300, done); }); },
    hop: done => { pose("happy"); anim("bounce", 600); floatUp("✨", 2); later(700, () => pose("stand")); later(900, done); },
    sleep: done => {
      brain.sleeping = true; brain.lastSleep = Date.now(); stage().classList.add("sleeping"); playFrames(["sleep1", "sleep2"], 1100);
      floatUp("💤", 1); brain.zzz = setInterval(() => floatUp("💤", 1), 1800);
      later(12000 + Math.random() * 8000, () => { wake(); ACTIONS.stretch(done); });
    },
    talk: done => {
      const ss = G.sentences(); const text = ss[Math.floor(Math.random() * ss.length)];
      brain.lastTalk = Date.now(); pose("happy"); anim("bounce", 600); bubble(text); speak(text);
      later(900, () => pose("stand"));
      later(3000, done);
    },
  };
  const pickAction = () => {
    if (Date.now() - brain.lastTalk > 45000 && Math.random() < 0.5) return "talk";
    const w = { walk: 4, play: state.decor.length ? 3 : 0, look: 2, stretch: 1, hop: 1, sleep: Date.now() - brain.lastSleep > 60000 ? 1.5 : 0 };
    let r = Math.random() * Object.values(w).reduce((a, b) => a + b, 0);
    for (const k in w) { if ((r -= w[k]) < 0) return k; }
    return "walk";
  };
  const brainNext = (ms = 2500 + Math.random() * 4500) => {
    clearTimeout(brain.timer);
    brain.timer = setTimeout(() => {
      if (!roomOpen() || !state.petId) return brainStop();
      if (document.hidden || dragging) return brainNext();
      ACTIONS[pickAction()](() => brainNext());
    }, ms);
  };
  const brainPause = (ms = 6000) => { // 小朋友在操作時先停下來，等一下再繼續
    clearWaits(); stage().classList.remove("walking"); if (!brain.sleeping) pose("stand");
    // 走到一半停下：把位置定在目前畫面上的地方
    const a = $(".pet-area"), sr = $(".room-scene").getBoundingClientRect(), r = a.getBoundingClientRect();
    if (sr.width) { brain.x = (r.left + r.width / 2 - sr.left) / sr.width * 100; brain.y = (sr.bottom - r.bottom) / sr.height * 100; placePet(0); }
    brainNext(ms);
  };
  const brainStop = () => { clearTimeout(brain.timer); clearWaits(); wake(); stage().classList.remove("walking"); pose("stand"); };
  const brainStart = () => { brainStop(); placePet(0); brainNext(3000); };

  const buy = (price, el) => {
    if (!G.spend(price)) { sfx.bad(); toast(`還差 ${price - G.stars()} 顆星星，再玩遊戲賺星星吧！⭐`); return false; }
    syncStars(); tone([880, 1175], 0.09); starBurst(el); return true;
  };

  const renderShop = () => {
    document.querySelectorAll(".shop-tab").forEach(t => t.classList.toggle("active", t.dataset.tab === tab));
    const list = $("#shopList"); list.innerHTML = "";
    const stars = G.stars();
    if (tab === "food") FOODS.forEach(f => list.appendChild(itemCard(f.img, f.name, `⭐${f.price} 餵牠`, {
      affordable: stars >= f.price,
      onClick: e => {
        if (!buy(f.price, e.currentTarget)) return;
        brainPause(); wake();
        const lvBefore = Math.floor(state.love / 5);
        state.love += f.love; save(); renderPet();
        setMood("eat", imgTag(f.img)); setTimeout(() => { renderPet(); setMood("happy"); }, 900);
        bubble("好好吃！");
        if (Math.floor(state.love / 5) > lvBefore) setTimeout(() => { sfx.win(); starBurst($("#petStage")); bubble("升級了！最喜歡你了 💕"); }, 1000);
        renderShop();
      },
    })));
    if (tab === "clothes") OUTFITS.forEach(o => {
      const own = state.owned.includes(o.id), wearing = state.outfit === o.id;
      list.appendChild(itemCard(petImg(state.petId, o.id), o.name, !own ? `⭐${o.price}` : wearing ? "脫下" : "穿上", {
        affordable: own || stars >= o.price, active: wearing, big: true,
        onClick: e => {
          brainPause(); wake();
          if (!own) { if (!buy(o.price, e.currentTarget)) return; state.owned.push(o.id); state.outfit = o.id; bubble("哇！新衣服 ✨"); }
          else state.outfit = wearing ? null : o.id;
          save(); renderPet(); setMood("happy"); renderShop();
        },
      }));
    });
    if (tab === "decor" || tab === "xmas") (tab === "decor" ? DECOR : XMAS).forEach(d => {
      const own = state.owned.includes(d.id), shown = state.decor.includes(d.id);
      list.appendChild(itemCard(d.img, d.name, !own ? `⭐${d.price}` : shown ? "收起來" : "擺出來", {
        affordable: own || stars >= d.price, active: shown,
        onClick: e => {
          brainPause(); wake();
          if (!own) { if (!buy(d.price, e.currentTarget)) return; state.owned.push(d.id); state.decor.push(d.id); bubble(tab === "xmas" ? "聖誕快樂！🎄 可以拖去擺喔" : "房間變漂亮了！可以拖去擺喔"); }
          else state.decor = shown ? state.decor.filter(x => x !== d.id) : [...state.decor, d.id];
          save(); renderDecor(); setMood("happy"); renderShop();
        },
      }));
    });
  };

  /* ---------- 領養 ---------- */
  const renderAdopt = () => {
    const box = $("#adoptList"); box.innerHTML = "";
    Object.keys(PETS).forEach(id => {
      const b = h("button", "adopt-card" + (state.petId === id ? " active" : ""));
      b.innerHTML = imgTag(petImg(id)) + `<span>${PETS[id].name}</span>`;
      b.onclick = () => { state.petId = id; save(); $("#adopt").classList.remove("open"); sfx.win(); openRoom(); bubble("你好！請多指教 💕"); };
      box.appendChild(b);
    });
    $("#adoptClose").hidden = !state.petId;
    $("#adopt").classList.add("open");
  };

  const openRoom = () => {
    show("room"); syncStars();
    if (!state.petId) return renderAdopt();
    renderPet(); renderDecor(); renderShop(); brainStart();
    // 預載這隻寵物的所有套裝圖，切到「套裝」分頁時縮圖不會空白
    OUTFITS.forEach(o => { new Image().src = petImg(state.petId, o.id); });
  };

  /* ---------- 綁定 ---------- */
  /* ---------- 首頁小屋前的寵物：同一套逐格 sprite，原地待機（不走動），點牠進小房間 ---------- */
  const home = { timer: null, waits: [] };
  const homeActive = () => $("#home").classList.contains("active");
  const homeLater = (ms, fn) => home.waits.push(setTimeout(fn, ms));
  const homeFrame = name => { const sp = $("#homePetBtn .pet-sprite"); if (sp) sp.style.backgroundPositionX = (F[name] / 7 * 100) + "%"; };
  const homeFlip = on => document.querySelectorAll("#homePetBtn .pet-sprite, #homePetBtn .pet-img").forEach(el => el.classList.toggle("flip", on));
  const homeBubble = text => {
    const b = $("#homeBubble"); b.textContent = text; b.classList.remove("show"); void b.offsetWidth; b.classList.add("show");
  };
  const HOME_IDLE = {
    look: () => { homeFrame("look"); homeFlip(Math.random() < 0.5); homeLater(1400, () => { homeFrame("stand"); homeFlip(false); }); },
    happy: () => {
      const btn = $("#homePetBtn"); homeFrame("happy"); btn.classList.remove("bounce"); void btn.offsetWidth; btn.classList.add("bounce");
      homeLater(700, () => { homeFrame("stand"); btn.classList.remove("bounce"); });
    },
    stretch: () => { homeFrame("stretch"); homeLater(1300, () => homeFrame("stand")); },
    talk: () => {
      homeBubble(["一起玩吧！", "今天學新單字嗎？", "我在這裡等你 💕", PETS[state.petId].name.split(" ")[0] + " 想玩遊戲！"][Math.floor(Math.random() * 4)]);
      HOME_IDLE.happy();
    },
  };
  const homeTick = () => {
    clearTimeout(home.timer);
    home.timer = setTimeout(() => {
      if (!homeActive() || !state.petId) return; // 離開首頁就停；回首頁時 renderHomePet 會重新開始
      if (!document.hidden) { const k = Object.keys(HOME_IDLE); HOME_IDLE[k[Math.floor(Math.random() * k.length)]](); }
      homeTick();
    }, 3000 + Math.random() * 3000);
  };
  const renderHomePet = () => {
    clearTimeout(home.timer); home.waits.forEach(clearTimeout); home.waits = [];
    // 小屋跟著季節換（12 月是積雪＋花圈版）；用 JS 設 src，非聖誕季不會下載聖誕圖
    const houseSrc = document.documentElement.dataset.season === "xmas" ? "images/home/house-xmas.png" : "images/home/house.png";
    const house = $("#homeHouse img"); if (house.getAttribute("src") !== houseSrc) house.src = houseSrc;
    const has = !!state.petId;
    $("#homePetBtn").hidden = !has; $("#homeAdopt").hidden = has;
    if (!has) return;
    const btn = $("#homePetBtn"), src = spriteSrc(state.petId, state.outfit);
    btn.querySelector(".pet-img").src = petImg(state.petId, state.outfit);
    btn.querySelector(".pet-sprite").style.backgroundImage = `url("${src}")`;
    btn.classList.toggle("has-sprite", spriteOk[src] === true);
    if (!(src in spriteOk)) checkSprite(src).then(ok => { if (ok && src === spriteSrc(state.petId, state.outfit)) btn.classList.add("has-sprite"); });
    homeFrame("stand"); homeFlip(false);
    homeTick();
  };
  const goHome = () => { brainStop(); $("#starTotal").textContent = G.stars(); show("home"); renderHomePet(); };

  $("#btnRoom").onclick = openRoom;
  $("#homeHouse").onclick = openRoom;
  $("#homePetBtn").onclick = openRoom;
  $("#homeAdopt").onclick = openRoom;
  $("#roomHome").onclick = goHome;
  // 從遊戲回首頁（game.js 的按鈕）也要讓寵物重新開始待機
  ["#btnHome", "#btnBack", "#recHome"].forEach(id => $(id).addEventListener("click", () => setTimeout(renderHomePet, 0)));
  renderHomePet();
  $("#btnChangePet").onclick = () => { brainStop(); renderAdopt(); };
  $("#adoptClose").onclick = () => { $("#adopt").classList.remove("open"); brainStart(); };
  document.querySelectorAll(".shop-tab").forEach(t => t.onclick = () => { tab = t.dataset.tab; renderShop(); });
  $("#petStage").onclick = () => {
    const wasAsleep = brain.sleeping;
    brainPause(); wake();
    if (wasAsleep) { bubble("嗯…早安！☀️"); setMood("happy", "✨"); return; }
    const ss = G.sentences(); const text = ss[Math.floor(Math.random() * ss.length)];
    brain.lastTalk = Date.now(); setMood("happy"); bubble(text); speak(text);
  };
})();
