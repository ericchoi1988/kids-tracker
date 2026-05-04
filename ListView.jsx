import { useMemo, useState } from 'react';
import { Copy, Pencil, Trash2, CheckSquare, Square, Search, History } from 'lucide-react';
import { format, startOfDay } from 'date-fns';
import { getCategoryStyle, CATEGORIES } from '../lib/categories.js';

export default function ListView({ records, onEdit, onDelete }) {
  const [selected, setSelected] = useState(new Set());
  const [search, setSearch] = useState('');
  const [filterCategory, setFilterCategory] = useState('all');
  const [showPast, setShowPast] = useState(false);
  const [copyHint, setCopyHint] = useState('');

  const filtered = useMemo(() => {
    const todayStart = startOfDay(new Date()).getTime();
    return records
      .filter((r) => {
        // 預設只顯示今天及未來的紀錄
        if (!showPast && new Date(r.occurredAt).getTime() < todayStart) return false;
        if (filterCategory !== 'all' && r.category !== filterCategory) return false;
        if (search) {
          const s = search.toLowerCase();
          return (
            r.title.toLowerCase().includes(s) ||
            (r.content || '').toLowerCase().includes(s) ||
            (r.child?.name || '').toLowerCase().includes(s)
          );
        }
        return true;
      })
      .sort((a, b) => {
        const ta = new Date(a.occurredAt).getTime();
        const tb = new Date(b.occurredAt).getTime();
        if (showPast) {
          // 顯示過往時：越近今天越前（以絕對差距排）
          return Math.abs(ta - todayStart) - Math.abs(tb - todayStart);
        }
        // 預設：今天與未來由近至遠升序
        return ta - tb;
      });
  }, [records, search, filterCategory, showPast]);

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
      setSelected(new Set(filtered.map((r) => r.id)));
    }
  }

  async function copySelected() {
    const targets = filtered.filter((r) => selected.has(r.id));
    if (targets.length === 0) {
      setCopyHint('請先選擇紀錄');
      setTimeout(() => setCopyHint(''), 2000);
      return;
    }
    const lines = targets.map((r) => {
      const d = format(new Date(r.occurredAt), 'yyyy-MM-dd HH:mm');
      const child = r.child?.name || '';
      const cat = r.category;
      const head = `[${d}] ${child} · ${cat} · ${r.title}`;
      return r.content ? `${head}\n${r.content}` : head;
    });
    const text = lines.join('\n\n');
    try {
      await navigator.clipboard.writeText(text);
      setCopyHint(`已複製 ${targets.length} 則紀錄到剪貼簿 ✨`);
    } catch {
      // fallback
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      setCopyHint(`已複製 ${targets.length} 則紀錄到剪貼簿 ✨`);
    }
    setTimeout(() => setCopyHint(''), 2500);
  }

  async function copyOne(r) {
    const d = format(new Date(r.occurredAt), 'yyyy-MM-dd HH:mm');
    const text = `[${d}] ${r.child?.name || ''} · ${r.category} · ${r.title}${
      r.content ? '\n' + r.content : ''
    }`;
    try {
      await navigator.clipboard.writeText(text);
      setCopyHint('已複製此則紀錄 ✨');
    } catch {
      // fallback
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      setCopyHint('已複製此則紀錄 ✨');
    }
    setTimeout(() => setCopyHint(''), 2000);
  }

  return (
    <div className="space-y-4">
      {/* 篩選列 */}
      <div className="card space-y-3">
        <div className="flex gap-2 flex-wrap items-center">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-deepblue/40" />
            <input
              className="input pl-9"
              placeholder="搜尋標題、內容、寶貝名字..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setFilterCategory('all')}
            className={`chip border-2 ${
              filterCategory === 'all'
                ? 'bg-deepblue text-white border-deepblue'
                : 'bg-white/70 border-white'
            }`}
          >
            全部分類
          </button>
          {CATEGORIES.map((c) => (
            <button
              key={c.value}
              onClick={() => setFilterCategory(c.value)}
              className={`chip border-2 ${
                filterCategory === c.value ? 'border-deepblue' : 'border-white'
              }`}
              style={{
                backgroundColor: filterCategory === c.value ? c.color : 'rgba(255,255,255,0.7)',
              }}
            >
              {c.emoji} {c.value}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap gap-2 items-center justify-between pt-1 border-t border-white">
          <div className="flex items-center gap-2 flex-wrap">
            <button onClick={toggleAll} className="btn-ghost flex items-center gap-1">
              {selected.size === filtered.length && filtered.length > 0 ? (
                <CheckSquare className="w-4 h-4" />
              ) : (
                <Square className="w-4 h-4" />
              )}
              {selected.size === filtered.length && filtered.length > 0 ? '取消全選' : '全選'}
            </button>
            <button
              onClick={() => setShowPast((v) => !v)}
              className={`flex items-center gap-1 px-3 py-1.5 rounded-full font-semibold text-sm transition border-2 ${
                showPast
                  ? 'bg-lavender border-deepblue/30'
                  : 'bg-white/70 border-white text-deepblue/70 hover:border-deepblue/20'
              }`}
              title={showPast ? '目前顯示全部紀錄' : '目前只顯示今天及未來'}
            >
              <History className="w-4 h-4" />
              {showPast ? '顯示全部' : '只看未來'}
            </button>
            <span className="text-sm text-deepblue/60">
              共 {filtered.length} 則 · 已選 {selected.size}
            </span>
          </div>
          <div className="flex items-center gap-2">
            {copyHint && (
              <span className="text-sm font-semibold text-mint bg-mint/30 px-3 py-1 rounded-full" style={{color: '#1f7a4d', backgroundColor: '#C8F2DD'}}>
                {copyHint}
              </span>
            )}
            <button
              onClick={copySelected}
              disabled={selected.size === 0}
              className="btn-primary flex items-center gap-1.5"
            >
              <Copy className="w-4 h-4" /> 複製選取（{selected.size}）
            </button>
          </div>
        </div>
      </div>

      {/* 紀錄列表 */}
      {filtered.length === 0 ? (
        <div className="card text-center py-12 text-deepblue/50">
          <div className="text-5xl mb-3">🌱</div>
          {records.length === 0
            ? '還沒有任何紀錄，點上方「新增紀錄」開始吧'
            : !showPast
            ? '今天及未來沒有紀錄。點「顯示全部」可看過往紀錄'
            : '沒有符合條件的紀錄'}
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.map((r) => {
            const cat = getCategoryStyle(r.category);
            const isSel = selected.has(r.id);
            return (
              <div
                key={r.id}
                className={`card p-3 flex gap-3 items-start transition ${
                  isSel ? 'ring-2 ring-coral' : ''
                }`}
              >
                <button
                  onClick={() => toggleOne(r.id)}
                  className="shrink-0 mt-1 text-deepblue/60 hover:text-coral"
                >
                  {isSel ? (
                    <CheckSquare className="w-5 h-5 text-coral" />
                  ) : (
                    <Square className="w-5 h-5" />
                  )}
                </button>

                <div
                  className="shrink-0 w-12 h-12 rounded-xl flex items-center justify-center text-2xl"
                  style={{ backgroundColor: r.child?.color || cat.color }}
                >
                  {r.child?.emoji || cat.emoji}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold text-base">{r.title}</span>
                    <span className="chip" style={{ backgroundColor: cat.color }}>
                      {cat.emoji} {r.category}
                    </span>
                  </div>
                  <div className="text-xs text-deepblue/60 mt-0.5">
                    {format(new Date(r.occurredAt), 'yyyy-MM-dd HH:mm')} · {r.child?.name}
                  </div>
                  {r.content && (
                    <div className="text-sm text-deepblue/80 mt-1.5 whitespace-pre-wrap break-words">
                      {r.content}
                    </div>
                  )}
                </div>

                <div className="shrink-0 flex gap-1">
                  <button
                    onClick={() => copyOne(r)}
                    className="p-2 rounded-full text-deepblue/60 hover:bg-white"
                    title="複製"
                  >
                    <Copy className="w-4 h-4" />
                  </button>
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
  );
}
