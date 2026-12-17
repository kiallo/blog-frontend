// RAG 问答接口。
//
// ★ 为什么不走 src/api/http.js 那个 axios 实例：
//   问答走的是 SSE（服务端一条一条往回推）。axios 在浏览器里拿不到
//   "边收边处理"的流——它要等整个响应结束才把结果给你，那就失去了逐字渲染的意义。
//   所以这里直接用 fetch 读 ReadableStream。
//
// ★ 为什么不走 EventSource：
//   EventSource 只支持 GET，也不能带请求体。我们的接口是 POST + JSON
//   （要传 q / top_k / history），只能手工解析 SSE 报文。
//
// ★ 后端的事件格式（见 app/api/routes/rag.py 的 docstring）：
//     event: citations  data: {sources: [...], refused: false}
//     event: delta      data: {text: "每几个字"}
//     event: done       data: {refused: false}
//     event: error      data: {message: "..."}
//   顺序固定：citations → delta × n → done（出错时是 error 提前收尾）。
import { getToken } from '@/api/session'

const ENDPOINT = '/api/rag/answer/stream'

/**
 * 发一轮问答，边收边回调。
 *
 * @param {{q: string, top_k?: number, history?: Array<{role: string, content: string}>}} payload
 * @param {{
 *   onCitations?: (data: any) => void,
 *   onDelta?: (text: string) => void,
 *   onDone?: (data: any) => void,
 *   onError?: (message: string) => void,
 *   signal?: AbortSignal,
 * }} handlers
 */
export async function askStream(payload, handlers = {}) {
  const { onCitations, onDelta, onDone, onError, signal } = handlers

  let response
  try {
    const token = getToken()
    const headers = {
      'Content-Type': 'application/json',
      // 明确告诉代理"我要流"，有些中间层看到 Accept 才不做缓冲
      Accept: 'text/event-stream',
    }
    // ★ 第 08 课：RAG 是登录才能用的能力。SSE 走原生 fetch，不经过 axios 拦截器，
    //   所以 Token 要自己带上
    if (token) headers.Authorization = `Token ${token}`

    response = await fetch(ENDPOINT, {
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
      signal,
    })
  } catch (err) {
    // ★ 用户点"停止"时 fetch 会抛 AbortError，这不是错误，直接收尾
    if (err.name === 'AbortError') return
    onError?.('连不上服务器，请确认后端已在 18000 端口运行')
    return
  }

  if (!response.ok) {
    // ★ 503 不是"服务挂了"，是后端启动时没读到 LLM_API_KEY
    //   （app/services/rag/answer.py 的 build_answer_service 返回 None）
    const hint =
      response.status === 401
        ? '请先登录后再提问'
        : response.status === 503
          ? '后端没有配置 LLM_API_KEY，问答功能未启用'
          : `请求失败（HTTP ${response.status}）`
    onError?.(hint)
    return
  }

  if (!response.body) {
    onError?.('浏览器不支持流式响应')
    return
  }

  const reader = response.body.getReader()
  const decoder = new TextDecoder('utf-8')
  let buffer = ''

  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break

      // ★ stream: true 不能省：一个汉字是 3 个字节，很可能被切在两个 chunk 之间。
      //   不加这个参数，切开的半个字符会被解成 �。
      buffer += decoder.decode(value, { stream: true })

      // SSE 用「空行」分隔一个事件；最后一段可能不完整，留到下一轮再拼
      const blocks = buffer.split('\n\n')
      buffer = blocks.pop() ?? ''

      for (const block of blocks) {
        const parsed = parseEvent(block)
        if (!parsed) continue

        if (parsed.event === 'citations') onCitations?.(parsed.data)
        else if (parsed.event === 'delta') onDelta?.(parsed.data.text ?? '')
        else if (parsed.event === 'done') onDone?.(parsed.data)
        else if (parsed.event === 'error') onError?.(parsed.data.message ?? '生成失败')
      }
    }
  } catch (err) {
    if (err.name !== 'AbortError') onError?.('读取响应时断开了')
  } finally {
    reader.releaseLock()
  }
}

/** 把一个 SSE 报文块解成 {event, data}；解不出来返回 null（忽略注释行、心跳行）。 */
function parseEvent(block) {
  let event = 'message'
  const dataLines = []

  for (const line of block.split('\n')) {
    if (line.startsWith('event:')) event = line.slice(6).trim()
    else if (line.startsWith('data:')) dataLines.push(line.slice(5).trim())
    // 以 ":" 开头的是注释（有些代理会拿它做心跳），直接跳过
  }

  if (!dataLines.length) return null

  try {
    return { event, data: JSON.parse(dataLines.join('\n')) }
  } catch {
    return null
  }
}
