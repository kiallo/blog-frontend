<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { askStream } from '@/api/rag'

// 一次最多带 6 轮上文。后端还会按「6 轮 / 2000 字」再裁一次
// （app/services/rag/prompt.py 的 MAX_HISTORY_TURNS / MAX_HISTORY_CHARS），
// 前端这层只是别把整段对话都塞过去。
const MAX_HISTORY_MESSAGES = 12

// ★ 刷新不丢：存在 sessionStorage（关掉标签页就清），不存 localStorage。
//   理由：问答里有"你刚才问过什么"，属于会话级数据，不该跨天留着。
const STORAGE_KEY = 'rag-ask-history'
const MAX_PERSISTED = 20

const messages = ref([])
const input = ref('')
const busy = ref(false)
const threadEl = ref(null)

let controller = null

const canSend = computed(() => input.value.trim().length > 0 && !busy.value)

// 空状态给三个"问得准"的样例。
// ★ 为什么不用口语化的问法：这套检索对"只描述现象、不带术语"的问题召回只有 0.529
//   （第 41 课量出来的），拿它当门面会让人以为系统坏了。
//   这三个都是术语型，召回 0.94 那一档，能稳定演示出效果。
const SUGGESTIONS = [
  'TCP 三次握手为什么不是两次？',
  '什么是回表，覆盖索引为什么能避免它？',
  'P95 和平均值哪个更能说明问题？',
]

// 模型写的角标是「……（[1]）」。半角括号也兼容一下，不同温度下它会换着写。
const CITE_PATTERN = /[（(]\s*\[(\d+)\]\s*[）)]/g

/**
 * 把正文切成「纯文本 / 角标」两种片段，模板里分别渲染。
 *
 * ★ 不用 v-html：正文是模型生成的，塞进 innerHTML 等于给它一个 XSS 口子。
 *   切片段虽然啰嗦，但每个字符都走 Vue 的文本插值，天生转义。
 */
