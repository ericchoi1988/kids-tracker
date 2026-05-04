import bcrypt from 'bcryptjs';
import { prisma } from './prisma.js';

/**
 * 啟動時確保至少存在一個 admin 帳號。
 * 從環境變數 ADMIN_USERNAME / ADMIN_PASSWORD 讀取（預設 admin / admin1234）。
 */
export async function ensureAdmin() {
  const username = process.env.ADMIN_USERNAME || 'admin';
  const password = process.env.ADMIN_PASSWORD || 'admin1234';
  const displayName = process.env.ADMIN_DISPLAY_NAME || '管理員';

  const existing = await prisma.user.findUnique({ where: { username } });
  if (existing) {
    if (existing.role !== 'admin') {
      await prisma.user.update({ where: { id: existing.id }, data: { role: 'admin' } });
      console.log(`✓ 已將「${username}」升級為 admin`);
    }
    return existing;
  }
  const passwordHash = await bcrypt.hash(password, 10);
  const admin = await prisma.user.create({
    data: {
      username,
      passwordHash,
      displayName,
      role: 'admin',
      color: '#FF8FA3',
    },
  });
  console.log(`✓ 已建立預設管理員帳號：${username}（密碼請參考 .env）`);
  return admin;
}
