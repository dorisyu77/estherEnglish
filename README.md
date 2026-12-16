# 單字大冒險 — 使用說明

## 怎麼玩
- 電腦：雙擊 `index.html` 就能玩。
- iPad：Safari 開 **https://dorisyu77.github.io/estherEnglish/** → 分享鍵 →「加入主畫面」，之後像 App 一樣全螢幕玩。
- 建議順序：📖 單字卡 → 👂 聽音選圖 → 🃏 翻牌配對 → 🔨 打地鼠 → 🔤 拼字（由易到難）。
- 答錯的字會自動記下，之後出現次數變多；星星會累積在首頁。
- 拼字：「💡 按住看提示」按住時空格會淡淡顯示整個單字，放開就消失，字母還是要自己點；看過提示的那題不給星星。
- 🐾 我的小房間（首頁粉紅按鈕）：玩遊戲賺的星星可以拿來花——首頁顯示的是**剩下可用的星星**。
  - 第一次進去先選一隻小夥伴（Mochi 小糰鼠／Latte 奶茶狸／Mint 薄荷龍，之後可按「🔄 換寵物」）。
  - 🍙 飼料 100–200⭐：餵了會開心，好感度愛心集滿 5 顆升一級。
  - 👗 套裝 220–500⭐（6 套）：一次穿一套，買過可以自由穿上／脫下；買一次三隻寵物都能穿。
  - 🪴 裝飾 150–400⭐（8 個）：買了直接擺進房間，可收起來／再擺出來。
  - 價格是三位數、遊戲得星不變，要存一陣子才買得起。
  - 摸摸寵物，牠會唸本週的句子給你聽。
  - 所有角色、套裝、房間、裝飾、食物都由 Figma AI（gpt-image-2.5-sunburst）繪製，放在 `images/room/`；prompt 見 `prompts.md`。
- 跟唸句型：有設定句型的週，單字卡會顯示句子（🔊 可重唸）；拼字拼對後會唸出句子，跟著唸完按「我唸好了 ➡️」才進下一題。

## 目前單元
| 週次 | 主題 | 句型 | 單字來源 |
|---|---|---|---|
| Week 4 | 家裡 House | There is a ___ in my house. | 老師的 Wordwall「house voc」＋試算表 words 頁籤 |
| Week 3 | 家事 Chores（片語） | I ___ every day. | 老師的 Wordwall「chores voc」 |
| Week 2 | 工作職位 Jobs | I want to be a ___. | 老師的 Wordwall「JOBS VOB」填字遊戲 |
| Week 1 | 頭髮 Hair | （無） | 課本 |

## 帳號登入＋Google 試算表記錄（星星、小房間、錯字）
- 開遊戲先看到登入畫面，可「註冊新帳號」；每個人的星星／寵物／套裝／裝飾／錯字各自存在試算表 `users` 分頁，換 iPad 登入同一帳號就接得上。
- 試算表只存**加鹽雜湊**，看不到明碼。忘記密碼：試算表上方選單「**單字遊戲 → 重設密碼**」，輸入帳號和新密碼（或把那一列 `passHash` 清空，下次用任何密碼登入就變成新密碼）。改帳號名稱：直接改 `username` 格。想補星星：直接改 `stars` 欄。
- 第一次註冊會把這台裝置原本的星星帶進新帳號；登出會清掉本機進度，下一個人不會拿到別人的星星。
- 沒網路照樣能玩，進度先存在本機，連上網再自動補送。
- 安裝（一次）：
  1. 打開試算表 → 擴充功能 → Apps Script → 貼上 `apps-script/Code.gs` 全文 → 儲存；上方函式選 `setupWords` →「執行」一次（建立 `words` 頁籤並放入 Week 1–4）。
  2. 部署 → 新增部署作業 → 網頁應用程式；執行身分「我」、存取「所有人」→ 授權 → 複製 `/exec` 網址。
  3. 網址貼到 `config.js` 的 `SHEET_API` → commit ＋ push。
  4. 試算表「共用」改成「限制」（只有自己看得到）。
- `config.js` 的 `SHEET_API` 留空 = 不登入、只存本機（舊玩法）。

## 季節背景
- 每年 12 月，首頁和題目畫面會自動換成聖誕背景（雪地小鎮、積雪小屋、松枝花環）；1/1 起自動換回。
- 網址加 `?season=xmas` 或 `?season=none` 可以強制切換。
- 主畫面 App icon：12 月「加入主畫面」會拿到三隻寵物戴聖誕帽的版本，其他月份是一般版。iPad 只在加入當下抓 icon，要換請刪掉捷徑重新加入。

