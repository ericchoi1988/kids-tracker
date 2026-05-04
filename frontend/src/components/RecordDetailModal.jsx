import { useEffect, useState } from 'react';
import { Pencil, Trash2, Send, MessageCircle, X as XIcon } from 'lucide-react';
import Modal from './Modal.jsx';
import api from '../lib/api.js';
import { useCurrentUser } from '../lib/UserContext.jsx';
import { getCategoryStyle } from '../lib/categories.js';
import { fmtDateTime, fmtDateTimeShort } from '../lib/dateFormat.js';

/**
 * item: record 或 parentSchedule（透過 kind 區分）
 * kind: 'record' | 'schedule'
 */
export default function RecordDetailModal({ item, kind, onClose, onEdit, onDelete }) {
  const me = useCurrentUser();
  const [comments, setComments] = useState([]);
  const [text, setText] = useState('');
  const [posting, setPosting] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const baseUrl = kind === 'record' ? `/records/${item.id}/comments` : `/parent-schedules/${item.id}/comments`;

  async function load() {
    setLoading(true);
    try {
      const { data } = await api.get(baseUrl);
      setComments(data);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line
  }, [item.id, kind]);

  async function postComment(e) {
    e.preventDefault();
    if (!text.trim()) return;
    setPosting(true);
    setError('');
    try {
      const { data } = await api.post(baseUrl, { content: text.trim() });
      setComments((prev) => [...prev, data]);
      setText('');
    } catch (err) {
      setError(err.response?.data?.error || '留言失敗');
    } finally {
      setPosting(false);
    }
  }

  async function deleteComment(c) {
    if (!confirm('確定要刪除這則留言嗎？')) return;
    try {
      await api.delete(`/comments/${c.id}`);
      setComments((prev) => prev.filter((x) => x.id !== c.id));
    } catch (err) {
      alert(err.response?.data?.error || '刪除失敗');
    }
  }

  const cat = getCategoryStyle(item.category);
  const isRecord = kind === 'record';
  const headerEmoji = isRecord ? (item.child?.emoji || cat.emoji) : '👤';
  const headerColor = isRecord ? (item.child?.color || cat.color) : (item.user?.color || '#A6C8FF');
  const subjectName = isRecord ? item.child?.name : item.user?.displayName;
  const creator = isRecord ? item.createdBy : item.user;

  const canEdit = isRecord || me?.role === 'admin' || me?.id === item.userId;
  const canDelete = canEdit;

  return (
    <Modal title={isRecord ? '📔 紀錄詳情' : '👤 家長行程'} onClose={onClose} size="md">
      <div className="space-y-5">
        {/* 主體資訊 */}
        <div className="bg-white/80 rounded-2xl p-4 flex gap-3 items-start">
          <div
            className="shrink-0 w-12 h-12 rounded-2xl flex items-center justify-center text-2xl"
            style={{ backgroundColor: headerColor }}
          >
            {headerEmoji}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-bold text-lg">{item.title}</span>
              <span className="chip" style={{ backgroundColor: cat.color }}>
                {cat.emoji} {item.category}
              </span>
            </div>
            <div className="text-sm text-deepblue/60 mt-1">
              {fmtDateTime(item.occurredAt)}
              {item.endTime && (
                <span className="text-deepblue/50"> — {item.endTime}</span>
              )}
              {' · '}
              {subjectName}
              {creator && (
                <>
                  {' · '}由 <span style={{ color: creator.color }} className="font-semibold">{creator.displayName}</span> 建立
                </>
              )}
            </div>
            {item.content && (
              <div className="text-sm text-deepblue/80 mt-2 whitespace-pre-wrap">
                {item.content}
              </div>
            )}
          </div>
          <div className="flex gap-1">
            {canEdit && onEdit && (
              <button
                onClick={() => onEdit(item)}
                className="p-2 rounded-full text-deepblue/60 hover:bg-white"
                title="編輯"
              >
                <Pencil className="w-4 h-4" />
              </button>
            )}
            {canDelete && onDelete && (
              <button
                onClick={() => onDelete(item)}
                className="p-2 rounded-full text-coral hover:bg-coral/10"
                title="刪除"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* 留言區 */}
        <div>
          <h3 className="font-bold mb-2 flex items-center gap-1.5">
            <MessageCircle className="w-4 h-4" /> 留言（{comments.length}）
          </h3>

          <div className="space-y-2 max-h-[280px] overflow-y-auto scroll-soft pr-1">
            {loading ? (
              <div className="text-center text-deepblue/50 py-4">載入留言中...</div>
            ) : comments.length === 0 ? (
              <div className="text-center text-deepblue/50 py-4 text-sm">
                還沒有留言，當第一個留言的人吧 💬
              </div>
            ) : (
              comments.map((c) => {
                const mine = me?.id === c.userId;
                const canDel = mine || me?.role === 'admin';
                return (
                  <div
                    key={c.id}
                    className="bg-white/70 rounded-2xl p-3 flex gap-2"
                  >
                    <div
                      className="shrink-0 w-8 h-8 rounded-full flex items-center justify-center text-white text-sm font-bold"
                      style={{ backgroundColor: c.user?.color || '#A6C8FF' }}
                    >
                      {c.user?.displayName?.slice(0, 1) || '?'}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-xs text-deepblue/60 flex items-center gap-1.5 flex-wrap">
                        <span className="font-semibold text-deepblue/80">
                          {c.user?.displayName || '已刪除用戶'}
                        </span>
                        {c.user?.role === 'admin' && (
                          <span className="chip bg-coral/15 text-coral text-[10px] px-1.5">管理員</span>
                        )}
                        <span>· {fmtDateTimeShort(c.createdAt)}</span>
                      </div>
                      <div className="text-sm whitespace-pre-wrap mt-0.5">{c.content}</div>
                    </div>
                    {canDel && (
                      <button
                        onClick={() => deleteComment(c)}
                        className="p-1 rounded-full text-deepblue/40 hover:text-coral hover:bg-white"
                        title="刪除留言"
                      >
                        <XIcon className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                );
              })
            )}
          </div>

          <form onSubmit={postComment} className="mt-3 flex gap-2 items-end">
            <textarea
              className="input min-h-[44px] resize-none flex-1"
              rows={1}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="輸入留言..."
              onKeyDown={(e) => {
                if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
                  e.preventDefault();
                  postComment(e);
                }
              }}
            />
            <button
              type="submit"
              className="btn-primary flex items-center gap-1"
              disabled={posting || !text.trim()}
            >
              <Send className="w-4 h-4" /> 留言
            </button>
          </form>
          {error && (
            <div className="text-coral text-xs mt-1 ml-1">{error}</div>
          )}
        </div>
      </div>
    </Modal>
  );
}
