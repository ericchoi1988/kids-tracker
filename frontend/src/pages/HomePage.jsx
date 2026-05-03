import { useEffect, useState, useCallback } from 'react';
import { LogOut, Calendar as CalIcon, List as ListIcon, Plus, Users } from 'lucide-react';
import api from '../lib/api.js';
import ChildSelector from '../components/ChildSelector.jsx';
import ChildManagerModal from '../components/ChildManagerModal.jsx';
import RecordFormModal from '../components/RecordFormModal.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import CalendarView from '../components/CalendarView.jsx';
import ListView from '../components/ListView.jsx';

export default function HomePage({ onLogout }) {
  const [children, setChildren] = useState([]);
  const [activeChildId, setActiveChildId] = useState('all');
  const [records, setRecords] = useState([]);
  const [view, setView] = useState('calendar'); // calendar | list
  const [loading, setLoading] = useState(true);

  const [showChildManager, setShowChildManager] = useState(false);
  const [showRecordForm, setShowRecordForm] = useState(false);
  const [editingRecord, setEditingRecord] = useState(null);
  const [confirm, setConfirm] = useState(null);

  const loadChildren = useCallback(async () => {
    const { data } = await api.get('/children');
    setChildren(data);
    return data;
  }, []);

  const loadRecords = useCallback(async () => {
    const params = activeChildId !== 'all' ? { childId: activeChildId } : {};
    const { data } = await api.get('/records', { params });
    setRecords(data);
  }, [activeChildId]);

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        await loadChildren();
        await loadRecords();
      } finally {
        setLoading(false);
      }
    })();
  }, [loadChildren, loadRecords]);

  useEffect(() => {
    loadRecords();
  }, [activeChildId, loadRecords]);

  function handleLogout() {
    localStorage.removeItem('kt_token');
    onLogout();
  }

  function openNewRecord() {
    if (children.length === 0) {
      alert('請先建立小朋友 Profile 喔 🧸');
      setShowChildManager(true);
      return;
    }
    setEditingRecord(null);
    setShowRecordForm(true);
  }

  function openEditRecord(record) {
    setEditingRecord(record);
    setShowRecordForm(true);
  }

  async function saveRecord(data) {
    if (editingRecord) {
      await api.put(`/records/${editingRecord.id}`, data);
    } else {
      await api.post('/records', data);
    }
    await loadRecords();
    setShowRecordForm(false);
    setEditingRecord(null);
  }

  function askDeleteRecord(record) {
    setConfirm({
      title: '確定要刪除這則紀錄嗎？',
      message: `「${record.title}」將會永久刪除，無法還原。`,
      confirmText: '刪除',
      variant: 'danger',
      onConfirm: async () => {
        await api.delete(`/records/${record.id}`);
        await loadRecords();
        setConfirm(null);
      },
    });
  }

  return (
    <div className="min-h-full pb-24">
      {/* Header */}
      <header className="sticky top-0 z-30 bg-white/70 backdrop-blur border-b border-white/60">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-3xl">🧸</span>
            <h1 className="text-xl">小寶貝日誌</h1>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={() => setShowChildManager(true)} className="btn-ghost flex items-center gap-1">
              <Users className="w-4 h-4" /> 管理寶貝
            </button>
            <button onClick={handleLogout} className="btn-ghost flex items-center gap-1">
              <LogOut className="w-4 h-4" /> 登出
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-6 space-y-6">
        {/* Child selector */}
        <ChildSelector
          children={children}
          activeId={activeChildId}
          onChange={setActiveChildId}
          onManage={() => setShowChildManager(true)}
        />

        {/* View toggle + add button */}
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="inline-flex bg-white/70 rounded-full p-1 shadow-soft">
            <button
              onClick={() => setView('calendar')}
              className={`px-4 py-2 rounded-full font-semibold flex items-center gap-1.5 transition ${
                view === 'calendar' ? 'bg-coral text-white shadow' : 'text-deepblue/70'
              }`}
            >
              <CalIcon className="w-4 h-4" /> 月曆
            </button>
            <button
              onClick={() => setView('list')}
              className={`px-4 py-2 rounded-full font-semibold flex items-center gap-1.5 transition ${
                view === 'list' ? 'bg-coral text-white shadow' : 'text-deepblue/70'
              }`}
            >
              <ListIcon className="w-4 h-4" /> 列表
            </button>
          </div>

          <button onClick={openNewRecord} className="btn-primary flex items-center gap-1.5">
            <Plus className="w-5 h-5" /> 新增紀錄
          </button>
        </div>

        {/* Content */}
        {loading ? (
          <div className="card text-center py-12 text-deepblue/60">載入中...</div>
        ) : view === 'calendar' ? (
          <CalendarView
            records={records}
            children={children}
            activeChildId={activeChildId}
            onEdit={openEditRecord}
            onDelete={askDeleteRecord}
          />
        ) : (
          <ListView
            records={records}
            onEdit={openEditRecord}
            onDelete={askDeleteRecord}
          />
        )}
      </main>

      {/* Modals */}
      {showChildManager && (
        <ChildManagerModal
          childrenList={children}
          onClose={() => setShowChildManager(false)}
          onChange={async () => {
            await loadChildren();
            await loadRecords();
          }}
          askConfirm={setConfirm}
        />
      )}

      {showRecordForm && (
        <RecordFormModal
          children={children}
          activeChildId={activeChildId}
          editing={editingRecord}
          onClose={() => {
            setShowRecordForm(false);
            setEditingRecord(null);
          }}
          onSave={saveRecord}
        />
      )}

      {confirm && (
        <ConfirmDialog
          {...confirm}
          onCancel={() => setConfirm(null)}
        />
      )}
    </div>
  );
}
