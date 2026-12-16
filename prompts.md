# Figma AI 生圖 prompt（Week 1 頭髮 Hair）

## 使用方式
1. Figma → Actions（⌘K 或工具列 ✨）→ **Make an image**，貼下方 prompt。
2. **先生 `hair` 當基準圖**，滿意後其餘 7 張都沿用同一段「共用風格」，畫風才會一致。
3. 圖框設 **512×512**，選取圖 → Export → PNG，檔名 = 英文單字（`hair.png`、`long.png` …），放進 `game/images/`。
4. 放好後告訴我，我會統一尺寸並出一張對照總表檢查。

## 共用風格（每條都要帶）
```
Cute flat vector illustration for a children's English flashcard, one little girl character (or boy where noted), simple shapes, soft pastel colors, thick clean outlines, centered, plain white background, no text, no letters, square 1:1
```

## 各單字 prompt（共用風格接在後面）
| 檔名 | Prompt |
|---|---|
| hair.png | `Back view of a girl's head showing her shiny brown hair, the hair is the focus of the picture, ` + 共用風格 |
| long.png | `A smiling girl with very long hair reaching down to her waist, ` + 共用風格 |
| short.png | `A cheerful little boy with very short hair, ` + 共用風格 |
| curly.png | `A smiling girl with big bouncy curly hair, lots of round curls, ` + 共用風格 |
| straight.png | `A smiling girl with perfectly straight sleek hair hanging down, ` + 共用風格 |
| braided.png | `A smiling girl with two long braided pigtails, braids clearly visible, ` + 共用風格 |
| blond.png | `A smiling girl with bright golden blond hair, ` + 共用風格 |
| dark.png | `A smiling boy with dark black hair, ` + 共用風格 |

> 每週新單字：照「共用風格」＋一句描述該字特徵即可；請我產生新一週的 prompt 也行。

---

# Week 2 工作職位 Jobs（Figma MCP generate_image，gpt-image-2.5-flare，1024→縮 512）
共用風格同上（"one character" 版，獸醫加 "with a dog"、美髮師兩人）。基準圖：`mechanic`。

| 檔名 | Prompt 前段（後接共用風格） |
|---|---|
| mechanic.png | `A smiling young mechanic in blue overalls and cap holding a big wrench, standing next to a car tire, ` |
| dentist.png | `A friendly dentist in a white coat and face mask holding a small dental mirror, with a big shiny white tooth beside her, ` |
| firefighter.png | `A brave smiling firefighter in a red helmet and yellow-red fire suit spraying water from a fire hose, ` |
| pilot.png | `A smiling pilot in a navy pilot uniform and captain hat with wings badge, standing in front of a small airplane, ` |
| chef.png | `A smiling chef in a tall white chef hat and white chef jacket holding a frying pan and a wooden spoon, ` |
| veterinarian.png | `A kind veterinarian (animal doctor) in a white coat with a stethoscope checking a happy little puppy, ` |
| hairdresser.png | `A smiling hairdresser in an apron holding scissors and a comb, cutting the hair of a happy girl sitting in a salon chair, ` |
| engineer.png | `A smiling engineer wearing a yellow hard hat and orange safety vest holding a rolled blueprint, with a few gears beside him, ` |

---

# Week 3 家事 Chores（Figma MCP generate_image，gpt-image-2.5-flare，1024→縮 512）
共用風格同上（"one character" 版）。基準圖：`mop-the-floor`。檔名 = 片語空白換成 `-`。

| 檔名 | Prompt 前段（後接共用風格） |
|---|---|
| mop-the-floor.png | `A smiling little girl mopping a shiny wet floor with a mop and a small bucket beside her, ` |
| wash-the-dishes.png | `A smiling little girl washing dishes at a kitchen sink with soap bubbles, holding a plate and a sponge, ` |
| fold-the-clothes.png | `A smiling little girl folding clothes on a table, a neat stack of folded T-shirts beside her, ` |
| take-out-the-trash.png | `A smiling little boy carrying a tied trash bag out to a green trash can, ` |
| make-the-bed.png | `A smiling little girl making her bed, spreading a neat blanket and placing a fluffy pillow on a small bed, ` |
| feed-the-pet.png | `A smiling little girl feeding her happy pet cat, pouring food into a pet bowl on the floor, ` |
| water-the-plants.png | `A smiling little boy watering green potted plants and flowers with a watering can, water drops falling, ` |

