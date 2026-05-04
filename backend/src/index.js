import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import authRoutes from './routes/auth.js';
import usersRoutes from './routes/users.js';
import childrenRoutes from './routes/children.js';
import recordsRoutes from './routes/records.js';
import parentSchedulesRoutes from './routes/parentSchedules.js';
import commentsRoutes, { buildCommentRouter } from './routes/comments.js';
import { authMiddleware } from './middleware/auth.js';
import { ensureAdmin } from './lib/bootstrap.js';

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
app.use('/api/users', authMiddleware, usersRoutes);
app.use('/api/children', authMiddleware, childrenRoutes);
app.use('/api/records', authMiddleware, recordsRoutes);
app.use('/api/records/:id/comments', authMiddleware, buildCommentRouter({ entity: 'record' }));
app.use('/api/parent-schedules', authMiddleware, parentSchedulesRoutes);
app.use('/api/parent-schedules/:id/comments', authMiddleware, buildCommentRouter({ entity: 'schedule' }));
app.use('/api/comments', authMiddleware, commentsRoutes);

// 錯誤處理
app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(err.status || 500).json({
    error: err.message || '伺服器錯誤',
  });
});

(async () => {
  try {
    await ensureAdmin();
  } catch (e) {
    console.error('初始化管理員失敗:', e);
  }
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`🍼 Kids Tracker API listening on port ${PORT}`);
  });
})();
