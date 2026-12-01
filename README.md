# 蒼穹創意科技工作坊 AethEr'Is — Creative Technology Studio

**AI 學習旅程｜車用 AI 人才培訓專班・期中成果**

線上瀏覽：https://spheracles.github.io/aetheris-studio/

這個網站把期中成果簡報放進一間虛擬辦公室。鏡頭會依序飛到九個工作區，每一區的功能都對應一段簡報內容。

| 章節 | 站點 | 辦公室區域 |
|---|---|---|
| 入口 | AI 學習旅程 | 全景大廳 |
| 工具入門 | 01 從 AI 工具入門開始 | ① 中央指揮工作站 |
| | 02 從普通提問，到專業研究指令 | ④ 文案寫作與編輯企劃區 |
| | 03 ChatGPT × Gemini × 專業角色扮演 | ② AI 研究與模型實驗區 |
| 智慧研究 | 04 世德工業研究：從 PDF 到互動網站 | ⑥ 網站開發與系統整合區 |
| | 05 世德職涯 App：2.5D 工廠與機台安全 | ⑦ 3D 列印與原型製作區 |
| | 06 《SUMEEKO：智慧工廠》線上互動展示 | ⑤ 遊戲開發與互動設計區 |
| 專案實作 | 07 劉虔瑋老師｜四項專案成果（財富花園、短影音、釀字煙波、應用案例） | ⑨ 生活與設施支援區 |
| | 08 夏承樟老師｜蒸汽印刷機・AI 智學羅盤 | ③ 視覺創作與插畫繪製區 |
| | 09 吳俊傑老師｜心智模型對弈：孫武 × 拿破崙（陸軍棋） | ⑧ 展示交流與發表區 |
| | 10 徐嘉敬講師（阿美 Jim）｜AI 研究流程與短影音 | ④ 文案寫作與編輯企劃區 |
| 學習總結 | 11 兩個月的學習總結（含第 04 階段「落地 AI」：世德 AI 工程師藍圖與短影音企劃） | 全景回望 |

## 操作

- 下方時間軸、鍵盤 ← →，或手機左右滑動切換站點
- 直接點選場景裡的區域，或左下角小地圖
- 右上角：全景、自動導覽、全螢幕
- 網址加上站點名稱可直接開啟該站，例如 `#garden`、`#factory`、`#summary`

站點名稱：`entrance` `toolbox` `prompt` `research` `web` `factory` `sumeeko` `garden` `press` `ritual` `jim` `summary`

## 檔案

- `index.html`：整個網站（HTML、CSS、JavaScript 都在同一個檔案）
- `office.webp`：辦公室場景圖（放大用的 2 倍版本，九塊區域招牌已換成正確文字）
- `signs.svg`：九塊區域招牌的向量檔，網站放大時用它疊在場景上，文字不會模糊
- `office-bg.webp`：景深模糊背景
- `office-thumb.webp`：小地圖縮圖
- `og.jpg`：社群分享預覽圖
- `favicon.svg`、`favicon.ico`：分頁圖示（16／32／48）
- `apple-touch-icon.png`、`icon-192.png`、`icon-512.png`、`site.webmanifest`：加到手機主畫面時使用的圖示與設定
- `media/`：短影音企劃的角色設定圖（Markus A／B 造型、ANA 機器人）與測試影片
- `luzhanqi.js`：陸軍棋對弈視窗。規則引擎、暗棋推理，以及依孫武與拿破崙兩份 PCDA 2.0 Skill 轉成參數的兩個 AI 棋手
- `audio.js`：背景音樂與音效，用 Web Audio 即時合成，不需要音檔；預設關閉，右上角「聲音」按鈕開啟
- `media/zone-1.webp`～`zone-9.webp`：九個區域重新繪製的高解析特寫，鏡頭抵達該區時淡入