---

# 小房間 v3（Figma MCP generate_image，**gpt-image-2.5-sunburst**）
- 2026-12-10 用同一個 Mochi prompt 比較 flare／sunburst／gemini-3.1-flash-image，選 sunburst（手繪抖動線最明顯、頭大身小）。
- 畫風尾段（全部共用）：`soft hand-drawn picture-book style, thin slightly wobbly dark-brown pencil outline, very simple shapes, pale pastel colors with flat fill, almost no shading, gentle and cozy, kawaii healing mood, plain pure white background, no text`
- 角色尾段（寵物／套裝加在畫風尾段前）：`tiny chubby round creature, big soft round head merged with a small body, two tiny dot eyes, tiny mouth, light pink blush, stubby arms and legs, front view standing, full body centered with margin around`
- 套裝圖 = 角色描述 + `wearing …` + 角色尾段 + 畫風尾段（寵物穿著整套一起畫，衣服才貼身）。
- 後製：白底從四角＋上下中點 floodfill 去背（`-alpha set -fuzz 5%`）；寵物圖不縮放、只把腳底對齊 y=1000 後縮成 512；裝飾／食物 trim 後最長邊 384（燈串寬 1024）；背景 1024×768 不去背。

| 角色 | 描述 |
|---|---|
| mochi（基準） | `A tiny white mouse character with two round ears with pale pink insides and a thin pink tail` |
| latte | `A tiny milk-tea beige raccoon dog (tanuki) character with small round brown ears, light brown patches around the eyes, a cream muzzle and a fluffy striped tail` |
| mint | `A tiny mint green baby dinosaur character with three small soft rounded spikes on top of its head, a pale cream belly and a short chubby tail` |

| 套裝 id | wearing … |
|---|---|
| straw | `a small straw sun hat with a pink ribbon on its head and light blue overalls with a tiny flower on the bib` |
| pajama | `pale blue striped pajamas and a matching droopy pale blue nightcap with a white pompom on its head` |
| winter | `a cozy soft red knitted beanie with a pompom on its head and a red knitted scarf wrapped snugly around its neck with the two ends hanging down in front` |
| dress | `a big pink bow on top of its head and a little pastel pink dress with a white round collar` |
| rain | `a pastel yellow raincoat with the hood up over its head (ears poking out) and small yellow rain boots` |
| prince | `a small golden crown on its head and a short lavender purple cape tied at the neck with a round gold clasp, the cape draping over its shoulders and behind its body` |

| 檔名 | Prompt 前段（後接畫風尾段） |
|---|---|
| bg.png（1536×1152 要求，回 1280×960） | `An empty cozy little room interior seen straight from the front, flat front-facing wall taking the upper 60 percent with very pale cream wallpaper with tiny soft dots, a simple small square window with a pale blue sky and a soft cloud on the upper left part of the wall, light honey wooden floor planks on the lower 40 percent, the floor center left completely empty, no furniture, no characters, no decorations, light paper-like texture` |
| decor-rug | `A round fluffy pastel lavender rug with a soft white scalloped border, seen from a low front angle so it looks like a flat wide oval on the floor` |
| decor-bed | `A small round plump pastel pink pet cushion bed with a soft puffy rim and an empty middle, seen from a low front angle` |
| decor-curtain | `A pair of pastel pink curtains with tiny white polka dots hanging from a thin light wooden rod, each curtain gently tied back to the side with a ribbon, a wide empty gap in the middle, only the curtains and rod, no window` |
| decor-lights（2048×512） | `A long string of small soft yellow star-shaped fairy lights hanging in a gentle wavy curve on a thin brown cord, spanning the full width` |
| decor-painting | `A small framed picture with a light wooden frame showing a simple pastel green hill, a smiling sun and a little cloud` |
| decor-plant | `A small potted plant with round soft green leaves in a cream colored pot` |
| decor-teddy | `A small soft light beige teddy bear plush toy sitting` |
| decor-balloon | `A single pastel pink heart-shaped balloon with a thin curly string` |
| food-riceball | `A single cute triangle rice ball (onigiri) with a strip of dark green seaweed, no face` |
| food-strawberry | `A single cute plump red strawberry with tiny seeds and green leaves on top, no face` |
| food-cookie | `A single cute round chocolate chip cookie, no face` |
| food-pudding | `A single cute wobbly custard pudding with brown caramel on top on a small white plate, no face` |
| food-cake | `A single cute slice of strawberry shortcake with white cream layers and a red strawberry on top, no face` |

