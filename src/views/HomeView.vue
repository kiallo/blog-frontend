<script setup>
import { onMounted } from 'vue'
import { storeToRefs } from 'pinia'

import SearchBar from '@/components/SearchBar.vue'
import TagFilter from '@/components/TagFilter.vue'
import ArticleList from '@/components/ArticleList.vue'
import EmptyState from '@/components/EmptyState.vue'

import { useArticleStore } from '@/stores/article'

const articleStore = useArticleStore()

// state / getter 必须用 storeToRefs（第 16 课 4.8 节），否则丢响应性
const {
  tags,
  keyword,
  activeTag,
  visibleArticles,
  hasMore,
  listLoading,
  listError,
} = storeToRefs(articleStore)

// action 是普通函数，直接解构
const { toggleFavorite, toggleTag, resetFilters, loadArticles, loadTags, loadMoreArticles } = articleStore

// ★ 进入页面时拉数据。
//   因为路由是懒加载、没有 keep-alive，每次回到首页 HomeView 都会重新挂载，
//   所以这里会重新请求 —— 刚发布的文章能立刻出现在列表里。
onMounted(() => {
  loadArticles()
  loadTags()
})
</script>

<template>
  <div class="home">
    <SearchBar v-model="keyword" />

    <TagFilter v-model="activeTag" :tags="tags" />

    <!-- 状态行：加载中 / 出错 / 计数 -->
    <p class="status" v-if="listLoading">加载中...</p>
    <p class="status error" v-else-if="listError">{{ listError }}</p>
    <p class="status" v-else>
      已加载 {{ visibleArticles.length }} 篇{{ hasMore ? '（还有更多）' : '' }}
    </p>

    <ArticleList
      v-if="visibleArticles.length > 0"
      :articles="visibleArticles"
      :active-tag="activeTag"
      @toggle-favorite="toggleFavorite"
      @toggle-tag="toggleTag"
    />

    <!-- ⚠️ 注意 v-else-if="!listLoading" —— 加载中不要显示"没找到" -->
    <EmptyState v-else-if="!listLoading" @reset="resetFilters" />

    <button
      v-if="hasMore && !listLoading"
      class="more"
      @click="loadMoreArticles()"
    >
      加载更多
    </button>
  </div>
</template>

<style scoped>
.status { font-size: 12px; color: #9ca3af; margin: 0 0 12px; }
.status.error { color: #e0245e; }

.more {
  display: block;
  width: 100%;
  margin-top: 12px;
  padding: 10px;
  font-size: 14px;
  color: #3b82f6;
  background: #fff;
  border: 1px solid #d0d7de;
  border-radius: 8px;
  cursor: pointer;
}
.more:hover { background: #f1f5ff; border-color: #3b82f6; }
</style>