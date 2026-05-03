export const CATEGORIES = [
  { value: '飲食', emoji: '🍎', color: '#FFD9C0' },
  { value: '學習', emoji: '📚', color: '#BFE6FF' },
  { value: '健康', emoji: '🩺', color: '#C8F2DD' },
  { value: '活動', emoji: '🎈', color: '#FFF1B5' },
  { value: '情緒', emoji: '🧸', color: '#E0D4FF' },
  { value: '睡眠', emoji: '🌙', color: '#D5DCFF' },
  { value: '其他', emoji: '✨', color: '#F5E1FF' },
];

export function getCategoryStyle(value) {
  return CATEGORIES.find((c) => c.value === value) || CATEGORIES[3];
}
