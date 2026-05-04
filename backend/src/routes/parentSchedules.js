import { Router } from 'express';
import { prisma } from '../lib/prisma.js';

const router = Router();

const userSelect = { id: true, username: true, displayName: true, color: true, role: true };

function buildRepeatDates(baseDate, repeatRule) {
  const dates = [];
  const d = new Date(baseDate);
  const repeatCount = repeatRule === 'yearly' ? 5 : repeatRule === 'monthly' ? 12 : 52;
  for (let i = 1; i <= repeatCount; i++) {
    const next = new Date(d);
    if (repeatRule === 'weekly') {
      next.setDate(d.getDate() + 7 * i);
    } else if (repeatRule === 'monthly') {
      next.setMonth(d.getMonth() + i);
    } else if (repeatRule === 'yearly') {
      next.setFullYear(d.getFullYear() + i);
    }
    dates.push(next);
  }
  return dates;
}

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
    const { occurredAt, endTime, title, content, category, userId, repeatRule } = req.body || {};
    if (!title || !title.trim()) return res.status(400).json({ error: '請輸入標題' });
    if (!occurredAt) return res.status(400).json({ error: '請選擇日期時間' });

    const targetUserId = req.user.role === 'admin' && userId ? userId : req.user.userId;

    const baseData = {
      userId: targetUserId,
      title: title.trim(),
      content: content || '',
      category: category || '家長行程',
      endTime: endTime || null,
    };

    const item = await prisma.parentSchedule.create({
      data: { ...baseData, occurredAt: new Date(occurredAt) },
      include: {
        user: { select: userSelect },
        _count: { select: { comments: true } },
      },
    });

    if (repeatRule && ['weekly', 'monthly', 'yearly'].includes(repeatRule)) {
      const dates = buildRepeatDates(new Date(occurredAt), repeatRule);
      await prisma.parentSchedule.createMany({
        data: dates.map((d) => ({ ...baseData, occurredAt: d })),
      });
    }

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
    const { occurredAt, endTime, title, content, category } = req.body || {};
    const item = await prisma.parentSchedule.update({
      where: { id },
      data: {
        ...(occurredAt && { occurredAt: new Date(occurredAt) }),
        ...(endTime !== undefined && { endTime: endTime || null }),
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
