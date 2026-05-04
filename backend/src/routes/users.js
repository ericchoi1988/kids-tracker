import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { prisma } from '../lib/prisma.js';
import { requireAdmin } from '../middleware/auth.js';

const router = Router();

function publicUser(u) {
  return {
    id: u.id,
    username: u.username,
    displayName: u.displayName,
    color: u.color,
    role: u.role,
    createdAt: u.createdAt,
  };
}

// 全部用戶列表（所有登入者皆可看，用於行程作者顯示）
router.get('/', async (req, res, next) => {
  try {
    const users = await prisma.user.findMany({
      orderBy: { createdAt: 'asc' },
    });
    res.json(users.map(publicUser));
  } catch (err) {
    next(err);
  }
});

// 建立用戶（admin only）
router.post('/', requireAdmin, async (req, res, next) => {
  try {
    const { username, password, displayName, color, role } = req.body || {};
    if (!username || !password || !displayName) {
      return res.status(400).json({ error: '請填寫帳號、密碼與顯示名稱' });
    }
    if (password.length < 4) return res.status(400).json({ error: '密碼至少 4 個字元' });
    if (!/^[A-Za-z0-9_.-]{2,32}$/.test(username)) {
      return res.status(400).json({ error: '帳號需 2-32 字元，僅限英數及 _.- 符號' });
    }
    const exists = await prisma.user.findUnique({ where: { username: username.trim() } });
    if (exists) return res.status(409).json({ error: '帳號已被使用' });
    const passwordHash = await bcrypt.hash(password, 10);
    const user = await prisma.user.create({
      data: {
        username: username.trim(),
        passwordHash,
        displayName: displayName.trim(),
        color: color || '#A6C8FF',
        role: role === 'admin' ? 'admin' : 'parent',
      },
    });
    res.status(201).json(publicUser(user));
  } catch (err) {
    next(err);
  }
});

// 更新用戶（admin only）
router.patch('/:id', requireAdmin, async (req, res, next) => {
  try {
    const { id } = req.params;
    const { displayName, color, role, password } = req.body || {};
    const data = {};
    if (displayName !== undefined) data.displayName = displayName.trim();
    if (color !== undefined) data.color = color;
    if (role !== undefined) data.role = role === 'admin' ? 'admin' : 'parent';
    if (password) {
      if (password.length < 4) return res.status(400).json({ error: '密碼至少 4 個字元' });
      data.passwordHash = await bcrypt.hash(password, 10);
    }
    const user = await prisma.user.update({ where: { id }, data });
    res.json(publicUser(user));
  } catch (err) {
    next(err);
  }
});

// 刪除用戶（admin only，禁止刪除自己）
router.delete('/:id', requireAdmin, async (req, res, next) => {
  try {
    const { id } = req.params;
    if (id === req.user.userId) {
      return res.status(400).json({ error: '不能刪除自己' });
    }
    // 確保系統至少剩 1 個 admin
    const target = await prisma.user.findUnique({ where: { id } });
    if (!target) return res.status(404).json({ error: '帳號不存在' });
    if (target.role === 'admin') {
      const adminCount = await prisma.user.count({ where: { role: 'admin' } });
      if (adminCount <= 1) return res.status(400).json({ error: '至少要保留 1 個管理員' });
    }
    await prisma.user.delete({ where: { id } });
    res.status(204).end();
  } catch (err) {
    next(err);
  }
});

export default router;
