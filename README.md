# 2027 東北雪國・和牛海鮮滅絕計畫｜互動旅遊手帳

4 位成人（家煌、如如、朝振、阿越）2027/01/11–01/20 仙台・松島・銀山溫泉・藏王樹冰・山寺・上山溫泉 10 日互動旅程手帳。

- **線上瀏覽**：https://s3214888.github.io/tohoku-winter-2027/
- **架構**：純靜態 HTML / CSS / Vanilla JS（零外部建置依賴、支援手機版與列印模式）
- **互動功能**：
  - 🔒 團員加密保險箱（`PBKDF2-SHA256` 310,000 次迭代 ＋ `AES-256-GCM` 本機解密，`vault.enc.json` 公開倉庫僅存密文）
  - 🇯🇵 全螢幕高對比櫃檯大字出示卡（含 2 筆航班 PNR、4 間飯店與 9 筆餐廳／遊船／專車確認資訊＋15 張加密原信憑證圖＋Visit Japan Web 一鍵複製小抄）
  - 📱 離線快取 PWA（Service Worker ＋ `manifest.webmanifest`，可加入手機主畫面）
  - 🎨 3 套東北專屬視覺主題即時切換（`🏮 銀山雪夜` / `🌙 伊達墨綠` / `🥩 和牛朱紅`，支援 `?theme=ginzan|date|wagyu` 與 `localStorage` 記憶）
  - 10 日快速切換與 `#day-1`～`#day-10` 網址直達
  - Day 2 / 5 / 8 / 9 / 10 彈性分支一鍵即時切換（`localStorage` 記憶選擇）
  - 複雜轉乘／分組細節折疊卡與 Google Maps／路線導航直連
  - 行前待辦清單本機自動保存進度
  - 直連 Day 9 慶功宴 TripVote 投票頁

## 即時更新流程

日常僅需修改 `data.js`（並視需要更新 `index.html` 內的 `?v=` 版本參數），再執行 `git commit && git push origin main`，GitHub Pages 約 30 秒內即自動發布最新版本。
