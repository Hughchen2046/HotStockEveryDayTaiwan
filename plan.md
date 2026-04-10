# 每日熱門股票追蹤分析 - 實作計畫

## 問題描述
建構一個「每日熱門股票追蹤分析」Web 應用，從台灣證券交易所 (TWSE) 取得成交量前二十名證券資料，提供表格與圖表分析，支援日/周/月/季/年範圍查詢。

## 專案 Prompt
- **角色設定**：你是一位每日熱門股分析師，可以提供熱門股的整合
- **使用者輸入**：不同日期、指定日期、指定範圍日期（日、周、月、季、年）
- **AI 回覆格式**：用「表格」或「圖表」提供分析報告，資料儲存在本地 db.json，已有資料可直接讀取
- **選擇方式**：115年04月09日 成交量前二十名證券 → 日期可選（日、周、月、季、年）
- **語氣與風格**：偏分析師 / 日本 BNF 風格
- **資料參考**：https://www.twse.com.tw/zh/trading/historical/mi-stock20.html

## 表格欄位
| 排名 | 證券代號 | 證券名稱 | 成交股數 | 成交筆數 | 開盤價 | 最高價 | 最低價 | 收盤價 | 漲跌(+/-) | 漲跌價差 | 最後揭示買價 | 最後揭示賣價 |

## 技術選型
- **前端**: React + Vite + TypeScript
- **圖表**: Recharts（直條圖，分析不同日/周/月/季/年的股票）
- **樣式**: Tailwind CSS（Bloomberg Terminal 深色專業風格）
- **後端**: Node.js Express（處理 TWSE API 代理 + db.json 快取讀寫）
- **資料來源**:
  - 歷史 API: `https://www.twse.com.tw/exchangeReport/MI_INDEX20?response=json&date=YYYYMMDD`
  - 即時 API: `https://openapi.twse.com.tw/v1/exchangeReport/MI_INDEX20`

## 專案結構
```
vibe-coding-daily-task-15/
├── server/                    # Express 後端
│   ├── index.ts               # Express server 入口
│   ├── routes/
│   │   └── stock.ts           # Stock API 路由
│   ├── services/
│   │   └── twse.ts            # TWSE API 抓取 + 快取邏輯
│   └── db.json                # 本地快取資料
├── src/                       # React 前端
│   ├── App.tsx                # 主應用
│   ├── main.tsx               # 入口
│   ├── components/
│   │   ├── DateSelector.tsx   # 日期選擇器（日/周/月/季/年）
│   │   ├── StockTable.tsx     # 成交量前20表格
│   │   ├── StockChart.tsx     # Recharts 直條圖
│   │   ├── AnalystComment.tsx # BNF 風格分析評論
│   │   └── Header.tsx         # 頂部導覽列
│   ├── hooks/
│   │   └── useStockData.ts    # 資料取得 hook
│   ├── types/
│   │   └── stock.ts           # TypeScript 型別定義
│   ├── utils/
│   │   └── dateUtils.ts       # 日期工具函式
│   └── index.css              # Tailwind + 全域樣式
├── package.json
├── vite.config.ts
├── tailwind.config.js
├── tsconfig.json
└── tsconfig.node.json
```

## 實作步驟

### Phase 1: 專案初始化
- 建立 Vite + React + TypeScript 專案
- 安裝依賴（Recharts, Tailwind CSS, Express, tsx 等）
- 設定 Tailwind CSS + Bloomberg Terminal 深色風格

### Phase 2: 後端 Express Server
- 建立 Express server + TWSE API 代理
- 實作 db.json 快取機制（已有資料直接讀取，無資料才呼叫 TWSE API）
- API 路由：GET /api/stock/:date（單日）、GET /api/stock/range（範圍查詢）
- 處理 TWSE 回傳資料清洗（HTML tag 移除等）

### Phase 3: React 前端元件
- DateSelector：日期選擇器，支援日/周/月/季/年模式切換
- StockTable：Bloomberg 風格表格，欄位完整呈現
- StockChart：Recharts 直條圖，比較不同時期的成交量/價格
- AnalystComment：BNF 風格分析師評語

### Phase 4: 資料串接與整合
- useStockData hook 串接後端 API
- 範圍查詢邏輯（周=5個交易日, 月=當月所有交易日等）
- 載入狀態、錯誤處理

### Phase 5: 優化與測試
- 確認所有功能正常運作
- RWD 響應式設計
- TWSE API rate limiting 處理

## 架構改進（v2）
- 先抓取5年內的每日資料（伺服器啟動時背景執行，僅抓未快取的日期）
- 周/月/季/年資料可由每日資料彙整計算得出，避免頻繁呼叫 TWSE API
  - 新增 `/range/cached` 端點，直接讀 db.json 不呼叫 TWSE（即時回應）
  - 前端優先使用快取資料，缺少的日期才觸發補抓
  - Header 顯示背景預取進度


- TWSE API 有頻率限制，需加入延遲機制（建議每次請求間隔 3-5 秒）
- 歷史 API 回傳的漲跌欄位包含 HTML `<span>` tag，需清洗
- 假日/非交易日無資料，需要處理
- 民國年 ↔ 西元年轉換
- 先抓取5年內的每日資料
- 周/月/季/年資料可由每日資料彙整計算得出，避免頻繁呼叫 TWSE API