---

# Week 4 家裡 House（Figma MCP generate_image，gpt-image-2.5-flare，1024→縮 512）
單字在試算表 `words` 頁籤。物品圖不放人物；共用尾段：`single object, Cute flat vector illustration for a children's English flashcard, simple shapes, soft pastel colors, thick clean outlines, centered, plain white background, no text, no letters, square 1:1`。基準圖：`pillow`。

| 檔名 | Prompt 前段（後接共用尾段） |
|---|---|
| pillow.png | `A big fluffy white pillow with a soft light blue pillowcase, ` |
| rice-cooker.png | `A cute Taiwanese-style electric rice cooker (red-orange round pot with a lid and handles), ` |
| mirror.png | `An oval wall mirror with a light wooden frame and a shiny light blue glass surface with sparkle highlights, ` |
| laundry-basket.png | `A woven laundry basket with handles, filled with colorful clothes (a T-shirt and socks poking out), ` |
| curtain.png | `A window with soft pink curtains hanging from a curtain rod, the curtains are the focus of the picture, `（不加 single object） |
| hanger.png | `A simple clothes hanger (light wooden hanger with a silver hook), empty, ` |
| air-conditioner.png | `A white wall-mounted split air conditioner blowing cool air, light blue wavy wind lines and small snowflakes coming out, ` |
| remote-control.png | `A TV remote control with colorful round buttons (a red power button and arrow buttons), `（尾段加 no numbers） |

# 聖誕（2026-12-16，Figma MCP generate_image，**gpt-image-2.5-sunburst**）
- 參考 `素材/xmas/` 截圖：只取物件種類與氣氛，不畫任何現成角色。
- 裝飾 prompt = 物件描述 + `single object centered with margin around, ` + 畫風尾段。
- 後製同「小房間 v3」：8 點 floodfill 去背 → trim → 最長邊 384；花圈另外從中心 (512,560) floodfill，挖空中間。
- 套裝 prompt = 角色描述 + wearing … + 角色尾段 + 畫風尾段；腳底對齊 y=1000 後縮成 512（成品腳底在 y≈500，與舊套裝一致）。

| 檔名 | Prompt 前段 |
|---|---|
| xmas-tree（基準） | `A small cute Christmas tree in a little red pot, soft rounded green layers decorated with a few pastel red and gold round baubles, a tiny garland, and a yellow star on top` |
| xmas-wreath | `A round Christmas wreath of soft green leaves with a big red ribbon bow and two small golden bells at the top, a few red berries, empty center` |
| xmas-stocking | `A single cute red Christmas stocking with a fluffy white cuff, tiny white snowflake pattern, a small holly leaf with red berries on the cuff and a little hanging loop` |
| xmas-snowglobe | `A small cute snow globe on a round red base with a gold rim, inside the clear glass dome a tiny house with a red roof, a tiny pine tree and falling white snowflakes, pale blue tint inside the glass` |
| xmas-gifts | `A small cozy pile of three wrapped Christmas gift boxes stacked together, one pastel green with white stripes and a red ribbon, one pastel red with a gold ribbon bow, one small cream box with a pink bow on top` |
| xmas-candycane | `A single big cute candy cane with pastel red and white stripes and a small green ribbon bow tied near the hook, standing upright` |
| xmas-gingerbread | `A single cute gingerbread man cookie standing, light brown cookie with white icing wavy lines on arms and legs, two dot eyes, small smile, pink blush, two small red buttons and a tiny red bow tie` |
| xmas-snowman | `A small cute snowman made of two round white snowballs, two dot eyes, a little orange carrot nose, pink blush, a cozy red knitted scarf, a small red bobble hat, twig arms and three tiny dark buttons, standing on a little patch of snow` |

