<script setup>
import { computed, nextTick, reactive, ref, watch } from 'vue'
import { RouterLink } from 'vue-router'
import { askStream } from '@/api/rag'
import { pickCited, segments } from '@/utils/citation'
import { lessonLabel } from '@/utils/lesson'

// ★ 面板是「这一篇的助手」，不是「AI 助手」：slug 会当 scope 发给后端，
//   检索只在《这一篇》的块里做（03 课的 scope）。所以这个 prop 不是可选的。
const props = defineProps({
  slug: { type: String, required: true },
})

// 角标点了之后不由面板自己滚动：正文容器在父组件那儿，这里是「请它滚」。
const emit = defineEmits(['jump'])

// 一次最多带 5 轮上文。后端还会按「6 轮 / 2000 字」再裁一次（prompt.py）。
const MAX_HISTORY_MESSAGES = 10

// open 只在窄屏（< 1280）有意义：宽屏 CSS 直接忽略它，面板常驻第三栏。
const open = ref(false)
const input = ref('')
const busy = ref(false)
const messages = ref([])
const threadEl = ref(null)

let controller = null

const canSend = computed(() => input.value.trim().length > 0 && !busy.value)

/**
 * 把后端的 snake_case 课号转成「第 27 课」。
 * ★ 为什么不直接在模板里调 lessonLabel：两个参数拼起来太长，模板行会超 100 列。
 */
function escapeLabel(escape) {
  return lessonLabel({ lessonNo: escape.lesson_no, lessonSub: escape.lesson_sub })
}

/** 拼 history。★ 后端约定 history 不含本次问题，所以要在 push 本轮之前调用。 */
function buildHistory() {
  return messages.value
    .filter((m) => !m.streaming && !m.error && m.text)
    .slice(-MAX_HISTORY_MESSAGES)
    .map((m) => ({ role: m.role, content: m.text }))
}

async function send(text) {
  const q = (text ?? input.value).trim()
  if (!q || busy.value) return

  const history = buildHistory()

  input.value = ''
  messages.value.push({ role: 'user', text: q })

  const reply = reactive({
    role: 'assistant',
    text: '',
    sources: [],
    sourcesLabel: '这一篇里的相关段落',
    refused: false,
    reason: '',
    escape: null,
    streaming: true,
    error: '',
    flash: 0,
  })
  messages.value.push(reply)

  busy.value = true
  scrollThread()

  controller = new AbortController()

  await askStream(
    // ★ scope 是这一课和 /ask 页唯一的不同：没有它，问这一篇就变成问全库。
    { q, top_k: 5, history, scope: props.slug },
    {
      onCitations: (data) => {
        reply.sources = Array.isArray(data?.sources) ? data.sources : []
        reply.refused = Boolean(data?.refused)
        // 后端给了 reason 就以后端的文案为准：escape / no_index / no_hit 三种
        reply.reason = typeof data?.reason === 'string' ? data.reason : ''
        reply.escape = data?.escape ?? null
      },
      onDelta: (chunk) => {
        reply.text += chunk
      },
      onDone: (data) => {
        reply.refused = Boolean(data?.refused)
        reply.streaming = false
        // 模型正文只用了 [1]、[2]，就把没被引用的三条收起来
        const cited = pickCited(reply.sources, reply.text)
        if (cited.length) {
          reply.sources = cited
          reply.sourcesLabel = '这一篇里被引用的段落'
        }
        scrollThread()
      },
      onError: (message) => {
        reply.error = message
        reply.streaming = false
      },
      signal: controller.signal,
    },
  )

  // abort 之后收不到 done，这里兜底
  reply.streaming = false
  busy.value = false
  controller = null
  scrollThread()
}

function stop() {
  controller?.abort()
  const last = messages.value[messages.value.length - 1]
  if (last?.role === 'assistant' && last.streaming) {
    last.streaming = false
    if (!last.text) last.text = '（已停止）'
  }
  busy.value = false
}

/**
 * 点角标（或点来源药丸）→ 请正文滚到那一节。
 *
 * ★ 为什么 emit 而不是在本组件里 getElementById：
 *   从 heading 字符串反查到 h2 元素，得先拿到正文容器；那是 ArticleDetailView 的东西。
 *   面板只管「第几条」，正文管「怎么跳」。
 * ★ 窄屏必须顺手收起抽屉：抽屉盖住整个右侧，不关的话高亮在它背后，用户看不见。
 */
