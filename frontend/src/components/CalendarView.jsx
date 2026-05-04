import { useState, useMemo } from 'react';
import { ChevronLeft, ChevronRight, Download, MessageCircle } from 'lucide-react';
import {
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  eachDayOfInterval,
  format,
  isSameMonth,
  isSameDay,
  addMonths,
  subMonths,
} from 'date-fns';
import ExcelJS from 'exceljs';
import { saveAs } from 'file-saver';
import { getCategoryStyle } from '../lib/categories.js';
import { getHoliday } from '../lib/holidays.js';
import { fmtDateFull, fmtTime, fmtMonthYear, fmtExportTag } from '../lib/dateFormat.js';

const WEEKDAYS = ['日', '一', '二', '三', '四', '五', '六'];

export default function CalendarView({ events, children, activeChildLabel, onSelectEvent, onSelectDate }) {
  const [cursor, setCursor] = useState(new Date());

  const monthStart = startOfMonth(cursor);
  const monthEnd = endOfMonth(cursor);
  const gridStart = startOfWeek(monthStart, { weekStartsOn: 0 });
  const gridEnd = endOfWeek(monthEnd, { weekStartsOn: 0 });
  const days = eachDayOfInterval({ start: gridStart, end: gridEnd });

  const eventsByDate = useMemo(() => {
    const map = new Map();
    for (const e of events) {
      const key = format(new Date(e.occurredAt), 'yyyy-MM-dd');
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(e);
    }
    for (const arr of map.values()) {
      arr.sort((a, b) => new Date(a.occurredAt) - new Date(b.occurredAt));
    }
    return map;
  }, [events]);

  const monthEvents = useMemo(
    () =>
      events
        .filter((e) => isSameMonth(new Date(e.occurredAt), cursor))
        .sort((a, b) => new Date(a.occurredAt) - new Date(b.occurredAt)),
    [events, cursor]
  );

  async function exportMonth() {
    if (monthEvents.length === 0) {
      alert('這個月還沒有紀錄喔 🌱');
      return;
    }

    const wb = new ExcelJS.Workbook();
    wb.creator = '小寶貝日誌';
    wb.created = new Date();

    const ws = wb.addWorksheet(fmtExportTag(cursor));
    ws.columns = [
      { header: '日期', key: 'date', width: 12 },
      { header: '時間', key: 'time', width: 8 },
      { header: '類型', key: 'kind', width: 10 },
      { header: '對象', key: 'subject', width: 14 },
      { header: '分類', key: 'category', width: 10 },
      { header: '標題', key: 'title', width: 28 },
      { header: '詳細內容', key: 'content', width: 50 },
      { header: '建立者', key: 'creator', width: 14 },
      { header: '留言數', key: 'comments', width: 8 },
    ];

    const header = ws.getRow(1);
    header.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    header.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF3D5A80' } };
    header.alignment = { vertical: 'middle', horizontal: 'center' };
    header.height = 24;

    monthEvents.forEach((e) => {
      const d = new Date(e.occurredAt);
      ws.addRow({
        date: fmtDateFull(d),
        time: fmtTime(d),
        kind: e.kind === 'record' ? '小朋友紀錄' : '家長行程',
        subject: e.subject?.name || '',
        category: e.category,
        title: e.title,
        content: e.content,
        creator: e.creator?.displayName || '',
        comments: e.commentsCount,
      });
    });

    ws.eachRow((row, i) => {
      row.alignment = { vertical: 'middle', wrapText: true };
      if (i > 1) row.height = 22;
    });

    const buf = await wb.xlsx.writeBuffer();
    saveAs(
      new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }),
      `小寶貝日誌_${activeChildLabel || '全部'}_${fmtExportTag(cursor)}.xlsx`
    );
  }

  return (
    <div className="space-y-4">
      {/* 月份導覽 */}
      <div className="card flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-2">
          <button onClick={() => setCursor(subMonths(cursor, 1))} className="p-2 rounded-full hover:bg-white">
            <ChevronLeft className="w-5 h-5" />
          </button>
          <h2 className="text-2xl font-bold min-w-[10ch] text-center">{fmtMonthYear(cursor)}</h2>
          <button onClick={() => setCursor(addMonths(cursor, 1))} className="p-2 rounded-full hover:bg-white">
            <ChevronRight className="w-5 h-5" />
          </button>
          <button onClick={() => setCursor(new Date())} className="btn-ghost ml-2">今天</button>
        </div>

        <div className="flex items-center gap-3">
          <span className="text-sm text-deepblue/60">當月共 {monthEvents.length} 則</span>
          <button onClick={exportMonth} className="btn-secondary flex items-center gap-1.5">
            <Download className="w-4 h-4" /> 匯出 Excel
          </button>
        </div>
      </div>

      {/* 假期圖例 */}
      <div className="card py-2 px-3 flex items-center gap-4 flex-wrap text-xs text-deepblue/70">
        <span className="flex items-center gap-1.5">
          <span className="inline-block w-3 h-3 rounded bg-rose-100 border border-rose-300" />
          公眾假期
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block w-3 h-3 rounded bg-amber-100 border border-amber-400" />
          外傭假（法定假期）
        </span>
        <span className="text-deepblue/50">日期格式：DD/MM</span>
      </div>

      {/* 月曆格 */}
      <div className="card p-3 sm:p-4">
        <div className="grid grid-cols-7 gap-1 sm:gap-2 mb-2">
          {WEEKDAYS.map((w, i) => (
            <div key={w} className={`text-center text-sm font-bold py-1 ${
              i === 0 ? 'text-coral' : i === 6 ? 'text-sky-600' : 'text-deepblue/70'
            }`}>{w}</div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1 sm:gap-2">
          {days.map((day) => {
            const key = format(day, 'yyyy-MM-dd');
            const dayEvents = eventsByDate.get(key) || [];
            const inMonth = isSameMonth(day, cursor);
            const isToday = isSameDay(day, new Date());
            const holiday = getHoliday(day);

            // 背景色：法定（外傭假）= 琥珀色；公眾假期 = 玫紅
            const bgClass = !inMonth
              ? 'bg-white/30 opacity-60'
              : holiday?.statutory
              ? 'bg-amber-50'
              : holiday
              ? 'bg-rose-50'
              : 'bg-white/80';

            return (
              <div
                key={key}
                onClick={(e) => {
                  if (e.target === e.currentTarget) onSelectDate?.(day);
                }}
                className={`min-h-[90px] sm:min-h-[110px] p-1.5 sm:p-2 rounded-2xl text-left transition border-2 flex flex-col gap-1 cursor-pointer relative
                  ${bgClass}
                  ${isToday ? 'border-coral shadow-pop' : 'border-white hover:border-deepblue/20'}`}
                title={holiday ? `${holiday.name}${holiday.statutory ? '（外傭假）' : ''}` : ''}
              >
                {/* 假期角標 */}
                {holiday && (
                  <span
                    className={`absolute top-0.5 right-0.5 text-[9px] px-1 py-px rounded-full font-bold pointer-events-none ${
                      holiday.statutory ? 'bg-amber-400 text-amber-900' : 'bg-rose-300 text-rose-900'
                    }`}
                  >
                    {holiday.statutory ? '傭' : '假'}
                  </span>
                )}

                <div className={`text-sm font-bold pointer-events-none ${
                  isToday ? 'text-coral' : 'text-deepblue/80'
                }`}>
                  {format(day, 'd')}
                  {holiday && (
                    <div className="text-[9px] font-semibold leading-tight text-deepblue/60 mt-0.5 truncate">
                      {holiday.name}
                    </div>
                  )}
                </div>

                <div className="flex-1 space-y-0.5 overflow-hidden">
                  {dayEvents.slice(0, 5).map((ev) => {
                    const cat = getCategoryStyle(ev.category);
                    const isSchedule = ev.kind === 'schedule';
                    return (
                      <button
                        key={`${ev.kind}-${ev.id}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectEvent?.(ev);
                        }}
                        className="w-full text-[10px] sm:text-xs px-1.5 py-0.5 rounded truncate font-semibold text-left flex items-center gap-1 hover:brightness-95"
                        style={{
                          backgroundColor: cat.color,
                          color: '#3D5A80',
                          borderLeft: `3px solid ${ev.subject?.color || '#3D5A80'}`,
                        }}
                        title={`${ev.subject?.name} · ${ev.title}`}
                      >
                        <span>{isSchedule ? '👤' : cat.emoji}</span>
                        <span className="truncate">{ev.title}</span>
                        {ev.commentsCount > 0 && (
                          <span className="ml-auto flex items-center gap-0.5 opacity-70">
                            <MessageCircle className="w-2.5 h-2.5" />
                            {ev.commentsCount}
                          </span>
                        )}
                      </button>
                    );
                  })}
                  {dayEvents.length > 5 && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectDate?.(day);
                      }}
                      className="text-[10px] text-deepblue/60 px-1 hover:text-coral"
                    >
                      還有 {dayEvents.length - 5} 則...
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
