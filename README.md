# 每日熱門股票追蹤分析

台灣證券交易所（TWSE）每日成交量前二十名證券追蹤與分析系統。

## 如何執行

```bash
npm install
npm run start
```

- 前端（Vite dev server）：http://localhost:5173
- 後端 API（Express）：http://localhost:3001

> `npm run start` 使用 `concurrently` 同時啟動前後端。

## 資料來源

- [台灣證券交易所 TWSE](https://www.twse.com.tw/)
- API 端點：`https://www.twse.com.tw/exchangeReport/MI_INDEX20`

## 功能特色

- **每日熱門股票排行**：依成交股數列出前二十名證券
- **多週期查詢**：支援日 / 週 / 月 / 季 / 年等時間維度
- **互動式圖表**：以 Recharts 呈現成交量趨勢分析
- **BNF 式分析師評語**：根據實際數據自動生成市場解讀
- **本地快取**：已查詢過的日期資料儲存於 `server/db.json`，避免重複請求
- **響應式介面**：桌機與行動裝置皆可使用

## 技術堆疊

| 層面 | 技術 |
|------|------|
| 前端 | React 19 + TypeScript + Vite |
| 樣式 | Tailwind CSS v4 |
| 圖表 | Recharts |
| 後端 | Node.js + Express 5 |
| 語言伺服器 | tsx（TypeScript 執行器）|
