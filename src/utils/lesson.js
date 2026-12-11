/**
 * 课号 + 子课号 → 「第 31 课」/「第 25-2 课」/「复盘」
 * 传进来的是后端 camelCase 的 lessonNo / lessonSub
 */
export function lessonLabel(item) {
  if (!item) return ''
  if (item.lessonNo === null || item.lessonNo === undefined) return '复盘'
  if (item.lessonSub) return `第 ${item.lessonNo}-${item.lessonSub} 课`
  return `第 ${item.lessonNo} 课`
}