function jumpTo(number, bubbleIndex) {
  const bubble = messages.value[bubbleIndex]
  const source = bubble?.sources.find((s) => s.index === number)
  if (!source) return

  emit('jump', source.heading || '')

  if (bubble) {
    bubble.flash = number
    setTimeout(() => {
      bubble.flash = 0
    }, 1200)
  }
  open.value = false
}

/**
 * 只在「新增一条消息」和「答完」时滚动，不在每个 delta 上滚。
 * 每个字都滚会把页面拖得一卡一卡的，而且用户往上翻看时会一直被拽回去。
 */
function scrollThread() {
  nextTick(() => {
    const last = threadEl.value?.lastElementChild
    last?.scrollIntoView({ block: 'end' })
  })
}

// ★ 换文章必须清空：同一个路由只变 slug，组件是复用的。
//   不清的话第 30 课的问答会挂在第 31 课的面板上，而 scope 已经换成 31 了。
watch(
  () => props.slug,
  () => {
    stop()
    messages.value = []
    input.value = ''
    open.value = false
  },
)
</script>

<template>
  <!-- 窄屏入口。宽屏 CSS 会把它整个 display: none 掉。 -->
  <button v-if="!open" class="fab" @click="open = true">💬 问这一篇</button>

  <aside class="aside" :class="{ open }">
    <header class="head">
      <span class="head-title">问这一篇</span>
      <button class="close" title="收起" @click="open = false">×</button>
    </header>
    <p class="hint">只在这一篇里找。问得越具体（哪一节、哪个数字），答得越准。</p>

    <div ref="threadEl" class="thread">
      <div v-for="(m, i) in messages" :key="i" :class="['msg', m.role]">
        <p v-if="m.role === 'user'" class="q">{{ m.text }}</p>

        <div v-else class="a">
          <p v-if="m.streaming && !m.text" class="thinking">正在这一篇里找…</p>

          <!-- ★ 正文按片段渲染：纯文本走插值，角标变成可点的按钮 -->
          <p v-else-if="m.text" class="text">
            <template v-for="(seg, si) in segments(m.text)" :key="si">
              <button
                v-if="seg.cite"
                class="cite"
                :title="`跳到第 ${seg.cite} 条所在的段落`"
                @click="jumpTo(seg.cite, i)"
              >
                [{{ seg.cite }}]
              </button>
              <template v-else>{{ seg.text }}</template>
            </template>
          </p>

          <!-- ★ reason 是后端给的三种"没有"：正文已经说明白了，这里只补一个入口 -->
          <RouterLink v-if="m.escape" class="escape" :to="`/article/${m.escape.slug}`">
            去 {{ escapeLabel(m.escape) }} 看「{{ m.escape.heading || '开头那段' }}」→
          </RouterLink>

          <!-- 模型自己说"没有"时才用这句（后端分支都会带 reason） -->
          <p v-if="m.refused && !m.reason" class="refused">这一篇里没有相关内容</p>
          <p v-if="m.error" class="error">{{ m.error }}</p>

          <div v-if="m.sources.length" class="sources">
            <span class="sources-label">{{ m.sourcesLabel }}</span>
            <button
              v-for="s in m.sources"
              :key="s.index"
              class="source"
              :class="{ flash: m.flash === s.index }"
              :title="s.heading || '（第一个小节之前的那段）'"
              @click="jumpTo(s.index, i)"
            >
              [{{ s.index }}] {{ s.heading || '开头那段' }}
            </button>
          </div>
        </div>
      </div>
    </div>

    <div class="composer">
      <textarea
        v-model="input"
        class="box"
        rows="2"
        placeholder="问这一篇…（Enter 发送，Shift+Enter 换行）"
        :disabled="busy"
        @keydown.enter.exact.prevent="send()"
      ></textarea>
      <button v-if="busy" class="btn stop" @click="stop">停止</button>
      <button v-else class="btn" :disabled="!canSend" @click="send()">发送</button>
    </div>
  </aside>
</template>

