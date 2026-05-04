import { Router } from 'express';
import { prisma } from '../lib/prisma.js';

const router = Router();

const userSelect = { id: true, username: true, displayName: true, color: true, role: true };

// 計算重複日期列表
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

// 取得紀錄列表
router.get('/', async (req, res, next) => {
  try {
    const { childId, from, to } = req.query;
    const where = {};
    if (childId && childId !== 'all') {
      const ids = String(childId).split(',').map((s) => s.trim()).filter(Boolean);
      if (ids.length === 1) where.childId = ids[0];
      else if (ids.length > 1) where.childId = { in: ids };
    }
    if (from || to) {
      where.occurredAt = {};
      if (from) where.occurredAt.gte = new Date(from);
      if (to) where.occurredAt.lte = new Date(to);
    }
    const records = await prisma.record.findMany({
      where,
      orderBy: { occurredAt: 'desc' },
      include: {
        child: { select: { id: true, name: true, emoji: true, color: true } },
        createdBy: { select: userSelect },
        _count: { select: { comments: true } },
      },
    });
    res.json(records);
  } catch (err) {
    next(err);
  }
});

// 新增紀錄（支援 endTime + repeat）
router.post('/', async (req, res, next) => {
  try {
    const { childId, occurredAt, endTime, title, content, category, repeatRule } = req.body || {};
    if (!childId) return res.status(400).json({ error: '請選擇小朋友' });
    if (!title || !title.trim()) return res.status(400).json({ error: '請輸入標題' });
    if (!occurredAt) return res.status(400).json({ error: '請選擇日期時間' });

    const baseData = {
      childId,
      createdById: req.user.userId,
      title: title.trim(),
      content: content || '',
      category: category || '活動',
      endTime: endTime || null,
    };

    // 建立第一筆
    const record = await prisma.record.create({
      data: { ...baseData, occurredAt: new Date(occurredAt) },
      include: {
        child: { select: { id: true, name: true, emoji: true, color: true } },
        createdBy: { select: userSelect },
        _count: { select: { comments: true } },
      },
    });

    // 若有 repeat，批次建立後續紀錄
    if (repeatRule && ['weekly', 'monthly', 'yearly'].includes(repeatRule)) {
      const dates = buildRepeatDates(new Date(occurredAt), repeatRule);
      await prisma.record.createMany({
        data: dates.map((d) => ({ ...baseData, occurredAt: d })),
      });
    }

    res.status(201).json(record);
  } catch (err) {
    next(err);
  }
});

// 更新紀錄
router.put('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    const { occurredAt, endTime, title, content, category, childId } = req.body || {};
    const record = await prisma.record.update({
      where: { id },
      data: {
        ...(occurredAt && { occurredAt: new Date(occurredAt) }),
        ...(endTime !== undefined && { endTime: endTime || null }),
        ...(title !== undefined && { title: title.trim() }),
        ...(content !== undefined && { content }),
        ...(category !== undefined && { category }),
        ...(childId !== undefined && { childId }),
      },
      include: {
        child: { select: { id: true, name: true, emoji: true, color: true } },
        createdBy: { select: userSelect },
        _count: { select: { comments: true } },
      },
    });
    res.json(record);
  } catch (err) {
    next(err);
  }
});

// 刪除紀錄
router.delete('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    await prisma.record.delete({ where: { id } });
    res.status(204).end();
  } catch (err) {
    next(err);
  }
});

export default router;
