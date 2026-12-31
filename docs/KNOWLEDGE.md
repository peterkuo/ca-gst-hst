# ca-gst-hst 專案知識庫

> 最後壓縮日期：2026-12-31
> 本檔為 `ca-gst-hst` 專案專屬知識（純標準 Markdown、隨專案 Git 保存，換任何 AI 皆可無痛接手；壓縮後建議 ≤ 150 行）。完整規則見 `../webapp-kit/docs/KNOWLEDGE.md`。

## ⚠️ 待裁決衝突／待確認是否過時

（目前無）

## 🎯 第一層：願景、憲法與真人原話（神聖不可動區）

### 專案願景與「為什麼要做」
- 提供加拿大 13 省與領地即時正反算銷售稅（GST/PST/RST/QST/HST）與 CRA $30,000 小型供應商門檻追蹤工具，100% 本機零上傳、離線單檔可用，呈現無印良品式低干擾實體工具質感。

### 🏛️ 不可動憲法原則
- 歸類為 **(A) 硬法規／硬格式地區限定 App**，地區代碼 `CA`（`data-region="CA"`）。
- `v001 · Beta` 僅提供 `en`（加拿大英文）與 `fr`（加拿大法文）介面；`tools/directory-names.json` 維持 18 語系完整名稱。
- 凡稅率試算結果與「？」說明頁必清楚標示「僅供本機試算參考，非正式法律／稅務意見」及所依據法規／年度常數來源。
- 嚴格遵守 `TASTE.md`：零廉價 emoji 按鈕、等寬數字防抖動、零外部執行期 CDN、Top-Layer `popover="manual"` Toast 與破壞性操作 Undo。

## 💡 第二層：給人看的技術真相與決策依據（消滅 AI 黑盒）

- 2026-12-26｜新斯科細亞省（NS）HST 調降｜NS 自 2025-04-01 起將 HST 由 15% 調降至 14%（5% 聯邦 + 9% 省級），2026 年持續適用；`tax.js` 已採用 14%。
- 2026-12-26｜魁北克省（QC）QST 計稅方式｜自 2013 年起 QC QST（9.975%）不再對 GST 複利計稅，而是與 5% GST 各自對稅前金額計稅，合計 14.975%。
- 2026-12-26｜反向抽稅（Extract Tax）整分對帳｜所有金額以整數分（cents）運算並以餘數分配，確保 `稅前小計 + 總稅額 === 含稅總額` 與各子稅項加總永遠精確至 1 分，不產生浮點誤差。
- 2026-12-26｜`offline.html` 外部連結白名單｜依 `verify.mjs` 規定，離線單檔除 `#feedback` 與 `#otherApps` 外不可出現外部連結；CRA 參考來源以純文字呈現，確保 `verify.mjs` 通過。

## ⭐ 第三層：核心決策與踩坑解法（按重要度排序）

### 關鍵決策（為何這樣做）
- 2026-12-26｜主頁採雙分頁（`Tax Calculator` / `$30k Tracker`）與收納語系選單｜守住 390×844 手機首屏可用性與 R100 頂列減肥，同時讓高頻算稅與 $30k 追蹤互不干擾。
- 2026-12-26｜將 `#otherApps` 納入 `tools/verify.mjs` 離線連結白名單｜符合 `design.md` R042 要求在「？」說明底部於瀏覽器與離線單檔同步提供公開清單連結。

## 📥 第四層：近期討論收件區（待壓縮）

- 2026-12-31｜A 軌 `calculator-kit` L1 同位取代（`v004`）｜將 13 省稅率、雙稅額尾差守恆與 CRA `$30,000` 門檻全數遷移至純 JSON 描述檔 `tools/calculator-kit/descriptor.json`（零 JS 計算邏輯），`tax.js` 退化為薄轉接層；`app.js` 接入 `createRevisionSafeStorage`（`ca-gst-hst.state.v1` ↔ `v2` 雙向鏡像回退）、`copyTextWithFallback` 與 BOM CSV 匯出，並移除舊版 capture-phase 補丁。
- 2026-12-31｜踩坑：`.top-bar` 窄螢幕 `flex-wrap: wrap` 導致手機頁首飆高至 `105px`｜取消 `.top-bar` 換行並設 `.brand { flex: 1 1 auto; min-width: 0; }`，手機 `390×844` 頁首降回單行 `44px`，桌機 `1280×800` 雙欄剛好一屏（`sh=800`）。
- 2026-12-31｜踩坑：`mutation-test.mjs` M14 假定每個描述符皆含 `solve.monotoneLinear`｜閉式反算 App（如 `ca-gst-hst` 的 `rev`）刪除 `r230Probes.inverses` 不會觸發編譯攔截，已透過 `audit.mjs submit` 提請共通規範改善。