## 發音
- 播放順序：**媽媽錄音 → iPad 內建語音**（跟第一版一樣的 Samantha 聲音）。沒錄音的字就用內建語音。
- Kokoro AI 語音目前**關閉**（2026-12-16 覺得發音怪）；mp3 還留在 `audio/kk/`，要再開就把 `voice.js` 的 `USE_KOKORO` 改成 `true`。
- 錄音：登入後，首頁帳號旁按「🎙️ 錄音」，逐字按 ● 錄、再按一次停止，錄完會自動回放一次（沒聲音就按 ▶）。
  - 錄音**只存在錄的那台 iPad（那個瀏覽器）**，不上傳雲端；登出不會刪掉。
  - 換 iPad、刪掉 Safari 網站資料，錄音就沒了，要重錄。
  - 以前存到 Google 雲端「單字大冒險-錄音」的檔案不再使用（`apps-script/Code.gs` 的錄音功能保留但沒在用）。
- Kokoro AI 語音：免費、開源，在 Mac 上產生 mp3。每週在試算表加了新字之後，跑一次再 push：
  `tools/.venv/bin/python tools/kokoro-tts.py`（只會補還沒有的字）。
  - 第一次安裝：`python3.14 -m venv tools/.venv && tools/.venv/bin/pip install --ignore-requires-python kokoro-onnx`。
  - 模型放 `tools/models/`：`kokoro-v1.0.int8.onnx`、`voices-v1.0.bin`，來源是 kokoro-onnx 的 GitHub release `model-files-v1.0`。
  - 這兩個資料夾都不進 git。

## 每週換單字：改試算表 `words` 頁籤（不用改程式、不用 push）
- 一列一個字：`單元 | 句型 | 英文 | 中文 | emoji`，新單元直接往下加列；「單元」相同就是同一單元，遊戲裡最新的單元排最上面。
- 「句型」該單元填一次就好（例 `I want to be a ___.`，母音開頭自動 an）；不需要就留空。片語也可以（`take out the trash`）。
- 改完 iPad 重新整理就是新單字。新字沒圖會先顯示 emoji＋中文；要圖就跟 Claude 說「幫新單字生圖」（Figma 生圖後 push）。
- `words.js` 只剩備援用途（沒設定 `SHEET_API` 或第一次開就沒網路）。

## 舊方法：改 words.js（沒設定 SHEET_API 時）
1. 打開 `words.js`，把最上面那段 `{ title: ..., words: [...] },` 複製一份貼在 `[` 下一行，改週次標題與單字（en 英文、zh 中文、emoji 暫代圖；片語也可以，例 `take out the trash`，拼字時空白會自動空出來）。舊的週次留著可以複習（首頁下拉選）。
   - 想要跟唸句型就加一行 `sentence: "I want to be a ___.",`：`___` 會換成單字，母音開頭的字自動變 `an`（an engineer）。不寫就不顯示句型。
   - 某個字句子要特別寫，可以在那個字加自己的 `sentence` 蓋掉整句。
2. 圖片：請 Claude 透過 Figma MCP 的 AI 生圖自動產生（同畫風、512×512，存進 `images/單字.png`，原圖備份在 `figma-originals/`；Figma 檔「英文背單字圖卡」在 ocms DS 團隊）。也可自己照 `prompts.md` 生。沒放圖也能玩，會先用 emoji＋中文代替。
3. commit ＋ push 到 GitHub `main`，GitHub Pages 約 1–2 分鐘後自動更新，iPad 重新整理就是新單字。
   - 懶人法：直接拍課本頁或給 Wordwall 連結給 Claude，說「新增下一個單元」。

## 第一次開 GitHub Pages（只要做一次）
1. 到 https://github.com/dorisyu77/estherEnglish → **Settings** → 左側 **Pages**。
2. Source 選 **Deploy from a branch**，Branch 選 **main**、資料夾 **/ (root)** → **Save**。
3. 等 1–2 分鐘，打開 https://dorisyu77.github.io/estherEnglish/ 確認能玩。
   - 免費帳號的 private repo 不能開 Pages，要把 repo 設成 public（或升級 GitHub Pro）。

## 小提醒
- iPad 若沒有聲音：確認側邊靜音鍵關閉、音量打開。
- 切到別的 App／鎖屏再回來：**點一下畫面**聲音就會恢復，不用再登出重登。
- 改完聲音相關程式，跑同層 `../verify/`（不進 git）：標準見 `verify/README.md`，迴圈規則見 `verify/LOOP.md`。
- `screenshots/`、`figma-originals/` 不進 git（見 `.gitignore`），只留在本機。
