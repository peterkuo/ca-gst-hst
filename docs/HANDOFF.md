# ca-gst-hst 接手紀錄

## 目標與使用情境

- 專案名稱：`Canada GST/PST/HST Calc`（slug: `ca-gst-hst`），目標遠端 `peterkuo/ca-gst-hst`，正式網址 `https://peterkuo.github.io/ca-gst-hst/`。
- 地區分類：**(A) 硬法規／硬格式地區限定 App**，地區代碼 `CA`（`data-region="CA"`）。
- 語系配置：`v001 · Beta` 採 (A) 類 Beta 階段語系設定，UI 提供加拿大英文（`en` / `en-CA`）與加拿大法文（`fr` / `fr-CA`）；`tools/directory-names.json` 已填齊 18 語系公開名稱。
- 核心功能：加拿大 13 省與領地即時正向／反向銷售稅計算（GST / PST / RST / QST / HST）、13 省領地費率對照表、以及 CRA $30,000 小型供應商連續四季與單季註冊門檻追蹤器（含計程車／共乘 $0 門檻選項與結果複製／連結分享）。

## 發布與交接狀態

- **待 GH 發布員統一建倉發布**：本機已完成 `v001 · Beta` 實作、驗收、單檔離線打包、本機清單登記（`catalog.mjs --add ca-gst-hst`）與本機 `git commit`。
- 依批次產線解耦原則，**未執行** `gh repo create`、`git push`、Pages 啟用或 `publish-app.mjs --publish`；請由「GH 發布員」依序處理建倉、推送、Pages 啟用、線上驗收與投遞 `webApps`（公開清單須標記 `data-region="CA"` 與 `Beta` 標籤）。

## 施工前查核與適用條件

- 查核日期：2026-12-26。已閱讀 `C:\projects\webApp\AGENTS.md`、`webapp-kit/AGENTS.md`、`languages.md`、`publishing.md`、`design.md`、`legal.md`、`docs/TASTE.md`。
- 裝置定位：一般全裝置工具（行動裝置與桌機並重），採用 80/20 雙分頁配置、Top-Layer `popover="manual"` Toast + Undo、等寬數字防抖動、頂部安全區 `--top-gap` 與 `44×44px` 以上觸控熱區。
- 不適用項目：不設 Siri 捷徑、無音效／鏡頭／感測器需求、不設 P2P 連線；所有資料 100% 留存本機 `localStorage`（鍵名 `ca-gst-hst.state.v1` 與 `ca-gst-hst.language`）。

## 預覽編號與離線版

- 來源版號：`version.js` 為 `const RELEASE = 'v001';`，頁首純文字顯示 `v001 · Beta · by TaiOne`。
- 離線單檔：`offline.html` 由 `node tools/prepare-preview.mjs` 重建，內聯 `tax.js`、`app.js`、`locales.js`、`version.js`、`style.css` 與完整 MIT `LICENSE`，斷網與 `file://` 開啟可用。

## 正式站瀏覽統計與公開目錄

- 統計設定：`site.js` 限定正式站 `/ca-gst-hst/` 與 `/ca-gst-hst/index.html` 上報 `https://taione.goatcounter.com/count`，不送個人輸入與私密參數。
- 公開目錄名稱：`tools/directory-names.json` 已填妥全 18 語系簡短名稱並通過 `validateDirectoryNames`。
- 建議公開清單 `webApps` 標記：`data-region="CA"`、`Beta` 標籤。

## 已知限制與下一步

- Beta 轉正式版前待辦：補齊全 18 語系 UI 翻譯（解除 Beta 雙語暫緩）、通過 5 角色黑盒假人驗貨（Persona QA）、並進行 iOS/Android 實機安裝與橫直向手勢複測。
- 稅率常數基準：2026 年 CRA 及各省公開費率（含 NS 2025-04-01 起 HST 14%、QC QST 9.975% 非複利），每年初或各省預算案異動時需複核 `tax.js`。

## GitHub 發布紀錄（GH 發布員）
- **發布時間**：2026-12-26T11:04:31.340Z
- **GitHub 儲存庫**：https://github.com/peterkuo/ca-gst-hst（Public，分支 `main`）
- **Pages 來源**：`main` 根目錄（`/`）
- **正式網址**：https://peterkuo.github.io/ca-gst-hst/
- **發布版號**：v001
- **公關佇列**：已透過 `publish-app.mjs ca-gst-hst --sync --queue` 投遞至 `webApps` 待合批收錄。

## Wave 3 回補（v002）
- 2026-12-27：補齊 `style.css` 中 `#toast:not(:popover-open):not(.show)` 的 `display: none;`（R098/R154），升版至 `v002`、重建 `offline.html` 並封存 `history/v001.html`。
- 驗收：`tools/verify.mjs` 21/21 PASS、`stability-lint` 0 error、`stability-smoke` 8/8 PASS。

## v003 回歸檢查

寬字型或德文介面下允許窄螢幕換行，檢查 360px 和 390px 不超出視窗。網頁與離線版都須可操作。
