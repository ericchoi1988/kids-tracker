import { format } from 'date-fns';

/**
 * 統一的日期顯示格式化函式（DD/MM 風格）
 *
 * - dateOnly:  '04/05'           // 日/月
 * - dateFull:  '04/05/2026'       // 日/月/年
 * - time:      '14:30'
 * - dateTime:  '04/05/2026 14:30'
 * - dateTimeShort: '04/05 14:30'  // 用於短摘要
 * - monthYear: '2026年5月'        // 月份標題
 * - exportTag: '2026-05'          // 匯出檔名用
 */
export function fmtDateOnly(d) {
  return format(new Date(d), 'dd/MM');
}
export function fmtDateFull(d) {
  return format(new Date(d), 'dd/MM/yyyy');
}
export function fmtTime(d) {
  return format(new Date(d), 'HH:mm');
}
export function fmtDateTime(d) {
  return format(new Date(d), 'dd/MM/yyyy HH:mm');
}
export function fmtDateTimeShort(d) {
  return format(new Date(d), 'dd/MM HH:mm');
}
export function fmtMonthYear(d) {
  const date = new Date(d);
  return `${date.getFullYear()} 年 ${date.getMonth() + 1} 月`;
}
export function fmtExportTag(d) {
  return format(new Date(d), 'yyyy-MM');
}
