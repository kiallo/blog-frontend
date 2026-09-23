<script setup>
import SearchBar from '@/components/SearchBar.vue'
import TagFilter from '@/components/TagFilter.vue'
import ArticleList from '@/components/ArticleList.vue'
import EmptyState from '@/components/EmptyState.vue'

import { useArticleFilter } from '@/composables/useArticleFilter'
import { articles as rawArticles } from '@/mock/articles'

// ★ 一行拿到「状态 + 逻辑」
const {
  tags,
  keyword,
  activeTag,
  filteredArticles,
  toggleTag,
  toggleFavorite,
  resetFilters,
} = useArticleFilter(rawArticles)

const emit = defineEmits(['toggle-favorite', 'toggle-tag'])

function handleFavorite() {
  // ★ 只抛 slug —— 不把整个对象递出去，避免调用方"顺手改它"
  emit('toggle-favorite', props.article.slug)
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
.count { font-size: 12px; color: #9ca3af; margin: 0 0 12px; }
</style>
