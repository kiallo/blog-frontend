import { ref, computed, watch } from 'vue'
import { defineStore } from 'pinia'

import {
  fetchArticles,
  fetchArticle,
  createArticle as apiCreateArticle,
  favoriteArticle,
  unfavoriteArticle,
  deleteArticle,
} from '@/api/articles'
import { fetchTags } from '@/api/tags'

// 每页拉多少条。后端默认也是 20（DEFAULT_ARTICLES_LIMIT）
const PAGE_SIZE = 20

export const useArticleStore = defineStore('article', () => {
  // ===== 列表相关 =====
  const list = ref([]) // 已经加载到浏览器的文章
  const lastPageSize = ref(0) // ★ 上一次请求返回了几条 —— 用来判断"还有没有更多"
  const activeTag = ref('') // 标签筛选（走服务端）
  const keyword = ref('') // 关键词（走前端）
  const listLoading = ref(false)
  const listError = ref('')

  // ===== 标签 =====
  const tags = ref([])

  // ===== 详情相关 =====
  const currentArticle = ref(null)
  const detailLoading = ref(false)
  const detailError = ref('')

  // ===== getters =====

  /**
   * 还有更多吗？
   *
   * ⚠️ 这里没法用 articlesCount 判断，因为——
   *   后端返回的 articlesCount 是 len(articles)，也就是「本页几条」，
   *   不是「总共有几条」。
   *   见 app/api/routes/articles/articles_resource.py:
   *       articlesCount=len(articles)
   *   如果后端按 RealWorld 规范返回总数，这里应该写成
   *       list.value.length < totalCount
   *
   *   现在只能退化成一个经验判断：如果这一页正好装满，就假设还有下一页。
   *   代价：总数正好是 20 的倍数时，会多显示一次"加载更多"，
   *        点下去返回 0 条然后按钮消失。
   */
  const hasMore = computed(() => lastPageSize.value === PAGE_SIZE)

  /** 前端筛关键词（在已加载的 list 上筛） */
  const visibleArticles = computed(() => {
    const kw = keyword.value.trim().toLowerCase()
    if (kw === '') return list.value
    return list.value.filter(
      (a) => a.title.toLowerCase().includes(kw) || a.description.toLowerCase().includes(kw),
    )
  })

  // ===== actions =====

  /**
   * 拉文章列表
   * @param {boolean} append true = 追加到现有列表后面（加载更多）
   *                        false = 从头开始（切标签、首次进入、重置）
   */
  async function loadArticles({ append = false } = {}) {
    listLoading.value = true
    listError.value = ''
    try {
      const offset = append ? list.value.length : 0

      const { articles } = await fetchArticles({
        tag: activeTag.value || undefined, // 空字符串转成 undefined，axios 就不会带这个参数
        limit: PAGE_SIZE,
        offset,
      })

      list.value = append ? [...list.value, ...articles] : articles
      lastPageSize.value = articles.length
    } catch (err) {
      listError.value = err.message
      if (!append) {
        list.value = [] // 首次加载失败，清空列表，显示错误
      }
    } finally {
      listLoading.value = false
    }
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
    // 只改 activeTag，下面的 watch 会自动去拉数据
    activeTag.value = activeTag.value === tag ? '' : tag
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
    const inList = list.value.find((a) => a.slug === slug)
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
    try {
      currentArticle.value = await fetchArticle(slug)
    } catch (err) {
      detailError.value = err.message
    } finally {
      detailLoading.value = false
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
    list,
    tags,
    keyword,
    activeTag,
    visibleArticles,
    hasMore,
    listLoading,
    listError,
    // 详情
    currentArticle,
    detailLoading,
    detailError,
    // 方法
    loadArticles,
    loadTags,
    toggleTag,
    toggleFavorite,
    resetFilters,
    loadArticle,
    publish,
    removeArticle,
  }
})
