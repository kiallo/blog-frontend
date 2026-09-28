<script setup>
import { ref, computed, watch } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { storeToRefs } from 'pinia'

import CommentSection from '@/components/CommentSection.vue'
import { useArticleStore } from '@/stores/article'
import { useUserStore } from '@/stores/user'                
const props = defineProps({
  slug: { type: String, required: true },
})

const router = useRouter()                                 
const articleStore = useArticleStore()
const userStore = useUserStore()                           
const { currentArticle, detailLoading, detailError } = storeToRefs(articleStore)
const { toggleFavorite, removeArticle } = articleStore       // ← 加 removeArticle

// ★ 是不是我写的文章（决定显不显示编辑/删除按钮）
const isAuthor = computed(
  () =>
    userStore.isLoggedIn &&
    currentArticle.value !== null &&
    currentArticle.value.author.username === userStore.username,
)

// 删除相关的状态
const deleting = ref(false)
const actionError = ref('')

async function handleDelete() {
  if (!confirm(`确定删除《${currentArticle.value.title}》吗？这个操作不可撤销。`)) return

  deleting.value = true
  actionError.value = ''
  try {
    await removeArticle(currentArticle.value.slug)
    router.push('/')          // 删完回首页
  } catch (err) {
    actionError.value = err.message
  } finally {
    deleting.value = false
  }
}


// ★★ 用 watch + immediate 代替 onMounted，是为了处理「组件复用」问题
//
// 从 /article/a 点到 /article/b 时，路由参数变了但组件是同一个 ——
// Vue 会复用它而不是重新创建，所以 onMounted 不会再执行。
// 后果：点相关文章跳过去，页面还显示着上一篇的内容。
//
// watch + { immediate: true } 一次解决两个场景：
//   - immediate: true → 首次进入时执行（相当于 onMounted）
//   - 监听 props.slug → 参数变化时执行（onMounted 做不到）
//
// 面试考点：这就是第 16 课讲的「onBeforeRouteUpdate 存在的意义」。
watch(
  () => props.slug,
  (slug) => {
    if (slug) articleStore.loadArticle(slug)
  },
  { immediate: true },
)
</script>

<template>
  <!-- 加载中 -->
  <div class="placeholder" v-if="detailLoading">
    <p>加载中...</p>
  </div>

  <!-- 出错 -->
  <div class="placeholder" v-else-if="detailError">
    <p class="error">{{ detailError }}</p>
    <RouterLink class="back" to="/">← 返回首页</RouterLink>
  </div>

  <!-- 加载成功 -->
  <article class="detail" v-else-if="currentArticle">
    <div class="meta">
      <img
        class="avatar"
        :src="currentArticle.author.image || `https://i.pravatar.cc/100?u=${currentArticle.author.username}`"
        :alt="currentArticle.author.username"
      >
      <span>{{ currentArticle.author.username }}</span>
      <span class="date">{{ currentArticle.createdAt.slice(0, 10) }}</span>
    </div>

    <h1 class="title">{{ currentArticle.title }}</h1>
    <p class="desc">{{ currentArticle.description }}</p>

    <div class="body">{{ currentArticle.body }}</div>

    <div class="foot">
      <span class="tag" v-for="t in currentArticle.tagList" :key="t">{{ t }}</span>

      <button
        class="fav"
        :class="{ favorited: currentArticle.favorited }"
        @click="toggleFavorite(currentArticle.slug)"
      >
        ♥ {{ currentArticle.favoritesCount }}
      </button>
    </div>
    <CommentSection :slug="currentArticle.slug" />
    <!-- ★ 只有作者能看见操作按钮 -->
    <div class="actions" v-if="isAuthor">
      <RouterLink class="btn" :to="`/editor/${currentArticle.slug}`">编辑</RouterLink>
      <button class="btn danger" :disabled="deleting" @click="handleDelete">
        {{ deleting ? '删除中...' : '删除' }}
      </button>
      <p class="action-error" v-if="actionError">{{ actionError }}</p>
    </div>

    <RouterLink class="back" to="/">← 返回首页</RouterLink>
  </article>

  <!-- 兜底：既没在加载、也没出错，但也没有文章（理论上不会发生） -->
  <div class="placeholder" v-else>
    <p>😕 找不到 slug 为「{{ slug }}」的文章</p>
    <RouterLink class="back" to="/">← 返回首页</RouterLink>
  </div>
</template>

<style scoped>
.meta { display: flex; align-items: center; gap: 8px; font-size: 13px; color: #6b7280; }
.avatar { width: 28px; height: 28px; border-radius: 50%; }
.date { margin-left: auto; }
.title { margin: 12px 0 8px; font-size: 26px; line-height: 1.35; }
.desc { margin: 0 0 20px; font-size: 15px; color: #57606a; }

/* 保留正文里的换行 */
.body {
  font-size: 15px;
  line-height: 1.8;
  white-space: pre-wrap;
  color: #1f2328;
}

.foot {
  display: flex; align-items: center; gap: 6px;
  margin: 24px 0; padding-top: 16px; border-top: 1px solid #eef0f2;
}
.tag {
  font-size: 12px; padding: 2px 8px; border: 1px solid #d0d7de;
  border-radius: 999px; color: #57606a;
}
.fav {
  margin-left: auto;
  font-size: 13px;
  background: none;
  border: 1px solid #d0d7de;
  border-radius: 999px;
  padding: 4px 12px;
  color: #9ca3af;
  cursor: pointer;
}
.fav:hover { border-color: #e0245e; color: #e0245e; }
.fav.favorited {
  background: #e0245e; border-color: #e0245e; color: #fff; font-weight: 600;
}

.placeholder { padding: 48px 0; color: #6b7280; }
.placeholder .error { color: #e0245e; }
.back { font-size: 14px; color: #3b82f6; text-decoration: none; }
.back:hover { text-decoration: underline; }

.actions {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 20px;
}

.btn {
  font-size: 13px;
  padding: 5px 14px;
  color: #57606a;
  background: #fff;
  border: 1px solid #d0d7de;
  border-radius: 8px;
  text-decoration: none;
  cursor: pointer;
}
.btn:hover { border-color: #3b82f6; color: #3b82f6; }
.btn.danger:hover { border-color: #e0245e; color: #e0245e; }
.btn:disabled { opacity: 0.6; cursor: not-allowed; }

.action-error { font-size: 13px; color: #e0245e; margin: 0; }
</style>
