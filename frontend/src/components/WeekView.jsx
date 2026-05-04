import { useState, useMemo } from 'react';
import { ChevronLeft, ChevronRight, MessageCircle } from 'lucide-react';
import {
  startOfWeek,
  endOfWeek,
  eachDayOfInterval,
  format,
  isSameDay,
  addWeeks,
  subWeeks,
} from 'date-fns';
import { getCategoryStyle } from '../lib/categories.js';

const WEEKDAYS = ['日', '一', '二', '三', '四', '五', '六'];

export default function WeekView({ events, onSelectEvent, onSelectDate }) {
  const [cursor, setCursor] = useState(new Date());

  const weekStart = startOfWeek(cursor, { weekStartsOn: 0 });
  const weekEnd = endOfWeek(cursor, { weekStartsOn: 0 });
  const days = eachDayOfInterval({ start: weekStart, end: weekEnd });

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

  const totalThisWeek = days.reduce(
    (s, d) => s + (eventsByDate.get(format(d, 'yyyy-MM-dd'))?.length || 0),
    0
  );

  return (
    <div className="space-y-4">
      {/* 週導覽 */}
      <div className="card flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setCursor(subWeeks(cursor, 1))}
            className="p-2 rounded-full hover:bg-white"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <h2 className="text-xl sm:text-2xl font-bold text-center">
            {format(weekStart, 'M/d')} – {format(weekEnd, 'M/d')}
            <span className="text-sm text-deepblue/50 font-normal ml-2">
              {format(weekStart, 'yyyy')}
            </span>
          </h2>
          <button
            onClick={() => setCursor(addWeeks(cursor, 1))}
            className="p-2 rounded-full hover:bg-white"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
          <button onClick={() => setCursor(new Date())} className="btn-ghost ml-2">
            本週
          </button>
        </div>
        <span className="text-sm text-deepblue/60">本週共 {totalThisWeek} 則</span>
      </div>

      {/* 7 欄行事曆 */}
      <div className="card p-2 sm:p-3">
        <div className="grid grid-cols-7 gap-1 sm:gap-2">
          {days.map((day, idx) => {
            const key = format(day, 'yyyy-MM-dd');
            const dayEvents = eventsByDate.get(key) || [];
            const isToday = isSameDay(day, new Date());
            return (
              <div
                key={key}
                className={`min-h-[260px] sm:min-h-[400px] rounded-2xl border-2 flex flex-col cursor-pointer transition
                  ${isToday ? 'border-coral bg-white shadow-pop' : 'border-white bg-white/70 hover:border-deepblue/20'}`}
                onClick={(e) => {
                  if (e.target === e.currentTarget) onSelectDate?.(day);
                }}
              >
                {/* 日期 header */}
                <div
                  className={`px-2 py-2 border-b border-deepblue/10 flex items-baseline justify-between pointer-events-none ${
                    idx === 0 ? 'text-coral' : idx === 6 ? 'text-sky-600' : 'text-deepblue/80'
                  }`}
                >
                  <div className="text-xs font-bold">{WEEKDAYS[idx]}</div>
                  <div
                    className={`text-xl sm:text-2xl font-extrabold ${
                      isToday ? 'text-coral' : ''
                    }`}
                  >
                    {format(day, 'd')}
                  </div>
                </div>

                {/* 事件列表 */}
                <div className="flex-1 p-1.5 space-y-1 overflow-y-auto scroll-soft">
                  {dayEvents.length === 0 ? (
                    <div className="text-center text-[10px] text-deepblue/30 pt-4 pointer-events-none">
                      無紀錄
                    </div>
                  ) : (
                    dayEvents.map((ev) => {
                      const cat = getCategoryStyle(ev.category);
                      const isSchedule = ev.kind === 'schedule';
                      return (
                        <button
                          key={`${ev.kind}-${ev.id}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectEvent?.(ev);
                          }}
                          className="w-full text-left px-1.5 py-1 rounded-lg text-[10px] sm:text-xs font-semibold transition hover:brightness-95"
                          style={{
                            backgroundColor: cat.color,
                            color: '#3D5A80',
                            borderLeft: `3px solid ${ev.subject?.color || '#3D5A80'}`,
                          }}
                          title={`${ev.subject?.name} · ${ev.title}`}
                        >
                          <div className="flex items-center gap-0.5 truncate">
                            <span className="opacity-60">
                              {format(new Date(ev.occurredAt), 'HH:mm')}
                            </span>
                            <span>·</span>
                            <span>{isSchedule ? '👤' : cat.emoji}</span>
                            <span className="truncate">{ev.title}</span>
                          </div>
                          <div className="flex items-center gap-1 text-[9px] opacity-70 truncate">
                            <span className="truncate">{ev.subject?.name}</span>
                            {ev.commentsCount > 0 && (
                              <span className="flex items-center gap-0.5 ml-auto">
                                <MessageCircle className="w-2.5 h-2.5" /> {ev.commentsCount}
                              </span>
                            )}
                          </div>
                        </button>
                      );
                    })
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