function segments(text) {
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
 * 拼 history。
 *
 * ★ 两个坑：
 *   ① 后端约定 history **不含本次问题**，所以必须在 push 新问题之前调用；
 *   ② 正在流式输出的那条不能进 history——它的 text 还没收完，塞过去就是半句话。
 */
function buildHistory() {
  return messages.value
    .filter((m) => !m.streaming && !m.error && m.text)
    .slice(-MAX_HISTORY_MESSAGES)
    .map((m) => ({ role: m.role, content: m.text }))
}

async function send(text) {
  const q = (text ?? input.value).trim()
  if (!q || busy.value) return

  // ★ 顺序很重要：先取 history（此时还没有本轮），再 push 本轮
  const history = buildHistory()

  input.value = ''
  messages.value.push({ role: 'user', text: q })

  // 助手这条要边收边改，所以用 reactive 包一层，直接推数组也能被追踪，
  // 但单独持有引用在回调里更好写。
  const reply = reactive({
    role: 'assistant',
    text: '',
    sources: [],
    sourcesLabel: '检索到的资料',
    refused: false,
    streaming: true,
    error: '',
    highlight: 0,
  })
  messages.value.push(reply)

  busy.value = true
  scrollIntoView()

  controller = new AbortController()

  await askStream(
    { q, top_k: 5, history },
    {
      // citations 先到，此时正文一个字都还没有——所以"来源"要能单独渲染
      onCitations: (data) => {
        reply.sources = Array.isArray(data?.sources) ? data.sources : []
        reply.refused = Boolean(data?.refused)
      },
      onDelta: (chunk) => {
        reply.text += chunk
      },
      onDone: (data) => {
        reply.refused = Boolean(data?.refused)
        reply.streaming = false
        // ★ 答完才知道模型到底引用了哪几条：正文里写了 [1]、[3] 的才留，
        //   其余几条候选收起来——挂着五条来源却只用了第一条，看着像噪音。
        const cited = pickCited(reply.sources, reply.text)
        if (cited.length) {
          reply.sources = cited
          reply.sourcesLabel = '引用的资料'
        }
        scrollIntoView()
        persist()
      },
      onError: (message) => {
        reply.error = message
        reply.streaming = false
        persist()
      },
      signal: controller.signal,
    },
  )

  // abort 之后不会收到 done，这里兜底
  reply.streaming = false
  busy.value = false
  controller = null
  scrollIntoView()
  persist()
}

function stop() {
  controller?.abort()
  const last = messages.value[messages.value.length - 1]
  if (last?.role === 'assistant' && last.streaming) {
    last.streaming = false
    if (!last.text) last.text = '（已停止）'
  }
  busy.value = false
  persist()
}

function clear() {
  stop()
  messages.value = []
  sessionStorage.removeItem(STORAGE_KEY)
}

/**
 * 点正文里的角标 → 跳到底下对应的来源并闪一下。
 *
 * ★ 不直接跳文章：用户刚看到那句话，跳到新页面会丢掉上下文。
 *   先闪一下"是哪条"，想深入再点来源。
 */
function focusSource(index, number) {
  const bubble = messages.value[index]
  if (!bubble) return
  bubble.highlight = number

  const el = document.getElementById(`src-${index}-${number}`)
  el?.scrollIntoView({ block: 'center', behavior: 'smooth' })

  setTimeout(() => {
    bubble.highlight = 0
  }, 1400)
}

/**
 * 从正文里找 [1]、[3] 这种角标，只留下被引用的来源。
 *
 * ★ 为什么不在流式过程中做：正文还在变，边到边筛会让来源列表跳来跳去。
 *   等 done 再筛一次，用户只会看到"候选 → 收窄到引用的"这一跳。
 * ★ 一条都没引用时返回空数组，调用方保留全部（否则用户什么都看不到）。
 */
function pickCited(sources, text) {
  const cited = new Set([...text.matchAll(/\[(\d+)\]/g)].map((m) => Number(m[1])))
  if (!cited.size) return []
  return sources.filter((s) => cited.has(s.index))
}

/**
 * 只在"新增一条消息"和"答完"时滚动，不在每个 delta 上滚。
 * 每个字都滚会把页面拖得一卡一卡的，而且用户往上翻看时会一直被拽回去。
 */
function scrollIntoView() {
  nextTick(() => {
    const last = threadEl.value?.lastElementChild
    last?.scrollIntoView({ block: 'end' })
  })
}

/** 存一份干净的消息（去掉流式/报错/高亮这些临时字段）。 */
function persist() {
  const snapshot = messages.value
    .filter((m) => m.text && !m.error)
    .slice(-MAX_PERSISTED)
    .map((m) => ({
      role: m.role,
      text: m.text,
      sources: m.sources,
      sourcesLabel: m.sourcesLabel,
      refused: m.refused,
    }))
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot))
  } catch {
    // 存不下（隐私模式 / 配额满）就算了，别让页面挂掉
  }
}

function restore() {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY)
    if (!raw) return
    const saved = JSON.parse(raw)
    if (!Array.isArray(saved)) return
    messages.value = saved
      .filter((m) => m && typeof m.text === 'string' && (m.role === 'user' || m.role === 'assistant'))
      .map((m) => ({
        role: m.role,
        text: m.text,
        sources: Array.isArray(m.sources) ? m.sources : [],
        sourcesLabel: m.sourcesLabel || '引用的资料',
        refused: Boolean(m.refused),
        streaming: false,
        error: '',
        highlight: 0,
      }))
  } catch {
    // 存的内容坏了就当没存过
    sessionStorage.removeItem(STORAGE_KEY)
  }
}

onMounted(() => {
  restore()
  if (messages.value.length) scrollIntoView()
})

onBeforeUnmount(() => controller?.abort())
</script>