| 套裝 id | wearing … |
|---|---|
| santa | `a soft red Santa hat with a white fluffy trim and pompom on its head and a short red Santa cape with white fluffy trim over its shoulders tied with a small gold bell at the neck` |
| reindeer | `a cozy light brown reindeer onesie with the hood up over its head, two small soft antlers and two little brown deer ears on the hood, a round red nose pom on the hood front, a cream belly patch`（mochi 加 `its own round ears poking out`；latte／mint 加尾巴露出來的描述） |

# 寵物逐格動作表（2026-12-16，gpt-image-2.5-sunburst，要求 2048×1024、實得 1536×864）
- 27 種組合各 1 張：3 隻寵物 ×（不穿＋8 套衣服）。原圖在 `figma-originals/sheet-{pet}[-{outfit}].png`。
- 用 `tools/split-sprites.sh` 切成 `images/room/sprite-{pet}[-{outfit}].webp`。
  - 8 格橫排，4096×512，WebP q85。
  - 8 格用同一個縮放比例：以站姿的身高對齊靜態 `pet-*.png`。
  - 腳底一律在 y=500。
- 格子順序：0 站、1 走左腳、2 走右腳、3 看旁邊、4 伸懶腰、5 睡、6 睡（吸氣）、7 開心。
- Prompt = `Character animation sprite sheet of ONE ` + 角色描述 + `, wearing …`（套裝表）+ 下面這段：
  `, 8 poses of the SAME character arranged in a neat 4 columns x 2 rows grid, each pose centered in its own equal cell with generous empty white space between cells, identical size, proportions, colors and outfit in every cell, all poses facing the viewer in front view. Top row left to right: 1 standing still relaxed; 2 walking step with left foot lifted forward and right arm swinging; 3 walking step with right foot lifted forward and left arm swinging; 4 standing and turning head and eyes to look to the right side curiously. Bottom row left to right: 5 stretching with both stubby arms raised high above head, eyes closed happily, standing on tiptoes; 6 lying down curled up asleep on its belly with eyes closed as curved lines; 7 the same sleeping pose with body slightly puffed up breathing in; 8 happy jumping with arms up and big smile.` + 角色尾段 + 畫風尾段 + `, no numbers, no grid lines`

# 首頁：草地小鎮（2026-12-16，gpt-image-2.5-sunburst）
- 畫風尾段同「小房間 v3」。圖放在 `images/home/`，原圖放在 `figma-originals/home-*.png`。
- 後製：
  - `bg` 不去背，存 WebP q82。
  - 其他張用 8 點 floodfill 去背 → trim → 縮圖：house 512、sign 768、icon 256。
  - 耳機另外從 (512,420) floodfill，挖空頭帶中間。
- 標題字用 CSS 疊在空白招牌上，不讓 AI 寫字。

| 檔名 | Prompt 前段 |
|---|---|
| bg（1536×1024，基準） | `A wide peaceful outdoor landscape background for a children's game, pale pastel blue sky with a few big soft fluffy clouds in the upper part, far away gentle rolling pastel green hills with a few tiny round trees on the horizon, a big soft light green grassy meadow filling the lower half with tiny scattered white and pink flowers and a few small grass tufts, a narrow winding light sand path in the lower right, the meadow mostly empty open space, no houses, no buildings, no characters` |
| house | `A small cute cozy cottage seen from the front, round-topped wooden door in the middle, two small round windows with tiny flower boxes, a soft pastel pink rounded roof, a little cream chimney with a tiny puff of smoke, cream walls, a small patch of grass and a few flowers at its base` |
| sign（1536×1024） | `A wide blank light honey wooden signboard with rounded corners made of horizontal planks, the large flat front face completely empty with nothing written on it, mounted on two short wooden posts, a little vine with tiny leaves and two small pink flowers on the top corners` |
| icon-cards | `A cute open children's picture book lying open, two pages showing a simple tiny pastel drawing of a red apple on the left page and a small yellow star on the right page, pastel orange hardcover` |
| icon-listen | `A pair of cute pastel sky blue over-ear headphones with soft round cushions and a curved headband, two tiny music notes floating beside them` |
| icon-match | `Two cute playing memory cards slightly overlapping and tilted, one card face down with a pastel pink back and a small white heart pattern, one card face up showing a simple tiny yellow star, rounded corners` |
| icon-whack | `A tiny cute round brown mole peeking out of a small dirt hole in a patch of green grass, two dot eyes, pink nose, pink blush, small paws on the hole edge, next to it a small soft pastel red toy squeaky hammer with a wooden handle` |
| icon-spell | `Three cute wooden toy alphabet blocks, two side by side on the bottom and one stacked on top, pastel purple, pastel mint green and pastel yellow faces, the front faces show the simple bold capital letters A, B and C` |

