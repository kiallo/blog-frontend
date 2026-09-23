import { ref, computed } from 'vue'
import { tags as allTags } from '@/mock/articles'

/**
 * 文章筛选组合式函数
 *
 * 把「筛选一组文章」这套状态 + 逻辑打包成一个函数。
 * 哪个组件需要，就调用它 —— 每个组件会得到自己独立的一份状态。
 *
 * @param {Array} sourceArticles - 原始文章数组（未来会从接口拿）
 */
export function useArticleFilter(sourceArticles) {
  // ===== 状态 =====
  const articles = ref(sourceArticles)
  const keyword = ref('')
  const activeTag = ref('')

  // ===== 计算属性 =====
  const filteredArticles = computed(() => {
    const kw = keyword.value.trim().toLowerCase()
    const tag = activeTag.value

    return articles.value.filter((a) => {
      const matchTag = tag === '' || a.tagList.includes(tag)
      const matchKeyword =
        kw === '' || a.title.toLowerCase().includes(kw) || a.description.toLowerCase().includes(kw)
      return matchTag && matchKeyword
    })
  })

  // ===== 方法 =====
  function toggleTag(tag) {
    activeTag.value = activeTag.value === tag ? '' : tag
  }

  function toggleFavorite(article) {
    article.favorited = !article.favorited
    article.favoritesCount += article.favorited ? 1 : -1
  }

  function resetFilters() {
    keyword.value = ''
    activeTag.value = ''
  }

  // ===== 对外暴露的东西 =====
  // ★ 返回什么，用的人就能拿到什么。没返回 = 私有的
  return {
    articles,
    tags: allTags,
    keyword,
    activeTag,
    filteredArticles,
    toggleTag,
    toggleFavorite,
    resetFilters,
  }
}