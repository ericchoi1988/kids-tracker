import { Router } from 'express';
import { prisma } from '../lib/prisma.js';

const router = Router();

// 取得所有小朋友
router.get('/', async (req, res, next) => {
  try {
    const children = await prisma.child.findMany({
      orderBy: { createdAt: 'asc' },
      include: {
        _count: { select: { records: true } },
      },
    });
    res.json(children);
  } catch (err) {
    next(err);
  }
});

// 新增小朋友
router.post('/', async (req, res, next) => {
  try {
    const { name, emoji, color, birthday } = req.body || {};
    if (!name || !name.trim()) {
      return res.status(400).json({ error: '請輸入名稱' });
    }
    const child = await prisma.child.create({
      data: {
        name: name.trim(),
        emoji: emoji || '👶',
        color: color || '#FFB5B5',
        birthday: birthday ? new Date(birthday) : null,
      },
    });
    res.status(201).json(child);
  } catch (err) {
    next(err);
  }
});

// 更新小朋友
router.put('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    const { name, emoji, color, birthday } = req.body || {};
    const child = await prisma.child.update({
      where: { id },
      data: {
        ...(name !== undefined && { name: name.trim() }),
        ...(emoji !== undefined && { emoji }),
        ...(color !== undefined && { color }),
        ...(birthday !== undefined && { birthday: birthday ? new Date(birthday) : null }),
      },
    });
    res.json(child);
  } catch (err) {
    next(err);
  }
});

// 刪除小朋友（會連帶刪除所有紀錄）
router.delete('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    await prisma.child.delete({ where: { id } });
    res.status(204).end();
  } catch (err) {
    next(err);
  }
});

export default router;
