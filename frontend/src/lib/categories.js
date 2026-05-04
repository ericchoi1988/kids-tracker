export const CATEGORIES = [
  { value: '飲食', emoji: '🍎', color: '#FFD9C0' },
  { value: '學習', emoji: '📚', color: '#BFE6FF' },
  { value: '健康', emoji: '🩺', color: '#C8F2DD' },
  { value: '活動', emoji: '🎈', color: '#FFF1B5' },
  { value: '教會', emoji: '⛪', color: '#FFE8C2' },
  { value: '情緒', emoji: '🧸', color: '#E0D4FF' },
  { value: '睡眠', emoji: '🌙', color: '#D5DCFF' },
  { value: '其他', emoji: '✨', color: '#F5E1FF' },
];

export const PARENT_CATEGORIES = [
  { value: '家長行程', emoji: '👤', color: '#A6C8FF' },
  { value: '醫療', emoji: '🏥', color: '#C8F2DD' },
  { value: '工作', emoji: '💼', color: '#FFE7B5' },
  { value: '家庭', emoji: '🏡', color: '#FFD9C0' },
  { value: '教會', emoji: '⛪', color: '#FFE8C2' },
  { value: '聚會', emoji: '🎉', color: '#E0D4FF' },
  { value: '其他', emoji: '✨', color: '#F5E1FF' },
];

const ALL = [...CATEGORIES, ...PARENT_CATEGORIES];

export function getCategoryStyle(value) {
  return ALL.find((c) => c.value === value) || CATEGORIES[3];
}
