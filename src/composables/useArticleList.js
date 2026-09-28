import { ref, computed } from 'vue'

import { fetchArticles, fetchFeed } from '@/api/articles'

// 每页拉多少条。后端默认也是 20（DEFAULT_ARTICLES_LIMIT）
const PAGE_SIZE = 20

/**
 * 一个「文章列表」的状态 + 加载逻辑
 *
 * 支持两种数据源：
 *   - 普通列表 GET /api/articles（可带 tag / author / favorited）
 *   - 关注流   GET /api/articles/feed（只接受 limit/offset，且必须登录）
 *
 * 每次调用 useArticleList() 都会得到【独立的一份状态】——
 * 所以首页（通过 store 包成单例）和用户主页可以各用各的，互不干扰。
 */
export function useArticleList() {
  const list = ref([])
  const loading = ref(false)
  const error = ref('')

  // ★ 上一次请求返回了几条 —— 用来判断"还有没有更多"
  //    ⚠️ 这里没法用后端的 articlesCount，因为它是「本页几条」不是「总共几条」
  //    （见后端 app/api/routes/articles/articles_resource.py: articlesCount=len(articles)）
  const lastPageSize = ref(0)

  // ★ 记住上一次的查询条件 —— 这样 loadMore() 不用再传一遍参数
  let lastQuery = {}

  const hasMore = computed(() => lastPageSize.value === PAGE_SIZE)

  /** 把统一的 query 对象翻译成「调哪个接口、传什么参数」 */
  function request(query, offset) {
    const { feed, tag, author, favorited } = query
    const limit = PAGE_SIZE

    if (feed) {
      // ⚠️ feed 接口只接受 limit/offset，不支持 tag 筛选
      return fetchFeed({ limit, offset })
    }
    return fetchArticles({ tag, author, favorited, limit, offset })
  }

  /**
   * 从头加载（首次进入 / 换查询条件 / 换 tab）
   * @param {Object} query { feed, tag, author, favorited }
   */
  async function load(query = {}) {
    lastQuery = query
    loading.value = true
    error.value = ''
    try {
      const { articles } = await request(query, 0)
      list.value = articles
      lastPageSize.value = articles.length
    } catch (err) {
      error.value = err.message
      list.value = []
      lastPageSize.value = 0
    } finally {
      loading.value = false
    }
  }

  /** 追加下一页（"加载更多"按钮）—— 自动沿用上一次的查询条件 */
  async function loadMore() {
    if (loading.value || !hasMore.value) return

    loading.value = true
    error.value = ''
    try {
      const { articles } = await request(lastQuery, list.value.length)
      list.value = [...list.value, ...articles]
      lastPageSize.value = articles.length
    } catch (err) {
      error.value = err.message
    } finally {
      loading.value = false
    }
  }

  return { list, loading, error, hasMore, load, loadMore }
}
