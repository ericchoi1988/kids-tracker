import { useState } from 'react';
import { Save } from 'lucide-react';
import Modal from './Modal.jsx';
import { CATEGORIES } from '../lib/categories.js';

function toLocalInput(date) {
  const d = new Date(date);
  const off = d.getTimezoneOffset();
  const local = new Date(d.getTime() - off * 60000);
  return local.toISOString().slice(0, 16);
}

export default function RecordFormModal({ children, activeChildId, editing, onClose, onSave }) {
  const [childId, setChildId] = useState(
    editing?.childId ||
      (activeChildId !== 'all' ? activeChildId : children[0]?.id || '')
  );
  const [occurredAt, setOccurredAt] = useState(
    editing ? toLocalInput(editing.occurredAt) : toLocalInput(new Date())
  );
  const [title, setTitle] = useState(editing?.title || '');
  const [content, setContent] = useState(editing?.content || '');
  const [category, setCategory] = useState(editing?.category || '活動');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    if (!title.trim()) {
      setError('請輸入標題');
      return;
    }
    setSaving(true);
    try {
      await onSave({
        childId,
        occurredAt: new Date(occurredAt).toISOString(),
        title: title.trim(),
        content,
        category,
      });
    } catch (err) {
      setError(err.response?.data?.error || '儲存失敗');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal title={editing ? '✏️ 編輯紀錄' : '✨ 新增紀錄'} onClose={onClose} size="md">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-semibold mb-1.5 ml-1">寶貝</label>
          <div className="flex flex-wrap gap-2">
            {children.map((c) => (
              <button
                type="button"
                key={c.id}
                onClick={() => setChildId(c.id)}
                className={`px-3 py-2 rounded-2xl border-2 flex items-center gap-1.5 transition ${
                  childId === c.id
                    ? 'border-coral shadow'
                    : 'border-white bg-white/60 hover:border-deepblue/20'
                }`}
                style={{ backgroundColor: childId === c.id ? c.color : undefined }}
              >
                <span className="text-xl">{c.emoji}</span>
                <span className="font-semibold">{c.name}</span>
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-sm font-semibold mb-1.5 ml-1">日期與時間</label>
          <input
            type="datetime-local"
            className="input"
            value={occurredAt}
            onChange={(e) => setOccurredAt(e.target.value)}
            required
          />
        </div>

        <div>
          <label className="block text-sm font-semibold mb-1.5 ml-1">分類</label>
          <div className="flex flex-wrap gap-2">
            {CATEGORIES.map((c) => (
              <button
                type="button"
                key={c.value}
                onClick={() => setCategory(c.value)}
                className={`px-3 py-1.5 rounded-full border-2 flex items-center gap-1 text-sm font-semibold transition ${
                  category === c.value ? 'border-deepblue' : 'border-white bg-white/60'
                }`}
                style={{ backgroundColor: category === c.value ? c.color : undefined }}
              >
                <span>{c.emoji}</span> {c.value}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-sm font-semibold mb-1.5 ml-1">標題</label>
          <input
            className="input"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="例如：今日午餐吃光光"
            required
          />
        </div>

        <div>
          <label className="block text-sm font-semibold mb-1.5 ml-1">詳細內容</label>
          <textarea
            className="input min-h-[120px] resize-y"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="可選填，記下更多細節..."
          />
        </div>

        {error && (
          <div className="bg-coral/10 border-2 border-coral/30 text-coral px-4 py-2 rounded-2xl text-sm font-semibold">
            {error}
          </div>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <button type="button" className="btn-secondary" onClick={onClose}>
            取消
          </button>
          <button type="submit" className="btn-primary flex items-center gap-1.5" disabled={saving || !childId}>
            <Save className="w-4 h-4" /> {saving ? '儲存中...' : '儲存'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
