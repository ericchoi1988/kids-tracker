import { useState } from 'react';
import { Trash2, Plus, Save } from 'lucide-react';
import Modal from './Modal.jsx';
import api from '../lib/api.js';

const EMOJI_CHOICES = ['👶', '🧒', '👦', '👧', '🧸', '🐰', '🐻', '🐼', '🦊', '🐶', '🐱', '🦁'];
const COLOR_CHOICES = [
  '#FFD9C0', '#BFE6FF', '#C8F2DD', '#FFF1B5',
  '#E0D4FF', '#FFC6E5', '#FFB5B5', '#B5E5D8',
];

function ChildForm({ initial, onSave, onCancel, submitText = '儲存' }) {
  const [name, setName] = useState(initial?.name || '');
  const [emoji, setEmoji] = useState(initial?.emoji || '👶');
  const [color, setColor] = useState(initial?.color || '#FFD9C0');
  const [birthday, setBirthday] = useState(
    initial?.birthday ? initial.birthday.slice(0, 10) : ''
  );
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    try {
      await onSave({ name, emoji, color, birthday: birthday || null });
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <div>
        <label className="block text-sm font-semibold mb-1.5 ml-1">寶貝名字</label>
        <input
          className="input"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="例如：小明"
          required
          autoFocus
        />
      </div>

      <div>
        <label className="block text-sm font-semibold mb-1.5 ml-1">頭像</label>
        <div className="flex flex-wrap gap-2">
          {EMOJI_CHOICES.map((e) => (
            <button
              type="button"
              key={e}
              onClick={() => setEmoji(e)}
              className={`w-11 h-11 rounded-2xl text-2xl flex items-center justify-center border-2 transition ${
                emoji === e ? 'border-coral bg-white shadow-pop' : 'border-white bg-white/60 hover:border-deepblue/20'
              }`}
            >
              {e}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="block text-sm font-semibold mb-1.5 ml-1">代表色</label>
        <div className="flex flex-wrap gap-2">
          {COLOR_CHOICES.map((c) => (
            <button
              type="button"
              key={c}
              onClick={() => setColor(c)}
              className={`w-9 h-9 rounded-full border-2 transition ${
                color === c ? 'border-deepblue scale-110' : 'border-white'
              }`}
              style={{ backgroundColor: c }}
            />
          ))}
        </div>
      </div>

      <div>
        <label className="block text-sm font-semibold mb-1.5 ml-1">生日（可選）</label>
        <input
          type="date"
          className="input"
          value={birthday}
          onChange={(e) => setBirthday(e.target.value)}
        />
      </div>

      <div className="flex justify-end gap-2 pt-2">
        <button type="button" className="btn-secondary" onClick={onCancel}>
          取消
        </button>
        <button type="submit" className="btn-primary flex items-center gap-1.5" disabled={saving}>
          <Save className="w-4 h-4" /> {submitText}
        </button>
      </div>
    </form>
  );
}

export default function ChildManagerModal({ childrenList, onClose, onChange, askConfirm }) {
  const [adding, setAdding] = useState(false);
  const [editingId, setEditingId] = useState(null);

  async function createChild(data) {
    await api.post('/children', data);
    setAdding(false);
    await onChange();
  }

  async function updateChild(id, data) {
    await api.put(`/children/${id}`, data);
    setEditingId(null);
    await onChange();
  }

  function deleteChild(child) {
    askConfirm({
      title: '確定要刪除這位寶貝嗎？',
      message: `「${child.name}」與其所有紀錄將被永久刪除，無法還原。`,
      confirmText: '刪除',
      variant: 'danger',
      onConfirm: async () => {
        await api.delete(`/children/${child.id}`);
        await onChange();
        askConfirm(null);
      },
    });
  }

  return (
    <Modal title="🧸 管理寶貝 Profile" onClose={onClose} size="md">
      <div className="space-y-4">
        {/* 既有寶貝清單 */}
        {childrenList.map((c) => (
          <div key={c.id} className="bg-white/80 rounded-2xl p-4 border border-white">
            {editingId === c.id ? (
              <ChildForm
                initial={c}
                onCancel={() => setEditingId(null)}
                onSave={(d) => updateChild(c.id, d)}
                submitText="更新"
              />
            ) : (
              <div className="flex items-center gap-3">
                <div
                  className="w-14 h-14 rounded-2xl flex items-center justify-center text-3xl"
                  style={{ backgroundColor: c.color }}
                >
                  {c.emoji}
                </div>
                <div className="flex-1">
                  <div className="font-bold text-lg">{c.name}</div>
                  <div className="text-sm text-deepblue/60">
                    {c._count?.records ?? 0} 則紀錄
                    {c.birthday && ` · 生日 ${c.birthday.slice(0, 10)}`}
                  </div>
                </div>
                <button onClick={() => setEditingId(c.id)} className="btn-secondary">
                  編輯
                </button>
                <button
                  onClick={() => deleteChild(c)}
                  className="p-2 rounded-full text-coral hover:bg-coral/10"
                >
                  <Trash2 className="w-5 h-5" />
                </button>
              </div>
            )}
          </div>
        ))}

        {/* 新增表單 */}
        {adding ? (
          <div className="bg-white/80 rounded-2xl p-4 border-2 border-coral/30">
            <h3 className="font-bold mb-3">✨ 新增寶貝</h3>
            <ChildForm
              onSave={createChild}
              onCancel={() => setAdding(false)}
              submitText="新增"
            />
          </div>
        ) : (
          <button
            onClick={() => setAdding(true)}
            className="w-full py-4 rounded-2xl border-2 border-dashed border-deepblue/30
                       text-deepblue/70 font-semibold hover:border-coral hover:text-coral hover:bg-white/40 transition
                       flex items-center justify-center gap-1.5"
          >
            <Plus className="w-5 h-5" /> 新增寶貝
          </button>
        )}
      </div>
    </Modal>
  );
}