# 聖誕季節背景（2026-12-16，gpt-image-2.5-sunburst）
- 套用規則：`index.html` 的 inline script 在**每年 12 月**對 `<html>` 加上 `data-season="xmas"`，1/1 起自動換回一般背景。
  - `?season=xmas` 或 `?season=none` 可以強制切換，方便測試。
- 換掉的圖：
  - 首頁背景 `images/home/bg-xmas.webp`，另外加 CSS 飄雪。
  - 首頁小屋 `images/home/house-xmas.png`，由 room.js 換 src，所以非聖誕季不會下載這張。
  - 題目／結算畫面背景 `images/play-bg-xmas.webp`。

| 檔名 | Prompt 前段（後接畫風尾段） |
|---|---|
| home/bg-xmas（1536×1024） | `A wide peaceful winter Christmas outdoor landscape background for a children's game, pale soft winter blue sky with a few big soft fluffy clouds and gently falling white snowflakes, far away gentle rolling hills covered in soft white snow with a few tiny round pine trees decorated with tiny colorful lights on the horizon, a big soft meadow in the lower half covered with a thin layer of white snow with little patches of pale green grass peeking through, a few tiny red berries and holly sprigs, a narrow winding snowy path in the lower right, the meadow mostly empty open space, no houses, no buildings, no characters` |
| home/house-xmas | `A small cute cozy cottage seen from the front decorated for Christmas, round-topped wooden door in the middle with a small green Christmas wreath with a red bow hanging on it, two small round windows with tiny warm fairy lights strung along the edge of the roof, a soft pastel pink rounded roof covered with a thick layer of fluffy white snow, a little cream chimney with snow on top and a tiny puff of smoke, cream walls, small snow piles and a tiny snowy patch at its base` |
| play-bg-xmas（1536×1024） | `A soft Christmas themed decorative frame background for a children's learning game screen, very pale warm cream paper background, a gentle border only around the edges: a soft green pine garland draped along the top edge with a few small red ribbon bows, tiny golden bells and small red berries, a few small pale snowflakes and tiny stars scattered near the corners, a soft low snowy ground strip with tiny pine trees along the bottom edge, the whole large center area completely empty plain cream space, low contrast, light and airy` |

# App icon（2026-12-16，gpt-image-2.5-sunburst，1024×1024）
- 輸出：`images/icon/icon[-xmas]-{512,192,180,32}.png`。
  - 不做圓角，iOS 會自己裁。
  - 180 給 `apple-touch-icon`，32 給 favicon，192/512 給 `manifest.webmanifest`（manifest 只放一般版）。
- 12 月時，`index.html` 的季節 script 把 `apple-touch-icon` 和 favicon 換成 `-xmas` 版。
- 聖誕版 prompt：`Square app icon illustration, full-bleed background with no border and no white margin, three tiny chubby cute characters squeezed close together side by side in the front, shown large from the chest up with big round heads filling most of the icon, each wearing a soft red Santa hat with white fluffy trim and pompom: on the left a tiny white mouse with two round ears with pale pink insides, in the middle a tiny milk-tea beige raccoon dog (tanuki) with small round brown ears and light brown patches around the eyes, on the right a tiny mint green baby dinosaur with three small soft rounded spikes on its head, all with two tiny dot eyes, tiny smiling mouth and light pink blush, behind them a pale winter blue sky with small white snowflakes and the top of a small cottage with a pastel pink roof covered in white snow peeking out` + 畫風尾段（去掉 white background）
- 一般版：同一段，但改成 `no hats`，背景換成 `a pale pastel blue sky with soft fluffy clouds, soft green hills and the top of a small cottage with a pastel pink rounded roof and a cream chimney peeking out`。
