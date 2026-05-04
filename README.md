# 🧸 小寶貝日誌（Kids Tracker） v2.4

一個給家長的小朋友每日紀錄與家庭協作網頁應用。

> v2 升級重點：**多用戶帳密登入** + **管理員後台** + **小朋友多選查看** + **家長行程** + **留言溝通** + **週曆視圖**
>
> v2.1 新增：**日期格式 DD/MM** + **教會分類 ⛪** + **香港 2026/2027 公眾假期（外傭/法定假標示）** + **列表分頁（30 則/頁）**
>
> v2.3 新增：**時間範圍**（endTime） + **重複規則**（weekly / monthly / yearly）
>
> v2.4 修正：
> - 🔧 **重複規則 bug** — 修复月底 / 閏年 overflow。例如 1/31 每月重複不再跳到 3/3，而是 clamp 到該月最後一天；2/29 每年重複在平年會 clamp 到 2/28。
> - 🚫 **Transaction 包裝**：任一重複筆建立失敗、整批 rollback，並回友善中文錯誤訊息。
> - 🗑️ **新增「刪除選取」** — 列表視圖可同時勾選多筆紀錄/行程一鍵刪除（有確認對話框）。

---

## ✨ 功能

### 用戶與權限
- **管理員 / 家長 兩種身份**
- 管理員可新增、編輯、刪除用戶帳號
- 系統至少保留一個管理員，且管理員不能刪除自己
- 每位用戶有獨立帳密、顯示名稱、代表色

### 小朋友 Profile
- 自訂頭像、代表色、生日
- **可獨立選擇單一或多位寶貝同時查看**
- 「全部」「選 1 位」「選多位」三種模式

### 紀錄
- 7 種分類（飲食 / 學習 / 健康 / 活動 / 情緒 / 睡眠 / 其他）
- 每則紀錄會記錄建立者
- **刪除前會二次確認**

### 家長行程
- 家長可自行加入個人行程（家庭、工作、醫療等）
- **所有人都看得到所有家長行程**（家庭共享）
- 每位家長只能編輯／刪除自己加的（管理員可管理全部）
- 行程與小朋友紀錄一同顯示在月曆 / 週曆 / 列表

### 留言
- 紀錄與家長行程都支援留言
- 任何用戶都可以留言（用於跨用戶溝通）
- 自己的留言可刪；管理員可刪除任何留言

### 視圖
- **月曆**：每日顯示前 5 筆，超過顯示「還有 N 則」
- **週曆**（緊湊行事曆樣式）：7 欄，每日顯示完整列表
- **列表**：搜尋、篩選分類／類型、多選複製到剪貼簿
- 列表預設只顯示今日及未來，可切換顯示全部
- 每月可匯出 Excel（包含小朋友紀錄與家長行程）

---

## 🚀 用 Docker 一鍵啟動

```bash
git clone <repo-url>
cd kids-tracker
cp .env.example .env
# 編輯 .env，至少修改 ADMIN_PASSWORD 與 JWT_SECRET

docker compose up -d --build
```

開啟 [http://localhost:8080](http://localhost:8080)，使用 `.env` 中的 `ADMIN_USERNAME` / `ADMIN_PASSWORD` 登入。

### 首次登入後務必：

1. 點 **「用戶管理」**修改 admin 密碼
2. **新增其他家長帳號**
3. 點 **「管理寶貝」**新增小朋友 Profile

---

## 🔧 從 v1 升級

> v1 使用「單一共用密碼」登入，v2 改為帳密登入。

### 舊資料庫已有資料

1. 備份 PostgreSQL 資料：
   ```bash
   docker compose exec postgres pg_dump -U kidsapp kidsdb > backup_v1.sql
   ```
2. 編輯 `.env`，新增 `ADMIN_USERNAME` / `ADMIN_PASSWORD` / `ADMIN_DISPLAY_NAME`
3. 拉取 v2 程式碼後重新建置：
   ```bash
   docker compose up -d --build
   ```
4. 系統首次啟動會：
   - 自動加上 `User` / `ParentSchedule` / `Comment` 三張新表
   - 既有 `Child` 與 `Record` 表保留所有資料
   - 既有紀錄的「建立者」欄位為 NULL（顯示為「未知」）
5. 用 admin 帳號登入後，即可在「用戶管理」新增其他家長帳號

> ⚠️ 升級後舊的 `APP_PASSWORD` 不再有效，請使用新的 admin 帳密登入。

---

## 🏗️ 架構

```
kids-tracker/
├── backend/             # Node.js + Express + Prisma + PostgreSQL
│   ├── src/
│   │   ├── index.js
│   │   ├── lib/
│   │   │   ├── prisma.js
│   │   │   └── bootstrap.js   # 啟動時建立預設 admin
│   │   ├── middleware/auth.js # JWT + requireAdmin
│   │   └── routes/
│   │       ├── auth.js              # /api/auth/login, /verify
│   │       ├── users.js             # /api/users (admin only for write)
│   │       ├── children.js          # /api/children
│   │       ├── records.js           # /api/records (含留言計數)
│   │       ├── parentSchedules.js   # /api/parent-schedules
│   │       └── comments.js          # /api/.../comments + /api/comments/:id
│   └── prisma/schema.prisma         # PostgreSQL schema
├── frontend/            # React + Vite + Tailwind
│   └── src/
│       ├── App.jsx
│       ├── lib/
│       │   ├── api.js
│       │   ├── categories.js
│       │   ├── events.js            # 統一 record + schedule 為 event
│       │   └── UserContext.jsx
│       ├── pages/{LoginPage,HomePage}.jsx
│       └── components/
│           ├── ChildSelector.jsx        # 多選
│           ├── ChildManagerModal.jsx
│           ├── UserManagerModal.jsx     # admin 用戶管理
│           ├── RecordFormModal.jsx      # 切換 record / schedule
│           ├── RecordDetailModal.jsx    # 詳情 + 留言
│           ├── CalendarView.jsx
│           ├── WeekView.jsx             # 緊湊行事曆
│           ├── ListView.jsx
│           ├── ConfirmDialog.jsx
│           └── Modal.jsx
└── docker-compose.yml
```

---

## 🛠️ 本機開發

```bash
# 後端
cd backend
npm install
cp ../.env.example .env
# 設定 DATABASE_URL=postgresql://...
npx prisma db push
npm run dev   # http://localhost:4000

# 前端（另一個 terminal）
cd frontend
npm install
npm run dev   # http://localhost:5173（vite 預設代理 /api 到 4000）
```

> 注意：本機開發若沒有 PostgreSQL，可暫時把 `backend/prisma/schema.prisma` 改成 SQLite：
> ```
> provider = "sqlite"
> url      = "file:./dev.db"
> ```
> 上 production 時記得改回去（`schema.prisma.pgbak` 是 PostgreSQL 版本備份）。

---

## 🔐 安全建議

- `JWT_SECRET` 請改成隨機字串（生成範例：`openssl rand -hex 32`）
- 預設 admin 密碼 `admin1234` 一定要改
- 部署到網路上時建議搭配反向代理（Caddy / nginx）並啟用 HTTPS
- 每個家長帳號設不同密碼，提升追蹤建立者／留言來源的可信度

---

## 📜 授權

MIT

