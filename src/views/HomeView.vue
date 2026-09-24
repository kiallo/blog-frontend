<script setup>
import SearchBar from '@/components/SearchBar.vue'
import TagFilter from '@/components/TagFilter.vue'
import ArticleList from '@/components/ArticleList.vue'
import EmptyState from '@/components/EmptyState.vue'

import { useArticleFilter } from '@/composables/useArticleFilter'
import { articles as rawArticles } from '@/mock/articles'

const {
  tags,
  keyword,
  activeTag,
  filteredArticles,
  toggleTag,
  toggleFavorite,
  resetFilters,
} = useArticleFilter(rawArticles)
</script>

<template>
  <div class="home">
    <SearchBar v-model="keyword" />

    <TagFilter v-model="activeTag" :tags="tags" />

    <p class="count">共 {{ filteredArticles.length }} 篇</p>

    <ArticleList
      v-if="filteredArticles.length > 0"
      :articles="filteredArticles"
      :active-tag="activeTag"
      @toggle-favorite="toggleFavorite"
      @toggle-tag="toggleTag"
    />

    <EmptyState v-else @reset="resetFilters" />
  </div>
</template>

<style scoped>
/* ⚠️ 注意：这里没有 .page 了 —— 宽度由 App.vue 的 <main> 统一管，见 2.6 节 */
.count { font-size: 12px; color: #9ca3af; margin: 0 0 12px; }
</style>