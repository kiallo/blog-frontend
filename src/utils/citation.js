// 角标（[1] / （[1]））的解析与筛选。
//
// ★ 为什么抽成公共文件：/ask 页和「问这一篇」面板要做同一件事——
//   把模型正文切成「纯文本 / 可点角标」，答完再把没被引用的来源剔掉。
//   复制第二份的下场是：以后改一处、忘一处，两个页面的角标行为不一致。

// 模型写的角标是「……（[1]）」。半角括号也兼容一下，不同温度下它会换着写。
const CITE_PATTERN = /[（(]\s*\[(\d+)\]\s*[）)]/g

/**
 * 把正文切成「纯文本 / 角标」两种片段，模板里分别渲染。
 *
 * ★ 不用 v-html：正文是模型生成的，塞进 innerHTML 等于给它一个 XSS 口子。
 *   切片段虽然啰嗦，但每个字符都走 Vue 的文本插值，天生转义。
 */
export function segments(text) {
  const out = []
  let last = 0
  for (const match of text.matchAll(CITE_PATTERN)) {
    if (match.index > last) out.push({ text: text.slice(last, match.index) })
    out.push({ cite: Number(match[1]) })
    last = match.index + match[0].length
  }
  if (last < text.length) out.push({ text: text.slice(last) })
  return out
}

/**
 * 从正文里找 [1]、[3] 这种角标，只留下被引用的来源。
 *
 * ★ 为什么不在流式过程中做：正文还在变，边到边筛会让来源列表跳来跳去。
 *   等 done 再筛一次，用户只会看到「候选 → 收窄到引用的」这一跳。
 * ★ 一条都没引用时返回空数组，调用方保留全部（否则用户什么都看不到）。
 */
export function pickCited(sources, text) {
  const cited = new Set([...text.matchAll(/\[(\d+)\]/g)].map((m) => Number(m[1])))
  if (!cited.size) return []
  return sources.filter((s) => cited.has(s.index))
}
