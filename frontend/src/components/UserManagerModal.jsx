import { useState, useEffect } from 'react';
import { Trash2, Plus, Save, ShieldCheck, User as UserIcon } from 'lucide-react';
import Modal from './Modal.jsx';
import api from '../lib/api.js';
import { useCurrentUser } from '../lib/UserContext.jsx';

const COLOR_CHOICES = [
  '#FF8FA3', '#FFB37A', '#FFD56B', '#A6E5A6',
  '#7FD3F7', '#A6C8FF', '#C9A6FF', '#FFA6E5',
];

function UserForm({ initial, onSave, onCancel, submitText = '儲存' }) {
  const editing = !!initial;
  const [username, setUsername] = useState(initial?.username || '');
  const [displayName, setDisplayName] = useState(initial?.displayName || '');
  const [password, setPassword] = useState('');
  const [color, setColor] = useState(initial?.color || '#A6C8FF');
  const [role, setRole] = useState(initial?.role || 'parent');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    if (!editing && (!username.trim() || !password)) {
      setError('請填寫帳號與密碼');
      return;
    }
    if (!displayName.trim()) {
      setError('請填寫顯示名稱');
      return;
    }
    setSaving(true);
    try {
      const payload = editing
        ? { displayName, color, role, ...(password ? { password } : {}) }
        : { username: username.trim(), password, displayName: displayName.trim(), color, role };
      await onSave(payload);
    } catch (err) {
      setError(err.response?.data?.error || '儲存失敗');
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      {!editing && (
        <div>
          <label className="block text-sm font-semibold mb-1.5 ml-1">帳號（登入用）</label>
          <input
            className="input"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="例如：mom"
            required
            autoFocus
          />
          <div className="text-xs text-deepblue/50 mt-1 ml-1">2-32 字元，僅限英數及 _.- 符號</div>
        </div>
      )}

      <div>
        <label className="block text-sm font-semibold mb-1.5 ml-1">顯示名稱</label>
        <input
          className="input"
          value={displayName}
          onChange={(e) => setDisplayName(e.target.value)}
          placeholder="例如：媽咪"
          required
        />
      </div>

      <div>
        <label className="block text-sm font-semibold mb-1.5 ml-1">
          {editing ? '修改密碼（留空則不變）' : '密碼'}
        </label>
        <input
          type="password"
          className="input"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder={editing ? '不修改請留空' : '至少 4 個字元'}
          autoComplete="new-password"
        />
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
        <label className="block text-sm font-semibold mb-1.5 ml-1">身份</label>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setRole('parent')}
            className={`px-4 py-2 rounded-2xl border-2 font-semibold flex items-center gap-1.5 ${
              role === 'parent' ? 'border-coral bg-white shadow' : 'border-white bg-white/60'
            }`}
          >
            <UserIcon className="w-4 h-4" /> 家長
          </button>
          <button
            type="button"
            onClick={() => setRole('admin')}
            className={`px-4 py-2 rounded-2xl border-2 font-semibold flex items-center gap-1.5 ${
              role === 'admin' ? 'border-coral bg-white shadow' : 'border-white bg-white/60'
            }`}
          >
            <ShieldCheck className="w-4 h-4" /> 管理員
          </button>
        </div>
      </div>

      {error && (
        <div className="bg-coral/10 border-2 border-coral/30 text-coral px-4 py-2 rounded-2xl text-sm font-semibold">
          {error}
        </div>
      )}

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

export default function UserManagerModal({ onClose, askConfirm }) {
  const me = useCurrentUser();
  const [users, setUsers] = useState([]);
  const [adding, setAdding] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    try {
      const { data } = await api.get('/users');
      setUsers(data);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function createUser(data) {
    await api.post('/users', data);
    setAdding(false);
    await load();
  }

  async function updateUser(id, data) {
    await api.patch(`/users/${id}`, data);
    setEditingId(null);
    await load();
  }

  function deleteUser(u) {
    askConfirm({
      title: '確定要刪除這個用戶嗎？',
      message: `「${u.displayName}（${u.username}）」會被永久刪除，其留言也會一併刪除（其建立的紀錄會保留）。`,
      confirmText: '刪除',
      variant: 'danger',
      onConfirm: async () => {
        try {
          await api.delete(`/users/${u.id}`);
          await load();
        } catch (err) {
          alert(err.response?.data?.error || '刪除失敗');
        }
        askConfirm(null);
      },
    });
  }

  return (
    <Modal title="👥 用戶管理（管理員）" onClose={onClose} size="lg">
      {loading ? (
        <div className="text-center py-8 text-deepblue/60">載入中...</div>
      ) : (
        <div className="space-y-3">
          {users.map((u) => (
            <div key={u.id} className="bg-white/80 rounded-2xl p-4 border border-white">
              {editingId === u.id ? (
                <UserForm
                  initial={u}
                  onCancel={() => setEditingId(null)}
                  onSave={(d) => updateUser(u.id, d)}
                  submitText="更新"
                />
              ) : (
                <div className="flex items-center gap-3 flex-wrap">
                  <div
                    className="w-12 h-12 rounded-2xl flex items-center justify-center text-white text-lg font-bold shrink-0"
                    style={{ backgroundColor: u.color }}
                  >
                    {u.displayName.slice(0, 1)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="font-bold text-lg flex items-center gap-2 flex-wrap">
                      {u.displayName}
                      {u.role === 'admin' && (
                        <span className="chip bg-coral/15 text-coral flex items-center gap-1 text-xs">
                          <ShieldCheck className="w-3 h-3" /> 管理員
                        </span>
                      )}
                      {me?.id === u.id && (
                        <span className="chip bg-sky/30 text-deepblue text-xs">這是你</span>
                      )}
                    </div>
                    <div className="text-sm text-deepblue/60">@{u.username}</div>
                  </div>
                  <button onClick={() => setEditingId(u.id)} className="btn-secondary">
                    編輯
                  </button>
                  {me?.id !== u.id && (
                    <button
                      onClick={() => deleteUser(u)}
                      className="p-2 rounded-full text-coral hover:bg-coral/10"
                    >
                      <Trash2 className="w-5 h-5" />
                    </button>
                  )}
                </div>
              )}
            </div>
          ))}

          {adding ? (
            <div className="bg-white/80 rounded-2xl p-4 border-2 border-coral/30">
              <h3 className="font-bold mb-3">✨ 新增用戶</h3>
              <UserForm onSave={createUser} onCancel={() => setAdding(false)} submitText="新增" />
            </div>
          ) : (
            <button
              onClick={() => setAdding(true)}
              className="w-full py-4 rounded-2xl border-2 border-dashed border-deepblue/30
                         text-deepblue/70 font-semibold hover:border-coral hover:text-coral hover:bg-white/40 transition
                         flex items-center justify-center gap-1.5"
            >
              <Plus className="w-5 h-5" /> 新增用戶
            </button>
          )}
        </div>
      )}
    </Modal>
  );
}
