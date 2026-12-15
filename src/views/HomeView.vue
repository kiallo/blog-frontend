<script setup>
import { computed, onMounted, ref } from 'vue'
import { storeToRefs } from 'pinia'

import SearchBar from '@/components/SearchBar.vue'
import TagFilter from '@/components/TagFilter.vue'
import ArticleList from '@/components/ArticleList.vue'
import EmptyState from '@/components/EmptyState.vue'

import { fetchCollections } from '@/api/collections'
import { useArticleStore } from '@/stores/article'
import { useUserStore } from '@/stores/user'
import { useProgressStore } from '@/stores/progress'

const articleStore = useArticleStore()
const series = ref([])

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

// 四张卡片上的"已读 n"：{ 系列 slug: read }
const progress = useProgressStore()
const readMap = computed(() => {
  const map = {}
  for (const c of progress.collections) map[c.slug] = c.read
  return map
})

// 拼在"篇"后面，模板行才不会超 100 列
function seriesMeta(s) {
  return readMap.value[s.slug] ? ` · 已读 ${readMap.value[s.slug]}` : ''
}

onMounted(async () => {
  // ⚠️ 如果本地残留着 feedOnly = true 但已经登出了，
  //    这里要纠正过来 —— 否则 /api/articles/feed 会 401 把用户弹到登录页
  if (feedOnly.value && !userStore.isLoggedIn) {
    feedOnly.value = false
  }
  loadArticles()
  loadTags()

  // ★ 系列卡：失败就当作没有，不影响下面的文章列表
  try {
    series.value = await fetchCollections()
  } catch {
    series.value = []
  }
})
</script>

<template>
  <div class="home">
    <!-- ★ 只有登录了才显示"关注"tab —— 因为 feed 接口需要登录 -->
    <!-- ★ 四张系列卡：课表的入口，排在文章列表上面 -->
    <section class="series" v-if="series.length">
      <RouterLink
        v-for="s in series"
        :key="s.slug"
        :to="`/c/${s.slug}`"
        class="series-card"
      >
        <span class="series-title">{{ s.title }}</span>
        <span class="series-meta">{{ s.lessonCount }} 篇{{ seriesMeta(s) }}</span>
      </RouterLink>
    </section>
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

.series {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 10px;
  margin: 4px 0 16px;
}
.series-card {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 12px 14px;
  background: #fff;
  border: 1px solid #d0d7de;
  border-radius: 10px;
  text-decoration: none;
}
.series-card:hover { border-color: #3b82f6; background: #f8faff; }
.series-title { font-size: 14px; font-weight: 600; color: #1f2328; }
.series-meta { font-size: 12px; color: #9ca3af; }
</style>