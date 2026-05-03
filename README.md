# 🧸 小寶貝日誌 · Kids Tracker

一個簡約可愛的家庭日誌網頁，幫助家長記錄小朋友每天的生活點滴。
適合多名小朋友 Profile 並存、月曆與列表兩種瀏覽方式、Excel 匯出、剪貼簿快速分享。

> 全棧 Docker 化部署，一行指令啟動。

---

## ✨ 功能

| 類別 | 功能 |
| --- | --- |
| 🔐 認證 | 單一共用密碼登入（環境變數設定）+ JWT session |
| 👶 寶貝 Profile | 新增、編輯、刪除小朋友，可選頭像 emoji 與代表色 |
| 📝 紀錄管理 | 新增 / 編輯 / 刪除紀錄；分類（飲食、學習、健康、活動、情緒、睡眠、其他） |
| 🛡 安全刪除 | 刪除紀錄與寶貝皆需二次確認 |
| 📅 月曆 view | 月份切換、每日顯示前 5 筆紀錄、點擊日期看當日全部紀錄 |
| 📊 Excel 匯出 | 一鍵匯出當月紀錄為 `.xlsx`（含日期、時間、寶貝、分類、標題、內容） |
| 📋 列表 view | 詳細顯示全部紀錄、搜尋、分類過濾、多選後一鍵複製到剪貼簿 |
| 🎨 設計 | 柔和粉彩配色、圓角卡片、Noto Sans TC + Quicksand 字體、繁體中文介面 |

---

## 🛠 技術架構

```
┌──────────────────┐       ┌──────────────────┐       ┌──────────────────┐
│   frontend       │       │   backend        │       │   postgres       │
│   React + Vite   │ ──▶  │   Express + JWT  │ ──▶  │   PostgreSQL 16  │
│   Tailwind       │       │   Prisma ORM     │       │                  │
│   Nginx (port 80)│       │   (port 4000)    │       │   (port 5432)    │
└──────────────────┘       └──────────────────┘       └──────────────────┘
       ▲                            │
       │ /api/* 反向代理 ──────────┘
       │
   user :8080
```

- **前端**：React 18、React Router、TailwindCSS、Lucide icons、ExcelJS、date-fns
- **後端**：Node.js 20、Express、Prisma、JSON Web Token
- **資料庫**：PostgreSQL 16（資料以 docker volume 持久化）
- **部署**：docker-compose（三個 container：frontend / backend / postgres）

---

## 🚀 快速開始

### 1. 安裝需求
- Docker 24+
- Docker Compose v2（已內建於 Docker Desktop）

### 2. 取得程式碼
```bash
git clone <你的 git repo URL>
cd kids-tracker
```

### 3. 設定環境變數
```bash
cp .env.example .env
# 開啟 .env 修改密碼
nano .env
```

`.env` 內容：
```env
DB_USER=kidsapp
DB_PASSWORD=請改成強密碼
DB_NAME=kidsdb

# 登入此網頁使用的密碼
APP_PASSWORD=請改成自己的密碼

# JWT 密鑰，用於簽發登入 token（隨機字串即可）
JWT_SECRET=請改成一段隨機亂碼

# 對外網頁端口
WEB_PORT=8080
```

⚠️ **首次部署前務必修改 `APP_PASSWORD`、`DB_PASSWORD`、`JWT_SECRET`**。

### 4. 啟動
```bash
docker compose up -d --build
```

第一次啟動會自動：
1. 建立 PostgreSQL 容器並等待健康檢查
2. 建立後端，並執行 `prisma db push` 自動建立資料表
3. 建立並運行前端 nginx 容器

### 5. 開啟瀏覽器
```
http://localhost:8080
```

輸入你在 `.env` 設定的 `APP_PASSWORD` 即可進入。

---

## 🧰 常用指令

```bash
# 查看日誌
docker compose logs -f

# 只看後端日誌
docker compose logs -f backend

# 停止
docker compose down

# 停止並清空資料庫（⚠️ 會刪除所有紀錄）
docker compose down -v

# 重建（程式碼有更新時）
docker compose up -d --build
```

