import { Plus, CheckCircle2 } from 'lucide-react';

/**
 * activeIds: 'all' | string[] (chosen child ids)
 *   - 'all' 代表全部
 *   - 空陣列代表沒選
 *   - 多個 id 代表多選
 */
export default function ChildSelector({ children, activeIds, onChange, onManage }) {
  const isAll = activeIds === 'all';
  const selectedSet = new Set(isAll ? [] : activeIds);

  function toggleAll() {
    onChange('all');
  }

  function toggleChild(id) {
    let next;
    if (isAll) {
      next = [id];
    } else if (selectedSet.has(id)) {
      next = activeIds.filter((x) => x !== id);
      if (next.length === 0) next = 'all';
    } else {
      next = [...activeIds, id];
      // 全部都選了 → 自動切回 all
      if (next.length === children.length) next = 'all';
    }
    onChange(next);
  }

  return (
    <div className="card">
      <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
        <h2 className="text-lg flex items-center gap-2">
          <span>🌟</span> 選擇寶貝
          <span className="text-xs text-deepblue/50 font-normal ml-1">
            （單擊切換，多選可同時查看）
          </span>
        </h2>
        {children.length > 0 && (
          <span className="text-sm text-deepblue/50">
            {isAll
              ? `查看全部（${children.length} 位）`
              : `已選 ${activeIds.length} 位`}
          </span>
        )}
      </div>

      <div className="flex gap-3 overflow-x-auto scroll-soft pb-2">
        <button
          onClick={toggleAll}
          className={`shrink-0 flex flex-col items-center gap-1.5 px-4 py-3 rounded-2xl transition border-2 ${
            isAll
              ? 'bg-deepblue text-white border-deepblue shadow-pop'
              : 'bg-white/80 border-white hover:border-deepblue/20'
          }`}
        >
          <div className="text-3xl">👨‍👩‍👧‍👦</div>
          <div className="text-sm font-semibold">全部</div>
        </button>

        {children.map((c) => {
          const active = selectedSet.has(c.id);
          return (
            <button
              key={c.id}
              onClick={() => toggleChild(c.id)}
              className={`relative shrink-0 flex flex-col items-center gap-1.5 px-4 py-3 rounded-2xl transition border-2 ${
                active
                  ? 'border-coral shadow-pop'
                  : 'border-white hover:border-deepblue/20'
              }`}
              style={{
                backgroundColor: active ? c.color : 'rgba(255,255,255,0.8)',
              }}
            >
              {active && (
                <CheckCircle2 className="absolute top-1 right-1 w-4 h-4 text-coral fill-white" />
              )}
              <div className="text-3xl">{c.emoji}</div>
              <div className="text-sm font-semibold">{c.name}</div>
              <div className="text-xs text-deepblue/60">{c._count?.records || 0} 則</div>
            </button>
          );
        })}

        {children.length === 0 ? (
          <button
            onClick={onManage}
            className="shrink-0 flex flex-col items-center gap-1.5 px-6 py-3 rounded-2xl
                       border-2 border-dashed border-deepblue/30 text-deepblue/60 hover:border-coral hover:text-coral transition"
          >
            <Plus className="w-7 h-7" />
            <div className="text-sm font-semibold">新增寶貝</div>
          </button>
        ) : (
          <button
            onClick={onManage}
            className="shrink-0 flex flex-col items-center justify-center gap-1.5 px-4 py-3 rounded-2xl
                       border-2 border-dashed border-deepblue/30 text-deepblue/60 hover:border-coral hover:text-coral transition"
          >
            <Plus className="w-6 h-6" />
            <div className="text-xs font-semibold">新增</div>
          </button>
        )}
      </div>
    </div>
  );
}
