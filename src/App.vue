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
</script>

<template>
  <div class="page">
    <h1>📝 我的博客</h1>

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

    <!-- 自定义文案 -->
    <EmptyState v-else @reset="resetFilters" />
  </div>
</template>

<style scoped>
.page { max-width: 760px; margin: 0 auto; padding: 24px 16px; }
.count { font-size: 12px; color: #9ca3af; margin: 0 0 12px; }
</style>
