import { useEffect, useState, useCallback, useMemo } from 'react';
import {
  LogOut,
  Calendar as CalIcon,
  CalendarDays,
  List as ListIcon,
  Plus,
  Users,
  ShieldCheck,
} from 'lucide-react';
import api from '../lib/api.js';
import ChildSelector from '../components/ChildSelector.jsx';
import ChildManagerModal from '../components/ChildManagerModal.jsx';
import UserManagerModal from '../components/UserManagerModal.jsx';
import RecordFormModal from '../components/RecordFormModal.jsx';
import RecordDetailModal from '../components/RecordDetailModal.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import CalendarView from '../components/CalendarView.jsx';
import WeekView from '../components/WeekView.jsx';
import ListView from '../components/ListView.jsx';
import { useCurrentUser } from '../lib/UserContext.jsx';
import { recordToEvent, scheduleToEvent } from '../lib/events.js';

export default function HomePage({ onLogout }) {
  const me = useCurrentUser();
  const [children, setChildren] = useState([]);
  const [users, setUsers] = useState([]);
  const [activeChildIds, setActiveChildIds] = useState('all'); // 'all' 或 string[]
  const [records, setRecords] = useState([]);
  const [schedules, setSchedules] = useState([]);
  const [view, setView] = useState('calendar'); // calendar | week | list
  const [loading, setLoading] = useState(true);

  const [showChildManager, setShowChildManager] = useState(false);
  const [showUserManager, setShowUserManager] = useState(false);
  const [showRecordForm, setShowRecordForm] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [editingKind, setEditingKind] = useState(null);
  const [defaultKind, setDefaultKind] = useState('record');
  const [defaultDate, setDefaultDate] = useState(null);
  const [confirm, setConfirm] = useState(null);
  const [detail, setDetail] = useState(null); // event 物件

  const loadChildren = useCallback(async () => {
    const { data } = await api.get('/children');
    setChildren(data);
    return data;
  }, []);

  const loadUsers = useCallback(async () => {
    const { data } = await api.get('/users');
    setUsers(data);
    return data;
  }, []);

  const loadRecords = useCallback(async () => {
    let params = {};
    if (activeChildIds !== 'all') {
      if (activeChildIds.length === 0) {
        setRecords([]);
        return;
      }
      params.childId = activeChildIds.join(',');
    }
    const { data } = await api.get('/records', { params });
    setRecords(data);
  }, [activeChildIds]);

  const loadSchedules = useCallback(async () => {
    const { data } = await api.get('/parent-schedules');
    setSchedules(data);
  }, []);

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        await Promise.all([loadChildren(), loadUsers(), loadRecords(), loadSchedules()]);
      } finally {
        setLoading(false);
      }
    })();
  }, [loadChildren, loadUsers, loadRecords, loadSchedules]);

  useEffect(() => {
    loadRecords();
  }, [activeChildIds, loadRecords]);

  // 統一事件流：records + schedules
  const events = useMemo(() => {
    const recEvents = records.map(recordToEvent);
    const schEvents = schedules.map(scheduleToEvent);
    return [...recEvents, ...schEvents];
  }, [records, schedules]);

  // 給 detail modal 重新拉新版本（讓留言計數即時更新）
  async function refreshDetailFromEvent(ev) {
    if (!ev) return null;
    if (ev.kind === 'record') {
      try {
        const fresh = records.find((r) => r.id === ev.id);
        return fresh ? recordToEvent(fresh) : ev;
      } catch {
        return ev;
      }
    } else {
      const fresh = schedules.find((s) => s.id === ev.id);
      return fresh ? scheduleToEvent(fresh) : ev;
    }
  }

  function handleLogout() {
    onLogout();
  }

  function openNewRecord(prefillKind = 'record', date = null) {
    if (prefillKind === 'record' && children.length === 0) {
      alert('請先建立小朋友 Profile 喔 🧸');
      setShowChildManager(true);
      return;
    }
    setEditingItem(null);
    setEditingKind(null);
    setDefaultKind(prefillKind);
    setDefaultDate(date);
    setShowRecordForm(true);
  }

  function openEditEvent(ev) {
    setEditingItem(ev.raw);
    setEditingKind(ev.kind);
    setDefaultKind(ev.kind);
    setDefaultDate(null);
    setShowRecordForm(true);
    setDetail(null);
  }

  async function saveItem(kind, data) {
    if (kind === 'record') {
      if (editingItem && editingKind === 'record') {
        await api.put(`/records/${editingItem.id}`, data);
      } else {
        await api.post('/records', data);
      }
      await loadRecords();
    } else {
      if (editingItem && editingKind === 'schedule') {
        await api.put(`/parent-schedules/${editingItem.id}`, data);
      } else {
        await api.post('/parent-schedules', data);
      }
      await loadSchedules();
    }
    setShowRecordForm(false);
    setEditingItem(null);
    setEditingKind(null);
    setDefaultDate(null);
  }

  // v2.4 批次刪除選取的紀錄/行程
  function askDeleteMany(events, onDone) {
    if (!events || events.length === 0) return;
    const recordIds = events.filter((e) => e.kind === 'record').map((e) => e.id);
    const scheduleIds = events.filter((e) => e.kind === 'schedule').map((e) => e.id);
    const total = recordIds.length + scheduleIds.length;
    const totalComments = events.reduce((s, e) => s + (e.commentsCount || 0), 0);

    setConfirm({
      title: `確定要刪除這 ${total} 筆資料嗎？`,
      message: `包含 ${recordIds.length} 則紀錄 + ${scheduleIds.length} 個行程。${
        totalComments > 0 ? `（連同 ${totalComments} 則留言一併刪除）` : ''
      }刪除後無法還原。`,
      confirmText: `刪除 ${total} 筆`,
      variant: 'danger',
      onConfirm: async () => {
        try {
          const tasks = [];
          if (recordIds.length > 0) {
            tasks.push(api.post('/records/batch-delete', { ids: recordIds }));
          }
          if (scheduleIds.length > 0) {
            tasks.push(api.post('/parent-schedules/batch-delete', { ids: scheduleIds }));
          }
          const results = await Promise.allSettled(tasks);
          const failed = results.filter((r) => r.status === 'rejected');
          if (recordIds.length > 0) {
            await loadRecords();
            await loadChildren(); // 更新寶貝紀錄數量
          }
          if (scheduleIds.length > 0) await loadSchedules();
          if (failed.length > 0) {
            const msg = failed[0].reason?.response?.data?.error || '部分資料刪除失敗';
            alert(msg);
          } else {
            onDone?.();
          }
        } catch (err) {
          alert(err.response?.data?.error || '刪除失敗');
        }
        setConfirm(null);
      },
    });
  }

  function askDelete(ev) {
    const isRecord = ev.kind === 'record';
    const url = isRecord ? `/records/${ev.id}` : `/parent-schedules/${ev.id}`;
    setConfirm({
      title: isRecord ? '確定要刪除這則紀錄嗎？' : '確定要刪除這個行程嗎？',
      message: `「${ev.title}」將會永久刪除，無法還原。${
        ev.commentsCount > 0 ? `（含 ${ev.commentsCount} 則留言會一併刪除）` : ''
      }`,
      confirmText: '刪除',
      variant: 'danger',
      onConfirm: async () => {
        try {
          await api.delete(url);
          if (isRecord) await loadRecords();
          else await loadSchedules();
          setDetail(null);
        } catch (err) {
          alert(err.response?.data?.error || '刪除失敗');
        }
        setConfirm(null);
      },
    });
  }

  function selectDate(date) {
    openNewRecord('record', date);
  }

  return (
    <div className="min-h-full pb-24">
      {/* Header */}
      <header className="sticky top-0 z-30 bg-white/70 backdrop-blur border-b border-white/60">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <span className="text-3xl">🧸</span>
            <h1 className="text-xl">小寶貝日誌</h1>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            {me && (
              <div
                className="px-3 py-1.5 rounded-full text-white text-sm font-semibold flex items-center gap-1.5"
                style={{ backgroundColor: me.color }}
              >
                {me.role === 'admin' && <ShieldCheck className="w-4 h-4" />}
                {me.displayName}
              </div>
            )}
            <button
              onClick={() => setShowChildManager(true)}
              className="btn-ghost flex items-center gap-1"
            >
              <Users className="w-4 h-4" /> 管理寶貝
            </button>
            {me?.role === 'admin' && (
              <button
                onClick={() => setShowUserManager(true)}
                className="btn-ghost flex items-center gap-1"
              >
                <ShieldCheck className="w-4 h-4" /> 用戶管理
              </button>
            )}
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
          activeIds={activeChildIds}
          onChange={setActiveChildIds}
          onManage={() => setShowChildManager(true)}
        />

        {/* View toggle + add button */}
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="inline-flex bg-white/70 rounded-full p-1 shadow-soft">
            <button
              onClick={() => setView('calendar')}
              className={`px-3.5 py-2 rounded-full font-semibold flex items-center gap-1.5 transition ${
                view === 'calendar' ? 'bg-coral text-white shadow' : 'text-deepblue/70'
              }`}
            >
              <CalIcon className="w-4 h-4" /> 月曆
            </button>
            <button
              onClick={() => setView('week')}
              className={`px-3.5 py-2 rounded-full font-semibold flex items-center gap-1.5 transition ${
                view === 'week' ? 'bg-coral text-white shadow' : 'text-deepblue/70'
              }`}
            >
              <CalendarDays className="w-4 h-4" /> 週曆
            </button>
            <button
              onClick={() => setView('list')}
              className={`px-3.5 py-2 rounded-full font-semibold flex items-center gap-1.5 transition ${
                view === 'list' ? 'bg-coral text-white shadow' : 'text-deepblue/70'
              }`}
            >
              <ListIcon className="w-4 h-4" /> 列表
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => openNewRecord('schedule')}
              className="btn-secondary flex items-center gap-1.5"
              title="新增家長行程"
            >
              <Plus className="w-4 h-4" /> 家長行程
            </button>
            <button
              onClick={() => openNewRecord('record')}
              className="btn-primary flex items-center gap-1.5"
            >
              <Plus className="w-5 h-5" /> 新增紀錄
            </button>
          </div>
        </div>

        {/* Content */}
        {loading ? (
          <div className="card text-center py-12 text-deepblue/60">載入中...</div>
        ) : view === 'calendar' ? (
          <CalendarView
            events={events}
            children={children}
            activeChildLabel={
              activeChildIds === 'all'
                ? '全部寶貝'
                : children
                    .filter((c) => activeChildIds.includes(c.id))
                    .map((c) => c.name)
                    .join('+') || '寶貝'
            }
            onSelectEvent={(ev) => setDetail(ev)}
            onSelectDate={selectDate}
          />
        ) : view === 'week' ? (
          <WeekView
            events={events}
            onSelectEvent={(ev) => setDetail(ev)}
            onSelectDate={selectDate}
          />
        ) : (
          <ListView
            events={events}
            onSelectEvent={(ev) => setDetail(ev)}
            onEdit={openEditEvent}
            onDelete={askDelete}
            onDeleteMany={askDeleteMany}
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

      {showUserManager && (
        <UserManagerModal
          onClose={() => setShowUserManager(false)}
          askConfirm={setConfirm}
        />
      )}

      {showRecordForm && (
        <RecordFormModal
          children={children}
          users={users}
          activeChildId={activeChildIds}
          editing={editingItem}
          editingKind={editingKind}
          defaultKind={defaultKind}
          defaultDate={defaultDate}
          onClose={() => {
            setShowRecordForm(false);
            setEditingItem(null);
            setEditingKind(null);
            setDefaultDate(null);
          }}
          onSave={saveItem}
        />
      )}

      {detail && (
        <RecordDetailModal
          item={detail.raw}
          kind={detail.kind}
          onClose={async () => {
            // 重新整理留言計數
            if (detail.kind === 'record') await loadRecords();
            else await loadSchedules();
            setDetail(null);
          }}
          onEdit={() => openEditEvent(detail)}
          onDelete={() => askDelete(detail)}
        />
      )}

      {confirm && <ConfirmDialog {...confirm} onCancel={() => setConfirm(null)} />}
    </div>
  );
}
