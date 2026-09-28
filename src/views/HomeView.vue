<script setup>
import { computed, onMounted } from 'vue'
import { storeToRefs } from 'pinia'

import SearchBar from '@/components/SearchBar.vue'
import TagFilter from '@/components/TagFilter.vue'
import ArticleList from '@/components/ArticleList.vue'
import EmptyState from '@/components/EmptyState.vue'

import { useArticleStore } from '@/stores/article'
import { useUserStore } from '@/stores/user'

const articleStore = useArticleStore()

const {
  tags,
  keyword,
  activeTag,
  feedOnly,
  visibleArticles,
  hasMore,
  listLoading,
  listError,
} = storeToRefs(articleStore)

const {
  toggleFavorite,
  toggleTag,
  resetFilters,
  loadArticles,
  loadTags,
  loadMoreArticles,
} = articleStore

// ★ 当前是不是在"关注"tab
const isFeed = computed({
  get: () => feedOnly.value,
  set: (on) => {
    feedOnly.value = on
    // feed 不支持标签筛选，进 feed 时清掉标签
    if (on) activeTag.value = ''
    loadArticles()
  },
})

// ★ 需要 userStore 来判断"能不能显示关注 tab"
const userStore = useUserStore()

onMounted(() => {
  // ⚠️ 如果本地残留着 feedOnly = true 但已经登出了，
  //    这里要纠正过来 —— 否则 /api/articles/feed 会 401 把用户弹到登录页
  if (feedOnly.value && !userStore.isLoggedIn) {
    feedOnly.value = false
  }
  loadArticles()
  loadTags()
})
</script>

<template>
  <div class="home">
    <!-- ★ 只有登录了才显示"关注"tab —— 因为 feed 接口需要登录 -->
    <nav class="tabs" v-if="userStore.isLoggedIn">
      <button
        class="tab"
        :class="{ active: !isFeed }"
        @click="isFeed = false"
      >
        全部
      </button>
      <button
        class="tab"
        :class="{ active: isFeed }"
        @click="isFeed = true"
      >
        关注
      </button>
    </nav>

    <SearchBar v-model="keyword" />

    <!-- ★ feed 接口不支持按标签筛，所以在"关注"tab 下隐藏标签栏
         （留着它但点不动会更让人困惑） -->
    <TagFilter v-if="!isFeed" v-model="activeTag" :tags="tags" />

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

.tabs {
  display: flex;
  gap: 4px;
  margin: 8px 0 12px;
  border-bottom: 1px solid #eef0f2;
}
.tab {
  font-size: 14px;
  padding: 8px 14px;
  color: #6b7280;
  background: none;
  border: none;
  border-bottom: 2px solid transparent;
  cursor: pointer;
  margin-bottom: -1px;
}
.tab:hover { color: #3b82f6; }
.tab.active { color: #3b82f6; font-weight: 600; border-bottom-color: #3b82f6; }
</style>