<script setup>
import { storeToRefs } from 'pinia'    
import SearchBar from '@/components/SearchBar.vue'
import TagFilter from '@/components/TagFilter.vue'
import ArticleList from '@/components/ArticleList.vue'
import EmptyState from '@/components/EmptyState.vue'

import { useArticleStore } from '@/stores/article'  

const articleStore = useArticleStore()

// ★★ 关键：state 和 getter 必须用 storeToRefs 解构，否则丢响应性（见下方说明）
const { tags, keyword, activeTag, filteredArticles } = storeToRefs(articleStore)

// action 是普通函数，可以直接解构
const { toggleTag, toggleFavorite, resetFilters } = articleStore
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
.count { font-size: 12px; color: #9ca3af; margin: 0 0 12px; }
</style>