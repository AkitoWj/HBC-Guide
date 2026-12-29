# HBC-Guide｜新竹浸信會 淡水彩 3D 建築散步導覽

以 **Vite + Three.js** 打造的 **新竹浸信會（Hsinchu Baptist Church）** 淡水彩手繪風 3D 互動散步導覽網站。

## 功能特色
- **淡水彩建築速寫風格**：世界空間程序化紅磚、七燈台金磚、木紋、磨石子與冷壓紙紋，搭配 `4× MSAA` 反鋸齒與解析式距離濾波，移動鏡頭平順無摩爾紋。
- **臺灣四季氛圍與星空夜景**：支援春（山櫻花落瓣）、夏（盛夏晴光）、秋（金秋落葉）、冬（新竹暖冬無雪），並提供依新竹方位（24.80°N, 120.97°E）變化的陽光時辰與 **`🌙 夜景模式`**，每次開啟網站隨機抽選季節與時段。
- **自由漫步與自動巡禮**：支援 `WASD`／方向鍵移動、滑鼠／觸控拖曳旋轉、點擊地面自動行走、手機虛擬左拇指搖桿、`▶ 自動巡禮`、空中鳥瞰與剖面俯視。
- **教會資訊卡片**：自動巡禮結束後自動彈出「認識新竹浸信會」卡片，亦可透過底部 **`關於`** 按鈕隨時開啟，含聚會時間、聯絡資訊與官網／Facebook／YouTube 連結。
- **可隱藏選單與手機支援**：右上角 **`隱藏選單`** 按鈕（或按 `H` 鍵）可一鍵全螢幕賞景；手機版提供橫向滑動房間選單與觸控搖桿。

## 本地開發

```bash
npm install
npm run dev      # 啟動開發伺服器
npm run build    # 打包靜態檔案至 dist/
npm run preview  # 預覽 dist/ 打包結果
```

## 部署至 GitHub Pages

本專案已內建 [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) 與相對路徑設定（`base: './'`）：
1. 在 GitHub 建立名為 `HBC-Guide` 的公開儲存庫（不需勾選初始化 README）。
2. 將本專案推送至 `main` 分支：
   ```bash
   git remote add origin https://github.com/<你的帳號>/HBC-Guide.git
   git push -u origin main
   ```
3. 前往 GitHub 儲存庫的 **Settings → Pages → Build and deployment → Source**，選擇 **GitHub Actions**，約 1 分鐘後即可透過 `https://<你的帳號>.github.io/HBC-Guide/` 線上瀏覽。
