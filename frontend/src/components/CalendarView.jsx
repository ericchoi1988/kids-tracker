import { useState, useMemo } from 'react';
import { ChevronLeft, ChevronRight, Download, Trash2, Pencil } from 'lucide-react';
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

const WEEKDAYS = ['日', '一', '二', '三', '四', '五', '六'];

export default function CalendarView({ records, children, activeChildId, onEdit, onDelete }) {
  const [cursor, setCursor] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(null);

  const monthStart = startOfMonth(cursor);
  const monthEnd = endOfMonth(cursor);
  const gridStart = startOfWeek(monthStart, { weekStartsOn: 0 });
  const gridEnd = endOfWeek(monthEnd, { weekStartsOn: 0 });
  const days = eachDayOfInterval({ start: gridStart, end: gridEnd });

  // 將紀錄按日期分組
  const recordsByDate = useMemo(() => {
    const map = new Map();
    for (const r of records) {
      const key = format(new Date(r.occurredAt), 'yyyy-MM-dd');
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(r);
    }
    // 每日按時間排序
    for (const arr of map.values()) {
      arr.sort((a, b) => new Date(a.occurredAt) - new Date(b.occurredAt));
    }
    return map;
  }, [records]);

  const monthRecords = useMemo(
    () =>
      records
        .filter((r) => isSameMonth(new Date(r.occurredAt), cursor))
        .sort((a, b) => new Date(a.occurredAt) - new Date(b.occurredAt)),
    [records, cursor]
  );

  const selectedDayRecords = selectedDate
    ? recordsByDate.get(format(selectedDate, 'yyyy-MM-dd')) || []
    : [];

  async function exportMonth() {
    if (monthRecords.length === 0) {
      alert('這個月還沒有紀錄喔 🌱');
      return;
    }

    const wb = new ExcelJS.Workbook();
    wb.creator = '小寶貝日誌';
    wb.created = new Date();

    const ws = wb.addWorksheet(format(cursor, 'yyyy-MM'));
    ws.columns = [
      { header: '日期', key: 'date', width: 12 },
      { header: '時間', key: 'time', width: 8 },
      { header: '寶貝', key: 'child', width: 14 },
      { header: '分類', key: 'category', width: 10 },
      { header: '標題', key: 'title', width: 28 },
      { header: '詳細內容', key: 'content', width: 50 },
    ];

    // 表頭樣式
    const header = ws.getRow(1);
    header.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    header.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF3D5A80' },
    };
    header.alignment = { vertical: 'middle', horizontal: 'center' };
    header.height = 24;

    monthRecords.forEach((r) => {
      const d = new Date(r.occurredAt);
      ws.addRow({
        date: format(d, 'yyyy-MM-dd'),
        time: format(d, 'HH:mm'),
        child: r.child?.name || '',
        category: r.category,
        title: r.title,
        content: r.content,
      });
    });

    // 啟用自動換行 + 設定資料行樣式
    ws.eachRow((row, i) => {
      row.alignment = { vertical: 'middle', wrapText: true };
      if (i > 1) row.height = 22;
    });

    const buf = await wb.xlsx.writeBuffer();
    const childLabel =
      activeChildId === 'all'
        ? '全部寶貝'
        : children.find((c) => c.id === activeChildId)?.name || '紀錄';
    saveAs(
      new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }),
      `小寶貝日誌_${childLabel}_${format(cursor, 'yyyy-MM')}.xlsx`
    );
  }

  return (
    <div className="space-y-4">
      {/* 月份導覽 */}
      <div className="card flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setCursor(subMonths(cursor, 1))}
            className="p-2 rounded-full hover:bg-white"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <h2 className="text-2xl font-bold min-w-[10ch] text-center">
            {format(cursor, 'yyyy 年 M 月')}
          </h2>
          <button
            onClick={() => setCursor(addMonths(cursor, 1))}
            className="p-2 rounded-full hover:bg-white"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
          <button onClick={() => setCursor(new Date())} className="btn-ghost ml-2">
            今天
          </button>
        </div>

        <div className="flex items-center gap-3">
          <span className="text-sm text-deepblue/60">當月共 {monthRecords.length} 則紀錄</span>
          <button onClick={exportMonth} className="btn-secondary flex items-center gap-1.5">
            <Download className="w-4 h-4" /> 匯出 Excel
          </button>
        </div>
      </div>

      {/* 月曆格 */}
      <div className="card p-3 sm:p-4">
        <div className="grid grid-cols-7 gap-1 sm:gap-2 mb-2">
          {WEEKDAYS.map((w, i) => (
            <div
              key={w}
              className={`text-center text-sm font-bold py-1 ${
                i === 0 ? 'text-coral' : i === 6 ? 'text-sky-600' : 'text-deepblue/70'
              }`}
            >
              {w}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1 sm:gap-2">
          {days.map((day) => {
            const key = format(day, 'yyyy-MM-dd');
            const dayRecords = recordsByDate.get(key) || [];
            const inMonth = isSameMonth(day, cursor);
            const isToday = isSameDay(day, new Date());
            return (
              <button
                key={key}
                onClick={() => setSelectedDate(day)}
                className={`min-h-[90px] sm:min-h-[110px] p-1.5 sm:p-2 rounded-2xl text-left transition border-2 flex flex-col gap-1
                  ${inMonth ? 'bg-white/80' : 'bg-white/30 opacity-60'}
                  ${isToday ? 'border-coral shadow-pop' : 'border-white hover:border-deepblue/20'}`}
              >
                <div
                  className={`text-sm font-bold ${
                    isToday ? 'text-coral' : 'text-deepblue/80'
                  }`}
                >
                  {format(day, 'd')}
                </div>
                <div className="flex-1 space-y-0.5 overflow-hidden">
                  {dayRecords.slice(0, 5).map((r) => {
                    const cat = getCategoryStyle(r.category);
                    return (
                      <div
                        key={r.id}
                        className="text-[10px] sm:text-xs px-1.5 py-0.5 rounded truncate font-semibold"
                        style={{ backgroundColor: cat.color, color: '#3D5A80' }}
                        title={`${r.child?.name} · ${r.title}`}
                      >
                        {cat.emoji} {r.title}
                      </div>
                    );
                  })}
                  {dayRecords.length > 5 && (
                    <div className="text-[10px] text-deepblue/60 px-1">
                      還有 {dayRecords.length - 5} 則...
                    </div>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 選取日期詳情 */}
      {selectedDate && (
        <div className="card">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-lg font-bold">
              📅 {format(selectedDate, 'yyyy 年 M 月 d 日')} 紀錄（{selectedDayRecords.length}）
            </h3>
            <button onClick={() => setSelectedDate(null)} className="btn-ghost">
              關閉
            </button>
          </div>
          {selectedDayRecords.length === 0 ? (
            <div className="text-center text-deepblue/50 py-6">這一天還沒有紀錄 🌱</div>
          ) : (
            <div className="space-y-2">
              {selectedDayRecords.map((r) => {
                const cat = getCategoryStyle(r.category);
                return (
                  <div
                    key={r.id}
                    className="bg-white/80 rounded-2xl p-3 flex gap-3 items-start"
                  >
                    <div
                      className="shrink-0 w-10 h-10 rounded-xl flex items-center justify-center text-xl"
                      style={{ backgroundColor: r.child?.color || cat.color }}
                    >
                      {r.child?.emoji || cat.emoji}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold">{r.title}</span>
                        <span
                          className="chip"
                          style={{ backgroundColor: cat.color }}
                        >
                          {cat.emoji} {r.category}
                        </span>
                        <span className="text-xs text-deepblue/60">
                          {format(new Date(r.occurredAt), 'HH:mm')} · {r.child?.name}
                        </span>
                      </div>
                      {r.content && (
                        <div className="text-sm text-deepblue/80 mt-1 whitespace-pre-wrap">
                          {r.content}
                        </div>
                      )}
                    </div>
                    <div className="flex gap-1">
                      <button
                        onClick={() => onEdit(r)}
                        className="p-2 rounded-full text-deepblue/60 hover:bg-white"
                        title="編輯"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => onDelete(r)}
                        className="p-2 rounded-full text-coral hover:bg-coral/10"
                        title="刪除"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
