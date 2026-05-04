/**
 * 安全建立重複日期。
 *
 * v2.4 修正：
 *  - 月底安全：原生 Date.setMonth 對 1/31 +1 月會跳到 3/3（overflow）。
 *    新邏輯：若目標月沒有該日數，clamp 到該月最後一天。
 *  - 閏年安全：2024-02-29 + 1 年 → 2025-02-28（而非 2025-03-01）。
 *  - 保留時/分/秒/毫秒，避免時區轉換的微小漂移。
 *  - 規則化：repeatCount 為正整數，避免無限或負次數。
 *
 * @param {Date|string} baseDate - 第一筆事件的時間（已建立過，不會包含在 dates）
 * @param {'weekly'|'monthly'|'yearly'} repeatRule
 * @param {object} [options]
 * @param {number} [options.weeklyCount=52]
 * @param {number} [options.monthlyCount=12]
 * @param {number} [options.yearlyCount=5]
 * @returns {Date[]} 不含 baseDate 的後續日期
 */
export function buildRepeatDates(baseDate, repeatRule, options = {}) {
  const allowed = ['weekly', 'monthly', 'yearly'];
  if (!allowed.includes(repeatRule)) return [];

  const base = new Date(baseDate);
  if (Number.isNaN(base.getTime())) {
    throw new Error('Invalid baseDate for buildRepeatDates');
  }

  const weeklyCount = clampInt(options.weeklyCount ?? 52, 1, 520);
  const monthlyCount = clampInt(options.monthlyCount ?? 12, 1, 240);
  const yearlyCount = clampInt(options.yearlyCount ?? 5, 1, 30);

  const count =
    repeatRule === 'weekly'
      ? weeklyCount
      : repeatRule === 'monthly'
      ? monthlyCount
      : yearlyCount;

  const dates = [];
  for (let i = 1; i <= count; i++) {
    let next;
    if (repeatRule === 'weekly') {
      next = addDays(base, 7 * i);
    } else if (repeatRule === 'monthly') {
      next = addMonthsClamped(base, i);
    } else {
      next = addYearsClamped(base, i);
    }
    if (!Number.isNaN(next.getTime())) {
      dates.push(next);
    }
  }
  return dates;
}

function clampInt(n, min, max) {
  const v = Math.floor(Number(n));
  if (!Number.isFinite(v)) return min;
  return Math.min(max, Math.max(min, v));
}

function addDays(date, days) {
  const d = new Date(date.getTime());
  d.setDate(d.getDate() + days);
  return d;
}

/**
 * 加 N 個月，並在目標月日數不足時 clamp 到該月最後一天。
 * 例：2026-01-31 + 1 月 = 2026-02-28（不是 2026-03-03）
 */
function addMonthsClamped(date, months) {
  const year = date.getFullYear();
  const month = date.getMonth();
  const day = date.getDate();
  const targetMonth = month + months;
  const targetYear = year + Math.floor(targetMonth / 12);
  const normalizedMonth = ((targetMonth % 12) + 12) % 12;
  const lastDay = new Date(targetYear, normalizedMonth + 1, 0).getDate();
  const safeDay = Math.min(day, lastDay);
  return new Date(
    targetYear,
    normalizedMonth,
    safeDay,
    date.getHours(),
    date.getMinutes(),
    date.getSeconds(),
    date.getMilliseconds()
  );
}

/**
 * 加 N 年，並處理 2/29 → 平年 clamp 到 2/28。
 */
function addYearsClamped(date, years) {
  const targetYear = date.getFullYear() + years;
  const month = date.getMonth();
  const day = date.getDate();
  const lastDay = new Date(targetYear, month + 1, 0).getDate();
  const safeDay = Math.min(day, lastDay);
  return new Date(
    targetYear,
    month,
    safeDay,
    date.getHours(),
    date.getMinutes(),
    date.getSeconds(),
    date.getMilliseconds()
  );
}
