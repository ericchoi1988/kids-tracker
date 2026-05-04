import { useMemo, useState } from 'react';
import { Copy, Pencil, Trash2, CheckSquare, Square, Search, History, MessageCircle } from 'lucide-react';
import { format, startOfDay } from 'date-fns';
import { getCategoryStyle, CATEGORIES, PARENT_CATEGORIES } from '../lib/categories.js';

const ALL_CATS = [...CATEGORIES, ...PARENT_CATEGORIES];

export default function ListView({ events, onSelectEvent, onEdit, onDelete }) {
  const [selected, setSelected] = useState(new Set());
  const [search, setSearch] = useState('');
  const [filterCategory, setFilterCategory] = useState('all');
  const [filterKind, setFilterKind] = useState('all'); // all | record | schedule
  const [showPast, setShowPast] = useState(false);
  const [copyHint, setCopyHint] = useState('');

  const filtered = useMemo(() => {
    const todayStart = startOfDay(new Date()).getTime();
    return events
      .filter((e) => {
        if (!showPast && new Date(e.occurredAt).getTime() < todayStart) return false;
        if (filterKind !== 'all' && e.kind !== filterKind) return false;
        if (filterCategory !== 'all' && e.category !== filterCategory) return false;
        if (search) {
          const s = search.toLowerCase();
          return (
            e.title.toLowerCase().includes(s) ||
            (e.content || '').toLowerCase().includes(s) ||
            (e.subject?.name || '').toLowerCase().includes(s) ||
            (e.creator?.displayName || '').toLowerCase().includes(s)
          );
        }
        return true;
      })
      .sort((a, b) => {
        const ta = new Date(a.occurredAt).getTime();
        const tb = new Date(b.occurredAt).getTime();
        if (showPast) {
          return Math.abs(ta - todayStart) - Math.abs(tb - todayStart);
        }
        return ta - tb;
      });
  }, [events, search, filterCategory, filterKind, showPast]);

  function toggleOne(id) {
    setSelected((prev) => {
      const n = new Set(prev);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  }

  function toggleAll() {
    if (selected.size === filtered.length) {
      setSelected(new Set());
    } else {
      setSelected(new Set(filtered.map((e) => `${e.kind}:${e.id}`)));
    }
  }

  function copySelected() {
    const target = filtered.filter((e) => selected.has(`${e.kind}:${e.id}`));
    if (target.length === 0) {
      setCopyHint('請先選取至少一筆');
      setTimeout(() => setCopyHint(''), 2000);
      return;
    }
    const lines = target.map((e) => {
      const dt = format(new Date(e.occurredAt), 'yyyy-MM-dd HH:mm');
      const kindLabel = e.kind === 'schedule' ? '【家長】' : '';
      const subj = e.subject?.name || '';
      const head = `${dt}｜${kindLabel}${subj}｜${e.category}｜${e.title}`;
      return e.content ? `${head}\n${e.content}` : head;
    });
    const text = lines.join('\n\n');
    navigator.clipboard.writeText(text).then(
      () => {
        setCopyHint(`已複製 ${target.length} 則 ✨`);
        setTimeout(() => setCopyHint(''), 2200);
      },
      () => {
        setCopyHint('複製失敗');
        setTimeout(() => setCopyHint(''), 2200);
      }
    );
  }

  const allSelected = filtered.length > 0 && selected.size === filtered.length;

  return (
    <div className="space-y-3">
      {/* 篩選列 */}
      <div className="card flex flex-wrap gap-3 items-center">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-deepblue/40" />
          <input
            className="input pl-9"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="搜尋標題、內容、寶貝、家長..."
          />
        </div>

        <select
          className="input w-auto"
          value={filterKind}
          onChange={(e) => setFilterKind(e.target.value)}
        >
          <option value="all">全部類型</option>
          <option value="record">小朋友紀錄</option>
          <option value="schedule">家長行程</option>
        </select>

        <select
          className="input w-auto"
          value={filterCategory}
          onChange={(e) => setFilterCategory(e.target.value)}
        >
          <option value="all">全部分類</option>
          {ALL_CATS.map((c) => (
            <option key={c.value} value={c.value}>
              {c.emoji} {c.value}
            </option>
          ))}
        </select>

        <button
          onClick={() => setShowPast((v) => !v)}
          className={`btn-ghost flex items-center gap-1 ${
            showPast ? 'bg-purple-100 text-deepblue' : ''
          }`}
          title={showPast ? '只看今日及未來' : '同時顯示過往紀錄'}
        >
          <History className="w-4 h-4" />
          {showPast ? '顯示全部' : '只看未來'}
        </button>

        <button onClick={toggleAll} className="btn-ghost flex items-center gap-1">
          {allSelected ? <CheckSquare className="w-4 h-4" /> : <Square className="w-4 h-4" />}
          {allSelected ? '取消全選' : '全選'}
        </button>

        <button
          onClick={copySelected}
          className="btn-primary flex items-center gap-1.5"
          disabled={filtered.length === 0}
        >
          <Copy className="w-4 h-4" /> 複製到剪貼簿（{selected.size}）
        </button>
      </div>

      {copyHint && (
        <div className="bg-sky/30 text-deepblue px-4 py-2 rounded-2xl text-center text-sm font-semibold">
          {copyHint}
        </div>
      )}

      {/* 列表 */}
      {filtered.length === 0 ? (
        <div className="card text-center py-12 text-deepblue/60">
          {events.length === 0
            ? '還沒有任何紀錄。點「新增紀錄」開始吧 🌱'
            : !showPast && events.some((e) => new Date(e.occurredAt).getTime() < startOfDay(new Date()).getTime())
            ? '今天及未來沒有紀錄。點「顯示全部」可看過往紀錄'
            : '沒有符合條件的紀錄'}
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.map((e) => {
            const cat = getCategoryStyle(e.category);
            const key = `${e.kind}:${e.id}`;
            const isSel = selected.has(key);
            const isSchedule = e.kind === 'schedule';
            return (
              <div
                key={key}
                className={`card p-3 flex gap-3 items-start cursor-pointer transition ${
                  isSel ? 'ring-2 ring-coral' : ''
                }`}
                onClick={() => onSelectEvent?.(e)}
              >
                <button
                  onClick={(ev) => {
                    ev.stopPropagation();
                    toggleOne(key);
                  }}
                  className="shrink-0 mt-1 text-deepblue/60 hover:text-coral"
                  title="選取"
                >
                  {isSel ? <CheckSquare className="w-5 h-5 text-coral" /> : <Square className="w-5 h-5" />}
                </button>

                <div
                  className="shrink-0 w-11 h-11 rounded-2xl flex items-center justify-center text-2xl"
                  style={{ backgroundColor: e.subject?.color || cat.color }}
                >
                  {isSchedule ? '👤' : e.subject?.emoji || cat.emoji}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold">{e.title}</span>
                    <span className="chip" style={{ backgroundColor: cat.color }}>
                      {cat.emoji} {e.category}
                    </span>
                    {isSchedule && (
                      <span className="chip bg-sky/40 text-deepblue text-xs">家長</span>
                    )}
                  </div>
                  <div className="text-xs text-deepblue/60 mt-1 flex items-center gap-1.5 flex-wrap">
                    <span>{format(new Date(e.occurredAt), 'yyyy-MM-dd HH:mm')}</span>
                    <span>·</span>
                    <span>{e.subject?.name}</span>
                    {e.creator && (
                      <>
                        <span>·</span>
                        <span>
                          由 <span style={{ color: e.creator.color }} className="font-semibold">{e.creator.displayName}</span> 建立
                        </span>
                      </>
                    )}
                    {e.commentsCount > 0 && (
                      <span className="flex items-center gap-0.5 ml-1">
                        <MessageCircle className="w-3 h-3" /> {e.commentsCount}
                      </span>
                    )}
                  </div>
                  {e.content && (
                    <div className="text-sm text-deepblue/80 mt-1 whitespace-pre-wrap line-clamp-3">
                      {e.content}
                    </div>
                  )}
                </div>

                <div className="flex gap-1" onClick={(ev) => ev.stopPropagation()}>
                  <button
                    onClick={() => onEdit(e)}
                    className="p-2 rounded-full text-deepblue/60 hover:bg-white"
                    title="編輯"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => onDelete(e)}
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
  );
}
