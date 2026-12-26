# ca-gst-hst 專案規則

此為獨立的 GitHub Pages Web App。先讀全域指示指定的共用庫，或相鄰的 ../webapp-kit/AGENTS.md 及其共用章節。無法存取時，讀 [完整規則快照](docs/WEBAPP-RULES.md)。本專案的具體例外優先。用繁體中文溝通。

- 每次施工先依共用開工流程檢查規範更新。已登記時從共用庫執行 `node tools/audit.mjs changes ca-gst-hst`，核對收件匣和適用範圍。無可靠基準時重讀完整原文。再按固定順序查本專案的 `README.md`、`docs/HANDOFF.md`、`docs/KNOWLEDGE.md`（**必先完整讀完第一層「願景／憲法／真人原話」與第二層「給人看的技術真相」，絕不擅改真人原話與憲法**）、`docs/RIGHTS.md` 和 Git 工作區；預設嚴格隔離不讀其他專案。保留既有修改。討論定案、出現隱性技術取捨、解坑或換題時依共用庫 `docs/KNOWLEDGE.md` 自動記錄重點並定期壓縮；使用者說「`收尾`」時依共用庫標準收尾 SOP 一次完成交接、知識更新、未提交盤點、釋鎖與共通規範建議。
- 寫入前先取得 `ca-gst-hst` 專案鎖；App 交付內容修改後執行 `node tools/prepare-preview.mjs` 編版並重建 `offline.html`，跑過 `node --test tools/verify.mjs`、共用庫 `stability-lint.mjs ca-gst-hst` 與 `stability-smoke.mjs ca-gst-hst` 才提交。

## 本專案特有需求與地區分類

- **地區限定分類**：**(A) 硬法規／硬格式地區限定 App**
- **適用地區代碼（ISO 3166-1 alpha-2）**：`CA`（加拿大聯邦與 13 省／領地銷售稅制，公開清單標記 `data-region="CA"`）。
- **Beta 期語系例外**：依 [languages.md](../webapp-kit/languages.md) 與 `Beta` 階段規則，`v001 · Beta` 介面語系僅提供目標地區英文（`en`，對應加拿大英文）與加拿大法文（`fr`），`tools/directory-names.json` 已填齊 18 語系簡短名稱並附註適用地區。轉為正式版前須依規定補齊 18 語系 UI 並通過 5 角色黑盒假人驗貨（Persona QA）。
- **稅率與免責底線**：介面與說明須明確標示「僅供本機試算參考，非正式法律／稅務意見」及所依據 2026 CRA／各省費率（含新斯科細亞省 NS 2025-04-01 起 HST 調降為 14%、魁北克省 QST 9.975% 非複利計稅，以及 CRA $30,000 小型供應商單季與連續四季規則）。
