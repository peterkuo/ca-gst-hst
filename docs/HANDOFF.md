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

## v004 本機候選

phase6 wave2 CA-GST-HST-P1-001 含稅負數被當作正值 local_candidate。Chrome 與離線版原例、邊界及恢復紀錄見 _codex-review/lifecycle-20261229/phase6/wave2/T4/ca-gst-hst.json。未提交、發布或獨立驗收。

## 本機交接

phase9 T4 v004 本機靜態增量。0 錯誤、7 警告 → 0 錯誤、0 警告。 Chrome 桌機與手機尺寸、網頁與離線證據見 _codex-review/lifecycle-20261229/phase9/T4/ca-gst-hst.json。未提交、發布或獨立驗收。


## 本機封存相容補驗 v004（未提交、未發布）
只在檢查 v003 時辨認原目錄連結，封存內容保留舊標記。現版需唯一 moreApps。證據見工作區 _codex-review/lifecycle-20261229/phase9/cross-archive/ca-gst-hst/evidence.json。

## A 軌 `calculator-kit` 同位取代（v004，L1 純 JSON）

- **完成日期**：2026-12-31
- **架構分層**：R254 `A+B+C+D`（**L1 純 JSON** 描述檔驅動；`tools/calculator-kit/descriptor.json`、`tools/oracles/index.json`、`calc-kit.js`、`calc-descriptor.js`、`tools/calculator-kit/calculator-kit.lock.json`、`tools/calculator-kit/runtime/*.mjs`、`tools/batch-profile.json`、`tools/batch-probes.mjs`）。
- **Parity Matrix（零功能閹割）**：
  - `CA-01` 13 省／領地 2026 費率（含 NS 2025-04-01 起 14% HST、QC 9.975% 非複利 QST）→ `preserved`
  - `CA-02` 正反算整分 `HALF_UP` 與雙稅額拆分尾差守恆（`subtotal+tax===total`、`hstFed+hstProv===hst`、`gst+prov===tax`）→ `improved`（BigInt 精確運算）
  - `CA-03` `CA-GST-HST-P1-001` 負數／非法金額與季度收入撤回（停用 Copy/CSV/Share，禁轉正或偷歸零）→ `improved`
  - `CA-04` 13 省／領地比較表、快捷膠囊、Clear/Reset Toast Undo → `preserved`
  - `CA-05` Copy breakdown（含唯讀備援框）、Share link（`#prov`/`#dir`/`#amt` 相容）、新增 CSV 匯出（BOM＋數值欄位安全）→ `improved`
  - `CA-06` CRA `$30,000` 小型供應商門檻追蹤與 `Date.UTC` 跨年／閏年期限 → `preserved`
  - `CA-07` `ca-gst-hst.state.v1` ↔ `v2` 非破壞遷移、雙向回退演練與多分頁衝突保護 → `improved`
  - `CA-08` `data-region="CA"`、EN/FR Beta 雙語、`LAW_META`（`reviewDue: 2027-01-15`）黃條預警、`#moreApps` 唯一置於「？」底部 → `improved`
  - `CA-09` 雙端視覺調校：桌機 `1280×800` 雙欄一屏（`sh=800` 零捲動）、手機 `390×844` 頁首修復為單行 `hdrH=44px`、`fr-CA` 百分比逗號格式化、開「？」清殘留 Toast → `improved`
- **驗收證據**：
  - `check-law-spec.mjs ca-gst-hst --require-r0-verified`：`R0-VERIFIED`（0 error / 0 warning）
  - 三方對拍（舊 `tax.js` × 新引擎 × 獨立 BigInt Oracle）：稅額 **10,794 / 10,794**（Oracle 10,790、不變量 21,588 全過、0 未決差異／0 回歸）；`$30k Tracker` **2,000 / 2,000**（0 未決差異／0 回歸）；雙向回退演練 `PASS`；5 項 CA 專屬突變／變形攔截 `PASS`
  - `node --test tools/verify.mjs`：**25 / 25 PASS**
  - `verify-calc-app.mjs ca-gst-hst --require-law-spec --smoke`：`ok: true`（14 Oracles、7 R230 probes、lint 0 err / 0 warn、smoke 8/8 gates）
  - `stability-lint.mjs ca-gst-hst --strict`：**0 error / 0 warn / 2 info**
  - 桌機 `1280×800`、手機 `390×844`（EN/FR）與 `file://offline.html` 實機截圖自我評審：**評審團 2.1 = 95 / 100（0 P0 / 0 P1）**
- **跨專案母版提案**：`mutation-test.mjs` M14 硬性假定描述符含 `solve.monotoneLinear`（因 `ca-gst-hst` 尚未 enroll 至 `audit.mjs`，未寫入提案表，已於戰報附註供母版維護者跟進）。
- **發布狀態**：`v004` 本機 commit 並推送 `origin/main`，投遞 `directory-queue` 合批收錄。