<template>
  <div class="ask">
    <header class="head">
      <div class="head-row">
        <h1>问知识库</h1>
        <button v-if="messages.length" class="link-btn" @click="clear">清空对话</button>
      </div>
      <p class="sub">回答只依据博客里的文章。资料里没有的，它会直接说没有——不猜。</p>
    </header>

    <!-- 空状态：点一下就能问，省得用户想"我该问什么" -->
    <div v-if="!messages.length" class="intro">
      <p class="intro-title">试试这几个：</p>
      <button v-for="s in SUGGESTIONS" :key="s" class="suggest" @click="send(s)">
        {{ s }}
      </button>
    </div>

    <div ref="threadEl" class="thread">
      <div v-for="(m, i) in messages" :key="i" :class="['msg', m.role]">
        <!-- 用户：右对齐的实心气泡 -->
        <div v-if="m.role === 'user'" class="bubble user-bubble">{{ m.text }}</div>

        <!-- 助手：左对齐，先出"正在翻资料"，再逐字填 -->
        <div v-else class="bubble bot-bubble">
          <p v-if="m.streaming && !m.text" class="thinking">正在翻资料…</p>

          <!-- ★ 正文按片段渲染：纯文本走插值，角标变成可点的按钮 -->
          <p v-else-if="m.text" class="answer">
            <template v-for="(seg, si) in segments(m.text)" :key="si">
              <button
                v-if="seg.cite"
                class="cite"
                :title="`跳到第 ${seg.cite} 条来源`"
                @click="focusSource(i, seg.cite)"
              >
                [{{ seg.cite }}]
              </button>
              <template v-else>{{ seg.text }}</template>
            </template>
          </p>

          <p v-if="m.refused" class="refused">资料里没有相关内容</p>
          <p v-if="m.error" class="error">{{ m.error }}</p>

          <div v-if="m.sources.length" class="sources">
            <!-- ★ 文案分两种：流式期间是"检索到的资料"（候选），答完筛过一遍才是
                 "引用的资料"。不标"参考来源"——流式接口拿不到模型的引用选择
                 （见后端 answer.py 的注释），说成"参考"会误导：尤其模型说
                 "资料里没有相关内容"时，下面却挂着五条来源，自相矛盾。 -->
            <span class="sources-label">{{ m.sourcesLabel }}</span>
            <RouterLink
              v-for="s in m.sources"
              :id="`src-${i}-${s.index}`"
              :key="s.index"
              class="source"
              :class="{ flash: m.highlight === s.index }"
              :title="s.heading || s.title"
              :to="`/article/${s.slug}`"
            >
              <span class="idx">[{{ s.index }}]</span>{{ s.heading || s.title }}
            </RouterLink>
          </div>
        </div>
      </div>
    </div>

    <!-- ★ 吸底：聊长了输入框不会被顶到屏幕外 -->
    <div class="composer">
      <textarea
        v-model="input"
        class="box"
        rows="2"
        placeholder="问点什么…（Enter 发送，Shift+Enter 换行）"
        :disabled="busy"
        @keydown.enter.exact.prevent="send()"
      ></textarea>

      <button v-if="busy" class="btn stop" @click="stop">停止</button>
      <button v-else class="btn" :disabled="!canSend" @click="send()">发送</button>
    </div>
  </div>
</template>

<style scoped>
.ask { padding-top: 8px; }

