/* 我的小房間 — 用遊戲賺的星星養寵物：買飼料、套裝、房間裝飾
 * 所有角色／套裝／房間／裝飾／食物都是 Figma AI（gpt-image-2.5-sunburst）繪製的透明底 PNG，放在 images/room/。
 * 套裝是「寵物穿著整套衣服」的整張圖（一次穿一套），衣服才會貼合身形。
 * 角色為原創，畫風參考療癒系手繪（細抖動線、粉彩、幾乎無陰影）。 */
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

  /* ---------- 存檔（v3：wearing 改成單一 outfit；舊版的配件存檔直接忽略） ---------- */
  const saved = store.get("pet", {});
  const state = {
    petId: PETS[saved.petId] ? saved.petId : null,
    love: saved.love || 0,
    owned: (saved.owned || []).filter(id => OUTFITS.some(o => o.id === id) || DECOR.some(d => d.id === id)),
    outfit: OUTFITS.some(o => o.id === saved.outfit) ? saved.outfit : null,
    decor: (saved.decor || []).filter(id => DECOR.some(d => d.id === id)),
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

  const renderPet = () => {
    $("#petStage").innerHTML = imgTag(petImg(state.petId, state.outfit), "pet-img");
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
    floatUp(html || "💕", mood === "eat" ? 2 : 3);
    moodTimer = setTimeout(() => el.classList.remove("bounce", "chew"), 1000);
  };
  const bubble = text => {
    const b = $("#petBubble"); b.textContent = text; b.classList.remove("show"); void b.offsetWidth; b.classList.add("show");
  };

  const renderDecor = () => {
    const layer = $("#decorLayer"), under = $("#decorUnder");
    layer.innerHTML = ""; under.innerHTML = "";
    DECOR.filter(d => state.decor.includes(d.id)).forEach(d => {
      const el = h("div", "decor d-" + d.id, imgTag(d.img));
      (d.under ? under : layer).appendChild(el);
    });
  };

  const itemCard = (imgSrc, name, label, { affordable = true, active = false, onClick, big = false }) => {
    const b = h("button", "shop-item" + (active ? " active" : "") + (affordable ? "" : " poor") + (big ? " big" : ""));
    b.append(h("span", "si-ic", imgTag(imgSrc)), h("span", "si-name", name), h("span", "si-btn", label));
    b.onclick = onClick; return b;
  };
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
          if (!own) { if (!buy(o.price, e.currentTarget)) return; state.owned.push(o.id); state.outfit = o.id; bubble("哇！新衣服 ✨"); }
          else state.outfit = wearing ? null : o.id;
          save(); renderPet(); setMood("happy"); renderShop();
        },
      }));
    });
    if (tab === "decor") DECOR.forEach(d => {
      const own = state.owned.includes(d.id), shown = state.decor.includes(d.id);
      list.appendChild(itemCard(d.img, d.name, !own ? `⭐${d.price}` : shown ? "收起來" : "擺出來", {
        affordable: own || stars >= d.price, active: shown,
        onClick: e => {
          if (!own) { if (!buy(d.price, e.currentTarget)) return; state.owned.push(d.id); state.decor.push(d.id); bubble("房間變漂亮了！"); }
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
    renderPet(); renderDecor(); renderShop();
    // 預載這隻寵物的所有套裝圖，切到「套裝」分頁時縮圖不會空白
    OUTFITS.forEach(o => { new Image().src = petImg(state.petId, o.id); });
  };

  /* ---------- 綁定 ---------- */
  $("#btnRoom").onclick = openRoom;
  $("#roomHome").onclick = () => { $("#starTotal").textContent = G.stars(); show("home"); };
  $("#btnChangePet").onclick = renderAdopt;
  $("#adoptClose").onclick = () => $("#adopt").classList.remove("open");
  document.querySelectorAll(".shop-tab").forEach(t => t.onclick = () => { tab = t.dataset.tab; renderShop(); });
  $("#petStage").onclick = () => {
    const ss = G.sentences(); const text = ss[Math.floor(Math.random() * ss.length)];
    setMood("happy"); bubble(text); speak(text);
  };
})();
