# 每日熱門股票追蹤分析

> **Bloomberg Terminal 風格** 的台灣證交所（TWSE）每日成交量前二十名證券追蹤與分析系統。
> 角色設定：日本傳奇操盤手 BNF 風格的分析師，提供熱門股整合報告。

🔗 **線上展示（GitHub Pages）**：https://Hughchen2046.github.io/HotStockEveryDayTaiwan/

---

## ✨ 功能特色

| 功能 | 說明 |
|------|------|
| 📊 每日熱門股排行 | 依成交股數列出前二十名，含排名、代號、名稱、開高低收、漲跌等完整欄位 |
| 📅 多週期查詢 | 支援 **日 / 週 / 月 / 季 / 年** 五種時間維度 |
| 📈 互動式直條圖 | 以 Recharts 呈現各週期成交量趨勢，可依時間範圍比較 |
| 🤖 BNF 式分析師評語 | 根據實際數據自動生成日本傳奇操盤手風格的市場解讀 |
| 💾 本地快取 | 資料儲存於 `server/db.json`，不重複呼叫 TWSE API |
| 🔄 增量同步 | 伺服器啟動時自動補齊 `db.json` 最後日期到今日的缺失資料 |
| 🗓️ 日曆反灰 | 無交易日（假日、休市）在日期選擇器中自動反灰，不可選 |
| 🌐 GitHub Pages 靜態部署 | 前端可獨立部署，生產模式直接讀取 `public/db.json` |

---

## 🚀 快速啟動（本地開發）

### 1. 安裝依賴

```bash
npm install
```

### 2. 啟動前後端（同時）

```bash
npm run start
```

- 前端（Vite dev server）：http://localhost:5173
- 後端 API（Express）：http://localhost:3001

> 使用 `concurrently` 同時啟動，`Ctrl+C` 可完整關閉。

### 3. 預先下載歷史資料（建議第一次使用前執行）

```bash
# 預設下載近 5 年資料（約需幾分鐘，依網路速度而定）
npm run prefetch

# 或指定只下載近 3 年
npm run prefetch:3y

# 或自訂起訖日期
npm run prefetch -- --from 20220101 --to 20241231
```

> 資料下載後儲存於 `server/db.json`。伺服器啟動時會自動補齊最後快取日期到今日的缺口。

---

## 🖥️ 使用說明

### 查詢介面

1. **選擇週期**：點選上方 `日 / 週 / 月 / 季 / 年` 切換時間維度
2. **選擇日期**：
   - **日**：彈出日曆選取單一日期（無資料的日期會反灰）
   - **週**：選擇年份 + 第幾週
   - **月**：選擇年份 + 月份（1–12 月）
   - **季**：選擇年份 + 季別（Q1–Q4）
   - **年**：選擇年份（2021–2026）
3. **按下「查詢分析」**：載入對應範圍的排行表格、直條圖與分析師評語

### 表格欄位

| 排名 | 證券代號 | 證券名稱 | 成交股數 | 成交筆數 | 開盤價 | 最高價 | 最低價 | 收盤價 | 漲跌(+/-) | 漲跌價差 | 最後揭示買價 | 最後揭示賣價 |

---

## 🌐 GitHub Pages 部署

### 首次部署 / 更新資料

```bash
# 1. 下載 / 更新本地資料
npm run prefetch

# 2. 匯出 db.json 到 public/ 並 build 靜態檔案
npm run build:pages

# 3. 提交並推送，GitHub Actions 自動部署
git add public/db.json
git commit -m "chore: update TWSE data $(date +%Y%m%d)"
git push
```

> GitHub Actions（`.github/workflows/deploy.yml`）在每次 push 到 `main` 時自動觸發 build + 部署。

### 生產模式行為

- 不需要後端伺服器，所有資料來自 `public/db.json`
- Header 的預抓進度列在生產模式自動隱藏
- 基底路徑自動設為 `/HotStockEveryDayTaiwan/`

---

## 📁 專案結構

```
├── src/
│   ├── components/
│   │   ├── DateSelector.tsx    # 日期選擇器（週/月/季/年下拉 + react-datepicker）
│   │   ├── Header.tsx          # 標題列 + 預抓進度條
│   │   ├── StockTable.tsx      # 成交量排行表格
│   │   ├── StockChart.tsx      # Recharts 直條圖
│   │   └── AnalystComment.tsx  # BNF 風格分析師評語
│   ├── hooks/
│   │   ├── useStockData.ts     # 核心資料抓取 hook（開發/生產雙模式）
│   │   └── useCachedDates.ts   # 已快取日期集合（供日曆反灰）
│   ├── services/
│   │   └── staticData.ts       # 生產模式：直接讀取 public/db.json
│   └── types/
│       └── stock.ts            # TypeScript 型別定義
├── server/
│   ├── index.ts                # Express 入口，啟動時自動增量同步
│   ├── routes/stock.ts         # API 路由：/api/stock/*
│   └── services/
│       ├── twse.ts             # TWSE API 代理 + db.json 讀寫
│       └── prefetch.ts         # 背景預抓服務 + 增量同步
├── scripts/
│   ├── prefetch-history.ts     # CLI 歷史資料預下載腳本
│   └── export-db.js            # 複製 server/db.json → public/db.json
├── public/
│   └── db.json                 # 靜態資料（提交至 repo 供 GitHub Pages 使用）
├── .github/workflows/
│   └── deploy.yml              # GitHub Actions 自動部署設定
└── vite.config.ts              # Vite 設定（代理、HMR 忽略規則、生產 base）
```

---

## 🛠️ 技術堆疊

| 層面 | 技術 |
|------|------|
| 前端框架 | React 19 + TypeScript + Vite 8 |
| 樣式 | Tailwind CSS v4 |
| 圖表 | Recharts 2（v2 穩定版，避免 d3 ESM 問題）|
| 日期選擇 | react-datepicker |
| 後端 | Node.js + Express 5 |
| TypeScript 執行 | tsx |
| 並行啟動 | concurrently |
| 資料來源 | TWSE `MI_INDEX20` API |
| 快取格式 | `server/db.json`（key: `YYYYMMDD`，value: `DayData`）|
| CI/CD | GitHub Actions + GitHub Pages |

---

## 📡 API 路由（開發模式）

| 路由 | 說明 |
|------|------|
| `GET /api/stock/today` | 取得今日資料 |
| `GET /api/stock/:date` | 取得指定日期資料（`YYYYMMDD`）|
| `GET /api/stock/range/batch?dates=...` | 批次取得多日資料 |
| `GET /api/stock/cached-dates` | 取得所有已快取的日期清單 |
| `GET /api/stock/prefetch/status` | 背景預抓進度 |
| `GET /api/stock/sync/status` | 增量同步狀態 |

---

## ⚠️ 注意事項

- `server/db.json` 已加入 `.gitignore`，**不會**提交至 repo（資料量龐大）
- `public/db.json` **需手動**執行 `npm run export-db` 後提交，供 GitHub Pages 使用
- TWSE API 有請求頻率限制，`prefetch` 腳本內建延遲避免被封鎖
- 週/月/季/年查詢結果為該時段內每個交易日資料的**彙總**，不額外呼叫 API

---

## 📄 資料來源

- [台灣證券交易所 TWSE — 每日成交量前二十名](https://www.twse.com.tw/zh/trading/historical/mi-stock20.html)
- API：`https://www.twse.com.tw/exchangeReport/MI_INDEX20?response=json&date=YYYYMMDD`