<style scoped>
/* ===== 两种形态共用：宽度由外层栅格决定，高度由内容决定 ===== */
.aside {
  display: flex;
  flex-direction: column;
  min-height: 0;
}
.head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 14px 0;
}
.head-title {
  font-size: 13px;
  font-weight: 700;
  color: #1f3a5f;
}
.hint {
  margin: 4px 14px 10px;
  font-size: 12px;
  color: #8a94a6;
}
.thread {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 0 14px;
}
.msg {
  margin-bottom: 12px;
}
.q {
  margin: 0 0 0 auto;
  max-width: 90%;
  padding: 8px 12px;
  font-size: 13.5px;
  line-height: 1.7;
  color: #fff;
  background: #3b82f6;
  border-radius: 10px 10px 2px 10px;
}
.a {
  font-size: 13.5px;
  line-height: 1.75;
  color: #1f2328;
}
.text {
  margin: 8px 0 0;
  white-space: pre-wrap;
  word-break: break-word;
}
.thinking {
  margin: 8px 0 0;
  color: #9ca3af;
}
.cite {
  font: inherit;
  color: #3b82f6;
  background: none;
  border: none;
  padding: 0 1px;
  cursor: pointer;
  border-radius: 4px;
}
.cite:hover {
  background: #eff6ff;
}
.escape {
  display: inline-block;
  margin: 8px 0 0;
  padding: 6px 10px;
  font-size: 12.5px;
  color: #1f3a5f;
  background: #f7f9fc;
  border: 1px solid #cfe0f5;
  border-radius: 8px;
  text-decoration: none;
}
.escape:hover {
  border-color: #3b82f6;
  color: #3b82f6;
}
.refused {
  margin: 8px 0 0;
  padding: 5px 9px;
  font-size: 12.5px;
  color: #92400e;
  background: #fffbeb;
  border: 1px solid #fde68a;
  border-radius: 6px;
}
.error {
  margin: 8px 0 0;
  padding: 5px 9px;
  font-size: 12.5px;
  color: #b91c1c;
  background: #fef2f2;
  border: 1px solid #fecaca;
  border-radius: 6px;
}
.sources {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 4px;
  margin-top: 8px;
}
.sources-label {
  font-size: 11.5px;
  color: #9ca3af;
}
.source {
  max-width: 100%;
  padding: 2px 8px;
  font-size: 11.5px;
  color: #57606a;
  background: #fff;
  border: 1px solid #d0d7de;
  border-radius: 999px;
  cursor: pointer;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  transition:
    background 0.2s,
    border-color 0.2s,
    color 0.2s;
}
.source:hover {
  border-color: #3b82f6;
  color: #3b82f6;
}
.source.flash {
  background: #eff6ff;
  border-color: #3b82f6;
  color: #3b82f6;
}
.composer {
  display: flex;
  align-items: flex-end;
  gap: 6px;
  padding: 10px 14px 12px;
  border-top: 1px solid #eef0f2;
}
.box {
  flex: 1;
  min-width: 0;
  padding: 7px 9px;
  font: inherit;
  font-size: 13px;
  line-height: 1.6;
  color: #1f2328;
  border: 1px solid #d0d7de;
  border-radius: 8px;
  resize: none;
}
.box:focus {
  outline: none;
  border-color: #3b82f6;
}
.btn {
  padding: 7px 12px;
  font-size: 13px;
  color: #fff;
  background: #3b82f6;
  border: none;
  border-radius: 8px;
  cursor: pointer;
}
.btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
.btn.stop {
  background: #6b7280;
}

/* ===== 宽屏（≥ 1280）：正文右侧的第三栏，跟着页面滚但自己钉住 ===== */
@media (min-width: 1280px) {
  .aside {
    position: sticky;
    top: 16px;
    max-height: calc(100vh - 32px);
    background: #fff;
    border: 1px solid #e3e5e8;
    border-radius: 12px;
  }
  .fab,
  .close {
    display: none;
  }
}

/* ===== 窄屏（< 1280）：抽屉。正文一点不让位，靠覆盖而不是挤 ===== */
@media (max-width: 1279px) {
  .fab {
    position: fixed;
    right: 16px;
    bottom: 20px;
    z-index: 70;
    padding: 10px 16px;
    font-size: 14px;
    color: #fff;
    background: #3b82f6;
    border: none;
    border-radius: 999px;
    box-shadow: 0 4px 14px rgb(59 130 246 / 35%);
    cursor: pointer;
  }
  .aside {
    position: fixed;
    top: 0;
    right: 0;
    bottom: 0;
    width: min(360px, 92vw);
    z-index: 80;
    background: #fff;
    border-left: 1px solid #e3e5e8;
    box-shadow: -8px 0 24px rgb(0 0 0 / 12%);
    visibility: hidden;
    transform: translateX(100%);
    transition:
      transform 0.25s ease,
      visibility 0.25s;
  }
  .aside.open {
    visibility: visible;
    transform: none;
  }
  .close {
    font-size: 20px;
    line-height: 1;
    color: #9ca3af;
    background: none;
    border: none;
    cursor: pointer;
  }
}
</style>