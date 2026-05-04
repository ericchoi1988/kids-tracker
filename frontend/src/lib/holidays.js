/**
 * 香港 2026 / 2027 公眾假期 + 法定（勞工/外傭）假期
 *
 * 資料來源：
 *   - GovHK 憲報 https://www.gov.hk/tc/about/abouthk/holiday/2026.htm
 *   - 勞工處 https://www.labour.gov.hk/tc/news/latest_holidays2026.htm
 *
 * statutory = true：法定假期，外傭、所有僱員均放
 * statutory = false：公眾假期（銀行假），銀行/政府放，外傭未必
 */

export const HK_HOLIDAYS = [
  // ── 2026 公眾假期（17 天）──────────────────────────
  { date: '2026-01-01', name: '元旦', statutory: true },
  { date: '2026-02-17', name: '農曆年初一', statutory: true },
  { date: '2026-02-18', name: '農曆年初二', statutory: true },
  { date: '2026-02-19', name: '農曆年初三', statutory: true },
  { date: '2026-04-03', name: '耶穌受難節', statutory: false },
  { date: '2026-04-04', name: '耶穌受難節翌日', statutory: false },
  { date: '2026-04-06', name: '清明節翌日', statutory: true }, // 清明 4/5 為週日，補假
  { date: '2026-04-07', name: '復活節星期一翌日', statutory: true }, // 2026 起復活節星期一為法定假
  { date: '2026-05-01', name: '勞動節', statutory: true },
  { date: '2026-05-25', name: '佛誕翌日', statutory: true }, // 佛誕 5/24 為週日，補假
  { date: '2026-06-19', name: '端午節', statutory: true },
  { date: '2026-07-01', name: '香港特別行政區成立紀念日', statutory: true },
  { date: '2026-09-26', name: '中秋節翌日', statutory: true },
  { date: '2026-10-01', name: '國慶日', statutory: true },
  { date: '2026-10-19', name: '重陽節翌日', statutory: true }, // 重陽 10/18 為週日，補假
  { date: '2026-12-25', name: '聖誕節', statutory: true },
  { date: '2026-12-26', name: '聖誕節後第一個周日', statutory: true },

  // ── 2027 公眾假期（17 天）──────────────────────────
  { date: '2027-01-01', name: '元旦', statutory: true },
  { date: '2027-02-06', name: '農曆年初一', statutory: true },
  { date: '2027-02-08', name: '農曆年初三', statutory: true }, // 初二 2/7 為週日，跳過
  { date: '2027-02-09', name: '農曆年初四', statutory: true }, // 補假
  { date: '2027-03-26', name: '耶穌受難節', statutory: false },
  { date: '2027-03-27', name: '耶穌受難節翌日', statutory: false },
  { date: '2027-03-29', name: '復活節星期一', statutory: true },
  { date: '2027-04-05', name: '清明節', statutory: true },
  { date: '2027-05-01', name: '勞動節', statutory: true },
  { date: '2027-05-13', name: '佛誕', statutory: true },
  { date: '2027-06-09', name: '端午節', statutory: true },
  { date: '2027-07-01', name: '香港特別行政區成立紀念日', statutory: true },
  { date: '2027-09-16', name: '中秋節翌日', statutory: true },
  { date: '2027-10-01', name: '國慶日', statutory: true },
  { date: '2027-10-08', name: '重陽節', statutory: true },
  { date: '2027-12-25', name: '聖誕節', statutory: true },
  { date: '2027-12-27', name: '聖誕節後第一個周日', statutory: true }, // 12/26 為週日，補到週一
];

const HOLIDAY_MAP = new Map(HK_HOLIDAYS.map((h) => [h.date, h]));

/**
 * 查詢日期是否為公眾假期。傳入 Date 物件或 ISO 字串。
 * 回傳 holiday 物件或 null。
 */
export function getHoliday(date) {
  const d = typeof date === 'string' ? new Date(date) : date;
  // 取本地年月日
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  const key = `${yyyy}-${mm}-${dd}`;
  return HOLIDAY_MAP.get(key) || null;
}
