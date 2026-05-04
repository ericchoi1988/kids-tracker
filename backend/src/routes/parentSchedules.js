import { Router } from 'express';
import { prisma } from '../lib/prisma.js';
import { buildRepeatDates } from '../lib/repeat.js';

const router = Router();

const userSelect = { id: true, username: true, displayName: true, color: true, role: true };
const scheduleInclude = {
  user: { select: userSelect },
  _count: { select: { comments: true } },
};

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
      include: scheduleInclude,
    });
    res.json(list);
  } catch (err) {
    next(err);
  }
});

// 批次刪除（v2.4）
// 必須在 /:id 之前；admin 可刪所有人，普通用戶只能刪自己的
router.post('/batch-delete', async (req, res, next) => {
  try {
    const { ids } = req.body || {};
    if (!Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({ error: '請傳入要刪除的 id 陣列' });
    }
    const cleanIds = [...new Set(ids.filter((id) => typeof id === 'string' && id.trim()))];
    if (cleanIds.length === 0) {
      return res.status(400).json({ error: 'id 陣列為空或不合法' });
    }
    if (cleanIds.length > 500) {
      return res.status(400).json({ error: '一次最多刪除 500 筆行程' });
    }

    const where = { id: { in: cleanIds } };
    if (req.user.role !== 'admin') {
      where.userId = req.user.userId; // 非 admin 只能刪自己的
    }
    const result = await prisma.parentSchedule.deleteMany({ where });
    res.json({ deleted: result.count, requested: cleanIds.length });
  } catch (err) {
    next(err);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const { occurredAt, endTime, title, content, category, userId, repeatRule } = req.body || {};
    if (!title || !title.trim()) return res.status(400).json({ error: '請輸入標題' });
    if (!occurredAt) return res.status(400).json({ error: '請選擇日期時間' });

    const occurredDate = new Date(occurredAt);
    if (Number.isNaN(occurredDate.getTime())) {
      return res.status(400).json({ error: '日期時間格式不正確' });
    }

    const validRepeat =
      repeatRule && ['weekly', 'monthly', 'yearly'].includes(repeatRule) ? repeatRule : null;

    const targetUserId = req.user.role === 'admin' && userId ? userId : req.user.userId;

    const baseData = {
      userId: targetUserId,
      title: title.trim(),
      content: content || '',
      category: category || '家長行程',
      endTime: endTime || null,
    };

    const item = await prisma.$transaction(async (tx) => {
      const first = await tx.parentSchedule.create({
        data: { ...baseData, occurredAt: occurredDate },
        include: scheduleInclude,
      });

      if (validRepeat) {
        let repeatDates;
        try {
          repeatDates = buildRepeatDates(occurredDate, validRepeat);
        } catch (err) {
          throw new Error(`建立重複日期失敗：${err.message}`);
        }
        if (repeatDates.length > 0) {
          await tx.parentSchedule.createMany({
            data: repeatDates.map((d) => ({ ...baseData, occurredAt: d })),
          });
        }
      }

      return first;
    });

    res.status(201).json(item);
  } catch (err) {
    if (err.code === 'P2003') {
      return res.status(400).json({ error: '指定的用戶不存在' });
    }
    if (err.message?.startsWith('建立重複日期失敗')) {
      return res.status(400).json({ error: err.message });
    }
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
      include: scheduleInclude,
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
