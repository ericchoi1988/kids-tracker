import { Router } from 'express';
import { prisma } from '../lib/prisma.js';
import { buildRepeatDates } from '../lib/repeat.js';

const router = Router();

const userSelect = { id: true, username: true, displayName: true, color: true, role: true };
const recordInclude = {
  child: { select: { id: true, name: true, emoji: true, color: true } },
  createdBy: { select: userSelect },
  _count: { select: { comments: true } },
};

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
      include: recordInclude,
    });
    res.json(records);
  } catch (err) {
    next(err);
  }
});

// 批次刪除（v2.4）
// 必須放在 /:id 路由之前，避免 path 衝突
router.post('/batch-delete', async (req, res, next) => {
  try {
    const { ids } = req.body || {};
    if (!Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({ error: '請傳入要刪除的 id 陣列' });
    }
    // 過濾掉空字串並去重
    const cleanIds = [...new Set(ids.filter((id) => typeof id === 'string' && id.trim()))];
    if (cleanIds.length === 0) {
      return res.status(400).json({ error: 'id 陣列為空或不合法' });
    }
    // 限制單次最大刪除數，避免誤刪
    if (cleanIds.length > 500) {
      return res.status(400).json({ error: '一次最多刪除 500 筆紀錄' });
    }
    const result = await prisma.record.deleteMany({
      where: { id: { in: cleanIds } },
    });
    res.json({ deleted: result.count });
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

    const occurredDate = new Date(occurredAt);
    if (Number.isNaN(occurredDate.getTime())) {
      return res.status(400).json({ error: '日期時間格式不正確' });
    }

    // 驗證 repeatRule（不丟錯，只是忽略不合法值）
    const validRepeat =
      repeatRule && ['weekly', 'monthly', 'yearly'].includes(repeatRule) ? repeatRule : null;

    const baseData = {
      childId,
      createdById: req.user.userId,
      title: title.trim(),
      content: content || '',
      category: category || '活動',
      endTime: endTime || null,
    };

    // v2.4: transaction 包裝，整批失敗一起 rollback
    const record = await prisma.$transaction(async (tx) => {
      const first = await tx.record.create({
        data: { ...baseData, occurredAt: occurredDate },
        include: recordInclude,
      });

      if (validRepeat) {
        let repeatDates;
        try {
          repeatDates = buildRepeatDates(occurredDate, validRepeat);
        } catch (err) {
          throw new Error(`建立重複日期失敗：${err.message}`);
        }
        if (repeatDates.length > 0) {
          await tx.record.createMany({
            data: repeatDates.map((d) => ({ ...baseData, occurredAt: d })),
          });
        }
      }

      return first;
    });

    res.status(201).json(record);
  } catch (err) {
    // 友善錯誤訊息
    if (err.code === 'P2003') {
      return res.status(400).json({ error: '指定的小朋友不存在' });
    }
    if (err.message?.startsWith('建立重複日期失敗')) {
      return res.status(400).json({ error: err.message });
    }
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
      include: recordInclude,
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
