import { useState } from 'react';
import { Save, Baby, User as UserIcon, Clock, Repeat } from 'lucide-react';
import Modal from './Modal.jsx';
import { CATEGORIES } from '../lib/categories.js';
import { useCurrentUser } from '../lib/UserContext.jsx';

const PARENT_CATEGORIES = [
  { value: '家長行程', emoji: '👤', color: '#A6C8FF' },
  { value: '醫療', emoji: '🏥', color: '#C8F2DD' },
  { value: '工作', emoji: '💼', color: '#FFE7B5' },
  { value: '家庭', emoji: '🏡', color: '#FFD9C0' },
  { value: '聚會', emoji: '🎉', color: '#E0D4FF' },
  { value: '其他', emoji: '✨', color: '#F5E1FF' },
];

const REPEAT_OPTIONS = [
  { value: '', label: '不重複', emoji: '✕' },
  { value: 'weekly', label: '每週', emoji: '📅' },
  { value: 'monthly', label: '每月', emoji: '🗓️' },
  { value: 'yearly', label: '每年', emoji: '🔁' },
];

function toLocalInput(date) {
  const d = new Date(date);
  const off = d.getTimezoneOffset();
  const local = new Date(d.getTime() - off * 60000);
  return local.toISOString().slice(0, 16);
}

// 從 datetime-local 值取出 HH:MM
function extractTime(datetimeLocal) {
  return datetimeLocal ? datetimeLocal.slice(11, 16) : '';
}

