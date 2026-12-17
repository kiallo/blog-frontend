<script setup>
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { storeToRefs } from 'pinia'

import ArticleToc from '@/components/ArticleToc.vue'
import AskAside from '@/components/AskAside.vue'
import CommentSection from '@/components/CommentSection.vue'
import { fetchNeighbors } from '@/api/articles'
import { decorateHeadings, findHeadingElement, renderMarkdown } from '@/utils/markdown'
import { useArticleStore } from '@/stores/article'
import { useProgressStore } from '@/stores/progress'
import { useUserStore } from '@/stores/user'
const props = defineProps({
  slug: { type: String, required: true },
})

const router = useRouter()                                 
const articleStore = useArticleStore()
const userStore = useUserStore()                           
const { currentArticle, detailLoading, detailError, summary, summaryMeta, summaryLoading, summaryError } =
  storeToRefs(articleStore)
const { toggleFavorite, removeArticle, generateSummary } = articleStore

// ★ 是不是我写的文章（决定显不显示编辑/删除按钮）
const isAuthor = computed(
  () =>
    userStore.isLoggedIn &&
    currentArticle.value !== null &&
    currentArticle.value.author.username === userStore.username,
)

// 删除相关的状态
const deleting = ref(false)
const actionError = ref('')

async function handleDelete() {
  if (!confirm(`确定删除《${currentArticle.value.title}》吗？这个操作不可撤销。`)) return

  deleting.value = true
  actionError.value = ''
  try {
    await removeArticle(currentArticle.value.slug)
    router.push('/')          // 删完回首页
  } catch (err) {
    actionError.value = err.message
  } finally {
    deleting.value = false
  }
}


// ===== AI 摘要 =====
// 后端返回的是英文枚举，展示层翻译成中文；表里没有的值直接原样显示
const difficultyLabel = {
  beginner: '入门',
  intermediate: '进阶',
  advanced: '困难',
}

// 按钮文案跟着三态走：生成中 / 已有摘要（重新生成）/ 还没有
const summaryButtonText = computed(() => {
  if (summaryLoading.value) return '生成中…'
  return summary.value ? '重新生成' : '生成 AI 摘要'
})

async function handleSummary() {
  if (!currentArticle.value) return
  await generateSummary(currentArticle.value.slug)
}


// ★★ 用 watch + immediate 代替 onMounted，是为了处理「组件复用」问题
//
// 从 /article/a 点到 /article/b 时，路由参数变了但组件是同一个 ——
// Vue 会复用它而不是重新创建，所以 onMounted 不会再执行。
// 后果：点相关文章跳过去，页面还显示着上一篇的内容。
//
// watch + { immediate: true } 一次解决两个场景：
//   - immediate: true → 首次进入时执行（相当于 onMounted）
//   - 监听 props.slug → 参数变化时执行（onMounted 做不到）
//
// 面试考点：这就是第 16 课讲的「onBeforeRouteUpdate 存在的意义」。
watch(
  () => props.slug,
  (slug) => {
    if (slug) articleStore.loadArticle(slug)
  },
  { immediate: true },
)

// ===== 正文渲染（改动 ③）=====
const bodyEl = ref(null)
const toc = ref([])

const renderedBody = computed(() =>
  currentArticle.value ? renderMarkdown(currentArticle.value.body) : '',
)

// 正文进 DOM 之后才抓得到标题 → 必须 nextTick
watch(currentArticle, async (article) => {
  await nextTick()
  toc.value = article ? decorateHeadings(bodyEl.value).filter((h) => h.level === 2) : []
})

// ===== 角标跳正文（改动 ④）=====
const flashed = ref(null)
let flashTimer = null

/**
 * 面板点了角标 → 滚到正文对应小节并高亮。
 *
 * ★ 不跳新页面：用户刚在面板里读到那句答案，跳到别的页面会丢掉"我在读哪一段"。
 * ★ 反查靠 02 课留下的 data-heading：块里的 heading 就是 h2 的原文。
 */
function jumpToHeading(heading) {
  const root = bodyEl.value
  if (!root) return

  const target = findHeadingElement(root, heading)
  if (!target) {
    // heading 为空（第一个 ## 之前的那块）或对不上：退回正文顶部，不装作跳到了
    root.scrollIntoView({ behavior: 'smooth', block: 'start' })
    return
  }

  target.scrollIntoView({ behavior: 'smooth', block: 'start' })

  if (flashTimer) clearTimeout(flashTimer)
  flashed.value?.classList.remove('flash-heading')
  target.classList.add('flash-heading')
  flashed.value = target
  flashTimer = setTimeout(() => {
    target.classList.remove('flash-heading')
    flashed.value = null
  }, 1600)
}

