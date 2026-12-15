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
