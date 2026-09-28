<script setup>
import { ref, computed, watch } from 'vue'
import { RouterLink } from 'vue-router'

import ArticleList from '@/components/ArticleList.vue'
import EmptyState from '@/components/EmptyState.vue'

import { fetchProfile, followUser, unfollowUser } from '@/api/profiles'
import { useArticleList } from '@/composables/useArticleList'
import { useArticleStore } from '@/stores/article'
import { useUserStore } from '@/stores/user'

const props = defineProps({
  // 来自路由 /profile/:username + props: true
  username: { type: String, required: true },
})

const userStore = useUserStore()
// 只是为了用它的 toggleFavorite —— 收藏是全局事实，所以走 store
const articleStore = useArticleStore()

// ===== 资料 =====
const profile = ref(null)
const profileLoading = ref(false)
const profileError = ref('')
const followLoading = ref(false)
const followError = ref('')

// ===== 文章列表（★ 复用了第 3 部分抽出的组合式函数）=====
const { list, loading, error, hasMore, load, loadMore } = useArticleList()

// ===== tab：Ta 的文章 / Ta 收藏的文章 =====
const tab = ref('author')     // 'author' | 'favorited'

// 是不是我自己
const isSelf = computed(() => userStore.isLoggedIn && userStore.username === props.username)

// ===== 数据加载 =====
async function loadProfile() {
  profileLoading.value = true
  profileError.value = ''
  try {
    profile.value = await fetchProfile(props.username)
  } catch (err) {
    profileError.value = err.message
    profile.value = null
  } finally {
    profileLoading.value = false
  }
}

function loadArticles() {
  // ★ 这两个接口参数就是第 17 课 fetchArticles 已经支持的 author / favorited
  load(
    tab.value === 'author'
      ? { author: props.username }
      : { favorited: props.username },
  )
}

// username 变了要重来一遍（从 /profile/a 点到 /profile/b —— 组件复用，同第 17 课那个坑）
watch(
  () => props.username,
  () => {
    loadProfile()
    loadArticles()
  },
  { immediate: true },
)

// 切 tab 只重新加载文章，不用重拉资料
watch(tab, loadArticles)

// ===== 关注 / 取关 =====
async function toggleFollow() {
  if (!profile.value) return

  followLoading.value = true
  followError.value = ''
  try {
    // ★ 先看当前状态再决定调哪个接口 ——
    //   因为后端对「重复关注」「重复取关」都是 400，不是幂等
    const updated = profile.value.following
      ? await unfollowUser(props.username)
      : await followUser(props.username)

    profile.value = updated
  } catch (err) {
    followError.value = err.message
  } finally {
    followLoading.value = false
  }
}
</script>

<template>
  <div class="profile">
    <!-- 资料加载中 -->
    <p class="status" v-if="profileLoading">加载中...</p>

    <!-- 资料加载失败（比如用户不存在） -->
    <div class="status" v-else-if="profileError">
      <p class="error">{{ profileError }}</p>
      <RouterLink class="link" to="/">← 回首页</RouterLink>
    </div>

    <template v-else-if="profile">
      <!-- 资料头部 -->
      <header class="header">
        <img
          class="avatar"
          :src="profile.image || `https://i.pravatar.cc/100?u=${profile.username}`"
          :alt="profile.username"
        >
        <div class="info">
          <h1 class="name">{{ profile.username }}</h1>
          <p class="bio">{{ profile.bio || '这个人很懒，什么都没写' }}</p>
        </div>

        <!-- ★ 只有「登录了 + 不是自己」才显示关注按钮 -->
        <button
          v-if="userStore.isLoggedIn && !isSelf"
          class="follow"
          :class="{ following: profile.following }"
          :disabled="followLoading"
          @click="toggleFollow"
        >
          {{ profile.following ? '取消关注' : '关注' }}
        </button>

        <span class="self-hint" v-else-if="isSelf">这是你</span>

        <RouterLink class="login-hint" v-else to="/login">登录后可关注</RouterLink>
      </header>

      <p class="error follow-error" v-if="followError">{{ followError }}</p>

      <!-- tab -->
      <nav class="tabs">
        <button
          class="tab"
          :class="{ active: tab === 'author' }"
          @click="tab = 'author'"
        >
          Ta 的文章
        </button>
        <button
          class="tab"
          :class="{ active: tab === 'favorited' }"
          @click="tab = 'favorited'"
        >
          Ta 收藏的
        </button>
      </nav>

      <!-- 状态行 -->
      <p class="status" v-if="loading">加载中...</p>
      <p class="status error" v-else-if="error">{{ error }}</p>
      <p class="status" v-else>
        共 {{ list.length }} 篇{{ hasMore ? '（还有更多）' : '' }}
      </p>

      <!-- 文章列表 -->
      <ArticleList
        v-if="list.length > 0"
        :articles="list"
        :active-tag="''"
        @toggle-favorite="articleStore.toggleFavorite"
        @toggle-tag="() => {}"
      />

      <EmptyState v-else-if="!loading">
        {{ tab === 'author' ? 'Ta 还没有发过文章' : 'Ta 还没有收藏过文章' }}
      </EmptyState>

      <button v-if="hasMore && !loading" class="more" @click="loadMore()">
        加载更多
      </button>
    </template>
  </div>
</template>

<style scoped>
.status { font-size: 12px; color: #9ca3af; margin: 0 0 12px; }
.status.error, .error { color: #e0245e; }
.link { font-size: 14px; color: #3b82f6; text-decoration: none; }

.header {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 20px 0;
  border-bottom: 1px solid #eef0f2;
}
.avatar { width: 56px; height: 56px; border-radius: 50%; }
.info { flex: 1; min-width: 0; }
.name { font-size: 20px; margin: 0 0 4px; }
.bio { font-size: 13px; color: #6b7280; margin: 0; }

.follow {
  font-size: 13px;
  padding: 6px 16px;
  color: #57606a;
  background: #fff;
  border: 1px solid #d0d7de;
  border-radius: 999px;
  cursor: pointer;
}
.follow:hover:not(:disabled) { border-color: #3b82f6; color: #3b82f6; }
/* ★ 已关注状态换个颜色，让用户一眼看出当前状态 */
.follow.following { background: #f1f5ff; border-color: #3b82f6; color: #3b82f6; }
.follow:disabled { opacity: 0.6; cursor: not-allowed; }

.self-hint { font-size: 12px; color: #9ca3af; }
.login-hint { font-size: 13px; color: #3b82f6; text-decoration: none; }

.follow-error { font-size: 13px; margin: 8px 0 0; }

/* tab 条 */
.tabs {
  display: flex;
  gap: 4px;
  margin: 20px 0 12px;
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
  margin-bottom: -1px;      /* ★ 让下边框和容器的下边框重叠，视觉上"连上" */
}
.tab:hover { color: #3b82f6; }
.tab.active { color: #3b82f6; font-weight: 600; border-bottom-color: #3b82f6; }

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