export default function RecordFormModal({
  children,
  users,
  activeChildId,
  editing,
  editingKind,
  defaultKind = 'record',
  defaultDate,
  onClose,
  onSave,
}) {
  const me = useCurrentUser();
  const isAdmin = me?.role === 'admin';

  const [kind, setKind] = useState(editingKind || defaultKind);

  const initialDate = editing?.occurredAt
    ? toLocalInput(editing.occurredAt)
    : defaultDate
    ? toLocalInput(defaultDate)
    : toLocalInput(new Date());

  const [occurredAt, setOccurredAt] = useState(initialDate);
  // endTime: HH:MM string or ''
  const [endTime, setEndTime] = useState(editing?.endTime || '');
  const [useTimeRange, setUseTimeRange] = useState(!!editing?.endTime);
  const [title, setTitle] = useState(editing?.title || '');
  const [content, setContent] = useState(editing?.content || '');
  const [repeatRule, setRepeatRule] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const [childId, setChildId] = useState(
    editing?.childId ||
      (Array.isArray(activeChildId)
        ? activeChildId[0]
        : activeChildId !== 'all'
        ? activeChildId
        : children[0]?.id) ||
      ''
  );
  const [recordCategory, setRecordCategory] = useState(
    (editingKind === 'record' && editing?.category) || '活動'
  );

  const [scheduleUserId, setScheduleUserId] = useState(
    editing?.userId || me?.id || ''
  );
  const [scheduleCategory, setScheduleCategory] = useState(
    (editingKind === 'schedule' && editing?.category) || '家長行程'
  );

  const lockedKind = !!editingKind;

  // 計算時間顯示的開始時間
  const startTimeDisplay = extractTime(occurredAt);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    if (!title.trim()) {
      setError('請輸入標題');
      return;
    }
    // 驗證結束時間必須晚於開始時間
    if (useTimeRange && endTime) {
      if (endTime <= startTimeDisplay) {
        setError('結束時間必須晚於開始時間');
        return;
      }
    }
    setSaving(true);
    try {
      const extraFields = {
        endTime: useTimeRange && endTime ? endTime : null,
        repeatRule: repeatRule || undefined,
      };

      if (kind === 'record') {
        if (!childId) {
          setError('請選擇寶貝');
          setSaving(false);
          return;
        }
        await onSave('record', {
          childId,
          occurredAt: new Date(occurredAt).toISOString(),
          title: title.trim(),
          content,
          category: recordCategory,
          ...extraFields,
        });
      } else {
        await onSave('schedule', {
          ...(isAdmin && { userId: scheduleUserId }),
          occurredAt: new Date(occurredAt).toISOString(),
          title: title.trim(),
          content,
          category: scheduleCategory,
          ...extraFields,
        });
      }
    } catch (err) {
      setError(err.response?.data?.error || '儲存失敗');
    } finally {
      setSaving(false);
    }
  }

  const titleText = editing
    ? editingKind === 'schedule'
      ? '✏️ 編輯家長行程'
      : '✏️ 編輯紀錄'
    : '✨ 新增';

  const repeatSummary = repeatRule
    ? `（${REPEAT_OPTIONS.find((o) => o.value === repeatRule)?.label}重複）`
    : '';

  return (
    <Modal title={titleText} onClose={onClose} size="md">
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Kind toggle */}
        {!lockedKind && (
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setKind('record')}
              className={`flex-1 px-3 py-2.5 rounded-2xl border-2 font-semibold flex items-center justify-center gap-1.5 transition ${
                kind === 'record'
                  ? 'border-coral bg-white shadow-pop'
                  : 'border-white bg-white/60 text-deepblue/60'
              }`}
            >
              <Baby className="w-4 h-4" /> 小朋友紀錄
            </button>
            <button
              type="button"
              onClick={() => setKind('schedule')}
              className={`flex-1 px-3 py-2.5 rounded-2xl border-2 font-semibold flex items-center justify-center gap-1.5 transition ${
                kind === 'schedule'
                  ? 'border-coral bg-white shadow-pop'
                  : 'border-white bg-white/60 text-deepblue/60'
              }`}
            >
              <UserIcon className="w-4 h-4" /> 家長行程
            </button>
          </div>
        )}

        {/* Record: 寶貝 */}
        {kind === 'record' && (
          <div>
            <label className="block text-sm font-semibold mb-1.5 ml-1">寶貝</label>
            {children.length === 0 ? (
              <div className="text-deepblue/60 text-sm bg-white/60 rounded-2xl p-3">
                還沒有寶貝 Profile。請先到「管理寶貝」新增。
              </div>
            ) : (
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
            )}
          </div>
        )}

        {/* Schedule: 家長（admin 可代別人建立） */}
        {kind === 'schedule' && isAdmin && users && users.length > 0 && (
          <div>
            <label className="block text-sm font-semibold mb-1.5 ml-1">代誰建立</label>
            <select
              className="input"
              value={scheduleUserId}
              onChange={(e) => setScheduleUserId(e.target.value)}
            >
              {users.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.displayName} (@{u.username})
                </option>
              ))}
            </select>
          </div>
        )}

        {/* 日期與時間範圍 */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-sm font-semibold ml-1">日期與時間</label>
            <button
              type="button"
              onClick={() => {
                setUseTimeRange((v) => !v);
                if (useTimeRange) setEndTime('');
              }}
              className={`flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full border transition ${
                useTimeRange
                  ? 'border-coral bg-coral/10 text-coral'
                  : 'border-deepblue/20 bg-white/60 text-deepblue/60 hover:border-deepblue/40'
              }`}
            >
              <Clock className="w-3 h-3" />
              {useTimeRange ? '取消時間範圍' : '設定時間範圍'}
            </button>
          </div>

          {useTimeRange ? (
            <div className="flex items-center gap-2">
              <input
                type="datetime-local"
                className="input flex-1"
                value={occurredAt}
                onChange={(e) => setOccurredAt(e.target.value)}
                required
              />
              <span className="text-deepblue/50 font-bold shrink-0">—</span>
              <input
                type="time"
                className="input w-32 shrink-0"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                placeholder="結束時間"
              />
            </div>
          ) : (
            <input
              type="datetime-local"
              className="input"
              value={occurredAt}
              onChange={(e) => setOccurredAt(e.target.value)}
              required
            />
          )}

          {useTimeRange && startTimeDisplay && endTime && (
            <p className="text-xs text-deepblue/50 mt-1.5 ml-1">
              🕐 {startTimeDisplay} — {endTime}
            </p>
          )}
        </div>

        {/* 分類 */}
        <div>
          <label className="block text-sm font-semibold mb-1.5 ml-1">分類</label>
          <div className="flex flex-wrap gap-2">
            {(kind === 'record' ? CATEGORIES : PARENT_CATEGORIES).map((c) => {
              const active = kind === 'record' ? recordCategory === c.value : scheduleCategory === c.value;
              return (
                <button
                  type="button"
                  key={c.value}
                  onClick={() =>
                    kind === 'record' ? setRecordCategory(c.value) : setScheduleCategory(c.value)
                  }
                  className={`px-3 py-1.5 rounded-full border-2 flex items-center gap-1 text-sm font-semibold transition ${
                    active ? 'border-deepblue' : 'border-white bg-white/60'
                  }`}
                  style={{ backgroundColor: active ? c.color : undefined }}
                >
                  <span>{c.emoji}</span> {c.value}
                </button>
              );
            })}
          </div>
        </div>

        {/* 標題 */}
        <div>
          <label className="block text-sm font-semibold mb-1.5 ml-1">標題</label>
          <input
            className="input"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={kind === 'record' ? '例如：今日午餐吃光光' : '例如：學校家長會'}
            required
          />
        </div>

        {/* 內容 */}
        <div>
          <label className="block text-sm font-semibold mb-1.5 ml-1">詳細內容</label>
          <textarea
            className="input min-h-[80px] resize-y"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="可選填，記下更多細節..."
          />
        </div>

        {/* 重複設定（僅新增時顯示） */}
        {!editing && (
          <div>
            <label className="flex items-center gap-1.5 text-sm font-semibold mb-1.5 ml-1">
              <Repeat className="w-4 h-4" /> 重複
            </label>
            <div className="flex flex-wrap gap-2">
              {REPEAT_OPTIONS.map((opt) => (
                <button
                  type="button"
                  key={opt.value}
                  onClick={() => setRepeatRule(opt.value)}
                  className={`px-3 py-1.5 rounded-full border-2 flex items-center gap-1 text-sm font-semibold transition ${
                    repeatRule === opt.value
                      ? 'border-deepblue bg-lavender/40'
                      : 'border-white bg-white/60'
                  }`}
                >
                  <span>{opt.emoji}</span> {opt.label}
                </button>
              ))}
            </div>
            {repeatRule && (
              <p className="text-xs text-deepblue/50 mt-1.5 ml-1">
                {repeatRule === 'weekly' && '📅 將自動建立未來 52 週的紀錄'}
                {repeatRule === 'monthly' && '🗓️ 將自動建立未來 12 個月的紀錄'}
                {repeatRule === 'yearly' && '🔁 將自動建立未來 5 年的紀錄'}
              </p>
            )}
          </div>
        )}

        {error && (
          <div className="bg-coral/10 border-2 border-coral/30 text-coral px-4 py-2 rounded-2xl text-sm font-semibold">
            {error}
          </div>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <button type="button" className="btn-secondary" onClick={onClose}>
            取消
          </button>
          <button
            type="submit"
            className="btn-primary flex items-center gap-1.5"
            disabled={saving || (kind === 'record' && !childId)}
          >
            <Save className="w-4 h-4" />
            {saving ? '儲存中...' : repeatRule ? `儲存${repeatSummary}` : '儲存'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
