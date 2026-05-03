import { Users, Plus } from 'lucide-react';

export default function ChildSelector({ children, activeId, onChange, onManage }) {
  return (
    <div className="card">
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-lg flex items-center gap-2">
          <span>🌟</span> 選擇寶貝
        </h2>
        {children.length > 0 && (
          <span className="text-sm text-deepblue/50">共 {children.length} 位</span>
        )}
      </div>

      <div className="flex gap-3 overflow-x-auto scroll-soft pb-2">
        <button
          onClick={() => onChange('all')}
          className={`shrink-0 flex flex-col items-center gap-1.5 px-4 py-3 rounded-2xl transition border-2 ${
            activeId === 'all'
              ? 'bg-deepblue text-white border-deepblue shadow-pop'
              : 'bg-white/80 border-white hover:border-deepblue/20'
          }`}
        >
          <div className="text-3xl">👨‍👩‍👧‍👦</div>
          <div className="text-sm font-semibold">全部</div>
        </button>

        {children.map((c) => (
          <button
            key={c.id}
            onClick={() => onChange(c.id)}
            className={`shrink-0 flex flex-col items-center gap-1.5 px-4 py-3 rounded-2xl transition border-2 ${
              activeId === c.id
                ? 'border-coral shadow-pop'
                : 'border-white hover:border-deepblue/20'
            }`}
            style={{
              backgroundColor: activeId === c.id ? c.color : 'rgba(255,255,255,0.8)',
            }}
          >
            <div className="text-3xl">{c.emoji}</div>
            <div className="text-sm font-semibold">{c.name}</div>
            <div className="text-xs text-deepblue/60">{c._count?.records || 0} 則</div>
          </button>
        ))}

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
