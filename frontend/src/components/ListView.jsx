import { useEffect, useMemo, useState } from 'react';
import { Copy, Pencil, Trash2, CheckSquare, Square, Search, History, MessageCircle, ChevronLeft, ChevronRight } from 'lucide-react';
import { startOfDay } from 'date-fns';
import { getCategoryStyle, CATEGORIES, PARENT_CATEGORIES } from '../lib/categories.js';
import { fmtDateTime } from '../lib/dateFormat.js';

// 去重（教會、其他 在兩組都有）
const ALL_CATS = (() => {
  const seen = new Set();
  return [...CATEGORIES, ...PARENT_CATEGORIES].filter((c) => {
    if (seen.has(c.value)) return false;
    seen.add(c.value);
    return true;
  });
})();
const PAGE_SIZE = 30;

/** 產生分頁按鈕陣列：包含 1, 當前頁附近, 最後一頁，多餘以 '…' 表示 */
function buildPageList(current, total) {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const pages = new Set([1, total, current, current - 1, current + 1]);
  // 開頭/結尾 + 1
  if (current <= 3) {
    pages.add(2);
    pages.add(3);
    pages.add(4);
  }
  if (current >= total - 2) {
    pages.add(total - 1);
    pages.add(total - 2);
    pages.add(total - 3);
  }
  const sorted = [...pages].filter((p) => p >= 1 && p <= total).sort((a, b) => a - b);
  const result = [];
  for (let i = 0; i < sorted.length; i++) {
    result.push(sorted[i]);
    if (i < sorted.length - 1 && sorted[i + 1] - sorted[i] > 1) {
      result.push('…');
    }
  }
  return result;
}

export default function ListView({ events, onSelectEvent, onEdit, onDelete, onDeleteMany }) {
  const [selected, setSelected] = useState(new Set());
  const [search, setSearch] = useState('');
  const [filterCategory, setFilterCategory] = useState('all');
  const [filterKind, setFilterKind] = useState('all'); // all | record | schedule
  const [showPast, setShowPast] = useState(false);
  const [copyHint, setCopyHint] = useState('');
  const [page, setPage] = useState(1);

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

  // 篩選變更時重設頁碼
  useEffect(() => {
    setPage(1);
  }, [search, filterCategory, filterKind, showPast]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));

  // 修正：若 filtered 縮短後 page 超過總頁數，自動降回
  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);

  const paginated = useMemo(
    () => filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE),
    [filtered, page]
  );

  function toggleOne(id) {
    setSelected((prev) => {
      const n = new Set(prev);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  }

  function toggleAllOnPage() {
    const pageKeys = paginated.map((e) => `${e.kind}:${e.id}`);
    const allOnPageSelected = pageKeys.length > 0 && pageKeys.every((k) => selected.has(k));
    setSelected((prev) => {
      const n = new Set(prev);
      if (allOnPageSelected) {
        pageKeys.forEach((k) => n.delete(k));
      } else {
        pageKeys.forEach((k) => n.add(k));
      }
      return n;
    });
  }

  function copySelected() {
    const target = filtered.filter((e) => selected.has(`${e.kind}:${e.id}`));
    if (target.length === 0) {
      setCopyHint('請先選取至少一筆');
      setTimeout(() => setCopyHint(''), 2000);
      return;
    }
    const lines = target.map((e) => {
      const dt = fmtDateTime(e.occurredAt);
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

  const pageKeys = paginated.map((e) => `${e.kind}:${e.id}`);
  const allOnPageSelected = pageKeys.length > 0 && pageKeys.every((k) => selected.has(k));

  const pageList = buildPageList(page, totalPages);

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

        <button onClick={toggleAllOnPage} className="btn-ghost flex items-center gap-1" title="全選本頁">
          {allOnPageSelected ? <CheckSquare className="w-4 h-4" /> : <Square className="w-4 h-4" />}
          {allOnPageSelected ? '取消本頁' : '全選本頁'}
        </button>

        <button
          onClick={copySelected}
          className="btn-primary flex items-center gap-1.5"
          disabled={selected.size === 0}
        >
          <Copy className="w-4 h-4" /> 複製（{selected.size}）
        </button>

        {/* v2.4 刪除選取 */}
        <button
          onClick={() => {
            if (selected.size === 0 || !onDeleteMany) return;
            const target = filtered.filter((e) => selected.has(`${e.kind}:${e.id}`));
            onDeleteMany(target, () => setSelected(new Set()));
          }}
          className="flex items-center gap-1.5 px-3 py-2 rounded-2xl bg-coral text-white font-semibold shadow-pop hover:brightness-95 disabled:opacity-40 disabled:cursor-not-allowed disabled:shadow-none"
          disabled={selected.size === 0 || !onDeleteMany}
          title="刪除選取的紀錄/行程"
        >
          <Trash2 className="w-4 h-4" /> 刪除（{selected.size}）
        </button>
      </div>

      {copyHint && (
        <div className="bg-sky/30 text-deepblue px-4 py-2 rounded-2xl text-center text-sm font-semibold">
          {copyHint}
        </div>
      )}

      {/* 統計列 */}
      {filtered.length > 0 && (
        <div className="text-xs text-deepblue/60 px-2 flex flex-wrap items-center gap-2">
          <span>
            共 <strong className="text-deepblue">{filtered.length}</strong> 則
            {totalPages > 1 && (
              <>
                ・第 <strong className="text-deepblue">{page}</strong> /{' '}
                <strong className="text-deepblue">{totalPages}</strong> 頁
                ・顯示第 <strong>{(page - 1) * PAGE_SIZE + 1}</strong>–
                <strong>{Math.min(page * PAGE_SIZE, filtered.length)}</strong> 筆
              </>
            )}
          </span>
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
          {paginated.map((e) => {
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
                    <span>{fmtDateTime(e.occurredAt)}</span>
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

      {/* 分頁列 */}
      {totalPages > 1 && (
        <div className="card flex items-center justify-center gap-1 flex-wrap">
          <button
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page <= 1}
            className="btn-ghost flex items-center gap-1 disabled:opacity-40 disabled:cursor-not-allowed"
            title="上一頁"
          >
            <ChevronLeft className="w-4 h-4" />
            上一頁
          </button>

          {pageList.map((p, idx) =>
            p === '…' ? (
              <span key={`e-${idx}`} className="px-2 text-deepblue/40">
                …
              </span>
            ) : (
              <button
                key={p}
                onClick={() => setPage(p)}
                className={`min-w-[2.25rem] h-9 px-2 rounded-full font-bold text-sm transition ${
                  p === page
                    ? 'bg-coral text-white shadow-pop'
                    : 'bg-white text-deepblue hover:bg-sky/30'
                }`}
              >
                {p}
              </button>
            )
          )}

          <button
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            disabled={page >= totalPages}
            className="btn-ghost flex items-center gap-1 disabled:opacity-40 disabled:cursor-not-allowed"
            title="下一頁"
          >
            下一頁
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}
