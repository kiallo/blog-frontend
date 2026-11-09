import { ref, computed, watch } from 'vue'
import { defineStore } from 'pinia'

import {
  createArticle as apiCreateArticle,
  fetchArticle,
  fetchArticleSummary,
  favoriteArticle,
  unfavoriteArticle,
  deleteArticle,
  generateArticleSummary as apiGenerateArticleSummary,
} from '@/api/articles'
import { fetchTags } from '@/api/tags'
import { useArticleList } from '@/composables/useArticleList' 

// 每页拉多少条。后端默认也是 20（DEFAULT_ARTICLES_LIMIT）
const PAGE_SIZE = 20


export const useArticleStore = defineStore('article', () => {
  // ===== 列表（分页/加载逻辑全部来自组合式函数）=====
  const articleList = useArticleList()

  // ===== 首页特有的查询条件 =====
  const activeTag = ref('') // 标签筛选（走服务端）
  const keyword = ref('') // 关键词（走前端，因为接口不支持搜索）
  const feedOnly = ref(false)

  // ===== 标签 =====
  const tags = ref([])

  // ===== 详情相关 =====
  const currentArticle = ref(null)
  const detailLoading = ref(false)
  const detailError = ref('')

  // ===== AI 摘要（只在详情页用，且只有作者能触发）=====
  // ★ 为什么放 store 而不是放在组件里：
  //   ① 详情页组件会被复用（/article/a → /article/b 不会重新创建组件），
  //      组件内的 ref 不会自动清空，摘要会「串」到下一篇；放进 store 后由
  //      loadArticle() 统一清，一处就管住了
  //   ② 和 detailError 一样，错误归数据层管，页面只负责显示
  const summary = ref(null)      // { summary, keywords, difficulty } | null
  const summaryMeta = ref(null)  // { model, cached } —— 用来显示来源与是否命中缓存
  const summaryLoading = ref(false)
  const summaryError = ref('')

  // ===== getters =====

  /** 前端筛关键词（在已加载的 list 上筛） */
  const visibleArticles = computed(() => {
    const kw = keyword.value.trim().toLowerCase()
    if (kw === '') return articleList.list.value
    return articleList.list.value.filter(
      (a) => a.title.toLowerCase().includes(kw) || a.description.toLowerCase().includes(kw),
    )
  })

  // ===== actions =====

  /**
   * 拉文章列表
   * @param {boolean} append true = 追加到现有列表后面（加载更多）
   *                        false = 从头开始（切标签、首次进入、重置）
   */
  /** 从头加载列表（首次进入 / 换标签 / 重置） */
  async function loadArticles() {
    // feed 模式：只看关注的人（⚠️ 接口只接受 limit/offset，不支持 tag）
    if (feedOnly.value) {
      return articleList.load({ feed: true })
    }
    return articleList.load({ feed: false, tag: activeTag.value || undefined })
  }

  /** 加载更多（第 17 课那个 loadArticles({append:true}) 拆出来的） */
  async function loadMoreArticles() {
    return articleList.loadMore()
  }

  /** 拉标签列表 */
  async function loadTags() {
    try {
      tags.value = await fetchTags()
    } catch {
      // 标签拉不到不影响主流程 —— 页面只是少了一排按钮
      tags.value = []
    }
  }

  /** 点标签（卡片上的小标签也用这个） */
  function toggleTag(tag) {
    // feed 模式不支持按标签筛，先退出 feed 模式
    if (feedOnly.value) feedOnly.value = false

    activeTag.value = activeTag.value === tag ? '' : tag
    // ★ 不用手动调 loadArticles() —— 下面的 watch 会处理
  }

  /** 清空筛选条件 */
  function resetFilters() {
    keyword.value = ''
    if (activeTag.value !== '') {
      activeTag.value = '' // 触发 watch 重新拉取
    }
    // 如果 activeTag 本来就是空的，数据没变，不用重新请求
  }

  /**
   * 收藏 / 取消收藏
   *
   * 注意：只传 slug，不传整个文章对象 —— 第 15 课 5.3 节定的规矩
   * 「子组件只表达要改哪个，改的规则由数据所有者决定」
   */
  async function toggleFavorite(slug) {
    // 先找到本地那一份，看它当前是不是已收藏
    const inList = articleList.list.value.find((a) => a.slug === slug)
    const inDetail = currentArticle.value?.slug === slug ? currentArticle.value : null
    const target = inDetail ?? inList

    if (!target) return

    try {
      // ⚠️ 后端对「重复收藏」和「取消失败」都返回 400，
      //    所以必须先判断当前状态，再决定调哪个接口
      const updated = target.favorited ? await unfavoriteArticle(slug) : await favoriteArticle(slug)

      // 用后端返回的最新对象覆盖本地（favorited / favoritesCount 就同步了）
      if (inList) Object.assign(inList, updated)
      if (inDetail) Object.assign(inDetail, updated)
    } catch (err) {
      detailError.value = err.message
    }
  }

  /** 拉单篇文章（详情页） */
  async function loadArticle(slug) {
    detailLoading.value = true
    detailError.value = ''
    currentArticle.value = null // ★ 先清空，否则会短暂显示上一篇的内容
    // ★ 摘要也要一起清：否则点「相关文章」跳过去时，会先闪一下上一篇的摘要
    summary.value = null
    summaryMeta.value = null
    summaryError.value = ''
    try {
      currentArticle.value = await fetchArticle(slug)
      // ★ 正文先渲染，摘要随后补上（不 await）：
      //   摘要拿不到是常态（404 表示还没生成过），不能拖慢正文显示
      loadSummary(slug)
    } catch (err) {
      detailError.value = err.message
    } finally {
      detailLoading.value = false
    }
  }

  /**
   * 读取文章已有的摘要（**所有人**都能调，包括未登录访客）
   *
   * 和 generateSummary 的分工：
   *   loadSummary   → 只读，公开，任何人
   *   generateSummary → 会调模型花钱，仅作者
   *
   * 三条约定：
   *   ① 404 = 还没生成过，是正常状态，不写进 summaryError
   *   ② 其他失败也静默：摘要只是增强信息，读失败不该在访客面前弹错误
   *   ③ 带 slug 守卫：快速切文章时，晚到的旧响应要丢掉，
   *      否则会把上一篇的摘要盖到当前这篇上（组件复用的经典坑）
   */
  async function loadSummary(slug) {
    try {
      const data = await fetchArticleSummary(slug)
      if (currentArticle.value?.slug !== slug) return
      summary.value = data.summary
      summaryMeta.value = { model: data.model, cached: data.cached }
    } catch {
      if (currentArticle.value?.slug !== slug) return
      summary.value = null
      summaryMeta.value = null
    }
  }

  /**
   * 生成 AI 摘要
   * 后端：POST /api/articles/{slug}/summary（仅作者）
   *
   * ★ 失败不抛出去，直接落到 summaryError：
   *   这个功能是「锦上添花」，失败不该把整页打成错误页。
   *   四种失败由 http.js 的 extractMessage 统一转成中文：
   *     403 只有作者可以生成摘要 / 409 正在生成中，请稍后重试
   *     503 摘要生成失败，请稍后重试 / 504 摘要生成超时，请稍后重试
   *   —— 这里不再二次翻译，避免和后端措辞对不上
   */
  async function generateSummary(slug) {
    summaryLoading.value = true
    summaryError.value = ''
    try {
      const data = await apiGenerateArticleSummary(slug)
      // ★ 同样的守卫：生成到一半用户切走了，结果不能再往新页面里写
      if (currentArticle.value?.slug !== slug) return
      summary.value = data.summary
      summaryMeta.value = { model: data.model, cached: data.cached }
    } catch (err) {
      summaryError.value = err.message
    } finally {
      summaryLoading.value = false
    }
  }

  /**
   * 发布文章
   * 失败时把错误抛出去，由 EditorView 显示（和登录失败一样的模式）
   */
  async function publish({ title, description, body, tagList }) {
    const article = await apiCreateArticle({ title, description, body, tagList })

    // 新文章可能带新标签，重新拉一次标签列表
    loadTags()

    return article
  }

  /**
   * 删除文章
   * 失败时抛出去，由页面显示（和 publish 一样的模式）
   */
  async function removeArticle(slug) {
    await deleteArticle(slug)

    // 本地也把它从列表里去掉，这样返回首页时不会"闪一下旧数据"
    // （虽然 HomeView 会重新请求，但本地同步更干净）
    articleList.list.value = articleList.list.value.filter((a) => a.slug !== slug)

    // 如果删的正是当前打开的那篇，清掉详情状态
    if (currentArticle.value?.slug === slug) {
      currentArticle.value = null
    }
  }

  // ★★ 关键：标签变化 → 重新从服务端拉列表
  //    这样 TagFilter.vue 里的 activeTag = activeTag === t ? '' : t
  //    就自动触发了重新查询，组件完全不用知道"数据从哪来"
  watch(activeTag, () => {
    loadArticles()
  })

  return {
    // 列表
    list: articleList.list, // ★ 直接透传组合式函数的 ref
    tags,
    keyword,
    activeTag,
    feedOnly,
    visibleArticles,
    hasMore: articleList.hasMore, // ★ 同上
    listLoading: articleList.loading,
    listError: articleList.error,
    // 详情
    currentArticle,
    detailLoading,
    detailError,
    // AI 摘要
    summary,
    summaryMeta,
    summaryLoading,
    summaryError,
    // 方法
    loadArticles,
    loadMoreArticles,
    loadTags,
    toggleTag,
    toggleFavorite,
    resetFilters,
    loadArticle,
    loadSummary,
    generateSummary,
    publish,
    removeArticle,
  }
})
