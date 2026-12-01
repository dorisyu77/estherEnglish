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
