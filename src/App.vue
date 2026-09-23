<script setup>
import { ref, computed } from 'vue'
import { articles as rawArticles, tags } from '@/mock/articles'
import ArticleList from '@/components/ArticleList.vue'      
import SearchBar from '@/components/SearchBar.vue'
import TagFilter from '@/components/TagFilter.vue'
import EmptyState from '@/components/EmptyState.vue'

// ===== 状态 =====
const articles = ref(rawArticles)      // ⚠️ 必须包 ref，否则改它页面不会更新
const keyword = ref('')                // 搜索关键词
const activeTag = ref('')              // 当前标签（'' = 全部）
const name = ref('kaillo')

// ===== 计算属性 =====
const filteredArticles = computed(() => {
  const kw = keyword.value.trim().toLowerCase()
  const tag = activeTag.value

  return articles.value.filter((a) => {
    const matchTag = tag === '' || a.tagList.includes(tag)
    const matchKeyword =
      kw === '' ||
      a.title.toLowerCase().includes(kw) ||
      a.description.toLowerCase().includes(kw)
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

function onRename(newName) {
  console.log('子组件要求改名：', newName)
  name.value = newName             // ★ 改数据的永远是「拥有这个数据」的组件
}
</script>

<template>
  <div class="page">
    <h1>📝 我的博客</h1>

    <SearchBar v-model="keyword" />

    <!-- ★ 像用 HTML 标签一样用组件 -->
    <GreetingCard
      :username="name"
      :article-count="6"
      @rename="onRename"
    />

    <TagFilter v-model="activeTag" :tags="tags" />

    <p class="count">共 {{ filteredArticles.length }} 篇</p>

    <ArticleList
      v-if="filteredArticles.length > 0"
      :articles="filteredArticles"
      :active-tag="activeTag"
      @toggle-favorite="toggleFavorite"
      @toggle-tag="toggleTag"
    />

    <!-- 自定义文案 -->
    <EmptyState @reset="resetFilters">
      🔍 没有搜到「{{ keyword }}」相关的文章
      <template #action>换个词试试</template>
    </EmptyState>

  </div>
</template>

<style scoped>
.page { max-width: 760px; margin: 0 auto; padding: 24px 16px; }
.search {
  width: 100%; padding: 10px 14px; font-size: 14px;
  border: 1px solid #d0d7de; border-radius: 8px; outline: none;
}
.search:focus { border-color: #3b82f6; }
.count { font-size: 12px; color: #9ca3af; margin: 0 0 12px; }
</style>