onBeforeUnmount(() => {
  if (flashTimer) clearTimeout(flashTimer)
})

// ===== 学习进度（第 06 课）=====
const progress = useProgressStore()

/**
 * 目录说"现在读到第几节" → 记进进度。
 *
 * ★ 只传 heading 原文：它和 02 写的 data-heading 是同一个字符串，
 *   以后要做"继续阅读，跳到上次那节"直接能反查（04 的 findHeadingElement）。
 * ★ 防抖在 store 里做，这里不管——组件只管"发生了什么"。
 */
function onSectionChange(item) {
  if (!currentArticle.value) return
  progress.mark(currentArticle.value.slug, item.text)
}

// ===== 系列位置（改动 ⑧）=====
const neighbors = ref(null)

watch(
  () => props.slug,
  async (slug) => {
    neighbors.value = null
    if (!slug) return
    try {
      neighbors.value = await fetchNeighbors(slug)
    } catch {
      // 邻居拉不到不影响正文，只是不显示上下课
      neighbors.value = null
    }
  },
  { immediate: true },
)
</script>

<template>
  <!-- 加载中 -->
  <div class="placeholder" v-if="detailLoading">
    <p>加载中...</p>
  </div>

  <!-- 出错 -->
  <div class="placeholder" v-else-if="detailError">
    <p class="error">{{ detailError }}</p>
    <RouterLink class="back" to="/">← 返回首页</RouterLink>
  </div>

  <!-- 加载成功 -->
  <article
    class="detail"
    :class="{ 'with-aside': userStore.isLoggedIn }"
    v-else-if="currentArticle"
  >
    <aside class="toc-aside" v-if="toc.length">
      <ArticleToc :items="toc" @change="onSectionChange" />
    </aside>

    <div class="content">
    <RouterLink
      class="crumb"
      v-if="neighbors && neighbors.collection"
      :to="`/c/${neighbors.collection.slug}`"
    >
      ← {{ neighbors.collection.title }}
    </RouterLink>

    <div class="meta">
      <img
        class="avatar"
        :src="currentArticle.author.image || `https://i.pravatar.cc/100?u=${currentArticle.author.username}`"
        :alt="currentArticle.author.username"
      >
      <span>{{ currentArticle.author.username }}</span>
      <span class="date">{{ currentArticle.createdAt.slice(0, 10) }}</span>
    </div>

    <h1 class="title">{{ currentArticle.title }}</h1>
    <p class="desc">{{ currentArticle.description }}</p>

    <!-- ★ 可见性 vs 生成权限，是两件事：
         · 看到摘要：所有访客（含未登录）—— 数据来自公开的 GET 接口
         · 生成摘要：只有作者 —— 会调模型、会花钱，后端 403 兜底
         所以这里：有摘要就渲染面板（谁都能看）；没摘要时只有作者看到入口 -->
    <section class="summary" v-if="summary || summaryLoading || isAuthor">
      <div class="summary-head">
        <span class="summary-title">AI 摘要</span>
        <span class="badge" v-if="summary">{{ difficultyLabel[summary.difficulty] || summary.difficulty }}</span>
        <span class="src" v-if="summaryMeta">
          {{ summaryMeta.cached ? '已生成' : '刚刚生成' }} · {{ summaryMeta.model }}
        </span>
        <!-- ★ 生成入口只在作者视角出现，非作者不给这个按钮 -->
        <button class="btn summary-btn" v-if="isAuthor" :disabled="summaryLoading" @click="handleSummary">
          {{ summaryButtonText }}
        </button>
      </div>

      <!-- 三态：生成中 / 出错 / 有内容 -->
      <p class="summary-hint" v-if="summaryLoading">正在生成摘要，首次大约 3～5 秒（命中缓存则是毫秒级）…</p>
      <p class="summary-error" v-else-if="summaryError">{{ summaryError }}</p>
      <template v-else-if="summary">
        <p class="summary-text">{{ summary.summary }}</p>
        <div class="summary-kws">
          <span class="kw" v-for="k in summary.keywords" :key="k">{{ k }}</span>
        </div>
      </template>
      <p class="summary-hint" v-else-if="isAuthor">还没有摘要。点右侧按钮生成，结果会存进 Redis 缓存 1 小时。</p>
    </section>

    <div class="body" ref="bodyEl" v-html="renderedBody"></div>

    <div class="foot">
      <span class="tag" v-for="t in currentArticle.tagList" :key="t">{{ t }}</span>

      <button
        class="fav"
        :class="{ favorited: currentArticle.favorited }"
        @click="toggleFavorite(currentArticle.slug)"
      >
        ♥ {{ currentArticle.favoritesCount }}
      </button>
    </div>

    <nav class="pager" v-if="neighbors && (neighbors.prev || neighbors.next)">
      <RouterLink
        v-if="neighbors.prev"
        class="pager-item"
        :to="`/article/${neighbors.prev.slug}`"
      >
        <span class="pager-label">← 上一课</span>
        <span class="pager-title">{{ neighbors.prev.title }}</span>
      </RouterLink>
      <RouterLink
        v-if="neighbors.next"
        class="pager-item next"
        :to="`/article/${neighbors.next.slug}`"
      >
        <span class="pager-label">下一课 →</span>
        <span class="pager-title">{{ neighbors.next.title }}</span>
      </RouterLink>
    </nav>

    <CommentSection :slug="currentArticle.slug" />
    <!-- ★ 只有作者能看见操作按钮 -->
    <div class="actions" v-if="isAuthor">
      <RouterLink class="btn" :to="`/editor/${currentArticle.slug}`">编辑</RouterLink>
      <button class="btn danger" :disabled="deleting" @click="handleDelete">
        {{ deleting ? '删除中...' : '删除' }}
      </button>
      <p class="action-error" v-if="actionError">{{ actionError }}</p>
    </div>

    <RouterLink class="back" to="/">← 返回首页</RouterLink>
    </div>

    <!-- 第三栏：这一篇的助手（宽屏常驻，窄屏抽屉）；第 08 课起匿名只读看不到 -->
    <AskAside v-if="userStore.isLoggedIn" :slug="currentArticle.slug" @jump="jumpToHeading" />
  </article>

  <!-- 兜底：既没在加载、也没出错，但也没有文章（理论上不会发生） -->
  <div class="placeholder" v-else>
    <p>😕 找不到 slug 为「{{ slug }}」的文章</p>
    <RouterLink class="back" to="/">← 返回首页</RouterLink>
  </div>
