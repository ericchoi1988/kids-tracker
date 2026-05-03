FROM node:20-alpine

WORKDIR /app

# 安裝必要工具
RUN apk add --no-cache openssl

# 先複製 package 與 prisma schema 進行依賴安裝
COPY package*.json ./
COPY prisma ./prisma/

RUN npm install --omit=dev && npx prisma generate

# 複製程式碼
COPY . .

EXPOSE 4000

# 啟動時自動同步 schema 然後啟動服務
CMD ["sh", "-c", "npx prisma db push --skip-generate --accept-data-loss && node src/index.js"]
