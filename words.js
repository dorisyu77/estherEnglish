// ★ 單字現在改 Google 試算表的「words」頁籤（一列一個字），遊戲重新整理就會更新，不用改這個檔。★
// 這個檔只是備援：沒設定 config.js 的 SHEET_API、或第一次開就沒網路時才會用到。
// en：英文（小寫）  zh：中文  emoji：還沒有圖片時顯示的小圖示（可省略）
// 圖片放 images/ 資料夾，檔名 = 英文單字.png（例：images/hair.png；片語空白換成 -，例：images/mop-the-floor.png），有圖就自動用圖。
// sentence：跟著唸的句型（可省略），___ 會換成單字；母音開頭的字會自動把 "a ___" 改成 "an"。
//           單一個字也可以寫自己的 sentence 蓋掉整句。
const WEEKS = [
  {
    title: "Week 3 家事 Chores",
    sentence: "I ___ every day.",
    words: [
      { en: "mop the floor",      zh: "拖地",     emoji: "🧹" },
      { en: "wash the dishes",    zh: "洗碗",     emoji: "🍽️" },
      { en: "fold the clothes",   zh: "摺衣服",   emoji: "👕" },
      { en: "take out the trash", zh: "倒垃圾",   emoji: "🗑️" },
      { en: "make the bed",       zh: "整理床鋪", emoji: "🛏️" },
      { en: "feed the pet",       zh: "餵寵物",   emoji: "🐱" },
      { en: "water the plants",   zh: "澆花",     emoji: "🪴" },
    ],
  },
  {
    title: "Week 2 工作職位 Jobs",
    sentence: "I want to be a ___.",
    words: [
      { en: "mechanic",     zh: "修車技師", emoji: "🔧" },
      { en: "dentist",      zh: "牙醫",     emoji: "🦷" },
      { en: "firefighter",  zh: "消防員",   emoji: "🚒" },
      { en: "pilot",        zh: "飛行員",   emoji: "✈️" },
      { en: "chef",         zh: "廚師",     emoji: "👩‍🍳" },
      { en: "veterinarian", zh: "獸醫",     emoji: "🐶" },
      { en: "hairdresser",  zh: "美髮師",   emoji: "💇‍♀️" },
      { en: "engineer",     zh: "工程師",   emoji: "👷" },
    ],
  },
  {
    title: "Week 1 頭髮 Hair",
    words: [
      { en: "hair",     zh: "頭髮",     emoji: "💇‍♀️" },
      { en: "long",     zh: "長的",     emoji: "📏" },
      { en: "short",    zh: "短的",     emoji: "✂️" },
      { en: "curly",    zh: "捲的",     emoji: "🌀" },
      { en: "straight", zh: "直的",     emoji: "📐" },
      { en: "braided",  zh: "編辮子的", emoji: "🎀" },
      { en: "blond",    zh: "金色的",   emoji: "👱‍♀️" },
      { en: "dark",     zh: "深色的",   emoji: "🌑" },
    ],
  },
];