</template>

<style scoped>
.meta { display: flex; align-items: center; gap: 8px; font-size: 13px; color: #6b7280; }
.avatar { width: 28px; height: 28px; border-radius: 50%; }
.date { margin-left: auto; }
.title { margin: 12px 0 8px; font-size: 26px; line-height: 1.35; }
.desc { margin: 0 0 20px; font-size: 15px; color: #57606a; }

/* ===== AI 摘要面板 ===== */
.summary {
  margin: 0 0 22px;
  padding: 12px 14px;
  background: #f7f9fc;
  border: 1px solid #e3e9f2;
  border-radius: 10px;
}
.summary-head { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.summary-title { font-size: 13px; font-weight: 700; color: #1f3a5f; }
.badge {
  font-size: 12px; padding: 1px 8px; border-radius: 999px;
  background: #e8eef5; color: #2c4a6e; border: 1px solid #cfdcec;
}
.src { font-size: 12px; color: #8a94a6; }
.summary-btn { margin-left: auto; }
.summary-text { margin: 10px 0 8px; font-size: 14px; line-height: 1.75; color: #263241; }
.summary-kws { display: flex; flex-wrap: wrap; gap: 6px; }
.kw {
  font-size: 12px; padding: 2px 9px; border-radius: 999px;
  background: #fff; border: 1px solid #d0d7de; color: #57606a;
}
.summary-hint { margin: 10px 0 0; font-size: 12.5px; color: #8a94a6; }
.summary-error { margin: 10px 0 0; font-size: 12.5px; color: #e0245e; }

/* 保留正文里的换行 */
.body {
  font-size: 15px;
  line-height: 1.85;
  color: #1f2328;
}

.foot {
  display: flex; align-items: center; gap: 6px;
  margin: 24px 0; padding-top: 16px; border-top: 1px solid #eef0f2;
}
.tag {
  font-size: 12px; padding: 2px 8px; border: 1px solid #d0d7de;
  border-radius: 999px; color: #57606a;
}
.fav {
  margin-left: auto;
  font-size: 13px;
  background: none;
  border: 1px solid #d0d7de;
  border-radius: 999px;
  padding: 4px 12px;
  color: #9ca3af;
  cursor: pointer;
}
.fav:hover { border-color: #e0245e; color: #e0245e; }
.fav.favorited {
  background: #e0245e; border-color: #e0245e; color: #fff; font-weight: 600;
}

.placeholder { padding: 48px 0; color: #6b7280; }
.placeholder .error { color: #e0245e; }
.back { font-size: 14px; color: #3b82f6; text-decoration: none; }
.back:hover { text-decoration: underline; }

.actions {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 20px;
}

.btn {
  font-size: 13px;
  padding: 5px 14px;
  color: #57606a;
  background: #fff;
  border: 1px solid #d0d7de;
  border-radius: 8px;
  text-decoration: none;
  cursor: pointer;
}
.btn:hover { border-color: #3b82f6; color: #3b82f6; }
.btn.danger:hover { border-color: #e0245e; color: #e0245e; }
.btn:disabled { opacity: 0.6; cursor: not-allowed; }

.action-error { font-size: 13px; color: #e0245e; margin: 0; }

.body :deep(h2) {
  margin: 32px 0 12px;
  padding-bottom: 6px;
  font-size: 21px;
  line-height: 1.4;
  border-bottom: 1px solid #eef0f2;
  scroll-margin-top: 80px;
}
.body :deep(h3) {
  margin: 24px 0 10px;
  font-size: 17px;
  scroll-margin-top: 80px;
}
.body :deep(h4) { margin: 20px 0 8px; font-size: 15px; }
.body :deep(p) { margin: 12px 0; }
.body :deep(ul), .body :deep(ol) { margin: 12px 0; padding-left: 24px; }
.body :deep(li) { margin: 4px 0; }
.body :deep(a) { color: #3b82f6; text-decoration: none; }
.body :deep(a:hover) { text-decoration: underline; }
.body :deep(code) {
  padding: 1px 5px;
  font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
  font-size: 13px;
  background: #f3f4f6;
  border-radius: 4px;
}
.body :deep(pre) {
  margin: 14px 0;
  padding: 12px 14px;
  background: #f6f8fa;
  border: 1px solid #e5e9f0;
  border-radius: 8px;
  overflow-x: auto;
}
.body :deep(pre code) {
  padding: 0;
  font-size: 13px;
  line-height: 1.65;
  background: none;
}
.body :deep(blockquote) {
  margin: 14px 0;
  padding: 2px 0 2px 14px;
  color: #4b5563;
  background: #fafbfc;
  border-left: 3px solid #d0d7de;
}
.body :deep(table) {
  display: block;
  width: 100%;
  margin: 14px 0;
  overflow-x: auto;
  border-collapse: collapse;
  font-size: 14px;
}
.body :deep(th), .body :deep(td) {
  padding: 6px 10px;
  border: 1px solid #e5e9f0;
  text-align: left;
}
.body :deep(th) { background: #f6f8fa; font-weight: 600; }
.body :deep(hr) { margin: 28px 0; border: none; border-top: 1px solid #eef0f2; }
.body :deep(img) { max-width: 100%; }

/* ===== 阅读页两栏（目录 + 正文）===== */
.detail {
  display: grid;
  grid-template-columns: 1fr;
  gap: 0;
}
.toc-aside { display: none; }
.content { min-width: 0; }

@media (min-width: 1100px) {
  .detail {
    grid-template-columns: 200px minmax(0, 1fr);
    gap: 36px;
    align-items: start;
  }
  .toc-aside {
    display: block;
    position: sticky;
    top: 16px;
  }
}

/* 宽屏：目录 + 正文 + 问答面板 三栏（只有登录后才有面板；匿名只读是两栏） */
@media (min-width: 1280px) {
  .detail.with-aside {
    grid-template-columns: 200px minmax(0, 1fr) 340px;
    gap: 28px;
  }
}

/* 角标跳过来时的高亮：像用荧光笔划了一道，1.6 秒自己褪掉 */
.body :deep(.flash-heading) {
  background: #fff8c5;
  box-shadow: 0 0 0 6px #fff8c5;
  border-radius: 4px;
}

/* ===== 面包屑 ===== */
.crumb {
  display: inline-block;
  margin-bottom: 10px;
  font-size: 13px;
  color: #6b7280;
  text-decoration: none;
}
.crumb:hover { color: #3b82f6; }

/* ===== 上一课 / 下一课 ===== */
.pager {
  display: grid;
  grid-template-columns: 1fr;
  gap: 10px;
  margin: 20px 0 8px;
}
@media (min-width: 640px) {
  .pager { grid-template-columns: 1fr 1fr; }
}
.pager-item {
  display: flex;
  flex-direction: column;
  gap: 3px;
  padding: 10px 12px;
  border: 1px solid #d0d7de;
  border-radius: 10px;
  text-decoration: none;
}
.pager-item:hover { border-color: #3b82f6; background: #f8faff; }
.pager-item.next {
  grid-column: 2;
  text-align: right;
}
.pager-label { font-size: 12px; color: #9ca3af; }
.pager-title {
  font-size: 13px;
  color: #1f2328;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
