# 單字大冒險 — 使用說明

## 怎麼玩
- 電腦：雙擊 `index.html` 就能玩。
- iPad：Safari 開 **https://dorisyu77.github.io/estherEnglish/** → 分享鍵 →「加入主畫面」，之後像 App 一樣全螢幕玩。
- 建議順序：📖 單字卡 → 👂 聽音選圖 → 🃏 翻牌配對 → 🔨 打地鼠 → 🔤 拼字（由易到難）。
- 答錯的字會自動記下，之後出現次數變多；星星會累積在首頁。
- 拼字：「💡 按住看提示」按住時空格會淡淡顯示整個單字，放開就消失，字母還是要自己點；看過提示的那題不給星星。
- 跟唸句型：有設定句型的週，單字卡會顯示句子（🔊 可重唸）；拼字拼對後會唸出句子，跟著唸完按「我唸好了 ➡️」才進下一題。

## 目前單元
| 週次 | 主題 | 句型 | 單字來源 |
|---|---|---|---|
| Week 2 | 工作職位 Jobs | I want to be a ___. | 老師的 Wordwall「JOBS VOB」填字遊戲 |
| Week 1 | 頭髮 Hair | （無） | 課本 |

## 每週換單字（3 步）
1. 打開 `words.js`，把最上面那段 `{ title: ..., words: [...] },` 複製一份貼在 `[` 下一行，改週次標題與單字（en 英文、zh 中文、emoji 暫代圖）。舊的週次留著可以複習（首頁下拉選）。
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
- iPad 若沒有聲音：確認側邊靜音鍵關閉、音量打開。發音用系統內建英文語音。
- `screenshots/`、`figma-originals/` 不進 git（見 `.gitignore`），只留在本機。
