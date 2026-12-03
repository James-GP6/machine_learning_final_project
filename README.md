# CampusFlow｜AI 智慧時間管理與課業協作平台

專為大學生打造的 AI 智慧時間管理與課業協作平台。整合每週課表、空檔偵測、任務管理、突發任務動態重排、專注狀態紀錄與 AI 課業輔助，幫助你更有彈性地安排學習與生活。

## 功能特色

- **今日指揮台**：集中查看今日安排、待辦任務與 AI 時間建議。
- **每週課表與空檔**：管理固定課程與行程，計算可運用的學習時段。
- **任務與突發事件**：追蹤截止日、重要性、難度與預估時間，並可拆解任務步驟。
- **AI 動態排程**：依課表空檔、待辦事項與專注紀錄產生時間建議，並可因應新任務重新規劃。
- **專注計時與狀態校準**：記錄實際投入時間，協助回顧預估與實際耗時。
- **AI 課業工作室**：提供報告寫作、解題引導與考前複習等課業協助。
- **本機資料與 Firebase 同步**：未設定 Firebase 時可使用瀏覽器本機儲存；完成設定後可使用 Google 登入與 Firestore 雲端同步。
- **多種外觀主題**：提供森林、夜色、明亮與深色主題。

## 技術架構

- React 19、TypeScript、Vite
- Tailwind CSS 4、Motion、Lucide React
- Express
- Firebase Authentication、Cloud Firestore
- Google Gemini API
- Bun（專案提供 `bun.lock`）

## 開始使用

### 需求

- Bun
- Node.js（執行伺服器與相關工具）
- 若要使用 AI 與雲端功能，另需設定 Gemini API 與 Firebase

### 安裝與啟動

```bash
bun install
cp .env.example .env
```

在 `.env` 填入需要的環境變數後，啟動開發伺服器：

```bash
bun run dev
```

預設伺服器連接埠為 `3000`，可透過 `PORT` 調整。

### 可用指令

| 指令 | 說明 |
| --- | --- |
| `bun run dev` | 啟動開發伺服器 |
| `bun run build` | 建置前端 production bundle |
| `bun run preview` | 預覽 Vite production build |
| `bun run lint` | 執行 TypeScript 型別檢查 |
| `bun run start` | 使用 Node.js 啟動伺服器 |

## 環境變數

請參考 [`.env.example`](.env.example)：

| 變數 | 用途 |
| --- | --- |
| `GEMINI_API_KEY` | Gemini AI API 金鑰（伺服器端） |
| `PORT` | Express 伺服器連接埠，預設 `3000` |
| `FIREBASE_PROJECT_ID` | 伺服器端 Firebase 專案 ID |
| `VITE_FIREBASE_API_KEY` | Firebase Web API key |
| `VITE_FIREBASE_APP_ID` | Firebase Web app ID |
| `VITE_FIREBASE_AUTH_DOMAIN` | Firebase Authentication 網域 |
| `VITE_FIREBASE_FIRESTORE_DATABASE_ID` | Firestore database ID |
| `VITE_FIREBASE_PROJECT_ID` | 前端 Firebase 專案 ID |

Firebase Authentication、Firestore、安全規則與本機開發的詳細設定，請參考 [`docs/FIREBASE_SETUP.md`](docs/FIREBASE_SETUP.md)。

> `VITE_*` 變數會被打包至瀏覽器端，請勿在其中放入秘密。不要提交 `.env`、服務帳戶憑證或 API 金鑰至 Git。

## 資料與安全

- 未登入或未設定 Firebase 時，任務、課表與專注紀錄會保存在瀏覽器 `localStorage`。
- Firebase 雲端同步需完成前端 Firebase 設定；首次匯入本機資料時，應用程式會先請使用者確認。
- 伺服器端 AI/API 功能需要相應 Firebase 專案設定與憑證；未完成設定時，受保護的 API 不會開放使用。
- Firestore 規則應部署至你自己的 Firebase 專案，並依照 [`docs/FIREBASE_SETUP.md`](docs/FIREBASE_SETUP.md) 設定。

## 專案結構

```text
.
├── docs/                 # Firebase 與雲端同步設定文件
├── public/               # 靜態資源
├── src/
│   ├── components/       # React UI 元件
│   ├── data/             # 初始資料
│   ├── utils/            # 排程等輔助邏輯
│   ├── App.tsx            # 應用程式主畫面與狀態管理
│   └── firebase*.ts       # Firebase 設定、資料與 API
├── server.ts              # Express 伺服器
└── package.json           # 相依套件與指令
```

## 授權

目前 repository 未指定授權條款。如需使用、修改或散布本專案，請先向專案維護者確認。
