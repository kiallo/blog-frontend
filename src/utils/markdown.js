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
