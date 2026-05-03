import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import authRoutes from './routes/auth.js';
import childrenRoutes from './routes/children.js';
import recordsRoutes from './routes/records.js';
import { authMiddleware } from './middleware/auth.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors());
app.use(express.json({ limit: '2mb' }));

// 健康檢查
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// 認證路由（無需登入）
app.use('/api/auth', authRoutes);

// 受保護路由
app.use('/api/children', authMiddleware, childrenRoutes);
app.use('/api/records', authMiddleware, recordsRoutes);

// 錯誤處理
app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(err.status || 500).json({
    error: err.message || '伺服器錯誤',
  });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`🍼 Kids Tracker API listening on port ${PORT}`);
});
