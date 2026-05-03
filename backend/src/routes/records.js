import { Router } from 'express';
import { prisma } from '../lib/prisma.js';

const router = Router();

// 取得紀錄列表（可依小朋友、日期範圍過濾）
router.get('/', async (req, res, next) => {
  try {
    const { childId, from, to } = req.query;
    const where = {};
    if (childId && childId !== 'all') where.childId = childId;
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
      },
    });
    res.json(records);
  } catch (err) {
    next(err);
  }
});

// 新增紀錄
router.post('/', async (req, res, next) => {
  try {
    const { childId, occurredAt, title, content, category } = req.body || {};
    if (!childId) return res.status(400).json({ error: '請選擇小朋友' });
    if (!title || !title.trim()) return res.status(400).json({ error: '請輸入標題' });
    if (!occurredAt) return res.status(400).json({ error: '請選擇日期時間' });

    const record = await prisma.record.create({
      data: {
        childId,
        occurredAt: new Date(occurredAt),
        title: title.trim(),
        content: content || '',
        category: category || '活動',
      },
      include: {
        child: { select: { id: true, name: true, emoji: true, color: true } },
      },
    });
    res.status(201).json(record);
  } catch (err) {
    next(err);
  }
});

// 更新紀錄
router.put('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    const { occurredAt, title, content, category } = req.body || {};
    const record = await prisma.record.update({
      where: { id },
      data: {
        ...(occurredAt && { occurredAt: new Date(occurredAt) }),
        ...(title !== undefined && { title: title.trim() }),
        ...(content !== undefined && { content }),
        ...(category !== undefined && { category }),
      },
      include: {
        child: { select: { id: true, name: true, emoji: true, color: true } },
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
