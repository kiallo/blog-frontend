import { defineStore } from 'pinia'

import { articles as rawArticles } from '@/mock/articles'
import { useArticleFilter } from '@/composables/useArticleFilter'
import { useUserStore } from '@/stores/user'

export const useArticleStore = defineStore('article', () => {
  // ★★ 关键的一行：第 15 课写的组合式函数，在这里被"包成单例"
  //    现在全应用只有这一份 ref，HomeView 和 DetailView 拿到的是同一个
  const filter = useArticleFilter(rawArticles)

  // 按 slug 找一篇文章（详情页用）
  function findBySlug(slug) {
    return filter.articles.value.find((a) => a.slug === slug)
  }

  // 新增一篇文章（第 6 部分的「写文章」页用）
  function addArticle({ title, description, body, tagList }) {
    // ⚠️ 在 action 内部调用别的 store，不要在文件顶层调用
    //    顶层调用会"在还没创建 pinia 实例时就执行"，报 getActivePinia 错误
    const userStore = useUserStore()

    const article = {
      slug: makeSlug(title),
      title,
      description,
      body,
      tagList,
      createdAt: new Date().toISOString(),
      favorited: false,
      favoritesCount: 0,
      author: {
        username: userStore.username,
        bio: userStore.currentUser?.bio ?? '',
        image: userStore.currentUser?.image ?? '',
        following: false,
      },
    }

    // unshift = 插到数组最前面（最新发布的排第一）
    filter.articles.value.unshift(article)
    return article
  }

  // 标题 → slug（真实项目里后端负责，见下方说明）
  function makeSlug(title) {
    const base = title
      .trim()
      .toLowerCase()
      .replace(/\s+/g, '-') // 空格 → 短横线
      .replace(/[^\w\u4e00-\u9fa5-]/g, '') // 去掉非「字母数字下划线 + 中文 + 短横线」的字符
    return `${base}-${Date.now().toString(36)}`
  }

  // ★ 把组合式函数返回的一切 + 新增的方法，全部暴露出去
  return {
    ...filter,
    findBySlug,
    addArticle,
  }
})