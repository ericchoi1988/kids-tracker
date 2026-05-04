import { Router } from 'express';
import { prisma } from '../lib/prisma.js';

const router = Router({ mergeParams: true });

const userSelect = { id: true, username: true, displayName: true, color: true, role: true };

/**
 * 用法：
 *   GET    /api/records/:id/comments
 *   POST   /api/records/:id/comments
 *   GET    /api/parent-schedules/:id/comments
 *   POST   /api/parent-schedules/:id/comments
 *   DELETE /api/comments/:commentId
 */

export function buildCommentRouter({ entity }) {
  // entity = 'record' | 'schedule'
  const r = Router({ mergeParams: true });

  r.get('/', async (req, res, next) => {
    try {
      const targetId = req.params.id;
      const where = entity === 'record' ? { recordId: targetId } : { scheduleId: targetId };
      const list = await prisma.comment.findMany({
        where,
        orderBy: { createdAt: 'asc' },
        include: { user: { select: userSelect } },
      });
      res.json(list);
    } catch (err) {
      next(err);
    }
  });

  r.post('/', async (req, res, next) => {
    try {
      const targetId = req.params.id;
      const { content } = req.body || {};
      if (!content || !content.trim()) return res.status(400).json({ error: '請輸入留言內容' });
      // 檢查目標是否存在
      if (entity === 'record') {
        const exists = await prisma.record.findUnique({ where: { id: targetId } });
        if (!exists) return res.status(404).json({ error: '紀錄不存在' });
      } else {
        const exists = await prisma.parentSchedule.findUnique({ where: { id: targetId } });
        if (!exists) return res.status(404).json({ error: '行程不存在' });
      }
      const comment = await prisma.comment.create({
        data: {
          userId: req.user.userId,
          content: content.trim(),
          ...(entity === 'record' ? { recordId: targetId } : { scheduleId: targetId }),
        },
        include: { user: { select: userSelect } },
      });
      res.status(201).json(comment);
    } catch (err) {
      next(err);
    }
  });

  return r;
}

// DELETE /api/comments/:commentId （獨立路由）
router.delete('/:commentId', async (req, res, next) => {
  try {
    const { commentId } = req.params;
    const c = await prisma.comment.findUnique({ where: { id: commentId } });
    if (!c) return res.status(404).json({ error: '留言不存在' });
    if (req.user.role !== 'admin' && c.userId !== req.user.userId) {
      return res.status(403).json({ error: '只能刪除自己的留言' });
    }
    await prisma.comment.delete({ where: { id: commentId } });
    res.status(204).end();
  } catch (err) {
    next(err);
  }
});

export default router;
