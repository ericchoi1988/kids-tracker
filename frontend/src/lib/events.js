/**
 * 將 record 與 parentSchedule 統一成 event 物件，方便 view 元件處理。
 *
 * Event 形狀：
 *   {
 *     kind: 'record' | 'schedule',
 *     id, title, content, category, occurredAt,
 *     subject: { name, emoji, color },  // 寶貝名 / 家長名
 *     creator: { id, displayName, color, role },
 *     commentsCount,
 *     raw: 原始物件,
 *   }
 */
export function recordToEvent(r) {
  return {
    kind: 'record',
    id: r.id,
    title: r.title,
    content: r.content,
    category: r.category,
    occurredAt: r.occurredAt,
    endTime: r.endTime || null,
    subject: {
      id: r.child?.id,
      name: r.child?.name || '',
      emoji: r.child?.emoji || '👶',
      color: r.child?.color || '#FFB5B5',
    },
    creator: r.createdBy
      ? {
          id: r.createdBy.id,
          displayName: r.createdBy.displayName,
          color: r.createdBy.color,
          role: r.createdBy.role,
        }
      : null,
    commentsCount: r._count?.comments || 0,
    raw: r,
  };
}

export function scheduleToEvent(s) {
  return {
    kind: 'schedule',
    id: s.id,
    title: s.title,
    content: s.content,
    category: s.category,
    occurredAt: s.occurredAt,
    endTime: s.endTime || null,
    subject: {
      id: s.user?.id,
      name: s.user?.displayName || '',
      emoji: '👤',
      color: s.user?.color || '#A6C8FF',
    },
    creator: s.user
      ? {
          id: s.user.id,
          displayName: s.user.displayName,
          color: s.user.color,
          role: s.user.role,
        }
      : null,
    commentsCount: s._count?.comments || 0,
    raw: s,
  };
}
