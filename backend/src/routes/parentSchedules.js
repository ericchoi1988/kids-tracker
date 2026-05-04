import { Router } from 'express';
import { prisma } from '../lib/prisma.js';

const router = Router();

const userSelect = { id: true, username: true, displayName: true, color: true, role: true };

router.get('/', async (req, res, next) => {
  try {
    const { userId, from, to } = req.query;
    const where = {};
    if (userId && userId !== 'all') where.userId = userId;
    if (from || to) {
      where.occurredAt = {};
      if (from) where.occurredAt.gte = new Date(from);
      if (to) where.occurredAt.lte = new Date(to);
    }
    const list = await prisma.parentSchedule.findMany({
      where,
      orderBy: { occurredAt: 'asc' },
      include: {
        user: { select: userSelect },
        _count: { select: { comments: true } },
      },
    });
    res.json(list);
  } catch (err) {
    next(err);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const { occurredAt, title, content, category, userId } = req.body || {};
    if (!title || !title.trim()) return res.status(400).json({ error: '請輸入標題' });
    if (!occurredAt) return res.status(400).json({ error: '請選擇日期時間' });
    // admin 可代別人建立；parent 只能建立自己的
    const targetUserId = req.user.role === 'admin' && userId ? userId : req.user.userId;
    const item = await prisma.parentSchedule.create({
      data: {
        userId: targetUserId,
        occurredAt: new Date(occurredAt),
        title: title.trim(),
        content: content || '',
        category: category || '家長行程',
      },
      include: {
        user: { select: userSelect },
        _count: { select: { comments: true } },
      },
    });
    res.status(201).json(item);
  } catch (err) {
    next(err);
  }
});

router.put('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    const existing = await prisma.parentSchedule.findUnique({ where: { id } });
    if (!existing) return res.status(404).json({ error: '行程不存在' });
    if (req.user.role !== 'admin' && existing.userId !== req.user.userId) {
      return res.status(403).json({ error: '只能修改自己的行程' });
    }
    const { occurredAt, title, content, category } = req.body || {};
    const item = await prisma.parentSchedule.update({
      where: { id },
      data: {
        ...(occurredAt && { occurredAt: new Date(occurredAt) }),
        ...(title !== undefined && { title: title.trim() }),
        ...(content !== undefined && { content }),
        ...(category !== undefined && { category }),
      },
      include: {
        user: { select: userSelect },
        _count: { select: { comments: true } },
      },
    });
    res.json(item);
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    const existing = await prisma.parentSchedule.findUnique({ where: { id } });
    if (!existing) return res.status(404).json({ error: '行程不存在' });
    if (req.user.role !== 'admin' && existing.userId !== req.user.userId) {
      return res.status(403).json({ error: '只能刪除自己的行程' });
    }
    await prisma.parentSchedule.delete({ where: { id } });
    res.status(204).end();
  } catch (err) {
    next(err);
  }
});

export default router;