.head-row { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; }
.head h1 { font-size: 22px; margin: 0 0 6px; }
.head .sub { margin: 0 0 20px; font-size: 14px; color: #57606a; }

/* ① 空状态：三个建议问题，点了直接发 */
.intro { margin: 8px 0 24px; }
.intro-title { font-size: 13px; color: #9ca3af; margin: 0 0 8px; }
.suggest {
  display: block;
  width: 100%;
  text-align: left;
  margin-bottom: 8px;
  padding: 10px 14px;
  font-size: 14px;
  color: #1f2328;
  background: #fff;
  border: 1px solid #e3e5e8;
  border-radius: 8px;
  cursor: pointer;
}
.suggest:hover { border-color: #3b82f6; color: #3b82f6; }

/* ② 消息流 */
.thread { display: flex; flex-direction: column; gap: 14px; }
.msg { display: flex; }
.msg.user { justify-content: flex-end; }

.bubble { max-width: 88%; border-radius: 10px; padding: 10px 14px; font-size: 14px; line-height: 1.7; }

/* 用户气泡：蓝底白字，和助手区分开 */
.user-bubble { background: #3b82f6; color: #fff; border-bottom-right-radius: 2px; }

/* 助手气泡：白底带边框 */
.bot-bubble { background: #fff; border: 1px solid #e3e5e8; border-bottom-left-radius: 2px; }
.answer { margin: 0; white-space: pre-wrap; word-break: break-word; }

/* 正文里的角标：不是链接，点了只是跳到下面那条来源并闪一下 */
.cite {
  font: inherit;
  color: #3b82f6;
  background: none;
  border: none;
  padding: 0 1px;
  cursor: pointer;
  border-radius: 4px;
}
.cite:hover { background: #eff6ff; }

/* 等第一个字的时候给个灰字，别让用户盯着空白 */
.thinking { margin: 0; color: #9ca3af; }

/* 拒答和错误用两种颜色，别混在一起 */
.refused {
  margin: 8px 0 0; padding: 6px 10px; font-size: 13px;
  color: #92400e; background: #fffbeb; border: 1px solid #fde68a; border-radius: 6px;
}
.error {
  margin: 8px 0 0; padding: 6px 10px; font-size: 13px;
  color: #b91c1c; background: #fef2f2; border: 1px solid #fecaca; border-radius: 6px;
}

/* ③ 来源：citations 事件一到就能显示，比正文早 */
.sources { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin-top: 10px; }
.sources-label { font-size: 12px; color: #9ca3af; }
.source {
  font-size: 12px; padding: 2px 8px; border: 1px solid #d0d7de;
  border-radius: 999px; color: #57606a; text-decoration: none;
  /* ★ 小标题可能很长（"第 1 部分：索引（面试，60% 的题在这里）"），
     不给上限的话整颗药丸会在中间折行，看着像断掉了。
     单行截断 + 省略号，完整文字放 title 里悬停看。 */
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  transition: background 0.2s, border-color 0.2s, color 0.2s;
}
.source:hover { border-color: #3b82f6; color: #3b82f6; }
/* ★ 点角标时闪一下，告诉用户"是这一条" */
.source.flash { background: #eff6ff; border-color: #3b82f6; color: #3b82f6; }
.idx { margin-right: 4px; color: #9ca3af; }

/* ④ 输入区：吸在视口底部 */
.composer {
  position: sticky;
  bottom: 12px;
  z-index: 2;
  display: flex; gap: 8px; align-items: flex-end;
  margin-top: 20px; padding: 10px;
  background: #fff; border: 1px solid #e3e5e8; border-radius: 10px;
  /* 吸底时底下会压住内容，加一层淡淡的投影把层次分开 */
  box-shadow: 0 4px 16px rgba(31, 35, 40, 0.08);
}
.box {
  flex: 1; resize: vertical; min-height: 44px; max-height: 160px;
  border: none; outline: none; font: inherit; font-size: 14px; line-height: 1.6;
  color: #1f2328; background: transparent;
}
.btn {
  height: 34px; padding: 0 16px; font-size: 14px;
  color: #fff; background: #3b82f6; border: none; border-radius: 8px; cursor: pointer;
}
.btn:disabled { background: #c7d2fe; cursor: not-allowed; }
.btn.stop { background: #6b7280; }

.link-btn {
  font-size: 13px; color: #57606a; background: none; border: none; cursor: pointer;
  white-space: nowrap;
}
.link-btn:hover { color: #3b82f6; }

/* ⑤ 窄屏：气泡放宽一点，输入框矮一点，避免横着挤 */
@media (max-width: 480px) {
  .bubble { max-width: 94%; }
  .composer { bottom: 8px; padding: 8px; }
  .head .sub { margin-bottom: 14px; }
}
</style>