---

## 💾 備份與還原

資料儲存於 docker volume `postgres_data`。

### 備份
```bash
docker exec kids-tracker-db pg_dump -U kidsapp kidsdb > backup_$(date +%Y%m%d).sql
```

### 還原
```bash
cat backup_20260101.sql | docker exec -i kids-tracker-db psql -U kidsapp -d kidsdb
```

---

## 🗂 專案結構

```
kids-tracker/
├── docker-compose.yml          # 三服務編排
├── .env.example
├── .gitignore
├── README.md
├── backend/
│   ├── Dockerfile
│   ├── package.json
│   ├── prisma/
│   │   └── schema.prisma       # Child / Record 資料模型
│   └── src/
│       ├── index.js            # Express 入口
│       ├── lib/prisma.js
│       ├── middleware/auth.js  # JWT 驗證
│       └── routes/
│           ├── auth.js         # POST /api/auth/login
│           ├── children.js     # CRUD /api/children
│           └── records.js      # CRUD /api/records
└── frontend/
    ├── Dockerfile              # 多階段：build + nginx serve
    ├── nginx.conf              # /api/* 反向代理至 backend
    ├── package.json
    ├── tailwind.config.js
    ├── vite.config.js
    ├── index.html
    └── src/
        ├── main.jsx
        ├── App.jsx
        ├── index.css           # Tailwind + 自訂主題
        ├── lib/
        │   ├── api.js          # axios + token 攔截器
        │   └── categories.js
        ├── pages/
        │   ├── LoginPage.jsx
        │   └── HomePage.jsx
        └── components/
            ├── ChildSelector.jsx
            ├── ChildManagerModal.jsx
            ├── RecordFormModal.jsx
            ├── CalendarView.jsx     # 月曆 + Excel 匯出
            ├── ListView.jsx         # 列表 + 多選複製
            ├── ConfirmDialog.jsx    # 二次確認
            └── Modal.jsx
```

---

## 🔌 API 速查

所有 `/api/children` 與 `/api/records` 路由皆需 `Authorization: Bearer <token>`。

| Method | Path | 用途 |
| --- | --- | --- |
| `POST` | `/api/auth/login` | 用密碼換 token（30 天有效）|
| `GET`  | `/api/auth/verify` | 驗證 token |
| `GET`  | `/api/children` | 列出所有寶貝（含紀錄數）|
| `POST` | `/api/children` | 新增寶貝 |
| `PUT`  | `/api/children/:id` | 更新 |
| `DELETE` | `/api/children/:id` | 刪除（連帶紀錄）|
| `GET`  | `/api/records?childId=&from=&to=` | 列出紀錄 |
| `POST` | `/api/records` | 新增紀錄 |
| `PUT`  | `/api/records/:id` | 更新 |
| `DELETE` | `/api/records/:id` | 刪除 |

---

## 🛠 本地開發（不用 Docker）

需要先準備一個 PostgreSQL 並設定環境變數。

```bash
# 後端
cd backend
npm install
DATABASE_URL="postgresql://user:pass@localhost:5432/kidsdb" \
  APP_PASSWORD="kids1234" \
  JWT_SECRET="dev-secret" \
  npx prisma db push
npm run dev   # → http://localhost:4000

# 前端（另一個 terminal）
cd frontend
npm install
npm run dev   # → http://localhost:5173（已設定 /api 代理至 4000）
```

---

## 📤 發布到 GitHub

```bash
cd kids-tracker
git init -b main
git add .
git commit -m "feat: initial commit – kids-tracker"
git remote add origin git@github.com:<your-username>/kids-tracker.git
git push -u origin main
```

`.gitignore` 已預設排除 `node_modules/`、`.env`、build 產物等。

---

## 📜 License

MIT — 自由使用、修改、分享。

🌱 **記錄孩子的每一個可愛瞬間，從這個小日誌開始。**
