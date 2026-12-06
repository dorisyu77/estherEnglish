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
