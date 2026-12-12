import DOMPurify from 'dompurify'
import { marked } from 'marked'

// 白名单：只放行"文章里真会出现"的标签。
// style / on* / script / iframe 一律不给 —— 那是 XSS 的入口。
const PURIFY_CONFIG = {
  ALLOWED_TAGS: [
    'h1',
    'h2',
    'h3',
    'h4',
    'h5',
    'h6',
    'p',
    'a',
    'strong',
    'em',
    'del',
    'code',
    'pre',
    'blockquote',
    'ul',
    'ol',
    'li',
    'table',
    'thead',
    'tbody',
    'tr',
    'th',
    'td',
    'hr',
    'br',
    'img',
    'input',
  ],
  ALLOWED_ATTR: [
    'href',
    'title',
    'alt',
    'src',
    'class',
    'id',
    'type',
    'checked',
    'disabled',
    'start',
  ],
}

/** Markdown → 安全的 HTML 字符串 */
export function renderMarkdown(md) {
  const raw = marked.parse(md ?? '', { gfm: true, breaks: false })
  return DOMPurify.sanitize(raw, PURIFY_CONFIG)
}

/**
 * 给渲染出来的标题补 id 和 data-heading，返回所有标题。
 *
 * ⚠️ 必须在 v-html 更新**之后**调用（外层先 await nextTick），否则查不到元素。
 * data-heading 存原文，第 04 课的引用角标靠它从 chunk.heading 反查 DOM。
 */
export function decorateHeadings(root) {
  if (!root) return []

  const items = []
  root.querySelectorAll('h2, h3, h4').forEach((el, index) => {
    const id = `h-${index + 1}`
    const text = el.textContent.trim()
    el.id = id
    el.dataset.heading = text
    items.push({ id, text, level: Number(el.tagName.slice(1)) })
  })
  return items
}

/**
 * 按 heading 文本反查正文里的标题元素。
 *
 * ★ 为什么不写成属性选择器 `[data-heading="…"]`：heading 里可能有中文括号、引号，
 *   拼进选择器要自己转义（CSS.escape 只负责标识符，不负责属性值）。
 *   教案里的标题长这样：「第 1 部分：索引（面试，60% 的题在这里）」。
 * ★ 三级匹配：全等 → 互相包含 → 认输（返回 null，调用方退到正文顶部）。
 */
export function findHeadingElement(root, heading) {
  const wanted = (heading || '').trim()
  if (!root || !wanted) return null

  const items = [...root.querySelectorAll('[data-heading]')]
  const exact = items.find((el) => el.dataset.heading === wanted)
  if (exact) return exact

  // 分块时标题可能被截断，或两边的空格/换行没对齐
  return (
    items.find((el) => {
      const text = el.dataset.heading
      return text && (text.includes(wanted) || wanted.includes(text))
    }) || null
  )
}
